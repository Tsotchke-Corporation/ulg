// ============================================================================
// ULG 2.0 Phase 10A — Multi-Material Reacting Sodium-Water Solver (CUDA FP32)
// Zero-CAS Active-Grid SoA, Native Hardware float Accumulation, Bitwise Det.
// ============================================================================

#include <stdint.h>
#include <math.h>
#ifndef __CUDACC__
#include <string.h>
#endif

struct SwParamsCuda {
  uint4  u0;
  float4 u1, u2, u3, u4, u5, u6;
  uint4  u7;
};

struct SwCornerCuda { float px, py, pz, m; float eth, cp, h2, st; };

static __device__ __forceinline__ float sw_clampf(float x, float lo, float hi) { return fminf(fmaxf(x, lo), hi); }
static __device__ __forceinline__ int sw_clampi(int x, int lo, int hi) { return (x < lo) ? lo : ((x > hi) ? hi : x); }
static __device__ __forceinline__ uint32_t sw_f2u(float x) {
#ifdef __CUDACC__
  return __float_as_uint(x);
#else
  uint32_t u = 0u; memcpy(&u, &x, sizeof(u)); return u;
#endif
}
static __device__ __forceinline__ float sw_u2f(uint32_t u) {
#ifdef __CUDACC__
  return __uint_as_float(u);
#else
  float x = 0.0f; memcpy(&x, &u, sizeof(x)); return x;
#endif
}
static __device__ __forceinline__ float sw_fadd_rn(float a, float b) {
#ifdef __CUDACC__
  return __fadd_rn(a, b);
#else
  return a + b;
#endif
}
static __device__ __forceinline__ float sw_fsub_rn(float a, float b) {
#ifdef __CUDACC__
  return __fsub_rn(a, b);
#else
  return a - b;
#endif
}
static __device__ __forceinline__ float sw_pow_safe(float x, float y) {
  if (x < 0.0f) {
    float yr = rintf(y);
    if (fabsf(y - yr) < 1.0e-5f) {
      float p = powf(fabsf(x), yr);
      return ((int(yr) & 1) != 0) ? -p : p;
    }
    return powf(fmaxf(fabsf(x), 1.0e-30f), y);
  }
  return powf(fmaxf(x, 0.0f), y);
}
static __device__ __forceinline__ bool sw_is_nonfinite(float x) { return (sw_f2u(x) & 0x7F800000u) == 0x7F800000u; }
static __device__ __forceinline__ float3 sw_v3add(float3 a, float3 b) { return make_float3(a.x + b.x, a.y + b.y, a.z + b.z); }
static __device__ __forceinline__ float3 sw_v3mul(float3 a, float s) { return make_float3(a.x * s, a.y * s, a.z * s); }
static __device__ __forceinline__ float sw_v3dot(float3 a, float3 b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
static __device__ __forceinline__ float3 sw_v3cross(float3 a, float3 b) {
  return make_float3(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x);
}
static __device__ __forceinline__ float3 sw_v3mix(float3 a, float3 b, float t) {
  return make_float3(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, a.z + (b.z - a.z) * t);
}
static __device__ __forceinline__ float3 sw_bspline_w(float f) {
  float a = 1.5f - f, b = f - 1.0f, c = f - 0.5f;
  return make_float3(0.5f * a * a, 0.75f - b * b, 0.5f * c * c);
}
#define SW_M_NA   0.02298977f
#define SW_M_H2O  0.01801528f
#define SW_M_NAOH 0.03999711f
#define SW_M_H2   0.00201588f
#define SW_M_RXN  0.08201010f
#define SW_R_H2   0.024580875f
#define SW_RATIO_NA_W (SW_M_NA / SW_M_H2O)
#define SW_RATIO_W_NA (SW_M_H2O / SW_M_NA)
#define SW_M_NA_D   0.02298977
#define SW_M_H2O_D  0.01801528
#define SW_M_NAOH_D 0.03999711
#define SW_M_H2_D   0.00201588
#define SW_M_RXN_D  (2.0 * SW_M_NA_D + 2.0 * SW_M_H2O_D)
#define SW_R_H2_D   (SW_M_H2_D / (2.0 * SW_M_NAOH_D + SW_M_H2_D))
#define SW_CP_NA   1230.0f
#define SW_CP_H2O  4184.0f
#define SW_CP_NAOH 1490.0f
#define SW_CP_H2   14304.0f
#define SW_T_IGN_H2_DEFAULT 820.0f
#define SW_H2_LHV  1.2e8f
static __device__ __forceinline__ float sw_t_ign_h2(uint32_t u7_y) {
  if (u7_y == 0u) return SW_T_IGN_H2_DEFAULT;
  float t = sw_u2f(u7_y);
  return (t >= 300.0f && t <= 4000.0f) ? t : SW_T_IGN_H2_DEFAULT;
}

__device__ __forceinline__ float sw_arrhenius_rate(float T_k, float A_rxn, float Ea_R) { return (A_rxn * expf(fmaxf(-60.0f, fminf(40.0f, (-((Ea_R / fmaxf(T_k, 200.0f)))))))); }
__device__ __forceinline__ float sw_water_tait_pressure(float J, float K_w) { return ((K_w / 7.0f) * (sw_pow_safe((1.0f / fminf(2.0f, fmaxf(0.5f, J))), 7.0f) - 1.0f)); }
__device__ __forceinline__ float sw_sodium_iso_pressure(float J, float K_na) { return (K_na * ((J - 1.0f) * J)); }
__device__ __forceinline__ float sw_sodium_iso_dp_dj(float J, float K_na) { (void)J; (void)K_na; return (K_na * (J + (J - 1.0f))); }
__device__ __forceinline__ float sw_gas_ideal_pressure(float rho_g, float R_spec, float T_k) { return (rho_g * (R_spec * T_k)); }
__device__ __forceinline__ float sw_gas_ideal_dp_drho(float rho_g, float R_spec, float T_k) { (void)rho_g; (void)R_spec; (void)T_k; return (R_spec * T_k); }
__device__ __forceinline__ float sw_thermal_diffusivity(float k_th, float rho, float cp) { return (k_th / fmaxf((rho * cp), 1.0f)); }
__device__ __forceinline__ float sw_h2_flare_rate(float T_k, float T_ign, float A_flare) { return (A_flare * (fminf(1.0f, (fmaxf(0.0f, (T_k - T_ign)) / 250.0f)) * fminf(1.0f, (fmaxf(0.0f, (T_k - T_ign)) / 250.0f)))); }

static __device__ __forceinline__ float sw_species_cp(float4 sp) {
  return fmaxf(1.0e-6f, sp.x * SW_CP_NA + sp.y * SW_CP_H2O + sp.z * SW_CP_NAOH + sp.w * SW_CP_H2);
}
static __device__ __forceinline__ float sw_node_conductance(float m, float C_i, float dx, float k_scale) {
  float inv_dx = 1.0f / fmaxf(dx, 1.0e-5f);
  float rho_i = fmaxf(m * inv_dx * inv_dx * inv_dx, 10.0f);
  float cp_i = fmaxf(C_i / fmaxf(m, 1.0e-12f), 200.0f);
  float alpha = sw_thermal_diffusivity(8.0f * k_scale, rho_i, cp_i);
  return fmaxf(0.0f, alpha * rho_i * cp_i * dx);
}
static __device__ __forceinline__ float4 sw_invert_enthalpy(float H_in, float4 sp, float t_melt, float l_fus, float t_boil, float l_vap) {
  float cp = sw_species_cp(sp), q_fus = sp.x * l_fus, q_vap = sp.y * l_vap;
  float h_min = cp * 200.0f, h_melt_lo = cp * t_melt, h_melt_hi = h_melt_lo + q_fus;
  float h_boil_lo = h_melt_hi + cp * (t_boil - t_melt), h_boil_hi = h_boil_lo + q_vap;
  float h_max = h_boil_hi + cp * (4500.0f - t_boil);
  float H = sw_clampf(H_in, h_min, h_max);
  float T = 293.15f, am = 0.0f, av = 0.0f;
  if (H <= h_melt_lo) T = H / cp;
  else if (H <= h_melt_hi) { T = t_melt; am = (q_fus > 1.0e-9f) ? sw_clampf((H - h_melt_lo) / q_fus, 0.0f, 1.0f) : 1.0f; }
  else if (H <= h_boil_lo) { T = t_melt + (H - h_melt_hi) / cp; am = 1.0f; }
  else if (H <= h_boil_hi) { T = t_boil; am = 1.0f; av = (q_vap > 1.0e-9f) ? sw_clampf((H - h_boil_lo) / q_vap, 0.0f, 1.0f) : 1.0f; }
  else { T = t_boil + (H - h_boil_hi) / cp; am = 1.0f; av = 1.0f; }
  return make_float4(sw_clampf(T, 200.0f, 4500.0f), am, av, H);
}
static __device__ __forceinline__ float sw_eval_intra_rxn(float M_Na, float M_H2O, float T_rxn, float A_eff, float Ea_R, float dt) {
  if (!(M_Na > 1.0e-9f) || !(M_H2O > 1.0e-9f)) return 0.0f;
  float k_arr = sw_arrhenius_rate(T_rxn, A_eff, Ea_R);
  float geom = (2.0f * fminf(M_Na, M_H2O)) / fmaxf(M_Na + M_H2O, 1.0e-9f);
  float xi_na = M_Na / (2.0f * SW_M_NA), xi_w = M_H2O / (2.0f * SW_M_H2O);
  float xi_max = fminf(xi_na, xi_w);
  float xi_cand = sw_clampf(xi_max * k_arr * geom * dt, 0.0f, 0.5f * xi_max);
  float f_na_c = (2.0f * SW_M_NA * xi_cand) / M_Na;
  float f_w_c = (2.0f * SW_M_H2O * xi_cand) / M_H2O;
  if (!(f_na_c >= 1.0e-5f) || !(f_w_c >= 1.0e-5f)) return 0.0f;
  return xi_cand;
}
static __device__ __forceinline__ float sw_eval_face_rxn(
    float M_Na_rem_src, float M_H2O_rem_dst, float T_src, float T_dst,
    float M_Na_tot_src, float M_H2O_tot_dst, float A_eff, float Ea_R, float dt) {
  if (!(M_Na_rem_src > 1.0e-9f) || !(M_H2O_rem_dst > 1.0e-9f)) return 0.0f;
  float T_face = sw_clampf(0.5f * (T_src + T_dst), 200.0f, 4500.0f);
  float xi_na = M_Na_rem_src / (2.0f * SW_M_NA), xi_w = M_H2O_rem_dst / (2.0f * SW_M_H2O);
  float xi_rem = fminf(xi_na, xi_w), xi_cap = 0.08333333f * xi_rem;
  float k_arr = sw_arrhenius_rate(T_face, A_eff, Ea_R);
  float geom = (2.0f * fminf(M_Na_rem_src, M_H2O_rem_dst)) / fmaxf(M_Na_rem_src + M_H2O_rem_dst, 1.0e-9f);
  float xi_cand = sw_clampf(xi_rem * k_arr * geom * dt, 0.0f, xi_cap);
  if (!((2.0f * SW_M_NA * xi_cand) >= 1.0e-5f * M_Na_tot_src) ||
      !((2.0f * SW_M_H2O * xi_cand) >= 1.0e-5f * M_H2O_tot_dst)) return 0.0f;
  return xi_cand;
}
static __device__ __forceinline__ float4 sw_compute_vis_rgba(float4 sp, float m_tot, float T_p, float am, float av, float q_rxn) {
  float inv_m = 1.0f / fmaxf(m_tot, 1.0e-9f);
  float f_na = sp.x * inv_m, f_h2o = sp.y * inv_m, f_naoh = sp.z * inv_m, f_h2 = sp.w * inv_m;
  float3 col_na = sw_v3mix(make_float3(0.84f, 0.86f, 0.90f), make_float3(0.94f, 0.88f, 0.78f), am);
  float3 col_h2o = sw_v3mix(make_float3(0.08f, 0.42f, 0.78f), make_float3(0.80f, 0.94f, 1.00f), av);
  float3 col_naoh = make_float3(0.92f, 0.94f, 0.96f), col_h2 = make_float3(0.65f, 0.96f, 1.00f);
  float3 col = sw_v3add(sw_v3add(sw_v3mul(col_na, f_na), sw_v3mul(col_h2o, f_h2o)),
                        sw_v3add(sw_v3mul(col_naoh, f_naoh), sw_v3mul(col_h2, f_h2)));
  col = sw_v3mix(col, col_h2, sw_clampf(f_h2 * 30.0f, 0.0f, 0.85f));
  float g_th = sw_clampf((T_p - 460.0f) / 720.0f, 0.0f, 1.0f);
  float g_rxn = sw_clampf(q_rxn / fmaxf(m_tot * 1.5e5f, 1.0f), 0.0f, 1.0f);
  float em = sw_clampf(fmaxf(g_th, g_rxn), 0.0f, 1.0f);
  float3 bb_lo = make_float3(1.0f, 0.36f, 0.06f), bb_mid = make_float3(1.0f, 0.78f, 0.24f), bb_hi = make_float3(1.0f, 0.97f, 0.88f);
  float3 bb = (em < 0.5f) ? sw_v3mix(bb_lo, bb_mid, em * 2.0f) : sw_v3mix(bb_mid, bb_hi, (em - 0.5f) * 2.0f);
  col = sw_v3mix(col, bb, em);
  return make_float4(col.x, col.y, col.z, em);
}

extern "C" __global__ void sw_cell_clear_cuda(
    SwParamsCuda sw, uint32_t* __restrict__ cell_counts, uint32_t* __restrict__ active_meta,
    uint32_t* __restrict__ cell_active_id, uint32_t* __restrict__ sorted_pidx) {
  uint32_t i = blockIdx.x * blockDim.x + threadIdx.x;
  uint32_t gn = (sw.u0.z > 32u) ? 32u : sw.u0.z, n_grid = gn * gn * gn, cap = sw.u0.x;
  if (i == 0u) { active_meta[0u] = 0u; active_meta[1u] = 1u; active_meta[2u] = 1u; active_meta[3u] = 0u; }
  if (i < n_grid) { cell_counts[i] = 0u; cell_active_id[i] = 0xffffffffu; }
  if (i < cap) sorted_pidx[i] = 0xffffffffu;
}

extern "C" __global__ void sw_cell_count_cuda(
    SwParamsCuda sw, const float4* __restrict__ p_soa,
    uint32_t* __restrict__ cell_counts, uint32_t* __restrict__ active_meta) {
  uint32_t pi = blockIdx.x * blockDim.x + threadIdx.x;
  uint32_t gn = (sw.u0.z > 32u) ? 32u : sw.u0.z;
  if (pi >= sw.u0.x || gn < 4u) return;
  float4 pm = p_soa[pi]; if (pm.w <= 0.0f) return;
  float inv_dx = sw.u1.z;
  float gx = sw_clampf(pm.x * inv_dx, 1.1f, float(gn) - 2.1f);
  float gy = sw_clampf(pm.y * inv_dx, 1.1f, float(gn) - 2.1f);
  float gz = sw_clampf(pm.z * inv_dx, 1.1f, float(gn) - 2.1f);
  uint32_t bx = uint32_t(sw_clampi(int(floorf(gx - 0.5f)), 0, int(gn) - 3));
  uint32_t by = uint32_t(sw_clampi(int(floorf(gy - 0.5f)), 0, int(gn) - 3));
  uint32_t bz = uint32_t(sw_clampi(int(floorf(gz - 0.5f)), 0, int(gn) - 3));
  uint32_t cid = (bz * gn + by) * gn + bx;
  uint32_t prev = atomicAdd(&cell_counts[cid], 1u);
  if (prev == 256u) atomicOr(&active_meta[3u], 1u);
}

extern "C" __global__ void sw_scan_blocks_cuda(
    SwParamsCuda sw, const uint32_t* __restrict__ cell_counts, uint32_t* __restrict__ cell_offsets,
    uint32_t* __restrict__ cell_active_id, uint32_t* __restrict__ block_sums) {
  __shared__ uint32_t scan_p[256], scan_a[256], grp_p[32], grp_a[32];
  uint32_t tid = threadIdx.x, gn = (sw.u0.z > 32u) ? 32u : sw.u0.z, n = gn * gn * gn;
  uint32_t nb_raw = (n + 511u) / 512u, nb = (nb_raw > 64u) ? 64u : nb_raw, base = blockIdx.x * 512u;
  if (blockIdx.x >= nb) return;
  uint32_t i0 = base + tid * 2u, i1 = i0 + 1u;
  uint32_t c0 = (i0 < n) ? cell_counts[i0] : 0u, c1 = (i1 < n) ? cell_counts[i1] : 0u;
  uint32_t a0 = (c0 > 0u) ? 1u : 0u, a1 = (c1 > 0u) ? 1u : 0u;
  scan_p[tid] = c0 + c1; scan_a[tid] = a0 + a1;
  __syncthreads();
  if (tid < 32u) {
    uint32_t rp = 0u, ra = 0u, gb = tid * 8u;
    for (uint32_t k = 0u; k < 8u; ++k) {
      uint32_t vp = scan_p[gb + k]; scan_p[gb + k] = rp; rp += vp;
      uint32_t va = scan_a[gb + k]; scan_a[gb + k] = ra; ra += va;
    }
    grp_p[tid] = rp; grp_a[tid] = ra;
  }
  __syncthreads();
  if (tid == 0u) {
    uint32_t tp = 0u, ta = 0u;
    for (uint32_t g = 0u; g < 32u; ++g) {
      uint32_t vp = grp_p[g]; grp_p[g] = tp; tp += vp;
      uint32_t va = grp_a[g]; grp_a[g] = ta; ta += va;
    }
    block_sums[blockIdx.x] = tp; block_sums[nb + blockIdx.x] = ta;
  }
  __syncthreads();
  uint32_t op = grp_p[tid >> 3u] + scan_p[tid], oa = grp_a[tid >> 3u] + scan_a[tid];
  if (i0 < n) { cell_offsets[i0] = op; cell_active_id[i0] = (a0 > 0u) ? oa : 0xffffffffu; }
  if (i1 < n) { cell_offsets[i1] = op + c0; cell_active_id[i1] = (a1 > 0u) ? (oa + a0) : 0xffffffffu; }
}

extern "C" __global__ void sw_scan_tops_cuda(
    SwParamsCuda sw, const uint32_t* __restrict__ cell_counts, const uint32_t* __restrict__ block_sums,
    uint32_t* __restrict__ cell_offsets, uint32_t* __restrict__ cell_cursors,
    uint32_t* __restrict__ cell_active_id, uint32_t* __restrict__ active_cids, uint32_t* __restrict__ active_meta) {
  __shared__ uint32_t top_p[64], top_a[64], top_total_active;
  uint32_t tid = threadIdx.x, gn = (sw.u0.z > 32u) ? 32u : sw.u0.z, n = gn * gn * gn;
  uint32_t nb_raw = (n + 511u) / 512u, nb = (nb_raw > 64u) ? 64u : nb_raw;
  if (tid < nb && tid < 64u) top_p[tid] = block_sums[tid];
  if (tid >= 64u && (tid - 64u) < nb) top_a[tid - 64u] = block_sums[nb + (tid - 64u)];
  __syncthreads();
  if (tid == 0u) { uint32_t sp = 0u; for (uint32_t b = 0u; b < nb; ++b) { uint32_t v = top_p[b]; top_p[b] = sp; sp += v; } }
  if (tid == 1u) { uint32_t sa = 0u; for (uint32_t b = 0u; b < nb; ++b) { uint32_t v = top_a[b]; top_a[b] = sa; sa += v; } top_total_active = sa; }
  __syncthreads();
  if (blockIdx.x == 0u && tid == 0u) { active_meta[0u] = top_total_active; active_meta[1u] = 1u; active_meta[2u] = 1u; }
  if (blockIdx.x >= nb) return;
  uint32_t p_add = top_p[blockIdx.x], a_add = top_a[blockIdx.x], base = blockIdx.x * 512u;
  for (uint32_t k = 0u; k < 4u; ++k) {
    uint32_t idx = base + tid + k * 128u;
    if (idx < n) {
      uint32_t off = cell_offsets[idx] + p_add;
      cell_offsets[idx] = off; cell_cursors[idx] = off;
      if (cell_counts[idx] > 0u) {
        uint32_t aid = cell_active_id[idx] + a_add;
        cell_active_id[idx] = aid;
        if (aid < n) active_cids[aid] = idx;
      }
    }
  }
}

extern "C" __global__ void sw_scatter_sort_cuda(
    SwParamsCuda sw, const float4* __restrict__ p_soa,
    uint32_t* __restrict__ cell_cursors, uint32_t* __restrict__ sorted_pidx) {
  uint32_t pi = blockIdx.x * blockDim.x + threadIdx.x, cap = sw.u0.x;
  uint32_t gn = (sw.u0.z > 32u) ? 32u : sw.u0.z;
  if (pi >= cap || gn < 4u) return;
  float4 pm = p_soa[pi]; if (pm.w <= 0.0f) return;
  float inv_dx = sw.u1.z;
  float gx = sw_clampf(pm.x * inv_dx, 1.1f, float(gn) - 2.1f);
  float gy = sw_clampf(pm.y * inv_dx, 1.1f, float(gn) - 2.1f);
  float gz = sw_clampf(pm.z * inv_dx, 1.1f, float(gn) - 2.1f);
  uint32_t bx = uint32_t(sw_clampi(int(floorf(gx - 0.5f)), 0, int(gn) - 3));
  uint32_t by = uint32_t(sw_clampi(int(floorf(gy - 0.5f)), 0, int(gn) - 3));
  uint32_t bz = uint32_t(sw_clampi(int(floorf(gz - 0.5f)), 0, int(gn) - 3));
  uint32_t cid = (bz * gn + by) * gn + bx;
  uint32_t slot = atomicAdd(&cell_cursors[cid], 1u);
  if (slot < cap) sorted_pidx[slot] = pi;
}

extern "C" __global__ void sw_overflow_sort_cuda(
    SwParamsCuda sw, const uint32_t* __restrict__ active_meta, const uint32_t* __restrict__ active_cids,
    const uint32_t* __restrict__ cell_offsets, const uint32_t* __restrict__ cell_counts, uint32_t* __restrict__ sorted_pidx) {
  if (active_meta[3u] == 0u) return;
  uint32_t n_act = active_meta[0u], cap = sw.u0.x, tid = threadIdx.x;
  __shared__ uint32_t sh_ovf_sort[256];
  for (uint32_t aid = blockIdx.x; aid < n_act; aid += gridDim.x) {
    uint32_t cid = active_cids[aid], start = cell_offsets[cid], cnt = cell_counts[cid];
    if (cnt <= 256u || start > cap || cnt > cap - start) continue;
    for (uint32_t tb = 0u; tb < cnt; tb += 256u) {
      uint32_t tlen = (cnt - tb < 256u) ? (cnt - tb) : 256u;
      for (uint32_t l = tid; l < 256u; l += 64u) {
        sh_ovf_sort[l] = (l < tlen) ? sorted_pidx[start + tb + l] : 0xffffffffu;
      }
      __syncthreads();
      for (uint32_t k = 2u; k <= 256u; k <<= 1u) {
        for (uint32_t j = k >> 1u; j > 0u; j >>= 1u) {
          uint32_t lo_m = j - 1u;
          for (uint32_t p = tid; p < 128u; p += 64u) {
            uint32_t i0 = ((p & ~lo_m) << 1u) | (p & lo_m), i1 = i0 | j;
            uint32_t v0 = sh_ovf_sort[i0], v1 = sh_ovf_sort[i1]; bool asc = ((i0 & k) == 0u);
            if ((asc && v0 > v1) || (!asc && v0 < v1)) { sh_ovf_sort[i0] = v1; sh_ovf_sort[i1] = v0; }
          }
          __syncthreads();
        }
      }
      for (uint32_t l = tid; l < tlen; l += 64u) sorted_pidx[start + tb + l] = sh_ovf_sort[l];
      __syncthreads();
    }
    uint32_t n_pad = 256u; while (n_pad < cnt) n_pad <<= 1u;
    for (uint32_t p = 256u; p < n_pad; p <<= 1u) {
      for (uint32_t k = p; k >= 1u; k >>= 1u) {
        uint32_t j_lo = (k == p) ? 0u : k, j_hi = cnt - k, k2 = k << 1u;
        for (uint32_t j = j_lo + tid * k2; j < j_hi; j += 64u * k2) {
          for (uint32_t ii = 0u; ii < k; ++ii) {
            uint32_t idx = j + ii; if (idx + k >= cnt) break;
            if ((idx / (p << 1u)) == ((idx + k) / (p << 1u))) {
              uint32_t a = sorted_pidx[start + idx], b = sorted_pidx[start + idx + k];
              if (a > b) { sorted_pidx[start + idx] = b; sorted_pidx[start + idx + k] = a; }
            }
          }
        }
        __syncthreads();
      }
    }
  }
}

extern "C" __global__ void sw_cell_reduce_p2g_react_cuda(
    SwParamsCuda sw, const uint32_t* __restrict__ active_cids, const uint32_t* __restrict__ cell_offsets,
    const uint32_t* __restrict__ cell_counts, const uint32_t* __restrict__ sorted_pidx,
    const float4* __restrict__ p_soa, SwCornerCuda* __restrict__ cell_corners, float4* __restrict__ cell_chem) {
  __shared__ uint32_t sh_cid, sh_start, sh_cnt, sh_pidx[256];
  __shared__ float4 sh_rxn, sh_fpos_m[32], sh_mv_eth[32], sh_a0_cp[32], sh_a1_h2[32], sh_a2_st[32];
  __shared__ float4 sh_red0_s[32], sh_red0_c[32], sh_red1_s[32], sh_red1_c[32];
  uint32_t aid = blockIdx.x, tid = threadIdx.x;
  if (tid == 0u) { uint32_t c0 = active_cids[aid]; sh_cid = c0; sh_start = cell_offsets[c0]; sh_cnt = cell_counts[c0]; }
  __syncthreads();
  uint32_t cid = sh_cid, start = sh_start, cnt = sh_cnt;
  uint32_t cap = sw.u0.x, gn = (sw.u0.z > 32u) ? 32u : sw.u0.z, flags = sw.u0.w;
  if (cnt == 0u || gn < 4u) return;
  uint32_t n_grid = gn * gn * gn, rxn_cap = (sw.u7.z > 0u) ? sw.u7.z : n_grid;
  bool use_sram = (cnt <= 256u) && (start <= cap) && (cnt <= cap - start);
  if (use_sram) {
    uint32_t n_pad = 1u; while (n_pad < cnt) n_pad <<= 1u;
    for (uint32_t idx = tid; idx < n_pad; idx += 32u) sh_pidx[idx] = (idx < cnt) ? sorted_pidx[start + idx] : 0xffffffffu;
    __syncthreads();
    if (cnt > 1u) {
      for (uint32_t k = 2u; k <= n_pad; k <<= 1u) {
        for (uint32_t j = k >> 1u; j > 0u; j >>= 1u) {
          uint32_t lo_mask = j - 1u;
          for (uint32_t p = tid; p < (n_pad >> 1u); p += 32u) {
            uint32_t idx = ((p & ~lo_mask) << 1u) | (p & lo_mask), ixj = idx | j;
            uint32_t vi = sh_pidx[idx], vj = sh_pidx[ixj]; bool asc = ((idx & k) == 0u);
            if ((asc && vi > vj) || (!asc && vi < vj)) { sh_pidx[idx] = vj; sh_pidx[ixj] = vi; }
          }
          __syncthreads();
        }
      }
    }
  }
  float4 sp_s = make_float4(0.0f, 0.0f, 0.0f, 0.0f), sp_c = sp_s;
  float c_s = 0.0f, c_c = 0.0f, eth_s = 0.0f, eth_c = 0.0f, tmax_c = 0.0f;
  for (uint32_t base = 0u; base < cnt; base += 32u) {
    if (base + tid < cnt) {
      uint32_t pi = use_sram ? sh_pidx[base + tid] : ((start + base + tid < cap) ? sorted_pidx[start + base + tid] : cap);
      if (pi < cap) {
        float4 sp = p_soa[2u * cap + pi]; float T_p = p_soa[cap + pi].w;
        float cp_p = sw_species_cp(sp), e_p = cp_p * T_p;
        float tx = sw_fadd_rn(sp_s.x, sp.x); sp_c.x = sw_fadd_rn(sp_c.x, (fabsf(sp_s.x) >= fabsf(sp.x)) ? sw_fadd_rn(sw_fsub_rn(sp_s.x, tx), sp.x) : sw_fadd_rn(sw_fsub_rn(sp.x, tx), sp_s.x)); sp_s.x = tx;
        float ty = sw_fadd_rn(sp_s.y, sp.y); sp_c.y = sw_fadd_rn(sp_c.y, (fabsf(sp_s.y) >= fabsf(sp.y)) ? sw_fadd_rn(sw_fsub_rn(sp_s.y, ty), sp.y) : sw_fadd_rn(sw_fsub_rn(sp.y, ty), sp_s.y)); sp_s.y = ty;
        float tz = sw_fadd_rn(sp_s.z, sp.z); sp_c.z = sw_fadd_rn(sp_c.z, (fabsf(sp_s.z) >= fabsf(sp.z)) ? sw_fadd_rn(sw_fsub_rn(sp_s.z, tz), sp.z) : sw_fadd_rn(sw_fsub_rn(sp.z, tz), sp_s.z)); sp_s.z = tz;
        float tw = sw_fadd_rn(sp_s.w, sp.w); sp_c.w = sw_fadd_rn(sp_c.w, (fabsf(sp_s.w) >= fabsf(sp.w)) ? sw_fadd_rn(sw_fsub_rn(sp_s.w, tw), sp.w) : sw_fadd_rn(sw_fsub_rn(sp.w, tw), sp_s.w)); sp_s.w = tw;
        float tc = sw_fadd_rn(c_s, cp_p); c_c = sw_fadd_rn(c_c, (fabsf(c_s) >= fabsf(cp_p)) ? sw_fadd_rn(sw_fsub_rn(c_s, tc), cp_p) : sw_fadd_rn(sw_fsub_rn(cp_p, tc), c_s)); c_s = tc;
        float te = sw_fadd_rn(eth_s, e_p); eth_c = sw_fadd_rn(eth_c, (fabsf(eth_s) >= fabsf(e_p)) ? sw_fadd_rn(sw_fsub_rn(eth_s, te), e_p) : sw_fadd_rn(sw_fsub_rn(e_p, te), eth_s)); eth_s = te;
        tmax_c = fmaxf(tmax_c, T_p);
      }
    }
  }
  sh_red0_s[tid] = sp_s; sh_red0_c[tid] = sp_c;
  sh_red1_s[tid] = make_float4(c_s, eth_s, tmax_c, 0.0f); sh_red1_c[tid] = make_float4(c_c, eth_c, 0.0f, 0.0f);
  __syncthreads();
  for (uint32_t s = 16u; s > 0u; s >>= 1u) {
    if (tid < s) {
      float4 as = sh_red0_s[tid], bs = sh_red0_s[tid + s], ac = sh_red0_c[tid], bc = sh_red0_c[tid + s];
      float tx = sw_fadd_rn(as.x, bs.x); float dx0 = (fabsf(as.x) >= fabsf(bs.x)) ? sw_fadd_rn(sw_fsub_rn(as.x, tx), bs.x) : sw_fadd_rn(sw_fsub_rn(bs.x, tx), as.x);
      float ty = sw_fadd_rn(as.y, bs.y); float dy0 = (fabsf(as.y) >= fabsf(bs.y)) ? sw_fadd_rn(sw_fsub_rn(as.y, ty), bs.y) : sw_fadd_rn(sw_fsub_rn(bs.y, ty), as.y);
      float tz = sw_fadd_rn(as.z, bs.z); float dz0 = (fabsf(as.z) >= fabsf(bs.z)) ? sw_fadd_rn(sw_fsub_rn(as.z, tz), bs.z) : sw_fadd_rn(sw_fsub_rn(bs.z, tz), as.z);
      float tw = sw_fadd_rn(as.w, bs.w); float dw0 = (fabsf(as.w) >= fabsf(bs.w)) ? sw_fadd_rn(sw_fsub_rn(as.w, tw), bs.w) : sw_fadd_rn(sw_fsub_rn(bs.w, tw), as.w);
      sh_red0_s[tid] = make_float4(tx, ty, tz, tw);
      sh_red0_c[tid] = make_float4(ac.x + bc.x + dx0, ac.y + bc.y + dy0, ac.z + bc.z + dz0, ac.w + bc.w + dw0);
      float4 r1a = sh_red1_s[tid], r1b = sh_red1_s[tid + s], rc_a = sh_red1_c[tid], rc_b = sh_red1_c[tid + s];
      float tc = sw_fadd_rn(r1a.x, r1b.x); float dc = (fabsf(r1a.x) >= fabsf(r1b.x)) ? sw_fadd_rn(sw_fsub_rn(r1a.x, tc), r1b.x) : sw_fadd_rn(sw_fsub_rn(r1b.x, tc), r1a.x);
      float te = sw_fadd_rn(r1a.y, r1b.y); float de = (fabsf(r1a.y) >= fabsf(r1b.y)) ? sw_fadd_rn(sw_fsub_rn(r1a.y, te), r1b.y) : sw_fadd_rn(sw_fsub_rn(r1b.y, te), r1a.y);
      sh_red1_s[tid] = make_float4(tc, te, fmaxf(r1a.z, r1b.z), 0.0f);
      sh_red1_c[tid] = make_float4(rc_a.x + rc_b.x + dc, rc_a.y + rc_b.y + de, 0.0f, 0.0f);
    }
    __syncthreads();
  }
  float dt = sw.u1.x;
  if (tid == 0u) {
    float M_Na = sh_red0_s[0u].x + sh_red0_c[0u].x, M_H2O = sh_red0_s[0u].y + sh_red0_c[0u].y;
    float M_NaOH = sh_red0_s[0u].z + sh_red0_c[0u].z, M_H2 = sh_red0_s[0u].w + sh_red0_c[0u].w;
    float M_tot = M_Na + M_H2O + M_NaOH + M_H2;
    float C_cell = sh_red1_s[0u].x + sh_red1_c[0u].x, E_cell = sh_red1_s[0u].y + sh_red1_c[0u].y;
    float T_cell = (C_cell > 1.0e-6f) ? sw_clampf(E_cell / C_cell, 200.0f, 4500.0f) : sw.u6.x;
    float T_rxn = sw_clampf(0.5f * (T_cell + fmaxf(T_cell, sh_red1_s[0u].z)), 200.0f, 4500.0f);
    float f_Na = 0.0f, f_H2O = 0.0f, q_flare_kg = 0.0f, xi = 0.0f;
    if ((flags & 4u) != 0u && M_Na > 1.0e-9f && M_H2O > 1.0e-9f) {
      float k_arr = sw_arrhenius_rate(T_rxn, sw.u6.z * sw.u2.w, sw.u3.x);
      float geom = (2.0f * fminf(M_Na, M_H2O)) / fmaxf(M_Na + M_H2O, 1.0e-9f);
      float xi_na = M_Na / (2.0f * SW_M_NA), xi_w = M_H2O / (2.0f * SW_M_H2O);
      float xi_max = fminf(xi_na, xi_w);
      float xi_cand = sw_clampf(xi_max * k_arr * geom * dt, 0.0f, 0.5f * xi_max);
      float f_na_raw = fminf(0.5f, (2.0f * SW_M_NA * xi_cand) / M_Na);
      float f_w_raw = fminf(0.5f, (2.0f * SW_M_H2O * xi_cand) / M_H2O);
      if (f_na_raw >= 1.0e-5f && f_w_raw >= 1.0e-5f) {
        if (xi_na <= xi_w) {
          f_Na = f_na_raw;
          f_H2O = fminf(0.5f, (f_Na * (M_Na / M_H2O)) * SW_RATIO_W_NA);
          xi = (f_Na * M_Na) / (2.0f * SW_M_NA);
        } else {
          f_H2O = f_w_raw;
          f_Na = fminf(0.5f, (f_H2O * (M_H2O / M_Na)) * SW_RATIO_NA_W);
          xi = (f_H2O * M_H2O) / (2.0f * SW_M_H2O);
        }
      }
    }
    float t_ign = sw_t_ign_h2(sw.u7.y);
    if ((flags & 1u) != 0u && T_rxn > t_ign && M_H2 > 1.0e-9f && (M_Na + M_H2O) < 0.35f * M_tot) {
      q_flare_kg = sw_h2_flare_rate(T_rxn, t_ign, 1.0f) * 2.5e6f * dt;
    }
    float4 rxn_v = make_float4(f_Na, f_H2O, q_flare_kg, xi);
    sh_rxn = rxn_v; if (aid < rxn_cap) cell_chem[aid] = make_float4(M_Na, M_H2O, T_rxn, q_flare_kg);
  }
  __syncthreads();
  float4 rxn_info = sh_rxn;
  uint32_t bx = cid % gn, by = (cid / gn) % gn, bz = cid / (gn * gn);
  float dx = sw.u1.y, inv_dx = sw.u1.z, s_dx = -4.0f * dt * inv_dx;
  float k_na = sw.u3.z, mu_na = sw.u3.w, k_w = sw.u4.x, r_h2 = sw.u4.y, r_st = sw.u4.z, dh_rxn = sw.u3.y;
  float cfl_v2 = (dx / fmaxf(dt, 1.0e-5f)) * (dx / fmaxf(dt, 1.0e-5f));
  int a_off = int(tid % 3u), b_off = int((tid / 3u) % 3u), c_off = int(tid / 9u);
  float fa_off = float(a_off), fb_off = float(b_off), fc_off = float(c_off);
  float ka0 = (a_off == 1) ? 0.75f : 0.0f, ka1 = (a_off == 1) ? -1.0f : 0.5f, ka2 = 1.5f - 0.5f * fa_off;
  float kb0 = (b_off == 1) ? 0.75f : 0.0f, kb1 = (b_off == 1) ? -1.0f : 0.5f, kb2 = 1.5f - 0.5f * fb_off;
  float kc0 = (c_off == 1) ? 0.75f : 0.0f, kc1 = (c_off == 1) ? -1.0f : 0.5f, kc2 = 1.5f - 0.5f * fc_off;
  float m_acc = 0.0f, px_acc = 0.0f, py_acc = 0.0f, pz_acc = 0.0f, eth_acc = 0.0f, cp_acc = 0.0f;
  float h2_acc = 0.0f, st_acc = 0.0f;
  for (uint32_t base = 0u; base < cnt; base += 32u) {
    uint32_t chunk = (cnt - base < 32u) ? (cnt - base) : 32u;
    if (tid < chunk) {
      uint32_t pi = use_sram ? sh_pidx[base + tid] : ((start + base + tid < cap) ? sorted_pidx[start + base + tid] : cap);
      if (pi < cap) {
        float4 pos_m = p_soa[pi]; float mass = pos_m.w;
        if (mass > 0.0f) {
          float4 vel_T = p_soa[cap + pi], sp = p_soa[2u * cap + pi], ph = p_soa[3u * cap + pi];
          float4 f0_j = p_soa[4u * cap + pi], f1_pl = p_soa[5u * cap + pi], f2_v0 = p_soa[6u * cap + pi];
          float3 f0 = make_float3(f0_j.x, f0_j.y, f0_j.z), f1 = make_float3(f1_pl.x, f1_pl.y, f1_pl.z), f2 = make_float3(f2_v0.x, f2_v0.y, f2_v0.z);
          float3 c0 = make_float3(p_soa[7u * cap + pi].x, p_soa[7u * cap + pi].y, p_soa[7u * cap + pi].z);
          float3 c1 = make_float3(p_soa[8u * cap + pi].x, p_soa[8u * cap + pi].y, p_soa[8u * cap + pi].z);
          float3 c2 = make_float3(p_soa[9u * cap + pi].x, p_soa[9u * cap + pi].y, p_soa[9u * cap + pi].z);
          float vol0 = fmaxf(1.0e-7f, f2_v0.w);
          float det_f = sw_v3dot(f0, sw_v3cross(f1, f2));
          float J = (det_f > 0.05f) ? sw_clampf(det_f, 0.45f, 2.2f) : 0.5f;
          float inv_m = 1.0f / mass, am = sw_clampf(ph.x, 0.0f, 1.0f), av = sw_clampf(ph.y, 0.0f, 1.0f);
          float y_na_s = (sp.x * inv_m) * (1.0f - am), y_na_l = (sp.x * inv_m) * am, y_liq = (sp.y * (1.0f - av) + sp.z) * inv_m;
          float p_na = float(sw_sodium_iso_pressure(J, k_na));
          float p_w = fmaxf(0.0f, float(sw_water_tait_pressure(J, k_w)));
          float dm_inst = sp.x * rxn_info.x + sp.y * rxn_info.y;
          float m_h2_eff = sp.w + dm_inst * SW_R_H2, m_st_eff = sp.y * av;
          float cp_p = sw_species_cp(sp);
          float T_eff = sw_clampf(vel_T.w + (dm_inst / SW_M_RXN) * dh_rxn / cp_p, 200.0f, 4500.0f);
          float v_cur = fmaxf(vol0 * J, 1.0e-7f);
          float p_gas_raw = float(sw_gas_ideal_pressure(m_h2_eff / v_cur, r_h2, T_eff)) +
                            float(sw_gas_ideal_pressure(m_st_eff / v_cur, r_st, T_eff));
          float p_gas = fminf(fmaxf(0.0f, p_gas_raw), fminf(3.5e5f, 0.04f * (mass / vol0) * cfl_v2));
          float p_iso = y_na_s * p_na + y_na_l * fminf(p_na, 0.0f) - y_liq * p_w - p_gas;
          float b00 = f0.x*f0.x + f1.x*f1.x + f2.x*f2.x, b11 = f0.y*f0.y + f1.y*f1.y + f2.y*f2.y, b22 = f0.z*f0.z + f1.z*f1.z + f2.z*f2.z;
          float b01 = f0.x*f0.y + f1.x*f1.y + f2.x*f2.y, b02 = f0.x*f0.z + f1.x*f1.z + f2.x*f2.z, b12 = f0.y*f0.z + f1.y*f1.z + f2.y*f2.z;
          float gj = (y_na_s * mu_na) * powf(J, -2.0f / 3.0f);
          float p_minus = p_iso - (b00 + b11 + b22) * gj * (1.0f / 3.0f);
          float mu_v = (1.0f - y_na_s) * fminf(k_w * dt * 0.15f, 250.0f);
          float t01 = gj * b01 + mu_v * (c0.y + c1.x), t02 = gj * b02 + mu_v * (c0.z + c2.x), t12 = gj * b12 + mu_v * (c1.z + c2.y);
          float3 tau0 = make_float3(p_minus + gj * b00 + mu_v * (2.0f * c0.x), t01, t02);
          float3 tau1 = make_float3(t01, p_minus + gj * b11 + mu_v * (2.0f * c1.y), t12);
          float3 tau2 = make_float3(t02, t12, p_minus + gj * b22 + mu_v * (2.0f * c2.z));
          float3 A0 = sw_v3add(sw_v3mul(c0, mass * dx), sw_v3mul(tau0, vol0 * s_dx));
          float3 A1 = sw_v3add(sw_v3mul(c1, mass * dx), sw_v3mul(tau1, vol0 * s_dx));
          float3 A2 = sw_v3add(sw_v3mul(c2, mass * dx), sw_v3mul(tau2, vol0 * s_dx));
          float gx = sw_clampf(pos_m.x * inv_dx, 1.1f, float(gn) - 2.1f);
          float gy = sw_clampf(pos_m.y * inv_dx, 1.1f, float(gn) - 2.1f);
          float gz = sw_clampf(pos_m.z * inv_dx, 1.1f, float(gn) - 2.1f);
          sh_fpos_m[tid] = make_float4(gx - float(bx), gy - float(by), gz - float(bz), mass);
          sh_mv_eth[tid] = make_float4(mass * vel_T.x, mass * vel_T.y, mass * vel_T.z, cp_p * vel_T.w);
          sh_a0_cp[tid] = make_float4(A0.x, A0.y, A0.z, cp_p);
          sh_a1_h2[tid] = make_float4(A1.x, A1.y, A1.z, m_h2_eff);
          sh_a2_st[tid] = make_float4(A2.x, A2.y, A2.z, m_st_eff);
        } else { sh_fpos_m[tid] = make_float4(0.0f, 0.0f, 0.0f, 0.0f); }
      } else { sh_fpos_m[tid] = make_float4(0.0f, 0.0f, 0.0f, 0.0f); }
    }
    __syncthreads();
    if (tid < 27u) {
      for (uint32_t k = 0u; k < chunk; ++k) {
        float4 fm = sh_fpos_m[k]; float mass = fm.w;
        if (mass <= 0.0f) continue;
        float da = fm.x - ka2, db = fm.y - kb2, dc = fm.z - kc2;
        float w = (ka0 + ka1 * da * da) * (kb0 + kb1 * db * db) * (kc0 + kc1 * dc * dc);
        if (w <= 0.0f) continue;
        float4 mv_e = sh_mv_eth[k], a0_c = sh_a0_cp[k], a1_h = sh_a1_h2[k], a2_s = sh_a2_st[k];
        float fx0 = fa_off - fm.x, fy0 = fb_off - fm.y, fz0 = fc_off - fm.z;
        float ax = mv_e.x + a0_c.x * fx0 + a1_h.x * fy0 + a2_s.x * fz0;
        float ay = mv_e.y + a0_c.y * fx0 + a1_h.y * fy0 + a2_s.y * fz0;
        float az = mv_e.z + a0_c.z * fx0 + a1_h.z * fy0 + a2_s.z * fz0;
        m_acc += w * mass; px_acc += w * ax; py_acc += w * ay; pz_acc += w * az;
        eth_acc += w * mv_e.w; cp_acc += w * a0_c.w;
        h2_acc += w * a1_h.w; st_acc += w * a2_s.w;
      }
    }
    __syncthreads();
  }
  if (tid < 27u) {
    SwCornerCuda c; c.px = px_acc; c.py = py_acc; c.pz = pz_acc; c.m = m_acc;
    c.eth = eth_acc; c.cp = cp_acc; c.h2 = h2_acc; c.st = st_acc;
    cell_corners[aid * 27u + tid] = c;
  }
}

extern "C" __global__ void sw_cell_face_react_cuda(
    SwParamsCuda sw, const uint32_t* __restrict__ active_meta, const uint32_t* __restrict__ active_cids,
    const uint32_t* __restrict__ cell_active_id, const float4* __restrict__ cell_chem, float4* __restrict__ cell_rxn) {
  uint32_t gn = (sw.u0.z > 32u) ? 32u : sw.u0.z;
  if (gn < 4u) return;
  uint32_t n_grid = gn * gn * gn, rxn_cap = (sw.u7.z > 0u) ? sw.u7.z : n_grid;
  uint32_t n_act = active_meta[0u];
  uint32_t max_aid = (n_act < rxn_cap) ? n_act : rxn_cap;
  if (max_aid > n_grid) max_aid = n_grid;
  uint32_t stride = (gridDim.x * blockDim.x > 0u) ? (gridDim.x * blockDim.x) : 1u;
  uint32_t gn_lim = gn - 2u, flags = sw.u0.w; float dt = sw.u1.x;
  float A_eff = sw.u6.z * sw.u2.w, Ea_R = sw.u3.x;
  for (uint32_t aid = blockIdx.x * blockDim.x + threadIdx.x; aid < max_aid; aid += stride) {
    uint32_t cid = active_cids[aid];
    uint32_t bx = cid % gn, by = (cid / gn) % gn, bz = cid / (gn * gn);
    float4 cr = cell_chem[aid]; float q_flare_kg = cr.w;
    if (bx >= gn_lim || by >= gn_lim || bz >= gn_lim) {
      cell_rxn[aid] = make_float4(0.0f, 0.0f, q_flare_kg, 0.0f);
      continue;
    }
    float M_Na_c = cr.x, M_H2O_c = cr.y, T_c = cr.z;
    float f_Na = 0.0f, f_H2O = 0.0f, xi_tot = 0.0f;
    if ((flags & 4u) != 0u && (M_Na_c > 1.0e-9f || M_H2O_c > 1.0e-9f)) {
      float xi_self_c = sw_eval_intra_rxn(M_Na_c, M_H2O_c, T_c, A_eff, Ea_R, dt);
      float dM_Na_tot = 2.0f * SW_M_NA * xi_self_c;
      float dM_H2O_tot = 2.0f * SW_M_H2O * xi_self_c;
      float M_Na_rem_c = fmaxf(0.0f, M_Na_c - dM_Na_tot);
      float M_H2O_rem_c = fmaxf(0.0f, M_H2O_c - dM_H2O_tot);
      uint32_t nbrs[6]; int nn = 0;
      if (bx > 0u)          nbrs[nn++] = cid - 1u;
      if (bx + 1u < gn_lim) nbrs[nn++] = cid + 1u;
      if (by > 0u)          nbrs[nn++] = cid - gn;
      if (by + 1u < gn_lim) nbrs[nn++] = cid + gn;
      if (bz > 0u)          nbrs[nn++] = cid - gn * gn;
      if (bz + 1u < gn_lim) nbrs[nn++] = cid + gn * gn;
      for (int nb_i = 0; nb_i < nn; ++nb_i) {
        uint32_t naid = cell_active_id[nbrs[nb_i]];
        if (naid == 0xffffffffu || naid >= rxn_cap) continue;
        float4 nr = cell_chem[naid];
        float M_Na_n = nr.x, M_H2O_n = nr.y;
        if (!(M_Na_rem_c > 1.0e-9f && M_H2O_n > 1.0e-9f) && !(M_H2O_rem_c > 1.0e-9f && M_Na_n > 1.0e-9f)) continue;
        float T_n = nr.z;
        float xi_self_n = sw_eval_intra_rxn(M_Na_n, M_H2O_n, T_n, A_eff, Ea_R, dt);
        float M_Na_rem_n = fmaxf(0.0f, M_Na_n - 2.0f * SW_M_NA * xi_self_n);
        float M_H2O_rem_n = fmaxf(0.0f, M_H2O_n - 2.0f * SW_M_H2O * xi_self_n);
        if (M_Na_rem_c > 1.0e-9f && M_H2O_rem_n > 1.0e-9f) {
          dM_Na_tot += 2.0f * SW_M_NA * sw_eval_face_rxn(M_Na_rem_c, M_H2O_rem_n, T_c, T_n, M_Na_c, M_H2O_n, A_eff, Ea_R, dt);
        }
        if (M_H2O_rem_c > 1.0e-9f && M_Na_rem_n > 1.0e-9f) {
          dM_H2O_tot += 2.0f * SW_M_H2O * sw_eval_face_rxn(M_Na_rem_n, M_H2O_rem_c, T_n, T_c, M_Na_n, M_H2O_c, A_eff, Ea_R, dt);
        }
      }
      if (M_Na_c > 1.0e-9f && dM_Na_tot > 0.0f) f_Na = fminf(0.75f, dM_Na_tot / M_Na_c);
      if (M_H2O_c > 1.0e-9f && dM_H2O_tot > 0.0f) f_H2O = fminf(0.75f, dM_H2O_tot / M_H2O_c);
      xi_tot = (f_Na * M_Na_c + f_H2O * M_H2O_c) / SW_M_RXN;
    }
    cell_rxn[aid] = make_float4(f_Na, f_H2O, q_flare_kg, xi_tot);
  }
}

extern "C" __global__ void sw_node_collect_cuda(
    SwParamsCuda sw, const uint32_t* __restrict__ cell_active_id,
    const SwCornerCuda* __restrict__ cell_corners, float4* __restrict__ grid_a) {
  __shared__ uint32_t sh_aid[216];
  uint32_t gn = (sw.u0.z > 32u) ? 32u : sw.u0.z, n_grid = gn * gn * gn;
  if (gn < 4u) return;
  uint32_t lt = threadIdx.z * 16u + threadIdx.y * 4u + threadIdx.x;
  int gx0 = int(blockIdx.x * 4u), gy0 = int(blockIdx.y * 4u), gz0 = int(blockIdx.z * 4u), gn_lim = int(gn) - 2;
  for (uint32_t h = lt; h < 216u; h += 64u) {
    int hx = int(h % 6u), hy = int((h / 6u) % 6u), hz = int(h / 36u);
    int cx = gx0 + hx - 2, cy = gy0 + hy - 2, cz = gz0 + hz - 2;
    sh_aid[h] = (cx >= 0 && cy >= 0 && cz >= 0 && cx < gn_lim && cy < gn_lim && cz < gn_lim)
      ? cell_active_id[(uint32_t(cz) * gn + uint32_t(cy)) * gn + uint32_t(cx)] : 0xffffffffu;
  }
  __syncthreads();
  uint32_t ix = blockIdx.x * 4u + threadIdx.x, iy = blockIdx.y * 4u + threadIdx.y, iz = blockIdx.z * 4u + threadIdx.z;
  if (ix >= gn || iy >= gn || iz >= gn) return;
  uint32_t n_idx = (iz * gn + iy) * gn + ix;
  float m_acc = 0.0f, px_acc = 0.0f, py_acc = 0.0f, pz_acc = 0.0f, eth_acc = 0.0f, cp_acc = 0.0f;
  float h2_acc = 0.0f, st_acc = 0.0f;
  for (uint32_t dz_i = 0u; dz_i < 3u; ++dz_i) {
    uint32_t c_off = 2u - dz_i, hz_base = (threadIdx.z + dz_i) * 36u;
    for (uint32_t dy_i = 0u; dy_i < 3u; ++dy_i) {
      uint32_t b_off = 2u - dy_i, hy_base = hz_base + (threadIdx.y + dy_i) * 6u + threadIdx.x;
      for (uint32_t dx_i = 0u; dx_i < 3u; ++dx_i) {
        uint32_t aid = sh_aid[hy_base + dx_i];
        if (aid == 0xffffffffu) continue;
        uint32_t corner = (c_off * 3u + b_off) * 3u + (2u - dx_i);
        SwCornerCuda c = cell_corners[aid * 27u + corner];
        m_acc += c.m; px_acc += c.px; py_acc += c.py; pz_acc += c.pz;
        eth_acc += c.eth; cp_acc += c.cp; h2_acc += c.h2; st_acc += c.st;
      }
    }
  }
  float m = float(m_acc);
  if (!(m > 1.0e-12f)) {
    grid_a[n_idx] = make_float4(0.0f, 0.0f, 0.0f, sw.u6.x);
    grid_a[n_grid + n_idx] = make_float4(0.0f, 0.0f, 0.0f, 0.0f);
    return;
  }
  float vx = float(px_acc / m_acc), vy = float(py_acc / m_acc), vz = float(pz_acc / m_acc);
  if (sw_is_nonfinite(vx) || sw_is_nonfinite(vy) || sw_is_nonfinite(vz)) { vx = 0.0f; vy = 0.0f; vz = 0.0f; }
  float T_node = (cp_acc > 1.0e-6f) ? sw_clampf(eth_acc / cp_acc, 200.0f, 4500.0f) : sw.u6.x;
  grid_a[n_idx] = make_float4(vx, vy, vz, T_node);
  grid_a[n_grid + n_idx] = make_float4(m, cp_acc, sw_clampf(h2_acc / m, 0.0f, 1.0f), sw_clampf(st_acc / m, 0.0f, 1.0f));
}

extern "C" __global__ void sw_grid_update_thermal_cuda(
    SwParamsCuda sw, const float4* __restrict__ grid_a, float4* __restrict__ grid_b) {
  uint32_t gn = (sw.u0.z > 32u) ? 32u : sw.u0.z, n_grid = gn * gn * gn, flags = sw.u0.w;
  uint32_t ix = blockIdx.x * 4u + threadIdx.x, iy = blockIdx.y * 4u + threadIdx.y, iz = blockIdx.z * 4u + threadIdx.z;
  if (gn < 4u || ix >= gn || iy >= gn || iz >= gn) return;
  uint32_t n_idx = (iz * gn + iy) * gn + ix;
  float4 vt = grid_a[n_idx], ma = grid_a[n_grid + n_idx];
  float m = ma.x, C_i = ma.y, h2_f = ma.z, st_f = ma.w;
  if (!(m > 1.0e-12f)) {
    grid_b[n_idx] = make_float4(0.0f, 0.0f, 0.0f, sw.u6.x);
    grid_b[n_grid + n_idx] = make_float4(0.0f, 0.0f, 0.0f, 0.0f);
    return;
  }
  float dt = sw.u1.x, dx = sw.u1.y, g_y = sw.u1.w;
  float vx = vt.x, vy = vt.y, vz = vt.z;
  float phi_h2 = (h2_f * 150.0f) / (1.0f + h2_f * 150.0f), phi_st = (st_f * 15.0f) / (1.0f + st_f * 15.0f);
  vy += (g_y + 24.5f * fminf(1.0f, phi_h2 + 0.65f * phi_st)) * dt;
  if (sw.u6.w > 0.0f) { float dp = expf(-sw.u6.w * dt); vx *= dp; vy *= dp; vz *= dp; }
  float T_i = vt.w, dT_i = 0.0f;
  if ((flags & 2u) != 0u && C_i > 1.0e-6f) {
    float Gi = sw_node_conductance(m, C_i, dx, sw.u4.w), dE = 0.0f;
    uint32_t nbrs[6]; int n_nb = 0;
    if (ix > 0u)      nbrs[n_nb++] = n_idx - 1u;
    if (ix + 1u < gn) nbrs[n_nb++] = n_idx + 1u;
    if (iy > 0u)      nbrs[n_nb++] = n_idx - gn;
    if (iy + 1u < gn) nbrs[n_nb++] = n_idx + gn;
    if (iz > 0u)      nbrs[n_nb++] = n_idx - gn * gn;
    if (iz + 1u < gn) nbrs[n_nb++] = n_idx + gn * gn;
    for (int k = 0; k < n_nb; ++k) {
      uint32_t j = nbrs[k]; float4 maj = grid_a[n_grid + j];
      if (maj.x > 1.0e-12f && maj.y > 1.0e-6f) {
        float Gj = sw_node_conductance(maj.x, maj.y, dx, sw.u4.w);
        float Gij = (2.0f * Gi * Gj) / fmaxf(Gi + Gj, 1.0e-12f);
        float Gdt = fminf(Gij * dt, 0.10f * fminf(C_i, maj.y));
        dE += Gdt * (grid_a[j].w - T_i);
      }
    }
    float dT_raw = dE / C_i, T_new = sw_clampf(T_i + dT_raw, 200.0f, 4500.0f);
    dT_i = (T_new > 200.0f && T_new < 4500.0f) ? dT_raw : (T_new - T_i);
    T_i = T_new;
  }
  if (iy <= 2u && vy < 0.0f) { vy = 0.0f; vx *= 0.96f; vz *= 0.96f; }
  if (iy >= gn - 3u && vy > 0.0f) vy = 0.0f;
  if (ix <= 2u && vx < 0.0f) vx = 0.0f;
  if (ix >= gn - 3u && vx > 0.0f) vx = 0.0f;
  if (iz <= 2u && vz < 0.0f) vz = 0.0f;
  if (iz >= gn - 3u && vz > 0.0f) vz = 0.0f;
  float v_cap = fminf(40.0f, 0.45f * dx / fmaxf(dt, 1.0e-5f));
  float spd = sqrtf(vx*vx + vy*vy + vz*vz);
  if (spd > v_cap) { float s = v_cap / spd; vx *= s; vy *= s; vz *= s; }
  grid_b[n_idx] = make_float4(vx, vy, vz, T_i);
  grid_b[n_grid + n_idx] = make_float4(ma.x, ma.y, dT_i, ma.w);
}

extern "C" __global__ void sw_g2p_chem_update_cuda(
    SwParamsCuda sw, const float4* __restrict__ grid_b, const uint32_t* __restrict__ cell_active_id,
    const float4* __restrict__ cell_rxn, const uint32_t* __restrict__ sorted_pidx, float4* __restrict__ p_soa) {
  uint32_t si = blockIdx.x * blockDim.x + threadIdx.x, cap = sw.u0.x;
  uint32_t gn = (sw.u0.z > 32u) ? 32u : sw.u0.z;
  if (si >= cap || gn < 4u) return;
  uint32_t pi = sorted_pidx[si]; if (pi >= cap) return;
  float4 pos_m = p_soa[pi]; float m_tot = pos_m.w; if (m_tot <= 0.0f) return;
  uint32_t n_grid = gn * gn * gn, rxn_cap = (sw.u7.z > 0u) ? sw.u7.z : n_grid, flags = sw.u0.w;
  float dt = sw.u1.x, dx = sw.u1.y, inv_dx = sw.u1.z;
  float gx = sw_clampf(pos_m.x * inv_dx, 1.1f, float(gn) - 2.1f);
  float gy = sw_clampf(pos_m.y * inv_dx, 1.1f, float(gn) - 2.1f);
  float gz = sw_clampf(pos_m.z * inv_dx, 1.1f, float(gn) - 2.1f);
  int bx = sw_clampi(int(floorf(gx - 0.5f)), 0, int(gn) - 3);
  int by = sw_clampi(int(floorf(gy - 0.5f)), 0, int(gn) - 3);
  int bz = sw_clampi(int(floorf(gz - 0.5f)), 0, int(gn) - 3);
  uint32_t cid = (uint32_t(bz) * gn + uint32_t(by)) * gn + uint32_t(bx);
  float fx = gx - float(bx), fy = gy - float(by), fz = gz - float(bz);
  float3 wx = sw_bspline_w(fx), wy = sw_bspline_w(fy), wz = sw_bspline_w(fz);
  float wx_a[3] = { fmaxf(wx.x, 0.0f), fmaxf(wx.y, 0.0f), fmaxf(wx.z, 0.0f) };
  float wy_a[3] = { fmaxf(wy.x, 0.0f), fmaxf(wy.y, 0.0f), fmaxf(wy.z, 0.0f) };
  float wz_a[3] = { fmaxf(wz.x, 0.0f), fmaxf(wz.y, 0.0f), fmaxf(wz.z, 0.0f) };
  float wxd[3] = { wx_a[0]*(-fx)*4.0f*inv_dx, wx_a[1]*(1.0f-fx)*4.0f*inv_dx, wx_a[2]*(2.0f-fx)*4.0f*inv_dx };
  float wyd[3] = { wy_a[0]*(-fy)*4.0f*inv_dx, wy_a[1]*(1.0f-fy)*4.0f*inv_dx, wy_a[2]*(2.0f-fy)*4.0f*inv_dx };
  float wzd[3] = { wz_a[0]*(-fz)*4.0f*inv_dx, wz_a[1]*(1.0f-fz)*4.0f*inv_dx, wz_a[2]*(2.0f-fz)*4.0f*inv_dx };
  float3 v_new = make_float3(0.0f, 0.0f, 0.0f), c0 = v_new, c1 = v_new, c2 = v_new;
  float dt_grid = 0.0f;
  for (int c = 0; c < 3; ++c) {
    uint32_t zb = uint32_t(bz + c) * gn;
    float3 pv = make_float3(0.0f, 0.0f, 0.0f), pc0 = pv, pc1 = pv; float pdt = 0.0f;
    for (int b_i = 0; b_i < 3; ++b_i) {
      uint32_t rb = (zb + uint32_t(by + b_i)) * gn + uint32_t(bx);
      float4 g0 = grid_b[rb], g1 = grid_b[rb + 1u], g2 = grid_b[rb + 2u];
      float4 m0 = grid_b[n_grid + rb], m1 = grid_b[n_grid + rb + 1u], m2 = grid_b[n_grid + rb + 2u];
      float3 rv = make_float3(wx_a[0]*g0.x + wx_a[1]*g1.x + wx_a[2]*g2.x,
                              wx_a[0]*g0.y + wx_a[1]*g1.y + wx_a[2]*g2.y,
                              wx_a[0]*g0.z + wx_a[1]*g1.z + wx_a[2]*g2.z);
      float3 rc0 = make_float3(wxd[0]*g0.x + wxd[1]*g1.x + wxd[2]*g2.x,
                               wxd[0]*g0.y + wxd[1]*g1.y + wxd[2]*g2.y,
                               wxd[0]*g0.z + wxd[1]*g1.z + wxd[2]*g2.z);
      float wyb = wy_a[b_i];
      pv = sw_v3add(pv, sw_v3mul(rv, wyb)); pc0 = sw_v3add(pc0, sw_v3mul(rc0, wyb)); pc1 = sw_v3add(pc1, sw_v3mul(rv, wyd[b_i]));
      float f0 = (m0.y > 1.0e-6f) ? wx_a[0] : 0.0f, f1 = (m1.y > 1.0e-6f) ? wx_a[1] : 0.0f, f2 = (m2.y > 1.0e-6f) ? wx_a[2] : 0.0f;
      pdt += wyb * (f0 * m0.z + f1 * m1.z + f2 * m2.z);
    }
    float wzc = wz_a[c];
    v_new = sw_v3add(v_new, sw_v3mul(pv, wzc)); c0 = sw_v3add(c0, sw_v3mul(pc0, wzc));
    c1 = sw_v3add(c1, sw_v3mul(pc1, wzc)); c2 = sw_v3add(c2, sw_v3mul(pv, wzd[c]));
    dt_grid += wzc * pdt;
  }
  float4 vel_T = p_soa[cap + pi], sp_old = p_soa[2u * cap + pi], ph = p_soa[3u * cap + pi], meta = p_soa[11u * cap + pi];
  float4 sp = sp_old;
  float T_old = vel_T.w, am_old = sw_clampf(ph.x, 0.0f, 1.0f), av_old = sw_clampf(ph.y, 0.0f, 1.0f);
  float q_rxn_W = 0.0f, T_new = T_old, am_new = am_old, av_new = av_old, H_new = ph.z;
  uint32_t aid = cell_active_id[cid];
  float cp_old = sw_species_cp(sp_old), q_rxn_J = 0.0f, q_flare_J = 0.0f;
  bool reacted = false;
  if (aid != 0xffffffffu && aid < rxn_cap) {
    float4 rx = cell_rxn[aid];
    float f_Na = rx.x, f_H2O = rx.y, q_flare_kg = rx.z;
    if (f_Na > 0.0f || f_H2O > 0.0f) {
      reacted = true;
      float d_na = sp.x * f_Na, d_w = sp.y * f_H2O;
      float m_na_new = fmaxf(0.0f, sp.x - d_na), m_w_new = fmaxf(0.0f, sp.y - d_w);
      float d_tot = d_na + d_w, d_h2 = d_tot * SW_R_H2, d_naoh = d_tot - d_h2;
      sp = make_float4(m_na_new, m_w_new, sp.z + d_naoh, sp.w + d_h2);
      float dxi_p = d_tot / SW_M_RXN;
      q_rxn_J = dxi_p * sw.u3.y; q_rxn_W = q_rxn_J / fmaxf(dt, 1.0e-6f); meta.y += dxi_p;
    }
    if (q_flare_kg > 0.0f && sp.w > 0.0f) {
      float fl_rem = fmaxf(0.0f, sp.w * SW_H2_LHV - meta.w);
      if (fl_rem > 0.0f) {
        q_flare_J = fminf(sp.w * q_flare_kg, fl_rem);
        meta.w += q_flare_J; q_rxn_W += q_flare_J / fmaxf(dt, 1.0e-6f);
      }
    }
  }
  float cp_new = sw_species_cp(sp);
  float H_cur = (!reacted && ph.z > 0.0f) ? ph.z : (cp_new * T_old + am_old * sp.x * sw.u5.y + av_old * sp.y * sw.u5.w);
  if ((flags & 2u) != 0u) H_cur += cp_old * dt_grid;
  H_cur += q_rxn_J + q_flare_J;
  float4 th_res = sw_invert_enthalpy(H_cur, sp, sw.u5.x, sw.u5.y, sw.u5.z, sw.u5.w);
  T_new = th_res.x; am_new = th_res.y; av_new = th_res.z; H_new = th_res.w;
  float lo_p = 2.05f * dx, hi_p = (float(gn) - 2.05f) * dx;
  float3 x_new = make_float3(sw_clampf(pos_m.x + dt * v_new.x, lo_p, hi_p),
                             sw_clampf(pos_m.y + dt * v_new.y, lo_p, hi_p),
                             sw_clampf(pos_m.z + dt * v_new.z, lo_p, hi_p));
  float4 f0_j = p_soa[4u * cap + pi], f1_pl = p_soa[5u * cap + pi], f2_v0 = p_soa[6u * cap + pi];
  float pl_str = f1_pl.w, vol0 = f2_v0.w;
  float y_na_s = (sp.x / m_tot) * (1.0f - am_new);
  float3 nf0, nf1, nf2; float J_new = 1.0f;
  if (y_na_s > 0.25f) {
    float3 fo0 = make_float3(f0_j.x, f0_j.y, f0_j.z), fo1 = make_float3(f1_pl.x, f1_pl.y, f1_pl.z), fo2 = make_float3(f2_v0.x, f2_v0.y, f2_v0.z);
    float m00 = 1.0f + dt*c0.x, m01 = dt*c1.x, m02 = dt*c2.x;
    float m10 = dt*c0.y, m11 = 1.0f + dt*c1.y, m12 = dt*c2.y;
    float m20 = dt*c0.z, m21 = dt*c1.z, m22 = 1.0f + dt*c2.z;
    nf0 = make_float3(m00*fo0.x + m01*fo0.y + m02*fo0.z, m10*fo0.x + m11*fo0.y + m12*fo0.z, m20*fo0.x + m21*fo0.y + m22*fo0.z);
    nf1 = make_float3(m00*fo1.x + m01*fo1.y + m02*fo1.z, m10*fo1.x + m11*fo1.y + m12*fo1.z, m20*fo1.x + m21*fo1.y + m22*fo1.z);
    nf2 = make_float3(m00*fo2.x + m01*fo2.y + m02*fo2.z, m10*fo2.x + m11*fo2.y + m12*fo2.z, m20*fo2.x + m21*fo2.y + m22*fo2.z);
    float d_f = sw_v3dot(nf0, sw_v3cross(nf1, nf2));
    J_new = (d_f > 0.05f) ? sw_clampf(d_f, 0.45f, 2.2f) : 0.5f;
    if (d_f > 0.05f) { float sc = powf(J_new / d_f, 1.0f / 3.0f); nf0 = sw_v3mul(nf0, sc); nf1 = sw_v3mul(nf1, sc); nf2 = sw_v3mul(nf2, sc); }
    else { float sc = powf(J_new, 1.0f / 3.0f); nf0 = make_float3(sc, 0.0f, 0.0f); nf1 = make_float3(0.0f, sc, 0.0f); nf2 = make_float3(0.0f, 0.0f, sc); }
    float b00 = nf0.x*nf0.x + nf1.x*nf1.x + nf2.x*nf2.x, b11 = nf0.y*nf0.y + nf1.y*nf1.y + nf2.y*nf2.y, b22 = nf0.z*nf0.z + nf1.z*nf1.z + nf2.z*nf2.z;
    float b01 = nf0.x*nf0.y + nf1.x*nf1.y + nf2.x*nf2.y, b02 = nf0.x*nf0.z + nf1.x*nf1.z + nf2.x*nf2.z, b12 = nf0.y*nf0.z + nf1.y*nf1.z + nf2.y*nf2.z;
    float tr3 = (b00 + b11 + b22) * (1.0f / 3.0f);
    float d00 = b00 - tr3, d11 = b11 - tr3, d22 = b22 - tr3;
    float dev_n2 = d00*d00 + d11*d11 + d22*d22 + 2.0f*(b01*b01 + b02*b02 + b12*b12);
    float tau_eq = sw.u3.w * powf(J_new, -2.0f / 3.0f) * sqrtf(fmaxf(0.0f, 1.5f * dev_n2));
    if (tau_eq > sw.u6.y) {
      float beta = sw_clampf(sw.u6.y / tau_eq, 0.25f, 1.0f), j13 = powf(J_new, 1.0f / 3.0f), omb = (1.0f - beta) * j13;
      nf0 = make_float3(beta*nf0.x + omb, beta*nf0.y, beta*nf0.z);
      nf1 = make_float3(beta*nf1.x, beta*nf1.y + omb, beta*nf1.z);
      nf2 = make_float3(beta*nf2.x, beta*nf2.y, beta*nf2.z + omb);
      float d_p = sw_v3dot(nf0, sw_v3cross(nf1, nf2));
      if (d_p > 0.05f) { float sc = powf(J_new / d_p, 1.0f / 3.0f); nf0 = sw_v3mul(nf0, sc); nf1 = sw_v3mul(nf1, sc); nf2 = sw_v3mul(nf2, sc); }
      pl_str += (1.0f - beta) * 0.5f;
    }
  } else {
    float J_prev = sw_clampf(f0_j.w, 0.5f, 2.0f);
    J_new = sw_clampf(J_prev * (1.0f + dt * (c0.x + c1.y + c2.z)), 0.5f, 2.0f);
    float s_j = powf(J_new, 1.0f / 3.0f);
    nf0 = make_float3(s_j, 0.0f, 0.0f); nf1 = make_float3(0.0f, s_j, 0.0f); nf2 = make_float3(0.0f, 0.0f, s_j);
  }
  float pflag = 0.0f;
  if (sp.w > 0.002f * m_tot || av_new > 0.25f) pflag = 4.0f;
  else if (sp.z > 0.25f * m_tot) pflag = 3.0f;
  else if (meta.x > 0.5f) pflag = (am_new >= 0.5f) ? 2.0f : 1.0f;
  meta.z = pflag;
  p_soa[pi] = make_float4(x_new.x, x_new.y, x_new.z, m_tot);
  p_soa[cap + pi] = make_float4(v_new.x, v_new.y, v_new.z, T_new);
  p_soa[2u * cap + pi] = sp;
  p_soa[3u * cap + pi] = make_float4(am_new, av_new, H_new, q_rxn_W);
  p_soa[4u * cap + pi] = make_float4(nf0.x, nf0.y, nf0.z, J_new);
  p_soa[5u * cap + pi] = make_float4(nf1.x, nf1.y, nf1.z, pl_str);
  p_soa[6u * cap + pi] = make_float4(nf2.x, nf2.y, nf2.z, vol0);
  p_soa[7u * cap + pi] = make_float4(c0.x, c0.y, c0.z, 0.0f);
  p_soa[8u * cap + pi] = make_float4(c1.x, c1.y, c1.z, 0.0f);
  p_soa[9u * cap + pi] = make_float4(c2.x, c2.y, c2.z, 0.0f);
  p_soa[10u * cap + pi] = sw_compute_vis_rgba(sp, m_tot, T_new, am_new, av_new, q_rxn_W);
  p_soa[11u * cap + pi] = meta;
}

extern "C" __global__ void sw_telemetry_reduce_cuda(
    SwParamsCuda sw, const float4* __restrict__ p_soa, uint32_t* __restrict__ telemetry_out) {
  __shared__ float4 tr_a_s[64], tr_a_c[64], tr_b[64], tr_c[64];
  __shared__ float2 tr_b_c[64];
  __shared__ uint4 tr_u[64];
  uint32_t tid = threadIdx.x, cap = sw.u0.x;
  float mt_s = 0.0f, mt_c = 0.0f, na_s = 0.0f, na_c = 0.0f, w_s = 0.0f, w_c = 0.0f, oh_s = 0.0f, oh_c = 0.0f;
  float h2_s = 0.0f, h2_c = 0.0f, st_s = 0.0f, st_c = 0.0f, t_max = 0.0f, y_h2_max = 0.0f;
  float xi_tot = 0.0f, e_kin = 0.0f, e_th = 0.0f, q_tot = 0.0f;
  uint32_t nans = 0u, h_lo = 0x811c9dc5u ^ (tid * 0x9e3779b9u), h_hi = 0x01000193u + tid, act = 0u;
  for (uint32_t i = tid; i < cap; i += 64u) {
    float4 pm = p_soa[i], vt = p_soa[cap + i], sp = p_soa[2u * cap + i];
    float4 ph = p_soa[3u * cap + i], mt = p_soa[11u * cap + i];
    bool bad = sw_is_nonfinite(pm.x) || sw_is_nonfinite(pm.y) || sw_is_nonfinite(pm.z) || sw_is_nonfinite(pm.w) ||
               sw_is_nonfinite(vt.x) || sw_is_nonfinite(vt.y) || sw_is_nonfinite(vt.z) || sw_is_nonfinite(vt.w) ||
               sw_is_nonfinite(sp.x) || sw_is_nonfinite(sp.y) || sw_is_nonfinite(sp.z) || sw_is_nonfinite(sp.w) ||
               sw_is_nonfinite(ph.z);
    if (bad) { nans += 1u; }
    else if (pm.w > 0.0f) {
      act += 1u;
      float st_i = sp.y * sw_clampf(ph.y, 0.0f, 1.0f);
      float t0 = sw_fadd_rn(mt_s, pm.w); mt_c = sw_fadd_rn(mt_c, (fabsf(mt_s) >= fabsf(pm.w)) ? sw_fadd_rn(sw_fsub_rn(mt_s, t0), pm.w) : sw_fadd_rn(sw_fsub_rn(pm.w, t0), mt_s)); mt_s = t0;
      float t1 = sw_fadd_rn(na_s, sp.x); na_c = sw_fadd_rn(na_c, (fabsf(na_s) >= fabsf(sp.x)) ? sw_fadd_rn(sw_fsub_rn(na_s, t1), sp.x) : sw_fadd_rn(sw_fsub_rn(sp.x, t1), na_s)); na_s = t1;
      float t2 = sw_fadd_rn(w_s, sp.y); w_c = sw_fadd_rn(w_c, (fabsf(w_s) >= fabsf(sp.y)) ? sw_fadd_rn(sw_fsub_rn(w_s, t2), sp.y) : sw_fadd_rn(sw_fsub_rn(sp.y, t2), w_s)); w_s = t2;
      float t3 = sw_fadd_rn(oh_s, sp.z); oh_c = sw_fadd_rn(oh_c, (fabsf(oh_s) >= fabsf(sp.z)) ? sw_fadd_rn(sw_fsub_rn(oh_s, t3), sp.z) : sw_fadd_rn(sw_fsub_rn(sp.z, t3), oh_s)); oh_s = t3;
      float t4 = sw_fadd_rn(h2_s, sp.w); h2_c = sw_fadd_rn(h2_c, (fabsf(h2_s) >= fabsf(sp.w)) ? sw_fadd_rn(sw_fsub_rn(h2_s, t4), sp.w) : sw_fadd_rn(sw_fsub_rn(sp.w, t4), h2_s)); h2_s = t4;
      float t5 = sw_fadd_rn(st_s, st_i); st_c = sw_fadd_rn(st_c, (fabsf(st_s) >= fabsf(st_i)) ? sw_fadd_rn(sw_fsub_rn(st_s, t5), st_i) : sw_fadd_rn(sw_fsub_rn(st_i, t5), st_s)); st_s = t5;
      t_max = fmaxf(t_max, vt.w); if (sp.w > 1.0e-7f) y_h2_max = fmaxf(y_h2_max, pm.y);
      xi_tot += mt.y; e_kin += 0.5f * pm.w * (vt.x*vt.x + vt.y*vt.y + vt.z*vt.z); e_th += ph.z; q_tot += ph.w;
    }
    uint32_t w0 = sw_f2u(pm.x) ^ (sw_f2u(pm.y) * 0x9e3779b1u) ^ sw_f2u(pm.z);
    uint32_t w1 = sw_f2u(vt.w) ^ (sw_f2u(sp.x) * 0x85ebca77u) ^ sw_f2u(sp.w);
    h_lo = (h_lo ^ w0) * 0x01000193u; h_hi = (h_hi ^ w1) * 0x01000193u;
  }
  tr_a_s[tid] = make_float4(mt_s, na_s, w_s, oh_s);
  tr_a_c[tid] = make_float4(mt_c, na_c, w_c, oh_c);
  tr_b[tid] = make_float4(h2_s, st_s, t_max, y_h2_max);
  tr_b_c[tid] = make_float2(h2_c, st_c);
  tr_c[tid] = make_float4(xi_tot, e_kin, e_th, q_tot);
  tr_u[tid] = make_uint4(nans, h_lo, h_hi, act);
  __syncthreads();
  for (uint32_t s = 32u; s > 0u; s >>= 1u) {
    if (tid < s) {
      float4 as = tr_a_s[tid], bs = tr_a_s[tid + s], ac = tr_a_c[tid], bc = tr_a_c[tid + s];
      float tx = sw_fadd_rn(as.x, bs.x); float dx0 = (fabsf(as.x) >= fabsf(bs.x)) ? sw_fadd_rn(sw_fsub_rn(as.x, tx), bs.x) : sw_fadd_rn(sw_fsub_rn(bs.x, tx), as.x);
      float ty = sw_fadd_rn(as.y, bs.y); float dy0 = (fabsf(as.y) >= fabsf(bs.y)) ? sw_fadd_rn(sw_fsub_rn(as.y, ty), bs.y) : sw_fadd_rn(sw_fsub_rn(bs.y, ty), as.y);
      float tz = sw_fadd_rn(as.z, bs.z); float dz0 = (fabsf(as.z) >= fabsf(bs.z)) ? sw_fadd_rn(sw_fsub_rn(as.z, tz), bs.z) : sw_fadd_rn(sw_fsub_rn(bs.z, tz), as.z);
      float tw = sw_fadd_rn(as.w, bs.w); float dw0 = (fabsf(as.w) >= fabsf(bs.w)) ? sw_fadd_rn(sw_fsub_rn(as.w, tw), bs.w) : sw_fadd_rn(sw_fsub_rn(bs.w, tw), as.w);
      tr_a_s[tid] = make_float4(tx, ty, tz, tw);
      tr_a_c[tid] = make_float4(sw_fadd_rn(sw_fadd_rn(ac.x, bc.x), dx0), sw_fadd_rn(sw_fadd_rn(ac.y, bc.y), dy0),
                                sw_fadd_rn(sw_fadd_rn(ac.z, bc.z), dz0), sw_fadd_rn(sw_fadd_rn(ac.w, bc.w), dw0));
      float4 ob = tr_b[tid + s], oc = tr_c[tid + s]; float2 bc2 = tr_b_c[tid + s]; uint4 ou = tr_u[tid + s];
      float th2 = sw_fadd_rn(tr_b[tid].x, ob.x); float dh2 = (fabsf(tr_b[tid].x) >= fabsf(ob.x)) ? sw_fadd_rn(sw_fsub_rn(tr_b[tid].x, th2), ob.x) : sw_fadd_rn(sw_fsub_rn(ob.x, th2), tr_b[tid].x);
      float tst = sw_fadd_rn(tr_b[tid].y, ob.y); float dst = (fabsf(tr_b[tid].y) >= fabsf(ob.y)) ? sw_fadd_rn(sw_fsub_rn(tr_b[tid].y, tst), ob.y) : sw_fadd_rn(sw_fsub_rn(ob.y, tst), tr_b[tid].y);
      tr_b[tid] = make_float4(th2, tst, fmaxf(tr_b[tid].z, ob.z), fmaxf(tr_b[tid].w, ob.w));
      tr_b_c[tid] = make_float2(sw_fadd_rn(sw_fadd_rn(tr_b_c[tid].x, bc2.x), dh2), sw_fadd_rn(sw_fadd_rn(tr_b_c[tid].y, bc2.y), dst));
      tr_c[tid] = make_float4(tr_c[tid].x + oc.x, tr_c[tid].y + oc.y, tr_c[tid].z + oc.z, tr_c[tid].w + oc.w);
      tr_u[tid] = make_uint4(tr_u[tid].x + ou.x, (tr_u[tid].y ^ ou.y) * 0x01000193u, (tr_u[tid].z ^ ou.z) * 0x01000193u, tr_u[tid].w + ou.w);
    }
    __syncthreads();
  }
  if (tid == 0u) {
    float4 ra = make_float4(sw_fadd_rn(tr_a_s[0u].x, tr_a_c[0u].x), sw_fadd_rn(tr_a_s[0u].y, tr_a_c[0u].y),
                            sw_fadd_rn(tr_a_s[0u].z, tr_a_c[0u].z), sw_fadd_rn(tr_a_s[0u].w, tr_a_c[0u].w));
    float4 rb = make_float4(sw_fadd_rn(tr_b[0u].x, tr_b_c[0u].x), sw_fadd_rn(tr_b[0u].y, tr_b_c[0u].y), tr_b[0u].z, tr_b[0u].w);
    float4 rc = tr_c[0u]; uint4 ru = tr_u[0u];
    telemetry_out[0u] = sw_f2u(ra.x); telemetry_out[1u] = sw_f2u(ra.y);
    telemetry_out[2u] = sw_f2u(ra.z); telemetry_out[3u] = sw_f2u(ra.w);
    telemetry_out[4u] = sw_f2u(rb.x); telemetry_out[5u] = sw_f2u(rb.y);
    telemetry_out[6u] = sw_f2u(rb.z); telemetry_out[7u] = sw_f2u(rb.w);
    telemetry_out[8u] = sw_f2u(rc.x); telemetry_out[9u] = sw_f2u(rc.y);
    telemetry_out[10u] = sw_f2u(rc.z); telemetry_out[11u] = sw_f2u(rc.w);
    telemetry_out[12u] = ru.x; telemetry_out[13u] = ru.y;
    telemetry_out[14u] = ru.z; telemetry_out[15u] = ru.w;
  }
}

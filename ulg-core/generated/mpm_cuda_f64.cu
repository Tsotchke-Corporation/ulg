// ============================================================================
// ULG 2.0 Eshkol Multi-Target GPU Law Emitter — NVIDIA CUDA (.cu)
// Complete 14-Kernel Self-Contained MLS-MPM Pipeline + 5 Dynamic .esk Laws
// Native hardware IEEE-754 binary64 (double) laws & accumulation when SF64.
// ============================================================================
#include <stdint.h>
#include <math.h>

static __device__ __forceinline__ float ulg_minf(float a, float b) { return fminf(a, b); }
static __device__ __forceinline__ float ulg_maxf(float a, float b) { return fmaxf(a, b); }
static __device__ __forceinline__ float ulg_clampf(float x, float lo, float hi) { return fminf(hi, fmaxf(lo, x)); }
static __device__ __forceinline__ float ulg_mixf(float a, float b, float t) { return a + (b - a) * t; }
static __device__ __forceinline__ float ulg_smoothstep(float e0, float e1, float x) {
  float t = ulg_clampf((x - e0) / (e1 - e0), 0.0f, 1.0f); return t * t * (3.0f - 2.0f * t);
}

struct __align__(16) UlgMpmParamsCuda {
  uint4 grid_dims, counts;
  float4 origin_dt, spacing_g, scale_fric, fsi0, fsi1, heat0, heat1;
  uint4 spawn_cfg; float4 obs0; uint4 melt_cfg; float4 interact0, interact1;
};
struct __align__(16) UlgUnifiedMatRowCuda {
  float4 mech, thermo, phase, em, nuc, nuc2, pbr0, pbr1;
};
struct __align__(16) UlgUnifiedMpmMetaCuda {
  uint32_t mat_id, body_id, flags, source_elem_idx;
};
struct __align__(16) UlgUnifiedMpmParticleAoSCuda {
  float4 pos_m, vel_v0, f0_j, f1_ep, f2_r, c0_mf, c1_dm, c2_t;
};
struct __align__(16) UlgMat3Cuda { float3 c0, c1, c2; };

static __device__ __forceinline__ float3 ulg_add3(float3 a, float3 b) { return make_float3(a.x+b.x, a.y+b.y, a.z+b.z); }
static __device__ __forceinline__ float3 ulg_sub3(float3 a, float3 b) { return make_float3(a.x-b.x, a.y-b.y, a.z-b.z); }
static __device__ __forceinline__ float3 ulg_mul3(float3 a, float s) { return make_float3(a.x*s, a.y*s, a.z*s); }
static __device__ __forceinline__ float ulg_dot3(float3 a, float3 b) { return a.x*b.x + a.y*b.y + a.z*b.z; }
static __device__ __forceinline__ float3 ulg_cross3(float3 a, float3 b) {
  return make_float3(a.y*b.z - a.z*b.y, a.z*b.x - a.x*b.z, a.x*b.y - a.y*b.x);
}
static __device__ __forceinline__ float ulg_len3(float3 a) { return sqrtf(ulg_dot3(a, a)); }
static __device__ __forceinline__ float ulg_mat3_det(UlgMat3Cuda m) { return ulg_dot3(m.c0, ulg_cross3(m.c1, m.c2)); }
static __device__ __forceinline__ float3 ulg_mat3_mv(UlgMat3Cuda m, float3 v) {
  return ulg_add3(ulg_add3(ulg_mul3(m.c0, v.x), ulg_mul3(m.c1, v.y)), ulg_mul3(m.c2, v.z));
}
static __device__ __forceinline__ UlgMat3Cuda ulg_mat3_mul(UlgMat3Cuda a, UlgMat3Cuda b) {
  UlgMat3Cuda r; r.c0 = ulg_mat3_mv(a, b.c0); r.c1 = ulg_mat3_mv(a, b.c1); r.c2 = ulg_mat3_mv(a, b.c2); return r;
}
static __device__ __forceinline__ UlgMat3Cuda ulg_mat3_T(UlgMat3Cuda m) {
  UlgMat3Cuda t; t.c0 = make_float3(m.c0.x, m.c1.x, m.c2.x);
  t.c1 = make_float3(m.c0.y, m.c1.y, m.c2.y); t.c2 = make_float3(m.c0.z, m.c1.z, m.c2.z); return t;
}
static __device__ __forceinline__ float3 ulg_bspline_w(float f) {
  float a = 1.5f - f, b = f - 1.0f, c = f - 0.5f;
  return make_float3(0.5f * a * a, 0.75f - b * b, 0.5f * c * c);
}

static __device__ __forceinline__ double eshkol_iso_pressure(double J, double k_vol) {
  return ((k_vol * (J - 1.0)) * J);
}
static __device__ __forceinline__ double eshkol_tait_pressure(double j_val, double stiffnessPa, double gamma) {
  return (stiffnessPa * (pow((1.0 / j_val), gamma) - 1.0));
}
#define min(a, b) ulg_minf((a), (b))
#define max(a, b) ulg_maxf((a), (b))
static __device__ __forceinline__ float eshkol_stefan_melt_fraction(float h_spec, float h_sol, float dh_fus) {
  return min(1.0f, max(0.0f, ((h_spec - h_sol) / dh_fus)));
}
static __device__ __forceinline__ float eshkol_fourier_cond_alpha(float k_th, float rho0, float cp_mat, float dt, float dx_min) {
  return min(0.2f, max(0.0f, (2.0f * (((k_th / (rho0 * cp_mat)) * dt) / (dx_min * dx_min)))));
}
static __device__ __forceinline__ float eshkol_rep_mass_scale(float mass_phys, float rep_count) {
  return (mass_phys * max(1.0f, rep_count));
}
#undef min
#undef max

static __device__ __forceinline__ UlgMat3Cuda ulg_svd3x3_polar_rot(UlgMat3Cuda F) {
  UlgMat3Cuda eye = { make_float3(1.0f,0.0f,0.0f), make_float3(0.0f,1.0f,0.0f), make_float3(0.0f,0.0f,1.0f) };
  float s00 = ulg_dot3(F.c0, F.c0), s11 = ulg_dot3(F.c1, F.c1), s22 = ulg_dot3(F.c2, F.c2);
  float s01 = ulg_dot3(F.c0, F.c1), s02 = ulg_dot3(F.c0, F.c2), s12 = ulg_dot3(F.c1, F.c2);
  float tr_s = s00 + s11 + s22;
  if (!(tr_s > 1.0e-12f)) return eye;
  float3 v0 = make_float3(1.0f,0.0f,0.0f), v1 = make_float3(0.0f,1.0f,0.0f), v2 = make_float3(0.0f,0.0f,1.0f);
  for (int sw = 0; sw < 6; ++sw) {
    if (fabsf(s01) <= 1.0e-7f * (s00 + s11) && fabsf(s02) <= 1.0e-7f * (s00 + s22) && fabsf(s12) <= 1.0e-7f * (s11 + s22)) break;
    if (fabsf(s01) > 1.0e-7f * (s00 + s11)) {
      float tau = (s11 - s00) / (2.0f * s01);
      float t = (tau >= 0.0f) ? (1.0f / (tau + sqrtf(1.0f + tau*tau))) : (-1.0f / (-tau + sqrtf(1.0f + tau*tau)));
      float c = rsqrtf(1.0f + t*t), s = t * c;
      float ns00 = c*c*s00 - 2.0f*s*c*s01 + s*s*s11, ns11 = s*s*s00 + 2.0f*s*c*s01 + c*c*s11;
      float ns02 = c*s02 - s*s12, ns12 = s*s02 + c*s12;
      s00 = ns00; s11 = ns11; s01 = 0.0f; s02 = ns02; s12 = ns12;
      float3 nv0 = ulg_sub3(ulg_mul3(v0, c), ulg_mul3(v1, s)), nv1 = ulg_add3(ulg_mul3(v0, s), ulg_mul3(v1, c));
      v0 = nv0; v1 = nv1;
    }
    if (fabsf(s02) > 1.0e-7f * (s00 + s22)) {
      float tau = (s22 - s00) / (2.0f * s02);
      float t = (tau >= 0.0f) ? (1.0f / (tau + sqrtf(1.0f + tau*tau))) : (-1.0f / (-tau + sqrtf(1.0f + tau*tau)));
      float c = rsqrtf(1.0f + t*t), s = t * c;
      float ns00 = c*c*s00 - 2.0f*s*c*s02 + s*s*s22, ns22 = s*s*s00 + 2.0f*s*c*s02 + c*c*s22;
      float ns01 = c*s01 - s*s12, ns12 = s*s01 + c*s12;
      s00 = ns00; s22 = ns22; s02 = 0.0f; s01 = ns01; s12 = ns12;
      float3 nv0 = ulg_sub3(ulg_mul3(v0, c), ulg_mul3(v2, s)), nv2 = ulg_add3(ulg_mul3(v0, s), ulg_mul3(v2, c));
      v0 = nv0; v2 = nv2;
    }
    if (fabsf(s12) > 1.0e-7f * (s11 + s22)) {
      float tau = (s22 - s11) / (2.0f * s12);
      float t = (tau >= 0.0f) ? (1.0f / (tau + sqrtf(1.0f + tau*tau))) : (-1.0f / (-tau + sqrtf(1.0f + tau*tau)));
      float c = rsqrtf(1.0f + t*t), s = t * c;
      float ns11 = c*c*s11 - 2.0f*s*c*s12 + s*s*s22, ns22 = s*s*s11 + 2.0f*s*c*s12 + c*c*s22;
      float ns01 = c*s01 - s*s02, ns02 = s*s01 + c*s02;
      s11 = ns11; s22 = ns22; s12 = 0.0f; s01 = ns01; s02 = ns02;
      float3 nv1 = ulg_sub3(ulg_mul3(v1, c), ulg_mul3(v2, s)), nv2 = ulg_add3(ulg_mul3(v1, s), ulg_mul3(v2, c));
      v1 = nv1; v2 = nv2;
    }
  }
  UlgMat3Cuda V = { v0, v1, v2 };
  if (ulg_mat3_det(V) < 0.0f) V.c2 = ulg_mul3(V.c2, -1.0f);
  float3 b0 = ulg_mat3_mv(F, V.c0), b1 = ulg_mat3_mv(F, V.c1), b2 = ulg_mat3_mv(F, V.c2);
  float n0 = ulg_len3(b0), n1 = ulg_len3(b1), n2 = ulg_len3(b2);
  float n_ref = ulg_maxf(1.0e-6f, 1.0e-5f * sqrtf(tr_s));
  bool g0 = n0 > n_ref, g1 = n1 > n_ref, g2 = n2 > n_ref;
  float3 u0 = eye.c0, u1 = eye.c1, u2 = eye.c2;
  if (g0 && g1 && g2) {
    u0 = ulg_mul3(b0, 1.0f / n0);
    float3 o1 = ulg_sub3(b1, ulg_mul3(u0, ulg_dot3(b1, u0))); u1 = ulg_mul3(o1, 1.0f / ulg_maxf(1.0e-8f, ulg_len3(o1)));
    float3 o2 = ulg_sub3(ulg_sub3(b2, ulg_mul3(u0, ulg_dot3(b2, u0))), ulg_mul3(u1, ulg_dot3(b2, u1)));
    u2 = ulg_mul3(o2, 1.0f / ulg_maxf(1.0e-8f, ulg_len3(o2)));
  } else if (g0 && g1) {
    u0 = ulg_mul3(b0, 1.0f / n0);
    float3 o1 = ulg_sub3(b1, ulg_mul3(u0, ulg_dot3(b1, u0))); u1 = ulg_mul3(o1, 1.0f / ulg_maxf(1.0e-8f, ulg_len3(o1)));
    u2 = ulg_cross3(u0, u1);
  } else if (g0 && g2) {
    u0 = ulg_mul3(b0, 1.0f / n0);
    float3 o2 = ulg_sub3(b2, ulg_mul3(u0, ulg_dot3(b2, u0))); u2 = ulg_mul3(o2, 1.0f / ulg_maxf(1.0e-8f, ulg_len3(o2)));
    u1 = ulg_cross3(u2, u0);
  } else if (g1 && g2) {
    u1 = ulg_mul3(b1, 1.0f / n1);
    float3 o2 = ulg_sub3(b2, ulg_mul3(u1, ulg_dot3(b2, u1))); u2 = ulg_mul3(o2, 1.0f / ulg_maxf(1.0e-8f, ulg_len3(o2)));
    u0 = ulg_cross3(u1, u2);
  } else if (g0) {
    u0 = ulg_mul3(b0, 1.0f / n0);
    float3 rv = (fabsf(u0.x) < 0.9f) ? make_float3(1.0f,0.0f,0.0f) : make_float3(0.0f,1.0f,0.0f);
    float3 cr = ulg_cross3(u0, rv); u1 = ulg_mul3(cr, 1.0f / ulg_maxf(1.0e-8f, ulg_len3(cr))); u2 = ulg_cross3(u0, u1);
  } else if (g1) {
    u1 = ulg_mul3(b1, 1.0f / n1);
    float3 rv = (fabsf(u1.x) < 0.9f) ? make_float3(1.0f,0.0f,0.0f) : make_float3(0.0f,0.0f,1.0f);
    float3 cr = ulg_cross3(u1, rv); u2 = ulg_mul3(cr, 1.0f / ulg_maxf(1.0e-8f, ulg_len3(cr))); u0 = ulg_cross3(u1, u2);
  } else if (g2) {
    u2 = ulg_mul3(b2, 1.0f / n2);
    float3 rv = (fabsf(u2.x) < 0.9f) ? make_float3(1.0f,0.0f,0.0f) : make_float3(0.0f,1.0f,0.0f);
    float3 cr = ulg_cross3(u2, rv); u0 = ulg_mul3(cr, 1.0f / ulg_maxf(1.0e-8f, ulg_len3(cr))); u1 = ulg_cross3(u2, u0);
  } else { return eye; }
  UlgMat3Cuda U = { u0, u1, u2 };
  if (ulg_mat3_det(U) < 0.0f) {
    if (n0 <= n1 && n0 <= n2) U.c0 = ulg_mul3(U.c0, -1.0f);
    else if (n1 <= n0 && n1 <= n2) U.c1 = ulg_mul3(U.c1, -1.0f);
    else U.c2 = ulg_mul3(U.c2, -1.0f);
  }
  return ulg_mat3_mul(U, ulg_mat3_T(V));
}

struct __align__(16) UlgCellCornerCuda { double px, py, pz, m; float eth, mcp, pin, pad; };

extern "C" __global__ void mpm_aos_to_soa_cuda(
    UlgMpmParamsCuda mp,
    const UlgUnifiedMpmParticleAoSCuda* __restrict__ aos_in,
    float4* __restrict__ p_soa) {
  uint32_t pi = blockIdx.x * blockDim.x + threadIdx.x, cap = mp.counts.x;
  if (pi >= cap) return;
  UlgUnifiedMpmParticleAoSCuda p = aos_in[pi];
  float rep_w = ulg_maxf(1.0f, mp.interact0.x);
  p_soa[pi] = p.pos_m;
  p_soa[cap + pi] = p.vel_v0;
  p_soa[2u * cap + pi] = make_float4(p.c0_mf.w, p.c1_dm.w, p.f1_ep.w, p.c2_t.w);
  p_soa[3u * cap + pi] = p.f0_j;
  p_soa[4u * cap + pi] = make_float4(p.f1_ep.x, p.f1_ep.y, p.f1_ep.z, p.f2_r.w);
  p_soa[5u * cap + pi] = make_float4(p.f2_r.x, p.f2_r.y, p.f2_r.z, rep_w);
  p_soa[6u * cap + pi] = make_float4(p.c0_mf.x, p.c0_mf.y, p.c0_mf.z, 0.0f);
  p_soa[7u * cap + pi] = make_float4(p.c1_dm.x, p.c1_dm.y, p.c1_dm.z, 0.0f);
  p_soa[8u * cap + pi] = make_float4(p.c2_t.x, p.c2_t.y, p.c2_t.z, 0.0f);
}

extern "C" __global__ void mpm_soa_to_aos_cuda(
    UlgMpmParamsCuda mp,
    const float4* __restrict__ p_soa,
    UlgUnifiedMpmParticleAoSCuda* __restrict__ aos_out) {
  uint32_t pi = blockIdx.x * blockDim.x + threadIdx.x, cap = mp.counts.x;
  if (pi >= cap) return;
  float4 pos_m = p_soa[pi], vel_v0 = p_soa[cap + pi], sth = p_soa[2u * cap + pi];
  float4 f0_j = p_soa[3u * cap + pi], f1_r = p_soa[4u * cap + pi], f2_p = p_soa[5u * cap + pi];
  float4 c0 = p_soa[6u * cap + pi], c1 = p_soa[7u * cap + pi], c2 = p_soa[8u * cap + pi];
  UlgUnifiedMpmParticleAoSCuda out_p;
  out_p.pos_m = pos_m;
  out_p.vel_v0 = vel_v0;
  out_p.f0_j = f0_j;
  out_p.f1_ep = make_float4(f1_r.x, f1_r.y, f1_r.z, sth.z);
  out_p.f2_r = make_float4(f2_p.x, f2_p.y, f2_p.z, f1_r.w);
  out_p.c0_mf = make_float4(c0.x, c0.y, c0.z, sth.x);
  out_p.c1_dm = make_float4(c1.x, c1.y, c1.z, sth.y);
  out_p.c2_t = make_float4(c2.x, c2.y, c2.z, sth.w);
  aos_out[pi] = out_p;
}

extern "C" __global__ void mpm_bin_clear_cuda(
    UlgMpmParamsCuda mp,
    uint32_t* __restrict__ cell_counts,
    uint32_t* __restrict__ sorted_pidx,
    uint32_t* __restrict__ active_meta,
    uint32_t* __restrict__ cell_active_id) {
  uint32_t i = blockIdx.x * blockDim.x + threadIdx.x;
  if (i == 0u) {
    active_meta[0u] = 0u;
    active_meta[1u] = 1u;
    active_meta[2u] = 1u;
    active_meta[3u] = 0u;
  }
  if (i < mp.grid_dims.w) {
    cell_counts[i] = 0u;
    cell_active_id[i] = 0xffffffffu;
  }
  if (i < mp.counts.x) {
    sorted_pidx[i] = 0xffffffffu;
  }
}

extern "C" __global__ void mpm_bin_count_cuda(
    UlgMpmParamsCuda mp,
    const float4* __restrict__ p_soa,
    uint32_t* __restrict__ cell_counts,
    uint32_t* __restrict__ active_meta,
    uint32_t* __restrict__ active_cids,
    uint32_t active_cids_cap,
    uint32_t* __restrict__ cell_active_id) {
  uint32_t pi = blockIdx.x * blockDim.x + threadIdx.x;
  if (pi >= mp.counts.x) return;
  float4 pm = p_soa[pi];
  if (pm.w <= 0.0f) return;
  uint32_t nx = mp.grid_dims.x, ny = mp.grid_dims.y, nz = mp.grid_dims.z;
  float inv_dx = 1.0f / mp.spacing_g.x, inv_dy = 1.0f / mp.spacing_g.y, inv_dz = 1.0f / mp.spacing_g.z;
  float gx = ulg_clampf((pm.x - mp.origin_dt.x) * inv_dx, 1.1f, float(nx) - 2.1f);
  float gy = ulg_clampf((pm.y - mp.origin_dt.y) * inv_dy, 1.1f, float(ny) - 2.1f);
  float gz = ulg_clampf((pm.z - mp.origin_dt.z) * inv_dz, 1.1f, float(nz) - 2.1f);
  int ibx = int(floorf(gx - 0.5f)); ibx = (ibx < 0) ? 0 : ((ibx > int(nx) - 3) ? (int(nx) - 3) : ibx);
  int iby = int(floorf(gy - 0.5f)); iby = (iby < 0) ? 0 : ((iby > int(ny) - 3) ? (int(ny) - 3) : iby);
  int ibz = int(floorf(gz - 0.5f)); ibz = (ibz < 0) ? 0 : ((ibz > int(nz) - 3) ? (int(nz) - 3) : ibz);
  uint32_t cid = (uint32_t(ibz) * ny + uint32_t(iby)) * nx + uint32_t(ibx);
  uint32_t prev = atomicAdd(&cell_counts[cid], 1u);
  if (prev == 0u) {
    uint32_t aid = atomicAdd(&active_meta[0u], 1u);
    if (aid < active_cids_cap) {
      active_cids[aid] = cid;
      cell_active_id[cid] = aid;
    }
  } else if (prev == 256u) {
    atomicOr(&active_meta[3u], 1u);
  }
}

extern "C" __global__ void mpm_scan_blocks_cuda(
    UlgMpmParamsCuda mp,
    const uint32_t* __restrict__ cell_counts,
    uint32_t* __restrict__ cell_offsets,
    uint32_t* __restrict__ block_sums) {
  __shared__ uint32_t scan_sh[256];
  __shared__ uint32_t scan_grp[32];
  uint32_t tid = threadIdx.x, base = blockIdx.x * 512u, n = mp.grid_dims.w;
  uint32_t i0 = base + tid * 2u, i1 = i0 + 1u;
  uint32_t v0 = (i0 < n) ? cell_counts[i0] : 0u;
  uint32_t v1 = (i1 < n) ? cell_counts[i1] : 0u;
  scan_sh[tid] = v0 + v1;
  __syncthreads();
  if (tid < 32u) {
    uint32_t run = 0u, gbase = tid * 8u;
    for (uint32_t k = 0u; k < 8u; ++k) {
      uint32_t v = scan_sh[gbase + k];
      scan_sh[gbase + k] = run;
      run += v;
    }
    scan_grp[tid] = run;
  }
  __syncthreads();
  if (tid == 0u) {
    uint32_t tot = 0u;
    for (uint32_t g = 0u; g < 32u; ++g) {
      uint32_t v = scan_grp[g];
      scan_grp[g] = tot;
      tot += v;
    }
    block_sums[blockIdx.x] = tot;
  }
  __syncthreads();
  uint32_t off = scan_grp[tid >> 3u] + scan_sh[tid];
  if (i0 < n) cell_offsets[i0] = off;
  if (i1 < n) cell_offsets[i1] = off + v0;
}

extern "C" __global__ void mpm_scan_block_sums_cuda(
    UlgMpmParamsCuda mp,
    uint32_t* __restrict__ block_sums) {
  __shared__ uint32_t scan_sh[256];
  __shared__ uint32_t scan_grp[32];
  uint32_t tid = threadIdx.x, nb = (mp.grid_dims.w + 511u) / 512u;
  uint32_t i0 = tid * 2u, i1 = i0 + 1u;
  uint32_t v0 = (i0 < nb) ? block_sums[i0] : 0u;
  uint32_t v1 = (i1 < nb) ? block_sums[i1] : 0u;
  scan_sh[tid] = v0 + v1;
  __syncthreads();
  if (tid < 32u) {
    uint32_t run = 0u, gbase = tid * 8u;
    for (uint32_t k = 0u; k < 8u; ++k) {
      uint32_t v = scan_sh[gbase + k];
      scan_sh[gbase + k] = run;
      run += v;
    }
    scan_grp[tid] = run;
  }
  __syncthreads();
  if (tid == 0u) {
    uint32_t tot = 0u;
    for (uint32_t g = 0u; g < 32u; ++g) {
      uint32_t v = scan_grp[g];
      scan_grp[g] = tot;
      tot += v;
    }
  }
  __syncthreads();
  uint32_t off = scan_grp[tid >> 3u] + scan_sh[tid];
  if (i0 < nb) block_sums[i0] = off;
  if (i1 < nb) block_sums[i1] = off + v0;
}

extern "C" __global__ void mpm_scan_add_offsets_cuda(
    UlgMpmParamsCuda mp,
    const uint32_t* __restrict__ cell_counts,
    const uint32_t* __restrict__ block_sums,
    uint32_t* __restrict__ cell_offsets,
    uint32_t* __restrict__ cell_cursors,
    uint2* __restrict__ cell_span) {
  uint32_t tid = threadIdx.x, base = blockIdx.x * 512u, n = mp.grid_dims.w;
  uint32_t add = block_sums[blockIdx.x];
  uint32_t i0 = base + tid, i1 = base + tid + 256u;
  if (i0 < n) {
    uint32_t v = cell_offsets[i0] + add;
    cell_offsets[i0] = v; cell_cursors[i0] = v;
    cell_span[i0] = make_uint2(v, cell_counts[i0]);
  }
  if (i1 < n) {
    uint32_t v = cell_offsets[i1] + add;
    cell_offsets[i1] = v; cell_cursors[i1] = v;
    cell_span[i1] = make_uint2(v, cell_counts[i1]);
  }
}

extern "C" __global__ void mpm_bin_scatter_idx_cuda(
    UlgMpmParamsCuda mp,
    const float4* __restrict__ p_soa,
    uint32_t* __restrict__ cell_cursors,
    uint32_t* __restrict__ sorted_pidx) {
  uint32_t pi = blockIdx.x * blockDim.x + threadIdx.x;
  if (pi >= mp.counts.x) return;
  float4 pm = p_soa[pi];
  if (pm.w <= 0.0f) return;
  uint32_t nx = mp.grid_dims.x, ny = mp.grid_dims.y, nz = mp.grid_dims.z;
  float inv_dx = 1.0f / mp.spacing_g.x, inv_dy = 1.0f / mp.spacing_g.y, inv_dz = 1.0f / mp.spacing_g.z;
  float gx = ulg_clampf((pm.x - mp.origin_dt.x) * inv_dx, 1.1f, float(nx) - 2.1f);
  float gy = ulg_clampf((pm.y - mp.origin_dt.y) * inv_dy, 1.1f, float(ny) - 2.1f);
  float gz = ulg_clampf((pm.z - mp.origin_dt.z) * inv_dz, 1.1f, float(nz) - 2.1f);
  int ibx = int(floorf(gx - 0.5f)); ibx = (ibx < 0) ? 0 : ((ibx > int(nx) - 3) ? (int(nx) - 3) : ibx);
  int iby = int(floorf(gy - 0.5f)); iby = (iby < 0) ? 0 : ((iby > int(ny) - 3) ? (int(ny) - 3) : iby);
  int ibz = int(floorf(gz - 0.5f)); ibz = (ibz < 0) ? 0 : ((ibz > int(nz) - 3) ? (int(nz) - 3) : ibz);
  uint32_t cid = (uint32_t(ibz) * ny + uint32_t(iby)) * nx + uint32_t(ibx);
  uint32_t slot = atomicAdd(&cell_cursors[cid], 1u);
  if (slot < mp.counts.x) sorted_pidx[slot] = pi;
}

extern "C" __global__ void mpm_cell_sort_idx_cuda(
    UlgMpmParamsCuda mp,
    const uint32_t* __restrict__ active_meta,
    const uint32_t* __restrict__ active_cids,
    const uint2* __restrict__ cell_span,
    uint32_t* __restrict__ sorted_pidx) {
  if (active_meta[3u] == 0u) return;
  uint32_t aid = blockIdx.x * blockDim.x + threadIdx.x;
  if (aid >= active_meta[0u]) return;
  uint32_t cid = active_cids[aid];
  uint2 sp = cell_span[cid];
  uint32_t start = sp.x, cnt = sp.y;
  if (cnt <= 256u || start > mp.counts.x || cnt > mp.counts.x - start) return;
  uint32_t gap = 1u;
  while (gap < cnt / 3u) gap = gap * 3u + 1u;
  while (gap >= 1u) {
    for (uint32_t i = gap; i < cnt; ++i) {
      uint32_t key = sorted_pidx[start + i];
      uint32_t j = i;
      while (j >= gap && sorted_pidx[start + j - gap] > key) {
        sorted_pidx[start + j] = sorted_pidx[start + j - gap];
        j -= gap;
      }
      sorted_pidx[start + j] = key;
    }
    gap /= 3u;
  }
}

extern "C" __global__ void mpm_cell_reduce_p2g_cuda(
    UlgMpmParamsCuda mp,
    const UlgUnifiedMatRowCuda* __restrict__ materials,
    uint32_t n_mats,
    const UlgUnifiedMpmMetaCuda* __restrict__ mpm_meta,
    const uint32_t* __restrict__ active_cids,
    const uint2* __restrict__ cell_span,
    const uint32_t* __restrict__ sorted_pidx,
    const float4* __restrict__ p_soa,
    UlgCellCornerCuda* __restrict__ cell_corners) {
  __shared__ uint32_t sh_cid, sh_start, sh_cnt;
  __shared__ uint32_t sh_pidx[256];
  __shared__ float4 sh_fpos_m[32], sh_mv_eth[32], sh_a0_mcp[32], sh_a1_pin[32], sh_a2_pad[32];
  uint32_t aid = blockIdx.x, tid = threadIdx.x;
  if (tid == 0u) {
    uint32_t cid0 = active_cids[aid];
    uint2 sp0 = cell_span[cid0];
    sh_cid = cid0; sh_start = sp0.x; sh_cnt = sp0.y;
  }
  __syncthreads();
  uint32_t cid = sh_cid, start = sh_start, cnt = sh_cnt;
  if (cnt == 0u) return;
  uint32_t nx = mp.grid_dims.x, ny = mp.grid_dims.y, nz = mp.grid_dims.z, cap = mp.counts.x;
  bool use_sram_sort = (cnt <= 256u) && (start <= cap) && (cnt <= cap - start);
  if (use_sram_sort) {
    uint32_t n_pad = 1u;
    while (n_pad < cnt) n_pad <<= 1u;
    for (uint32_t idx = tid; idx < n_pad; idx += 32u) {
      sh_pidx[idx] = (idx < cnt) ? sorted_pidx[start + idx] : 0xffffffffu;
    }
    __syncthreads();
    if (cnt > 1u) {
      for (uint32_t k = 2u; k <= n_pad; k <<= 1u) {
        for (uint32_t j = k >> 1u; j > 0u; j >>= 1u) {
          uint32_t lo_mask = j - 1u;
          for (uint32_t p = tid; p < (n_pad >> 1u); p += 32u) {
            uint32_t idx = ((p & ~lo_mask) << 1u) | (p & lo_mask);
            uint32_t ixj = idx | j;
            uint32_t vi = sh_pidx[idx], vj = sh_pidx[ixj];
            bool asc = ((idx & k) == 0u);
            if ((asc && vi > vj) || (!asc && vi < vj)) { sh_pidx[idx] = vj; sh_pidx[ixj] = vi; }
          }
          __syncthreads();
        }
      }
    }
  }
  uint32_t bx = cid % nx, by = (cid / nx) % ny, bz = cid / (nx * ny);
  float dx = mp.spacing_g.x, dy = mp.spacing_g.y, dz = mp.spacing_g.z;
  float inv_dx = 1.0f / dx, inv_dy = 1.0f / dy, inv_dz = 1.0f / dz;
  float dx_min = ulg_minf(dx, ulg_minf(dy, dz)), dt = mp.origin_dt.w;
  float cfl_r = dx_min / ulg_maxf(1.0e-5f, dt), cfl_r2 = 0.14f * cfl_r * cfl_r;
  float s_dx = -4.0f * dt * inv_dx, s_dy = -4.0f * dt * inv_dy, s_dz = -4.0f * dt * inv_dz;
  const uint32_t safe_mats = (n_mats > 0u) ? n_mats : 1u;
  int a_off = int(tid % 3u), b_off = int((tid / 3u) % 3u), c_off = int(tid / 9u);
  float fa_off = float(a_off), fb_off = float(b_off), fc_off = float(c_off);
  float ka0 = (a_off == 1) ? 0.75f : 0.0f, ka1 = (a_off == 1) ? -1.0f : 0.5f, ka2 = 1.5f - 0.5f * fa_off;
  float kb0 = (b_off == 1) ? 0.75f : 0.0f, kb1 = (b_off == 1) ? -1.0f : 0.5f, kb2 = 1.5f - 0.5f * fb_off;
  float kc0 = (c_off == 1) ? 0.75f : 0.0f, kc1 = (c_off == 1) ? -1.0f : 0.5f, kc2 = 1.5f - 0.5f * fc_off;
  double m_acc = 0.0, px_acc = 0.0, py_acc = 0.0, pz_acc = 0.0;
  float eth_acc = 0.0f, mcp_acc = 0.0f, pinned_any = 0.0f;
  for (uint32_t base = 0u; base < cnt; base += 32u) {
    uint32_t chunk = (cnt - base < 32u) ? (cnt - base) : 32u;
    if (tid < chunk) {
      uint32_t pi = use_sram_sort ? sh_pidx[base + tid] : (((start + base + tid) < cap) ? sorted_pidx[start + base + tid] : cap);
      if (pi < cap) {
        float4 pos_m = p_soa[pi]; float mass_raw = pos_m.w;
        if (mass_raw > 0.0f) {
          float4 vel_v0 = p_soa[cap + pi], sth = p_soa[2u * cap + pi], f2_rep = p_soa[5u * cap + pi];
          float rep_w = ulg_maxf(f2_rep.w, ulg_maxf(1.0f, mp.interact0.x));
          float mass = eshkol_rep_mass_scale(mass_raw, rep_w);
          float vol0 = ulg_maxf(1.0e-9f, vel_v0.w) * (mass / mass_raw);
          UlgUnifiedMpmMetaCuda mt = mpm_meta[pi];
          const uint32_t mid = (mt.mat_id < safe_mats) ? mt.mat_id : (safe_mats - 1u);
          UlgUnifiedMatRowCuda mat = materials[mid];
          float rho0 = ulg_maxf(100.0f, mat.mech.x), k_mat = ulg_maxf(1.0e8f, mat.mech.y), g_mat = ulg_maxf(0.0f, mat.mech.z);
          float cp_mat = ulg_maxf(120.0f, mat.thermo.z), k_th = ulg_maxf(0.1f, mat.thermo.w);
          float stiff_scale = ulg_minf(1.0f, (rho0 * cfl_r2) / ulg_maxf(1.0e5f, k_mat + 1.3333333f * g_mat));
          float k_num = k_mat * stiff_scale, g_num = g_mat * stiff_scale;
          float melt_f = ulg_clampf(sth.x, 0.0f, 1.0f), dmg = ulg_clampf(sth.y, 0.0f, 1.0f);
          float4 f0 = p_soa[3u * cap + pi], f1 = p_soa[4u * cap + pi];
          UlgMat3Cuda F = { make_float3(f0.x,f0.y,f0.z), make_float3(f1.x,f1.y,f1.z), make_float3(f2_rep.x,f2_rep.y,f2_rep.z) };
          float4 c0v = p_soa[6u * cap + pi], c1v = p_soa[7u * cap + pi], c2v = p_soa[8u * cap + pi];
          float3 C0 = make_float3(c0v.x,c0v.y,c0v.z), C1 = make_float3(c1v.x,c1v.y,c1v.z), C2 = make_float3(c2v.x,c2v.y,c2v.z);
          float det_f = ulg_mat3_det(F); float J = (det_f > 0.05f) ? ulg_clampf(det_f, 0.35f, 3.0f) : 0.35f;
          float intact_tens = (1.0f - melt_f) * (1.0f - dmg) * (1.0f - dmg);
          float k_vol = (J < 1.0f) ? (k_num * ulg_mixf(1.0f, 0.45f, melt_f)) : (k_num * intact_tens);
          double p_solid_d = eshkol_iso_pressure(double(J), double(k_vol));
          double p_liq_d = -eshkol_tait_pressure(double(ulg_clampf(J, 0.5f, 2.0f)), double(k_num) * 0.08, 7.0);
          double p_blend_d = double(ulg_smoothstep(0.45f, 0.85f, melt_f));
          float p_iso = float(p_solid_d + (p_liq_d - p_solid_d) * p_blend_d);
          float g_eff = g_num * intact_tens;
          UlgMat3Cuda B = ulg_mat3_mul(F, ulg_mat3_T(F));
          float gj = g_eff * powf(J, -2.0f / 3.0f);
          float p_minus_iso = p_iso - (B.c0.x + B.c1.y + B.c2.z) * gj * (1.0f / 3.0f);
          float mu_visc = melt_f * ulg_minf(k_num * dt * 0.25f, 2.5e3f);
          float t01 = gj * B.c0.y + mu_visc * (C0.y + C1.x);
          float t02 = gj * B.c0.z + mu_visc * (C0.z + C2.x);
          float t12 = gj * B.c1.z + mu_visc * (C1.z + C2.y);
          float3 tau0 = make_float3(p_minus_iso + gj * B.c0.x + mu_visc * 2.0f * C0.x, t01, t02);
          float3 tau1 = make_float3(t01, p_minus_iso + gj * B.c1.y + mu_visc * 2.0f * C1.y, t12);
          float3 tau2 = make_float3(t02, t12, p_minus_iso + gj * B.c2.z + mu_visc * 2.0f * C2.z);
          float3 A0_dx = ulg_add3(ulg_mul3(C0, mass * dx), ulg_mul3(tau0, vol0 * s_dx));
          float3 A1_dy = ulg_add3(ulg_mul3(C1, mass * dy), ulg_mul3(tau1, vol0 * s_dy));
          float3 A2_dz = ulg_add3(ulg_mul3(C2, mass * dz), ulg_mul3(tau2, vol0 * s_dz));
          float gx = ulg_clampf((pos_m.x - mp.origin_dt.x) * inv_dx, 1.1f, float(nx) - 2.1f);
          float gy = ulg_clampf((pos_m.y - mp.origin_dt.y) * inv_dy, 1.1f, float(ny) - 2.1f);
          float gz = ulg_clampf((pos_m.z - mp.origin_dt.z) * inv_dz, 1.1f, float(nz) - 2.1f);
          float cond_frac = eshkol_fourier_cond_alpha(k_th, rho0, cp_mat, dt, dx_min);
          float mcp_cond = mass * cp_mat * cond_frac;
          float dt_temp = ulg_clampf(sth.w - 300.0f, -299.0f, 9500.0f);
          sh_fpos_m[tid] = make_float4(gx - float(bx), gy - float(by), gz - float(bz), mass);
          sh_mv_eth[tid] = make_float4(mass * vel_v0.x, mass * vel_v0.y, mass * vel_v0.z, mcp_cond * dt_temp);
          sh_a0_mcp[tid] = make_float4(A0_dx.x, A0_dx.y, A0_dx.z, mcp_cond);
          sh_a1_pin[tid] = make_float4(A1_dy.x, A1_dy.y, A1_dy.z, (((mt.flags & 1u) != 0u) && (melt_f < 0.55f)) ? 1.0f : 0.0f);
          sh_a2_pad[tid] = make_float4(A2_dz.x, A2_dz.y, A2_dz.z, 0.0f);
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
        float4 mve = sh_mv_eth[k], a0_m = sh_a0_mcp[k], a1_p = sh_a1_pin[k], a2 = sh_a2_pad[k];
        float fxo = fa_off - fm.x, fyo = fb_off - fm.y, fzo = fc_off - fm.z;
        float affx = mve.x + a0_m.x * fxo + a1_p.x * fyo + a2.x * fzo;
        float affy = mve.y + a0_m.y * fxo + a1_p.y * fyo + a2.y * fzo;
        float affz = mve.z + a0_m.z * fxo + a1_p.z * fyo + a2.z * fzo;
        double wd = double(w);
        m_acc += wd * double(mass); px_acc += wd * double(affx); py_acc += wd * double(affy); pz_acc += wd * double(affz);
        if (a0_m.w > 0.0f) { eth_acc += w * mve.w; mcp_acc += w * a0_m.w; }
        if (tid == 13u && a1_p.w > 0.5f) pinned_any = 1.0f;
      }
    }
    __syncthreads();
  }
  if (tid < 27u) {
    UlgCellCornerCuda out_c = { px_acc, py_acc, pz_acc, m_acc, eth_acc, mcp_acc, pinned_any, 0.0f };
    cell_corners[aid * 27u + tid] = out_c;
  }
}

extern "C" __global__ void mpm_node_collect_update_cuda(
    UlgMpmParamsCuda mp,
    const uint32_t* __restrict__ cell_active_id,
    const UlgCellCornerCuda* __restrict__ cell_corners,
    float4* __restrict__ grid_out) {
  __shared__ uint32_t sh_aid[216];
  __shared__ uint32_t sh_any_active;
  uint32_t nx = mp.grid_dims.x, ny = mp.grid_dims.y, nz = mp.grid_dims.z;
  uint32_t lidx = (threadIdx.z * 4u + threadIdx.y) * 4u + threadIdx.x;
  if (lidx == 0u) sh_any_active = 0u;
  __syncthreads();
  int base_x = int(blockIdx.x * 4u) - 2, base_y = int(blockIdx.y * 4u) - 2, base_z = int(blockIdx.z * 4u) - 2;
  int max_bx = int(nx) - 3, max_by = int(ny) - 3, max_bz = int(nz) - 3;
  uint32_t local_any = 0u;
  for (uint32_t k = lidx; k < 216u; k += 64u) {
    int hx = int(k % 6u), hy = int((k / 6u) % 6u), hz = int(k / 36u);
    int bx = base_x + hx, by = base_y + hy, bz = base_z + hz;
    uint32_t aid = (bx >= 0 && bx <= max_bx && by >= 0 && by <= max_by && bz >= 0 && bz <= max_bz)
      ? cell_active_id[(uint32_t(bz) * ny + uint32_t(by)) * nx + uint32_t(bx)] : 0xffffffffu;
    sh_aid[k] = aid;
    if (aid != 0xffffffffu) local_any = 1u;
  }
  if (local_any != 0u) atomicOr(&sh_any_active, 1u);
  __syncthreads();
  uint32_t any_act = sh_any_active;
  uint32_t ix = blockIdx.x * 4u + threadIdx.x;
  uint32_t iy = blockIdx.y * 4u + threadIdx.y;
  uint32_t iz = blockIdx.z * 4u + threadIdx.z;
  if (ix >= nx || iy >= ny || iz >= nz) return;
  uint32_t n_idx = (iz * ny + iy) * nx + ix, n_total = mp.grid_dims.w;
  if (any_act == 0u) {
    grid_out[n_idx] = make_float4(0.0f, 0.0f, 0.0f, 0.0f);
    grid_out[n_total + n_idx] = make_float4(mp.fsi1.w, 0.0f, 0.0f, 0.0f);
    return;
  }
  float dx = mp.spacing_g.x, dy = mp.spacing_g.y, dz = mp.spacing_g.z;
  double m_acc = 0.0, px_acc = 0.0, py_acc = 0.0, pz_acc = 0.0;
  float eth_acc = 0.0f, mcp_acc = 0.0f; bool is_pinned = false;
  for (uint32_t dz_i = 0u; dz_i < 3u; ++dz_i) {
    uint32_t c_off = 2u - dz_i, hz_base = (threadIdx.z + dz_i) * 36u;
    for (uint32_t dy_i = 0u; dy_i < 3u; ++dy_i) {
      uint32_t b_off = 2u - dy_i, hy_base = hz_base + (threadIdx.y + dy_i) * 6u + threadIdx.x;
      for (uint32_t dx_i = 0u; dx_i < 3u; ++dx_i) {
        uint32_t aid = sh_aid[hy_base + dx_i];
        if (aid == 0xffffffffu) continue;
        uint32_t corner = (c_off * 3u + b_off) * 3u + (2u - dx_i);
        UlgCellCornerCuda cc = cell_corners[aid * 27u + corner];
        m_acc += cc.m; px_acc += cc.px; py_acc += cc.py; pz_acc += cc.pz;
        eth_acc += cc.eth; mcp_acc += cc.mcp; if (cc.pin > 0.5f) is_pinned = true;
      }
    }
  }
  float m = float(m_acc);
  if (!(m > 1.0e-12f)) {
    grid_out[n_idx] = make_float4(0.0f, 0.0f, 0.0f, 0.0f);
    grid_out[n_total + n_idx] = make_float4(mp.fsi1.w, 0.0f, 0.0f, 0.0f);
    return;
  }
  float3 v = make_float3(float(px_acc / m_acc), float(py_acc / m_acc), float(pz_acc / m_acc));
  if (!(fabsf(v.x) < 1.0e6f && fabsf(v.y) < 1.0e6f && fabsf(v.z) < 1.0e6f)) v = make_float3(0.0f, 0.0f, 0.0f);
  float t_node = mp.fsi1.w, has_t = 0.0f;
  if (mcp_acc > 1.0e-30f) { t_node = ulg_clampf(300.0f + (eth_acc / mcp_acc), 1.9f, 10000.0f); has_t = 1.0f; }
  if (is_pinned) {
    grid_out[n_idx] = make_float4(0.0f, 0.0f, 0.0f, m);
    grid_out[n_total + n_idx] = make_float4(t_node, has_t, 1.0f, 0.0f); return;
  }
  float dt = mp.origin_dt.w;
  v.y += mp.spacing_g.w * dt;
  if (mp.scale_fric.w > 0.0f) v = ulg_mul3(v, expf(-mp.scale_fric.w * dt));
  float y_world = mp.origin_dt.y + float(iy) * dy, mu = ulg_maxf(0.0f, mp.scale_fric.z);
  if ((iy <= 1u || y_world <= mp.scale_fric.y) && v.y < 0.0f) {
    float dv_n = -v.y; v.y = 0.0f;
    float vt_len = sqrtf(v.x * v.x + v.z * v.z);
    if (vt_len > 1.0e-5f) { float sc = ulg_maxf(0.0f, 1.0f - mu * dv_n / vt_len); v.x *= sc; v.z *= sc; }
  }
  if (iy >= ny - 2u && v.y > 0.0f) v.y = 0.0f;
  if (ix <= 1u && v.x < 0.0f) v.x = 0.0f; if (ix >= nx - 2u && v.x > 0.0f) v.x = 0.0f;
  if (iz <= 1u && v.z < 0.0f) v.z = 0.0f; if (iz >= nz - 2u && v.z > 0.0f) v.z = 0.0f;
  float dx_min = ulg_minf(dx, ulg_minf(dy, dz));
  float v_cap = ulg_minf(65.0f, 0.45f * dx_min / ulg_maxf(1.0e-6f, dt)), spd = ulg_len3(v);
  if (spd > v_cap) v = ulg_mul3(v, v_cap / spd);
  grid_out[n_idx] = make_float4(v.x, v.y, v.z, m);
  grid_out[n_total + n_idx] = make_float4(t_node, has_t, 0.0f, 0.0f);
}

extern "C" __global__ void mpm_g2p_svd_cuda(
    UlgMpmParamsCuda mp,
    const UlgUnifiedMatRowCuda* __restrict__ materials,
    uint32_t n_mats,
    const UlgUnifiedMpmMetaCuda* __restrict__ mpm_meta,
    const uint32_t* __restrict__ sorted_pidx,
    const float4* __restrict__ grid_out,
    float4* __restrict__ p_soa) {
  uint32_t si = blockIdx.x * blockDim.x + threadIdx.x, cap = mp.counts.x;
  if (si >= cap) return;
  uint32_t pi = sorted_pidx[si]; if (pi >= cap) return;
  float4 pos_m = p_soa[pi]; float mass = pos_m.w; if (mass <= 0.0f) return;
  float4 vel_v0 = p_soa[cap + pi], sth = p_soa[2u * cap + pi];
  UlgUnifiedMpmMetaCuda mt = mpm_meta[pi];
  const uint32_t safe_mats = (n_mats > 0u) ? n_mats : 1u;
  const uint32_t mid = (mt.mat_id < safe_mats) ? mt.mat_id : (safe_mats - 1u);
  UlgUnifiedMatRowCuda mat = materials[mid];
  float rho0 = ulg_maxf(100.0f, mat.mech.x), k_mat = ulg_maxf(1.0e8f, mat.mech.y), g_mat = ulg_maxf(0.0f, mat.mech.z), sig_y0 = ulg_maxf(1.0e5f, mat.mech.w);
  float t_melt = ulg_maxf(250.0f, mat.thermo.x), t_boil = ulg_maxf(t_melt + 50.0f, mat.thermo.y);
  float cp_mat = ulg_maxf(120.0f, mat.thermo.z), k_th = ulg_maxf(0.1f, mat.thermo.w);
  float dh_fus = ulg_maxf(2.0e4f, mat.phase.x), dh_vap = ulg_maxf(0.0f, mat.phase.y);
  float dt = mp.origin_dt.w, dx = mp.spacing_g.x, dy = mp.spacing_g.y, dz = mp.spacing_g.z, dx_min = ulg_minf(dx, ulg_minf(dy, dz));
  float inv_dx = 1.0f / dx, inv_dy = 1.0f / dy, inv_dz = 1.0f / dz;
  uint32_t nx = mp.grid_dims.x, ny = mp.grid_dims.y, nz = mp.grid_dims.z, n_total = mp.grid_dims.w;
  float gx = ulg_clampf((pos_m.x - mp.origin_dt.x) * inv_dx, 1.1f, float(nx) - 2.1f);
  float gy = ulg_clampf((pos_m.y - mp.origin_dt.y) * inv_dy, 1.1f, float(ny) - 2.1f);
  float gz = ulg_clampf((pos_m.z - mp.origin_dt.z) * inv_dz, 1.1f, float(nz) - 2.1f);
  int bx = int(floorf(gx - 0.5f)); bx = (bx < 0) ? 0 : ((bx > int(nx) - 3) ? (int(nx) - 3) : bx);
  int by = int(floorf(gy - 0.5f)); by = (by < 0) ? 0 : ((by > int(ny) - 3) ? (int(ny) - 3) : by);
  int bz = int(floorf(gz - 0.5f)); bz = (bz < 0) ? 0 : ((bz > int(nz) - 3) ? (int(nz) - 3) : bz);
  float fx = gx - float(bx), fy = gy - float(by), fz = gz - float(bz);
  float3 wxr = ulg_bspline_w(fx), wyr = ulg_bspline_w(fy), wzr = ulg_bspline_w(fz);
  float3 wx = make_float3(ulg_maxf(wxr.x, 0.0f), ulg_maxf(wxr.y, 0.0f), ulg_maxf(wxr.z, 0.0f));
  float wy_a[3] = { ulg_maxf(wyr.x, 0.0f), ulg_maxf(wyr.y, 0.0f), ulg_maxf(wyr.z, 0.0f) };
  float wz_a[3] = { ulg_maxf(wzr.x, 0.0f), ulg_maxf(wzr.y, 0.0f), ulg_maxf(wzr.z, 0.0f) };
  float wxd0 = wx.x * (-fx) * (4.0f * inv_dx), wxd1 = wx.y * (1.0f - fx) * (4.0f * inv_dx), wxd2 = wx.z * (2.0f - fx) * (4.0f * inv_dx);
  float wyd[3] = { wy_a[0] * (-fy) * (4.0f * inv_dy), wy_a[1] * (1.0f - fy) * (4.0f * inv_dy), wy_a[2] * (2.0f - fy) * (4.0f * inv_dy) };
  float wzd[3] = { wz_a[0] * (-fz) * (4.0f * inv_dz), wz_a[1] * (1.0f - fz) * (4.0f * inv_dz), wz_a[2] * (2.0f - fz) * (4.0f * inv_dz) };
  float3 v_new = make_float3(0.0f,0.0f,0.0f), c0 = make_float3(0.0f,0.0f,0.0f), c1 = make_float3(0.0f,0.0f,0.0f), c2 = make_float3(0.0f,0.0f,0.0f);
  float t_grid_sum = 0.0f, t_w_sum = 0.0f;
  for (int c = 0; c < 3; ++c) {
    uint32_t z_base = uint32_t(bz + c) * ny;
    float3 pv = make_float3(0.0f,0.0f,0.0f), pc0 = make_float3(0.0f,0.0f,0.0f), pc1 = make_float3(0.0f,0.0f,0.0f);
    float ptg = 0.0f, ptw = 0.0f;
    for (int b = 0; b < 3; ++b) {
      uint32_t rb = (z_base + uint32_t(by + b)) * nx + uint32_t(bx);
      float4 gv0 = grid_out[rb], gv1 = grid_out[rb + 1u], gv2 = grid_out[rb + 2u];
      float4 gt0 = grid_out[n_total + rb], gt1 = grid_out[n_total + rb + 1u], gt2 = grid_out[n_total + rb + 2u];
      float3 v0 = make_float3(gv0.x, gv0.y, gv0.z), v1 = make_float3(gv1.x, gv1.y, gv1.z), v2 = make_float3(gv2.x, gv2.y, gv2.z);
      float3 rv = ulg_add3(ulg_add3(ulg_mul3(v0, wx.x), ulg_mul3(v1, wx.y)), ulg_mul3(v2, wx.z));
      float3 rc0 = ulg_add3(ulg_add3(ulg_mul3(v0, wxd0), ulg_mul3(v1, wxd1)), ulg_mul3(v2, wxd2));
      float wyb = wy_a[b];
      pv = ulg_add3(pv, ulg_mul3(rv, wyb));
      pc0 = ulg_add3(pc0, ulg_mul3(rc0, wyb));
      pc1 = ulg_add3(pc1, ulg_mul3(rv, wyd[b]));
      float f0 = (gt0.y > 0.5f) ? wx.x : 0.0f, f1 = (gt1.y > 0.5f) ? wx.y : 0.0f, f2 = (gt2.y > 0.5f) ? wx.z : 0.0f;
      ptg += wyb * (f0 * gt0.x + f1 * gt1.x + f2 * gt2.x);
      ptw += wyb * (f0 + f1 + f2);
    }
    float wzc = wz_a[c];
    v_new = ulg_add3(v_new, ulg_mul3(pv, wzc));
    c0 = ulg_add3(c0, ulg_mul3(pc0, wzc));
    c1 = ulg_add3(c1, ulg_mul3(pc1, wzc));
    c2 = ulg_add3(c2, ulg_mul3(pv, wzd[c]));
    t_grid_sum += wzc * ptg; t_w_sum += wzc * ptw;
  }
  float melt_f = ulg_clampf(sth.x, 0.0f, 1.0f), dmg = ulg_clampf(sth.y, 0.0f, 1.0f), eq_pl = ulg_maxf(0.0f, sth.z), t_p = ulg_maxf(1.9f, sth.w);
  float vap_f = ulg_clampf(p_soa[6u * cap + pi].w, 0.0f, 1.0f);
  float h_sol = cp_mat * t_melt, h_boil = cp_mat * t_boil + dh_fus;
  float h_cur = cp_mat * t_p + melt_f * dh_fus + vap_f * dh_vap;
  if (t_w_sum > 1.0e-4f) {
    float cond_frac = eshkol_fourier_cond_alpha(k_th, rho0, cp_mat, dt, dx_min);
    h_cur = ulg_maxf(cp_mat * 1.9f, h_cur + cp_mat * ((t_grid_sum / t_w_sum) - t_p) * cond_frac);
  }
  melt_f = ulg_clampf(eshkol_stefan_melt_fraction(h_cur, h_sol, dh_fus), 0.0f, 1.0f);
  vap_f = (dh_vap > 0.0f && h_cur > h_boil) ? ulg_clampf((h_cur - h_boil) / dh_vap, 0.0f, 1.0f) : 0.0f;
  t_p = ulg_clampf((h_cur - melt_f * dh_fus - vap_f * dh_vap) / cp_mat, 1.9f, 10000.0f);
  float rep_w = ulg_maxf(p_soa[5u * cap + pi].w, ulg_maxf(1.0f, mp.interact0.x));
  if (((mt.flags & 1u) != 0u) && (melt_f < 0.55f)) {
    p_soa[cap + pi] = make_float4(0.0f, 0.0f, 0.0f, vel_v0.w);
    p_soa[2u * cap + pi] = make_float4(melt_f, dmg, eq_pl, t_p);
    p_soa[3u * cap + pi] = make_float4(1.0f, 0.0f, 0.0f, 1.0f);
    p_soa[4u * cap + pi] = make_float4(0.0f, 1.0f, 0.0f, p_soa[4u * cap + pi].w);
    p_soa[5u * cap + pi] = make_float4(0.0f, 0.0f, 1.0f, rep_w);
    p_soa[6u * cap + pi] = make_float4(0.0f, 0.0f, 0.0f, vap_f);
    p_soa[7u * cap + pi] = make_float4(0.0f, 0.0f, 0.0f, 0.0f); p_soa[8u * cap + pi] = make_float4(0.0f, 0.0f, 0.0f, 0.0f);
    return;
  }
  float3 pos_new = ulg_add3(make_float3(pos_m.x, pos_m.y, pos_m.z), ulg_mul3(v_new, dt));
  float xmin = mp.origin_dt.x + 1.15f*dx, xmax = mp.origin_dt.x + (float(nx)-2.15f)*dx;
  float ymin = ulg_maxf(mp.scale_fric.y, mp.origin_dt.y + 1.15f*dy), ymax = mp.origin_dt.y + (float(ny)-2.15f)*dy;
  float zmin = mp.origin_dt.z + 1.15f*dz, zmax = mp.origin_dt.z + (float(nz)-2.15f)*dz;
  if (pos_new.x < xmin) { pos_new.x = xmin; v_new.x = ulg_maxf(0.0f, v_new.x); } else if (pos_new.x > xmax) { pos_new.x = xmax; v_new.x = ulg_minf(0.0f, v_new.x); }
  if (pos_new.y < ymin) { pos_new.y = ymin; v_new.y = ulg_maxf(0.0f, v_new.y); } else if (pos_new.y > ymax) { pos_new.y = ymax; v_new.y = ulg_minf(0.0f, v_new.y); }
  if (pos_new.z < zmin) { pos_new.z = zmin; v_new.z = ulg_maxf(0.0f, v_new.z); } else if (pos_new.z > zmax) { pos_new.z = zmax; v_new.z = ulg_minf(0.0f, v_new.z); }
  float4 f0o = p_soa[3u*cap+pi], f1o = p_soa[4u*cap+pi], f2o = p_soa[5u*cap+pi];
  UlgMat3Cuda F_old = { make_float3(f0o.x,f0o.y,f0o.z), make_float3(f1o.x,f1o.y,f1o.z), make_float3(f2o.x,f2o.y,f2o.z) };
  UlgMat3Cuda I_dtC = { make_float3(1.0f+dt*c0.x, dt*c0.y, dt*c0.z), make_float3(dt*c1.x, 1.0f+dt*c1.y, dt*c1.z), make_float3(dt*c2.x, dt*c2.y, 1.0f+dt*c2.z) };
  UlgMat3Cuda F_new = ulg_mat3_mul(I_dtC, F_old);
  float det_trial = ulg_mat3_det(F_new), J_new = (det_trial > 0.05f) ? ulg_clampf(det_trial, 0.35f, 3.0f) : 0.35f;
  if (melt_f >= 0.65f || !(det_trial > 0.05f)) {
    float s_iso = powf(J_new, 1.0f / 3.0f);
    F_new.c0 = make_float3(s_iso,0.0f,0.0f); F_new.c1 = make_float3(0.0f,s_iso,0.0f); F_new.c2 = make_float3(0.0f,0.0f,s_iso);
  } else if (g_mat > 0.0f) {
    float cfl_r = dx_min / ulg_maxf(1.0e-5f, dt);
    float g_num = g_mat * ulg_minf(1.0f, (0.14f * rho0 * cfl_r * cfl_r) / ulg_maxf(1.0e5f, k_mat + 1.3333333f * g_mat));
    float eps_y = sig_y0 / ulg_maxf(1.0e5f, 2.0f * ulg_maxf(1.0e5f, g_num));
    bool run_svd = !(det_trial > 0.0f) || !(eps_y >= 3.0e-3f);
    if (!run_svd) {
      float tr_ftf = ulg_dot3(F_new.c0, F_new.c0) + ulg_dot3(F_new.c1, F_new.c1) + ulg_dot3(F_new.c2, F_new.c2);
      float dev2_ub = tr_ftf - 3.0f * powf(det_trial, 2.0f / 3.0f);
      float eps_safe = 0.95f * eps_y;
      run_svd = !(dev2_ub + 8.0e-6f * tr_ftf <= eps_safe * eps_safe);
    }
    if (run_svd) {
      UlgMat3Cuda R = ulg_svd3x3_polar_rot(F_new), U_sym = ulg_mat3_mul(ulg_mat3_T(R), F_new);
      float tr_e = (U_sym.c0.x + U_sym.c1.y + U_sym.c2.z - 3.0f) * (1.0f / 3.0f);
      float3 d0 = make_float3(U_sym.c0.x-1.0f-tr_e, U_sym.c0.y, U_sym.c0.z);
      float3 d1 = make_float3(U_sym.c1.x, U_sym.c1.y-1.0f-tr_e, U_sym.c1.z);
      float3 d2 = make_float3(U_sym.c2.x, U_sym.c2.y, U_sym.c2.z-1.0f-tr_e);
      float dev_norm = sqrtf(ulg_maxf(0.0f, ulg_dot3(d0,d0) + ulg_dot3(d1,d1) + ulg_dot3(d2,d2)));
      if (dev_norm > eps_y && dev_norm > 1.0e-6f) {
        float sk = eps_y / dev_norm; eq_pl += (dev_norm - eps_y);
        UlgMat3Cuda U_ret = {
          make_float3(1.0f+tr_e+d0.x*sk, d0.y*sk, d0.z*sk),
          make_float3(d1.x*sk, 1.0f+tr_e+d1.y*sk, d1.z*sk),
          make_float3(d2.x*sk, d2.y*sk, 1.0f+tr_e+d2.z*sk)
        };
        F_new = ulg_mat3_mul(R, U_ret);
      }
    }
  }
  p_soa[pi] = make_float4(pos_new.x, pos_new.y, pos_new.z, mass);
  p_soa[cap + pi] = make_float4(v_new.x, v_new.y, v_new.z, vel_v0.w);
  p_soa[2u * cap + pi] = make_float4(melt_f, dmg, eq_pl, t_p);
  p_soa[3u * cap + pi] = make_float4(F_new.c0.x, F_new.c0.y, F_new.c0.z, J_new);
  p_soa[4u * cap + pi] = make_float4(F_new.c1.x, F_new.c1.y, F_new.c1.z, f1o.w);
  p_soa[5u * cap + pi] = make_float4(F_new.c2.x, F_new.c2.y, F_new.c2.z, rep_w);
  p_soa[6u * cap + pi] = make_float4(c0.x, c0.y, c0.z, vap_f);
  p_soa[7u * cap + pi] = make_float4(c1.x, c1.y, c1.z, 0.0f); p_soa[8u * cap + pi] = make_float4(c2.x, c2.y, c2.z, 0.0f);
}

extern "C" __global__ void mpm_reduce_metrics_stage1_cuda(
    UlgMpmParamsCuda mp,
    const float4* __restrict__ p_soa,
    float4* __restrict__ partials) {
  __shared__ double r_act[128], r_m[128], r_ke[128], r_px[128], r_py[128], r_pz[128], r_mm[128];
  __shared__ float r_maxt[128];
  __shared__ float4 r_c[128];
  uint32_t tid = threadIdx.x, pi = blockIdx.x * 128u + tid, cap = mp.counts.x;
  double act = 0.0, m_eff = 0.0, ke = 0.0, px = 0.0, py = 0.0, pz = 0.0, mm = 0.0;
  float max_t = 0.0f;
  float4 vc = make_float4(0.0f, 0.0f, 0.0f, 0.0f);
  if (pi < cap) {
    float4 pm = p_soa[pi];
    if (pm.w > 0.0f) {
      float4 vv = p_soa[cap + pi], sth = p_soa[2u * cap + pi];
      float rep_w = ulg_maxf(p_soa[5u * cap + pi].w, ulg_maxf(1.0f, mp.interact0.x));
      double md = double(eshkol_rep_mass_scale(pm.w, rep_w));
      double vx = double(vv.x), vy = double(vv.y), vz = double(vv.z);
      float mf = ulg_clampf(sth.x, 0.0f, 1.0f), dm = ulg_clampf(sth.y, 0.0f, 1.0f);
      act = 1.0; m_eff = md; ke = 0.5 * md * (vx*vx + vy*vy + vz*vz); max_t = sth.w;
      px = md * vx; py = md * vy; pz = md * vz; mm = md * double(mf);
      vc = make_float4((mf >= 0.5f) ? 1.0f : 0.0f, rep_w, dm, sth.z);
    }
  }
  r_act[tid] = act; r_m[tid] = m_eff; r_ke[tid] = ke; r_maxt[tid] = max_t;
  r_px[tid] = px; r_py[tid] = py; r_pz[tid] = pz; r_mm[tid] = mm; r_c[tid] = vc;
  for (uint32_t s = 64u; s > 0u; s >>= 1u) {
    __syncthreads();
    if (tid < s) {
      r_act[tid] += r_act[tid + s]; r_m[tid] += r_m[tid + s]; r_ke[tid] += r_ke[tid + s];
      r_maxt[tid] = ulg_maxf(r_maxt[tid], r_maxt[tid + s]);
      r_px[tid] += r_px[tid + s]; r_py[tid] += r_py[tid + s]; r_pz[tid] += r_pz[tid + s]; r_mm[tid] += r_mm[tid + s];
      float4 oc = r_c[tid + s];
      r_c[tid] = make_float4(r_c[tid].x + oc.x, r_c[tid].y + oc.y, ulg_maxf(r_c[tid].z, oc.z), ulg_maxf(r_c[tid].w, oc.w));
    }
  }
  if (tid == 0u) {
    partials[blockIdx.x * 3u] = make_float4(float(r_act[0]), float(r_m[0]), float(r_ke[0]), r_maxt[0]);
    partials[blockIdx.x * 3u + 1u] = make_float4(float(r_px[0]), float(r_py[0]), float(r_pz[0]), float(r_mm[0]));
    partials[blockIdx.x * 3u + 2u] = r_c[0];
  }
}

extern "C" __global__ void mpm_reduce_metrics_stage2_cuda(
    UlgMpmParamsCuda mp,
    const float4* __restrict__ partials,
    float4* __restrict__ metrics_out) {
  __shared__ double r_act[128], r_m[128], r_ke[128], r_px[128], r_py[128], r_pz[128], r_mm[128];
  __shared__ float r_maxt[128];
  __shared__ float4 r_c[128];
  uint32_t tid = threadIdx.x, n_wg = (mp.counts.x + 127u) / 128u;
  double act = 0.0, m_eff = 0.0, ke = 0.0, px = 0.0, py = 0.0, pz = 0.0, mm = 0.0;
  float max_t = 0.0f;
  float4 vc = make_float4(0.0f, 0.0f, 0.0f, 0.0f);
  for (uint32_t i = tid; i < n_wg; i += 128u) {
    float4 pa = partials[i * 3u], pb = partials[i * 3u + 1u], pc = partials[i * 3u + 2u];
    act += double(pa.x); m_eff += double(pa.y); ke += double(pa.z); max_t = ulg_maxf(max_t, pa.w);
    px += double(pb.x); py += double(pb.y); pz += double(pb.z); mm += double(pb.w);
    vc = make_float4(vc.x + pc.x, vc.y + pc.y, ulg_maxf(vc.z, pc.z), ulg_maxf(vc.w, pc.w));
  }
  r_act[tid] = act; r_m[tid] = m_eff; r_ke[tid] = ke; r_maxt[tid] = max_t;
  r_px[tid] = px; r_py[tid] = py; r_pz[tid] = pz; r_mm[tid] = mm; r_c[tid] = vc;
  for (uint32_t s = 64u; s > 0u; s >>= 1u) {
    __syncthreads();
    if (tid < s) {
      r_act[tid] += r_act[tid + s]; r_m[tid] += r_m[tid + s]; r_ke[tid] += r_ke[tid + s];
      r_maxt[tid] = ulg_maxf(r_maxt[tid], r_maxt[tid + s]);
      r_px[tid] += r_px[tid + s]; r_py[tid] += r_py[tid + s]; r_pz[tid] += r_pz[tid + s]; r_mm[tid] += r_mm[tid + s];
      float4 oc = r_c[tid + s];
      r_c[tid] = make_float4(r_c[tid].x + oc.x, r_c[tid].y + oc.y, ulg_maxf(r_c[tid].z, oc.z), ulg_maxf(r_c[tid].w, oc.w));
    }
  }
  if (tid == 0u) {
    metrics_out[0u] = make_float4(float(r_act[0]), float(r_m[0]), float(r_ke[0]), r_maxt[0]);
    metrics_out[1u] = make_float4(float(r_px[0]), float(r_py[0]), float(r_pz[0]), float(r_mm[0]));
    metrics_out[2u] = r_c[0];
  }
}

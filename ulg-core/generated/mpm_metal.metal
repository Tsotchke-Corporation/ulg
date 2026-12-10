// ULG 2.0 Eshkol Law-Kernel MLS-MPM v2 (Apple Metal MSL 3.0 — 2.5 KiB SRAM Cell-Reduced P2G)
#include <metal_stdlib>
using namespace metal;

struct MpmParams {
  uint4 grid_dims; uint4 counts;
  float4 origin_dt; float4 spacing_g; float4 scale_fric;
  float4 fsi0; float4 fsi1; float4 heat0; float4 heat1;
  uint4 spawn_cfg; float4 obs0; uint4 melt_cfg;
  float4 interact0; float4 interact1;
};

struct UnifiedMatRow {
  float4 mech; float4 thermo; float4 phase; float4 em;
  float4 nuc; float4 nuc2; float4 pbr0; float4 pbr1;
};

struct UnifiedMpmMeta {
  uint mat_id; uint body_id; uint flags; uint source_elem_idx;
};

inline float eshkol_iso_pressure(float J, float k_vol) {
  return ((k_vol * (J - 1.0f)) * J);
}

inline float3 bspline_w(float f) {
  float a = 1.5f - f, b = f - 1.0f, c = f - 0.5f;
  return float3(0.5f * a * a, 0.75f - b * b, 0.5f * c * c);
}
inline float mat3_det(float3x3 m) { return dot(m[0], cross(m[1], m[2])); }
inline uint pad_idx(uint i) { return i + (i >> 5u); }

inline float3x3 svd3x3_polar_rot(float3x3 F) {
  float3x3 eye(float3(1,0,0), float3(0,1,0), float3(0,0,1));
  float s00 = dot(F[0], F[0]), s11 = dot(F[1], F[1]), s22 = dot(F[2], F[2]);
  float s01 = dot(F[0], F[1]), s02 = dot(F[0], F[2]), s12 = dot(F[1], F[2]);
  float tr_s = s00 + s11 + s22;
  if (!(tr_s > 1e-12f)) return eye;
  float3 v0(1,0,0), v1(0,1,0), v2(0,0,1);
  for (uint sw = 0; sw < 6; ++sw) {
    if (fabs(s01) <= 1e-7f * (s00 + s11) && fabs(s02) <= 1e-7f * (s00 + s22) && fabs(s12) <= 1e-7f * (s11 + s22)) break;
    if (fabs(s01) > 1e-7f * (s00 + s11)) {
      float tau = (s11 - s00) / (2.0f * s01);
      float t = (tau >= 0.0f) ? (1.0f / (tau + sqrt(1.0f + tau * tau))) : (-1.0f / (-tau + sqrt(1.0f + tau * tau)));
      float c = rsqrt(1.0f + t * t), s = t * c;
      float ns00 = c*c*s00 - 2.0f*s*c*s01 + s*s*s11, ns11 = s*s*s00 + 2.0f*s*c*s01 + c*c*s11;
      float ns02 = c*s02 - s*s12, ns12 = s*s02 + c*s12;
      s00 = ns00; s11 = ns11; s01 = 0.0f; s02 = ns02; s12 = ns12;
      float3 nv0 = c*v0 - s*v1, nv1 = s*v0 + c*v1; v0 = nv0; v1 = nv1;
    }
    if (fabs(s02) > 1e-7f * (s00 + s22)) {
      float tau = (s22 - s00) / (2.0f * s02);
      float t = (tau >= 0.0f) ? (1.0f / (tau + sqrt(1.0f + tau * tau))) : (-1.0f / (-tau + sqrt(1.0f + tau * tau)));
      float c = rsqrt(1.0f + t * t), s = t * c;
      float ns00 = c*c*s00 - 2.0f*s*c*s02 + s*s*s22, ns22 = s*s*s00 + 2.0f*s*c*s02 + c*c*s22;
      float ns01 = c*s01 - s*s12, ns12 = s*s01 + c*s12;
      s00 = ns00; s22 = ns22; s02 = 0.0f; s01 = ns01; s12 = ns12;
      float3 nv0 = c*v0 - s*v2, nv2 = s*v0 + c*v2; v0 = nv0; v2 = nv2;
    }
    if (fabs(s12) > 1e-7f * (s11 + s22)) {
      float tau = (s22 - s11) / (2.0f * s12);
      float t = (tau >= 0.0f) ? (1.0f / (tau + sqrt(1.0f + tau * tau))) : (-1.0f / (-tau + sqrt(1.0f + tau * tau)));
      float c = rsqrt(1.0f + t * t), s = t * c;
      float ns11 = c*c*s11 - 2.0f*s*c*s12 + s*s*s22, ns22 = s*s*s11 + 2.0f*s*c*s12 + c*c*s22;
      float ns01 = c*s01 - s*s02, ns02 = s*s01 + c*s02;
      s11 = ns11; s22 = ns22; s12 = 0.0f; s01 = ns01; s02 = ns02;
      float3 nv1 = c*v1 - s*v2, nv2 = s*v1 + c*v2; v1 = nv1; v2 = nv2;
    }
  }
  float3x3 V(v0, v1, v2); if (mat3_det(V) < 0.0f) V[2] = -V[2];
  float3 b0 = F * V[0], b1 = F * V[1], b2 = F * V[2];
  float n0 = length(b0), n1 = length(b1), n2 = length(b2);
  float n_ref = max(1e-6f, 1e-5f * sqrt(tr_s));
  bool g0 = n0 > n_ref, g1 = n1 > n_ref, g2 = n2 > n_ref;
  float3 u0(1,0,0), u1(0,1,0), u2(0,0,1);
  if (g0 && g1 && g2) {
    u0 = b0 / n0; float3 o1 = b1 - dot(b1, u0)*u0; u1 = o1 / max(1e-8f, length(o1));
    float3 o2 = b2 - dot(b2, u0)*u0 - dot(b2, u1)*u1; u2 = o2 / max(1e-8f, length(o2));
  } else if (g0 && g1) { u0 = b0/n0; float3 o1 = b1 - dot(b1,u0)*u0; u1 = o1/max(1e-8f,length(o1)); u2 = cross(u0,u1); }
  else if (g0 && g2) { u0 = b0/n0; float3 o2 = b2 - dot(b2,u0)*u0; u2 = o2/max(1e-8f,length(o2)); u1 = cross(u2,u0); }
  else if (g1 && g2) { u1 = b1/n1; float3 o2 = b2 - dot(b2,u1)*u1; u2 = o2/max(1e-8f,length(o2)); u0 = cross(u1,u2); }
  else if (g0) { u0 = b0/n0; float3 r = (fabs(u0.x)<0.9f)?float3(1,0,0):float3(0,1,0); u1 = normalize(cross(u0,r)); u2 = cross(u0,u1); }
  else if (g1) { u1 = b1/n1; float3 r = (fabs(u1.x)<0.9f)?float3(1,0,0):float3(0,0,1); u2 = normalize(cross(u1,r)); u0 = cross(u1,u2); }
  else if (g2) { u2 = b2/n2; float3 r = (fabs(u2.x)<0.9f)?float3(1,0,0):float3(0,1,0); u0 = normalize(cross(u2,r)); u1 = cross(u2,u0); }
  else return eye;
  float3x3 U(u0, u1, u2);
  if (mat3_det(U) < 0.0f) {
    if (n0 <= n1 && n0 <= n2) U[0] = -U[0]; else if (n1 <= n0 && n1 <= n2) U[1] = -U[1]; else U[2] = -U[2];
  }
  return U * transpose(V);
}

kernel void mpm_bin_clear(
  constant MpmParams& mp [[buffer(0)]],
  device atomic_uint* cell_counts [[buffer(1)]],
  device uint* sorted_pidx [[buffer(2)]],
  device atomic_uint* active_meta [[buffer(3)]],
  device uint* cell_active_id [[buffer(4)]],
  uint i [[thread_position_in_grid]]) {
  if (i == 0u) {
    atomic_store_explicit(&active_meta[0], 0u, memory_order_relaxed);
    atomic_store_explicit(&active_meta[1], 1u, memory_order_relaxed);
    atomic_store_explicit(&active_meta[2], 1u, memory_order_relaxed);
    atomic_store_explicit(&active_meta[3], 0u, memory_order_relaxed);
  }
  if (i < mp.grid_dims.w) { atomic_store_explicit(&cell_counts[i], 0u, memory_order_relaxed); cell_active_id[i] = 0xffffffffu; }
  if (i < mp.counts.x) sorted_pidx[i] = 0xffffffffu;
}

kernel void mpm_bin_count(
  constant MpmParams& mp [[buffer(0)]],
  device const float4* p_soa [[buffer(1)]],
  device atomic_uint* cell_counts [[buffer(2)]],
  device atomic_uint* active_meta [[buffer(3)]],
  device uint* active_cids [[buffer(4)]],
  device uint* cell_active_id [[buffer(5)]],
  uint pi [[thread_position_in_grid]]) {
  if (pi >= mp.counts.x) return;
  float4 pm = p_soa[pi];
  if (pm.w <= 0.0f) return;
  uint nx = mp.grid_dims.x, ny = mp.grid_dims.y, nz = mp.grid_dims.z;
  float inv_dx = 1.0f / mp.spacing_g.x, inv_dy = 1.0f / mp.spacing_g.y, inv_dz = 1.0f / mp.spacing_g.z;
  float gx = clamp((pm.x - mp.origin_dt.x) * inv_dx, 1.1f, float(nx) - 2.1f);
  float gy = clamp((pm.y - mp.origin_dt.y) * inv_dy, 1.1f, float(ny) - 2.1f);
  float gz = clamp((pm.z - mp.origin_dt.z) * inv_dz, 1.1f, float(nz) - 2.1f);
  uint bx = uint(clamp(int(floor(gx - 0.5f)), 0, int(nx) - 3));
  uint by = uint(clamp(int(floor(gy - 0.5f)), 0, int(ny) - 3));
  uint bz = uint(clamp(int(floor(gz - 0.5f)), 0, int(nz) - 3));
  uint cid = (bz * ny + by) * nx + bx;
  uint prev = atomic_fetch_add_explicit(&cell_counts[cid], 1u, memory_order_relaxed);
  if (prev == 0u) {
    uint aid = atomic_fetch_add_explicit(&active_meta[0], 1u, memory_order_relaxed);
    if (aid < min(mp.grid_dims.w, mp.counts.x)) { active_cids[aid] = cid; cell_active_id[cid] = aid; }
  } else if (prev == 256u) {
    atomic_store_explicit(&active_meta[3], 1u, memory_order_relaxed);
  }
}

kernel void mpm_scan_blocks(
  constant MpmParams& mp [[buffer(0)]],
  device const uint* cell_counts [[buffer(1)]],
  device uint* cell_offsets [[buffer(2)]],
  device uint* block_sums [[buffer(3)]],
  uint wgid [[threadgroup_position_in_grid]], uint tid [[thread_position_in_threadgroup]],
  uint sg_id [[simdgroup_index_in_threadgroup]], uint lane [[thread_index_in_simdgroup]], uint sg_size [[threads_per_simdgroup]]) {
  threadgroup uint sg_sums[64];
  uint base = wgid * 512u, n = mp.grid_dims.w, i0 = base + tid * 2u, i1 = i0 + 1u;
  uint v0 = (i0 < n) ? cell_counts[i0] : 0u;
  uint v1 = (i1 < n) ? cell_counts[i1] : 0u;
  uint pair = v0 + v1;
  uint s_excl = simd_prefix_exclusive_sum(pair);
  if (lane == sg_size - 1u || tid == 255u) sg_sums[sg_id] = s_excl + pair;
  threadgroup_barrier(mem_flags::mem_threadgroup);
  uint n_sg = (256u + sg_size - 1u) / sg_size;
  if (n_sg <= sg_size) {
    if (sg_id == 0u) {
      uint gv = (lane < n_sg) ? sg_sums[lane] : 0u;
      uint ge = simd_prefix_exclusive_sum(gv);
      if (lane < n_sg) sg_sums[lane] = ge;
      if (lane == n_sg - 1u) block_sums[wgid] = ge + gv;
    }
    threadgroup_barrier(mem_flags::mem_threadgroup);
  } else {
    uint m = (n_sg <= 32u) ? 32u : 64u;
    if (tid >= n_sg && tid < m) sg_sums[tid] = 0u;
    uint stride = 1u;
    for (uint d = m >> 1u; d > 0u; d >>= 1u) {
      threadgroup_barrier(mem_flags::mem_threadgroup);
      if (tid < d) {
        uint ai = stride * (2u * tid + 1u) - 1u;
        uint bi = stride * (2u * tid + 2u) - 1u;
        sg_sums[bi] += sg_sums[ai];
      }
      stride <<= 1u;
    }
    threadgroup_barrier(mem_flags::mem_threadgroup);
    if (tid == 0u) {
      block_sums[wgid] = sg_sums[m - 1u];
      sg_sums[m - 1u] = 0u;
    }
    for (uint d = 1u; d < m; d <<= 1u) {
      stride >>= 1u;
      threadgroup_barrier(mem_flags::mem_threadgroup);
      if (tid < d) {
        uint ai = stride * (2u * tid + 1u) - 1u;
        uint bi = stride * (2u * tid + 2u) - 1u;
        uint t = sg_sums[ai]; sg_sums[ai] = sg_sums[bi]; sg_sums[bi] += t;
      }
    }
    threadgroup_barrier(mem_flags::mem_threadgroup);
  }
  uint off = sg_sums[sg_id] + s_excl;
  if (i0 < n) cell_offsets[i0] = off;
  if (i1 < n) cell_offsets[i1] = off + v0;
}

kernel void mpm_scan_block_sums(
  constant MpmParams& mp [[buffer(0)]], device uint* block_sums [[buffer(1)]],
  uint tid [[thread_position_in_threadgroup]],
  uint sg_id [[simdgroup_index_in_threadgroup]], uint lane [[thread_index_in_simdgroup]], uint sg_size [[threads_per_simdgroup]]) {
  threadgroup uint sg_sums[64]; uint nb = (mp.grid_dims.w + 511u) / 512u;
  uint i0 = tid * 2u, i1 = i0 + 1u;
  uint v0 = (i0 < nb) ? block_sums[i0] : 0u;
  uint v1 = (i1 < nb) ? block_sums[i1] : 0u;
  uint pair = v0 + v1;
  uint s_excl = simd_prefix_exclusive_sum(pair);
  if (lane == sg_size - 1u || tid == 255u) sg_sums[sg_id] = s_excl + pair;
  threadgroup_barrier(mem_flags::mem_threadgroup);
  uint n_sg = (256u + sg_size - 1u) / sg_size;
  if (n_sg <= sg_size) {
    if (sg_id == 0u) {
      uint gv = (lane < n_sg) ? sg_sums[lane] : 0u;
      uint ge = simd_prefix_exclusive_sum(gv);
      if (lane < n_sg) sg_sums[lane] = ge;
    }
    threadgroup_barrier(mem_flags::mem_threadgroup);
  } else {
    uint m = (n_sg <= 32u) ? 32u : 64u;
    if (tid >= n_sg && tid < m) sg_sums[tid] = 0u;
    uint stride = 1u;
    for (uint d = m >> 1u; d > 0u; d >>= 1u) {
      threadgroup_barrier(mem_flags::mem_threadgroup);
      if (tid < d) {
        uint ai = stride * (2u * tid + 1u) - 1u;
        uint bi = stride * (2u * tid + 2u) - 1u;
        sg_sums[bi] += sg_sums[ai];
      }
      stride <<= 1u;
    }
    threadgroup_barrier(mem_flags::mem_threadgroup);
    if (tid == 0u) sg_sums[m - 1u] = 0u;
    for (uint d = 1u; d < m; d <<= 1u) {
      stride >>= 1u;
      threadgroup_barrier(mem_flags::mem_threadgroup);
      if (tid < d) {
        uint ai = stride * (2u * tid + 1u) - 1u;
        uint bi = stride * (2u * tid + 2u) - 1u;
        uint t = sg_sums[ai]; sg_sums[ai] = sg_sums[bi]; sg_sums[bi] += t;
      }
    }
    threadgroup_barrier(mem_flags::mem_threadgroup);
  }
  uint off = sg_sums[sg_id] + s_excl;
  if (i0 < nb) block_sums[i0] = off;
  if (i1 < nb) block_sums[i1] = off + v0;
}

kernel void mpm_scan_add_offsets(
  constant MpmParams& mp [[buffer(0)]], device const uint* cell_counts [[buffer(1)]],
  device const uint* block_sums [[buffer(2)]], device uint* cell_offsets [[buffer(3)]],
  device uint* cell_cursors [[buffer(4)]], device uint2* cell_span [[buffer(5)]],
  uint wgid [[threadgroup_position_in_grid]], uint tid [[thread_position_in_threadgroup]]) {
  uint base = wgid * 512u, n = mp.grid_dims.w, add = block_sums[wgid];
  uint i0 = base + tid, i1 = base + tid + 256u;
  if (i0 < n) { uint v = cell_offsets[i0] + add; cell_offsets[i0] = v; cell_cursors[i0] = v; cell_span[i0] = uint2(v, cell_counts[i0]); }
  if (i1 < n) { uint v = cell_offsets[i1] + add; cell_offsets[i1] = v; cell_cursors[i1] = v; cell_span[i1] = uint2(v, cell_counts[i1]); }
}

kernel void mpm_bin_scatter_idx(
  constant MpmParams& mp [[buffer(0)]], device const float4* p_soa [[buffer(1)]],
  device atomic_uint* cell_cursors [[buffer(2)]], device uint* sorted_pidx [[buffer(3)]],
  uint pi [[thread_position_in_grid]]) {
  if (pi >= mp.counts.x) return;
  float4 pm = p_soa[pi]; if (pm.w <= 0.0f) return;
  uint nx = mp.grid_dims.x, ny = mp.grid_dims.y, nz = mp.grid_dims.z;
  float inv_dx = 1.0f / mp.spacing_g.x, inv_dy = 1.0f / mp.spacing_g.y, inv_dz = 1.0f / mp.spacing_g.z;
  float gx = clamp((pm.x - mp.origin_dt.x) * inv_dx, 1.1f, float(nx) - 2.1f);
  float gy = clamp((pm.y - mp.origin_dt.y) * inv_dy, 1.1f, float(ny) - 2.1f);
  float gz = clamp((pm.z - mp.origin_dt.z) * inv_dz, 1.1f, float(nz) - 2.1f);
  uint bx = uint(clamp(int(floor(gx - 0.5f)), 0, int(nx) - 3));
  uint by = uint(clamp(int(floor(gy - 0.5f)), 0, int(ny) - 3));
  uint bz = uint(clamp(int(floor(gz - 0.5f)), 0, int(nz) - 3));
  uint cid = (bz * ny + by) * nx + bx;
  uint slot = atomic_fetch_add_explicit(&cell_cursors[cid], 1u, memory_order_relaxed);
  if (slot < mp.counts.x) sorted_pidx[slot] = pi;
}

kernel void mpm_cell_sort_idx(
  constant MpmParams& mp [[buffer(0)]], device const uint* active_meta [[buffer(1)]],
  device const uint* active_cids [[buffer(2)]], device const uint2* cell_span [[buffer(3)]],
  device uint* sorted_pidx [[buffer(4)]], uint aid [[thread_position_in_grid]]) {
  if (active_meta[3] == 0u) return;
  if (aid >= active_meta[0]) return;
  uint2 sp = cell_span[active_cids[aid]]; uint start = sp.x, cnt = sp.y;
  if (cnt <= 256u || start + cnt > mp.counts.x) return;
  uint gap = 1u; while (gap < cnt / 3u) gap = gap * 3u + 1u;
  while (gap >= 1u) {
    for (uint i = gap; i < cnt; ++i) {
      uint key = sorted_pidx[start + i]; uint j = i;
      while (j >= gap && sorted_pidx[start + j - gap] > key) { sorted_pidx[start + j] = sorted_pidx[start + j - gap]; j -= gap; }
      sorted_pidx[start + j] = key;
    }
    gap /= 3u;
  }
}

kernel void mpm_cell_reduce_p2g(
  constant MpmParams& mp [[buffer(0)]], device const UnifiedMatRow* materials [[buffer(1)]],
  device const UnifiedMpmMeta* mpm_meta [[buffer(2)]], device const uint* active_cids [[buffer(3)]],
  device const uint2* cell_span [[buffer(4)]], device const uint* sorted_pidx [[buffer(5)]],
  device const float4* p_soa [[buffer(6)]], device float4* cell_corners [[buffer(7)]],
  uint aid [[threadgroup_position_in_grid]], uint tid [[thread_position_in_threadgroup]], uint sg_size [[threads_per_simdgroup]]) {
  threadgroup uint4 sh_info;
  threadgroup uint sh_pidx[256];
  threadgroup float4 sh_fpos_m[32], sh_mv_eth[32], sh_a0_mcp[32], sh_a1_pin[32], sh_a2_pad[32];
  if (tid == 0u) { uint c0 = active_cids[aid]; uint2 s0 = cell_span[c0]; sh_info = uint4(c0, s0.x, s0.y, 0u); }
  threadgroup_barrier(mem_flags::mem_threadgroup);
  uint cid = sh_info.x, start = sh_info.y, cnt = sh_info.z;
  if (cnt == 0u) return;
  uint nx = mp.grid_dims.x, ny = mp.grid_dims.y, nz = mp.grid_dims.z, cap = mp.counts.x;
  bool use_sram_sort = (cnt <= 256u) && (start <= cap) && (cnt <= cap - start);
  uint reg_pi0 = cap, reg_pi1 = cap;
  bool use_reg_sort = use_sram_sort && (cnt <= 64u) && (sg_size == 32u);
  if (use_reg_sort) {
    uint v0 = (tid < cnt) ? sorted_pidx[start + tid] : 0xffffffffu;
    uint v1 = (tid + 32u < cnt) ? sorted_pidx[start + tid + 32u] : 0xffffffffu;
    if (cnt <= 32u) {
      if (cnt > 1u) {
        uint n_pad = 1u; while (n_pad < cnt) n_pad <<= 1u;
        for (uint k = 2u; k <= n_pad; k <<= 1u) {
          for (uint j = k >> 1u; j > 0u; j >>= 1u) {
            uint o0 = simd_shuffle_xor(v0, j);
            bool w0 = (((tid & k) == 0u) == ((tid & j) == 0u));
            v0 = w0 ? min(v0, o0) : max(v0, o0);
          }
        }
      }
    } else {
      for (uint k = 2u; k <= 32u; k <<= 1u) {
        for (uint j = k >> 1u; j > 0u; j >>= 1u) {
          uint o0 = simd_shuffle_xor(v0, j), o1 = simd_shuffle_xor(v1, j);
          bool w0 = (((tid & k) == 0u) == ((tid & j) == 0u));
          v0 = w0 ? min(v0, o0) : max(v0, o0);
          v1 = w0 ? max(v1, o1) : min(v1, o1);
        }
      }
      uint lo = min(v0, v1), hi = max(v0, v1);
      for (uint j = 16u; j > 0u; j >>= 1u) {
        uint o0 = simd_shuffle_xor(lo, j), o1 = simd_shuffle_xor(hi, j);
        bool w = ((tid & j) == 0u);
        lo = w ? min(lo, o0) : max(lo, o0);
        hi = w ? min(hi, o1) : max(hi, o1);
      }
      v0 = lo; v1 = hi;
    }
    reg_pi0 = v0; reg_pi1 = v1;
  } else if (use_sram_sort) {
    uint n_pad = 1u; while (n_pad < cnt) n_pad <<= 1u;
    for (uint idx = tid; idx < n_pad; idx += 32u) sh_pidx[idx] = (idx < cnt) ? sorted_pidx[start + idx] : 0xffffffffu;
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
  uint bx = cid % nx, by = (cid / nx) % ny, bz = cid / (nx * ny);
  float dx = mp.spacing_g.x, dy = mp.spacing_g.y, dz = mp.spacing_g.z, dx_min = min(dx, min(dy, dz));
  float inv_dx = 1.0f / dx, inv_dy = 1.0f / dy, inv_dz = 1.0f / dz;
  float dt = mp.origin_dt.w;
  float cfl_r = dx_min / max(1e-5f, dt), cfl_r2 = 0.14f * cfl_r * cfl_r, inv_dx_min2 = 1.0f / (dx_min * dx_min);
  float s_dx = -4.0f * dt * inv_dx, s_dy = -4.0f * dt * inv_dy, s_dz = -4.0f * dt * inv_dz;
  uint n_mats = max(1u, mp.spawn_cfg.w);
  int a_off = int(tid % 3u), b_off = int((tid / 3u) % 3u), c_off = int(tid / 9u);
  float fa_off = float(a_off), fb_off = float(b_off), fc_off = float(c_off);
  float ka0 = (a_off == 1) ? 0.75f : 0.0f, ka1 = (a_off == 1) ? -1.0f : 0.5f, ka2 = 1.5f - 0.5f * fa_off;
  float kb0 = (b_off == 1) ? 0.75f : 0.0f, kb1 = (b_off == 1) ? -1.0f : 0.5f, kb2 = 1.5f - 0.5f * fb_off;
  float kc0 = (c_off == 1) ? 0.75f : 0.0f, kc1 = (c_off == 1) ? -1.0f : 0.5f, kc2 = 1.5f - 0.5f * fc_off;
  bool is_center = (tid == 13u);
  float m_acc = 0.0f; float3 p_acc(0.0f); float eth_acc = 0.0f, mcp_acc = 0.0f, pinned_any = 0.0f;
  for (uint base = 0u; base < cnt; base += 32u) {
    uint chunk = min(32u, cnt - base);
    if (tid < chunk) {
      uint pi = use_reg_sort ? ((base == 0u) ? reg_pi0 : reg_pi1) : (use_sram_sort ? sh_pidx[base + tid] : ((start + base + tid < cap) ? sorted_pidx[start + base + tid] : cap));
      if (pi < cap) {
        float4 pos_m = p_soa[pi]; float mass = pos_m.w;
        if (mass > 0.0f) {
          float4 vel_v0 = p_soa[cap + pi], sth = p_soa[2u * cap + pi];
          UnifiedMpmMeta mt = mpm_meta[pi];
          UnifiedMatRow mat = materials[min(mt.mat_id, n_mats - 1u)];
          float rho0 = max(100.0f, mat.mech.x), k_mat = max(1e8f, mat.mech.y), g_mat = max(0.0f, mat.mech.z);
          float cp_mat = max(120.0f, mat.thermo.z), k_th = max(0.1f, mat.thermo.w);
          float stiff_scale = min(1.0f, (rho0 * cfl_r2) / max(1e5f, k_mat + 1.3333333f * g_mat));
          float k_num = k_mat * stiff_scale, g_num = g_mat * stiff_scale;
          float melt_f = clamp(sth.x, 0.0f, 1.0f), dmg = clamp(sth.y, 0.0f, 1.0f), vol0 = max(1e-7f, vel_v0.w);
          float3 f0 = p_soa[3u*cap+pi].xyz, f1 = p_soa[4u*cap+pi].xyz, f2 = p_soa[5u*cap+pi].xyz;
          float3 c0 = p_soa[6u*cap+pi].xyz, c1 = p_soa[7u*cap+pi].xyz, c2 = p_soa[8u*cap+pi].xyz;
          float3x3 F(f0, f1, f2);
          float det_f = mat3_det(F); float J = (det_f > 0.05f) ? clamp(det_f, 0.35f, 3.0f) : 0.35f;
          float intact_tens = (1.0f - melt_f) * (1.0f - dmg) * (1.0f - dmg);
          float k_vol = (J < 1.0f) ? (k_num * mix(1.0f, 0.45f, melt_f)) : (k_num * intact_tens);
          float p_iso = eshkol_iso_pressure(J, k_vol);
          float g_eff = g_num * intact_tens;
          float3x3 B = F * transpose(F); float gj = g_eff * pow(J, -2.0f / 3.0f);
          float p_minus_iso = p_iso - (B[0].x + B[1].y + B[2].z) * gj * (1.0f / 3.0f);
          float mu_visc = melt_f * min(k_num * dt * 0.25f, 2.5e3f);
          float t01 = gj * B[0].y + mu_visc * (c0.y + c1.x);
          float t02 = gj * B[0].z + mu_visc * (c0.z + c2.x);
          float t12 = gj * B[1].z + mu_visc * (c1.z + c2.y);
          float3 tau0(p_minus_iso + gj*B[0].x + mu_visc*(2.0f*c0.x), t01, t02);
          float3 tau1(t01, p_minus_iso + gj*B[1].y + mu_visc*(2.0f*c1.y), t12);
          float3 tau2(t02, t12, p_minus_iso + gj*B[2].z + mu_visc*(2.0f*c2.z));
          float3 A0_dx = (mass * dx) * c0 + tau0 * (vol0 * s_dx);
          float3 A1_dy = (mass * dy) * c1 + tau1 * (vol0 * s_dy);
          float3 A2_dz = (mass * dz) * c2 + tau2 * (vol0 * s_dz);
          float gx = clamp((pos_m.x - mp.origin_dt.x) * inv_dx, 1.1f, float(nx) - 2.1f);
          float gy = clamp((pos_m.y - mp.origin_dt.y) * inv_dy, 1.1f, float(ny) - 2.1f);
          float gz = clamp((pos_m.z - mp.origin_dt.z) * inv_dz, 1.1f, float(nz) - 2.1f);
          float cond_frac = clamp((k_th / (rho0 * cp_mat)) * dt * inv_dx_min2 * 2.0f, 0.0f, 0.20f);
          float mcp_cond = mass * cp_mat * cond_frac;
          sh_fpos_m[tid] = float4(gx - float(bx), gy - float(by), gz - float(bz), mass);
          sh_mv_eth[tid] = float4(mass * vel_v0.xyz, mcp_cond * clamp(sth.w - 300.0f, -299.0f, 9500.0f));
          sh_a0_mcp[tid] = float4(A0_dx, mcp_cond);
          sh_a1_pin[tid] = float4(A1_dy, (((mt.flags & 1u) != 0u) && (melt_f < 0.55f)) ? 1.0f : 0.0f);
          sh_a2_pad[tid] = float4(A2_dz, 0.0f);
        } else sh_fpos_m[tid] = float4(0.0f);
      } else sh_fpos_m[tid] = float4(0.0f);
    }
    threadgroup_barrier(mem_flags::mem_threadgroup);
    if (tid < 27u) {
      for (uint k = 0u; k < chunk; ++k) {
        float4 fm = sh_fpos_m[k]; float mass = fm.w;
        if (mass <= 0.0f) continue;
        float da = fm.x - ka2, db = fm.y - kb2, dc = fm.z - kc2;
        float w = (ka0 + ka1 * da * da) * (kb0 + kb1 * db * db) * (kc0 + kc1 * dc * dc);
        if (w <= 0.0f) continue;
        float4 mv_e = sh_mv_eth[k], a0_m = sh_a0_mcp[k], a1_p = sh_a1_pin[k], a2 = sh_a2_pad[k];
        float3 aff = mv_e.xyz + a0_m.xyz * (fa_off - fm.x) + a1_p.xyz * (fb_off - fm.y) + a2.xyz * (fc_off - fm.z);
        m_acc += w * mass; p_acc += w * aff;
        if (a0_m.w > 0.0f) { eth_acc += w * mv_e.w; mcp_acc += w * a0_m.w; }
        if (is_center && a1_p.w > 0.5f) pinned_any = 1.0f;
      }
    }
    threadgroup_barrier(mem_flags::mem_threadgroup);
  }
  if (tid < 27u) {
    uint oi = (aid * 27u + tid) * 2u;
    cell_corners[oi] = float4(p_acc, m_acc);
    cell_corners[oi + 1u] = float4(eth_acc, mcp_acc, pinned_any, 0.0f);
  }
}

kernel void mpm_node_collect_update(
  constant MpmParams& mp [[buffer(0)]], device const uint* cell_active_id [[buffer(1)]],
  device const float4* cell_corners [[buffer(2)]], device float4* grid_out [[buffer(3)]],
  uint3 wgid [[threadgroup_position_in_grid]], uint3 lid [[thread_position_in_threadgroup]],
  uint lidx [[thread_index_in_threadgroup]], uint3 gid [[thread_position_in_grid]]) {
  threadgroup uint sh_aid[216];
  threadgroup atomic_uint sh_any_active;
  uint nx = mp.grid_dims.x, ny = mp.grid_dims.y, nz = mp.grid_dims.z;
  if (lidx == 0u) atomic_store_explicit(&sh_any_active, 0u, memory_order_relaxed);
  threadgroup_barrier(mem_flags::mem_threadgroup);
  int base_x = int(wgid.x * 4u) - 2, base_y = int(wgid.y * 4u) - 2, base_z = int(wgid.z * 4u) - 2;
  int max_bx = int(nx) - 3, max_by = int(ny) - 3, max_bz = int(nz) - 3;
  uint local_any = 0u;
  for (uint k = lidx; k < 216u; k += 64u) {
    int hx = int(k % 6u), hy = int((k / 6u) % 6u), hz = int(k / 36u);
    int bx = base_x + hx, by = base_y + hy, bz = base_z + hz;
    uint aid = (bx >= 0 && bx <= max_bx && by >= 0 && by <= max_by && bz >= 0 && bz <= max_bz)
      ? cell_active_id[(uint(bz) * ny + uint(by)) * nx + uint(bx)] : 0xffffffffu;
    sh_aid[k] = aid;
    if (aid != 0xffffffffu) local_any = 1u;
  }
  if (local_any != 0u) atomic_store_explicit(&sh_any_active, 1u, memory_order_relaxed);
  threadgroup_barrier(mem_flags::mem_threadgroup);
  uint any_act = atomic_load_explicit(&sh_any_active, memory_order_relaxed);
  uint ix = gid.x, iy = gid.y, iz = gid.z;
  if (ix >= nx || iy >= ny || iz >= nz) return;
  uint n_idx = (iz * ny + iy) * nx + ix, n_total = mp.grid_dims.w;
  if (any_act == 0u) { grid_out[n_idx] = float4(0.0f); grid_out[n_total + n_idx] = float4(mp.fsi1.w, 0, 0, 0); return; }
  float dx = mp.spacing_g.x, dy = mp.spacing_g.y, dz = mp.spacing_g.z;
  float m_acc = 0.0f; float3 p_acc(0.0f); float eth_acc = 0.0f, mcp_acc = 0.0f; bool is_pinned = false;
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
        m_acc += pm.w; p_acc += pm.xyz; eth_acc += th.x; mcp_acc += th.y;
        if (th.z > 0.5f) is_pinned = true;
      }
    }
  }
  if (!(m_acc > 1e-12f)) { grid_out[n_idx] = float4(0.0f); grid_out[n_total + n_idx] = float4(mp.fsi1.w, 0, 0, 0); return; }
  float3 v = p_acc / m_acc;
  if (!(fabs(v.x) < 1e6f && fabs(v.y) < 1e6f && fabs(v.z) < 1e6f)) v = float3(0.0f);
  float t_node = mp.fsi1.w, has_t = 0.0f;
  if (mcp_acc > 1.0e-30f) { t_node = clamp(300.0f + eth_acc / mcp_acc, 1.9f, 10000.0f); has_t = 1.0f; }
  if (is_pinned) { grid_out[n_idx] = float4(0,0,0,m_acc); grid_out[n_total + n_idx] = float4(t_node, has_t, 1.0f, 0.0f); return; }
  float dt = mp.origin_dt.w; v.y += mp.spacing_g.w * dt; if (mp.scale_fric.w > 0.0f) v *= exp(-mp.scale_fric.w * dt);
  float y_world = mp.origin_dt.y + float(iy) * dy, mu = max(0.0f, mp.scale_fric.z);
  if ((iy <= 1u || y_world <= mp.scale_fric.y) && v.y < 0.0f) {
    float dv_n = -v.y; v.y = 0.0f; float vt_len = length(float2(v.x, v.z));
    if (vt_len > 1e-5f) { float sc = max(0.0f, 1.0f - mu * dv_n / vt_len); v.x *= sc; v.z *= sc; }
  }
  if (iy >= ny - 2u && v.y > 0.0f) v.y = 0.0f;
  if (ix <= 1u && v.x < 0.0f) v.x = 0.0f; if (ix >= nx - 2u && v.x > 0.0f) v.x = 0.0f;
  if (iz <= 1u && v.z < 0.0f) v.z = 0.0f; if (iz >= nz - 2u && v.z > 0.0f) v.z = 0.0f;
  float dx_min = min(dx, min(dy, dz));
  float v_cap = min(65.0f, 0.45f * dx_min / max(1e-6f, dt));
  float spd = length(v); if (spd > v_cap) v *= (v_cap / spd);
  grid_out[n_idx] = float4(v, m_acc); grid_out[n_total + n_idx] = float4(t_node, has_t, 0.0f, 0.0f);
}

kernel void mpm_g2p_svd(
  constant MpmParams& mp [[buffer(0)]], device const UnifiedMatRow* materials [[buffer(1)]],
  device const UnifiedMpmMeta* mpm_meta [[buffer(2)]], device const uint* sorted_pidx [[buffer(3)]],
  device const float4* grid_out [[buffer(4)]], device float4* p_soa [[buffer(5)]],
  uint si [[thread_position_in_grid]]) {
  uint cap = mp.counts.x; if (si >= cap) return;
  uint pi = sorted_pidx[si]; if (pi >= cap) return;
  float4 pos_m = p_soa[pi]; float mass = pos_m.w; if (mass <= 0.0f) return;
  float4 vel_v0 = p_soa[cap + pi], sth = p_soa[2u * cap + pi];
  UnifiedMpmMeta mt = mpm_meta[pi];
  UnifiedMatRow mat = materials[min(mt.mat_id, max(1u, mp.spawn_cfg.w) - 1u)];
  float rho0 = max(100.0f, mat.mech.x), k_mat = max(1e8f, mat.mech.y), g_mat = max(0.0f, mat.mech.z), sig_y0 = max(1e5f, mat.mech.w);
  float t_melt = max(250.0f, mat.thermo.x), cp_mat = max(120.0f, mat.thermo.z), k_th = max(0.1f, mat.thermo.w), dh_fus = max(2e4f, mat.phase.x);
  float dt = mp.origin_dt.w, dx = mp.spacing_g.x, dy = mp.spacing_g.y, dz = mp.spacing_g.z, dx_min = min(dx, min(dy, dz));
  float inv_dx = 1.0f / dx, inv_dy = 1.0f / dy, inv_dz = 1.0f / dz;
  uint nx = mp.grid_dims.x, ny = mp.grid_dims.y, nz = mp.grid_dims.z, n_total = mp.grid_dims.w;
  float gx = clamp((pos_m.x - mp.origin_dt.x) * inv_dx, 1.1f, float(nx) - 2.1f);
  float gy = clamp((pos_m.y - mp.origin_dt.y) * inv_dy, 1.1f, float(ny) - 2.1f);
  float gz = clamp((pos_m.z - mp.origin_dt.z) * inv_dz, 1.1f, float(nz) - 2.1f);
  int bx = clamp(int(floor(gx - 0.5f)), 0, int(nx) - 3), by = clamp(int(floor(gy - 0.5f)), 0, int(ny) - 3), bz = clamp(int(floor(gz - 0.5f)), 0, int(nz) - 3);
  float fx = gx - float(bx), fy = gy - float(by), fz = gz - float(bz);
  float3 wx = max(bspline_w(fx), float3(0.0f)), wy = max(bspline_w(fy), float3(0.0f)), wz = max(bspline_w(fz), float3(0.0f));
  float3 wxd = wx * (float3(-fx, 1.0f - fx, 2.0f - fx) * (4.0f * inv_dx));
  float3 wyd = wy * (float3(-fy, 1.0f - fy, 2.0f - fy) * (4.0f * inv_dy));
  float3 wzd = wz * (float3(-fz, 1.0f - fz, 2.0f - fz) * (4.0f * inv_dz));
  float3 v_new(0.0f), c0(0.0f), c1(0.0f), c2(0.0f); float t_grid_sum = 0.0f, t_w_sum = 0.0f;
  for (int c = 0; c < 3; ++c) {
    uint z_base = uint(bz + c) * ny;
    float3 pv(0.0f), pc0(0.0f), pc1(0.0f); float ptg = 0.0f, ptw = 0.0f;
    for (int b_i = 0; b_i < 3; ++b_i) {
      uint rb = (z_base + uint(by + b_i)) * nx + uint(bx);
      float3 v0 = grid_out[rb].xyz, v1 = grid_out[rb + 1u].xyz, v2 = grid_out[rb + 2u].xyz;
      float4 g0 = grid_out[n_total + rb], g1 = grid_out[n_total + rb + 1u], g2 = grid_out[n_total + rb + 2u];
      float3 rv = wx.x * v0 + wx.y * v1 + wx.z * v2;
      float3 rc0 = wxd.x * v0 + wxd.y * v1 + wxd.z * v2;
      float wyb = wy[b_i];
      pv += wyb * rv; pc0 += wyb * rc0; pc1 += wyd[b_i] * rv;
      float f0 = (g0.y > 0.5f) ? wx.x : 0.0f, f1 = (g1.y > 0.5f) ? wx.y : 0.0f, f2 = (g2.y > 0.5f) ? wx.z : 0.0f;
      ptg += wyb * (f0 * g0.x + f1 * g1.x + f2 * g2.x);
      ptw += wyb * (f0 + f1 + f2);
    }
    float wzc = wz[c];
    v_new += wzc * pv; c0 += wzc * pc0; c1 += wzc * pc1; c2 += wzd[c] * pv;
    t_grid_sum += wzc * ptg; t_w_sum += wzc * ptw;
  }
  float melt_f = clamp(sth.x, 0.0f, 1.0f), dmg = clamp(sth.y, 0.0f, 1.0f), eq_pl = max(0.0f, sth.z), t_p = max(1.9f, sth.w);
  float h_sol = cp_mat * t_melt, h_liq = h_sol + dh_fus, h_cur = cp_mat * t_p + melt_f * dh_fus;
  if (t_w_sum > 1e-4f) {
    float cond_frac = clamp((k_th / (rho0 * cp_mat)) * dt / (dx_min * dx_min) * 2.0f, 0.0f, 0.20f);
    h_cur = max(cp_mat * 1.9f, h_cur + cp_mat * (t_grid_sum / t_w_sum - t_p) * cond_frac);
  }
  if (h_cur <= h_sol) { melt_f = 0.0f; t_p = h_cur / cp_mat; }
  else if (h_cur >= h_liq) { melt_f = 1.0f; t_p = t_melt + (h_cur - h_liq) / cp_mat; }
  else { melt_f = clamp((h_cur - h_sol) / dh_fus, 0.0f, 1.0f); t_p = t_melt; }
  if (((mt.flags & 1u) != 0u) && (melt_f < 0.55f)) {
    p_soa[cap + pi] = float4(0,0,0,vel_v0.w); p_soa[2u*cap+pi] = float4(melt_f,dmg,eq_pl,t_p);
    p_soa[3u*cap+pi] = float4(1,0,0,1); p_soa[4u*cap+pi] = float4(0,1,0,p_soa[4u*cap+pi].w); p_soa[5u*cap+pi] = float4(0,0,1,0);
    p_soa[6u*cap+pi] = float4(0); p_soa[7u*cap+pi] = float4(0); p_soa[8u*cap+pi] = float4(0);
    return;
  }
  float3 pos_new = pos_m.xyz + v_new * dt;
  float xmin = mp.origin_dt.x + 1.15f*dx, xmax = mp.origin_dt.x + (float(nx)-2.15f)*dx;
  float ymin = max(mp.scale_fric.y, mp.origin_dt.y + 1.15f*dy), ymax = mp.origin_dt.y + (float(ny)-2.15f)*dy;
  float zmin = mp.origin_dt.z + 1.15f*dz, zmax = mp.origin_dt.z + (float(nz)-2.15f)*dz;
  if (pos_new.x < xmin) { pos_new.x = xmin; v_new.x = max(0.0f, v_new.x); } else if (pos_new.x > xmax) { pos_new.x = xmax; v_new.x = min(0.0f, v_new.x); }
  if (pos_new.y < ymin) { pos_new.y = ymin; v_new.y = max(0.0f, v_new.y); } else if (pos_new.y > ymax) { pos_new.y = ymax; v_new.y = min(0.0f, v_new.y); }
  if (pos_new.z < zmin) { pos_new.z = zmin; v_new.z = max(0.0f, v_new.z); } else if (pos_new.z > zmax) { pos_new.z = zmax; v_new.z = min(0.0f, v_new.z); }
  float3x3 F_old(p_soa[3u*cap+pi].xyz, p_soa[4u*cap+pi].xyz, p_soa[5u*cap+pi].xyz);
  float3x3 I_dtC(float3(1,0,0)+dt*c0, float3(0,1,0)+dt*c1, float3(0,0,1)+dt*c2);
  float3x3 F_new = I_dtC * F_old;
  float det_trial = mat3_det(F_new), J_new = (det_trial > 0.05f) ? clamp(det_trial, 0.35f, 3.0f) : 0.35f;
  if (melt_f >= 0.65f || !(det_trial > 0.05f)) {
    float s_iso = pow(J_new, 1.0f / 3.0f);
    F_new = float3x3(float3(s_iso,0,0), float3(0,s_iso,0), float3(0,0,s_iso));
  } else if (g_mat > 0.0f) {
    float cfl_r = dx_min / max(1e-5f, dt);
    float stiff_scale = min(1.0f, (0.14f * rho0 * cfl_r * cfl_r) / max(1e5f, k_mat + 1.3333333f * g_mat));
    float g_num = g_mat * stiff_scale;
    float eps_y = sig_y0 / max(1e5f, 2.0f * max(1e5f, g_num));
    bool run_svd = !(det_trial > 0.0f) || !(eps_y >= 3.0e-3f);
    if (!run_svd) {
      float tr_ftf = dot(F_new[0], F_new[0]) + dot(F_new[1], F_new[1]) + dot(F_new[2], F_new[2]);
      float dev2_ub = tr_ftf - 3.0f * pow(det_trial, 2.0f / 3.0f);
      float eps_safe = 0.95f * eps_y;
      run_svd = !(dev2_ub + 8.0e-6f * tr_ftf <= eps_safe * eps_safe);
    }
    if (run_svd) {
      float3x3 R = svd3x3_polar_rot(F_new), U_sym = transpose(R) * F_new;
      float tr_e = (U_sym[0].x + U_sym[1].y + U_sym[2].z - 3.0f) * (1.0f / 3.0f);
      float3 d0(U_sym[0].x-1.0f-tr_e, U_sym[0].y, U_sym[0].z);
      float3 d1(U_sym[1].x, U_sym[1].y-1.0f-tr_e, U_sym[1].z);
      float3 d2(U_sym[2].x, U_sym[2].y, U_sym[2].z-1.0f-tr_e);
      float dev_norm = sqrt(max(0.0f, dot(d0,d0)+dot(d1,d1)+dot(d2,d2)));
      if (dev_norm > eps_y && dev_norm > 1e-6f) {
        float shrink = eps_y / dev_norm; eq_pl += (dev_norm - eps_y);
        float3x3 U_ret(float3(1.0f+tr_e+d0.x*shrink, d0.y*shrink, d0.z*shrink), float3(d1.x*shrink, 1.0f+tr_e+d1.y*shrink, d1.z*shrink), float3(d2.x*shrink, d2.y*shrink, 1.0f+tr_e+d2.z*shrink));
        F_new = R * U_ret;
      }
    }
  }
  p_soa[pi] = float4(pos_new, mass); p_soa[cap+pi] = float4(v_new, vel_v0.w); p_soa[2u*cap+pi] = float4(melt_f, dmg, eq_pl, t_p);
  p_soa[3u*cap+pi] = float4(F_new[0], J_new); p_soa[4u*cap+pi] = float4(F_new[1], p_soa[4u*cap+pi].w); p_soa[5u*cap+pi] = float4(F_new[2], 0.0f);
  p_soa[6u*cap+pi] = float4(c0, 0.0f); p_soa[7u*cap+pi] = float4(c1, 0.0f); p_soa[8u*cap+pi] = float4(c2, 0.0f);
}

// === MODULE: vulkan_sw_cell_clear ===
#version 450
layout(std140, set = 0, binding = 0) uniform SwParams {
  uvec4 u0;
  vec4 u1; vec4 u2; vec4 u3; vec4 u4; vec4 u5; vec4 u6;
  uvec4 u7;
} sw;
const float SW_M_NA   = 0.02298977;
const float SW_M_H2O  = 0.01801528;
const float SW_M_NAOH = 0.03999711;
const float SW_M_H2   = 0.00201588;
const float SW_M_RXN  = 0.08201010;
const float SW_R_H2   = 0.024580875;
const float SW_RATIO_NA_W = SW_M_NA / SW_M_H2O;
const float SW_RATIO_W_NA = SW_M_H2O / SW_M_NA;
const float SW_CP_NA   = 1230.0;
const float SW_CP_H2O  = 4184.0;
const float SW_CP_NAOH = 1490.0;
const float SW_CP_H2   = 14304.0;
const float SW_T_IGN_H2_DEFAULT = 820.0;
const float SW_H2_LHV  = 1.2e8;
float sw_t_ign_h2(uint u7_y) {
  if (u7_y == 0u) return SW_T_IGN_H2_DEFAULT;
  float t = uintBitsToFloat(u7_y);
  return (t >= 300.0 && t <= 4000.0) ? t : SW_T_IGN_H2_DEFAULT;
}
float sw_pow_safe(float x, float y) {
  if (x < 0.0) {
    float yr = round(y);
    if (abs(y - yr) < 1.0e-5) {
      float p = pow(abs(x), yr);
      return ((int(yr) & 1) != 0) ? -p : p;
    }
    return pow(max(abs(x), 1.0e-30), y);
  }
  return pow(max(x, 0.0), y);
}
bool sw_is_nonfinite(float x) { return (floatBitsToUint(x) & 0x7F800000u) == 0x7F800000u; }
float sw_species_cp(vec4 sp) { return max(1.0e-6, sp.x * SW_CP_NA + sp.y * SW_CP_H2O + sp.z * SW_CP_NAOH + sp.w * SW_CP_H2); }
vec3 sw_bspline_w(float f) { float a = 1.5 - f, b = f - 1.0, c = f - 0.5; return vec3(0.5*a*a, 0.75 - b*b, 0.5*c*c); }
layout(local_size_x = 64, local_size_y = 1, local_size_z = 1) in;
layout(std430, set = 0, binding = 1) writeonly buffer CntBuf { uint cell_counts[]; };
layout(std430, set = 0, binding = 2) writeonly buffer MetaBuf { uint active_meta[]; };
layout(std430, set = 0, binding = 3) writeonly buffer AidBuf { uint cell_active_id[]; };
layout(std430, set = 0, binding = 4) writeonly buffer PidxBuf { uint sorted_pidx[]; };
void main() {
  uint i = gl_GlobalInvocationID.x, gn = min(sw.u0.z, 32u), n_grid = gn * gn * gn, cap = sw.u0.x;
  if (i == 0u) { active_meta[0u] = 0u; active_meta[1u] = 1u; active_meta[2u] = 1u; active_meta[3u] = 0u; }
  if (i < n_grid) { cell_counts[i] = 0u; cell_active_id[i] = 0xffffffffu; }
  if (i < cap) sorted_pidx[i] = 0xffffffffu;
}

// === MODULE: vulkan_sw_cell_count ===
#version 450
layout(std140, set = 0, binding = 0) uniform SwParams {
  uvec4 u0;
  vec4 u1; vec4 u2; vec4 u3; vec4 u4; vec4 u5; vec4 u6;
  uvec4 u7;
} sw;
const float SW_M_NA   = 0.02298977;
const float SW_M_H2O  = 0.01801528;
const float SW_M_NAOH = 0.03999711;
const float SW_M_H2   = 0.00201588;
const float SW_M_RXN  = 0.08201010;
const float SW_R_H2   = 0.024580875;
const float SW_RATIO_NA_W = SW_M_NA / SW_M_H2O;
const float SW_RATIO_W_NA = SW_M_H2O / SW_M_NA;
const float SW_CP_NA   = 1230.0;
const float SW_CP_H2O  = 4184.0;
const float SW_CP_NAOH = 1490.0;
const float SW_CP_H2   = 14304.0;
const float SW_T_IGN_H2_DEFAULT = 820.0;
const float SW_H2_LHV  = 1.2e8;
float sw_t_ign_h2(uint u7_y) {
  if (u7_y == 0u) return SW_T_IGN_H2_DEFAULT;
  float t = uintBitsToFloat(u7_y);
  return (t >= 300.0 && t <= 4000.0) ? t : SW_T_IGN_H2_DEFAULT;
}
float sw_pow_safe(float x, float y) {
  if (x < 0.0) {
    float yr = round(y);
    if (abs(y - yr) < 1.0e-5) {
      float p = pow(abs(x), yr);
      return ((int(yr) & 1) != 0) ? -p : p;
    }
    return pow(max(abs(x), 1.0e-30), y);
  }
  return pow(max(x, 0.0), y);
}
bool sw_is_nonfinite(float x) { return (floatBitsToUint(x) & 0x7F800000u) == 0x7F800000u; }
float sw_species_cp(vec4 sp) { return max(1.0e-6, sp.x * SW_CP_NA + sp.y * SW_CP_H2O + sp.z * SW_CP_NAOH + sp.w * SW_CP_H2); }
vec3 sw_bspline_w(float f) { float a = 1.5 - f, b = f - 1.0, c = f - 0.5; return vec3(0.5*a*a, 0.75 - b*b, 0.5*c*c); }
layout(local_size_x = 64, local_size_y = 1, local_size_z = 1) in;
layout(std430, set = 0, binding = 1) readonly buffer SoaBuf { vec4 p_soa[]; };
layout(std430, set = 0, binding = 2) buffer CntBuf { uint cell_counts[]; };
layout(std430, set = 0, binding = 3) buffer MetaBuf { uint active_meta[]; };
void main() {
  uint pi = gl_GlobalInvocationID.x, gn = min(sw.u0.z, 32u);
  if (pi >= sw.u0.x || gn < 4u) return;
  vec4 pm = p_soa[pi]; if (pm.w <= 0.0) return;
  float inv_dx = sw.u1.z;
  vec3 gp = clamp(pm.xyz * inv_dx, vec3(1.1), vec3(float(gn) - 2.1));
  uvec3 b = uvec3(clamp(ivec3(floor(gp - vec3(0.5))), ivec3(0), ivec3(int(gn) - 3)));
  uint cid = (b.z * gn + b.y) * gn + b.x;
  uint prev = atomicAdd(cell_counts[cid], 1u);
  if (prev == 256u) atomicOr(active_meta[3u], 1u);
}

// === MODULE: vulkan_sw_scan_blocks ===
#version 450
layout(std140, set = 0, binding = 0) uniform SwParams {
  uvec4 u0;
  vec4 u1; vec4 u2; vec4 u3; vec4 u4; vec4 u5; vec4 u6;
  uvec4 u7;
} sw;
const float SW_M_NA   = 0.02298977;
const float SW_M_H2O  = 0.01801528;
const float SW_M_NAOH = 0.03999711;
const float SW_M_H2   = 0.00201588;
const float SW_M_RXN  = 0.08201010;
const float SW_R_H2   = 0.024580875;
const float SW_RATIO_NA_W = SW_M_NA / SW_M_H2O;
const float SW_RATIO_W_NA = SW_M_H2O / SW_M_NA;
const float SW_CP_NA   = 1230.0;
const float SW_CP_H2O  = 4184.0;
const float SW_CP_NAOH = 1490.0;
const float SW_CP_H2   = 14304.0;
const float SW_T_IGN_H2_DEFAULT = 820.0;
const float SW_H2_LHV  = 1.2e8;
float sw_t_ign_h2(uint u7_y) {
  if (u7_y == 0u) return SW_T_IGN_H2_DEFAULT;
  float t = uintBitsToFloat(u7_y);
  return (t >= 300.0 && t <= 4000.0) ? t : SW_T_IGN_H2_DEFAULT;
}
float sw_pow_safe(float x, float y) {
  if (x < 0.0) {
    float yr = round(y);
    if (abs(y - yr) < 1.0e-5) {
      float p = pow(abs(x), yr);
      return ((int(yr) & 1) != 0) ? -p : p;
    }
    return pow(max(abs(x), 1.0e-30), y);
  }
  return pow(max(x, 0.0), y);
}
bool sw_is_nonfinite(float x) { return (floatBitsToUint(x) & 0x7F800000u) == 0x7F800000u; }
float sw_species_cp(vec4 sp) { return max(1.0e-6, sp.x * SW_CP_NA + sp.y * SW_CP_H2O + sp.z * SW_CP_NAOH + sp.w * SW_CP_H2); }
vec3 sw_bspline_w(float f) { float a = 1.5 - f, b = f - 1.0, c = f - 0.5; return vec3(0.5*a*a, 0.75 - b*b, 0.5*c*c); }
layout(local_size_x = 256, local_size_y = 1, local_size_z = 1) in;
layout(std430, set = 0, binding = 1) readonly buffer CntBuf { uint cell_counts[]; };
layout(std430, set = 0, binding = 2) writeonly buffer OffBuf { uint cell_offsets[]; };
layout(std430, set = 0, binding = 3) writeonly buffer AidBuf { uint cell_active_id[]; };
layout(std430, set = 0, binding = 4) writeonly buffer SumBuf { uint block_sums[]; };
shared uint scan_p[256], scan_a[256], grp_p[32], grp_a[32];
void main() {
  uint tid = gl_LocalInvocationID.x, gn = min(sw.u0.z, 32u), n = gn * gn * gn;
  uint nb = min((n + 511u) / 512u, 64u), base = gl_WorkGroupID.x * 512u;
  if (gl_WorkGroupID.x >= nb) return;
  uint i0 = base + tid * 2u, i1 = i0 + 1u;
  uint c0 = (i0 < n) ? cell_counts[i0] : 0u, c1 = (i1 < n) ? cell_counts[i1] : 0u;
  uint a0 = (c0 > 0u) ? 1u : 0u, a1 = (c1 > 0u) ? 1u : 0u;
  scan_p[tid] = c0 + c1; scan_a[tid] = a0 + a1;
  memoryBarrierShared(); barrier();
  if (tid < 32u) {
    uint rp = 0u, ra = 0u, gb = tid * 8u;
    for (uint k = 0u; k < 8u; ++k) {
      uint vp = scan_p[gb + k]; scan_p[gb + k] = rp; rp += vp;
      uint va = scan_a[gb + k]; scan_a[gb + k] = ra; ra += va;
    }
    grp_p[tid] = rp; grp_a[tid] = ra;
  }
  memoryBarrierShared(); barrier();
  if (tid == 0u) {
    uint tp = 0u, ta = 0u;
    for (uint g = 0u; g < 32u; ++g) {
      uint vp = grp_p[g]; grp_p[g] = tp; tp += vp;
      uint va = grp_a[g]; grp_a[g] = ta; ta += va;
    }
    block_sums[gl_WorkGroupID.x] = tp; block_sums[nb + gl_WorkGroupID.x] = ta;
  }
  memoryBarrierShared(); barrier();
  uint op = grp_p[tid >> 3u] + scan_p[tid], oa = grp_a[tid >> 3u] + scan_a[tid];
  if (i0 < n) { cell_offsets[i0] = op; cell_active_id[i0] = (a0 > 0u) ? oa : 0xffffffffu; }
  if (i1 < n) { cell_offsets[i1] = op + c0; cell_active_id[i1] = (a1 > 0u) ? (oa + a0) : 0xffffffffu; }
}

// === MODULE: vulkan_sw_scan_tops ===
#version 450
layout(std140, set = 0, binding = 0) uniform SwParams {
  uvec4 u0;
  vec4 u1; vec4 u2; vec4 u3; vec4 u4; vec4 u5; vec4 u6;
  uvec4 u7;
} sw;
const float SW_M_NA   = 0.02298977;
const float SW_M_H2O  = 0.01801528;
const float SW_M_NAOH = 0.03999711;
const float SW_M_H2   = 0.00201588;
const float SW_M_RXN  = 0.08201010;
const float SW_R_H2   = 0.024580875;
const float SW_RATIO_NA_W = SW_M_NA / SW_M_H2O;
const float SW_RATIO_W_NA = SW_M_H2O / SW_M_NA;
const float SW_CP_NA   = 1230.0;
const float SW_CP_H2O  = 4184.0;
const float SW_CP_NAOH = 1490.0;
const float SW_CP_H2   = 14304.0;
const float SW_T_IGN_H2_DEFAULT = 820.0;
const float SW_H2_LHV  = 1.2e8;
float sw_t_ign_h2(uint u7_y) {
  if (u7_y == 0u) return SW_T_IGN_H2_DEFAULT;
  float t = uintBitsToFloat(u7_y);
  return (t >= 300.0 && t <= 4000.0) ? t : SW_T_IGN_H2_DEFAULT;
}
float sw_pow_safe(float x, float y) {
  if (x < 0.0) {
    float yr = round(y);
    if (abs(y - yr) < 1.0e-5) {
      float p = pow(abs(x), yr);
      return ((int(yr) & 1) != 0) ? -p : p;
    }
    return pow(max(abs(x), 1.0e-30), y);
  }
  return pow(max(x, 0.0), y);
}
bool sw_is_nonfinite(float x) { return (floatBitsToUint(x) & 0x7F800000u) == 0x7F800000u; }
float sw_species_cp(vec4 sp) { return max(1.0e-6, sp.x * SW_CP_NA + sp.y * SW_CP_H2O + sp.z * SW_CP_NAOH + sp.w * SW_CP_H2); }
vec3 sw_bspline_w(float f) { float a = 1.5 - f, b = f - 1.0, c = f - 0.5; return vec3(0.5*a*a, 0.75 - b*b, 0.5*c*c); }
layout(local_size_x = 128, local_size_y = 1, local_size_z = 1) in;
layout(std430, set = 0, binding = 1) readonly buffer CntBuf { uint cell_counts[]; };
layout(std430, set = 0, binding = 2) readonly buffer SumBuf { uint block_sums[]; };
layout(std430, set = 0, binding = 3) buffer OffBuf { uint cell_offsets[]; };
layout(std430, set = 0, binding = 4) writeonly buffer CurBuf { uint cell_cursors[]; };
layout(std430, set = 0, binding = 5) buffer AidBuf { uint cell_active_id[]; };
layout(std430, set = 0, binding = 6) writeonly buffer CidBuf { uint active_cids[]; };
layout(std430, set = 0, binding = 7) writeonly buffer MetaBuf { uint active_meta[]; };
shared uint top_p[64], top_a[64], top_total_active;
void main() {
  uint tid = gl_LocalInvocationID.x, gn = min(sw.u0.z, 32u), n = gn * gn * gn, nb = min((n + 511u) / 512u, 64u);
  if (tid < nb && tid < 64u) top_p[tid] = block_sums[tid];
  if (tid >= 64u && (tid - 64u) < nb) top_a[tid - 64u] = block_sums[nb + (tid - 64u)];
  memoryBarrierShared(); barrier();
  if (tid == 0u) { uint sp = 0u; for (uint b = 0u; b < nb; ++b) { uint v = top_p[b]; top_p[b] = sp; sp += v; } }
  if (tid == 1u) { uint sa = 0u; for (uint b = 0u; b < nb; ++b) { uint v = top_a[b]; top_a[b] = sa; sa += v; } top_total_active = sa; }
  memoryBarrierShared(); barrier();
  if (gl_WorkGroupID.x == 0u && tid == 0u) { active_meta[0u] = top_total_active; active_meta[1u] = 1u; active_meta[2u] = 1u; }
  if (gl_WorkGroupID.x >= nb) return;
  uint p_add = top_p[gl_WorkGroupID.x], a_add = top_a[gl_WorkGroupID.x], base = gl_WorkGroupID.x * 512u;
  for (uint k = 0u; k < 4u; ++k) {
    uint idx = base + tid + k * 128u;
    if (idx < n) {
      uint off = cell_offsets[idx] + p_add;
      cell_offsets[idx] = off; cell_cursors[idx] = off;
      if (cell_counts[idx] > 0u) {
        uint aid = cell_active_id[idx] + a_add;
        cell_active_id[idx] = aid;
        if (aid < uint(active_cids.length())) active_cids[aid] = idx;
      }
    }
  }
}

// === MODULE: vulkan_sw_scatter_sort ===
#version 450
layout(std140, set = 0, binding = 0) uniform SwParams {
  uvec4 u0;
  vec4 u1; vec4 u2; vec4 u3; vec4 u4; vec4 u5; vec4 u6;
  uvec4 u7;
} sw;
const float SW_M_NA   = 0.02298977;
const float SW_M_H2O  = 0.01801528;
const float SW_M_NAOH = 0.03999711;
const float SW_M_H2   = 0.00201588;
const float SW_M_RXN  = 0.08201010;
const float SW_R_H2   = 0.024580875;
const float SW_RATIO_NA_W = SW_M_NA / SW_M_H2O;
const float SW_RATIO_W_NA = SW_M_H2O / SW_M_NA;
const float SW_CP_NA   = 1230.0;
const float SW_CP_H2O  = 4184.0;
const float SW_CP_NAOH = 1490.0;
const float SW_CP_H2   = 14304.0;
const float SW_T_IGN_H2_DEFAULT = 820.0;
const float SW_H2_LHV  = 1.2e8;
float sw_t_ign_h2(uint u7_y) {
  if (u7_y == 0u) return SW_T_IGN_H2_DEFAULT;
  float t = uintBitsToFloat(u7_y);
  return (t >= 300.0 && t <= 4000.0) ? t : SW_T_IGN_H2_DEFAULT;
}
float sw_pow_safe(float x, float y) {
  if (x < 0.0) {
    float yr = round(y);
    if (abs(y - yr) < 1.0e-5) {
      float p = pow(abs(x), yr);
      return ((int(yr) & 1) != 0) ? -p : p;
    }
    return pow(max(abs(x), 1.0e-30), y);
  }
  return pow(max(x, 0.0), y);
}
bool sw_is_nonfinite(float x) { return (floatBitsToUint(x) & 0x7F800000u) == 0x7F800000u; }
float sw_species_cp(vec4 sp) { return max(1.0e-6, sp.x * SW_CP_NA + sp.y * SW_CP_H2O + sp.z * SW_CP_NAOH + sp.w * SW_CP_H2); }
vec3 sw_bspline_w(float f) { float a = 1.5 - f, b = f - 1.0, c = f - 0.5; return vec3(0.5*a*a, 0.75 - b*b, 0.5*c*c); }
layout(local_size_x = 64, local_size_y = 1, local_size_z = 1) in;
layout(std430, set = 0, binding = 1) readonly buffer SoaBuf { vec4 p_soa[]; };
layout(std430, set = 0, binding = 2) buffer CurBuf { uint cell_cursors[]; };
layout(std430, set = 0, binding = 3) writeonly buffer PidxBuf { uint sorted_pidx[]; };
void main() {
  uint pi = gl_GlobalInvocationID.x, cap = sw.u0.x, gn = min(sw.u0.z, 32u);
  if (pi >= cap || gn < 4u) return;
  vec4 pm = p_soa[pi]; if (pm.w <= 0.0) return;
  float inv_dx = sw.u1.z;
  vec3 gp = clamp(pm.xyz * inv_dx, vec3(1.1), vec3(float(gn) - 2.1));
  uvec3 b = uvec3(clamp(ivec3(floor(gp - vec3(0.5))), ivec3(0), ivec3(int(gn) - 3)));
  uint cid = (b.z * gn + b.y) * gn + b.x;
  uint slot = atomicAdd(cell_cursors[cid], 1u);
  if (slot < cap) sorted_pidx[slot] = pi;
}

// === MODULE: vulkan_sw_overflow_sort ===
#version 450
layout(std140, set = 0, binding = 0) uniform SwParams {
  uvec4 u0;
  vec4 u1; vec4 u2; vec4 u3; vec4 u4; vec4 u5; vec4 u6;
  uvec4 u7;
} sw;
const float SW_M_NA   = 0.02298977;
const float SW_M_H2O  = 0.01801528;
const float SW_M_NAOH = 0.03999711;
const float SW_M_H2   = 0.00201588;
const float SW_M_RXN  = 0.08201010;
const float SW_R_H2   = 0.024580875;
const float SW_RATIO_NA_W = SW_M_NA / SW_M_H2O;
const float SW_RATIO_W_NA = SW_M_H2O / SW_M_NA;
const float SW_CP_NA   = 1230.0;
const float SW_CP_H2O  = 4184.0;
const float SW_CP_NAOH = 1490.0;
const float SW_CP_H2   = 14304.0;
const float SW_T_IGN_H2_DEFAULT = 820.0;
const float SW_H2_LHV  = 1.2e8;
float sw_t_ign_h2(uint u7_y) {
  if (u7_y == 0u) return SW_T_IGN_H2_DEFAULT;
  float t = uintBitsToFloat(u7_y);
  return (t >= 300.0 && t <= 4000.0) ? t : SW_T_IGN_H2_DEFAULT;
}
float sw_pow_safe(float x, float y) {
  if (x < 0.0) {
    float yr = round(y);
    if (abs(y - yr) < 1.0e-5) {
      float p = pow(abs(x), yr);
      return ((int(yr) & 1) != 0) ? -p : p;
    }
    return pow(max(abs(x), 1.0e-30), y);
  }
  return pow(max(x, 0.0), y);
}
bool sw_is_nonfinite(float x) { return (floatBitsToUint(x) & 0x7F800000u) == 0x7F800000u; }
float sw_species_cp(vec4 sp) { return max(1.0e-6, sp.x * SW_CP_NA + sp.y * SW_CP_H2O + sp.z * SW_CP_NAOH + sp.w * SW_CP_H2); }
vec3 sw_bspline_w(float f) { float a = 1.5 - f, b = f - 1.0, c = f - 0.5; return vec3(0.5*a*a, 0.75 - b*b, 0.5*c*c); }
layout(local_size_x = 64, local_size_y = 1, local_size_z = 1) in;
layout(std430, set = 0, binding = 1) readonly buffer MetaBuf { uint active_meta[]; };
layout(std430, set = 0, binding = 2) readonly buffer CidBuf { uint active_cids[]; };
layout(std430, set = 0, binding = 3) readonly buffer OffBuf { uint cell_offsets[]; };
layout(std430, set = 0, binding = 4) readonly buffer CntBuf { uint cell_counts[]; };
layout(std430, set = 0, binding = 5) buffer PidxBuf { uint sorted_pidx[]; };
shared uint sh_ovf_sort[256];
void main() {
  if (active_meta[3u] == 0u) return;
  uint n_act = active_meta[0u], cap = sw.u0.x, tid = gl_LocalInvocationID.x;
  for (uint aid = gl_WorkGroupID.x; aid < n_act; aid += gl_NumWorkGroups.x) {
    uint cid = active_cids[aid], start = cell_offsets[cid], cnt = cell_counts[cid];
    if (cnt <= 256u || start > cap || cnt > cap - start) continue;
    for (uint tb = 0u; tb < cnt; tb += 256u) {
      uint tlen = min(256u, cnt - tb);
      for (uint l = tid; l < 256u; l += 64u) sh_ovf_sort[l] = (l < tlen) ? sorted_pidx[start + tb + l] : 0xffffffffu;
      memoryBarrierShared(); barrier();
      for (uint k = 2u; k <= 256u; k <<= 1u) {
        for (uint j = k >> 1u; j > 0u; j >>= 1u) {
          uint lo_m = j - 1u;
          for (uint p = tid; p < 128u; p += 64u) {
            uint i0 = ((p & ~lo_m) << 1u) | (p & lo_m), i1 = i0 | j;
            uint v0 = sh_ovf_sort[i0], v1 = sh_ovf_sort[i1]; bool asc = ((i0 & k) == 0u);
            if ((asc && v0 > v1) || (!asc && v0 < v1)) { sh_ovf_sort[i0] = v1; sh_ovf_sort[i1] = v0; }
          }
          memoryBarrierShared(); barrier();
        }
      }
      for (uint l = tid; l < tlen; l += 64u) sorted_pidx[start + tb + l] = sh_ovf_sort[l];
      memoryBarrierBuffer(); barrier();
    }
    uint n_pad = 256u; while (n_pad < cnt) n_pad <<= 1u;
    for (uint p = 256u; p < n_pad; p <<= 1u) {
      for (uint k = p; k >= 1u; k >>= 1u) {
        uint j_lo = (k == p) ? 0u : k, j_hi = cnt - k, k2 = k << 1u;
        for (uint j = j_lo + tid * k2; j < j_hi; j += 64u * k2) {
          for (uint ii = 0u; ii < k; ++ii) {
            uint idx = j + ii; if (idx + k >= cnt) break;
            if ((idx / (p << 1u)) == ((idx + k) / (p << 1u))) {
              uint a = sorted_pidx[start + idx], b = sorted_pidx[start + idx + k];
              if (a > b) { sorted_pidx[start + idx] = b; sorted_pidx[start + idx + k] = a; }
            }
          }
        }
        memoryBarrierBuffer(); barrier();
      }
    }
  }
}

// === MODULE: vulkan_sw_cell_reduce_p2g_react ===
#version 450
layout(std140, set = 0, binding = 0) uniform SwParams {
  uvec4 u0;
  vec4 u1; vec4 u2; vec4 u3; vec4 u4; vec4 u5; vec4 u6;
  uvec4 u7;
} sw;
const float SW_M_NA   = 0.02298977;
const float SW_M_H2O  = 0.01801528;
const float SW_M_NAOH = 0.03999711;
const float SW_M_H2   = 0.00201588;
const float SW_M_RXN  = 0.08201010;
const float SW_R_H2   = 0.024580875;
const float SW_RATIO_NA_W = SW_M_NA / SW_M_H2O;
const float SW_RATIO_W_NA = SW_M_H2O / SW_M_NA;
const float SW_CP_NA   = 1230.0;
const float SW_CP_H2O  = 4184.0;
const float SW_CP_NAOH = 1490.0;
const float SW_CP_H2   = 14304.0;
const float SW_T_IGN_H2_DEFAULT = 820.0;
const float SW_H2_LHV  = 1.2e8;
float sw_t_ign_h2(uint u7_y) {
  if (u7_y == 0u) return SW_T_IGN_H2_DEFAULT;
  float t = uintBitsToFloat(u7_y);
  return (t >= 300.0 && t <= 4000.0) ? t : SW_T_IGN_H2_DEFAULT;
}
float sw_pow_safe(float x, float y) {
  if (x < 0.0) {
    float yr = round(y);
    if (abs(y - yr) < 1.0e-5) {
      float p = pow(abs(x), yr);
      return ((int(yr) & 1) != 0) ? -p : p;
    }
    return pow(max(abs(x), 1.0e-30), y);
  }
  return pow(max(x, 0.0), y);
}
bool sw_is_nonfinite(float x) { return (floatBitsToUint(x) & 0x7F800000u) == 0x7F800000u; }
float sw_species_cp(vec4 sp) { return max(1.0e-6, sp.x * SW_CP_NA + sp.y * SW_CP_H2O + sp.z * SW_CP_NAOH + sp.w * SW_CP_H2); }
vec3 sw_bspline_w(float f) { float a = 1.5 - f, b = f - 1.0, c = f - 0.5; return vec3(0.5*a*a, 0.75 - b*b, 0.5*c*c); }
float sw_arrhenius_rate(float T_k, float A_rxn, float Ea_R) { return (A_rxn * exp(max(-60.0, min(40.0, (-((Ea_R / max(T_k, 200.0)))))))); }
float sw_water_tait_pressure(float J, float K_w) { return ((K_w / 7.0) * (sw_pow_safe((1.0 / min(2.0, max(0.5, J))), 7.0) - 1.0)); }
float sw_sodium_iso_pressure(float J, float K_na) { return (K_na * ((J - 1.0) * J)); }
float sw_sodium_iso_dp_dj(float J, float K_na) { return (K_na * (J + (J - 1.0))); }
float sw_gas_ideal_pressure(float rho_g, float R_spec, float T_k) { return (rho_g * (R_spec * T_k)); }
float sw_gas_ideal_dp_drho(float rho_g, float R_spec, float T_k) { return (R_spec * T_k); }
float sw_thermal_diffusivity(float k_th, float rho, float cp) { return (k_th / max((rho * cp), 1.0)); }
float sw_h2_flare_rate(float T_k, float T_ign, float A_flare) { return (A_flare * (min(1.0, (max(0.0, (T_k - T_ign)) / 250.0)) * min(1.0, (max(0.0, (T_k - T_ign)) / 250.0)))); }
struct SwCorner { float px; float py; float pz; float m; float eth; float cp; float h2; float st; };
layout(local_size_x = 32, local_size_y = 1, local_size_z = 1) in;
layout(std430, set = 0, binding = 1) readonly buffer CidBuf { uint active_cids[]; };
layout(std430, set = 0, binding = 2) readonly buffer OffBuf { uint cell_offsets[]; };
layout(std430, set = 0, binding = 3) readonly buffer CntBuf { uint cell_counts[]; };
layout(std430, set = 0, binding = 4) readonly buffer PidxBuf { uint sorted_pidx[]; };
layout(std430, set = 0, binding = 5) readonly buffer SoaBuf { vec4 p_soa[]; };
layout(std430, set = 0, binding = 6) writeonly buffer CornerBuf { SwCorner cell_corners[]; };
layout(std430, set = 0, binding = 7) writeonly buffer ChemBuf { vec4 cell_chem[]; };
shared uvec4 sh_cid_span;
shared vec4 sh_rxn, sh_fpos_m[32], sh_mv_eth[32], sh_a0_cp[32], sh_a1_h2[32], sh_a2_st[32];
shared uint sh_pidx[256];
shared vec4 sh_red0_s[32], sh_red0_c[32], sh_red1_s[32], sh_red1_c[32];
void main() {
  uint aid = gl_WorkGroupID.x, tid = gl_LocalInvocationID.x;
  if (tid == 0u) { uint c0 = active_cids[aid]; sh_cid_span = uvec4(c0, cell_offsets[c0], cell_counts[c0], 0u); }
  memoryBarrierShared(); barrier();
  uint cid = sh_cid_span.x, start = sh_cid_span.y, cnt = sh_cid_span.z;
  uint cap = sw.u0.x, gn = min(sw.u0.z, 32u), flags = sw.u0.w;
  if (cnt == 0u || gn < 4u) return;
  bool use_sram = (cnt <= 256u) && (start <= cap) && (cnt <= cap - start);
  if (use_sram) {
    uint n_pad = 1u; while (n_pad < cnt) n_pad <<= 1u;
    for (uint idx = tid; idx < n_pad; idx += 32u) sh_pidx[idx] = (idx < cnt) ? sorted_pidx[start + idx] : 0xffffffffu;
    memoryBarrierShared(); barrier();
    if (cnt > 1u) {
      for (uint k = 2u; k <= n_pad; k <<= 1u) {
        for (uint j = k >> 1u; j > 0u; j >>= 1u) {
          uint lo_mask = j - 1u;
          for (uint p = tid; p < (n_pad >> 1u); p += 32u) {
            uint idx = ((p & ~lo_mask) << 1u) | (p & lo_mask), ixj = idx | j;
            uint vi = sh_pidx[idx], vj = sh_pidx[ixj]; bool asc = ((idx & k) == 0u);
            if ((asc && vi > vj) || (!asc && vi < vj)) { sh_pidx[idx] = vj; sh_pidx[ixj] = vi; }
          }
          memoryBarrierShared(); barrier();
        }
      }
    }
  }
  precise vec4 sp_s = vec4(0.0), sp_c = vec4(0.0);
  precise float c_s = 0.0, c_c = 0.0, eth_s = 0.0, eth_c = 0.0; float tmax_c = 0.0;
  for (uint base = 0u; base < cnt; base += 32u) {
    if (base + tid < cnt) {
      uint pi = use_sram ? sh_pidx[base + tid] : ((start + base + tid < cap) ? sorted_pidx[start + base + tid] : cap);
      if (pi < cap) {
        vec4 sp = p_soa[2u*cap + pi]; float T_p = p_soa[cap + pi].w;
        float cp_p = sw_species_cp(sp), e_p = cp_p * T_p;
        precise vec4 tsp = sp_s + sp;
        sp_c += mix((sp - tsp) + sp_s, (sp_s - tsp) + sp, greaterThanEqual(abs(sp_s), abs(sp)));
        sp_s = tsp;
        precise float tc = c_s + cp_p;
        c_c += (abs(c_s) >= abs(cp_p)) ? ((c_s - tc) + cp_p) : ((cp_p - tc) + c_s); c_s = tc;
        precise float te = eth_s + e_p;
        eth_c += (abs(eth_s) >= abs(e_p)) ? ((eth_s - te) + e_p) : ((e_p - te) + eth_s); eth_s = te;
        tmax_c = max(tmax_c, T_p);
      }
    }
  }
  sh_red0_s[tid] = sp_s; sh_red0_c[tid] = sp_c;
  sh_red1_s[tid] = vec4(c_s, eth_s, tmax_c, 0.0); sh_red1_c[tid] = vec4(c_c, eth_c, 0.0, 0.0);
  memoryBarrierShared(); barrier();
  for (uint s = 16u; s > 0u; s >>= 1u) {
    if (tid < s) {
      precise vec4 as = sh_red0_s[tid], bs = sh_red0_s[tid + s], t0 = as + bs;
      precise vec4 d0 = mix((bs - t0) + as, (as - t0) + bs, greaterThanEqual(abs(as), abs(bs)));
      sh_red0_s[tid] = t0; sh_red0_c[tid] = sh_red0_c[tid] + sh_red0_c[tid + s] + d0;
      vec4 r1a = sh_red1_s[tid], r1b = sh_red1_s[tid + s], rca = sh_red1_c[tid], rcb = sh_red1_c[tid + s];
      precise float tc = r1a.x + r1b.x, dc = (abs(r1a.x) >= abs(r1b.x)) ? ((r1a.x - tc) + r1b.x) : ((r1b.x - tc) + r1a.x);
      precise float te = r1a.y + r1b.y, de = (abs(r1a.y) >= abs(r1b.y)) ? ((r1a.y - te) + r1b.y) : ((r1b.y - te) + r1a.y);
      sh_red1_s[tid] = vec4(tc, te, max(r1a.z, r1b.z), 0.0);
      sh_red1_c[tid] = vec4(rca.x + rcb.x + dc, rca.y + rcb.y + de, 0.0, 0.0);
    }
    memoryBarrierShared(); barrier();
  }
  float dt = sw.u1.x;
  if (tid == 0u) {
    vec4 M_sp = sh_red0_s[0u] + sh_red0_c[0u];
    float M_Na = M_sp.x, M_H2O = M_sp.y, M_NaOH = M_sp.z, M_H2 = M_sp.w;
    float M_tot = M_Na + M_H2O + M_NaOH + M_H2;
    float C_cell = sh_red1_s[0u].x + sh_red1_c[0u].x, E_cell = sh_red1_s[0u].y + sh_red1_c[0u].y;
    float T_cell = (C_cell > 1.0e-6) ? clamp(E_cell / C_cell, 200.0, 4500.0) : sw.u6.x;
    float T_rxn = clamp(0.5 * (T_cell + max(T_cell, sh_red1_s[0u].z)), 200.0, 4500.0);
    float f_Na = 0.0, f_H2O = 0.0, q_flare_kg = 0.0, xi = 0.0;
    if ((flags & 4u) != 0u && M_Na > 1.0e-9 && M_H2O > 1.0e-9) {
      float k_arr = sw_arrhenius_rate(T_rxn, sw.u6.z * sw.u2.w, sw.u3.x);
      float geom = (2.0 * min(M_Na, M_H2O)) / max(M_Na + M_H2O, 1.0e-9);
      float xi_na = M_Na / (2.0 * SW_M_NA), xi_w = M_H2O / (2.0 * SW_M_H2O);
      float xi_max = min(xi_na, xi_w);
      float xi_cand = clamp(xi_max * k_arr * geom * dt, 0.0, 0.5 * xi_max);
      float f_na_raw = min(0.5, (2.0 * SW_M_NA * xi_cand) / M_Na);
      float f_w_raw = min(0.5, (2.0 * SW_M_H2O * xi_cand) / M_H2O);
      if (f_na_raw >= 1.0e-5 && f_w_raw >= 1.0e-5) {
        if (xi_na <= xi_w) {
          f_Na = f_na_raw; f_H2O = min(0.5, (f_Na * (M_Na / M_H2O)) * SW_RATIO_W_NA); xi = (f_Na * M_Na) / (2.0 * SW_M_NA);
        } else {
          f_H2O = f_w_raw; f_Na = min(0.5, (f_H2O * (M_H2O / M_Na)) * SW_RATIO_NA_W); xi = (f_H2O * M_H2O) / (2.0 * SW_M_H2O);
        }
      }
    }
    float t_ign = sw_t_ign_h2(sw.u7.y);
    if ((flags & 1u) != 0u && T_rxn > t_ign && M_H2 > 1.0e-9 && (M_Na + M_H2O) < 0.35 * M_tot) {
      q_flare_kg = sw_h2_flare_rate(T_rxn, t_ign, 1.0) * 2.5e6 * dt;
    }
    vec4 rxn_v = vec4(f_Na, f_H2O, q_flare_kg, xi); sh_rxn = rxn_v;
    if (aid < uint(cell_chem.length())) cell_chem[aid] = vec4(M_Na, M_H2O, T_rxn, q_flare_kg);
  }
  memoryBarrierShared(); barrier();
  vec4 rxn_info = sh_rxn;
  uint bx = cid % gn, by = (cid / gn) % gn, bz = cid / (gn * gn);
  float dx = sw.u1.y, inv_dx = sw.u1.z, s_dx = -4.0 * dt * inv_dx;
  float k_na = sw.u3.z, mu_na = sw.u3.w, k_w = sw.u4.x, r_h2 = sw.u4.y, r_st = sw.u4.z, dh_rxn = sw.u3.y;
  float cfl_v2 = (dx / max(dt, 1.0e-5)) * (dx / max(dt, 1.0e-5));
  int a_off = int(tid % 3u), b_off = int((tid / 3u) % 3u), c_off = int(tid / 9u);
  float fa_off = float(a_off), fb_off = float(b_off), fc_off = float(c_off);
  float ka0 = (a_off == 1) ? 0.75 : 0.0, ka1 = (a_off == 1) ? -1.0 : 0.5, ka2 = 1.5 - 0.5 * fa_off;
  float kb0 = (b_off == 1) ? 0.75 : 0.0, kb1 = (b_off == 1) ? -1.0 : 0.5, kb2 = 1.5 - 0.5 * fb_off;
  float kc0 = (c_off == 1) ? 0.75 : 0.0, kc1 = (c_off == 1) ? -1.0 : 0.5, kc2 = 1.5 - 0.5 * fc_off;
  float m_acc = 0.0, px_acc = 0.0, py_acc = 0.0, pz_acc = 0.0, eth_acc = 0.0, cp_acc = 0.0;
  float h2_acc = 0.0, st_acc = 0.0;
  for (uint base = 0u; base < cnt; base += 32u) {
    uint chunk = min(32u, cnt - base);
    if (tid < chunk) {
      uint pi = use_sram ? sh_pidx[base + tid] : ((start + base + tid < cap) ? sorted_pidx[start + base + tid] : cap);
      if (pi < cap) {
        vec4 pos_m = p_soa[pi]; float mass = pos_m.w;
        if (mass > 0.0) {
          vec4 vel_T = p_soa[cap + pi], sp = p_soa[2u * cap + pi], ph = p_soa[3u * cap + pi];
          vec4 f0_j = p_soa[4u * cap + pi], f1_pl = p_soa[5u * cap + pi], f2_v0 = p_soa[6u * cap + pi];
          vec3 c0 = p_soa[7u * cap + pi].xyz, c1 = p_soa[8u * cap + pi].xyz, c2 = p_soa[9u * cap + pi].xyz;
          float vol0 = max(1.0e-7, f2_v0.w);
          mat3 F = mat3(f0_j.xyz, f1_pl.xyz, f2_v0.xyz);
          float det_f = determinant(F);
          float J = (det_f > 0.05) ? clamp(det_f, 0.45, 2.2) : 0.5;
          float inv_m = 1.0 / mass, am = clamp(ph.x, 0.0, 1.0), av = clamp(ph.y, 0.0, 1.0);
          float y_na_s = (sp.x * inv_m) * (1.0 - am), y_na_l = (sp.x * inv_m) * am, y_liq = (sp.y * (1.0 - av) + sp.z) * inv_m;
          float p_na = sw_sodium_iso_pressure(J, k_na);
          float p_w = max(0.0, sw_water_tait_pressure(J, k_w));
          float dm_inst = sp.x * rxn_info.x + sp.y * rxn_info.y;
          float m_h2_eff = sp.w + dm_inst * SW_R_H2, m_st_eff = sp.y * av, cp_p = sw_species_cp(sp);
          float T_eff = clamp(vel_T.w + (dm_inst / SW_M_RXN) * dh_rxn / cp_p, 200.0, 4500.0);
          float v_cur = max(vol0 * J, 1.0e-7);
          float p_gas_raw = sw_gas_ideal_pressure(m_h2_eff / v_cur, r_h2, T_eff) +
                            sw_gas_ideal_pressure(m_st_eff / v_cur, r_st, T_eff);
          float p_gas = min(max(0.0, p_gas_raw), min(3.5e5, 0.04 * (mass / vol0) * cfl_v2));
          float p_iso = y_na_s * p_na + y_na_l * min(p_na, 0.0) - y_liq * p_w - p_gas;
          mat3 B = F * transpose(F);
          float gj = (y_na_s * mu_na) * pow(J, -2.0 / 3.0);
          float p_minus = p_iso - (B[0].x + B[1].y + B[2].z) * gj * (1.0 / 3.0);
          float mu_v = (1.0 - y_na_s) * min(k_w * dt * 0.15, 250.0);
          float t01 = gj * B[0].y + mu_v * (c0.y + c1.x), t02 = gj * B[0].z + mu_v * (c0.z + c2.x), t12 = gj * B[1].z + mu_v * (c1.z + c2.y);
          vec3 tau0 = vec3(p_minus + gj * B[0].x + mu_v * (2.0 * c0.x), t01, t02);
          vec3 tau1 = vec3(t01, p_minus + gj * B[1].y + mu_v * (2.0 * c1.y), t12);
          vec3 tau2 = vec3(t02, t12, p_minus + gj * B[2].z + mu_v * (2.0 * c2.z));
          vec3 A0 = (mass * dx) * c0 + tau0 * (vol0 * s_dx);
          vec3 A1 = (mass * dx) * c1 + tau1 * (vol0 * s_dx);
          vec3 A2 = (mass * dx) * c2 + tau2 * (vol0 * s_dx);
          vec3 gp = clamp(pos_m.xyz * inv_dx, vec3(1.1), vec3(float(gn) - 2.1));
          sh_fpos_m[tid] = vec4(gp.x - float(bx), gp.y - float(by), gp.z - float(bz), mass);
          sh_mv_eth[tid] = vec4(mass * vel_T.xyz, cp_p * vel_T.w);
          sh_a0_cp[tid] = vec4(A0, cp_p); sh_a1_h2[tid] = vec4(A1, m_h2_eff); sh_a2_st[tid] = vec4(A2, m_st_eff);
        } else { sh_fpos_m[tid] = vec4(0.0); }
      } else { sh_fpos_m[tid] = vec4(0.0); }
    }
    memoryBarrierShared(); barrier();
    if (tid < 27u) {
      for (uint k = 0u; k < chunk; ++k) {
        vec4 fm = sh_fpos_m[k]; float mass = fm.w; if (mass <= 0.0) continue;
        float da = fm.x - ka2, db = fm.y - kb2, dc = fm.z - kc2;
        float w = (ka0 + ka1 * da * da) * (kb0 + kb1 * db * db) * (kc0 + kc1 * dc * dc);
        if (w <= 0.0) continue;
        vec4 mv_e = sh_mv_eth[k], a0_c = sh_a0_cp[k], a1_h = sh_a1_h2[k], a2_s = sh_a2_st[k];
        vec3 aff = mv_e.xyz + a0_c.xyz * (fa_off - fm.x) + a1_h.xyz * (fb_off - fm.y) + a2_s.xyz * (fc_off - fm.z);
        m_acc += w * mass; px_acc += w * aff.x; py_acc += w * aff.y; pz_acc += w * aff.z;
        eth_acc += w * mv_e.w; cp_acc += w * a0_c.w;
        h2_acc += w * a1_h.w; st_acc += w * a2_s.w;
      }
    }
    memoryBarrierShared(); barrier();
  }
  if (tid < 27u) {
    SwCorner c; c.px = px_acc; c.py = py_acc; c.pz = pz_acc; c.m = m_acc;
    c.eth = eth_acc; c.cp = cp_acc; c.h2 = h2_acc; c.st = st_acc;
    cell_corners[aid * 27u + tid] = c;
  }
}

// === MODULE: vulkan_sw_cell_face_react ===
#version 450
layout(std140, set = 0, binding = 0) uniform SwParams {
  uvec4 u0;
  vec4 u1; vec4 u2; vec4 u3; vec4 u4; vec4 u5; vec4 u6;
  uvec4 u7;
} sw;
const float SW_M_NA   = 0.02298977;
const float SW_M_H2O  = 0.01801528;
const float SW_M_NAOH = 0.03999711;
const float SW_M_H2   = 0.00201588;
const float SW_M_RXN  = 0.08201010;
const float SW_R_H2   = 0.024580875;
const float SW_RATIO_NA_W = SW_M_NA / SW_M_H2O;
const float SW_RATIO_W_NA = SW_M_H2O / SW_M_NA;
const float SW_CP_NA   = 1230.0;
const float SW_CP_H2O  = 4184.0;
const float SW_CP_NAOH = 1490.0;
const float SW_CP_H2   = 14304.0;
const float SW_T_IGN_H2_DEFAULT = 820.0;
const float SW_H2_LHV  = 1.2e8;
float sw_t_ign_h2(uint u7_y) {
  if (u7_y == 0u) return SW_T_IGN_H2_DEFAULT;
  float t = uintBitsToFloat(u7_y);
  return (t >= 300.0 && t <= 4000.0) ? t : SW_T_IGN_H2_DEFAULT;
}
float sw_pow_safe(float x, float y) {
  if (x < 0.0) {
    float yr = round(y);
    if (abs(y - yr) < 1.0e-5) {
      float p = pow(abs(x), yr);
      return ((int(yr) & 1) != 0) ? -p : p;
    }
    return pow(max(abs(x), 1.0e-30), y);
  }
  return pow(max(x, 0.0), y);
}
bool sw_is_nonfinite(float x) { return (floatBitsToUint(x) & 0x7F800000u) == 0x7F800000u; }
float sw_species_cp(vec4 sp) { return max(1.0e-6, sp.x * SW_CP_NA + sp.y * SW_CP_H2O + sp.z * SW_CP_NAOH + sp.w * SW_CP_H2); }
vec3 sw_bspline_w(float f) { float a = 1.5 - f, b = f - 1.0, c = f - 0.5; return vec3(0.5*a*a, 0.75 - b*b, 0.5*c*c); }
float sw_arrhenius_rate(float T_k, float A_rxn, float Ea_R) { return (A_rxn * exp(max(-60.0, min(40.0, (-((Ea_R / max(T_k, 200.0)))))))); }
float sw_water_tait_pressure(float J, float K_w) { return ((K_w / 7.0) * (sw_pow_safe((1.0 / min(2.0, max(0.5, J))), 7.0) - 1.0)); }
float sw_sodium_iso_pressure(float J, float K_na) { return (K_na * ((J - 1.0) * J)); }
float sw_sodium_iso_dp_dj(float J, float K_na) { return (K_na * (J + (J - 1.0))); }
float sw_gas_ideal_pressure(float rho_g, float R_spec, float T_k) { return (rho_g * (R_spec * T_k)); }
float sw_gas_ideal_dp_drho(float rho_g, float R_spec, float T_k) { return (R_spec * T_k); }
float sw_thermal_diffusivity(float k_th, float rho, float cp) { return (k_th / max((rho * cp), 1.0)); }
float sw_h2_flare_rate(float T_k, float T_ign, float A_flare) { return (A_flare * (min(1.0, (max(0.0, (T_k - T_ign)) / 250.0)) * min(1.0, (max(0.0, (T_k - T_ign)) / 250.0)))); }
float sw_eval_intra_rxn(float M_Na, float M_H2O, float T_rxn, float A_eff, float Ea_R, float dt) {
  if (!(M_Na > 1.0e-9) || !(M_H2O > 1.0e-9)) return 0.0;
  float k_arr = sw_arrhenius_rate(T_rxn, A_eff, Ea_R);
  float geom = (2.0 * min(M_Na, M_H2O)) / max(M_Na + M_H2O, 1.0e-9);
  float xi_na = M_Na / (2.0 * SW_M_NA), xi_w = M_H2O / (2.0 * SW_M_H2O);
  float xi_max = min(xi_na, xi_w);
  float xi_cand = clamp(xi_max * k_arr * geom * dt, 0.0, 0.5 * xi_max);
  float f_na_c = (2.0 * SW_M_NA * xi_cand) / M_Na;
  float f_w_c = (2.0 * SW_M_H2O * xi_cand) / M_H2O;
  if (!(f_na_c >= 1.0e-5) || !(f_w_c >= 1.0e-5)) return 0.0;
  return xi_cand;
}
float sw_eval_face_rxn(
    float M_Na_rem_src, float M_H2O_rem_dst, float T_src, float T_dst,
    float M_Na_tot_src, float M_H2O_tot_dst, float A_eff, float Ea_R, float dt) {
  if (!(M_Na_rem_src > 1.0e-9) || !(M_H2O_rem_dst > 1.0e-9)) return 0.0;
  float T_face = clamp(0.5 * (T_src + T_dst), 200.0, 4500.0);
  float xi_na = M_Na_rem_src / (2.0 * SW_M_NA), xi_w = M_H2O_rem_dst / (2.0 * SW_M_H2O);
  float xi_rem = min(xi_na, xi_w), xi_cap = 0.08333333 * xi_rem;
  float k_arr = sw_arrhenius_rate(T_face, A_eff, Ea_R);
  float geom = (2.0 * min(M_Na_rem_src, M_H2O_rem_dst)) / max(M_Na_rem_src + M_H2O_rem_dst, 1.0e-9);
  float xi_cand = clamp(xi_rem * k_arr * geom * dt, 0.0, xi_cap);
  if (!((2.0 * SW_M_NA * xi_cand) >= 1.0e-5 * M_Na_tot_src) ||
      !((2.0 * SW_M_H2O * xi_cand) >= 1.0e-5 * M_H2O_tot_dst)) return 0.0;
  return xi_cand;
}
layout(local_size_x = 64, local_size_y = 1, local_size_z = 1) in;
layout(std430, set = 0, binding = 1) readonly buffer MetaBuf { uint active_meta[]; };
layout(std430, set = 0, binding = 2) readonly buffer CidBuf { uint active_cids[]; };
layout(std430, set = 0, binding = 3) readonly buffer AidBuf { uint cell_active_id[]; };
layout(std430, set = 0, binding = 4) readonly buffer ChemBuf { vec4 cell_chem[]; };
layout(std430, set = 0, binding = 5) writeonly buffer RxnBuf { vec4 cell_rxn[]; };
void main() {
  uint gn = min(sw.u0.z, 32u);
  if (gn < 4u) return;
  uint n_act = active_meta[0u];
  uint chem_len = uint(cell_chem.length());
  uint rxn_len = uint(cell_rxn.length());
  uint cid_len = uint(active_cids.length());
  uint max_aid = min(n_act, min(cid_len, min(chem_len, rxn_len)));
  uint stride = max(gl_NumWorkGroups.x * 64u, 1u);
  uint gn_lim = gn - 2u, flags = sw.u0.w; float dt = sw.u1.x;
  float A_eff = sw.u6.z * sw.u2.w, Ea_R = sw.u3.x;
  for (uint aid = gl_GlobalInvocationID.x; aid < max_aid; aid += stride) {
    uint cid = active_cids[aid];
    uint bx = cid % gn, by = (cid / gn) % gn, bz = cid / (gn * gn);
    vec4 cr = cell_chem[aid]; float q_flare_kg = cr.w;
    if (bx >= gn_lim || by >= gn_lim || bz >= gn_lim) {
      cell_rxn[aid] = vec4(0.0, 0.0, q_flare_kg, 0.0);
      continue;
    }
    float M_Na_c = cr.x, M_H2O_c = cr.y, T_c = cr.z;
    float f_Na = 0.0, f_H2O = 0.0, xi_tot = 0.0;
    if ((flags & 4u) != 0u && (M_Na_c > 1.0e-9 || M_H2O_c > 1.0e-9)) {
      float xi_self_c = sw_eval_intra_rxn(M_Na_c, M_H2O_c, T_c, A_eff, Ea_R, dt);
      float dM_Na_tot = 2.0 * SW_M_NA * xi_self_c;
      float dM_H2O_tot = 2.0 * SW_M_H2O * xi_self_c;
      float M_Na_rem_c = max(0.0, M_Na_c - dM_Na_tot);
      float M_H2O_rem_c = max(0.0, M_H2O_c - dM_H2O_tot);
      uint nbrs[6]; int nn = 0;
      if (bx > 0u)          nbrs[nn++] = cid - 1u;
      if (bx + 1u < gn_lim) nbrs[nn++] = cid + 1u;
      if (by > 0u)          nbrs[nn++] = cid - gn;
      if (by + 1u < gn_lim) nbrs[nn++] = cid + gn;
      if (bz > 0u)          nbrs[nn++] = cid - gn * gn;
      if (bz + 1u < gn_lim) nbrs[nn++] = cid + gn * gn;
      for (int nb_i = 0; nb_i < nn; ++nb_i) {
        uint naid = cell_active_id[nbrs[nb_i]];
        if (naid == 0xffffffffu || naid >= chem_len) continue;
        vec4 nr = cell_chem[naid];
        float M_Na_n = nr.x, M_H2O_n = nr.y;
        if (!(M_Na_rem_c > 1.0e-9 && M_H2O_n > 1.0e-9) && !(M_H2O_rem_c > 1.0e-9 && M_Na_n > 1.0e-9)) continue;
        float T_n = nr.z;
        float xi_self_n = sw_eval_intra_rxn(M_Na_n, M_H2O_n, T_n, A_eff, Ea_R, dt);
        float M_Na_rem_n = max(0.0, M_Na_n - 2.0 * SW_M_NA * xi_self_n);
        float M_H2O_rem_n = max(0.0, M_H2O_n - 2.0 * SW_M_H2O * xi_self_n);
        if (M_Na_rem_c > 1.0e-9 && M_H2O_rem_n > 1.0e-9) {
          dM_Na_tot += 2.0 * SW_M_NA * sw_eval_face_rxn(M_Na_rem_c, M_H2O_rem_n, T_c, T_n, M_Na_c, M_H2O_n, A_eff, Ea_R, dt);
        }
        if (M_H2O_rem_c > 1.0e-9 && M_Na_rem_n > 1.0e-9) {
          dM_H2O_tot += 2.0 * SW_M_H2O * sw_eval_face_rxn(M_Na_rem_n, M_H2O_rem_c, T_n, T_c, M_Na_n, M_H2O_c, A_eff, Ea_R, dt);
        }
      }
      if (M_Na_c > 1.0e-9 && dM_Na_tot > 0.0) f_Na = min(0.75, dM_Na_tot / M_Na_c);
      if (M_H2O_c > 1.0e-9 && dM_H2O_tot > 0.0) f_H2O = min(0.75, dM_H2O_tot / M_H2O_c);
      xi_tot = (f_Na * M_Na_c + f_H2O * M_H2O_c) / SW_M_RXN;
    }
    cell_rxn[aid] = vec4(f_Na, f_H2O, q_flare_kg, xi_tot);
  }
}

// === MODULE: vulkan_sw_node_collect ===
#version 450
layout(std140, set = 0, binding = 0) uniform SwParams {
  uvec4 u0;
  vec4 u1; vec4 u2; vec4 u3; vec4 u4; vec4 u5; vec4 u6;
  uvec4 u7;
} sw;
const float SW_M_NA   = 0.02298977;
const float SW_M_H2O  = 0.01801528;
const float SW_M_NAOH = 0.03999711;
const float SW_M_H2   = 0.00201588;
const float SW_M_RXN  = 0.08201010;
const float SW_R_H2   = 0.024580875;
const float SW_RATIO_NA_W = SW_M_NA / SW_M_H2O;
const float SW_RATIO_W_NA = SW_M_H2O / SW_M_NA;
const float SW_CP_NA   = 1230.0;
const float SW_CP_H2O  = 4184.0;
const float SW_CP_NAOH = 1490.0;
const float SW_CP_H2   = 14304.0;
const float SW_T_IGN_H2_DEFAULT = 820.0;
const float SW_H2_LHV  = 1.2e8;
float sw_t_ign_h2(uint u7_y) {
  if (u7_y == 0u) return SW_T_IGN_H2_DEFAULT;
  float t = uintBitsToFloat(u7_y);
  return (t >= 300.0 && t <= 4000.0) ? t : SW_T_IGN_H2_DEFAULT;
}
float sw_pow_safe(float x, float y) {
  if (x < 0.0) {
    float yr = round(y);
    if (abs(y - yr) < 1.0e-5) {
      float p = pow(abs(x), yr);
      return ((int(yr) & 1) != 0) ? -p : p;
    }
    return pow(max(abs(x), 1.0e-30), y);
  }
  return pow(max(x, 0.0), y);
}
bool sw_is_nonfinite(float x) { return (floatBitsToUint(x) & 0x7F800000u) == 0x7F800000u; }
float sw_species_cp(vec4 sp) { return max(1.0e-6, sp.x * SW_CP_NA + sp.y * SW_CP_H2O + sp.z * SW_CP_NAOH + sp.w * SW_CP_H2); }
vec3 sw_bspline_w(float f) { float a = 1.5 - f, b = f - 1.0, c = f - 0.5; return vec3(0.5*a*a, 0.75 - b*b, 0.5*c*c); }
struct SwCorner { float px; float py; float pz; float m; float eth; float cp; float h2; float st; };
layout(local_size_x = 4, local_size_y = 4, local_size_z = 4) in;
layout(std430, set = 0, binding = 1) readonly buffer AidBuf { uint cell_active_id[]; };
layout(std430, set = 0, binding = 2) readonly buffer CornerBuf { SwCorner cell_corners[]; };
layout(std430, set = 0, binding = 3) writeonly buffer GridABuf { vec4 grid_a[]; };
shared uint sh_aid[216];
void main() {
  uint gn = min(sw.u0.z, 32u), n_grid = gn * gn * gn;
  if (gn < 4u) return;
  uvec3 lid = gl_LocalInvocationID, wgid = gl_WorkGroupID, gid = gl_GlobalInvocationID;
  uint lt = lid.z * 16u + lid.y * 4u + lid.x;
  int gx0 = int(wgid.x * 4u), gy0 = int(wgid.y * 4u), gz0 = int(wgid.z * 4u), gn_lim = int(gn) - 2;
  for (uint h = lt; h < 216u; h += 64u) {
    int hx = int(h % 6u), hy = int((h / 6u) % 6u), hz = int(h / 36u);
    int cx = gx0 + hx - 2, cy = gy0 + hy - 2, cz = gz0 + hz - 2;
    sh_aid[h] = (cx >= 0 && cy >= 0 && cz >= 0 && cx < gn_lim && cy < gn_lim && cz < gn_lim)
      ? cell_active_id[(uint(cz) * gn + uint(cy)) * gn + uint(cx)] : 0xffffffffu;
  }
  memoryBarrierShared(); barrier();
  if (gid.x >= gn || gid.y >= gn || gid.z >= gn) return;
  uint n_idx = (gid.z * gn + gid.y) * gn + gid.x;
  float m_acc = 0.0, px_acc = 0.0, py_acc = 0.0, pz_acc = 0.0, eth_acc = 0.0, cp_acc = 0.0;
  float h2_acc = 0.0, st_acc = 0.0;
  for (uint dz_i = 0u; dz_i < 3u; ++dz_i) {
    uint c_off = 2u - dz_i, hz_base = (lid.z + dz_i) * 36u;
    for (uint dy_i = 0u; dy_i < 3u; ++dy_i) {
      uint b_off = 2u - dy_i, hy_base = hz_base + (lid.y + dy_i) * 6u + lid.x;
      for (uint dx_i = 0u; dx_i < 3u; ++dx_i) {
        uint aid = sh_aid[hy_base + dx_i]; if (aid == 0xffffffffu) continue;
        uint corner = (c_off * 3u + b_off) * 3u + (2u - dx_i);
        SwCorner c = cell_corners[aid * 27u + corner];
        m_acc += c.m; px_acc += c.px; py_acc += c.py; pz_acc += c.pz;
        eth_acc += c.eth; cp_acc += c.cp; h2_acc += c.h2; st_acc += c.st;
      }
    }
  }
  float m = float(m_acc);
  if (!(m > 1.0e-12)) { grid_a[n_idx] = vec4(0.0, 0.0, 0.0, sw.u6.x); grid_a[n_grid + n_idx] = vec4(0.0); return; }
  vec3 v = vec3(float(px_acc / m_acc), float(py_acc / m_acc), float(pz_acc / m_acc));
  if (sw_is_nonfinite(v.x) || sw_is_nonfinite(v.y) || sw_is_nonfinite(v.z)) v = vec3(0.0);
  float T_node = (cp_acc > 1.0e-6) ? clamp(eth_acc / cp_acc, 200.0, 4500.0) : sw.u6.x;
  grid_a[n_idx] = vec4(v, T_node);
  grid_a[n_grid + n_idx] = vec4(m, cp_acc, clamp(h2_acc / m, 0.0, 1.0), clamp(st_acc / m, 0.0, 1.0));
}

// === MODULE: vulkan_sw_grid_update_thermal ===
#version 450
layout(std140, set = 0, binding = 0) uniform SwParams {
  uvec4 u0;
  vec4 u1; vec4 u2; vec4 u3; vec4 u4; vec4 u5; vec4 u6;
  uvec4 u7;
} sw;
const float SW_M_NA   = 0.02298977;
const float SW_M_H2O  = 0.01801528;
const float SW_M_NAOH = 0.03999711;
const float SW_M_H2   = 0.00201588;
const float SW_M_RXN  = 0.08201010;
const float SW_R_H2   = 0.024580875;
const float SW_RATIO_NA_W = SW_M_NA / SW_M_H2O;
const float SW_RATIO_W_NA = SW_M_H2O / SW_M_NA;
const float SW_CP_NA   = 1230.0;
const float SW_CP_H2O  = 4184.0;
const float SW_CP_NAOH = 1490.0;
const float SW_CP_H2   = 14304.0;
const float SW_T_IGN_H2_DEFAULT = 820.0;
const float SW_H2_LHV  = 1.2e8;
float sw_t_ign_h2(uint u7_y) {
  if (u7_y == 0u) return SW_T_IGN_H2_DEFAULT;
  float t = uintBitsToFloat(u7_y);
  return (t >= 300.0 && t <= 4000.0) ? t : SW_T_IGN_H2_DEFAULT;
}
float sw_pow_safe(float x, float y) {
  if (x < 0.0) {
    float yr = round(y);
    if (abs(y - yr) < 1.0e-5) {
      float p = pow(abs(x), yr);
      return ((int(yr) & 1) != 0) ? -p : p;
    }
    return pow(max(abs(x), 1.0e-30), y);
  }
  return pow(max(x, 0.0), y);
}
bool sw_is_nonfinite(float x) { return (floatBitsToUint(x) & 0x7F800000u) == 0x7F800000u; }
float sw_species_cp(vec4 sp) { return max(1.0e-6, sp.x * SW_CP_NA + sp.y * SW_CP_H2O + sp.z * SW_CP_NAOH + sp.w * SW_CP_H2); }
vec3 sw_bspline_w(float f) { float a = 1.5 - f, b = f - 1.0, c = f - 0.5; return vec3(0.5*a*a, 0.75 - b*b, 0.5*c*c); }
float sw_arrhenius_rate(float T_k, float A_rxn, float Ea_R) { return (A_rxn * exp(max(-60.0, min(40.0, (-((Ea_R / max(T_k, 200.0)))))))); }
float sw_water_tait_pressure(float J, float K_w) { return ((K_w / 7.0) * (sw_pow_safe((1.0 / min(2.0, max(0.5, J))), 7.0) - 1.0)); }
float sw_sodium_iso_pressure(float J, float K_na) { return (K_na * ((J - 1.0) * J)); }
float sw_sodium_iso_dp_dj(float J, float K_na) { return (K_na * (J + (J - 1.0))); }
float sw_gas_ideal_pressure(float rho_g, float R_spec, float T_k) { return (rho_g * (R_spec * T_k)); }
float sw_gas_ideal_dp_drho(float rho_g, float R_spec, float T_k) { return (R_spec * T_k); }
float sw_thermal_diffusivity(float k_th, float rho, float cp) { return (k_th / max((rho * cp), 1.0)); }
float sw_h2_flare_rate(float T_k, float T_ign, float A_flare) { return (A_flare * (min(1.0, (max(0.0, (T_k - T_ign)) / 250.0)) * min(1.0, (max(0.0, (T_k - T_ign)) / 250.0)))); }
float sw_node_conductance(float m, float C_i, float dx, float k_scale) {
  float inv_dx = 1.0 / max(dx, 1.0e-5);
  float rho_i = max(m * inv_dx * inv_dx * inv_dx, 10.0);
  float cp_i = max(C_i / max(m, 1.0e-12), 200.0);
  float alpha = sw_thermal_diffusivity(8.0 * k_scale, rho_i, cp_i);
  return max(0.0, alpha * rho_i * cp_i * dx);
}
layout(local_size_x = 4, local_size_y = 4, local_size_z = 4) in;
layout(std430, set = 0, binding = 1) readonly buffer GridABuf { vec4 grid_a[]; };
layout(std430, set = 0, binding = 2) writeonly buffer GridBBuf { vec4 grid_b[]; };
void main() {
  uint gn = min(sw.u0.z, 32u), n_grid = gn * gn * gn, flags = sw.u0.w;
  uvec3 gid = gl_GlobalInvocationID; uint ix = gid.x, iy = gid.y, iz = gid.z;
  if (gn < 4u || ix >= gn || iy >= gn || iz >= gn) return;
  uint n_idx = (iz * gn + iy) * gn + ix;
  vec4 vt = grid_a[n_idx], ma = grid_a[n_grid + n_idx];
  float m = ma.x, C_i = ma.y, h2_f = ma.z, st_f = ma.w;
  if (!(m > 1.0e-12)) { grid_b[n_idx] = vec4(0.0, 0.0, 0.0, sw.u6.x); grid_b[n_grid + n_idx] = vec4(0.0); return; }
  float dt = sw.u1.x, dx = sw.u1.y, g_y = sw.u1.w;
  vec3 v = vt.xyz;
  float phi_h2 = (h2_f * 150.0) / (1.0 + h2_f * 150.0), phi_st = (st_f * 15.0) / (1.0 + st_f * 15.0);
  v.y += (g_y + 24.5 * min(1.0, phi_h2 + 0.65 * phi_st)) * dt;
  if (sw.u6.w > 0.0) v *= exp(-sw.u6.w * dt);
  float T_i = vt.w, dT_i = 0.0;
  if ((flags & 2u) != 0u && C_i > 1.0e-6) {
    float Gi = sw_node_conductance(m, C_i, dx, sw.u4.w), dE = 0.0;
    uint nbrs[6]; int nn = 0;
    if (ix > 0u)      nbrs[nn++] = n_idx - 1u;
    if (ix + 1u < gn) nbrs[nn++] = n_idx + 1u;
    if (iy > 0u)      nbrs[nn++] = n_idx - gn;
    if (iy + 1u < gn) nbrs[nn++] = n_idx + gn;
    if (iz > 0u)      nbrs[nn++] = n_idx - gn * gn;
    if (iz + 1u < gn) nbrs[nn++] = n_idx + gn * gn;
    for (int k = 0; k < nn; ++k) {
      uint j = nbrs[k]; vec4 maj = grid_a[n_grid + j];
      if (maj.x > 1.0e-12 && maj.y > 1.0e-6) {
        float Gj = sw_node_conductance(maj.x, maj.y, dx, sw.u4.w);
        float Gij = (2.0 * Gi * Gj) / max(Gi + Gj, 1.0e-12);
        float Gdt = min(Gij * dt, 0.10 * min(C_i, maj.y));
        dE += Gdt * (grid_a[j].w - T_i);
      }
    }
    float dT_raw = dE / C_i, T_new = clamp(T_i + dT_raw, 200.0, 4500.0);
    dT_i = (T_new > 200.0 && T_new < 4500.0) ? dT_raw : (T_new - T_i);
    T_i = T_new;
  }
  if (iy <= 2u && v.y < 0.0) { v.y = 0.0; v.x *= 0.96; v.z *= 0.96; }
  if (iy >= gn - 3u && v.y > 0.0) v.y = 0.0;
  if (ix <= 2u && v.x < 0.0) v.x = 0.0; if (ix >= gn - 3u && v.x > 0.0) v.x = 0.0;
  if (iz <= 2u && v.z < 0.0) v.z = 0.0; if (iz >= gn - 3u && v.z > 0.0) v.z = 0.0;
  float v_cap = min(40.0, 0.45 * dx / max(dt, 1.0e-5)), spd = length(v);
  if (spd > v_cap) v *= (v_cap / spd);
  grid_b[n_idx] = vec4(v, T_i); grid_b[n_grid + n_idx] = vec4(ma.x, ma.y, dT_i, ma.w);
}

// === MODULE: vulkan_sw_g2p_chem_update ===
#version 450
layout(std140, set = 0, binding = 0) uniform SwParams {
  uvec4 u0;
  vec4 u1; vec4 u2; vec4 u3; vec4 u4; vec4 u5; vec4 u6;
  uvec4 u7;
} sw;
const float SW_M_NA   = 0.02298977;
const float SW_M_H2O  = 0.01801528;
const float SW_M_NAOH = 0.03999711;
const float SW_M_H2   = 0.00201588;
const float SW_M_RXN  = 0.08201010;
const float SW_R_H2   = 0.024580875;
const float SW_RATIO_NA_W = SW_M_NA / SW_M_H2O;
const float SW_RATIO_W_NA = SW_M_H2O / SW_M_NA;
const float SW_CP_NA   = 1230.0;
const float SW_CP_H2O  = 4184.0;
const float SW_CP_NAOH = 1490.0;
const float SW_CP_H2   = 14304.0;
const float SW_T_IGN_H2_DEFAULT = 820.0;
const float SW_H2_LHV  = 1.2e8;
float sw_t_ign_h2(uint u7_y) {
  if (u7_y == 0u) return SW_T_IGN_H2_DEFAULT;
  float t = uintBitsToFloat(u7_y);
  return (t >= 300.0 && t <= 4000.0) ? t : SW_T_IGN_H2_DEFAULT;
}
float sw_pow_safe(float x, float y) {
  if (x < 0.0) {
    float yr = round(y);
    if (abs(y - yr) < 1.0e-5) {
      float p = pow(abs(x), yr);
      return ((int(yr) & 1) != 0) ? -p : p;
    }
    return pow(max(abs(x), 1.0e-30), y);
  }
  return pow(max(x, 0.0), y);
}
bool sw_is_nonfinite(float x) { return (floatBitsToUint(x) & 0x7F800000u) == 0x7F800000u; }
float sw_species_cp(vec4 sp) { return max(1.0e-6, sp.x * SW_CP_NA + sp.y * SW_CP_H2O + sp.z * SW_CP_NAOH + sp.w * SW_CP_H2); }
vec3 sw_bspline_w(float f) { float a = 1.5 - f, b = f - 1.0, c = f - 0.5; return vec3(0.5*a*a, 0.75 - b*b, 0.5*c*c); }
layout(local_size_x = 64, local_size_y = 1, local_size_z = 1) in;
layout(std430, set = 0, binding = 1) readonly buffer GridBBuf { vec4 grid_b[]; };
layout(std430, set = 0, binding = 2) readonly buffer AidBuf { uint cell_active_id[]; };
layout(std430, set = 0, binding = 3) readonly buffer RxnBuf { vec4 cell_rxn[]; };
layout(std430, set = 0, binding = 4) readonly buffer PidxBuf { uint sorted_pidx[]; };
layout(std430, set = 0, binding = 5) buffer SoaBuf { vec4 p_soa[]; };
vec4 sw_invert_enthalpy(float H_in, vec4 sp, float t_melt, float l_fus, float t_boil, float l_vap) {
  float cp = sw_species_cp(sp), q_fus = sp.x * l_fus, q_vap = sp.y * l_vap;
  float h_min = cp * 200.0, h_melt_lo = cp * t_melt, h_melt_hi = h_melt_lo + q_fus;
  float h_boil_lo = h_melt_hi + cp * (t_boil - t_melt), h_boil_hi = h_boil_lo + q_vap;
  float H = clamp(H_in, h_min, h_boil_hi + cp * (4500.0 - t_boil));
  float T = 293.15, am = 0.0, av = 0.0;
  if (H <= h_melt_lo) T = H / cp;
  else if (H <= h_melt_hi) { T = t_melt; am = (q_fus > 1.0e-9) ? clamp((H - h_melt_lo) / q_fus, 0.0, 1.0) : 1.0; }
  else if (H <= h_boil_lo) { T = t_melt + (H - h_melt_hi) / cp; am = 1.0; }
  else if (H <= h_boil_hi) { T = t_boil; am = 1.0; av = (q_vap > 1.0e-9) ? clamp((H - h_boil_lo) / q_vap, 0.0, 1.0) : 1.0; }
  else { T = t_boil + (H - h_boil_hi) / cp; am = 1.0; av = 1.0; }
  return vec4(clamp(T, 200.0, 4500.0), am, av, H);
}
vec4 sw_compute_vis_rgba(vec4 sp, float m_tot, float T_p, float am, float av, float q_rxn) {
  float inv_m = 1.0 / max(m_tot, 1.0e-9);
  float f_na = sp.x * inv_m, f_h2o = sp.y * inv_m, f_naoh = sp.z * inv_m, f_h2 = sp.w * inv_m;
  vec3 col = mix(vec3(0.84,0.86,0.90), vec3(0.94,0.88,0.78), am) * f_na +
             mix(vec3(0.08,0.42,0.78), vec3(0.80,0.94,1.00), av) * f_h2o +
             vec3(0.92,0.94,0.96) * f_naoh + vec3(0.65,0.96,1.00) * f_h2;
  col = mix(col, vec3(0.65,0.96,1.00), clamp(f_h2 * 30.0, 0.0, 0.85));
  float em = clamp(max(clamp((T_p - 460.0) / 720.0, 0.0, 1.0), clamp(q_rxn / max(m_tot * 1.5e5, 1.0), 0.0, 1.0)), 0.0, 1.0);
  vec3 bb = (em < 0.5) ? mix(vec3(1.0,0.36,0.06), vec3(1.0,0.78,0.24), em * 2.0) : mix(vec3(1.0,0.78,0.24), vec3(1.0,0.97,0.88), (em - 0.5) * 2.0);
  return vec4(mix(col, bb, em), em);
}
void main() {
  uint si = gl_GlobalInvocationID.x, cap = sw.u0.x, gn = min(sw.u0.z, 32u);
  if (si >= cap || gn < 4u) return;
  uint pi = sorted_pidx[si]; if (pi >= cap) return;
  vec4 pos_m = p_soa[pi]; float m_tot = pos_m.w; if (m_tot <= 0.0) return;
  uint n_grid = gn * gn * gn, flags = sw.u0.w;
  float dt = sw.u1.x, dx = sw.u1.y, inv_dx = sw.u1.z;
  vec3 gp = clamp(pos_m.xyz * inv_dx, vec3(1.1), vec3(float(gn) - 2.1));
  ivec3 b = clamp(ivec3(floor(gp - vec3(0.5))), ivec3(0), ivec3(int(gn) - 3));
  uint cid = (uint(b.z) * gn + uint(b.y)) * gn + uint(b.x);
  vec3 fp = gp - vec3(b);
  vec3 wx = max(sw_bspline_w(fp.x), vec3(0.0)), wy = max(sw_bspline_w(fp.y), vec3(0.0)), wz = max(sw_bspline_w(fp.z), vec3(0.0));
  vec3 wxd = wx * (vec3(-fp.x, 1.0 - fp.x, 2.0 - fp.x) * (4.0 * inv_dx));
  vec3 wyd = wy * (vec3(-fp.y, 1.0 - fp.y, 2.0 - fp.y) * (4.0 * inv_dx));
  vec3 wzd = wz * (vec3(-fp.z, 1.0 - fp.z, 2.0 - fp.z) * (4.0 * inv_dx));
  vec3 v_new = vec3(0.0), c0 = vec3(0.0), c1 = vec3(0.0), c2 = vec3(0.0); float dt_grid = 0.0;
  for (int c = 0; c < 3; ++c) {
    uint zb = uint(b.z + c) * gn;
    vec3 pv = vec3(0.0), pc0 = vec3(0.0), pc1 = vec3(0.0); float pdt = 0.0;
    for (int bi = 0; bi < 3; ++bi) {
      uint rb = (zb + uint(b.y + bi)) * gn + uint(b.x);
      vec4 g0 = grid_b[rb], g1 = grid_b[rb + 1u], g2 = grid_b[rb + 2u];
      vec4 m0 = grid_b[n_grid + rb], m1 = grid_b[n_grid + rb + 1u], m2 = grid_b[n_grid + rb + 2u];
      vec3 rv = wx.x * g0.xyz + wx.y * g1.xyz + wx.z * g2.xyz;
      vec3 rc0 = wxd.x * g0.xyz + wxd.y * g1.xyz + wxd.z * g2.xyz;
      float wyb = wy[bi];
      pv += wyb * rv; pc0 += wyb * rc0; pc1 += wyd[bi] * rv;
      float f0 = (m0.y > 1.0e-6) ? wx.x : 0.0, f1 = (m1.y > 1.0e-6) ? wx.y : 0.0, f2 = (m2.y > 1.0e-6) ? wx.z : 0.0;
      pdt += wyb * (f0 * m0.z + f1 * m1.z + f2 * m2.z);
    }
    float wzc = wz[c];
    v_new += wzc * pv; c0 += wzc * pc0; c1 += wzc * pc1; c2 += wzd[c] * pv;
    dt_grid += wzc * pdt;
  }
  vec4 vel_T = p_soa[cap + pi], sp_old = p_soa[2u * cap + pi], ph = p_soa[3u * cap + pi], meta = p_soa[11u * cap + pi];
  vec4 sp = sp_old;
  float T_old = vel_T.w, am_old = clamp(ph.x, 0.0, 1.0), av_old = clamp(ph.y, 0.0, 1.0);
  float q_rxn_W = 0.0, T_new = T_old, am_new = am_old, av_new = av_old, H_new = ph.z;
  uint aid = cell_active_id[cid];
  float cp_old = sw_species_cp(sp_old), q_rxn_J = 0.0, q_flare_J = 0.0;
  bool reacted = false;
  uint rxn_len = uint(cell_rxn.length());
  if (aid != 0xffffffffu && aid < rxn_len) {
    vec4 rx = cell_rxn[aid];
    float f_Na = rx.x, f_H2O = rx.y, q_flare_kg = rx.z;
    if (f_Na > 0.0 || f_H2O > 0.0) {
      reacted = true;
      float d_na = sp.x * f_Na, d_w = sp.y * f_H2O;
      float m_na_new = max(0.0, sp.x - d_na), m_w_new = max(0.0, sp.y - d_w);
      float d_tot = d_na + d_w, d_h2 = d_tot * SW_R_H2, d_naoh = d_tot - d_h2;
      sp = vec4(m_na_new, m_w_new, sp.z + d_naoh, sp.w + d_h2);
      float dxi_p = d_tot / SW_M_RXN;
      q_rxn_J = dxi_p * sw.u3.y; q_rxn_W = q_rxn_J / max(dt, 1.0e-6); meta.y += dxi_p;
    }
    if (q_flare_kg > 0.0 && sp.w > 0.0) {
      float fl_rem = max(0.0, sp.w * SW_H2_LHV - meta.w);
      if (fl_rem > 0.0) {
        q_flare_J = min(sp.w * q_flare_kg, fl_rem);
        meta.w += q_flare_J; q_rxn_W += q_flare_J / max(dt, 1.0e-6);
      }
    }
  }
  float cp_new = sw_species_cp(sp);
  float H_cur = (!reacted && ph.z > 0.0) ? ph.z : (cp_new * T_old + am_old * sp.x * sw.u5.y + av_old * sp.y * sw.u5.w);
  if ((flags & 2u) != 0u) H_cur += cp_old * dt_grid;
  H_cur += q_rxn_J + q_flare_J;
  vec4 th_res = sw_invert_enthalpy(H_cur, sp, sw.u5.x, sw.u5.y, sw.u5.z, sw.u5.w);
  T_new = th_res.x; am_new = th_res.y; av_new = th_res.z; H_new = th_res.w;
  float lo_p = 2.05 * dx, hi_p = (float(gn) - 2.05) * dx;
  vec3 x_new = clamp(pos_m.xyz + dt * v_new, vec3(lo_p), vec3(hi_p));
  vec4 f0_j = p_soa[4u * cap + pi], f1_pl = p_soa[5u * cap + pi], f2_v0 = p_soa[6u * cap + pi];
  float pl_str = f1_pl.w, vol0 = f2_v0.w, y_na_s = (sp.x / m_tot) * (1.0 - am_new);
  vec3 nf0, nf1, nf2; float J_new = 1.0;
  if (y_na_s > 0.25) {
    mat3 eye = mat3(1.0), F_n = (eye + dt * mat3(c0, c1, c2)) * mat3(f0_j.xyz, f1_pl.xyz, f2_v0.xyz);
    float d_f = determinant(F_n); J_new = (d_f > 0.05) ? clamp(d_f, 0.45, 2.2) : 0.5;
    F_n = (d_f > 0.05) ? (F_n * pow(J_new / d_f, 1.0 / 3.0)) : (eye * pow(J_new, 1.0 / 3.0));
    mat3 B = F_n * transpose(F_n); float tr3 = (B[0].x + B[1].y + B[2].z) * (1.0 / 3.0);
    float d00 = B[0].x - tr3, d11 = B[1].y - tr3, d22 = B[2].z - tr3;
    float dev_n2 = d00*d00 + d11*d11 + d22*d22 + 2.0*(B[0].y*B[0].y + B[0].z*B[0].z + B[1].z*B[1].z);
    float tau_eq = sw.u3.w * pow(J_new, -2.0 / 3.0) * sqrt(max(0.0, 1.5 * dev_n2));
    if (tau_eq > sw.u6.y) {
      float beta = clamp(sw.u6.y / tau_eq, 0.25, 1.0), j13 = pow(J_new, 1.0 / 3.0);
      F_n = (beta * (F_n * (1.0 / max(j13, 1.0e-5))) + (1.0 - beta) * eye) * j13;
      float d_p = determinant(F_n); if (d_p > 0.05) F_n = F_n * pow(J_new / d_p, 1.0 / 3.0);
      pl_str += (1.0 - beta) * 0.5;
    }
    nf0 = F_n[0]; nf1 = F_n[1]; nf2 = F_n[2];
  } else {
    J_new = clamp(clamp(f0_j.w, 0.5, 2.0) * (1.0 + dt * (c0.x + c1.y + c2.z)), 0.5, 2.0);
    float s_j = pow(J_new, 1.0 / 3.0); nf0 = vec3(s_j,0.0,0.0); nf1 = vec3(0.0,s_j,0.0); nf2 = vec3(0.0,0.0,s_j);
  }
  float pflag = 0.0;
  if (sp.w > 0.002 * m_tot || av_new > 0.25) pflag = 4.0;
  else if (sp.z > 0.25 * m_tot) pflag = 3.0;
  else if (meta.x > 0.5) pflag = (am_new >= 0.5) ? 2.0 : 1.0;
  meta.z = pflag;
  p_soa[pi] = vec4(x_new, m_tot); p_soa[cap + pi] = vec4(v_new, T_new); p_soa[2u * cap + pi] = sp;
  p_soa[3u * cap + pi] = vec4(am_new, av_new, H_new, q_rxn_W);
  p_soa[4u * cap + pi] = vec4(nf0, J_new); p_soa[5u * cap + pi] = vec4(nf1, pl_str); p_soa[6u * cap + pi] = vec4(nf2, vol0);
  p_soa[7u * cap + pi] = vec4(c0, 0.0); p_soa[8u * cap + pi] = vec4(c1, 0.0); p_soa[9u * cap + pi] = vec4(c2, 0.0);
  p_soa[10u * cap + pi] = sw_compute_vis_rgba(sp, m_tot, T_new, am_new, av_new, q_rxn_W);
  p_soa[11u * cap + pi] = meta;
}

// === MODULE: vulkan_sw_telemetry_reduce ===
#version 450
layout(std140, set = 0, binding = 0) uniform SwParams {
  uvec4 u0;
  vec4 u1; vec4 u2; vec4 u3; vec4 u4; vec4 u5; vec4 u6;
  uvec4 u7;
} sw;
const float SW_M_NA   = 0.02298977;
const float SW_M_H2O  = 0.01801528;
const float SW_M_NAOH = 0.03999711;
const float SW_M_H2   = 0.00201588;
const float SW_M_RXN  = 0.08201010;
const float SW_R_H2   = 0.024580875;
const float SW_RATIO_NA_W = SW_M_NA / SW_M_H2O;
const float SW_RATIO_W_NA = SW_M_H2O / SW_M_NA;
const float SW_CP_NA   = 1230.0;
const float SW_CP_H2O  = 4184.0;
const float SW_CP_NAOH = 1490.0;
const float SW_CP_H2   = 14304.0;
const float SW_T_IGN_H2_DEFAULT = 820.0;
const float SW_H2_LHV  = 1.2e8;
float sw_t_ign_h2(uint u7_y) {
  if (u7_y == 0u) return SW_T_IGN_H2_DEFAULT;
  float t = uintBitsToFloat(u7_y);
  return (t >= 300.0 && t <= 4000.0) ? t : SW_T_IGN_H2_DEFAULT;
}
float sw_pow_safe(float x, float y) {
  if (x < 0.0) {
    float yr = round(y);
    if (abs(y - yr) < 1.0e-5) {
      float p = pow(abs(x), yr);
      return ((int(yr) & 1) != 0) ? -p : p;
    }
    return pow(max(abs(x), 1.0e-30), y);
  }
  return pow(max(x, 0.0), y);
}
bool sw_is_nonfinite(float x) { return (floatBitsToUint(x) & 0x7F800000u) == 0x7F800000u; }
float sw_species_cp(vec4 sp) { return max(1.0e-6, sp.x * SW_CP_NA + sp.y * SW_CP_H2O + sp.z * SW_CP_NAOH + sp.w * SW_CP_H2); }
vec3 sw_bspline_w(float f) { float a = 1.5 - f, b = f - 1.0, c = f - 0.5; return vec3(0.5*a*a, 0.75 - b*b, 0.5*c*c); }
layout(local_size_x = 64, local_size_y = 1, local_size_z = 1) in;
layout(std430, set = 0, binding = 1) readonly buffer SoaBuf { vec4 p_soa[]; };
layout(std430, set = 0, binding = 2) writeonly buffer TeleBuf { uint telemetry_out[]; };
shared vec4 tr_a_s[64], tr_a_c[64], tr_b[64], tr_c[64];
shared vec2 tr_b_c[64];
shared uvec4 tr_u[64];
void main() {
  uint tid = gl_LocalInvocationID.x, cap = sw.u0.x;
  precise vec4 ma_s = vec4(0.0), ma_c = vec4(0.0);
  precise vec2 mb_s = vec2(0.0), mb_c = vec2(0.0);
  float t_max = 0.0, y_h2_max = 0.0, xi_tot = 0.0, e_kin = 0.0, e_th = 0.0, q_tot = 0.0;
  uint nans = 0u, h_lo = 0x811c9dc5u ^ (tid * 0x9e3779b9u), h_hi = 0x01000193u + tid, act = 0u;
  for (uint i = tid; i < cap; i += 64u) {
    vec4 pm = p_soa[i], vt = p_soa[cap + i], sp = p_soa[2u * cap + i], ph = p_soa[3u * cap + i], mt = p_soa[11u * cap + i];
    bool bad = sw_is_nonfinite(pm.x) || sw_is_nonfinite(pm.y) || sw_is_nonfinite(pm.z) || sw_is_nonfinite(pm.w) ||
               sw_is_nonfinite(vt.x) || sw_is_nonfinite(vt.y) || sw_is_nonfinite(vt.z) || sw_is_nonfinite(vt.w) ||
               sw_is_nonfinite(sp.x) || sw_is_nonfinite(sp.y) || sw_is_nonfinite(sp.z) || sw_is_nonfinite(sp.w) || sw_is_nonfinite(ph.z);
    if (bad) nans += 1u;
    else if (pm.w > 0.0) {
      act += 1u;
      vec4 va = vec4(pm.w, sp.x, sp.y, sp.z);
      precise vec4 ta = ma_s + va;
      ma_c += mix((va - ta) + ma_s, (ma_s - ta) + va, greaterThanEqual(abs(ma_s), abs(va)));
      ma_s = ta;
      vec2 vb = vec2(sp.w, sp.y * clamp(ph.y, 0.0, 1.0));
      precise vec2 tb = mb_s + vb;
      mb_c += mix((vb - tb) + mb_s, (mb_s - tb) + vb, greaterThanEqual(abs(mb_s), abs(vb)));
      mb_s = tb;
      t_max = max(t_max, vt.w);
      if (sp.w > 1.0e-7) y_h2_max = max(y_h2_max, pm.y);
      xi_tot += mt.y; e_kin += 0.5 * pm.w * dot(vt.xyz, vt.xyz); e_th += ph.z; q_tot += ph.w;
    }
    uint w0 = floatBitsToUint(pm.x) ^ (floatBitsToUint(pm.y) * 0x9e3779b1u) ^ floatBitsToUint(pm.z);
    uint w1 = floatBitsToUint(vt.w) ^ (floatBitsToUint(sp.x) * 0x85ebca77u) ^ floatBitsToUint(sp.w);
    h_lo = (h_lo ^ w0) * 0x01000193u; h_hi = (h_hi ^ w1) * 0x01000193u;
  }
  tr_a_s[tid] = ma_s; tr_a_c[tid] = ma_c;
  tr_b[tid] = vec4(mb_s.x, mb_s.y, t_max, y_h2_max); tr_b_c[tid] = mb_c;
  tr_c[tid] = vec4(xi_tot, e_kin, e_th, q_tot); tr_u[tid] = uvec4(nans, h_lo, h_hi, act);
  memoryBarrierShared(); barrier();
  for (uint s = 32u; s > 0u; s >>= 1u) {
    if (tid < s) {
      precise vec4 as = tr_a_s[tid], bs = tr_a_s[tid + s], t0 = as + bs;
      precise vec4 d0 = mix((bs - t0) + as, (as - t0) + bs, greaterThanEqual(abs(as), abs(bs)));
      tr_a_s[tid] = t0; tr_a_c[tid] = tr_a_c[tid] + tr_a_c[tid + s] + d0;
      vec4 ob = tr_b[tid + s], oc = tr_c[tid + s]; uvec4 ou = tr_u[tid + s];
      precise vec2 b0 = tr_b[tid].xy, b1 = ob.xy, tb2 = b0 + b1;
      precise vec2 db2 = mix((b1 - tb2) + b0, (b0 - tb2) + b1, greaterThanEqual(abs(b0), abs(b1)));
      tr_b[tid] = vec4(tb2.x, tb2.y, max(tr_b[tid].z, ob.z), max(tr_b[tid].w, ob.w));
      tr_b_c[tid] = tr_b_c[tid] + tr_b_c[tid + s] + db2;
      tr_c[tid] += oc;
      tr_u[tid] = uvec4(tr_u[tid].x + ou.x, (tr_u[tid].y ^ ou.y) * 0x01000193u, (tr_u[tid].z ^ ou.z) * 0x01000193u, tr_u[tid].w + ou.w);
    }
    memoryBarrierShared(); barrier();
  }
  if (tid == 0u) {
    precise vec4 ra = tr_a_s[0u] + tr_a_c[0u];
    precise vec2 rb2 = tr_b[0u].xy + tr_b_c[0u];
    vec4 rb = vec4(rb2.x, rb2.y, tr_b[0u].z, tr_b[0u].w); vec4 rc = tr_c[0u]; uvec4 ru = tr_u[0u];
    telemetry_out[0u] = floatBitsToUint(ra.x); telemetry_out[1u] = floatBitsToUint(ra.y);
    telemetry_out[2u] = floatBitsToUint(ra.z); telemetry_out[3u] = floatBitsToUint(ra.w);
    telemetry_out[4u] = floatBitsToUint(rb.x); telemetry_out[5u] = floatBitsToUint(rb.y);
    telemetry_out[6u] = floatBitsToUint(rb.z); telemetry_out[7u] = floatBitsToUint(rb.w);
    telemetry_out[8u] = floatBitsToUint(rc.x); telemetry_out[9u] = floatBitsToUint(rc.y);
    telemetry_out[10u] = floatBitsToUint(rc.z); telemetry_out[11u] = floatBitsToUint(rc.w);
    telemetry_out[12u] = ru.x; telemetry_out[13u] = ru.y; telemetry_out[14u] = ru.z; telemetry_out[15u] = ru.w;
  }
}

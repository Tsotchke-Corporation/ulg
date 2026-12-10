// === MODULE: vulkan_sw_cell_clear ===
#version 450
#extension GL_ARB_gpu_shader_fp64 : require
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
const double SW_M_NA_D   = 0.02298977lf;
const double SW_M_H2O_D  = 0.01801528lf;
const double SW_M_NAOH_D = 0.03999711lf;
const double SW_M_H2_D   = 0.00201588lf;
const double SW_M_RXN_D  = 2.0lf * SW_M_NA_D + 2.0lf * SW_M_H2O_D;
const double SW_R_H2_D   = SW_M_H2_D / (2.0lf * SW_M_NAOH_D + SW_M_H2_D);
double sw_species_cp_f64(double na, double w, double oh, double h2) {
  return max(1.0e-6lf, na * 1230.0lf + w * 4184.0lf + oh * 1490.0lf + h2 * 14304.0lf);
}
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
#extension GL_ARB_gpu_shader_fp64 : require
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
const double SW_M_NA_D   = 0.02298977lf;
const double SW_M_H2O_D  = 0.01801528lf;
const double SW_M_NAOH_D = 0.03999711lf;
const double SW_M_H2_D   = 0.00201588lf;
const double SW_M_RXN_D  = 2.0lf * SW_M_NA_D + 2.0lf * SW_M_H2O_D;
const double SW_R_H2_D   = SW_M_H2_D / (2.0lf * SW_M_NAOH_D + SW_M_H2_D);
double sw_species_cp_f64(double na, double w, double oh, double h2) {
  return max(1.0e-6lf, na * 1230.0lf + w * 4184.0lf + oh * 1490.0lf + h2 * 14304.0lf);
}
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
#extension GL_ARB_gpu_shader_fp64 : require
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
const double SW_M_NA_D   = 0.02298977lf;
const double SW_M_H2O_D  = 0.01801528lf;
const double SW_M_NAOH_D = 0.03999711lf;
const double SW_M_H2_D   = 0.00201588lf;
const double SW_M_RXN_D  = 2.0lf * SW_M_NA_D + 2.0lf * SW_M_H2O_D;
const double SW_R_H2_D   = SW_M_H2_D / (2.0lf * SW_M_NAOH_D + SW_M_H2_D);
double sw_species_cp_f64(double na, double w, double oh, double h2) {
  return max(1.0e-6lf, na * 1230.0lf + w * 4184.0lf + oh * 1490.0lf + h2 * 14304.0lf);
}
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
#extension GL_ARB_gpu_shader_fp64 : require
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
const double SW_M_NA_D   = 0.02298977lf;
const double SW_M_H2O_D  = 0.01801528lf;
const double SW_M_NAOH_D = 0.03999711lf;
const double SW_M_H2_D   = 0.00201588lf;
const double SW_M_RXN_D  = 2.0lf * SW_M_NA_D + 2.0lf * SW_M_H2O_D;
const double SW_R_H2_D   = SW_M_H2_D / (2.0lf * SW_M_NAOH_D + SW_M_H2_D);
double sw_species_cp_f64(double na, double w, double oh, double h2) {
  return max(1.0e-6lf, na * 1230.0lf + w * 4184.0lf + oh * 1490.0lf + h2 * 14304.0lf);
}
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
#extension GL_ARB_gpu_shader_fp64 : require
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
const double SW_M_NA_D   = 0.02298977lf;
const double SW_M_H2O_D  = 0.01801528lf;
const double SW_M_NAOH_D = 0.03999711lf;
const double SW_M_H2_D   = 0.00201588lf;
const double SW_M_RXN_D  = 2.0lf * SW_M_NA_D + 2.0lf * SW_M_H2O_D;
const double SW_R_H2_D   = SW_M_H2_D / (2.0lf * SW_M_NAOH_D + SW_M_H2_D);
double sw_species_cp_f64(double na, double w, double oh, double h2) {
  return max(1.0e-6lf, na * 1230.0lf + w * 4184.0lf + oh * 1490.0lf + h2 * 14304.0lf);
}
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
#extension GL_ARB_gpu_shader_fp64 : require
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
const double SW_M_NA_D   = 0.02298977lf;
const double SW_M_H2O_D  = 0.01801528lf;
const double SW_M_NAOH_D = 0.03999711lf;
const double SW_M_H2_D   = 0.00201588lf;
const double SW_M_RXN_D  = 2.0lf * SW_M_NA_D + 2.0lf * SW_M_H2O_D;
const double SW_R_H2_D   = SW_M_H2_D / (2.0lf * SW_M_NAOH_D + SW_M_H2_D);
double sw_species_cp_f64(double na, double w, double oh, double h2) {
  return max(1.0e-6lf, na * 1230.0lf + w * 4184.0lf + oh * 1490.0lf + h2 * 14304.0lf);
}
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
#extension GL_ARB_gpu_shader_fp64 : require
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
const double SW_M_NA_D   = 0.02298977lf;
const double SW_M_H2O_D  = 0.01801528lf;
const double SW_M_NAOH_D = 0.03999711lf;
const double SW_M_H2_D   = 0.00201588lf;
const double SW_M_RXN_D  = 2.0lf * SW_M_NA_D + 2.0lf * SW_M_H2O_D;
const double SW_R_H2_D   = SW_M_H2_D / (2.0lf * SW_M_NAOH_D + SW_M_H2_D);
double sw_species_cp_f64(double na, double w, double oh, double h2) {
  return max(1.0e-6lf, na * 1230.0lf + w * 4184.0lf + oh * 1490.0lf + h2 * 14304.0lf);
}
double sw_exp_f64(double x) {
  double xc = clamp(x, -60.0lf, 40.0lf);
  double kf = floor(xc * 1.4426950408889634lf + 0.5lf);
  double r = xc - kf * 0.6931471805599453lf;
  double p = 1.0lf + r * (1.0lf + r * (0.5lf + r * (0.16666666666666666lf +
             r * (0.041666666666666664lf + r * (0.008333333333333333lf +
             r * (0.001388888888888889lf + r * (0.0001984126984126984lf +
             r * (2.48015873015873e-5lf + r * (2.755731922398589e-6lf +
             r * (2.755731922398589e-7lf + r * 2.505210838544172e-8lf))))))))));
  int ki = int(kf);
  double sc = packDouble2x32(uvec2(0u, uint(clamp(ki + 1023, 1, 2046)) << 20u));
  return p * sc;
}
double sw_log_f64(double x) {
  if (!(x > 0.0lf)) return -1.0e300lf;
  uvec2 bits = unpackDouble2x32(x);
  int e = int((bits.y >> 20u) & 0x7FFu) - 1023;
  double m = packDouble2x32(uvec2(bits.x, (bits.y & 0x000FFFFFu) | 0x3FF00000u));
  if (m > 1.4142135623730951lf) { m *= 0.5lf; e += 1; }
  double t = (m - 1.0lf) / (m + 1.0lf); double t2 = t * t;
  double poly = 2.0lf * t * (1.0lf + t2 * (0.3333333333333333lf + t2 * (0.2lf +
                t2 * (0.14285714285714285lf + t2 * (0.1111111111111111lf +
                t2 * (0.09090909090909091lf + t2 * 0.07692307692307693lf))))));
  return poly + double(e) * 0.6931471805599453lf;
}
double sw_pow_f64(double x, double y) {
  if (y == 0.0lf) return 1.0lf;
  if (y == trunc(y) && abs(y) <= 64.0lf) {
    int n = int(abs(y)); double b = (y < 0.0lf) ? (1.0lf / x) : x; double r = 1.0lf;
    for (int i = 0; i < 7; ++i) { if ((n & 1) != 0) r *= b; n >>= 1; if (n == 0) break; b *= b; }
    return r;
  }
  return sw_exp_f64(y * sw_log_f64(max(abs(x), 1.0e-300lf)));
}
double sw_sin_f64(double x) {
  double k = floor(x * 0.15915494309189535lf + 0.5lf), r = x - k * 6.283185307179586lf, r2 = r * r;
  return r * (1.0lf - r2 * (0.16666666666666666lf - r2 * (0.008333333333333333lf -
         r2 * (0.0001984126984126984lf - r2 * (2.7557319223985893e-6lf - r2 * 2.505210838544172e-8lf)))));
}
double sw_cos_f64(double x) {
  double k = floor(x * 0.15915494309189535lf + 0.5lf), r = x - k * 6.283185307179586lf, r2 = r * r;
  return 1.0lf - r2 * (0.5lf - r2 * (0.041666666666666664lf -
         r2 * (0.001388888888888889lf - r2 * (2.48015873015873e-5lf - r2 * 2.755731922398589e-7lf))));
}
double sw_arrhenius_rate(double T_k, double A_rxn, double Ea_R) { return (A_rxn * sw_exp_f64(max(-60.0lf, min(40.0lf, (-((Ea_R / max(T_k, 200.0lf)))))))); }
double sw_water_tait_pressure(double J, double K_w) { return ((K_w / 7.0lf) * (sw_pow_f64((1.0lf / min(2.0lf, max(0.5lf, J))), 7.0lf) - 1.0lf)); }
double sw_sodium_iso_pressure(double J, double K_na) { return (K_na * ((J - 1.0lf) * J)); }
double sw_sodium_iso_dp_dj(double J, double K_na) { return (K_na * (J + (J - 1.0lf))); }
double sw_gas_ideal_pressure(double rho_g, double R_spec, double T_k) { return (rho_g * (R_spec * T_k)); }
double sw_gas_ideal_dp_drho(double rho_g, double R_spec, double T_k) { return (R_spec * T_k); }
double sw_thermal_diffusivity(double k_th, double rho, double cp) { return (k_th / max((rho * cp), 1.0lf)); }
double sw_h2_flare_rate(double T_k, double T_ign, double A_flare) { return (A_flare * (min(1.0lf, (max(0.0lf, (T_k - T_ign)) / 250.0lf)) * min(1.0lf, (max(0.0lf, (T_k - T_ign)) / 250.0lf)))); }
struct SwCorner { double px; double py; double pz; double m; double eth; double cp; float h2; float st; };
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
shared dvec4 sh_red0[32]; shared dvec2 sh_red1[32]; shared float sh_tmax[32];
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
  dvec4 sp_sum = dvec4(0.0lf); double c_sum = 0.0lf, eth_sum = 0.0lf; float tmax_c = 0.0;
  for (uint base = 0u; base < cnt; base += 32u) {
    if (base + tid < cnt) {
      uint pi = use_sram ? sh_pidx[base + tid] : ((start + base + tid < cap) ? sorted_pidx[start + base + tid] : cap);
      if (pi < cap) {
        vec4 sp = p_soa[2u*cap + pi]; float T_p = p_soa[cap + pi].w;
        dvec4 spd = dvec4(double(sp.x), double(sp.y), double(sp.z), double(sp.w));
        double cp_p = sw_species_cp_f64(spd.x, spd.y, spd.z, spd.w);
        sp_sum += spd; c_sum += cp_p; eth_sum += cp_p * double(T_p); tmax_c = max(tmax_c, T_p);
      }
    }
  }
  sh_red0[tid] = sp_sum; sh_red1[tid] = dvec2(c_sum, eth_sum); sh_tmax[tid] = tmax_c;
  memoryBarrierShared(); barrier();
  for (uint s = 16u; s > 0u; s >>= 1u) {
    if (tid < s) { sh_red0[tid] += sh_red0[tid + s]; sh_red1[tid] += sh_red1[tid + s]; sh_tmax[tid] = max(sh_tmax[tid], sh_tmax[tid + s]); }
    memoryBarrierShared(); barrier();
  }
  float dt = sw.u1.x;
  if (tid == 0u) {
    dvec4 M_sp = sh_red0[0u]; double M_Na = M_sp.x, M_H2O = M_sp.y, M_NaOH = M_sp.z, M_H2 = M_sp.w;
    double M_tot = M_Na + M_H2O + M_NaOH + M_H2, C_cell = sh_red1[0u].x, E_cell = sh_red1[0u].y;
    double T_cell = (C_cell > 1.0e-6lf) ? clamp(E_cell / C_cell, 200.0lf, 4500.0lf) : double(sw.u6.x);
    double T_rxn = clamp(0.5lf * (T_cell + max(T_cell, double(sh_tmax[0u]))), 200.0lf, 4500.0lf);
    float f_Na = 0.0, f_H2O = 0.0, q_flare_kg = 0.0, xi = 0.0;
    if ((flags & 4u) != 0u && M_Na > 1.0e-9lf && M_H2O > 1.0e-9lf) {
      double k_arr = sw_arrhenius_rate(T_rxn, double(sw.u6.z) * double(sw.u2.w), double(sw.u3.x));
      double geom = (2.0lf * min(M_Na, M_H2O)) / max(M_Na + M_H2O, 1.0e-9lf);
      double xi_na = M_Na / (2.0lf * SW_M_NA_D), xi_w = M_H2O / (2.0lf * SW_M_H2O_D);
      double xi_max = min(xi_na, xi_w);
      double xi_cand = clamp(xi_max * k_arr * geom * double(dt), 0.0lf, 0.5lf * xi_max);
      double f_na_c = min(0.5lf, (2.0lf * SW_M_NA_D * xi_cand) / M_Na);
      double f_w_c = min(0.5lf, (2.0lf * SW_M_H2O_D * xi_cand) / M_H2O);
      if (f_na_c >= 1.0e-5lf && f_w_c >= 1.0e-5lf) {
        if (xi_na <= xi_w) {
          f_Na = float(f_na_c);
          double xi_q = (double(f_Na) * M_Na) / (2.0lf * SW_M_NA_D);
          f_H2O = float(min(0.5lf, (2.0lf * SW_M_H2O_D * xi_q) / M_H2O));
          xi = float(xi_q);
        } else {
          f_H2O = float(f_w_c);
          double xi_q = (double(f_H2O) * M_H2O) / (2.0lf * SW_M_H2O_D);
          f_Na = float(min(0.5lf, (2.0lf * SW_M_NA_D * xi_q) / M_Na));
          xi = float(xi_q);
        }
      }
    }
    double t_ign = double(sw_t_ign_h2(sw.u7.y));
    if ((flags & 1u) != 0u && T_rxn > t_ign && M_H2 > 1.0e-9lf && (M_Na + M_H2O) < 0.35lf * M_tot) {
      q_flare_kg = float(sw_h2_flare_rate(T_rxn, t_ign, 1.0lf) * 2.5e6lf * double(dt));
    }
    vec4 rxn_v = vec4(f_Na, f_H2O, q_flare_kg, xi); sh_rxn = rxn_v;
    if (aid < uint(cell_chem.length())) cell_chem[aid] = vec4(float(M_Na), float(M_H2O), float(T_rxn), q_flare_kg);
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
  double m_acc = 0.0lf, px_acc = 0.0lf, py_acc = 0.0lf, pz_acc = 0.0lf, eth_acc = 0.0lf, cp_acc = 0.0lf;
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
          float p_na = float(sw_sodium_iso_pressure(double(J), double(k_na)));
          float p_w = max(0.0, float(sw_water_tait_pressure(double(J), double(k_w))));
          float dm_inst = sp.x * rxn_info.x + sp.y * rxn_info.y;
          float m_h2_eff = sp.w + dm_inst * SW_R_H2, m_st_eff = sp.y * av, cp_p = sw_species_cp(sp);
          float T_eff = clamp(vel_T.w + (dm_inst / SW_M_RXN) * dh_rxn / cp_p, 200.0, 4500.0);
          float v_cur = max(vol0 * J, 1.0e-7);
          float p_gas_raw = float(sw_gas_ideal_pressure(double(m_h2_eff / v_cur), double(r_h2), double(T_eff))) +
                            float(sw_gas_ideal_pressure(double(m_st_eff / v_cur), double(r_st), double(T_eff)));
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
        m_acc += double(w) * double(mass); px_acc += double(w) * double(aff.x);
        py_acc += double(w) * double(aff.y); pz_acc += double(w) * double(aff.z);
        eth_acc += double(w) * double(mv_e.w); cp_acc += double(w) * double(a0_c.w);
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
#extension GL_ARB_gpu_shader_fp64 : require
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
const double SW_M_NA_D   = 0.02298977lf;
const double SW_M_H2O_D  = 0.01801528lf;
const double SW_M_NAOH_D = 0.03999711lf;
const double SW_M_H2_D   = 0.00201588lf;
const double SW_M_RXN_D  = 2.0lf * SW_M_NA_D + 2.0lf * SW_M_H2O_D;
const double SW_R_H2_D   = SW_M_H2_D / (2.0lf * SW_M_NAOH_D + SW_M_H2_D);
double sw_species_cp_f64(double na, double w, double oh, double h2) {
  return max(1.0e-6lf, na * 1230.0lf + w * 4184.0lf + oh * 1490.0lf + h2 * 14304.0lf);
}
double sw_exp_f64(double x) {
  double xc = clamp(x, -60.0lf, 40.0lf);
  double kf = floor(xc * 1.4426950408889634lf + 0.5lf);
  double r = xc - kf * 0.6931471805599453lf;
  double p = 1.0lf + r * (1.0lf + r * (0.5lf + r * (0.16666666666666666lf +
             r * (0.041666666666666664lf + r * (0.008333333333333333lf +
             r * (0.001388888888888889lf + r * (0.0001984126984126984lf +
             r * (2.48015873015873e-5lf + r * (2.755731922398589e-6lf +
             r * (2.755731922398589e-7lf + r * 2.505210838544172e-8lf))))))))));
  int ki = int(kf);
  double sc = packDouble2x32(uvec2(0u, uint(clamp(ki + 1023, 1, 2046)) << 20u));
  return p * sc;
}
double sw_log_f64(double x) {
  if (!(x > 0.0lf)) return -1.0e300lf;
  uvec2 bits = unpackDouble2x32(x);
  int e = int((bits.y >> 20u) & 0x7FFu) - 1023;
  double m = packDouble2x32(uvec2(bits.x, (bits.y & 0x000FFFFFu) | 0x3FF00000u));
  if (m > 1.4142135623730951lf) { m *= 0.5lf; e += 1; }
  double t = (m - 1.0lf) / (m + 1.0lf); double t2 = t * t;
  double poly = 2.0lf * t * (1.0lf + t2 * (0.3333333333333333lf + t2 * (0.2lf +
                t2 * (0.14285714285714285lf + t2 * (0.1111111111111111lf +
                t2 * (0.09090909090909091lf + t2 * 0.07692307692307693lf))))));
  return poly + double(e) * 0.6931471805599453lf;
}
double sw_pow_f64(double x, double y) {
  if (y == 0.0lf) return 1.0lf;
  if (y == trunc(y) && abs(y) <= 64.0lf) {
    int n = int(abs(y)); double b = (y < 0.0lf) ? (1.0lf / x) : x; double r = 1.0lf;
    for (int i = 0; i < 7; ++i) { if ((n & 1) != 0) r *= b; n >>= 1; if (n == 0) break; b *= b; }
    return r;
  }
  return sw_exp_f64(y * sw_log_f64(max(abs(x), 1.0e-300lf)));
}
double sw_sin_f64(double x) {
  double k = floor(x * 0.15915494309189535lf + 0.5lf), r = x - k * 6.283185307179586lf, r2 = r * r;
  return r * (1.0lf - r2 * (0.16666666666666666lf - r2 * (0.008333333333333333lf -
         r2 * (0.0001984126984126984lf - r2 * (2.7557319223985893e-6lf - r2 * 2.505210838544172e-8lf)))));
}
double sw_cos_f64(double x) {
  double k = floor(x * 0.15915494309189535lf + 0.5lf), r = x - k * 6.283185307179586lf, r2 = r * r;
  return 1.0lf - r2 * (0.5lf - r2 * (0.041666666666666664lf -
         r2 * (0.001388888888888889lf - r2 * (2.48015873015873e-5lf - r2 * 2.755731922398589e-7lf))));
}
double sw_arrhenius_rate(double T_k, double A_rxn, double Ea_R) { return (A_rxn * sw_exp_f64(max(-60.0lf, min(40.0lf, (-((Ea_R / max(T_k, 200.0lf)))))))); }
double sw_water_tait_pressure(double J, double K_w) { return ((K_w / 7.0lf) * (sw_pow_f64((1.0lf / min(2.0lf, max(0.5lf, J))), 7.0lf) - 1.0lf)); }
double sw_sodium_iso_pressure(double J, double K_na) { return (K_na * ((J - 1.0lf) * J)); }
double sw_sodium_iso_dp_dj(double J, double K_na) { return (K_na * (J + (J - 1.0lf))); }
double sw_gas_ideal_pressure(double rho_g, double R_spec, double T_k) { return (rho_g * (R_spec * T_k)); }
double sw_gas_ideal_dp_drho(double rho_g, double R_spec, double T_k) { return (R_spec * T_k); }
double sw_thermal_diffusivity(double k_th, double rho, double cp) { return (k_th / max((rho * cp), 1.0lf)); }
double sw_h2_flare_rate(double T_k, double T_ign, double A_flare) { return (A_flare * (min(1.0lf, (max(0.0lf, (T_k - T_ign)) / 250.0lf)) * min(1.0lf, (max(0.0lf, (T_k - T_ign)) / 250.0lf)))); }
double sw_eval_intra_rxn_f64(double M_Na, double M_H2O, double T_rxn, double A_eff, double Ea_R, double dt) {
  if (!(M_Na > 1.0e-9lf) || !(M_H2O > 1.0e-9lf)) return 0.0lf;
  double k_arr = sw_arrhenius_rate(T_rxn, A_eff, Ea_R);
  double geom = (2.0lf * min(M_Na, M_H2O)) / max(M_Na + M_H2O, 1.0e-9lf);
  double xi_na = M_Na / (2.0lf * SW_M_NA_D), xi_w = M_H2O / (2.0lf * SW_M_H2O_D);
  double xi_max = min(xi_na, xi_w);
  double xi_cand = clamp(xi_max * k_arr * geom * dt, 0.0lf, 0.5lf * xi_max);
  double f_na_c = (2.0lf * SW_M_NA_D * xi_cand) / M_Na;
  double f_w_c = (2.0lf * SW_M_H2O_D * xi_cand) / M_H2O;
  if (!(f_na_c >= 1.0e-5lf) || !(f_w_c >= 1.0e-5lf)) return 0.0lf;
  return xi_cand;
}
double sw_eval_face_rxn_f64(
    double M_Na_rem_src, double M_H2O_rem_dst, double T_src, double T_dst,
    double M_Na_tot_src, double M_H2O_tot_dst, double A_eff, double Ea_R, double dt) {
  if (!(M_Na_rem_src > 1.0e-9lf) || !(M_H2O_rem_dst > 1.0e-9lf)) return 0.0lf;
  double T_face = clamp(0.5lf * (T_src + T_dst), 200.0lf, 4500.0lf);
  double xi_na = M_Na_rem_src / (2.0lf * SW_M_NA_D), xi_w = M_H2O_rem_dst / (2.0lf * SW_M_H2O_D);
  double xi_rem = min(xi_na, xi_w), xi_cap = (0.5lf / 6.0lf) * xi_rem;
  double k_arr = sw_arrhenius_rate(T_face, A_eff, Ea_R);
  double geom = (2.0lf * min(M_Na_rem_src, M_H2O_rem_dst)) / max(M_Na_rem_src + M_H2O_rem_dst, 1.0e-9lf);
  double xi_cand = clamp(xi_rem * k_arr * geom * dt, 0.0lf, xi_cap);
  if (!((2.0lf * SW_M_NA_D * xi_cand) >= 1.0e-5lf * M_Na_tot_src) ||
      !((2.0lf * SW_M_H2O_D * xi_cand) >= 1.0e-5lf * M_H2O_tot_dst)) return 0.0lf;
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
  double A_eff = double(sw.u6.z) * double(sw.u2.w), Ea_R = double(sw.u3.x), dt_d = double(dt);
  for (uint aid = gl_GlobalInvocationID.x; aid < max_aid; aid += stride) {
    uint cid = active_cids[aid];
    uint bx = cid % gn, by = (cid / gn) % gn, bz = cid / (gn * gn);
    vec4 cr = cell_chem[aid]; float q_flare_kg = cr.w;
    if (bx >= gn_lim || by >= gn_lim || bz >= gn_lim) {
      cell_rxn[aid] = vec4(0.0, 0.0, q_flare_kg, 0.0);
      continue;
    }
    double M_Na_c = double(cr.x), M_H2O_c = double(cr.y), T_c = double(cr.z);
    double f_Na = 0.0lf, f_H2O = 0.0lf, xi_tot = 0.0lf;
    if ((flags & 4u) != 0u && (M_Na_c > 1.0e-9lf || M_H2O_c > 1.0e-9lf)) {
      double xi_self_c = sw_eval_intra_rxn_f64(M_Na_c, M_H2O_c, T_c, A_eff, Ea_R, dt_d);
      double dM_Na_tot = 2.0lf * SW_M_NA_D * xi_self_c;
      double dM_H2O_tot = 2.0lf * SW_M_H2O_D * xi_self_c;
      double M_Na_rem_c = max(0.0lf, M_Na_c - dM_Na_tot);
      double M_H2O_rem_c = max(0.0lf, M_H2O_c - dM_H2O_tot);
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
        double M_Na_n = double(nr.x), M_H2O_n = double(nr.y);
        if (!(M_Na_rem_c > 1.0e-9lf && M_H2O_n > 1.0e-9lf) && !(M_H2O_rem_c > 1.0e-9lf && M_Na_n > 1.0e-9lf)) continue;
        double T_n = double(nr.z);
        double xi_self_n = sw_eval_intra_rxn_f64(M_Na_n, M_H2O_n, T_n, A_eff, Ea_R, dt_d);
        double M_Na_rem_n = max(0.0lf, M_Na_n - 2.0lf * SW_M_NA_D * xi_self_n);
        double M_H2O_rem_n = max(0.0lf, M_H2O_n - 2.0lf * SW_M_H2O_D * xi_self_n);
        if (M_Na_rem_c > 1.0e-9lf && M_H2O_rem_n > 1.0e-9lf) {
          dM_Na_tot += 2.0lf * SW_M_NA_D * sw_eval_face_rxn_f64(M_Na_rem_c, M_H2O_rem_n, T_c, T_n, M_Na_c, M_H2O_n, A_eff, Ea_R, dt_d);
        }
        if (M_H2O_rem_c > 1.0e-9lf && M_Na_rem_n > 1.0e-9lf) {
          dM_H2O_tot += 2.0lf * SW_M_H2O_D * sw_eval_face_rxn_f64(M_Na_rem_n, M_H2O_rem_c, T_n, T_c, M_Na_n, M_H2O_c, A_eff, Ea_R, dt_d);
        }
      }
      if (M_Na_c > 1.0e-9lf && dM_Na_tot > 0.0lf) f_Na = min(0.75lf, dM_Na_tot / M_Na_c);
      if (M_H2O_c > 1.0e-9lf && dM_H2O_tot > 0.0lf) f_H2O = min(0.75lf, dM_H2O_tot / M_H2O_c);
      xi_tot = (f_Na * M_Na_c + f_H2O * M_H2O_c) / SW_M_RXN_D;
    }
    cell_rxn[aid] = vec4(float(f_Na), float(f_H2O), q_flare_kg, float(xi_tot));
  }
}

// === MODULE: vulkan_sw_node_collect ===
#version 450
#extension GL_ARB_gpu_shader_fp64 : require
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
const double SW_M_NA_D   = 0.02298977lf;
const double SW_M_H2O_D  = 0.01801528lf;
const double SW_M_NAOH_D = 0.03999711lf;
const double SW_M_H2_D   = 0.00201588lf;
const double SW_M_RXN_D  = 2.0lf * SW_M_NA_D + 2.0lf * SW_M_H2O_D;
const double SW_R_H2_D   = SW_M_H2_D / (2.0lf * SW_M_NAOH_D + SW_M_H2_D);
double sw_species_cp_f64(double na, double w, double oh, double h2) {
  return max(1.0e-6lf, na * 1230.0lf + w * 4184.0lf + oh * 1490.0lf + h2 * 14304.0lf);
}
struct SwCorner { double px; double py; double pz; double m; double eth; double cp; float h2; float st; };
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
  double m_acc = 0.0lf, px_acc = 0.0lf, py_acc = 0.0lf, pz_acc = 0.0lf, eth_acc = 0.0lf, cp_acc = 0.0lf;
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
  float T_node = (cp_acc > 1.0e-6lf) ? float(clamp(eth_acc / cp_acc, 200.0lf, 4500.0lf)) : sw.u6.x;
  grid_a[n_idx] = vec4(v, T_node);
  grid_a[n_grid + n_idx] = vec4(m, float(cp_acc), clamp(h2_acc / m, 0.0, 1.0), clamp(st_acc / m, 0.0, 1.0));
}

// === MODULE: vulkan_sw_grid_update_thermal ===
#version 450
#extension GL_ARB_gpu_shader_fp64 : require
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
const double SW_M_NA_D   = 0.02298977lf;
const double SW_M_H2O_D  = 0.01801528lf;
const double SW_M_NAOH_D = 0.03999711lf;
const double SW_M_H2_D   = 0.00201588lf;
const double SW_M_RXN_D  = 2.0lf * SW_M_NA_D + 2.0lf * SW_M_H2O_D;
const double SW_R_H2_D   = SW_M_H2_D / (2.0lf * SW_M_NAOH_D + SW_M_H2_D);
double sw_species_cp_f64(double na, double w, double oh, double h2) {
  return max(1.0e-6lf, na * 1230.0lf + w * 4184.0lf + oh * 1490.0lf + h2 * 14304.0lf);
}
double sw_exp_f64(double x) {
  double xc = clamp(x, -60.0lf, 40.0lf);
  double kf = floor(xc * 1.4426950408889634lf + 0.5lf);
  double r = xc - kf * 0.6931471805599453lf;
  double p = 1.0lf + r * (1.0lf + r * (0.5lf + r * (0.16666666666666666lf +
             r * (0.041666666666666664lf + r * (0.008333333333333333lf +
             r * (0.001388888888888889lf + r * (0.0001984126984126984lf +
             r * (2.48015873015873e-5lf + r * (2.755731922398589e-6lf +
             r * (2.755731922398589e-7lf + r * 2.505210838544172e-8lf))))))))));
  int ki = int(kf);
  double sc = packDouble2x32(uvec2(0u, uint(clamp(ki + 1023, 1, 2046)) << 20u));
  return p * sc;
}
double sw_log_f64(double x) {
  if (!(x > 0.0lf)) return -1.0e300lf;
  uvec2 bits = unpackDouble2x32(x);
  int e = int((bits.y >> 20u) & 0x7FFu) - 1023;
  double m = packDouble2x32(uvec2(bits.x, (bits.y & 0x000FFFFFu) | 0x3FF00000u));
  if (m > 1.4142135623730951lf) { m *= 0.5lf; e += 1; }
  double t = (m - 1.0lf) / (m + 1.0lf); double t2 = t * t;
  double poly = 2.0lf * t * (1.0lf + t2 * (0.3333333333333333lf + t2 * (0.2lf +
                t2 * (0.14285714285714285lf + t2 * (0.1111111111111111lf +
                t2 * (0.09090909090909091lf + t2 * 0.07692307692307693lf))))));
  return poly + double(e) * 0.6931471805599453lf;
}
double sw_pow_f64(double x, double y) {
  if (y == 0.0lf) return 1.0lf;
  if (y == trunc(y) && abs(y) <= 64.0lf) {
    int n = int(abs(y)); double b = (y < 0.0lf) ? (1.0lf / x) : x; double r = 1.0lf;
    for (int i = 0; i < 7; ++i) { if ((n & 1) != 0) r *= b; n >>= 1; if (n == 0) break; b *= b; }
    return r;
  }
  return sw_exp_f64(y * sw_log_f64(max(abs(x), 1.0e-300lf)));
}
double sw_sin_f64(double x) {
  double k = floor(x * 0.15915494309189535lf + 0.5lf), r = x - k * 6.283185307179586lf, r2 = r * r;
  return r * (1.0lf - r2 * (0.16666666666666666lf - r2 * (0.008333333333333333lf -
         r2 * (0.0001984126984126984lf - r2 * (2.7557319223985893e-6lf - r2 * 2.505210838544172e-8lf)))));
}
double sw_cos_f64(double x) {
  double k = floor(x * 0.15915494309189535lf + 0.5lf), r = x - k * 6.283185307179586lf, r2 = r * r;
  return 1.0lf - r2 * (0.5lf - r2 * (0.041666666666666664lf -
         r2 * (0.001388888888888889lf - r2 * (2.48015873015873e-5lf - r2 * 2.755731922398589e-7lf))));
}
double sw_arrhenius_rate(double T_k, double A_rxn, double Ea_R) { return (A_rxn * sw_exp_f64(max(-60.0lf, min(40.0lf, (-((Ea_R / max(T_k, 200.0lf)))))))); }
double sw_water_tait_pressure(double J, double K_w) { return ((K_w / 7.0lf) * (sw_pow_f64((1.0lf / min(2.0lf, max(0.5lf, J))), 7.0lf) - 1.0lf)); }
double sw_sodium_iso_pressure(double J, double K_na) { return (K_na * ((J - 1.0lf) * J)); }
double sw_sodium_iso_dp_dj(double J, double K_na) { return (K_na * (J + (J - 1.0lf))); }
double sw_gas_ideal_pressure(double rho_g, double R_spec, double T_k) { return (rho_g * (R_spec * T_k)); }
double sw_gas_ideal_dp_drho(double rho_g, double R_spec, double T_k) { return (R_spec * T_k); }
double sw_thermal_diffusivity(double k_th, double rho, double cp) { return (k_th / max((rho * cp), 1.0lf)); }
double sw_h2_flare_rate(double T_k, double T_ign, double A_flare) { return (A_flare * (min(1.0lf, (max(0.0lf, (T_k - T_ign)) / 250.0lf)) * min(1.0lf, (max(0.0lf, (T_k - T_ign)) / 250.0lf)))); }
double sw_node_conductance_d(double m, double C_i, double dx, double k_scale) {
  double inv_dx = 1.0lf / max(dx, 1.0e-5lf);
  double rho_i = max(m * inv_dx * inv_dx * inv_dx, 10.0lf);
  double cp_i = max(C_i / max(m, 1.0e-12lf), 200.0lf);
  double alpha = sw_thermal_diffusivity(8.0lf * k_scale, rho_i, cp_i);
  return max(0.0lf, alpha * rho_i * cp_i * dx);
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
    double m_d = double(m), Ci_d = double(C_i), Ti_d = double(T_i), dt_d = double(dt), dx_d = double(dx), ks_d = double(sw.u4.w);
    double Gi = sw_node_conductance_d(m_d, Ci_d, dx_d, ks_d), dE = 0.0lf;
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
        double Cj = double(maj.y), Gj = sw_node_conductance_d(double(maj.x), Cj, dx_d, ks_d);
        double Gij = (2.0lf * Gi * Gj) / max(Gi + Gj, 1.0e-12lf);
        double Gdt = min(Gij * dt_d, 0.10lf * min(Ci_d, Cj));
        dE += Gdt * (double(grid_a[j].w) - Ti_d);
      }
    }
    double dT_raw = dE / Ci_d, T_new = clamp(Ti_d + dT_raw, 200.0lf, 4500.0lf);
    dT_i = float((T_new > 200.0lf && T_new < 4500.0lf) ? dT_raw : (T_new - Ti_d));
    T_i = float(T_new);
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
#extension GL_ARB_gpu_shader_fp64 : require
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
const double SW_M_NA_D   = 0.02298977lf;
const double SW_M_H2O_D  = 0.01801528lf;
const double SW_M_NAOH_D = 0.03999711lf;
const double SW_M_H2_D   = 0.00201588lf;
const double SW_M_RXN_D  = 2.0lf * SW_M_NA_D + 2.0lf * SW_M_H2O_D;
const double SW_R_H2_D   = SW_M_H2_D / (2.0lf * SW_M_NAOH_D + SW_M_H2_D);
double sw_species_cp_f64(double na, double w, double oh, double h2) {
  return max(1.0e-6lf, na * 1230.0lf + w * 4184.0lf + oh * 1490.0lf + h2 * 14304.0lf);
}
layout(local_size_x = 64, local_size_y = 1, local_size_z = 1) in;
layout(std430, set = 0, binding = 1) readonly buffer GridBBuf { vec4 grid_b[]; };
layout(std430, set = 0, binding = 2) readonly buffer AidBuf { uint cell_active_id[]; };
layout(std430, set = 0, binding = 3) readonly buffer RxnBuf { vec4 cell_rxn[]; };
layout(std430, set = 0, binding = 4) readonly buffer PidxBuf { uint sorted_pidx[]; };
layout(std430, set = 0, binding = 5) buffer SoaBuf { vec4 p_soa[]; };
dvec4 sw_invert_enthalpy_f64(double H_in, double m_na, double m_w, double m_oh, double m_h2,
                             double t_melt, double l_fus, double t_boil, double l_vap) {
  double cp = sw_species_cp_f64(m_na, m_w, m_oh, m_h2), q_fus = m_na * l_fus, q_vap = m_w * l_vap;
  double h_min = cp * 200.0lf, h_melt_lo = cp * t_melt, h_melt_hi = h_melt_lo + q_fus;
  double h_boil_lo = h_melt_hi + cp * (t_boil - t_melt), h_boil_hi = h_boil_lo + q_vap;
  double H = clamp(H_in, h_min, h_boil_hi + cp * (4500.0lf - t_boil));
  double T = 293.15lf, am = 0.0lf, av = 0.0lf;
  if (H <= h_melt_lo) T = H / cp;
  else if (H <= h_melt_hi) { T = t_melt; am = (q_fus > 1.0e-9lf) ? clamp((H - h_melt_lo) / q_fus, 0.0lf, 1.0lf) : 1.0lf; }
  else if (H <= h_boil_lo) { T = t_melt + (H - h_melt_hi) / cp; am = 1.0lf; }
  else if (H <= h_boil_hi) { T = t_boil; am = 1.0lf; av = (q_vap > 1.0e-9lf) ? clamp((H - h_boil_lo) / q_vap, 0.0lf, 1.0lf) : 1.0lf; }
  else { T = t_boil + (H - h_boil_hi) / cp; am = 1.0lf; av = 1.0lf; }
  return dvec4(clamp(T, 200.0lf, 4500.0lf), am, av, H);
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
  double m_na = double(sp_old.x), m_w = double(sp_old.y), m_oh = double(sp_old.z), m_h2 = double(sp_old.w);
  double cp_old_d = sw_species_cp_f64(m_na, m_w, m_oh, m_h2), q_rxn_d = 0.0lf, q_flare_d = 0.0lf;
  bool reacted = false;
  uint rxn_len = uint(cell_rxn.length());
  if (aid != 0xffffffffu && aid < rxn_len) {
    vec4 rx = cell_rxn[aid];
    double f_Na = double(rx.x), f_H2O = double(rx.y);
    float q_flare_kg = rx.z;
    if (f_Na > 0.0lf || f_H2O > 0.0lf) {
      reacted = true;
      double d_na = m_na * f_Na, d_w = m_w * f_H2O;
      m_na = max(0.0lf, m_na - d_na); m_w = max(0.0lf, m_w - d_w);
      double d_tot = d_na + d_w, d_h2 = d_tot * SW_R_H2_D, d_naoh = d_tot - d_h2;
      m_oh += d_naoh; m_h2 += d_h2;
      sp = vec4(float(m_na), float(m_w), float(m_oh), float(m_h2));
      double dxi_p = d_tot / SW_M_RXN_D;
      q_rxn_d = dxi_p * double(sw.u3.y); q_rxn_W = float(q_rxn_d / max(double(dt), 1.0e-6lf));
      meta.y = float(double(meta.y) + dxi_p);
    }
    if (q_flare_kg > 0.0 && m_h2 > 0.0lf) {
      double fl_rem = max(0.0lf, m_h2 * 1.2e8lf - double(meta.w));
      if (fl_rem > 0.0lf) {
        q_flare_d = min(m_h2 * double(q_flare_kg), fl_rem);
        meta.w = float(double(meta.w) + q_flare_d);
        q_rxn_W += float(q_flare_d / max(double(dt), 1.0e-6lf));
      }
    }
  }
  double cp_new_d = sw_species_cp_f64(m_na, m_w, m_oh, m_h2);
  double H_cur_d = (!reacted && ph.z > 0.0) ? double(ph.z)
    : (cp_new_d * double(T_old) + double(am_old) * m_na * double(sw.u5.y) + double(av_old) * m_w * double(sw.u5.w));
  if ((flags & 2u) != 0u) H_cur_d += cp_old_d * double(dt_grid);
  H_cur_d += q_rxn_d + q_flare_d;
  dvec4 th64 = sw_invert_enthalpy_f64(H_cur_d, m_na, m_w, m_oh, m_h2, double(sw.u5.x), double(sw.u5.y), double(sw.u5.z), double(sw.u5.w));
  T_new = float(th64.x); am_new = float(th64.y); av_new = float(th64.z); H_new = float(th64.w);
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
#extension GL_ARB_gpu_shader_fp64 : require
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
const double SW_M_NA_D   = 0.02298977lf;
const double SW_M_H2O_D  = 0.01801528lf;
const double SW_M_NAOH_D = 0.03999711lf;
const double SW_M_H2_D   = 0.00201588lf;
const double SW_M_RXN_D  = 2.0lf * SW_M_NA_D + 2.0lf * SW_M_H2O_D;
const double SW_R_H2_D   = SW_M_H2_D / (2.0lf * SW_M_NAOH_D + SW_M_H2_D);
double sw_species_cp_f64(double na, double w, double oh, double h2) {
  return max(1.0e-6lf, na * 1230.0lf + w * 4184.0lf + oh * 1490.0lf + h2 * 14304.0lf);
}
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

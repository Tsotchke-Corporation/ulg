// === MODULE: vulkan_mpm_aos_to_soa ===
#version 450
#extension GL_ARB_gpu_shader_fp64 : enable
layout(std140, set = 0, binding = 0) uniform MpmParams {
  uvec4 grid_dims; uvec4 counts;
  vec4 origin_dt; vec4 spacing_g; vec4 scale_fric;
  vec4 fsi0; vec4 fsi1; vec4 heat0; vec4 heat1;
  uvec4 spawn_cfg; vec4 obs0; uvec4 melt_cfg; vec4 interact0; vec4 interact1;
} mp;
layout(local_size_x = 64, local_size_y = 1, local_size_z = 1) in;
struct UnifiedMpmParticleAoS { vec4 pos_m, vel_v0, f0_j, f1_ep, f2_r, c0_mf, c1_dm, c2_t; };
layout(std430, set = 0, binding = 1) readonly buffer AosInBuf { UnifiedMpmParticleAoS aos_in[]; };
layout(std430, set = 0, binding = 2) writeonly buffer SoaOutBuf { vec4 p_soa[]; };
void main() {
  uint pi = gl_GlobalInvocationID.x, cap = mp.counts.x;
  if (pi >= cap) return;
  UnifiedMpmParticleAoS p = aos_in[pi];
  float rep_w = max(1.0, mp.interact0.x);
  p_soa[pi] = p.pos_m;
  p_soa[cap + pi] = p.vel_v0;
  p_soa[2u * cap + pi] = vec4(p.c0_mf.w, p.c1_dm.w, p.f1_ep.w, p.c2_t.w);
  p_soa[3u * cap + pi] = p.f0_j;
  p_soa[4u * cap + pi] = vec4(p.f1_ep.xyz, p.f2_r.w);
  p_soa[5u * cap + pi] = vec4(p.f2_r.xyz, rep_w);
  p_soa[6u * cap + pi] = vec4(p.c0_mf.xyz, 0.0);
  p_soa[7u * cap + pi] = vec4(p.c1_dm.xyz, 0.0);
  p_soa[8u * cap + pi] = vec4(p.c2_t.xyz, 0.0);
}

// === MODULE: vulkan_mpm_soa_to_aos ===
#version 450
#extension GL_ARB_gpu_shader_fp64 : enable
layout(std140, set = 0, binding = 0) uniform MpmParams {
  uvec4 grid_dims; uvec4 counts;
  vec4 origin_dt; vec4 spacing_g; vec4 scale_fric;
  vec4 fsi0; vec4 fsi1; vec4 heat0; vec4 heat1;
  uvec4 spawn_cfg; vec4 obs0; uvec4 melt_cfg; vec4 interact0; vec4 interact1;
} mp;
layout(local_size_x = 64, local_size_y = 1, local_size_z = 1) in;
struct UnifiedMpmParticleAoS { vec4 pos_m, vel_v0, f0_j, f1_ep, f2_r, c0_mf, c1_dm, c2_t; };
layout(std430, set = 0, binding = 1) readonly buffer SoaInBuf { vec4 p_soa[]; };
layout(std430, set = 0, binding = 2) writeonly buffer AosOutBuf { UnifiedMpmParticleAoS aos_out[]; };
void main() {
  uint pi = gl_GlobalInvocationID.x, cap = mp.counts.x;
  if (pi >= cap) return;
  vec4 pos_m = p_soa[pi], vel_v0 = p_soa[cap + pi], sth = p_soa[2u * cap + pi];
  vec4 f0_j = p_soa[3u * cap + pi], f1_r = p_soa[4u * cap + pi], f2_p = p_soa[5u * cap + pi];
  vec4 c0 = p_soa[6u * cap + pi], c1 = p_soa[7u * cap + pi], c2 = p_soa[8u * cap + pi];
  aos_out[pi] = UnifiedMpmParticleAoS(
    pos_m, vel_v0, f0_j,
    vec4(f1_r.xyz, sth.z), vec4(f2_p.xyz, f1_r.w),
    vec4(c0.xyz, sth.x), vec4(c1.xyz, sth.y), vec4(c2.xyz, sth.w)
  );
}

// === MODULE: vulkan_mpm_bin_clear ===
#version 450
#extension GL_ARB_gpu_shader_fp64 : enable
layout(std140, set = 0, binding = 0) uniform MpmParams {
  uvec4 grid_dims; uvec4 counts;
  vec4 origin_dt; vec4 spacing_g; vec4 scale_fric;
  vec4 fsi0; vec4 fsi1; vec4 heat0; vec4 heat1;
  uvec4 spawn_cfg; vec4 obs0; uvec4 melt_cfg; vec4 interact0; vec4 interact1;
} mp;
layout(local_size_x = 64, local_size_y = 1, local_size_z = 1) in;
layout(std430, set = 0, binding = 1) writeonly buffer CountBuf { uint cell_counts[]; };
layout(std430, set = 0, binding = 2) writeonly buffer PidxBuf { uint sorted_pidx[]; };
layout(std430, set = 0, binding = 3) writeonly buffer MetaBuf { uint active_meta[]; };
layout(std430, set = 0, binding = 4) writeonly buffer AidBuf { uint cell_active_id[]; };
void main() {
  uint i = gl_GlobalInvocationID.x;
  if (i == 0u) {
    active_meta[0u] = 0u;
    active_meta[1u] = 1u;
    active_meta[2u] = 1u;
  }
  if (i < mp.grid_dims.w) {
    cell_counts[i] = 0u;
    cell_active_id[i] = 0xffffffffu;
  }
  if (i < mp.counts.x) {
    sorted_pidx[i] = 0xffffffffu;
  }
}

// === MODULE: vulkan_mpm_bin_count ===
#version 450
#extension GL_ARB_gpu_shader_fp64 : enable
layout(std140, set = 0, binding = 0) uniform MpmParams {
  uvec4 grid_dims; uvec4 counts;
  vec4 origin_dt; vec4 spacing_g; vec4 scale_fric;
  vec4 fsi0; vec4 fsi1; vec4 heat0; vec4 heat1;
  uvec4 spawn_cfg; vec4 obs0; uvec4 melt_cfg; vec4 interact0; vec4 interact1;
} mp;
layout(local_size_x = 64, local_size_y = 1, local_size_z = 1) in;
layout(std430, set = 0, binding = 1) readonly buffer SoaBuf { vec4 p_soa[]; };
layout(std430, set = 0, binding = 2) buffer CountBuf { uint cell_counts[]; };
layout(std430, set = 0, binding = 3) buffer MetaBuf { uint active_meta[]; };
layout(std430, set = 0, binding = 4) writeonly buffer ActiveBuf { uint active_cids[]; };
layout(std430, set = 0, binding = 5) writeonly buffer AidBuf { uint cell_active_id[]; };
void main() {
  uint pi = gl_GlobalInvocationID.x;
  if (pi >= mp.counts.x) return;
  vec4 pm = p_soa[pi];
  if (pm.w <= 0.0) return;
  uint nx = mp.grid_dims.x, ny = mp.grid_dims.y, nz = mp.grid_dims.z;
  vec3 gp = clamp((pm.xyz - mp.origin_dt.xyz) / mp.spacing_g.xyz, vec3(1.1), vec3(nx, ny, nz) - vec3(2.1));
  uvec3 b = uvec3(clamp(ivec3(floor(gp - vec3(0.5))), ivec3(0), ivec3(nx, ny, nz) - ivec3(3)));
  uint cid = (b.z * ny + b.y) * nx + b.x;
  uint prev = atomicAdd(cell_counts[cid], 1u);
  if (prev == 0u) {
    uint aid = atomicAdd(active_meta[0u], 1u);
    if (aid < uint(active_cids.length())) {
      active_cids[aid] = cid;
      cell_active_id[cid] = aid;
    }
  }
}

// === MODULE: vulkan_mpm_scan_blocks ===
#version 450
#extension GL_ARB_gpu_shader_fp64 : enable
layout(std140, set = 0, binding = 0) uniform MpmParams {
  uvec4 grid_dims; uvec4 counts;
  vec4 origin_dt; vec4 spacing_g; vec4 scale_fric;
  vec4 fsi0; vec4 fsi1; vec4 heat0; vec4 heat1;
  uvec4 spawn_cfg; vec4 obs0; uvec4 melt_cfg; vec4 interact0; vec4 interact1;
} mp;
layout(local_size_x = 256, local_size_y = 1, local_size_z = 1) in;
layout(std430, set = 0, binding = 1) readonly buffer CountBuf { uint cell_counts[]; };
layout(std430, set = 0, binding = 2) writeonly buffer OffsetBuf { uint cell_offsets[]; };
layout(std430, set = 0, binding = 3) writeonly buffer SumBuf { uint block_sums[]; };
shared uint scan_sh[528];
uint pad_idx(uint i) { return i + (i >> 5u); }
void main() {
  uint tid = gl_LocalInvocationID.x, base = gl_WorkGroupID.x * 512u, n = mp.grid_dims.w;
  uint i0 = base + tid, i1 = base + tid + 256u;
  scan_sh[pad_idx(tid)] = (i0 < n) ? cell_counts[i0] : 0u;
  scan_sh[pad_idx(tid + 256u)] = (i1 < n) ? cell_counts[i1] : 0u;
  uint off = 1u;
  for (uint d = 256u; d > 0u; d >>= 1u) {
    memoryBarrierShared(); barrier();
    if (tid < d) {
      uint ai = pad_idx(off * (2u * tid + 1u) - 1u);
      uint bi = pad_idx(off * (2u * tid + 2u) - 1u);
      scan_sh[bi] += scan_sh[ai];
    }
    off <<= 1u;
  }
  if (tid == 0u) {
    block_sums[gl_WorkGroupID.x] = scan_sh[pad_idx(511u)];
    scan_sh[pad_idx(511u)] = 0u;
  }
  for (uint d = 1u; d < 512u; d <<= 1u) {
    off >>= 1u;
    memoryBarrierShared(); barrier();
    if (tid < d) {
      uint ai = pad_idx(off * (2u * tid + 1u) - 1u);
      uint bi = pad_idx(off * (2u * tid + 2u) - 1u);
      uint t = scan_sh[ai]; scan_sh[ai] = scan_sh[bi]; scan_sh[bi] += t;
    }
  }
  memoryBarrierShared(); barrier();
  if (i0 < n) cell_offsets[i0] = scan_sh[pad_idx(tid)];
  if (i1 < n) cell_offsets[i1] = scan_sh[pad_idx(tid + 256u)];
}

// === MODULE: vulkan_mpm_scan_block_sums ===
#version 450
#extension GL_ARB_gpu_shader_fp64 : enable
layout(std140, set = 0, binding = 0) uniform MpmParams {
  uvec4 grid_dims; uvec4 counts;
  vec4 origin_dt; vec4 spacing_g; vec4 scale_fric;
  vec4 fsi0; vec4 fsi1; vec4 heat0; vec4 heat1;
  uvec4 spawn_cfg; vec4 obs0; uvec4 melt_cfg; vec4 interact0; vec4 interact1;
} mp;
layout(local_size_x = 256, local_size_y = 1, local_size_z = 1) in;
layout(std430, set = 0, binding = 1) buffer SumBuf { uint block_sums[]; };
shared uint scan_sh[528];
uint pad_idx(uint i) { return i + (i >> 5u); }
void main() {
  uint tid = gl_LocalInvocationID.x, nb = (mp.grid_dims.w + 511u) / 512u;
  scan_sh[pad_idx(tid)] = (tid < nb) ? block_sums[tid] : 0u;
  scan_sh[pad_idx(tid + 256u)] = ((tid + 256u) < nb) ? block_sums[tid + 256u] : 0u;
  uint off = 1u;
  for (uint d = 256u; d > 0u; d >>= 1u) {
    memoryBarrierShared(); barrier();
    if (tid < d) {
      uint ai = pad_idx(off * (2u * tid + 1u) - 1u);
      uint bi = pad_idx(off * (2u * tid + 2u) - 1u);
      scan_sh[bi] += scan_sh[ai];
    }
    off <<= 1u;
  }
  if (tid == 0u) scan_sh[pad_idx(511u)] = 0u;
  for (uint d = 1u; d < 512u; d <<= 1u) {
    off >>= 1u;
    memoryBarrierShared(); barrier();
    if (tid < d) {
      uint ai = pad_idx(off * (2u * tid + 1u) - 1u);
      uint bi = pad_idx(off * (2u * tid + 2u) - 1u);
      uint t = scan_sh[ai]; scan_sh[ai] = scan_sh[bi]; scan_sh[bi] += t;
    }
  }
  memoryBarrierShared(); barrier();
  if (tid < nb) block_sums[tid] = scan_sh[pad_idx(tid)];
  if ((tid + 256u) < nb) block_sums[tid + 256u] = scan_sh[pad_idx(tid + 256u)];
}

// === MODULE: vulkan_mpm_scan_add_offsets ===
#version 450
#extension GL_ARB_gpu_shader_fp64 : enable
layout(std140, set = 0, binding = 0) uniform MpmParams {
  uvec4 grid_dims; uvec4 counts;
  vec4 origin_dt; vec4 spacing_g; vec4 scale_fric;
  vec4 fsi0; vec4 fsi1; vec4 heat0; vec4 heat1;
  uvec4 spawn_cfg; vec4 obs0; uvec4 melt_cfg; vec4 interact0; vec4 interact1;
} mp;
layout(local_size_x = 256, local_size_y = 1, local_size_z = 1) in;
layout(std430, set = 0, binding = 1) readonly buffer CountBuf { uint cell_counts[]; };
layout(std430, set = 0, binding = 2) readonly buffer SumBuf { uint block_sums[]; };
layout(std430, set = 0, binding = 3) buffer OffsetBuf { uint cell_offsets[]; };
layout(std430, set = 0, binding = 4) writeonly buffer CursorBuf { uint cell_cursors[]; };
layout(std430, set = 0, binding = 5) writeonly buffer SpanBuf { uvec2 cell_span[]; };
void main() {
  uint tid = gl_LocalInvocationID.x, base = gl_WorkGroupID.x * 512u, n = mp.grid_dims.w;
  uint add = block_sums[gl_WorkGroupID.x];
  uint i0 = base + tid, i1 = base + tid + 256u;
  if (i0 < n) { uint v = cell_offsets[i0] + add; cell_offsets[i0] = v; cell_cursors[i0] = v; cell_span[i0] = uvec2(v, cell_counts[i0]); }
  if (i1 < n) { uint v = cell_offsets[i1] + add; cell_offsets[i1] = v; cell_cursors[i1] = v; cell_span[i1] = uvec2(v, cell_counts[i1]); }
}

// === MODULE: vulkan_mpm_bin_scatter_idx ===
#version 450
#extension GL_ARB_gpu_shader_fp64 : enable
layout(std140, set = 0, binding = 0) uniform MpmParams {
  uvec4 grid_dims; uvec4 counts;
  vec4 origin_dt; vec4 spacing_g; vec4 scale_fric;
  vec4 fsi0; vec4 fsi1; vec4 heat0; vec4 heat1;
  uvec4 spawn_cfg; vec4 obs0; uvec4 melt_cfg; vec4 interact0; vec4 interact1;
} mp;
layout(local_size_x = 64, local_size_y = 1, local_size_z = 1) in;
layout(std430, set = 0, binding = 1) readonly buffer SoaBuf { vec4 p_soa[]; };
layout(std430, set = 0, binding = 2) buffer CursorBuf { uint cell_cursors[]; };
layout(std430, set = 0, binding = 3) writeonly buffer PidxBuf { uint sorted_pidx[]; };
void main() {
  uint pi = gl_GlobalInvocationID.x;
  if (pi >= mp.counts.x) return;
  vec4 pm = p_soa[pi];
  if (pm.w <= 0.0) return;
  uint nx = mp.grid_dims.x, ny = mp.grid_dims.y, nz = mp.grid_dims.z;
  vec3 gp = clamp((pm.xyz - mp.origin_dt.xyz) / mp.spacing_g.xyz, vec3(1.1), vec3(nx, ny, nz) - vec3(2.1));
  uvec3 b = uvec3(clamp(ivec3(floor(gp - vec3(0.5))), ivec3(0), ivec3(nx, ny, nz) - ivec3(3)));
  uint cid = (b.z * ny + b.y) * nx + b.x;
  uint slot = atomicAdd(cell_cursors[cid], 1u);
  if (slot < mp.counts.x) sorted_pidx[slot] = pi;
}

// === MODULE: vulkan_mpm_cell_sort_idx ===
#version 450
#extension GL_ARB_gpu_shader_fp64 : enable
layout(std140, set = 0, binding = 0) uniform MpmParams {
  uvec4 grid_dims; uvec4 counts;
  vec4 origin_dt; vec4 spacing_g; vec4 scale_fric;
  vec4 fsi0; vec4 fsi1; vec4 heat0; vec4 heat1;
  uvec4 spawn_cfg; vec4 obs0; uvec4 melt_cfg; vec4 interact0; vec4 interact1;
} mp;
layout(local_size_x = 64, local_size_y = 1, local_size_z = 1) in;
layout(std430, set = 0, binding = 1) readonly buffer MetaBuf { uint active_meta[]; };
layout(std430, set = 0, binding = 2) readonly buffer ActiveBuf { uint active_cids[]; };
layout(std430, set = 0, binding = 3) readonly buffer SpanBuf { uvec2 cell_span[]; };
layout(std430, set = 0, binding = 4) buffer PidxBuf { uint sorted_pidx[]; };
void main() {
  uint aid = gl_GlobalInvocationID.x;
  if (aid >= active_meta[0u]) return;
  uint cid = active_cids[aid];
  uvec2 sp = cell_span[cid];
  uint start = sp.x, cnt = sp.y;
  if (cnt <= 1u || start > mp.counts.x || cnt > mp.counts.x - start) return;
  uint gap = 1u;
  while (gap < cnt / 3u) gap = gap * 3u + 1u;
  while (gap >= 1u) {
    for (uint i = gap; i < cnt; ++i) {
      uint key = sorted_pidx[start + i];
      uint j = i;
      while (j >= gap && sorted_pidx[start + j - gap] > key) {
        sorted_pidx[start + j] = sorted_pidx[start + j - gap];
        j -= gap;
      }
      sorted_pidx[start + j] = key;
    }
    gap /= 3u;
  }
}

// === MODULE: vulkan_mpm_cell_reduce_p2g ===
#version 450
#extension GL_ARB_gpu_shader_fp64 : enable
layout(std140, set = 0, binding = 0) uniform MpmParams {
  uvec4 grid_dims; uvec4 counts;
  vec4 origin_dt; vec4 spacing_g; vec4 scale_fric;
  vec4 fsi0; vec4 fsi1; vec4 heat0; vec4 heat1;
  uvec4 spawn_cfg; vec4 obs0; uvec4 melt_cfg; vec4 interact0; vec4 interact1;
} mp;
struct UnifiedMatRow { vec4 mech, thermo, phase, em, nuc, nuc2, pbr0, pbr1; };
struct UnifiedMpmMeta { uint mat_id, body_id, flags, source_elem_idx; };
vec3 bspline_w(float f) { float a = 1.5 - f; float b = f - 1.0; float c = f - 0.5; return vec3(0.5*a*a, 0.75-b*b, 0.5*c*c); }
float mat3_det(mat3 m) { return dot(m[0], cross(m[1], m[2])); }
double ulg_exp_f64(double x) {
  double xc = clamp(x, -700.0lf, 700.0lf);
  double kf = floor(xc * 1.4426950408889634lf + 0.5lf);
  double r = (xc - kf * 0.6931471805599453lf) - kf * 2.3190468138462996e-17lf;
  double p = 1.0lf + r * (1.0lf + r * (0.5lf + r * (0.16666666666666666lf +
             r * (0.041666666666666664lf + r * (0.008333333333333333lf +
             r * (0.001388888888888889lf + r * (0.0001984126984126984lf +
             r * (2.48015873015873e-5lf + r * (2.7557319223985893e-6lf +
             r * (2.755731922398589e-7lf + r * 2.505210838544172e-8lf))))))))));
  int ki = int(kf);
  double sc = packDouble2x32(uvec2(0u, uint(clamp(ki + 1023, 1, 2046)) << 20u));
  return p * sc;
}
double ulg_log_f64(double x) {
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
double ulg_pow_f64(double x, double y) {
  if (y == 0.0lf) return 1.0lf;
  if (y == trunc(y) && abs(y) <= 64.0lf) {
    int n = int(abs(y)); double b = (y < 0.0lf) ? (1.0lf / x) : x; double r = 1.0lf;
    for (int i = 0; i < 7; ++i) { if ((n & 1) != 0) r *= b; n >>= 1; if (n == 0) break; b *= b; }
    return r;
  }
  return ulg_exp_f64(y * ulg_log_f64(x));
}
double ulg_sin_f64(double x) {
  double k = floor(x * 0.15915494309189535lf + 0.5lf);
  double r = x - k * 6.283185307179586lf; double r2 = r * r;
  return r * (1.0lf - r2 * (0.16666666666666666lf - r2 * (0.008333333333333333lf -
         r2 * (0.0001984126984126984lf - r2 * (2.7557319223985893e-6lf - r2 * 2.505210838544172e-8lf)))));
}
double ulg_cos_f64(double x) {
  double k = floor(x * 0.15915494309189535lf + 0.5lf);
  double r = x - k * 6.283185307179586lf; double r2 = r * r;
  return 1.0lf - r2 * (0.5lf - r2 * (0.041666666666666664lf -
         r2 * (0.001388888888888889lf - r2 * (2.48015873015873e-5lf - r2 * 2.755731922398589e-7lf))));
}
double eshkol_iso_pressure(double J, double k_vol) { return (k_vol * ((J - 1.0lf) * J)); }
double eshkol_tait_pressure(double j_val, double stiffnessPa, double gamma) { return (stiffnessPa * (ulg_pow_f64((1.0lf / j_val), gamma) - 1.0lf)); }
float eshkol_stefan_melt_fraction(float h_spec, float h_sol, float dh_fus) { return min(1.0, max(0.0, ((h_spec - h_sol) / dh_fus))); }
float eshkol_fourier_cond_alpha(float k_th, float rho0, float cp_mat, float dt, float dx_min) { return min(0.2, max(0.0, (2.0 * (((k_th / (rho0 * cp_mat)) * dt) / (dx_min * dx_min))))); }
float eshkol_rep_mass_scale(float mass_phys, float rep_count) { return (mass_phys * max(1.0, rep_count)); }
layout(local_size_x = 32, local_size_y = 1, local_size_z = 1) in;
layout(std430, set = 0, binding = 1) readonly buffer MatBuf { UnifiedMatRow materials[]; };
layout(std430, set = 0, binding = 2) readonly buffer MetaBuf { UnifiedMpmMeta mpm_meta[]; };
layout(std430, set = 0, binding = 3) readonly buffer ActiveBuf { uint active_cids[]; };
layout(std430, set = 0, binding = 4) readonly buffer SpanBuf { uvec2 cell_span[]; };
layout(std430, set = 0, binding = 5) readonly buffer PidxBuf { uint sorted_pidx[]; };
layout(std430, set = 0, binding = 6) readonly buffer SoaBuf { vec4 p_soa[]; };
struct Corner { double px; double py; double pz; double m; float t_num; float t_den; float p2; float p3; };
layout(std430, set = 0, binding = 7) writeonly buffer CornerBuf { Corner cell_corners[]; };
shared uvec3 sh_info;
shared vec4 sh_fpos_m[32], sh_v_dt[32], sh_a0_mcp[32], sh_a1_pin[32], sh_a2_pad[32];
void main() {
  uint aid = gl_WorkGroupID.x, tid = gl_LocalInvocationID.x;
  if (tid == 0u) { uint cid0 = active_cids[aid]; uvec2 sp0 = cell_span[cid0]; sh_info = uvec3(cid0, sp0.x, sp0.y); }
  memoryBarrierShared(); barrier();
  uint cid = sh_info.x, start = sh_info.y, cnt = sh_info.z; if (cnt == 0u) return;
  uint nx = mp.grid_dims.x, ny = mp.grid_dims.y, nz = mp.grid_dims.z, cap = mp.counts.x;
  uint bx = cid % nx, by = (cid / nx) % ny, bz = cid / (nx * ny);
  float dx = mp.spacing_g.x, dy = mp.spacing_g.y, dz = mp.spacing_g.z, dx_min = min(dx, min(dy, dz)), dt = mp.origin_dt.w;
  uint n_mats = max(1u, uint(materials.length()));
  int a_off = int(tid % 3u), b_off = int((tid / 3u) % 3u), c_off = int(tid / 9u);
  double px_acc = 0.0lf, py_acc = 0.0lf, pz_acc = 0.0lf, m_acc = 0.0lf;
  float eth_acc = 0.0, mcp_acc = 0.0, pinned_any = 0.0;
  for (uint base = 0u; base < cnt; base += 32u) {
    uint chunk = min(32u, cnt - base);
    if (tid < chunk) {
      uint si = start + base + tid; uint pi = (si < cap) ? sorted_pidx[si] : cap;
      if (pi < cap && p_soa[pi].w > 0.0) {
        vec4 pos_m = p_soa[pi], vel_v0 = p_soa[cap+pi], sth = p_soa[2u*cap+pi], f2_rep = p_soa[5u*cap+pi];
        float mass_raw = pos_m.w, rep_w = max(f2_rep.w, max(1.0, mp.interact0.x));
        float mass = eshkol_rep_mass_scale(mass_raw, rep_w), vol0 = max(1.0e-9, vel_v0.w) * (mass / mass_raw);
        UnifiedMpmMeta mt = mpm_meta[pi]; UnifiedMatRow mat = materials[min(mt.mat_id, n_mats - 1u)];
        float rho0 = max(100.0, mat.mech.x), k_mat = max(1.0e8, mat.mech.y), g_mat = max(0.0, mat.mech.z);
        float cp_mat = max(120.0, mat.thermo.z), k_th = max(0.1, mat.thermo.w);
        float cfl_r = dx_min / max(1.0e-5, dt), ss = min(1.0, (0.14*rho0*cfl_r*cfl_r) / max(1.0e5, k_mat + 1.3333333*g_mat));
        float k_num = k_mat * ss, g_num = g_mat * ss, melt_f = clamp(sth.x, 0.0, 1.0), dmg = clamp(sth.y, 0.0, 1.0);
        mat3 F = mat3(p_soa[3u*cap+pi].xyz, p_soa[4u*cap+pi].xyz, f2_rep.xyz);
        mat3 C = mat3(p_soa[6u*cap+pi].xyz, p_soa[7u*cap+pi].xyz, p_soa[8u*cap+pi].xyz);
        float det_f = mat3_det(F); float J = (det_f > 0.05) ? clamp(det_f, 0.35, 3.0) : 0.35;
        float intact_tens = (1.0 - melt_f) * (1.0 - dmg) * (1.0 - dmg);
        float k_vol = (J < 1.0) ? (k_num * mix(1.0, 0.45, melt_f)) : (k_num * intact_tens);
        double p_solid_d = eshkol_iso_pressure(double(J), double(k_vol));
        double p_liq_d = -eshkol_tait_pressure(double(clamp(J, 0.5, 2.0)), double(k_num) * 0.08lf, 7.0lf);
        float p_iso = float(mix(p_solid_d, p_liq_d, double(smoothstep(0.45, 0.85, melt_f))));
        float g_eff = g_num * intact_tens; mat3 B = F * transpose(F); float jm = pow(J, -2.0/3.0);
        float id = (B[0].x + B[1].y + B[2].z) * jm * (1.0/3.0); float mv = melt_f * min(k_num * dt * 0.25, 2.5e3);
        vec3 tau0 = vec3(p_iso + g_eff*(B[0].x*jm - id) + mv*2.0*C[0].x, g_eff*B[0].y*jm + mv*(C[0].y+C[1].x), g_eff*B[0].z*jm + mv*(C[0].z+C[2].x));
        vec3 tau1 = vec3(g_eff*B[1].x*jm + mv*(C[1].x+C[0].y), p_iso + g_eff*(B[1].y*jm - id) + mv*2.0*C[1].y, g_eff*B[1].z*jm + mv*(C[1].z+C[2].y));
        vec3 tau2 = vec3(g_eff*B[2].x*jm + mv*(C[2].x+C[0].z), g_eff*B[2].y*jm + mv*(C[2].y+C[1].z), p_iso + g_eff*(B[2].z*jm - id) + mv*2.0*C[2].z);
        vec3 A0 = mass*C[0] + tau0*(-(dt*vol0)*(4.0/(dx*dx)));
        vec3 A1 = mass*C[1] + tau1*(-(dt*vol0)*(4.0/(dy*dy)));
        vec3 A2 = mass*C[2] + tau2*(-(dt*vol0)*(4.0/(dz*dz)));
        vec3 gp = clamp((pos_m.xyz - mp.origin_dt.xyz) / vec3(dx,dy,dz), vec3(1.1), vec3(nx,ny,nz) - vec3(2.1));
        float cf = eshkol_fourier_cond_alpha(k_th, rho0, cp_mat, dt, dx_min);
        sh_fpos_m[tid] = vec4(gp - vec3(bx,by,bz), mass);
        sh_v_dt[tid] = vec4(vel_v0.xyz, clamp(sth.w - 300.0, -299.0, 9500.0));
        sh_a0_mcp[tid] = vec4(A0, mass * cp_mat * cf);
        sh_a1_pin[tid] = vec4(A1, (((mt.flags & 1u) != 0u) && (melt_f < 0.55)) ? 1.0 : 0.0);
        sh_a2_pad[tid] = vec4(A2, 0.0);
      } else { sh_fpos_m[tid] = vec4(0.0); }
    }
    memoryBarrierShared(); barrier();
    if (tid < 27u) {
      for (uint k = 0u; k < chunk; ++k) {
        vec4 fm = sh_fpos_m[k]; if (fm.w <= 0.0) continue;
        vec3 wx = bspline_w(fm.x), wy = bspline_w(fm.y), wz = bspline_w(fm.z);
        float w = wx[a_off] * wy[b_off] * wz[c_off]; if (w <= 0.0) continue;
        vec4 vd = sh_v_dt[k], a0m = sh_a0_mcp[k], a1p = sh_a1_pin[k], a2 = sh_a2_pad[k];
        vec3 dpos = (vec3(a_off, b_off, c_off) - fm.xyz) * vec3(dx, dy, dz);
        vec3 aff = fm.w * vd.xyz + a0m.xyz * dpos.x + a1p.xyz * dpos.y + a2.xyz * dpos.z;
        double wd = double(w);
        px_acc += wd * double(aff.x); py_acc += wd * double(aff.y); pz_acc += wd * double(aff.z); m_acc += wd * double(fm.w);
        if (a0m.w > 0.0) { float wm = w * a0m.w; eth_acc += wm * vd.w; mcp_acc += wm; }
        if (tid == 13u && a1p.w > 0.5) pinned_any = 1.0;
      }
    }
    memoryBarrierShared(); barrier();
  }
  if (tid < 27u) { cell_corners[aid * 27u + tid] = Corner(px_acc, py_acc, pz_acc, m_acc, eth_acc, mcp_acc, pinned_any, 0.0); }
}

// === MODULE: vulkan_mpm_node_collect_update ===
#version 450
#extension GL_ARB_gpu_shader_fp64 : enable
layout(std140, set = 0, binding = 0) uniform MpmParams {
  uvec4 grid_dims; uvec4 counts;
  vec4 origin_dt; vec4 spacing_g; vec4 scale_fric;
  vec4 fsi0; vec4 fsi1; vec4 heat0; vec4 heat1;
  uvec4 spawn_cfg; vec4 obs0; uvec4 melt_cfg; vec4 interact0; vec4 interact1;
} mp;
layout(local_size_x = 4, local_size_y = 4, local_size_z = 4) in;
layout(std430, set = 0, binding = 1) readonly buffer AidBuf { uint cell_active_id[]; };
struct Corner { double px; double py; double pz; double m; float t_num; float t_den; float p2; float p3; };
layout(std430, set = 0, binding = 2) readonly buffer CornerBuf { Corner cell_corners[]; };
layout(std430, set = 0, binding = 3) writeonly buffer GridBuf { vec4 grid_out[]; };
void main() {
  uvec3 gid = gl_GlobalInvocationID; uint nx = mp.grid_dims.x, ny = mp.grid_dims.y, nz = mp.grid_dims.z;
  if (gid.x >= nx || gid.y >= ny || gid.z >= nz) return;
  uint n_idx = (gid.z * ny + gid.y) * nx + gid.x, n_total = mp.grid_dims.w;
  float dx = mp.spacing_g.x, dy = mp.spacing_g.y, dz = mp.spacing_g.z;
  double px_acc = 0.0lf, py_acc = 0.0lf, pz_acc = 0.0lf, m_acc = 0.0lf;
  float eth_acc = 0.0, mcp_acc = 0.0; bool is_pinned = false;
  ivec3 b0 = max(ivec3(0), ivec3(gid) - ivec3(2)), b1 = min(ivec3(nx,ny,nz) - ivec3(3), ivec3(gid));
  for (int bz = b0.z; bz <= b1.z; ++bz)
    for (int by = b0.y; by <= b1.y; ++by)
      for (int bx = b0.x; bx <= b1.x; ++bx) {
        uint aid = cell_active_id[(uint(bz)*ny + uint(by))*nx + uint(bx)];
        if (aid == 0xffffffffu) continue;
        uint corner = (uint(int(gid.z)-bz)*3u + uint(int(gid.y)-by))*3u + uint(int(gid.x)-bx);
        Corner cc = cell_corners[aid * 27u + corner];
        px_acc += cc.px; py_acc += cc.py; pz_acc += cc.pz; m_acc += cc.m;
        eth_acc += cc.t_num; mcp_acc += cc.t_den; if (cc.p2 > 0.5) is_pinned = true;
      }
  float m = float(m_acc);
  if (!(m > 1.0e-12)) { grid_out[n_idx] = vec4(0.0); grid_out[n_total+n_idx] = vec4(mp.fsi1.w,0.0,0.0,0.0); return; }
  vec3 v = vec3(float(px_acc / m_acc), float(py_acc / m_acc), float(pz_acc / m_acc));
  if (!(abs(v.x) < 1.0e6 && abs(v.y) < 1.0e6 && abs(v.z) < 1.0e6)) v = vec3(0.0);
  float t_node = mp.fsi1.w, has_t = 0.0;
  if (mcp_acc > 1.0e-30) { t_node = clamp(300.0 + eth_acc / mcp_acc, 1.9, 10000.0); has_t = 1.0; }
  if (is_pinned) { grid_out[n_idx] = vec4(0.0,0.0,0.0,m); grid_out[n_total+n_idx] = vec4(t_node,has_t,1.0,0.0); return; }
  float dt = mp.origin_dt.w; v.y += mp.spacing_g.w * dt; v *= exp(-max(0.0, mp.scale_fric.w) * dt);
  float y_world = mp.origin_dt.y + float(gid.y)*dy, mu = max(0.0, mp.scale_fric.z);
  if ((gid.y <= 1u || y_world <= mp.scale_fric.y) && v.y < 0.0) {
    float dvn = -v.y; v.y = 0.0; float vtl = length(v.xz);
    if (vtl > 1.0e-5) { float sc = max(0.0, 1.0 - mu*dvn/vtl); v.xz *= sc; }
  }
  if (gid.y >= ny - 2u && v.y > 0.0) v.y = 0.0;
  if (gid.x <= 1u && v.x < 0.0) v.x = 0.0; if (gid.x >= nx - 2u && v.x > 0.0) v.x = 0.0;
  if (gid.z <= 1u && v.z < 0.0) v.z = 0.0; if (gid.z >= nz - 2u && v.z > 0.0) v.z = 0.0;
  float vcap = min(65.0, 0.45 * min(dx, min(dy, dz)) / max(1.0e-6, dt)), spd = length(v);
  if (spd > vcap) v *= (vcap / spd);
  grid_out[n_idx] = vec4(v, m); grid_out[n_total + n_idx] = vec4(t_node, has_t, 0.0, 0.0);
}

// === MODULE: vulkan_mpm_g2p_svd ===
#version 450
#extension GL_ARB_gpu_shader_fp64 : enable
layout(std140, set = 0, binding = 0) uniform MpmParams {
  uvec4 grid_dims; uvec4 counts;
  vec4 origin_dt; vec4 spacing_g; vec4 scale_fric;
  vec4 fsi0; vec4 fsi1; vec4 heat0; vec4 heat1;
  uvec4 spawn_cfg; vec4 obs0; uvec4 melt_cfg; vec4 interact0; vec4 interact1;
} mp;
struct UnifiedMatRow { vec4 mech, thermo, phase, em, nuc, nuc2, pbr0, pbr1; };
struct UnifiedMpmMeta { uint mat_id, body_id, flags, source_elem_idx; };
vec3 bspline_w(float f) { float a = 1.5 - f; float b = f - 1.0; float c = f - 0.5; return vec3(0.5*a*a, 0.75-b*b, 0.5*c*c); }
float mat3_det(mat3 m) { return dot(m[0], cross(m[1], m[2])); }
double ulg_exp_f64(double x) {
  double xc = clamp(x, -700.0lf, 700.0lf);
  double kf = floor(xc * 1.4426950408889634lf + 0.5lf);
  double r = (xc - kf * 0.6931471805599453lf) - kf * 2.3190468138462996e-17lf;
  double p = 1.0lf + r * (1.0lf + r * (0.5lf + r * (0.16666666666666666lf +
             r * (0.041666666666666664lf + r * (0.008333333333333333lf +
             r * (0.001388888888888889lf + r * (0.0001984126984126984lf +
             r * (2.48015873015873e-5lf + r * (2.7557319223985893e-6lf +
             r * (2.755731922398589e-7lf + r * 2.505210838544172e-8lf))))))))));
  int ki = int(kf);
  double sc = packDouble2x32(uvec2(0u, uint(clamp(ki + 1023, 1, 2046)) << 20u));
  return p * sc;
}
double ulg_log_f64(double x) {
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
double ulg_pow_f64(double x, double y) {
  if (y == 0.0lf) return 1.0lf;
  if (y == trunc(y) && abs(y) <= 64.0lf) {
    int n = int(abs(y)); double b = (y < 0.0lf) ? (1.0lf / x) : x; double r = 1.0lf;
    for (int i = 0; i < 7; ++i) { if ((n & 1) != 0) r *= b; n >>= 1; if (n == 0) break; b *= b; }
    return r;
  }
  return ulg_exp_f64(y * ulg_log_f64(x));
}
double ulg_sin_f64(double x) {
  double k = floor(x * 0.15915494309189535lf + 0.5lf);
  double r = x - k * 6.283185307179586lf; double r2 = r * r;
  return r * (1.0lf - r2 * (0.16666666666666666lf - r2 * (0.008333333333333333lf -
         r2 * (0.0001984126984126984lf - r2 * (2.7557319223985893e-6lf - r2 * 2.505210838544172e-8lf)))));
}
double ulg_cos_f64(double x) {
  double k = floor(x * 0.15915494309189535lf + 0.5lf);
  double r = x - k * 6.283185307179586lf; double r2 = r * r;
  return 1.0lf - r2 * (0.5lf - r2 * (0.041666666666666664lf -
         r2 * (0.001388888888888889lf - r2 * (2.48015873015873e-5lf - r2 * 2.755731922398589e-7lf))));
}
double eshkol_iso_pressure(double J, double k_vol) { return (k_vol * ((J - 1.0lf) * J)); }
double eshkol_tait_pressure(double j_val, double stiffnessPa, double gamma) { return (stiffnessPa * (ulg_pow_f64((1.0lf / j_val), gamma) - 1.0lf)); }
float eshkol_stefan_melt_fraction(float h_spec, float h_sol, float dh_fus) { return min(1.0, max(0.0, ((h_spec - h_sol) / dh_fus))); }
float eshkol_fourier_cond_alpha(float k_th, float rho0, float cp_mat, float dt, float dx_min) { return min(0.2, max(0.0, (2.0 * (((k_th / (rho0 * cp_mat)) * dt) / (dx_min * dx_min))))); }
float eshkol_rep_mass_scale(float mass_phys, float rep_count) { return (mass_phys * max(1.0, rep_count)); }
layout(local_size_x = 64, local_size_y = 1, local_size_z = 1) in;
layout(std430, set = 0, binding = 1) readonly buffer MatBuf { UnifiedMatRow materials[]; };
layout(std430, set = 0, binding = 2) readonly buffer MetaBuf { UnifiedMpmMeta mpm_meta[]; };
layout(std430, set = 0, binding = 3) readonly buffer PidxBuf { uint sorted_pidx[]; };
layout(std430, set = 0, binding = 4) readonly buffer GridBuf { vec4 grid_out[]; };
layout(std430, set = 0, binding = 5) buffer SoaBuf { vec4 p_soa[]; };
mat3 svd3x3_polar_rot(mat3 F) {
  mat3 eye = mat3(1.0);
  float s00=dot(F[0],F[0]), s11=dot(F[1],F[1]), s22=dot(F[2],F[2]);
  float s01=dot(F[0],F[1]), s02=dot(F[0],F[2]), s12=dot(F[1],F[2]), trs=s00+s11+s22;
  if (!(trs > 1.0e-12)) return eye;
  vec3 v0=vec3(1,0,0), v1=vec3(0,1,0), v2=vec3(0,0,1);
  for (int sw = 0; sw < 6; ++sw) {
    if (abs(s01) > 1.0e-7*(s00+s11)) { float tau=(s11-s00)/(2.0*s01); float t=(tau>=0.0)?1.0/(tau+sqrt(1.0+tau*tau)):-1.0/(-tau+sqrt(1.0+tau*tau)); float c=inversesqrt(1.0+t*t), s=t*c; float ns00=c*c*s00-2.0*s*c*s01+s*s*s11, ns11=s*s*s00+2.0*s*c*s01+c*c*s11, ns02=c*s02-s*s12, ns12=s*s02+c*s12; s00=ns00; s11=ns11; s01=0.0; s02=ns02; s12=ns12; vec3 nv0=c*v0-s*v1, nv1=s*v0+c*v1; v0=nv0; v1=nv1; }
    if (abs(s02) > 1.0e-7*(s00+s22)) { float tau=(s22-s00)/(2.0*s02); float t=(tau>=0.0)?1.0/(tau+sqrt(1.0+tau*tau)):-1.0/(-tau+sqrt(1.0+tau*tau)); float c=inversesqrt(1.0+t*t), s=t*c; float ns00=c*c*s00-2.0*s*c*s02+s*s*s22, ns22=s*s*s00+2.0*s*c*s02+c*c*s22, ns01=c*s01-s*s12, ns12=s*s01+c*s12; s00=ns00; s22=ns22; s02=0.0; s01=ns01; s12=ns12; vec3 nv0=c*v0-s*v2, nv2=s*v0+c*v2; v0=nv0; v2=nv2; }
    if (abs(s12) > 1.0e-7*(s11+s22)) { float tau=(s22-s11)/(2.0*s12); float t=(tau>=0.0)?1.0/(tau+sqrt(1.0+tau*tau)):-1.0/(-tau+sqrt(1.0+tau*tau)); float c=inversesqrt(1.0+t*t), s=t*c; float ns11=c*c*s11-2.0*s*c*s12+s*s*s22, ns22=s*s*s11+2.0*s*c*s12+c*c*s22, ns01=c*s01-s*s02, ns02=s*s01+c*s02; s11=ns11; s22=ns22; s12=0.0; s01=ns01; s02=ns02; vec3 nv1=c*v1-s*v2, nv2=s*v1+c*v2; v1=nv1; v2=nv2; }
  }
  mat3 V = mat3(v0, v1, v2); if (mat3_det(V) < 0.0) V[2] = -V[2];
  vec3 b0 = F*V[0], b1 = F*V[1], b2 = F*V[2]; float n0=length(b0), n1=length(b1), n2=length(b2), nref=max(1.0e-6, 1.0e-5*sqrt(trs));
  bool g0=n0>nref, g1=n1>nref, g2=n2>nref; vec3 u0=vec3(1,0,0), u1=vec3(0,1,0), u2=vec3(0,0,1);
  if (g0&&g1&&g2) { u0=b0/n0; vec3 o1=b1-dot(b1,u0)*u0; u1=o1/max(1.0e-8,length(o1)); vec3 o2=b2-dot(b2,u0)*u0-dot(b2,u1)*u1; u2=o2/max(1.0e-8,length(o2)); }
  else if (g0&&g1) { u0=b0/n0; vec3 o1=b1-dot(b1,u0)*u0; u1=o1/max(1.0e-8,length(o1)); u2=cross(u0,u1); }
  else if (g0&&g2) { u0=b0/n0; vec3 o2=b2-dot(b2,u0)*u0; u2=o2/max(1.0e-8,length(o2)); u1=cross(u2,u0); }
  else if (g1&&g2) { u1=b1/n1; vec3 o2=b2-dot(b2,u1)*u1; u2=o2/max(1.0e-8,length(o2)); u0=cross(u1,u2); }
  else if (g0) { u0=b0/n0; vec3 rv=(abs(u0.x)<0.9)?vec3(1,0,0):vec3(0,1,0); u1=normalize(cross(u0,rv)); u2=cross(u0,u1); }
  else if (g1) { u1=b1/n1; vec3 rv=(abs(u1.x)<0.9)?vec3(1,0,0):vec3(0,0,1); u2=normalize(cross(u1,rv)); u0=cross(u1,u2); }
  else if (g2) { u2=b2/n2; vec3 rv=(abs(u2.x)<0.9)?vec3(1,0,0):vec3(0,1,0); u0=normalize(cross(u2,rv)); u1=cross(u2,u0); }
  else return eye;
  mat3 U = mat3(u0, u1, u2);
  if (mat3_det(U) < 0.0) { if (n0<=n1&&n0<=n2) U[0]=-U[0]; else if (n1<=n0&&n1<=n2) U[1]=-U[1]; else U[2]=-U[2]; }
  return U * transpose(V);
}
void main() {
  uint si = gl_GlobalInvocationID.x, cap = mp.counts.x; if (si >= cap) return;
  uint pi = sorted_pidx[si]; if (pi >= cap) return;
  vec4 pos_m = p_soa[pi]; float mass = pos_m.w; if (mass <= 0.0) return;
  vec4 vel_v0 = p_soa[cap+pi], sth = p_soa[2u*cap+pi];
  UnifiedMpmMeta mt = mpm_meta[pi]; UnifiedMatRow mat = materials[min(mt.mat_id, max(1u, uint(materials.length())) - 1u)];
  float rho0=max(100.0,mat.mech.x), k_mat=max(1.0e8,mat.mech.y), g_mat=max(0.0,mat.mech.z), sig_y0=max(1.0e5,mat.mech.w);
  float t_melt=max(250.0,mat.thermo.x), t_boil=max(t_melt+50.0,mat.thermo.y), cp_mat=max(120.0,mat.thermo.z), k_th=max(0.1,mat.thermo.w);
  float dh_fus=max(2.0e4,mat.phase.x), dh_vap=max(0.0,mat.phase.y), dt=mp.origin_dt.w;
  float dx=mp.spacing_g.x, dy=mp.spacing_g.y, dz=mp.spacing_g.z, dx_min=min(dx,min(dy,dz));
  uint nx=mp.grid_dims.x, ny=mp.grid_dims.y, nz=mp.grid_dims.z, n_total=mp.grid_dims.w;
  vec3 gp = clamp((pos_m.xyz - mp.origin_dt.xyz)/vec3(dx,dy,dz), vec3(1.1), vec3(nx,ny,nz)-vec3(2.1));
  ivec3 b = clamp(ivec3(floor(gp - vec3(0.5))), ivec3(0), ivec3(nx,ny,nz)-ivec3(3));
  vec3 f = gp - vec3(b); vec3 wx=bspline_w(f.x), wy=bspline_w(f.y), wz=bspline_w(f.z);
  vec3 inv_ds = vec3(4.0/(dx*dx), 4.0/(dy*dy), 4.0/(dz*dz));
  vec3 v_new=vec3(0.0), c0=vec3(0.0), c1=vec3(0.0), c2=vec3(0.0); float tgs=0.0, tws=0.0;
  for (int a=0; a<3; ++a) for (int bi=0; bi<3; ++bi) for (int c=0; c<3; ++c) {
    float w = wx[a]*wy[bi]*wz[c]; if (w <= 0.0) continue;
    uint ni = (uint(b.z+c)*ny + uint(b.y+bi))*nx + uint(b.x+a);
    vec3 vn = grid_out[ni].xyz; vec4 gth = grid_out[n_total+ni];
    v_new += w * vn; vec3 dd = (vec3(a,bi,c) - f)*vec3(dx,dy,dz)*inv_ds*w;
    c0 += vn*dd.x; c1 += vn*dd.y; c2 += vn*dd.z;
    if (gth.y > 0.5) { tgs += w*gth.x; tws += w; }
  }
  float melt_f=clamp(sth.x,0.0,1.0), dmg=clamp(sth.y,0.0,1.0), eq_pl=max(0.0,sth.z), t_p=max(1.9,sth.w);
  float vap_f = clamp(p_soa[6u*cap+pi].w, 0.0, 1.0);
  float h_sol=cp_mat*t_melt, h_boil=cp_mat*t_boil+dh_fus, h_cur=cp_mat*t_p + melt_f*dh_fus + vap_f*dh_vap;
  if (tws > 1.0e-4) { h_cur = max(cp_mat*1.9, h_cur + cp_mat*((tgs/tws)-t_p)*eshkol_fourier_cond_alpha(k_th,rho0,cp_mat,dt,dx_min)); }
  melt_f = clamp(eshkol_stefan_melt_fraction(h_cur, h_sol, dh_fus), 0.0, 1.0);
  vap_f = (dh_vap > 0.0 && h_cur > h_boil) ? clamp((h_cur - h_boil)/dh_vap, 0.0, 1.0) : 0.0;
  t_p = clamp((h_cur - melt_f*dh_fus - vap_f*dh_vap)/cp_mat, 1.9, 10000.0);
  float rep_w = max(p_soa[5u*cap+pi].w, max(1.0, mp.interact0.x));
  if (((mt.flags & 1u) != 0u) && (melt_f < 0.55)) {
    p_soa[cap+pi]=vec4(0,0,0,vel_v0.w); p_soa[2u*cap+pi]=vec4(melt_f,dmg,eq_pl,t_p);
    p_soa[3u*cap+pi]=vec4(1,0,0,1); p_soa[4u*cap+pi]=vec4(0,1,0,p_soa[4u*cap+pi].w); p_soa[5u*cap+pi]=vec4(0,0,1,rep_w);
    p_soa[6u*cap+pi]=vec4(0,0,0,vap_f); p_soa[7u*cap+pi]=vec4(0); p_soa[8u*cap+pi]=vec4(0); return;
  }
  vec3 pn = pos_m.xyz + v_new * dt;
  vec3 lo = vec3(mp.origin_dt.x+1.15*dx, max(mp.scale_fric.y, mp.origin_dt.y+1.15*dy), mp.origin_dt.z+1.15*dz);
  vec3 hi = mp.origin_dt.xyz + (vec3(nx,ny,nz)-vec3(2.15))*vec3(dx,dy,dz);
  if (pn.x < lo.x) { pn.x=lo.x; v_new.x=max(0.0,v_new.x); } else if (pn.x > hi.x) { pn.x=hi.x; v_new.x=min(0.0,v_new.x); }
  if (pn.y < lo.y) { pn.y=lo.y; v_new.y=max(0.0,v_new.y); } else if (pn.y > hi.y) { pn.y=hi.y; v_new.y=min(0.0,v_new.y); }
  if (pn.z < lo.z) { pn.z=lo.z; v_new.z=max(0.0,v_new.z); } else if (pn.z > hi.z) { pn.z=hi.z; v_new.z=min(0.0,v_new.z); }
  mat3 F_old = mat3(p_soa[3u*cap+pi].xyz, p_soa[4u*cap+pi].xyz, p_soa[5u*cap+pi].xyz);
  mat3 F_new = (mat3(1.0) + dt * mat3(c0, c1, c2)) * F_old;
  float dtrial = mat3_det(F_new); float J_new = (dtrial > 0.05) ? clamp(dtrial, 0.35, 3.0) : 0.35;
  if (melt_f >= 0.65 || !(dtrial > 0.05)) { float si3 = pow(J_new, 1.0/3.0); F_new = mat3(si3); }
  else if (g_mat > 0.0) {
    float cfl_r = dx_min/max(1.0e-5,dt), g_num = g_mat * min(1.0, (0.14*rho0*cfl_r*cfl_r)/max(1.0e5, k_mat+1.3333333*g_mat));
    mat3 R = svd3x3_polar_rot(F_new), Us = transpose(R) * F_new;
    float te = (Us[0].x+Us[1].y+Us[2].z-3.0)*(1.0/3.0);
    vec3 d0=vec3(Us[0].x-1.0-te,Us[0].y,Us[0].z), d1=vec3(Us[1].x,Us[1].y-1.0-te,Us[1].z), d2=vec3(Us[2].x,Us[2].y,Us[2].z-1.0-te);
    float dn = sqrt(max(0.0, dot(d0,d0)+dot(d1,d1)+dot(d2,d2))), ey = sig_y0/max(1.0e5, 2.0*max(1.0e5,g_num));
    if (dn > ey && dn > 1.0e-6) { float sk = ey/dn; eq_pl += (dn-ey); F_new = R * mat3(vec3(1.0+te+d0.x*sk,d0.y*sk,d0.z*sk), vec3(d1.x*sk,1.0+te+d1.y*sk,d1.z*sk), vec3(d2.x*sk,d2.y*sk,1.0+te+d2.z*sk)); }
  }
  p_soa[pi]=vec4(pn,mass); p_soa[cap+pi]=vec4(v_new,vel_v0.w); p_soa[2u*cap+pi]=vec4(melt_f,dmg,eq_pl,t_p);
  p_soa[3u*cap+pi]=vec4(F_new[0],J_new); p_soa[4u*cap+pi]=vec4(F_new[1],p_soa[4u*cap+pi].w); p_soa[5u*cap+pi]=vec4(F_new[2],rep_w);
  p_soa[6u*cap+pi]=vec4(c0,vap_f); p_soa[7u*cap+pi]=vec4(c1,0.0); p_soa[8u*cap+pi]=vec4(c2,0.0);
}

// === MODULE: vulkan_mpm_reduce_metrics_stage1 ===
#version 450
#extension GL_ARB_gpu_shader_fp64 : enable
layout(std140, set = 0, binding = 0) uniform MpmParams {
  uvec4 grid_dims; uvec4 counts;
  vec4 origin_dt; vec4 spacing_g; vec4 scale_fric;
  vec4 fsi0; vec4 fsi1; vec4 heat0; vec4 heat1;
  uvec4 spawn_cfg; vec4 obs0; uvec4 melt_cfg; vec4 interact0; vec4 interact1;
} mp;
double ulg_exp_f64(double x) {
  double xc = clamp(x, -700.0lf, 700.0lf);
  double kf = floor(xc * 1.4426950408889634lf + 0.5lf);
  double r = (xc - kf * 0.6931471805599453lf) - kf * 2.3190468138462996e-17lf;
  double p = 1.0lf + r * (1.0lf + r * (0.5lf + r * (0.16666666666666666lf +
             r * (0.041666666666666664lf + r * (0.008333333333333333lf +
             r * (0.001388888888888889lf + r * (0.0001984126984126984lf +
             r * (2.48015873015873e-5lf + r * (2.7557319223985893e-6lf +
             r * (2.755731922398589e-7lf + r * 2.505210838544172e-8lf))))))))));
  int ki = int(kf);
  double sc = packDouble2x32(uvec2(0u, uint(clamp(ki + 1023, 1, 2046)) << 20u));
  return p * sc;
}
double ulg_log_f64(double x) {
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
double ulg_pow_f64(double x, double y) {
  if (y == 0.0lf) return 1.0lf;
  if (y == trunc(y) && abs(y) <= 64.0lf) {
    int n = int(abs(y)); double b = (y < 0.0lf) ? (1.0lf / x) : x; double r = 1.0lf;
    for (int i = 0; i < 7; ++i) { if ((n & 1) != 0) r *= b; n >>= 1; if (n == 0) break; b *= b; }
    return r;
  }
  return ulg_exp_f64(y * ulg_log_f64(x));
}
double ulg_sin_f64(double x) {
  double k = floor(x * 0.15915494309189535lf + 0.5lf);
  double r = x - k * 6.283185307179586lf; double r2 = r * r;
  return r * (1.0lf - r2 * (0.16666666666666666lf - r2 * (0.008333333333333333lf -
         r2 * (0.0001984126984126984lf - r2 * (2.7557319223985893e-6lf - r2 * 2.505210838544172e-8lf)))));
}
double ulg_cos_f64(double x) {
  double k = floor(x * 0.15915494309189535lf + 0.5lf);
  double r = x - k * 6.283185307179586lf; double r2 = r * r;
  return 1.0lf - r2 * (0.5lf - r2 * (0.041666666666666664lf -
         r2 * (0.001388888888888889lf - r2 * (2.48015873015873e-5lf - r2 * 2.755731922398589e-7lf))));
}
double eshkol_iso_pressure(double J, double k_vol) { return (k_vol * ((J - 1.0lf) * J)); }
double eshkol_tait_pressure(double j_val, double stiffnessPa, double gamma) { return (stiffnessPa * (ulg_pow_f64((1.0lf / j_val), gamma) - 1.0lf)); }
float eshkol_stefan_melt_fraction(float h_spec, float h_sol, float dh_fus) { return min(1.0, max(0.0, ((h_spec - h_sol) / dh_fus))); }
float eshkol_fourier_cond_alpha(float k_th, float rho0, float cp_mat, float dt, float dx_min) { return min(0.2, max(0.0, (2.0 * (((k_th / (rho0 * cp_mat)) * dt) / (dx_min * dx_min))))); }
float eshkol_rep_mass_scale(float mass_phys, float rep_count) { return (mass_phys * max(1.0, rep_count)); }
layout(local_size_x = 128, local_size_y = 1, local_size_z = 1) in;
layout(std430, set = 0, binding = 1) readonly buffer SoaBuf { vec4 p_soa[]; };
layout(std430, set = 0, binding = 2) writeonly buffer PartialBuf { vec4 partials[]; };
shared double r_act[128], r_m[128], r_ke[128], r_px[128], r_py[128], r_pz[128], r_mm[128];
shared float r_maxt[128];
shared vec4 r_c[128];
void main() {
  uint tid = gl_LocalInvocationID.x, pi = gl_WorkGroupID.x * 128u + tid, cap = mp.counts.x;
  double act = 0.0lf, m_eff = 0.0lf, ke = 0.0lf, px = 0.0lf, py = 0.0lf, pz = 0.0lf, mm = 0.0lf;
  float max_t = 0.0; vec4 vc = vec4(0.0);
  if (pi < cap) {
    vec4 pm = p_soa[pi];
    if (pm.w > 0.0) {
      vec4 vv = p_soa[cap + pi], sth = p_soa[2u * cap + pi];
      float rep_w = max(p_soa[5u * cap + pi].w, max(1.0, mp.interact0.x));
      double md = double(eshkol_rep_mass_scale(pm.w, rep_w));
      dvec3 vd = dvec3(vv.xyz);
      float mf = clamp(sth.x, 0.0, 1.0), dm = clamp(sth.y, 0.0, 1.0);
      act = 1.0lf; m_eff = md; ke = 0.5lf * md * dot(vd, vd); max_t = sth.w;
      px = md * vd.x; py = md * vd.y; pz = md * vd.z; mm = md * double(mf);
      vc = vec4((mf >= 0.5) ? 1.0 : 0.0, rep_w, dm, sth.z);
    }
  }
  r_act[tid] = act; r_m[tid] = m_eff; r_ke[tid] = ke; r_maxt[tid] = max_t;
  r_px[tid] = px; r_py[tid] = py; r_pz[tid] = pz; r_mm[tid] = mm; r_c[tid] = vc;
  for (uint s = 64u; s > 0u; s >>= 1u) {
    memoryBarrierShared(); barrier();
    if (tid < s) {
      r_act[tid] += r_act[tid + s]; r_m[tid] += r_m[tid + s]; r_ke[tid] += r_ke[tid + s];
      r_maxt[tid] = max(r_maxt[tid], r_maxt[tid + s]);
      r_px[tid] += r_px[tid + s]; r_py[tid] += r_py[tid + s]; r_pz[tid] += r_pz[tid + s]; r_mm[tid] += r_mm[tid + s];
      vec4 oc = r_c[tid + s];
      r_c[tid] = vec4(r_c[tid].x + oc.x, r_c[tid].y + oc.y, max(r_c[tid].z, oc.z), max(r_c[tid].w, oc.w));
    }
  }
  if (tid == 0u) {
    partials[gl_WorkGroupID.x * 3u] = vec4(float(r_act[0]), float(r_m[0]), float(r_ke[0]), r_maxt[0]);
    partials[gl_WorkGroupID.x * 3u + 1u] = vec4(float(r_px[0]), float(r_py[0]), float(r_pz[0]), float(r_mm[0]));
    partials[gl_WorkGroupID.x * 3u + 2u] = r_c[0];
  }
}

// === MODULE: vulkan_mpm_reduce_metrics_stage2 ===
#version 450
#extension GL_ARB_gpu_shader_fp64 : enable
layout(std140, set = 0, binding = 0) uniform MpmParams {
  uvec4 grid_dims; uvec4 counts;
  vec4 origin_dt; vec4 spacing_g; vec4 scale_fric;
  vec4 fsi0; vec4 fsi1; vec4 heat0; vec4 heat1;
  uvec4 spawn_cfg; vec4 obs0; uvec4 melt_cfg; vec4 interact0; vec4 interact1;
} mp;
layout(local_size_x = 128, local_size_y = 1, local_size_z = 1) in;
layout(std430, set = 0, binding = 1) readonly buffer PartialBuf { vec4 partials[]; };
layout(std430, set = 0, binding = 2) writeonly buffer MetricBuf { vec4 metrics_out[]; };
shared double r_act[128], r_m[128], r_ke[128], r_px[128], r_py[128], r_pz[128], r_mm[128];
shared float r_maxt[128];
shared vec4 r_c[128];
void main() {
  uint tid = gl_LocalInvocationID.x, n_wg = (mp.counts.x + 127u) / 128u;
  double act = 0.0lf, m_eff = 0.0lf, ke = 0.0lf, px = 0.0lf, py = 0.0lf, pz = 0.0lf, mm = 0.0lf;
  float max_t = 0.0; vec4 vc = vec4(0.0);
  for (uint i = tid; i < n_wg; i += 128u) {
    vec4 pa = partials[i * 3u], pb = partials[i * 3u + 1u], pc = partials[i * 3u + 2u];
    act += double(pa.x); m_eff += double(pa.y); ke += double(pa.z); max_t = max(max_t, pa.w);
    px += double(pb.x); py += double(pb.y); pz += double(pb.z); mm += double(pb.w);
    vc = vec4(vc.x + pc.x, vc.y + pc.y, max(vc.z, pc.z), max(vc.w, pc.w));
  }
  r_act[tid] = act; r_m[tid] = m_eff; r_ke[tid] = ke; r_maxt[tid] = max_t;
  r_px[tid] = px; r_py[tid] = py; r_pz[tid] = pz; r_mm[tid] = mm; r_c[tid] = vc;
  for (uint s = 64u; s > 0u; s >>= 1u) {
    memoryBarrierShared(); barrier();
    if (tid < s) {
      r_act[tid] += r_act[tid + s]; r_m[tid] += r_m[tid + s]; r_ke[tid] += r_ke[tid + s];
      r_maxt[tid] = max(r_maxt[tid], r_maxt[tid + s]);
      r_px[tid] += r_px[tid + s]; r_py[tid] += r_py[tid + s]; r_pz[tid] += r_pz[tid + s]; r_mm[tid] += r_mm[tid + s];
      vec4 oc = r_c[tid + s];
      r_c[tid] = vec4(r_c[tid].x + oc.x, r_c[tid].y + oc.y, max(r_c[tid].z, oc.z), max(r_c[tid].w, oc.w));
    }
  }
  if (tid == 0u) {
    metrics_out[0u] = vec4(float(r_act[0]), float(r_m[0]), float(r_ke[0]), r_maxt[0]);
    metrics_out[1u] = vec4(float(r_px[0]), float(r_py[0]), float(r_pz[0]), float(r_mm[0]));
    metrics_out[2u] = r_c[0];
  }
}

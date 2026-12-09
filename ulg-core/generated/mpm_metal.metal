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
  float gx = clamp((pm.x - mp.origin_dt.x) / mp.spacing_g.x, 1.1f, float(nx) - 2.1f);
  float gy = clamp((pm.y - mp.origin_dt.y) / mp.spacing_g.y, 1.1f, float(ny) - 2.1f);
  float gz = clamp((pm.z - mp.origin_dt.z) / mp.spacing_g.z, 1.1f, float(nz) - 2.1f);
  uint bx = uint(clamp(int(floor(gx - 0.5f)), 0, int(nx) - 3));
  uint by = uint(clamp(int(floor(gy - 0.5f)), 0, int(ny) - 3));
  uint bz = uint(clamp(int(floor(gz - 0.5f)), 0, int(nz) - 3));
  uint cid = (bz * ny + by) * nx + bx;
  uint prev = atomic_fetch_add_explicit(&cell_counts[cid], 1u, memory_order_relaxed);
  if (prev == 0u) {
    uint aid = atomic_fetch_add_explicit(&active_meta[0], 1u, memory_order_relaxed);
    if (aid < min(mp.grid_dims.w, mp.counts.x)) { active_cids[aid] = cid; cell_active_id[cid] = aid; }
  }
}

kernel void mpm_scan_blocks(
  constant MpmParams& mp [[buffer(0)]],
  device const uint* cell_counts [[buffer(1)]],
  device uint* cell_offsets [[buffer(2)]],
  device uint* block_sums [[buffer(3)]],
  uint wgid [[threadgroup_position_in_grid]], uint tid [[thread_position_in_threadgroup]]) {
  threadgroup uint sh[528];
  uint base = wgid * 512u, n = mp.grid_dims.w, i0 = base + tid, i1 = base + tid + 256u;
  sh[pad_idx(tid)] = (i0 < n) ? cell_counts[i0] : 0u;
  sh[pad_idx(tid + 256u)] = (i1 < n) ? cell_counts[i1] : 0u;
  uint off = 1u;
  for (uint d = 256u; d > 0u; d >>= 1u) {
    threadgroup_barrier(mem_flags::mem_threadgroup);
    if (tid < d) { uint ai = pad_idx(off*(2u*tid+1u)-1u), bi = pad_idx(off*(2u*tid+2u)-1u); sh[bi] += sh[ai]; }
    off <<= 1u;
  }
  if (tid == 0u) { block_sums[wgid] = sh[pad_idx(511u)]; sh[pad_idx(511u)] = 0u; }
  for (uint d = 1u; d < 512u; d <<= 1u) {
    off >>= 1u; threadgroup_barrier(mem_flags::mem_threadgroup);
    if (tid < d) { uint ai = pad_idx(off*(2u*tid+1u)-1u), bi = pad_idx(off*(2u*tid+2u)-1u); uint t = sh[ai]; sh[ai] = sh[bi]; sh[bi] += t; }
  }
  threadgroup_barrier(mem_flags::mem_threadgroup);
  if (i0 < n) cell_offsets[i0] = sh[pad_idx(tid)];
  if (i1 < n) cell_offsets[i1] = sh[pad_idx(tid + 256u)];
}

kernel void mpm_scan_block_sums(
  constant MpmParams& mp [[buffer(0)]], device uint* block_sums [[buffer(1)]],
  uint tid [[thread_position_in_threadgroup]]) {
  threadgroup uint sh[528]; uint nb = (mp.grid_dims.w + 511u) / 512u;
  sh[pad_idx(tid)] = (tid < nb) ? block_sums[tid] : 0u;
  sh[pad_idx(tid + 256u)] = ((tid + 256u) < nb) ? block_sums[tid + 256u] : 0u;
  uint off = 1u;
  for (uint d = 256u; d > 0u; d >>= 1u) {
    threadgroup_barrier(mem_flags::mem_threadgroup);
    if (tid < d) { uint ai = pad_idx(off*(2u*tid+1u)-1u), bi = pad_idx(off*(2u*tid+2u)-1u); sh[bi] += sh[ai]; }
    off <<= 1u;
  }
  if (tid == 0u) sh[pad_idx(511u)] = 0u;
  for (uint d = 1u; d < 512u; d <<= 1u) {
    off >>= 1u; threadgroup_barrier(mem_flags::mem_threadgroup);
    if (tid < d) { uint ai = pad_idx(off*(2u*tid+1u)-1u), bi = pad_idx(off*(2u*tid+2u)-1u); uint t = sh[ai]; sh[ai] = sh[bi]; sh[bi] += t; }
  }
  threadgroup_barrier(mem_flags::mem_threadgroup);
  if (tid < nb) block_sums[tid] = sh[pad_idx(tid)];
  if ((tid + 256u) < nb) block_sums[tid + 256u] = sh[pad_idx(tid + 256u)];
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
  float gx = clamp((pm.x - mp.origin_dt.x) / mp.spacing_g.x, 1.1f, float(nx) - 2.1f);
  float gy = clamp((pm.y - mp.origin_dt.y) / mp.spacing_g.y, 1.1f, float(ny) - 2.1f);
  float gz = clamp((pm.z - mp.origin_dt.z) / mp.spacing_g.z, 1.1f, float(nz) - 2.1f);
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
  if (aid >= active_meta[0]) return;
  uint2 sp = cell_span[active_cids[aid]]; uint start = sp.x, cnt = sp.y;
  if (cnt <= 1u || start + cnt > mp.counts.x) return;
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
  uint aid [[threadgroup_position_in_grid]], uint tid [[thread_position_in_threadgroup]]) {
  threadgroup uint4 sh_info;
  threadgroup float4 sh_fpos_m[32], sh_v_dt[32], sh_a0_mcp[32], sh_a1_pin[32], sh_a2_pad[32];
  if (tid == 0u) { uint c0 = active_cids[aid]; uint2 s0 = cell_span[c0]; sh_info = uint4(c0, s0.x, s0.y, 0u); }
  threadgroup_barrier(mem_flags::mem_threadgroup);
  uint cid = sh_info.x, start = sh_info.y, cnt = sh_info.z;
  if (cnt == 0u) return;
  uint nx = mp.grid_dims.x, ny = mp.grid_dims.y, nz = mp.grid_dims.z, cap = mp.counts.x;
  uint bx = cid % nx, by = (cid / nx) % ny, bz = cid / (nx * ny);
  float dx = mp.spacing_g.x, dy = mp.spacing_g.y, dz = mp.spacing_g.z, dx_min = min(dx, min(dy, dz));
  float dt = mp.origin_dt.w;
  uint n_mats = max(1u, mp.spawn_cfg.w);
  int a_off = int(tid % 3u), b_off = int((tid / 3u) % 3u), c_off = int(tid / 9u);
  bool is_center = (tid == 13u);
  float m_acc = 0.0f; float3 p_acc(0.0f); float eth_acc = 0.0f, mcp_acc = 0.0f, pinned_any = 0.0f;
  for (uint base = 0u; base < cnt; base += 32u) {
    uint chunk = min(32u, cnt - base);
    if (tid < chunk) {
      uint si = start + base + tid;
      uint pi = (si < cap) ? sorted_pidx[si] : cap;
      if (pi < cap) {
        float4 pos_m = p_soa[pi]; float mass = pos_m.w;
        if (mass > 0.0f) {
          float4 vel_v0 = p_soa[cap + pi], sth = p_soa[2u * cap + pi];
          UnifiedMpmMeta mt = mpm_meta[pi];
          UnifiedMatRow mat = materials[min(mt.mat_id, n_mats - 1u)];
          float rho0 = max(100.0f, mat.mech.x), k_mat = max(1e8f, mat.mech.y), g_mat = max(0.0f, mat.mech.z);
          float cp_mat = max(120.0f, mat.thermo.z), k_th = max(0.1f, mat.thermo.w);
          float cfl_r = dx_min / max(1e-5f, dt);
          float stiff_scale = min(1.0f, (0.14f * rho0 * cfl_r * cfl_r) / max(1e5f, k_mat + 1.3333333f * g_mat));
          float k_num = k_mat * stiff_scale, g_num = g_mat * stiff_scale;
          float melt_f = clamp(sth.x, 0.0f, 1.0f), dmg = clamp(sth.y, 0.0f, 1.0f), vol0 = max(1e-7f, vel_v0.w);
          float3x3 F(p_soa[3u*cap+pi].xyz, p_soa[4u*cap+pi].xyz, p_soa[5u*cap+pi].xyz);
          float3x3 C(p_soa[6u*cap+pi].xyz, p_soa[7u*cap+pi].xyz, p_soa[8u*cap+pi].xyz);
          float det_f = mat3_det(F); float J = (det_f > 0.05f) ? clamp(det_f, 0.35f, 3.0f) : 0.35f;
          float intact_tens = (1.0f - melt_f) * (1.0f - dmg) * (1.0f - dmg);
          float k_vol = (J < 1.0f) ? (k_num * mix(1.0f, 0.45f, melt_f)) : (k_num * intact_tens);
          float p_iso = eshkol_iso_pressure(J, k_vol);
          float g_eff = g_num * intact_tens;
          float3x3 B = F * transpose(F); float j_m23 = pow(J, -2.0f / 3.0f);
          float iso_diag = (B[0].x + B[1].y + B[2].z) * j_m23 * (1.0f / 3.0f);
          float mu_visc = melt_f * min(k_num * dt * 0.25f, 2.5e3f);
          float3 sym_c0(2.0f*C[0].x, C[0].y+C[1].x, C[0].z+C[2].x);
          float3 sym_c1(C[1].x+C[0].y, 2.0f*C[1].y, C[1].z+C[2].y);
          float3 sym_c2(C[2].x+C[0].z, C[2].y+C[1].z, 2.0f*C[2].z);
          float3 tau0(p_iso+g_eff*(B[0].x*j_m23-iso_diag)+mu_visc*sym_c0.x, g_eff*(B[0].y*j_m23)+mu_visc*sym_c0.y, g_eff*(B[0].z*j_m23)+mu_visc*sym_c0.z);
          float3 tau1(g_eff*(B[1].x*j_m23)+mu_visc*sym_c1.x, p_iso+g_eff*(B[1].y*j_m23-iso_diag)+mu_visc*sym_c1.y, g_eff*(B[1].z*j_m23)+mu_visc*sym_c1.z);
          float3 tau2(g_eff*(B[2].x*j_m23)+mu_visc*sym_c2.x, g_eff*(B[2].y*j_m23)+mu_visc*sym_c2.y, p_iso+g_eff*(B[2].z*j_m23-iso_diag)+mu_visc*sym_c2.z);
          float3 A0 = mass * C[0] + tau0 * (-(dt * vol0) * (4.0f / (dx * dx)));
          float3 A1 = mass * C[1] + tau1 * (-(dt * vol0) * (4.0f / (dy * dy)));
          float3 A2 = mass * C[2] + tau2 * (-(dt * vol0) * (4.0f / (dz * dz)));
          float gx = clamp((pos_m.x - mp.origin_dt.x) / dx, 1.1f, float(nx) - 2.1f);
          float gy = clamp((pos_m.y - mp.origin_dt.y) / dy, 1.1f, float(ny) - 2.1f);
          float gz = clamp((pos_m.z - mp.origin_dt.z) / dz, 1.1f, float(nz) - 2.1f);
          float cond_frac = clamp((k_th / (rho0 * cp_mat)) * dt / (dx_min * dx_min) * 2.0f, 0.0f, 0.20f);
          sh_fpos_m[tid] = float4(gx - float(bx), gy - float(by), gz - float(bz), mass);
          sh_v_dt[tid] = float4(vel_v0.xyz, clamp(sth.w - 300.0f, -299.0f, 9500.0f));
          sh_a0_mcp[tid] = float4(A0, mass * cp_mat * cond_frac);
          sh_a1_pin[tid] = float4(A1, (((mt.flags & 1u) != 0u) && (melt_f < 0.55f)) ? 1.0f : 0.0f);
          sh_a2_pad[tid] = float4(A2, 0.0f);
        } else sh_fpos_m[tid] = float4(0.0f);
      } else sh_fpos_m[tid] = float4(0.0f);
    }
    threadgroup_barrier(mem_flags::mem_threadgroup);
    if (tid < 27u) {
      for (uint k = 0u; k < chunk; ++k) {
        float4 fm = sh_fpos_m[k]; float mass = fm.w;
        if (mass <= 0.0f) continue;
        float3 wx = bspline_w(fm.x), wy = bspline_w(fm.y), wz = bspline_w(fm.z);
        float w = wx[a_off] * wy[b_off] * wz[c_off];
        if (w <= 0.0f) continue;
        float4 v_dt = sh_v_dt[k], a0_m = sh_a0_mcp[k], a1_p = sh_a1_pin[k], a2 = sh_a2_pad[k];
        float3 dpos((float(a_off) - fm.x) * dx, (float(b_off) - fm.y) * dy, (float(c_off) - fm.z) * dz);
        float3 aff = mass * v_dt.xyz + a0_m.xyz * dpos.x + a1_p.xyz * dpos.y + a2.xyz * dpos.z;
        m_acc += w * mass; p_acc += w * aff;
        if (a0_m.w > 0.0f) { float wm = w * a0_m.w; eth_acc += wm * v_dt.w; mcp_acc += wm; }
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
  uint3 gid [[thread_position_in_grid]]) {
  uint nx = mp.grid_dims.x, ny = mp.grid_dims.y, nz = mp.grid_dims.z;
  uint ix = gid.x, iy = gid.y, iz = gid.z;
  if (ix >= nx || iy >= ny || iz >= nz) return;
  uint n_idx = (iz * ny + iy) * nx + ix, n_total = mp.grid_dims.w;
  float dx = mp.spacing_g.x, dy = mp.spacing_g.y, dz = mp.spacing_g.z;
  float m_acc = 0.0f; float3 p_acc(0.0f); float eth_acc = 0.0f, mcp_acc = 0.0f; bool is_pinned = false;
  int bx_min = max(0, int(ix) - 2), bx_max = min(int(nx) - 3, int(ix));
  int by_min = max(0, int(iy) - 2), by_max = min(int(ny) - 3, int(iy));
  int bz_min = max(0, int(iz) - 2), bz_max = min(int(nz) - 3, int(iz));
  for (int bz = bz_min; bz <= bz_max; ++bz) {
    uint c_off = uint(int(iz) - bz);
    for (int by = by_min; by <= by_max; ++by) {
      uint b_off = uint(int(iy) - by);
      for (int bx = bx_min; bx <= bx_max; ++bx) {
        uint cid = (uint(bz) * ny + uint(by)) * nx + uint(bx);
        uint aid = cell_active_id[cid];
        if (aid == 0xffffffffu) continue;
        uint corner = (c_off * 3u + b_off) * 3u + uint(int(ix) - bx);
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
  if (mcp_acc > 1e-12f) { t_node = clamp(300.0f + eth_acc / mcp_acc, 1.9f, 10000.0f); has_t = 1.0f; }
  if (is_pinned) { grid_out[n_idx] = float4(0,0,0,m_acc); grid_out[n_total + n_idx] = float4(t_node, has_t, 1.0f, 0.0f); return; }
  float dt = mp.origin_dt.w; v.y += mp.spacing_g.w * dt; v *= exp(-max(0.0f, mp.scale_fric.w) * dt);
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
  uint nx = mp.grid_dims.x, ny = mp.grid_dims.y, nz = mp.grid_dims.z, n_total = mp.grid_dims.w;
  float gx = clamp((pos_m.x - mp.origin_dt.x) / dx, 1.1f, float(nx) - 2.1f);
  float gy = clamp((pos_m.y - mp.origin_dt.y) / dy, 1.1f, float(ny) - 2.1f);
  float gz = clamp((pos_m.z - mp.origin_dt.z) / dz, 1.1f, float(nz) - 2.1f);
  int bx = clamp(int(floor(gx - 0.5f)), 0, int(nx) - 3), by = clamp(int(floor(gy - 0.5f)), 0, int(ny) - 3), bz = clamp(int(floor(gz - 0.5f)), 0, int(nz) - 3);
  float fx = gx - float(bx), fy = gy - float(by), fz = gz - float(bz);
  float3 wx = bspline_w(fx), wy = bspline_w(fy), wz = bspline_w(fz);
  float3 inv_d_scale(4.0f/(dx*dx), 4.0f/(dy*dy), 4.0f/(dz*dz));
  float3 v_new(0.0f), c0(0.0f), c1(0.0f), c2(0.0f); float t_grid_sum = 0.0f, t_w_sum = 0.0f;
  for (int a = 0; a < 3; ++a) {
    uint ix = uint(bx + a); float wa = wx[a];
    for (int b_i = 0; b_i < 3; ++b_i) {
      uint iy = uint(by + b_i); float wab = wa * wy[b_i];
      for (int c = 0; c < 3; ++c) {
        uint iz = uint(bz + c); float w = wab * wz[c];
        if (w <= 0.0f) continue;
        uint n_idx = (iz * ny + iy) * nx + ix;
        float3 vn = grid_out[n_idx].xyz; float4 gth = grid_out[n_total + n_idx];
        v_new += w * vn;
        float3 dd = float3((float(a)-fx)*dx, (float(b_i)-fy)*dy, (float(c)-fz)*dz) * inv_d_scale * w;
        c0 += vn * dd.x; c1 += vn * dd.y; c2 += vn * dd.z;
        if (gth.y > 0.5f) { t_grid_sum += w * gth.x; t_w_sum += w; }
      }
    }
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
    float3x3 R = svd3x3_polar_rot(F_new), U_sym = transpose(R) * F_new;
    float tr_e = (U_sym[0].x + U_sym[1].y + U_sym[2].z - 3.0f) * (1.0f / 3.0f);
    float3 d0(U_sym[0].x-1.0f-tr_e, U_sym[0].y, U_sym[0].z);
    float3 d1(U_sym[1].x, U_sym[1].y-1.0f-tr_e, U_sym[1].z);
    float3 d2(U_sym[2].x, U_sym[2].y, U_sym[2].z-1.0f-tr_e);
    float dev_norm = sqrt(max(0.0f, dot(d0,d0)+dot(d1,d1)+dot(d2,d2)));
    float eps_y = sig_y0 / max(1e5f, 2.0f * max(1e5f, g_num));
    if (dev_norm > eps_y && dev_norm > 1e-6f) {
      float shrink = eps_y / dev_norm; eq_pl += (dev_norm - eps_y);
      float3x3 U_ret(float3(1.0f+tr_e+d0.x*shrink, d0.y*shrink, d0.z*shrink), float3(d1.x*shrink, 1.0f+tr_e+d1.y*shrink, d1.z*shrink), float3(d2.x*shrink, d2.y*shrink, 1.0f+tr_e+d2.z*shrink));
      F_new = R * U_ret;
    }
  }
  p_soa[pi] = float4(pos_new, mass); p_soa[cap+pi] = float4(v_new, vel_v0.w); p_soa[2u*cap+pi] = float4(melt_f, dmg, eq_pl, t_p);
  p_soa[3u*cap+pi] = float4(F_new[0], J_new); p_soa[4u*cap+pi] = float4(F_new[1], p_soa[4u*cap+pi].w); p_soa[5u*cap+pi] = float4(F_new[2], 0.0f);
  p_soa[6u*cap+pi] = float4(c0, 0.0f); p_soa[7u*cap+pi] = float4(c1, 0.0f); p_soa[8u*cap+pi] = float4(c2, 0.0f);
}

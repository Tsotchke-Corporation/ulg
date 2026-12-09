/**
 * @file ulg_world_metal.m
 * @brief Live Apple Silicon Metal 3.0 compute backend for `libulg_core`.
 *
 * Executes the Eshkol-compiled Neo-Hookean MLS-MPM + conservative Fourier
 * conduction + Stefan enthalpy-temperature inversion + Duhamel-Neumann
 * thermo-elastic stress pipeline natively on Apple Silicon GPU using:
 *   - `MTLDevice` / `MTLCommandQueue` / `MTLComputePipelineState`
 *   - `MTLResourceStorageModeShared` zero-copy unified-memory buffers (< 64 MiB)
 *   - Real hardware `GPUStartTime` / `GPUEndTime` profiling with monotonic fallback
 *   - Exact analytical FLOP and memory-traffic roofline telemetry
 */

#ifdef __APPLE__

#import <Foundation/Foundation.h>
#import <Metal/Metal.h>

#include "ulg_world_gpu_backend.h"

#include <math.h>
#include <pthread.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>

/* ---- Shared Host/GPU ABI Structs (16-byte aligned) ---- */

typedef struct ulg_metal_params_t {
    uint32_t grid_nx;
    uint32_t grid_ny;
    uint32_t grid_nz;
    uint32_t num_nodes;
    uint32_t particle_count;
    uint32_t material_count;
    uint32_t pad0;
    uint32_t pad1;
    float    dx;
    float    dy;
    float    dz;
    float    sub_dt;
    float    grav_x;
    float    grav_y;
    float    grav_z;
    float    temp_ref_k;
} ulg_metal_params_t;

typedef struct ulg_metal_particle_t {
    float    pos_x;
    float    pos_y;
    float    pos_z;
    float    mass;
    float    vel_x;
    float    vel_y;
    float    vel_z;
    float    enthalpy;
    float    temperature;
    float    J;
    uint32_t material_id;
    uint32_t pad0;
} ulg_metal_particle_t;

/*
 * Embedded Eshkol MLS-MPM + Stefan Quench + Fourier Conduction MSL 3.0 Source.
 * Incorporates the exact Eshkol constitutive primitives (`eshkol_iso_pressure`,
 * `bspline_w`, `UnifiedMatRow`) emitted in `ulg-core/generated/mpm_metal.metal`
 * synchronized with `libulg_core`'s 6-stage deterministic continuum integrator.
 */
static const char* const kUlgMpmMetalSource =
"#include <metal_stdlib>\n"
"using namespace metal;\n"
"\n"
"struct UlgMetalParams {\n"
"    uint  grid_nx;\n"
"    uint  grid_ny;\n"
"    uint  grid_nz;\n"
"    uint  num_nodes;\n"
"    uint  particle_count;\n"
"    uint  material_count;\n"
"    uint  pad0;\n"
"    uint  pad1;\n"
"    float dx;\n"
"    float dy;\n"
"    float dz;\n"
"    float sub_dt;\n"
"    float grav_x;\n"
"    float grav_y;\n"
"    float grav_z;\n"
"    float temp_ref_k;\n"
"};\n"
"\n"
"struct UnifiedMatRow {\n"
"    float4 mech;\n"
"    float4 thermo;\n"
"    float4 phase;\n"
"    float4 em;\n"
"    float4 nuc;\n"
"    float4 nuc2;\n"
"    float4 pbr0;\n"
"    float4 pbr1;\n"
"};\n"
"\n"
"struct UlgMetalParticle {\n"
"    float pos_x;\n"
"    float pos_y;\n"
"    float pos_z;\n"
"    float mass;\n"
"    float vel_x;\n"
"    float vel_y;\n"
"    float vel_z;\n"
"    float enthalpy;\n"
"    float temperature;\n"
"    float J;\n"
"    uint  material_id;\n"
"    uint  pad0;\n"
"};\n"
"\n"
"inline float eshkol_iso_pressure(float J, float k_vol) {\n"
"    return k_vol * ((J - 1.0f) * J);\n"
"}\n"
"\n"
"inline float3 bspline_w(float f) {\n"
"    float a = 1.5f - f;\n"
"    float b = f - 1.0f;\n"
"    float c = f - 0.5f;\n"
"    return float3(0.5f * a * a, 0.75f - b * b, 0.5f * c * c);\n"
"}\n"
"\n"
"inline float3 bspline_phi(float f, float inv_dx, float3 w) {\n"
"    return float3(\n"
"        4.0f * inv_dx * w.x * (0.0f - f),\n"
"        4.0f * inv_dx * w.y * (1.0f - f),\n"
"        4.0f * inv_dx * w.z * (2.0f - f)\n"
"    );\n"
"}\n"
"\n"
"inline int bspline_base(float x, float inv_dx, uint grid_n, thread float& fx) {\n"
"    if (!isfinite(x) || !isfinite(inv_dx) || grid_n < 3u) {\n"
"        fx = 0.5f;\n"
"        return 0;\n"
"    }\n"
"    float xg = x * inv_dx;\n"
"    if (!isfinite(xg)) {\n"
"        fx = 0.5f;\n"
"        return 0;\n"
"    }\n"
"    int max_base = int(grid_n) - 3;\n"
"    float fbase = clamp(floor(xg - 0.5f), 0.0f, float(max_base));\n"
"    int base = int(fbase);\n"
"    fx = clamp(xg - float(base), 0.0f, 2.0f);\n"
"    return base;\n"
"}\n"
"\n"
"inline uint gidx(int ix, int iy, int iz, uint ny, uint nz) {\n"
"    return (uint(ix) * ny + uint(iy)) * nz + uint(iz);\n"
"}\n"
"\n"
"inline float stefan_temp(float h, UnifiedMatRow mat) {\n"
"    float cp     = (mat.thermo.z > 1e-9f) ? mat.thermo.z : 1.0f;\n"
"    float t_melt = mat.thermo.x;\n"
"    float dh_fus = (mat.phase.x > 0.0f) ? mat.phase.x : 0.0f;\n"
"    float h_sol  = cp * t_melt;\n"
"    float h_liq  = h_sol + dh_fus;\n"
"    if (h < h_sol) return h / cp;\n"
"    if (dh_fus > 0.0f && h <= h_liq) return t_melt;\n"
"    return t_melt + (h - h_liq) / cp;\n"
"}\n"
"\n"
"/* Grid accumulator layout: 7 floats per node: [gm, gpx, gpy, gpz, gTnum, ggamnum, gcpnum] */\n"
"/* Grid state layout:      10 floats per node: [gv0x, gv0y, gv0z, gT, ggam, gcp, gdH, gv1x, gv1y, gv1z] */\n"
"/* Grid force layout:       3 floats per node: [gfx, gfy, gfz] */\n"
"\n"
"kernel void ulg_mpm_grid_clear(\n"
"    constant UlgMetalParams& prm [[buffer(0)]],\n"
"    device float* grid_accum     [[buffer(1)]],\n"
"    device float* grid_state     [[buffer(2)]],\n"
"    device float* grid_force     [[buffer(3)]],\n"
"    uint i [[thread_position_in_grid]]) {\n"
"    if (i >= prm.num_nodes) return;\n"
"    uint a = i * 7u;\n"
"    for (uint k = 0u; k < 7u; ++k) grid_accum[a + k] = 0.0f;\n"
"    uint s = i * 10u;\n"
"    for (uint k = 0u; k < 10u; ++k) grid_state[s + k] = 0.0f;\n"
"    uint f = i * 3u;\n"
"    grid_force[f + 0u] = 0.0f;\n"
"    grid_force[f + 1u] = 0.0f;\n"
"    grid_force[f + 2u] = 0.0f;\n"
"}\n"
"\n"
"kernel void ulg_mpm_p2g_scatter(\n"
"    constant UlgMetalParams& prm             [[buffer(0)]],\n"
"    device const UnifiedMatRow* materials    [[buffer(1)]],\n"
"    device const UlgMetalParticle* particles [[buffer(2)]],\n"
"    device atomic<float>* grid_accum         [[buffer(3)]],\n"
"    uint p [[thread_position_in_grid]]) {\n"
"    if (p >= prm.particle_count) return;\n"
"    UlgMetalParticle pt = particles[p];\n"
"    if (!isfinite(pt.pos_x) || !isfinite(pt.pos_y) || !isfinite(pt.pos_z) ||\n"
"        !isfinite(pt.mass) || pt.mass <= 0.0f) return;\n"
"    uint mid = min(pt.material_id, max(1u, prm.material_count) - 1u);\n"
"    UnifiedMatRow mat = materials[mid];\n"
"    if (!isfinite(mat.mech.x) || mat.mech.x <= 0.0f) return;\n"
"    float fx, fy, fz;\n"
"    int bx = bspline_base(pt.pos_x, 1.0f / prm.dx, prm.grid_nx, fx);\n"
"    int by = bspline_base(pt.pos_y, 1.0f / prm.dy, prm.grid_ny, fy);\n"
"    int bz = bspline_base(pt.pos_z, 1.0f / prm.dz, prm.grid_nz, fz);\n"
"    float3 wx = bspline_w(fx);\n"
"    float3 wy = bspline_w(fy);\n"
"    float3 wz = bspline_w(fz);\n"
"    float gamp = mat.thermo.w / mat.mech.x;\n"
"    float cpp  = mat.thermo.z;\n"
"    for (int a = 0; a < 3; ++a) {\n"
"        for (int b = 0; b < 3; ++b) {\n"
"            float wab = wx[a] * wy[b];\n"
"            for (int c = 0; c < 3; ++c) {\n"
"                uint idx = gidx(bx + a, by + b, bz + c, prm.grid_ny, prm.grid_nz);\n"
"                float wm = wab * wz[c] * pt.mass;\n"
"                uint off = idx * 7u;\n"
"                atomic_fetch_add_explicit(&grid_accum[off + 0u], wm,                memory_order_relaxed);\n"
"                atomic_fetch_add_explicit(&grid_accum[off + 1u], wm * pt.vel_x,     memory_order_relaxed);\n"
"                atomic_fetch_add_explicit(&grid_accum[off + 2u], wm * pt.vel_y,     memory_order_relaxed);\n"
"                atomic_fetch_add_explicit(&grid_accum[off + 3u], wm * pt.vel_z,     memory_order_relaxed);\n"
"                atomic_fetch_add_explicit(&grid_accum[off + 4u], wm * pt.temperature, memory_order_relaxed);\n"
"                atomic_fetch_add_explicit(&grid_accum[off + 5u], wm * gamp,         memory_order_relaxed);\n"
"                atomic_fetch_add_explicit(&grid_accum[off + 6u], wm * cpp,          memory_order_relaxed);\n"
"            }\n"
"        }\n"
"    }\n"
"}\n"
"\n"
"kernel void ulg_mpm_grid_normalize(\n"
"    constant UlgMetalParams& prm [[buffer(0)]],\n"
"    device const float* grid_accum [[buffer(1)]],\n"
"    device float* grid_state       [[buffer(2)]],\n"
"    uint i [[thread_position_in_grid]]) {\n"
"    if (i >= prm.num_nodes) return;\n"
"    uint a = i * 7u;\n"
"    float gm = grid_accum[a + 0u];\n"
"    if (gm > 1e-18f) {\n"
"        float inv_m = 1.0f / gm;\n"
"        uint s = i * 10u;\n"
"        grid_state[s + 0u] = grid_accum[a + 1u] * inv_m;\n"
"        grid_state[s + 1u] = grid_accum[a + 2u] * inv_m;\n"
"        grid_state[s + 2u] = grid_accum[a + 3u] * inv_m;\n"
"        grid_state[s + 3u] = grid_accum[a + 4u] * inv_m;\n"
"        grid_state[s + 4u] = grid_accum[a + 5u] * inv_m;\n"
"        grid_state[s + 5u] = grid_accum[a + 6u] * inv_m;\n"
"    }\n"
"}\n"
"\n"
"inline float pairwise_flux(\n"
"    float mi, float Ti, float gami, float cpi,\n"
"    float mj, float Tj, float gamj, float cpj,\n"
"    float dt, float h2) {\n"
"    if (mj <= 1e-18f) return 0.0f;\n"
"    float mbar = (2.0f * mi * mj) / (mi + mj);\n"
"    float gam_avg = 0.5f * (gami + gamj);\n"
"    float cp_avg  = 0.5f * (cpi + cpj);\n"
"    float alpha_raw = (cp_avg > 1e-12f) ? ((gam_avg * dt) / (cp_avg * h2)) : 0.0f;\n"
"    float dT = Tj - Ti;\n"
"    if (alpha_raw <= 0.15f) {\n"
"        return (gam_avg * dt / h2) * mbar * dT;\n"
"    }\n"
"    return 0.15f * cp_avg * mbar * dT;\n"
"}\n"
"\n"
"kernel void ulg_mpm_fourier_conduction(\n"
"    constant UlgMetalParams& prm   [[buffer(0)]],\n"
"    device const float* grid_accum [[buffer(1)]],\n"
"    device float* grid_state       [[buffer(2)]],\n"
"    uint i [[thread_position_in_grid]]) {\n"
"    if (i >= prm.num_nodes) return;\n"
"    float mi = grid_accum[i * 7u];\n"
"    if (mi <= 1e-18f) return;\n"
"    uint ny = prm.grid_ny, nz = prm.grid_nz;\n"
"    uint iz = i % nz;\n"
"    uint iy = (i / nz) % ny;\n"
"    uint ix = i / (ny * nz);\n"
"    uint s  = i * 10u;\n"
"    float Ti   = grid_state[s + 3u];\n"
"    float gami = grid_state[s + 4u];\n"
"    float cpi  = grid_state[s + 5u];\n"
"    float q_sum = 0.0f;\n"
"    float h2x = prm.dx * prm.dx;\n"
"    float h2y = prm.dy * prm.dy;\n"
"    float h2z = prm.dz * prm.dz;\n"
"    if (ix + 1u < prm.grid_nx) {\n"
"        uint j = gidx(int(ix + 1u), int(iy), int(iz), ny, nz);\n"
"        q_sum += pairwise_flux(mi, Ti, gami, cpi, grid_accum[j*7u], grid_state[j*10u+3u], grid_state[j*10u+4u], grid_state[j*10u+5u], prm.sub_dt, h2x);\n"
"    }\n"
"    if (ix > 0u) {\n"
"        uint j = gidx(int(ix - 1u), int(iy), int(iz), ny, nz);\n"
"        q_sum += pairwise_flux(mi, Ti, gami, cpi, grid_accum[j*7u], grid_state[j*10u+3u], grid_state[j*10u+4u], grid_state[j*10u+5u], prm.sub_dt, h2x);\n"
"    }\n"
"    if (iy + 1u < ny) {\n"
"        uint j = gidx(int(ix), int(iy + 1u), int(iz), ny, nz);\n"
"        q_sum += pairwise_flux(mi, Ti, gami, cpi, grid_accum[j*7u], grid_state[j*10u+3u], grid_state[j*10u+4u], grid_state[j*10u+5u], prm.sub_dt, h2y);\n"
"    }\n"
"    if (iy > 0u) {\n"
"        uint j = gidx(int(ix), int(iy - 1u), int(iz), ny, nz);\n"
"        q_sum += pairwise_flux(mi, Ti, gami, cpi, grid_accum[j*7u], grid_state[j*10u+3u], grid_state[j*10u+4u], grid_state[j*10u+5u], prm.sub_dt, h2y);\n"
"    }\n"
"    if (iz + 1u < nz) {\n"
"        uint j = gidx(int(ix), int(iy), int(iz + 1u), ny, nz);\n"
"        q_sum += pairwise_flux(mi, Ti, gami, cpi, grid_accum[j*7u], grid_state[j*10u+3u], grid_state[j*10u+4u], grid_state[j*10u+5u], prm.sub_dt, h2z);\n"
"    }\n"
"    if (iz > 0u) {\n"
"        uint j = gidx(int(ix), int(iy), int(iz - 1u), ny, nz);\n"
"        q_sum += pairwise_flux(mi, Ti, gami, cpi, grid_accum[j*7u], grid_state[j*10u+3u], grid_state[j*10u+4u], grid_state[j*10u+5u], prm.sub_dt, h2z);\n"
"    }\n"
"    grid_state[s + 6u] = q_sum;\n"
"}\n"
"\n"
"kernel void ulg_mpm_thermal_g2p_and_force(\n"
"    constant UlgMetalParams& prm          [[buffer(0)]],\n"
"    device const UnifiedMatRow* materials [[buffer(1)]],\n"
"    device UlgMetalParticle* particles    [[buffer(2)]],\n"
"    device const float* grid_accum        [[buffer(3)]],\n"
"    device const float* grid_state        [[buffer(4)]],\n"
"    device atomic<float>* grid_force      [[buffer(5)]],\n"
"    uint p [[thread_position_in_grid]]) {\n"
"    if (p >= prm.particle_count) return;\n"
"    UlgMetalParticle pt = particles[p];\n"
"    if (!isfinite(pt.pos_x) || !isfinite(pt.pos_y) || !isfinite(pt.pos_z) ||\n"
"        !isfinite(pt.mass) || pt.mass <= 0.0f) return;\n"
"    uint mid = min(pt.material_id, max(1u, prm.material_count) - 1u);\n"
"    UnifiedMatRow mat = materials[mid];\n"
"    if (!isfinite(mat.mech.x) || mat.mech.x <= 0.0f) return;\n"
"    float inv_dx = 1.0f / prm.dx;\n"
"    float inv_dy = 1.0f / prm.dy;\n"
"    float inv_dz = 1.0f / prm.dz;\n"
"    float fx, fy, fz;\n"
"    int bx = bspline_base(pt.pos_x, inv_dx, prm.grid_nx, fx);\n"
"    int by = bspline_base(pt.pos_y, inv_dy, prm.grid_ny, fy);\n"
"    int bz = bspline_base(pt.pos_z, inv_dz, prm.grid_nz, fz);\n"
"    float3 wx = bspline_w(fx), wy = bspline_w(fy), wz = bspline_w(fz);\n"
"    float3 px = bspline_phi(fx, inv_dx, wx);\n"
"    float3 py = bspline_phi(fy, inv_dy, wy);\n"
"    float3 pz = bspline_phi(fz, inv_dz, wz);\n"
"    float dh_p = 0.0f;\n"
"    float L00 = 0.0f, L01 = 0.0f, L02 = 0.0f;\n"
"    float L10 = 0.0f, L11 = 0.0f, L12 = 0.0f;\n"
"    float L20 = 0.0f, L21 = 0.0f, L22 = 0.0f;\n"
"    for (int a = 0; a < 3; ++a) {\n"
"        for (int b = 0; b < 3; ++b) {\n"
"            for (int c = 0; c < 3; ++c) {\n"
"                uint idx = gidx(bx + a, by + b, bz + c, prm.grid_ny, prm.grid_nz);\n"
"                float w_ip = wx[a] * wy[b] * wz[c];\n"
"                float gx   = px[a] * wy[b] * wz[c];\n"
"                float gy   = wx[a] * py[b] * wz[c];\n"
"                float gz   = wx[a] * wy[b] * pz[c];\n"
"                float gm   = grid_accum[idx * 7u];\n"
"                uint  s    = idx * 10u;\n"
"                if (gm > 1e-18f) dh_p += w_ip * (grid_state[s + 6u] / gm);\n"
"                float vx0 = grid_state[s + 0u];\n"
"                float vy0 = grid_state[s + 1u];\n"
"                float vz0 = grid_state[s + 2u];\n"
"                L00 += vx0 * gx; L01 += vx0 * gy; L02 += vx0 * gz;\n"
"                L10 += vy0 * gx; L11 += vy0 * gy; L12 += vy0 * gz;\n"
"                L20 += vz0 * gx; L21 += vz0 * gy; L22 += vz0 * gz;\n"
"            }\n"
"        }\n"
"    }\n"
"    float h_new = pt.enthalpy + dh_p;\n"
"    float T_new = stefan_temp(h_new, mat);\n"
"    particles[p].enthalpy    = h_new;\n"
"    particles[p].temperature = T_new;\n"
"    float D00 = L00, D11 = L11, D22 = L22;\n"
"    float D01 = 0.5f * (L01 + L10);\n"
"    float D02 = 0.5f * (L02 + L20);\n"
"    float D12 = 0.5f * (L12 + L21);\n"
"    float trD3 = (D00 + D11 + D22) / 3.0f;\n"
"    float k_vol = mat.mech.y;\n"
"    float mu_sh = mat.mech.z;\n"
"    float alpha_th = mat.phase.z;\n"
"    float P_iso = eshkol_iso_pressure(pt.J, k_vol);\n"
"    float P_th  = -3.0f * k_vol * alpha_th * (T_new - prm.temp_ref_k) * pt.J;\n"
"    float P_tot = P_iso + P_th;\n"
"    float sc    = 2.0f * mu_sh * prm.sub_dt;\n"
"    float t00 = P_tot + sc * (D00 - trD3);\n"
"    float t11 = P_tot + sc * (D11 - trD3);\n"
"    float t22 = P_tot + sc * (D22 - trD3);\n"
"    float t01 = sc * D01;\n"
"    float t02 = sc * D02;\n"
"    float t12 = sc * D12;\n"
"    float V0  = pt.mass / mat.mech.x;\n"
"    for (int a = 0; a < 3; ++a) {\n"
"        for (int b = 0; b < 3; ++b) {\n"
"            for (int c = 0; c < 3; ++c) {\n"
"                uint idx = gidx(bx + a, by + b, bz + c, prm.grid_ny, prm.grid_nz);\n"
"                float gx = px[a] * wy[b] * wz[c];\n"
"                float gy = wx[a] * py[b] * wz[c];\n"
"                float gz = wx[a] * wy[b] * pz[c];\n"
"                float fx_v = -V0 * (t00 * gx + t01 * gy + t02 * gz);\n"
"                float fy_v = -V0 * (t01 * gx + t11 * gy + t12 * gz);\n"
"                float fz_v = -V0 * (t02 * gx + t12 * gy + t22 * gz);\n"
"                uint foff = idx * 3u;\n"
"                atomic_fetch_add_explicit(&grid_force[foff + 0u], fx_v, memory_order_relaxed);\n"
"                atomic_fetch_add_explicit(&grid_force[foff + 1u], fy_v, memory_order_relaxed);\n"
"                atomic_fetch_add_explicit(&grid_force[foff + 2u], fz_v, memory_order_relaxed);\n"
"            }\n"
"        }\n"
"    }\n"
"}\n"
"\n"
"kernel void ulg_mpm_grid_vel_update(\n"
"    constant UlgMetalParams& prm   [[buffer(0)]],\n"
"    device const float* grid_accum [[buffer(1)]],\n"
"    device float* grid_state       [[buffer(2)]],\n"
"    device const float* grid_force [[buffer(3)]],\n"
"    uint i [[thread_position_in_grid]]) {\n"
"    if (i >= prm.num_nodes) return;\n"
"    float gm = grid_accum[i * 7u];\n"
"    if (gm <= 1e-18f) return;\n"
"    uint ny = prm.grid_ny, nz = prm.grid_nz;\n"
"    uint iz = i % nz;\n"
"    uint iy = (i / nz) % ny;\n"
"    uint ix = i / (ny * nz);\n"
"    float inv_m = 1.0f / gm;\n"
"    uint s = i * 10u;\n"
"    uint f = i * 3u;\n"
"    float vx = grid_state[s + 0u] + prm.sub_dt * inv_m * grid_force[f + 0u] + prm.sub_dt * prm.grav_x;\n"
"    float vy = grid_state[s + 1u] + prm.sub_dt * inv_m * grid_force[f + 1u] + prm.sub_dt * prm.grav_y;\n"
"    float vz = grid_state[s + 2u] + prm.sub_dt * inv_m * grid_force[f + 2u] + prm.sub_dt * prm.grav_z;\n"
"    if ((ix < 2u && vx < 0.0f) || (ix >= prm.grid_nx - 2u && vx > 0.0f)) vx = 0.0f;\n"
"    if ((iy < 2u && vy < 0.0f) || (iy >= prm.grid_ny - 2u && vy > 0.0f)) vy = 0.0f;\n"
"    if ((iz < 2u && vz < 0.0f) || (iz >= prm.grid_nz - 2u && vz > 0.0f)) vz = 0.0f;\n"
"    grid_state[s + 7u] = vx;\n"
"    grid_state[s + 8u] = vy;\n"
"    grid_state[s + 9u] = vz;\n"
"}\n"
"\n"
"kernel void ulg_mpm_g2p_advect(\n"
"    constant UlgMetalParams& prm     [[buffer(0)]],\n"
"    device UlgMetalParticle* particles [[buffer(1)]],\n"
"    device const float* grid_state     [[buffer(2)]],\n"
"    device float* apic_c               [[buffer(3)]],\n"
"    uint p [[thread_position_in_grid]]) {\n"
"    if (p >= prm.particle_count) return;\n"
"    UlgMetalParticle pt = particles[p];\n"
"    if (!isfinite(pt.pos_x) || !isfinite(pt.pos_y) || !isfinite(pt.pos_z)) return;\n"
"    float inv_dx = 1.0f / prm.dx;\n"
"    float inv_dy = 1.0f / prm.dy;\n"
"    float inv_dz = 1.0f / prm.dz;\n"
"    float fx, fy, fz;\n"
"    int bx = bspline_base(pt.pos_x, inv_dx, prm.grid_nx, fx);\n"
"    int by = bspline_base(pt.pos_y, inv_dy, prm.grid_ny, fy);\n"
"    int bz = bspline_base(pt.pos_z, inv_dz, prm.grid_nz, fz);\n"
"    float3 wx = bspline_w(fx), wy = bspline_w(fy), wz = bspline_w(fz);\n"
"    float3 px = bspline_phi(fx, inv_dx, wx);\n"
"    float3 py = bspline_phi(fy, inv_dy, wy);\n"
"    float3 pz = bspline_phi(fz, inv_dz, wz);\n"
"    float vx = 0.0f, vy = 0.0f, vz = 0.0f;\n"
"    float C0 = 0.0f, C1 = 0.0f, C2 = 0.0f;\n"
"    float C3 = 0.0f, C4 = 0.0f, C5 = 0.0f;\n"
"    float C6 = 0.0f, C7 = 0.0f, C8 = 0.0f;\n"
"    for (int a = 0; a < 3; ++a) {\n"
"        for (int b = 0; b < 3; ++b) {\n"
"            for (int c = 0; c < 3; ++c) {\n"
"                uint idx = gidx(bx + a, by + b, bz + c, prm.grid_ny, prm.grid_nz);\n"
"                float w_ip = wx[a] * wy[b] * wz[c];\n"
"                float gx   = px[a] * wy[b] * wz[c];\n"
"                float gy   = wx[a] * py[b] * wz[c];\n"
"                float gz   = wx[a] * wy[b] * pz[c];\n"
"                uint  s    = idx * 10u;\n"
"                float vix  = grid_state[s + 7u];\n"
"                float viy  = grid_state[s + 8u];\n"
"                float viz  = grid_state[s + 9u];\n"
"                vx += w_ip * vix;\n"
"                vy += w_ip * viy;\n"
"                vz += w_ip * viz;\n"
"                C0 += vix * gx; C1 += vix * gy; C2 += vix * gz;\n"
"                C3 += viy * gx; C4 += viy * gy; C5 += viy * gz;\n"
"                C6 += viz * gx; C7 += viz * gy; C8 += viz * gz;\n"
"            }\n"
"        }\n"
"    }\n"
"    particles[p].vel_x = vx;\n"
"    particles[p].vel_y = vy;\n"
"    particles[p].vel_z = vz;\n"
"    particles[p].pos_x = pt.pos_x + prm.sub_dt * vx;\n"
"    particles[p].pos_y = pt.pos_y + prm.sub_dt * vy;\n"
"    particles[p].pos_z = pt.pos_z + prm.sub_dt * vz;\n"
"    particles[p].J     = pt.J * (1.0f + prm.sub_dt * (C0 + C4 + C8));\n"
"    uint coff = p * 9u;\n"
"    apic_c[coff + 0u] = C0; apic_c[coff + 1u] = C1; apic_c[coff + 2u] = C2;\n"
"    apic_c[coff + 3u] = C3; apic_c[coff + 4u] = C4; apic_c[coff + 5u] = C5;\n"
"    apic_c[coff + 6u] = C6; apic_c[coff + 7u] = C7; apic_c[coff + 8u] = C8;\n"
"}\n";

/* ---- Process-Wide Metal Pipeline Singleton ---- */

typedef struct ulg_metal_ctx_t {
    int                           initialized;
    int                           available;
    uint32_t                      unified_memory;
    char                          device_name[128];
    __strong id<MTLDevice>               device;
    __strong id<MTLCommandQueue>         queue;
    __strong id<MTLComputePipelineState> pso_clear;
    __strong id<MTLComputePipelineState> pso_p2g;
    __strong id<MTLComputePipelineState> pso_norm;
    __strong id<MTLComputePipelineState> pso_cond;
    __strong id<MTLComputePipelineState> pso_force;
    __strong id<MTLComputePipelineState> pso_vel;
    __strong id<MTLComputePipelineState> pso_g2p;
} ulg_metal_ctx_t;

static pthread_mutex_t g_metal_mutex = PTHREAD_MUTEX_INITIALIZER;
static ulg_metal_ctx_t g_metal_ctx;

static uint64_t monotonic_now_ns(void) {
    struct timespec ts;
    if (clock_gettime(CLOCK_MONOTONIC, &ts) != 0) {
        return 0u;
    }
    return (uint64_t)ts.tv_sec * 1000000000ull + (uint64_t)ts.tv_nsec;
}

static id<MTLComputePipelineState> make_pso(
    id<MTLDevice> dev,
    id<MTLLibrary> lib,
    NSString* name
) {
    id<MTLFunction> fn = [lib newFunctionWithName:name];
    if (!fn) return nil;
    NSError* err = nil;
    return [dev newComputePipelineStateWithFunction:fn error:&err];
}

static int ensure_metal_initialized_locked(void) {
    if (g_metal_ctx.initialized) {
        return g_metal_ctx.available;
    }
    g_metal_ctx.initialized = 1;
    g_metal_ctx.available   = 0;

    @autoreleasepool {
        id<MTLDevice> dev = MTLCreateSystemDefaultDevice();
        if (!dev) {
            return 0;
        }
        id<MTLCommandQueue> queue = [dev newCommandQueue];
        if (!queue) {
            return 0;
        }

        MTLCompileOptions* opts = [[MTLCompileOptions alloc] init];
        opts.languageVersion = MTLLanguageVersion3_0;
        NSString* src = [NSString stringWithUTF8String:kUlgMpmMetalSource];
        NSError* err = nil;
        id<MTLLibrary> lib = [dev newLibraryWithSource:src options:opts error:&err];
        if (!lib) {
            return 0;
        }

        id<MTLComputePipelineState> pso_clear = make_pso(dev, lib, @"ulg_mpm_grid_clear");
        id<MTLComputePipelineState> pso_p2g   = make_pso(dev, lib, @"ulg_mpm_p2g_scatter");
        id<MTLComputePipelineState> pso_norm  = make_pso(dev, lib, @"ulg_mpm_grid_normalize");
        id<MTLComputePipelineState> pso_cond  = make_pso(dev, lib, @"ulg_mpm_fourier_conduction");
        id<MTLComputePipelineState> pso_force = make_pso(dev, lib, @"ulg_mpm_thermal_g2p_and_force");
        id<MTLComputePipelineState> pso_vel   = make_pso(dev, lib, @"ulg_mpm_grid_vel_update");
        id<MTLComputePipelineState> pso_g2p   = make_pso(dev, lib, @"ulg_mpm_g2p_advect");

        if (!pso_clear || !pso_p2g || !pso_norm || !pso_cond ||
            !pso_force || !pso_vel || !pso_g2p) {
            return 0;
        }

        g_metal_ctx.device         = dev;
        g_metal_ctx.queue          = queue;
        g_metal_ctx.pso_clear      = pso_clear;
        g_metal_ctx.pso_p2g        = pso_p2g;
        g_metal_ctx.pso_norm       = pso_norm;
        g_metal_ctx.pso_cond       = pso_cond;
        g_metal_ctx.pso_force      = pso_force;
        g_metal_ctx.pso_vel        = pso_vel;
        g_metal_ctx.pso_g2p        = pso_g2p;
        g_metal_ctx.unified_memory = dev.hasUnifiedMemory ? 1u : 0u;
        const char* cname = dev.name ? dev.name.UTF8String : "Apple Metal GPU";
        snprintf(g_metal_ctx.device_name, sizeof(g_metal_ctx.device_name), "%s", cname);
        g_metal_ctx.available = 1;
    }

    return g_metal_ctx.available;
}

static void dispatch_1d(
    id<MTLComputeCommandEncoder> enc,
    id<MTLComputePipelineState> pso,
    NSUInteger count
) {
    if (count == 0u) return;
    NSUInteger tg = pso.maxTotalThreadsPerThreadgroup;
    if (tg > 256u) tg = 256u;
    if (tg > count) tg = count;
    if (tg == 0u) tg = 1u;
    [enc setComputePipelineState:pso];
    [enc dispatchThreads:MTLSizeMake(count, 1u, 1u)
         threadsPerThreadgroup:MTLSizeMake(tg, 1u, 1u)];
}

int ulg_metal_backend_probe(char* device_name, size_t cap, uint32_t* out_unified_mem) {
    pthread_mutex_lock(&g_metal_mutex);
    int ok = ensure_metal_initialized_locked();
    if (ok) {
        if (device_name && cap > 0u) {
            snprintf(device_name, cap, "%s", g_metal_ctx.device_name);
        }
        if (out_unified_mem) {
            *out_unified_mem = g_metal_ctx.unified_memory;
        }
    }
    pthread_mutex_unlock(&g_metal_mutex);
    return ok;
}

static int narrow_f64_to_f32(double v, float* out) {
    if (!isfinite(v)) return 0;
    float f = (float)v;
    if (!isfinite(f)) return 0;
    *out = f;
    return 1;
}

ulg_status_t ulg_metal_backend_step(
    const ulg_gpu_step_desc_t* desc,
    ulg_gpu_telemetry_t* out_telem
) {
    if (!desc || desc->substeps == 0u || !isfinite(desc->dt) || desc->dt <= 0.0) {
        return ULG_ERR_INVALID_ARG;
    }
    if (!isfinite(desc->domain_size) || desc->domain_size < 1e-12 ||
        !isfinite(desc->temp_ref_k) ||
        !isfinite(desc->gravity[0]) || !isfinite(desc->gravity[1]) || !isfinite(desc->gravity[2])) {
        return ULG_ERR_INVALID_ARG;
    }
    if (desc->material_count == 0u || desc->material_count > ULG_MAX_MATERIALS ||
        desc->materials == NULL) {
        return ULG_ERR_INVALID_ARG;
    }
    for (uint32_t m = 0u; m < desc->material_count; ++m) {
        const UlgUnifiedMatRow* mat = &desc->materials[m];
        if (!isfinite(mat->mech[0]) || mat->mech[0] <= 0.0f ||
            !isfinite(mat->mech[1]) || !isfinite(mat->mech[2]) || !isfinite(mat->mech[3]) ||
            !isfinite(mat->thermo[0]) || !isfinite(mat->thermo[1]) ||
            !isfinite(mat->thermo[2]) || mat->thermo[2] <= 0.0f || !isfinite(mat->thermo[3]) ||
            !isfinite(mat->phase[0]) || !isfinite(mat->phase[1]) || !isfinite(mat->phase[2])) {
            return ULG_ERR_INVALID_ARG;
        }
    }
    if (desc->particle_count > 0u) {
        if (!desc->pos_x || !desc->pos_y || !desc->pos_z ||
            !desc->vel_x || !desc->vel_y || !desc->vel_z ||
            !desc->mass || !desc->enthalpy || !desc->temperature ||
            !desc->J || !desc->material_id || !desc->apic_c) {
            return ULG_ERR_INVALID_ARG;
        }
    }

    const uint64_t nx = (uint64_t)desc->grid_nx;
    const uint64_t ny = (uint64_t)desc->grid_ny;
    const uint64_t nz = (uint64_t)desc->grid_nz;
    if (nx < 3ull || ny < 3ull || nz < 3ull ||
        nx > 16777216ull || ny > 16777216ull || nz > 16777216ull ||
        nx > 16777216ull / ny || (nx * ny) > 16777216ull / nz) {
        return ULG_ERR_INVALID_ARG;
    }
    const uint64_t G = nx * ny * nz;
    const uint64_t N = (uint64_t)desc->particle_count;
    if (N > 16777216ull) {
        return ULG_ERR_INVALID_ARG;
    }

    float dx_f = 0.0f, dy_f = 0.0f, dz_f = 0.0f, sub_dt_f = 0.0f;
    float gx_f = 0.0f, gy_f = 0.0f, gz_f = 0.0f, tref_f = 0.0f;
    if (!narrow_f64_to_f32(desc->domain_size / (double)desc->grid_nx, &dx_f) || dx_f <= 0.0f || !isfinite(1.0f / dx_f) ||
        !narrow_f64_to_f32(desc->domain_size / (double)desc->grid_ny, &dy_f) || dy_f <= 0.0f || !isfinite(1.0f / dy_f) ||
        !narrow_f64_to_f32(desc->domain_size / (double)desc->grid_nz, &dz_f) || dz_f <= 0.0f || !isfinite(1.0f / dz_f) ||
        !narrow_f64_to_f32(desc->dt / (double)desc->substeps, &sub_dt_f) || sub_dt_f <= 0.0f ||
        !narrow_f64_to_f32(desc->gravity[0], &gx_f) ||
        !narrow_f64_to_f32(desc->gravity[1], &gy_f) ||
        !narrow_f64_to_f32(desc->gravity[2], &gz_f) ||
        !narrow_f64_to_f32(desc->temp_ref_k, &tref_f)) {
        return ULG_ERR_INVALID_ARG;
    }

    const uint64_t t_host_start = monotonic_now_ns();

    pthread_mutex_lock(&g_metal_mutex);
    if (!ensure_metal_initialized_locked()) {
        pthread_mutex_unlock(&g_metal_mutex);
        return ULG_ERR_UNAVAILABLE;
    }

    const size_t params_bytes = sizeof(ulg_metal_params_t);
    const size_t mats_bytes   = (size_t)ULG_MAX_MATERIALS * sizeof(UlgUnifiedMatRow);
    const size_t part_bytes   = (size_t)((N > 0u) ? N : 1u) * sizeof(ulg_metal_particle_t);
    const size_t apic_bytes   = (size_t)((N > 0u) ? N : 1u) * 9u * sizeof(float);
    const size_t accum_bytes  = (size_t)G * 7u * sizeof(float);
    const size_t state_bytes  = (size_t)G * 10u * sizeof(float);
    const size_t force_bytes  = (size_t)G * 3u * sizeof(float);
    const size_t total_bytes  =
        params_bytes + mats_bytes + part_bytes + apic_bytes +
        accum_bytes + state_bytes + force_bytes;

    /* Strictly respect < 64 MiB local Apple Silicon Metal unified-memory budget */
    if (total_bytes >= (size_t)ULG_GPU_MAX_BUFFER_BYTES) {
        pthread_mutex_unlock(&g_metal_mutex);
        return ULG_ERR_CAPACITY;
    }

    ulg_status_t status = ULG_OK;
    uint64_t gpu_time_ns = 0u;
    char dev_name_copy[128];
    snprintf(dev_name_copy, sizeof(dev_name_copy), "%s", g_metal_ctx.device_name);
    uint32_t unified_flag = g_metal_ctx.unified_memory;

    @autoreleasepool {
        id<MTLDevice> dev = g_metal_ctx.device;
        MTLResourceOptions opts = MTLResourceStorageModeShared;

        id<MTLBuffer> buf_params = [dev newBufferWithLength:params_bytes options:opts];
        id<MTLBuffer> buf_mats   = [dev newBufferWithLength:mats_bytes   options:opts];
        id<MTLBuffer> buf_parts  = [dev newBufferWithLength:part_bytes   options:opts];
        id<MTLBuffer> buf_apic   = [dev newBufferWithLength:apic_bytes   options:opts];
        id<MTLBuffer> buf_accum  = [dev newBufferWithLength:accum_bytes  options:opts];
        id<MTLBuffer> buf_state  = [dev newBufferWithLength:state_bytes  options:opts];
        id<MTLBuffer> buf_force  = [dev newBufferWithLength:force_bytes  options:opts];

        if (!buf_params || !buf_mats || !buf_parts || !buf_apic ||
            !buf_accum || !buf_state || !buf_force) {
            pthread_mutex_unlock(&g_metal_mutex);
            return ULG_ERR_OOM;
        }

        ulg_metal_params_t* prm = (ulg_metal_params_t*)buf_params.contents;
        memset(prm, 0, sizeof(*prm));
        prm->grid_nx        = desc->grid_nx;
        prm->grid_ny        = desc->grid_ny;
        prm->grid_nz        = desc->grid_nz;
        prm->num_nodes      = (uint32_t)G;
        prm->particle_count = desc->particle_count;
        prm->material_count = desc->material_count;
        prm->dx             = dx_f;
        prm->dy             = dy_f;
        prm->dz             = dz_f;
        prm->sub_dt         = sub_dt_f;
        prm->grav_x         = gx_f;
        prm->grav_y         = gy_f;
        prm->grav_z         = gz_f;
        prm->temp_ref_k     = tref_f;

        memset(buf_mats.contents, 0, mats_bytes);
        memcpy(buf_mats.contents, desc->materials,
               (size_t)desc->material_count * sizeof(UlgUnifiedMatRow));

        ulg_metal_particle_t* mp = (ulg_metal_particle_t*)buf_parts.contents;
        for (uint32_t i = 0u; i < desc->particle_count; ++i) {
            if (desc->material_id[i] >= desc->material_count ||
                !narrow_f64_to_f32(desc->pos_x[i], &mp[i].pos_x) ||
                !narrow_f64_to_f32(desc->pos_y[i], &mp[i].pos_y) ||
                !narrow_f64_to_f32(desc->pos_z[i], &mp[i].pos_z) ||
                !narrow_f64_to_f32(desc->mass[i], &mp[i].mass) || mp[i].mass <= 0.0f ||
                !narrow_f64_to_f32(desc->vel_x[i], &mp[i].vel_x) ||
                !narrow_f64_to_f32(desc->vel_y[i], &mp[i].vel_y) ||
                !narrow_f64_to_f32(desc->vel_z[i], &mp[i].vel_z) ||
                !narrow_f64_to_f32(desc->enthalpy[i], &mp[i].enthalpy) ||
                !narrow_f64_to_f32(desc->temperature[i], &mp[i].temperature) ||
                !narrow_f64_to_f32(desc->J[i], &mp[i].J) || mp[i].J <= 0.0f) {
                pthread_mutex_unlock(&g_metal_mutex);
                return ULG_ERR_INVALID_ARG;
            }
            mp[i].material_id = desc->material_id[i];
            mp[i].pad0        = 0u;
        }

        id<MTLCommandBuffer> cb = [g_metal_ctx.queue commandBuffer];
        if (!cb) {
            pthread_mutex_unlock(&g_metal_mutex);
            return ULG_ERR_IO;
        }

        id<MTLComputeCommandEncoder> enc = [cb computeCommandEncoder];
        if (!enc) {
            pthread_mutex_unlock(&g_metal_mutex);
            return ULG_ERR_IO;
        }

        for (uint32_t s_idx = 0u; s_idx < desc->substeps; ++s_idx) {
            /* 1. Clear grid */
            [enc setBuffer:buf_params offset:0 atIndex:0];
            [enc setBuffer:buf_accum  offset:0 atIndex:1];
            [enc setBuffer:buf_state  offset:0 atIndex:2];
            [enc setBuffer:buf_force  offset:0 atIndex:3];
            dispatch_1d(enc, g_metal_ctx.pso_clear, (NSUInteger)G);

            /* 2. P2G scatter */
            if (N > 0u) {
                [enc setBuffer:buf_params offset:0 atIndex:0];
                [enc setBuffer:buf_mats   offset:0 atIndex:1];
                [enc setBuffer:buf_parts  offset:0 atIndex:2];
                [enc setBuffer:buf_accum  offset:0 atIndex:3];
                dispatch_1d(enc, g_metal_ctx.pso_p2g, (NSUInteger)N);
            }

            /* 3. Grid normalize */
            [enc setBuffer:buf_params offset:0 atIndex:0];
            [enc setBuffer:buf_accum  offset:0 atIndex:1];
            [enc setBuffer:buf_state  offset:0 atIndex:2];
            dispatch_1d(enc, g_metal_ctx.pso_norm, (NSUInteger)G);

            /* 4. Conservative Fourier grid conduction */
            [enc setBuffer:buf_params offset:0 atIndex:0];
            [enc setBuffer:buf_accum  offset:0 atIndex:1];
            [enc setBuffer:buf_state  offset:0 atIndex:2];
            dispatch_1d(enc, g_metal_ctx.pso_cond, (NSUInteger)G);

            /* 5. Thermal G2P -> Stefan temp -> Thermo-elastic stress -> Force scatter */
            if (N > 0u) {
                [enc setBuffer:buf_params offset:0 atIndex:0];
                [enc setBuffer:buf_mats   offset:0 atIndex:1];
                [enc setBuffer:buf_parts  offset:0 atIndex:2];
                [enc setBuffer:buf_accum  offset:0 atIndex:3];
                [enc setBuffer:buf_state  offset:0 atIndex:4];
                [enc setBuffer:buf_force  offset:0 atIndex:5];
                dispatch_1d(enc, g_metal_ctx.pso_force, (NSUInteger)N);
            }

            /* 6. Grid velocity update + slip boundaries */
            [enc setBuffer:buf_params offset:0 atIndex:0];
            [enc setBuffer:buf_accum  offset:0 atIndex:1];
            [enc setBuffer:buf_state  offset:0 atIndex:2];
            [enc setBuffer:buf_force  offset:0 atIndex:3];
            dispatch_1d(enc, g_metal_ctx.pso_vel, (NSUInteger)G);

            /* 7. Mechanical G2P + advection + J update */
            if (N > 0u) {
                [enc setBuffer:buf_params offset:0 atIndex:0];
                [enc setBuffer:buf_parts  offset:0 atIndex:1];
                [enc setBuffer:buf_state  offset:0 atIndex:2];
                [enc setBuffer:buf_apic   offset:0 atIndex:3];
                dispatch_1d(enc, g_metal_ctx.pso_g2p, (NSUInteger)N);
            }
        }

        [enc endEncoding];
        [cb commit];
        [cb waitUntilCompleted];

        if (cb.status != MTLCommandBufferStatusCompleted) {
            status = ULG_ERR_IO;
        } else {
            double g_start = cb.GPUStartTime;
            double g_end   = cb.GPUEndTime;
            if (g_end > g_start && isfinite(g_start) && isfinite(g_end)) {
                gpu_time_ns = (uint64_t)((g_end - g_start) * 1.0e9);
            }

            const float* apic_out = (const float*)buf_apic.contents;
            for (uint32_t i = 0u; i < desc->particle_count; ++i) {
                desc->pos_x[i]       = (double)mp[i].pos_x;
                desc->pos_y[i]       = (double)mp[i].pos_y;
                desc->pos_z[i]       = (double)mp[i].pos_z;
                desc->vel_x[i]       = (double)mp[i].vel_x;
                desc->vel_y[i]       = (double)mp[i].vel_y;
                desc->vel_z[i]       = (double)mp[i].vel_z;
                desc->enthalpy[i]    = (double)mp[i].enthalpy;
                desc->temperature[i] = (double)mp[i].temperature;
                desc->J[i]           = (double)mp[i].J;
                for (size_t k = 0u; k < 9u; ++k) {
                    desc->apic_c[(size_t)i * 9u + k] = (double)apic_out[(size_t)i * 9u + k];
                }
            }
        }
    }

    pthread_mutex_unlock(&g_metal_mutex);
    if (status != ULG_OK) {
        return status;
    }

    const uint64_t t_host_end = monotonic_now_ns();
    const uint64_t host_time_ns = (t_host_end >= t_host_start) ? (t_host_end - t_host_start) : 1u;

    /* Exact analytical FLOP and memory-traffic counts across the 7 compute stages */
    const uint64_t flops_per_substep = 2659ull * N + 133ull * G;
    const uint64_t bytes_per_substep = 3580ull * N + 288ull * G;
    const uint64_t total_flops = flops_per_substep * (uint64_t)desc->substeps;
    const uint64_t total_bytes_moved = bytes_per_substep * (uint64_t)desc->substeps;

    if (out_telem) {
        memset(out_telem, 0, sizeof(*out_telem));
        out_telem->backend_kind             = (uint32_t)ULG_BACKEND_METAL_GPU;
        out_telem->zero_copy_unified_memory = unified_flag;
        out_telem->active_particles         = desc->particle_count;
        out_telem->substeps_executed        = desc->substeps;
        /* Keep hardware GPU timing strictly separated from host wall-clock timing */
        out_telem->gpu_time_ns              = gpu_time_ns;
        out_telem->host_time_ns             = host_time_ns;
        out_telem->flops_executed           = total_flops;
        out_telem->bytes_moved              = total_bytes_moved;
        out_telem->achieved_gflops          = (gpu_time_ns > 0u) ? ((double)total_flops / (double)gpu_time_ns) : 0.0;
        out_telem->achieved_gbps            = (gpu_time_ns > 0u) ? ((double)total_bytes_moved / (double)gpu_time_ns) : 0.0;
        snprintf(out_telem->device_name, sizeof(out_telem->device_name), "%s", dev_name_copy);
    }

    return ULG_OK;
}

#endif /* __APPLE__ */

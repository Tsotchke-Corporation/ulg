/**
 * @file ulg_world_multiphysics_metal.m
 * @brief Live Apple Silicon Metal 3.0 compute kernels for ULG v2.1 multiphysics:
 *          1. 1D FVM HLLC + Van Leer MUSCL-Hancock + Hu-Adams-Shu positivity limiter
 *          2. Relativistic Vay & Boris particle pushers in 48-bit Double-Single (Ds)
 *             with runtime-opaque FMA guards & power-of-2 discriminant rescaling
 *             through gamma = 1e15.
 *
 * Strictly enforces `< 64 MiB` unified-memory (`MTLResourceStorageModeShared`)
 * buffer budget and records real hardware `GPUStartTime` / `GPUEndTime`.
 */

#ifdef __APPLE__

#import <Foundation/Foundation.h>
#import <Metal/Metal.h>

#include "ulg_world_multiphysics_gpu.h"

#include <float.h>
#include <math.h>
#include <pthread.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>

/* ---- Shared Host/GPU ABI Structs (16-byte aligned) ---- */

typedef struct ulg_mp_fvm_metal_params_t {
    uint32_t n_cells;
    uint32_t bc_mode;
    uint32_t pad0;
    uint32_t pad1;
    float    dt;
    float    dx;
    float    gamma;
    float    cfl_max;
    float    rho_floor;
    float    p_floor;
    float    pad2;
    float    pad3;
} ulg_mp_fvm_metal_params_t;

typedef struct ulg_mp_ds_f32_t {
    float hi;
    float lo;
} ulg_mp_ds_f32_t;

typedef struct ulg_mp_accel_metal_params_t {
    uint32_t        n_particles;
    uint32_t        n_steps;
    uint32_t        pusher_mode;
    uint32_t        pad0;
    ulg_mp_ds_f32_t dt;
    ulg_mp_ds_f32_t c_light;
    ulg_mp_ds_f32_t e_x;
    ulg_mp_ds_f32_t e_y;
    ulg_mp_ds_f32_t e_z;
    ulg_mp_ds_f32_t b_x;
    ulg_mp_ds_f32_t b_y;
    ulg_mp_ds_f32_t b_z;
} ulg_mp_accel_metal_params_t;

typedef struct ulg_mp_accel_metal_particle_t {
    ulg_mp_ds_f32_t x[3];
    ulg_mp_ds_f32_t w[3];
    ulg_mp_ds_f32_t qm;
    ulg_mp_ds_f32_t gamma;
    ulg_mp_ds_f32_t gamma_m1;
    ulg_mp_ds_f32_t pad;
} ulg_mp_accel_metal_particle_t;

_Static_assert(sizeof(ulg_mp_fvm_metal_params_t) == 48u, "ulg_mp_fvm_metal_params_t must be 48 bytes");
_Static_assert(sizeof(ulg_mp_accel_metal_params_t) == 80u, "ulg_mp_accel_metal_params_t must be 80 bytes");
_Static_assert(sizeof(ulg_mp_accel_metal_particle_t) == 80u, "ulg_mp_accel_metal_particle_t must be 80 bytes");

static inline ulg_mp_ds_f32_t ds_pack_f64(double v) {
    float hi = (float)v;
    float lo = (float)(v - (double)hi);
    ulg_mp_ds_f32_t out = { hi, lo };
    return out;
}

static inline double ds_unpack_f64(ulg_mp_ds_f32_t d) {
    return (double)d.hi + (double)d.lo;
}

/* ---- Embedded MSL 3.0 Multiphysics Compute Kernels ---- */

static const char* const kUlgMpMetalSource =
"#include <metal_stdlib>\n"
"using namespace metal;\n"
"\n"
"/* ==========================================================================\n"
" * 1. FVM 1D HLLC + Van Leer MUSCL-Hancock + Positivity Limiter\n"
" * ======================================================================== */\n"
"\n"
"struct FvmMetalParams {\n"
"    uint  n_cells;\n"
"    uint  bc_mode;\n"
"    uint  pad0;\n"
"    uint  pad1;\n"
"    float dt;\n"
"    float dx;\n"
"    float gamma;\n"
"    float cfl_max;\n"
"    float rho_floor;\n"
"    float p_floor;\n"
"    float pad2;\n"
"    float pad3;\n"
"};\n"
"\n"
"inline uint fvm_bc_idx(int i, int n, uint bc_mode) {\n"
"    if (bc_mode == 1u) {\n"
"        int m = i % n;\n"
"        if (m < 0) m += n;\n"
"        return uint(m);\n"
"    }\n"
"    return uint(clamp(i, 0, n - 1));\n"
"}\n"
"\n"
"inline float fvm_cons_p(float3 U, float gamma, float rho_floor) {\n"
"    if (!(U.x > rho_floor)) return -1.0f;\n"
"    float u = U.y / U.x;\n"
"    return (gamma - 1.0f) * (U.z - 0.5f * U.x * u * u);\n"
"}\n"
"\n"
"inline float3 fvm_cons_to_prim(float3 U, constant FvmMetalParams& fp) {\n"
"    float rho = max(U.x, fp.rho_floor);\n"
"    float u   = U.y / rho;\n"
"    float p   = max((fp.gamma - 1.0f) * (U.z - 0.5f * rho * u * u), fp.p_floor);\n"
"    return float3(rho, u, p);\n"
"}\n"
"\n"
"inline float3 fvm_prim_to_cons(float3 W, float gamma) {\n"
"    float E = W.z / (gamma - 1.0f) + 0.5f * W.x * W.y * W.y;\n"
"    return float3(W.x, W.x * W.y, E);\n"
"}\n"
"\n"
"inline float3 fvm_euler_flux(float3 W, float gamma) {\n"
"    float E = W.z / (gamma - 1.0f) + 0.5f * W.x * W.y * W.y;\n"
"    return float3(W.x * W.y, W.x * W.y * W.y + W.z, (E + W.z) * W.y);\n"
"}\n"
"\n"
"inline float fvm_vanleer(float dl, float dr) {\n"
"    if (!((dl > 0.0f && dr > 0.0f) || (dl < 0.0f && dr < 0.0f))) return 0.0f;\n"
"    float s = dl + dr;\n"
"    if (abs(s) <= 1e-30f) return 0.0f;\n"
"    return (2.0f * dl * dr) / s;\n"
"}\n"
"\n"
"inline float3 fvm_hllc_flux(float3 WL, float3 WR, constant FvmMetalParams& fp) {\n"
"    float rhoL = max(WL.x, fp.rho_floor), uL = WL.y, pL = max(WL.z, fp.p_floor);\n"
"    float rhoR = max(WR.x, fp.rho_floor), uR = WR.y, pR = max(WR.z, fp.p_floor);\n"
"    float cL = sqrt(fp.gamma * pL / rhoL);\n"
"    float cR = sqrt(fp.gamma * pR / rhoR);\n"
"    float SL = min(uL - cL, uR - cR);\n"
"    float SR = max(uL + cL, uR + cR);\n"
"    float3 UL = fvm_prim_to_cons(float3(rhoL, uL, pL), fp.gamma);\n"
"    float3 UR = fvm_prim_to_cons(float3(rhoR, uR, pR), fp.gamma);\n"
"    float3 FL = fvm_euler_flux(float3(rhoL, uL, pL), fp.gamma);\n"
"    float3 FR = fvm_euler_flux(float3(rhoR, uR, pR), fp.gamma);\n"
"    if (SL >= 0.0f) return FL;\n"
"    if (SR <= 0.0f) return FR;\n"
"    float dSL = SL - uL;\n"
"    float dSR = SR - uR;\n"
"    float denom = rhoL * dSL - rhoR * dSR;\n"
"    float Sstar = (abs(denom) > 1e-12f)\n"
"        ? ((pR - pL + rhoL * uL * dSL - rhoR * uR * dSR) / denom)\n"
"        : (0.5f * (uL + uR));\n"
"    Sstar = clamp(Sstar, SL, SR);\n"
"    if (Sstar >= 0.0f) {\n"
"        float dL = SL - Sstar;\n"
"        if (abs(dL) < 1e-12f || abs(rhoL * dSL) < 1e-18f) return FL;\n"
"        float fac = rhoL * dSL / dL;\n"
"        float eLs = UL.z / rhoL + (Sstar - uL) * (Sstar + pL / (rhoL * dSL));\n"
"        float3 ULs = float3(fac, fac * Sstar, fac * eLs);\n"
"        return FL + SL * (ULs - UL);\n"
"    }\n"
"    float dR = SR - Sstar;\n"
"    if (abs(dR) < 1e-12f || abs(rhoR * dSR) < 1e-18f) return FR;\n"
"    float fac = rhoR * dSR / dR;\n"
"    float eRs = UR.z / rhoR + (Sstar - uR) * (Sstar + pR / (rhoR * dSR));\n"
"    float3 URs = float3(fac, fac * Sstar, fac * eRs);\n"
"    return FR + SR * (URs - UR);\n"
"}\n"
"\n"
"inline void fvm_reconstruct_cell(\n"
"    int i, int n,\n"
"    device const float4* u_in,\n"
"    constant FvmMetalParams& fp,\n"
"    thread float3& out_wL,\n"
"    thread float3& out_wR\n"
") {\n"
"    float3 wm = fvm_cons_to_prim(u_in[fvm_bc_idx(i - 1, n, fp.bc_mode)].xyz, fp);\n"
"    float3 wc = fvm_cons_to_prim(u_in[fvm_bc_idx(i,     n, fp.bc_mode)].xyz, fp);\n"
"    float3 wp = fvm_cons_to_prim(u_in[fvm_bc_idx(i + 1, n, fp.bc_mode)].xyz, fp);\n"
"    float3 sl = float3(\n"
"        fvm_vanleer(wc.x - wm.x, wp.x - wc.x),\n"
"        fvm_vanleer(wc.y - wm.y, wp.y - wc.y),\n"
"        fvm_vanleer(wc.z - wm.z, wp.z - wc.z)\n"
"    );\n"
"    float3 wL = wc - 0.5f * sl;\n"
"    float3 wR = wc + 0.5f * sl;\n"
"    wL.x = max(wL.x, fp.rho_floor); wL.z = max(wL.z, fp.p_floor);\n"
"    wR.x = max(wR.x, fp.rho_floor); wR.z = max(wR.z, fp.p_floor);\n"
"    float half_lam = 0.5f * fp.dt / fp.dx;\n"
"    float3 dF = fvm_euler_flux(wR, fp.gamma) - fvm_euler_flux(wL, fp.gamma);\n"
"    float3 uLh = fvm_prim_to_cons(wL, fp.gamma) - half_lam * dF;\n"
"    float3 uRh = fvm_prim_to_cons(wR, fp.gamma) - half_lam * dF;\n"
"    bool okL = (uLh.x > fp.rho_floor) && (fvm_cons_p(uLh, fp.gamma, fp.rho_floor) > fp.p_floor);\n"
"    bool okR = (uRh.x > fp.rho_floor) && (fvm_cons_p(uRh, fp.gamma, fp.rho_floor) > fp.p_floor);\n"
"    out_wL = okL ? fvm_cons_to_prim(uLh, fp) : wc;\n"
"    out_wR = okR ? fvm_cons_to_prim(uRh, fp) : wc;\n"
"}\n"
"\n"
"inline float fvm_positivity_theta(\n"
"    float3 Ucell, float sign_2lam, float3 F1, float3 F2, constant FvmMetalParams& fp\n"
") {\n"
"    float3 U2 = Ucell + sign_2lam * F2;\n"
"    if (U2.x > fp.rho_floor && fvm_cons_p(U2, fp.gamma, fp.rho_floor) > fp.p_floor) return 1.0f;\n"
"    float3 U1 = Ucell + sign_2lam * F1;\n"
"    if (!(U1.x > fp.rho_floor && fvm_cons_p(U1, fp.gamma, fp.rho_floor) > fp.p_floor)) return 0.0f;\n"
"    float hi = 1.0f;\n"
"    if (U2.x <= fp.rho_floor) {\n"
"        hi = clamp((U1.x - fp.rho_floor) / max(U1.x - U2.x, 1e-30f), 0.0f, 1.0f);\n"
"    }\n"
"    float3 Uhi = mix(U1, U2, hi);\n"
"    if (Uhi.x > fp.rho_floor && fvm_cons_p(Uhi, fp.gamma, fp.rho_floor) > fp.p_floor) return hi;\n"
"    float lo = 0.0f;\n"
"    for (uint it = 0u; it < 12u; ++it) {\n"
"        float mid = 0.5f * (lo + hi);\n"
"        float3 Um = mix(U1, U2, mid);\n"
"        bool ok = (Um.x > fp.rho_floor) && (fvm_cons_p(Um, fp.gamma, fp.rho_floor) > fp.p_floor);\n"
"        lo = ok ? mid : lo;\n"
"        hi = ok ? hi : mid;\n"
"    }\n"
"    return lo;\n"
"}\n"
"\n"
"inline float3 fvm_limited_face_flux(\n"
"    int iL_raw, int iR_raw, int n, float lam,\n"
"    device const float4* u_in, constant FvmMetalParams& fp\n"
") {\n"
"    uint cL = fvm_bc_idx(iL_raw, n, fp.bc_mode);\n"
"    uint cR = fvm_bc_idx(iR_raw, n, fp.bc_mode);\n"
"    float3 UL = u_in[cL].xyz;\n"
"    float3 UR = u_in[cR].xyz;\n"
"    float3 sLL, sLR, sRL, sRR;\n"
"    fvm_reconstruct_cell(int(cL), n, u_in, fp, sLL, sLR);\n"
"    fvm_reconstruct_cell(int(cR), n, u_in, fp, sRL, sRR);\n"
"    float3 F2 = fvm_hllc_flux(sLR, sRL, fp);\n"
"    float3 F1 = fvm_hllc_flux(fvm_cons_to_prim(UL, fp), fvm_cons_to_prim(UR, fp), fp);\n"
"    float thL = fvm_positivity_theta(UL, -2.0f * lam, F1, F2, fp);\n"
"    float thR = fvm_positivity_theta(UR,  2.0f * lam, F1, F2, fp);\n"
"    return mix(F1, F2, min(thL, thR));\n"
"}\n"
"\n"
"kernel void ulg_mp_fvm_hllc_1d_step(\n"
"    constant FvmMetalParams& fp     [[buffer(0)]],\n"
"    device const float4* u_in       [[buffer(1)]],\n"
"    device float4* u_out            [[buffer(2)]],\n"
"    device atomic_uint* flags       [[buffer(3)]],\n"
"    uint i [[thread_position_in_grid]]\n"
") {\n"
"    if (i >= fp.n_cells) return;\n"
"    float3 Uc = u_in[i].xyz;\n"
"    float lam = fp.dt / fp.dx;\n"
"    float p_in = fvm_cons_p(Uc, fp.gamma, fp.rho_floor);\n"
"    if (!isfinite(Uc.x) || !isfinite(Uc.y) || !isfinite(Uc.z) ||\n"
"        !(Uc.x > fp.rho_floor) || !(p_in > fp.p_floor)) {\n"
"        atomic_fetch_or_explicit(&flags[0], 1u, memory_order_relaxed);\n"
"        u_out[i] = float4(Uc, 0.0f);\n"
"        return;\n"
"    }\n"
"    float u_vel = Uc.y / Uc.x;\n"
"    float cfl_i = (abs(u_vel) + sqrt(fp.gamma * p_in / Uc.x)) * lam;\n"
"    if (!isfinite(cfl_i) || cfl_i > fp.cfl_max) {\n"
"        atomic_fetch_or_explicit(&flags[0], 2u, memory_order_relaxed);\n"
"    } else {\n"
"        atomic_fetch_max_explicit(&flags[1], as_type<uint>(cfl_i), memory_order_relaxed);\n"
"    }\n"
"    int n = int(fp.n_cells);\n"
"    int ii = int(i);\n"
"    float3 F_left  = fvm_limited_face_flux(ii - 1, ii,     n, lam, u_in, fp);\n"
"    float3 F_right = fvm_limited_face_flux(ii,     ii + 1, n, lam, u_in, fp);\n"
"    float3 Un = Uc - lam * (F_right - F_left);\n"
"    float p_out = fvm_cons_p(Un, fp.gamma, fp.rho_floor);\n"
"    if (!isfinite(Un.x) || !isfinite(Un.y) || !isfinite(Un.z) ||\n"
"        !(Un.x > fp.rho_floor) || !(p_out > fp.p_floor)) {\n"
"        atomic_fetch_or_explicit(&flags[0], 4u, memory_order_relaxed);\n"
"    }\n"
"    u_out[i] = float4(Un, 0.0f);\n"
"}\n"
"\n"
"/* ==========================================================================\n"
" * 2. Relativistic Vay & Boris Pusher in 48-bit Double-Single (Ds)\n"
" *    with Runtime-Opaque FMA Guards + Power-of-2 Discriminant Rescaling\n"
" * ======================================================================== */\n"
"\n"
"struct Ds { float hi; float lo; };\n"
"\n"
"struct AccelMetalParams {\n"
"    uint n_particles;\n"
"    uint n_steps;\n"
"    uint pusher_mode;\n"
"    uint pad0;\n"
"    Ds   dt;\n"
"    Ds   c_light;\n"
"    Ds   e_x;\n"
"    Ds   e_y;\n"
"    Ds   e_z;\n"
"    Ds   b_x;\n"
"    Ds   b_y;\n"
"    Ds   b_z;\n"
"};\n"
"\n"
"struct AccelMetalParticle {\n"
"    Ds x[3];\n"
"    Ds w[3];\n"
"    Ds qm;\n"
"    Ds gamma;\n"
"    Ds gamma_m1;\n"
"    Ds pad;\n"
"};\n"
"\n"
"inline Ds ds_two_sum(float a, float b, float one) {\n"
"    float s  = precise::fma(a, one, b);\n"
"    float v  = precise::fma(s, one, -a);\n"
"    float sv = precise::fma(s, one, -v);\n"
"    float e  = precise::fma(a, one, -sv) + precise::fma(b, one, -v);\n"
"    return Ds{s, e};\n"
"}\n"
"\n"
"inline Ds ds_add(Ds a, Ds b, float one) {\n"
"    Ds s = ds_two_sum(a.hi, b.hi, one);\n"
"    Ds t = ds_two_sum(a.lo, b.lo, one);\n"
"    Ds c = ds_two_sum(s.hi, s.lo + t.hi, one);\n"
"    return ds_two_sum(c.hi, c.lo + t.lo, one);\n"
"}\n"
"\n"
"inline Ds ds_sub(Ds a, Ds b, float one) {\n"
"    return ds_add(a, Ds{-b.hi, -b.lo}, one);\n"
"}\n"
"\n"
"inline Ds ds_mul(Ds a, Ds b, float one, float zero) {\n"
"    float p   = precise::fma(a.hi, b.hi, zero);\n"
"    float err = precise::fma(a.hi, b.hi, -p);\n"
"    float lo  = err + a.hi * b.lo + a.lo * b.hi;\n"
"    return ds_two_sum(p, lo, one);\n"
"}\n"
"\n"
"inline Ds ds_div(Ds a, Ds b, float one, float zero) {\n"
"    float q1 = a.hi / b.hi;\n"
"    Ds r1 = ds_sub(a, ds_mul(b, Ds{q1, 0.0f}, one, zero), one);\n"
"    float q2 = r1.hi / b.hi;\n"
"    Ds r2 = ds_sub(r1, ds_mul(b, Ds{q2, 0.0f}, one, zero), one);\n"
"    float q3 = r2.hi / b.hi;\n"
"    return ds_add(ds_two_sum(q1, q2, one), Ds{q3, 0.0f}, one);\n"
"}\n"
"\n"
"inline Ds ds_scale_pow2(Ds a, float p) { return Ds{a.hi * p, a.lo * p}; }\n"
"\n"
"inline Ds ds_sqrt(Ds a, float one, float zero) {\n"
"    if (a.hi <= 0.0f) return Ds{0.0f, 0.0f};\n"
"    float x = precise::sqrt(a.hi);\n"
"    Ds rem = ds_sub(a, ds_mul(Ds{x, 0.0f}, Ds{x, 0.0f}, one, zero), one);\n"
"    return ds_two_sum(x, rem.hi / (2.0f * x), one);\n"
"}\n"
"\n"
"struct Vec3Ds { Ds x; Ds y; Ds z; };\n"
"\n"
"inline Vec3Ds v3d_add(Vec3Ds a, Vec3Ds b, float one) {\n"
"    return Vec3Ds{ds_add(a.x, b.x, one), ds_add(a.y, b.y, one), ds_add(a.z, b.z, one)};\n"
"}\n"
"\n"
"inline Vec3Ds v3d_scale(Vec3Ds v, Ds s, float one, float zero) {\n"
"    return Vec3Ds{ds_mul(v.x, s, one, zero), ds_mul(v.y, s, one, zero), ds_mul(v.z, s, one, zero)};\n"
"}\n"
"\n"
"inline Ds v3d_dot(Vec3Ds a, Vec3Ds b, float one, float zero) {\n"
"    return ds_add(ds_add(ds_mul(a.x, b.x, one, zero), ds_mul(a.y, b.y, one, zero), one),\n"
"                  ds_mul(a.z, b.z, one, zero), one);\n"
"}\n"
"\n"
"inline Vec3Ds v3d_cross(Vec3Ds a, Vec3Ds b, float one, float zero) {\n"
"    return Vec3Ds{\n"
"        ds_sub(ds_mul(a.y, b.z, one, zero), ds_mul(a.z, b.y, one, zero), one),\n"
"        ds_sub(ds_mul(a.z, b.x, one, zero), ds_mul(a.x, b.z, one, zero), one),\n"
"        ds_sub(ds_mul(a.x, b.y, one, zero), ds_mul(a.y, b.x, one, zero), one)\n"
"    };\n"
"}\n"
"\n"
"inline Vec3Ds v3d_scale_pow2(Vec3Ds v, float p) {\n"
"    return Vec3Ds{ds_scale_pow2(v.x, p), ds_scale_pow2(v.y, p), ds_scale_pow2(v.z, p)};\n"
"}\n"
"\n"
"inline float v3d_max_abs(Vec3Ds v) {\n"
"    return max(max(abs(v.x.hi), abs(v.y.hi)), abs(v.z.hi));\n"
"}\n"
"\n"
"inline Ds ds_gamma_m1(Ds w2, float one, float zero) {\n"
"    Ds DS_ONE = Ds{1.0f, 0.0f};\n"
"    Ds g = ds_sqrt(ds_add(DS_ONE, w2, one), one, zero);\n"
"    return ds_div(w2, ds_add(DS_ONE, g, one), one, zero);\n"
"}\n"
"\n"
"inline Ds ds_gamma_from_w(Vec3Ds w, float one, float zero) {\n"
"    Ds DS_ONE = Ds{1.0f, 0.0f};\n"
"    return ds_add(DS_ONE, ds_gamma_m1(v3d_dot(w, w, one, zero), one, zero), one);\n"
"}\n"
"\n"
"inline void ds_gamma_and_vel(Vec3Ds w, float one, float zero, thread Ds& out_gam, thread Vec3Ds& out_v) {\n"
"    Ds DS_ONE = Ds{1.0f, 0.0f};\n"
"    float wmax = v3d_max_abs(w);\n"
"    if (wmax > 1.0e14f) {\n"
"        int kw = min(125, int(floor(log2(wmax))));\n"
"        float p_inv = ldexp(1.0f, -kw);\n"
"        float p_fwd = ldexp(1.0f, kw);\n"
"        float p_inv2 = (kw <= 62) ? ldexp(1.0f, -2 * kw) : 0.0f;\n"
"        Vec3Ds ws = v3d_scale_pow2(w, p_inv);\n"
"        Ds g_s = ds_sqrt(ds_add(Ds{p_inv2, 0.0f}, v3d_dot(ws, ws, one, zero), one), one, zero);\n"
"        out_gam = ds_scale_pow2(g_s, p_fwd);\n"
"        out_v = v3d_scale(ws, ds_div(DS_ONE, g_s, one, zero), one, zero);\n"
"    } else {\n"
"        Ds g = ds_gamma_from_w(w, one, zero);\n"
"        out_gam = g;\n"
"        out_v = v3d_scale(w, ds_div(DS_ONE, g, one, zero), one, zero);\n"
"    }\n"
"}\n"
"\n"
"kernel void ulg_mp_accel_vay_boris_step(\n"
"    constant AccelMetalParams& ap          [[buffer(0)]],\n"
"    device AccelMetalParticle* particles   [[buffer(1)]],\n"
"    device atomic_uint* err_flags          [[buffer(2)]],\n"
"    uint i [[thread_position_in_grid]]\n"
") {\n"
"    if (i >= ap.n_particles) return;\n"
"    /* Runtime-opaque 1.0 / 0.0 prevents Metal AIR from folding TwoSum FMA */\n"
"    float rt_one  = (ap.n_particles == 0xffffffffu) ? 2.0f : 1.0f;\n"
"    float rt_zero = (ap.n_particles == 0xffffffffu) ? 1.0f : 0.0f;\n"
"    Ds DS_HALF = Ds{0.5f, 0.0f};\n"
"    Ds DS_ONE  = Ds{1.0f, 0.0f};\n"
"    Ds DS_TWO  = Ds{2.0f, 0.0f};\n"
"    Ds DS_FOUR = Ds{4.0f, 0.0f};\n"
"\n"
"    AccelMetalParticle pt = particles[i];\n"
"    Vec3Ds x = Vec3Ds{pt.x[0], pt.x[1], pt.x[2]};\n"
"    Vec3Ds w = Vec3Ds{pt.w[0], pt.w[1], pt.w[2]};\n"
"    Ds qm = pt.qm;\n"
"    Ds c_ds = ap.c_light;\n"
"    Ds inv_c = ds_div(DS_ONE, c_ds, rt_one, rt_zero);\n"
"    Ds half_dt = ds_mul(DS_HALF, ap.dt, rt_one, rt_zero);\n"
"    Ds half_cdt = ds_mul(c_ds, half_dt, rt_one, rt_zero);\n"
"    Ds half_dt_qm = ds_mul(half_dt, qm, rt_one, rt_zero);\n"
"    Vec3Ds E = Vec3Ds{ap.e_x, ap.e_y, ap.e_z};\n"
"    Vec3Ds B = Vec3Ds{ap.b_x, ap.b_y, ap.b_z};\n"
"    Vec3Ds e_kick = v3d_scale(E, ds_mul(half_dt_qm, inv_c, rt_one, rt_zero), rt_one, rt_zero);\n"
"    Vec3Ds tau = v3d_scale(B, half_dt_qm, rt_one, rt_zero);\n"
"    float tau_max = v3d_max_abs(tau);\n"
"\n"
"    for (uint s = 0u; s < ap.n_steps; ++s) {\n"
"        Ds gam0; Vec3Ds v0;\n"
"        ds_gamma_and_vel(w, rt_one, rt_zero, gam0, v0);\n"
"        if (!isfinite(gam0.hi) || !(gam0.hi > 0.0f)) {\n"
"            atomic_fetch_or_explicit(&err_flags[0], 1u, memory_order_relaxed);\n"
"            break;\n"
"        }\n"
"        x = v3d_add(x, v3d_scale(v0, half_cdt, rt_one, rt_zero), rt_one);\n"
"\n"
"        if (ap.pusher_mode == 0u) {\n"
"            Vec3Ds w_half  = v3d_add(v3d_add(w, e_kick, rt_one), v3d_cross(v0, tau, rt_one, rt_zero), rt_one);\n"
"            Vec3Ds w_prime = v3d_add(w_half, e_kick, rt_one);\n"
"            float m_scale  = max(v3d_max_abs(w_prime), tau_max);\n"
"            if (m_scale > 1.0e8f) {\n"
"                /* Exact power-of-2 pre-rescaling BEFORE squaring/dotting eliminates ALL f32 overflows */\n"
"                int k_exp = min(125, int(floor(log2(m_scale))));\n"
"                float p_inv = ldexp(1.0f, -k_exp);\n"
"                float p_fwd = ldexp(1.0f, k_exp);\n"
"                float s2    = (k_exp <= 62) ? ldexp(1.0f, -2 * k_exp) : 0.0f;\n"
"                Vec3Ds ws   = v3d_scale_pow2(w_prime, p_inv);\n"
"                Vec3Ds ts   = v3d_scale_pow2(tau, p_inv);\n"
"                Ds ws2      = v3d_dot(ws, ws, rt_one, rt_zero);\n"
"                Ds ts2      = v3d_dot(ts, ts, rt_one, rt_zero);\n"
"                Ds gp2_s    = ds_add(Ds{s2, 0.0f}, ws2, rt_one);\n"
"                Ds sig_s    = ds_sub(gp2_s, ts2, rt_one);\n"
"                Ds ustar_s  = v3d_dot(ws, ts, rt_one, rt_zero);\n"
"                Ds q_s      = ds_add(ds_scale_pow2(ts2, s2), ds_mul(ustar_s, ustar_s, rt_one, rt_zero), rt_one);\n"
"                Ds disc_s   = ds_sqrt(ds_add(ds_mul(sig_s, sig_s, rt_one, rt_zero),\n"
"                                             ds_mul(DS_FOUR, q_s, rt_one, rt_zero), rt_one), rt_one, rt_zero);\n"
"                Ds gam_new2_s;\n"
"                if (sig_s.hi >= 0.0f) {\n"
"                    gam_new2_s = ds_mul(DS_HALF, ds_add(sig_s, disc_s, rt_one), rt_one, rt_zero);\n"
"                } else {\n"
"                    gam_new2_s = ds_div(ds_mul(DS_TWO, q_s, rt_one, rt_zero), ds_sub(disc_s, sig_s, rt_one), rt_one, rt_zero);\n"
"                }\n"
"                Ds gam_new_s = ds_sqrt(gam_new2_s, rt_one, rt_zero);\n"
"                if (!isfinite(gam_new_s.hi) || !(gam_new_s.hi > 0.0f)) {\n"
"                    atomic_fetch_or_explicit(&err_flags[0], 1u, memory_order_relaxed);\n"
"                    break;\n"
"                }\n"
"                Vec3Ds tv = v3d_scale(ts, ds_div(DS_ONE, gam_new_s, rt_one, rt_zero), rt_one, rt_zero);\n"
"                float tv_max = v3d_max_abs(tv);\n"
"                if (tv_max > 1.0e14f) {\n"
"                    int kt = min(125, int(floor(log2(tv_max))));\n"
"                    float tp_inv = ldexp(1.0f, -kt);\n"
"                    Vec3Ds tvs = v3d_scale_pow2(tv, tp_inv);\n"
"                    Ds t_norm = ds_sqrt(v3d_dot(tvs, tvs, rt_one, rt_zero), rt_one, rt_zero);\n"
"                    Vec3Ds t_hat = v3d_scale(tvs, ds_div(DS_ONE, t_norm, rt_one, rt_zero), rt_one, rt_zero);\n"
"                    Ds inv_tn = ds_scale_pow2(ds_div(DS_ONE, t_norm, rt_one, rt_zero), tp_inv);\n"
"                    Ds inv_tn2 = ds_mul(inv_tn, inv_tn, rt_one, rt_zero);\n"
"                    Ds s_t = ds_div(DS_ONE, ds_add(DS_ONE, inv_tn2, rt_one), rt_one, rt_zero);\n"
"                    Ds wpth = v3d_dot(ws, t_hat, rt_one, rt_zero);\n"
"                    Vec3Ds num_s = v3d_add(\n"
"                        v3d_add(v3d_scale(ws, inv_tn2, rt_one, rt_zero), v3d_scale(t_hat, wpth, rt_one, rt_zero), rt_one),\n"
"                        v3d_scale(v3d_cross(ws, t_hat, rt_one, rt_zero), inv_tn, rt_one, rt_zero), rt_one);\n"
"                    w = v3d_scale_pow2(v3d_scale(num_s, s_t, rt_one, rt_zero), p_fwd);\n"
"                } else {\n"
"                    Ds s_fac = ds_div(DS_ONE, ds_add(DS_ONE, v3d_dot(tv, tv, rt_one, rt_zero), rt_one), rt_one, rt_zero);\n"
"                    Ds wpt = v3d_dot(ws, tv, rt_one, rt_zero);\n"
"                    Vec3Ds num_s = v3d_add(v3d_add(ws, v3d_scale(tv, wpt, rt_one, rt_zero), rt_one),\n"
"                                           v3d_cross(ws, tv, rt_one, rt_zero), rt_one);\n"
"                    w = v3d_scale_pow2(v3d_scale(num_s, s_fac, rt_one, rt_zero), p_fwd);\n"
"                }\n"
"            } else {\n"
"                Ds tau2   = v3d_dot(tau, tau, rt_one, rt_zero);\n"
"                Ds gam_p2 = ds_add(DS_ONE, v3d_dot(w_prime, w_prime, rt_one, rt_zero), rt_one);\n"
"                Ds u_star = v3d_dot(w_prime, tau, rt_one, rt_zero);\n"
"                Ds sig    = ds_sub(gam_p2, tau2, rt_one);\n"
"                Ds q_term = ds_add(tau2, ds_mul(u_star, u_star, rt_one, rt_zero), rt_one);\n"
"                Ds disc   = ds_sqrt(ds_add(ds_mul(sig, sig, rt_one, rt_zero),\n"
"                                           ds_mul(DS_FOUR, q_term, rt_one, rt_zero), rt_one), rt_one, rt_zero);\n"
"                Ds gam_new2;\n"
"                if (sig.hi >= 0.0f) {\n"
"                    gam_new2 = ds_mul(DS_HALF, ds_add(sig, disc, rt_one), rt_one, rt_zero);\n"
"                } else {\n"
"                    gam_new2 = ds_div(ds_mul(DS_TWO, q_term, rt_one, rt_zero), ds_sub(disc, sig, rt_one), rt_one, rt_zero);\n"
"                }\n"
"                Ds gam_new = ds_sqrt(gam_new2, rt_one, rt_zero);\n"
"                if (!isfinite(gam_new.hi) || !(gam_new.hi > 0.0f)) {\n"
"                    atomic_fetch_or_explicit(&err_flags[0], 1u, memory_order_relaxed);\n"
"                    break;\n"
"                }\n"
"                Vec3Ds tv  = v3d_scale(tau, ds_div(DS_ONE, gam_new, rt_one, rt_zero), rt_one, rt_zero);\n"
"                Ds s_fac   = ds_div(DS_ONE, ds_add(DS_ONE, v3d_dot(tv, tv, rt_one, rt_zero), rt_one), rt_one, rt_zero);\n"
"                Ds wpt     = v3d_dot(w_prime, tv, rt_one, rt_zero);\n"
"                Vec3Ds num = v3d_add(v3d_add(w_prime, v3d_scale(tv, wpt, rt_one, rt_zero), rt_one),\n"
"                                     v3d_cross(w_prime, tv, rt_one, rt_zero), rt_one);\n"
"                w = v3d_scale(num, s_fac, rt_one, rt_zero);\n"
"            }\n"
"        } else {\n"
"            Vec3Ds wm  = v3d_add(w, e_kick, rt_one);\n"
"            Ds gam_m; Vec3Ds vm_unused;\n"
"            ds_gamma_and_vel(wm, rt_one, rt_zero, gam_m, vm_unused);\n"
"            if (!isfinite(gam_m.hi) || !(gam_m.hi > 0.0f)) {\n"
"                atomic_fetch_or_explicit(&err_flags[0], 1u, memory_order_relaxed);\n"
"                break;\n"
"            }\n"
"            Vec3Ds tv  = v3d_scale(tau, ds_div(DS_ONE, gam_m, rt_one, rt_zero), rt_one, rt_zero);\n"
"            Ds sc      = ds_div(DS_TWO, ds_add(DS_ONE, v3d_dot(tv, tv, rt_one, rt_zero), rt_one), rt_one, rt_zero);\n"
"            Vec3Ds sv  = v3d_scale(tv, sc, rt_one, rt_zero);\n"
"            Vec3Ds wp  = v3d_add(wm, v3d_cross(wm, tv, rt_one, rt_zero), rt_one);\n"
"            Vec3Ds wpl = v3d_add(wm, v3d_cross(wp, sv, rt_one, rt_zero), rt_one);\n"
"            w = v3d_add(wpl, e_kick, rt_one);\n"
"        }\n"
"\n"
"        Ds gam1; Vec3Ds v1;\n"
"        ds_gamma_and_vel(w, rt_one, rt_zero, gam1, v1);\n"
"        if (!isfinite(gam1.hi) || !(gam1.hi > 0.0f)) {\n"
"            atomic_fetch_or_explicit(&err_flags[0], 1u, memory_order_relaxed);\n"
"            break;\n"
"        }\n"
"        x = v3d_add(x, v3d_scale(v1, half_cdt, rt_one, rt_zero), rt_one);\n"
"    }\n"
"\n"
"    Ds gam_f, gm1_f;\n"
"    if (v3d_max_abs(w) > 1.0e14f) {\n"
"        Vec3Ds v_unused;\n"
"        ds_gamma_and_vel(w, rt_one, rt_zero, gam_f, v_unused);\n"
"        gm1_f = ds_sub(gam_f, DS_ONE, rt_one);\n"
"    } else {\n"
"        gm1_f = ds_gamma_m1(v3d_dot(w, w, rt_one, rt_zero), rt_one, rt_zero);\n"
"        gam_f = ds_add(DS_ONE, gm1_f, rt_one);\n"
"    }\n"
"    if (!isfinite(gam_f.hi) || !isfinite(gm1_f.hi) ||\n"
"        !isfinite(x.x.hi) || !isfinite(x.y.hi) || !isfinite(x.z.hi) ||\n"
"        !isfinite(w.x.hi) || !isfinite(w.y.hi) || !isfinite(w.z.hi)) {\n"
"        atomic_fetch_or_explicit(&err_flags[0], 1u, memory_order_relaxed);\n"
"    }\n"
"    particles[i].x[0] = x.x; particles[i].x[1] = x.y; particles[i].x[2] = x.z;\n"
"    particles[i].w[0] = w.x; particles[i].w[1] = w.y; particles[i].w[2] = w.z;\n"
"    particles[i].gamma    = gam_f;\n"
"    particles[i].gamma_m1 = gm1_f;\n"
"}\n";

/* ---- Process-Wide Metal Multiphysics Context Singleton ---- */

typedef struct ulg_mp_metal_ctx_t {
    int                                  initialized;
    int                                  available;
    char                                 device_name[128];
    __strong id<MTLDevice>               device;
    __strong id<MTLCommandQueue>         queue;
    __strong id<MTLComputePipelineState> pso_fvm_1d;
    __strong id<MTLComputePipelineState> pso_accel;
} ulg_mp_metal_ctx_t;

static pthread_mutex_t g_mp_metal_mutex = PTHREAD_MUTEX_INITIALIZER;
static ulg_mp_metal_ctx_t g_mp_metal_ctx;

static uint64_t mp_metal_monotonic_ns(void) {
    struct timespec ts;
    if (clock_gettime(CLOCK_MONOTONIC, &ts) != 0) return 0u;
    return (uint64_t)ts.tv_sec * 1000000000ull + (uint64_t)ts.tv_nsec;
}

static int ensure_mp_metal_locked(void) {
    if (g_mp_metal_ctx.initialized) {
        return g_mp_metal_ctx.available;
    }
    g_mp_metal_ctx.initialized = 1;
    g_mp_metal_ctx.available   = 0;

    @autoreleasepool {
        id<MTLDevice> dev = MTLCreateSystemDefaultDevice();
        if (!dev) return 0;
        id<MTLCommandQueue> queue = [dev newCommandQueue];
        if (!queue) return 0;

        MTLCompileOptions* opts = [[MTLCompileOptions alloc] init];
        opts.languageVersion = MTLLanguageVersion3_0;
#if defined(__MAC_15_0)
        if (@available(macOS 15.0, *)) {
            opts.mathMode = MTLMathModeSafe;
        } else {
#pragma clang diagnostic push
#pragma clang diagnostic ignored "-Wdeprecated-declarations"
            opts.fastMathEnabled = NO;
#pragma clang diagnostic pop
        }
#else
        opts.fastMathEnabled = NO;
#endif
        NSString* src = [NSString stringWithUTF8String:kUlgMpMetalSource];
        NSError* err = nil;
        id<MTLLibrary> lib = [dev newLibraryWithSource:src options:opts error:&err];
        if (!lib) return 0;

        id<MTLFunction> fn_fvm   = [lib newFunctionWithName:@"ulg_mp_fvm_hllc_1d_step"];
        id<MTLFunction> fn_accel = [lib newFunctionWithName:@"ulg_mp_accel_vay_boris_step"];
        if (!fn_fvm || !fn_accel) return 0;

        id<MTLComputePipelineState> pso_fvm   = [dev newComputePipelineStateWithFunction:fn_fvm error:&err];
        id<MTLComputePipelineState> pso_accel = [dev newComputePipelineStateWithFunction:fn_accel error:&err];
        if (!pso_fvm || !pso_accel) return 0;

        g_mp_metal_ctx.device     = dev;
        g_mp_metal_ctx.queue      = queue;
        g_mp_metal_ctx.pso_fvm_1d = pso_fvm;
        g_mp_metal_ctx.pso_accel  = pso_accel;
        const char* cname = dev.name ? dev.name.UTF8String : "Apple Metal GPU";
        snprintf(g_mp_metal_ctx.device_name, sizeof(g_mp_metal_ctx.device_name), "%s", cname);
        g_mp_metal_ctx.available = 1;
    }

    return g_mp_metal_ctx.available;
}

static void mp_dispatch_1d(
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

int ulg_mp_metal_probe_impl(char* device_name, size_t cap) {
    pthread_mutex_lock(&g_mp_metal_mutex);
    int ok = ensure_mp_metal_locked();
    if (ok && device_name && cap > 0u) {
        snprintf(device_name, cap, "%s", g_mp_metal_ctx.device_name);
    }
    pthread_mutex_unlock(&g_mp_metal_mutex);
    return ok;
}

static inline int mp_metal_f32_nonzero_ok(double v, double min_abs, double max_abs) {
    if (v == 0.0) return 1;
    double av = fabs(v);
    if (av < min_abs || av > max_abs) return 0;
    float fv = (float)v;
    return isfinite(fv) && (fv != 0.0f);
}

ulg_status_t ulg_mp_metal_fvm_hllc_1d(
    const ulg_mp_fvm_config_t* cfg,
    double* state_u,
    ulg_mp_fvm_stats_t* out_stats
) {
    if (!cfg || !state_u) return ULG_ERR_INVALID_ARG;
    if (cfg->n_cells < 2u || cfg->n_cells > 4194304u ||
        cfg->n_steps == 0u || cfg->n_steps > 1000000u ||
        cfg->bc_mode > 1u) {
        return ULG_ERR_INVALID_ARG;
    }
    if (!isfinite(cfg->dx) || cfg->dx <= 0.0 ||
        !isfinite(cfg->dt) || cfg->dt <= 0.0 ||
        !isfinite(cfg->gamma) || cfg->gamma <= 1.0 || cfg->gamma > 10.0 ||
        !isfinite(cfg->cfl_max) || cfg->cfl_max < 0.0 ||
        !isfinite(cfg->rho_floor) || cfg->rho_floor < 0.0 ||
        !isfinite(cfg->p_floor) || cfg->p_floor < 0.0) {
        return ULG_ERR_INVALID_ARG;
    }
    const uint32_t N = cfg->n_cells;
    const double dx = cfg->dx, dt = cfg->dt, gamma = cfg->gamma;
    const double rho_floor = (cfg->rho_floor > 0.0) ? cfg->rho_floor : 1e-8;
    const double p_floor   = (cfg->p_floor   > 0.0) ? cfg->p_floor   : 1e-8;
    const double cfl_max   = (cfg->cfl_max   > 0.0) ? cfg->cfl_max   : ULG_MP_FVM_MAX_CFL;
    if (cfl_max > ULG_MP_FVM_MAX_CFL + 1e-12) return ULG_ERR_INVALID_ARG;

    /* Strict < 64 MiB unified-memory buffer cap */
    const uint64_t params_bytes = (uint64_t)sizeof(ulg_mp_fvm_metal_params_t);
    const uint64_t state_bytes  = (uint64_t)N * 4ull * (uint64_t)sizeof(float);
    const uint64_t flags_bytes  = 2ull * (uint64_t)sizeof(uint32_t);
    const uint64_t total_bytes  = params_bytes + 2ull * state_bytes + flags_bytes;
    if (total_bytes >= (uint64_t)ULG_MP_MAX_METAL_BUFFER_BYTES) {
        return ULG_ERR_CAPACITY;
    }

    /* Fail closed on FP32 gamma-collapse or underflow/overflow */
    if (gamma - 1.0 < 1e-6 || !((float)gamma > 1.0f) ||
        !mp_metal_f32_nonzero_ok(dx, 1e-30, 1e30) ||
        !mp_metal_f32_nonzero_ok(dt, 1e-30, 1e30) ||
        !mp_metal_f32_nonzero_ok(rho_floor, 1e-30, 1e30) ||
        !mp_metal_f32_nonzero_ok(p_floor, 1e-30, 1e30) ||
        !isfinite((float)(dt / dx)) || !((float)(dt / dx) > 0.0f)) {
        return ULG_ERR_ENVELOPE_EXIT;
    }

    double mass0 = 0.0, energy0 = 0.0;
    for (uint32_t i = 0u; i < N; ++i) {
        double r = state_u[3u * i + 0u];
        double m = state_u[3u * i + 1u];
        double e = state_u[3u * i + 2u];
        if (!isfinite(r) || !isfinite(m) || !isfinite(e)) return ULG_ERR_INVALID_ARG;
        if (!(r > rho_floor)) return ULG_ERR_ENVELOPE_EXIT;
        double u = m / r;
        double p = (gamma - 1.0) * (e - 0.5 * r * u * u);
        if (!(p > p_floor)) return ULG_ERR_ENVELOPE_EXIT;
        double cfl_i = (fabs(u) + sqrt(gamma * p / r)) * (dt / dx);
        if (!isfinite(cfl_i) || cfl_i > cfl_max) return ULG_ERR_ENVELOPE_EXIT;
        if (fabs(r) > 1e30 || fabs(m) > 1e30 || fabs(e) > 1e30 ||
            !((float)r > (float)rho_floor)) {
            return ULG_ERR_ENVELOPE_EXIT;
        }
        float pf = ((float)gamma - 1.0f) * ((float)e - 0.5f * ((float)m) * ((float)m) / (float)r);
        if (!isfinite(pf) || !(pf > (float)p_floor)) return ULG_ERR_ENVELOPE_EXIT;
        mass0   += r * dx;
        energy0 += e * dx;
    }

    const uint64_t t_host_start = mp_metal_monotonic_ns();

    pthread_mutex_lock(&g_mp_metal_mutex);
    if (!ensure_mp_metal_locked()) {
        pthread_mutex_unlock(&g_mp_metal_mutex);
        return ULG_ERR_UNAVAILABLE;
    }

    ulg_status_t status = ULG_OK;
    uint64_t gpu_time_ns = 0u;
    double max_cfl = 0.0, min_rho = DBL_MAX, min_p = DBL_MAX;
    double mass1 = 0.0, energy1 = 0.0;

    @autoreleasepool {
        id<MTLDevice> dev = g_mp_metal_ctx.device;
        MTLResourceOptions opts = MTLResourceStorageModeShared;

        id<MTLBuffer> buf_params = [dev newBufferWithLength:(NSUInteger)params_bytes options:opts];
        id<MTLBuffer> buf_u_a    = [dev newBufferWithLength:(NSUInteger)state_bytes  options:opts];
        id<MTLBuffer> buf_u_b    = [dev newBufferWithLength:(NSUInteger)state_bytes  options:opts];
        id<MTLBuffer> buf_flags  = [dev newBufferWithLength:(NSUInteger)flags_bytes  options:opts];
        if (!buf_params || !buf_u_a || !buf_u_b || !buf_flags) {
            pthread_mutex_unlock(&g_mp_metal_mutex);
            return ULG_ERR_OOM;
        }

        ulg_mp_fvm_metal_params_t* prm = (ulg_mp_fvm_metal_params_t*)buf_params.contents;
        memset(prm, 0, sizeof(*prm));
        prm->n_cells   = N;
        prm->bc_mode   = cfg->bc_mode;
        prm->dt        = (float)dt;
        prm->dx        = (float)dx;
        prm->gamma     = (float)gamma;
        prm->cfl_max   = (float)cfl_max;
        prm->rho_floor = (float)rho_floor;
        prm->p_floor   = (float)p_floor;

        float* ua = (float*)buf_u_a.contents;
        for (uint32_t i = 0u; i < N; ++i) {
            ua[4u * i + 0u] = (float)state_u[3u * i + 0u];
            ua[4u * i + 1u] = (float)state_u[3u * i + 1u];
            ua[4u * i + 2u] = (float)state_u[3u * i + 2u];
            ua[4u * i + 3u] = 0.0f;
        }
        uint32_t* fl = (uint32_t*)buf_flags.contents;
        fl[0] = 0u;
        fl[1] = 0u;

        id<MTLCommandBuffer> cb = [g_mp_metal_ctx.queue commandBuffer];
        id<MTLComputeCommandEncoder> enc = cb ? [cb computeCommandEncoder] : nil;
        if (!cb || !enc) {
            pthread_mutex_unlock(&g_mp_metal_mutex);
            return ULG_ERR_IO;
        }

        id<MTLBuffer> cur_in  = buf_u_a;
        id<MTLBuffer> cur_out = buf_u_b;
        for (uint32_t s = 0u; s < cfg->n_steps; ++s) {
            [enc setBuffer:buf_params offset:0 atIndex:0];
            [enc setBuffer:cur_in     offset:0 atIndex:1];
            [enc setBuffer:cur_out    offset:0 atIndex:2];
            [enc setBuffer:buf_flags  offset:0 atIndex:3];
            mp_dispatch_1d(enc, g_mp_metal_ctx.pso_fvm_1d, (NSUInteger)N);
            id<MTLBuffer> tmp = cur_in; cur_in = cur_out; cur_out = tmp;
        }

        [enc endEncoding];
        [cb commit];
        [cb waitUntilCompleted];

        if (cb.status != MTLCommandBufferStatusCompleted) {
            status = ULG_ERR_IO;
        } else if (fl[0] != 0u) {
            status = ULG_ERR_ENVELOPE_EXIT;
        } else {
            double gs = cb.GPUStartTime, ge = cb.GPUEndTime;
            if (ge > gs && isfinite(gs) && isfinite(ge)) {
                gpu_time_ns = (uint64_t)((ge - gs) * 1.0e9);
            }
            float max_cfl_f = 0.0f;
            memcpy(&max_cfl_f, &fl[1], sizeof(float));
            max_cfl = (double)max_cfl_f;

            const float* u_fin = (const float*)cur_in.contents;
            for (uint32_t i = 0u; i < N; ++i) {
                double r = (double)u_fin[4u * i + 0u];
                double m = (double)u_fin[4u * i + 1u];
                double e = (double)u_fin[4u * i + 2u];
                double u = m / r;
                double p = (gamma - 1.0) * (e - 0.5 * r * u * u);
                if (!isfinite(r) || !isfinite(m) || !isfinite(e) || !(r > rho_floor) || !(p > p_floor)) {
                    status = ULG_ERR_ENVELOPE_EXIT;
                    break;
                }
                if (r < min_rho) min_rho = r;
                if (p < min_p)   min_p   = p;
                mass1   += r * dx;
                energy1 += e * dx;
            }
            if (status == ULG_OK) {
                for (uint32_t i = 0u; i < N; ++i) {
                    state_u[3u * i + 0u] = (double)u_fin[4u * i + 0u];
                    state_u[3u * i + 1u] = (double)u_fin[4u * i + 1u];
                    state_u[3u * i + 2u] = (double)u_fin[4u * i + 2u];
                }
            }
        }
    }

    pthread_mutex_unlock(&g_mp_metal_mutex);
    if (status != ULG_OK) return status;

    const uint64_t t_host_end = mp_metal_monotonic_ns();
    if (out_stats) {
        memset(out_stats, 0, sizeof(*out_stats));
        out_stats->steps_executed   = cfg->n_steps;
        out_stats->used_gpu         = 1u;
        out_stats->min_rho          = min_rho;
        out_stats->min_p            = min_p;
        out_stats->max_cfl          = max_cfl;
        out_stats->total_mass       = mass1;
        out_stats->total_energy     = energy1;
        out_stats->rel_mass_drift   = fabs(mass1 - mass0) / fmax(fabs(mass0), 1e-30);
        out_stats->rel_energy_drift = fabs(energy1 - energy0) / fmax(fabs(energy0), 1e-30);
        out_stats->gpu_time_ns      = gpu_time_ns;
        out_stats->host_time_ns     = (t_host_end >= t_host_start) ? (t_host_end - t_host_start) : 1u;
    }
    return ULG_OK;
}

ulg_status_t ulg_mp_metal_accel_vay_boris(
    const ulg_mp_accel_config_t* cfg,
    double* pos,
    double* u_vel,
    const double* q_over_m,
    double* gamma_out,
    double* gamma_m1_out,
    ulg_mp_accel_stats_t* out_stats
) {
    if (!cfg || !pos || !u_vel || !q_over_m) return ULG_ERR_INVALID_ARG;
    if (cfg->n_particles == 0u || cfg->n_particles > 1048576u ||
        cfg->n_steps == 0u || cfg->n_steps > 10000000u ||
        cfg->pusher_mode > 1u) {
        return ULG_ERR_INVALID_ARG;
    }
    if (!isfinite(cfg->dt) || cfg->dt <= 0.0 || !isfinite(cfg->c_light) || cfg->c_light < 0.0) {
        return ULG_ERR_INVALID_ARG;
    }
    for (int k = 0; k < 3; ++k) {
        if (!isfinite(cfg->E_field[k]) || !isfinite(cfg->B_field[k])) {
            return ULG_ERR_INVALID_ARG;
        }
    }
    const uint32_t N = cfg->n_particles;
    const double c = (cfg->c_light > 0.0) ? cfg->c_light : ULG_MP_C_LIGHT_SI;
    const double inv_c = 1.0 / c;

    /* Strict < 64 MiB unified-memory buffer cap */
    const uint64_t params_bytes = (uint64_t)sizeof(ulg_mp_accel_metal_params_t);
    const uint64_t part_bytes   = (uint64_t)N * (uint64_t)sizeof(ulg_mp_accel_metal_particle_t);
    const uint64_t flags_bytes  = 4ull * (uint64_t)sizeof(uint32_t);
    const uint64_t total_bytes  = params_bytes + part_bytes + flags_bytes;
    if (total_bytes >= (uint64_t)ULG_MP_MAX_METAL_BUFFER_BYTES) {
        return ULG_ERR_CAPACITY;
    }

    /* Validate finiteness and Ds dynamic range BEFORE Metal dispatch */
    if (!mp_metal_f32_nonzero_ok(cfg->dt, 1e-34, 1e34) ||
        !mp_metal_f32_nonzero_ok(0.5 * cfg->dt, 1e-34, 1e34) ||
        !mp_metal_f32_nonzero_ok(c, 1e-30, 1e30) ||
        !mp_metal_f32_nonzero_ok(0.5 * c * cfg->dt, 1e-34, 1e34)) {
        return ULG_ERR_ENVELOPE_EXIT;
    }
    for (int k = 0; k < 3; ++k) {
        if (!mp_metal_f32_nonzero_ok(cfg->E_field[k], 1e-34, 1e34) ||
            !mp_metal_f32_nonzero_ok(cfg->B_field[k], 1e-34, 1e34)) {
            return ULG_ERR_ENVELOPE_EXIT;
        }
    }
    for (uint32_t i = 0u; i < N; ++i) {
        double qm = q_over_m[i];
        if (!isfinite(qm) ||
            !isfinite(pos[3u*i+0u]) || !isfinite(pos[3u*i+1u]) || !isfinite(pos[3u*i+2u]) ||
            !isfinite(u_vel[3u*i+0u]) || !isfinite(u_vel[3u*i+1u]) || !isfinite(u_vel[3u*i+2u])) {
            return ULG_ERR_INVALID_ARG;
        }
        double half_dt_qm = 0.5 * cfg->dt * qm;
        if (!mp_metal_f32_nonzero_ok(qm, 1e-34, 1e34) ||
            !mp_metal_f32_nonzero_ok(half_dt_qm, 1e-34, 1e34)) {
            return ULG_ERR_ENVELOPE_EXIT;
        }
        for (int k = 0; k < 3; ++k) {
            double xk = pos[3u*i + (uint32_t)k];
            double uk = u_vel[3u*i + (uint32_t)k];
            double wk = uk * inv_c;
            double ek = half_dt_qm * inv_c * cfg->E_field[k];
            double tk = half_dt_qm * cfg->B_field[k];
            if (!mp_metal_f32_nonzero_ok(xk, 1e-34, 1e34) ||
                !mp_metal_f32_nonzero_ok(uk, 1e-34, 1e34) ||
                !mp_metal_f32_nonzero_ok(wk, 1e-17, 1e18) ||
                !mp_metal_f32_nonzero_ok(ek, 1e-34, 1e18) ||
                !mp_metal_f32_nonzero_ok(tk, 1e-34, 1e18)) {
                return ULG_ERR_ENVELOPE_EXIT;
            }
        }
    }

    double* gm1_init_arr = (double*)malloc((size_t)N * sizeof(double));
    double* gam_init_arr = (double*)malloc((size_t)N * sizeof(double));
    if (!gm1_init_arr || !gam_init_arr) {
        free(gm1_init_arr); free(gam_init_arr);
        return ULG_ERR_OOM;
    }

    const uint64_t t_host_start = mp_metal_monotonic_ns();

    pthread_mutex_lock(&g_mp_metal_mutex);
    if (!ensure_mp_metal_locked()) {
        pthread_mutex_unlock(&g_mp_metal_mutex);
        free(gm1_init_arr); free(gam_init_arr);
        return ULG_ERR_UNAVAILABLE;
    }

    ulg_status_t status = ULG_OK;
    uint64_t gpu_time_ns = 0u;
    double max_gam = 0.0, min_gam = DBL_MAX, sum_gam = 0.0;
    double max_rel_gam_drift = 0.0, max_rel_gm1_drift = 0.0;

    @autoreleasepool {
        id<MTLDevice> dev = g_mp_metal_ctx.device;
        MTLResourceOptions opts = MTLResourceStorageModeShared;

        id<MTLBuffer> buf_params = [dev newBufferWithLength:(NSUInteger)params_bytes options:opts];
        id<MTLBuffer> buf_parts  = [dev newBufferWithLength:(NSUInteger)part_bytes   options:opts];
        id<MTLBuffer> buf_flags  = [dev newBufferWithLength:(NSUInteger)flags_bytes  options:opts];
        if (!buf_params || !buf_parts || !buf_flags) {
            pthread_mutex_unlock(&g_mp_metal_mutex);
            free(gm1_init_arr); free(gam_init_arr);
            return ULG_ERR_OOM;
        }

        ulg_mp_accel_metal_params_t* prm = (ulg_mp_accel_metal_params_t*)buf_params.contents;
        memset(prm, 0, sizeof(*prm));
        prm->n_particles = N;
        prm->n_steps     = cfg->n_steps;
        prm->pusher_mode = cfg->pusher_mode;
        prm->dt          = ds_pack_f64(cfg->dt);
        prm->c_light     = ds_pack_f64(c);
        prm->e_x         = ds_pack_f64(cfg->E_field[0]);
        prm->e_y         = ds_pack_f64(cfg->E_field[1]);
        prm->e_z         = ds_pack_f64(cfg->E_field[2]);
        prm->b_x         = ds_pack_f64(cfg->B_field[0]);
        prm->b_y         = ds_pack_f64(cfg->B_field[1]);
        prm->b_z         = ds_pack_f64(cfg->B_field[2]);

        ulg_mp_accel_metal_particle_t* mp = (ulg_mp_accel_metal_particle_t*)buf_parts.contents;
        memset(mp, 0, (size_t)part_bytes);
        for (uint32_t i = 0u; i < N; ++i) {
            double wx = u_vel[3u*i+0u] * inv_c;
            double wy = u_vel[3u*i+1u] * inv_c;
            double wz = u_vel[3u*i+2u] * inv_c;
            double w2 = wx*wx + wy*wy + wz*wz;
            double gm1 = w2 / (1.0 + sqrt(1.0 + w2));
            gm1_init_arr[i] = gm1;
            gam_init_arr[i] = 1.0 + gm1;

            mp[i].x[0] = ds_pack_f64(pos[3u*i+0u]);
            mp[i].x[1] = ds_pack_f64(pos[3u*i+1u]);
            mp[i].x[2] = ds_pack_f64(pos[3u*i+2u]);
            mp[i].w[0] = ds_pack_f64(wx);
            mp[i].w[1] = ds_pack_f64(wy);
            mp[i].w[2] = ds_pack_f64(wz);
            mp[i].qm   = ds_pack_f64(q_over_m[i]);
            if (!isfinite(mp[i].w[0].hi) || !isfinite(mp[i].w[1].hi) || !isfinite(mp[i].w[2].hi) ||
                !isfinite(mp[i].x[0].hi) || !isfinite(mp[i].x[1].hi) || !isfinite(mp[i].x[2].hi) ||
                !isfinite(mp[i].qm.hi)) {
                pthread_mutex_unlock(&g_mp_metal_mutex);
                free(gm1_init_arr); free(gam_init_arr);
                return ULG_ERR_INVALID_ARG;
            }
        }
        uint32_t* fl = (uint32_t*)buf_flags.contents;
        fl[0] = 0u;

        id<MTLCommandBuffer> cb = [g_mp_metal_ctx.queue commandBuffer];
        id<MTLComputeCommandEncoder> enc = cb ? [cb computeCommandEncoder] : nil;
        if (!cb || !enc) {
            pthread_mutex_unlock(&g_mp_metal_mutex);
            free(gm1_init_arr); free(gam_init_arr);
            return ULG_ERR_IO;
        }

        [enc setBuffer:buf_params offset:0 atIndex:0];
        [enc setBuffer:buf_parts  offset:0 atIndex:1];
        [enc setBuffer:buf_flags  offset:0 atIndex:2];
        mp_dispatch_1d(enc, g_mp_metal_ctx.pso_accel, (NSUInteger)N);
        [enc endEncoding];
        [cb commit];
        [cb waitUntilCompleted];

        if (cb.status != MTLCommandBufferStatusCompleted) {
            status = ULG_ERR_IO;
        } else if (fl[0] != 0u) {
            status = ULG_ERR_ENVELOPE_EXIT;
        } else {
            double gs = cb.GPUStartTime, ge = cb.GPUEndTime;
            if (ge > gs && isfinite(gs) && isfinite(ge)) {
                gpu_time_ns = (uint64_t)((ge - gs) * 1.0e9);
            }
            for (uint32_t i = 0u; i < N; ++i) {
                double xf[3] = { ds_unpack_f64(mp[i].x[0]), ds_unpack_f64(mp[i].x[1]), ds_unpack_f64(mp[i].x[2]) };
                double wf[3] = { ds_unpack_f64(mp[i].w[0]), ds_unpack_f64(mp[i].w[1]), ds_unpack_f64(mp[i].w[2]) };
                double gam_f = ds_unpack_f64(mp[i].gamma);
                double gm1_f = ds_unpack_f64(mp[i].gamma_m1);
                if (!isfinite(gam_f) || !isfinite(gm1_f) ||
                    !isfinite(xf[0]) || !isfinite(xf[1]) || !isfinite(xf[2]) ||
                    !isfinite(wf[0]) || !isfinite(wf[1]) || !isfinite(wf[2])) {
                    status = ULG_ERR_ENVELOPE_EXIT;
                    break;
                }
                for (int k = 0; k < 3; ++k) {
                    pos[3u*i + (uint32_t)k]   = xf[k];
                    u_vel[3u*i + (uint32_t)k] = wf[k] * c;
                }
                if (gamma_out)    gamma_out[i]    = gam_f;
                if (gamma_m1_out) gamma_m1_out[i] = gm1_f;

                if (gam_f > max_gam) max_gam = gam_f;
                if (gam_f < min_gam) min_gam = gam_f;
                sum_gam += gam_f;
                double dg = fabs(gam_f - gam_init_arr[i]) / fmax(gam_init_arr[i], 1.0);
                if (dg > max_rel_gam_drift) max_rel_gam_drift = dg;
                if (gm1_init_arr[i] > 1e-30) {
                    double dgm1 = fabs(gm1_f - gm1_init_arr[i]) / gm1_init_arr[i];
                    if (dgm1 > max_rel_gm1_drift) max_rel_gm1_drift = dgm1;
                }
            }
        }
    }

    pthread_mutex_unlock(&g_mp_metal_mutex);
    free(gm1_init_arr); free(gam_init_arr);
    if (status != ULG_OK) return status;

    const uint64_t t_host_end = mp_metal_monotonic_ns();
    if (out_stats) {
        memset(out_stats, 0, sizeof(*out_stats));
        out_stats->steps_executed      = cfg->n_steps;
        out_stats->used_gpu            = 1u;
        out_stats->max_gamma           = max_gam;
        out_stats->min_gamma           = min_gam;
        out_stats->mean_gamma          = sum_gam / (double)N;
        out_stats->max_rel_gamma_drift = max_rel_gam_drift;
        out_stats->max_rel_gm1_drift   = max_rel_gm1_drift;
        out_stats->gpu_time_ns         = gpu_time_ns;
        out_stats->host_time_ns        = (t_host_end >= t_host_start) ? (t_host_end - t_host_start) : 1u;
    }
    return ULG_OK;
}

#endif /* __APPLE__ */

/**
 * @file ulg_world_multiphysics_metal.m
 * @brief Live Apple Silicon Metal 3.0 compute kernels for ULG v2.2 multiphysics (5/5 solvers):
 *          1. 1D & 3D FVM HLLC + Van Leer MUSCL-Hancock + Hu-Adams-Shu positivity limiter
 *          2. 6-Group Delayed-Precursor Multigroup Neutronics in 48-bit Double-Single (Ds)
 *          3. Batched Stiff Pivoted Rosenbrock-2 Arrhenius 8-Species Chemistry in 48-bit Ds
 *          4. Relativistic Vay & Boris particle pushers in 48-bit Ds + power-of-2 rescaling
 *          5. 10^12:1 3D DEC Anisotropic SpMV + Red-Black Gauss-Seidel Smoother in 48-bit Ds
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

typedef struct ulg_mp_fvm3d_metal_params_t {
    uint32_t nx;
    uint32_t ny;
    uint32_t nz;
    uint32_t bc_mode;
    float    dt;
    float    dx;
    float    dy;
    float    dz;
    float    gamma;
    float    cfl_max;
    float    rho_floor;
    float    p_floor;
} ulg_mp_fvm3d_metal_params_t;

typedef struct ulg_mp_fvm3d_cell_t {
    float rho;
    float mx;
    float my;
    float mz;
    float E;
    float pad0;
    float pad1;
    float pad2;
} ulg_mp_fvm3d_cell_t;

typedef struct ulg_mp_chem_metal_params_t {
    uint32_t        n_cells;
    uint32_t        n_steps;
    uint32_t        pad0;
    uint32_t        pad1;
    ulg_mp_ds_f32_t dt;
    ulg_mp_ds_f32_t gam;
} ulg_mp_chem_metal_params_t;

typedef struct ulg_mp_chem_metal_cell_t {
    ulg_mp_ds_f32_t y[8];
    ulg_mp_ds_f32_t kf[3];
    ulg_mp_ds_f32_t kr[3];
    uint32_t        fallback_substeps;
    uint32_t        err_flag;
    uint32_t        pad0;
    uint32_t        pad1;
} ulg_mp_chem_metal_cell_t;

typedef struct ulg_mp_nuc_metal_params_t {
    uint32_t        n_cells;
    uint32_t        n_groups;
    uint32_t        bc_mode;
    uint32_t        n_colors;
    uint32_t        n_steps;
    uint32_t        pad0;
    uint32_t        pad1;
    uint32_t        pad2;
    ulg_mp_ds_f32_t dx;
    ulg_mp_ds_f32_t dt;
    ulg_mp_ds_f32_t k_scale;
    ulg_mp_ds_f32_t w_fiss;
    ulg_mp_ds_f32_t D[6];
    ulg_mp_ds_f32_t sigma_t[6];
    ulg_mp_ds_f32_t nu_sigma_f[6];
    ulg_mp_ds_f32_t chi[6];
    ulg_mp_ds_f32_t sigma_s[36];
    ulg_mp_ds_f32_t inv_v[6];
    ulg_mp_ds_f32_t beta[6];
    ulg_mp_ds_f32_t lambda[6];
    ulg_mp_ds_f32_t exp_lam[6];
    ulg_mp_ds_f32_t one_m_exp[6];
    ulg_mp_ds_f32_t leak[6];
    ulg_mp_ds_f32_t diag_int_eig[6];
    ulg_mp_ds_f32_t diag_bnd_eig[6];
    ulg_mp_ds_f32_t sor_omega[6];
    ulg_mp_ds_f32_t B_int[36];
    ulg_mp_ds_f32_t B_bnd[36];
} ulg_mp_nuc_metal_params_t;

typedef struct ulg_mp_nuc_group_call_t {
    uint32_t        group_g;
    uint32_t        color;
    ulg_mp_ds_f32_t scalar_val;
} ulg_mp_nuc_group_call_t;

typedef struct ulg_mp_dec_metal_params_t {
    uint32_t nx;
    uint32_t ny;
    uint32_t nz;
    uint32_t n_total;
} ulg_mp_dec_metal_params_t;

_Static_assert(sizeof(ulg_mp_fvm3d_metal_params_t) == 48u, "ulg_mp_fvm3d_metal_params_t must be 48 bytes");
_Static_assert(sizeof(ulg_mp_fvm3d_cell_t) == 32u, "ulg_mp_fvm3d_cell_t must be 32 bytes");
_Static_assert(sizeof(ulg_mp_chem_metal_params_t) == 32u, "ulg_mp_chem_metal_params_t must be 32 bytes");
_Static_assert(sizeof(ulg_mp_chem_metal_cell_t) == 128u, "ulg_mp_chem_metal_cell_t must be 128 bytes");
_Static_assert(sizeof(ulg_mp_nuc_metal_params_t) == 1552u, "ulg_mp_nuc_metal_params_t must be 1552 bytes");
_Static_assert(sizeof(ulg_mp_nuc_group_call_t) == 16u, "ulg_mp_nuc_group_call_t must be 16 bytes");
_Static_assert(sizeof(ulg_mp_dec_metal_params_t) == 16u, "ulg_mp_dec_metal_params_t must be 16 bytes");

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

static const char* const kUlgMpMetalSourceExtra =
"\n"
"/* ==========================================================================\n"
" * Shared 48-bit Ds Comparison & Utility Helpers\n"
" * ======================================================================== */\n"
"\n"
"inline Ds ds_neg(Ds a) { return Ds{-a.hi, -a.lo}; }\n"
"inline bool ds_isfinite(Ds a) { return isfinite(a.hi) && isfinite(a.lo); }\n"
"inline bool ds_lt(Ds a, Ds b) { return (a.hi < b.hi) || (a.hi == b.hi && a.lo < b.lo); }\n"
"inline bool ds_gt(Ds a, Ds b) { return (a.hi > b.hi) || (a.hi == b.hi && a.lo > b.lo); }\n"
"inline bool ds_ge(Ds a, Ds b) { return (a.hi > b.hi) || (a.hi == b.hi && a.lo >= b.lo); }\n"
"inline bool ds_le(Ds a, Ds b) { return (a.hi < b.hi) || (a.hi == b.hi && a.lo <= b.lo); }\n"
"inline Ds ds_abs(Ds a) { return (a.hi < 0.0f || (a.hi == 0.0f && a.lo < 0.0f)) ? ds_neg(a) : a; }\n"
"inline Ds ds_min(Ds a, Ds b) { return ds_lt(a, b) ? a : b; }\n"
"inline Ds ds_max(Ds a, Ds b) { return ds_gt(a, b) ? a : b; }\n"
"inline Ds ds_max0(Ds a) { return ds_gt(a, Ds{0.0f, 0.0f}) ? a : Ds{0.0f, 0.0f}; }\n"
"\n"
"/* ==========================================================================\n"
" * 3. FVM 3D Directional-Split 5-Var HLLC + MUSCL-Hancock + Positivity Limiter\n"
" * ======================================================================== */\n"
"\n"
"struct Fvm3DParams {\n"
"    uint  nx;\n"
"    uint  ny;\n"
"    uint  nz;\n"
"    uint  bc_mode;\n"
"    float dt;\n"
"    float dx;\n"
"    float dy;\n"
"    float dz;\n"
"    float gamma;\n"
"    float cfl_max;\n"
"    float rho_floor;\n"
"    float p_floor;\n"
"};\n"
"\n"
"struct Fvm3DCell {\n"
"    float rho;\n"
"    float mx;\n"
"    float my;\n"
"    float mz;\n"
"    float E;\n"
"    float pad0;\n"
"    float pad1;\n"
"    float pad2;\n"
"};\n"
"\n"
"struct Fvm5 { float v[5]; };\n"
"\n"
"inline uint fvm3d_idx(uint ix, uint iy, uint iz, uint nx, uint ny) {\n"
"    return (iz * ny + iy) * nx + ix;\n"
"}\n"
"\n"
"inline Fvm5 fvm3d_load_perm(\n"
"    device const Fvm3DCell* u_in,\n"
"    uint ix, uint iy, uint iz,\n"
"    int pos_along, uint axis,\n"
"    constant Fvm3DParams& fp\n"
") {\n"
"    uint cx = ix, cy = iy, cz = iz;\n"
"    if (axis == 0u)      cx = fvm_bc_idx(pos_along, int(fp.nx), fp.bc_mode);\n"
"    else if (axis == 1u) cy = fvm_bc_idx(pos_along, int(fp.ny), fp.bc_mode);\n"
"    else                 cz = fvm_bc_idx(pos_along, int(fp.nz), fp.bc_mode);\n"
"    Fvm3DCell c = u_in[fvm3d_idx(cx, cy, cz, fp.nx, fp.ny)];\n"
"    Fvm5 out;\n"
"    out.v[0] = c.rho;\n"
"    if (axis == 0u) {\n"
"        out.v[1] = c.mx; out.v[2] = c.my; out.v[3] = c.mz;\n"
"    } else if (axis == 1u) {\n"
"        out.v[1] = c.my; out.v[2] = c.mx; out.v[3] = c.mz;\n"
"    } else {\n"
"        out.v[1] = c.mz; out.v[2] = c.mx; out.v[3] = c.my;\n"
"    }\n"
"    out.v[4] = c.E;\n"
"    return out;\n"
"}\n"
"\n"
"inline float fvm3d_cons_p(Fvm5 U, float gamma, float rho_floor) {\n"
"    if (!(U.v[0] > rho_floor)) return -1.0f;\n"
"    float ke = 0.5f * (U.v[1]*U.v[1] + U.v[2]*U.v[2] + U.v[3]*U.v[3]) / U.v[0];\n"
"    return (gamma - 1.0f) * (U.v[4] - ke);\n"
"}\n"
"\n"
"inline Fvm5 fvm3d_cons_to_prim(Fvm5 U, constant Fvm3DParams& fp) {\n"
"    float rho = max(U.v[0], fp.rho_floor);\n"
"    float inv_r = 1.0f / rho;\n"
"    float un = U.v[1] * inv_r;\n"
"    float t1 = U.v[2] * inv_r;\n"
"    float t2 = U.v[3] * inv_r;\n"
"    float p  = max((fp.gamma - 1.0f) * (U.v[4] - 0.5f * rho * (un*un + t1*t1 + t2*t2)), fp.p_floor);\n"
"    Fvm5 W;\n"
"    W.v[0] = rho; W.v[1] = un; W.v[2] = t1; W.v[3] = t2; W.v[4] = p;\n"
"    return W;\n"
"}\n"
"\n"
"inline Fvm5 fvm3d_prim_to_cons(Fvm5 W, float gamma) {\n"
"    float ke = 0.5f * W.v[0] * (W.v[1]*W.v[1] + W.v[2]*W.v[2] + W.v[3]*W.v[3]);\n"
"    Fvm5 U;\n"
"    U.v[0] = W.v[0];\n"
"    U.v[1] = W.v[0] * W.v[1];\n"
"    U.v[2] = W.v[0] * W.v[2];\n"
"    U.v[3] = W.v[0] * W.v[3];\n"
"    U.v[4] = W.v[4] / (gamma - 1.0f) + ke;\n"
"    return U;\n"
"}\n"
"\n"
"inline Fvm5 fvm3d_euler_flux(Fvm5 W, float gamma) {\n"
"    float E = W.v[4] / (gamma - 1.0f) + 0.5f * W.v[0] * (W.v[1]*W.v[1] + W.v[2]*W.v[2] + W.v[3]*W.v[3]);\n"
"    Fvm5 F;\n"
"    F.v[0] = W.v[0] * W.v[1];\n"
"    F.v[1] = W.v[0] * W.v[1] * W.v[1] + W.v[4];\n"
"    F.v[2] = W.v[0] * W.v[1] * W.v[2];\n"
"    F.v[3] = W.v[0] * W.v[1] * W.v[3];\n"
"    F.v[4] = (E + W.v[4]) * W.v[1];\n"
"    return F;\n"
"}\n"
"\n"
"inline Fvm5 fvm3d_llf_flux(Fvm5 WL, Fvm5 WR, constant Fvm3DParams& fp) {\n"
"    Fvm5 UL = fvm3d_prim_to_cons(WL, fp.gamma);\n"
"    Fvm5 UR = fvm3d_prim_to_cons(WR, fp.gamma);\n"
"    Fvm5 FL = fvm3d_euler_flux(WL, fp.gamma);\n"
"    Fvm5 FR = fvm3d_euler_flux(WR, fp.gamma);\n"
"    float cL = sqrt(fp.gamma * max(WL.v[4], fp.p_floor) / max(WL.v[0], fp.rho_floor));\n"
"    float cR = sqrt(fp.gamma * max(WR.v[4], fp.p_floor) / max(WR.v[0], fp.rho_floor));\n"
"    float amax = max(abs(WL.v[1]) + cL, abs(WR.v[1]) + cR);\n"
"    Fvm5 out;\n"
"    for (int k = 0; k < 5; ++k) out.v[k] = 0.5f * (FL.v[k] + FR.v[k]) - 0.5f * amax * (UR.v[k] - UL.v[k]);\n"
"    return out;\n"
"}\n"
"\n"
"inline Fvm5 fvm3d_hllc_flux(Fvm5 WL, Fvm5 WR, constant Fvm3DParams& fp) {\n"
"    float rhoL = max(WL.v[0], fp.rho_floor), uL = WL.v[1], pL = max(WL.v[4], fp.p_floor);\n"
"    float rhoR = max(WR.v[0], fp.rho_floor), uR = WR.v[1], pR = max(WR.v[4], fp.p_floor);\n"
"    WL.v[0] = rhoL; WL.v[4] = pL; WR.v[0] = rhoR; WR.v[4] = pR;\n"
"    float cL = sqrt(fp.gamma * pL / rhoL);\n"
"    float cR = sqrt(fp.gamma * pR / rhoR);\n"
"    float SL = min(uL - cL, uR - cR);\n"
"    float SR = max(uL + cL, uR + cR);\n"
"    Fvm5 UL = fvm3d_prim_to_cons(WL, fp.gamma);\n"
"    Fvm5 UR = fvm3d_prim_to_cons(WR, fp.gamma);\n"
"    Fvm5 FL = fvm3d_euler_flux(WL, fp.gamma);\n"
"    Fvm5 FR = fvm3d_euler_flux(WR, fp.gamma);\n"
"    if (SL >= 0.0f) return FL;\n"
"    if (SR <= 0.0f) return FR;\n"
"    float dSL = SL - uL, dSR = SR - uR;\n"
"    float denom = rhoL * dSL - rhoR * dSR;\n"
"    float Sstar = (abs(denom) > 1e-12f)\n"
"        ? ((pR - pL + rhoL * uL * dSL - rhoR * uR * dSR) / denom)\n"
"        : (0.5f * (uL + uR));\n"
"    Sstar = clamp(Sstar, SL, SR);\n"
"    Fvm5 out;\n"
"    if (Sstar >= 0.0f) {\n"
"        float dL = SL - Sstar;\n"
"        if (abs(dL) < 1e-12f || abs(rhoL * dSL) < 1e-18f) return FL;\n"
"        float fac = rhoL * dSL / dL;\n"
"        float eLs = UL.v[4] / rhoL + (Sstar - uL) * (Sstar + pL / (rhoL * dSL));\n"
"        float ULs[5] = { fac, fac * Sstar, fac * WL.v[2], fac * WL.v[3], fac * eLs };\n"
"        for (int k = 0; k < 5; ++k) out.v[k] = FL.v[k] + SL * (ULs[k] - UL.v[k]);\n"
"        return out;\n"
"    }\n"
"    float dR = SR - Sstar;\n"
"    if (abs(dR) < 1e-12f || abs(rhoR * dSR) < 1e-18f) return FR;\n"
"    float fac = rhoR * dSR / dR;\n"
"    float eRs = UR.v[4] / rhoR + (Sstar - uR) * (Sstar + pR / (rhoR * dSR));\n"
"    float URs[5] = { fac, fac * Sstar, fac * WR.v[2], fac * WR.v[3], fac * eRs };\n"
"    for (int k = 0; k < 5; ++k) out.v[k] = FR.v[k] + SR * (URs[k] - UR.v[k]);\n"
"    return out;\n"
"}\n"
"\n"
"inline void fvm3d_reconstruct_cell(\n"
"    device const Fvm3DCell* u_in,\n"
"    uint ix, uint iy, uint iz,\n"
"    int pos_along, uint axis, float lam,\n"
"    constant Fvm3DParams& fp,\n"
"    thread Fvm5& out_wL, thread Fvm5& out_wR\n"
") {\n"
"    Fvm5 wm = fvm3d_cons_to_prim(fvm3d_load_perm(u_in, ix, iy, iz, pos_along - 1, axis, fp), fp);\n"
"    Fvm5 wc = fvm3d_cons_to_prim(fvm3d_load_perm(u_in, ix, iy, iz, pos_along,     axis, fp), fp);\n"
"    Fvm5 wp = fvm3d_cons_to_prim(fvm3d_load_perm(u_in, ix, iy, iz, pos_along + 1, axis, fp), fp);\n"
"    Fvm5 wL, wR;\n"
"    for (int k = 0; k < 5; ++k) {\n"
"        float sl = fvm_vanleer(wc.v[k] - wm.v[k], wp.v[k] - wc.v[k]);\n"
"        wL.v[k] = wc.v[k] - 0.5f * sl;\n"
"        wR.v[k] = wc.v[k] + 0.5f * sl;\n"
"    }\n"
"    wL.v[0] = max(wL.v[0], fp.rho_floor); wL.v[4] = max(wL.v[4], fp.p_floor);\n"
"    wR.v[0] = max(wR.v[0], fp.rho_floor); wR.v[4] = max(wR.v[4], fp.p_floor);\n"
"    Fvm5 UL0 = fvm3d_prim_to_cons(wL, fp.gamma);\n"
"    Fvm5 UR0 = fvm3d_prim_to_cons(wR, fp.gamma);\n"
"    Fvm5 FL0 = fvm3d_euler_flux(wL, fp.gamma);\n"
"    Fvm5 FR0 = fvm3d_euler_flux(wR, fp.gamma);\n"
"    Fvm5 ULh, URh;\n"
"    for (int k = 0; k < 5; ++k) {\n"
"        float dF = 0.5f * lam * (FR0.v[k] - FL0.v[k]);\n"
"        ULh.v[k] = UL0.v[k] - dF;\n"
"        URh.v[k] = UR0.v[k] - dF;\n"
"    }\n"
"    bool okL = (ULh.v[0] > fp.rho_floor) && (fvm3d_cons_p(ULh, fp.gamma, fp.rho_floor) > fp.p_floor);\n"
"    bool okR = (URh.v[0] > fp.rho_floor) && (fvm3d_cons_p(URh, fp.gamma, fp.rho_floor) > fp.p_floor);\n"
"    out_wL = okL ? fvm3d_cons_to_prim(ULh, fp) : wc;\n"
"    out_wR = okR ? fvm3d_cons_to_prim(URh, fp) : wc;\n"
"}\n"
"\n"
"inline float fvm3d_positivity_theta(\n"
"    Fvm5 Ucell, float sign_2lam, Fvm5 F1, Fvm5 F2, constant Fvm3DParams& fp\n"
") {\n"
"    float eps_r = fp.rho_floor * (1.0f + 1e-5f);\n"
"    float eps_p = fp.p_floor   * (1.0f + 1e-5f);\n"
"    Fvm5 U2;\n"
"    for (int k = 0; k < 5; ++k) U2.v[k] = Ucell.v[k] + sign_2lam * F2.v[k];\n"
"    if (U2.v[0] > eps_r && fvm3d_cons_p(U2, fp.gamma, eps_r) > eps_p) return 1.0f;\n"
"    Fvm5 U1;\n"
"    for (int k = 0; k < 5; ++k) U1.v[k] = Ucell.v[k] + sign_2lam * F1.v[k];\n"
"    if (!(U1.v[0] > eps_r && fvm3d_cons_p(U1, fp.gamma, eps_r) > eps_p)) return 0.0f;\n"
"    float hi = 1.0f;\n"
"    if (U2.v[0] <= eps_r) {\n"
"        hi = clamp((U1.v[0] - eps_r) / max(U1.v[0] - U2.v[0], 1e-30f), 0.0f, 1.0f);\n"
"    }\n"
"    Fvm5 Uhi;\n"
"    for (int k = 0; k < 5; ++k) Uhi.v[k] = mix(U1.v[k], U2.v[k], hi);\n"
"    if (Uhi.v[0] > eps_r && fvm3d_cons_p(Uhi, fp.gamma, eps_r) > eps_p) return hi;\n"
"    float lo = 0.0f;\n"
"    for (uint it = 0u; it < 16u; ++it) {\n"
"        float mid = 0.5f * (lo + hi);\n"
"        Fvm5 Um;\n"
"        for (int k = 0; k < 5; ++k) Um.v[k] = mix(U1.v[k], U2.v[k], mid);\n"
"        bool ok = (Um.v[0] > eps_r) && (fvm3d_cons_p(Um, fp.gamma, eps_r) > eps_p);\n"
"        lo = ok ? mid : lo;\n"
"        hi = ok ? hi : mid;\n"
"    }\n"
"    return lo;\n"
"}\n"
"\n"
"inline Fvm5 fvm3d_limited_face_flux(\n"
"    device const Fvm3DCell* u_in,\n"
"    uint ix, uint iy, uint iz,\n"
"    int iL_raw, int iR_raw, uint axis, float lam,\n"
"    constant Fvm3DParams& fp\n"
") {\n"
"    int L = int((axis == 0u) ? fp.nx : ((axis == 1u) ? fp.ny : fp.nz));\n"
"    int cL = int(fvm_bc_idx(iL_raw, L, fp.bc_mode));\n"
"    int cR = int(fvm_bc_idx(iR_raw, L, fp.bc_mode));\n"
"    Fvm5 UL = fvm3d_load_perm(u_in, ix, iy, iz, cL, axis, fp);\n"
"    Fvm5 UR = fvm3d_load_perm(u_in, ix, iy, iz, cR, axis, fp);\n"
"    Fvm5 sLL, sLR, sRL, sRR;\n"
"    fvm3d_reconstruct_cell(u_in, ix, iy, iz, cL, axis, lam, fp, sLL, sLR);\n"
"    fvm3d_reconstruct_cell(u_in, ix, iy, iz, cR, axis, lam, fp, sRL, sRR);\n"
"    Fvm5 F2 = fvm3d_hllc_flux(sLR, sRL, fp);\n"
"    Fvm5 F1 = fvm3d_llf_flux(fvm3d_cons_to_prim(UL, fp), fvm3d_cons_to_prim(UR, fp), fp);\n"
"    float thL = fvm3d_positivity_theta(UL, -2.0f * lam, F1, F2, fp);\n"
"    float thR = fvm3d_positivity_theta(UR,  2.0f * lam, F1, F2, fp);\n"
"    float th = min(thL, thR);\n"
"    Fvm5 out;\n"
"    for (int k = 0; k < 5; ++k) out.v[k] = mix(F1.v[k], F2.v[k], th);\n"
"    return out;\n"
"}\n"
"\n"
"kernel void ulg_mp_fvm_hllc_3d_sweep(\n"
"    constant Fvm3DParams& fp        [[buffer(0)]],\n"
"    device const Fvm3DCell* u_in    [[buffer(1)]],\n"
"    device Fvm3DCell* u_out         [[buffer(2)]],\n"
"    device atomic_uint* flags       [[buffer(3)]],\n"
"    constant uint& axis             [[buffer(4)]],\n"
"    uint tid [[thread_position_in_grid]]\n"
") {\n"
"    uint n_total = fp.nx * fp.ny * fp.nz;\n"
"    if (tid >= n_total) return;\n"
"    uint ix = tid % fp.nx;\n"
"    uint iy = (tid / fp.nx) % fp.ny;\n"
"    uint iz = tid / (fp.nx * fp.ny);\n"
"    Fvm3DCell raw = u_in[tid];\n"
"    if (axis == 0u) {\n"
"        if (!isfinite(raw.rho) || !isfinite(raw.mx) || !isfinite(raw.my) ||\n"
"            !isfinite(raw.mz) || !isfinite(raw.E) || !(raw.rho > fp.rho_floor)) {\n"
"            atomic_fetch_or_explicit(&flags[0], 1u, memory_order_relaxed);\n"
"            u_out[tid] = raw;\n"
"            return;\n"
"        }\n"
"        float vx = raw.mx / raw.rho, vy = raw.my / raw.rho, vz = raw.mz / raw.rho;\n"
"        float p_in = (fp.gamma - 1.0f) * (raw.E - 0.5f * raw.rho * (vx*vx + vy*vy + vz*vz));\n"
"        if (!isfinite(p_in) || !(p_in > fp.p_floor)) {\n"
"            atomic_fetch_or_explicit(&flags[0], 1u, memory_order_relaxed);\n"
"            u_out[tid] = raw;\n"
"            return;\n"
"        }\n"
"        float c = sqrt(fp.gamma * p_in / raw.rho);\n"
"        float cfl_i = fp.dt * ((abs(vx) + c) / fp.dx + (abs(vy) + c) / fp.dy + (abs(vz) + c) / fp.dz);\n"
"        if (!isfinite(cfl_i) || cfl_i > fp.cfl_max) {\n"
"            atomic_fetch_or_explicit(&flags[0], 2u, memory_order_relaxed);\n"
"        } else {\n"
"            atomic_fetch_max_explicit(&flags[1], as_type<uint>(cfl_i), memory_order_relaxed);\n"
"        }\n"
"    }\n"
"    int pos = int((axis == 0u) ? ix : ((axis == 1u) ? iy : iz));\n"
"    float h = (axis == 0u) ? fp.dx : ((axis == 1u) ? fp.dy : fp.dz);\n"
"    float lam = fp.dt / h;\n"
"    Fvm5 Uc = fvm3d_load_perm(u_in, ix, iy, iz, pos, axis, fp);\n"
"    Fvm5 F_left  = fvm3d_limited_face_flux(u_in, ix, iy, iz, pos - 1, pos,     axis, lam, fp);\n"
"    Fvm5 F_right = fvm3d_limited_face_flux(u_in, ix, iy, iz, pos,     pos + 1, axis, lam, fp);\n"
"    Fvm5 Un;\n"
"    for (int k = 0; k < 5; ++k) Un.v[k] = Uc.v[k] - lam * (F_right.v[k] - F_left.v[k]);\n"
"    float p_out = fvm3d_cons_p(Un, fp.gamma, fp.rho_floor);\n"
"    if (!isfinite(Un.v[0]) || !isfinite(Un.v[1]) || !isfinite(Un.v[2]) ||\n"
"        !isfinite(Un.v[3]) || !isfinite(Un.v[4]) ||\n"
"        !(Un.v[0] > fp.rho_floor) || !(p_out > fp.p_floor)) {\n"
"        atomic_fetch_or_explicit(&flags[0], 4u, memory_order_relaxed);\n"
"    }\n"
"    Fvm3DCell out_c;\n"
"    out_c.rho = Un.v[0];\n"
"    if (axis == 0u) {\n"
"        out_c.mx = Un.v[1]; out_c.my = Un.v[2]; out_c.mz = Un.v[3];\n"
"    } else if (axis == 1u) {\n"
"        out_c.my = Un.v[1]; out_c.mx = Un.v[2]; out_c.mz = Un.v[3];\n"
"    } else {\n"
"        out_c.mz = Un.v[1]; out_c.mx = Un.v[2]; out_c.my = Un.v[3];\n"
"    }\n"
"    out_c.E = Un.v[4]; out_c.pad0 = 0.0f; out_c.pad1 = 0.0f; out_c.pad2 = 0.0f;\n"
"    u_out[tid] = out_c;\n"
"}\n"
"\n"
"/* ==========================================================================\n"
" * 4. Batched Stiff Pivoted Rosenbrock-2 Arrhenius 8-Species Chemistry (Ds)\n"
" * ======================================================================== */\n"
"\n"
"struct ChemMetalParams {\n"
"    uint n_cells;\n"
"    uint n_steps;\n"
"    uint pad0;\n"
"    uint pad1;\n"
"    Ds   dt;\n"
"    Ds   gam;\n"
"};\n"
"\n"
"struct ChemMetalCell {\n"
"    Ds   y[8];\n"
"    Ds   kf[3];\n"
"    Ds   kr[3];\n"
"    uint fallback_substeps;\n"
"    uint err_flag;\n"
"    uint pad0;\n"
"    uint pad1;\n"
"};\n"
"\n"
"inline bool chem_ds_solve3x3(const thread Ds M[3][3], const thread Ds rhs[3], thread Ds x[3], float one, float zero) {\n"
"    Ds a[3][4];\n"
"    for (int i = 0; i < 3; ++i) {\n"
"        Ds s = ds_max(ds_abs(M[i][0]), ds_max(ds_abs(M[i][1]), ds_abs(M[i][2])));\n"
"        if (!ds_isfinite(s) || !(s.hi > 1e-34f)) return false;\n"
"        for (int j = 0; j < 3; ++j) a[i][j] = ds_div(M[i][j], s, one, zero);\n"
"        a[i][3] = ds_div(rhs[i], s, one, zero);\n"
"    }\n"
"    for (int col = 0; col < 3; ++col) {\n"
"        int piv = col;\n"
"        Ds best = ds_abs(a[col][col]);\n"
"        for (int r = col + 1; r < 3; ++r) {\n"
"            Ds cand = ds_abs(a[r][col]);\n"
"            if (ds_gt(cand, best)) { best = cand; piv = r; }\n"
"        }\n"
"        if (!ds_isfinite(best) || !(best.hi > 1e-34f)) return false;\n"
"        if (piv != col) {\n"
"            for (int j = col; j < 4; ++j) {\n"
"                Ds t = a[col][j]; a[col][j] = a[piv][j]; a[piv][j] = t;\n"
"            }\n"
"        }\n"
"        for (int r = col + 1; r < 3; ++r) {\n"
"            Ds f = ds_div(a[r][col], a[col][col], one, zero);\n"
"            for (int j = col; j < 4; ++j) {\n"
"                a[r][j] = ds_sub(a[r][j], ds_mul(f, a[col][j], one, zero), one);\n"
"            }\n"
"        }\n"
"    }\n"
"    for (int i = 2; i >= 0; --i) {\n"
"        Ds s = a[i][3];\n"
"        for (int j = i + 1; j < 3; ++j) s = ds_sub(s, ds_mul(a[i][j], x[j], one, zero), one);\n"
"        if (!ds_isfinite(a[i][i]) || a[i][i].hi == 0.0f) return false;\n"
"        x[i] = ds_div(s, a[i][i], one, zero);\n"
"        if (!ds_isfinite(x[i])) return false;\n"
"    }\n"
"    return true;\n"
"}\n"
"\n"
"inline void chem_ds_apply_stoich(const thread Ds y[8], const thread Ds dxi[3], thread Ds out[8], float one, float zero) {\n"
"    Ds TWO = Ds{2.0f, 0.0f};\n"
"    Ds d0_2 = ds_mul(TWO, dxi[0], one, zero);\n"
"    Ds d1_2 = ds_mul(TWO, dxi[1], one, zero);\n"
"    out[0] = ds_sub(y[0], dxi[0], one);\n"
"    out[1] = ds_sub(ds_sub(y[1], d0_2, one), dxi[1], one);\n"
"    out[2] = ds_add(y[2], dxi[0], one);\n"
"    out[3] = ds_sub(ds_add(ds_add(y[3], d0_2, one), d1_2, one), dxi[2], one);\n"
"    out[4] = y[4];\n"
"    out[5] = ds_sub(y[5], dxi[2], one);\n"
"    out[6] = ds_add(y[6], dxi[2], one);\n"
"    out[7] = ds_add(ds_sub(y[7], d1_2, one), dxi[2], one);\n"
"}\n"
"\n"
"inline void chem_ds_eval_rates(const thread Ds y[8], const thread Ds kf[3], const thread Ds kr[3], thread Ds r[3], float one, float zero) {\n"
"    Ds ch4 = ds_max0(y[0]), o2 = ds_max0(y[1]), co2 = ds_max0(y[2]), h2o = ds_max0(y[3]);\n"
"    Ds fe  = ds_max0(y[5]), feo = ds_max0(y[6]), h2 = ds_max0(y[7]);\n"
"    r[0] = ds_sub(ds_mul(kf[0], ds_mul(ch4, o2, one, zero), one, zero),\n"
"                  ds_mul(kr[0], ds_mul(co2, h2o, one, zero), one, zero), one);\n"
"    r[1] = ds_sub(ds_mul(kf[1], ds_mul(h2,  o2, one, zero), one, zero),\n"
"                  ds_mul(kr[1], h2o, one, zero), one);\n"
"    r[2] = ds_sub(ds_mul(kf[2], ds_mul(fe,  h2o, one, zero), one, zero),\n"
"                  ds_mul(kr[2], ds_mul(feo, h2, one, zero), one, zero), one);\n"
"}\n"
"\n"
"inline bool chem_ds_all_nonneg(const thread Ds y[8]) {\n"
"    for (int s = 0; s < 8; ++s) {\n"
"        if (!ds_isfinite(y[s]) || ds_lt(y[s], Ds{0.0f, 0.0f})) return false;\n"
"    }\n"
"    return true;\n"
"}\n"
"\n"
"inline void chem_ds_patankar_damp(const thread Ds y[8], const thread Ds dxi_in[3], thread Ds d[3], float one, float zero) {\n"
"    Ds ZERO = Ds{0.0f, 0.0f}, HALF = Ds{0.5f, 0.0f}, TWO = Ds{2.0f, 0.0f};\n"
"    Ds ONE_M_EPS = ds_sub(Ds{1.0f, 0.0f}, Ds{1e-12f, 0.0f}, one);\n"
"    Ds TINY = Ds{1e-30f, 0.0f};\n"
"    Ds ch4 = ds_max0(y[0]), o2 = ds_max0(y[1]), co2 = ds_max0(y[2]), h2o = ds_max0(y[3]);\n"
"    Ds fe  = ds_max0(y[5]), feo = ds_max0(y[6]), h2 = ds_max0(y[7]);\n"
"    d[0] = ds_max(ds_neg(ds_min(co2, ds_mul(HALF, h2o, one, zero))),\n"
"                  ds_min(dxi_in[0], ds_min(ch4, ds_mul(HALF, o2, one, zero))));\n"
"    d[1] = ds_max(ds_neg(ds_mul(HALF, h2o, one, zero)),\n"
"                  ds_min(dxi_in[1], ds_min(ds_mul(HALF, h2, one, zero), o2)));\n"
"    d[2] = ds_max(ds_neg(ds_min(feo, h2)),\n"
"                  ds_min(dxi_in[2], ds_min(fe, h2o)));\n"
"    for (int pass = 0; pass < 3; ++pass) {\n"
"        Ds d0_2 = ds_mul(TWO, d[0], one, zero);\n"
"        Ds d1_2 = ds_mul(TWO, d[1], one, zero);\n"
"        Ds c_o2 = ds_add(ds_max0(d0_2), ds_max0(d[1]), one);\n"
"        Ds p_o2 = ds_add(ds_max0(ds_neg(d0_2)), ds_max0(ds_neg(d[1])), one);\n"
"        Ds lim_o2 = ds_add(o2, p_o2, one);\n"
"        if (ds_gt(c_o2, lim_o2) && ds_gt(c_o2, TINY)) {\n"
"            Ds sc = ds_mul(ONE_M_EPS, ds_div(lim_o2, c_o2, one, zero), one, zero);\n"
"            if (ds_gt(d[0], ZERO)) d[0] = ds_mul(d[0], sc, one, zero);\n"
"            if (ds_gt(d[1], ZERO)) d[1] = ds_mul(d[1], sc, one, zero);\n"
"        }\n"
"        d0_2 = ds_mul(TWO, d[0], one, zero);\n"
"        d1_2 = ds_mul(TWO, d[1], one, zero);\n"
"        Ds c_h2o = ds_add(ds_add(ds_max0(ds_neg(d0_2)), ds_max0(ds_neg(d1_2)), one), ds_max0(d[2]), one);\n"
"        Ds p_h2o = ds_add(ds_add(ds_max0(d0_2), ds_max0(d1_2), one), ds_max0(ds_neg(d[2])), one);\n"
"        Ds lim_h2o = ds_add(h2o, p_h2o, one);\n"
"        if (ds_gt(c_h2o, lim_h2o) && ds_gt(c_h2o, TINY)) {\n"
"            Ds sc = ds_mul(ONE_M_EPS, ds_div(lim_h2o, c_h2o, one, zero), one, zero);\n"
"            if (ds_lt(d[0], ZERO)) d[0] = ds_mul(d[0], sc, one, zero);\n"
"            if (ds_lt(d[1], ZERO)) d[1] = ds_mul(d[1], sc, one, zero);\n"
"            if (ds_gt(d[2], ZERO)) d[2] = ds_mul(d[2], sc, one, zero);\n"
"        }\n"
"        d1_2 = ds_mul(TWO, d[1], one, zero);\n"
"        Ds c_h2 = ds_add(ds_max0(d1_2), ds_max0(ds_neg(d[2])), one);\n"
"        Ds p_h2 = ds_add(ds_max0(ds_neg(d1_2)), ds_max0(d[2]), one);\n"
"        Ds lim_h2 = ds_add(h2, p_h2, one);\n"
"        if (ds_gt(c_h2, lim_h2) && ds_gt(c_h2, TINY)) {\n"
"            Ds sc = ds_mul(ONE_M_EPS, ds_div(lim_h2, c_h2, one, zero), one, zero);\n"
"            if (ds_gt(d[1], ZERO)) d[1] = ds_mul(d[1], sc, one, zero);\n"
"            if (ds_lt(d[2], ZERO)) d[2] = ds_mul(d[2], sc, one, zero);\n"
"        }\n"
"    }\n"
"    for (int iter = 0; iter < 8; ++iter) {\n"
"        Ds y_chk[8];\n"
"        chem_ds_apply_stoich(y, d, y_chk, one, zero);\n"
"        Ds alpha = Ds{1.0f, 0.0f};\n"
"        bool any_neg = false;\n"
"        for (int s = 0; s < 8; ++s) {\n"
"            if (ds_lt(y_chk[s], ZERO)) {\n"
"                any_neg = true;\n"
"                Ds dy_s = ds_sub(y_chk[s], y[s], one);\n"
"                if (ds_lt(dy_s, Ds{-1e-34f, 0.0f})) {\n"
"                    Ds a = ds_div(ds_neg(y[s]), dy_s, one, zero);\n"
"                    if (ds_lt(a, alpha)) alpha = a;\n"
"                } else {\n"
"                    alpha = ZERO;\n"
"                }\n"
"            }\n"
"        }\n"
"        if (!any_neg) break;\n"
"        if (ds_le(alpha, ZERO)) { d[0] = ZERO; d[1] = ZERO; d[2] = ZERO; break; }\n"
"        alpha = ds_mul(alpha, ONE_M_EPS, one, zero);\n"
"        if (iter >= 2) alpha = ds_mul(alpha, HALF, one, zero);\n"
"        d[0] = ds_mul(d[0], alpha, one, zero);\n"
"        d[1] = ds_mul(d[1], alpha, one, zero);\n"
"        d[2] = ds_mul(d[2], alpha, one, zero);\n"
"    }\n"
"}\n"
"\n"
"kernel void ulg_mp_chem_rosenbrock2_step(\n"
"    constant ChemMetalParams& cp   [[buffer(0)]],\n"
"    device ChemMetalCell* cells    [[buffer(1)]],\n"
"    device atomic_uint* err_flags  [[buffer(2)]],\n"
"    uint cid [[thread_position_in_grid]]\n"
") {\n"
"    if (cid >= cp.n_cells) return;\n"
"    float one  = (cp.n_cells == 0xffffffffu) ? 2.0f : 1.0f;\n"
"    float zero = (cp.n_cells == 0xffffffffu) ? 1.0f : 0.0f;\n"
"    Ds ZERO = Ds{0.0f, 0.0f}, HALF = Ds{0.5f, 0.0f}, ONE = Ds{1.0f, 0.0f};\n"
"    Ds ONE_HALF = Ds{1.5f, 0.0f}, TWO = Ds{2.0f, 0.0f};\n"
"    Ds y[8], kf[3], kr[3];\n"
"    for (int s = 0; s < 8; ++s) y[s] = cells[cid].y[s];\n"
"    for (int k = 0; k < 3; ++k) { kf[k] = cells[cid].kf[k]; kr[k] = cells[cid].kr[k]; }\n"
"    Ds h_nom = cp.dt;\n"
"    Ds gam = cp.gam;\n"
"    Ds rem_eps = ds_mul(Ds{1e-12f, 0.0f}, h_nom, one, zero);\n"
"    Ds ht_min  = ds_mul(Ds{1e-7f, 0.0f}, h_nom, one, zero);\n"
"    uint fb = cells[cid].fallback_substeps;\n"
"    uint local_err = 0u;\n"
"\n"
"    for (uint st = 0u; st < cp.n_steps && local_err == 0u; ++st) {\n"
"        Ds t_rem = h_nom;\n"
"        Ds ht = h_nom;\n"
"        uint halves = 0u;\n"
"        for (uint attempt = 0u; attempt < 32u && ds_gt(t_rem, rem_eps); ++attempt) {\n"
"            if (attempt == 31u || ds_gt(ht, t_rem)) ht = t_rem;\n"
"            Ds ch4 = ds_max0(y[0]), o2 = ds_max0(y[1]), co2 = ds_max0(y[2]), h2o = ds_max0(y[3]);\n"
"            Ds fe  = ds_max0(y[5]), feo = ds_max0(y[6]), h2 = ds_max0(y[7]);\n"
"            Ds J[3][3];\n"
"            J[0][0] = ds_neg(ds_add(ds_mul(kf[0], ds_add(o2, ds_mul(TWO, ch4, one, zero), one), one, zero),\n"
"                                    ds_mul(kr[0], ds_add(h2o, ds_mul(TWO, co2, one, zero), one), one, zero), one));\n"
"            J[0][1] = ds_neg(ds_add(ds_mul(kf[0], ch4, one, zero),\n"
"                                    ds_mul(TWO, ds_mul(kr[0], co2, one, zero), one, zero), one));\n"
"            J[0][2] = ds_mul(kr[0], co2, one, zero);\n"
"            J[1][0] = ds_neg(ds_add(ds_mul(TWO, ds_mul(kf[1], h2, one, zero), one, zero),\n"
"                                    ds_mul(TWO, kr[1], one, zero), one));\n"
"            J[1][1] = ds_neg(ds_add(ds_mul(kf[1], ds_add(ds_mul(TWO, o2, one, zero), h2, one), one, zero),\n"
"                                    ds_mul(TWO, kr[1], one, zero), one));\n"
"            J[1][2] = ds_add(ds_mul(kf[1], o2, one, zero), kr[1], one);\n"
"            J[2][0] = ds_mul(TWO, ds_mul(kf[2], fe, one, zero), one, zero);\n"
"            J[2][1] = ds_mul(TWO, ds_add(ds_mul(kf[2], fe, one, zero), ds_mul(kr[2], feo, one, zero), one), one, zero);\n"
"            J[2][2] = ds_neg(ds_add(ds_mul(kf[2], ds_add(h2o, fe, one), one, zero),\n"
"                                    ds_mul(kr[2], ds_add(h2, feo, one), one, zero), one));\n"
"            for (int a = 0; a < 3; ++a) {\n"
"                for (int b = 0; b < 3; ++b) {\n"
"                    if (!ds_isfinite(J[a][b])) { local_err = 1u; }\n"
"                }\n"
"            }\n"
"            if (local_err != 0u) break;\n"
"            Ds gh = ds_mul(gam, ht, one, zero);\n"
"            Ds M[3][3];\n"
"            for (int a = 0; a < 3; ++a) {\n"
"                for (int b = 0; b < 3; ++b) {\n"
"                    M[a][b] = ds_sub((a == b) ? ONE : ZERO, ds_mul(gh, J[a][b], one, zero), one);\n"
"                }\n"
"            }\n"
"            Ds rn[3], rhs1[3], k1[3];\n"
"            chem_ds_eval_rates(y, kf, kr, rn, one, zero);\n"
"            if (!ds_isfinite(rn[0]) || !ds_isfinite(rn[1]) || !ds_isfinite(rn[2])) { local_err = 1u; break; }\n"
"            for (int k = 0; k < 3; ++k) rhs1[k] = ds_mul(ht, rn[k], one, zero);\n"
"            bool accepted = false;\n"
"            if (chem_ds_solve3x3(M, rhs1, k1, one, zero)) {\n"
"                Ds y1[8];\n"
"                chem_ds_apply_stoich(y, k1, y1, one, zero);\n"
"                if (chem_ds_all_nonneg(y1)) {\n"
"                    Ds r1[3], rhs2[3], k2[3];\n"
"                    chem_ds_eval_rates(y1, kf, kr, r1, one, zero);\n"
"                    for (int k = 0; k < 3; ++k) {\n"
"                        rhs2[k] = ds_sub(ds_mul(ht, r1[k], one, zero), ds_mul(TWO, k1[k], one, zero), one);\n"
"                    }\n"
"                    if (ds_isfinite(r1[0]) && ds_isfinite(r1[1]) && ds_isfinite(r1[2]) &&\n"
"                        chem_ds_solve3x3(M, rhs2, k2, one, zero)) {\n"
"                        Ds dxi[3], y2[8];\n"
"                        for (int k = 0; k < 3; ++k) {\n"
"                            dxi[k] = ds_add(ds_mul(ONE_HALF, k1[k], one, zero), ds_mul(HALF, k2[k], one, zero), one);\n"
"                        }\n"
"                        chem_ds_apply_stoich(y, dxi, y2, one, zero);\n"
"                        if (chem_ds_all_nonneg(y2)) {\n"
"                            for (int s = 0; s < 8; ++s) y[s] = y2[s];\n"
"                            t_rem = ds_sub(t_rem, ht, one);\n"
"                            ht = ds_min(t_rem, ds_mul(ht, TWO, one, zero));\n"
"                            halves = 0u;\n"
"                            accepted = true;\n"
"                        }\n"
"                    }\n"
"                }\n"
"            }\n"
"            if (!accepted) {\n"
"                if (halves < 8u && attempt < 28u && ds_gt(ht, ht_min)) {\n"
"                    ht = ds_mul(ht, HALF, one, zero);\n"
"                    halves++;\n"
"                } else {\n"
"                    Ds h_fb = (attempt >= 31u) ? t_rem : ht;\n"
"                    Ds IE[3][3], rhs_ie[3], dxi_ie[3], dxi_safe[3], y_fb[8];\n"
"                    for (int a = 0; a < 3; ++a) {\n"
"                        for (int b = 0; b < 3; ++b) {\n"
"                            IE[a][b] = ds_sub((a == b) ? ONE : ZERO, ds_mul(h_fb, J[a][b], one, zero), one);\n"
"                            if (!ds_isfinite(IE[a][b])) local_err = 1u;\n"
"                        }\n"
"                        rhs_ie[a] = ds_mul(h_fb, rn[a], one, zero);\n"
"                        if (!ds_isfinite(rhs_ie[a])) local_err = 1u;\n"
"                    }\n"
"                    if (local_err != 0u || !chem_ds_solve3x3(IE, rhs_ie, dxi_ie, one, zero)) {\n"
"                        local_err = 1u; break;\n"
"                    }\n"
"                    chem_ds_patankar_damp(y, dxi_ie, dxi_safe, one, zero);\n"
"                    chem_ds_apply_stoich(y, dxi_safe, y_fb, one, zero);\n"
"                    if (!chem_ds_all_nonneg(y_fb)) { local_err = 1u; break; }\n"
"                    for (int s = 0; s < 8; ++s) y[s] = y_fb[s];\n"
"                    t_rem = ds_sub(t_rem, h_fb, one);\n"
"                    ht = ds_min(t_rem, ds_mul(h_fb, TWO, one, zero));\n"
"                    halves = 0u;\n"
"                    fb++;\n"
"                }\n"
"            }\n"
"        }\n"
"        if (ds_gt(t_rem, rem_eps)) { local_err = 2u; break; }\n"
"    }\n"
"    for (int s = 0; s < 8; ++s) cells[cid].y[s] = y[s];\n"
"    cells[cid].fallback_substeps = fb;\n"
"    cells[cid].err_flag = local_err;\n"
"    if (local_err != 0u) atomic_fetch_or_explicit(&err_flags[0], local_err, memory_order_relaxed);\n"
"}\n"
"\n"
"/* ==========================================================================\n"
" * 5. 6-Group Delayed-Precursor Multigroup Neutronics Kernels (48-bit Ds)\n"
" * ======================================================================== */\n"
"\n"
"struct NucMetalParams {\n"
"    uint n_cells;\n"
"    uint n_groups;\n"
"    uint bc_mode;\n"
"    uint n_colors;\n"
"    uint n_steps;\n"
"    uint pad0;\n"
"    uint pad1;\n"
"    uint pad2;\n"
"    Ds   dx;\n"
"    Ds   dt;\n"
"    Ds   k_scale;\n"
"    Ds   w_fiss;\n"
"    Ds   D[6];\n"
"    Ds   sigma_t[6];\n"
"    Ds   nu_sigma_f[6];\n"
"    Ds   chi[6];\n"
"    Ds   sigma_s[36];\n"
"    Ds   inv_v[6];\n"
"    Ds   beta[6];\n"
"    Ds   lambda[6];\n"
"    Ds   exp_lam[6];\n"
"    Ds   one_m_exp[6];\n"
"    Ds   leak[6];\n"
"    Ds   diag_int_eig[6];\n"
"    Ds   diag_bnd_eig[6];\n"
"    Ds   sor_omega[6];\n"
"    Ds   B_int[36];\n"
"    Ds   B_bnd[36];\n"
"};\n"
"\n"
"struct NucGroupCall {\n"
"    uint group_g;\n"
"    uint color;\n"
"    Ds   scalar_val;\n"
"};\n"
"\n"
"inline Ds nuc_ds_nb_sum(device const Ds* phi, uint c, uint g, uint N, uint bc_mode, float one) {\n"
"    Ds ZERO = Ds{0.0f, 0.0f};\n"
"    if (N <= 1u) return ZERO;\n"
"    if (bc_mode == 1u) {\n"
"        uint cL = (c == 0u) ? (N - 1u) : (c - 1u);\n"
"        uint cR = (c + 1u == N) ? 0u : (c + 1u);\n"
"        return ds_add(phi[cL * 6u + g], phi[cR * 6u + g], one);\n"
"    }\n"
"    Ds s = ZERO;\n"
"    if (c > 0u)      s = ds_add(s, phi[(c - 1u) * 6u + g], one);\n"
"    if (c + 1u < N)  s = ds_add(s, phi[(c + 1u) * 6u + g], one);\n"
"    return s;\n"
"}\n"
"\n"
"kernel void ulg_mp_nuc_fission_source_ds(\n"
"    constant NucMetalParams& np [[buffer(0)]],\n"
"    device const Ds* phi        [[buffer(1)]],\n"
"    device Ds* fiss             [[buffer(2)]],\n"
"    uint c [[thread_position_in_grid]]\n"
") {\n"
"    if (c >= np.n_cells) return;\n"
"    float one  = (np.n_cells == 0xffffffffu) ? 2.0f : 1.0f;\n"
"    float zero = (np.n_cells == 0xffffffffu) ? 1.0f : 0.0f;\n"
"    Ds acc = Ds{0.0f, 0.0f};\n"
"    for (uint g = 0u; g < np.n_groups; ++g) {\n"
"        acc = ds_add(acc, ds_mul(np.nu_sigma_f[g], phi[c * 6u + g], one, zero), one);\n"
"    }\n"
"    fiss[c] = acc;\n"
"}\n"
"\n"
"kernel void ulg_mp_nuc_eig_group_rhs_ds(\n"
"    constant NucMetalParams& np [[buffer(0)]],\n"
"    device const Ds* phi        [[buffer(1)]],\n"
"    device const Ds* fiss       [[buffer(2)]],\n"
"    device Ds* rhs              [[buffer(3)]],\n"
"    constant NucGroupCall& gc   [[buffer(4)]],\n"
"    uint c [[thread_position_in_grid]]\n"
") {\n"
"    if (c >= np.n_cells) return;\n"
"    float one  = (np.n_cells == 0xffffffffu) ? 2.0f : 1.0f;\n"
"    float zero = (np.n_cells == 0xffffffffu) ? 1.0f : 0.0f;\n"
"    uint g = gc.group_g;\n"
"    Ds scat = Ds{0.0f, 0.0f};\n"
"    for (uint gp = 0u; gp < np.n_groups; ++gp) {\n"
"        if (gp != g) {\n"
"            scat = ds_add(scat, ds_mul(np.sigma_s[gp * 6u + g], phi[c * 6u + gp], one, zero), one);\n"
"        }\n"
"    }\n"
"    Ds fsrc = ds_mul(ds_mul(np.chi[g], gc.scalar_val, one, zero), fiss[c], one, zero);\n"
"    rhs[c * 6u + g] = ds_add(scat, fsrc, one);\n"
"}\n"
"\n"
"kernel void ulg_mp_nuc_eig_rbgs_ds(\n"
"    constant NucMetalParams& np [[buffer(0)]],\n"
"    device Ds* phi              [[buffer(1)]],\n"
"    device const Ds* rhs        [[buffer(2)]],\n"
"    constant NucGroupCall& gc   [[buffer(3)]],\n"
"    device atomic_uint* flags   [[buffer(4)]],\n"
"    uint c [[thread_position_in_grid]]\n"
") {\n"
"    if (c >= np.n_cells) return;\n"
"    if (np.n_cells > 1u && (c % np.n_colors) != gc.color) return;\n"
"    float one  = (np.n_cells == 0xffffffffu) ? 2.0f : 1.0f;\n"
"    float zero = (np.n_cells == 0xffffffffu) ? 1.0f : 0.0f;\n"
"    uint g = gc.group_g;\n"
"    bool is_bnd = (np.n_cells > 1u && np.bc_mode != 1u && (c == 0u || c + 1u == np.n_cells));\n"
"    Ds diag = is_bnd ? np.diag_bnd_eig[g] : np.diag_int_eig[g];\n"
"    Ds nb = nuc_ds_nb_sum(phi, c, g, np.n_cells, np.bc_mode, one);\n"
"    Ds num = ds_add(rhs[c * 6u + g], ds_mul(np.leak[g], nb, one, zero), one);\n"
"    if (!ds_isfinite(diag) || diag.hi == 0.0f) {\n"
"        atomic_fetch_or_explicit(&flags[0], 1u, memory_order_relaxed);\n"
"        return;\n"
"    }\n"
"    Ds x_gs = ds_div(num, diag, one, zero);\n"
"    Ds omega = (np.n_cells > 1u) ? np.sor_omega[g] : Ds{1.0f, 0.0f};\n"
"    Ds x_old = phi[c * 6u + g];\n"
"    Ds x_new = ds_add(x_old, ds_mul(omega, ds_sub(x_gs, x_old, one), one, zero), one);\n"
"    if (gc.scalar_val.hi > 0.5f) x_new = ds_max0(x_new);\n"
"    if (!ds_isfinite(x_new)) atomic_fetch_or_explicit(&flags[0], 1u, memory_order_relaxed);\n"
"    phi[c * 6u + g] = x_new;\n"
"}\n"
"\n"
"kernel void ulg_mp_nuc_norm_flux_ds(\n"
"    constant NucMetalParams& np [[buffer(0)]],\n"
"    device Ds* phi              [[buffer(1)]],\n"
"    device Ds* fiss             [[buffer(2)]],\n"
"    constant NucGroupCall& gc   [[buffer(3)]],\n"
"    uint c [[thread_position_in_grid]]\n"
") {\n"
"    if (c >= np.n_cells) return;\n"
"    float one  = (np.n_cells == 0xffffffffu) ? 2.0f : 1.0f;\n"
"    float zero = (np.n_cells == 0xffffffffu) ? 1.0f : 0.0f;\n"
"    Ds fc = Ds{0.0f, 0.0f};\n"
"    for (uint g = 0u; g < np.n_groups; ++g) {\n"
"        Ds v = ds_mul(phi[c * 6u + g], gc.scalar_val, one, zero);\n"
"        phi[c * 6u + g] = v;\n"
"        fc = ds_add(fc, ds_mul(np.nu_sigma_f[g], v, one, zero), one);\n"
"    }\n"
"    fiss[c] = fc;\n"
"}\n"
"\n"
"kernel void ulg_mp_nuc_prec_advance_ds(\n"
"    constant NucMetalParams& np [[buffer(0)]],\n"
"    device const Ds* phi        [[buffer(1)]],\n"
"    device Ds* prec             [[buffer(2)]],\n"
"    uint c [[thread_position_in_grid]]\n"
") {\n"
"    if (c >= np.n_cells) return;\n"
"    float one  = (np.n_cells == 0xffffffffu) ? 2.0f : 1.0f;\n"
"    float zero = (np.n_cells == 0xffffffffu) ? 1.0f : 0.0f;\n"
"    Ds fc = Ds{0.0f, 0.0f};\n"
"    for (uint g = 0u; g < np.n_groups; ++g) {\n"
"        fc = ds_add(fc, ds_mul(np.nu_sigma_f[g], phi[c * 6u + g], one, zero), one);\n"
"    }\n"
"    Ds f_eff = ds_div(fc, np.k_scale, one, zero);\n"
"    Ds pr[6], add_term[6];\n"
"    for (uint i = 0u; i < 6u; ++i) {\n"
"        pr[i] = prec[c * 6u + i];\n"
"        Ds coef = ds_mul(ds_div(np.beta[i], np.lambda[i], one, zero), np.one_m_exp[i], one, zero);\n"
"        add_term[i] = ds_mul(coef, f_eff, one, zero);\n"
"    }\n"
"    for (uint st = 0u; st < np.n_steps; ++st) {\n"
"        for (uint i = 0u; i < 6u; ++i) {\n"
"            pr[i] = ds_add(ds_mul(np.exp_lam[i], pr[i], one, zero), add_term[i], one);\n"
"        }\n"
"    }\n"
"    for (uint i = 0u; i < 6u; ++i) prec[c * 6u + i] = pr[i];\n"
"}\n"
"\n"
"kernel void ulg_mp_nuc_transient_rhs_ds(\n"
"    constant NucMetalParams& np [[buffer(0)]],\n"
"    device const Ds* phi        [[buffer(1)]],\n"
"    device const Ds* prec       [[buffer(2)]],\n"
"    device Ds* rhs              [[buffer(3)]],\n"
"    uint c [[thread_position_in_grid]]\n"
") {\n"
"    if (c >= np.n_cells) return;\n"
"    float one  = (np.n_cells == 0xffffffffu) ? 2.0f : 1.0f;\n"
"    float zero = (np.n_cells == 0xffffffffu) ? 1.0f : 0.0f;\n"
"    Ds s_del = Ds{0.0f, 0.0f};\n"
"    for (uint i = 0u; i < 6u; ++i) {\n"
"        Ds le = ds_mul(np.lambda[i], np.exp_lam[i], one, zero);\n"
"        s_del = ds_add(s_del, ds_mul(le, prec[c * 6u + i], one, zero), one);\n"
"    }\n"
"    for (uint g = 0u; g < np.n_groups; ++g) {\n"
"        Ds tt = ds_div(np.inv_v[g], np.dt, one, zero);\n"
"        rhs[c * 6u + g] = ds_add(ds_mul(tt, phi[c * 6u + g], one, zero),\n"
"                                 ds_mul(np.chi[g], s_del, one, zero), one);\n"
"    }\n"
"}\n"
"\n"
"kernel void ulg_mp_nuc_transient_rbgs_ds(\n"
"    constant NucMetalParams& np [[buffer(0)]],\n"
"    device Ds* phi              [[buffer(1)]],\n"
"    device const Ds* rhs        [[buffer(2)]],\n"
"    constant NucGroupCall& gc   [[buffer(3)]],\n"
"    device atomic_uint* flags   [[buffer(4)]],\n"
"    uint c [[thread_position_in_grid]]\n"
") {\n"
"    if (c >= np.n_cells) return;\n"
"    if (np.n_cells > 1u && (c % np.n_colors) != gc.color) return;\n"
"    float one  = (np.n_cells == 0xffffffffu) ? 2.0f : 1.0f;\n"
"    float zero = (np.n_cells == 0xffffffffu) ? 1.0f : 0.0f;\n"
"    uint G = np.n_groups;\n"
"    bool is_bnd = (np.n_cells > 1u && np.bc_mode != 1u && (c == 0u || c + 1u == np.n_cells));\n"
"    Ds a[6][7];\n"
"    for (uint r = 0u; r < G; ++r) {\n"
"        for (uint col = 0u; col < G; ++col) {\n"
"            a[r][col] = is_bnd ? np.B_bnd[r * 6u + col] : np.B_int[r * 6u + col];\n"
"        }\n"
"        Ds nb = nuc_ds_nb_sum(phi, c, r, np.n_cells, np.bc_mode, one);\n"
"        a[r][G] = ds_add(rhs[c * 6u + r], ds_mul(np.leak[r], nb, one, zero), one);\n"
"    }\n"
"    for (uint col = 0u; col < G; ++col) {\n"
"        uint piv = col;\n"
"        Ds best = ds_abs(a[col][col]);\n"
"        for (uint r = col + 1u; r < G; ++r) {\n"
"            Ds cand = ds_abs(a[r][col]);\n"
"            if (ds_gt(cand, best)) { best = cand; piv = r; }\n"
"        }\n"
"        if (!ds_isfinite(best) || !(best.hi > 1e-34f)) {\n"
"            atomic_fetch_or_explicit(&flags[0], 1u, memory_order_relaxed);\n"
"            return;\n"
"        }\n"
"        if (piv != col) {\n"
"            for (uint j = col; j <= G; ++j) {\n"
"                Ds t = a[col][j]; a[col][j] = a[piv][j]; a[piv][j] = t;\n"
"            }\n"
"        }\n"
"        for (uint r = col + 1u; r < G; ++r) {\n"
"            Ds f = ds_div(a[r][col], a[col][col], one, zero);\n"
"            for (uint j = col; j <= G; ++j) {\n"
"                a[r][j] = ds_sub(a[r][j], ds_mul(f, a[col][j], one, zero), one);\n"
"            }\n"
"        }\n"
"    }\n"
"    Ds sol[6];\n"
"    for (int i = int(G) - 1; i >= 0; --i) {\n"
"        Ds s = a[i][G];\n"
"        for (uint j = uint(i) + 1u; j < G; ++j) s = ds_sub(s, ds_mul(a[i][j], sol[j], one, zero), one);\n"
"        sol[i] = ds_div(s, a[i][i], one, zero);\n"
"        if (!ds_isfinite(sol[i])) atomic_fetch_or_explicit(&flags[0], 1u, memory_order_relaxed);\n"
"    }\n"
"    for (uint g = 0u; g < G; ++g) phi[c * 6u + g] = sol[g];\n"
"}\n"
"\n"
"kernel void ulg_mp_nuc_transient_res_ds(\n"
"    constant NucMetalParams& np [[buffer(0)]],\n"
"    device const Ds* phi        [[buffer(1)]],\n"
"    device const Ds* rhs        [[buffer(2)]],\n"
"    device Ds* res              [[buffer(3)]],\n"
"    uint c [[thread_position_in_grid]]\n"
") {\n"
"    if (c >= np.n_cells) return;\n"
"    float one  = (np.n_cells == 0xffffffffu) ? 2.0f : 1.0f;\n"
"    float zero = (np.n_cells == 0xffffffffu) ? 1.0f : 0.0f;\n"
"    uint G = np.n_groups;\n"
"    bool is_bnd = (np.n_cells > 1u && np.bc_mode != 1u && (c == 0u || c + 1u == np.n_cells));\n"
"    for (uint g = 0u; g < G; ++g) {\n"
"        Ds ax = Ds{0.0f, 0.0f};\n"
"        for (uint gp = 0u; gp < G; ++gp) {\n"
"            Ds bval = is_bnd ? np.B_bnd[g * 6u + gp] : np.B_int[g * 6u + gp];\n"
"            ax = ds_add(ax, ds_mul(bval, phi[c * 6u + gp], one, zero), one);\n"
"        }\n"
"        Ds nb = nuc_ds_nb_sum(phi, c, g, np.n_cells, np.bc_mode, one);\n"
"        ax = ds_sub(ax, ds_mul(np.leak[g], nb, one, zero), one);\n"
"        res[c * 6u + g] = ds_sub(rhs[c * 6u + g], ax, one);\n"
"    }\n"
"}\n"
"\n"
"kernel void ulg_mp_nuc_prec_step_one_ds(\n"
"    constant NucMetalParams& np [[buffer(0)]],\n"
"    device Ds* phi              [[buffer(1)]],\n"
"    device Ds* prec             [[buffer(2)]],\n"
"    device atomic_uint* flags   [[buffer(3)]],\n"
"    uint c [[thread_position_in_grid]]\n"
") {\n"
"    if (c >= np.n_cells) return;\n"
"    float one  = (np.n_cells == 0xffffffffu) ? 2.0f : 1.0f;\n"
"    float zero = (np.n_cells == 0xffffffffu) ? 1.0f : 0.0f;\n"
"    Ds fc = Ds{0.0f, 0.0f};\n"
"    for (uint g = 0u; g < np.n_groups; ++g) {\n"
"        Ds v = phi[c * 6u + g];\n"
"        if (!ds_isfinite(v)) {\n"
"            atomic_fetch_or_explicit(&flags[0], 1u, memory_order_relaxed);\n"
"            return;\n"
"        }\n"
"        v = ds_max0(v);\n"
"        phi[c * 6u + g] = v;\n"
"        fc = ds_add(fc, ds_mul(np.nu_sigma_f[g], v, one, zero), one);\n"
"    }\n"
"    Ds f_eff = ds_div(fc, np.k_scale, one, zero);\n"
"    for (uint i = 0u; i < 6u; ++i) {\n"
"        Ds coef = ds_mul(ds_div(np.beta[i], np.lambda[i], one, zero), np.one_m_exp[i], one, zero);\n"
"        Ds pn = ds_add(ds_mul(np.exp_lam[i], prec[c * 6u + i], one, zero), ds_mul(coef, f_eff, one, zero), one);\n"
"        if (!ds_isfinite(pn)) atomic_fetch_or_explicit(&flags[0], 1u, memory_order_relaxed);\n"
"        prec[c * 6u + i] = pn;\n"
"    }\n"
"}\n"
"\n"
"/* ==========================================================================\n"
" * 6. 10^12:1 3D DEC Anisotropic 7-Point SpMV & RB-GS Smoother (48-bit Ds)\n"
" * ======================================================================== */\n"
"\n"
"struct DecMetalParams {\n"
"    uint nx;\n"
"    uint ny;\n"
"    uint nz;\n"
"    uint n_total;\n"
"};\n"
"\n"
"kernel void ulg_mp_dec_zero_ds(\n"
"    constant DecMetalParams& dp [[buffer(0)]],\n"
"    device Ds* x                [[buffer(1)]],\n"
"    uint id [[thread_position_in_grid]]\n"
") {\n"
"    if (id >= dp.n_total) return;\n"
"    x[id] = Ds{0.0f, 0.0f};\n"
"}\n"
"\n"
"inline Ds dec_ds_apply_row(\n"
"    uint id, uint ix, uint iy, uint iz,\n"
"    constant DecMetalParams& dp,\n"
"    device const Ds* gx, device const Ds* gy, device const Ds* gz, device const Ds* dd,\n"
"    device const Ds* x, float one, float zero\n"
") {\n"
"    uint nx = dp.nx, ny = dp.ny, nz = dp.nz, nxy = nx * ny;\n"
"    Ds xc = x[id];\n"
"    Ds acc = ds_mul(dd[id], xc, one, zero);\n"
"    if (ix > 0u)      { uint nb = id - 1u;  acc = ds_add(acc, ds_mul(gx[nb], ds_sub(xc, x[nb], one), one, zero), one); }\n"
"    if (ix + 1u < nx) { uint nb = id + 1u;  acc = ds_add(acc, ds_mul(gx[id], ds_sub(xc, x[nb], one), one, zero), one); }\n"
"    if (iy > 0u)      { uint nb = id - nx;  acc = ds_add(acc, ds_mul(gy[nb], ds_sub(xc, x[nb], one), one, zero), one); }\n"
"    if (iy + 1u < ny) { uint nb = id + nx;  acc = ds_add(acc, ds_mul(gy[id], ds_sub(xc, x[nb], one), one, zero), one); }\n"
"    if (iz > 0u)      { uint nb = id - nxy; acc = ds_add(acc, ds_mul(gz[nb], ds_sub(xc, x[nb], one), one, zero), one); }\n"
"    if (iz + 1u < nz) { uint nb = id + nxy; acc = ds_add(acc, ds_mul(gz[id], ds_sub(xc, x[nb], one), one, zero), one); }\n"
"    return acc;\n"
"}\n"
"\n"
"kernel void ulg_mp_dec_spmv_ds(\n"
"    constant DecMetalParams& dp  [[buffer(0)]],\n"
"    device const Ds* gx          [[buffer(1)]],\n"
"    device const Ds* gy          [[buffer(2)]],\n"
"    device const Ds* gz          [[buffer(3)]],\n"
"    device const Ds* dd          [[buffer(4)]],\n"
"    device const uchar* bc       [[buffer(5)]],\n"
"    device const Ds* x           [[buffer(6)]],\n"
"    device Ds* out_v             [[buffer(7)]],\n"
"    device atomic_uint* flags    [[buffer(8)]],\n"
"    uint id [[thread_position_in_grid]]\n"
") {\n"
"    if (id >= dp.n_total) return;\n"
"    if (bc[id] != 0u) { out_v[id] = Ds{0.0f, 0.0f}; return; }\n"
"    float one  = (dp.n_total == 0xffffffffu) ? 2.0f : 1.0f;\n"
"    float zero = (dp.n_total == 0xffffffffu) ? 1.0f : 0.0f;\n"
"    uint ix = id % dp.nx;\n"
"    uint iy = (id / dp.nx) % dp.ny;\n"
"    uint iz = id / (dp.nx * dp.ny);\n"
"    Ds acc = dec_ds_apply_row(id, ix, iy, iz, dp, gx, gy, gz, dd, x, one, zero);\n"
"    if (!ds_isfinite(acc)) atomic_fetch_or_explicit(&flags[0], 1u, memory_order_relaxed);\n"
"    out_v[id] = acc;\n"
"}\n"
"\n"
"kernel void ulg_mp_dec_residual_ds(\n"
"    constant DecMetalParams& dp  [[buffer(0)]],\n"
"    device const Ds* gx          [[buffer(1)]],\n"
"    device const Ds* gy          [[buffer(2)]],\n"
"    device const Ds* gz          [[buffer(3)]],\n"
"    device const Ds* dd          [[buffer(4)]],\n"
"    device const uchar* bc       [[buffer(5)]],\n"
"    device const Ds* x           [[buffer(6)]],\n"
"    device const Ds* rhs         [[buffer(7)]],\n"
"    device Ds* res_out           [[buffer(8)]],\n"
"    device atomic_uint* flags    [[buffer(9)]],\n"
"    uint id [[thread_position_in_grid]]\n"
") {\n"
"    if (id >= dp.n_total) return;\n"
"    if (bc[id] != 0u) { res_out[id] = Ds{0.0f, 0.0f}; return; }\n"
"    float one  = (dp.n_total == 0xffffffffu) ? 2.0f : 1.0f;\n"
"    float zero = (dp.n_total == 0xffffffffu) ? 1.0f : 0.0f;\n"
"    uint ix = id % dp.nx;\n"
"    uint iy = (id / dp.nx) % dp.ny;\n"
"    uint iz = id / (dp.nx * dp.ny);\n"
"    Ds ax = dec_ds_apply_row(id, ix, iy, iz, dp, gx, gy, gz, dd, x, one, zero);\n"
"    Ds r  = ds_sub(rhs[id], ax, one);\n"
"    if (!ds_isfinite(r)) atomic_fetch_or_explicit(&flags[0], 1u, memory_order_relaxed);\n"
"    res_out[id] = r;\n"
"}\n"
"\n"
"kernel void ulg_mp_dec_rbgs_ds(\n"
"    constant DecMetalParams& dp  [[buffer(0)]],\n"
"    device const Ds* gx          [[buffer(1)]],\n"
"    device const Ds* gy          [[buffer(2)]],\n"
"    device const Ds* gz          [[buffer(3)]],\n"
"    device const Ds* dd          [[buffer(4)]],\n"
"    device const uchar* bc       [[buffer(5)]],\n"
"    device Ds* x                 [[buffer(6)]],\n"
"    device const Ds* rhs         [[buffer(7)]],\n"
"    constant uint& color         [[buffer(8)]],\n"
"    device atomic_uint* flags    [[buffer(9)]],\n"
"    uint id [[thread_position_in_grid]]\n"
") {\n"
"    if (id >= dp.n_total) return;\n"
"    uint ix = id % dp.nx;\n"
"    uint iy = (id / dp.nx) % dp.ny;\n"
"    uint iz = id / (dp.nx * dp.ny);\n"
"    if (((ix + iy + iz) & 1u) != color) return;\n"
"    if (bc[id] != 0u) return;\n"
"    float one  = (dp.n_total == 0xffffffffu) ? 2.0f : 1.0f;\n"
"    float zero = (dp.n_total == 0xffffffffu) ? 1.0f : 0.0f;\n"
"    uint nx = dp.nx, ny = dp.ny, nz = dp.nz, nxy = nx * ny;\n"
"    Ds diag = dd[id];\n"
"    Ds nb_sum = Ds{0.0f, 0.0f};\n"
"    if (ix > 0u)      { uint nb = id - 1u;  Ds g = gx[nb]; diag = ds_add(diag, g, one); nb_sum = ds_add(nb_sum, ds_mul(g, x[nb], one, zero), one); }\n"
"    if (ix + 1u < nx) { uint nb = id + 1u;  Ds g = gx[id]; diag = ds_add(diag, g, one); nb_sum = ds_add(nb_sum, ds_mul(g, x[nb], one, zero), one); }\n"
"    if (iy > 0u)      { uint nb = id - nx;  Ds g = gy[nb]; diag = ds_add(diag, g, one); nb_sum = ds_add(nb_sum, ds_mul(g, x[nb], one, zero), one); }\n"
"    if (iy + 1u < ny) { uint nb = id + nx;  Ds g = gy[id]; diag = ds_add(diag, g, one); nb_sum = ds_add(nb_sum, ds_mul(g, x[nb], one, zero), one); }\n"
"    if (iz > 0u)      { uint nb = id - nxy; Ds g = gz[nb]; diag = ds_add(diag, g, one); nb_sum = ds_add(nb_sum, ds_mul(g, x[nb], one, zero), one); }\n"
"    if (iz + 1u < nz) { uint nb = id + nxy; Ds g = gz[id]; diag = ds_add(diag, g, one); nb_sum = ds_add(nb_sum, ds_mul(g, x[nb], one, zero), one); }\n"
"    if (ds_gt(diag, Ds{0.0f, 0.0f})) {\n"
"        Ds xn = ds_div(ds_add(rhs[id], nb_sum, one), diag, one, zero);\n"
"        if (!ds_isfinite(xn)) atomic_fetch_or_explicit(&flags[0], 1u, memory_order_relaxed);\n"
"        x[id] = xn;\n"
"    }\n"
"}\n";

/* ---- Process-Wide Metal Multiphysics Context Singleton ---- */

typedef struct ulg_mp_metal_ctx_t {
    int                                  initialized;
    int                                  available;
    char                                 device_name[128];
    __strong id<MTLDevice>               device;
    __strong id<MTLCommandQueue>         queue;
    __strong id<MTLComputePipelineState> pso_fvm_1d;
    __strong id<MTLComputePipelineState> pso_fvm_3d;
    __strong id<MTLComputePipelineState> pso_accel;
    __strong id<MTLComputePipelineState> pso_chem;
    __strong id<MTLComputePipelineState> pso_nuc_fiss;
    __strong id<MTLComputePipelineState> pso_nuc_eig_rhs;
    __strong id<MTLComputePipelineState> pso_nuc_eig_rbgs;
    __strong id<MTLComputePipelineState> pso_nuc_norm;
    __strong id<MTLComputePipelineState> pso_nuc_prec_adv;
    __strong id<MTLComputePipelineState> pso_nuc_tr_rhs;
    __strong id<MTLComputePipelineState> pso_nuc_tr_rbgs;
    __strong id<MTLComputePipelineState> pso_nuc_tr_res;
    __strong id<MTLComputePipelineState> pso_nuc_prec_one;
    __strong id<MTLComputePipelineState> pso_dec_zero;
    __strong id<MTLComputePipelineState> pso_dec_spmv;
    __strong id<MTLComputePipelineState> pso_dec_rbgs;
    __strong id<MTLComputePipelineState> pso_dec_res;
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
        NSString* src = [NSString stringWithFormat:@"%s%s", kUlgMpMetalSource, kUlgMpMetalSourceExtra];
        NSError* err = nil;
        id<MTLLibrary> lib = [dev newLibraryWithSource:src options:opts error:&err];
        if (!lib) return 0;

        NSArray<NSString*>* names = @[
            @"ulg_mp_fvm_hllc_1d_step",
            @"ulg_mp_fvm_hllc_3d_sweep",
            @"ulg_mp_accel_vay_boris_step",
            @"ulg_mp_chem_rosenbrock2_step",
            @"ulg_mp_nuc_fission_source_ds",
            @"ulg_mp_nuc_eig_group_rhs_ds",
            @"ulg_mp_nuc_eig_rbgs_ds",
            @"ulg_mp_nuc_norm_flux_ds",
            @"ulg_mp_nuc_prec_advance_ds",
            @"ulg_mp_nuc_transient_rhs_ds",
            @"ulg_mp_nuc_transient_rbgs_ds",
            @"ulg_mp_nuc_transient_res_ds",
            @"ulg_mp_nuc_prec_step_one_ds",
            @"ulg_mp_dec_zero_ds",
            @"ulg_mp_dec_spmv_ds",
            @"ulg_mp_dec_rbgs_ds",
            @"ulg_mp_dec_residual_ds"
        ];
        NSMutableArray<id<MTLComputePipelineState>>* psos = [NSMutableArray arrayWithCapacity:names.count];
        for (NSString* nm in names) {
            id<MTLFunction> fn = [lib newFunctionWithName:nm];
            if (!fn) return 0;
            id<MTLComputePipelineState> pso = [dev newComputePipelineStateWithFunction:fn error:&err];
            if (!pso) return 0;
            [psos addObject:pso];
        }

        g_mp_metal_ctx.device           = dev;
        g_mp_metal_ctx.queue            = queue;
        g_mp_metal_ctx.pso_fvm_1d       = psos[0];
        g_mp_metal_ctx.pso_fvm_3d       = psos[1];
        g_mp_metal_ctx.pso_accel        = psos[2];
        g_mp_metal_ctx.pso_chem         = psos[3];
        g_mp_metal_ctx.pso_nuc_fiss     = psos[4];
        g_mp_metal_ctx.pso_nuc_eig_rhs  = psos[5];
        g_mp_metal_ctx.pso_nuc_eig_rbgs = psos[6];
        g_mp_metal_ctx.pso_nuc_norm     = psos[7];
        g_mp_metal_ctx.pso_nuc_prec_adv = psos[8];
        g_mp_metal_ctx.pso_nuc_tr_rhs   = psos[9];
        g_mp_metal_ctx.pso_nuc_tr_rbgs  = psos[10];
        g_mp_metal_ctx.pso_nuc_tr_res   = psos[11];
        g_mp_metal_ctx.pso_nuc_prec_one = psos[12];
        g_mp_metal_ctx.pso_dec_zero     = psos[13];
        g_mp_metal_ctx.pso_dec_spmv     = psos[14];
        g_mp_metal_ctx.pso_dec_rbgs     = psos[15];
        g_mp_metal_ctx.pso_dec_res      = psos[16];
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
                    !isfinite(wf[0]) || !isfinite(wf[1]) || !isfinite(wf[2]) ||
                    !isfinite(wf[0] * c) || !isfinite(wf[1] * c) || !isfinite(wf[2] * c)) {
                    status = ULG_ERR_ENVELOPE_EXIT;
                    break;
                }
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
            if (status == ULG_OK) {
                for (uint32_t i = 0u; i < N; ++i) {
                    for (int k = 0; k < 3; ++k) {
                        pos[3u*i + (uint32_t)k]   = ds_unpack_f64(mp[i].x[k]);
                        u_vel[3u*i + (uint32_t)k] = ds_unpack_f64(mp[i].w[k]) * c;
                    }
                    if (gamma_out)    gamma_out[i]    = ds_unpack_f64(mp[i].gamma);
                    if (gamma_m1_out) gamma_m1_out[i] = ds_unpack_f64(mp[i].gamma_m1);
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

/* ============================================================================
 * 3. Live Metal 3.0 3D FVM HLLC + MUSCL-Hancock (5-var directional-split)
 * ========================================================================== */

ulg_status_t ulg_mp_metal_fvm_hllc_3d(
    const ulg_mp_fvm_config_t* cfg,
    double* state_u,
    ulg_mp_fvm_stats_t* out_stats
) {
    if (!cfg || !state_u) return ULG_ERR_INVALID_ARG;
    if (cfg->nx < 2u || cfg->ny < 2u || cfg->nz < 2u ||
        cfg->n_steps == 0u || cfg->n_steps > 1000000u ||
        cfg->bc_mode > 1u) {
        return ULG_ERR_INVALID_ARG;
    }
    uint64_t nxy = (uint64_t)cfg->nx * (uint64_t)cfg->ny;
    if (nxy > 262144ull || nxy * (uint64_t)cfg->nz > 262144ull) {
        return ULG_ERR_INVALID_ARG;
    }
    const uint32_t nx = cfg->nx, ny = cfg->ny, nz = cfg->nz;
    const uint32_t N  = (uint32_t)(nxy * (uint64_t)nz);
    if (cfg->n_cells != 0u && cfg->n_cells != N) return ULG_ERR_INVALID_ARG;

    if (!isfinite(cfg->dx) || cfg->dx <= 0.0 ||
        !isfinite(cfg->dy) || cfg->dy < 0.0 ||
        !isfinite(cfg->dz) || cfg->dz < 0.0 ||
        !isfinite(cfg->dt) || cfg->dt <= 0.0 ||
        !isfinite(cfg->gamma) || cfg->gamma <= 1.0 || cfg->gamma > 10.0 ||
        !isfinite(cfg->cfl_max) || cfg->cfl_max < 0.0 ||
        !isfinite(cfg->rho_floor) || cfg->rho_floor < 0.0 ||
        !isfinite(cfg->p_floor) || cfg->p_floor < 0.0) {
        return ULG_ERR_INVALID_ARG;
    }
    const double dx = cfg->dx;
    const double dy = (cfg->dy > 0.0) ? cfg->dy : cfg->dx;
    const double dz = (cfg->dz > 0.0) ? cfg->dz : cfg->dx;
    const double dt = cfg->dt, gamma = cfg->gamma;
    const double rho_floor = (cfg->rho_floor > 0.0) ? cfg->rho_floor : 1e-8;
    const double p_floor   = (cfg->p_floor   > 0.0) ? cfg->p_floor   : 1e-8;
    const double cfl_max   = (cfg->cfl_max   > 0.0) ? cfg->cfl_max   : ULG_MP_FVM_MAX_CFL;
    if (cfl_max > ULG_MP_FVM_MAX_CFL + 1e-12) return ULG_ERR_INVALID_ARG;

    /* Strict < 64 MiB unified-memory buffer cap */
    const uint64_t params_bytes = (uint64_t)sizeof(ulg_mp_fvm3d_metal_params_t);
    const uint64_t state_bytes  = (uint64_t)N * (uint64_t)sizeof(ulg_mp_fvm3d_cell_t);
    const uint64_t flags_bytes  = 4ull * (uint64_t)sizeof(uint32_t);
    const uint64_t total_bytes  = params_bytes + 2ull * state_bytes + flags_bytes;
    if (total_bytes >= (uint64_t)ULG_MP_MAX_METAL_BUFFER_BYTES) {
        return ULG_ERR_CAPACITY;
    }

    if (gamma - 1.0 < 1e-6 || !((float)gamma > 1.0f) ||
        !mp_metal_f32_nonzero_ok(dx, 1e-30, 1e30) ||
        !mp_metal_f32_nonzero_ok(dy, 1e-30, 1e30) ||
        !mp_metal_f32_nonzero_ok(dz, 1e-30, 1e30) ||
        !mp_metal_f32_nonzero_ok(dt, 1e-30, 1e30) ||
        !mp_metal_f32_nonzero_ok(rho_floor, 1e-30, 1e30) ||
        !mp_metal_f32_nonzero_ok(p_floor, 1e-30, 1e30) ||
        !isfinite((float)(dt / dx)) || !((float)(dt / dx) > 0.0f) ||
        !isfinite((float)(dt / dy)) || !((float)(dt / dy) > 0.0f) ||
        !isfinite((float)(dt / dz)) || !((float)(dt / dz) > 0.0f)) {
        return ULG_ERR_ENVELOPE_EXIT;
    }

    const double cell_vol = dx * dy * dz;
    double mass0 = 0.0, energy0 = 0.0;
    for (uint32_t i = 0u; i < N; ++i) {
        double r  = state_u[5u * i + 0u];
        double mx = state_u[5u * i + 1u];
        double my = state_u[5u * i + 2u];
        double mz = state_u[5u * i + 3u];
        double e  = state_u[5u * i + 4u];
        if (!isfinite(r) || !isfinite(mx) || !isfinite(my) || !isfinite(mz) || !isfinite(e)) {
            return ULG_ERR_INVALID_ARG;
        }
        if (!(r > rho_floor)) return ULG_ERR_ENVELOPE_EXIT;
        double vx = mx / r, vy = my / r, vz = mz / r;
        double p = (gamma - 1.0) * (e - 0.5 * r * (vx*vx + vy*vy + vz*vz));
        if (!isfinite(p) || !(p > p_floor)) return ULG_ERR_ENVELOPE_EXIT;
        double c = sqrt(gamma * p / r);
        double cfl_i = dt * ((fabs(vx) + c) / dx + (fabs(vy) + c) / dy + (fabs(vz) + c) / dz);
        if (!isfinite(cfl_i) || cfl_i > cfl_max) return ULG_ERR_ENVELOPE_EXIT;
        if (fabs(r) > 1e30 || fabs(mx) > 1e30 || fabs(my) > 1e30 || fabs(mz) > 1e30 || fabs(e) > 1e30 ||
            !((float)r > (float)rho_floor)) {
            return ULG_ERR_ENVELOPE_EXIT;
        }
        float rf = (float)r, mxf = (float)mx, myf = (float)my, mzf = (float)mz, ef = (float)e;
        float pf = ((float)gamma - 1.0f) * (ef - 0.5f * (mxf*mxf + myf*myf + mzf*mzf) / rf);
        if (!isfinite(pf) || !(pf > (float)p_floor)) return ULG_ERR_ENVELOPE_EXIT;
        mass0   += r * cell_vol;
        energy0 += e * cell_vol;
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

        ulg_mp_fvm3d_metal_params_t* prm = (ulg_mp_fvm3d_metal_params_t*)buf_params.contents;
        memset(prm, 0, sizeof(*prm));
        prm->nx        = nx;
        prm->ny        = ny;
        prm->nz        = nz;
        prm->bc_mode   = cfg->bc_mode;
        prm->dt        = (float)dt;
        prm->dx        = (float)dx;
        prm->dy        = (float)dy;
        prm->dz        = (float)dz;
        prm->gamma     = (float)gamma;
        prm->cfl_max   = (float)cfl_max;
        prm->rho_floor = (float)rho_floor;
        prm->p_floor   = (float)p_floor;

        ulg_mp_fvm3d_cell_t* ua = (ulg_mp_fvm3d_cell_t*)buf_u_a.contents;
        for (uint32_t i = 0u; i < N; ++i) {
            ua[i].rho  = (float)state_u[5u * i + 0u];
            ua[i].mx   = (float)state_u[5u * i + 1u];
            ua[i].my   = (float)state_u[5u * i + 2u];
            ua[i].mz   = (float)state_u[5u * i + 3u];
            ua[i].E    = (float)state_u[5u * i + 4u];
            ua[i].pad0 = 0.0f; ua[i].pad1 = 0.0f; ua[i].pad2 = 0.0f;
        }
        uint32_t* fl = (uint32_t*)buf_flags.contents;
        memset(fl, 0, (size_t)flags_bytes);

        id<MTLCommandBuffer> cb = [g_mp_metal_ctx.queue commandBuffer];
        id<MTLComputeCommandEncoder> enc = cb ? [cb computeCommandEncoder] : nil;
        if (!cb || !enc) {
            pthread_mutex_unlock(&g_mp_metal_mutex);
            return ULG_ERR_IO;
        }

        id<MTLBuffer> cur_in  = buf_u_a;
        id<MTLBuffer> cur_out = buf_u_b;
        for (uint32_t s = 0u; s < cfg->n_steps; ++s) {
            for (uint32_t axis = 0u; axis < 3u; ++axis) {
                [enc setBuffer:buf_params offset:0 atIndex:0];
                [enc setBuffer:cur_in     offset:0 atIndex:1];
                [enc setBuffer:cur_out    offset:0 atIndex:2];
                [enc setBuffer:buf_flags  offset:0 atIndex:3];
                [enc setBytes:&axis length:sizeof(uint32_t) atIndex:4];
                mp_dispatch_1d(enc, g_mp_metal_ctx.pso_fvm_3d, (NSUInteger)N);
                id<MTLBuffer> tmp = cur_in; cur_in = cur_out; cur_out = tmp;
            }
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

            const ulg_mp_fvm3d_cell_t* uf = (const ulg_mp_fvm3d_cell_t*)cur_in.contents;
            for (uint32_t i = 0u; i < N; ++i) {
                double r  = (double)uf[i].rho;
                double mx = (double)uf[i].mx;
                double my = (double)uf[i].my;
                double mz = (double)uf[i].mz;
                double e  = (double)uf[i].E;
                double ke = 0.5 * (mx*mx + my*my + mz*mz) / fmax(r, 1e-30);
                double p  = (gamma - 1.0) * (e - ke);
                if (!isfinite(r) || !isfinite(mx) || !isfinite(my) || !isfinite(mz) || !isfinite(e) ||
                    !isfinite(p) || !(r > rho_floor) || !(p > p_floor)) {
                    status = ULG_ERR_ENVELOPE_EXIT;
                    break;
                }
                if (r < min_rho) min_rho = r;
                if (p < min_p)   min_p   = p;
                mass1   += r * cell_vol;
                energy1 += e * cell_vol;
            }
            if (status == ULG_OK) {
                for (uint32_t i = 0u; i < N; ++i) {
                    state_u[5u * i + 0u] = (double)uf[i].rho;
                    state_u[5u * i + 1u] = (double)uf[i].mx;
                    state_u[5u * i + 2u] = (double)uf[i].my;
                    state_u[5u * i + 3u] = (double)uf[i].mz;
                    state_u[5u * i + 4u] = (double)uf[i].E;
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

/* ============================================================================
 * 4. Live Metal 3.0 Stiff Pivoted Rosenbrock-2 Arrhenius Chemistry (48-bit Ds)
 * ========================================================================== */

ulg_status_t ulg_mp_metal_chemistry_rosenbrock2(
    const ulg_mp_chem_config_t* cfg,
    double* species,
    ulg_mp_chem_stats_t* out_stats,
    ulg_mp_gpu_exec_stats_t* out_gpu_stats
) {
    if (!cfg || !species) return ULG_ERR_INVALID_ARG;
    if (cfg->n_cells == 0u || cfg->n_cells > 1048576u ||
        cfg->n_steps == 0u || cfg->n_steps > 1000000u ||
        !isfinite(cfg->dt) || cfg->dt <= 0.0) {
        return ULG_ERR_INVALID_ARG;
    }
    if (!cfg->cell_temp_k && (!isfinite(cfg->temp_k) || cfg->temp_k <= 0.0)) {
        return ULG_ERR_INVALID_ARG;
    }
    for (int k = 0; k < 3; ++k) {
        if (!isfinite(cfg->A_pre[k]) || cfg->A_pre[k] < 0.0 ||
            !isfinite(cfg->b_exp[k]) || !isfinite(cfg->Ea_R[k]) ||
            !isfinite(cfg->K_eq_inv[k]) || cfg->K_eq_inv[k] < 0.0) {
            return ULG_ERR_INVALID_ARG;
        }
    }

    const uint32_t N = cfg->n_cells;
    const uint64_t params_bytes = (uint64_t)sizeof(ulg_mp_chem_metal_params_t);
    const uint64_t cells_bytes  = (uint64_t)N * (uint64_t)sizeof(ulg_mp_chem_metal_cell_t);
    const uint64_t flags_bytes  = 4ull * (uint64_t)sizeof(uint32_t);
    const uint64_t total_bytes  = params_bytes + cells_bytes + flags_bytes;
    if (total_bytes >= (uint64_t)ULG_MP_MAX_METAL_BUFFER_BYTES) {
        return ULG_ERR_CAPACITY;
    }

    if (!mp_metal_f32_nonzero_ok(cfg->dt, 1e-30, 1e30)) {
        return ULG_ERR_ENVELOPE_EXIT;
    }

    /* Pre-validate inputs, Arrhenius rates & Ds dynamic range BEFORE allocation */
    double max_kfh = 0.0;
    for (uint32_t c = 0u; c < N; ++c) {
        double T = cfg->cell_temp_k ? cfg->cell_temp_k[c] : cfg->temp_k;
        if (!isfinite(T) || T <= 0.0) return ULG_ERR_INVALID_ARG;
        double ymax = 0.0;
        for (int s = 0; s < 8; ++s) {
            double v = species[(size_t)c * 8u + (size_t)s];
            if (!isfinite(v) || v < 0.0) return ULG_ERR_INVALID_ARG;
            if (!mp_metal_f32_nonzero_ok(v, 1e-30, 1e16)) return ULG_ERR_ENVELOPE_EXIT;
            if (v > ymax) ymax = v;
        }
        for (int k = 0; k < 3; ++k) {
            double kf = cfg->A_pre[k] * pow(T, cfg->b_exp[k]) * exp(-cfg->Ea_R[k] / T);
            double kr = kf * cfg->K_eq_inv[k];
            if (!isfinite(kf) || !isfinite(kr)) return ULG_ERR_ENVELOPE_EXIT;
            if (!mp_metal_f32_nonzero_ok(kf, 1e-30, 1e24) ||
                !mp_metal_f32_nonzero_ok(kr, 1e-30, 1e24)) {
                return ULG_ERR_ENVELOPE_EXIT;
            }
            double scale_prod = fmax(kf, kr) * fmax(ymax, 1.0) * fmax(cfg->dt, 1.0);
            if (!isfinite(scale_prod) || scale_prod > 1e16) return ULG_ERR_ENVELOPE_EXIT;
            double kfh = kf * cfg->dt;
            if (kfh > max_kfh) max_kfh = kfh;
        }
    }

    const uint64_t t_host_start = mp_metal_monotonic_ns();
    pthread_mutex_lock(&g_mp_metal_mutex);
    if (!ensure_mp_metal_locked()) {
        pthread_mutex_unlock(&g_mp_metal_mutex);
        return ULG_ERR_UNAVAILABLE;
    }

    ulg_status_t status = ULG_OK;
    uint64_t gpu_time_ns = 0u;
    uint32_t fb_count = 0u;
    double err_c = 0.0, err_h = 0.0, err_o = 0.0, err_n = 0.0, err_fe = 0.0;
    double min_y = DBL_MAX;

    @autoreleasepool {
        id<MTLDevice> dev = g_mp_metal_ctx.device;
        MTLResourceOptions opts = MTLResourceStorageModeShared;

        id<MTLBuffer> buf_params = [dev newBufferWithLength:(NSUInteger)params_bytes options:opts];
        id<MTLBuffer> buf_cells  = [dev newBufferWithLength:(NSUInteger)cells_bytes  options:opts];
        id<MTLBuffer> buf_flags  = [dev newBufferWithLength:(NSUInteger)flags_bytes  options:opts];
        if (!buf_params || !buf_cells || !buf_flags) {
            pthread_mutex_unlock(&g_mp_metal_mutex);
            return ULG_ERR_OOM;
        }

        ulg_mp_chem_metal_params_t* prm = (ulg_mp_chem_metal_params_t*)buf_params.contents;
        memset(prm, 0, sizeof(*prm));
        prm->n_cells = N;
        prm->dt      = ds_pack_f64(cfg->dt);
        prm->gam     = ds_pack_f64(1.0 - 0.5 * sqrt(2.0));

        ulg_mp_chem_metal_cell_t* mc = (ulg_mp_chem_metal_cell_t*)buf_cells.contents;
        memset(mc, 0, (size_t)cells_bytes);
        for (uint32_t c = 0u; c < N; ++c) {
            double T = cfg->cell_temp_k ? cfg->cell_temp_k[c] : cfg->temp_k;
            for (int s = 0; s < 8; ++s) {
                mc[c].y[s] = ds_pack_f64(species[(size_t)c * 8u + (size_t)s]);
            }
            for (int k = 0; k < 3; ++k) {
                double kf = cfg->A_pre[k] * pow(T, cfg->b_exp[k]) * exp(-cfg->Ea_R[k] / T);
                double kr = kf * cfg->K_eq_inv[k];
                mc[c].kf[k] = ds_pack_f64(kf);
                mc[c].kr[k] = ds_pack_f64(kr);
            }
        }
        uint32_t* fl = (uint32_t*)buf_flags.contents;
        memset(fl, 0, (size_t)flags_bytes);

        /* Chunk steps into <= 500 per command buffer to avoid macOS GPU watchdog */
        uint32_t steps_left = cfg->n_steps;
        while (steps_left > 0u && status == ULG_OK) {
            uint32_t chunk = (steps_left > 500u) ? 500u : steps_left;
            prm->n_steps = chunk;
            id<MTLCommandBuffer> cb = [g_mp_metal_ctx.queue commandBuffer];
            id<MTLComputeCommandEncoder> enc = cb ? [cb computeCommandEncoder] : nil;
            if (!cb || !enc) { status = ULG_ERR_IO; break; }
            [enc setBuffer:buf_params offset:0 atIndex:0];
            [enc setBuffer:buf_cells  offset:0 atIndex:1];
            [enc setBuffer:buf_flags  offset:0 atIndex:2];
            mp_dispatch_1d(enc, g_mp_metal_ctx.pso_chem, (NSUInteger)N);
            [enc endEncoding];
            [cb commit];
            [cb waitUntilCompleted];
            if (cb.status != MTLCommandBufferStatusCompleted) {
                status = ULG_ERR_IO;
                break;
            }
            if (fl[0] != 0u) {
                status = ULG_ERR_ENVELOPE_EXIT;
                break;
            }
            double gs = cb.GPUStartTime, ge = cb.GPUEndTime;
            if (ge > gs && isfinite(gs) && isfinite(ge)) {
                gpu_time_ns += (uint64_t)((ge - gs) * 1.0e9);
            }
            steps_left -= chunk;
        }

        if (status == ULG_OK) {
            for (uint32_t c = 0u; c < N; ++c) {
                double y0[8], y1[8];
                for (int s = 0; s < 8; ++s) {
                    y0[s] = species[(size_t)c * 8u + (size_t)s];
                    y1[s] = ds_unpack_f64(mc[c].y[s]);
                    if (!isfinite(y1[s]) || y1[s] < 0.0) {
                        status = ULG_ERR_ENVELOPE_EXIT;
                        break;
                    }
                    if (y1[s] < min_y) min_y = y1[s];
                }
                if (status != ULG_OK) break;
                fb_count += mc[c].fallback_substeps;

                double C0  = y0[0] + y0[2];
                double H0  = 4.0 * y0[0] + 2.0 * y0[3] + 2.0 * y0[7];
                double O0  = 2.0 * y0[1] + 2.0 * y0[2] + y0[3] + y0[6];
                double N0  = 2.0 * y0[4];
                double Fe0 = y0[5] + y0[6];

                double C1  = y1[0] + y1[2];
                double H1  = 4.0 * y1[0] + 2.0 * y1[3] + 2.0 * y1[7];
                double O1  = 2.0 * y1[1] + 2.0 * y1[2] + y1[3] + y1[6];
                double N1  = 2.0 * y1[4];
                double Fe1 = y1[5] + y1[6];

                if (C0  > 1e-30) err_c  = fmax(err_c,  fabs(C1  - C0)  / C0);
                if (H0  > 1e-30) err_h  = fmax(err_h,  fabs(H1  - H0)  / H0);
                if (O0  > 1e-30) err_o  = fmax(err_o,  fabs(O1  - O0)  / O0);
                if (N0  > 1e-30) err_n  = fmax(err_n,  fabs(N1  - N0)  / N0);
                if (Fe0 > 1e-30) err_fe = fmax(err_fe, fabs(Fe1 - Fe0) / Fe0);
            }
            if (status == ULG_OK) {
                for (uint32_t c = 0u; c < N; ++c) {
                    for (int s = 0; s < 8; ++s) {
                        species[(size_t)c * 8u + (size_t)s] = ds_unpack_f64(mc[c].y[s]);
                    }
                }
            }
        }
    }

    pthread_mutex_unlock(&g_mp_metal_mutex);
    if (status != ULG_OK) return status;

    const uint64_t t_host_end = mp_metal_monotonic_ns();
    if (out_stats) {
        memset(out_stats, 0, sizeof(*out_stats));
        out_stats->steps_executed    = cfg->n_steps;
        out_stats->fallback_substeps = fb_count;
        out_stats->max_stiffness_kfh = max_kfh;
        out_stats->elem_err_c        = err_c;
        out_stats->elem_err_h        = err_h;
        out_stats->elem_err_o        = err_o;
        out_stats->elem_err_n        = err_n;
        out_stats->elem_err_fe       = err_fe;
        out_stats->max_elem_rel_err  = fmax(err_c, fmax(err_h, fmax(err_o, fmax(err_n, err_fe))));
        out_stats->min_concentration = min_y;
    }
    if (out_gpu_stats) {
        memset(out_gpu_stats, 0, sizeof(*out_gpu_stats));
        out_gpu_stats->used_gpu     = 1u;
        out_gpu_stats->gpu_time_ns  = gpu_time_ns;
        out_gpu_stats->host_time_ns = (t_host_end >= t_host_start) ? (t_host_end - t_host_start) : 1u;
    }
    return ULG_OK;
}

/* ============================================================================
 * 5. Live Metal 3.0 6-Group Delayed-Precursor Multigroup Neutronics (48-bit Ds)
 * ========================================================================== */

static int nuc_metal_solve_small_f64(uint32_t G, double M[6][6], double RHS[6][6], uint32_t n_rhs) {
    double a[6][12];
    for (uint32_t i = 0u; i < G; ++i) {
        for (uint32_t j = 0u; j < G; ++j) a[i][j] = M[i][j];
        for (uint32_t j = 0u; j < n_rhs; ++j) a[i][G + j] = RHS[i][j];
    }
    for (uint32_t col = 0u; col < G; ++col) {
        uint32_t piv = col;
        double best = fabs(a[col][col]);
        for (uint32_t r = col + 1u; r < G; ++r) {
            double v = fabs(a[r][col]);
            if (v > best) { best = v; piv = r; }
        }
        if (!(best > 1e-30) || !isfinite(best)) return 0;
        if (piv != col) {
            for (uint32_t j = col; j < G + n_rhs; ++j) {
                double t = a[col][j]; a[col][j] = a[piv][j]; a[piv][j] = t;
            }
        }
        double inv = 1.0 / a[col][col];
        for (uint32_t r = col + 1u; r < G; ++r) {
            double f = a[r][col] * inv;
            for (uint32_t j = col; j < G + n_rhs; ++j) a[r][j] -= f * a[col][j];
        }
    }
    for (int i = (int)G - 1; i >= 0; --i) {
        double inv = 1.0 / a[i][i];
        for (uint32_t k = 0u; k < n_rhs; ++k) {
            double s = a[i][G + k];
            for (uint32_t j = (uint32_t)i + 1u; j < G; ++j) s -= a[i][j] * RHS[j][k];
            RHS[i][k] = s * inv;
        }
    }
    return 1;
}

static int nuc_metal_cpu_block_tridiag(
    uint32_t N, uint32_t G, uint32_t bc_mode,
    const double B_int[6][6], const double B_bnd[6][6], const double off_diag[6],
    const double* rhs_all, double* x_all
) {
    if (N == 1u) {
        double M[6][6], R[6][6];
        memset(M, 0, sizeof(M)); memset(R, 0, sizeof(R));
        for (uint32_t g = 0u; g < G; ++g) {
            for (uint32_t gp = 0u; gp < G; ++gp) M[g][gp] = B_int[g][gp];
            R[g][0] = rhs_all[g];
        }
        if (!nuc_metal_solve_small_f64(G, M, R, 1u)) return 0;
        for (uint32_t g = 0u; g < G; ++g) x_all[g] = R[g][0];
        return 1;
    }
    typedef double mat6_t[6][6];
    typedef double vec6_t[6];
    mat6_t* C_prime = (mat6_t*)calloc((size_t)N, sizeof(mat6_t));
    vec6_t* d_prime = (vec6_t*)calloc((size_t)N, sizeof(vec6_t));
    if (!C_prime || !d_prime) { free(C_prime); free(d_prime); return 0; }

    if (bc_mode != 1u || N == 2u) {
        double off_scale = (bc_mode == 1u && N == 2u) ? 2.0 : 1.0;
        for (uint32_t c = 0u; c < N; ++c) {
            double B_cur[6][6];
            const double (*B_src)[6] = ((c == 0u || c + 1u == N) && bc_mode != 1u) ? B_bnd : B_int;
            for (uint32_t r = 0u; r < G; ++r) {
                for (uint32_t col = 0u; col < G; ++col) {
                    B_cur[r][col] = B_src[r][col];
                    if (c > 0u) B_cur[r][col] -= (off_scale * off_diag[r]) * C_prime[c - 1u][r][col];
                }
            }
            double rhs_d[6][6], C_rhs[6][6];
            memset(rhs_d, 0, sizeof(rhs_d)); memset(C_rhs, 0, sizeof(C_rhs));
            for (uint32_t r = 0u; r < G; ++r) {
                rhs_d[r][0] = rhs_all[(size_t)c * G + r] - (c > 0u ? (off_scale * off_diag[r]) * d_prime[c - 1u][r] : 0.0);
                if (c + 1u < N) C_rhs[r][r] = off_scale * off_diag[r];
            }
            if (!nuc_metal_solve_small_f64(G, B_cur, rhs_d, 1u) ||
                (c + 1u < N && !nuc_metal_solve_small_f64(G, B_cur, C_rhs, G))) {
                free(C_prime); free(d_prime); return 0;
            }
            for (uint32_t r = 0u; r < G; ++r) {
                d_prime[c][r] = rhs_d[r][0];
                if (c + 1u < N) {
                    for (uint32_t col = 0u; col < G; ++col) C_prime[c][r][col] = C_rhs[r][col];
                }
            }
        }
        for (uint32_t r = 0u; r < G; ++r) x_all[(size_t)(N - 1u) * G + r] = d_prime[N - 1u][r];
        for (int64_t c = (int64_t)N - 2; c >= 0; --c) {
            for (uint32_t r = 0u; r < G; ++r) {
                double s = d_prime[c][r];
                for (uint32_t col = 0u; col < G; ++col) s -= C_prime[c][r][col] * x_all[(size_t)(c + 1) * G + col];
                x_all[(size_t)c * G + r] = s;
            }
        }
        free(C_prime); free(d_prime);
        return 1;
    }

    double B0_mod[6][6], BN_mod[6][6];
    for (uint32_t r = 0u; r < G; ++r) {
        for (uint32_t col = 0u; col < G; ++col) { B0_mod[r][col] = B_int[r][col]; BN_mod[r][col] = B_int[r][col]; }
        B0_mod[r][r] -= off_diag[r]; BN_mod[r][r] -= off_diag[r];
    }
    mat6_t* Z_sol = (mat6_t*)calloc((size_t)N, sizeof(mat6_t));
    double* y_sol = (double*)calloc((size_t)N * G, sizeof(double));
    if (!Z_sol || !y_sol) { free(C_prime); free(d_prime); free(Z_sol); free(y_sol); return 0; }
    for (uint32_t c = 0u; c < N; ++c) {
        double B_cur[6][6];
        const double (*B_src)[6] = (c == 0u) ? (const double (*)[6])B0_mod
                                 : ((c + 1u == N) ? (const double (*)[6])BN_mod : B_int);
        for (uint32_t r = 0u; r < G; ++r) {
            for (uint32_t col = 0u; col < G; ++col) {
                B_cur[r][col] = B_src[r][col];
                if (c > 0u) B_cur[r][col] -= off_diag[r] * C_prime[c - 1u][r][col];
            }
        }
        double rhs_y[6][6], rhs_z[6][6], rhs_c[6][6];
        memset(rhs_y, 0, sizeof(rhs_y)); memset(rhs_z, 0, sizeof(rhs_z)); memset(rhs_c, 0, sizeof(rhs_c));
        for (uint32_t r = 0u; r < G; ++r) {
            rhs_y[r][0] = rhs_all[(size_t)c * G + r] - (c > 0u ? off_diag[r] * d_prime[c - 1u][r] : 0.0);
            if (c == 0u || c + 1u == N) rhs_z[r][r] = off_diag[r];
            if (c > 0u) {
                for (uint32_t col = 0u; col < G; ++col) rhs_z[r][col] -= off_diag[r] * Z_sol[c - 1u][r][col];
            }
            if (c + 1u < N) rhs_c[r][r] = off_diag[r];
        }
        if (!nuc_metal_solve_small_f64(G, B_cur, rhs_y, 1u) ||
            !nuc_metal_solve_small_f64(G, B_cur, rhs_z, G) ||
            (c + 1u < N && !nuc_metal_solve_small_f64(G, B_cur, rhs_c, G))) {
            free(C_prime); free(d_prime); free(Z_sol); free(y_sol); return 0;
        }
        for (uint32_t r = 0u; r < G; ++r) {
            d_prime[c][r] = rhs_y[r][0];
            for (uint32_t col = 0u; col < G; ++col) {
                Z_sol[c][r][col] = rhs_z[r][col];
                if (c + 1u < N) C_prime[c][r][col] = rhs_c[r][col];
            }
        }
    }
    for (uint32_t r = 0u; r < G; ++r) y_sol[(size_t)(N - 1u) * G + r] = d_prime[N - 1u][r];
    for (int64_t c = (int64_t)N - 2; c >= 0; --c) {
        for (uint32_t r = 0u; r < G; ++r) {
            double sy = d_prime[c][r];
            for (uint32_t col = 0u; col < G; ++col) {
                sy -= C_prime[c][r][col] * y_sol[(size_t)(c + 1) * G + col];
                for (uint32_t k = 0u; k < G; ++k) Z_sol[c][r][k] -= C_prime[c][r][col] * Z_sol[c + 1][col][k];
            }
            y_sol[(size_t)c * G + r] = sy;
        }
    }
    double Wmat[6][6], Wrhs[6][6];
    memset(Wmat, 0, sizeof(Wmat)); memset(Wrhs, 0, sizeof(Wrhs));
    for (uint32_t r = 0u; r < G; ++r) {
        Wmat[r][r] = 1.0;
        Wrhs[r][0] = y_sol[r] + y_sol[(size_t)(N - 1u) * G + r];
        for (uint32_t col = 0u; col < G; ++col) Wmat[r][col] += Z_sol[0][r][col] + Z_sol[N - 1u][r][col];
    }
    if (!nuc_metal_solve_small_f64(G, Wmat, Wrhs, 1u)) {
        free(C_prime); free(d_prime); free(Z_sol); free(y_sol); return 0;
    }
    for (uint32_t c = 0u; c < N; ++c) {
        for (uint32_t r = 0u; r < G; ++r) {
            double corr = 0.0;
            for (uint32_t k = 0u; k < G; ++k) corr += Z_sol[c][r][k] * Wrhs[k][0];
            x_all[(size_t)c * G + r] = y_sol[(size_t)c * G + r] - corr;
        }
    }
    free(C_prime); free(d_prime); free(Z_sol); free(y_sol);
    return 1;
}

static int nuc_metal_ds_in_range(
    const ulg_mp_neutronics_config_t* cfg,
    const double* phi,
    const double* precursors
) {
    const uint32_t N = cfg->n_cells;
    const uint32_t G = cfg->n_energy_groups;
    if (!mp_metal_f32_nonzero_ok(cfg->dx, 1e-16, 1e16) ||
        !mp_metal_f32_nonzero_ok(cfg->dt, 1e-24, 1e24) ||
        !mp_metal_f32_nonzero_ok(cfg->k_ref, 1e-20, 1e20)) {
        return 0;
    }
    const double inv_dx2 = 1.0 / (cfg->dx * cfg->dx);
    const double half_inv_dx = 0.5 / cfg->dx;
    if (!isfinite(inv_dx2) || !mp_metal_f32_nonzero_ok(inv_dx2, 1e-28, 1e28) ||
        !isfinite(half_inv_dx) || !mp_metal_f32_nonzero_ok(half_inv_dx, 1e-28, 1e28)) {
        return 0;
    }
    for (uint32_t g = 0u; g < G; ++g) {
        if (!mp_metal_f32_nonzero_ok(cfg->D[g], 1e-20, 1e20) ||
            !mp_metal_f32_nonzero_ok(cfg->sigma_t[g], 1e-20, 1e20) ||
            !mp_metal_f32_nonzero_ok(cfg->nu_sigma_f[g], 1e-24, 1e20) ||
            !mp_metal_f32_nonzero_ok(cfg->chi[g], 1e-24, 1e20) ||
            !mp_metal_f32_nonzero_ok(cfg->inv_v[g], 1e-24, 1e20)) {
            return 0;
        }
        for (uint32_t gp = 0u; gp < G; ++gp) {
            if (!mp_metal_f32_nonzero_ok(cfg->sigma_s[g * 6u + gp], 1e-24, 1e20)) return 0;
        }
    }
    double beta_exp_sum = 0.0;
    for (uint32_t i = 0u; i < ULG_MP_NUC_PREC_GROUPS; ++i) {
        if (!mp_metal_f32_nonzero_ok(cfg->beta[i], 1e-24, 1.0) ||
            !mp_metal_f32_nonzero_ok(cfg->lambda[i], 1e-24, 1e20)) {
            return 0;
        }
        beta_exp_sum += cfg->beta[i] * exp(-cfg->lambda[i] * cfg->dt);
    }
    double max_phi = 0.0;
    for (uint32_t c = 0u; c < N; ++c) {
        for (uint32_t g = 0u; g < G; ++g) {
            double v = phi[(size_t)c * G + g];
            if (!mp_metal_f32_nonzero_ok(v, 1e-30, 1e24)) return 0;
            if (v > max_phi) max_phi = v;
        }
        for (uint32_t i = 0u; i < ULG_MP_NUC_PREC_GROUPS; ++i) {
            if (!mp_metal_f32_nonzero_ok(precursors[(size_t)c * 6u + i], 1e-30, 1e24)) return 0;
        }
    }
    const double k_scale_est = (cfg->use_keff_scaling != 0u && cfg->k_ref > 0.0) ? cfg->k_ref : 1.0;
    const double w_fiss = (1.0 - beta_exp_sum) / k_scale_est;
    if (!isfinite(w_fiss) || !mp_metal_f32_nonzero_ok(w_fiss, 1e-28, 1e28)) {
        return 0;
    }
    for (uint32_t g = 0u; g < G; ++g) {
        double leak = cfg->D[g] * inv_dx2;
        double time_term = cfg->inv_v[g] / cfg->dt;
        double leak_phi = leak * max_phi;
        double sigt_phi = cfg->sigma_t[g] * max_phi;
        if (!isfinite(leak) || !mp_metal_f32_nonzero_ok(leak, 1e-28, 1e28) ||
            !isfinite(time_term) || !mp_metal_f32_nonzero_ok(time_term, 1e-28, 1e28) ||
            !isfinite(leak_phi) || !mp_metal_f32_nonzero_ok(leak_phi, 1e-28, 1e28) ||
            !isfinite(sigt_phi) || !mp_metal_f32_nonzero_ok(sigt_phi, 1e-28, 1e28)) {
            return 0;
        }
        if (!isfinite(time_term * max_phi) || fabs(time_term * max_phi) > 1e28 ||
            !isfinite(cfg->nu_sigma_f[g] * max_phi) || fabs(cfg->nu_sigma_f[g] * max_phi) > 1e28) {
            return 0;
        }
        for (uint32_t gp = 0u; gp < G; ++gp) {
            double wf_term = w_fiss * cfg->nu_sigma_f[gp] * cfg->chi[g];
            if (!isfinite(wf_term) || !mp_metal_f32_nonzero_ok(wf_term, 1e-28, 1e28)) {
                return 0;
            }
        }
    }
    return 1;
}

ulg_status_t ulg_mp_metal_neutronics_6group(
    const ulg_mp_neutronics_config_t* cfg,
    double* phi,
    double* precursors,
    ulg_mp_neutronics_stats_t* out_stats,
    ulg_mp_gpu_exec_stats_t* out_gpu_stats
) {
    if (!cfg || !phi || !precursors) return ULG_ERR_INVALID_ARG;
    if (cfg->n_cells == 0u || cfg->n_cells > 65536u ||
        cfg->n_energy_groups == 0u || cfg->n_energy_groups > ULG_MP_NUC_MAX_GROUPS ||
        cfg->n_steps == 0u || cfg->n_steps > 1000000u ||
        cfg->max_power_iters > 100000u ||
        cfg->bc_mode > 2u || cfg->mode > 1u) {
        return ULG_ERR_INVALID_ARG;
    }
    if (!isfinite(cfg->dx) || cfg->dx <= 0.0 || !isfinite(cfg->dt) || cfg->dt <= 0.0 ||
        !isfinite(cfg->k_ref) || cfg->k_ref < 0.0 || !isfinite(cfg->keff_tol) || cfg->keff_tol < 0.0) {
        return ULG_ERR_INVALID_ARG;
    }
    const uint32_t N = cfg->n_cells;
    const uint32_t G = cfg->n_energy_groups;

    /* Strict < 64 MiB buffer cap */
    const uint64_t params_bytes = (uint64_t)sizeof(ulg_mp_nuc_metal_params_t);
    const uint64_t vec6_bytes   = (uint64_t)N * 6ull * (uint64_t)sizeof(ulg_mp_ds_f32_t);
    const uint64_t vec1_bytes   = (uint64_t)N * (uint64_t)sizeof(ulg_mp_ds_f32_t);
    const uint64_t flags_bytes  = 4ull * (uint64_t)sizeof(uint32_t);
    const uint64_t total_bytes  = params_bytes + 4ull * vec6_bytes + vec1_bytes + flags_bytes;
    if (total_bytes >= (uint64_t)ULG_MP_MAX_METAL_BUFFER_BYTES) {
        return ULG_ERR_CAPACITY;
    }

    double chi_sum = 0.0, nusigf_sum = 0.0;
    for (uint32_t g = 0u; g < G; ++g) {
        if (!isfinite(cfg->D[g]) || cfg->D[g] <= 0.0 ||
            !isfinite(cfg->sigma_t[g]) || cfg->sigma_t[g] <= 0.0 ||
            !isfinite(cfg->nu_sigma_f[g]) || cfg->nu_sigma_f[g] < 0.0 ||
            !isfinite(cfg->chi[g]) || cfg->chi[g] < 0.0 ||
            !isfinite(cfg->inv_v[g]) || cfg->inv_v[g] < 0.0) {
            return ULG_ERR_INVALID_ARG;
        }
        for (uint32_t gp = 0u; gp < G; ++gp) {
            double s = cfg->sigma_s[g * 6u + gp];
            if (!isfinite(s) || s < 0.0) return ULG_ERR_INVALID_ARG;
        }
        if (!(cfg->sigma_t[g] - cfg->sigma_s[g * 6u + g] > 1e-15)) return ULG_ERR_INVALID_ARG;
        chi_sum += cfg->chi[g];
        nusigf_sum += cfg->nu_sigma_f[g];
    }
    if (!(chi_sum > 0.0) || !(nusigf_sum > 0.0)) return ULG_ERR_INVALID_ARG;

    double beta_tot = 0.0;
    for (uint32_t i = 0u; i < ULG_MP_NUC_PREC_GROUPS; ++i) {
        if (!isfinite(cfg->beta[i]) || cfg->beta[i] < 0.0 ||
            !isfinite(cfg->lambda[i]) || cfg->lambda[i] <= 0.0) {
            return ULG_ERR_INVALID_ARG;
        }
        beta_tot += cfg->beta[i];
    }
    if (!(beta_tot < 1.0)) return ULG_ERR_INVALID_ARG;

    for (uint32_t c = 0u; c < N; ++c) {
        for (uint32_t g = 0u; g < G; ++g) {
            double v = phi[(size_t)c * G + g];
            if (!isfinite(v) || v < 0.0) return ULG_ERR_INVALID_ARG;
        }
        for (uint32_t i = 0u; i < ULG_MP_NUC_PREC_GROUPS; ++i) {
            double v = precursors[(size_t)c * 6u + i];
            if (!isfinite(v) || v < 0.0) return ULG_ERR_INVALID_ARG;
        }
    }

    if (!nuc_metal_ds_in_range(cfg, phi, precursors)) {
        return ULG_ERR_ENVELOPE_EXIT;
    }

    const uint64_t t_host_start = mp_metal_monotonic_ns();
    pthread_mutex_lock(&g_mp_metal_mutex);
    if (!ensure_mp_metal_locked()) {
        pthread_mutex_unlock(&g_mp_metal_mutex);
        return ULG_ERR_UNAVAILABLE;
    }

    ulg_status_t status = ULG_OK;
    uint64_t gpu_time_ns = 0u;
    double k_eff = 1.0, k_res = 1.0;
    uint32_t power_iters = 0u;
    double max_prec_err = 0.0, tot_fiss = 0.0, tot_phi = 0.0, tot_prec = 0.0;
    double min_phi = DBL_MAX, min_prec = DBL_MAX;

    @autoreleasepool {
        id<MTLDevice> dev = g_mp_metal_ctx.device;
        MTLResourceOptions opts = MTLResourceStorageModeShared;

        id<MTLBuffer> buf_params = [dev newBufferWithLength:(NSUInteger)params_bytes options:opts];
        id<MTLBuffer> buf_phi    = [dev newBufferWithLength:(NSUInteger)vec6_bytes   options:opts];
        id<MTLBuffer> buf_prec   = [dev newBufferWithLength:(NSUInteger)vec6_bytes   options:opts];
        id<MTLBuffer> buf_rhs    = [dev newBufferWithLength:(NSUInteger)vec6_bytes   options:opts];
        id<MTLBuffer> buf_res    = [dev newBufferWithLength:(NSUInteger)vec6_bytes   options:opts];
        id<MTLBuffer> buf_fiss   = [dev newBufferWithLength:(NSUInteger)vec1_bytes   options:opts];
        id<MTLBuffer> buf_flags  = [dev newBufferWithLength:(NSUInteger)flags_bytes  options:opts];
        if (!buf_params || !buf_phi || !buf_prec || !buf_rhs || !buf_res || !buf_fiss || !buf_flags) {
            pthread_mutex_unlock(&g_mp_metal_mutex);
            return ULG_ERR_OOM;
        }

        const double dx = cfg->dx, dt = cfg->dt, inv_dx2 = 1.0 / (dx * dx);
        const uint32_t n_colors = (N > 1u && cfg->bc_mode == 1u && (N & 1u) != 0u) ? 3u : ((N > 1u) ? 2u : 1u);

        ulg_mp_nuc_metal_params_t* prm = (ulg_mp_nuc_metal_params_t*)buf_params.contents;
        memset(prm, 0, sizeof(*prm));
        prm->n_cells  = N;
        prm->n_groups = G;
        prm->bc_mode  = cfg->bc_mode;
        prm->n_colors = n_colors;
        prm->n_steps  = cfg->n_steps;
        prm->dx       = ds_pack_f64(dx);
        prm->dt       = ds_pack_f64(dt);

        uint32_t sweeps_g[6] = { 1u, 1u, 1u, 1u, 1u, 1u };
        for (uint32_t g = 0u; g < G; ++g) {
            double sig_r = cfg->sigma_t[g] - cfg->sigma_s[g * 6u + g];
            double leak  = (N > 1u) ? (cfg->D[g] * inv_dx2) : 0.0;
            double diag_int = sig_r + 2.0 * leak;
            double diag_bnd = sig_r + ((cfg->bc_mode == 0u) ? (2.0 * leak + 0.5 / dx)
                                     : (cfg->bc_mode == 2u) ? (1.0 * leak)
                                     : (2.0 * leak));
            double mu_j = (N > 1u) ? ((2.0 * leak) / diag_int) : 0.0;
            if (N > 1u && cfg->bc_mode == 0u) {
                mu_j *= cos(3.14159265358979323846 / (double)(N + 1u));
            }
            double omega = 1.0;
            if (N > 1u && n_colors == 2u && mu_j > 0.0 && mu_j < 0.999) {
                omega = 2.0 / (1.0 + sqrt(fmax(1e-12, 1.0 - mu_j * mu_j)));
                if (omega > 1.85) omega = 1.85;
            }
            sweeps_g[g] = (N == 1u) ? 1u : (mu_j > 0.85 ? 24u : (mu_j > 0.60 ? 12u : 8u));

            prm->D[g]            = ds_pack_f64(cfg->D[g]);
            prm->sigma_t[g]      = ds_pack_f64(cfg->sigma_t[g]);
            prm->nu_sigma_f[g]   = ds_pack_f64(cfg->nu_sigma_f[g]);
            prm->chi[g]          = ds_pack_f64(cfg->chi[g]);
            prm->inv_v[g]        = ds_pack_f64(cfg->inv_v[g]);
            prm->leak[g]         = ds_pack_f64(leak);
            prm->diag_int_eig[g] = ds_pack_f64(diag_int);
            prm->diag_bnd_eig[g] = ds_pack_f64(diag_bnd);
            prm->sor_omega[g]    = ds_pack_f64(omega);
            for (uint32_t gp = 0u; gp < G; ++gp) {
                prm->sigma_s[g * 6u + gp] = ds_pack_f64(cfg->sigma_s[g * 6u + gp]);
            }
        }

        double exp_lam[6], one_m_exp[6], beta_exp_sum = 0.0;
        for (uint32_t i = 0u; i < ULG_MP_NUC_PREC_GROUPS; ++i) {
            double x = -cfg->lambda[i] * dt;
            exp_lam[i]   = exp(x);
            one_m_exp[i] = -expm1(x);
            beta_exp_sum += cfg->beta[i] * exp_lam[i];
            prm->beta[i]      = ds_pack_f64(cfg->beta[i]);
            prm->lambda[i]    = ds_pack_f64(cfg->lambda[i]);
            prm->exp_lam[i]   = ds_pack_f64(exp_lam[i]);
            prm->one_m_exp[i] = ds_pack_f64(one_m_exp[i]);
        }

        ulg_mp_ds_f32_t* d_phi  = (ulg_mp_ds_f32_t*)buf_phi.contents;
        ulg_mp_ds_f32_t* d_prec = (ulg_mp_ds_f32_t*)buf_prec.contents;
        ulg_mp_ds_f32_t* d_fiss = (ulg_mp_ds_f32_t*)buf_fiss.contents;
        ulg_mp_ds_f32_t* d_rhs  = (ulg_mp_ds_f32_t*)buf_rhs.contents;
        ulg_mp_ds_f32_t* d_res  = (ulg_mp_ds_f32_t*)buf_res.contents;
        uint32_t* fl = (uint32_t*)buf_flags.contents;
        memset(fl, 0, (size_t)flags_bytes);

        /* Stage 1: GPU Power Iteration (multigroup fission/scattering + RB-GS sweeps in Ds) */
        for (uint32_t c = 0u; c < N; ++c) {
            for (uint32_t g = 0u; g < 6u; ++g) {
                d_phi[(size_t)c * 6u + g] = (g < G) ? ds_pack_f64(1.0) : ds_pack_f64(0.0);
            }
        }
        double* fiss_prev = (double*)calloc((size_t)N, sizeof(double));
        if (!fiss_prev) {
            pthread_mutex_unlock(&g_mp_metal_mutex);
            return ULG_ERR_OOM;
        }

        const uint32_t max_it = (cfg->max_power_iters > 0u) ? cfg->max_power_iters : 2000u;
        const double tol_raw = (cfg->keff_tol > 0.0) ? cfg->keff_tol : 1e-14;
        const double tol_gpu = fmax(tol_raw, 1e-11);
        int eig_conv = 0;

        /* Seed initial fission source on GPU */
        {
            id<MTLCommandBuffer> cb = [g_mp_metal_ctx.queue commandBuffer];
            id<MTLComputeCommandEncoder> enc = cb ? [cb computeCommandEncoder] : nil;
            if (!cb || !enc) { status = ULG_ERR_IO; }
            else {
                [enc setBuffer:buf_params offset:0 atIndex:0];
                [enc setBuffer:buf_phi    offset:0 atIndex:1];
                [enc setBuffer:buf_fiss   offset:0 atIndex:2];
                mp_dispatch_1d(enc, g_mp_metal_ctx.pso_nuc_fiss, (NSUInteger)N);
                [enc endEncoding]; [cb commit]; [cb waitUntilCompleted];
                if (cb.status != MTLCommandBufferStatusCompleted) status = ULG_ERR_IO;
                else {
                    double gs = cb.GPUStartTime, ge = cb.GPUEndTime;
                    if (ge > gs && isfinite(gs) && isfinite(ge)) gpu_time_ns += (uint64_t)((ge - gs) * 1.0e9);
                }
            }
        }

        for (uint32_t it = 0u; it < max_it && status == ULG_OK; ++it) {
            power_iters = it + 1u;
            double f_old = 0.0;
            for (uint32_t c = 0u; c < N; ++c) {
                fiss_prev[c] = ds_unpack_f64(d_fiss[c]);
                f_old += fiss_prev[c];
            }
            if (!(f_old > 1e-30) || !isfinite(f_old)) { status = ULG_ERR_ENVELOPE_EXIT; break; }

            id<MTLCommandBuffer> cb = [g_mp_metal_ctx.queue commandBuffer];
            id<MTLComputeCommandEncoder> enc = cb ? [cb computeCommandEncoder] : nil;
            if (!cb || !enc) { status = ULG_ERR_IO; break; }

            for (uint32_t g = 0u; g < G; ++g) {
                ulg_mp_nuc_group_call_t gc;
                memset(&gc, 0, sizeof(gc));
                gc.group_g    = g;
                gc.scalar_val = ds_pack_f64(1.0 / k_eff);
                [enc setBuffer:buf_params offset:0 atIndex:0];
                [enc setBuffer:buf_phi    offset:0 atIndex:1];
                [enc setBuffer:buf_fiss   offset:0 atIndex:2];
                [enc setBuffer:buf_rhs    offset:0 atIndex:3];
                [enc setBytes:&gc length:sizeof(gc) atIndex:4];
                mp_dispatch_1d(enc, g_mp_metal_ctx.pso_nuc_eig_rhs, (NSUInteger)N);

                for (uint32_t sw = 0u; sw < sweeps_g[g]; ++sw) {
                    gc.scalar_val = ds_pack_f64((sw + 1u == sweeps_g[g]) ? 1.0 : 0.0);
                    for (uint32_t col = 0u; col < n_colors; ++col) {
                        gc.color = col;
                        [enc setBuffer:buf_params offset:0 atIndex:0];
                        [enc setBuffer:buf_phi    offset:0 atIndex:1];
                        [enc setBuffer:buf_rhs    offset:0 atIndex:2];
                        [enc setBytes:&gc length:sizeof(gc) atIndex:3];
                        [enc setBuffer:buf_flags  offset:0 atIndex:4];
                        mp_dispatch_1d(enc, g_mp_metal_ctx.pso_nuc_eig_rbgs, (NSUInteger)N);
                    }
                }
            }
            [enc setBuffer:buf_params offset:0 atIndex:0];
            [enc setBuffer:buf_phi    offset:0 atIndex:1];
            [enc setBuffer:buf_fiss   offset:0 atIndex:2];
            mp_dispatch_1d(enc, g_mp_metal_ctx.pso_nuc_fiss, (NSUInteger)N);

            [enc endEncoding]; [cb commit]; [cb waitUntilCompleted];
            if (cb.status != MTLCommandBufferStatusCompleted) { status = ULG_ERR_IO; break; }
            if (fl[0] != 0u) { status = ULG_ERR_ENVELOPE_EXIT; break; }
            double gs = cb.GPUStartTime, ge = cb.GPUEndTime;
            if (ge > gs && isfinite(gs) && isfinite(ge)) gpu_time_ns += (uint64_t)((ge - gs) * 1.0e9);

            double f_new = 0.0;
            for (uint32_t c = 0u; c < N; ++c) f_new += ds_unpack_f64(d_fiss[c]);
            if (!(f_new > 1e-30) || !isfinite(f_new)) { status = ULG_ERR_ENVELOPE_EXIT; break; }

            double k_next = k_eff * (f_new / f_old);
            k_res = fabs(k_next - k_eff);
            k_eff = k_next;
            double norm = (double)N / f_new;

            /* Normalize phi & update fiss on GPU */
            ulg_mp_nuc_group_call_t ngc;
            memset(&ngc, 0, sizeof(ngc));
            ngc.scalar_val = ds_pack_f64(norm);
            id<MTLCommandBuffer> cb2 = [g_mp_metal_ctx.queue commandBuffer];
            id<MTLComputeCommandEncoder> enc2 = cb2 ? [cb2 computeCommandEncoder] : nil;
            if (!cb2 || !enc2) { status = ULG_ERR_IO; break; }
            [enc2 setBuffer:buf_params offset:0 atIndex:0];
            [enc2 setBuffer:buf_phi    offset:0 atIndex:1];
            [enc2 setBuffer:buf_fiss   offset:0 atIndex:2];
            [enc2 setBytes:&ngc length:sizeof(ngc) atIndex:3];
            mp_dispatch_1d(enc2, g_mp_metal_ctx.pso_nuc_norm, (NSUInteger)N);
            [enc2 endEncoding]; [cb2 commit]; [cb2 waitUntilCompleted];
            if (cb2.status != MTLCommandBufferStatusCompleted) { status = ULG_ERR_IO; break; }
            gs = cb2.GPUStartTime; ge = cb2.GPUEndTime;
            if (ge > gs && isfinite(gs) && isfinite(ge)) gpu_time_ns += (uint64_t)((ge - gs) * 1.0e9);

            double max_f_diff = 0.0;
            for (uint32_t c = 0u; c < N; ++c) {
                double fc_new = ds_unpack_f64(d_fiss[c]);
                double df = fabs(fc_new - fiss_prev[c]) / fmax(fabs(fc_new), 1e-30);
                if (df > max_f_diff) max_f_diff = df;
            }
            if (k_res <= tol_gpu && max_f_diff <= fmax(tol_gpu * 10.0, 1e-10) && it >= 2u) {
                eig_conv = 1;
                break;
            }
        }
        free(fiss_prev);

        if (status == ULG_OK && (!eig_conv || !isfinite(k_eff) || !(k_eff > 0.0))) {
            status = ULG_ERR_ENVELOPE_EXIT;
        }

        const double k_scale = (cfg->use_keff_scaling != 0u)
                                   ? ((cfg->k_ref > 0.0) ? cfg->k_ref : k_eff)
                                   : 1.0;
        const double w_fiss = (1.0 - beta_exp_sum) / k_scale;
        if (status == ULG_OK) {
            if (!isfinite(k_scale) || !mp_metal_f32_nonzero_ok(k_scale, 1e-28, 1e28) ||
                !isfinite(w_fiss) || !mp_metal_f32_nonzero_ok(w_fiss, 1e-28, 1e28)) {
                status = ULG_ERR_ENVELOPE_EXIT;
            }
            for (uint32_t g = 0u; g < G && status == ULG_OK; ++g) {
                for (uint32_t gp = 0u; gp < G; ++gp) {
                    double wf_term = w_fiss * cfg->nu_sigma_f[gp] * cfg->chi[g];
                    if (!isfinite(wf_term) || !mp_metal_f32_nonzero_ok(wf_term, 1e-28, 1e28)) {
                        status = ULG_ERR_ENVELOPE_EXIT;
                        break;
                    }
                }
            }
        }
        prm->k_scale = ds_pack_f64(k_scale);
        prm->w_fiss  = ds_pack_f64(w_fiss);

        /* Load initial precursors into shared GPU buffer */
        for (uint32_t c = 0u; c < N; ++c) {
            for (uint32_t i = 0u; i < 6u; ++i) {
                d_prec[(size_t)c * 6u + i] = ds_pack_f64(precursors[(size_t)c * 6u + i]);
            }
        }

        if (status == ULG_OK && cfg->mode == ULG_MP_NUC_MODE_EIGENVALUE_PREC) {
            /* buf_phi already holds converged eigenmode; advance all n_steps of 6 precursors on GPU */
            uint32_t steps_left = cfg->n_steps;
            while (steps_left > 0u && status == ULG_OK) {
                uint32_t chunk = (steps_left > 5000u) ? 5000u : steps_left;
                prm->n_steps = chunk;
                id<MTLCommandBuffer> cb = [g_mp_metal_ctx.queue commandBuffer];
                id<MTLComputeCommandEncoder> enc = cb ? [cb computeCommandEncoder] : nil;
                if (!cb || !enc) { status = ULG_ERR_IO; break; }
                [enc setBuffer:buf_params offset:0 atIndex:0];
                [enc setBuffer:buf_phi    offset:0 atIndex:1];
                [enc setBuffer:buf_prec   offset:0 atIndex:2];
                mp_dispatch_1d(enc, g_mp_metal_ctx.pso_nuc_prec_adv, (NSUInteger)N);
                [enc endEncoding]; [cb commit]; [cb waitUntilCompleted];
                if (cb.status != MTLCommandBufferStatusCompleted) { status = ULG_ERR_IO; break; }
                double gs = cb.GPUStartTime, ge = cb.GPUEndTime;
                if (ge > gs && isfinite(gs) && isfinite(ge)) gpu_time_ns += (uint64_t)((ge - gs) * 1.0e9);
                steps_left -= chunk;
            }
        } else if (status == ULG_OK) {
            /* MODE_TRANSIENT: load caller's initial phi, assemble B_int/B_bnd */
            for (uint32_t c = 0u; c < N; ++c) {
                for (uint32_t g = 0u; g < 6u; ++g) {
                    d_phi[(size_t)c * 6u + g] = (g < G) ? ds_pack_f64(phi[(size_t)c * G + g]) : ds_pack_f64(0.0);
                }
            }
            double B_int[6][6], B_bnd[6][6], off_diag[6];
            memset(B_int, 0, sizeof(B_int)); memset(B_bnd, 0, sizeof(B_bnd)); memset(off_diag, 0, sizeof(off_diag));
            for (uint32_t g = 0u; g < G; ++g) {
                double sig_r = cfg->sigma_t[g] - cfg->sigma_s[g * 6u + g];
                double leak  = (N > 1u) ? (cfg->D[g] * inv_dx2) : 0.0;
                double time_term = cfg->inv_v[g] / dt;
                double bc_int = 2.0 * leak;
                double bc_bnd = (cfg->bc_mode == 0u) ? (2.0 * leak + 0.5 / dx)
                              : (cfg->bc_mode == 2u) ? (1.0 * leak)
                              : (2.0 * leak);
                off_diag[g] = -leak;
                for (uint32_t gp = 0u; gp < G; ++gp) {
                    double m_val = -cfg->chi[g] * w_fiss * cfg->nu_sigma_f[gp];
                    if (gp != g) m_val -= cfg->sigma_s[gp * 6u + g];
                    B_int[g][gp] = m_val;
                    B_bnd[g][gp] = m_val;
                }
                B_int[g][g] += sig_r + time_term + bc_int;
                B_bnd[g][g] += sig_r + time_term + bc_bnd;
                for (uint32_t gp = 0u; gp < G; ++gp) {
                    prm->B_int[g * 6u + gp] = ds_pack_f64(B_int[g][gp]);
                    prm->B_bnd[g * 6u + gp] = ds_pack_f64(B_bnd[g][gp]);
                }
            }

            if (N == 1u) {
                /* Point kinetics: 100% GPU batched transient steps */
                uint32_t steps_left = cfg->n_steps;
                while (steps_left > 0u && status == ULG_OK) {
                    uint32_t chunk = (steps_left > 500u) ? 500u : steps_left;
                    id<MTLCommandBuffer> cb = [g_mp_metal_ctx.queue commandBuffer];
                    id<MTLComputeCommandEncoder> enc = cb ? [cb computeCommandEncoder] : nil;
                    if (!cb || !enc) { status = ULG_ERR_IO; break; }
                    ulg_mp_nuc_group_call_t gc;
                    memset(&gc, 0, sizeof(gc));
                    for (uint32_t s = 0u; s < chunk; ++s) {
                        [enc setBuffer:buf_params offset:0 atIndex:0];
                        [enc setBuffer:buf_phi    offset:0 atIndex:1];
                        [enc setBuffer:buf_prec   offset:0 atIndex:2];
                        [enc setBuffer:buf_rhs    offset:0 atIndex:3];
                        mp_dispatch_1d(enc, g_mp_metal_ctx.pso_nuc_tr_rhs, 1u);

                        [enc setBuffer:buf_params offset:0 atIndex:0];
                        [enc setBuffer:buf_phi    offset:0 atIndex:1];
                        [enc setBuffer:buf_rhs    offset:0 atIndex:2];
                        [enc setBytes:&gc length:sizeof(gc) atIndex:3];
                        [enc setBuffer:buf_flags  offset:0 atIndex:4];
                        mp_dispatch_1d(enc, g_mp_metal_ctx.pso_nuc_tr_rbgs, 1u);

                        [enc setBuffer:buf_params offset:0 atIndex:0];
                        [enc setBuffer:buf_phi    offset:0 atIndex:1];
                        [enc setBuffer:buf_prec   offset:0 atIndex:2];
                        [enc setBuffer:buf_flags  offset:0 atIndex:3];
                        mp_dispatch_1d(enc, g_mp_metal_ctx.pso_nuc_prec_one, 1u);
                    }
                    [enc endEncoding]; [cb commit]; [cb waitUntilCompleted];
                    if (cb.status != MTLCommandBufferStatusCompleted) { status = ULG_ERR_IO; break; }
                    if (fl[0] != 0u) { status = ULG_ERR_ENVELOPE_EXIT; break; }
                    double gs = cb.GPUStartTime, ge = cb.GPUEndTime;
                    if (ge > gs && isfinite(gs) && isfinite(ge)) gpu_time_ns += (uint64_t)((ge - gs) * 1.0e9);
                    steps_left -= chunk;
                }
            } else {
                /* 1D slab transient: GPU RHS + GPU Block-RBGS + unified-memory defect correction + GPU exp precursors */
                double* res_f64 = (double*)malloc((size_t)N * G * sizeof(double));
                double* corr_f64 = (double*)malloc((size_t)N * G * sizeof(double));
                if (!res_f64 || !corr_f64) {
                    free(res_f64); free(corr_f64);
                    status = ULG_ERR_OOM;
                } else {
                    for (uint32_t st = 0u; st < cfg->n_steps && status == ULG_OK; ++st) {
                        id<MTLCommandBuffer> cb = [g_mp_metal_ctx.queue commandBuffer];
                        id<MTLComputeCommandEncoder> enc = cb ? [cb computeCommandEncoder] : nil;
                        if (!cb || !enc) { status = ULG_ERR_IO; break; }
                        if (st > 0u) {
                            [enc setBuffer:buf_params offset:0 atIndex:0];
                            [enc setBuffer:buf_phi    offset:0 atIndex:1];
                            [enc setBuffer:buf_prec   offset:0 atIndex:2];
                            [enc setBuffer:buf_flags  offset:0 atIndex:3];
                            mp_dispatch_1d(enc, g_mp_metal_ctx.pso_nuc_prec_one, (NSUInteger)N);
                        }
                        [enc setBuffer:buf_params offset:0 atIndex:0];
                        [enc setBuffer:buf_phi    offset:0 atIndex:1];
                        [enc setBuffer:buf_prec   offset:0 atIndex:2];
                        [enc setBuffer:buf_rhs    offset:0 atIndex:3];
                        mp_dispatch_1d(enc, g_mp_metal_ctx.pso_nuc_tr_rhs, (NSUInteger)N);

                        ulg_mp_nuc_group_call_t gc;
                        memset(&gc, 0, sizeof(gc));
                        for (uint32_t sw = 0u; sw < 4u; ++sw) {
                            for (uint32_t col = 0u; col < n_colors; ++col) {
                                gc.color = col;
                                [enc setBuffer:buf_params offset:0 atIndex:0];
                                [enc setBuffer:buf_phi    offset:0 atIndex:1];
                                [enc setBuffer:buf_rhs    offset:0 atIndex:2];
                                [enc setBytes:&gc length:sizeof(gc) atIndex:3];
                                [enc setBuffer:buf_flags  offset:0 atIndex:4];
                                mp_dispatch_1d(enc, g_mp_metal_ctx.pso_nuc_tr_rbgs, (NSUInteger)N);
                            }
                        }
                        [enc setBuffer:buf_params offset:0 atIndex:0];
                        [enc setBuffer:buf_phi    offset:0 atIndex:1];
                        [enc setBuffer:buf_rhs    offset:0 atIndex:2];
                        [enc setBuffer:buf_res    offset:0 atIndex:3];
                        mp_dispatch_1d(enc, g_mp_metal_ctx.pso_nuc_tr_res, (NSUInteger)N);

                        [enc endEncoding]; [cb commit]; [cb waitUntilCompleted];
                        if (cb.status != MTLCommandBufferStatusCompleted) { status = ULG_ERR_IO; break; }
                        if (fl[0] != 0u) { status = ULG_ERR_ENVELOPE_EXIT; break; }
                        double gs = cb.GPUStartTime, ge = cb.GPUEndTime;
                        if (ge > gs && isfinite(gs) && isfinite(ge)) gpu_time_ns += (uint64_t)((ge - gs) * 1.0e9);

                        double res_n2 = 0.0, rhs_n2 = 0.0;
                        for (uint32_t c = 0u; c < N; ++c) {
                            for (uint32_t g = 0u; g < G; ++g) {
                                double rv = ds_unpack_f64(d_res[(size_t)c * 6u + g]);
                                double bv = ds_unpack_f64(d_rhs[(size_t)c * 6u + g]);
                                res_f64[(size_t)c * G + g] = rv;
                                res_n2 += rv * rv;
                                rhs_n2 += bv * bv;
                            }
                        }
                        if (!isfinite(res_n2)) { status = ULG_ERR_ENVELOPE_EXIT; break; }
                        if (sqrt(res_n2) > 1e-11 * fmax(sqrt(rhs_n2), 1e-30)) {
                            if (!nuc_metal_cpu_block_tridiag(N, G, cfg->bc_mode, B_int, B_bnd, off_diag, res_f64, corr_f64)) {
                                status = ULG_ERR_ENVELOPE_EXIT;
                                break;
                            }
                            for (uint32_t c = 0u; c < N; ++c) {
                                for (uint32_t g = 0u; g < G; ++g) {
                                    double v = ds_unpack_f64(d_phi[(size_t)c * 6u + g]) + corr_f64[(size_t)c * G + g];
                                    if (!isfinite(v)) { status = ULG_ERR_ENVELOPE_EXIT; break; }
                                    d_phi[(size_t)c * 6u + g] = ds_pack_f64(v);
                                }
                                if (status != ULG_OK) break;
                            }
                        }
                    }
                    free(res_f64); free(corr_f64);

                    if (status == ULG_OK) {
                        /* Final step precursor exponential update on GPU */
                        id<MTLCommandBuffer> cb = [g_mp_metal_ctx.queue commandBuffer];
                        id<MTLComputeCommandEncoder> enc = cb ? [cb computeCommandEncoder] : nil;
                        if (!cb || !enc) { status = ULG_ERR_IO; }
                        else {
                            [enc setBuffer:buf_params offset:0 atIndex:0];
                            [enc setBuffer:buf_phi    offset:0 atIndex:1];
                            [enc setBuffer:buf_prec   offset:0 atIndex:2];
                            [enc setBuffer:buf_flags  offset:0 atIndex:3];
                            mp_dispatch_1d(enc, g_mp_metal_ctx.pso_nuc_prec_one, (NSUInteger)N);
                            [enc endEncoding]; [cb commit]; [cb waitUntilCompleted];
                            if (cb.status != MTLCommandBufferStatusCompleted) status = ULG_ERR_IO;
                            else if (fl[0] != 0u) status = ULG_ERR_ENVELOPE_EXIT;
                            else {
                                double gs = cb.GPUStartTime, ge = cb.GPUEndTime;
                                if (ge > gs && isfinite(gs) && isfinite(ge)) gpu_time_ns += (uint64_t)((ge - gs) * 1.0e9);
                            }
                        }
                    }
                }
            }
        }

        if (status == ULG_OK) {
            for (uint32_t c = 0u; c < N; ++c) {
                double fiss_c = 0.0;
                for (uint32_t g = 0u; g < G; ++g) {
                    double v = ds_unpack_f64(d_phi[(size_t)c * 6u + g]);
                    if (!isfinite(v) || v < 0.0) { status = ULG_ERR_ENVELOPE_EXIT; break; }
                    tot_phi += v;
                    if (v < min_phi) min_phi = v;
                    fiss_c += cfg->nu_sigma_f[g] * v;
                }
                if (status != ULG_OK) break;
                tot_fiss += fiss_c;
                double f_eff = fiss_c / k_scale;
                for (uint32_t i = 0u; i < ULG_MP_NUC_PREC_GROUPS; ++i) {
                    double cp = ds_unpack_f64(d_prec[(size_t)c * 6u + i]);
                    if (!isfinite(cp) || cp < 0.0) { status = ULG_ERR_ENVELOPE_EXIT; break; }
                    tot_prec += cp;
                    if (cp < min_prec) min_prec = cp;
                    double exact = (cfg->beta[i] / cfg->lambda[i]) * f_eff;
                    if (exact > 1e-30) {
                        double err = fabs(cp - exact) / exact;
                        if (err > max_prec_err) max_prec_err = err;
                    }
                }
                if (status != ULG_OK) break;
            }
            if (status == ULG_OK) {
                for (uint32_t c = 0u; c < N; ++c) {
                    for (uint32_t g = 0u; g < G; ++g) {
                        phi[(size_t)c * G + g] = ds_unpack_f64(d_phi[(size_t)c * 6u + g]);
                    }
                    for (uint32_t i = 0u; i < ULG_MP_NUC_PREC_GROUPS; ++i) {
                        precursors[(size_t)c * 6u + i] = ds_unpack_f64(d_prec[(size_t)c * 6u + i]);
                    }
                }
            }
        }
    }

    pthread_mutex_unlock(&g_mp_metal_mutex);
    if (status != ULG_OK) return status;

    const uint64_t t_host_end = mp_metal_monotonic_ns();
    if (out_stats) {
        memset(out_stats, 0, sizeof(*out_stats));
        out_stats->steps_executed       = cfg->n_steps;
        out_stats->power_iters          = power_iters;
        out_stats->k_eff                = k_eff;
        out_stats->k_eff_residual       = k_res;
        out_stats->max_precursor_eq_err = max_prec_err;
        out_stats->total_fission_rate   = tot_fiss;
        out_stats->total_flux           = tot_phi;
        out_stats->total_precursors     = tot_prec;
        out_stats->min_flux             = min_phi;
        out_stats->min_precursor        = min_prec;
    }
    if (out_gpu_stats) {
        memset(out_gpu_stats, 0, sizeof(*out_gpu_stats));
        out_gpu_stats->used_gpu     = 1u;
        out_gpu_stats->gpu_time_ns  = gpu_time_ns;
        out_gpu_stats->host_time_ns = (t_host_end >= t_host_start) ? (t_host_end - t_host_start) : 1u;
    }
    return ULG_OK;
}

/* ============================================================================
 * 6. Live Metal 3.0 10^12:1 3D DEC Anisotropic SpMV & RB-GS Smoother (Ds)
 * ========================================================================== */

@interface UlgMpMetalDecCtx : NSObject {
@public
    uint32_t nx;
    uint32_t ny;
    uint32_t nz;
    uint32_t n_total;
    uint64_t gpu_time_ns;
    id<MTLBuffer> buf_params;
    id<MTLBuffer> buf_gx;
    id<MTLBuffer> buf_gy;
    id<MTLBuffer> buf_gz;
    id<MTLBuffer> buf_dd;
    id<MTLBuffer> buf_bc;
    id<MTLBuffer> buf_x;
    id<MTLBuffer> buf_rhs;
    id<MTLBuffer> buf_out;
    id<MTLBuffer> buf_flags;
}
@end

@implementation UlgMpMetalDecCtx
@end

ulg_status_t ulg_mp_metal_dec_ctx_create(
    uint32_t nx, uint32_t ny, uint32_t nz,
    const double*  gx,
    const double*  gy,
    const double*  gz,
    const double*  d_diag,
    const uint8_t* bc,
    ulg_mp_metal_dec_ctx_t** out_ctx
) {
    if (!out_ctx) return ULG_ERR_INVALID_ARG;
    *out_ctx = NULL;
    if (!gx || !gy || !gz || !d_diag || !bc) return ULG_ERR_INVALID_ARG;
    if (nx < 2u || ny < 2u || nz < 2u) return ULG_ERR_INVALID_ARG;
    uint64_t nxy = (uint64_t)nx * (uint64_t)ny;
    if (nxy > 262144ull || nxy * (uint64_t)nz > 262144ull) return ULG_ERR_CAPACITY;
    const uint32_t N = (uint32_t)(nxy * (uint64_t)nz);

    const uint64_t params_bytes = (uint64_t)sizeof(ulg_mp_dec_metal_params_t);
    const uint64_t ds_bytes     = (uint64_t)N * (uint64_t)sizeof(ulg_mp_ds_f32_t);
    const uint64_t bc_bytes     = (uint64_t)N;
    const uint64_t flags_bytes  = 4ull * (uint64_t)sizeof(uint32_t);
    const uint64_t total_bytes  = params_bytes + 7ull * ds_bytes + bc_bytes + flags_bytes;
    if (total_bytes >= (uint64_t)ULG_MP_MAX_METAL_BUFFER_BYTES) {
        return ULG_ERR_CAPACITY;
    }

    for (uint32_t i = 0u; i < N; ++i) {
        if (!isfinite(gx[i]) || !isfinite(gy[i]) || !isfinite(gz[i]) || !isfinite(d_diag[i])) {
            return ULG_ERR_INVALID_ARG;
        }
        if (!mp_metal_f32_nonzero_ok(gx[i], 1e-30, 1e30) ||
            !mp_metal_f32_nonzero_ok(gy[i], 1e-30, 1e30) ||
            !mp_metal_f32_nonzero_ok(gz[i], 1e-30, 1e30) ||
            !mp_metal_f32_nonzero_ok(d_diag[i], 1e-30, 1e30)) {
            return ULG_ERR_ENVELOPE_EXIT;
        }
    }

    pthread_mutex_lock(&g_mp_metal_mutex);
    if (!ensure_mp_metal_locked()) {
        pthread_mutex_unlock(&g_mp_metal_mutex);
        return ULG_ERR_UNAVAILABLE;
    }

    ulg_status_t status = ULG_OK;
    @autoreleasepool {
        id<MTLDevice> dev = g_mp_metal_ctx.device;
        MTLResourceOptions opts = MTLResourceStorageModeShared;

        UlgMpMetalDecCtx* obj = [[UlgMpMetalDecCtx alloc] init];
        obj->nx = nx; obj->ny = ny; obj->nz = nz; obj->n_total = N; obj->gpu_time_ns = 0u;
        obj->buf_params = [dev newBufferWithLength:(NSUInteger)params_bytes options:opts];
        obj->buf_gx     = [dev newBufferWithLength:(NSUInteger)ds_bytes     options:opts];
        obj->buf_gy     = [dev newBufferWithLength:(NSUInteger)ds_bytes     options:opts];
        obj->buf_gz     = [dev newBufferWithLength:(NSUInteger)ds_bytes     options:opts];
        obj->buf_dd     = [dev newBufferWithLength:(NSUInteger)ds_bytes     options:opts];
        obj->buf_bc     = [dev newBufferWithLength:(NSUInteger)bc_bytes     options:opts];
        obj->buf_x      = [dev newBufferWithLength:(NSUInteger)ds_bytes     options:opts];
        obj->buf_rhs    = [dev newBufferWithLength:(NSUInteger)ds_bytes     options:opts];
        obj->buf_out    = [dev newBufferWithLength:(NSUInteger)ds_bytes     options:opts];
        obj->buf_flags  = [dev newBufferWithLength:(NSUInteger)flags_bytes  options:opts];

        if (!obj->buf_params || !obj->buf_gx || !obj->buf_gy || !obj->buf_gz || !obj->buf_dd ||
            !obj->buf_bc || !obj->buf_x || !obj->buf_rhs || !obj->buf_out || !obj->buf_flags) {
            status = ULG_ERR_OOM;
        } else {
            ulg_mp_dec_metal_params_t* dp = (ulg_mp_dec_metal_params_t*)obj->buf_params.contents;
            dp->nx = nx; dp->ny = ny; dp->nz = nz; dp->n_total = N;
            ulg_mp_ds_f32_t* d_gx = (ulg_mp_ds_f32_t*)obj->buf_gx.contents;
            ulg_mp_ds_f32_t* d_gy = (ulg_mp_ds_f32_t*)obj->buf_gy.contents;
            ulg_mp_ds_f32_t* d_gz = (ulg_mp_ds_f32_t*)obj->buf_gz.contents;
            ulg_mp_ds_f32_t* d_dd = (ulg_mp_ds_f32_t*)obj->buf_dd.contents;
            for (uint32_t i = 0u; i < N; ++i) {
                d_gx[i] = ds_pack_f64(gx[i]);
                d_gy[i] = ds_pack_f64(gy[i]);
                d_gz[i] = ds_pack_f64(gz[i]);
                d_dd[i] = ds_pack_f64(d_diag[i]);
            }
            memcpy(obj->buf_bc.contents, bc, (size_t)N);
            *out_ctx = (ulg_mp_metal_dec_ctx_t*)CFBridgingRetain(obj);
        }
    }
    pthread_mutex_unlock(&g_mp_metal_mutex);
    return status;
}

ulg_status_t ulg_mp_metal_dec_ctx_spmv(
    ulg_mp_metal_dec_ctx_t* ctx,
    const double* x_in,
    double* out_vec
) {
    if (!ctx || !x_in || !out_vec) return ULG_ERR_INVALID_ARG;
    UlgMpMetalDecCtx* obj = (__bridge UlgMpMetalDecCtx*)ctx;
    const uint32_t N = obj->n_total;

    ulg_mp_ds_f32_t* d_x = (ulg_mp_ds_f32_t*)obj->buf_x.contents;
    for (uint32_t i = 0u; i < N; ++i) {
        if (!isfinite(x_in[i])) return ULG_ERR_INVALID_ARG;
        if (fabs(x_in[i]) > 1e30) return ULG_ERR_ENVELOPE_EXIT;
        double xv = (fabs(x_in[i]) < 1e-35) ? 0.0 : x_in[i];
        d_x[i] = ds_pack_f64(xv);
    }
    uint32_t* fl = (uint32_t*)obj->buf_flags.contents;
    fl[0] = 0u;

    pthread_mutex_lock(&g_mp_metal_mutex);
    ulg_status_t status = ULG_OK;
    @autoreleasepool {
        id<MTLCommandBuffer> cb = [g_mp_metal_ctx.queue commandBuffer];
        id<MTLComputeCommandEncoder> enc = cb ? [cb computeCommandEncoder] : nil;
        if (!cb || !enc) { status = ULG_ERR_IO; }
        else {
            [enc setBuffer:obj->buf_params offset:0 atIndex:0];
            [enc setBuffer:obj->buf_gx     offset:0 atIndex:1];
            [enc setBuffer:obj->buf_gy     offset:0 atIndex:2];
            [enc setBuffer:obj->buf_gz     offset:0 atIndex:3];
            [enc setBuffer:obj->buf_dd     offset:0 atIndex:4];
            [enc setBuffer:obj->buf_bc     offset:0 atIndex:5];
            [enc setBuffer:obj->buf_x      offset:0 atIndex:6];
            [enc setBuffer:obj->buf_out    offset:0 atIndex:7];
            [enc setBuffer:obj->buf_flags  offset:0 atIndex:8];
            mp_dispatch_1d(enc, g_mp_metal_ctx.pso_dec_spmv, (NSUInteger)N);
            [enc endEncoding]; [cb commit]; [cb waitUntilCompleted];
            if (cb.status != MTLCommandBufferStatusCompleted) status = ULG_ERR_IO;
            else if (fl[0] != 0u) status = ULG_ERR_ENVELOPE_EXIT;
            else {
                double gs = cb.GPUStartTime, ge = cb.GPUEndTime;
                if (ge > gs && isfinite(gs) && isfinite(ge)) obj->gpu_time_ns += (uint64_t)((ge - gs) * 1.0e9);
                const ulg_mp_ds_f32_t* d_o = (const ulg_mp_ds_f32_t*)obj->buf_out.contents;
                for (uint32_t i = 0u; i < N; ++i) {
                    double v = ds_unpack_f64(d_o[i]);
                    if (!isfinite(v)) { status = ULG_ERR_ENVELOPE_EXIT; break; }
                    out_vec[i] = v;
                }
            }
        }
    }
    pthread_mutex_unlock(&g_mp_metal_mutex);
    return status;
}

ulg_status_t ulg_mp_metal_dec_ctx_smooth_pre(
    ulg_mp_metal_dec_ctx_t* ctx,
    uint32_t nu_sweeps,
    const double* rhs_in,
    double* x_out,
    double* res_out
) {
    if (!ctx || !rhs_in || !x_out || !res_out || nu_sweeps > 1000u) return ULG_ERR_INVALID_ARG;
    UlgMpMetalDecCtx* obj = (__bridge UlgMpMetalDecCtx*)ctx;
    const uint32_t N = obj->n_total;

    ulg_mp_ds_f32_t* d_rhs = (ulg_mp_ds_f32_t*)obj->buf_rhs.contents;
    for (uint32_t i = 0u; i < N; ++i) {
        if (!isfinite(rhs_in[i])) return ULG_ERR_INVALID_ARG;
        if (fabs(rhs_in[i]) > 1e30) return ULG_ERR_ENVELOPE_EXIT;
        double rv = (fabs(rhs_in[i]) < 1e-35) ? 0.0 : rhs_in[i];
        d_rhs[i] = ds_pack_f64(rv);
    }
    uint32_t* fl = (uint32_t*)obj->buf_flags.contents;
    fl[0] = 0u;

    pthread_mutex_lock(&g_mp_metal_mutex);
    ulg_status_t status = ULG_OK;
    @autoreleasepool {
        id<MTLCommandBuffer> cb = [g_mp_metal_ctx.queue commandBuffer];
        id<MTLComputeCommandEncoder> enc = cb ? [cb computeCommandEncoder] : nil;
        if (!cb || !enc) { status = ULG_ERR_IO; }
        else {
            [enc setBuffer:obj->buf_params offset:0 atIndex:0];
            [enc setBuffer:obj->buf_x      offset:0 atIndex:1];
            mp_dispatch_1d(enc, g_mp_metal_ctx.pso_dec_zero, (NSUInteger)N);

            for (uint32_t sw = 0u; sw < nu_sweeps; ++sw) {
                for (uint32_t col = 0u; col < 2u; ++col) {
                    [enc setBuffer:obj->buf_params offset:0 atIndex:0];
                    [enc setBuffer:obj->buf_gx     offset:0 atIndex:1];
                    [enc setBuffer:obj->buf_gy     offset:0 atIndex:2];
                    [enc setBuffer:obj->buf_gz     offset:0 atIndex:3];
                    [enc setBuffer:obj->buf_dd     offset:0 atIndex:4];
                    [enc setBuffer:obj->buf_bc     offset:0 atIndex:5];
                    [enc setBuffer:obj->buf_x      offset:0 atIndex:6];
                    [enc setBuffer:obj->buf_rhs    offset:0 atIndex:7];
                    [enc setBytes:&col length:sizeof(uint32_t) atIndex:8];
                    [enc setBuffer:obj->buf_flags  offset:0 atIndex:9];
                    mp_dispatch_1d(enc, g_mp_metal_ctx.pso_dec_rbgs, (NSUInteger)N);
                }
            }
            [enc setBuffer:obj->buf_params offset:0 atIndex:0];
            [enc setBuffer:obj->buf_gx     offset:0 atIndex:1];
            [enc setBuffer:obj->buf_gy     offset:0 atIndex:2];
            [enc setBuffer:obj->buf_gz     offset:0 atIndex:3];
            [enc setBuffer:obj->buf_dd     offset:0 atIndex:4];
            [enc setBuffer:obj->buf_bc     offset:0 atIndex:5];
            [enc setBuffer:obj->buf_x      offset:0 atIndex:6];
            [enc setBuffer:obj->buf_rhs    offset:0 atIndex:7];
            [enc setBuffer:obj->buf_out    offset:0 atIndex:8];
            [enc setBuffer:obj->buf_flags  offset:0 atIndex:9];
            mp_dispatch_1d(enc, g_mp_metal_ctx.pso_dec_res, (NSUInteger)N);

            [enc endEncoding]; [cb commit]; [cb waitUntilCompleted];
            if (cb.status != MTLCommandBufferStatusCompleted) status = ULG_ERR_IO;
            else if (fl[0] != 0u) status = ULG_ERR_ENVELOPE_EXIT;
            else {
                double gs = cb.GPUStartTime, ge = cb.GPUEndTime;
                if (ge > gs && isfinite(gs) && isfinite(ge)) obj->gpu_time_ns += (uint64_t)((ge - gs) * 1.0e9);
                const ulg_mp_ds_f32_t* d_x = (const ulg_mp_ds_f32_t*)obj->buf_x.contents;
                const ulg_mp_ds_f32_t* d_r = (const ulg_mp_ds_f32_t*)obj->buf_out.contents;
                for (uint32_t i = 0u; i < N; ++i) {
                    double xv = ds_unpack_f64(d_x[i]);
                    double rv = ds_unpack_f64(d_r[i]);
                    if (!isfinite(xv) || !isfinite(rv)) { status = ULG_ERR_ENVELOPE_EXIT; break; }
                    x_out[i]   = xv;
                    res_out[i] = rv;
                }
            }
        }
    }
    pthread_mutex_unlock(&g_mp_metal_mutex);
    return status;
}

ulg_status_t ulg_mp_metal_dec_ctx_smooth_post(
    ulg_mp_metal_dec_ctx_t* ctx,
    uint32_t nu_sweeps,
    const double* rhs_in,
    double* x_inout
) {
    if (!ctx || !rhs_in || !x_inout || nu_sweeps > 1000u) return ULG_ERR_INVALID_ARG;
    UlgMpMetalDecCtx* obj = (__bridge UlgMpMetalDecCtx*)ctx;
    const uint32_t N = obj->n_total;

    ulg_mp_ds_f32_t* d_x   = (ulg_mp_ds_f32_t*)obj->buf_x.contents;
    ulg_mp_ds_f32_t* d_rhs = (ulg_mp_ds_f32_t*)obj->buf_rhs.contents;
    for (uint32_t i = 0u; i < N; ++i) {
        if (!isfinite(x_inout[i]) || !isfinite(rhs_in[i])) return ULG_ERR_INVALID_ARG;
        if (fabs(x_inout[i]) > 1e30 || fabs(rhs_in[i]) > 1e30) {
            return ULG_ERR_ENVELOPE_EXIT;
        }
        double xv = (fabs(x_inout[i]) < 1e-35) ? 0.0 : x_inout[i];
        double rv = (fabs(rhs_in[i])  < 1e-35) ? 0.0 : rhs_in[i];
        d_x[i]   = ds_pack_f64(xv);
        d_rhs[i] = ds_pack_f64(rv);
    }
    uint32_t* fl = (uint32_t*)obj->buf_flags.contents;
    fl[0] = 0u;

    pthread_mutex_lock(&g_mp_metal_mutex);
    ulg_status_t status = ULG_OK;
    @autoreleasepool {
        id<MTLCommandBuffer> cb = [g_mp_metal_ctx.queue commandBuffer];
        id<MTLComputeCommandEncoder> enc = cb ? [cb computeCommandEncoder] : nil;
        if (!cb || !enc) { status = ULG_ERR_IO; }
        else {
            for (uint32_t sw = 0u; sw < nu_sweeps; ++sw) {
                for (uint32_t step_c = 0u; step_c < 2u; ++step_c) {
                    uint32_t col = 1u - step_c; /* Exact A-adjoint post-smoother order: Black then Red */
                    [enc setBuffer:obj->buf_params offset:0 atIndex:0];
                    [enc setBuffer:obj->buf_gx     offset:0 atIndex:1];
                    [enc setBuffer:obj->buf_gy     offset:0 atIndex:2];
                    [enc setBuffer:obj->buf_gz     offset:0 atIndex:3];
                    [enc setBuffer:obj->buf_dd     offset:0 atIndex:4];
                    [enc setBuffer:obj->buf_bc     offset:0 atIndex:5];
                    [enc setBuffer:obj->buf_x      offset:0 atIndex:6];
                    [enc setBuffer:obj->buf_rhs    offset:0 atIndex:7];
                    [enc setBytes:&col length:sizeof(uint32_t) atIndex:8];
                    [enc setBuffer:obj->buf_flags  offset:0 atIndex:9];
                    mp_dispatch_1d(enc, g_mp_metal_ctx.pso_dec_rbgs, (NSUInteger)N);
                }
            }
            [enc endEncoding]; [cb commit]; [cb waitUntilCompleted];
            if (cb.status != MTLCommandBufferStatusCompleted) status = ULG_ERR_IO;
            else if (fl[0] != 0u) status = ULG_ERR_ENVELOPE_EXIT;
            else {
                double gs = cb.GPUStartTime, ge = cb.GPUEndTime;
                if (ge > gs && isfinite(gs) && isfinite(ge)) obj->gpu_time_ns += (uint64_t)((ge - gs) * 1.0e9);
                for (uint32_t i = 0u; i < N; ++i) {
                    double xv = ds_unpack_f64(d_x[i]);
                    if (!isfinite(xv)) { status = ULG_ERR_ENVELOPE_EXIT; break; }
                    x_inout[i] = xv;
                }
            }
        }
    }
    pthread_mutex_unlock(&g_mp_metal_mutex);
    return status;
}

uint64_t ulg_mp_metal_dec_ctx_gpu_time_ns(const ulg_mp_metal_dec_ctx_t* ctx) {
    if (!ctx) return 0u;
    UlgMpMetalDecCtx* obj = (__bridge UlgMpMetalDecCtx*)ctx;
    return obj->gpu_time_ns;
}

void ulg_mp_metal_dec_ctx_destroy(ulg_mp_metal_dec_ctx_t* ctx) {
    if (!ctx) return;
    @autoreleasepool {
        UlgMpMetalDecCtx* obj = (UlgMpMetalDecCtx*)CFBridgingRelease(ctx);
        (void)obj;
    }
}

ulg_status_t ulg_mp_metal_dec_spmv_rbgs(
    uint32_t nx, uint32_t ny, uint32_t nz,
    uint32_t op_mode,
    uint32_t nu_sweeps,
    const double*  gx,
    const double*  gy,
    const double*  gz,
    const double*  d_diag,
    const uint8_t* bc,
    double*        x_inout,
    const double*  rhs_in,
    double*        out_vec,
    uint64_t*      out_gpu_time_ns
) {
    if (op_mode > 2u || nu_sweeps > 1000u) return ULG_ERR_INVALID_ARG;
    ulg_mp_metal_dec_ctx_t* ctx = NULL;
    ulg_status_t st = ulg_mp_metal_dec_ctx_create(nx, ny, nz, gx, gy, gz, d_diag, bc, &ctx);
    if (st != ULG_OK) return st;

    if (op_mode == 0u) {
        st = ulg_mp_metal_dec_ctx_spmv(ctx, x_inout, out_vec);
    } else if (op_mode == 1u) {
        st = ulg_mp_metal_dec_ctx_smooth_pre(ctx, nu_sweeps, rhs_in, x_inout, out_vec);
    } else {
        st = ulg_mp_metal_dec_ctx_smooth_post(ctx, nu_sweeps, rhs_in, x_inout);
    }
    if (out_gpu_time_ns) *out_gpu_time_ns = ulg_mp_metal_dec_ctx_gpu_time_ns(ctx);
    ulg_mp_metal_dec_ctx_destroy(ctx);
    return st;
}

#endif /* __APPLE__ */

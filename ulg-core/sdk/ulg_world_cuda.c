/**
 * @file ulg_world_cuda.c
 * @brief Zero-link-dependency NVIDIA CUDA Driver API + NVRTC compute backend for `libulg_core`.
 *
 * Dynamically resolves `libcuda` (Driver API v2 64-bit symbols) and `libnvrtc`
 * at runtime via `dlopen`/`dlsym` + `memcpy` (zero strict-aliasing UB, zero
 * compile-time CUDA SDK header dependency, never `dlclose`s after `cuInit`).
 *
 * Executes the exact 7-stage MLS-MPM + conservative Fourier conduction +
 * Stefan enthalpy-temperature inversion + Duhamel-Neumann thermo-elastic stress
 * pipeline matching `ulg_world_metal.m` 1:1 in `f32`, with optional `f64` mode
 * (`-DULG_CUDA_F64=1`), strict `< 64 MiB` buffer budget, hardware `CUevent`
 * timing, and analytical roofline telemetry.
 */

#ifdef __APPLE__
#define _DARWIN_C_SOURCE 1
#else
#define _POSIX_C_SOURCE 200809L
#endif

#include "ulg_world_gpu_backend.h"

#include <dlfcn.h>
#include <errno.h>
#include <math.h>
#include <pthread.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>

/* ---- CUDA Driver API & NVRTC Minimal Stable ABI Types ---- */

typedef int       ulg_cu_result_t;
typedef int       ulg_cu_device_t;
typedef uint64_t  ulg_cu_devptr_t;
typedef void*     ulg_cu_context_t;
typedef void*     ulg_cu_module_t;
typedef void*     ulg_cu_function_t;
typedef void*     ulg_cu_stream_t;
typedef void*     ulg_cu_event_t;

typedef int       ulg_nvrtc_result_t;
typedef void*     ulg_nvrtc_program_t;

#define ULG_CUDA_SUCCESS                        0
#define ULG_NVRTC_SUCCESS                       0
#define ULG_CU_DEVICE_ATTR_INTEGRATED           18
#define ULG_CU_DEVICE_ATTR_CC_MAJOR             75
#define ULG_CU_DEVICE_ATTR_CC_MINOR             76
#define ULG_CU_STREAM_NON_BLOCKING              1u
#define ULG_CU_EVENT_DEFAULT                    0u
#define ULG_CUDA_BLOCK_SIZE                     128u

#if defined(__STDC_VERSION__) && __STDC_VERSION__ >= 201112L
_Static_assert(sizeof(ulg_cu_devptr_t) == sizeof(void*),
               "CUDA device pointer ABI requires 64-bit platform");
#endif

typedef ulg_cu_result_t (*cuInit_fn)(unsigned int flags);
typedef ulg_cu_result_t (*cuDeviceGetCount_fn)(int* count);
typedef ulg_cu_result_t (*cuDeviceGet_fn)(ulg_cu_device_t* device, int ordinal);
typedef ulg_cu_result_t (*cuDeviceGetName_fn)(char* name, int len, ulg_cu_device_t dev);
typedef ulg_cu_result_t (*cuDeviceGetAttribute_fn)(int* pi, int attrib, ulg_cu_device_t dev);
typedef ulg_cu_result_t (*cuDevicePrimaryCtxRetain_fn)(ulg_cu_context_t* pctx, ulg_cu_device_t dev);
typedef ulg_cu_result_t (*cuDevicePrimaryCtxRelease_v2_fn)(ulg_cu_device_t dev);
typedef ulg_cu_result_t (*cuCtxPushCurrent_v2_fn)(ulg_cu_context_t ctx);
typedef ulg_cu_result_t (*cuCtxPopCurrent_v2_fn)(ulg_cu_context_t* pctx);
typedef ulg_cu_result_t (*cuModuleLoadDataEx_fn)(
    ulg_cu_module_t* module, const void* image, unsigned int numOptions,
    int* options, void** optionValues);
typedef ulg_cu_result_t (*cuModuleUnload_fn)(ulg_cu_module_t hmod);
typedef ulg_cu_result_t (*cuModuleGetFunction_fn)(
    ulg_cu_function_t* hfunc, ulg_cu_module_t hmod, const char* name);
typedef ulg_cu_result_t (*cuMemAlloc_v2_fn)(ulg_cu_devptr_t* dptr, size_t bytesize);
typedef ulg_cu_result_t (*cuMemFree_v2_fn)(ulg_cu_devptr_t dptr);
typedef ulg_cu_result_t (*cuMemcpyHtoD_v2_fn)(
    ulg_cu_devptr_t dstDevice, const void* srcHost, size_t byteCount);
typedef ulg_cu_result_t (*cuMemcpyDtoH_v2_fn)(
    void* dstHost, ulg_cu_devptr_t srcDevice, size_t byteCount);
typedef ulg_cu_result_t (*cuStreamCreate_fn)(ulg_cu_stream_t* phStream, unsigned int flags);
typedef ulg_cu_result_t (*cuStreamDestroy_v2_fn)(ulg_cu_stream_t hStream);
typedef ulg_cu_result_t (*cuStreamSynchronize_fn)(ulg_cu_stream_t hStream);
typedef ulg_cu_result_t (*cuLaunchKernel_fn)(
    ulg_cu_function_t f,
    unsigned int gridDimX, unsigned int gridDimY, unsigned int gridDimZ,
    unsigned int blockDimX, unsigned int blockDimY, unsigned int blockDimZ,
    unsigned int sharedMemBytes, ulg_cu_stream_t hStream,
    void** kernelParams, void** extra);
typedef ulg_cu_result_t (*cuEventCreate_fn)(ulg_cu_event_t* phEvent, unsigned int flags);
typedef ulg_cu_result_t (*cuEventDestroy_v2_fn)(ulg_cu_event_t hEvent);
typedef ulg_cu_result_t (*cuEventRecord_fn)(ulg_cu_event_t hEvent, ulg_cu_stream_t hStream);
typedef ulg_cu_result_t (*cuEventSynchronize_fn)(ulg_cu_event_t hEvent);
typedef ulg_cu_result_t (*cuEventElapsedTime_fn)(
    float* pMilliseconds, ulg_cu_event_t hStart, ulg_cu_event_t hEnd);

typedef ulg_nvrtc_result_t (*nvrtcCreateProgram_fn)(
    ulg_nvrtc_program_t* prog, const char* src, const char* name,
    int numHeaders, const char* const* headers, const char* const* includeNames);
typedef ulg_nvrtc_result_t (*nvrtcDestroyProgram_fn)(ulg_nvrtc_program_t* prog);
typedef ulg_nvrtc_result_t (*nvrtcCompileProgram_fn)(
    ulg_nvrtc_program_t prog, int numOptions, const char* const* options);
typedef ulg_nvrtc_result_t (*nvrtcGetProgramLogSize_fn)(ulg_nvrtc_program_t prog, size_t* logSizeRet);
typedef ulg_nvrtc_result_t (*nvrtcGetProgramLog_fn)(ulg_nvrtc_program_t prog, char* log);
typedef ulg_nvrtc_result_t (*nvrtcGetPTXSize_fn)(ulg_nvrtc_program_t prog, size_t* ptxSizeRet);
typedef ulg_nvrtc_result_t (*nvrtcGetPTX_fn)(ulg_nvrtc_program_t prog, char* ptx);

/* Optional f64 host/device structs (exact mirror of UlgGpuMpmParams / UlgGpuMpmParticle) */
typedef struct UlgCudaParamsF64 {
    uint32_t grid_nx;
    uint32_t grid_ny;
    uint32_t grid_nz;
    uint32_t num_nodes;
    uint32_t particle_count;
    uint32_t material_count;
    uint32_t pad0;
    uint32_t pad1;
    double   dx;
    double   dy;
    double   dz;
    double   sub_dt;
    double   grav_x;
    double   grav_y;
    double   grav_z;
    double   temp_ref_k;
} UlgCudaParamsF64;

typedef struct UlgCudaParticleF64 {
    double   pos_x;
    double   pos_y;
    double   pos_z;
    double   mass;
    double   vel_x;
    double   vel_y;
    double   vel_z;
    double   enthalpy;
    double   temperature;
    double   J;
    uint32_t material_id;
    uint32_t pad0;
} UlgCudaParticleF64;

#if defined(__STDC_VERSION__) && __STDC_VERSION__ >= 201112L
_Static_assert(sizeof(UlgCudaParamsF64) == 96u, "UlgCudaParamsF64 must be 96 bytes");
_Static_assert(sizeof(UlgCudaParticleF64) == 88u, "UlgCudaParticleF64 must be 88 bytes");
#endif

/* ---- Embedded 7-Stage MLS-MPM + Stefan Quench + Fourier Conduction CUDA C Source ---- */

static const char* const kUlgMpmCudaSource =
"/* ULG 2.0 7-Stage MLS-MPM + Stefan Quench + Fourier Conduction CUDA Kernel */\n"
"#ifdef ULG_CUDA_F64\n"
"typedef double ulg_real;\n"
"#define ULG_R(x) (x)\n"
"#define ULG_FLOOR(x) floor(x)\n"
"#else\n"
"typedef float ulg_real;\n"
"#define ULG_R(x) (x##f)\n"
"#define ULG_FLOOR(x) floorf(x)\n"
"#endif\n"
"\n"
"struct UlgCudaParams {\n"
"    unsigned int grid_nx;\n"
"    unsigned int grid_ny;\n"
"    unsigned int grid_nz;\n"
"    unsigned int num_nodes;\n"
"    unsigned int particle_count;\n"
"    unsigned int material_count;\n"
"    unsigned int pad0;\n"
"    unsigned int pad1;\n"
"    ulg_real     dx;\n"
"    ulg_real     dy;\n"
"    ulg_real     dz;\n"
"    ulg_real     sub_dt;\n"
"    ulg_real     grav_x;\n"
"    ulg_real     grav_y;\n"
"    ulg_real     grav_z;\n"
"    ulg_real     temp_ref_k;\n"
"};\n"
"\n"
"struct UlgCudaMatRow {\n"
"    float mech[4];\n"
"    float thermo[4];\n"
"    float phase[4];\n"
"    float em[4];\n"
"    float nuc[4];\n"
"    float nuc2[4];\n"
"    float pbr0[4];\n"
"    float pbr1[4];\n"
"};\n"
"\n"
"struct UlgCudaParticle {\n"
"    ulg_real     pos_x;\n"
"    ulg_real     pos_y;\n"
"    ulg_real     pos_z;\n"
"    ulg_real     mass;\n"
"    ulg_real     vel_x;\n"
"    ulg_real     vel_y;\n"
"    ulg_real     vel_z;\n"
"    ulg_real     enthalpy;\n"
"    ulg_real     temperature;\n"
"    ulg_real     J;\n"
"    unsigned int material_id;\n"
"    unsigned int pad0;\n"
"};\n"
"\n"
"struct UlgVec3 {\n"
"    ulg_real v[3];\n"
"};\n"
"\n"
"static __device__ __forceinline__ unsigned int ulg_min_u(unsigned int a, unsigned int b) {\n"
"    return (a < b) ? a : b;\n"
"}\n"
"\n"
"static __device__ __forceinline__ unsigned int ulg_max_u(unsigned int a, unsigned int b) {\n"
"    return (a > b) ? a : b;\n"
"}\n"
"\n"
"static __device__ __forceinline__ ulg_real ulg_clamp_r(ulg_real x, ulg_real lo, ulg_real hi) {\n"
"    return (x < lo) ? lo : ((x > hi) ? hi : x);\n"
"}\n"
"\n"
"#ifdef ULG_CUDA_F64\n"
"static __device__ __forceinline__ void ulg_atomic_add(double* addr, double val) {\n"
"#if defined(__CUDA_ARCH__) && (__CUDA_ARCH__ >= 600)\n"
"    atomicAdd(addr, val);\n"
"#else\n"
"    unsigned long long* ull_addr = (unsigned long long*)addr;\n"
"    unsigned long long old = *ull_addr;\n"
"    unsigned long long assumed;\n"
"    do {\n"
"        assumed = old;\n"
"        double sum = __longlong_as_double((long long)assumed) + val;\n"
"        old = atomicCAS(ull_addr, assumed, (unsigned long long)__double_as_longlong(sum));\n"
"    } while (assumed != old);\n"
"#endif\n"
"}\n"
"#else\n"
"static __device__ __forceinline__ void ulg_atomic_add(float* addr, float val) {\n"
"    atomicAdd(addr, val);\n"
"}\n"
"#endif\n"
"\n"
"static __device__ __forceinline__ ulg_real eshkol_iso_pressure(ulg_real J, ulg_real k_vol) {\n"
"    return k_vol * ((J - ULG_R(1.0)) * J);\n"
"}\n"
"\n"
"static __device__ __forceinline__ UlgVec3 bspline_w(ulg_real f) {\n"
"    ulg_real a = ULG_R(1.5) - f;\n"
"    ulg_real b = f - ULG_R(1.0);\n"
"    ulg_real c = f - ULG_R(0.5);\n"
"    UlgVec3 r;\n"
"    r.v[0] = ULG_R(0.5) * a * a;\n"
"    r.v[1] = ULG_R(0.75) - b * b;\n"
"    r.v[2] = ULG_R(0.5) * c * c;\n"
"    return r;\n"
"}\n"
"\n"
"static __device__ __forceinline__ UlgVec3 bspline_phi(ulg_real f, ulg_real inv_dx, UlgVec3 w) {\n"
"    UlgVec3 r;\n"
"    r.v[0] = ULG_R(4.0) * inv_dx * w.v[0] * (ULG_R(0.0) - f);\n"
"    r.v[1] = ULG_R(4.0) * inv_dx * w.v[1] * (ULG_R(1.0) - f);\n"
"    r.v[2] = ULG_R(4.0) * inv_dx * w.v[2] * (ULG_R(2.0) - f);\n"
"    return r;\n"
"}\n"
"\n"
"static __device__ __forceinline__ int bspline_base(\n"
"    ulg_real x, ulg_real inv_dx, unsigned int grid_n, ulg_real* fx) {\n"
"    if (!isfinite(x) || !isfinite(inv_dx) || grid_n < 3u) {\n"
"        *fx = ULG_R(0.5);\n"
"        return 0;\n"
"    }\n"
"    ulg_real xg = x * inv_dx;\n"
"    if (!isfinite(xg)) {\n"
"        *fx = ULG_R(0.5);\n"
"        return 0;\n"
"    }\n"
"    int max_base = (int)grid_n - 3;\n"
"    ulg_real fbase = ulg_clamp_r(ULG_FLOOR(xg - ULG_R(0.5)), ULG_R(0.0), (ulg_real)max_base);\n"
"    int base = (int)fbase;\n"
"    *fx = ulg_clamp_r(xg - (ulg_real)base, ULG_R(0.0), ULG_R(2.0));\n"
"    return base;\n"
"}\n"
"\n"
"static __device__ __forceinline__ unsigned int gidx(\n"
"    int ix, int iy, int iz, unsigned int ny, unsigned int nz) {\n"
"    return ((unsigned int)ix * ny + (unsigned int)iy) * nz + (unsigned int)iz;\n"
"}\n"
"\n"
"static __device__ __forceinline__ ulg_real stefan_temp(ulg_real h, const UlgCudaMatRow& mat) {\n"
"    ulg_real cp_raw = (ulg_real)mat.thermo[2];\n"
"    ulg_real cp     = (cp_raw > ULG_R(1e-9)) ? cp_raw : ULG_R(1.0);\n"
"    ulg_real t_melt = (ulg_real)mat.thermo[0];\n"
"    ulg_real dh_raw = (ulg_real)mat.phase[0];\n"
"    ulg_real dh_fus = (dh_raw > ULG_R(0.0)) ? dh_raw : ULG_R(0.0);\n"
"    ulg_real h_sol  = cp * t_melt;\n"
"    ulg_real h_liq  = h_sol + dh_fus;\n"
"    if (h < h_sol) return h / cp;\n"
"    if (dh_fus > ULG_R(0.0) && h <= h_liq) return t_melt;\n"
"    return t_melt + (h - h_liq) / cp;\n"
"}\n"
"\n"
"static __device__ __forceinline__ ulg_real pairwise_flux(\n"
"    ulg_real mi, ulg_real Ti, ulg_real gami, ulg_real cpi,\n"
"    ulg_real mj, ulg_real Tj, ulg_real gamj, ulg_real cpj,\n"
"    ulg_real dt, ulg_real h2) {\n"
"    if (mj <= ULG_R(1e-18)) return ULG_R(0.0);\n"
"    ulg_real mbar      = (ULG_R(2.0) * mi * mj) / (mi + mj);\n"
"    ulg_real gam_avg   = ULG_R(0.5) * (gami + gamj);\n"
"    ulg_real cp_avg    = ULG_R(0.5) * (cpi + cpj);\n"
"    ulg_real alpha_raw = (cp_avg > ULG_R(1e-12)) ? ((gam_avg * dt) / (cp_avg * h2)) : ULG_R(0.0);\n"
"    ulg_real dT        = Tj - Ti;\n"
"    if (alpha_raw <= ULG_R(0.15)) {\n"
"        return (gam_avg * dt / h2) * mbar * dT;\n"
"    }\n"
"    return ULG_R(0.15) * cp_avg * mbar * dT;\n"
"}\n"
"\n"
"extern \"C\" __global__ void ulg_cuda_mpm_grid_clear(\n"
"    const UlgCudaParams* prm,\n"
"    ulg_real* grid_accum,\n"
"    ulg_real* grid_state,\n"
"    ulg_real* grid_force) {\n"
"    unsigned int i = blockIdx.x * blockDim.x + threadIdx.x;\n"
"    if (i >= prm->num_nodes) return;\n"
"    unsigned int a = i * 7u;\n"
"    for (unsigned int k = 0u; k < 7u; ++k) grid_accum[a + k] = ULG_R(0.0);\n"
"    unsigned int s = i * 10u;\n"
"    for (unsigned int k = 0u; k < 10u; ++k) grid_state[s + k] = ULG_R(0.0);\n"
"    unsigned int f = i * 3u;\n"
"    grid_force[f + 0u] = ULG_R(0.0);\n"
"    grid_force[f + 1u] = ULG_R(0.0);\n"
"    grid_force[f + 2u] = ULG_R(0.0);\n"
"}\n"
"\n"
"extern \"C\" __global__ void ulg_cuda_mpm_p2g_scatter(\n"
"    const UlgCudaParams* prm,\n"
"    const UlgCudaMatRow* materials,\n"
"    const UlgCudaParticle* particles,\n"
"    ulg_real* grid_accum) {\n"
"    unsigned int p = blockIdx.x * blockDim.x + threadIdx.x;\n"
"    if (p >= prm->particle_count) return;\n"
"    UlgCudaParticle pt = particles[p];\n"
"    if (!isfinite(pt.pos_x) || !isfinite(pt.pos_y) || !isfinite(pt.pos_z) ||\n"
"        !isfinite(pt.mass) || pt.mass <= ULG_R(0.0)) return;\n"
"    unsigned int mid = ulg_min_u(pt.material_id, ulg_max_u(1u, prm->material_count) - 1u);\n"
"    UlgCudaMatRow mat = materials[mid];\n"
"    ulg_real rho0 = (ulg_real)mat.mech[0];\n"
"    if (!isfinite(rho0) || rho0 <= ULG_R(0.0)) return;\n"
"    ulg_real fx = ULG_R(0.0), fy = ULG_R(0.0), fz = ULG_R(0.0);\n"
"    int bx = bspline_base(pt.pos_x, ULG_R(1.0) / prm->dx, prm->grid_nx, &fx);\n"
"    int by = bspline_base(pt.pos_y, ULG_R(1.0) / prm->dy, prm->grid_ny, &fy);\n"
"    int bz = bspline_base(pt.pos_z, ULG_R(1.0) / prm->dz, prm->grid_nz, &fz);\n"
"    UlgVec3 wx = bspline_w(fx);\n"
"    UlgVec3 wy = bspline_w(fy);\n"
"    UlgVec3 wz = bspline_w(fz);\n"
"    ulg_real gamp = (ulg_real)mat.thermo[3] / rho0;\n"
"    ulg_real cpp  = (ulg_real)mat.thermo[2];\n"
"    for (int a = 0; a < 3; ++a) {\n"
"        for (int b = 0; b < 3; ++b) {\n"
"            ulg_real wab = wx.v[a] * wy.v[b];\n"
"            for (int c = 0; c < 3; ++c) {\n"
"                unsigned int idx = gidx(bx + a, by + b, bz + c, prm->grid_ny, prm->grid_nz);\n"
"                ulg_real wm = wab * wz.v[c] * pt.mass;\n"
"                unsigned int off = idx * 7u;\n"
"                ulg_atomic_add(&grid_accum[off + 0u], wm);\n"
"                ulg_atomic_add(&grid_accum[off + 1u], wm * pt.vel_x);\n"
"                ulg_atomic_add(&grid_accum[off + 2u], wm * pt.vel_y);\n"
"                ulg_atomic_add(&grid_accum[off + 3u], wm * pt.vel_z);\n"
"                ulg_atomic_add(&grid_accum[off + 4u], wm * pt.temperature);\n"
"                ulg_atomic_add(&grid_accum[off + 5u], wm * gamp);\n"
"                ulg_atomic_add(&grid_accum[off + 6u], wm * cpp);\n"
"            }\n"
"        }\n"
"    }\n"
"}\n"
"\n"
"extern \"C\" __global__ void ulg_cuda_mpm_grid_normalize(\n"
"    const UlgCudaParams* prm,\n"
"    const ulg_real* grid_accum,\n"
"    ulg_real* grid_state) {\n"
"    unsigned int i = blockIdx.x * blockDim.x + threadIdx.x;\n"
"    if (i >= prm->num_nodes) return;\n"
"    unsigned int a = i * 7u;\n"
"    ulg_real gm = grid_accum[a + 0u];\n"
"    if (gm > ULG_R(1e-18)) {\n"
"        ulg_real inv_m = ULG_R(1.0) / gm;\n"
"        unsigned int s = i * 10u;\n"
"        grid_state[s + 0u] = grid_accum[a + 1u] * inv_m;\n"
"        grid_state[s + 1u] = grid_accum[a + 2u] * inv_m;\n"
"        grid_state[s + 2u] = grid_accum[a + 3u] * inv_m;\n"
"        grid_state[s + 3u] = grid_accum[a + 4u] * inv_m;\n"
"        grid_state[s + 4u] = grid_accum[a + 5u] * inv_m;\n"
"        grid_state[s + 5u] = grid_accum[a + 6u] * inv_m;\n"
"    }\n"
"}\n"
"\n"
"extern \"C\" __global__ void ulg_cuda_mpm_fourier_conduction(\n"
"    const UlgCudaParams* prm,\n"
"    const ulg_real* grid_accum,\n"
"    ulg_real* grid_state) {\n"
"    unsigned int i = blockIdx.x * blockDim.x + threadIdx.x;\n"
"    if (i >= prm->num_nodes) return;\n"
"    ulg_real mi = grid_accum[i * 7u];\n"
"    if (mi <= ULG_R(1e-18)) return;\n"
"    unsigned int ny = prm->grid_ny, nz = prm->grid_nz;\n"
"    unsigned int iz = i % nz;\n"
"    unsigned int iy = (i / nz) % ny;\n"
"    unsigned int ix = i / (ny * nz);\n"
"    unsigned int s  = i * 10u;\n"
"    ulg_real Ti   = grid_state[s + 3u];\n"
"    ulg_real gami = grid_state[s + 4u];\n"
"    ulg_real cpi  = grid_state[s + 5u];\n"
"    ulg_real q_sum = ULG_R(0.0);\n"
"    ulg_real h2x = prm->dx * prm->dx;\n"
"    ulg_real h2y = prm->dy * prm->dy;\n"
"    ulg_real h2z = prm->dz * prm->dz;\n"
"    if (ix + 1u < prm->grid_nx) {\n"
"        unsigned int j = gidx((int)(ix + 1u), (int)iy, (int)iz, ny, nz);\n"
"        q_sum += pairwise_flux(mi, Ti, gami, cpi, grid_accum[j*7u], grid_state[j*10u+3u], grid_state[j*10u+4u], grid_state[j*10u+5u], prm->sub_dt, h2x);\n"
"    }\n"
"    if (ix > 0u) {\n"
"        unsigned int j = gidx((int)(ix - 1u), (int)iy, (int)iz, ny, nz);\n"
"        q_sum += pairwise_flux(mi, Ti, gami, cpi, grid_accum[j*7u], grid_state[j*10u+3u], grid_state[j*10u+4u], grid_state[j*10u+5u], prm->sub_dt, h2x);\n"
"    }\n"
"    if (iy + 1u < ny) {\n"
"        unsigned int j = gidx((int)ix, (int)(iy + 1u), (int)iz, ny, nz);\n"
"        q_sum += pairwise_flux(mi, Ti, gami, cpi, grid_accum[j*7u], grid_state[j*10u+3u], grid_state[j*10u+4u], grid_state[j*10u+5u], prm->sub_dt, h2y);\n"
"    }\n"
"    if (iy > 0u) {\n"
"        unsigned int j = gidx((int)ix, (int)(iy - 1u), (int)iz, ny, nz);\n"
"        q_sum += pairwise_flux(mi, Ti, gami, cpi, grid_accum[j*7u], grid_state[j*10u+3u], grid_state[j*10u+4u], grid_state[j*10u+5u], prm->sub_dt, h2y);\n"
"    }\n"
"    if (iz + 1u < nz) {\n"
"        unsigned int j = gidx((int)ix, (int)iy, (int)(iz + 1u), ny, nz);\n"
"        q_sum += pairwise_flux(mi, Ti, gami, cpi, grid_accum[j*7u], grid_state[j*10u+3u], grid_state[j*10u+4u], grid_state[j*10u+5u], prm->sub_dt, h2z);\n"
"    }\n"
"    if (iz > 0u) {\n"
"        unsigned int j = gidx((int)ix, (int)iy, (int)(iz - 1u), ny, nz);\n"
"        q_sum += pairwise_flux(mi, Ti, gami, cpi, grid_accum[j*7u], grid_state[j*10u+3u], grid_state[j*10u+4u], grid_state[j*10u+5u], prm->sub_dt, h2z);\n"
"    }\n"
"    grid_state[s + 6u] = q_sum;\n"
"}\n"
"\n"
"extern \"C\" __global__ void ulg_cuda_mpm_thermal_g2p_and_force(\n"
"    const UlgCudaParams* prm,\n"
"    const UlgCudaMatRow* materials,\n"
"    UlgCudaParticle* particles,\n"
"    const ulg_real* grid_accum,\n"
"    const ulg_real* grid_state,\n"
"    ulg_real* grid_force) {\n"
"    unsigned int p = blockIdx.x * blockDim.x + threadIdx.x;\n"
"    if (p >= prm->particle_count) return;\n"
"    UlgCudaParticle pt = particles[p];\n"
"    if (!isfinite(pt.pos_x) || !isfinite(pt.pos_y) || !isfinite(pt.pos_z) ||\n"
"        !isfinite(pt.mass) || pt.mass <= ULG_R(0.0)) return;\n"
"    unsigned int mid = ulg_min_u(pt.material_id, ulg_max_u(1u, prm->material_count) - 1u);\n"
"    UlgCudaMatRow mat = materials[mid];\n"
"    ulg_real rho0 = (ulg_real)mat.mech[0];\n"
"    if (!isfinite(rho0) || rho0 <= ULG_R(0.0)) return;\n"
"    ulg_real inv_dx = ULG_R(1.0) / prm->dx;\n"
"    ulg_real inv_dy = ULG_R(1.0) / prm->dy;\n"
"    ulg_real inv_dz = ULG_R(1.0) / prm->dz;\n"
"    ulg_real fx = ULG_R(0.0), fy = ULG_R(0.0), fz = ULG_R(0.0);\n"
"    int bx = bspline_base(pt.pos_x, inv_dx, prm->grid_nx, &fx);\n"
"    int by = bspline_base(pt.pos_y, inv_dy, prm->grid_ny, &fy);\n"
"    int bz = bspline_base(pt.pos_z, inv_dz, prm->grid_nz, &fz);\n"
"    UlgVec3 wx = bspline_w(fx), wy = bspline_w(fy), wz = bspline_w(fz);\n"
"    UlgVec3 px = bspline_phi(fx, inv_dx, wx);\n"
"    UlgVec3 py = bspline_phi(fy, inv_dy, wy);\n"
"    UlgVec3 pz = bspline_phi(fz, inv_dz, wz);\n"
"    ulg_real dh_p = ULG_R(0.0);\n"
"    ulg_real L00 = ULG_R(0.0), L01 = ULG_R(0.0), L02 = ULG_R(0.0);\n"
"    ulg_real L10 = ULG_R(0.0), L11 = ULG_R(0.0), L12 = ULG_R(0.0);\n"
"    ulg_real L20 = ULG_R(0.0), L21 = ULG_R(0.0), L22 = ULG_R(0.0);\n"
"    for (int a = 0; a < 3; ++a) {\n"
"        for (int b = 0; b < 3; ++b) {\n"
"            for (int c = 0; c < 3; ++c) {\n"
"                unsigned int idx = gidx(bx + a, by + b, bz + c, prm->grid_ny, prm->grid_nz);\n"
"                ulg_real w_ip = wx.v[a] * wy.v[b] * wz.v[c];\n"
"                ulg_real gx   = px.v[a] * wy.v[b] * wz.v[c];\n"
"                ulg_real gy   = wx.v[a] * py.v[b] * wz.v[c];\n"
"                ulg_real gz   = wx.v[a] * wy.v[b] * pz.v[c];\n"
"                ulg_real gm   = grid_accum[idx * 7u];\n"
"                unsigned int s = idx * 10u;\n"
"                if (gm > ULG_R(1e-18)) dh_p += w_ip * (grid_state[s + 6u] / gm);\n"
"                ulg_real vx0 = grid_state[s + 0u];\n"
"                ulg_real vy0 = grid_state[s + 1u];\n"
"                ulg_real vz0 = grid_state[s + 2u];\n"
"                L00 += vx0 * gx; L01 += vx0 * gy; L02 += vx0 * gz;\n"
"                L10 += vy0 * gx; L11 += vy0 * gy; L12 += vy0 * gz;\n"
"                L20 += vz0 * gx; L21 += vz0 * gy; L22 += vz0 * gz;\n"
"            }\n"
"        }\n"
"    }\n"
"    ulg_real h_new = pt.enthalpy + dh_p;\n"
"    ulg_real T_new = stefan_temp(h_new, mat);\n"
"    particles[p].enthalpy    = h_new;\n"
"    particles[p].temperature = T_new;\n"
"    ulg_real D00 = L00, D11 = L11, D22 = L22;\n"
"    ulg_real D01 = ULG_R(0.5) * (L01 + L10);\n"
"    ulg_real D02 = ULG_R(0.5) * (L02 + L20);\n"
"    ulg_real D12 = ULG_R(0.5) * (L12 + L21);\n"
"    ulg_real trD3 = (D00 + D11 + D22) / ULG_R(3.0);\n"
"    ulg_real k_vol = (ulg_real)mat.mech[1];\n"
"    ulg_real mu_sh = (ulg_real)mat.mech[2];\n"
"    ulg_real alpha_th = (ulg_real)mat.phase[2];\n"
"    ulg_real P_iso = eshkol_iso_pressure(pt.J, k_vol);\n"
"    ulg_real P_th  = -ULG_R(3.0) * k_vol * alpha_th * (T_new - prm->temp_ref_k) * pt.J;\n"
"    ulg_real P_tot = P_iso + P_th;\n"
"    ulg_real sc    = ULG_R(2.0) * mu_sh * prm->sub_dt;\n"
"    ulg_real t00 = P_tot + sc * (D00 - trD3);\n"
"    ulg_real t11 = P_tot + sc * (D11 - trD3);\n"
"    ulg_real t22 = P_tot + sc * (D22 - trD3);\n"
"    ulg_real t01 = sc * D01;\n"
"    ulg_real t02 = sc * D02;\n"
"    ulg_real t12 = sc * D12;\n"
"    ulg_real V0  = pt.mass / rho0;\n"
"    for (int a = 0; a < 3; ++a) {\n"
"        for (int b = 0; b < 3; ++b) {\n"
"            for (int c = 0; c < 3; ++c) {\n"
"                unsigned int idx = gidx(bx + a, by + b, bz + c, prm->grid_ny, prm->grid_nz);\n"
"                ulg_real gx = px.v[a] * wy.v[b] * wz.v[c];\n"
"                ulg_real gy = wx.v[a] * py.v[b] * wz.v[c];\n"
"                ulg_real gz = wx.v[a] * wy.v[b] * pz.v[c];\n"
"                ulg_real fx_v = -V0 * (t00 * gx + t01 * gy + t02 * gz);\n"
"                ulg_real fy_v = -V0 * (t01 * gx + t11 * gy + t12 * gz);\n"
"                ulg_real fz_v = -V0 * (t02 * gx + t12 * gy + t22 * gz);\n"
"                unsigned int foff = idx * 3u;\n"
"                ulg_atomic_add(&grid_force[foff + 0u], fx_v);\n"
"                ulg_atomic_add(&grid_force[foff + 1u], fy_v);\n"
"                ulg_atomic_add(&grid_force[foff + 2u], fz_v);\n"
"            }\n"
"        }\n"
"    }\n"
"}\n"
"\n"
"extern \"C\" __global__ void ulg_cuda_mpm_grid_vel_update(\n"
"    const UlgCudaParams* prm,\n"
"    const ulg_real* grid_accum,\n"
"    ulg_real* grid_state,\n"
"    const ulg_real* grid_force) {\n"
"    unsigned int i = blockIdx.x * blockDim.x + threadIdx.x;\n"
"    if (i >= prm->num_nodes) return;\n"
"    ulg_real gm = grid_accum[i * 7u];\n"
"    if (gm <= ULG_R(1e-18)) return;\n"
"    unsigned int ny = prm->grid_ny, nz = prm->grid_nz;\n"
"    unsigned int iz = i % nz;\n"
"    unsigned int iy = (i / nz) % ny;\n"
"    unsigned int ix = i / (ny * nz);\n"
"    ulg_real inv_m = ULG_R(1.0) / gm;\n"
"    unsigned int s = i * 10u;\n"
"    unsigned int f = i * 3u;\n"
"    ulg_real vx = grid_state[s + 0u] + prm->sub_dt * inv_m * grid_force[f + 0u] + prm->sub_dt * prm->grav_x;\n"
"    ulg_real vy = grid_state[s + 1u] + prm->sub_dt * inv_m * grid_force[f + 1u] + prm->sub_dt * prm->grav_y;\n"
"    ulg_real vz = grid_state[s + 2u] + prm->sub_dt * inv_m * grid_force[f + 2u] + prm->sub_dt * prm->grav_z;\n"
"    if ((ix < 2u && vx < ULG_R(0.0)) || (ix >= prm->grid_nx - 2u && vx > ULG_R(0.0))) vx = ULG_R(0.0);\n"
"    if ((iy < 2u && vy < ULG_R(0.0)) || (iy >= prm->grid_ny - 2u && vy > ULG_R(0.0))) vy = ULG_R(0.0);\n"
"    if ((iz < 2u && vz < ULG_R(0.0)) || (iz >= prm->grid_nz - 2u && vz > ULG_R(0.0))) vz = ULG_R(0.0);\n"
"    grid_state[s + 7u] = vx;\n"
"    grid_state[s + 8u] = vy;\n"
"    grid_state[s + 9u] = vz;\n"
"}\n"
"\n"
"extern \"C\" __global__ void ulg_cuda_mpm_g2p_advect(\n"
"    const UlgCudaParams* prm,\n"
"    UlgCudaParticle* particles,\n"
"    const ulg_real* grid_state,\n"
"    ulg_real* apic_c) {\n"
"    unsigned int p = blockIdx.x * blockDim.x + threadIdx.x;\n"
"    if (p >= prm->particle_count) return;\n"
"    UlgCudaParticle pt = particles[p];\n"
"    if (!isfinite(pt.pos_x) || !isfinite(pt.pos_y) || !isfinite(pt.pos_z)) return;\n"
"    ulg_real inv_dx = ULG_R(1.0) / prm->dx;\n"
"    ulg_real inv_dy = ULG_R(1.0) / prm->dy;\n"
"    ulg_real inv_dz = ULG_R(1.0) / prm->dz;\n"
"    ulg_real fx = ULG_R(0.0), fy = ULG_R(0.0), fz = ULG_R(0.0);\n"
"    int bx = bspline_base(pt.pos_x, inv_dx, prm->grid_nx, &fx);\n"
"    int by = bspline_base(pt.pos_y, inv_dy, prm->grid_ny, &fy);\n"
"    int bz = bspline_base(pt.pos_z, inv_dz, prm->grid_nz, &fz);\n"
"    UlgVec3 wx = bspline_w(fx), wy = bspline_w(fy), wz = bspline_w(fz);\n"
"    UlgVec3 px = bspline_phi(fx, inv_dx, wx);\n"
"    UlgVec3 py = bspline_phi(fy, inv_dy, wy);\n"
"    UlgVec3 pz = bspline_phi(fz, inv_dz, wz);\n"
"    ulg_real vx = ULG_R(0.0), vy = ULG_R(0.0), vz = ULG_R(0.0);\n"
"    ulg_real C0 = ULG_R(0.0), C1 = ULG_R(0.0), C2 = ULG_R(0.0);\n"
"    ulg_real C3 = ULG_R(0.0), C4 = ULG_R(0.0), C5 = ULG_R(0.0);\n"
"    ulg_real C6 = ULG_R(0.0), C7 = ULG_R(0.0), C8 = ULG_R(0.0);\n"
"    for (int a = 0; a < 3; ++a) {\n"
"        for (int b = 0; b < 3; ++b) {\n"
"            for (int c = 0; c < 3; ++c) {\n"
"                unsigned int idx = gidx(bx + a, by + b, bz + c, prm->grid_ny, prm->grid_nz);\n"
"                ulg_real w_ip = wx.v[a] * wy.v[b] * wz.v[c];\n"
"                ulg_real gx   = px.v[a] * wy.v[b] * wz.v[c];\n"
"                ulg_real gy   = wx.v[a] * py.v[b] * wz.v[c];\n"
"                ulg_real gz   = wx.v[a] * wy.v[b] * pz.v[c];\n"
"                unsigned int s = idx * 10u;\n"
"                ulg_real vix = grid_state[s + 7u];\n"
"                ulg_real viy = grid_state[s + 8u];\n"
"                ulg_real viz = grid_state[s + 9u];\n"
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
"    particles[p].pos_x = pt.pos_x + prm->sub_dt * vx;\n"
"    particles[p].pos_y = pt.pos_y + prm->sub_dt * vy;\n"
"    particles[p].pos_z = pt.pos_z + prm->sub_dt * vz;\n"
"    particles[p].J     = pt.J * (ULG_R(1.0) + prm->sub_dt * (C0 + C4 + C8));\n"
"    unsigned int coff = p * 9u;\n"
"    apic_c[coff + 0u] = C0; apic_c[coff + 1u] = C1; apic_c[coff + 2u] = C2;\n"
"    apic_c[coff + 3u] = C3; apic_c[coff + 4u] = C4; apic_c[coff + 5u] = C5;\n"
"    apic_c[coff + 6u] = C6; apic_c[coff + 7u] = C7; apic_c[coff + 8u] = C8;\n"
"}\n";

static const char* const kCudaKernelNames[7] = {
    "ulg_cuda_mpm_grid_clear",
    "ulg_cuda_mpm_p2g_scatter",
    "ulg_cuda_mpm_grid_normalize",
    "ulg_cuda_mpm_fourier_conduction",
    "ulg_cuda_mpm_thermal_g2p_and_force",
    "ulg_cuda_mpm_grid_vel_update",
    "ulg_cuda_mpm_g2p_advect"
};

/* ---- Process-Wide CUDA + NVRTC Runtime Context ---- */

typedef struct ulg_cuda_api_t {
    void*                       cuda_lib;
    void*                       nvrtc_lib;

    cuInit_fn                   cuInit;
    cuDeviceGetCount_fn         cuDeviceGetCount;
    cuDeviceGet_fn              cuDeviceGet;
    cuDeviceGetName_fn          cuDeviceGetName;
    cuDeviceGetAttribute_fn     cuDeviceGetAttribute;
    cuDevicePrimaryCtxRetain_fn     cuDevicePrimaryCtxRetain;
    cuDevicePrimaryCtxRelease_v2_fn cuDevicePrimaryCtxRelease;
    cuCtxPushCurrent_v2_fn      cuCtxPushCurrent;
    cuCtxPopCurrent_v2_fn       cuCtxPopCurrent;
    cuModuleLoadDataEx_fn       cuModuleLoadDataEx;
    cuModuleUnload_fn           cuModuleUnload;
    cuModuleGetFunction_fn      cuModuleGetFunction;
    cuMemAlloc_v2_fn            cuMemAlloc;
    cuMemFree_v2_fn             cuMemFree;
    cuMemcpyHtoD_v2_fn          cuMemcpyHtoD;
    cuMemcpyDtoH_v2_fn          cuMemcpyDtoH;
    cuStreamCreate_fn           cuStreamCreate;
    cuStreamDestroy_v2_fn       cuStreamDestroy;
    cuStreamSynchronize_fn      cuStreamSynchronize;
    cuLaunchKernel_fn           cuLaunchKernel;
    cuEventCreate_fn            cuEventCreate;
    cuEventDestroy_v2_fn        cuEventDestroy;
    cuEventRecord_fn            cuEventRecord;
    cuEventSynchronize_fn       cuEventSynchronize;
    cuEventElapsedTime_fn       cuEventElapsedTime;

    nvrtcCreateProgram_fn       nvrtcCreateProgram;
    nvrtcDestroyProgram_fn      nvrtcDestroyProgram;
    nvrtcCompileProgram_fn      nvrtcCompileProgram;
    nvrtcGetProgramLogSize_fn   nvrtcGetProgramLogSize;
    nvrtcGetProgramLog_fn       nvrtcGetProgramLog;
    nvrtcGetPTXSize_fn          nvrtcGetPTXSize;
    nvrtcGetPTX_fn              nvrtcGetPTX;
} ulg_cuda_api_t;

typedef struct ulg_cuda_module_set_t {
    int               loaded;
    ulg_cu_module_t   mod;
    ulg_cu_function_t fn[7];
} ulg_cuda_module_set_t;

typedef struct ulg_cuda_ctx_t {
    int                   initialized;
    int                   available;
    int                   f64_mode;
    int                   cc_major;
    int                   cc_minor;
    uint32_t              unified_memory;
    char                  device_name[128];
    char                  last_compile_log[1024];
    ulg_cu_device_t       device;
    ulg_cu_context_t      primary_ctx;
    ulg_cuda_api_t        api;
    ulg_cuda_module_set_t mod_f32;
    ulg_cuda_module_set_t mod_f64;
} ulg_cuda_ctx_t;

static pthread_mutex_t g_cuda_mutex = PTHREAD_MUTEX_INITIALIZER;
static ulg_cuda_ctx_t  g_cuda_ctx;

static uint64_t cuda_monotonic_now_ns(void) {
    struct timespec ts;
    if (clock_gettime(CLOCK_MONOTONIC, &ts) != 0) {
        return 0u;
    }
    return (uint64_t)ts.tv_sec * 1000000000ull + (uint64_t)ts.tv_nsec;
}

static int cuda_load_sym(void* lib, const char* name, void* fn_ptr_out, size_t fn_size) {
    void* sym = dlsym(lib, name);
    if (!sym) {
        return 0;
    }
    memcpy(fn_ptr_out, &sym, fn_size);
    return 1;
}

static int cuda_load_sym_fallback(
    void* lib,
    const char* primary_name,
    const char* fallback_name,
    void* fn_ptr_out,
    size_t fn_size
) {
    if (cuda_load_sym(lib, primary_name, fn_ptr_out, fn_size)) {
        return 1;
    }
    if (fallback_name && cuda_load_sym(lib, fallback_name, fn_ptr_out, fn_size)) {
        return 1;
    }
    return 0;
}

static void cuda_record_nvrtc_log_locked(const ulg_cuda_api_t* api, ulg_nvrtc_program_t prog) {
    g_cuda_ctx.last_compile_log[0] = '\0';
    if (!prog || !api->nvrtcGetProgramLogSize || !api->nvrtcGetProgramLog) {
        return;
    }
    size_t log_sz = 0u;
    if (api->nvrtcGetProgramLogSize(prog, &log_sz) != ULG_NVRTC_SUCCESS || log_sz <= 1u) {
        return;
    }
    char* log_buf = (char*)malloc(log_sz + 1u);
    if (!log_buf) {
        return;
    }
    if (api->nvrtcGetProgramLog(prog, log_buf) == ULG_NVRTC_SUCCESS) {
        log_buf[log_sz] = '\0';
        snprintf(g_cuda_ctx.last_compile_log, sizeof(g_cuda_ctx.last_compile_log), "%s", log_buf);
    }
    free(log_buf);
}

static int cuda_compile_module_locked(int use_f64, ulg_cuda_module_set_t* out_set) {
    if (out_set->loaded) {
        return 1;
    }
    const ulg_cuda_api_t* api = &g_cuda_ctx.api;

    char arch_opt[64];
    int cc = g_cuda_ctx.cc_major * 10 + g_cuda_ctx.cc_minor;
    if (cc < 60) cc = 60;
    snprintf(arch_opt, sizeof(arch_opt), "--gpu-architecture=compute_%d", cc);

    const char* attempt_opts[3][2] = {
        { NULL, NULL },
        { NULL, NULL },
        { NULL, NULL }
    };
    int attempt_nopts[3] = { 0, 0, 0 };

    attempt_opts[0][attempt_nopts[0]++] = arch_opt;
    if (use_f64) attempt_opts[0][attempt_nopts[0]++] = "-DULG_CUDA_F64=1";

    /* Fallback when runtime NVRTC predates GPU compute capability */
    attempt_opts[1][attempt_nopts[1]++] = "--gpu-architecture=compute_70";
    if (use_f64) attempt_opts[1][attempt_nopts[1]++] = "-DULG_CUDA_F64=1";

    if (use_f64) attempt_opts[2][attempt_nopts[2]++] = "-DULG_CUDA_F64=1";

    ulg_nvrtc_program_t prog = NULL;
    ulg_nvrtc_result_t cres = -1;
    g_cuda_ctx.last_compile_log[0] = '\0';

    /* Create and destroy a fresh nvrtcProgram for each fallback option set */
    for (int attempt = 0; attempt < 3; ++attempt) {
        ulg_nvrtc_program_t cand = NULL;
        if (api->nvrtcCreateProgram(&cand, kUlgMpmCudaSource, "ulg_mpm_cuda.cu", 0, NULL, NULL)
            != ULG_NVRTC_SUCCESS || !cand) {
            continue;
        }
        const char* const* opts_ptr = (attempt_nopts[attempt] > 0) ? attempt_opts[attempt] : NULL;
        cres = api->nvrtcCompileProgram(cand, attempt_nopts[attempt], opts_ptr);
        if (cres == ULG_NVRTC_SUCCESS) {
            prog = cand;
            break;
        }
        cuda_record_nvrtc_log_locked(api, cand);
        (void)api->nvrtcDestroyProgram(&cand);
    }

    if (cres != ULG_NVRTC_SUCCESS || !prog) {
        return 0;
    }

    size_t ptx_size = 0u;
    if (api->nvrtcGetPTXSize(prog, &ptx_size) != ULG_NVRTC_SUCCESS || ptx_size == 0u) {
        (void)api->nvrtcDestroyProgram(&prog);
        return 0;
    }

    char* ptx = (char*)malloc(ptx_size + 1u);
    if (!ptx) {
        (void)api->nvrtcDestroyProgram(&prog);
        return 0;
    }
    if (api->nvrtcGetPTX(prog, ptx) != ULG_NVRTC_SUCCESS) {
        free(ptx);
        (void)api->nvrtcDestroyProgram(&prog);
        return 0;
    }
    ptx[ptx_size] = '\0';
    (void)api->nvrtcDestroyProgram(&prog);

    ulg_cu_module_t mod = NULL;
    if (api->cuModuleLoadDataEx(&mod, ptx, 0u, NULL, NULL) != ULG_CUDA_SUCCESS || !mod) {
        free(ptx);
        return 0;
    }
    free(ptx);

    ulg_cu_function_t fns[7];
    memset(fns, 0, sizeof(fns));
    for (size_t k = 0u; k < 7u; ++k) {
        if (api->cuModuleGetFunction(&fns[k], mod, kCudaKernelNames[k]) != ULG_CUDA_SUCCESS || !fns[k]) {
            (void)api->cuModuleUnload(mod);
            return 0;
        }
    }

    out_set->mod = mod;
    memcpy(out_set->fn, fns, sizeof(fns));
    out_set->loaded = 1;
    return 1;
}

static int ensure_cuda_initialized_locked(void) {
    if (g_cuda_ctx.initialized) {
        return g_cuda_ctx.available;
    }
    g_cuda_ctx.initialized = 1;
    g_cuda_ctx.available   = 0;

    const char* prec_env = getenv("ULG_CUDA_PRECISION");
    if (prec_env && strcmp(prec_env, "f64") == 0) {
        g_cuda_ctx.f64_mode = 1;
    }

    static const char* const kCudaLibs[] = {
        "libcuda.so.1",
        "libcuda.so",
        "libcuda.dylib"
    };
    static const char* const kNvrtcLibs[] = {
        "libnvrtc.so.12",
        "libnvrtc.so.13",
        "libnvrtc.so.11.2",
        "libnvrtc.so",
        "libnvrtc.dylib"
    };

    ulg_cuda_api_t* api = &g_cuda_ctx.api;
    if (!api->cuda_lib) {
        for (size_t i = 0u; i < sizeof(kCudaLibs) / sizeof(kCudaLibs[0]); ++i) {
            api->cuda_lib = dlopen(kCudaLibs[i], RTLD_LAZY | RTLD_LOCAL);
            if (api->cuda_lib) break;
        }
    }
    if (!api->nvrtc_lib) {
        for (size_t i = 0u; i < sizeof(kNvrtcLibs) / sizeof(kNvrtcLibs[0]); ++i) {
            api->nvrtc_lib = dlopen(kNvrtcLibs[i], RTLD_LAZY | RTLD_LOCAL);
            if (api->nvrtc_lib) break;
        }
    }
    if (!api->cuda_lib || !api->nvrtc_lib) {
        /* cuInit has not been called yet, so closing partial dlopen handles is safe */
        if (api->nvrtc_lib) {
            (void)dlclose(api->nvrtc_lib);
            api->nvrtc_lib = NULL;
        }
        if (api->cuda_lib) {
            (void)dlclose(api->cuda_lib);
            api->cuda_lib = NULL;
        }
        return 0;
    }

    /* Resolve every required CUDA Driver API v2 & NVRTC symbol via memcpy (zero UB) */
    int ok = 1;
    ok &= cuda_load_sym(api->cuda_lib, "cuInit", &api->cuInit, sizeof(api->cuInit));
    ok &= cuda_load_sym(api->cuda_lib, "cuDeviceGetCount", &api->cuDeviceGetCount, sizeof(api->cuDeviceGetCount));
    ok &= cuda_load_sym(api->cuda_lib, "cuDeviceGet", &api->cuDeviceGet, sizeof(api->cuDeviceGet));
    ok &= cuda_load_sym(api->cuda_lib, "cuDeviceGetName", &api->cuDeviceGetName, sizeof(api->cuDeviceGetName));
    ok &= cuda_load_sym(api->cuda_lib, "cuDeviceGetAttribute", &api->cuDeviceGetAttribute, sizeof(api->cuDeviceGetAttribute));
    ok &= cuda_load_sym(api->cuda_lib, "cuDevicePrimaryCtxRetain", &api->cuDevicePrimaryCtxRetain, sizeof(api->cuDevicePrimaryCtxRetain));
    ok &= cuda_load_sym_fallback(api->cuda_lib, "cuDevicePrimaryCtxRelease_v2", "cuDevicePrimaryCtxRelease", &api->cuDevicePrimaryCtxRelease, sizeof(api->cuDevicePrimaryCtxRelease));
    ok &= cuda_load_sym_fallback(api->cuda_lib, "cuCtxPushCurrent_v2", "cuCtxPushCurrent", &api->cuCtxPushCurrent, sizeof(api->cuCtxPushCurrent));
    ok &= cuda_load_sym_fallback(api->cuda_lib, "cuCtxPopCurrent_v2", "cuCtxPopCurrent", &api->cuCtxPopCurrent, sizeof(api->cuCtxPopCurrent));
    ok &= cuda_load_sym(api->cuda_lib, "cuModuleLoadDataEx", &api->cuModuleLoadDataEx, sizeof(api->cuModuleLoadDataEx));
    ok &= cuda_load_sym(api->cuda_lib, "cuModuleUnload", &api->cuModuleUnload, sizeof(api->cuModuleUnload));
    ok &= cuda_load_sym(api->cuda_lib, "cuModuleGetFunction", &api->cuModuleGetFunction, sizeof(api->cuModuleGetFunction));
    ok &= cuda_load_sym(api->cuda_lib, "cuMemAlloc_v2", &api->cuMemAlloc, sizeof(api->cuMemAlloc));
    ok &= cuda_load_sym(api->cuda_lib, "cuMemFree_v2", &api->cuMemFree, sizeof(api->cuMemFree));
    ok &= cuda_load_sym(api->cuda_lib, "cuMemcpyHtoD_v2", &api->cuMemcpyHtoD, sizeof(api->cuMemcpyHtoD));
    ok &= cuda_load_sym(api->cuda_lib, "cuMemcpyDtoH_v2", &api->cuMemcpyDtoH, sizeof(api->cuMemcpyDtoH));
    ok &= cuda_load_sym(api->cuda_lib, "cuStreamCreate", &api->cuStreamCreate, sizeof(api->cuStreamCreate));
    ok &= cuda_load_sym_fallback(api->cuda_lib, "cuStreamDestroy_v2", "cuStreamDestroy", &api->cuStreamDestroy, sizeof(api->cuStreamDestroy));
    ok &= cuda_load_sym(api->cuda_lib, "cuStreamSynchronize", &api->cuStreamSynchronize, sizeof(api->cuStreamSynchronize));
    ok &= cuda_load_sym(api->cuda_lib, "cuLaunchKernel", &api->cuLaunchKernel, sizeof(api->cuLaunchKernel));
    ok &= cuda_load_sym(api->cuda_lib, "cuEventCreate", &api->cuEventCreate, sizeof(api->cuEventCreate));
    ok &= cuda_load_sym_fallback(api->cuda_lib, "cuEventDestroy_v2", "cuEventDestroy", &api->cuEventDestroy, sizeof(api->cuEventDestroy));
    ok &= cuda_load_sym(api->cuda_lib, "cuEventRecord", &api->cuEventRecord, sizeof(api->cuEventRecord));
    ok &= cuda_load_sym(api->cuda_lib, "cuEventSynchronize", &api->cuEventSynchronize, sizeof(api->cuEventSynchronize));
    ok &= cuda_load_sym(api->cuda_lib, "cuEventElapsedTime", &api->cuEventElapsedTime, sizeof(api->cuEventElapsedTime));

    ok &= cuda_load_sym(api->nvrtc_lib, "nvrtcCreateProgram", &api->nvrtcCreateProgram, sizeof(api->nvrtcCreateProgram));
    ok &= cuda_load_sym(api->nvrtc_lib, "nvrtcDestroyProgram", &api->nvrtcDestroyProgram, sizeof(api->nvrtcDestroyProgram));
    ok &= cuda_load_sym(api->nvrtc_lib, "nvrtcCompileProgram", &api->nvrtcCompileProgram, sizeof(api->nvrtcCompileProgram));
    ok &= cuda_load_sym(api->nvrtc_lib, "nvrtcGetProgramLogSize", &api->nvrtcGetProgramLogSize, sizeof(api->nvrtcGetProgramLogSize));
    ok &= cuda_load_sym(api->nvrtc_lib, "nvrtcGetProgramLog", &api->nvrtcGetProgramLog, sizeof(api->nvrtcGetProgramLog));
    ok &= cuda_load_sym(api->nvrtc_lib, "nvrtcGetPTXSize", &api->nvrtcGetPTXSize, sizeof(api->nvrtcGetPTXSize));
    ok &= cuda_load_sym(api->nvrtc_lib, "nvrtcGetPTX", &api->nvrtcGetPTX, sizeof(api->nvrtcGetPTX));

    if (!ok) {
        (void)dlclose(api->nvrtc_lib);
        api->nvrtc_lib = NULL;
        (void)dlclose(api->cuda_lib);
        api->cuda_lib = NULL;
        return 0;
    }

    /* NEVER dlclose libcuda after cuInit! */
    if (api->cuInit(0u) != ULG_CUDA_SUCCESS) {
        return 0;
    }

    int dev_count = 0;
    if (api->cuDeviceGetCount(&dev_count) != ULG_CUDA_SUCCESS || dev_count <= 0) {
        return 0;
    }

    int dev_ordinal = 0;
    const char* dev_env = getenv("ULG_CUDA_DEVICE");
    if (dev_env && dev_env[0] != '\0') {
        char* endptr = NULL;
        errno = 0;
        long parsed = strtol(dev_env, &endptr, 10);
        if (errno != 0 || endptr == dev_env || *endptr != '\0' ||
            parsed < 0L || parsed >= (long)dev_count) {
            return 0;
        }
        dev_ordinal = (int)parsed;
    }

    ulg_cu_device_t dev = 0;
    if (api->cuDeviceGet(&dev, dev_ordinal) != ULG_CUDA_SUCCESS) {
        return 0;
    }

    char name[128];
    memset(name, 0, sizeof(name));
    if (api->cuDeviceGetName(name, (int)sizeof(name) - 1, dev) != ULG_CUDA_SUCCESS || name[0] == '\0') {
        snprintf(name, sizeof(name), "NVIDIA CUDA GPU");
    }

    int cc_maj = 7, cc_min = 0, integrated = 0;
    if (api->cuDeviceGetAttribute(&cc_maj, ULG_CU_DEVICE_ATTR_CC_MAJOR, dev) != ULG_CUDA_SUCCESS) {
        cc_maj = 7;
    }
    if (api->cuDeviceGetAttribute(&cc_min, ULG_CU_DEVICE_ATTR_CC_MINOR, dev) != ULG_CUDA_SUCCESS) {
        cc_min = 0;
    }
    if (api->cuDeviceGetAttribute(&integrated, ULG_CU_DEVICE_ATTR_INTEGRATED, dev) != ULG_CUDA_SUCCESS) {
        integrated = 0;
    }

    ulg_cu_context_t pctx = NULL;
    if (api->cuDevicePrimaryCtxRetain(&pctx, dev) != ULG_CUDA_SUCCESS || !pctx) {
        return 0;
    }
    if (api->cuCtxPushCurrent(pctx) != ULG_CUDA_SUCCESS) {
        (void)api->cuDevicePrimaryCtxRelease(dev);
        return 0;
    }

    g_cuda_ctx.device         = dev;
    g_cuda_ctx.primary_ctx    = pctx;
    g_cuda_ctx.cc_major       = cc_maj;
    g_cuda_ctx.cc_minor       = cc_min;
    g_cuda_ctx.unified_memory = (integrated != 0) ? 1u : 0u;
    snprintf(g_cuda_ctx.device_name, sizeof(g_cuda_ctx.device_name), "%s", name);

    int mod_ok = cuda_compile_module_locked(0, &g_cuda_ctx.mod_f32);
    ulg_cu_context_t popped = NULL;
    (void)api->cuCtxPopCurrent(&popped);

    if (!mod_ok) {
        (void)api->cuDevicePrimaryCtxRelease(dev);
        g_cuda_ctx.primary_ctx = NULL;
        return 0;
    }

    g_cuda_ctx.available = 1;
    return 1;
}

static int cuda_narrow_f64_to_f32(double v, float* out) {
    if (!isfinite(v)) return 0;
    float f = (float)v;
    if (!isfinite(f)) return 0;
    *out = f;
    return 1;
}

/* ---- Public CUDA Backend Entrypoints ---- */

const char* ulg_cuda_get_mpm_kernel_source(void) {
    return kUlgMpmCudaSource;
}

int ulg_cuda_backend_get_f64_mode(void) {
    pthread_mutex_lock(&g_cuda_mutex);
    int mode = g_cuda_ctx.f64_mode;
    pthread_mutex_unlock(&g_cuda_mutex);
    return mode;
}

void ulg_cuda_backend_set_f64_mode(int enable_f64) {
    pthread_mutex_lock(&g_cuda_mutex);
    g_cuda_ctx.f64_mode = (enable_f64 != 0) ? 1 : 0;
    pthread_mutex_unlock(&g_cuda_mutex);
}

int ulg_cuda_backend_probe(char* device_name, size_t cap, uint32_t* out_unified_mem) {
    pthread_mutex_lock(&g_cuda_mutex);
    int ok = ensure_cuda_initialized_locked();
    if (ok) {
        if (device_name && cap > 0u) {
            snprintf(device_name, cap, "%s", g_cuda_ctx.device_name);
        }
        if (out_unified_mem) {
            *out_unified_mem = g_cuda_ctx.unified_memory;
        }
    }
    pthread_mutex_unlock(&g_cuda_mutex);
    return ok;
}

ulg_status_t ulg_cuda_backend_step(
    const ulg_gpu_step_desc_t* desc,
    ulg_gpu_telemetry_t* out_telem
) {
    /* 1. Identical fail-closed validation to ulg_world_metal.m */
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

    const double dx_d     = desc->domain_size / (double)desc->grid_nx;
    const double dy_d     = desc->domain_size / (double)desc->grid_ny;
    const double dz_d     = desc->domain_size / (double)desc->grid_nz;
    const double sub_dt_d = desc->dt / (double)desc->substeps;
    if (!isfinite(dx_d) || dx_d <= 0.0 || !isfinite(1.0 / dx_d) ||
        !isfinite(dy_d) || dy_d <= 0.0 || !isfinite(1.0 / dy_d) ||
        !isfinite(dz_d) || dz_d <= 0.0 || !isfinite(1.0 / dz_d) ||
        !isfinite(sub_dt_d) || sub_dt_d <= 0.0) {
        return ULG_ERR_INVALID_ARG;
    }

    const uint64_t t_host_start = cuda_monotonic_now_ns();

    pthread_mutex_lock(&g_cuda_mutex);
    if (!ensure_cuda_initialized_locked()) {
        pthread_mutex_unlock(&g_cuda_mutex);
        return ULG_ERR_UNAVAILABLE;
    }

    const int use_f64 = g_cuda_ctx.f64_mode;
    const ulg_cuda_api_t* api = &g_cuda_ctx.api;

    float dx_f = 0.0f, dy_f = 0.0f, dz_f = 0.0f, sub_dt_f = 0.0f;
    float gx_f = 0.0f, gy_f = 0.0f, gz_f = 0.0f, tref_f = 0.0f;
    if (!use_f64) {
        if (!cuda_narrow_f64_to_f32(dx_d, &dx_f) || dx_f <= 0.0f || !isfinite(1.0f / dx_f) ||
            !cuda_narrow_f64_to_f32(dy_d, &dy_f) || dy_f <= 0.0f || !isfinite(1.0f / dy_f) ||
            !cuda_narrow_f64_to_f32(dz_d, &dz_f) || dz_f <= 0.0f || !isfinite(1.0f / dz_f) ||
            !cuda_narrow_f64_to_f32(sub_dt_d, &sub_dt_f) || sub_dt_f <= 0.0f ||
            !cuda_narrow_f64_to_f32(desc->gravity[0], &gx_f) ||
            !cuda_narrow_f64_to_f32(desc->gravity[1], &gy_f) ||
            !cuda_narrow_f64_to_f32(desc->gravity[2], &gz_f) ||
            !cuda_narrow_f64_to_f32(desc->temp_ref_k, &tref_f)) {
            pthread_mutex_unlock(&g_cuda_mutex);
            return ULG_ERR_INVALID_ARG;
        }
    }

    const size_t real_size    = use_f64 ? sizeof(double) : sizeof(float);
    const size_t params_bytes = use_f64 ? sizeof(UlgCudaParamsF64) : sizeof(UlgGpuMpmParams);
    const size_t mats_bytes   = (size_t)ULG_MAX_MATERIALS * sizeof(UlgUnifiedMatRow);
    const size_t part_elem_sz = use_f64 ? sizeof(UlgCudaParticleF64) : sizeof(UlgGpuMpmParticle);
    const size_t n_alloc      = (size_t)((N > 0u) ? N : 1u);
    const size_t part_bytes   = n_alloc * part_elem_sz;
    const size_t apic_bytes   = n_alloc * 9u * real_size;
    const size_t accum_bytes  = (size_t)G * 7u * real_size;
    const size_t state_bytes  = (size_t)G * 10u * real_size;
    const size_t force_bytes  = (size_t)G * 3u * real_size;
    const size_t total_bytes  =
        params_bytes + mats_bytes + part_bytes + apic_bytes +
        accum_bytes + state_bytes + force_bytes;

    /* Strict < 64 MiB GPU device-buffer budget */
    if (total_bytes >= (size_t)ULG_GPU_MAX_BUFFER_BYTES) {
        pthread_mutex_unlock(&g_cuda_mutex);
        return ULG_ERR_CAPACITY;
    }

    ulg_status_t status = ULG_OK;
    int ctx_pushed = 0;
    void* h_params = NULL;
    UlgUnifiedMatRow* h_mats = NULL;
    void* h_parts = NULL;
    void* h_apic = NULL;

    ulg_cu_devptr_t d_params = 0u, d_mats = 0u, d_parts = 0u, d_apic = 0u;
    ulg_cu_devptr_t d_accum = 0u, d_state = 0u, d_force = 0u;
    ulg_cu_stream_t stream = NULL;
    ulg_cu_event_t  ev_start = NULL, ev_end = NULL;
    uint64_t gpu_time_ns = 0u;

    char dev_name_copy[128];
    snprintf(dev_name_copy, sizeof(dev_name_copy), "%s", g_cuda_ctx.device_name);
    uint32_t unified_flag = g_cuda_ctx.unified_memory;

    if (api->cuCtxPushCurrent(g_cuda_ctx.primary_ctx) != ULG_CUDA_SUCCESS) {
        status = ULG_ERR_IO;
        goto cleanup;
    }
    ctx_pushed = 1;

    ulg_cuda_module_set_t* mset = use_f64 ? &g_cuda_ctx.mod_f64 : &g_cuda_ctx.mod_f32;
    if (use_f64 && !mset->loaded) {
        if (!cuda_compile_module_locked(1, mset)) {
            status = ULG_ERR_UNAVAILABLE;
            goto cleanup;
        }
    }

    h_params = calloc(1u, params_bytes);
    h_mats   = (UlgUnifiedMatRow*)calloc(ULG_MAX_MATERIALS, sizeof(UlgUnifiedMatRow));
    h_parts  = calloc(n_alloc, part_elem_sz);
    h_apic   = calloc(n_alloc * 9u, real_size);
    if (!h_params || !h_mats || !h_parts || !h_apic) {
        status = ULG_ERR_OOM;
        goto cleanup;
    }

    memcpy(h_mats, desc->materials, (size_t)desc->material_count * sizeof(UlgUnifiedMatRow));

    if (!use_f64) {
        UlgGpuMpmParams* prm = (UlgGpuMpmParams*)h_params;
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

        UlgGpuMpmParticle* mp = (UlgGpuMpmParticle*)h_parts;
        for (uint32_t i = 0u; i < desc->particle_count; ++i) {
            if (desc->material_id[i] >= desc->material_count ||
                !cuda_narrow_f64_to_f32(desc->pos_x[i], &mp[i].pos_x) ||
                !cuda_narrow_f64_to_f32(desc->pos_y[i], &mp[i].pos_y) ||
                !cuda_narrow_f64_to_f32(desc->pos_z[i], &mp[i].pos_z) ||
                !cuda_narrow_f64_to_f32(desc->mass[i], &mp[i].mass) || mp[i].mass <= 0.0f ||
                !cuda_narrow_f64_to_f32(desc->vel_x[i], &mp[i].vel_x) ||
                !cuda_narrow_f64_to_f32(desc->vel_y[i], &mp[i].vel_y) ||
                !cuda_narrow_f64_to_f32(desc->vel_z[i], &mp[i].vel_z) ||
                !cuda_narrow_f64_to_f32(desc->enthalpy[i], &mp[i].enthalpy) ||
                !cuda_narrow_f64_to_f32(desc->temperature[i], &mp[i].temperature) ||
                !cuda_narrow_f64_to_f32(desc->J[i], &mp[i].J) || mp[i].J <= 0.0f) {
                status = ULG_ERR_INVALID_ARG;
                goto cleanup;
            }
            mp[i].material_id = desc->material_id[i];
            mp[i].pad0        = 0u;
        }
    } else {
        UlgCudaParamsF64* prm = (UlgCudaParamsF64*)h_params;
        prm->grid_nx        = desc->grid_nx;
        prm->grid_ny        = desc->grid_ny;
        prm->grid_nz        = desc->grid_nz;
        prm->num_nodes      = (uint32_t)G;
        prm->particle_count = desc->particle_count;
        prm->material_count = desc->material_count;
        prm->dx             = dx_d;
        prm->dy             = dy_d;
        prm->dz             = dz_d;
        prm->sub_dt         = sub_dt_d;
        prm->grav_x         = desc->gravity[0];
        prm->grav_y         = desc->gravity[1];
        prm->grav_z         = desc->gravity[2];
        prm->temp_ref_k     = desc->temp_ref_k;

        UlgCudaParticleF64* mp = (UlgCudaParticleF64*)h_parts;
        for (uint32_t i = 0u; i < desc->particle_count; ++i) {
            if (desc->material_id[i] >= desc->material_count ||
                !isfinite(desc->pos_x[i]) || !isfinite(desc->pos_y[i]) || !isfinite(desc->pos_z[i]) ||
                !isfinite(desc->mass[i]) || desc->mass[i] <= 0.0 ||
                !isfinite(desc->vel_x[i]) || !isfinite(desc->vel_y[i]) || !isfinite(desc->vel_z[i]) ||
                !isfinite(desc->enthalpy[i]) || !isfinite(desc->temperature[i]) ||
                !isfinite(desc->J[i]) || desc->J[i] <= 0.0) {
                status = ULG_ERR_INVALID_ARG;
                goto cleanup;
            }
            mp[i].pos_x       = desc->pos_x[i];
            mp[i].pos_y       = desc->pos_y[i];
            mp[i].pos_z       = desc->pos_z[i];
            mp[i].mass        = desc->mass[i];
            mp[i].vel_x       = desc->vel_x[i];
            mp[i].vel_y       = desc->vel_y[i];
            mp[i].vel_z       = desc->vel_z[i];
            mp[i].enthalpy    = desc->enthalpy[i];
            mp[i].temperature = desc->temperature[i];
            mp[i].J           = desc->J[i];
            mp[i].material_id = desc->material_id[i];
            mp[i].pad0        = 0u;
        }
    }

    /* Allocate device buffers */
    if (api->cuMemAlloc(&d_params, params_bytes) != ULG_CUDA_SUCCESS ||
        api->cuMemAlloc(&d_mats,   mats_bytes)   != ULG_CUDA_SUCCESS ||
        api->cuMemAlloc(&d_parts,  part_bytes)   != ULG_CUDA_SUCCESS ||
        api->cuMemAlloc(&d_apic,   apic_bytes)   != ULG_CUDA_SUCCESS ||
        api->cuMemAlloc(&d_accum,  accum_bytes)  != ULG_CUDA_SUCCESS ||
        api->cuMemAlloc(&d_state,  state_bytes)  != ULG_CUDA_SUCCESS ||
        api->cuMemAlloc(&d_force,  force_bytes)  != ULG_CUDA_SUCCESS) {
        status = ULG_ERR_OOM;
        goto cleanup;
    }

    /* Upload host inputs (including zeroed h_apic so early kernel returns never leak VRAM) */
    if (api->cuMemcpyHtoD(d_params, h_params, params_bytes) != ULG_CUDA_SUCCESS ||
        api->cuMemcpyHtoD(d_mats,   h_mats,   mats_bytes)   != ULG_CUDA_SUCCESS ||
        api->cuMemcpyHtoD(d_parts,  h_parts,  part_bytes)   != ULG_CUDA_SUCCESS ||
        api->cuMemcpyHtoD(d_apic,   h_apic,   apic_bytes)   != ULG_CUDA_SUCCESS) {
        status = ULG_ERR_IO;
        goto cleanup;
    }

    if (api->cuStreamCreate(&stream, ULG_CU_STREAM_NON_BLOCKING) != ULG_CUDA_SUCCESS ||
        api->cuEventCreate(&ev_start, ULG_CU_EVENT_DEFAULT) != ULG_CUDA_SUCCESS ||
        api->cuEventCreate(&ev_end, ULG_CU_EVENT_DEFAULT) != ULG_CUDA_SUCCESS) {
        status = ULG_ERR_IO;
        goto cleanup;
    }

    const unsigned int blk = ULG_CUDA_BLOCK_SIZE;
    const unsigned int grid_nodes = (unsigned int)((G + (uint64_t)blk - 1ull) / (uint64_t)blk);
    const unsigned int grid_parts = (N > 0u) ? (unsigned int)((N + (uint64_t)blk - 1ull) / (uint64_t)blk) : 0u;

    if (api->cuEventRecord(ev_start, stream) != ULG_CUDA_SUCCESS) {
        status = ULG_ERR_IO;
        goto cleanup;
    }

    for (uint32_t s_idx = 0u; s_idx < desc->substeps; ++s_idx) {
        void* args_clear[4] = { &d_params, &d_accum, &d_state, &d_force };
        if (api->cuLaunchKernel(mset->fn[0], grid_nodes, 1u, 1u, blk, 1u, 1u, 0u, stream, args_clear, NULL)
            != ULG_CUDA_SUCCESS) {
            status = ULG_ERR_IO;
            goto cleanup;
        }

        if (N > 0u) {
            void* args_p2g[4] = { &d_params, &d_mats, &d_parts, &d_accum };
            if (api->cuLaunchKernel(mset->fn[1], grid_parts, 1u, 1u, blk, 1u, 1u, 0u, stream, args_p2g, NULL)
                != ULG_CUDA_SUCCESS) {
                status = ULG_ERR_IO;
                goto cleanup;
            }
        }

        void* args_norm[3] = { &d_params, &d_accum, &d_state };
        if (api->cuLaunchKernel(mset->fn[2], grid_nodes, 1u, 1u, blk, 1u, 1u, 0u, stream, args_norm, NULL)
            != ULG_CUDA_SUCCESS) {
            status = ULG_ERR_IO;
            goto cleanup;
        }

        void* args_cond[3] = { &d_params, &d_accum, &d_state };
        if (api->cuLaunchKernel(mset->fn[3], grid_nodes, 1u, 1u, blk, 1u, 1u, 0u, stream, args_cond, NULL)
            != ULG_CUDA_SUCCESS) {
            status = ULG_ERR_IO;
            goto cleanup;
        }

        if (N > 0u) {
            void* args_force[6] = { &d_params, &d_mats, &d_parts, &d_accum, &d_state, &d_force };
            if (api->cuLaunchKernel(mset->fn[4], grid_parts, 1u, 1u, blk, 1u, 1u, 0u, stream, args_force, NULL)
                != ULG_CUDA_SUCCESS) {
                status = ULG_ERR_IO;
                goto cleanup;
            }
        }

        void* args_vel[4] = { &d_params, &d_accum, &d_state, &d_force };
        if (api->cuLaunchKernel(mset->fn[5], grid_nodes, 1u, 1u, blk, 1u, 1u, 0u, stream, args_vel, NULL)
            != ULG_CUDA_SUCCESS) {
            status = ULG_ERR_IO;
            goto cleanup;
        }

        if (N > 0u) {
            void* args_g2p[4] = { &d_params, &d_parts, &d_state, &d_apic };
            if (api->cuLaunchKernel(mset->fn[6], grid_parts, 1u, 1u, blk, 1u, 1u, 0u, stream, args_g2p, NULL)
                != ULG_CUDA_SUCCESS) {
                status = ULG_ERR_IO;
                goto cleanup;
            }
        }
    }

    if (api->cuEventRecord(ev_end, stream) != ULG_CUDA_SUCCESS ||
        api->cuEventSynchronize(ev_end) != ULG_CUDA_SUCCESS ||
        api->cuStreamSynchronize(stream) != ULG_CUDA_SUCCESS) {
        status = ULG_ERR_IO;
        goto cleanup;
    }

    {
        float elapsed_ms = 0.0f;
        if (api->cuEventElapsedTime(&elapsed_ms, ev_start, ev_end) == ULG_CUDA_SUCCESS &&
            isfinite(elapsed_ms) && elapsed_ms > 0.0f) {
            gpu_time_ns = (uint64_t)((double)elapsed_ms * 1.0e6);
        }
    }

    if (N > 0u) {
        if (api->cuMemcpyDtoH(h_parts, d_parts, part_bytes) != ULG_CUDA_SUCCESS ||
            api->cuMemcpyDtoH(h_apic,  d_apic,  apic_bytes) != ULG_CUDA_SUCCESS) {
            status = ULG_ERR_IO;
            goto cleanup;
        }
        if (!use_f64) {
            const UlgGpuMpmParticle* mp = (const UlgGpuMpmParticle*)h_parts;
            const float* apic_out = (const float*)h_apic;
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
        } else {
            const UlgCudaParticleF64* mp = (const UlgCudaParticleF64*)h_parts;
            const double* apic_out = (const double*)h_apic;
            for (uint32_t i = 0u; i < desc->particle_count; ++i) {
                desc->pos_x[i]       = mp[i].pos_x;
                desc->pos_y[i]       = mp[i].pos_y;
                desc->pos_z[i]       = mp[i].pos_z;
                desc->vel_x[i]       = mp[i].vel_x;
                desc->vel_y[i]       = mp[i].vel_y;
                desc->vel_z[i]       = mp[i].vel_z;
                desc->enthalpy[i]    = mp[i].enthalpy;
                desc->temperature[i] = mp[i].temperature;
                desc->J[i]           = mp[i].J;
                for (size_t k = 0u; k < 9u; ++k) {
                    desc->apic_c[(size_t)i * 9u + k] = apic_out[(size_t)i * 9u + k];
                }
            }
        }
    }

cleanup:
    if (ev_end)   (void)api->cuEventDestroy(ev_end);
    if (ev_start) (void)api->cuEventDestroy(ev_start);
    if (stream)   (void)api->cuStreamDestroy(stream);
    if (d_force)  (void)api->cuMemFree(d_force);
    if (d_state)  (void)api->cuMemFree(d_state);
    if (d_accum)  (void)api->cuMemFree(d_accum);
    if (d_apic)   (void)api->cuMemFree(d_apic);
    if (d_parts)  (void)api->cuMemFree(d_parts);
    if (d_mats)   (void)api->cuMemFree(d_mats);
    if (d_params) (void)api->cuMemFree(d_params);
    free(h_apic);
    free(h_parts);
    free(h_mats);
    free(h_params);
    if (ctx_pushed) {
        ulg_cu_context_t popped = NULL;
        (void)api->cuCtxPopCurrent(&popped);
    }
    pthread_mutex_unlock(&g_cuda_mutex);

    if (status != ULG_OK) {
        return status;
    }

    const uint64_t t_host_end = cuda_monotonic_now_ns();
    const uint64_t host_time_ns = (t_host_end >= t_host_start) ? (t_host_end - t_host_start) : 1u;

    const uint64_t flops_per_substep = 2659ull * N + 133ull * G;
    const uint64_t bytes_per_substep = (use_f64 ? 2ull : 1ull) * (3580ull * N + 288ull * G);
    const uint64_t total_flops       = flops_per_substep * (uint64_t)desc->substeps;
    const uint64_t total_bytes_moved = bytes_per_substep * (uint64_t)desc->substeps;

    if (out_telem) {
        memset(out_telem, 0, sizeof(*out_telem));
        out_telem->backend_kind             = (uint32_t)ULG_BACKEND_CUDA_GPU;
        out_telem->zero_copy_unified_memory = unified_flag;
        out_telem->active_particles         = desc->particle_count;
        out_telem->substeps_executed        = desc->substeps;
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

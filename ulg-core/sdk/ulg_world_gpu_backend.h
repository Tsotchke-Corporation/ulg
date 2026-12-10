/**
 * @file ulg_world_gpu_backend.h
 * @brief Native tri-GPU compute dispatch & roofline telemetry interface for `libulg_core`.
 *
 * Supports:
 *   - `ULG_BACKEND_CPU_F64`: exact f64 reference backend
 *   - `ULG_BACKEND_METAL_GPU`: live Apple Silicon Metal 3.0 compute backend with
 *     `MTLStorageModeShared` zero-copy unified memory and GPU timestamp profiling
 *   - `ULG_BACKEND_CUDA_GPU`: zero-link-dep runtime `dlopen` CUDA Driver API +
 *     NVRTC PTX JIT compute backend (f32 and optional f64; fails closed with
 *     `ULG_ERR_UNAVAILABLE` when `libcuda` or `libnvrtc` / device is absent)
 *   - `ULG_BACKEND_VULKAN_GPU`: zero-link-dep runtime `dlopen` Vulkan 1.3 compute
 *     backend with embedded verified SPIR-V 1.3 shaders and hardware timestamp
 *     queries (fails closed with `ULG_ERR_UNAVAILABLE` when Vulkan ICD is absent)
 */

#ifndef ULG_CORE_SDK_ULG_WORLD_GPU_BACKEND_H
#define ULG_CORE_SDK_ULG_WORLD_GPU_BACKEND_H

#include "ulg_world_abi.h"

#include <stddef.h>
#include <stdint.h>

#ifdef __cplusplus
extern "C" {
#endif

/** Strict local unified-memory / device buffer ceiling (64 MiB). */
#define ULG_GPU_MAX_BUFFER_BYTES (64u * 1024u * 1024u)

/** Number of MLS-MPM compute stages in the 7-stage continuum pipeline. */
#define ULG_VULKAN_MPM_SHADER_COUNT 7u

/** Shared 64-byte Host/GPU MPM parameter block (f32, 16-byte aligned). */
typedef struct UlgGpuMpmParams {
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
} UlgGpuMpmParams;

/** Shared 48-byte Host/GPU MPM particle state record (f32). */
typedef struct UlgGpuMpmParticle {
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
} UlgGpuMpmParticle;

#if defined(__STDC_VERSION__) && __STDC_VERSION__ >= 201112L
_Static_assert(sizeof(UlgGpuMpmParams) == 64u, "UlgGpuMpmParams must be 64 bytes");
_Static_assert(sizeof(UlgGpuMpmParticle) == 48u, "UlgGpuMpmParticle must be 48 bytes");
#endif

/** Internal continuum step descriptor passed from `ulg_world_core.c` to GPU backends. */
typedef struct ulg_gpu_step_desc_t {
    uint32_t                grid_nx;
    uint32_t                grid_ny;
    uint32_t                grid_nz;
    uint32_t                substeps;
    double                  domain_size;
    double                  dt;
    double                  gravity[3];
    double                  temp_ref_k;

    const UlgUnifiedMatRow* materials;
    uint32_t                material_count;

    uint32_t                particle_count;
    double*                 pos_x;
    double*                 pos_y;
    double*                 pos_z;
    double*                 vel_x;
    double*                 vel_y;
    double*                 vel_z;
    double*                 mass;
    double*                 enthalpy;
    double*                 temperature;
    double*                 J;
    uint32_t*               material_id;
    double*                 apic_c; /* 9 * particle_count */
} ulg_gpu_step_desc_t;

/** Backend dispatch table entry. */
typedef struct ulg_gpu_backend_ops_t {
    ulg_gpu_backend_kind_t kind;
    const char*            name;
    int          (*probe)(char* device_name, size_t cap, uint32_t* out_unified_mem);
    ulg_status_t (*step)(const ulg_gpu_step_desc_t* desc, ulg_gpu_telemetry_t* out_telem);
} ulg_gpu_backend_ops_t;

/** Dispatch a continuum step to the selected hardware backend. */
ulg_status_t ulg_gpu_dispatch_step(
    ulg_gpu_backend_kind_t backend,
    const ulg_gpu_step_desc_t* desc,
    ulg_gpu_telemetry_t* out_telem
);

/** Return highest-priority available GPU backend (Metal -> CUDA -> Vulkan -> CPU). */
ulg_gpu_backend_kind_t ulg_gpu_select_default_backend(void);

#ifdef __APPLE__
int          ulg_metal_backend_probe(char* device_name, size_t cap, uint32_t* out_unified_mem);
ulg_status_t ulg_metal_backend_step(const ulg_gpu_step_desc_t* desc, ulg_gpu_telemetry_t* out_telem);
#endif

/* ---- CUDA Driver API + NVRTC Runtime Backend (`ulg_world_cuda.c`) ---- */
int          ulg_cuda_backend_probe(char* device_name, size_t cap, uint32_t* out_unified_mem);
ulg_status_t ulg_cuda_backend_step(const ulg_gpu_step_desc_t* desc, ulg_gpu_telemetry_t* out_telem);
const char*  ulg_cuda_get_mpm_kernel_source(void);
int          ulg_cuda_backend_get_f64_mode(void);
void         ulg_cuda_backend_set_f64_mode(int enable_f64);

/* ---- Vulkan 1.3 SPIR-V Compute Backend (`ulg_world_vulkan.c`) ---- */
int             ulg_vulkan_backend_probe(char* device_name, size_t cap, uint32_t* out_unified_mem);
ulg_status_t    ulg_vulkan_backend_step(const ulg_gpu_step_desc_t* desc, ulg_gpu_telemetry_t* out_telem);
uint32_t        ulg_vulkan_get_shader_count(void);
const char*     ulg_vulkan_get_shader_name(uint32_t idx);
const char*     ulg_vulkan_get_shader_glsl(uint32_t idx);
const uint32_t* ulg_vulkan_get_shader_spv(uint32_t idx, size_t* out_word_count);
int             ulg_vulkan_validate_spirv_words(const uint32_t* words, size_t word_count);

#ifdef __cplusplus
}
#endif

#endif /* ULG_CORE_SDK_ULG_WORLD_GPU_BACKEND_H */

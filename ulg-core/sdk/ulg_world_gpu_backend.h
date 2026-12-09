/**
 * @file ulg_world_gpu_backend.h
 * @brief Native GPU compute dispatch & roofline telemetry interface for `libulg_core`.
 *
 * Supports:
 *   - `ULG_BACKEND_CPU_F64`: exact f64 reference backend
 *   - `ULG_BACKEND_METAL_GPU`: live Apple Silicon Metal 3.0 compute backend with
 *     `MTLStorageModeShared` zero-copy unified memory and GPU timestamp profiling
 *   - `ULG_BACKEND_CUDA_GPU`: runtime `dlopen` CUDA Driver API hook (fails closed
 *     with `ULG_ERR_UNAVAILABLE` when CUDA driver / device is absent)
 *   - `ULG_BACKEND_VULKAN_GPU`: runtime `dlopen` Vulkan ICD / SPIR-V dispatch hook
 *     (fails closed with `ULG_ERR_UNAVAILABLE` when Vulkan ICD / compute pipeline is absent)
 */

#ifndef ULG_CORE_SDK_ULG_WORLD_GPU_BACKEND_H
#define ULG_CORE_SDK_ULG_WORLD_GPU_BACKEND_H

#include "ulg_world_abi.h"

#include <stddef.h>
#include <stdint.h>

#ifdef __cplusplus
extern "C" {
#endif

/** Strict local unified-memory buffer ceiling (64 MiB). */
#define ULG_GPU_MAX_BUFFER_BYTES (64u * 1024u * 1024u)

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

#ifdef __cplusplus
}
#endif

#endif /* ULG_CORE_SDK_ULG_WORLD_GPU_BACKEND_H */

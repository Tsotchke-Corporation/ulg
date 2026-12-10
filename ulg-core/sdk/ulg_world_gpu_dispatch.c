/**
 * @file ulg_world_gpu_dispatch.c
 * @brief Tri-GPU hardware backend dispatch table (`CPU_F64`, `METAL_GPU`, `CUDA_GPU`, `VULKAN_GPU`).
 *
 * Design guarantees:
 *   - `ULG_BACKEND_METAL_GPU`: live Apple Silicon Metal 3.0 execution on macOS
 *     (`ulg_world_metal.m`), failing closed with `ULG_ERR_UNAVAILABLE` on non-Apple hosts.
 *   - `ULG_BACKEND_CUDA_GPU`: live zero-link-dep CUDA Driver API + NVRTC PTX JIT
 *     execution (`ulg_world_cuda.c`), failing closed with `ULG_ERR_UNAVAILABLE`
 *     when `libcuda` or `libnvrtc` / NVIDIA device is absent.
 *   - `ULG_BACKEND_VULKAN_GPU`: live zero-link-dep Vulkan 1.3 SPIR-V compute
 *     execution (`ulg_world_vulkan.c`), failing closed with `ULG_ERR_UNAVAILABLE`
 *     when a Vulkan 1.3 compute ICD is absent.
 *   - Never silently fakes GPU execution on CPU when a GPU backend is unavailable.
 */

#ifdef __APPLE__
#define _DARWIN_C_SOURCE 1
#else
#define _POSIX_C_SOURCE 200809L
#endif

#include "ulg_world_gpu_backend.h"

#include <stdint.h>
#include <stdio.h>
#include <string.h>

/* ---- Non-Apple Metal Stub (Fail-Closed) ---- */

#ifndef __APPLE__
static int ulg_metal_backend_probe_unavailable(char* device_name, size_t cap, uint32_t* out_unified_mem) {
    (void)device_name;
    (void)cap;
    (void)out_unified_mem;
    return 0;
}

static ulg_status_t ulg_metal_backend_step_unavailable(
    const ulg_gpu_step_desc_t* desc,
    ulg_gpu_telemetry_t* out_telem
) {
    (void)desc;
    (void)out_telem;
    return ULG_ERR_UNAVAILABLE;
}
#endif

/* ---- CPU Reference Probe ---- */

static int ulg_cpu_backend_probe(char* device_name, size_t cap, uint32_t* out_unified_mem) {
    if (device_name && cap > 0u) {
        snprintf(device_name, cap, "CPU-f64-MLS-MPM");
    }
    if (out_unified_mem) {
        *out_unified_mem = 1u;
    }
    return 1;
}

static ulg_status_t ulg_cpu_backend_step_placeholder(
    const ulg_gpu_step_desc_t* desc,
    ulg_gpu_telemetry_t* out_telem
) {
    /* CPU f64 execution is handled directly by `ulg_world_core.c` (`mpm_substep_exact`). */
    (void)desc;
    (void)out_telem;
    return ULG_ERR_INVALID_ARG;
}

/* ---- Backend Dispatch Table ---- */

static const ulg_gpu_backend_ops_t g_backend_table[4] = {
    {
        ULG_BACKEND_CPU_F64,
        "cpu_f64",
        ulg_cpu_backend_probe,
        ulg_cpu_backend_step_placeholder
    },
    {
        ULG_BACKEND_METAL_GPU,
        "metal",
#ifdef __APPLE__
        ulg_metal_backend_probe,
        ulg_metal_backend_step
#else
        ulg_metal_backend_probe_unavailable,
        ulg_metal_backend_step_unavailable
#endif
    },
    {
        ULG_BACKEND_CUDA_GPU,
        "cuda",
        ulg_cuda_backend_probe,
        ulg_cuda_backend_step
    },
    {
        ULG_BACKEND_VULKAN_GPU,
        "vulkan",
        ulg_vulkan_backend_probe,
        ulg_vulkan_backend_step
    }
};

const char* ulg_gpu_backend_name(ulg_gpu_backend_kind_t backend) {
    uint32_t idx = (uint32_t)backend;
    if (idx < 4u) {
        return g_backend_table[idx].name;
    }
    return "unknown";
}

int ulg_gpu_backend_available(
    ulg_gpu_backend_kind_t backend,
    char* device_name_buf,
    size_t cap
) {
    uint32_t idx = (uint32_t)backend;
    if (idx >= 4u) {
        return 0;
    }
    if (device_name_buf && cap > 0u) {
        device_name_buf[0] = '\0';
    }
    uint32_t unified = 0u;
    return g_backend_table[idx].probe(device_name_buf, cap, &unified);
}

ulg_gpu_backend_kind_t ulg_gpu_select_default_backend(void) {
    if (ulg_gpu_backend_available(ULG_BACKEND_METAL_GPU, NULL, 0u)) {
        return ULG_BACKEND_METAL_GPU;
    }
    if (ulg_gpu_backend_available(ULG_BACKEND_CUDA_GPU, NULL, 0u)) {
        return ULG_BACKEND_CUDA_GPU;
    }
    if (ulg_gpu_backend_available(ULG_BACKEND_VULKAN_GPU, NULL, 0u)) {
        return ULG_BACKEND_VULKAN_GPU;
    }
    return ULG_BACKEND_CPU_F64;
}

ulg_status_t ulg_gpu_dispatch_step(
    ulg_gpu_backend_kind_t backend,
    const ulg_gpu_step_desc_t* desc,
    ulg_gpu_telemetry_t* out_telem
) {
    uint32_t idx = (uint32_t)backend;
    if (idx >= 4u || !desc) {
        return ULG_ERR_INVALID_ARG;
    }
    return g_backend_table[idx].step(desc, out_telem);
}

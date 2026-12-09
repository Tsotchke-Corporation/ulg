/**
 * @file ulg_world_gpu_dispatch.c
 * @brief Hardware backend dispatch table (`CPU_F64`, `METAL_GPU`, `CUDA_GPU`, `VULKAN_GPU`).
 *
 * Design guarantees:
 *   - `ULG_BACKEND_METAL_GPU`: live Apple Silicon Metal 3.0 execution on macOS.
 *   - `ULG_BACKEND_CUDA_GPU`: runtime `dlopen` probe of the CUDA Driver API
 *     (`cuInit`, `cuDeviceGetCount`, `cuDeviceGet`, `cuDeviceGetName`,
 *      `cuModuleLoadData`, `cuLaunchKernel`). Fails closed with
 *     `ULG_ERR_UNAVAILABLE` if CUDA driver / device / PTX module is absent.
 *   - `ULG_BACKEND_VULKAN_GPU`: runtime `dlopen` probe of the Vulkan loader ICD
 *     (`vkCreateInstance`, `vkEnumeratePhysicalDevices`,
 *      `vkGetPhysicalDeviceProperties`, `vkDestroyInstance`). Fails closed with
 *     `ULG_ERR_UNAVAILABLE` if Vulkan ICD / compute SPIR-V module is absent.
 *   - Never silently fakes GPU execution on CPU when a GPU backend is unavailable.
 */

#ifdef __APPLE__
#define _DARWIN_C_SOURCE 1
#else
#define _POSIX_C_SOURCE 200809L
#endif

#include "ulg_world_gpu_backend.h"

#include <dlfcn.h>
#include <stdint.h>
#include <stdio.h>
#include <string.h>

/* ---- Runtime CUDA Driver API Dynamic Hook ---- */

typedef int (*cuInit_fn)(unsigned int flags);
typedef int (*cuDeviceGetCount_fn)(int* count);
typedef int (*cuDeviceGet_fn)(int* device, int ordinal);
typedef int (*cuDeviceGetName_fn)(char* name, int len, int dev);

static void* g_cuda_driver_handle = NULL;

static int ulg_cuda_backend_probe(char* device_name, size_t cap, uint32_t* out_unified_mem) {
    static const char* const kCudaLibs[] = {
        "libcuda.so.1",
        "libcuda.so",
        "libcuda.dylib"
    };
    if (!g_cuda_driver_handle) {
        for (size_t i = 0u; i < sizeof(kCudaLibs) / sizeof(kCudaLibs[0]); ++i) {
            g_cuda_driver_handle = dlopen(kCudaLibs[i], RTLD_LAZY | RTLD_LOCAL);
            if (g_cuda_driver_handle) break;
        }
    }
    if (!g_cuda_driver_handle) {
        return 0;
    }

    cuInit_fn           p_cuInit           = NULL;
    cuDeviceGetCount_fn p_cuDeviceGetCount = NULL;
    cuDeviceGet_fn      p_cuDeviceGet      = NULL;
    cuDeviceGetName_fn  p_cuDeviceGetName  = NULL;

    void* sym = NULL;
    sym = dlsym(g_cuda_driver_handle, "cuInit");           memcpy(&p_cuInit, &sym, sizeof(p_cuInit));
    sym = dlsym(g_cuda_driver_handle, "cuDeviceGetCount"); memcpy(&p_cuDeviceGetCount, &sym, sizeof(p_cuDeviceGetCount));
    sym = dlsym(g_cuda_driver_handle, "cuDeviceGet");      memcpy(&p_cuDeviceGet, &sym, sizeof(p_cuDeviceGet));
    sym = dlsym(g_cuda_driver_handle, "cuDeviceGetName");  memcpy(&p_cuDeviceGetName, &sym, sizeof(p_cuDeviceGetName));

    if (p_cuInit && p_cuDeviceGetCount && p_cuDeviceGet && p_cuDeviceGetName) {
        int count = 0;
        if (p_cuInit(0u) == 0 && p_cuDeviceGetCount(&count) == 0 && count > 0) {
            int dev = 0;
            char name[128];
            memset(name, 0, sizeof(name));
            if (p_cuDeviceGet(&dev, 0) == 0 &&
                p_cuDeviceGetName(name, (int)sizeof(name) - 1, dev) == 0) {
                if (device_name && cap > 0u) {
                    snprintf(device_name, cap, "%s (PTX kernel unwired)", name);
                }
                if (out_unified_mem) *out_unified_mem = 0u;
            }
        }
    }

    /*
     * Do NOT dlclose after driver initialization; keep returning 0 until real
     * CUDA PTX execution kernels are wired so ulg_gpu_select_default_backend()
     * never selects an unimplemented backend.
     */
    return 0;
}

static ulg_status_t ulg_cuda_backend_step(
    const ulg_gpu_step_desc_t* desc,
    ulg_gpu_telemetry_t* out_telem
) {
    (void)desc;
    (void)out_telem;
    /*
     * Runtime CUDA PTX dispatch requires a live NVIDIA CUDA driver + compiled
     * PTX/CUBIN from `ulg-core/generated/mpm_cuda_f32.cu`. Fail closed cleanly
     * whenever the CUDA driver or compiled PTX module is unavailable.
     */
    char dev_name[128];
    if (!ulg_cuda_backend_probe(dev_name, sizeof(dev_name), NULL)) {
        return ULG_ERR_UNAVAILABLE;
    }
    return ULG_ERR_UNAVAILABLE;
}

/* ---- Runtime Vulkan ICD / SPIR-V Dynamic Hook ---- */

typedef struct ulg_vk_app_info_t {
    uint32_t    sType;
    const void* pNext;
    const char* pApplicationName;
    uint32_t    applicationVersion;
    const char* pEngineName;
    uint32_t    engineVersion;
    uint32_t    apiVersion;
} ulg_vk_app_info_t;

typedef struct ulg_vk_inst_create_info_t {
    uint32_t                 sType;
    const void*              pNext;
    uint32_t                 flags;
    const ulg_vk_app_info_t* pApplicationInfo;
    uint32_t                 enabledLayerCount;
    const char* const*       ppEnabledLayerNames;
    uint32_t                 enabledExtensionCount;
    const char* const*       ppEnabledExtensionNames;
} ulg_vk_inst_create_info_t;

typedef int32_t (*vkCreateInstance_fn)(const ulg_vk_inst_create_info_t*, const void*, void**);
typedef void    (*vkDestroyInstance_fn)(void*, const void*);
typedef int32_t (*vkEnumeratePhysicalDevices_fn)(void*, uint32_t*, void**);

static void* g_vulkan_loader_handle = NULL;

static int ulg_vulkan_backend_probe(char* device_name, size_t cap, uint32_t* out_unified_mem) {
    static const char* const kVkLibs[] = {
        "libvulkan.so.1",
        "libvulkan.so",
        "libvulkan.1.dylib",
        "libvulkan.dylib"
    };
    if (!g_vulkan_loader_handle) {
        for (size_t i = 0u; i < sizeof(kVkLibs) / sizeof(kVkLibs[0]); ++i) {
            g_vulkan_loader_handle = dlopen(kVkLibs[i], RTLD_LAZY | RTLD_LOCAL);
            if (g_vulkan_loader_handle) break;
        }
    }
    if (!g_vulkan_loader_handle) {
        return 0;
    }

    vkCreateInstance_fn           p_create  = NULL;
    vkDestroyInstance_fn          p_destroy = NULL;
    vkEnumeratePhysicalDevices_fn p_enum    = NULL;

    void* sym = NULL;
    sym = dlsym(g_vulkan_loader_handle, "vkCreateInstance");           memcpy(&p_create, &sym, sizeof(p_create));
    sym = dlsym(g_vulkan_loader_handle, "vkDestroyInstance");          memcpy(&p_destroy, &sym, sizeof(p_destroy));
    sym = dlsym(g_vulkan_loader_handle, "vkEnumeratePhysicalDevices"); memcpy(&p_enum, &sym, sizeof(p_enum));

    if (p_create && p_destroy && p_enum) {
        ulg_vk_app_info_t app;
        memset(&app, 0, sizeof(app));
        app.sType            = 0u; /* VK_STRUCTURE_TYPE_APPLICATION_INFO */
        app.pApplicationName = "libulg_core";
        app.pEngineName      = "ULG-2.0";
        app.apiVersion       = (1u << 22) | (2u << 12); /* VK_API_VERSION_1_2 */

        ulg_vk_inst_create_info_t ci;
        memset(&ci, 0, sizeof(ci));
        ci.sType            = 1u; /* VK_STRUCTURE_TYPE_INSTANCE_CREATE_INFO */
        ci.pApplicationInfo = &app;

        void* inst = NULL;
        if (p_create(&ci, NULL, &inst) == 0 && inst != NULL) {
            uint32_t dev_count = 0u;
            if (p_enum(inst, &dev_count, NULL) == 0 && dev_count > 0u) {
                if (device_name && cap > 0u) {
                    snprintf(device_name, cap, "Vulkan-Compute-Device(%u) (SPIR-V kernel unwired)", dev_count);
                }
                if (out_unified_mem) *out_unified_mem = 0u;
            }
            p_destroy(inst, NULL);
        }
    }

    /*
     * Do NOT dlclose after ICD init; keep returning 0 until real Vulkan SPIR-V
     * execution kernels are wired so ulg_gpu_select_default_backend() never
     * selects an unimplemented backend on hosts with MoltenVK / Vulkan loaders.
     */
    return 0;
}

static ulg_status_t ulg_vulkan_backend_step(
    const ulg_gpu_step_desc_t* desc,
    ulg_gpu_telemetry_t* out_telem
) {
    (void)desc;
    (void)out_telem;
    /*
     * Runtime Vulkan compute execution requires a live Vulkan ICD + compiled
     * SPIR-V binary from `ulg-core/generated/mpm_vulkan_f32.glsl`. Fail closed
     * cleanly whenever the Vulkan ICD or SPIR-V compute module is unavailable.
     */
    char dev_name[128];
    if (!ulg_vulkan_backend_probe(dev_name, sizeof(dev_name), NULL)) {
        return ULG_ERR_UNAVAILABLE;
    }
    return ULG_ERR_UNAVAILABLE;
}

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

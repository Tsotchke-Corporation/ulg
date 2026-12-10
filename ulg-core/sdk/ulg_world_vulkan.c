/**
 * @file ulg_world_vulkan.c
 * @brief Zero-link-dependency Vulkan 1.3 SPIR-V compute backend for `libulg_core`.
 *
 * Dynamically resolves `libvulkan` at runtime via `dlopen`/`dlsym` + `memcpy`
 * (zero compile-time Vulkan SDK header dependency, zero external `glslc` needed
 * at runtime thanks to precompiled verified SPIR-V 1.3 binaries embedded in
 * `ulg_world_vulkan_spv.h`, plus optional `ULG_VULKAN_SPV_DIR` `.spv` loading).
 *
 * Executes the exact 7-stage MLS-MPM + conservative Fourier conduction +
 * Stefan enthalpy-temperature inversion + Duhamel-Neumann thermo-elastic stress
 * pipeline matching `ulg_world_metal.m` 1:1, with strict `< 64 MiB` buffer
 * budget, hardware `VK_QUERY_TYPE_TIMESTAMP` GPU timing, and roofline telemetry.
 */

#ifdef __APPLE__
#define _DARWIN_C_SOURCE 1
#else
#define _POSIX_C_SOURCE 200809L
#endif

#include "ulg_world_gpu_backend.h"
#include "ulg_world_vulkan_spv.h"

#include <dlfcn.h>
#include <math.h>
#include <pthread.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>

/* ---- Khronos Vulkan 1.3 C ABI Minimal Stable Definitions (Zero Header Dep) ---- */

typedef int32_t  ulg_vk_result_t;
typedef uint32_t ulg_vk_bool32_t;
typedef uint32_t ulg_vk_flags_t;
typedef uint64_t ulg_vk_dev_size_t;

/* Dispatchable handles (pointer-sized on LP64) */
typedef void* ulg_vk_instance_t;
typedef void* ulg_vk_phys_dev_t;
typedef void* ulg_vk_device_t;
typedef void* ulg_vk_queue_t;
typedef void* ulg_vk_cmdbuf_t;

/* Non-dispatchable handles (always 64-bit per Khronos Vulkan spec) */
typedef uint64_t ulg_vk_buffer_t;
typedef uint64_t ulg_vk_dev_mem_t;
typedef uint64_t ulg_vk_shader_mod_t;
typedef uint64_t ulg_vk_desc_layout_t;
typedef uint64_t ulg_vk_pipe_layout_t;
typedef uint64_t ulg_vk_pipeline_t;
typedef uint64_t ulg_vk_pipe_cache_t;
typedef uint64_t ulg_vk_desc_pool_t;
typedef uint64_t ulg_vk_desc_set_t;
typedef uint64_t ulg_vk_cmd_pool_t;
typedef uint64_t ulg_vk_fence_t;
typedef uint64_t ulg_vk_query_pool_t;
typedef uint64_t ulg_vk_semaphore_t;

#define ULG_VK_NULL_HANDLE       0ull
#define ULG_VK_SUCCESS           0
#define ULG_VK_ERROR_DEVICE_LOST (-4)
#define ULG_VK_WHOLE_SIZE        (~0ull)
#define ULG_VK_INSTANCE_CREATE_ENUMERATE_PORTABILITY_BIT_KHR 0x00000001u

#define ULG_VK_MAKE_API_VERSION(variant, major, minor, patch) \
    ((((uint32_t)(variant)) << 29u) | (((uint32_t)(major)) << 22u) | \
     (((uint32_t)(minor)) << 12u) | ((uint32_t)(patch)))
#define ULG_VK_API_VERSION_1_3 ULG_VK_MAKE_API_VERSION(0u, 1u, 3u, 0u)

#define ULG_VK_STYPE_APPLICATION_INFO                  0u
#define ULG_VK_STYPE_INSTANCE_CREATE_INFO              1u
#define ULG_VK_STYPE_DEVICE_QUEUE_CREATE_INFO          2u
#define ULG_VK_STYPE_DEVICE_CREATE_INFO                3u
#define ULG_VK_STYPE_SUBMIT_INFO                       4u
#define ULG_VK_STYPE_MEMORY_ALLOCATE_INFO              5u
#define ULG_VK_STYPE_FENCE_CREATE_INFO                 8u
#define ULG_VK_STYPE_QUERY_POOL_CREATE_INFO            11u
#define ULG_VK_STYPE_BUFFER_CREATE_INFO                12u
#define ULG_VK_STYPE_SHADER_MODULE_CREATE_INFO         16u
#define ULG_VK_STYPE_PIPELINE_SHADER_STAGE_CREATE_INFO 18u
#define ULG_VK_STYPE_COMPUTE_PIPELINE_CREATE_INFO      29u
#define ULG_VK_STYPE_PIPELINE_LAYOUT_CREATE_INFO       30u
#define ULG_VK_STYPE_DESCRIPTOR_SET_LAYOUT_CREATE_INFO 32u
#define ULG_VK_STYPE_DESCRIPTOR_POOL_CREATE_INFO       33u
#define ULG_VK_STYPE_DESCRIPTOR_SET_ALLOCATE_INFO      34u
#define ULG_VK_STYPE_WRITE_DESCRIPTOR_SET              35u
#define ULG_VK_STYPE_COMMAND_POOL_CREATE_INFO          39u
#define ULG_VK_STYPE_COMMAND_BUFFER_ALLOCATE_INFO      40u
#define ULG_VK_STYPE_COMMAND_BUFFER_BEGIN_INFO         42u
#define ULG_VK_STYPE_MEMORY_BARRIER                    46u

#define ULG_VK_PHYSICAL_DEVICE_TYPE_INTEGRATED_GPU     1u
#define ULG_VK_PHYSICAL_DEVICE_TYPE_DISCRETE_GPU       2u
#define ULG_VK_QUEUE_COMPUTE_BIT                       0x00000002u
#define ULG_VK_MEMORY_PROPERTY_DEVICE_LOCAL_BIT        0x00000001u
#define ULG_VK_MEMORY_PROPERTY_HOST_VISIBLE_BIT        0x00000002u
#define ULG_VK_MEMORY_PROPERTY_HOST_COHERENT_BIT       0x00000004u
#define ULG_VK_BUFFER_USAGE_STORAGE_BUFFER_BIT         0x00000020u
#define ULG_VK_SHARING_MODE_EXCLUSIVE                  0u
#define ULG_VK_SHADER_STAGE_COMPUTE_BIT                0x00000020u
#define ULG_VK_DESCRIPTOR_TYPE_STORAGE_BUFFER          7u
#define ULG_VK_PIPELINE_BIND_POINT_COMPUTE             1u
#define ULG_VK_COMMAND_POOL_CREATE_RESET_CB_BIT        0x00000002u
#define ULG_VK_COMMAND_BUFFER_LEVEL_PRIMARY            0u
#define ULG_VK_COMMAND_BUFFER_USAGE_ONE_TIME_BIT       0x00000001u
#define ULG_VK_PIPELINE_STAGE_TOP_OF_PIPE_BIT          0x00000001u
#define ULG_VK_PIPELINE_STAGE_COMPUTE_SHADER_BIT       0x00000800u
#define ULG_VK_PIPELINE_STAGE_BOTTOM_OF_PIPE_BIT       0x00002000u
#define ULG_VK_ACCESS_SHADER_READ_BIT                  0x00000020u
#define ULG_VK_ACCESS_SHADER_WRITE_BIT                 0x00000040u
#define ULG_VK_QUERY_TYPE_TIMESTAMP                    2u
#define ULG_VK_QUERY_RESULT_64_BIT                     0x00000001u
#define ULG_VK_QUERY_RESULT_WAIT_BIT                   0x00000002u

#define ULG_VK_LOCAL_SIZE_X                            64u
#define ULG_VK_NUM_BUFFERS                             7u

typedef struct ulg_vk_app_info_t {
    uint32_t    sType;
    const void* pNext;
    const char* pApplicationName;
    uint32_t    applicationVersion;
    const char* pEngineName;
    uint32_t    engineVersion;
    uint32_t    apiVersion;
} ulg_vk_app_info_t;

typedef struct ulg_vk_inst_ci_t {
    uint32_t                 sType;
    const void*              pNext;
    ulg_vk_flags_t           flags;
    const ulg_vk_app_info_t* pApplicationInfo;
    uint32_t                 enabledLayerCount;
    const char* const*       ppEnabledLayerNames;
    uint32_t                 enabledExtensionCount;
    const char* const*       ppEnabledExtensionNames;
} ulg_vk_inst_ci_t;

typedef struct ulg_vk_ext_props_t {
    char     extensionName[256];
    uint32_t specVersion;
} ulg_vk_ext_props_t;

typedef struct ulg_vk_queue_family_props_t {
    ulg_vk_flags_t queueFlags;
    uint32_t       queueCount;
    uint32_t       timestampValidBits;
    uint32_t       minImageTransferGranularity[3];
} ulg_vk_queue_family_props_t;

/* Exact 824-byte Khronos VkPhysicalDeviceProperties layout */
typedef struct ulg_vk_phys_dev_props_t {
    uint32_t apiVersion;
    uint32_t driverVersion;
    uint32_t vendorID;
    uint32_t deviceID;
    uint32_t deviceType;
    char     deviceName[256];
    uint8_t  pipelineCacheUUID[16];
    uint32_t pad_limits_align;
    uint8_t  limits_bytes[504];
    uint32_t sparse_props[5];
    uint32_t pad_tail;
} ulg_vk_phys_dev_props_t;

typedef struct ulg_vk_mem_type_t {
    ulg_vk_flags_t propertyFlags;
    uint32_t       heapIndex;
} ulg_vk_mem_type_t;

typedef struct ulg_vk_mem_heap_t {
    ulg_vk_dev_size_t size;
    ulg_vk_flags_t    flags;
    uint32_t          pad0;
} ulg_vk_mem_heap_t;

typedef struct ulg_vk_phys_dev_mem_props_t {
    uint32_t          memoryTypeCount;
    ulg_vk_mem_type_t memoryTypes[32];
    uint32_t          memoryHeapCount;
    ulg_vk_mem_heap_t memoryHeaps[16];
} ulg_vk_phys_dev_mem_props_t;

typedef struct ulg_vk_dev_queue_ci_t {
    uint32_t       sType;
    const void*    pNext;
    ulg_vk_flags_t flags;
    uint32_t       queueFamilyIndex;
    uint32_t       queueCount;
    const float*   pQueuePriorities;
} ulg_vk_dev_queue_ci_t;

typedef struct ulg_vk_dev_ci_t {
    uint32_t                     sType;
    const void*                  pNext;
    ulg_vk_flags_t               flags;
    uint32_t                     queueCreateInfoCount;
    const ulg_vk_dev_queue_ci_t* pQueueCreateInfos;
    uint32_t                     enabledLayerCount;
    const char* const*           ppEnabledLayerNames;
    uint32_t                     enabledExtensionCount;
    const char* const*           ppEnabledExtensionNames;
    const void*                  pEnabledFeatures;
} ulg_vk_dev_ci_t;

typedef struct ulg_vk_buf_ci_t {
    uint32_t          sType;
    const void*       pNext;
    ulg_vk_flags_t    flags;
    ulg_vk_dev_size_t size;
    ulg_vk_flags_t    usage;
    uint32_t          sharingMode;
    uint32_t          queueFamilyIndexCount;
    const uint32_t*   pQueueFamilyIndices;
} ulg_vk_buf_ci_t;

typedef struct ulg_vk_mem_reqs_t {
    ulg_vk_dev_size_t size;
    ulg_vk_dev_size_t alignment;
    uint32_t          memoryTypeBits;
    uint32_t          pad0;
} ulg_vk_mem_reqs_t;

typedef struct ulg_vk_mem_alloc_info_t {
    uint32_t          sType;
    const void*       pNext;
    ulg_vk_dev_size_t allocationSize;
    uint32_t          memoryTypeIndex;
    uint32_t          pad0;
} ulg_vk_mem_alloc_info_t;

typedef struct ulg_vk_shader_mod_ci_t {
    uint32_t        sType;
    const void*     pNext;
    ulg_vk_flags_t  flags;
    size_t          codeSize;
    const uint32_t* pCode;
} ulg_vk_shader_mod_ci_t;

typedef struct ulg_vk_desc_layout_binding_t {
    uint32_t       binding;
    uint32_t       descriptorType;
    uint32_t       descriptorCount;
    ulg_vk_flags_t stageFlags;
    const void*    pImmutableSamplers;
} ulg_vk_desc_layout_binding_t;

typedef struct ulg_vk_desc_layout_ci_t {
    uint32_t                            sType;
    const void*                         pNext;
    ulg_vk_flags_t                      flags;
    uint32_t                            bindingCount;
    const ulg_vk_desc_layout_binding_t* pBindings;
} ulg_vk_desc_layout_ci_t;

typedef struct ulg_vk_pipe_layout_ci_t {
    uint32_t                    sType;
    const void*                 pNext;
    ulg_vk_flags_t              flags;
    uint32_t                    setLayoutCount;
    const ulg_vk_desc_layout_t* pSetLayouts;
    uint32_t                    pushConstantRangeCount;
    const void*                 pPushConstantRanges;
} ulg_vk_pipe_layout_ci_t;

typedef struct ulg_vk_pipe_shader_stage_ci_t {
    uint32_t            sType;
    const void*         pNext;
    ulg_vk_flags_t      flags;
    ulg_vk_flags_t      stage;
    ulg_vk_shader_mod_t module;
    const char*         pName;
    const void*         pSpecializationInfo;
} ulg_vk_pipe_shader_stage_ci_t;

typedef struct ulg_vk_compute_pipe_ci_t {
    uint32_t                      sType;
    const void*                   pNext;
    ulg_vk_flags_t                flags;
    ulg_vk_pipe_shader_stage_ci_t stage;
    ulg_vk_pipe_layout_t          layout;
    ulg_vk_pipeline_t             basePipelineHandle;
    int32_t                       basePipelineIndex;
    uint32_t                      pad0;
} ulg_vk_compute_pipe_ci_t;

typedef struct ulg_vk_desc_pool_size_t {
    uint32_t type;
    uint32_t descriptorCount;
} ulg_vk_desc_pool_size_t;

typedef struct ulg_vk_desc_pool_ci_t {
    uint32_t                       sType;
    const void*                    pNext;
    ulg_vk_flags_t                 flags;
    uint32_t                       maxSets;
    uint32_t                       poolSizeCount;
    const ulg_vk_desc_pool_size_t* pPoolSizes;
} ulg_vk_desc_pool_ci_t;

typedef struct ulg_vk_desc_set_alloc_info_t {
    uint32_t                    sType;
    const void*                 pNext;
    ulg_vk_desc_pool_t          descriptorPool;
    uint32_t                    descriptorSetCount;
    const ulg_vk_desc_layout_t* pSetLayouts;
} ulg_vk_desc_set_alloc_info_t;

typedef struct ulg_vk_desc_buf_info_t {
    ulg_vk_buffer_t   buffer;
    ulg_vk_dev_size_t offset;
    ulg_vk_dev_size_t range;
} ulg_vk_desc_buf_info_t;

typedef struct ulg_vk_write_desc_set_t {
    uint32_t                      sType;
    const void*                   pNext;
    ulg_vk_desc_set_t             dstSet;
    uint32_t                      dstBinding;
    uint32_t                      dstArrayElement;
    uint32_t                      descriptorCount;
    uint32_t                      descriptorType;
    const void*                   pImageInfo;
    const ulg_vk_desc_buf_info_t* pBufferInfo;
    const void*                   pTexelBufferView;
} ulg_vk_write_desc_set_t;

typedef struct ulg_vk_cmd_pool_ci_t {
    uint32_t       sType;
    const void*    pNext;
    ulg_vk_flags_t flags;
    uint32_t       queueFamilyIndex;
} ulg_vk_cmd_pool_ci_t;

typedef struct ulg_vk_cmd_buf_alloc_info_t {
    uint32_t          sType;
    const void*       pNext;
    ulg_vk_cmd_pool_t commandPool;
    uint32_t          level;
    uint32_t          commandBufferCount;
} ulg_vk_cmd_buf_alloc_info_t;

typedef struct ulg_vk_cmd_buf_begin_info_t {
    uint32_t       sType;
    const void*    pNext;
    ulg_vk_flags_t flags;
    const void*    pInheritanceInfo;
} ulg_vk_cmd_buf_begin_info_t;

typedef struct ulg_vk_submit_info_t {
    uint32_t                    sType;
    const void*                 pNext;
    uint32_t                    waitSemaphoreCount;
    const ulg_vk_semaphore_t*   pWaitSemaphores;
    const ulg_vk_flags_t*       pWaitDstStageMask;
    uint32_t                    commandBufferCount;
    const ulg_vk_cmdbuf_t*      pCommandBuffers;
    uint32_t                    signalSemaphoreCount;
    const ulg_vk_semaphore_t*   pSignalSemaphores;
} ulg_vk_submit_info_t;

typedef struct ulg_vk_fence_ci_t {
    uint32_t       sType;
    const void*    pNext;
    ulg_vk_flags_t flags;
    uint32_t       pad0;
} ulg_vk_fence_ci_t;

typedef struct ulg_vk_query_pool_ci_t {
    uint32_t       sType;
    const void*    pNext;
    ulg_vk_flags_t flags;
    uint32_t       queryType;
    uint32_t       queryCount;
    ulg_vk_flags_t pipelineStatistics;
} ulg_vk_query_pool_ci_t;

typedef struct ulg_vk_mem_barrier_t {
    uint32_t       sType;
    const void*    pNext;
    ulg_vk_flags_t srcAccessMask;
    ulg_vk_flags_t dstAccessMask;
} ulg_vk_mem_barrier_t;

#if defined(__STDC_VERSION__) && __STDC_VERSION__ >= 201112L
_Static_assert(sizeof(ulg_vk_ext_props_t) == 260u, "VkExtensionProperties ABI size");
_Static_assert(sizeof(ulg_vk_phys_dev_props_t) == 824u, "VkPhysicalDeviceProperties ABI size");
_Static_assert(sizeof(ulg_vk_phys_dev_mem_props_t) == 520u, "VkPhysicalDeviceMemoryProperties ABI size");
_Static_assert(sizeof(ulg_vk_queue_family_props_t) == 24u, "VkQueueFamilyProperties ABI size");
_Static_assert(sizeof(ulg_vk_buf_ci_t) == 56u, "VkBufferCreateInfo ABI size");
_Static_assert(sizeof(ulg_vk_mem_reqs_t) == 24u, "VkMemoryRequirements ABI size");
_Static_assert(sizeof(ulg_vk_mem_alloc_info_t) == 32u, "VkMemoryAllocateInfo ABI size");
_Static_assert(sizeof(ulg_vk_shader_mod_ci_t) == 40u, "VkShaderModuleCreateInfo ABI size");
_Static_assert(sizeof(ulg_vk_desc_layout_binding_t) == 24u, "VkDescriptorSetLayoutBinding ABI size");
_Static_assert(sizeof(ulg_vk_desc_layout_ci_t) == 32u, "VkDescriptorSetLayoutCreateInfo ABI size");
_Static_assert(sizeof(ulg_vk_pipe_layout_ci_t) == 48u, "VkPipelineLayoutCreateInfo ABI size");
_Static_assert(sizeof(ulg_vk_pipe_shader_stage_ci_t) == 48u, "VkPipelineShaderStageCreateInfo ABI size");
_Static_assert(sizeof(ulg_vk_compute_pipe_ci_t) == 96u, "VkComputePipelineCreateInfo ABI size");
_Static_assert(sizeof(ulg_vk_desc_pool_size_t) == 8u, "VkDescriptorPoolSize ABI size");
_Static_assert(sizeof(ulg_vk_desc_pool_ci_t) == 40u, "VkDescriptorPoolCreateInfo ABI size");
_Static_assert(sizeof(ulg_vk_desc_set_alloc_info_t) == 40u, "VkDescriptorSetAllocateInfo ABI size");
_Static_assert(sizeof(ulg_vk_desc_buf_info_t) == 24u, "VkDescriptorBufferInfo ABI size");
_Static_assert(sizeof(ulg_vk_write_desc_set_t) == 64u, "VkWriteDescriptorSet ABI size");
_Static_assert(sizeof(ulg_vk_cmd_pool_ci_t) == 24u, "VkCommandPoolCreateInfo ABI size");
_Static_assert(sizeof(ulg_vk_cmd_buf_alloc_info_t) == 32u, "VkCommandBufferAllocateInfo ABI size");
_Static_assert(sizeof(ulg_vk_cmd_buf_begin_info_t) == 32u, "VkCommandBufferBeginInfo ABI size");
_Static_assert(sizeof(ulg_vk_submit_info_t) == 72u, "VkSubmitInfo ABI size");
_Static_assert(sizeof(ulg_vk_fence_ci_t) == 24u, "VkFenceCreateInfo ABI size");
_Static_assert(sizeof(ulg_vk_query_pool_ci_t) == 32u, "VkQueryPoolCreateInfo ABI size");
_Static_assert(sizeof(ulg_vk_mem_barrier_t) == 24u, "VkMemoryBarrier ABI size");
#endif

/* ---- Vulkan Function Pointer Types ---- */

typedef void (*ulg_vk_void_fn)(void);
typedef ulg_vk_void_fn (*vkGetInstanceProcAddr_fn)(ulg_vk_instance_t, const char*);
typedef ulg_vk_void_fn (*vkGetDeviceProcAddr_fn)(ulg_vk_device_t, const char*);

typedef ulg_vk_result_t (*vkEnumerateInstanceExtensionProperties_fn)(const char*, uint32_t*, ulg_vk_ext_props_t*);
typedef ulg_vk_result_t (*vkCreateInstance_fn)(const ulg_vk_inst_ci_t*, const void*, ulg_vk_instance_t*);
typedef void            (*vkDestroyInstance_fn)(ulg_vk_instance_t, const void*);
typedef ulg_vk_result_t (*vkEnumeratePhysicalDevices_fn)(ulg_vk_instance_t, uint32_t*, ulg_vk_phys_dev_t*);
typedef void            (*vkGetPhysicalDeviceProperties_fn)(ulg_vk_phys_dev_t, ulg_vk_phys_dev_props_t*);
typedef void            (*vkGetPhysicalDeviceQueueFamilyProperties_fn)(ulg_vk_phys_dev_t, uint32_t*, ulg_vk_queue_family_props_t*);
typedef void            (*vkGetPhysicalDeviceMemoryProperties_fn)(ulg_vk_phys_dev_t, ulg_vk_phys_dev_mem_props_t*);
typedef ulg_vk_result_t (*vkCreateDevice_fn)(ulg_vk_phys_dev_t, const ulg_vk_dev_ci_t*, const void*, ulg_vk_device_t*);
typedef void            (*vkDestroyDevice_fn)(ulg_vk_device_t, const void*);
typedef void            (*vkGetDeviceQueue_fn)(ulg_vk_device_t, uint32_t, uint32_t, ulg_vk_queue_t*);
typedef ulg_vk_result_t (*vkCreateBuffer_fn)(ulg_vk_device_t, const ulg_vk_buf_ci_t*, const void*, ulg_vk_buffer_t*);
typedef void            (*vkDestroyBuffer_fn)(ulg_vk_device_t, ulg_vk_buffer_t, const void*);
typedef void            (*vkGetBufferMemoryRequirements_fn)(ulg_vk_device_t, ulg_vk_buffer_t, ulg_vk_mem_reqs_t*);
typedef ulg_vk_result_t (*vkAllocateMemory_fn)(ulg_vk_device_t, const ulg_vk_mem_alloc_info_t*, const void*, ulg_vk_dev_mem_t*);
typedef void            (*vkFreeMemory_fn)(ulg_vk_device_t, ulg_vk_dev_mem_t, const void*);
typedef ulg_vk_result_t (*vkBindBufferMemory_fn)(ulg_vk_device_t, ulg_vk_buffer_t, ulg_vk_dev_mem_t, ulg_vk_dev_size_t);
typedef ulg_vk_result_t (*vkMapMemory_fn)(ulg_vk_device_t, ulg_vk_dev_mem_t, ulg_vk_dev_size_t, ulg_vk_dev_size_t, ulg_vk_flags_t, void**);
typedef void            (*vkUnmapMemory_fn)(ulg_vk_device_t, ulg_vk_dev_mem_t);
typedef ulg_vk_result_t (*vkCreateShaderModule_fn)(ulg_vk_device_t, const ulg_vk_shader_mod_ci_t*, const void*, ulg_vk_shader_mod_t*);
typedef void            (*vkDestroyShaderModule_fn)(ulg_vk_device_t, ulg_vk_shader_mod_t, const void*);
typedef ulg_vk_result_t (*vkCreateDescriptorSetLayout_fn)(ulg_vk_device_t, const ulg_vk_desc_layout_ci_t*, const void*, ulg_vk_desc_layout_t*);
typedef void            (*vkDestroyDescriptorSetLayout_fn)(ulg_vk_device_t, ulg_vk_desc_layout_t, const void*);
typedef ulg_vk_result_t (*vkCreatePipelineLayout_fn)(ulg_vk_device_t, const ulg_vk_pipe_layout_ci_t*, const void*, ulg_vk_pipe_layout_t*);
typedef void            (*vkDestroyPipelineLayout_fn)(ulg_vk_device_t, ulg_vk_pipe_layout_t, const void*);
typedef ulg_vk_result_t (*vkCreateComputePipelines_fn)(ulg_vk_device_t, ulg_vk_pipe_cache_t, uint32_t, const ulg_vk_compute_pipe_ci_t*, const void*, ulg_vk_pipeline_t*);
typedef void            (*vkDestroyPipeline_fn)(ulg_vk_device_t, ulg_vk_pipeline_t, const void*);
typedef ulg_vk_result_t (*vkCreateDescriptorPool_fn)(ulg_vk_device_t, const ulg_vk_desc_pool_ci_t*, const void*, ulg_vk_desc_pool_t*);
typedef void            (*vkDestroyDescriptorPool_fn)(ulg_vk_device_t, ulg_vk_desc_pool_t, const void*);
typedef ulg_vk_result_t (*vkAllocateDescriptorSets_fn)(ulg_vk_device_t, const ulg_vk_desc_set_alloc_info_t*, ulg_vk_desc_set_t*);
typedef void            (*vkUpdateDescriptorSets_fn)(ulg_vk_device_t, uint32_t, const ulg_vk_write_desc_set_t*, uint32_t, const void*);
typedef ulg_vk_result_t (*vkCreateCommandPool_fn)(ulg_vk_device_t, const ulg_vk_cmd_pool_ci_t*, const void*, ulg_vk_cmd_pool_t*);
typedef void            (*vkDestroyCommandPool_fn)(ulg_vk_device_t, ulg_vk_cmd_pool_t, const void*);
typedef ulg_vk_result_t (*vkAllocateCommandBuffers_fn)(ulg_vk_device_t, const ulg_vk_cmd_buf_alloc_info_t*, ulg_vk_cmdbuf_t*);
typedef void            (*vkFreeCommandBuffers_fn)(ulg_vk_device_t, ulg_vk_cmd_pool_t, uint32_t, const ulg_vk_cmdbuf_t*);
typedef ulg_vk_result_t (*vkBeginCommandBuffer_fn)(ulg_vk_cmdbuf_t, const ulg_vk_cmd_buf_begin_info_t*);
typedef ulg_vk_result_t (*vkEndCommandBuffer_fn)(ulg_vk_cmdbuf_t);
typedef void            (*vkCmdBindPipeline_fn)(ulg_vk_cmdbuf_t, uint32_t, ulg_vk_pipeline_t);
typedef void            (*vkCmdBindDescriptorSets_fn)(ulg_vk_cmdbuf_t, uint32_t, ulg_vk_pipe_layout_t, uint32_t, uint32_t, const ulg_vk_desc_set_t*, uint32_t, const uint32_t*);
typedef void            (*vkCmdDispatch_fn)(ulg_vk_cmdbuf_t, uint32_t, uint32_t, uint32_t);
typedef void            (*vkCmdPipelineBarrier_fn)(ulg_vk_cmdbuf_t, ulg_vk_flags_t, ulg_vk_flags_t, ulg_vk_flags_t, uint32_t, const ulg_vk_mem_barrier_t*, uint32_t, const void*, uint32_t, const void*);
typedef void            (*vkCmdResetQueryPool_fn)(ulg_vk_cmdbuf_t, ulg_vk_query_pool_t, uint32_t, uint32_t);
typedef void            (*vkCmdWriteTimestamp_fn)(ulg_vk_cmdbuf_t, ulg_vk_flags_t, ulg_vk_query_pool_t, uint32_t);
typedef ulg_vk_result_t (*vkQueueSubmit_fn)(ulg_vk_queue_t, uint32_t, const ulg_vk_submit_info_t*, ulg_vk_fence_t);
typedef ulg_vk_result_t (*vkQueueWaitIdle_fn)(ulg_vk_queue_t);
typedef ulg_vk_result_t (*vkDeviceWaitIdle_fn)(ulg_vk_device_t);
typedef ulg_vk_result_t (*vkCreateFence_fn)(ulg_vk_device_t, const ulg_vk_fence_ci_t*, const void*, ulg_vk_fence_t*);
typedef void            (*vkDestroyFence_fn)(ulg_vk_device_t, ulg_vk_fence_t, const void*);
typedef ulg_vk_result_t (*vkWaitForFences_fn)(ulg_vk_device_t, uint32_t, const ulg_vk_fence_t*, ulg_vk_bool32_t, uint64_t);
typedef ulg_vk_result_t (*vkCreateQueryPool_fn)(ulg_vk_device_t, const ulg_vk_query_pool_ci_t*, const void*, ulg_vk_query_pool_t*);
typedef void            (*vkDestroyQueryPool_fn)(ulg_vk_device_t, ulg_vk_query_pool_t, const void*);
typedef ulg_vk_result_t (*vkGetQueryPoolResults_fn)(ulg_vk_device_t, ulg_vk_query_pool_t, uint32_t, uint32_t, size_t, void*, ulg_vk_dev_size_t, ulg_vk_flags_t);

/* ---- Process-Wide Vulkan 1.3 Context Singleton ---- */

typedef struct ulg_vk_api_t {
    void*                                       lib;
    vkGetInstanceProcAddr_fn                    vkGetInstanceProcAddr;
    vkGetDeviceProcAddr_fn                      vkGetDeviceProcAddr;
    vkEnumerateInstanceExtensionProperties_fn   vkEnumerateInstanceExtensionProperties;
    vkCreateInstance_fn                         vkCreateInstance;
    vkDestroyInstance_fn                        vkDestroyInstance;
    vkEnumeratePhysicalDevices_fn               vkEnumeratePhysicalDevices;
    vkGetPhysicalDeviceProperties_fn            vkGetPhysicalDeviceProperties;
    vkGetPhysicalDeviceQueueFamilyProperties_fn vkGetPhysicalDeviceQueueFamilyProperties;
    vkGetPhysicalDeviceMemoryProperties_fn      vkGetPhysicalDeviceMemoryProperties;
    vkCreateDevice_fn                           vkCreateDevice;
    vkDestroyDevice_fn                          vkDestroyDevice;
    vkGetDeviceQueue_fn                         vkGetDeviceQueue;
    vkCreateBuffer_fn                           vkCreateBuffer;
    vkDestroyBuffer_fn                          vkDestroyBuffer;
    vkGetBufferMemoryRequirements_fn            vkGetBufferMemoryRequirements;
    vkAllocateMemory_fn                         vkAllocateMemory;
    vkFreeMemory_fn                             vkFreeMemory;
    vkBindBufferMemory_fn                       vkBindBufferMemory;
    vkMapMemory_fn                              vkMapMemory;
    vkUnmapMemory_fn                            vkUnmapMemory;
    vkCreateShaderModule_fn                     vkCreateShaderModule;
    vkDestroyShaderModule_fn                    vkDestroyShaderModule;
    vkCreateDescriptorSetLayout_fn              vkCreateDescriptorSetLayout;
    vkDestroyDescriptorSetLayout_fn             vkDestroyDescriptorSetLayout;
    vkCreatePipelineLayout_fn                   vkCreatePipelineLayout;
    vkDestroyPipelineLayout_fn                  vkDestroyPipelineLayout;
    vkCreateComputePipelines_fn                 vkCreateComputePipelines;
    vkDestroyPipeline_fn                        vkDestroyPipeline;
    vkCreateDescriptorPool_fn                   vkCreateDescriptorPool;
    vkDestroyDescriptorPool_fn                  vkDestroyDescriptorPool;
    vkAllocateDescriptorSets_fn                 vkAllocateDescriptorSets;
    vkUpdateDescriptorSets_fn                   vkUpdateDescriptorSets;
    vkCreateCommandPool_fn                      vkCreateCommandPool;
    vkDestroyCommandPool_fn                     vkDestroyCommandPool;
    vkAllocateCommandBuffers_fn                 vkAllocateCommandBuffers;
    vkFreeCommandBuffers_fn                     vkFreeCommandBuffers;
    vkBeginCommandBuffer_fn                     vkBeginCommandBuffer;
    vkEndCommandBuffer_fn                       vkEndCommandBuffer;
    vkCmdBindPipeline_fn                        vkCmdBindPipeline;
    vkCmdBindDescriptorSets_fn                  vkCmdBindDescriptorSets;
    vkCmdDispatch_fn                            vkCmdDispatch;
    vkCmdPipelineBarrier_fn                     vkCmdPipelineBarrier;
    vkCmdResetQueryPool_fn                      vkCmdResetQueryPool;
    vkCmdWriteTimestamp_fn                      vkCmdWriteTimestamp;
    vkQueueSubmit_fn                            vkQueueSubmit;
    vkQueueWaitIdle_fn                          vkQueueWaitIdle;
    vkDeviceWaitIdle_fn                         vkDeviceWaitIdle;
    vkCreateFence_fn                            vkCreateFence;
    vkDestroyFence_fn                           vkDestroyFence;
    vkWaitForFences_fn                          vkWaitForFences;
    vkCreateQueryPool_fn                        vkCreateQueryPool;
    vkDestroyQueryPool_fn                       vkDestroyQueryPool;
    vkGetQueryPoolResults_fn                    vkGetQueryPoolResults;
} ulg_vk_api_t;

typedef struct ulg_vk_ctx_t {
    int                         initialized;
    int                         available;
    uint32_t                    unified_memory;
    uint32_t                    queue_family;
    uint32_t                    timestamp_valid_bits;
    uint32_t                    max_wg_count_x;
    float                       timestamp_period;
    char                        device_name[128];
    ulg_vk_api_t                api;
    ulg_vk_instance_t           instance;
    ulg_vk_phys_dev_t           phys_dev;
    ulg_vk_phys_dev_mem_props_t mem_props;
    ulg_vk_device_t             device;
    ulg_vk_queue_t              queue;
    ulg_vk_desc_layout_t        desc_layout;
    ulg_vk_pipe_layout_t        pipe_layout;
    ulg_vk_cmd_pool_t           cmd_pool;
    ulg_vk_pipeline_t           pipelines[ULG_VULKAN_MPM_SHADER_COUNT];
} ulg_vk_ctx_t;

static pthread_mutex_t g_vk_mutex = PTHREAD_MUTEX_INITIALIZER;
static ulg_vk_ctx_t    g_vk_ctx;

static uint64_t vk_monotonic_now_ns(void) {
    struct timespec ts;
    if (clock_gettime(CLOCK_MONOTONIC, &ts) != 0) {
        return 0u;
    }
    return (uint64_t)ts.tv_sec * 1000000000ull + (uint64_t)ts.tv_nsec;
}

static int vk_dlsym_load(void* lib, const char* name, void* fn_out, size_t fn_sz) {
    void* sym = dlsym(lib, name);
    if (!sym) return 0;
    memcpy(fn_out, &sym, fn_sz);
    return 1;
}

static int vk_inst_proc(
    const ulg_vk_api_t* api,
    ulg_vk_instance_t inst,
    const char* name,
    void* fn_out,
    size_t fn_sz
) {
    ulg_vk_void_fn p = api->vkGetInstanceProcAddr ? api->vkGetInstanceProcAddr(inst, name) : NULL;
    if (p) {
        memcpy(fn_out, &p, fn_sz);
        return 1;
    }
    return vk_dlsym_load(api->lib, name, fn_out, fn_sz);
}

static int vk_dev_proc(
    const ulg_vk_api_t* api,
    ulg_vk_device_t dev,
    const char* name,
    void* fn_out,
    size_t fn_sz
) {
    ulg_vk_void_fn p = api->vkGetDeviceProcAddr ? api->vkGetDeviceProcAddr(dev, name) : NULL;
    if (p) {
        memcpy(fn_out, &p, fn_sz);
        return 1;
    }
    return vk_dlsym_load(api->lib, name, fn_out, fn_sz);
}

/* ---- Strict SPIR-V 1.3 Word Stream Validator ---- */

int ulg_vulkan_validate_spirv_words(const uint32_t* words, size_t word_count) {
    if (!words || word_count < 5u) {
        return 0;
    }
    /* SPIR-V magic number 0x07230203 */
    if (words[0] != 0x07230203u) {
        return 0;
    }
    uint32_t ver_major = (words[1] >> 16u) & 0xFFu;
    uint32_t ver_minor = (words[1] >> 8u) & 0xFFu;
    uint32_t id_bound  = words[3];
    uint32_t schema    = words[4];
    if (ver_major != 1u || ver_minor > 6u || id_bound == 0u || schema != 0u) {
        return 0;
    }

    int has_glcompute_entry = 0;
    size_t pos = 5u;
    while (pos < word_count) {
        uint32_t instr = words[pos];
        uint32_t wc = instr >> 16u;
        uint32_t op = instr & 0xFFFFu;
        if (wc == 0u || pos + (size_t)wc > word_count) {
            return 0;
        }
        /* OpEntryPoint = 15, ExecutionModel GLCompute = 5 */
        if (op == 15u && wc >= 2u && words[pos + 1u] == 5u) {
            has_glcompute_entry = 1;
        }
        pos += (size_t)wc;
    }
    return (pos == word_count && has_glcompute_entry) ? 1 : 0;
}

static uint32_t* load_spv_override_from_dir(const char* dir, const char* name, size_t* out_word_count) {
    *out_word_count = 0u;
    if (!dir || dir[0] == '\0' || !name || name[0] == '\0') {
        return NULL;
    }
    char path[512];
    int n = snprintf(path, sizeof(path), "%s/%s.spv", dir, name);
    if (n <= 0 || (size_t)n >= sizeof(path)) {
        return NULL;
    }
    FILE* f = fopen(path, "rb");
    if (!f) {
        return NULL;
    }
    if (fseek(f, 0L, SEEK_END) != 0) {
        fclose(f);
        return NULL;
    }
    long sz = ftell(f);
    if (sz < 20L || (sz % 4L) != 0L || sz > (16L * 1024L * 1024L)) {
        fclose(f);
        return NULL;
    }
    if (fseek(f, 0L, SEEK_SET) != 0) {
        fclose(f);
        return NULL;
    }
    size_t nbytes = (size_t)sz;
    uint32_t* words = (uint32_t*)malloc(nbytes);
    if (!words) {
        fclose(f);
        return NULL;
    }
    if (fread(words, 1u, nbytes, f) != nbytes) {
        free(words);
        fclose(f);
        return NULL;
    }
    fclose(f);
    size_t wc = nbytes / sizeof(uint32_t);
    if (!ulg_vulkan_validate_spirv_words(words, wc)) {
        free(words);
        return NULL;
    }
    *out_word_count = wc;
    return words;
}

static void vk_destroy_ctx_partial_locked(void) {
    const ulg_vk_api_t* api = &g_vk_ctx.api;
    if (g_vk_ctx.device) {
        for (uint32_t i = 0u; i < ULG_VULKAN_MPM_SHADER_COUNT; ++i) {
            if (g_vk_ctx.pipelines[i] != ULG_VK_NULL_HANDLE && api->vkDestroyPipeline) {
                api->vkDestroyPipeline(g_vk_ctx.device, g_vk_ctx.pipelines[i], NULL);
                g_vk_ctx.pipelines[i] = ULG_VK_NULL_HANDLE;
            }
        }
        if (g_vk_ctx.cmd_pool != ULG_VK_NULL_HANDLE && api->vkDestroyCommandPool) {
            api->vkDestroyCommandPool(g_vk_ctx.device, g_vk_ctx.cmd_pool, NULL);
            g_vk_ctx.cmd_pool = ULG_VK_NULL_HANDLE;
        }
        if (g_vk_ctx.pipe_layout != ULG_VK_NULL_HANDLE && api->vkDestroyPipelineLayout) {
            api->vkDestroyPipelineLayout(g_vk_ctx.device, g_vk_ctx.pipe_layout, NULL);
            g_vk_ctx.pipe_layout = ULG_VK_NULL_HANDLE;
        }
        if (g_vk_ctx.desc_layout != ULG_VK_NULL_HANDLE && api->vkDestroyDescriptorSetLayout) {
            api->vkDestroyDescriptorSetLayout(g_vk_ctx.device, g_vk_ctx.desc_layout, NULL);
            g_vk_ctx.desc_layout = ULG_VK_NULL_HANDLE;
        }
        if (api->vkDestroyDevice) {
            api->vkDestroyDevice(g_vk_ctx.device, NULL);
        }
        g_vk_ctx.device = NULL;
    }
    if (g_vk_ctx.instance && api->vkDestroyInstance) {
        api->vkDestroyInstance(g_vk_ctx.instance, NULL);
        g_vk_ctx.instance = NULL;
    }
}

static int ensure_vulkan_initialized_locked(void) {
    if (g_vk_ctx.initialized) {
        return g_vk_ctx.available;
    }
    g_vk_ctx.initialized = 1;
    g_vk_ctx.available   = 0;

    static const char* const kVkLibs[] = {
        "libvulkan.so.1",
        "libvulkan.so",
        "libvulkan.1.dylib",
        "libvulkan.dylib",
        "libMoltenVK.dylib"
    };

    ulg_vk_api_t* api = &g_vk_ctx.api;
    if (!api->lib) {
        for (size_t i = 0u; i < sizeof(kVkLibs) / sizeof(kVkLibs[0]); ++i) {
            api->lib = dlopen(kVkLibs[i], RTLD_LAZY | RTLD_LOCAL);
            if (api->lib) break;
        }
    }
    if (!api->lib) {
        return 0;
    }

    (void)vk_dlsym_load(api->lib, "vkGetInstanceProcAddr",
                        &api->vkGetInstanceProcAddr, sizeof(api->vkGetInstanceProcAddr));

    int ok = 1;
    ok &= vk_inst_proc(api, NULL, "vkCreateInstance", &api->vkCreateInstance, sizeof(api->vkCreateInstance));
    if (!ok) {
        return 0;
    }
    (void)vk_inst_proc(api, NULL, "vkEnumerateInstanceExtensionProperties",
                       &api->vkEnumerateInstanceExtensionProperties,
                       sizeof(api->vkEnumerateInstanceExtensionProperties));

    ulg_vk_app_info_t app;
    memset(&app, 0, sizeof(app));
    app.sType            = ULG_VK_STYPE_APPLICATION_INFO;
    app.pApplicationName = "libulg_core";
    app.applicationVersion = ULG_WORLD_ABI_VERSION;
    app.pEngineName      = "ULG-2.0";
    app.engineVersion    = ULG_WORLD_ABI_VERSION;
    app.apiVersion       = ULG_VK_API_VERSION_1_3;

    ulg_vk_inst_ci_t inst_ci;
    memset(&inst_ci, 0, sizeof(inst_ci));
    inst_ci.sType            = ULG_VK_STYPE_INSTANCE_CREATE_INFO;
    inst_ci.pApplicationInfo = &app;

    int use_portability = 0;
#ifdef __APPLE__
    static const char* const kPortabilityExt = "VK_KHR_portability_enumeration";
    if (api->vkEnumerateInstanceExtensionProperties) {
        uint32_t ext_count = 0u;
        if (api->vkEnumerateInstanceExtensionProperties(NULL, &ext_count, NULL) == ULG_VK_SUCCESS &&
            ext_count > 0u) {
            if (ext_count > 1024u) ext_count = 1024u;
            ulg_vk_ext_props_t* exts = (ulg_vk_ext_props_t*)calloc(ext_count, sizeof(*exts));
            if (exts) {
                if (api->vkEnumerateInstanceExtensionProperties(NULL, &ext_count, exts) == ULG_VK_SUCCESS) {
                    for (uint32_t e = 0u; e < ext_count; ++e) {
                        if (strcmp(exts[e].extensionName, kPortabilityExt) == 0) {
                            use_portability = 1;
                            break;
                        }
                    }
                }
                free(exts);
            }
        }
    }
    if (use_portability) {
        inst_ci.flags                   = ULG_VK_INSTANCE_CREATE_ENUMERATE_PORTABILITY_BIT_KHR;
        inst_ci.enabledExtensionCount   = 1u;
        inst_ci.ppEnabledExtensionNames = &kPortabilityExt;
    }
#endif

    /* NEVER dlclose libvulkan after vkCreateInstance attempt */
    ulg_vk_result_t inst_res = api->vkCreateInstance(&inst_ci, NULL, &g_vk_ctx.instance);
    if ((inst_res != ULG_VK_SUCCESS || !g_vk_ctx.instance) && use_portability) {
        /* Fallback cleanly without portability enumeration if loader rejects it */
        inst_ci.flags                   = 0u;
        inst_ci.enabledExtensionCount   = 0u;
        inst_ci.ppEnabledExtensionNames = NULL;
        g_vk_ctx.instance               = NULL;
        inst_res = api->vkCreateInstance(&inst_ci, NULL, &g_vk_ctx.instance);
    }
    if (inst_res != ULG_VK_SUCCESS || !g_vk_ctx.instance) {
        return 0;
    }

    ok &= vk_inst_proc(api, g_vk_ctx.instance, "vkDestroyInstance", &api->vkDestroyInstance, sizeof(api->vkDestroyInstance));
    ok &= vk_inst_proc(api, g_vk_ctx.instance, "vkEnumeratePhysicalDevices", &api->vkEnumeratePhysicalDevices, sizeof(api->vkEnumeratePhysicalDevices));
    ok &= vk_inst_proc(api, g_vk_ctx.instance, "vkGetPhysicalDeviceProperties", &api->vkGetPhysicalDeviceProperties, sizeof(api->vkGetPhysicalDeviceProperties));
    ok &= vk_inst_proc(api, g_vk_ctx.instance, "vkGetPhysicalDeviceQueueFamilyProperties", &api->vkGetPhysicalDeviceQueueFamilyProperties, sizeof(api->vkGetPhysicalDeviceQueueFamilyProperties));
    ok &= vk_inst_proc(api, g_vk_ctx.instance, "vkGetPhysicalDeviceMemoryProperties", &api->vkGetPhysicalDeviceMemoryProperties, sizeof(api->vkGetPhysicalDeviceMemoryProperties));
    ok &= vk_inst_proc(api, g_vk_ctx.instance, "vkCreateDevice", &api->vkCreateDevice, sizeof(api->vkCreateDevice));
    ok &= vk_inst_proc(api, g_vk_ctx.instance, "vkGetDeviceProcAddr", &api->vkGetDeviceProcAddr, sizeof(api->vkGetDeviceProcAddr));
    if (!ok) {
        vk_destroy_ctx_partial_locked();
        return 0;
    }

    uint32_t dev_count = 0u;
    if (api->vkEnumeratePhysicalDevices(g_vk_ctx.instance, &dev_count, NULL) != ULG_VK_SUCCESS ||
        dev_count == 0u) {
        vk_destroy_ctx_partial_locked();
        return 0;
    }
    if (dev_count > 32u) dev_count = 32u;
    ulg_vk_phys_dev_t phys_devs[32];
    memset(phys_devs, 0, sizeof(phys_devs));
    if (api->vkEnumeratePhysicalDevices(g_vk_ctx.instance, &dev_count, phys_devs) != ULG_VK_SUCCESS ||
        dev_count == 0u) {
        vk_destroy_ctx_partial_locked();
        return 0;
    }

    /* Select highest-priority Vulkan 1.3 physical device with a compute queue */
    int best_score = -1;
    ulg_vk_phys_dev_t best_pd = NULL;
    uint32_t best_qf = 0u;
    uint32_t best_ts_bits = 0u;
    uint32_t best_wg_x = 65535u;
    float best_ts_period = 0.0f;
    uint32_t best_unified = 0u;
    char best_name[128];
    memset(best_name, 0, sizeof(best_name));

    for (uint32_t d = 0u; d < dev_count; ++d) {
        ulg_vk_phys_dev_props_t props;
        memset(&props, 0, sizeof(props));
        api->vkGetPhysicalDeviceProperties(phys_devs[d], &props);
        /* Require Vulkan 1.3 because embedded shaders target SPIR-V 1.6 (--target-env=vulkan1.3) */
        if (props.apiVersion < ULG_VK_API_VERSION_1_3) {
            continue;
        }

        uint32_t qf_count = 0u;
        api->vkGetPhysicalDeviceQueueFamilyProperties(phys_devs[d], &qf_count, NULL);
        if (qf_count == 0u) continue;
        if (qf_count > 32u) qf_count = 32u;
        ulg_vk_queue_family_props_t qfs[32];
        memset(qfs, 0, sizeof(qfs));
        api->vkGetPhysicalDeviceQueueFamilyProperties(phys_devs[d], &qf_count, qfs);

        int found_qf = -1;
        for (uint32_t q = 0u; q < qf_count; ++q) {
            if ((qfs[q].queueFlags & ULG_VK_QUEUE_COMPUTE_BIT) != 0u && qfs[q].queueCount > 0u) {
                found_qf = (int)q;
                break;
            }
        }
        if (found_qf < 0) continue;

        int score = 1;
        if (props.deviceType == ULG_VK_PHYSICAL_DEVICE_TYPE_DISCRETE_GPU) {
            score = 3;
        } else if (props.deviceType == ULG_VK_PHYSICAL_DEVICE_TYPE_INTEGRATED_GPU) {
            score = 2;
        }

        if (score > best_score) {
            uint32_t wg_count[3] = { 65535u, 1u, 1u };
            float ts_period = 0.0f;
            /* Exact verified offsets within VkPhysicalDeviceLimits (base 296):
             * maxComputeWorkGroupCount at 516 -> +220, timestampPeriod at 720 -> +424 */
            memcpy(wg_count, props.limits_bytes + 220u, sizeof(wg_count));
            memcpy(&ts_period, props.limits_bytes + 424u, sizeof(ts_period));

            best_score     = score;
            best_pd        = phys_devs[d];
            best_qf        = (uint32_t)found_qf;
            best_ts_bits   = qfs[found_qf].timestampValidBits;
            best_wg_x      = (wg_count[0] > 0u) ? wg_count[0] : 65535u;
            best_ts_period = ts_period;
            best_unified   = (props.deviceType == ULG_VK_PHYSICAL_DEVICE_TYPE_INTEGRATED_GPU) ? 1u : 0u;
            snprintf(best_name, sizeof(best_name), "%.127s",
                     (props.deviceName[0] != '\0') ? props.deviceName : "Vulkan 1.3 Compute GPU");
        }
    }

    if (!best_pd) {
        vk_destroy_ctx_partial_locked();
        return 0;
    }

    g_vk_ctx.phys_dev             = best_pd;
    g_vk_ctx.queue_family         = best_qf;
    g_vk_ctx.timestamp_valid_bits = best_ts_bits;
    g_vk_ctx.max_wg_count_x       = best_wg_x;
    g_vk_ctx.timestamp_period     = best_ts_period;
    g_vk_ctx.unified_memory       = best_unified;
    snprintf(g_vk_ctx.device_name, sizeof(g_vk_ctx.device_name), "%s", best_name);
    api->vkGetPhysicalDeviceMemoryProperties(best_pd, &g_vk_ctx.mem_props);

    float q_prio = 1.0f;
    ulg_vk_dev_queue_ci_t q_ci;
    memset(&q_ci, 0, sizeof(q_ci));
    q_ci.sType            = ULG_VK_STYPE_DEVICE_QUEUE_CREATE_INFO;
    q_ci.queueFamilyIndex = best_qf;
    q_ci.queueCount       = 1u;
    q_ci.pQueuePriorities = &q_prio;

    ulg_vk_dev_ci_t dev_ci;
    memset(&dev_ci, 0, sizeof(dev_ci));
    dev_ci.sType                = ULG_VK_STYPE_DEVICE_CREATE_INFO;
    dev_ci.queueCreateInfoCount = 1u;
    dev_ci.pQueueCreateInfos    = &q_ci;

    if (api->vkCreateDevice(best_pd, &dev_ci, NULL, &g_vk_ctx.device) != ULG_VK_SUCCESS ||
        !g_vk_ctx.device) {
        vk_destroy_ctx_partial_locked();
        return 0;
    }

    /* Resolve all device-level functions cleanly via vkGetDeviceProcAddr */
    ulg_vk_device_t dev = g_vk_ctx.device;
    ok &= vk_dev_proc(api, dev, "vkDestroyDevice", &api->vkDestroyDevice, sizeof(api->vkDestroyDevice));
    ok &= vk_dev_proc(api, dev, "vkGetDeviceQueue", &api->vkGetDeviceQueue, sizeof(api->vkGetDeviceQueue));
    ok &= vk_dev_proc(api, dev, "vkCreateBuffer", &api->vkCreateBuffer, sizeof(api->vkCreateBuffer));
    ok &= vk_dev_proc(api, dev, "vkDestroyBuffer", &api->vkDestroyBuffer, sizeof(api->vkDestroyBuffer));
    ok &= vk_dev_proc(api, dev, "vkGetBufferMemoryRequirements", &api->vkGetBufferMemoryRequirements, sizeof(api->vkGetBufferMemoryRequirements));
    ok &= vk_dev_proc(api, dev, "vkAllocateMemory", &api->vkAllocateMemory, sizeof(api->vkAllocateMemory));
    ok &= vk_dev_proc(api, dev, "vkFreeMemory", &api->vkFreeMemory, sizeof(api->vkFreeMemory));
    ok &= vk_dev_proc(api, dev, "vkBindBufferMemory", &api->vkBindBufferMemory, sizeof(api->vkBindBufferMemory));
    ok &= vk_dev_proc(api, dev, "vkMapMemory", &api->vkMapMemory, sizeof(api->vkMapMemory));
    ok &= vk_dev_proc(api, dev, "vkUnmapMemory", &api->vkUnmapMemory, sizeof(api->vkUnmapMemory));
    ok &= vk_dev_proc(api, dev, "vkCreateShaderModule", &api->vkCreateShaderModule, sizeof(api->vkCreateShaderModule));
    ok &= vk_dev_proc(api, dev, "vkDestroyShaderModule", &api->vkDestroyShaderModule, sizeof(api->vkDestroyShaderModule));
    ok &= vk_dev_proc(api, dev, "vkCreateDescriptorSetLayout", &api->vkCreateDescriptorSetLayout, sizeof(api->vkCreateDescriptorSetLayout));
    ok &= vk_dev_proc(api, dev, "vkDestroyDescriptorSetLayout", &api->vkDestroyDescriptorSetLayout, sizeof(api->vkDestroyDescriptorSetLayout));
    ok &= vk_dev_proc(api, dev, "vkCreatePipelineLayout", &api->vkCreatePipelineLayout, sizeof(api->vkCreatePipelineLayout));
    ok &= vk_dev_proc(api, dev, "vkDestroyPipelineLayout", &api->vkDestroyPipelineLayout, sizeof(api->vkDestroyPipelineLayout));
    ok &= vk_dev_proc(api, dev, "vkCreateComputePipelines", &api->vkCreateComputePipelines, sizeof(api->vkCreateComputePipelines));
    ok &= vk_dev_proc(api, dev, "vkDestroyPipeline", &api->vkDestroyPipeline, sizeof(api->vkDestroyPipeline));
    ok &= vk_dev_proc(api, dev, "vkCreateDescriptorPool", &api->vkCreateDescriptorPool, sizeof(api->vkCreateDescriptorPool));
    ok &= vk_dev_proc(api, dev, "vkDestroyDescriptorPool", &api->vkDestroyDescriptorPool, sizeof(api->vkDestroyDescriptorPool));
    ok &= vk_dev_proc(api, dev, "vkAllocateDescriptorSets", &api->vkAllocateDescriptorSets, sizeof(api->vkAllocateDescriptorSets));
    ok &= vk_dev_proc(api, dev, "vkUpdateDescriptorSets", &api->vkUpdateDescriptorSets, sizeof(api->vkUpdateDescriptorSets));
    ok &= vk_dev_proc(api, dev, "vkCreateCommandPool", &api->vkCreateCommandPool, sizeof(api->vkCreateCommandPool));
    ok &= vk_dev_proc(api, dev, "vkDestroyCommandPool", &api->vkDestroyCommandPool, sizeof(api->vkDestroyCommandPool));
    ok &= vk_dev_proc(api, dev, "vkAllocateCommandBuffers", &api->vkAllocateCommandBuffers, sizeof(api->vkAllocateCommandBuffers));
    ok &= vk_dev_proc(api, dev, "vkFreeCommandBuffers", &api->vkFreeCommandBuffers, sizeof(api->vkFreeCommandBuffers));
    ok &= vk_dev_proc(api, dev, "vkBeginCommandBuffer", &api->vkBeginCommandBuffer, sizeof(api->vkBeginCommandBuffer));
    ok &= vk_dev_proc(api, dev, "vkEndCommandBuffer", &api->vkEndCommandBuffer, sizeof(api->vkEndCommandBuffer));
    ok &= vk_dev_proc(api, dev, "vkCmdBindPipeline", &api->vkCmdBindPipeline, sizeof(api->vkCmdBindPipeline));
    ok &= vk_dev_proc(api, dev, "vkCmdBindDescriptorSets", &api->vkCmdBindDescriptorSets, sizeof(api->vkCmdBindDescriptorSets));
    ok &= vk_dev_proc(api, dev, "vkCmdDispatch", &api->vkCmdDispatch, sizeof(api->vkCmdDispatch));
    ok &= vk_dev_proc(api, dev, "vkCmdPipelineBarrier", &api->vkCmdPipelineBarrier, sizeof(api->vkCmdPipelineBarrier));
    ok &= vk_dev_proc(api, dev, "vkCmdResetQueryPool", &api->vkCmdResetQueryPool, sizeof(api->vkCmdResetQueryPool));
    ok &= vk_dev_proc(api, dev, "vkCmdWriteTimestamp", &api->vkCmdWriteTimestamp, sizeof(api->vkCmdWriteTimestamp));
    ok &= vk_dev_proc(api, dev, "vkQueueSubmit", &api->vkQueueSubmit, sizeof(api->vkQueueSubmit));
    ok &= vk_dev_proc(api, dev, "vkQueueWaitIdle", &api->vkQueueWaitIdle, sizeof(api->vkQueueWaitIdle));
    ok &= vk_dev_proc(api, dev, "vkDeviceWaitIdle", &api->vkDeviceWaitIdle, sizeof(api->vkDeviceWaitIdle));
    ok &= vk_dev_proc(api, dev, "vkCreateFence", &api->vkCreateFence, sizeof(api->vkCreateFence));
    ok &= vk_dev_proc(api, dev, "vkDestroyFence", &api->vkDestroyFence, sizeof(api->vkDestroyFence));
    ok &= vk_dev_proc(api, dev, "vkWaitForFences", &api->vkWaitForFences, sizeof(api->vkWaitForFences));
    ok &= vk_dev_proc(api, dev, "vkCreateQueryPool", &api->vkCreateQueryPool, sizeof(api->vkCreateQueryPool));
    ok &= vk_dev_proc(api, dev, "vkDestroyQueryPool", &api->vkDestroyQueryPool, sizeof(api->vkDestroyQueryPool));
    ok &= vk_dev_proc(api, dev, "vkGetQueryPoolResults", &api->vkGetQueryPoolResults, sizeof(api->vkGetQueryPoolResults));

    if (!ok) {
        vk_destroy_ctx_partial_locked();
        return 0;
    }

    api->vkGetDeviceQueue(dev, best_qf, 0u, &g_vk_ctx.queue);
    if (!g_vk_ctx.queue) {
        vk_destroy_ctx_partial_locked();
        return 0;
    }

    /* Unified 7-binding storage-buffer descriptor set layout across all 7 MPM stages */
    ulg_vk_desc_layout_binding_t bindings[ULG_VK_NUM_BUFFERS];
    memset(bindings, 0, sizeof(bindings));
    for (uint32_t b = 0u; b < ULG_VK_NUM_BUFFERS; ++b) {
        bindings[b].binding         = b;
        bindings[b].descriptorType  = ULG_VK_DESCRIPTOR_TYPE_STORAGE_BUFFER;
        bindings[b].descriptorCount = 1u;
        bindings[b].stageFlags      = ULG_VK_SHADER_STAGE_COMPUTE_BIT;
    }

    ulg_vk_desc_layout_ci_t dl_ci;
    memset(&dl_ci, 0, sizeof(dl_ci));
    dl_ci.sType        = ULG_VK_STYPE_DESCRIPTOR_SET_LAYOUT_CREATE_INFO;
    dl_ci.bindingCount = ULG_VK_NUM_BUFFERS;
    dl_ci.pBindings    = bindings;
    if (api->vkCreateDescriptorSetLayout(dev, &dl_ci, NULL, &g_vk_ctx.desc_layout) != ULG_VK_SUCCESS) {
        vk_destroy_ctx_partial_locked();
        return 0;
    }

    ulg_vk_pipe_layout_ci_t pl_ci;
    memset(&pl_ci, 0, sizeof(pl_ci));
    pl_ci.sType          = ULG_VK_STYPE_PIPELINE_LAYOUT_CREATE_INFO;
    pl_ci.setLayoutCount = 1u;
    pl_ci.pSetLayouts    = &g_vk_ctx.desc_layout;
    if (api->vkCreatePipelineLayout(dev, &pl_ci, NULL, &g_vk_ctx.pipe_layout) != ULG_VK_SUCCESS) {
        vk_destroy_ctx_partial_locked();
        return 0;
    }

    ulg_vk_cmd_pool_ci_t cp_ci;
    memset(&cp_ci, 0, sizeof(cp_ci));
    cp_ci.sType            = ULG_VK_STYPE_COMMAND_POOL_CREATE_INFO;
    cp_ci.flags            = ULG_VK_COMMAND_POOL_CREATE_RESET_CB_BIT;
    cp_ci.queueFamilyIndex = best_qf;
    if (api->vkCreateCommandPool(dev, &cp_ci, NULL, &g_vk_ctx.cmd_pool) != ULG_VK_SUCCESS) {
        vk_destroy_ctx_partial_locked();
        return 0;
    }

    const char* spv_dir = getenv("ULG_VULKAN_SPV_DIR");
    const int has_spv_override = (spv_dir != NULL && spv_dir[0] != '\0') ? 1 : 0;

    /* Compile all 7 verified SPIR-V 1.3 compute pipelines */
    for (uint32_t s = 0u; s < ULG_VULKAN_MPM_SHADER_COUNT; ++s) {
        size_t ov_wc = 0u;
        uint32_t* ov_words = NULL;
        const uint32_t* spv_words = NULL;
        size_t spv_wc = 0u;

        if (has_spv_override) {
            /* Fail closed: never silently fall back to embedded SPIR-V when ULG_VULKAN_SPV_DIR is set */
            ov_words = load_spv_override_from_dir(spv_dir, kUlgVkMpmShaders[s].name, &ov_wc);
            if (!ov_words || ov_wc == 0u) {
                free(ov_words);
                vk_destroy_ctx_partial_locked();
                return 0;
            }
            spv_words = ov_words;
            spv_wc    = ov_wc;
        } else {
            spv_words = kUlgVkMpmShaders[s].spv_words;
            spv_wc    = kUlgVkMpmShaders[s].spv_word_count;
        }

        if (!ulg_vulkan_validate_spirv_words(spv_words, spv_wc)) {
            free(ov_words);
            vk_destroy_ctx_partial_locked();
            return 0;
        }

        ulg_vk_shader_mod_ci_t sm_ci;
        memset(&sm_ci, 0, sizeof(sm_ci));
        sm_ci.sType    = ULG_VK_STYPE_SHADER_MODULE_CREATE_INFO;
        sm_ci.codeSize = spv_wc * sizeof(uint32_t);
        sm_ci.pCode    = spv_words;

        ulg_vk_shader_mod_t smod = ULG_VK_NULL_HANDLE;
        ulg_vk_result_t sres = api->vkCreateShaderModule(dev, &sm_ci, NULL, &smod);
        free(ov_words);
        if (sres != ULG_VK_SUCCESS || smod == ULG_VK_NULL_HANDLE) {
            vk_destroy_ctx_partial_locked();
            return 0;
        }

        ulg_vk_compute_pipe_ci_t p_ci;
        memset(&p_ci, 0, sizeof(p_ci));
        p_ci.sType                = ULG_VK_STYPE_COMPUTE_PIPELINE_CREATE_INFO;
        p_ci.stage.sType          = ULG_VK_STYPE_PIPELINE_SHADER_STAGE_CREATE_INFO;
        p_ci.stage.stage          = ULG_VK_SHADER_STAGE_COMPUTE_BIT;
        p_ci.stage.module         = smod;
        p_ci.stage.pName          = "main";
        p_ci.layout               = g_vk_ctx.pipe_layout;
        p_ci.basePipelineIndex    = -1;

        ulg_vk_result_t pres = api->vkCreateComputePipelines(
            dev, ULG_VK_NULL_HANDLE, 1u, &p_ci, NULL, &g_vk_ctx.pipelines[s]);
        api->vkDestroyShaderModule(dev, smod, NULL);
        if (pres != ULG_VK_SUCCESS || g_vk_ctx.pipelines[s] == ULG_VK_NULL_HANDLE) {
            vk_destroy_ctx_partial_locked();
            return 0;
        }
    }

    g_vk_ctx.available = 1;
    return 1;
}

static int vk_find_mem_type(
    const ulg_vk_phys_dev_mem_props_t* props,
    uint32_t type_bits,
    ulg_vk_flags_t required_flags,
    uint32_t* out_idx
) {
    uint32_t count = props->memoryTypeCount;
    if (count > 32u) count = 32u;
    for (uint32_t i = 0u; i < count; ++i) {
        if ((type_bits & (1u << i)) != 0u &&
            (props->memoryTypes[i].propertyFlags & required_flags) == required_flags) {
            *out_idx = i;
            return 1;
        }
    }
    return 0;
}

static int vk_create_buffer_locked(
    size_t bytes,
    int host_visible,
    size_t* io_allocated_bytes,
    ulg_vk_buffer_t* out_buf,
    ulg_vk_dev_mem_t* out_mem,
    ulg_status_t* out_err
) {
    const ulg_vk_api_t* api = &g_vk_ctx.api;
    ulg_vk_device_t dev = g_vk_ctx.device;
    if (out_err) *out_err = ULG_ERR_OOM;

    ulg_vk_buf_ci_t b_ci;
    memset(&b_ci, 0, sizeof(b_ci));
    b_ci.sType       = ULG_VK_STYPE_BUFFER_CREATE_INFO;
    b_ci.size        = (ulg_vk_dev_size_t)bytes;
    b_ci.usage       = ULG_VK_BUFFER_USAGE_STORAGE_BUFFER_BIT;
    b_ci.sharingMode = ULG_VK_SHARING_MODE_EXCLUSIVE;

    if (api->vkCreateBuffer(dev, &b_ci, NULL, out_buf) != ULG_VK_SUCCESS) {
        *out_buf = ULG_VK_NULL_HANDLE;
        return 0;
    }

    ulg_vk_mem_reqs_t reqs;
    memset(&reqs, 0, sizeof(reqs));
    api->vkGetBufferMemoryRequirements(dev, *out_buf, &reqs);

    /* Enforce strict < 64 MiB cap against driver-aligned reqs.size (not just unaligned buf_sizes) */
    if (reqs.size == 0u ||
        reqs.size >= (ulg_vk_dev_size_t)ULG_GPU_MAX_BUFFER_BYTES ||
        (size_t)reqs.size >= ((size_t)ULG_GPU_MAX_BUFFER_BYTES - *io_allocated_bytes)) {
        api->vkDestroyBuffer(dev, *out_buf, NULL);
        *out_buf = ULG_VK_NULL_HANDLE;
        if (out_err) *out_err = ULG_ERR_CAPACITY;
        return 0;
    }

    uint32_t mem_idx = 0u;
    int found = 0;
    if (host_visible) {
        found = vk_find_mem_type(
            &g_vk_ctx.mem_props, reqs.memoryTypeBits,
            ULG_VK_MEMORY_PROPERTY_DEVICE_LOCAL_BIT |
            ULG_VK_MEMORY_PROPERTY_HOST_VISIBLE_BIT |
            ULG_VK_MEMORY_PROPERTY_HOST_COHERENT_BIT,
            &mem_idx);
        if (!found) {
            found = vk_find_mem_type(
                &g_vk_ctx.mem_props, reqs.memoryTypeBits,
                ULG_VK_MEMORY_PROPERTY_HOST_VISIBLE_BIT |
                ULG_VK_MEMORY_PROPERTY_HOST_COHERENT_BIT,
                &mem_idx);
        }
    } else {
        found = vk_find_mem_type(
            &g_vk_ctx.mem_props, reqs.memoryTypeBits,
            ULG_VK_MEMORY_PROPERTY_DEVICE_LOCAL_BIT,
            &mem_idx);
        if (!found) {
            found = vk_find_mem_type(
                &g_vk_ctx.mem_props, reqs.memoryTypeBits,
                ULG_VK_MEMORY_PROPERTY_HOST_VISIBLE_BIT |
                ULG_VK_MEMORY_PROPERTY_HOST_COHERENT_BIT,
                &mem_idx);
        }
    }
    if (!found) {
        api->vkDestroyBuffer(dev, *out_buf, NULL);
        *out_buf = ULG_VK_NULL_HANDLE;
        return 0;
    }

    ulg_vk_mem_alloc_info_t a_info;
    memset(&a_info, 0, sizeof(a_info));
    a_info.sType           = ULG_VK_STYPE_MEMORY_ALLOCATE_INFO;
    a_info.allocationSize  = reqs.size;
    a_info.memoryTypeIndex = mem_idx;

    if (api->vkAllocateMemory(dev, &a_info, NULL, out_mem) != ULG_VK_SUCCESS) {
        api->vkDestroyBuffer(dev, *out_buf, NULL);
        *out_buf = ULG_VK_NULL_HANDLE;
        *out_mem = ULG_VK_NULL_HANDLE;
        return 0;
    }

    if (api->vkBindBufferMemory(dev, *out_buf, *out_mem, 0u) != ULG_VK_SUCCESS) {
        api->vkFreeMemory(dev, *out_mem, NULL);
        api->vkDestroyBuffer(dev, *out_buf, NULL);
        *out_buf = ULG_VK_NULL_HANDLE;
        *out_mem = ULG_VK_NULL_HANDLE;
        return 0;
    }
    *io_allocated_bytes += (size_t)reqs.size;
    if (out_err) *out_err = ULG_OK;
    return 1;
}

static void vk_cmd_compute_barrier(const ulg_vk_api_t* api, ulg_vk_cmdbuf_t cb) {
    ulg_vk_mem_barrier_t mb;
    memset(&mb, 0, sizeof(mb));
    mb.sType         = ULG_VK_STYPE_MEMORY_BARRIER;
    mb.srcAccessMask = ULG_VK_ACCESS_SHADER_WRITE_BIT;
    mb.dstAccessMask = ULG_VK_ACCESS_SHADER_READ_BIT | ULG_VK_ACCESS_SHADER_WRITE_BIT;
    api->vkCmdPipelineBarrier(
        cb,
        ULG_VK_PIPELINE_STAGE_COMPUTE_SHADER_BIT,
        ULG_VK_PIPELINE_STAGE_COMPUTE_SHADER_BIT,
        0u, 1u, &mb, 0u, NULL, 0u, NULL);
}

static int vk_narrow_f64_to_f32(double v, float* out) {
    if (!isfinite(v)) return 0;
    float f = (float)v;
    if (!isfinite(f)) return 0;
    *out = f;
    return 1;
}

/* ---- Public Vulkan Introspection & Backend Entrypoints ---- */

uint32_t ulg_vulkan_get_shader_count(void) {
    return ULG_VULKAN_MPM_SHADER_COUNT;
}

const char* ulg_vulkan_get_shader_name(uint32_t idx) {
    if (idx >= ULG_VULKAN_MPM_SHADER_COUNT) return NULL;
    return kUlgVkMpmShaders[idx].name;
}

const char* ulg_vulkan_get_shader_glsl(uint32_t idx) {
    if (idx >= ULG_VULKAN_MPM_SHADER_COUNT) return NULL;
    return kUlgVkMpmShaders[idx].glsl_source;
}

const uint32_t* ulg_vulkan_get_shader_spv(uint32_t idx, size_t* out_word_count) {
    if (idx >= ULG_VULKAN_MPM_SHADER_COUNT) {
        if (out_word_count) *out_word_count = 0u;
        return NULL;
    }
    if (out_word_count) *out_word_count = kUlgVkMpmShaders[idx].spv_word_count;
    return kUlgVkMpmShaders[idx].spv_words;
}

int ulg_vulkan_backend_probe(char* device_name, size_t cap, uint32_t* out_unified_mem) {
    pthread_mutex_lock(&g_vk_mutex);
    int ok = ensure_vulkan_initialized_locked();
    if (ok) {
        if (device_name && cap > 0u) {
            snprintf(device_name, cap, "%s", g_vk_ctx.device_name);
        }
        if (out_unified_mem) {
            *out_unified_mem = g_vk_ctx.unified_memory;
        }
    }
    pthread_mutex_unlock(&g_vk_mutex);
    return ok;
}

ulg_status_t ulg_vulkan_backend_step(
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

    float dx_f = 0.0f, dy_f = 0.0f, dz_f = 0.0f, sub_dt_f = 0.0f;
    float gx_f = 0.0f, gy_f = 0.0f, gz_f = 0.0f, tref_f = 0.0f;
    if (!vk_narrow_f64_to_f32(desc->domain_size / (double)desc->grid_nx, &dx_f) || dx_f <= 0.0f || !isfinite(1.0f / dx_f) ||
        !vk_narrow_f64_to_f32(desc->domain_size / (double)desc->grid_ny, &dy_f) || dy_f <= 0.0f || !isfinite(1.0f / dy_f) ||
        !vk_narrow_f64_to_f32(desc->domain_size / (double)desc->grid_nz, &dz_f) || dz_f <= 0.0f || !isfinite(1.0f / dz_f) ||
        !vk_narrow_f64_to_f32(desc->dt / (double)desc->substeps, &sub_dt_f) || sub_dt_f <= 0.0f ||
        !vk_narrow_f64_to_f32(desc->gravity[0], &gx_f) ||
        !vk_narrow_f64_to_f32(desc->gravity[1], &gy_f) ||
        !vk_narrow_f64_to_f32(desc->gravity[2], &gz_f) ||
        !vk_narrow_f64_to_f32(desc->temp_ref_k, &tref_f)) {
        return ULG_ERR_INVALID_ARG;
    }

    const uint64_t t_host_start = vk_monotonic_now_ns();

    pthread_mutex_lock(&g_vk_mutex);
    if (!ensure_vulkan_initialized_locked()) {
        pthread_mutex_unlock(&g_vk_mutex);
        return ULG_ERR_UNAVAILABLE;
    }

    const size_t n_alloc      = (size_t)((N > 0u) ? N : 1u);
    const size_t buf_sizes[ULG_VK_NUM_BUFFERS] = {
        sizeof(UlgGpuMpmParams),
        (size_t)ULG_MAX_MATERIALS * sizeof(UlgUnifiedMatRow),
        n_alloc * sizeof(UlgGpuMpmParticle),
        (size_t)G * 7u * sizeof(uint32_t),
        (size_t)G * 10u * sizeof(float),
        (size_t)G * 3u * sizeof(uint32_t),
        n_alloc * 9u * sizeof(float)
    };
    const int buf_host_visible[ULG_VK_NUM_BUFFERS] = { 1, 1, 1, 0, 0, 0, 1 };

    size_t total_bytes = 0u;
    for (uint32_t b = 0u; b < ULG_VK_NUM_BUFFERS; ++b) {
        total_bytes += buf_sizes[b];
    }
    if (total_bytes >= (size_t)ULG_GPU_MAX_BUFFER_BYTES) {
        pthread_mutex_unlock(&g_vk_mutex);
        return ULG_ERR_CAPACITY;
    }

    const uint64_t wg_nodes = (G + (uint64_t)ULG_VK_LOCAL_SIZE_X - 1ull) / (uint64_t)ULG_VK_LOCAL_SIZE_X;
    const uint64_t wg_parts = (N > 0u)
        ? ((N + (uint64_t)ULG_VK_LOCAL_SIZE_X - 1ull) / (uint64_t)ULG_VK_LOCAL_SIZE_X)
        : 0ull;
    if (wg_nodes > (uint64_t)g_vk_ctx.max_wg_count_x ||
        wg_parts > (uint64_t)g_vk_ctx.max_wg_count_x) {
        pthread_mutex_unlock(&g_vk_mutex);
        return ULG_ERR_CAPACITY;
    }

    const ulg_vk_api_t* api = &g_vk_ctx.api;
    ulg_vk_device_t dev     = g_vk_ctx.device;

    ulg_status_t status = ULG_OK;
    uint64_t gpu_time_ns = 0u;
    char dev_name_copy[128];
    snprintf(dev_name_copy, sizeof(dev_name_copy), "%s", g_vk_ctx.device_name);
    uint32_t unified_flag = g_vk_ctx.unified_memory;

    ulg_vk_buffer_t    bufs[ULG_VK_NUM_BUFFERS];
    ulg_vk_dev_mem_t   mems[ULG_VK_NUM_BUFFERS];
    memset(bufs, 0, sizeof(bufs));
    memset(mems, 0, sizeof(mems));
    ulg_vk_desc_pool_t desc_pool  = ULG_VK_NULL_HANDLE;
    ulg_vk_desc_set_t  desc_set   = ULG_VK_NULL_HANDLE;
    ulg_vk_cmdbuf_t    cmdbuf     = NULL;
    ulg_vk_fence_t     fence      = ULG_VK_NULL_HANDLE;
    ulg_vk_query_pool_t qpool     = ULG_VK_NULL_HANDLE;
    int submitted = 0;
    ulg_vk_result_t wait_res = ULG_VK_SUCCESS;
    int use_timestamps = (g_vk_ctx.timestamp_valid_bits > 0u &&
                          isfinite(g_vk_ctx.timestamp_period) &&
                          g_vk_ctx.timestamp_period > 0.0f) ? 1 : 0;

    size_t actual_alloc_bytes = 0u;
    for (uint32_t b = 0u; b < ULG_VK_NUM_BUFFERS; ++b) {
        ulg_status_t alloc_err = ULG_ERR_OOM;
        if (!vk_create_buffer_locked(buf_sizes[b], buf_host_visible[b],
                                     &actual_alloc_bytes, &bufs[b], &mems[b], &alloc_err)) {
            status = alloc_err;
            goto cleanup;
        }
    }

    /* Map and populate params (0), materials (1), and particles (2) */
    {
        void* mapped = NULL;
        if (api->vkMapMemory(dev, mems[0], 0u, buf_sizes[0], 0u, &mapped) != ULG_VK_SUCCESS || !mapped) {
            status = ULG_ERR_IO;
            goto cleanup;
        }
        UlgGpuMpmParams* prm = (UlgGpuMpmParams*)mapped;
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
        api->vkUnmapMemory(dev, mems[0]);

        mapped = NULL;
        if (api->vkMapMemory(dev, mems[1], 0u, buf_sizes[1], 0u, &mapped) != ULG_VK_SUCCESS || !mapped) {
            status = ULG_ERR_IO;
            goto cleanup;
        }
        memset(mapped, 0, buf_sizes[1]);
        memcpy(mapped, desc->materials, (size_t)desc->material_count * sizeof(UlgUnifiedMatRow));
        api->vkUnmapMemory(dev, mems[1]);

        mapped = NULL;
        if (api->vkMapMemory(dev, mems[2], 0u, buf_sizes[2], 0u, &mapped) != ULG_VK_SUCCESS || !mapped) {
            status = ULG_ERR_IO;
            goto cleanup;
        }
        UlgGpuMpmParticle* mp = (UlgGpuMpmParticle*)mapped;
        memset(mp, 0, buf_sizes[2]);
        for (uint32_t i = 0u; i < desc->particle_count; ++i) {
            if (desc->material_id[i] >= desc->material_count ||
                !vk_narrow_f64_to_f32(desc->pos_x[i], &mp[i].pos_x) ||
                !vk_narrow_f64_to_f32(desc->pos_y[i], &mp[i].pos_y) ||
                !vk_narrow_f64_to_f32(desc->pos_z[i], &mp[i].pos_z) ||
                !vk_narrow_f64_to_f32(desc->mass[i], &mp[i].mass) || mp[i].mass <= 0.0f ||
                !vk_narrow_f64_to_f32(desc->vel_x[i], &mp[i].vel_x) ||
                !vk_narrow_f64_to_f32(desc->vel_y[i], &mp[i].vel_y) ||
                !vk_narrow_f64_to_f32(desc->vel_z[i], &mp[i].vel_z) ||
                !vk_narrow_f64_to_f32(desc->enthalpy[i], &mp[i].enthalpy) ||
                !vk_narrow_f64_to_f32(desc->temperature[i], &mp[i].temperature) ||
                !vk_narrow_f64_to_f32(desc->J[i], &mp[i].J) || mp[i].J <= 0.0f) {
                api->vkUnmapMemory(dev, mems[2]);
                status = ULG_ERR_INVALID_ARG;
                goto cleanup;
            }
            mp[i].material_id = desc->material_id[i];
            mp[i].pad0        = 0u;
        }
        api->vkUnmapMemory(dev, mems[2]);

        /* Zero apic_c (6) before dispatch so early shader returns never leak uninitialized VRAM */
        mapped = NULL;
        if (api->vkMapMemory(dev, mems[6], 0u, buf_sizes[6], 0u, &mapped) != ULG_VK_SUCCESS || !mapped) {
            status = ULG_ERR_IO;
            goto cleanup;
        }
        memset(mapped, 0, buf_sizes[6]);
        api->vkUnmapMemory(dev, mems[6]);
    }

    /* Descriptor pool + single 7-binding descriptor set */
    {
        ulg_vk_desc_pool_size_t pool_sz;
        pool_sz.type            = ULG_VK_DESCRIPTOR_TYPE_STORAGE_BUFFER;
        pool_sz.descriptorCount = ULG_VK_NUM_BUFFERS;

        ulg_vk_desc_pool_ci_t dp_ci;
        memset(&dp_ci, 0, sizeof(dp_ci));
        dp_ci.sType         = ULG_VK_STYPE_DESCRIPTOR_POOL_CREATE_INFO;
        dp_ci.maxSets       = 1u;
        dp_ci.poolSizeCount = 1u;
        dp_ci.pPoolSizes    = &pool_sz;

        if (api->vkCreateDescriptorPool(dev, &dp_ci, NULL, &desc_pool) != ULG_VK_SUCCESS) {
            status = ULG_ERR_IO;
            goto cleanup;
        }

        ulg_vk_desc_set_alloc_info_t ds_ai;
        memset(&ds_ai, 0, sizeof(ds_ai));
        ds_ai.sType              = ULG_VK_STYPE_DESCRIPTOR_SET_ALLOCATE_INFO;
        ds_ai.descriptorPool     = desc_pool;
        ds_ai.descriptorSetCount = 1u;
        ds_ai.pSetLayouts        = &g_vk_ctx.desc_layout;

        if (api->vkAllocateDescriptorSets(dev, &ds_ai, &desc_set) != ULG_VK_SUCCESS) {
            status = ULG_ERR_IO;
            goto cleanup;
        }

        ulg_vk_desc_buf_info_t  binfos[ULG_VK_NUM_BUFFERS];
        ulg_vk_write_desc_set_t writes[ULG_VK_NUM_BUFFERS];
        memset(binfos, 0, sizeof(binfos));
        memset(writes, 0, sizeof(writes));
        for (uint32_t b = 0u; b < ULG_VK_NUM_BUFFERS; ++b) {
            binfos[b].buffer = bufs[b];
            binfos[b].offset = 0u;
            binfos[b].range  = (ulg_vk_dev_size_t)buf_sizes[b];

            writes[b].sType           = ULG_VK_STYPE_WRITE_DESCRIPTOR_SET;
            writes[b].dstSet          = desc_set;
            writes[b].dstBinding      = b;
            writes[b].descriptorCount = 1u;
            writes[b].descriptorType  = ULG_VK_DESCRIPTOR_TYPE_STORAGE_BUFFER;
            writes[b].pBufferInfo     = &binfos[b];
        }
        api->vkUpdateDescriptorSets(dev, ULG_VK_NUM_BUFFERS, writes, 0u, NULL);
    }

    if (use_timestamps) {
        ulg_vk_query_pool_ci_t qp_ci;
        memset(&qp_ci, 0, sizeof(qp_ci));
        qp_ci.sType      = ULG_VK_STYPE_QUERY_POOL_CREATE_INFO;
        qp_ci.queryType  = ULG_VK_QUERY_TYPE_TIMESTAMP;
        qp_ci.queryCount = 2u;
        if (api->vkCreateQueryPool(dev, &qp_ci, NULL, &qpool) != ULG_VK_SUCCESS) {
            qpool = ULG_VK_NULL_HANDLE;
            use_timestamps = 0;
        }
    }

    {
        ulg_vk_cmd_buf_alloc_info_t cb_ai;
        memset(&cb_ai, 0, sizeof(cb_ai));
        cb_ai.sType              = ULG_VK_STYPE_COMMAND_BUFFER_ALLOCATE_INFO;
        cb_ai.commandPool        = g_vk_ctx.cmd_pool;
        cb_ai.level              = ULG_VK_COMMAND_BUFFER_LEVEL_PRIMARY;
        cb_ai.commandBufferCount = 1u;
        if (api->vkAllocateCommandBuffers(dev, &cb_ai, &cmdbuf) != ULG_VK_SUCCESS || !cmdbuf) {
            status = ULG_ERR_IO;
            goto cleanup;
        }

        ulg_vk_cmd_buf_begin_info_t cb_bi;
        memset(&cb_bi, 0, sizeof(cb_bi));
        cb_bi.sType = ULG_VK_STYPE_COMMAND_BUFFER_BEGIN_INFO;
        cb_bi.flags = ULG_VK_COMMAND_BUFFER_USAGE_ONE_TIME_BIT;
        if (api->vkBeginCommandBuffer(cmdbuf, &cb_bi) != ULG_VK_SUCCESS) {
            status = ULG_ERR_IO;
            goto cleanup;
        }

        if (use_timestamps) {
            api->vkCmdResetQueryPool(cmdbuf, qpool, 0u, 2u);
            api->vkCmdWriteTimestamp(cmdbuf, ULG_VK_PIPELINE_STAGE_TOP_OF_PIPE_BIT, qpool, 0u);
        }

        api->vkCmdBindDescriptorSets(
            cmdbuf, ULG_VK_PIPELINE_BIND_POINT_COMPUTE,
            g_vk_ctx.pipe_layout, 0u, 1u, &desc_set, 0u, NULL);

        for (uint32_t s_idx = 0u; s_idx < desc->substeps; ++s_idx) {
            /* 1. Clear grid */
            api->vkCmdBindPipeline(cmdbuf, ULG_VK_PIPELINE_BIND_POINT_COMPUTE, g_vk_ctx.pipelines[0]);
            api->vkCmdDispatch(cmdbuf, (uint32_t)wg_nodes, 1u, 1u);
            vk_cmd_compute_barrier(api, cmdbuf);

            /* 2. P2G scatter */
            if (wg_parts > 0u) {
                api->vkCmdBindPipeline(cmdbuf, ULG_VK_PIPELINE_BIND_POINT_COMPUTE, g_vk_ctx.pipelines[1]);
                api->vkCmdDispatch(cmdbuf, (uint32_t)wg_parts, 1u, 1u);
                vk_cmd_compute_barrier(api, cmdbuf);
            }

            /* 3. Grid normalize */
            api->vkCmdBindPipeline(cmdbuf, ULG_VK_PIPELINE_BIND_POINT_COMPUTE, g_vk_ctx.pipelines[2]);
            api->vkCmdDispatch(cmdbuf, (uint32_t)wg_nodes, 1u, 1u);
            vk_cmd_compute_barrier(api, cmdbuf);

            /* 4. Conservative Fourier conduction */
            api->vkCmdBindPipeline(cmdbuf, ULG_VK_PIPELINE_BIND_POINT_COMPUTE, g_vk_ctx.pipelines[3]);
            api->vkCmdDispatch(cmdbuf, (uint32_t)wg_nodes, 1u, 1u);
            vk_cmd_compute_barrier(api, cmdbuf);

            /* 5. Thermal G2P -> Stefan temp -> Thermo-elastic stress -> Force scatter */
            if (wg_parts > 0u) {
                api->vkCmdBindPipeline(cmdbuf, ULG_VK_PIPELINE_BIND_POINT_COMPUTE, g_vk_ctx.pipelines[4]);
                api->vkCmdDispatch(cmdbuf, (uint32_t)wg_parts, 1u, 1u);
                vk_cmd_compute_barrier(api, cmdbuf);
            }

            /* 6. Grid velocity update + slip boundaries */
            api->vkCmdBindPipeline(cmdbuf, ULG_VK_PIPELINE_BIND_POINT_COMPUTE, g_vk_ctx.pipelines[5]);
            api->vkCmdDispatch(cmdbuf, (uint32_t)wg_nodes, 1u, 1u);
            vk_cmd_compute_barrier(api, cmdbuf);

            /* 7. Mechanical G2P + advection + J update */
            if (wg_parts > 0u) {
                api->vkCmdBindPipeline(cmdbuf, ULG_VK_PIPELINE_BIND_POINT_COMPUTE, g_vk_ctx.pipelines[6]);
                api->vkCmdDispatch(cmdbuf, (uint32_t)wg_parts, 1u, 1u);
                vk_cmd_compute_barrier(api, cmdbuf);
            }
        }

        if (use_timestamps) {
            api->vkCmdWriteTimestamp(cmdbuf, ULG_VK_PIPELINE_STAGE_BOTTOM_OF_PIPE_BIT, qpool, 1u);
        }

        if (api->vkEndCommandBuffer(cmdbuf) != ULG_VK_SUCCESS) {
            status = ULG_ERR_IO;
            goto cleanup;
        }
    }

    {
        ulg_vk_fence_ci_t f_ci;
        memset(&f_ci, 0, sizeof(f_ci));
        f_ci.sType = ULG_VK_STYPE_FENCE_CREATE_INFO;
        if (api->vkCreateFence(dev, &f_ci, NULL, &fence) != ULG_VK_SUCCESS) {
            status = ULG_ERR_IO;
            goto cleanup;
        }

        ulg_vk_submit_info_t sub;
        memset(&sub, 0, sizeof(sub));
        sub.sType              = ULG_VK_STYPE_SUBMIT_INFO;
        sub.commandBufferCount = 1u;
        sub.pCommandBuffers    = &cmdbuf;

        if (api->vkQueueSubmit(g_vk_ctx.queue, 1u, &sub, fence) != ULG_VK_SUCCESS) {
            status = ULG_ERR_IO;
            goto cleanup;
        }
        submitted = 1;

        /* 30 second timeout in nanoseconds */
        wait_res = api->vkWaitForFences(dev, 1u, &fence, 1u, 30000000000ull);
        if (wait_res != ULG_VK_SUCCESS) {
            status = ULG_ERR_IO;
            goto cleanup;
        }
    }

    if (use_timestamps && qpool != ULG_VK_NULL_HANDLE) {
        uint64_t ts[2] = { 0u, 0u };
        if (api->vkGetQueryPoolResults(
                dev, qpool, 0u, 2u, sizeof(ts), ts, sizeof(uint64_t),
                ULG_VK_QUERY_RESULT_64_BIT | ULG_VK_QUERY_RESULT_WAIT_BIT) == ULG_VK_SUCCESS) {
            uint64_t mask = (g_vk_ctx.timestamp_valid_bits >= 64u)
                ? (~0ull)
                : ((1ull << g_vk_ctx.timestamp_valid_bits) - 1ull);
            uint64_t t0 = ts[0] & mask;
            uint64_t t1 = ts[1] & mask;
            uint64_t delta = (t1 >= t0) ? (t1 - t0) : ((mask - t0) + t1 + 1ull);
            double ns_d = (double)delta * (double)g_vk_ctx.timestamp_period;
            if (isfinite(ns_d) && ns_d > 0.0) {
                gpu_time_ns = (uint64_t)ns_d;
            }
        }
    }

    /* Read back particles (2) and APIC C matrices (6) */
    if (N > 0u) {
        void* mapped_p = NULL;
        void* mapped_c = NULL;
        if (api->vkMapMemory(dev, mems[2], 0u, buf_sizes[2], 0u, &mapped_p) != ULG_VK_SUCCESS || !mapped_p) {
            status = ULG_ERR_IO;
            goto cleanup;
        }
        if (api->vkMapMemory(dev, mems[6], 0u, buf_sizes[6], 0u, &mapped_c) != ULG_VK_SUCCESS || !mapped_c) {
            api->vkUnmapMemory(dev, mems[2]);
            status = ULG_ERR_IO;
            goto cleanup;
        }
        const UlgGpuMpmParticle* mp = (const UlgGpuMpmParticle*)mapped_p;
        const float* apic_out = (const float*)mapped_c;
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
        api->vkUnmapMemory(dev, mems[6]);
        api->vkUnmapMemory(dev, mems[2]);
    }

cleanup:
    {
        int can_destroy = 1;
        if (submitted && wait_res != ULG_VK_SUCCESS) {
            ulg_vk_result_t q_idle = api->vkQueueWaitIdle(g_vk_ctx.queue);
            if (q_idle != ULG_VK_SUCCESS && q_idle != ULG_VK_ERROR_DEVICE_LOST) {
                ulg_vk_result_t d_idle = api->vkDeviceWaitIdle(dev);
                if (d_idle != ULG_VK_SUCCESS && d_idle != ULG_VK_ERROR_DEVICE_LOST) {
                    can_destroy = 0;
                }
            }
        }
        if (can_destroy) {
            if (fence != ULG_VK_NULL_HANDLE)     api->vkDestroyFence(dev, fence, NULL);
            if (cmdbuf != NULL)                  api->vkFreeCommandBuffers(dev, g_vk_ctx.cmd_pool, 1u, &cmdbuf);
            if (qpool != ULG_VK_NULL_HANDLE)     api->vkDestroyQueryPool(dev, qpool, NULL);
            if (desc_pool != ULG_VK_NULL_HANDLE) api->vkDestroyDescriptorPool(dev, desc_pool, NULL);
            for (uint32_t b = 0u; b < ULG_VK_NUM_BUFFERS; ++b) {
                if (bufs[b] != ULG_VK_NULL_HANDLE) api->vkDestroyBuffer(dev, bufs[b], NULL);
                if (mems[b] != ULG_VK_NULL_HANDLE) api->vkFreeMemory(dev, mems[b], NULL);
            }
        }
    }
    pthread_mutex_unlock(&g_vk_mutex);

    if (status != ULG_OK) {
        return status;
    }

    const uint64_t t_host_end = vk_monotonic_now_ns();
    const uint64_t host_time_ns = (t_host_end >= t_host_start) ? (t_host_end - t_host_start) : 1u;

    const uint64_t flops_per_substep = 2659ull * N + 133ull * G;
    const uint64_t bytes_per_substep = 3580ull * N + 288ull * G;
    const uint64_t total_flops       = flops_per_substep * (uint64_t)desc->substeps;
    const uint64_t total_bytes_moved = bytes_per_substep * (uint64_t)desc->substeps;

    if (out_telem) {
        memset(out_telem, 0, sizeof(*out_telem));
        out_telem->backend_kind             = (uint32_t)ULG_BACKEND_VULKAN_GPU;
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

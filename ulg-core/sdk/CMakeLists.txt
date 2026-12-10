cmake_minimum_required(VERSION 3.20)

project(ulg_core VERSION 2.0.0 LANGUAGES C)

if(APPLE)
    enable_language(OBJC)
endif()

include(GNUInstallDirs)
include(CMakePackageConfigHelpers)

option(ULG_BUILD_TESTS "Build libulg_core C11 verification test executable" ON)
option(ULG_REQUIRE_FULL_STACK "Require sibling TensorCore/MoonLab/libirrep/SbNN libraries" OFF)
option(ULG_STANDALONE_GPU_ONLY "Build standalone tri-GPU library without sibling repos" OFF)

if(NOT ULG_STANDALONE_GPU_ONLY AND DEFINED ENV{ULG_STANDALONE_GPU_ONLY} AND "$ENV{ULG_STANDALONE_GPU_ONLY}" STREQUAL "1")
    set(ULG_STANDALONE_GPU_ONLY ON)
endif()
if(ULG_STANDALONE_GPU_ONLY AND ULG_REQUIRE_FULL_STACK)
    message(FATAL_ERROR "ULG_STANDALONE_GPU_ONLY and ULG_REQUIRE_FULL_STACK are mutually exclusive")
endif()

set(ULG_SDK_DIR "${CMAKE_CURRENT_SOURCE_DIR}")
get_filename_component(ULG_CORE_DIR "${ULG_SDK_DIR}/.." ABSOLUTE)
set(ULG_BRIDGES_DIR "${ULG_CORE_DIR}/bridges")

get_filename_component(ULG_REPO_ROOT "${ULG_CORE_DIR}/.." ABSOLUTE)
get_filename_component(ULG_SIBLING_ROOT "${ULG_REPO_ROOT}/.." ABSOLUTE)
get_filename_component(_ULG_SIBLING_NAME "${ULG_SIBLING_ROOT}" NAME)
if(_ULG_SIBLING_NAME STREQUAL ".worktrees")
    get_filename_component(ULG_SIBLING_ROOT "${ULG_SIBLING_ROOT}/../.." ABSOLUTE)
endif()

# Sibling native physics / cryptography / neural-operator roots (overridable via -D or ENV)
if(NOT DEFINED MOONLAB_ROOT)
    if(DEFINED ENV{MOONLAB_ROOT})
        set(MOONLAB_ROOT "$ENV{MOONLAB_ROOT}")
    elseif(EXISTS "${ULG_SIBLING_ROOT}/quantum_simulator")
        set(MOONLAB_ROOT "${ULG_SIBLING_ROOT}/quantum_simulator")
    else()
        set(MOONLAB_ROOT "${ULG_SIBLING_ROOT}/moonlab")
    endif()
endif()

if(NOT DEFINED TENSORCORE_ROOT)
    if(DEFINED ENV{TENSORCORE_ROOT})
        set(TENSORCORE_ROOT "$ENV{TENSORCORE_ROOT}")
    else()
        set(TENSORCORE_ROOT "${ULG_SIBLING_ROOT}/tensorcore")
    endif()
endif()

if(NOT DEFINED LIBIRREP_ROOT)
    if(DEFINED ENV{LIBIRREP_ROOT})
        set(LIBIRREP_ROOT "$ENV{LIBIRREP_ROOT}")
    else()
        set(LIBIRREP_ROOT "${ULG_SIBLING_ROOT}/libirrep")
    endif()
endif()

if(NOT DEFINED SBNN_ROOT)
    if(DEFINED ENV{SBNN_ROOT})
        set(SBNN_ROOT "$ENV{SBNN_ROOT}")
    else()
        set(SBNN_ROOT "${ULG_SIBLING_ROOT}/spin_based_neural_network")
    endif()
endif()

file(GLOB MOONLAB_WORKTREE_BUILD_DIRS LIST_DIRECTORIES true "${MOONLAB_ROOT}/.worktrees/*/build")

find_library(TENSORCORE_LIB
    NAMES tensorcore
    HINTS "${TENSORCORE_ROOT}/build" "${TENSORCORE_ROOT}/lib"
)
find_library(QUANTUMSIM_LIB
    NAMES quantumsim
    HINTS "${MOONLAB_ROOT}/build-tensorcore" "${MOONLAB_ROOT}/build" "${MOONLAB_ROOT}/lib" ${MOONLAB_WORKTREE_BUILD_DIRS}
)
find_library(LIBIRREP_LIB
    NAMES libirrep irrep
    HINTS
        "${LIBIRREP_ROOT}/release/1.4.0/lib/macos-arm64"
        "${LIBIRREP_ROOT}/release/1.4.0/lib/linux-x86_64"
        "${LIBIRREP_ROOT}/release/1.4.0/lib/linux-aarch64"
        "${LIBIRREP_ROOT}/build"
        "${LIBIRREP_ROOT}/lib"
)

set(ULG_HAS_SBNN FALSE)
if(EXISTS "${SBNN_ROOT}/src/neural_operator/fft.c" AND
   EXISTS "${SBNN_ROOT}/src/neural_operator/neural_operator.c")
    set(ULG_HAS_SBNN TRUE)
endif()

set(ULG_FULL_STACK FALSE)
if(NOT ULG_STANDALONE_GPU_ONLY AND TENSORCORE_LIB AND QUANTUMSIM_LIB AND LIBIRREP_LIB AND ULG_HAS_SBNN)
    set(ULG_FULL_STACK TRUE)
elseif(ULG_REQUIRE_FULL_STACK)
    message(FATAL_ERROR
        "Full-stack sibling libraries required (TENSORCORE_LIB=${TENSORCORE_LIB}, "
        "QUANTUMSIM_LIB=${QUANTUMSIM_LIB}, LIBIRREP_LIB=${LIBIRREP_LIB}, SBNN=${ULG_HAS_SBNN})")
else()
    message(STATUS
        "ULG standalone mode: building tri-GPU dispatch library (CUDA + Vulkan 1.3 + Metal/macOS) "
        "without sibling TensorCore/MoonLab/libirrep/SbNN repos")
endif()

set(ULG_GPU_SOURCES
    "${ULG_SDK_DIR}/ulg_world_gpu_dispatch.c"
    "${ULG_SDK_DIR}/ulg_world_cuda.c"
    "${ULG_SDK_DIR}/ulg_world_vulkan.c"
    "${ULG_SDK_DIR}/ulg_world_multiphysics_gpu.c"
)

set(ULG_CORE_SOURCES ${ULG_GPU_SOURCES})
if(ULG_FULL_STACK)
    list(APPEND ULG_CORE_SOURCES
        "${ULG_SDK_DIR}/ulg_world_core.c"
        "${ULG_SDK_DIR}/ulg_world_protobuf.c"
        "${ULG_BRIDGES_DIR}/ulg_quantum_materials_bridge.c"
        "${SBNN_ROOT}/src/neural_operator/fft.c"
        "${SBNN_ROOT}/src/neural_operator/neural_operator.c"
    )
endif()

if(APPLE)
    list(APPEND ULG_CORE_SOURCES
        "${ULG_SDK_DIR}/ulg_world_metal.m"
        "${ULG_SDK_DIR}/ulg_world_multiphysics_metal.m"
    )
endif()

add_library(ulg_core SHARED ${ULG_CORE_SOURCES})
add_library(ulg::core ALIAS ulg_core)

set_target_properties(ulg_core PROPERTIES
    OUTPUT_NAME "ulg_core"
    EXPORT_NAME "core"
    VERSION "${PROJECT_VERSION}"
    SOVERSION 2
    C_STANDARD 11
    C_STANDARD_REQUIRED ON
    C_EXTENSIONS OFF
    POSITION_INDEPENDENT_CODE ON
    MACOSX_RPATH ON
)

target_include_directories(ulg_core
    PUBLIC
        $<BUILD_INTERFACE:${ULG_SDK_DIR}>
        $<BUILD_INTERFACE:${ULG_BRIDGES_DIR}>
        $<INSTALL_INTERFACE:${CMAKE_INSTALL_INCLUDEDIR}>
        $<INSTALL_INTERFACE:${CMAKE_INSTALL_INCLUDEDIR}/ulg>
)

if(UNIX AND NOT APPLE)
    target_compile_definitions(ulg_core PRIVATE _POSIX_C_SOURCE=200809L)
endif()

# Strict warning flags on all ULG-owned sources
set_source_files_properties(
    "${ULG_SDK_DIR}/ulg_world_gpu_dispatch.c"
    "${ULG_SDK_DIR}/ulg_world_cuda.c"
    "${ULG_SDK_DIR}/ulg_world_vulkan.c"
    "${ULG_SDK_DIR}/ulg_world_multiphysics_gpu.c"
    PROPERTIES COMPILE_OPTIONS "-O2;-Wall;-Wextra;-Werror"
)

if(ULG_FULL_STACK)
    target_include_directories(ulg_core
        PRIVATE
            "${TENSORCORE_ROOT}/include"
            "${MOONLAB_ROOT}/src"
            "${LIBIRREP_ROOT}/include"
            "${SBNN_ROOT}/include"
    )
    set_source_files_properties(
        "${ULG_SDK_DIR}/ulg_world_core.c"
        "${ULG_SDK_DIR}/ulg_world_protobuf.c"
        "${ULG_BRIDGES_DIR}/ulg_quantum_materials_bridge.c"
        PROPERTIES COMPILE_OPTIONS "-O2;-Wall;-Wextra;-Werror"
    )
    set_source_files_properties(
        "${SBNN_ROOT}/src/neural_operator/fft.c"
        "${SBNN_ROOT}/src/neural_operator/neural_operator.c"
        PROPERTIES COMPILE_OPTIONS "-O2;-Wall;-Wextra"
    )
endif()

if(APPLE)
    set_source_files_properties(
        "${ULG_SDK_DIR}/ulg_world_metal.m"
        "${ULG_SDK_DIR}/ulg_world_multiphysics_metal.m"
        PROPERTIES COMPILE_OPTIONS "-fobjc-arc;-O2;-Wall;-Wextra;-Werror"
    )
    find_library(METAL_FRAMEWORK Metal REQUIRED)
    find_library(FOUNDATION_FRAMEWORK Foundation REQUIRED)
    target_link_libraries(ulg_core PRIVATE "${METAL_FRAMEWORK}" "${FOUNDATION_FRAMEWORK}")
endif()

find_package(Threads REQUIRED)
target_link_libraries(ulg_core PRIVATE Threads::Threads m)

if(UNIX AND NOT APPLE)
    target_link_libraries(ulg_core PRIVATE dl)
endif()

if(ULG_FULL_STACK)
    target_link_libraries(ulg_core
        PRIVATE
            "${QUANTUMSIM_LIB}"
            "${TENSORCORE_LIB}"
            "${LIBIRREP_LIB}"
    )

    get_filename_component(TENSORCORE_LIB_DIR "${TENSORCORE_LIB}" DIRECTORY)
    get_filename_component(QUANTUMSIM_LIB_DIR "${QUANTUMSIM_LIB}" DIRECTORY)
    get_filename_component(LIBIRREP_LIB_DIR "${LIBIRREP_LIB}" DIRECTORY)

    if(APPLE)
        set(ULG_INSTALL_RPATH "@loader_path;${TENSORCORE_LIB_DIR};${QUANTUMSIM_LIB_DIR};${LIBIRREP_LIB_DIR}")
    else()
        set(ULG_INSTALL_RPATH "$ORIGIN;${TENSORCORE_LIB_DIR};${QUANTUMSIM_LIB_DIR};${LIBIRREP_LIB_DIR}")
    endif()

    set_target_properties(ulg_core PROPERTIES
        BUILD_RPATH "${TENSORCORE_LIB_DIR};${QUANTUMSIM_LIB_DIR};${LIBIRREP_LIB_DIR}"
        INSTALL_RPATH "${ULG_INSTALL_RPATH}"
    )

    if(ULG_BUILD_TESTS)
        add_executable(test_ulg_world_c "${ULG_SDK_DIR}/test_ulg_world_c.c")
        set_target_properties(test_ulg_world_c PROPERTIES
            C_STANDARD 11
            C_STANDARD_REQUIRED ON
            C_EXTENSIONS OFF
            BUILD_RPATH "${CMAKE_CURRENT_BINARY_DIR};${TENSORCORE_LIB_DIR};${QUANTUMSIM_LIB_DIR};${LIBIRREP_LIB_DIR}"
        )
        target_compile_options(test_ulg_world_c PRIVATE -O2 -Wall -Wextra -Werror)
        target_include_directories(test_ulg_world_c PRIVATE "${TENSORCORE_ROOT}/include")
        target_link_libraries(test_ulg_world_c PRIVATE ulg::core "${TENSORCORE_LIB}" m)
    endif()
else()
    target_compile_definitions(ulg_core PUBLIC ULG_STANDALONE_GPU_ONLY=1)
    if(APPLE)
        set_target_properties(ulg_core PROPERTIES INSTALL_RPATH "@loader_path")
    else()
        set_target_properties(ulg_core PROPERTIES INSTALL_RPATH "$ORIGIN")
    endif()
endif()

# ---- Install & CMake Package Config (`find_package(ulg REQUIRED)`) ----

install(TARGETS ulg_core
    EXPORT ulgTargets
    LIBRARY DESTINATION "${CMAKE_INSTALL_LIBDIR}"
    ARCHIVE DESTINATION "${CMAKE_INSTALL_LIBDIR}"
    RUNTIME DESTINATION "${CMAKE_INSTALL_BINDIR}"
)

if(ULG_FULL_STACK)
    install(FILES
        "${ULG_SDK_DIR}/ulg_world_abi.h"
        "${ULG_SDK_DIR}/ulg_world_gpu_backend.h"
        "${ULG_SDK_DIR}/ulg_world_multiphysics_gpu.h"
        "${ULG_SDK_DIR}/ulg_world_protobuf.h"
        "${ULG_BRIDGES_DIR}/ulg_material_abi.h"
        DESTINATION "${CMAKE_INSTALL_INCLUDEDIR}/ulg"
    )
else()
    # Generate a self-contained standalone GPU backend header that does not
    # require or expose full-stack ulg_world_abi.h / ulg_world_protobuf.h symbols.
    file(READ "${ULG_SDK_DIR}/ulg_world_gpu_backend.h" _ULG_GPU_HDR_SRC)
    set(_ULG_STANDALONE_PREAMBLE [=[
#include "ulg_material_abi.h"

#include <stddef.h>
#include <stdint.h>

#ifdef __cplusplus
extern "C" {
#endif

#ifndef ULG_WORLD_ABI_VERSION
#define ULG_WORLD_ABI_VERSION 0x00020000u
#endif
#ifndef ULG_MAX_MATERIALS
#define ULG_MAX_MATERIALS 16u
#endif

#ifndef ULG_STATUS_T_DEFINED
#define ULG_STATUS_T_DEFINED 1
typedef enum ulg_status_t {
    ULG_OK                     = 0,
    ULG_ERR_INVALID_ARG        = -1,
    ULG_ERR_ABI_MISMATCH       = -2,
    ULG_ERR_OOM                = -3,
    ULG_ERR_CAPACITY           = -4,
    ULG_ERR_ENVELOPE_EXIT      = -5,
    ULG_ERR_CONSERVATION_DRIFT = -6,
    ULG_ERR_IO                 = -7,
    ULG_ERR_UNAVAILABLE        = -8
} ulg_status_t;
#endif

typedef enum ulg_gpu_backend_kind_t {
    ULG_BACKEND_CPU_F64    = 0,
    ULG_BACKEND_METAL_GPU  = 1,
    ULG_BACKEND_CUDA_GPU   = 2,
    ULG_BACKEND_VULKAN_GPU = 3
} ulg_gpu_backend_kind_t;

typedef struct ulg_gpu_telemetry_t {
    uint32_t backend_kind;
    uint32_t zero_copy_unified_memory;
    uint32_t active_particles;
    uint32_t substeps_executed;
    uint64_t gpu_time_ns;
    uint64_t host_time_ns;
    uint64_t flops_executed;
    uint64_t bytes_moved;
    double   achieved_gflops;
    double   achieved_gbps;
    char     device_name[128];
} ulg_gpu_telemetry_t;

const char* ulg_gpu_backend_name(ulg_gpu_backend_kind_t backend);
int         ulg_gpu_backend_available(
    ulg_gpu_backend_kind_t backend,
    char* device_name_buf,
    size_t cap
);

#ifdef __cplusplus
}
#endif]=])
    string(REPLACE "#include \"ulg_world_abi.h\"" "${_ULG_STANDALONE_PREAMBLE}" _ULG_GPU_HDR_STANDALONE "${_ULG_GPU_HDR_SRC}")
    set(_ULG_STANDALONE_GPU_HDR "${CMAKE_CURRENT_BINARY_DIR}/standalone_include/ulg_world_gpu_backend.h")
    file(WRITE "${_ULG_STANDALONE_GPU_HDR}" "${_ULG_GPU_HDR_STANDALONE}")

    install(FILES
        "${_ULG_STANDALONE_GPU_HDR}"
        "${ULG_SDK_DIR}/ulg_world_multiphysics_gpu.h"
        "${ULG_BRIDGES_DIR}/ulg_material_abi.h"
        DESTINATION "${CMAKE_INSTALL_INCLUDEDIR}/ulg"
    )
endif()

configure_package_config_file(
    "${ULG_SDK_DIR}/ulgConfig.cmake.in"
    "${CMAKE_CURRENT_BINARY_DIR}/ulgConfig.cmake"
    INSTALL_DESTINATION "${CMAKE_INSTALL_LIBDIR}/cmake/ulg"
)

write_basic_package_version_file(
    "${CMAKE_CURRENT_BINARY_DIR}/ulgConfigVersion.cmake"
    VERSION "${PROJECT_VERSION}"
    COMPATIBILITY SameMajorVersion
)

export(EXPORT ulgTargets
    FILE "${CMAKE_CURRENT_BINARY_DIR}/ulgTargets.cmake"
    NAMESPACE ulg::
)

install(EXPORT ulgTargets
    FILE ulgTargets.cmake
    NAMESPACE ulg::
    DESTINATION "${CMAKE_INSTALL_LIBDIR}/cmake/ulg"
)

install(FILES
    "${CMAKE_CURRENT_BINARY_DIR}/ulgConfig.cmake"
    "${CMAKE_CURRENT_BINARY_DIR}/ulgConfigVersion.cmake"
    DESTINATION "${CMAKE_INSTALL_LIBDIR}/cmake/ulg"
)

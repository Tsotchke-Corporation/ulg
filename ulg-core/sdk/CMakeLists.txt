cmake_minimum_required(VERSION 3.20)

project(ulg_core VERSION 2.0.0 LANGUAGES C)

if(APPLE)
    enable_language(OBJC)
endif()

include(GNUInstallDirs)
include(CMakePackageConfigHelpers)

option(ULG_BUILD_TESTS "Build libulg_core C11 verification test executable" ON)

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
    HINTS "${LIBIRREP_ROOT}/release/1.4.0/lib/macos-arm64" "${LIBIRREP_ROOT}/release/1.4.0/lib/linux-x86_64" "${LIBIRREP_ROOT}/build" "${LIBIRREP_ROOT}/lib"
)

if(NOT TENSORCORE_LIB)
    message(FATAL_ERROR "libtensorcore not found under TENSORCORE_ROOT=${TENSORCORE_ROOT}")
endif()
if(NOT QUANTUMSIM_LIB)
    message(FATAL_ERROR "libquantumsim not found under MOONLAB_ROOT=${MOONLAB_ROOT}")
endif()
if(NOT LIBIRREP_LIB)
    message(FATAL_ERROR "liblibirrep not found under LIBIRREP_ROOT=${LIBIRREP_ROOT}")
endif()

set(ULG_CORE_SOURCES
    "${ULG_SDK_DIR}/ulg_world_core.c"
    "${ULG_SDK_DIR}/ulg_world_protobuf.c"
    "${ULG_SDK_DIR}/ulg_world_gpu_dispatch.c"
    "${ULG_BRIDGES_DIR}/ulg_quantum_materials_bridge.c"
    "${SBNN_ROOT}/src/neural_operator/fft.c"
    "${SBNN_ROOT}/src/neural_operator/neural_operator.c"
)

if(APPLE)
    list(APPEND ULG_CORE_SOURCES "${ULG_SDK_DIR}/ulg_world_metal.m")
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
    PRIVATE
        "${TENSORCORE_ROOT}/include"
        "${MOONLAB_ROOT}/src"
        "${LIBIRREP_ROOT}/include"
        "${SBNN_ROOT}/include"
)

# Strict warning flags on ULG-owned sources; keep SbNN C sources at -Wall -Wextra
set_source_files_properties(
    "${ULG_SDK_DIR}/ulg_world_core.c"
    "${ULG_SDK_DIR}/ulg_world_protobuf.c"
    "${ULG_SDK_DIR}/ulg_world_gpu_dispatch.c"
    "${ULG_BRIDGES_DIR}/ulg_quantum_materials_bridge.c"
    PROPERTIES COMPILE_OPTIONS "-O2;-Wall;-Wextra;-Werror"
)

set_source_files_properties(
    "${SBNN_ROOT}/src/neural_operator/fft.c"
    "${SBNN_ROOT}/src/neural_operator/neural_operator.c"
    PROPERTIES COMPILE_OPTIONS "-O2;-Wall;-Wextra"
)

if(APPLE)
    set_source_files_properties(
        "${ULG_SDK_DIR}/ulg_world_metal.m"
        PROPERTIES COMPILE_OPTIONS "-fobjc-arc;-O2;-Wall;-Wextra;-Werror"
    )
    find_library(METAL_FRAMEWORK Metal REQUIRED)
    find_library(FOUNDATION_FRAMEWORK Foundation REQUIRED)
    target_link_libraries(ulg_core PRIVATE "${METAL_FRAMEWORK}" "${FOUNDATION_FRAMEWORK}")
endif()

find_package(Threads REQUIRED)
target_link_libraries(ulg_core
    PRIVATE
        "${QUANTUMSIM_LIB}"
        "${TENSORCORE_LIB}"
        "${LIBIRREP_LIB}"
        Threads::Threads
        m
)

if(UNIX AND NOT APPLE)
    target_link_libraries(ulg_core PRIVATE dl)
endif()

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

# ---- Install & CMake Package Config (`find_package(ulg REQUIRED)`) ----

install(TARGETS ulg_core
    EXPORT ulgTargets
    LIBRARY DESTINATION "${CMAKE_INSTALL_LIBDIR}"
    ARCHIVE DESTINATION "${CMAKE_INSTALL_LIBDIR}"
    RUNTIME DESTINATION "${CMAKE_INSTALL_BINDIR}"
)

install(FILES
    "${ULG_SDK_DIR}/ulg_world_abi.h"
    "${ULG_SDK_DIR}/ulg_world_gpu_backend.h"
    "${ULG_SDK_DIR}/ulg_world_protobuf.h"
    "${ULG_BRIDGES_DIR}/ulg_material_abi.h"
    DESTINATION "${CMAKE_INSTALL_INCLUDEDIR}/ulg"
)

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

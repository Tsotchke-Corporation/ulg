/**
 * @file ulg_world_abi.h
 * @brief Unified C11 World-Model ABI for `libulg_core`.
 *
 * Exposes deterministic f64 MLS-MPM / Stefan quench continuum stepping,
 * live MoonLab quantum-to-continuum material closure binding,
 * live SbNN conservation-gated FNO surrogate acceleration,
 * O(1) Copy-on-Write (CoW) world fork & restore,
 * quadratic B-spline spatial field queries,
 * exact reverse-mode Eshkol symbolic-AD adjoint sensitivities,
 * deterministic SHA-256 verified binary checkpoints,
 * live TensorCore FIPS 180-4 SHA-256 JSON receipts,
 * zero-copy DLPack v0.8/v1.0 tensor export, and flat Eshkol FFI entrypoints.
 */

#ifndef ULG_CORE_SDK_ULG_WORLD_ABI_H
#define ULG_CORE_SDK_ULG_WORLD_ABI_H

#if defined(__has_include)
#if __has_include("../bridges/ulg_material_abi.h")
#include "../bridges/ulg_material_abi.h"
#elif __has_include("ulg_material_abi.h")
#include "ulg_material_abi.h"
#else
#include "../bridges/ulg_material_abi.h"
#endif
#else
#include "../bridges/ulg_material_abi.h"
#endif

#include <stddef.h>
#include <stdint.h>

#ifdef __cplusplus
extern "C" {
#endif

/** Semantic ABI version encoded as 0xMMMMmmmm (v2.0 = 0x00020000). */
#define ULG_WORLD_ABI_VERSION 0x00020000u

/** Eshkol ABI-v2 cache tag matching inc/eshkol/abi_fingerprint.h (v2: h=32, s=6, a=16). */
#define ULG_ESHKOL_ABI_V2_CACHE_TAG "abi2h32s6a16"
#define ULG_WORLD_ABI_FINGERPRINT   "ulg-world-v2:" ULG_ESHKOL_ABI_V2_CACHE_TAG

/** Maximum number of material rows resident in a world table. */
#define ULG_MAX_MATERIALS 16u

/** Fail-closed status codes returned across the C11 ABI. */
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

/** Compute execution backend selector for `ulg_world_step_gpu*`. */
typedef enum ulg_gpu_backend_kind_t {
    ULG_BACKEND_CPU_F64    = 0,
    ULG_BACKEND_METAL_GPU  = 1,
    ULG_BACKEND_CUDA_GPU   = 2,
    ULG_BACKEND_VULKAN_GPU = 3
} ulg_gpu_backend_kind_t;

/** Hardware GPU timestamp & roofline telemetry snapshot. */
typedef struct ulg_gpu_telemetry_t {
    uint32_t backend_kind;             /**< ulg_gpu_backend_kind_t actually executed */
    uint32_t zero_copy_unified_memory; /**< 1 if MTLStorageModeShared / unified zero-copy */
    uint32_t active_particles;         /**< Number of active particles stepped */
    uint32_t substeps_executed;        /**< Number of substeps executed in call */
    uint64_t gpu_time_ns;              /**< GPU execution time (GPUStart/GPUEnd or fallback) */
    uint64_t host_time_ns;             /**< Monotonic host dispatch + sync time (ns) */
    uint64_t flops_executed;           /**< Exact analytical FLOPs across all kernels */
    uint64_t bytes_moved;              /**< Total memory traffic (bytes read + written) */
    double   achieved_gflops;          /**< Achieved throughput (GFLOP/s) */
    double   achieved_gbps;            /**< Achieved bandwidth (GB/s) */
    char     device_name[128];         /**< Hardware GPU or CPU identifier */
} ulg_gpu_telemetry_t;

/** Opaque world handle. */
typedef struct ulg_world_t ulg_world_t;

/** World creation configuration with strict ABI version + struct_size guard. */
typedef struct ulg_world_config_t {
    uint32_t abi_version;               /**< Must equal ULG_WORLD_ABI_VERSION */
    uint32_t struct_size;               /**< Must equal sizeof(ulg_world_config_t) */
    uint32_t max_particles;             /**< Maximum particle capacity (>= 1) */
    uint32_t grid_nx;                   /**< MPM background grid X cells (>= 6) */
    uint32_t grid_ny;                   /**< MPM background grid Y cells (>= 6) */
    uint32_t grid_nz;                   /**< MPM background grid Z cells (>= 6) */
    double   domain_size;               /**< Cubic domain edge length L (m, > 0) */
    double   gravity[3];                /**< Uniform body acceleration (m/s^2) */
    double   temp_ref_k;                /**< Stress-free reference temperature (K) */
    double   temp_min_k;                /**< Valid lower temperature envelope (K) */
    double   temp_max_k;                /**< Valid upper temperature envelope (K) */
    double   j_min;                     /**< Valid lower deformation determinant J */
    double   j_max;                     /**< Valid upper deformation determinant J */
    double   conservation_tol;          /**< Max allowed relative conservation residual */
    uint32_t enable_moonlab_materials;  /**< 1 = live MoonLab closure for material 0 */
    uint32_t enable_sbnn_surrogate;     /**< 1 = live SbNN FNO surrogate with gate */
    uint32_t strict_conservation_fail;  /**< 1 = fail closed ULG_ERR_CONSERVATION_DRIFT */
    uint32_t fno_bins;                  /**< 1D FNO projection bins (power of 2 >= 8) */
    uint32_t fno_modes;                 /**< Retained Fourier modes (1..fno_bins/2) */
    uint32_t reserved0;                 /**< Reserved padding, must be 0 */
    double   surrogate_weight_scale;    /**< FNO spectral gain multiplier (default 1.0) */
    double   moonlab_hubbard_u_ev;      /**< Hubbard U (eV) for live MoonLab DMFT */
    double   moonlab_hopping_t_ev;      /**< Hopping t (eV) for live MoonLab DMFT */
    double   moonlab_beta_inv_ev;       /**< Inverse temp beta (eV^-1) */
    double   moonlab_qwz_mass_m;        /**< QWZ mass parameter m */
    double   moonlab_pairing_delta_ev;  /**< Flat-band pairing Delta (eV) */
    uint32_t moonlab_bz_nk;             /**< Brillouin-zone mesh Nk (>= 8) */
    uint32_t moonlab_z2_nk;             /**< Kane-Mele Z2 mesh (even >= 8, or 0 skip) */
} ulg_world_config_t;

/**
 * Read-only Structure-of-Arrays host particle view.
 *
 * When returned by `ulg_world_get_particles`, pointers reference the world's
 * Copy-on-Write (CoW) state buffer directly without copying and MUST NOT be
 * mutated. All state mutations must go through `ulg_world_set_particles`,
 * `ulg_world_apply_control`, or `ulg_world_step`.
 */
typedef struct ulg_particle_soa_view_t {
    uint32_t        count;
    uint32_t        capacity;
    const double*   pos_x;
    const double*   pos_y;
    const double*   pos_z;
    const double*   vel_x;
    const double*   vel_y;
    const double*   vel_z;
    const double*   mass;
    const double*   enthalpy;
    const double*   temperature;
    const double*   J;
    const uint32_t* material_id;
} ulg_particle_soa_view_t;

/** Quadratic B-spline interpolated continuum field sample at (x, y, z). */
typedef struct ulg_field_sample_t {
    double density;         /**< Mass density (kg/m^3) */
    double vel_x;           /**< Velocity X (m/s) */
    double vel_y;           /**< Velocity Y (m/s) */
    double vel_z;           /**< Velocity Z (m/s) */
    double pressure;        /**< Isotropic Kirchhoff pressure (Pa) */
    double temperature;     /**< Temperature (K) */
    double enthalpy;        /**< Specific enthalpy (J/kg) */
    double melt_fraction;   /**< Stefan melt fraction in [0, 1] */
    double weight_sum;      /**< Sum of quadratic B-spline kernel weights */
} ulg_field_sample_t;

/** Exact reverse-mode adjoint sensitivities for one continuum step. */
typedef struct ulg_adjoint_grad_t {
    double  dL_dk_vol;      /**< Sensitivity to material 0 bulk modulus K (1/Pa) */
    double  dL_dmu_shear;   /**< Sensitivity to material 0 shear modulus G (1/Pa) */
    double  dL_dk_thermal;  /**< Sensitivity to material 0 thermal cond k_th */
    double  dL_dpos_0[3];   /**< Sensitivity to particle 0 initial position (x,y,z) */
    double  dL_dJ_0;        /**< Sensitivity to particle 0 initial J */
    double  dP_dJ_0;        /**< Exact symbolic dP/dJ = k_vol * (2*J_0 - 1) */
    double* dL_dpos_all;    /**< Optional caller buffer [3 * count], may be NULL */
    double* dL_dvel_all;    /**< Optional caller buffer [3 * count], may be NULL */
    double* dL_dJ_all;      /**< Optional caller buffer [count], may be NULL */
} ulg_adjoint_grad_t;

/** Structured telemetry snapshot matching the JSON receipt fields. */
typedef struct ulg_world_stats_t {
    uint64_t step;
    double   sim_time_s;
    uint32_t particle_count;
    uint32_t rlvr_pass;
    double   total_mass_kg;
    double   total_energy_j;
    double   momentum_xyz[3];
    double   conservation_drift_rel;
    uint64_t surrogate_calls;
    uint64_t surrogate_fallbacks;
    uint32_t moonlab_active;
    int32_t  moonlab_qwz_chern;
    double   moonlab_dmft_z;
    double   moonlab_superfluid_weight_ev;
    char     state_sha256[65];
} ulg_world_stats_t;

/* ---- Standard DLPack v0.8/v1.0 Zero-Copy C Structs ---- */

typedef struct ulg_dl_device_t {
    int32_t device_type;  /**< 1 = kDLCPU */
    int32_t device_id;    /**< 0 */
} ulg_dl_device_t;

typedef struct ulg_dl_dtype_t {
    uint8_t  code;        /**< 0=kDLInt, 1=kDLUInt, 2=kDLFloat */
    uint8_t  bits;        /**< 64 for f64, 32 for u32 */
    uint16_t lanes;       /**< 1 */
} ulg_dl_dtype_t;

typedef struct ulg_dl_tensor_t {
    void*           data;
    ulg_dl_device_t device;
    int32_t         ndim;
    ulg_dl_dtype_t  dtype;
    int64_t*        shape;
    int64_t*        strides;
    uint64_t        byte_offset;
} ulg_dl_tensor_t;

typedef struct ulg_dl_managed_tensor_t {
    ulg_dl_tensor_t dl_tensor;
    void*           manager_ctx;
    void (*deleter)(struct ulg_dl_managed_tensor_t* self);
} ulg_dl_managed_tensor_t;

/* ---- Core World ABI ---- */

uint32_t    ulg_world_abi_version(void);
const char* ulg_world_abi_fingerprint(void);
int         ulg_world_abi_fingerprint_compatible(const char* eshkol_abi_cache_tag);
const char* ulg_status_string(ulg_status_t st);
void        ulg_world_config_init(ulg_world_config_t* cfg);

ulg_status_t ulg_world_create(const ulg_world_config_t* cfg, ulg_world_t** out_world);
void         ulg_world_destroy(ulg_world_t* w);

ulg_status_t ulg_world_set_particles(ulg_world_t* w, const ulg_particle_soa_view_t* view);
ulg_status_t ulg_world_get_particles(const ulg_world_t* w, ulg_particle_soa_view_t* out_view);

ulg_status_t ulg_world_step(ulg_world_t* w, double dt, uint32_t substeps);

/* ---- Native GPU Execution & Roofline Telemetry ---- */

const char*  ulg_gpu_backend_name(ulg_gpu_backend_kind_t backend);
int          ulg_gpu_backend_available(
    ulg_gpu_backend_kind_t backend,
    char* device_name_buf,
    size_t cap
);
ulg_status_t ulg_world_step_gpu(
    ulg_world_t* w,
    uint32_t substeps,
    double dt,
    ulg_gpu_telemetry_t* out_telem
);
ulg_status_t ulg_world_step_gpu_backend(
    ulg_world_t* w,
    ulg_gpu_backend_kind_t backend,
    uint32_t substeps,
    double dt,
    ulg_gpu_telemetry_t* out_telem
);

ulg_status_t ulg_world_fork(const ulg_world_t* src, ulg_world_t** out_fork);
int          ulg_world_is_cow_shared(const ulg_world_t* w);
ulg_status_t ulg_world_restore(ulg_world_t* dst, const ulg_world_t* snapshot);

ulg_status_t ulg_world_query_field(
    const ulg_world_t* w,
    double x,
    double y,
    double z,
    ulg_field_sample_t* out
);

ulg_status_t ulg_world_adjoint_step(
    const ulg_world_t* w,
    const double* dL_dpos,
    const double* dL_dvel,
    double dt,
    ulg_adjoint_grad_t* out_grad
);

ulg_status_t ulg_world_checkpoint_save(const ulg_world_t* w, const char* path);
ulg_status_t ulg_world_checkpoint_load(const char* path, ulg_world_t** out_world);

/* Protobuf wire-format (`ulg.world.v2.UlgWorldCheckpointV2`) checkpoints */
ulg_status_t ulg_world_checkpoint_save_proto(const ulg_world_t* w, const char* path);
ulg_status_t ulg_world_checkpoint_load_proto(const char* path, ulg_world_t** out_world);

ulg_status_t ulg_world_receipt_json(const ulg_world_t* w, char* buf, size_t cap);
ulg_status_t ulg_world_get_stats(const ulg_world_t* w, ulg_world_stats_t* out_stats);

/* ---- Material, MoonLab, Control & Surrogate Helpers ---- */

ulg_status_t ulg_world_get_material_row(
    const ulg_world_t* w,
    uint32_t mat_id,
    UlgUnifiedMatRow* out_row
);

ulg_status_t ulg_world_set_material_params(
    ulg_world_t* w,
    uint32_t mat_id,
    double k_vol,
    double mu_shear,
    double k_thermal
);

ulg_status_t ulg_world_bind_moonlab_material(
    ulg_world_t* w,
    uint32_t mat_id,
    const UlgQuantumMaterialSpec* spec,
    UlgQuantumMaterialClosure* out_closure
);

ulg_status_t ulg_world_set_surrogate_scale(ulg_world_t* w, double weight_scale);

ulg_status_t ulg_world_apply_control(
    ulg_world_t* w,
    double dvx,
    double dvy,
    double dvz,
    double d_enthalpy
);

/* ---- Zero-Copy DLPack Export (CoW-Pinned State Buffer) ---- */

ulg_status_t ulg_world_dlpack_export(
    const ulg_world_t* w,
    const char* field_name,
    ulg_dl_managed_tensor_t** out_tensor
);

void ulg_world_dlpack_free(ulg_dl_managed_tensor_t* tensor);

/* ---- Flat C ABI Helpers for Eshkol Native FFI (`ulg_core.esk`) ---- */

void*   ulg_eshkol_world_create_default(int32_t n_particles, int32_t enable_moonlab, int32_t enable_sbnn);
void    ulg_eshkol_world_destroy(void* w);
int32_t ulg_eshkol_world_step(void* w, double dt, int32_t substeps);
void*   ulg_eshkol_world_fork(void* src);
int32_t ulg_eshkol_world_is_cow_shared(void* w);
int32_t ulg_eshkol_world_restore(void* dst, void* snap);
int64_t ulg_eshkol_world_step_count(void* w);
int32_t ulg_eshkol_world_rlvr_pass(void* w);
double  ulg_eshkol_world_total_mass(void* w);
double  ulg_eshkol_world_total_energy(void* w);
double  ulg_eshkol_world_conservation_drift(void* w);
double  ulg_eshkol_world_moonlab_z(void* w);
int32_t ulg_eshkol_world_moonlab_chern(void* w);
double  ulg_eshkol_world_query_temp(void* w, double x, double y, double z);
double  ulg_eshkol_world_query_density(void* w, double x, double y, double z);
int32_t ulg_eshkol_world_sha256_matches(void* w1, void* w2);
int32_t ulg_eshkol_world_checkpoint_roundtrip_ok(void* w, const char* path);

#ifdef __cplusplus
}
#endif

/* ---- Additive v2.1 Multiphysics & Reverse-Mode Adjoint C11 ABI ---- */
#include "ulg_world_multiphysics_gpu.h"

#endif /* ULG_CORE_SDK_ULG_WORLD_ABI_H */

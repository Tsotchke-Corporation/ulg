/**
 * @file ulg_quantum_materials_bridge.h
 * @brief Real compiled C11 bridge linking MoonLab v1.4.0 (`libquantumsim`),
 *        TensorCore 0.2.0 (`libtensorcore`), and `libirrep` v1.4.0 into ULG.
 *
 * Provides:
 *   1. `ulg_qm_derive_correlated_material`: live DMFT Hubbard + Peotta-Torma
 *      flat-band superfluid weight + QWZ Chern / Kane-Mele Z2 topology ->
 *      exact 128-byte `UlgUnifiedMatRow` + symmetry-enforced 6x6 stiffness +
 *      valid Eshkol `.esk` constitutive-law override string.
 *   2. `ulg_qm_symmetry_project_stress`: live `libirrep` SO(3) Clebsch-Gordan
 *      tensor-product decomposition (`1x1o x 1x1o -> 1x0e + 1x2e`), crystal
 *      point-group Reynolds projection, and TensorCore `tc_so3_exp`/`tc_su2_exp`
 *      frame-indifference verification.
 *   3. `ulg_qm_runtime_capabilities`: honest runtime introspection of MoonLab,
 *      TensorCore, and `libirrep` versions, devices, and backend bitmasks.
 */

#ifndef ULG_CORE_BRIDGES_ULG_QUANTUM_MATERIALS_BRIDGE_H
#define ULG_CORE_BRIDGES_ULG_QUANTUM_MATERIALS_BRIDGE_H

#include "ulg_material_abi.h"

#include <stdbool.h>
#include <stddef.h>
#include <stdint.h>

#ifdef __cplusplus
extern "C" {
#endif

typedef enum UlgBridgeStatus {
    ULG_BRIDGE_OK                  = 0,
    ULG_BRIDGE_ERR_INVALID_ARG     = -1,
    ULG_BRIDGE_ERR_MOONLAB_FAILED  = -2,
    ULG_BRIDGE_ERR_TENSORCORE      = -3,
    ULG_BRIDGE_ERR_LIBIRREP        = -4,
    ULG_BRIDGE_ERR_NON_FINITE      = -5,
    ULG_BRIDGE_ERR_TOPO_BOUND      = -6,
    ULG_BRIDGE_ERR_SYMMETRY_FAILED = -7,
    ULG_BRIDGE_ERR_BUF_OVERFLOW    = -8
} UlgBridgeStatus;

/** Live symmetry-projection and frame-indifference verification output. */
typedef struct UlgSymmetryProjectionResult {
    double stress_projected_3x3[9]; /**< Symmetric & crystal-projected stress (Pa) */
    double stress_rotated_3x3[9];   /**< Frame-rotated R * sigma_proj * R^T (Pa) */
    double rot_tc_3x3[9];           /**< SO(3) rotation from TensorCore tc_so3_exp */
    double rot_su2_to_so3_3x3[9];   /**< SO(3) rotation via tc_su2_exp + tc_su2_to_so3 */
    double rot_irrep_3x3[9];        /**< SO(3) rotation from libirrep irrep_rot_exp */
    double irrep_iso_scalar_l0;     /**< l=0e isotropic invariant from irrep_tp_apply */
    double irrep_dev_l2[5];         /**< l=2e traceless symmetric irrep from irrep_tp_apply */
    double so3_ortho_err;           /**< ||R_tc^T R_tc - I||_F */
    double so3_det;                 /**< det(R_tc) */
    double tc_vs_irrep_rot_err;     /**< ||R_tc - R_irrep||_F */
    double su2_double_cover_err;    /**< ||R_tc - R_su2_to_so3||_F */
    double equivariance_l0_err;     /**< |l0(R*sigma*R^T) - l0(sigma)| / max(|l0|, 1) */
    double equivariance_l2_err;     /**< ||l2(R*sigma*R^T) - D2(R)*l2(sigma)|| / max(||l2||, 1) */
    double antisym_removed_norm;    /**< ||0.5*(sigma - sigma^T)||_F removed */
    double pg_invariance_err;       /**< max_{g in G} ||R_g sigma_proj R_g^T - sigma_proj||_F */
    int    irrep_tp_num_paths;      /**< Active CG paths from irrep_tp_num_paths */
    int    pg_order;                /**< Crystal point-group order |G| (1 for SO(3)) */
    bool   irrep_rot_valid;         /**< Result of libirrep irrep_rot_is_valid */
} UlgSymmetryProjectionResult;

/** Aggregated live runtime capability report across MoonLab, TensorCore, and libirrep. */
typedef struct UlgStackCapabilities {
    /* MoonLab (libquantumsim) */
    bool     moonlab_ok;
    int      moonlab_abi_major;
    int      moonlab_abi_minor;
    int      moonlab_abi_patch;
    uint32_t moonlab_state_dtype;
    uint32_t moonlab_max_qubits;
    uint64_t moonlab_feature_flags;

    /* TensorCore (libtensorcore) */
    bool     tensorcore_ok;
    uint32_t tc_abi_version;
    uint32_t tc_version_major;
    uint32_t tc_version_minor;
    uint32_t tc_version_patch;
    uint64_t tc_known_capability_mask;
    uint64_t tc_available_capability_mask;
    uint64_t tc_compiled_backend_mask;
    uint64_t tc_available_backend_mask;
    int      tc_device_family;
    bool     tc_unified_memory;
    char     tc_device_name[128];

    /* libirrep */
    bool     libirrep_ok;
    int      irrep_version_major;
    int      irrep_version_minor;
    int      irrep_version_patch;
    char     irrep_version_str[64];
} UlgStackCapabilities;

/**
 * Derive correlated electron / topological flat-band material closure using
 * live MoonLab DMFT + flat-band superfluid + QWZ Chern (+ optional Kane-Mele Z2),
 * TensorCore SO(3) orientation, and libirrep crystal-symmetry stiffness projection.
 * Packs exact 128-byte `UlgUnifiedMatRow` and emits a valid Eshkol `.esk` law string.
 */
UlgBridgeStatus ulg_qm_derive_correlated_material(
    const UlgQuantumMaterialSpec* spec,
    UlgQuantumMaterialClosure* out
);

/**
 * Project a raw 3x3 stress tensor onto Cauchy-symmetric + crystal-symmetry-invariant
 * subspace using libirrep CG tensor products (`1x1o x 1x1o -> 1x0e + 1x2e`) and
 * point-group Reynolds projection, and verify exact SO(3) / SU(2) frame-indifference
 * via TensorCore (`tc_so3_exp`, `tc_su2_exp`, `tc_su2_to_so3`) and libirrep
 * (`irrep_rot_exp`, `irrep_wigner_D_matrix`).
 */
UlgBridgeStatus ulg_qm_symmetry_project_stress(
    const double stress_raw_3x3[9],
    const float omega_so3[3],
    UlgCrystalSymmetryGroup crystal_sym,
    UlgSymmetryProjectionResult* out
);

/**
 * Query live runtime capabilities from MoonLab, TensorCore, and libirrep.
 */
UlgBridgeStatus ulg_qm_runtime_capabilities(UlgStackCapabilities* out);

/** Return human-readable status label for diagnostics. */
const char* ulg_bridge_status_string(UlgBridgeStatus status);

#ifdef __cplusplus
}
#endif

#endif /* ULG_CORE_BRIDGES_ULG_QUANTUM_MATERIALS_BRIDGE_H */

/**
 * @file eshkol_mpm_advanced_emitter.h
 * @brief ULG 2.0 Step 4 Advanced Continuum WGSL Emitters built on Eshkol's
 *        zero-LLVM C99 `wgsl_emitter.h`.
 *
 * Parses pure Eshkol constitutive, Stefan enthalpy-phase, unclamped implicit
 * thermal conductance, and conservative adaptive representative sampling laws
 * from `mpm_full_sf64_laws.esk` into `EshkolSymArena`, runs fail-closed GPU
 * validation & symbolic AD (`eshkol_sym_diff`), and emits 3 multi-module
 * WebGPU WGSL compute shader suites:
 *   A. `eshkol_emit_mpm_full_sf64_wgsl`:
 *        Full-state double-single (`hi + lo`, 48-53 bit `sf64`) MPM particle
 *        coordinates, velocities, 3x3 deformation gradient `F_hi[9]/F_lo[9]`,
 *        and Stefan phase enthalpy using Dekker/Knuth `two_sum` & Veltkamp
 *        `two_prod` with uniform fence protection against fast-math collapse.
 *   B. `eshkol_emit_implicit_thermal_pcg_wgsl`:
 *        Unclamped 1-pass coalesced matrix-free Jacobi-preconditioned Conjugate
 *        Gradient (PCG) solver for `(M_th + dt * L_th) T^{n+1} = M_th T^n + dt * Q_src`
 *        with GPU-resident double-single workgroup tree reductions.
 *   C. `eshkol_emit_adaptive_rep_lod_wgsl`:
 *        Gradient-driven GPU-resident Split & Merge adaptive representative
 *        sampling LOD with exact mass, momentum, center-of-mass, and total
 *        energy conservation (including kinetic-to-enthalpy dissipation).
 */

#ifndef ULG_CORE_ESHKOL_MPM_ADVANCED_EMITTER_H
#define ULG_CORE_ESHKOL_MPM_ADVANCED_EMITTER_H

#include "eshkol/backend/wgsl_emitter.h"
#include <stddef.h>
#include <stdint.h>

#ifdef __cplusplus
extern "C" {
#endif

typedef struct EshkolMpmAdvancedSpec {
    uint32_t workgroup_size_1d;           /* Default: 64 */
    uint32_t pcg_workgroup_size;          /* Default: 256 */
    const EshkolSymNode* iso_pressure_expr;       /* neohookean-iso-pressure(J, k_vol) */
    const EshkolSymNode* iso_stiffness_expr;      /* dP/dJ via symbolic AD */
    const EshkolSymNode* tait_pressure_expr;      /* tait-eos-pressure(j_val, stiffnessPa, gamma) */
    const EshkolSymNode* tait_stiffness_expr;     /* dP_tait/dj_val via symbolic AD */
    const EshkolSymNode* stefan_melt_expr;        /* stefan-melt-fraction(h_spec, h_sol, dh_fus) */
    const EshkolSymNode* stefan_temp_expr;        /* stefan-enthalpy-to-temp(h_spec, cp_mat, T_melt, dh_fus) */
    const EshkolSymNode* thermal_face_cond_expr;  /* implicit-thermal-face-cond(k_a, k_b, dx) */
    const EshkolSymNode* fourier_number_expr;     /* implicit-fourier-number(k_th, rho0, cp_mat, dt, dx) */
    const EshkolSymNode* rep_radius_expr;         /* adaptive-rep-radius(r_phys, rep_w) */
    const EshkolSymNode* merge_enthalpy_expr;     /* adaptive-merge-enthalpy(m_a, m_b, h_a, h_b, dv2) */
} EshkolMpmAdvancedSpec;

/* Parse all Step 4 Eshkol laws from `esk_source` (or canonical defaults if NULL).
 * Rejects closures, heap allocations, recursion, non-finite constants, and
 * signature mismatches fail-closed. */
ESHKOL_WGSL_API EshkolWgslStatus eshkol_mpm_advanced_spec_from_esk(
    EshkolSymArena* arena,
    const char* esk_source,
    EshkolMpmAdvancedSpec* out_spec
);

/* Upgrade A: Full-state double-single (hi + lo) MPM WGSL multi-module suite */
ESHKOL_WGSL_API EshkolWgslStatus eshkol_emit_mpm_full_sf64_wgsl(
    const EshkolMpmAdvancedSpec* spec,
    EshkolWgslBuf* out
);

/* Upgrade B: Unclamped 3D matrix-free Jacobi-PCG implicit thermal diffusion WGSL */
ESHKOL_WGSL_API EshkolWgslStatus eshkol_emit_implicit_thermal_pcg_wgsl(
    const EshkolMpmAdvancedSpec* spec,
    EshkolWgslBuf* out
);

/* Upgrade C: Gradient-driven adaptive Split/Merge representative LOD WGSL */
ESHKOL_WGSL_API EshkolWgslStatus eshkol_emit_adaptive_rep_lod_wgsl(
    const EshkolMpmAdvancedSpec* spec,
    EshkolWgslBuf* out
);

/* Convenience heap-allocated C-string entrypoints (caller frees with free()). */
ESHKOL_WGSL_API char* eshkol_mpm_compile_full_sf64_wgsl_alloc(const char* esk_source);
ESHKOL_WGSL_API char* eshkol_mpm_compile_implicit_thermal_pcg_wgsl_alloc(const char* esk_source);
ESHKOL_WGSL_API char* eshkol_mpm_compile_adaptive_rep_lod_wgsl_alloc(const char* esk_source);

#ifdef __cplusplus
}
#endif

#endif /* ULG_CORE_ESHKOL_MPM_ADVANCED_EMITTER_H */

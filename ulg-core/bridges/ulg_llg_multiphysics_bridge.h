/**
 * @file ulg_llg_multiphysics_bridge.h
 * @brief ULG 3D DEC `(H_ext, T, eps_ij)` <-> Live SbNN `llg_rk4_step` &
 *        `torque_net_forward` <-> Kelvin Magnetic Body Force `f_K = mu_0 (M . grad) H_ext`.
 *
 * Strictly portable C11 ABI (`typedef struct { double re, im; } ulg_c128_t;`, zero C99 `_Complex`
 * in public ABI signatures; compiles cleanly under `-std=c11 -O2 -Wall -Wextra -Werror`).
 */

#ifndef ULG_CORE_BRIDGES_ULG_LLG_MULTIPHYSICS_BRIDGE_H
#define ULG_CORE_BRIDGES_ULG_LLG_MULTIPHYSICS_BRIDGE_H

#include "equivariant_gnn/torque_net.h"
#include "llg/llg.h"

#include <stdbool.h>
#include <stddef.h>
#include <stdint.h>

#ifdef __cplusplus
extern "C" {
#endif

/** Portable C11 complex128 ABI type (identical layout across C11 / C++ / Rust / Python). */
typedef struct ulg_c128_t {
    double re;
    double im;
} ulg_c128_t;

#if defined(__STDC_VERSION__) && __STDC_VERSION__ >= 201112L
_Static_assert(sizeof(ulg_c128_t) == 16u, "ulg_c128_t must be 16 bytes (2 x IEEE-754 f64)");
#endif

#define ULG_MU0_H_PER_M 1.25663706212e-6

/** ULG 3D continuum + DEC magnetic/thermal/strain state coupled to SbNN LLG spins. */
typedef struct UlgLlgMultiphysicsConfig {
    int nx;                        /**< Grid extent along x (>= 1) */
    int ny;                        /**< Grid extent along y (>= 1) */
    int nz;                        /**< Grid extent along z (>= 1) */
    int periodic;                  /**< 1 = periodic lattice bonds, 0 = open boundaries */
    double dx_m;                   /**< Spatial cell spacing (m), > 0 */
    double m_sat_0_a_per_m;        /**< Zero-temperature saturation magnetization M_s(0) (A/m) */
    double t_curie_k;              /**< Ferromagnetic Curie temperature T_c (K), > 0 */
    double temp_k;                 /**< Local ULG continuum temperature T (K), >= 0 */
    double strain_voigt[6];        /**< Elastic strain [exx, eyy, ezz, gyz, gzx, gxy] */
    double b1_magnetoelastic_j_m3; /**< Cubic magnetoelastic coupling B1 (J/m^3) */
    double b2_magnetoelastic_j_m3; /**< Cubic magnetoelastic shear coupling B2 (J/m^3) */
    double gamma_rad_per_t_s;      /**< Electron gyromagnetic ratio (rad/(T*s)) */
    double alpha_damping;          /**< Gilbert damping alpha (>= 0) */
    double dt_s;                   /**< RK4 timestep (s), > 0 */
    int n_steps;                   /**< Number of coupled LLG RK4 steps (>= 1) */
    torque_net_params_t torque_params; /**< Live SbNN TorqueNet exchange/DMI weights */
    bool enforce_t_odd;            /**< Zero t-even weights for strict Lyapunov dissipation */
} UlgLlgMultiphysicsConfig;

/** Diagnostic telemetry & conservation/symmetry verification report. */
typedef struct UlgLlgMultiphysicsReport {
    int num_sites;
    int steps_executed;
    double m_sat_eff_a_per_m;       /**< Thermal saturation magnetization M_s(T) (A/m) */
    double max_unit_norm_err;       /**< max_i ||m_i| - 1.0| across all steps (< 1e-12) */
    double energy_before_t;         /**< Initial dimensionless micromagnetic energy */
    double energy_after_t;          /**< Final dimensionless micromagnetic energy */
    double max_step_energy_increase;/**< max_t (E_{t+1} - E_t) (<= 1e-12 for alpha > 0) */
    int energy_dissipative_ok;      /**< 1 iff dE/dt <= 0 holds across all steps for alpha > 0 */
    double so3_equivariance_err;    /**< Live torque_net_equivariance_residual under SO(3) R */
    double time_reversal_err;       /**< Live torque_net_time_reversal_residual */
    double max_kelvin_force_n_m3;   /**< max_i |f_K,i| = |mu_0 (M . grad) H_ext| (N/m^3) */
    double net_kelvin_force_n_m3[3];/**< Spatial average Kelvin body force vector (N/m^3) */
    ulg_c128_t transverse_spin_order; /**< Complex transverse spin order <m_x + i m_y> */
} UlgLlgMultiphysicsReport;

/** Populate physically realistic iron/permalloy multiphysics LLG defaults. */
UlgLlgMultiphysicsConfig ulg_llg_multiphysics_default_config(int nx, int ny, int nz);

/**
 * Compute exact Kelvin magnetic body force density
 *   f_K[i] = mu_0 * (M[i] . grad) H_ext[i]   (N/m^3)
 * with M[i] = M_s(T) * m[i].
 *
 * If `grad_h_ext_opt` is non-NULL, uses caller's `9 * num_sites` Jacobian
 * `grad_h[9*i + 3*a + b] = d(H_ext_a)/d(x_b)`. Otherwise computes central
 * finite differences on the `(nx, ny, nz, dx_m)` grid.
 */
int ulg_llg_compute_kelvin_body_force(
    const UlgLlgMultiphysicsConfig* cfg,
    const double* m_unit,
    const double* h_ext_a_per_m,
    const double* grad_h_ext_opt,
    double* out_kelvin_force_n_m3
);

/**
 * Advance coupled ULG 3D DEC `(H_ext, T, eps_ij)` <-> live SbNN `llg_rk4_step` &
 * `torque_net_forward` <-> Kelvin body force feedback.
 *
 * `m_io` has length `3 * nx * ny * nz` (updated in place with |m_i| = 1).
 * `h_ext_a_per_m` has length `3 * nx * ny * nz` (ULG DEC magnetic field H_ext in A/m).
 * `grad_h_ext_opt` may be NULL (computed by finite differences) or length `9 * num_sites`.
 * `out_kelvin_force_n_m3` has length `3 * num_sites` (fed back to ULG mechanics).
 */
int ulg_llg_multiphysics_step(
    const UlgLlgMultiphysicsConfig* cfg,
    double* m_io,
    const double* h_ext_a_per_m,
    const double* grad_h_ext_opt,
    double* out_kelvin_force_n_m3,
    UlgLlgMultiphysicsReport* out_report
);

/**
 * Verify SO(3) rotational equivariance of the coupled TorqueNet operator
 * against an explicit 3x3 rotation matrix `R` (row-major).
 */
double ulg_llg_verify_so3_equivariance(
    const UlgLlgMultiphysicsConfig* cfg,
    const double* m_unit,
    const double R_3x3[9]
);

#ifdef __cplusplus
}
#endif

#endif /* ULG_CORE_BRIDGES_ULG_LLG_MULTIPHYSICS_BRIDGE_H */

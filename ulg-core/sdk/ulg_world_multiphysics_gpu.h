/**
 * @file ulg_world_multiphysics_gpu.h
 * @brief Additive v2.2 Native C11 + Apple Metal 3.0 Multiphysics & Adjoint ABI for `libulg_core`.
 *
 * Exposes five fail-closed, NaN/Inf-checked, overflow-checked multiphysics solvers
 * with 5/5 Apple Metal 3.0 GPU acceleration and 5/5 exact analytical reverse-mode adjoints:
 *   1. FVM 1D/3D HLLC + Van Leer MUSCL-Hancock compressible hydrodynamics
 *      (`ulg_mp_step_fvm_hllc`) with CFL <= 0.45 guard and 1D/3D Metal 3.0 GPU kernels
 *   2. 6-group delayed-precursor Point/1D multigroup neutronics
 *      (`ulg_mp_step_neutronics_6group` / `_ex`) with Thomas tridiagonal & Metal 3.0 Ds
 *      RB-GS/source acceleration and stiffness-free implicit-flux / exponential-precursor update
 *   3. Stiff 8-species Arrhenius chemistry (`ulg_mp_step_chemistry_rosenbrock2` / `_ex`)
 *      using row-equilibrated pivoted LU Rosenbrock-2 (CPU FP64 + Metal 3.0 Ds 48-bit)
 *      with exact C/H/O/N/Fe conservation
 *   4. Relativistic Vay & Boris particle pushers (`ulg_mp_step_accel_vay_boris`)
 *      with CPU FP64 reference and Apple Metal 3.0 48-bit Double-Single (Ds)
 *      + power-of-2 discriminant rescaling through gamma = 1e15
 *   5. High-contrast 10^12:1 3D DEC elliptic potential AMG-PCG solver &
 *      continuous-traction Maxwell stress force (`ulg_mp_solve_dec_potential` / `_ex`)
 *      with Metal 3.0 Ds 48-bit fine-grid SpMV + RB-GS acceleration
 *   6. 5/5 Exact reverse-mode adjoints: `ulg_mp_fvm_adjoint`, `ulg_mp_neutronics_adjoint`,
 *      `ulg_mp_chemistry_adjoint`, `ulg_mp_vay_adjoint`, and `ulg_mp_dec_adjoint`
 */

#ifndef ULG_CORE_SDK_ULG_WORLD_MULTIPHYSICS_GPU_H
#define ULG_CORE_SDK_ULG_WORLD_MULTIPHYSICS_GPU_H

#include <stddef.h>
#include <stdint.h>

#ifdef __cplusplus
extern "C" {
#endif

/** Additive multiphysics ABI version (v2.2 = 0x00020200; binary-compatible with v2.1). */
#define ULG_MULTIPHYSICS_ABI_VERSION 0x00020200u

/** Optional GPU execution telemetry returned by additive v2.2 `*_ex` entry points. */
typedef struct ulg_mp_gpu_exec_stats_t {
    uint32_t used_gpu;
    uint32_t reserved0;
    uint64_t gpu_time_ns;
    uint64_t host_time_ns;
} ulg_mp_gpu_exec_stats_t;

/** Strict local unified-memory / Metal GPU buffer budget (64 MiB). */
#define ULG_MP_MAX_METAL_BUFFER_BYTES (64u * 1024u * 1024u)

/** Maximum FVM CFL number enforced by the fail-closed stability guard. */
#define ULG_MP_FVM_MAX_CFL 0.45

/** Speed of light in vacuum [m/s] (exact SI). */
#define ULG_MP_C_LIGHT_SI 299792458.0

/** Vacuum permeability mu_0 [H/m] and permittivity eps_0 [F/m]. */
#define ULG_MP_MU0_SI  1.25663706212e-6
#define ULG_MP_EPS0_SI 8.8541878128e-12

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

#ifndef ULG_STATUS_ALIAS_DEFINED
#define ULG_STATUS_ALIAS_DEFINED 1
typedef ulg_status_t UlgStatus;
#endif

/* ---- Runtime ABI & Metal 3.0 Availability Queries ---- */

uint32_t ulg_mp_abi_version(void);
int      ulg_mp_metal_available(void);
int      ulg_mp_metal_device_name(char* buf, size_t cap);

/* ============================================================================
 * Solver 1: FVM 1D/3D HLLC + MUSCL-Hancock Compressible Hydrodynamics
 * ========================================================================== */

/**
 * Configuration for `ulg_mp_step_fvm_hllc` and `ulg_mp_fvm_adjoint`.
 *
 * State layout:
 *   - 1D (`n_vars == 0` or `3`, `ny <= 1 && nz <= 1`):
 *     `state_u` has `3 * n_cells` doubles: `[rho, rho*u, E]` per cell.
 *   - 3D (`n_vars == 5`, `nx * ny * nz == n_cells`):
 *     `state_u` has `5 * n_cells` doubles: `[rho, rho*u, rho*v, rho*w, E]` per cell.
 *
 * `use_gpu`:
 *   - 0: exact CPU FP64
 *   - 1: live Apple Metal 3.0 GPU if available, exact CPU FP64 fallback on non-Metal
 *   - 2: strict Metal 3.0 GPU only (fails closed with ULG_ERR_UNAVAILABLE if absent)
 */
typedef struct ulg_mp_fvm_config_t {
    uint32_t n_cells;
    uint32_t nx;
    uint32_t ny;
    uint32_t nz;
    uint32_t n_vars;
    uint32_t n_steps;
    uint32_t bc_mode;     /**< 0 = transmissive/zero-gradient, 1 = periodic */
    uint32_t use_gpu;     /**< 0 = CPU f64, 1 = Metal w/ CPU fallback, 2 = strict Metal */
    double   dx;
    double   dy;          /**< Optional 3D Y spacing (0 -> dx) */
    double   dz;          /**< Optional 3D Z spacing (0 -> dx) */
    double   dt;
    double   gamma;       /**< Adiabatic index (> 1.0, e.g. 1.4) */
    double   cfl_max;     /**< Max allowed CFL in (0, 0.45] (0 -> 0.45) */
    double   rho_floor;   /**< Positivity density floor (0 -> 1e-8) */
    double   p_floor;     /**< Positivity pressure floor (0 -> 1e-8) */
} ulg_mp_fvm_config_t;

typedef struct ulg_mp_fvm_stats_t {
    uint32_t steps_executed;
    uint32_t used_gpu;
    double   min_rho;
    double   min_p;
    double   max_cfl;
    double   total_mass;
    double   total_energy;
    double   rel_mass_drift;
    double   rel_energy_drift;
    uint64_t gpu_time_ns;
    uint64_t host_time_ns;
} ulg_mp_fvm_stats_t;

void ulg_mp_fvm_config_init(ulg_mp_fvm_config_t* cfg);

ulg_status_t ulg_mp_step_fvm_hllc(
    const ulg_mp_fvm_config_t* cfg,
    double* state_u,
    ulg_mp_fvm_stats_t* out_stats
);

/**
 * Exact reverse-mode adjoint of 1D FVM HLLC + Van Leer MUSCL-Hancock.
 *
 * Propagates initial primitive state `(rho0, u0, p0)` forward `cfg->n_steps`
 * steps and computes exact reverse-mode sensitivities `(dL_drho0, dL_du0, dL_dp0)`
 * from final cotangents `(dL_drho_out, dL_du_out, dL_dp_out, dL_dE_out)`.
 * Any NULL cotangent input is treated as zero; any NULL output pointer is skipped.
 */
ulg_status_t ulg_mp_fvm_adjoint(
    const ulg_mp_fvm_config_t* cfg,
    const double* rho0,
    const double* u0,
    const double* p0,
    const double* dL_drho_out,
    const double* dL_du_out,
    const double* dL_dp_out,
    const double* dL_dE_out,
    double* rho_out,
    double* u_out,
    double* p_out,
    double* E_out,
    double* dL_drho0,
    double* dL_du0,
    double* dL_dp0
);

/* ============================================================================
 * Solver 2: 6-Group Delayed-Precursor Point/1D Multigroup Neutronics
 * ========================================================================== */

#define ULG_MP_NUC_MAX_GROUPS  6u
#define ULG_MP_NUC_PREC_GROUPS 6u

typedef enum ulg_mp_nuc_mode_t {
    ULG_MP_NUC_MODE_EIGENVALUE_PREC = 0, /**< Solve k_eff + advance 6 delayed precursors */
    ULG_MP_NUC_MODE_TRANSIENT       = 1  /**< Coupled implicit flux + exponential 6 precursors */
} ulg_mp_nuc_mode_t;

typedef struct ulg_mp_neutronics_config_t {
    uint32_t n_cells;             /**< 1 = point kinetics, >= 2 = 1D slab */
    uint32_t n_energy_groups;     /**< 1..6 (typically 2 or 6) */
    uint32_t n_steps;             /**< Number of time steps (>= 1) */
    uint32_t bc_mode;             /**< 0 = Marshak vacuum, 1 = periodic, 2 = reflective */
    uint32_t mode;                /**< ulg_mp_nuc_mode_t */
    uint32_t use_keff_scaling;    /**< 1 = scale fission by 1/k_ref (critical equilibrium) */
    uint32_t max_power_iters;     /**< Max k_eff power iterations (0 -> 500) */
    union {
        uint32_t reserved0;       /**< v2.1 alias (0 = CPU f64) */
        uint32_t use_gpu;         /**< v2.2: 0 = CPU f64, 1 = Metal w/ CPU fallback, 2 = strict Metal */
    };
    double   dx;                  /**< Cell width [cm] (> 0) */
    double   dt;                  /**< Time step [s] (> 0) */
    double   k_ref;               /**< Optional fixed k_ref (0 -> use solved k_eff) */
    double   keff_tol;            /**< Eigenvalue convergence tol (0 -> 1e-12) */
    double   D[ULG_MP_NUC_MAX_GROUPS];
    double   sigma_t[ULG_MP_NUC_MAX_GROUPS];
    double   nu_sigma_f[ULG_MP_NUC_MAX_GROUPS];
    double   chi[ULG_MP_NUC_MAX_GROUPS];
    double   sigma_s[ULG_MP_NUC_MAX_GROUPS * ULG_MP_NUC_MAX_GROUPS]; /**< [g_from * 6 + g_to] */
    double   inv_v[ULG_MP_NUC_MAX_GROUPS];                           /**< 1 / v_g [s/cm] */
    double   beta[ULG_MP_NUC_PREC_GROUPS];                           /**< 6 delayed fractions */
    double   lambda[ULG_MP_NUC_PREC_GROUPS];                         /**< 6 decay constants [1/s] */
} ulg_mp_neutronics_config_t;

typedef struct ulg_mp_neutronics_stats_t {
    uint32_t steps_executed;
    uint32_t power_iters;
    double   k_eff;
    double   k_eff_residual;
    double   max_precursor_eq_err;
    double   total_fission_rate;
    double   total_flux;
    double   total_precursors;
    double   min_flux;
    double   min_precursor;
} ulg_mp_neutronics_stats_t;

/** Initialize default 2-group (or 6-group) U-235 cross-sections + Keepin 6 delayed precursors. */
void ulg_mp_neutronics_config_init(
    ulg_mp_neutronics_config_t* cfg,
    uint32_t n_cells,
    uint32_t n_energy_groups
);

/**
 * Advance multigroup flux `phi[n_cells * n_energy_groups]` and 6 delayed neutron
 * precursor groups `precursors[n_cells * 6]` with stiffness-free implicit/exponential update.
 */
ulg_status_t ulg_mp_step_neutronics_6group(
    const ulg_mp_neutronics_config_t* cfg,
    double* phi,
    double* precursors,
    ulg_mp_neutronics_stats_t* out_stats
);

/**
 * Additive v2.2 GPU-selectable variant of `ulg_mp_step_neutronics_6group`.
 * `use_gpu`: 0 = CPU FP64, 1 = Metal 3.0 Ds w/ CPU fallback, 2 = strict Metal 3.0 Ds.
 */
ulg_status_t ulg_mp_step_neutronics_6group_ex(
    const ulg_mp_neutronics_config_t* cfg,
    uint32_t use_gpu,
    double* phi,
    double* precursors,
    ulg_mp_neutronics_stats_t* out_stats,
    ulg_mp_gpu_exec_stats_t* out_gpu_stats
);

/**
 * Exact discrete reverse-mode adjoint of transient multigroup neutron diffusion +
 * 6 delayed-precursor exponential recurrence (`cfg->mode == ULG_MP_NUC_MODE_TRANSIENT`).
 *
 * `cell_sigma_a` (`n_cells * G`, optional NULL) overrides per-cell absorption cross-section
 * (`sigma_r = sigma_a + sum_{g'!=g} sigma_s[g->g']`).
 * `cell_nu_sigma_f` (`n_cells * G`, optional NULL) overrides per-cell fission cross-section.
 * Any NULL cotangent input is treated as zero; any NULL output pointer is skipped.
 */
ulg_status_t ulg_mp_neutronics_adjoint(
    const ulg_mp_neutronics_config_t* cfg,
    const double* phi0,
    const double* prec0,
    const double* cell_sigma_a,
    const double* cell_nu_sigma_f,
    const double* dL_dphi_out,
    const double* dL_dprec_out,
    double* phi_out,
    double* prec_out,
    double* dL_dphi0,
    double* dL_dprec0,
    double* dL_dsigma_a,
    double* dL_dnu_sigma_f
);

/* ============================================================================
 * Solver 3: Stiff Pivoted Rosenbrock-2 Arrhenius 8-Species Chemistry
 * ========================================================================== */

/** Canonical 8-species layout: (CH4, O2, CO2, H2O, N2, Fe, FeO, H2). */
typedef enum ulg_mp_chem_species_t {
    ULG_CHEM_CH4         = 0,
    ULG_CHEM_O2          = 1,
    ULG_CHEM_CO2         = 2,
    ULG_CHEM_H2O         = 3,
    ULG_CHEM_N2          = 4,
    ULG_CHEM_FE          = 5,
    ULG_CHEM_FEO         = 6,
    ULG_CHEM_H2          = 7,
    ULG_CHEM_NUM_SPECIES = 8
} ulg_mp_chem_species_t;

typedef struct ulg_mp_chem_config_t {
    uint32_t n_cells;             /**< Number of independent chemistry cells (>= 1) */
    uint32_t n_steps;             /**< Number of Rosenbrock-2 steps (>= 1) */
    double   dt;                  /**< Step size h [s] (> 0) */
    double   temp_k;              /**< Uniform temperature [K] (> 0; used if cell_temp_k == NULL) */
    const double* cell_temp_k;    /**< Optional per-cell temperature array [n_cells] */
    double   A_pre[3];            /**< Pre-exponential factors for R0, R1, R2 */
    double   b_exp[3];            /**< Temperature exponents for R0, R1, R2 */
    double   Ea_R[3];             /**< Activation temperatures Ea/R [K] for R0, R1, R2 */
    double   K_eq_inv[3];         /**< Reverse rate ratio kr / kf for R0, R1, R2 */
} ulg_mp_chem_config_t;

typedef struct ulg_mp_chem_stats_t {
    uint32_t steps_executed;
    uint32_t fallback_substeps;
    double   max_stiffness_kfh;
    double   max_elem_rel_err;    /**< Max relative error across (C, H, O, N, Fe) */
    double   elem_err_c;
    double   elem_err_h;
    double   elem_err_o;
    double   elem_err_n;
    double   elem_err_fe;
    double   min_concentration;
} ulg_mp_chem_stats_t;

void ulg_mp_chem_config_init(ulg_mp_chem_config_t* cfg);

/**
 * Advance `species[8 * n_cells]` via row-equilibrated pivoted LU Rosenbrock-2.
 */
ulg_status_t ulg_mp_step_chemistry_rosenbrock2(
    const ulg_mp_chem_config_t* cfg,
    double* species,
    ulg_mp_chem_stats_t* out_stats
);

/**
 * Additive v2.2 GPU-selectable variant of `ulg_mp_step_chemistry_rosenbrock2`.
 * `use_gpu`: 0 = CPU FP64, 1 = Metal 3.0 Ds w/ CPU fallback, 2 = strict Metal 3.0 Ds.
 */
ulg_status_t ulg_mp_step_chemistry_rosenbrock2_ex(
    const ulg_mp_chem_config_t* cfg,
    uint32_t use_gpu,
    double* species,
    ulg_mp_chem_stats_t* out_stats,
    ulg_mp_gpu_exec_stats_t* out_gpu_stats
);

/**
 * Exact discrete reverse-mode adjoint of stiff pivoted Rosenbrock-2 Arrhenius chemistry.
 *
 * Propagates `species0[n_cells * 8]` forward `cfg->n_steps` steps (taping every accepted
 * Rosenbrock-2 / implicit-Euler-Patankar substep in exact FP64) and backpropagates
 * `dL_dspecies_out[n_cells * 8]` through the transposed 3x3 linear solves, analytical
 * Jacobian derivatives, stoichiometric damping, and Arrhenius rate constants.
 */
ulg_status_t ulg_mp_chemistry_adjoint(
    const ulg_mp_chem_config_t* cfg,
    const double* species0,
    const double* dL_dspecies_out,
    double* species_out,
    double* dL_dspecies0,
    double* dL_dtemp_k,
    double  dL_dA_f[3]
);

/* ============================================================================
 * Solver 4: Relativistic Vay & Boris Particle Pusher (CPU FP64 + Metal 3.0 Ds)
 * ========================================================================== */

typedef enum ulg_mp_accel_pusher_t {
    ULG_MP_PUSHER_VAY   = 0,
    ULG_MP_PUSHER_BORIS = 1
} ulg_mp_accel_pusher_t;

typedef struct ulg_mp_accel_config_t {
    uint32_t n_particles;         /**< Number of particles (>= 1) */
    uint32_t n_steps;             /**< Number of push steps (>= 1) */
    uint32_t pusher_mode;         /**< 0 = Vay (2008), 1 = Boris */
    uint32_t use_gpu;             /**< 0 = CPU f64, 1 = Metal Ds w/ CPU fallback, 2 = strict Metal */
    double   dt;                  /**< Time step per push [s] (> 0) */
    double   c_light;             /**< Speed of light [m/s] (0 -> ULG_MP_C_LIGHT_SI) */
    double   E_field[3];          /**< Uniform electric field [V/m] */
    double   B_field[3];          /**< Uniform magnetic field [T] */
} ulg_mp_accel_config_t;

typedef struct ulg_mp_accel_stats_t {
    uint32_t steps_executed;
    uint32_t used_gpu;
    double   max_gamma;
    double   min_gamma;
    double   mean_gamma;
    double   max_rel_gamma_drift;   /**< Max |gamma_final - gamma_0| / gamma_0 */
    double   max_rel_gm1_drift;     /**< Max |(gamma-1)_final - (gamma-1)_0| / (gamma-1)_0 */
    uint64_t gpu_time_ns;
    uint64_t host_time_ns;
} ulg_mp_accel_stats_t;

void ulg_mp_accel_config_init(ulg_mp_accel_config_t* cfg);

/**
 * Push `n_particles` relativistic particles (`pos[3*N]`, proper velocity `u_vel[3*N] = gamma*v`,
 * charge-to-mass `q_over_m[N]`). `gamma_out` and `gamma_m1_out` are optional (may be NULL).
 */
ulg_status_t ulg_mp_step_accel_vay_boris(
    const ulg_mp_accel_config_t* cfg,
    double* pos,
    double* u_vel,
    const double* q_over_m,
    double* gamma_out,
    double* gamma_m1_out,
    ulg_mp_accel_stats_t* out_stats
);

/**
 * Exact reverse-mode adjoint of the Vay (2008) relativistic pusher.
 *
 * Propagates `(pos0, u0)` forward `cfg->n_steps` Vay steps under `(E_field, B_field)`
 * and computes exact reverse-mode gradients w.r.t. `(pos0, u0, E_field, B_field)`
 * given final cotangents `(dL_dpos_out, dL_du_out, dL_dgamma_out)`.
 */
ulg_status_t ulg_mp_vay_adjoint(
    const ulg_mp_accel_config_t* cfg,
    const double* pos0,
    const double* u0,
    const double* q_over_m,
    const double* dL_dpos_out,
    const double* dL_du_out,
    const double* dL_dgamma_out,
    double* pos_out,
    double* u_out,
    double* gamma_out,
    double* dL_dpos0,
    double* dL_du0,
    double  dL_dE_out[3],
    double  dL_dB_out[3]
);

/* ============================================================================
 * Solver 5: High-Contrast 10^12:1 3D DEC Elliptic Potential AMG-PCG Solver
 * ========================================================================== */

typedef struct ulg_mp_dec_config_t {
    uint32_t nx;
    uint32_t ny;
    uint32_t nz;
    uint32_t max_iters;           /**< Max PCG iterations (0 -> 80) */
    uint32_t pre_smooth;          /**< V-cycle RBGS pre-smooth sweeps (0 -> 2) */
    uint32_t post_smooth;         /**< V-cycle RBGS post-smooth sweeps (0 -> 2) */
    uint32_t coarse_sweeps;       /**< Coarsest level symmetric sweeps (0 -> 24) */
    uint32_t stress_bc_mode;      /**< Maxwell stress BC: 0 = clamped/open, 1 = periodic */
    double   domain_len[3];       /**< Physical domain [Lx, Ly, Lz] (m, > 0) */
    double   tol;                 /**< Target relative L2 residual (0 -> 1e-12) */
    double   mu0;                 /**< Permeability mu0 (0 -> ULG_MP_MU0_SI) */
    double   eps0;                /**< Permittivity eps0 (0 -> ULG_MP_EPS0_SI) */
    const double*  b_field;       /**< Optional magnetic field [3*N] for Maxwell stress */
    const double*  mu_r;          /**< Optional relative permeability [N] (NULL -> 1.0) */
    const double*  eps_r;         /**< Optional relative permittivity [N] (NULL -> 1.0) */
    const uint8_t* body_mask;     /**< Optional integration body mask [N] (1 = include) */
} ulg_mp_dec_config_t;

typedef struct ulg_mp_dec_stats_t {
    uint32_t iterations;
    uint32_t converged;
    uint32_t mg_levels;
    union {
        uint32_t reserved0;       /**< v2.1 alias */
        uint32_t used_gpu;        /**< v2.2: 1 if Metal 3.0 Ds accelerated fine-grid SpMV/RB-GS */
    };
    double   initial_residual;
    double   final_residual;
    double   relative_residual;
    double   contrast_ratio;
    double   maxwell_force[3];    /**< Integrated Maxwell stress force [N] */
    double   maxwell_force_mag;   /**< ||maxwell_force||_2 [N] */
    double   electrostatic_energy;/**< 0.5 * int(eps0 * eps_r * |E|^2 dV) [J] */
    double   magnetic_energy;     /**< 0.5 * int(|B|^2 / (mu0 * mu_r) dV) [J] */
} ulg_mp_dec_stats_t;

void ulg_mp_dec_config_init(ulg_mp_dec_config_t* cfg, uint32_t nx, uint32_t ny, uint32_t nz);

/**
 * Solve `-div(sigma grad phi) = rhs` on a 3D grid with up to 10^12:1+ conductivity
 * contrast using harmonic face conductances + 3-resistor series-parallel V-cycle
 * AMG-PCG in FP64, and integrate the continuous-traction Maxwell stress force.
 */
ulg_status_t ulg_mp_solve_dec_potential(
    const ulg_mp_dec_config_t* cfg,
    const double*  sigma,
    const double*  rhs,
    const uint8_t* dirichlet_mask,
    const double*  dirichlet_val,
    double*        phi_out,
    ulg_mp_dec_stats_t* out_stats
);

/**
 * Additive v2.2 GPU-selectable variant of `ulg_mp_solve_dec_potential`.
 * `use_gpu`: 0 = CPU FP64, 1 = Metal 3.0 Ds fine-grid SpMV/RB-GS w/ CPU fallback,
 * 2 = strict Metal 3.0 Ds.
 */
ulg_status_t ulg_mp_solve_dec_potential_ex(
    const ulg_mp_dec_config_t* cfg,
    uint32_t       use_gpu,
    const double*  sigma,
    const double*  rhs,
    const uint8_t* dirichlet_mask,
    const double*  dirichlet_val,
    double*        phi_out,
    ulg_mp_dec_stats_t* out_stats,
    ulg_mp_gpu_exec_stats_t* out_gpu_stats
);

/**
 * Exact adjoint-state reverse-mode differentiation of the 3D DEC elliptic SPD system
 * `-div(sigma grad phi) = rhs` in O(1) extra solves regardless of grid size N.
 *
 * Outputs `phi_out[N]`, exact per-cell conductivity gradient `dL_dsigma_out[N]`
 * (via exact harmonic face conductance + Dirichlet boundary derivatives), and
 * exact RHS gradient `dL_drhs_out[N] = lambda`. Any NULL output pointer is skipped.
 */
ulg_status_t ulg_mp_dec_adjoint(
    const ulg_mp_dec_config_t* cfg,
    const double*  sigma,
    const double*  rhs,
    const uint8_t* dirichlet_mask,
    const double*  dirichlet_val,
    const double*  dL_dphi_out,
    double*        phi_out,
    double*        dL_dsigma_out,
    double*        dL_drhs_out
);

/* ---- Internal Darwin Metal 3.0 Multiphysics Hooks ---- */
#ifdef __APPLE__
int          ulg_mp_metal_probe_impl(char* device_name, size_t cap);
ulg_status_t ulg_mp_metal_fvm_hllc_1d(
    const ulg_mp_fvm_config_t* cfg,
    double* state_u,
    ulg_mp_fvm_stats_t* out_stats
);
ulg_status_t ulg_mp_metal_fvm_hllc_3d(
    const ulg_mp_fvm_config_t* cfg,
    double* state_u,
    ulg_mp_fvm_stats_t* out_stats
);
ulg_status_t ulg_mp_metal_neutronics_6group(
    const ulg_mp_neutronics_config_t* cfg,
    double* phi,
    double* precursors,
    ulg_mp_neutronics_stats_t* out_stats,
    ulg_mp_gpu_exec_stats_t* out_gpu_stats
);
ulg_status_t ulg_mp_metal_chemistry_rosenbrock2(
    const ulg_mp_chem_config_t* cfg,
    double* species,
    ulg_mp_chem_stats_t* out_stats,
    ulg_mp_gpu_exec_stats_t* out_gpu_stats
);
ulg_status_t ulg_mp_metal_accel_vay_boris(
    const ulg_mp_accel_config_t* cfg,
    double* pos,
    double* u_vel,
    const double* q_over_m,
    double* gamma_out,
    double* gamma_m1_out,
    ulg_mp_accel_stats_t* out_stats
);

typedef struct ulg_mp_metal_dec_ctx_t ulg_mp_metal_dec_ctx_t;

/**
 * Single-call Metal 3.0 Ds 3D 7-point anisotropic SpMV / RB-GS operator.
 * `op_mode`: 0 = SpMV (`out = A * x`), 1 = Pre-smooth RB-GS (`nu_sweeps` sweeps of R->B) + residual (`out = b - A*x`),
 * 2 = Post-smooth RB-GS (`nu_sweeps` sweeps of B->R).
 */
ulg_status_t ulg_mp_metal_dec_spmv_rbgs(
    uint32_t nx, uint32_t ny, uint32_t nz,
    uint32_t op_mode,
    uint32_t nu_sweeps,
    const double*  gx,
    const double*  gy,
    const double*  gz,
    const double*  d_diag,
    const uint8_t* bc,
    double*        x_inout,
    const double*  rhs_in,
    double*        out_vec,
    uint64_t*      out_gpu_time_ns
);

ulg_status_t ulg_mp_metal_dec_ctx_create(
    uint32_t nx, uint32_t ny, uint32_t nz,
    const double*  gx,
    const double*  gy,
    const double*  gz,
    const double*  d_diag,
    const uint8_t* bc,
    ulg_mp_metal_dec_ctx_t** out_ctx
);
ulg_status_t ulg_mp_metal_dec_ctx_spmv(
    ulg_mp_metal_dec_ctx_t* ctx,
    const double* x_in,
    double* out_vec
);
ulg_status_t ulg_mp_metal_dec_ctx_smooth_pre(
    ulg_mp_metal_dec_ctx_t* ctx,
    uint32_t nu_sweeps,
    const double* rhs_in,
    double* x_out,
    double* res_out
);
ulg_status_t ulg_mp_metal_dec_ctx_smooth_post(
    ulg_mp_metal_dec_ctx_t* ctx,
    uint32_t nu_sweeps,
    const double* rhs_in,
    double* x_inout
);
uint64_t ulg_mp_metal_dec_ctx_gpu_time_ns(const ulg_mp_metal_dec_ctx_t* ctx);
void     ulg_mp_metal_dec_ctx_destroy(ulg_mp_metal_dec_ctx_t* ctx);
#endif

#ifdef __cplusplus
}
#endif

#endif /* ULG_CORE_SDK_ULG_WORLD_MULTIPHYSICS_GPU_H */

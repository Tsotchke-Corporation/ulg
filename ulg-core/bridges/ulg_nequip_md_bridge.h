/**
 * @file ulg_nequip_md_bridge.h
 * @brief Multi-Species E(3)-Equivariant NequIP MLIP Defect Molecular Dynamics Bridge
 *        linked LIVE to `liblibirrep.dylib` (`irrep_nequip_layer_build`,
 *        `irrep_nequip_layer_apply`, `irrep_nequip_layer_apply_backward`,
 *        `irrep_nequip_layer_apply_forces`).
 *
 * Implements a 2-layer E(3)-equivariant NequIP potential:
 *   Layer 1: `n_species x 0e -> 2x0e + 1x1o` (l_sh_max = 2, polynomial(6) cutoff)
 *   Layer 2: `2x0e + 1x1o    -> 1x0e`        (many-body 3-body angular contraction)
 * producing exact conservative analytical forces `F_i = -dE/dr_i` via chain-rule
 * pullback through `irrep_nequip_layer_apply_forces` + `irrep_nequip_layer_apply_backward`,
 * integrated with symplectic Velocity-Verlet NVE molecular dynamics.
 */

#ifndef ULG_CORE_BRIDGES_ULG_NEQUIP_MD_BRIDGE_H
#define ULG_CORE_BRIDGES_ULG_NEQUIP_MD_BRIDGE_H

#include <irrep/multiset.h>
#include <irrep/nequip.h>

#include <stddef.h>
#include <stdint.h>

#ifdef __cplusplus
extern "C" {
#endif

/** Opaque 2-layer multi-species E(3)-equivariant NequIP MLIP handle. */
typedef struct UlgNequipMlip UlgNequipMlip;

/** Configuration for building a live `libirrep` NequIP MLIP. */
typedef struct UlgNequipMlipConfig {
    int n_species;        /**< Number of atomic species (>= 2, e.g., host + defect) */
    int l_sh_max;         /**< Max spherical harmonic order (default 2) */
    int n_radial;         /**< Bessel radial basis channels (default 6) */
    double r_cut_ang;     /**< Smooth polynomial(6) cutoff radius (Angstrom) */
    int cutoff_poly_p;    /**< Polynomial cutoff order (>= 4, default 6) */
    uint64_t weight_seed; /**< Deterministic weight initialization seed */
} UlgNequipMlipConfig;

/** Velocity-Verlet NVE defect MD telemetry & equivariance/conservation report. */
typedef struct UlgNequipMdReport {
    int n_atoms;
    int n_steps;
    int num_weights_l1;
    int num_weights_l2;
    double initial_ke;
    double initial_pe;
    double initial_total_energy;
    double final_ke;
    double final_pe;
    double final_total_energy;
    double max_abs_energy_drift;
    double max_rel_energy_drift;
    double max_sum_force_norm;       /**< |sum_i F_i| translational invariance (< 1e-11) */
    double force_equivariance_err;   /**< ||F(R r) - R F(r)||_F / ||F(r)||_F (< 1e-11) */
    double energy_invariance_err;    /**< |E(R r) - E(r)| / max(|E(r)|, 1) (< 1e-11) */
    double fd_force_consistency_err; /**< ||F_analytic - F_central_fd||_inf (< 1e-7) */
} UlgNequipMdReport;

/** Default multi-species defect MLIP configuration (2 species, l_max=2, r_cut=4.2 A). */
UlgNequipMlipConfig ulg_nequip_mlip_default_config(void);

/** Construct a 2-layer E(3)-equivariant NequIP MLIP using live `irrep_nequip_layer_build`. */
UlgNequipMlip* ulg_nequip_mlip_create(const UlgNequipMlipConfig* cfg);

/** Free all `libirrep` NequIP layer descriptors and weights. */
void ulg_nequip_mlip_free(UlgNequipMlip* mlip);

/**
 * Evaluate potential energy `E(r)` and exact analytical conservative forces `F = -dE/dr`
 * via live `irrep_nequip_layer_apply`, `irrep_nequip_layer_apply_backward`, and
 * `irrep_nequip_layer_apply_forces`.
 *
 * @param mlip      Initialized NequIP MLIP handle.
 * @param n_atoms   Number of atoms (>= 2).
 * @param species   Length `n_atoms`, values in `[0, n_species)`.
 * @param pos       Length `3 * n_atoms`, Cartesian positions (Angstrom).
 * @param out_pe    Output total potential energy.
 * @param out_force Length `3 * n_atoms`, output conservative forces `F = -dE/dr`.
 */
int ulg_nequip_eval_energy_and_forces(
    const UlgNequipMlip* mlip,
    int n_atoms,
    const int* species,
    const double* pos,
    double* out_pe,
    double* out_force
);

/**
 * Verify exact O(3)/SO(3) rotational equivariance of forces (`||F(R r) - R F(r)||`),
 * energy invariance (`|E(R r) - E(r)|`), translational invariance (`|sum F_i|`),
 * and finite-difference consistency (`F == -dE/dr`) on a multi-species atomic geometry.
 */
int ulg_nequip_verify_symmetries(
    const UlgNequipMlip* mlip,
    int n_atoms,
    const int* species,
    const double* pos,
    const double R_3x3[9],
    double* out_force_equiv_err,
    double* out_energy_inv_err,
    double* out_sum_force_norm,
    double* out_fd_err
);

/**
 * Run symplectic Velocity-Verlet NVE defect molecular dynamics for `n_steps`
 * using exact analytical forces from live `libirrep` NequIP layers.
 *
 * Updates `pos_io` and `vel_io` in place (length `3 * n_atoms`).
 */
int ulg_nequip_run_velocity_verlet(
    const UlgNequipMlip* mlip,
    int n_atoms,
    const int* species,
    const double* masses,
    double* pos_io,
    double* vel_io,
    double dt,
    int n_steps,
    UlgNequipMdReport* out_report
);

#ifdef __cplusplus
}
#endif

#endif /* ULG_CORE_BRIDGES_ULG_NEQUIP_MD_BRIDGE_H */

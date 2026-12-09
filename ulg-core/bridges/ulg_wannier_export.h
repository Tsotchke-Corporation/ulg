/**
 * @file ulg_wannier_export.h
 * @brief ULG Crystal + Thermal Strain -> Wannier90 (*_hr.dat) Export -> Live MoonLab
 *        Parser + MD Chemical-Potential Disorder W(r) -> Live SbNN 2D BdG Bridge.
 */

#ifndef ULG_CORE_BRIDGES_ULG_WANNIER_EXPORT_H
#define ULG_CORE_BRIDGES_ULG_WANNIER_EXPORT_H

#include "algorithms/materials/materials_frontier.h"
#include "skyrmion/bdg2d.h"

#include <complex.h>
#include <stddef.h>

#ifdef __cplusplus
extern "C" {
#endif

/** ULG continuum crystal + thermal strain descriptor for Wannier90 *_hr.dat export. */
typedef struct UlgCrystalStrainSpec {
    size_t num_wann;              /**< Number of Wannier orbitals per unit cell (>= 2) */
    double hopping_t0_ev;         /**< Unstrained nearest-neighbor hopping t0 (eV) */
    double soc_lambda_ev;         /**< Inter-orbital spin-orbit / hybridization hopping (eV) */
    double onsite_split_ev;       /**< Crystal-field orbital splitting (eV) */
    double gruneisen_beta;        /**< Harrison exponential hopping-strain coupling beta */
    double deform_pot_ev;         /**< Hydrostatic deformation potential D (eV) */
    double strain_xx;             /**< Continuum normal strain eps_xx */
    double strain_yy;             /**< Continuum normal strain eps_yy */
    double strain_zz;             /**< Continuum normal strain eps_zz */
    double strain_xy;             /**< Continuum shear strain eps_xy */
    double temp_k;                /**< Local lattice temperature T (K) */
    double temp_ref_k;            /**< Reference temperature T_ref (K) */
    double alpha_thermal_ev_k;    /**< Thermo-electronic onsite shift (eV/K) */
} UlgCrystalStrainSpec;

/** Report from live MoonLab `moonlab_wannier90_parse_hr_dat` + Bloch Hermiticity audit. */
typedef struct UlgWannierAuditReport {
    size_t num_wann;
    size_t num_terms;
    double max_bloch_hermiticity_err; /**< max_{k} ||H(k) - H(k)^dagger||_max */
    double strained_hop_x_ev;
    double strained_hop_y_ev;
    double trace_h_gamma_ev;
    double frobenius_h_gamma_ev;
} UlgWannierAuditReport;

/** Report from live SbNN `skyrmion_bdg2d_build_with_disorder` + spectral shift audit. */
typedef struct UlgDisorderBdgReport {
    int    dim_bdg;                   /**< 4 * Lx * Ly */
    double disorder_rms_ev;           /**< RMS of exported MD W(r) = delta_mu */
    double disorder_max_abs_ev;       /**< max |delta_mu(r)| */
    double clean_hermiticity_err;     /**< ||H_clean - H_clean^dagger||_max */
    double disorder_hermiticity_err;  /**< ||H_dis - H_dis^dagger||_max */
    double ham_frobenius_shift;       /**< ||H_dis - H_clean||_F */
    double max_eval_shift;            /**< max_i |E_dis[i] - E_clean[i]| */
    double particle_hole_sym_err;     /**< max_i |E_dis[i] + E_dis[dim-1-i]| */
} UlgDisorderBdgReport;

/** Populate physically consistent defaults for a strained 2-orbital quantum material. */
UlgCrystalStrainSpec ulg_crystal_strain_spec_default(void);

/**
 * Emit a valid Wannier90 `*_hr.dat` tight-binding Hamiltonian string from ULG crystal
 * and thermal strain fields. Caller must `free()` the returned NUL-terminated buffer.
 */
char* ulg_wannier_format_hr_dat_alloc(const UlgCrystalStrainSpec* spec);

/**
 * Parse a Wannier90 `*_hr.dat` buffer through LIVE MoonLab `moonlab_wannier90_parse_hr_dat`,
 * construct Bloch Hamiltonians H(k) on a Brillouin-zone sample set, verify exact
 * Hermiticity `||H(k) - H(k)^dagger|| < 1e-12`, and return diagnostic metrics.
 */
int ulg_wannier_export_and_audit_moonlab(
    const UlgCrystalStrainSpec* spec,
    char** out_hr_dat_text,
    UlgWannierAuditReport* out_report
);

/**
 * Export per-site MD chemical-potential disorder W(r) (`delta_mu`) from a 2D ULG
 * atomic displacement field `disp_xy` [2 * Lx * Ly] and local temperature field
 * `temp_k` [Lx * Ly]. Output `delta_mu_out` [Lx * Ly] is mean-centered.
 */
int ulg_md_export_chemical_disorder(
    int Lx,
    int Ly,
    const double* disp_xy,
    const double* temp_k,
    double deform_pot_ev,
    double alpha_thermal_ev_k,
    double temp_ref_k,
    double* delta_mu_out
);

/**
 * Feed exported MD chemical-potential disorder `delta_mu` directly into LIVE SbNN
 * `skyrmion_bdg2d_build_with_disorder` (and clean reference `skyrmion_bdg2d_build`),
 * verify Hermiticity, diagonalize via `skyrmion_bdg2d_diagonalise`, and measure
 * spectral + Hamiltonian disorder shifts.
 */
int ulg_bdg_audit_with_md_disorder(
    const skyrmion_bdg2d_params_t* params,
    const double* mag_field,
    const double* delta_mu,
    UlgDisorderBdgReport* out_report
);

#ifdef __cplusplus
}
#endif

#endif /* ULG_CORE_BRIDGES_ULG_WANNIER_EXPORT_H */

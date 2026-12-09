/* Emitted by ULG 2.0 Eshkol Law-Kernel Multi-Target Emitter (-std=c99 -ffp-contract=off) */
#ifndef ULG_EMITTED_MPM_C99_H
#define ULG_EMITTED_MPM_C99_H
#include <math.h>
#include <stdint.h>

static inline double eshkol_iso_pressure_f64(double J, double k_vol) {
  return ((k_vol * (J - 1.0)) * J);
}

static inline double eshkol_iso_stiffness_f64(double J, double k_vol) {
  return ((k_vol * J) + (k_vol * (J - 1.0)));
}

static inline double eshkol_tait_pressure_f64(double j_val, double stiffnessPa, double gamma) {
  return (stiffnessPa * (pow((1.0 / j_val), gamma) - 1.0));
}

static inline double eshkol_stefan_melt_f64(double h_spec, double h_sol, double dh_fus) {
  return fmin(1.0, fmax(0.0, ((h_spec - h_sol) / dh_fus)));
}

static inline double eshkol_fourier_alpha_f64(double k_th, double rho0, double cp_mat, double dt, double dx_min) {
  return fmin(0.20000000000000001, fmax(0.0, (2.0 * (((k_th / (rho0 * cp_mat)) * dt) / (dx_min * dx_min)))));
}

static inline double eshkol_rep_mass_f64(double mass_phys, double rep_count) {
  return (mass_phys * fmax(1.0, rep_count));
}

#endif /* ULG_EMITTED_MPM_C99_H */

/* Emitted by ULG 2.0 Eshkol Law-Kernel Multi-Target Emitter (-std=c99 -ffp-contract=off) */
#ifndef ULG_EMITTED_MPM_C99_H
#define ULG_EMITTED_MPM_C99_H
#include <math.h>
#include <stdint.h>

static inline double eshkol_iso_pressure_f64(double J, double k_vol) {
  return (k_vol * ((J - 1.0) * J));
}

static inline double eshkol_iso_stiffness_f64(double J, double k_vol) {
  return (k_vol * (J + (J - 1.0)));
}

#endif /* ULG_EMITTED_MPM_C99_H */

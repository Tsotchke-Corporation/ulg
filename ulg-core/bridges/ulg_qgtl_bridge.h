/**
 * @file ulg_qgtl_bridge.h
 * @brief Direct Compiled QGTL Integration Bridge linking QGTL's exact headers &
 *        `geometric_compose_qgt` convention (`Q_mu_nu = g_mu_nu - i F_mu_nu / 2`,
 *        `QFI = 4 g`, `C = (1 / 2pi) int F_xy d^2k`).
 */

#ifndef ULG_CORE_BRIDGES_ULG_QGTL_BRIDGE_H
#define ULG_CORE_BRIDGES_ULG_QGTL_BRIDGE_H

#include "quantum_geometric/core/geometric_conventions.h"
#include "quantum_geometric/core/quantum_geometric_types.h"
#include "quantum_geometric/core/quantum_geometric_curvature.h"
#include "quantum_geometric/core/quantum_geometric_metric.h"

#include <complex.h>
#include <stddef.h>

#ifdef __cplusplus
extern "C" {
#endif

/** Callback evaluating a normalized pure quantum state |psi(params)> in C^hilbert_dim. */
typedef int (*UlgStateEvalFn)(
    const double* params,
    size_t param_dim,
    size_t hilbert_dim,
    double _Complex* psi_out,
    void* user_data
);

/** Local Quantum Geometric Tensor point result backed by QGTL structs. */
typedef struct UlgQgtPointResult {
    double       g_metric[4];         /**< 2x2 Fubini-Study metric g_mu_nu = Re Q_mu_nu */
    double       berry_curvature[4];  /**< 2x2 Berry curvature F_mu_nu = -2 Im Q_mu_nu */
    double       qfi[4];              /**< 2x2 Quantum Fisher Information QFI = 4 g */
    ComplexFloat qgt_composed[4];     /**< QGTL geometric_compose_qgt(g, F) = g - i F/2 */
    double       compose_max_err;     /**< max |Q_composed - Q_direct| */
} UlgQgtPointResult;

/** Global Brillouin-zone / Bloch-sphere topological integral result. */
typedef struct UlgQgtSurfaceResult {
    double berry_flux;                /**< int F_01 d^2lambda */
    double chern_raw;                 /**< qgt_chern_from_flux(berry_flux) */
    int    chern_int;                 /**< Rounded quantized Chern integer */
    double integrated_trace_g;        /**< (1 / 2pi) int Tr(g) d^2lambda */
    double max_compose_err;           /**< Worst QGTL geometric_compose_qgt mismatch */
    double max_metric_sym_err;        /**< max |g_01 - g_10| */
    double max_curv_antisym_err;      /**< max |F_01 + F_10| */
} UlgQgtSurfaceResult;

/**
 * Evaluate exact 2-parameter Quantum Geometric Tensor `Q_mu_nu = <d_mu psi|(1-|psi><psi|)|d_nu psi>`,
 * populate QGTL `quantum_geometric_metric_t` (`GEOMETRIC_METRIC_FUBINI_STUDY`) and
 * `quantum_geometric_curvature_t` (`GEOMETRIC_CURVATURE_BERRY`), and invoke QGTL's
 * compiled `geometric_compose_qgt` to verify `Q = g - i F / 2` and `QFI = 4 g`.
 */
qgt_error_t ulg_qgtl_eval_point_2d(
    UlgStateEvalFn state_fn,
    void* user_data,
    size_t hilbert_dim,
    double p0,
    double p1,
    double step_h,
    UlgQgtPointResult* out
);

/**
 * Compute exact QGT, Fubini-Study metric, Berry curvature, and quantized Chern number
 * for the 2-band Qi-Wu-Zhang (QWZ) Chern insulator H(k) = -d(k) . sigma,
 * d(k) = (sin kx, sin ky, m + cos kx + cos ky):
 *   m = -1.0 -> C = -1,  m = +1.0 -> C = +1,  m = +3.0 -> C = 0.
 */
qgt_error_t ulg_qgtl_qwz_chern_insulator(
    double mass_m,
    size_t nk_grid,
    UlgQgtSurfaceResult* out
);

/**
 * Compute exact QGT, Fubini-Study metric, QFI, Berry curvature, and sphere Chern number
 * for a Bloch-sphere spin-1/2 state |psi_-(theta, phi)> = (sin(theta/2), -e^{i phi} cos(theta/2)):
 *   g_{theta,theta} = 1/4, g_{phi,phi} = sin^2(theta)/4, QFI_{theta,theta} = 1.0,
 *   Berry curvature integral = +2*pi, Chern = +1.
 */
qgt_error_t ulg_qgtl_bloch_spin_half(
    double sample_theta,
    double sample_phi,
    size_t n_theta,
    size_t n_phi,
    UlgQgtPointResult* out_point,
    UlgQgtSurfaceResult* out_sphere
);

#ifdef __cplusplus
}
#endif

#endif /* ULG_CORE_BRIDGES_ULG_QGTL_BRIDGE_H */

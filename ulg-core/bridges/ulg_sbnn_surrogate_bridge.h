/**
 * @file ulg_sbnn_surrogate_bridge.h
 * @brief Conservation-Bounded Physics Surrogate & Representative-Sampling Gate
 *        compiled directly with real SbNN C11 sources (`neural_operator.c`,
 *        `fft.c`, `torque_net.c`, `llg.c`).
 *
 * Implements:
 *   1. 1D & 2D Fourier Neural Operator (FNO) continuum surrogates (`fno_layer_*`,
 *      `fno_layer_2d_*`) wrapped in a fail-closed conservation-projection gate:
 *        - Exact mass conservation projection (`|dM| / M0 = 0`)
 *        - Exact momentum conservation projection (`|dP| / |P0| < 1e-13`)
 *        - Deterministic fail-closed fallback (`ULG_SURROGATE_FALLBACK_EXACT`)
 *          whenever energy residual exceeds `eps_energy` or representative
 *          exact-sample check fails or any non-finite value appears.
 *   2. 9-term SO(3)-covariant `torque_net_forward` + 4th-order Runge-Kutta
 *      `llg_rk4_step` spintronic / magnetic continuum bridge with unit-spin
 *      conservation (`||S_i|| = 1`), equivariance/time-reversal verification,
 *      and fail-closed energy-residual / Lyapunov stability gating.
 */

#ifndef ULG_CORE_BRIDGES_ULG_SBNN_SURROGATE_BRIDGE_H
#define ULG_CORE_BRIDGES_ULG_SBNN_SURROGATE_BRIDGE_H

#include "equivariant_gnn/torque_net.h"
#include "llg/llg.h"
#include "neural_operator/neural_operator.h"

#include <stdbool.h>
#include <stddef.h>

#ifdef __cplusplus
extern "C" {
#endif

/** Deterministic decision returned by every conservation-bounded surrogate gate. */
typedef enum UlgSurrogateGateDecision {
    ULG_SURROGATE_ACCEPT         = 0,  /**< Passed projection, sampling & energy bounds */
    ULG_SURROGATE_FALLBACK_EXACT = 1,  /**< Fail-closed: caller MUST execute exact solver */
    ULG_SURROGATE_ERR_INVALID    = -1  /**< Invalid / NULL arguments */
} UlgSurrogateGateDecision;

/** Failure reason bitmask when decision == ULG_SURROGATE_FALLBACK_EXACT. */
typedef enum UlgSurrogateRejectReason {
    ULG_REJECT_NONE                = 0,
    ULG_REJECT_NON_FINITE          = 1 << 0,
    ULG_REJECT_NON_POSITIVE_MASS   = 1 << 1,
    ULG_REJECT_MASS_DRIFT          = 1 << 2,
    ULG_REJECT_MOMENTUM_DRIFT      = 1 << 3,
    ULG_REJECT_ENERGY_RESIDUAL     = 1 << 4,
    ULG_REJECT_SAMPLE_DISCREPANCY  = 1 << 5,
    ULG_REJECT_SPIN_NORM_DRIFT     = 1 << 6,
    ULG_REJECT_EQUIVARIANCE_DRIFT  = 1 << 7,
    ULG_REJECT_ENERGY_INCREASE     = 1 << 8
} UlgSurrogateRejectReason;

/** Conservation & energy-residual gate configuration. */
typedef struct UlgSurrogateGateConfig {
    double eps_energy;          /**< Max relative energy residual before fail-closed fallback */
    double eps_sample;          /**< Max relative L2 error on representative sample cells (if provided) */
    double sound_speed;         /**< Reference acoustic speed c_s for continuum internal energy (m/s) */
    double rho_ref;             /**< Reference density rho_ref (kg/m^3) */
    double energy_exact_ref;    /**< Optional exact reference energy (> 0 overrides E_curr) */
    size_t sample_stride;       /**< Stride for representative sample check (0 = disabled) */
} UlgSurrogateGateConfig;

/** Diagnostic telemetry emitted by the continuum FNO conservation gate. */
typedef struct UlgSurrogateGateReport {
    UlgSurrogateGateDecision decision;
    unsigned int             reject_flags;
    double                   mass_before;
    double                   mass_raw_pred;
    double                   mass_after;
    double                   rel_mass_err;
    double                   mom_before;
    double                   mom_raw_pred;
    double                   mom_after;
    double                   rel_mom_err;
    double                   energy_ref;
    double                   energy_after;
    double                   rel_energy_err;
    double                   sample_rel_l2_err;
    size_t                   samples_checked;
} UlgSurrogateGateReport;

/** 1D continuum FNO surrogate pairing density + momentum spectral operators. */
typedef struct UlgFno1dSurrogate {
    int          n;
    int          num_modes;
    fno_layer_t* rho_op;
    fno_layer_t* mom_op;
} UlgFno1dSurrogate;

/** 2D continuum FNO surrogate wrapping SbNN's 2D radix-2 FFT spectral layer. */
typedef struct UlgFno2dSurrogate {
    int             nx;
    int             ny;
    int             num_modes_x;
    int             num_modes_y;
    fno_layer_2d_t* field_op;
} UlgFno2dSurrogate;

/** Spintronic TorqueNet + LLG RK4 step configuration. */
typedef struct UlgSpinSurrogateConfig {
    torque_net_params_t torque_params;
    double              gamma;            /**< Gyromagnetic ratio (rad/(T*s)) */
    double              alpha;            /**< Gilbert damping (>= 0 for dissipative stability) */
    double              dt;               /**< RK4 timestep (s) */
    double              b_ext[3];         /**< Uniform external Zeeman magnetic field (T) */
    int                 n_steps;          /**< Number of RK4 steps to execute */
    double              eps_energy;       /**< Max allowed energy residual / upward drift */
    bool                enforce_t_odd;    /**< Zero t-even weights {w0,w2,w5,w7} before stepping */
} UlgSpinSurrogateConfig;

/** Diagnostic telemetry emitted by the spintronic TorqueNet + LLG gate. */
typedef struct UlgSpinSurrogateReport {
    UlgSurrogateGateDecision decision;
    unsigned int             reject_flags;
    double                   energy_before;
    double                   energy_after;
    double                   rel_energy_change;
    double                   max_unit_spin_err;
    double                   so3_equivariance_residual;
    double                   time_reversal_residual;
    double                   avg_mz_before;
    double                   avg_mz_after;
} UlgSpinSurrogateReport;

/* ---- 1D FNO Continuum Surrogate API ---- */
UlgFno1dSurrogate* ulg_sbnn_fno1d_create(int n, int num_modes);
void               ulg_sbnn_fno1d_free(UlgFno1dSurrogate* s);

int ulg_sbnn_fno1d_fit(
    UlgFno1dSurrogate* s,
    const double* rho_in_batch,
    const double* rho_out_batch,
    const double* mom_in_batch,
    const double* mom_out_batch,
    int num_pairs,
    double reg
);

UlgSurrogateGateDecision ulg_sbnn_fno1d_predict_gated(
    const UlgFno1dSurrogate* s,
    const double* rho_curr,
    const double* mom_curr,
    const double* exact_sample_rho,  /* Optional representative exact check, may be NULL */
    const double* exact_sample_mom,  /* Optional representative exact check, may be NULL */
    const UlgSurrogateGateConfig* cfg,
    double* rho_out,
    double* mom_out,
    UlgSurrogateGateReport* report
);

/* ---- 2D FNO Continuum Surrogate API ---- */
UlgFno2dSurrogate* ulg_sbnn_fno2d_create(int nx, int ny, int num_modes_x, int num_modes_y);
void               ulg_sbnn_fno2d_free(UlgFno2dSurrogate* s);

UlgSurrogateGateDecision ulg_sbnn_fno2d_predict_gated(
    const UlgFno2dSurrogate* s,
    const double* field_curr,
    double eps_energy,
    double* field_out,
    UlgSurrogateGateReport* report
);

/* ---- Spintronic 9-Term SO(3)-Covariant TorqueNet + LLG RK4 Gate API ---- */
UlgSurrogateGateDecision ulg_sbnn_spin_step_gated(
    const torque_net_graph_t* graph,
    const UlgSpinSurrogateConfig* cfg,
    double* m_spins_inout, /* [3 * graph->num_nodes], mutated ONLY on ACCEPT */
    UlgSpinSurrogateReport* report
);

const char* ulg_surrogate_decision_string(UlgSurrogateGateDecision d);

#ifdef __cplusplus
}
#endif

#endif /* ULG_CORE_BRIDGES_ULG_SBNN_SURROGATE_BRIDGE_H */

/**
 * @file ulg_noise_channel_bridge.h
 * @brief ULG 3D Thermal/EM Crosstalk -> Live MoonLab GKSL Lindblad Open-Systems Decay
 *        -> Live `libirrep` `[[72, 12, 6]]` Bivariate-Bicycle QEC BP+OSD-0 Bridge.
 */

#ifndef ULG_CORE_BRIDGES_ULG_NOISE_CHANNEL_BRIDGE_H
#define ULG_CORE_BRIDGES_ULG_NOISE_CHANNEL_BRIDGE_H

#include "algorithms/dynamics/open_systems.h"

#include <irrep/bivariate_bicycle.h>
#include <irrep/bp_decoder.h>
#include <irrep/css_code.h>

#include <stddef.h>
#include <stdint.h>

#ifdef __cplusplus
extern "C" {
#endif

/** ULG physical 3D thermal + Joule + stray-EM environment around qubit sites. */
typedef struct UlgQubitThermalEmEnv {
    double temp_k;                     /**< Cryostat / lattice temperature T(r) (K) */
    double joule_flux_w_m3;            /**< Local Joule heating density (W/m^3) */
    double thermal_resistance_k_m3_w;  /**< Local thermal impedance mapping W/m^3 -> K */
    double stray_b_tesla;              /**< Stray EM crosstalk magnetic field |B_stray| (T) */
    double qubit_freq_ghz;             /**< Qubit 0->1 frequency (GHz) */
    double anharmonicity_ghz;          /**< Transmon anharmonicity |alpha| (GHz) */
    double gate_time_s;                /**< Physical gate cycle duration (s) */
    double t1_base_s;                  /**< Zero-temp dielectric/Purcell T1 baseline (s) */
    double tphi_base_s;                /**< Baseline pure dephasing T_phi (s) */
    double flux_dephase_hz_per_t;      /**< Stray-field pure-dephasing rate coeff (Hz/T) */
    double zz_coupling_hz_per_t;       /**< Stray-EM ZZ crosstalk coeff (Hz/T) */
} UlgQubitThermalEmEnv;

/** Physical open-system noise parameters derived via live MoonLab Lindblad evolution. */
typedef struct UlgPhysicalNoiseParams {
    double t_eff_k;                    /**< Effective local temperature incl. Joule load (K) */
    double n_thermal;                  /**< Bose-Einstein thermal photon occupation */
    double t1_s;                       /**< Effective energy relaxation time T1 (s) */
    double t2_s;                       /**< Effective dephasing time T2 <= 2*T1 (s) */
    double gamma_1_hz;                 /**< 1 / T1 (s^-1) */
    double gamma_phi_hz;               /**< Pure dephasing rate >= 0 (s^-1) */
    double p_depol;                    /**< Lindblad-derived Pauli depolarizing error per gate */
    double p_zz;                       /**< Stray-EM ZZ crosstalk error per gate */
    double p_leak;                     /**< Thermal leakage error probability per gate */
    double p_phys_effective;           /**< Combined effective physical error rate fed to QEC */
    double lindblad_trace_err;         /**< |Tr(rho_out) - 1| from live moonlab_lindblad_evolve */
    double lindblad_coherence_ratio;   /**< 2 * |rho_+(t_gate)[0,1]| */
} UlgPhysicalNoiseParams;

/** Live `libirrep` [[72, 12, 6]] BB qLDPC QEC evaluation telemetry. */
typedef struct UlgQecEvalReport {
    int    code_n;                     /**< 72 physical qubits */
    int    code_k;                     /**< 12 logical qubits */
    int    code_m_x;                   /**< 36 X checks */
    int    code_m_z;                   /**< 36 Z checks */
    int    css_orthogonality_ok;       /**< 1 iff irrep_css_code_verify == IRREP_OK */
    double p_phys_input;               /**< Physical error rate fed to BP+OSD-0 */
    size_t num_trials;                 /**< Monte Carlo shots decoded */
    size_t trials_with_errors;         /**< Shots with >= 1 physical error injected */
    size_t syndrome_matches;           /**< Shots where H_Z * e_hat == syndrome exactly */
    size_t bp_converged_count;         /**< Shots converged by pure min-sum BP */
    size_t osd0_fallback_count;        /**< Shots resolved via OSD-0 postprocess */
    size_t logical_failures;           /**< Shots with non-trivial logical error (r not in Im(H_X^T)) */
    double syndrome_match_rate;        /**< syndrome_matches / num_trials */
    double logical_error_rate;         /**< logical_failures / num_trials */
    double error_suppression_ratio;    /**< p_phys_input / max(logical_error_rate, 1/num_trials) */
} UlgQecEvalReport;

/** Populate cryogenic superconducting qubit environment defaults (T = 15 mK). */
UlgQubitThermalEmEnv ulg_qubit_env_default_cryo(void);

/**
 * Derive physical qubit noise parameters `(T1, T2, p_depol, p_ZZ, p_leak)` from ULG
 * 3D thermal/Joule/EM fields using LIVE MoonLab `moonlab_lindblad_evolve`.
 * Strictly enforces `T2 <= 2 * T1` and CPTP trace preservation.
 */
int ulg_noise_channel_from_env(
    const UlgQubitThermalEmEnv* env,
    UlgPhysicalNoiseParams* out
);

/**
 * Feed physical noise parameters directly into LIVE `libirrep` `[[72, 12, 6]]`
 * IBM Bivariate Bicycle code (`irrep_bb_code_ibm_72_12_6`, `irrep_css_code_verify`,
 * `irrep_bp_compute_syndrome`, `irrep_bp_osd_decode`) and measure exact syndrome
 * decoding convergence and logical error suppression.
 */
int ulg_qec_eval_bb72_under_noise(
    const UlgPhysicalNoiseParams* noise,
    size_t num_trials,
    int max_bp_iters,
    uint64_t seed,
    UlgQecEvalReport* out
);

#ifdef __cplusplus
}
#endif

#endif /* ULG_CORE_BRIDGES_ULG_NOISE_CHANNEL_BRIDGE_H */

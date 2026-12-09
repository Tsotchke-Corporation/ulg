/**
 * @file ulg_noise_channel_bridge.h
 * @brief ULG 3D Thermal/EM Crosstalk -> Live MoonLab GKSL Lindblad Open-Systems Decay
 *        -> Live `libirrep` Full QEC Code Family (BB 72/144/288, Surface d=3/5,
 *           Color Steane [[7,1,3]] & Hex [[19,1,5]], HGP [[13,1,3]]) +
 *           Live TensorCore (`tc_gemm` + `tc_eigh_f64`) Learned Neural LLR Decoder!
 */

#ifndef ULG_CORE_BRIDGES_ULG_NOISE_CHANNEL_BRIDGE_H
#define ULG_CORE_BRIDGES_ULG_NOISE_CHANNEL_BRIDGE_H

#include "algorithms/dynamics/open_systems.h"

#include <irrep/bivariate_bicycle.h>
#include <irrep/bp_decoder.h>
#include <irrep/color_code.h>
#include <irrep/color_codes_2d.h>
#include <irrep/css_code.h>
#include <irrep/hypergraph_product.h>
#include <irrep/surface_code.h>

#include <stddef.h>
#include <stdint.h>

#ifdef __cplusplus
extern "C" {
#endif

/** Supported live `libirrep` CSS QEC code families. */
typedef enum UlgQecCodeFamily {
    ULG_QEC_BB_72_12_6        = 0, /**< IBM Bivariate Bicycle [[72, 12, 6]] */
    ULG_QEC_BB_144_12_12      = 1, /**< IBM Bivariate Bicycle [[144, 12, 12]] */
    ULG_QEC_BB_288_12_18      = 2, /**< IBM Bivariate Bicycle [[288, 12, 18]] */
    ULG_QEC_SURFACE_D3        = 3, /**< Rotated Planar Surface Code [[9, 1, 3]] */
    ULG_QEC_SURFACE_D5        = 4, /**< Rotated Planar Surface Code [[25, 1, 5]] */
    ULG_QEC_COLOR_STEANE_7    = 5, /**< Triangular Color Code Steane [[7, 1, 3]] */
    ULG_QEC_COLOR_HEX_19      = 6, /**< 6.6.6 Honeycomb Color Code [[19, 1, 5]] */
    ULG_QEC_HGP_REP3_13       = 7  /**< Hypergraph Product [[13, 1, 3]] */
} UlgQecCodeFamily;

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

/** Live `libirrep` CSS QEC evaluation telemetry. */
typedef struct UlgQecEvalReport {
    UlgQecCodeFamily family;
    char   code_name[48];
    int    code_n;                     /**< Physical qubits n */
    int    code_k;                     /**< Logical qubits k = n - rank(H_X) - rank(H_Z) */
    int    code_m_x;                   /**< X checks */
    int    code_m_z;                   /**< Z checks */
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

/** Telemetry from live TensorCore (`tc_gemm` + `tc_eigh_f64`) learned syndrome LLR decoder. */
typedef struct UlgQecLearnedDecoderReport {
    UlgQecCodeFamily family;
    char   code_name[48];
    char   tc_device_name[128];
    int    code_n;
    int    code_k;
    int    code_m_z;
    int    hidden_dim;
    size_t train_samples;
    size_t eval_trials;
    double p_phys_input;
    double ridge_lambda;
    double tc_eigh_residual;           /**< FP64 `tc_eigh_f64` residual during spectral ridge solve (< 1e-12) */
    int    tc_gemm_calls;              /**< Live `tc_gemm` invocations for neural feature & LLR inference */
    double train_llr_mse;              /**< Training MSE on qubit error probability / LLR target */
    size_t baseline_logical_failures;  /**< Static BP+OSD-0 logical failures on identical test shots */
    size_t learned_logical_failures;   /**< Neural-LLR + BP+OSD-0 logical failures on identical shots */
    size_t learned_syndrome_matches;   /**< Exact syndrome matches H_Z * e_hat == s */
    double baseline_logical_error_rate;
    double learned_logical_error_rate;
    double learned_syndrome_match_rate;
    double learned_error_suppression;
} UlgQecLearnedDecoderReport;

/** Populate cryogenic superconducting qubit environment defaults (T = 15 mK). */
UlgQubitThermalEmEnv ulg_qubit_env_default_cryo(void);

/** Return human-readable name for any `UlgQecCodeFamily`. */
const char* ulg_qec_family_name(UlgQecCodeFamily family);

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
 * Build and verify ANY supported `libirrep` CSS QEC family (`irrep_css_code_verify`),
 * computing exact logical qubit count `k = n - rank(H_X) - rank(H_Z)`.
 * Caller frees `out_code` via `irrep_css_code_free`.
 */
int ulg_qec_build_code_family(
    UlgQecCodeFamily family,
    irrep_css_code_t* out_code,
    int* out_k
);

/**
 * Feed physical noise parameters directly into ANY `libirrep` QEC family
 * (BB 72/144/288, Surface d=3/5, Color Steane/Hex19, HGP 13) and measure exact
 * CSS verification, syndrome decoding convergence, and logical error suppression.
 */
int ulg_qec_eval_family_under_noise(
    UlgQecCodeFamily family,
    const UlgPhysicalNoiseParams* noise,
    size_t num_trials,
    int max_bp_iters,
    uint64_t seed,
    UlgQecEvalReport* out
);

/** Backward-compatible entry point for IBM [[72, 12, 6]] BB code. */
int ulg_qec_eval_bb72_under_noise(
    const UlgPhysicalNoiseParams* noise,
    size_t num_trials,
    int max_bp_iters,
    uint64_t seed,
    UlgQecEvalReport* out
);

/**
 * Live TensorCore-backed (`tc_gemm` + `tc_eigh_f64`) learned neural syndrome decoder
 * (`TRANSFORMER`/`MAMBA` neural LLR refinement path feeding `irrep_bp_decode_with_llrs`
 * + `irrep_osd0_decode`, replacing static MWPM fallback).
 *
 * Trains a two-layer neural syndrome-to-LLR residual model using live `tc_gemm`
 * projections and exact FP64 spectral ridge regression via live `tc_eigh_f64`, then
 * evaluates side-by-side against static BP+OSD-0 on identical noise realizations.
 */
int ulg_qec_learned_decoder_train_and_eval(
    UlgQecCodeFamily family,
    const UlgPhysicalNoiseParams* noise,
    size_t train_samples,
    size_t eval_trials,
    int hidden_dim,
    int max_bp_iters,
    uint64_t seed,
    UlgQecLearnedDecoderReport* out
);

#ifdef __cplusplus
}
#endif

#endif /* ULG_CORE_BRIDGES_ULG_NOISE_CHANNEL_BRIDGE_H */

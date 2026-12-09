/**
 * @file ulg_noise_channel_bridge.c
 * @brief ULG 3D Thermal/EM Crosstalk -> Live MoonLab Lindblad Open Systems ->
 *        Live `libirrep` `[[72, 12, 6]]` Bivariate-Bicycle QEC BP+OSD-0 Bridge.
 */

#include "ulg_noise_channel_bridge.h"

#include <complex.h>
#include <math.h>
#include <stdlib.h>
#include <string.h>

#ifndef M_PI
#define M_PI 3.14159265358979323846
#endif

static const double ULG_H_JS  = 6.62607015e-34;
static const double ULG_KB_JK = 1.380649e-23;

UlgQubitThermalEmEnv ulg_qubit_env_default_cryo(void) {
    UlgQubitThermalEmEnv env;
    memset(&env, 0, sizeof(env));
    env.temp_k = 0.015;                   /* 15 mK dilution fridge mixing chamber */
    env.joule_flux_w_m3 = 5.0e2;          /* Quiet cryo control-line dissipation */
    env.thermal_resistance_k_m3_w = 2.0e-6;
    env.stray_b_tesla = 1.0e-7;           /* 0.1 uT residual stray EM crosstalk */
    env.qubit_freq_ghz = 5.0;             /* 5.0 GHz transmon */
    env.anharmonicity_ghz = 0.25;         /* 250 MHz anharmonicity */
    env.gate_time_s = 50.0e-9;            /* 50 ns gate cycle */
    env.t1_base_s = 120.0e-6;             /* 120 us T1 baseline */
    env.tphi_base_s = 180.0e-6;           /* 180 us pure dephasing baseline */
    env.flux_dephase_hz_per_t = 4.0e9;    /* 4 GHz / T stray flux sensitivity */
    env.zz_coupling_hz_per_t = 1.5e9;     /* 1.5 GHz / T stray EM ZZ crosstalk */
    return env;
}

static double bose_einstein_occ(double x) {
    static const double ULG_MAX_THERMAL_OCC = 1.0e12;
    if (!isfinite(x) || x <= 0.0) return ULG_MAX_THERMAL_OCC;
    if (x > 500.0) return 0.0;
    double n = (x < 1.0e-12) ? (1.0 / fmax(x, 1.0e-15) - 0.5) : (1.0 / expm1(x));
    if (!isfinite(n) || n > ULG_MAX_THERMAL_OCC) return ULG_MAX_THERMAL_OCC;
    if (n < 0.0) return 0.0;
    return n;
}

int ulg_noise_channel_from_env(
    const UlgQubitThermalEmEnv* env,
    UlgPhysicalNoiseParams* out
) {
    if (!env || !out ||
        !isfinite(env->temp_k) || env->temp_k <= 0.0 ||
        !isfinite(env->joule_flux_w_m3) || env->joule_flux_w_m3 < 0.0 ||
        !isfinite(env->thermal_resistance_k_m3_w) || env->thermal_resistance_k_m3_w < 0.0 ||
        !isfinite(env->stray_b_tesla) || env->stray_b_tesla < 0.0 ||
        !isfinite(env->qubit_freq_ghz) || env->qubit_freq_ghz <= 0.0 ||
        !isfinite(env->anharmonicity_ghz) || env->anharmonicity_ghz <= 0.0 ||
        !isfinite(env->gate_time_s) || env->gate_time_s <= 0.0 ||
        !isfinite(env->t1_base_s) || env->t1_base_s <= 0.0 ||
        !isfinite(env->tphi_base_s) || env->tphi_base_s <= 0.0 ||
        !isfinite(env->flux_dephase_hz_per_t) || env->flux_dephase_hz_per_t < 0.0 ||
        !isfinite(env->zz_coupling_hz_per_t) || env->zz_coupling_hz_per_t < 0.0) {
        return -1;
    }
    memset(out, 0, sizeof(*out));

    const double t_eff = env->temp_k + env->joule_flux_w_m3 * env->thermal_resistance_k_m3_w;
    if (!isfinite(t_eff) || t_eff <= 0.0) return -1;
    const double f_hz = env->qubit_freq_ghz * 1.0e9;
    const double x_be = (ULG_H_JS * f_hz) / (ULG_KB_JK * t_eff);
    const double n_th = bose_einstein_occ(x_be);

    /* BCS-like thermal quasiparticle relaxation overhead (Al gap ~ 1.2 K, T_c ~ 1.2 K -> Delta/k_B ~ 2.1 K) */
    const double qp_arg = 2.1 / t_eff;
    const double gamma_qp = (qp_arg > 500.0) ? 0.0 : (2.5e7 * exp(-qp_arg));

    const double gamma_1 = (1.0 / env->t1_base_s) * (1.0 + 2.0 * n_th) + gamma_qp;
    if (!isfinite(gamma_1) || gamma_1 <= 0.0) return -1;
    const double t1_s = 1.0 / gamma_1;

    /* Pure dephasing from baseline + stray EM flux noise + thermal photon shot noise */
    const double gamma_phi_flux = env->flux_dephase_hz_per_t * env->stray_b_tesla;
    const double gamma_phi_th = 4.0e5 * n_th;
    const double gamma_phi = (1.0 / env->tphi_base_s) + gamma_phi_flux + gamma_phi_th;
    if (!isfinite(gamma_phi) || gamma_phi < 0.0) return -1;

    /* Strictly enforce T2 <= 2 * T1 because gamma_2 = gamma_1 / 2 + gamma_phi with gamma_phi >= 0 */
    const double gamma_2 = 0.5 * gamma_1 + gamma_phi;
    if (!isfinite(gamma_2) || gamma_2 <= 0.0) return -1;
    double t2_s = 1.0 / gamma_2;
    if (t2_s > 2.0 * t1_s) t2_s = 2.0 * t1_s;

    /* Build rotating-frame 2x2 Hamiltonian H = 0 and GKSL Lindblad collapse operators */
    const double _Complex H_rot[4] = { 0.0, 0.0, 0.0, 0.0 };
    const double rate_down = gamma_1 * (1.0 + n_th);
    const double rate_up   = gamma_1 * n_th;
    const double rate_phi  = 0.5 * gamma_phi;
    if (!isfinite(rate_down) || rate_down < 0.0 ||
        !isfinite(rate_up) || rate_up < 0.0 ||
        !isfinite(rate_phi) || rate_phi < 0.0) {
        return -1;
    }

    double _Complex L_down[4] = { 0.0, sqrt(rate_down), 0.0, 0.0 };
    double _Complex L_up[4]   = { 0.0, 0.0, sqrt(rate_up), 0.0 };
    double _Complex L_phi[4]  = { sqrt(rate_phi), 0.0, 0.0, -sqrt(rate_phi) };
    const double _Complex* ops[3] = { L_down, L_up, L_phi };

    size_t n_steps = 40u;
    const double max_rate_dt = (rate_down + rate_up + 2.0 * rate_phi) * env->gate_time_s;
    if (!isfinite(max_rate_dt)) return -1;
    if (max_rate_dt > 10.0) {
        double needed = ceil(4.0 * max_rate_dt);
        if (!isfinite(needed) || needed > 4096.0) return -1;
        if ((size_t)needed > n_steps) n_steps = (size_t)needed;
    }
    const double dt = env->gate_time_s / (double)n_steps;

    /* Evolve |+><+| and |1><1| through LIVE MoonLab moonlab_lindblad_evolve */
    const double _Complex rho_plus_in[4] = { 0.5, 0.5, 0.5, 0.5 };
    const double _Complex rho_one_in[4]  = { 0.0, 0.0, 0.0, 1.0 };
    double _Complex rho_plus_out[4] = { 0.0, 0.0, 0.0, 0.0 };
    double _Complex rho_one_out[4]  = { 0.0, 0.0, 0.0, 0.0 };

    if (moonlab_lindblad_evolve(2u, H_rot, ops, 3u, rho_plus_in, dt, n_steps, rho_plus_out) != 0 ||
        moonlab_lindblad_evolve(2u, H_rot, ops, 3u, rho_one_in, dt, n_steps, rho_one_out) != 0) {
        return -1;
    }

    const double tr_plus = creal(rho_plus_out[0] + rho_plus_out[3]);
    const double tr_one  = creal(rho_one_out[0] + rho_one_out[3]);
    const double tr_err  = fmax(fabs(tr_plus - 1.0), fabs(tr_one - 1.0));
    if (!isfinite(tr_err) || tr_err > 1e-6) return -1;

    /* Exact Pauli-twirled amplitude damping + pure dephasing depolarizing mapping:
     *   p_x = p_y = p_relax / 4
     *   p_z = 0.5 * (1 - sqrt(1 - p_relax) * exp(-t / T_phi)) - p_relax / 4
     *   p_depol = p_x + p_y + p_z */
    const double f_pop = fmax(0.0, fmin(1.0, creal(rho_one_out[3])));
    const double f_coh = fmax(0.0, fmin(1.0, 2.0 * cabs(rho_plus_out[1])));
    const double p_relax = fmax(0.0, 1.0 - f_pop);
    const double coh_twirl = fmin(
        f_coh,
        sqrt(fmax(0.0, 1.0 - p_relax)) * exp(-gamma_phi * env->gate_time_s)
    );
    const double p_x = 0.25 * p_relax;
    const double p_y = 0.25 * p_relax;
    const double p_z = fmax(0.0, 0.5 * (1.0 - coh_twirl) - 0.25 * p_relax);
    double p_depol = p_x + p_y + p_z;
    if (p_depol < 0.0) p_depol = 0.0;
    if (p_depol > 0.75) p_depol = 0.75;

    /* Stray-EM ZZ crosstalk probability over gate_time_s */
    const double zz_phase = M_PI * env->zz_coupling_hz_per_t * env->stray_b_tesla * env->gate_time_s;
    if (!isfinite(zz_phase)) return -1;
    const double sin_zz = sin(zz_phase);
    const double p_zz = fmin(0.45, sin_zz * sin_zz);

    /* Thermal leakage to |2> state across (f_01 - |alpha|) transition */
    const double f_12_hz = fmax(0.1e9, (env->qubit_freq_ghz - env->anharmonicity_ghz) * 1.0e9);
    const double x_12 = (ULG_H_JS * f_12_hz) / (ULG_KB_JK * t_eff);
    const double n_12 = bose_einstein_occ(x_12);
    const double p_leak = fmin(0.25, n_12 * (1.0 - exp(-gamma_1 * env->gate_time_s * 4.0)) + 0.05 * n_12);

    double p_phys = p_depol + 0.5 * p_zz + 0.5 * p_leak;
    if (p_phys < 1.0e-5) p_phys = 1.0e-5;
    if (p_phys > 0.40) p_phys = 0.40;

    out->t_eff_k = t_eff;
    out->n_thermal = n_th;
    out->t1_s = t1_s;
    out->t2_s = t2_s;
    out->gamma_1_hz = gamma_1;
    out->gamma_phi_hz = gamma_phi;
    out->p_depol = p_depol;
    out->p_zz = p_zz;
    out->p_leak = p_leak;
    out->p_phys_effective = p_phys;
    out->lindblad_trace_err = tr_err;
    out->lindblad_coherence_ratio = f_coh;
    return 0;
}

/* Deterministic SplitMix64 PRNG for reproducible QEC Monte Carlo verification */
static uint64_t splitmix64_next(uint64_t* state) {
    uint64_t z = (*state += 0x9e3779b97f4a7c15ULL);
    z = (z ^ (z >> 30)) * 0xbf58476d1ce4e5b9ULL;
    z = (z ^ (z >> 27)) * 0x94d049bb133111ebULL;
    return z ^ (z >> 31);
}

static double rng_uniform01(uint64_t* state) {
    return (double)(splitmix64_next(state) >> 11) * (1.0 / 9007199254740992.0);
}

/* Exact F2 row-echelon membership check: returns 1 iff bit-vector `vec` (length n_cols)
 * lies in the F2 rowspace of `H_X`, 0 if not in rowspace, or -1 on invalid args / OOM. */
static int is_in_f2_rowspace(const irrep_parity_matrix_t* H, const int* vec) {
    if (!H || !vec) return -1;
    const int m = H->n_rows;
    const int n = H->n_cols;
    const int nw = H->n_words;
    if (m <= 0 || n <= 0 || nw <= 0) return -1;

    uint64_t* basis = (uint64_t*)calloc((size_t)m * (size_t)nw, sizeof(uint64_t));
    uint64_t* v = (uint64_t*)calloc((size_t)nw, sizeof(uint64_t));
    int* pivot_col = (int*)malloc((size_t)m * sizeof(int));
    if (!basis || !v || !pivot_col) {
        free(basis); free(v); free(pivot_col);
        return -1;
    }

    for (int i = 0; i < n; ++i) {
        if (vec[i] & 1) v[i / 64] |= ((uint64_t)1ULL << (i % 64));
    }

    /* Fast path: zero vector is always in rowspace */
    int any_bit = 0;
    for (int w = 0; w < nw; ++w) if (v[w] != 0ULL) any_bit = 1;
    if (!any_bit) {
        free(basis); free(v); free(pivot_col);
        return 1;
    }

    memcpy(basis, H->data, (size_t)m * (size_t)nw * sizeof(uint64_t));
    int rank = 0;
    for (int col = 0; col < n && rank < m; ++col) {
        int w = col / 64;
        uint64_t mask = (uint64_t)1ULL << (col % 64);
        int piv = -1;
        for (int r = rank; r < m; ++r) {
            if (basis[(size_t)r * (size_t)nw + (size_t)w] & mask) {
                piv = r;
                break;
            }
        }
        if (piv < 0) continue;
        if (piv != rank) {
            for (int k = 0; k < nw; ++k) {
                uint64_t tmp = basis[(size_t)rank * (size_t)nw + (size_t)k];
                basis[(size_t)rank * (size_t)nw + (size_t)k] = basis[(size_t)piv * (size_t)nw + (size_t)k];
                basis[(size_t)piv * (size_t)nw + (size_t)k] = tmp;
            }
        }
        for (int r = rank + 1; r < m; ++r) {
            if (basis[(size_t)r * (size_t)nw + (size_t)w] & mask) {
                for (int k = 0; k < nw; ++k) {
                    basis[(size_t)r * (size_t)nw + (size_t)k] ^= basis[(size_t)rank * (size_t)nw + (size_t)k];
                }
            }
        }
        pivot_col[rank] = col;
        rank++;
    }

    /* Reduce target vector v against upper-echelon basis */
    for (int r = 0; r < rank; ++r) {
        int col = pivot_col[r];
        int w = col / 64;
        uint64_t mask = (uint64_t)1ULL << (col % 64);
        if (v[w] & mask) {
            for (int k = 0; k < nw; ++k) {
                v[k] ^= basis[(size_t)r * (size_t)nw + (size_t)k];
            }
        }
    }

    int reduced_zero = 1;
    for (int w = 0; w < nw; ++w) {
        if (v[w] != 0ULL) reduced_zero = 0;
    }

    free(basis);
    free(v);
    free(pivot_col);
    return reduced_zero;
}

int ulg_qec_eval_bb72_under_noise(
    const UlgPhysicalNoiseParams* noise,
    size_t num_trials,
    int max_bp_iters,
    uint64_t seed,
    UlgQecEvalReport* out
) {
    if (!noise || !out || num_trials == 0u || max_bp_iters <= 0 ||
        !isfinite(noise->p_phys_effective) ||
        noise->p_phys_effective <= 0.0 || noise->p_phys_effective >= 0.5) {
        return -1;
    }
    memset(out, 0, sizeof(*out));

    irrep_css_code_t code;
    memset(&code, 0, sizeof(code));
    if (irrep_bb_code_ibm_72_12_6(&code) != IRREP_OK) {
        return -1;
    }

    irrep_status_t vstat = irrep_css_code_verify(&code);
    out->code_n = code.n;
    out->code_m_x = code.H_X.n_rows;
    out->code_m_z = code.H_Z.n_rows;
    out->code_k = 12; /* [[72, 12, 6]] IBM Bivariate Bicycle code */
    out->css_orthogonality_ok = (vstat == IRREP_OK) ? 1 : 0;
    if (vstat != IRREP_OK) {
        irrep_css_code_free(&code);
        return -1;
    }

    const double p_phys = noise->p_phys_effective;
    irrep_bp_decoder_t* bp = irrep_bp_decoder_new(&code.H_Z, p_phys, max_bp_iters);
    if (!bp) {
        irrep_css_code_free(&code);
        return -1;
    }

    const int n = code.n;
    const int mz = code.H_Z.n_rows;
    int* err = (int*)calloc((size_t)n, sizeof(int));
    int* est = (int*)calloc((size_t)n, sizeof(int));
    int* residual = (int*)calloc((size_t)n, sizeof(int));
    int* syn = (int*)calloc((size_t)mz, sizeof(int));
    int* check_syn = (int*)calloc((size_t)mz, sizeof(int));
    if (!err || !est || !residual || !syn || !check_syn) {
        free(err); free(est); free(residual); free(syn); free(check_syn);
        irrep_bp_decoder_free(bp);
        irrep_css_code_free(&code);
        return -1;
    }

    uint64_t rng = seed ? seed : 0x517cc1b727220a95ULL;
    size_t trials_with_err = 0u;
    size_t syn_matches = 0u;
    size_t bp_conv_cnt = 0u;
    size_t osd_cnt = 0u;
    size_t logical_fail_cnt = 0u;

    for (size_t t = 0u; t < num_trials; ++t) {
        int wt = 0;
        for (int q = 0; q < n; ++q) {
            err[q] = (rng_uniform01(&rng) < p_phys) ? 1 : 0;
            wt += err[q];
        }
        if (wt > 0) trials_with_err++;

        irrep_bp_compute_syndrome(&code.H_Z, err, syn);

        int iters = 0;
        int bp_conv = 0;
        int used_osd = 0;
        if (irrep_bp_osd_decode(bp, syn, est, &iters, &bp_conv, &used_osd) != IRREP_OK) {
            free(err); free(est); free(residual); free(syn); free(check_syn);
            irrep_bp_decoder_free(bp);
            irrep_css_code_free(&code);
            return -1;
        }
        if (bp_conv) bp_conv_cnt++;
        if (used_osd) osd_cnt++;

        irrep_bp_compute_syndrome(&code.H_Z, est, check_syn);
        int syn_ok = 1;
        for (int c = 0; c < mz; ++c) {
            if (check_syn[c] != syn[c]) { syn_ok = 0; break; }
        }
        if (syn_ok) syn_matches++;

        int res_wt = 0;
        for (int q = 0; q < n; ++q) {
            residual[q] = err[q] ^ est[q];
            res_wt += residual[q];
        }
        if (!syn_ok) {
            logical_fail_cnt++;
        } else if (res_wt > 0) {
            int in_rowspace = is_in_f2_rowspace(&code.H_X, residual);
            if (in_rowspace < 0) {
                free(err); free(est); free(residual); free(syn); free(check_syn);
                irrep_bp_decoder_free(bp);
                irrep_css_code_free(&code);
                return -1;
            }
            if (in_rowspace == 0) {
                logical_fail_cnt++;
            }
        }
    }

    out->p_phys_input = p_phys;
    out->num_trials = num_trials;
    out->trials_with_errors = trials_with_err;
    out->syndrome_matches = syn_matches;
    out->bp_converged_count = bp_conv_cnt;
    out->osd0_fallback_count = osd_cnt;
    out->logical_failures = logical_fail_cnt;
    out->syndrome_match_rate = (double)syn_matches / (double)num_trials;
    out->logical_error_rate = (double)logical_fail_cnt / (double)num_trials;
    double denom = fmax(out->logical_error_rate, 1.0 / (double)num_trials);
    out->error_suppression_ratio = p_phys / denom;

    free(err);
    free(est);
    free(residual);
    free(syn);
    free(check_syn);
    irrep_bp_decoder_free(bp);
    irrep_css_code_free(&code);
    return 0;
}

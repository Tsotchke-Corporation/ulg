/**
 * @file ulg_noise_channel_bridge.c
 * @brief ULG 3D Thermal/EM Crosstalk -> Live MoonLab Lindblad Open Systems ->
 *        Live `libirrep` Full CSS QEC Families + Live TensorCore (`tc_gemm` + `tc_eigh_f64`)
 *        Learned Neural LLR Syndrome Decoder.
 */

#include "ulg_noise_channel_bridge.h"

#include <tensorcore/device.h>
#include <tensorcore/dtype.h>
#include <tensorcore/gemm.h>
#include <tensorcore/linalg.h>
#include <tensorcore/status.h>

#include <complex.h>
#include <limits.h>
#include <math.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#ifndef M_PI
#define M_PI 3.14159265358979323846
#endif

static const double ULG_H_JS  = 6.62607015e-34;
static const double ULG_KB_JK = 1.380649e-23;

const char* ulg_qec_family_name(UlgQecCodeFamily family) {
    switch (family) {
    case ULG_QEC_BB_72_12_6:     return "IBM-BB-[[72,12,6]]";
    case ULG_QEC_BB_144_12_12:   return "IBM-BB-[[144,12,12]]";
    case ULG_QEC_BB_288_12_18:   return "IBM-BB-[[288,12,18]]";
    case ULG_QEC_SURFACE_D3:     return "Surface-[[9,1,3]]";
    case ULG_QEC_SURFACE_D5:     return "Surface-[[25,1,5]]";
    case ULG_QEC_COLOR_STEANE_7: return "Color-Steane-[[7,1,3]]";
    case ULG_QEC_COLOR_HEX_19:   return "Color-Hex-[[19,1,5]]";
    case ULG_QEC_HGP_REP3_13:    return "HGP-Rep3-[[13,1,3]]";
    default:                     return "Unknown-QEC";
    }
}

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

    const double qp_arg = 2.1 / t_eff;
    const double gamma_qp = (qp_arg > 500.0) ? 0.0 : (2.5e7 * exp(-qp_arg));

    const double gamma_1 = (1.0 / env->t1_base_s) * (1.0 + 2.0 * n_th) + gamma_qp;
    if (!isfinite(gamma_1) || gamma_1 <= 0.0) return -1;
    const double t1_s = 1.0 / gamma_1;

    const double gamma_phi_flux = env->flux_dephase_hz_per_t * env->stray_b_tesla;
    const double gamma_phi_th = 4.0e5 * n_th;
    const double gamma_phi = (1.0 / env->tphi_base_s) + gamma_phi_flux + gamma_phi_th;
    if (!isfinite(gamma_phi) || gamma_phi < 0.0) return -1;

    const double gamma_2 = 0.5 * gamma_1 + gamma_phi;
    if (!isfinite(gamma_2) || gamma_2 <= 0.0) return -1;
    double t2_s = 1.0 / gamma_2;
    if (t2_s > 2.0 * t1_s) t2_s = 2.0 * t1_s;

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

    const double zz_phase = M_PI * env->zz_coupling_hz_per_t * env->stray_b_tesla * env->gate_time_s;
    if (!isfinite(zz_phase)) return -1;
    const double sin_zz = sin(zz_phase);
    const double p_zz = fmin(0.45, sin_zz * sin_zz);

    const double f_12_hz = fmax(0.1e9, (env->qubit_freq_ghz - env->anharmonicity_ghz) * 1.0e9);
    const double x_12 = (ULG_H_JS * f_12_hz) / (ULG_KB_JK * t_eff);
    const double n_12 = bose_einstein_occ(x_12);
    const double p_leak = fmin(0.25, n_12 * (1.0 - exp(-gamma_1 * env->gate_time_s * 4.0)) + 0.05 * n_12);

    double p_phys = p_depol + 0.5 * p_zz + 0.5 * p_leak;
    if (!isfinite(p_phys) || p_phys < 0.0 || p_phys >= 0.5) {
        return -1;
    }
    if (p_phys < 1.0e-5) p_phys = 1.0e-5;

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

static uint64_t splitmix64_next(uint64_t* state) {
    uint64_t z = (*state += 0x9e3779b97f4a7c15ULL);
    z = (z ^ (z >> 30)) * 0xbf58476d1ce4e5b9ULL;
    z = (z ^ (z >> 27)) * 0x94d049bb133111ebULL;
    return z ^ (z >> 31);
}

static double rng_uniform01(uint64_t* state) {
    return (double)(splitmix64_next(state) >> 11) * (1.0 / 9007199254740992.0);
}

static int f2_matrix_rank(const irrep_parity_matrix_t* H) {
    if (!H || !H->data || H->n_rows <= 0 || H->n_cols <= 0 || H->n_words <= 0) return -1;
    const int m = H->n_rows;
    const int n = H->n_cols;
    const int nw = H->n_words;
    const int used_words = (n + 63) / 64;
    if (nw < used_words) return -1;
    if ((size_t)m > SIZE_MAX / (size_t)nw) return -1;
    const size_t total_words = (size_t)m * (size_t)nw;
    if (total_words > SIZE_MAX / sizeof(uint64_t)) return -1;
    uint64_t* basis = (uint64_t*)malloc(total_words * sizeof(uint64_t));
    if (!basis) return -1;
    memcpy(basis, H->data, total_words * sizeof(uint64_t));
    const uint64_t tail_mask = ((n % 64) == 0) ? ~0ULL : (((uint64_t)1ULL << (n % 64)) - 1ULL);
    for (int r = 0; r < m; ++r) {
        basis[(size_t)r * (size_t)nw + (size_t)(used_words - 1)] &= tail_mask;
        for (int w = used_words; w < nw; ++w) {
            basis[(size_t)r * (size_t)nw + (size_t)w] = 0ULL;
        }
    }
    int rank = 0;
    for (int col = 0; col < n && rank < m; ++col) {
        int w = col / 64;
        uint64_t mask = (uint64_t)1ULL << (col % 64);
        int piv = -1;
        for (int r = rank; r < m; ++r) {
            if (basis[(size_t)r * (size_t)nw + (size_t)w] & mask) { piv = r; break; }
        }
        if (piv < 0) continue;
        if (piv != rank) {
            for (int k = 0; k < used_words; ++k) {
                uint64_t tmp = basis[(size_t)rank * (size_t)nw + (size_t)k];
                basis[(size_t)rank * (size_t)nw + (size_t)k] = basis[(size_t)piv * (size_t)nw + (size_t)k];
                basis[(size_t)piv * (size_t)nw + (size_t)k] = tmp;
            }
        }
        for (int r = rank + 1; r < m; ++r) {
            if (basis[(size_t)r * (size_t)nw + (size_t)w] & mask) {
                for (int k = 0; k < used_words; ++k) {
                    basis[(size_t)r * (size_t)nw + (size_t)k] ^= basis[(size_t)rank * (size_t)nw + (size_t)k];
                }
            }
        }
        rank++;
    }
    free(basis);
    return rank;
}

/* Precomputed F2 upper-echelon basis for fast repeated rowspace checks */
typedef struct {
    int rank;
    int n_cols;
    int n_words;
    uint64_t* basis;
    int* pivot_col;
} F2RowspaceCache;

static int f2_rowspace_cache_init(const irrep_parity_matrix_t* H, F2RowspaceCache* cache) {
    if (!cache) return -1;
    memset(cache, 0, sizeof(*cache));
    if (!H || !H->data || H->n_rows <= 0 || H->n_cols <= 0 || H->n_words <= 0) return -1;
    const int m = H->n_rows;
    const int n = H->n_cols;
    const int nw = H->n_words;
    const int used_words = (n + 63) / 64;
    if (nw < used_words) return -1;
    if ((size_t)m > SIZE_MAX / (size_t)nw) return -1;
    const size_t total_words = (size_t)m * (size_t)nw;
    if (total_words > SIZE_MAX / sizeof(uint64_t)) return -1;
    if ((size_t)m > SIZE_MAX / sizeof(int)) return -1;
    cache->basis = (uint64_t*)malloc(total_words * sizeof(uint64_t));
    cache->pivot_col = (int*)malloc((size_t)m * sizeof(int));
    if (!cache->basis || !cache->pivot_col) {
        free(cache->basis); free(cache->pivot_col);
        memset(cache, 0, sizeof(*cache));
        return -1;
    }
    memcpy(cache->basis, H->data, total_words * sizeof(uint64_t));
    const uint64_t tail_mask = ((n % 64) == 0) ? ~0ULL : (((uint64_t)1ULL << (n % 64)) - 1ULL);
    for (int r = 0; r < m; ++r) {
        cache->basis[(size_t)r * (size_t)nw + (size_t)(used_words - 1)] &= tail_mask;
        for (int w = used_words; w < nw; ++w) {
            cache->basis[(size_t)r * (size_t)nw + (size_t)w] = 0ULL;
        }
    }
    int rank = 0;
    for (int col = 0; col < n && rank < m; ++col) {
        int w = col / 64;
        uint64_t mask = (uint64_t)1ULL << (col % 64);
        int piv = -1;
        for (int r = rank; r < m; ++r) {
            if (cache->basis[(size_t)r * (size_t)nw + (size_t)w] & mask) { piv = r; break; }
        }
        if (piv < 0) continue;
        if (piv != rank) {
            for (int k = 0; k < used_words; ++k) {
                uint64_t tmp = cache->basis[(size_t)rank * (size_t)nw + (size_t)k];
                cache->basis[(size_t)rank * (size_t)nw + (size_t)k] = cache->basis[(size_t)piv * (size_t)nw + (size_t)k];
                cache->basis[(size_t)piv * (size_t)nw + (size_t)k] = tmp;
            }
        }
        for (int r = rank + 1; r < m; ++r) {
            if (cache->basis[(size_t)r * (size_t)nw + (size_t)w] & mask) {
                for (int k = 0; k < used_words; ++k) {
                    cache->basis[(size_t)r * (size_t)nw + (size_t)k] ^= cache->basis[(size_t)rank * (size_t)nw + (size_t)k];
                }
            }
        }
        cache->pivot_col[rank] = col;
        rank++;
    }
    cache->rank = rank;
    cache->n_cols = n;
    cache->n_words = nw;
    return 0;
}

static void f2_rowspace_cache_free(F2RowspaceCache* cache) {
    if (!cache) return;
    if (cache->basis) free(cache->basis);
    if (cache->pivot_col) free(cache->pivot_col);
    memset(cache, 0, sizeof(*cache));
}

static int f2_rowspace_contains(const F2RowspaceCache* cache, const int* vec, uint64_t* v_scratch) {
    if (!cache || !vec || !v_scratch || !cache->basis || !cache->pivot_col ||
        cache->n_cols <= 0 || cache->n_words <= 0) {
        return 0;
    }
    const int n = cache->n_cols;
    const int nw = cache->n_words;
    const int used_words = (n + 63) / 64;
    if (nw < used_words) return 0;
    const uint64_t tail_mask = ((n % 64) == 0) ? ~0ULL : (((uint64_t)1ULL << (n % 64)) - 1ULL);

    memset(v_scratch, 0, (size_t)nw * sizeof(uint64_t));
    int any_bit = 0;
    for (int i = 0; i < n; ++i) {
        if (vec[i] & 1) {
            v_scratch[i / 64] |= ((uint64_t)1ULL << (i % 64));
            any_bit = 1;
        }
    }
    if (!any_bit) return 1;
    for (int r = 0; r < cache->rank; ++r) {
        int col = cache->pivot_col[r];
        int w = col / 64;
        uint64_t mask = (uint64_t)1ULL << (col % 64);
        if (v_scratch[w] & mask) {
            for (int k = 0; k < used_words; ++k) {
                v_scratch[k] ^= cache->basis[(size_t)r * (size_t)nw + (size_t)k];
            }
        }
    }
    v_scratch[used_words - 1] &= tail_mask;
    for (int w = 0; w < used_words; ++w) {
        if (v_scratch[w] != 0ULL) return 0;
    }
    return 1;
}

int ulg_qec_build_code_family(
    UlgQecCodeFamily family,
    irrep_css_code_t* out_code,
    int* out_k
) {
    if (!out_code) return -1;
    memset(out_code, 0, sizeof(*out_code));

    irrep_status_t st = IRREP_ERR_INVALID_ARG;
    switch (family) {
    case ULG_QEC_BB_72_12_6:
        st = irrep_bb_code_ibm_72_12_6(out_code);
        break;
    case ULG_QEC_BB_144_12_12:
        st = irrep_bb_code_ibm_144_12_12(out_code);
        break;
    case ULG_QEC_BB_288_12_18:
        st = irrep_bb_code_ibm_288_12_18(out_code);
        break;
    case ULG_QEC_SURFACE_D3: {
        irrep_surface_params_t sp;
        if (irrep_surface_init(&sp, 3) != IRREP_OK) return -1;
        st = irrep_surface_build(&sp, out_code);
        break;
    }
    case ULG_QEC_SURFACE_D5: {
        irrep_surface_params_t sp;
        if (irrep_surface_init(&sp, 5) != IRREP_OK) return -1;
        st = irrep_surface_build(&sp, out_code);
        break;
    }
    case ULG_QEC_COLOR_STEANE_7:
        st = irrep_color_steane(out_code);
        break;
    case ULG_QEC_COLOR_HEX_19:
        st = irrep_color_hex_19_1_5(out_code);
        break;
    case ULG_QEC_HGP_REP3_13:
        st = irrep_hgp_repetition_3_13_1_3(out_code);
        break;
    default:
        return -1;
    }
    if (st != IRREP_OK) return -1;

    if (irrep_css_code_verify(out_code) != IRREP_OK) {
        irrep_css_code_free(out_code);
        return -1;
    }

    int rx = f2_matrix_rank(&out_code->H_X);
    int rz = f2_matrix_rank(&out_code->H_Z);
    if (rx < 0 || rz < 0 || rx + rz > out_code->n) {
        irrep_css_code_free(out_code);
        return -1;
    }
    if (out_k) *out_k = out_code->n - rx - rz;
    return 0;
}

int ulg_qec_eval_family_under_noise(
    UlgQecCodeFamily family,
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
    out->family = family;
    snprintf(out->code_name, sizeof(out->code_name), "%s", ulg_qec_family_name(family));

    irrep_css_code_t code;
    int code_k = 0;
    if (ulg_qec_build_code_family(family, &code, &code_k) != 0) {
        return -1;
    }

    out->code_n = code.n;
    out->code_m_x = code.H_X.n_rows;
    out->code_m_z = code.H_Z.n_rows;
    out->code_k = code_k;
    out->css_orthogonality_ok = 1;

    const double p_phys = noise->p_phys_effective;
    irrep_bp_decoder_t* bp = irrep_bp_decoder_new(&code.H_Z, p_phys, max_bp_iters);
    F2RowspaceCache hx_cache = {0};
    if (!bp || f2_rowspace_cache_init(&code.H_X, &hx_cache) != 0) {
        if (bp) irrep_bp_decoder_free(bp);
        f2_rowspace_cache_free(&hx_cache);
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
    uint64_t* v_scratch = (uint64_t*)calloc((size_t)hx_cache.n_words, sizeof(uint64_t));
    if (!err || !est || !residual || !syn || !check_syn || !v_scratch) {
        free(err); free(est); free(residual); free(syn); free(check_syn); free(v_scratch);
        f2_rowspace_cache_free(&hx_cache);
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
            free(err); free(est); free(residual); free(syn); free(check_syn); free(v_scratch);
            f2_rowspace_cache_free(&hx_cache);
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
            if (!f2_rowspace_contains(&hx_cache, residual, v_scratch)) {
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
    free(v_scratch);
    f2_rowspace_cache_free(&hx_cache);
    irrep_bp_decoder_free(bp);
    irrep_css_code_free(&code);
    return 0;
}

int ulg_qec_eval_bb72_under_noise(
    const UlgPhysicalNoiseParams* noise,
    size_t num_trials,
    int max_bp_iters,
    uint64_t seed,
    UlgQecEvalReport* out
) {
    return ulg_qec_eval_family_under_noise(ULG_QEC_BB_72_12_6, noise, num_trials, max_bp_iters, seed, out);
}

/* ============================================================================
 * Live TensorCore (`tc_gemm` + `tc_eigh_f64`) Learned Neural Syndrome Decoder
 * ========================================================================== */

static int tc_gemm_f32_helper(
    tc_context* ctx,
    const float* A_host, int32_t M, int32_t K,
    const float* B_host, int32_t N,
    float* C_host
) {
    if (!ctx || !A_host || !B_host || !C_host || M <= 0 || K <= 0 || N <= 0) {
        return -1;
    }
    if ((size_t)M > SIZE_MAX / (size_t)K / sizeof(float) ||
        (size_t)K > SIZE_MAX / (size_t)N / sizeof(float) ||
        (size_t)M > SIZE_MAX / (size_t)N / sizeof(float)) {
        return -1;
    }
    tc_buffer *bA = NULL, *bB = NULL, *bC = NULL;
    size_t szA = (size_t)M * (size_t)K * sizeof(float);
    size_t szB = (size_t)K * (size_t)N * sizeof(float);
    size_t szC = (size_t)M * (size_t)N * sizeof(float);
    if (tc_buffer_alloc(ctx, szA, &bA) != TC_OK ||
        tc_buffer_alloc(ctx, szB, &bB) != TC_OK ||
        tc_buffer_alloc(ctx, szC, &bC) != TC_OK) {
        if (bA) tc_buffer_free(ctx, bA);
        if (bB) tc_buffer_free(ctx, bB);
        if (bC) tc_buffer_free(ctx, bC);
        return -1;
    }
    void *pA = NULL, *pB = NULL, *pC = NULL;
    if (tc_buffer_map(bA, &pA) != TC_OK ||
        tc_buffer_map(bB, &pB) != TC_OK ||
        tc_buffer_map(bC, &pC) != TC_OK) {
        tc_buffer_free(ctx, bA); tc_buffer_free(ctx, bB); tc_buffer_free(ctx, bC);
        return -1;
    }
    memcpy(pA, A_host, szA);
    memcpy(pB, B_host, szB);
    memset(pC, 0, szC);

    tc_gemm_desc desc;
    memset(&desc, 0, sizeof(desc));
    desc.M = M;
    desc.N = N;
    desc.K = K;
    desc.a_dtype = TC_DTYPE_F32;
    desc.b_dtype = TC_DTYPE_F32;
    desc.c_dtype = TC_DTYPE_F32;
    desc.accum_dtype = TC_DTYPE_F32;
    desc.alpha = 1.0f;
    desc.beta = 0.0f;

    tc_status_t st = tc_gemm(ctx, &desc, bA, bB, bC);
    if (st == TC_OK) {
        memcpy(C_host, pC, szC);
    }
    tc_buffer_free(ctx, bA);
    tc_buffer_free(ctx, bB);
    tc_buffer_free(ctx, bC);
    return (st == TC_OK) ? 0 : -1;
}

int ulg_qec_learned_decoder_train_and_eval(
    UlgQecCodeFamily family,
    const UlgPhysicalNoiseParams* noise,
    size_t train_samples,
    size_t eval_trials,
    int hidden_dim,
    int max_bp_iters,
    uint64_t seed,
    UlgQecLearnedDecoderReport* out
) {
    if (!noise || !out || train_samples < 32u || eval_trials == 0u ||
        train_samples > (size_t)INT32_MAX || eval_trials > (size_t)INT32_MAX ||
        hidden_dim < 8 || hidden_dim > 256 || max_bp_iters <= 0 ||
        !isfinite(noise->p_phys_effective) ||
        noise->p_phys_effective <= 0.0 || noise->p_phys_effective >= 0.5) {
        return -1;
    }
    memset(out, 0, sizeof(*out));
    out->family = family;
    snprintf(out->code_name, sizeof(out->code_name), "%s", ulg_qec_family_name(family));

    irrep_css_code_t code;
    int code_k = 0;
    if (ulg_qec_build_code_family(family, &code, &code_k) != 0) return -1;

    const int n = code.n;
    const int mz = code.H_Z.n_rows;
    const int d_h = hidden_dim;
    const double p_phys = noise->p_phys_effective;
    const double ridge_lambda = 1.0;

    tc_context* tc_ctx = NULL;
    if (tc_init(&tc_ctx) != TC_OK || !tc_ctx) {
        irrep_css_code_free(&code);
        return -1;
    }
    tc_device_info dinfo;
    memset(&dinfo, 0, sizeof(dinfo));
    if (tc_device_info_get(tc_ctx, &dinfo) == TC_OK) {
        snprintf(out->tc_device_name, sizeof(out->tc_device_name), "%s", dinfo.name);
    } else {
        snprintf(out->tc_device_name, sizeof(out->tc_device_name), "tensorcore-cpu");
    }

    irrep_bp_decoder_t* bp = irrep_bp_decoder_new(&code.H_Z, p_phys, max_bp_iters);
    F2RowspaceCache hx_cache = {0};
    if (!bp || f2_rowspace_cache_init(&code.H_X, &hx_cache) != 0) {
        if (bp) irrep_bp_decoder_free(bp);
        f2_rowspace_cache_free(&hx_cache);
        tc_shutdown(tc_ctx);
        irrep_css_code_free(&code);
        return -1;
    }

    /* Input feature vector per shot: [syndrome_signed(mz), bias(1)] of dim K_in = mz + 1 */
    if (n <= 0 || mz <= 0 || mz >= INT32_MAX) {
        f2_rowspace_cache_free(&hx_cache);
        irrep_bp_decoder_free(bp);
        tc_shutdown(tc_ctx);
        irrep_css_code_free(&code);
        return -1;
    }
    const int k_in = mz + 1;
    if (train_samples > SIZE_MAX / (size_t)k_in / sizeof(float) ||
        train_samples > SIZE_MAX / (size_t)d_h / sizeof(float) ||
        train_samples > SIZE_MAX / (size_t)n / sizeof(double) ||
        eval_trials > SIZE_MAX / (size_t)k_in / sizeof(float) ||
        eval_trials > SIZE_MAX / (size_t)d_h / sizeof(float) ||
        eval_trials > SIZE_MAX / (size_t)n / sizeof(int) ||
        eval_trials > SIZE_MAX / (size_t)mz / sizeof(int)) {
        f2_rowspace_cache_free(&hx_cache);
        irrep_bp_decoder_free(bp);
        tc_shutdown(tc_ctx);
        irrep_css_code_free(&code);
        return -1;
    }
    float* W1 = (float*)calloc((size_t)k_in * (size_t)d_h, sizeof(float));
    float* S_train = (float*)calloc(train_samples * (size_t)k_in, sizeof(float));
    float* H_train = (float*)calloc(train_samples * (size_t)d_h, sizeof(float));
    double* Y_train = (double*)calloc(train_samples * (size_t)n, sizeof(double));
    double* G_f64 = (double*)calloc((size_t)d_h * (size_t)d_h, sizeof(double));
    double* HtY = (double*)calloc((size_t)d_h * (size_t)n, sizeof(double));
    float* W2_f32 = (float*)calloc((size_t)d_h * (size_t)n, sizeof(float));

    float* S_eval = (float*)calloc(eval_trials * (size_t)k_in, sizeof(float));
    float* H_eval = (float*)calloc(eval_trials * (size_t)d_h, sizeof(float));
    float* dL_eval = (float*)calloc(eval_trials * (size_t)n, sizeof(float));

    int* eval_errs = (int*)calloc(eval_trials * (size_t)n, sizeof(int));
    int* eval_syns = (int*)calloc(eval_trials * (size_t)mz, sizeof(int));
    int* err_tmp = (int*)calloc((size_t)n, sizeof(int));
    int* syn_tmp = (int*)calloc((size_t)mz, sizeof(int));
    int* est_base = (int*)calloc((size_t)n, sizeof(int));
    int* est_nn = (int*)calloc((size_t)n, sizeof(int));
    int* res_tmp = (int*)calloc((size_t)n, sizeof(int));
    int* check_syn = (int*)calloc((size_t)mz, sizeof(int));
    double* bp_llrs = (double*)calloc((size_t)n, sizeof(double));
    double* fused_llrs = (double*)calloc((size_t)n, sizeof(double));
    uint64_t* v_scratch = (uint64_t*)calloc((size_t)hx_cache.n_words, sizeof(uint64_t));

    tc_buffer *buf_G = NULL, *buf_W = NULL, *buf_V = NULL;
    int alloc_ok = (W1 && S_train && H_train && Y_train && G_f64 && HtY && W2_f32 &&
                    S_eval && H_eval && dL_eval && eval_errs && eval_syns &&
                    err_tmp && syn_tmp && est_base && est_nn && res_tmp &&
                    check_syn && bp_llrs && fused_llrs && v_scratch);

    if (alloc_ok) {
        if (tc_buffer_alloc(tc_ctx, (size_t)d_h * (size_t)d_h * sizeof(double), &buf_G) != TC_OK ||
            tc_buffer_alloc(tc_ctx, (size_t)d_h * sizeof(double), &buf_W) != TC_OK ||
            tc_buffer_alloc(tc_ctx, (size_t)d_h * (size_t)d_h * sizeof(double), &buf_V) != TC_OK) {
            alloc_ok = 0;
        }
    }
    if (!alloc_ok) {
        goto fail_cleanup;
    }

    uint64_t rng = seed ? seed : 0x7a1b2c3d4e5f6071ULL;

    /* 1. Initialize Tanner-graph-aware hidden projection W1[k_in x d_h] */
    double w1_scale = 1.0 / sqrt((double)k_in);
    for (int r = 0; r < k_in; ++r) {
        for (int c = 0; c < d_h; ++c) {
            double u = 2.0 * rng_uniform01(&rng) - 1.0;
            double v = u * w1_scale;
            /* Seed first min(n, d_h) hidden units with parity-check incidence H_Z[:, c] */
            if (r < mz && c < n && irrep_parity_matrix_get(&code.H_Z, r, c) == 1) {
                v += 0.65;
            }
            W1[(size_t)r * (size_t)d_h + (size_t)c] = (float)v;
        }
    }

    /* 2. Generate training dataset of (syndrome, target LLR residual) under ULG physical noise */
    const double p_train = fmin(0.12, fmax(p_phys * 2.5, 0.025));
    const double prior_llr = log((1.0 - p_phys) / p_phys);
    for (size_t t = 0u; t < train_samples; ++t) {
        int wt = 0;
        for (int q = 0; q < n; ++q) {
            err_tmp[q] = (rng_uniform01(&rng) < p_train) ? 1 : 0;
            wt += err_tmp[q];
        }
        /* Ensure informative non-zero error patterns dominate training */
        if (wt == 0 && (t & 3u) != 0u) {
            int q0 = (int)(splitmix64_next(&rng) % (uint64_t)n);
            err_tmp[q0] = 1;
        }
        irrep_bp_compute_syndrome(&code.H_Z, err_tmp, syn_tmp);
        for (int c = 0; c < mz; ++c) {
            S_train[t * (size_t)k_in + (size_t)c] = syn_tmp[c] ? 1.0f : -1.0f;
        }
        S_train[t * (size_t)k_in + (size_t)mz] = 1.0f;
        /* Target signed LLR shift: negative for error qubits, positive for clean qubits */
        for (int q = 0; q < n; ++q) {
            Y_train[t * (size_t)n + (size_t)q] = err_tmp[q] ? -prior_llr : 0.15 * prior_llr;
        }
    }

    /* 3. Live TensorCore `tc_gemm`: H_train = tanh(S_train @ W1) */
    int gemm_calls = 0;
    if (tc_gemm_f32_helper(tc_ctx, S_train, (int32_t)train_samples, k_in, W1, d_h, H_train) != 0) {
        goto fail_cleanup;
    }
    gemm_calls++;
    for (size_t i = 0u; i < train_samples * (size_t)d_h; ++i) {
        H_train[i] = tanhf(H_train[i]);
    }

    /* 4. Form exact Gram matrix G = H^T H + lambda*I and HtY = H^T Y, then solve via LIVE `tc_eigh_f64` */
    for (int i = 0; i < d_h; ++i) {
        for (int j = i; j < d_h; ++j) {
            double acc = (i == j) ? ridge_lambda : 0.0;
            for (size_t t = 0u; t < train_samples; ++t) {
                acc += (double)H_train[t * (size_t)d_h + (size_t)i] *
                       (double)H_train[t * (size_t)d_h + (size_t)j];
            }
            G_f64[(size_t)i * (size_t)d_h + (size_t)j] = acc;
            G_f64[(size_t)j * (size_t)d_h + (size_t)i] = acc;
        }
        for (int q = 0; q < n; ++q) {
            double acc = 0.0;
            for (size_t t = 0u; t < train_samples; ++t) {
                acc += (double)H_train[t * (size_t)d_h + (size_t)i] *
                       Y_train[t * (size_t)n + (size_t)q];
            }
            HtY[(size_t)i * (size_t)n + (size_t)q] = acc;
        }
    }

    void *pG = NULL, *pW = NULL, *pV = NULL;
    if (tc_buffer_map(buf_G, &pG) != TC_OK ||
        tc_buffer_map(buf_W, &pW) != TC_OK ||
        tc_buffer_map(buf_V, &pV) != TC_OK) {
        goto fail_cleanup;
    }
    memcpy(pG, G_f64, (size_t)d_h * (size_t)d_h * sizeof(double));
    if (tc_eigh_f64(tc_ctx, buf_G, buf_W, buf_V, (int32_t)d_h) != TC_OK) {
        goto fail_cleanup;
    }
    const double* eig_w = (const double*)pW;
    const double* eig_v = (const double*)pV;

    /* Verify FP64 eigensolver residual ||G V - V diag(W)||_F / ||G||_F */
    double res_sq = 0.0, g_sq = 0.0;
    for (int i = 0; i < d_h * d_h; ++i) g_sq += G_f64[i] * G_f64[i];
    for (int col = 0; col < d_h; ++col) {
        double lam = eig_w[col];
        for (int row = 0; row < d_h; ++row) {
            double s = 0.0;
            for (int k = 0; k < d_h; ++k) s += G_f64[row * d_h + k] * eig_v[k * d_h + col];
            double d = s - lam * eig_v[row * d_h + col];
            res_sq += d * d;
        }
    }
    double tc_res = sqrt(res_sq / fmax(g_sq, 1e-30));
    if (!isfinite(tc_res) || tc_res >= 1e-10) {
        goto fail_cleanup;
    }

    /* Exact spectral ridge solution: W2 = V diag(1/eig_w) V^T (H^T Y) */
    for (int i = 0; i < d_h; ++i) {
        for (int q = 0; q < n; ++q) {
            double acc = 0.0;
            for (int mode = 0; mode < d_h; ++mode) {
                double inv_lam = (eig_w[mode] > 1e-12) ? (1.0 / eig_w[mode]) : 0.0;
                double vt_hty = 0.0;
                for (int k = 0; k < d_h; ++k) {
                    vt_hty += eig_v[k * d_h + mode] * HtY[(size_t)k * (size_t)n + (size_t)q];
                }
                acc += eig_v[i * d_h + mode] * inv_lam * vt_hty;
            }
            W2_f32[(size_t)i * (size_t)n + (size_t)q] = (float)acc;
        }
    }

    /* Evaluate training MSE via live `tc_gemm`: Y_pred = H_train @ W2_f32 */
    float* Y_pred_train = (float*)calloc(train_samples * (size_t)n, sizeof(float));
    if (!Y_pred_train) goto fail_cleanup;
    if (tc_gemm_f32_helper(tc_ctx, H_train, (int32_t)train_samples, d_h, W2_f32, n, Y_pred_train) != 0) {
        free(Y_pred_train);
        goto fail_cleanup;
    }
    gemm_calls++;
    double mse_acc = 0.0;
    for (size_t i = 0u; i < train_samples * (size_t)n; ++i) {
        double d = (double)Y_pred_train[i] - Y_train[i];
        mse_acc += d * d;
    }
    double train_mse = mse_acc / (double)(train_samples * (size_t)n);
    free(Y_pred_train);

    /* 5. Generate test evaluation batch & run LIVE `tc_gemm` neural LLR inference */
    for (size_t t = 0u; t < eval_trials; ++t) {
        int* e_t = &eval_errs[t * (size_t)n];
        int* s_t = &eval_syns[t * (size_t)mz];
        for (int q = 0; q < n; ++q) {
            e_t[q] = (rng_uniform01(&rng) < p_phys) ? 1 : 0;
        }
        irrep_bp_compute_syndrome(&code.H_Z, e_t, s_t);
        for (int c = 0; c < mz; ++c) {
            S_eval[t * (size_t)k_in + (size_t)c] = s_t[c] ? 1.0f : -1.0f;
        }
        S_eval[t * (size_t)k_in + (size_t)mz] = 1.0f;
    }

    if (tc_gemm_f32_helper(tc_ctx, S_eval, (int32_t)eval_trials, k_in, W1, d_h, H_eval) != 0) {
        goto fail_cleanup;
    }
    gemm_calls++;
    for (size_t i = 0u; i < eval_trials * (size_t)d_h; ++i) {
        H_eval[i] = tanhf(H_eval[i]);
    }
    if (tc_gemm_f32_helper(tc_ctx, H_eval, (int32_t)eval_trials, d_h, W2_f32, n, dL_eval) != 0) {
        goto fail_cleanup;
    }
    gemm_calls++;

    /* 6. Decode every test shot: compare baseline BP+OSD-0 vs Neural-LLR-refined BP+OSD-0 */
    size_t base_fail = 0u;
    size_t nn_fail = 0u;
    size_t nn_syn_ok_cnt = 0u;
    const double alpha_nn = 0.35;

    for (size_t t = 0u; t < eval_trials; ++t) {
        const int* e_t = &eval_errs[t * (size_t)n];
        const int* s_t = &eval_syns[t * (size_t)mz];

        int iters = 0, bp_conv = 0, used_osd = 0;
        if (irrep_bp_decode_with_llrs(bp, s_t, est_base, bp_llrs, &iters, &bp_conv) != IRREP_OK) {
            goto fail_cleanup;
        }

        /* Baseline estimate: BP if converged, else OSD-0 on raw BP LLRs (validate finite LLRs for qsort safety) */
        for (int q = 0; q < n; ++q) {
            if (!isfinite(bp_llrs[q])) goto fail_cleanup;
        }
        if (!bp_conv) {
            if (irrep_osd0_decode(&code.H_Z, s_t, bp_llrs, est_base) != IRREP_OK) {
                goto fail_cleanup;
            }
            used_osd = 1;
        }
        (void)used_osd;

        irrep_bp_compute_syndrome(&code.H_Z, est_base, check_syn);
        int base_ok = 1;
        for (int c = 0; c < mz; ++c) if (check_syn[c] != s_t[c]) { base_ok = 0; break; }
        if (!base_ok) {
            base_fail++;
        } else {
            int rwt = 0;
            for (int q = 0; q < n; ++q) { res_tmp[q] = e_t[q] ^ est_base[q]; rwt += res_tmp[q]; }
            if (rwt > 0 && !f2_rowspace_contains(&hx_cache, res_tmp, v_scratch)) base_fail++;
        }

        /* Learned Neural-LLR estimate: fuse BP posterior LLRs with TensorCore neural LLR shift */
        int any_syn = 0;
        for (int c = 0; c < mz; ++c) if (s_t[c]) { any_syn = 1; break; }
        if (!any_syn) {
            memset(est_nn, 0, (size_t)n * sizeof(int));
        } else if (bp_conv) {
            memcpy(est_nn, est_base, (size_t)n * sizeof(int));
        } else {
            for (int q = 0; q < n; ++q) {
                fused_llrs[q] = bp_llrs[q] + alpha_nn * (double)dL_eval[t * (size_t)n + (size_t)q];
                if (!isfinite(fused_llrs[q])) goto fail_cleanup;
            }
            if (irrep_osd0_decode(&code.H_Z, s_t, fused_llrs, est_nn) != IRREP_OK) {
                goto fail_cleanup;
            }
        }

        irrep_bp_compute_syndrome(&code.H_Z, est_nn, check_syn);
        int nn_ok = 1;
        for (int c = 0; c < mz; ++c) if (check_syn[c] != s_t[c]) { nn_ok = 0; break; }
        if (nn_ok) nn_syn_ok_cnt++;
        if (!nn_ok) {
            nn_fail++;
        } else {
            int rwt = 0;
            for (int q = 0; q < n; ++q) { res_tmp[q] = e_t[q] ^ est_nn[q]; rwt += res_tmp[q]; }
            if (rwt > 0 && !f2_rowspace_contains(&hx_cache, res_tmp, v_scratch)) nn_fail++;
        }
    }

    out->code_n = n;
    out->code_k = code_k;
    out->code_m_z = mz;
    out->hidden_dim = d_h;
    out->train_samples = train_samples;
    out->eval_trials = eval_trials;
    out->p_phys_input = p_phys;
    out->ridge_lambda = ridge_lambda;
    out->tc_eigh_residual = tc_res;
    out->tc_gemm_calls = gemm_calls;
    out->train_llr_mse = train_mse;
    out->baseline_logical_failures = base_fail;
    out->learned_logical_failures = nn_fail;
    out->learned_syndrome_matches = nn_syn_ok_cnt;
    out->baseline_logical_error_rate = (double)base_fail / (double)eval_trials;
    out->learned_logical_error_rate = (double)nn_fail / (double)eval_trials;
    out->learned_syndrome_match_rate = (double)nn_syn_ok_cnt / (double)eval_trials;
    out->learned_error_suppression = p_phys / fmax(out->learned_logical_error_rate, 1.0 / (double)eval_trials);

    tc_buffer_free(tc_ctx, buf_G);
    tc_buffer_free(tc_ctx, buf_W);
    tc_buffer_free(tc_ctx, buf_V);
    free(W1); free(S_train); free(H_train); free(Y_train); free(G_f64); free(HtY); free(W2_f32);
    free(S_eval); free(H_eval); free(dL_eval); free(eval_errs); free(eval_syns);
    free(err_tmp); free(syn_tmp); free(est_base); free(est_nn); free(res_tmp);
    free(check_syn); free(bp_llrs); free(fused_llrs); free(v_scratch);
    f2_rowspace_cache_free(&hx_cache);
    irrep_bp_decoder_free(bp);
    tc_shutdown(tc_ctx);
    irrep_css_code_free(&code);
    return 0;

fail_cleanup:
    if (buf_G) tc_buffer_free(tc_ctx, buf_G);
    if (buf_W) tc_buffer_free(tc_ctx, buf_W);
    if (buf_V) tc_buffer_free(tc_ctx, buf_V);
    free(W1); free(S_train); free(H_train); free(Y_train); free(G_f64); free(HtY); free(W2_f32);
    free(S_eval); free(H_eval); free(dL_eval); free(eval_errs); free(eval_syns);
    free(err_tmp); free(syn_tmp); free(est_base); free(est_nn); free(res_tmp);
    free(check_syn); free(bp_llrs); free(fused_llrs); free(v_scratch);
    f2_rowspace_cache_free(&hx_cache);
    irrep_bp_decoder_free(bp);
    tc_shutdown(tc_ctx);
    irrep_css_code_free(&code);
    return -1;
}

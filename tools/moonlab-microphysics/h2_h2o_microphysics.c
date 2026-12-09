/**
 * @file h2_h2o_microphysics.c
 * @brief Live MoonLab v1.4.0 + TensorCore IEEE-754 FP64 (`tc_eigh_f64`)
 *        Exact FCI Microphysics Driver for H2 PES and H2O Ground State.
 *
 * Replaces shifted power iteration with exact FP64 diagonalization via live
 * `libquantumsim.1.4.0.dylib` (`vqe_create_h2_hamiltonian`, `vqe_create_h2o_hamiltonian`)
 * and `libtensorcore.dylib` (`tc_eigh_f64`), achieving < 1e-12 eigensolver residuals.
 *
 * Pure C11 (`-std=c11 -O2 -Wall -Wextra -Werror`).
 */

#include "src/algorithms/vqe.h"
#include <tensorcore/device.h>
#include <tensorcore/linalg.h>
#include <tensorcore/status.h>

#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

typedef struct {
    double ground_energy_ha;
    double excited_energy_ha;
    double eig_residual;
    int used_complex_lift;
    size_t dim;
} ExactDiagResult;

static int exact_diag_pauli_hamiltonian(
    tc_context* tc_ctx,
    const pauli_hamiltonian_t* H,
    ExactDiagResult* out
) {
    if (!tc_ctx || !H || !out || H->num_qubits == 0 || H->num_qubits > 10) return -1;
    memset(out, 0, sizeof(*out));

    const size_t nq = H->num_qubits;
    const size_t D = (size_t)1u << nq;
    out->dim = D;

    double* H_re = (double*)calloc(D * D, sizeof(double));
    double* H_im = (double*)calloc(D * D, sizeof(double));
    if (!H_re || !H_im) {
        free(H_re);
        free(H_im);
        return -1;
    }

    /* Fast O(num_terms * D) monomial assembly of the Pauli Hamiltonian matrix */
    if (!isfinite(H->nuclear_repulsion) || (H->num_terms > 0u && !H->terms)) {
        free(H_re);
        free(H_im);
        return -1;
    }
    for (size_t t = 0; t < H->num_terms; ++t) {
        const char* ps = H->terms[t].pauli_string;
        const double coeff = H->terms[t].coefficient;
        if (!isfinite(coeff)) {
            free(H_re);
            free(H_im);
            return -1;
        }
        if (!ps) {
            /* MoonLab pauli_hamiltonian_create allocates capacity slots zeroed until populated */
            if (coeff != 0.0 || H->terms[t].num_qubits != 0u) {
                free(H_re);
                free(H_im);
                return -1;
            }
            continue;
        }
        if (strlen(ps) != nq || (H->terms[t].num_qubits != 0u && H->terms[t].num_qubits != nq)) {
            free(H_re);
            free(H_im);
            return -1;
        }
        for (size_t q = 0; q < nq; ++q) {
            char op = ps[q];
            if (op != 'I' && op != 'X' && op != 'Y' && op != 'Z') {
                free(H_re);
                free(H_im);
                return -1;
            }
        }
        if (coeff == 0.0) continue;

        for (size_t row = 0; row < D; ++row) {
            size_t col = row;
            double pr = coeff;
            double pi = 0.0;
            for (size_t q = 0; q < nq; ++q) {
                char op = ps[q];
                if (op == 'I') continue;
                size_t shift = nq - 1u - q;
                size_t bit = (row >> shift) & 1u;
                if (op == 'Z') {
                    if (bit) {
                        pr = -pr;
                        pi = -pi;
                    }
                } else if (op == 'X') {
                    col ^= ((size_t)1u << shift);
                } else if (op == 'Y') {
                    col ^= ((size_t)1u << shift);
                    /* Y[0][1] = -i, Y[1][0] = +i */
                    double nr, ni;
                    if (bit == 0u) {
                        /* multiply by -i: (pr + i pi) * (-i) = pi - i pr */
                        nr =  pi;
                        ni = -pr;
                    } else {
                        /* multiply by +i: (pr + i pi) * (+i) = -pi + i pr */
                        nr = -pi;
                        ni =  pr;
                    }
                    pr = nr;
                    pi = ni;
                } else {
                    free(H_re);
                    free(H_im);
                    return -1;
                }
            }
            H_re[row * D + col] += pr;
            H_im[row * D + col] += pi;
        }
    }

    /* Enforce exact Hermiticity and check whether H has imaginary entries */
    double max_im = 0.0;
    double h_sq = 0.0;
    for (size_t i = 0; i < D; ++i) {
        H_im[i * D + i] = 0.0;
        h_sq += H_re[i * D + i] * H_re[i * D + i];
        for (size_t j = i + 1; j < D; ++j) {
            double re = 0.5 * (H_re[i * D + j] + H_re[j * D + i]);
            double im = 0.5 * (H_im[i * D + j] - H_im[j * D + i]);
            H_re[i * D + j] = re;
            H_re[j * D + i] = re;
            H_im[i * D + j] = im;
            H_im[j * D + i] = -im;
            if (fabs(im) > max_im) max_im = fabs(im);
            h_sq += 2.0 * (re * re + im * im);
        }
    }

    const int use_complex = (max_im > 1e-13) ? 1 : 0;
    const size_t N = use_complex ? (2u * D) : D;
    out->used_complex_lift = use_complex;

    tc_buffer *buf_H = NULL, *buf_W = NULL, *buf_V = NULL;
    if (tc_buffer_alloc(tc_ctx, N * N * sizeof(double), &buf_H) != TC_OK ||
        tc_buffer_alloc(tc_ctx, N * sizeof(double), &buf_W) != TC_OK ||
        tc_buffer_alloc(tc_ctx, N * N * sizeof(double), &buf_V) != TC_OK) {
        if (buf_H) tc_buffer_free(tc_ctx, buf_H);
        if (buf_W) tc_buffer_free(tc_ctx, buf_W);
        if (buf_V) tc_buffer_free(tc_ctx, buf_V);
        free(H_re);
        free(H_im);
        return -1;
    }

    void *pH = NULL, *pW = NULL, *pV = NULL;
    if (tc_buffer_map(buf_H, &pH) != TC_OK ||
        tc_buffer_map(buf_W, &pW) != TC_OK ||
        tc_buffer_map(buf_V, &pV) != TC_OK) {
        tc_buffer_free(tc_ctx, buf_H);
        tc_buffer_free(tc_ctx, buf_W);
        tc_buffer_free(tc_ctx, buf_V);
        free(H_re);
        free(H_im);
        return -1;
    }

    double* M = (double*)pH;
    if (!use_complex) {
        memcpy(M, H_re, D * D * sizeof(double));
    } else {
        for (size_t i = 0; i < D; ++i) {
            for (size_t j = 0; j < D; ++j) {
                double re = H_re[i * D + j];
                double im = H_im[i * D + j];
                M[i * N + j]             =  re;
                M[i * N + (D + j)]       = -im;
                M[(D + i) * N + j]       =  im;
                M[(D + i) * N + (D + j)] =  re;
            }
        }
    }

    tc_status_t st = tc_eigh_f64(tc_ctx, buf_H, buf_W, buf_V, (int32_t)N);
    if (st != TC_OK) {
        tc_buffer_free(tc_ctx, buf_H);
        tc_buffer_free(tc_ctx, buf_W);
        tc_buffer_free(tc_ctx, buf_V);
        free(H_re);
        free(H_im);
        return -1;
    }

    const double* W = (const double*)pW;
    const double* V = (const double*)pV;
    out->ground_energy_ha = W[0];
    out->excited_energy_ha = use_complex ? ((N >= 3u) ? W[2] : W[0]) : ((N >= 2u) ? W[1] : W[0]);

    /* Verify exact ground-state eigenpair residual ||H v_0 - E_0 v_0||_2 / max(||H||_F, 1) */
    double res_sq = 0.0;
    double e0 = W[0];
    if (!use_complex) {
        for (size_t row = 0; row < D; ++row) {
            double acc = 0.0;
            for (size_t k = 0; k < D; ++k) acc += H_re[row * D + k] * V[k * D + 0];
            double d = acc - e0 * V[row * D + 0];
            res_sq += d * d;
        }
    } else {
        for (size_t row = 0; row < D; ++row) {
            double sr = 0.0, si = 0.0;
            for (size_t k = 0; k < D; ++k) {
                double vr = V[k * N + 0];
                double vi = V[(D + k) * N + 0];
                sr += H_re[row * D + k] * vr - H_im[row * D + k] * vi;
                si += H_re[row * D + k] * vi + H_im[row * D + k] * vr;
            }
            double dr = sr - e0 * V[row * N + 0];
            double di = si - e0 * V[(D + row) * N + 0];
            res_sq += dr * dr + di * di;
        }
    }
    out->eig_residual = sqrt(res_sq / fmax(h_sq, 1e-30));

    tc_buffer_free(tc_ctx, buf_H);
    tc_buffer_free(tc_ctx, buf_W);
    tc_buffer_free(tc_ctx, buf_V);
    free(H_re);
    free(H_im);
    return 0;
}

static void print_json_escaped(const char* s) {
    if (!s) return;
    for (const unsigned char* p = (const unsigned char*)s; *p; ++p) {
        unsigned char c = *p;
        if (c == '"') fputs("\\\"", stdout);
        else if (c == '\\') fputs("\\\\", stdout);
        else if (c == '\b') fputs("\\b", stdout);
        else if (c == '\f') fputs("\\f", stdout);
        else if (c == '\n') fputs("\\n", stdout);
        else if (c == '\r') fputs("\\r", stdout);
        else if (c == '\t') fputs("\\t", stdout);
        else if (c < 0x20u) printf("\\u%04x", (unsigned)c);
        else putchar((int)c);
    }
}

int main(void) {
    setvbuf(stdout, NULL, _IONBF, 0);

    tc_context* tc_ctx = NULL;
    if (tc_init(&tc_ctx) != TC_OK || !tc_ctx) {
        fprintf(stderr, "ERROR: tc_init failed\n");
        return 1;
    }

    tc_device_info dinfo;
    memset(&dinfo, 0, sizeof(dinfo));
    const char* dev_name = (tc_device_info_get(tc_ctx, &dinfo) == TC_OK)
        ? dinfo.name
        : "tensorcore-cpu";

    const double dists[] = {
        0.4, 0.5, 0.6, 0.7, 0.7414, 0.8, 0.9, 1.0, 1.1, 1.4, 1.8, 2.2, 2.5
    };
    const int n_dists = (int)(sizeof(dists) / sizeof(dists[0]));
    double max_res = 0.0;

    printf("{\"solver\":\"moonlab-v1.4.0+tensorcore-tc_eigh_f64\",\"device\":\"");
    print_json_escaped(dev_name);
    printf("\",\"h2_pes\":[");
    for (int i = 0; i < n_dists; ++i) {
        pauli_hamiltonian_t* H = vqe_create_h2_hamiltonian(dists[i]);
        if (!H) {
            fprintf(stderr, "ERROR: vqe_create_h2_hamiltonian(%.4f) failed\n", dists[i]);
            tc_shutdown(tc_ctx);
            return 2;
        }
        ExactDiagResult res;
        if (exact_diag_pauli_hamiltonian(tc_ctx, H, &res) != 0 ||
            !isfinite(res.eig_residual) || !isfinite(res.ground_energy_ha)) {
            fprintf(stderr, "ERROR: exact_diag_pauli_hamiltonian failed for H2\n");
            pauli_hamiltonian_free(H);
            tc_shutdown(tc_ctx);
            return 3;
        }
        if (res.eig_residual > max_res) max_res = res.eig_residual;
        printf("%s{\"bondAngstrom\":%.4f,\"electronicHa\":%.12f,\"nuclearRepulsionHa\":%.12f,\"totalEnergyHa\":%.12f,\"eigResidual\":%.3e}",
               i ? "," : "",
               dists[i],
               res.ground_energy_ha,
               H->nuclear_repulsion,
               res.ground_energy_ha + H->nuclear_repulsion,
               res.eig_residual);
        pauli_hamiltonian_free(H);
    }

    pauli_hamiltonian_t* W = vqe_create_h2o_hamiltonian();
    if (!W) {
        fprintf(stderr, "ERROR: vqe_create_h2o_hamiltonian failed\n");
        tc_shutdown(tc_ctx);
        return 4;
    }
    ExactDiagResult wres;
    if (exact_diag_pauli_hamiltonian(tc_ctx, W, &wres) != 0 ||
        !isfinite(wres.eig_residual) || !isfinite(wres.ground_energy_ha)) {
        fprintf(stderr, "ERROR: exact_diag_pauli_hamiltonian failed for H2O\n");
        pauli_hamiltonian_free(W);
        tc_shutdown(tc_ctx);
        return 5;
    }
    if (wres.eig_residual > max_res) max_res = wres.eig_residual;

    printf("],\"h2o\":{\"numQubits\":%zu,\"dim\":%zu,\"nuclearRepulsionHa\":%.12f,\"electronicHa\":%.12f,\"totalEnergyHa\":%.12f,\"eigResidual\":%.3e},\"maxEigResidual\":%.3e}\n",
           W->num_qubits,
           wres.dim,
           W->nuclear_repulsion,
           wres.ground_energy_ha,
           wres.ground_energy_ha + W->nuclear_repulsion,
           wres.eig_residual,
           max_res);

    pauli_hamiltonian_free(W);
    tc_shutdown(tc_ctx);
    return (isfinite(max_res) && max_res < 1e-12) ? 0 : 6;
}

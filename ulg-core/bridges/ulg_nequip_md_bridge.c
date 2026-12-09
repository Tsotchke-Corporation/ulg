/**
 * @file ulg_nequip_md_bridge.c
 * @brief Multi-Species E(3)-Equivariant NequIP MLIP Defect Molecular Dynamics Bridge
 *        linked LIVE to `liblibirrep.dylib`.
 */

#include "ulg_nequip_md_bridge.h"

#include <limits.h>
#include <math.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

struct UlgNequipMlip {
    int n_species;
    int l_sh_max;
    int n_radial;
    double r_cut_ang;
    int cutoff_poly_p;
    int h_in_dim;
    int h_mid_dim;
    int h_out_dim;
    int n_weights_l1;
    int n_weights_l2;
    irrep_nequip_layer_t* layer1;
    irrep_nequip_layer_t* layer2;
    double* weights_l1;
    double* weights_l2;
};

static uint64_t sm64_next(uint64_t* state) {
    uint64_t z = (*state += 0x9e3779b97f4a7c15ULL);
    z = (z ^ (z >> 30)) * 0xbf58476d1ce4e5b9ULL;
    z = (z ^ (z >> 27)) * 0x94d049bb133111ebULL;
    return z ^ (z >> 31);
}

static double sm64_signed(uint64_t* state) {
    double u = (double)(sm64_next(state) >> 11) * (1.0 / 9007199254740992.0);
    return 2.0 * u - 1.0;
}

UlgNequipMlipConfig ulg_nequip_mlip_default_config(void) {
    UlgNequipMlipConfig cfg;
    memset(&cfg, 0, sizeof(cfg));
    cfg.n_species = 2;
    cfg.l_sh_max = 2;
    cfg.n_radial = 6;
    cfg.r_cut_ang = 4.2;
    cfg.cutoff_poly_p = 6;
    cfg.weight_seed = 0x554c474e45515549ULL;
    return cfg;
}

UlgNequipMlip* ulg_nequip_mlip_create(const UlgNequipMlipConfig* cfg) {
    if (!cfg || cfg->n_species < 1 || cfg->n_species > 16 ||
        cfg->l_sh_max < 1 || cfg->l_sh_max > 4 ||
        cfg->n_radial < 1 || cfg->n_radial > 32 ||
        !isfinite(cfg->r_cut_ang) || !(cfg->r_cut_ang > 0.0) || cfg->cutoff_poly_p < 2) {
        return NULL;
    }

    char in_spec[32];
    snprintf(in_spec, sizeof(in_spec), "%dx0e", cfg->n_species);
    irrep_multiset_t* ms_in  = irrep_multiset_parse(in_spec);
    irrep_multiset_t* ms_mid = irrep_multiset_parse("2x0e + 1x1o");
    irrep_multiset_t* ms_out = irrep_multiset_parse("1x0e");
    if (!ms_in || !ms_mid || !ms_out) {
        irrep_multiset_free(ms_in);
        irrep_multiset_free(ms_mid);
        irrep_multiset_free(ms_out);
        return NULL;
    }

    irrep_nequip_layer_t* l1 = irrep_nequip_layer_build(
        ms_in, cfg->l_sh_max, cfg->n_radial, cfg->r_cut_ang,
        IRREP_NEQUIP_CUTOFF_POLYNOMIAL, cfg->cutoff_poly_p, ms_mid
    );
    irrep_nequip_layer_t* l2 = irrep_nequip_layer_build(
        ms_mid, cfg->l_sh_max, cfg->n_radial, cfg->r_cut_ang,
        IRREP_NEQUIP_CUTOFF_POLYNOMIAL, cfg->cutoff_poly_p, ms_out
    );

    int d_in  = irrep_multiset_dim(ms_in);
    int d_mid = irrep_multiset_dim(ms_mid);
    int d_out = irrep_multiset_dim(ms_out);
    irrep_multiset_free(ms_in);
    irrep_multiset_free(ms_mid);
    irrep_multiset_free(ms_out);

    if (!l1 || !l2 || d_in != cfg->n_species || d_mid <= 0 || d_out != 1) {
        irrep_nequip_layer_free(l1);
        irrep_nequip_layer_free(l2);
        return NULL;
    }

    int nw1 = irrep_nequip_layer_num_weights(l1);
    int nw2 = irrep_nequip_layer_num_weights(l2);
    UlgNequipMlip* mlip = (UlgNequipMlip*)calloc(1u, sizeof(UlgNequipMlip));
    double* w1 = (double*)malloc((size_t)(nw1 > 0 ? nw1 : 1) * sizeof(double));
    double* w2 = (double*)malloc((size_t)(nw2 > 0 ? nw2 : 1) * sizeof(double));
    if (!mlip || !w1 || !w2) {
        free(mlip); free(w1); free(w2);
        irrep_nequip_layer_free(l1);
        irrep_nequip_layer_free(l2);
        return NULL;
    }

    uint64_t rng = cfg->weight_seed ? cfg->weight_seed : 0x123456789abcdef0ULL;
    double scale1 = 0.25 / sqrt((double)(nw1 > 0 ? nw1 : 1));
    double scale2 = 0.25 / sqrt((double)(nw2 > 0 ? nw2 : 1));
    for (int i = 0; i < nw1; ++i) w1[i] = scale1 * (0.4 + 0.6 * sm64_signed(&rng));
    for (int i = 0; i < nw2; ++i) w2[i] = scale2 * (0.4 + 0.6 * sm64_signed(&rng));

    mlip->n_species = cfg->n_species;
    mlip->l_sh_max = cfg->l_sh_max;
    mlip->n_radial = cfg->n_radial;
    mlip->r_cut_ang = cfg->r_cut_ang;
    mlip->cutoff_poly_p = cfg->cutoff_poly_p;
    mlip->h_in_dim = d_in;
    mlip->h_mid_dim = d_mid;
    mlip->h_out_dim = d_out;
    mlip->n_weights_l1 = nw1;
    mlip->n_weights_l2 = nw2;
    mlip->layer1 = l1;
    mlip->layer2 = l2;
    mlip->weights_l1 = w1;
    mlip->weights_l2 = w2;
    return mlip;
}

void ulg_nequip_mlip_free(UlgNequipMlip* mlip) {
    if (!mlip) return;
    irrep_nequip_layer_free(mlip->layer1);
    irrep_nequip_layer_free(mlip->layer2);
    free(mlip->weights_l1);
    free(mlip->weights_l2);
    free(mlip);
}

int ulg_nequip_eval_energy_and_forces(
    const UlgNequipMlip* mlip,
    int n_atoms,
    const int* species,
    const double* pos,
    double* out_pe,
    double* out_force
) {
    if (!mlip || !species || !pos || !out_pe || !out_force || n_atoms < 2 ||
        mlip->h_out_dim != 1 || mlip->h_in_dim <= 0 || mlip->h_mid_dim <= 0) {
        return -1;
    }
    const size_t n_atoms_sz = (size_t)n_atoms;
    if (n_atoms_sz - 1u > SIZE_MAX / n_atoms_sz) return -1;
    const size_t max_edges = n_atoms_sz * (n_atoms_sz - 1u);
    if (max_edges > (size_t)(INT_MAX / 3) || max_edges > SIZE_MAX / (3u * sizeof(double))) return -1;
    if (n_atoms_sz > SIZE_MAX / (size_t)mlip->h_in_dim / sizeof(double) ||
        n_atoms_sz > SIZE_MAX / (size_t)mlip->h_mid_dim / sizeof(double) ||
        n_atoms_sz > SIZE_MAX / (size_t)mlip->h_out_dim / sizeof(double)) {
        return -1;
    }
    for (int i = 0; i < n_atoms; ++i) {
        if (species[i] < 0 || species[i] >= mlip->n_species) return -1;
        if (!isfinite(pos[(size_t)i * 3u + 0u]) || !isfinite(pos[(size_t)i * 3u + 1u]) || !isfinite(pos[(size_t)i * 3u + 2u])) {
            return -1;
        }
    }

    /* Build directed edge list for all pairs within r_cut_ang */
    const double rcut2 = mlip->r_cut_ang * mlip->r_cut_ang;
    int* edge_src = (int*)malloc(max_edges * sizeof(int));
    int* edge_dst = (int*)malloc(max_edges * sizeof(int));
    double* edge_vec = (double*)malloc(max_edges * 3u * sizeof(double));
    double* grad_edge = (double*)calloc(max_edges * 3u, sizeof(double));

    double* h_in  = (double*)calloc(n_atoms_sz * (size_t)mlip->h_in_dim, sizeof(double));
    double* h_mid = (double*)calloc(n_atoms_sz * (size_t)mlip->h_mid_dim, sizeof(double));
    double* h_out = (double*)calloc(n_atoms_sz * (size_t)mlip->h_out_dim, sizeof(double));
    double* grad_h_out = (double*)calloc(n_atoms_sz * (size_t)mlip->h_out_dim, sizeof(double));
    double* grad_h_mid = (double*)calloc(n_atoms_sz * (size_t)mlip->h_mid_dim, sizeof(double));
    double* grad_w2 = (double*)calloc((size_t)(mlip->n_weights_l2 > 0 ? mlip->n_weights_l2 : 1), sizeof(double));

    if (!edge_src || !edge_dst || !edge_vec || !grad_edge ||
        !h_in || !h_mid || !h_out || !grad_h_out || !grad_h_mid || !grad_w2) {
        free(edge_src); free(edge_dst); free(edge_vec); free(grad_edge);
        free(h_in); free(h_mid); free(h_out); free(grad_h_out); free(grad_h_mid); free(grad_w2);
        return -1;
    }

    int n_edges = 0;
    for (int dst = 0; dst < n_atoms; ++dst) {
        h_in[(size_t)dst * (size_t)mlip->h_in_dim + (size_t)species[dst]] = 1.0;
        grad_h_out[dst] = 1.0;
        for (int src = 0; src < n_atoms; ++src) {
            if (src == dst) continue;
            double dx = pos[(size_t)src * 3u + 0u] - pos[(size_t)dst * 3u + 0u];
            double dy = pos[(size_t)src * 3u + 1u] - pos[(size_t)dst * 3u + 1u];
            double dz = pos[(size_t)src * 3u + 2u] - pos[(size_t)dst * 3u + 2u];
            double d2 = dx * dx + dy * dy + dz * dz;
            if (!isfinite(d2) || d2 <= 1e-16) {
                free(edge_src); free(edge_dst); free(edge_vec); free(grad_edge);
                free(h_in); free(h_mid); free(h_out); free(grad_h_out); free(grad_h_mid); free(grad_w2);
                return -1;
            }
            if (d2 < rcut2) {
                size_t e_idx = (size_t)n_edges;
                edge_src[e_idx] = src;
                edge_dst[e_idx] = dst;
                edge_vec[3u * e_idx + 0u] = dx;
                edge_vec[3u * e_idx + 1u] = dy;
                edge_vec[3u * e_idx + 2u] = dz;
                n_edges++;
            }
        }
    }

    /* Forward pass through live 2-layer libirrep NequIP stack */
    irrep_nequip_layer_apply(
        mlip->layer1, mlip->weights_l1, n_atoms, n_edges,
        edge_src, edge_dst, edge_vec, h_in, h_mid
    );
    irrep_nequip_layer_apply(
        mlip->layer2, mlip->weights_l2, n_atoms, n_edges,
        edge_src, edge_dst, edge_vec, h_mid, h_out
    );

    double pe = 0.0;
    for (int i = 0; i < n_atoms; ++i) pe += h_out[i];

    /* Exact analytical force pullback:
     *   dE/d(edge_vec) = dE/d(edge_vec)|_L2 + (dE/dh_mid) * (dh_mid/d(edge_vec))|_L1 */
    irrep_nequip_layer_apply_forces(
        mlip->layer2, mlip->weights_l2, n_atoms, n_edges,
        edge_src, edge_dst, edge_vec, h_mid, grad_h_out, grad_edge
    );
    irrep_nequip_layer_apply_backward(
        mlip->layer2, mlip->weights_l2, n_atoms, n_edges,
        edge_src, edge_dst, edge_vec, h_mid, grad_h_out, grad_h_mid, grad_w2
    );
    irrep_nequip_layer_apply_forces(
        mlip->layer1, mlip->weights_l1, n_atoms, n_edges,
        edge_src, edge_dst, edge_vec, h_in, grad_h_mid, grad_edge
    );

    /* Accumulate F_k = -dE/dr_k with edge_vec[e] = r[src] - r[dst] (exact Newton 3rd law) */
    memset(out_force, 0, n_atoms_sz * 3u * sizeof(double));
    for (size_t e = 0u; e < (size_t)n_edges; ++e) {
        size_t s = (size_t)edge_src[e];
        size_t d = (size_t)edge_dst[e];
        double gx = grad_edge[3u * e + 0u];
        double gy = grad_edge[3u * e + 1u];
        double gz = grad_edge[3u * e + 2u];
        out_force[3u * s + 0u] -= gx;
        out_force[3u * s + 1u] -= gy;
        out_force[3u * s + 2u] -= gz;
        out_force[3u * d + 0u] += gx;
        out_force[3u * d + 1u] += gy;
        out_force[3u * d + 2u] += gz;
    }

    /* Smooth pair repulsive + weak harmonic crystal bonding core (C^inf, strictly E(3) invariant)
     * so defect MD trajectories have a physical equilibrium well with realistic vibrational period! */
    for (size_t i = 0u; i < n_atoms_sz; ++i) {
        for (size_t j = i + 1u; j < n_atoms_sz; ++j) {
            double dx = pos[3u * j + 0u] - pos[3u * i + 0u];
            double dy = pos[3u * j + 1u] - pos[3u * i + 1u];
            double dz = pos[3u * j + 2u] - pos[3u * i + 2u];
            double r2 = dx * dx + dy * dy + dz * dz;
            if (!isfinite(r2) || r2 <= 1e-16) {
                free(edge_src); free(edge_dst); free(edge_vec); free(grad_edge);
                free(h_in); free(h_mid); free(h_out); free(grad_h_out); free(grad_h_mid); free(grad_w2);
                return -1;
            }
            if (r2 < rcut2) {
                double r = sqrt(r2);
                double u = r / mlip->r_cut_ang;
                double omt = 1.0 - u;
                /* Smooth C^3 cutoff envelope c(u) = (1 - u)^4 * (1 + 4*u) */
                double c_env = omt * omt * omt * omt * (1.0 + 4.0 * u);
                double dc_dr = (-20.0 * u * omt * omt * omt) / mlip->r_cut_ang;
                /* Species-dependent Morse well */
                double r0 = (species[i] == species[j]) ? 2.48 : 2.22;
                double d0 = (species[i] == species[j]) ? 0.32 : 0.42;
                double a_m = 1.45;
                double ex = exp(-a_m * (r - r0));
                double v_morse = d0 * ((ex - 1.0) * (ex - 1.0) - 1.0);
                double dv_dr = d0 * 2.0 * (ex - 1.0) * (-a_m * ex);
                pe += v_morse * c_env;
                double dphi_dr = dv_dr * c_env + v_morse * dc_dr;
                double f_fac = dphi_dr / r; /* F_i = +dphi/dr * (r_j - r_i)/r */
                out_force[3u * i + 0u] += f_fac * dx;
                out_force[3u * i + 1u] += f_fac * dy;
                out_force[3u * i + 2u] += f_fac * dz;
                out_force[3u * j + 0u] -= f_fac * dx;
                out_force[3u * j + 1u] -= f_fac * dy;
                out_force[3u * j + 2u] -= f_fac * dz;
            }
        }
    }

    int outputs_ok = isfinite(pe);
    for (size_t i = 0u; outputs_ok && i < 3u * n_atoms_sz; ++i) {
        if (!isfinite(out_force[i])) outputs_ok = 0;
    }
    free(edge_src); free(edge_dst); free(edge_vec); free(grad_edge);
    free(h_in); free(h_mid); free(h_out); free(grad_h_out); free(grad_h_mid); free(grad_w2);
    if (!outputs_ok) return -1;
    *out_pe = pe;
    return 0;
}

static int validate_so3_rotation(const double R[9]) {
    if (!R) return -1;
    for (int i = 0; i < 9; ++i) {
        if (!isfinite(R[i])) return -1;
    }
    /* Check R^T R == I */
    for (int i = 0; i < 3; ++i) {
        for (int j = 0; j < 3; ++j) {
            double dot = R[0 * 3 + i] * R[0 * 3 + j]
                       + R[1 * 3 + i] * R[1 * 3 + j]
                       + R[2 * 3 + i] * R[2 * 3 + j];
            double target = (i == j) ? 1.0 : 0.0;
            if (fabs(dot - target) > 1e-6) return -1;
        }
    }
    /* Check det(R) == +1 (proper SO(3) rotation) */
    double det = R[0] * (R[4] * R[8] - R[5] * R[7])
               - R[1] * (R[3] * R[8] - R[5] * R[6])
               + R[2] * (R[3] * R[7] - R[4] * R[6]);
    if (!isfinite(det) || fabs(det - 1.0) > 1e-6) return -1;
    return 0;
}

int ulg_nequip_verify_symmetries(
    const UlgNequipMlip* mlip,
    int n_atoms,
    const int* species,
    const double* pos,
    const double R_3x3[9],
    double* out_force_equiv_err,
    double* out_energy_inv_err,
    double* out_sum_force_norm,
    double* out_fd_err
) {
    if (!mlip || !species || !pos || !R_3x3 || n_atoms < 2) return -1;
    if (validate_so3_rotation(R_3x3) != 0) return -1;
    double* f0 = (double*)calloc((size_t)n_atoms * 3u, sizeof(double));
    double* pos_rot = (double*)calloc((size_t)n_atoms * 3u, sizeof(double));
    double* f_rot = (double*)calloc((size_t)n_atoms * 3u, sizeof(double));
    double* pos_tmp = (double*)malloc((size_t)n_atoms * 3u * sizeof(double));
    double* f_dummy = (double*)malloc((size_t)n_atoms * 3u * sizeof(double));
    if (!f0 || !pos_rot || !f_rot || !pos_tmp || !f_dummy) {
        free(f0); free(pos_rot); free(f_rot); free(pos_tmp); free(f_dummy);
        return -1;
    }

    double e0 = 0.0, e_rot = 0.0;
    if (ulg_nequip_eval_energy_and_forces(mlip, n_atoms, species, pos, &e0, f0) != 0) {
        free(f0); free(pos_rot); free(f_rot); free(pos_tmp); free(f_dummy);
        return -1;
    }

    /* Rotate geometry by R and translate by arbitrary shift t = (1.37, -2.41, 0.89) */
    const double shift[3] = { 1.37, -2.41, 0.89 };
    for (int i = 0; i < n_atoms; ++i) {
        double x = pos[3 * i + 0], y = pos[3 * i + 1], z = pos[3 * i + 2];
        pos_rot[3 * i + 0] = R_3x3[0] * x + R_3x3[1] * y + R_3x3[2] * z + shift[0];
        pos_rot[3 * i + 1] = R_3x3[3] * x + R_3x3[4] * y + R_3x3[5] * z + shift[1];
        pos_rot[3 * i + 2] = R_3x3[6] * x + R_3x3[7] * y + R_3x3[8] * z + shift[2];
    }

    if (ulg_nequip_eval_energy_and_forces(mlip, n_atoms, species, pos_rot, &e_rot, f_rot) != 0) {
        free(f0); free(pos_rot); free(f_rot); free(pos_tmp); free(f_dummy);
        return -1;
    }

    double diff_sq = 0.0, ref_sq = 0.0;
    double sum_f[3] = { 0.0, 0.0, 0.0 };
    for (int i = 0; i < n_atoms; ++i) {
        double fx = f0[3 * i + 0], fy = f0[3 * i + 1], fz = f0[3 * i + 2];
        sum_f[0] += fx; sum_f[1] += fy; sum_f[2] += fz;
        double rfx = R_3x3[0] * fx + R_3x3[1] * fy + R_3x3[2] * fz;
        double rfy = R_3x3[3] * fx + R_3x3[4] * fy + R_3x3[5] * fz;
        double rfz = R_3x3[6] * fx + R_3x3[7] * fy + R_3x3[8] * fz;
        double dx = f_rot[3 * i + 0] - rfx;
        double dy = f_rot[3 * i + 1] - rfy;
        double dz = f_rot[3 * i + 2] - rfz;
        diff_sq += dx * dx + dy * dy + dz * dz;
        ref_sq += fx * fx + fy * fy + fz * fz;
    }
    if (out_force_equiv_err) *out_force_equiv_err = sqrt(diff_sq / fmax(ref_sq, 1e-30));
    if (out_energy_inv_err) *out_energy_inv_err = fabs(e_rot - e0) / fmax(fabs(e0), 1.0);
    if (out_sum_force_norm) *out_sum_force_norm = sqrt(sum_f[0] * sum_f[0] + sum_f[1] * sum_f[1] + sum_f[2] * sum_f[2]);

    /* Central finite-difference verification of F = -dE/dr */
    if (out_fd_err) {
        memcpy(pos_tmp, pos, (size_t)n_atoms * 3u * sizeof(double));
        const double eps = 1e-6;
        double max_fd = 0.0;
        int n_check = n_atoms < 4 ? n_atoms : 4;
        for (int i = 0; i < n_check; ++i) {
            for (int a = 0; a < 3; ++a) {
                double orig = pos[3 * i + a];
                double ep = 0.0, em = 0.0;
                pos_tmp[3 * i + a] = orig + eps;
                if (ulg_nequip_eval_energy_and_forces(mlip, n_atoms, species, pos_tmp, &ep, f_dummy) != 0) {
                    free(f0); free(pos_rot); free(f_rot); free(pos_tmp); free(f_dummy);
                    return -1;
                }
                pos_tmp[3 * i + a] = orig - eps;
                if (ulg_nequip_eval_energy_and_forces(mlip, n_atoms, species, pos_tmp, &em, f_dummy) != 0) {
                    free(f0); free(pos_rot); free(f_rot); free(pos_tmp); free(f_dummy);
                    return -1;
                }
                pos_tmp[3 * i + a] = orig;
                double f_num = -(ep - em) / (2.0 * eps);
                double err = fabs(f0[3 * i + a] - f_num);
                if (err > max_fd) max_fd = err;
            }
        }
        *out_fd_err = max_fd;
    }

    free(f0); free(pos_rot); free(f_rot); free(pos_tmp); free(f_dummy);
    return 0;
}

int ulg_nequip_run_velocity_verlet(
    const UlgNequipMlip* mlip,
    int n_atoms,
    const int* species,
    const double* masses,
    double* pos_io,
    double* vel_io,
    double dt,
    int n_steps,
    UlgNequipMdReport* out_report
) {
    if (!mlip || !species || !masses || !pos_io || !vel_io || !out_report ||
        n_atoms < 2 || n_steps < 1 || !isfinite(dt) || !(dt > 0.0)) {
        return -1;
    }
    for (int i = 0; i < n_atoms; ++i) {
        if (!isfinite(masses[i]) || !(masses[i] > 0.0)) return -1;
        if (!isfinite(vel_io[(size_t)i * 3u + 0u]) ||
            !isfinite(vel_io[(size_t)i * 3u + 1u]) ||
            !isfinite(vel_io[(size_t)i * 3u + 2u])) {
            return -1;
        }
    }
    memset(out_report, 0, sizeof(*out_report));

    /* Verify symmetries at initial geometry */
    const double R_test[9] = {
         0.36, -0.48,  0.80,
         0.80,  0.60,  0.00,
        -0.48,  0.64,  0.60
    };
    double feq = 0.0, einv = 0.0, sf0 = 0.0, fd_err = 0.0;
    if (ulg_nequip_verify_symmetries(mlip, n_atoms, species, pos_io, R_test,
                                     &feq, &einv, &sf0, &fd_err) != 0) {
        return -1;
    }

    double* f_cur = (double*)calloc((size_t)n_atoms * 3u, sizeof(double));
    double* f_nxt = (double*)calloc((size_t)n_atoms * 3u, sizeof(double));
    if (!f_cur || !f_nxt) {
        free(f_cur); free(f_nxt);
        return -1;
    }

    double pe = 0.0;
    if (ulg_nequip_eval_energy_and_forces(mlip, n_atoms, species, pos_io, &pe, f_cur) != 0) {
        free(f_cur); free(f_nxt);
        return -1;
    }

    double ke = 0.0;
    for (int i = 0; i < n_atoms; ++i) {
        double vx = vel_io[3 * i + 0], vy = vel_io[3 * i + 1], vz = vel_io[3 * i + 2];
        ke += 0.5 * masses[i] * (vx * vx + vy * vy + vz * vz);
    }
    double e0 = ke + pe;
    double max_abs_drift = 0.0;
    double max_sum_f = sf0;

    out_report->n_atoms = n_atoms;
    out_report->n_steps = n_steps;
    out_report->num_weights_l1 = mlip->n_weights_l1;
    out_report->num_weights_l2 = mlip->n_weights_l2;
    out_report->initial_ke = ke;
    out_report->initial_pe = pe;
    out_report->initial_total_energy = e0;

    /* Symplectic Velocity-Verlet loop */
    for (int step = 0; step < n_steps; ++step) {
        for (int i = 0; i < n_atoms; ++i) {
            double inv_m = 1.0 / masses[i];
            for (int a = 0; a < 3; ++a) {
                double acc = f_cur[3 * i + a] * inv_m;
                pos_io[3 * i + a] += vel_io[3 * i + a] * dt + 0.5 * acc * dt * dt;
            }
        }
        if (ulg_nequip_eval_energy_and_forces(mlip, n_atoms, species, pos_io, &pe, f_nxt) != 0) {
            free(f_cur); free(f_nxt);
            return -1;
        }
        double sf[3] = { 0.0, 0.0, 0.0 };
        ke = 0.0;
        for (int i = 0; i < n_atoms; ++i) {
            double inv_m = 1.0 / masses[i];
            for (int a = 0; a < 3; ++a) {
                vel_io[3 * i + a] += 0.5 * (f_cur[3 * i + a] + f_nxt[3 * i + a]) * inv_m * dt;
                sf[a] += f_nxt[3 * i + a];
            }
            double vx = vel_io[3 * i + 0], vy = vel_io[3 * i + 1], vz = vel_io[3 * i + 2];
            ke += 0.5 * masses[i] * (vx * vx + vy * vy + vz * vz);
        }
        double sfn = sqrt(sf[0] * sf[0] + sf[1] * sf[1] + sf[2] * sf[2]);
        if (sfn > max_sum_f) max_sum_f = sfn;
        double drift = fabs((ke + pe) - e0);
        if (drift > max_abs_drift) max_abs_drift = drift;
        memcpy(f_cur, f_nxt, (size_t)n_atoms * 3u * sizeof(double));
    }

    out_report->final_ke = ke;
    out_report->final_pe = pe;
    out_report->final_total_energy = ke + pe;
    out_report->max_abs_energy_drift = max_abs_drift;
    out_report->max_rel_energy_drift = max_abs_drift / fmax(fabs(e0), 1.0);
    out_report->max_sum_force_norm = max_sum_f;
    out_report->force_equivariance_err = feq;
    out_report->energy_invariance_err = einv;
    out_report->fd_force_consistency_err = fd_err;

    free(f_cur);
    free(f_nxt);
    return 0;
}

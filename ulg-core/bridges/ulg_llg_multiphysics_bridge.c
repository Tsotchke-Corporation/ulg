/**
 * @file ulg_llg_multiphysics_bridge.c
 * @brief ULG 3D DEC `(H_ext, T, eps_ij)` <-> Live SbNN `llg_rk4_step` &
 *        `torque_net_forward` <-> Kelvin Magnetic Body Force Bridge.
 */

#include "ulg_llg_multiphysics_bridge.h"

#include <limits.h>
#include <math.h>
#include <stdint.h>
#include <stdlib.h>
#include <string.h>

static int checked_lattice_sites(int nx, int ny, int nz, size_t* out_sites) {
    if (nx <= 0 || ny <= 0 || nz <= 0 || !out_sites) return -1;
    size_t sx = (size_t)nx;
    size_t sy = (size_t)ny;
    size_t sz = (size_t)nz;
    if (sx > SIZE_MAX / sy) return -1;
    size_t sxy = sx * sy;
    if (sxy > SIZE_MAX / sz) return -1;
    size_t sites = sxy * sz;
    /* Must fit in int for torque_net_graph_t and 9*sites*sizeof(double) for grad_h_ext */
    if (sites > (size_t)INT_MAX / 9u) return -1;
    if (sites > SIZE_MAX / (9u * sizeof(double))) return -1;
    *out_sites = sites;
    return 0;
}

typedef struct {
    torque_net_graph_t graph;
    torque_net_params_t params;
    const double* b_ext_t;
    double strain_voigt[6];
    double me_b1_coeff;
    double me_b2_coeff;
    double* scratch_torque;
    int num_sites;
    int field_error;
} LlgFieldContext;

static int build_3d_lattice_graph(
    int nx, int ny, int nz, int periodic,
    int** out_src, int** out_dst, double** out_vec, int* out_num_edges
) {
    size_t n_nodes_sz = 0u;
    if (checked_lattice_sites(nx, ny, nz, &n_nodes_sz) != 0) return -1;
    if (nz == 1) {
        if (torque_net_build_grid(nx, ny, periodic, out_src, out_dst, out_vec, out_num_edges) != 0) {
            return -1;
        }
        /* Filter any self-edges i -> i (e.g. nx == 1 or ny == 1 with periodic == 1) */
        int ne_in = *out_num_edges;
        int ne_out = 0;
        for (int e = 0; e < ne_in; ++e) {
            if ((*out_src)[e] == (*out_dst)[e]) continue;
            if (ne_out != e) {
                (*out_src)[ne_out] = (*out_src)[e];
                (*out_dst)[ne_out] = (*out_dst)[e];
                (*out_vec)[(size_t)ne_out * 3u + 0u] = (*out_vec)[(size_t)e * 3u + 0u];
                (*out_vec)[(size_t)ne_out * 3u + 1u] = (*out_vec)[(size_t)e * 3u + 1u];
                (*out_vec)[(size_t)ne_out * 3u + 2u] = (*out_vec)[(size_t)e * 3u + 2u];
            }
            ne_out++;
        }
        *out_num_edges = ne_out;
        return 0;
    }
    if (n_nodes_sz > (size_t)INT_MAX / 6u) return -1;
    size_t max_edges = 6u * n_nodes_sz;
    if (max_edges > SIZE_MAX / (3u * sizeof(double))) return -1;
    int* src = (int*)malloc(max_edges * sizeof(int));
    int* dst = (int*)malloc(max_edges * sizeof(int));
    double* vec = (double*)malloc(max_edges * 3u * sizeof(double));
    if (!src || !dst || !vec) {
        free(src); free(dst); free(vec);
        return -1;
    }
    int ne = 0;
    const int dirs[6][3] = {
        { 1, 0, 0 }, { -1, 0, 0 },
        { 0, 1, 0 }, {  0,-1, 0 },
        { 0, 0, 1 }, {  0, 0,-1 }
    };
    for (int ix = 0; ix < nx; ++ix) {
        for (int iy = 0; iy < ny; ++iy) {
            for (int iz = 0; iz < nz; ++iz) {
                size_t u = ((size_t)ix * (size_t)ny + (size_t)iy) * (size_t)nz + (size_t)iz;
                for (int d = 0; d < 6; ++d) {
                    int jx = ix + dirs[d][0];
                    int jy = iy + dirs[d][1];
                    int jz = iz + dirs[d][2];
                    if (periodic) {
                        jx = (jx + nx) % nx;
                        jy = (jy + ny) % ny;
                        jz = (jz + nz) % nz;
                    } else {
                        if (jx < 0 || jx >= nx || jy < 0 || jy >= ny || jz < 0 || jz >= nz) continue;
                    }
                    size_t v = ((size_t)jx * (size_t)ny + (size_t)jy) * (size_t)nz + (size_t)jz;
                    if (v == u) continue;
                    src[ne] = (int)u;
                    dst[ne] = (int)v;
                    vec[(size_t)ne * 3u + 0u] = (double)dirs[d][0];
                    vec[(size_t)ne * 3u + 1u] = (double)dirs[d][1];
                    vec[(size_t)ne * 3u + 2u] = (double)dirs[d][2];
                    ne++;
                }
            }
        }
    }
    *out_src = src;
    *out_dst = dst;
    *out_vec = vec;
    *out_num_edges = ne;
    return 0;
}

static double thermal_saturation_ms(const UlgLlgMultiphysicsConfig* cfg) {
    if (!cfg || !isfinite(cfg->temp_k) || !isfinite(cfg->m_sat_0_a_per_m) ||
        !isfinite(cfg->t_curie_k) || !(cfg->t_curie_k > 0.0) || cfg->m_sat_0_a_per_m < 0.0) {
        return 0.0;
    }
    if (cfg->temp_k <= 0.0) return cfg->m_sat_0_a_per_m;
    if (cfg->temp_k >= cfg->t_curie_k) return 0.0;
    double red = 1.0 - (cfg->temp_k / cfg->t_curie_k);
    return cfg->m_sat_0_a_per_m * sqrt(red);
}

static void llg_coupled_effective_field(
    const double* m,
    double* b_eff,
    long num_sites,
    void* user_data
) {
    LlgFieldContext* ctx = (LlgFieldContext*)user_data;
    if (!ctx || !m || !b_eff || num_sites != (long)ctx->num_sites) {
        if (ctx) ctx->field_error = -1;
        return;
    }

    /* 1. Live SbNN SO(3)-equivariant TorqueNet exchange/DMI effective field */
    if (torque_net_forward(&ctx->graph, m, &ctx->params, ctx->scratch_torque) != 0) {
        ctx->field_error = -1;
        for (long i = 0; i < 3L * num_sites; ++i) b_eff[i] = NAN;
        return;
    }

    const double exx = ctx->strain_voigt[0];
    const double eyy = ctx->strain_voigt[1];
    const double ezz = ctx->strain_voigt[2];
    const double eyz = 0.5 * ctx->strain_voigt[3];
    const double ezx = 0.5 * ctx->strain_voigt[4];
    const double exy = 0.5 * ctx->strain_voigt[5];

    /* 2. Combine TorqueNet + ULG DEC Zeeman B_ext + Magnetoelastic strain anisotropy B_me */
    for (long i = 0; i < num_sites; ++i) {
        double mx = m[3 * i + 0];
        double my = m[3 * i + 1];
        double mz = m[3 * i + 2];

        double bme_x = -ctx->me_b1_coeff * exx * mx - ctx->me_b2_coeff * (exy * my + ezx * mz);
        double bme_y = -ctx->me_b1_coeff * eyy * my - ctx->me_b2_coeff * (exy * mx + eyz * mz);
        double bme_z = -ctx->me_b1_coeff * ezz * mz - ctx->me_b2_coeff * (ezx * mx + eyz * my);

        b_eff[3 * i + 0] = ctx->b_ext_t[3 * i + 0] + ctx->scratch_torque[3 * i + 0] + bme_x;
        b_eff[3 * i + 1] = ctx->b_ext_t[3 * i + 1] + ctx->scratch_torque[3 * i + 1] + bme_y;
        b_eff[3 * i + 2] = ctx->b_ext_t[3 * i + 2] + ctx->scratch_torque[3 * i + 2] + bme_z;
    }
}

/* Exact variational micromagnetic free energy E[m] whose -dE/dm_i equals B_eff,i
 * strictly for bilinear t-odd TorqueNet terms (w1, w4, w8) + Zeeman + magnetoelastic.
 * Rejects non-bilinear (w3, w6) or t-even (w0, w2, w5, w7) weights fail-closed (NAN). */
static int torque_params_are_variational_bilinear(const torque_net_params_t* p) {
    if (!p) return 0;
    if (!isfinite(p->w0) || !isfinite(p->w1) || !isfinite(p->w2) ||
        !isfinite(p->w3) || !isfinite(p->w4) || !isfinite(p->w5) ||
        !isfinite(p->w6) || !isfinite(p->w7) || !isfinite(p->w8) ||
        !isfinite(p->r_cut) || !isfinite(p->radial_order)) {
        return 0;
    }
    if (p->w0 != 0.0 || p->w2 != 0.0 || p->w3 != 0.0 ||
        p->w5 != 0.0 || p->w6 != 0.0 || p->w7 != 0.0) {
        return 0;
    }
    return 1;
}

static double compute_micromagnetic_energy(const LlgFieldContext* ctx, const double* m) {
    if (!ctx || !m || !torque_params_are_variational_bilinear(&ctx->params)) {
        return NAN;
    }
    double e_tot = 0.0;
    if (torque_net_forward(&ctx->graph, m, &ctx->params, ctx->scratch_torque) != 0) {
        return NAN;
    }
    const double exx = ctx->strain_voigt[0];
    const double eyy = ctx->strain_voigt[1];
    const double ezz = ctx->strain_voigt[2];
    const double eyz = 0.5 * ctx->strain_voigt[3];
    const double ezx = 0.5 * ctx->strain_voigt[4];
    const double exy = 0.5 * ctx->strain_voigt[5];

    for (int i = 0; i < ctx->num_sites; ++i) {
        double mx = m[3 * i + 0];
        double my = m[3 * i + 1];
        double mz = m[3 * i + 2];
        double e_zeeman = -(mx * ctx->b_ext_t[3 * i + 0] +
                            my * ctx->b_ext_t[3 * i + 1] +
                            mz * ctx->b_ext_t[3 * i + 2]);
        double e_torque = -0.5 * (mx * ctx->scratch_torque[3 * i + 0] +
                                  my * ctx->scratch_torque[3 * i + 1] +
                                  mz * ctx->scratch_torque[3 * i + 2]);
        double e_me = 0.5 * ctx->me_b1_coeff * (exx * mx * mx + eyy * my * my + ezz * mz * mz)
                    + ctx->me_b2_coeff * (exy * mx * my + eyz * my * mz + ezx * mz * mx);
        e_tot += e_zeeman + e_torque + e_me;
    }
    return e_tot;
}

UlgLlgMultiphysicsConfig ulg_llg_multiphysics_default_config(int nx, int ny, int nz) {
    UlgLlgMultiphysicsConfig cfg;
    memset(&cfg, 0, sizeof(cfg));
    cfg.nx = nx > 0 ? nx : 4;
    cfg.ny = ny > 0 ? ny : 4;
    cfg.nz = nz > 0 ? nz : 1;
    cfg.periodic = 1;
    cfg.dx_m = 5.0e-9;                 /* 5 nm micromagnetic exchange cell */
    cfg.m_sat_0_a_per_m = 1.71e6;      /* BCC Fe M_s(0) = 1.71 MA/m */
    cfg.t_curie_k = 1043.0;            /* Fe T_c = 1043 K */
    cfg.temp_k = 300.0;                /* Ambient 300 K */
    cfg.strain_voigt[0] = 1.0e-4;      /* Small tensile magnetoelastic strain */
    cfg.strain_voigt[1] = -0.3e-4;
    cfg.strain_voigt[2] = -0.3e-4;
    cfg.b1_magnetoelastic_j_m3 = -3.4e6; /* Fe B1 = -3.4 MJ/m^3 */
    cfg.b2_magnetoelastic_j_m3 =  7.8e6; /* Fe B2 = +7.8 MJ/m^3 */
    cfg.gamma_rad_per_t_s = 1.760859644e11;
    cfg.alpha_damping = 0.15;
    cfg.dt_s = 1.0e-13;                /* 0.1 ps RK4 step */
    cfg.n_steps = 40;
    cfg.torque_params.w4 = 0.65;       /* Ferromagnetic exchange field (T) */
    cfg.torque_params.w1 = 0.08;       /* Interfacial DMI chiral field (T) */
    cfg.torque_params.r_cut = 1.5;
    cfg.torque_params.radial_order = 2.0;
    cfg.enforce_t_odd = true;
    return cfg;
}

int ulg_llg_compute_kelvin_body_force(
    const UlgLlgMultiphysicsConfig* cfg,
    const double* m_unit,
    const double* h_ext_a_per_m,
    const double* grad_h_ext_opt,
    double* out_kelvin_force_n_m3
) {
    if (!cfg || !m_unit || !h_ext_a_per_m || !out_kelvin_force_n_m3) return -1;
    if (!isfinite(cfg->dx_m) || !(cfg->dx_m > 0.0) ||
        !isfinite(cfg->t_curie_k) || !(cfg->t_curie_k > 0.0) ||
        !isfinite(cfg->temp_k) || cfg->temp_k < 0.0 ||
        !isfinite(cfg->m_sat_0_a_per_m) || cfg->m_sat_0_a_per_m < 0.0) {
        return -1;
    }
    size_t n_sites_sz = 0u;
    if (checked_lattice_sites(cfg->nx, cfg->ny, cfg->nz, &n_sites_sz) != 0) {
        return -1;
    }
    for (size_t i = 0u; i < 3u * n_sites_sz; ++i) {
        if (!isfinite(m_unit[i]) || !isfinite(h_ext_a_per_m[i])) return -1;
    }
    if (grad_h_ext_opt) {
        for (size_t i = 0u; i < 9u * n_sites_sz; ++i) {
            if (!isfinite(grad_h_ext_opt[i])) return -1;
        }
    }
    const int nx = cfg->nx, ny = cfg->ny, nz = cfg->nz;
    const double ms_eff = thermal_saturation_ms(cfg);
    const double inv_dx = 1.0 / cfg->dx_m;

    for (int ix = 0; ix < nx; ++ix) {
        for (int iy = 0; iy < ny; ++iy) {
            for (int iz = 0; iz < nz; ++iz) {
                size_t idx = ((size_t)ix * (size_t)ny + (size_t)iy) * (size_t)nz + (size_t)iz;
                double M[3] = {
                    ms_eff * m_unit[3u * idx + 0u],
                    ms_eff * m_unit[3u * idx + 1u],
                    ms_eff * m_unit[3u * idx + 2u]
                };
                double gradH[3][3]; /* gradH[a][b] = d(H_a)/d(x_b) */
                if (grad_h_ext_opt) {
                    const double* g = &grad_h_ext_opt[9u * idx];
                    for (int a = 0; a < 3; ++a) {
                        for (int b = 0; b < 3; ++b) gradH[a][b] = g[3 * a + b];
                    }
                } else {
                    int ixm = (ix > 0) ? (ix - 1) : (cfg->periodic ? (nx - 1) : 0);
                    int ixp = (ix + 1 < nx) ? (ix + 1) : (cfg->periodic ? 0 : (nx - 1));
                    int iym = (iy > 0) ? (iy - 1) : (cfg->periodic ? (ny - 1) : 0);
                    int iyp = (iy + 1 < ny) ? (iy + 1) : (cfg->periodic ? 0 : (ny - 1));
                    int izm = (iz > 0) ? (iz - 1) : (cfg->periodic ? (nz - 1) : 0);
                    int izp = (iz + 1 < nz) ? (iz + 1) : (cfg->periodic ? 0 : (nz - 1));

                    double dx_x = (ixp == ixm) ? 1.0 : ((ixp == ix + 1 && ixm == ix - 1) ? 2.0 : ((ixp == 0 || ixm == nx - 1) && cfg->periodic && nx > 2 ? 2.0 : 1.0));
                    double dx_y = (iyp == iym) ? 1.0 : ((iyp == iy + 1 && iym == iy - 1) ? 2.0 : ((iyp == 0 || iym == ny - 1) && cfg->periodic && ny > 2 ? 2.0 : 1.0));
                    double dx_z = (izp == izm) ? 1.0 : ((izp == iz + 1 && izm == iz - 1) ? 2.0 : ((izp == 0 || izm == nz - 1) && cfg->periodic && nz > 2 ? 2.0 : 1.0));

                    size_t id_xm = ((size_t)ixm * (size_t)ny + (size_t)iy) * (size_t)nz + (size_t)iz;
                    size_t id_xp = ((size_t)ixp * (size_t)ny + (size_t)iy) * (size_t)nz + (size_t)iz;
                    size_t id_ym = ((size_t)ix * (size_t)ny + (size_t)iym) * (size_t)nz + (size_t)iz;
                    size_t id_yp = ((size_t)ix * (size_t)ny + (size_t)iyp) * (size_t)nz + (size_t)iz;
                    size_t id_zm = ((size_t)ix * (size_t)ny + (size_t)iy) * (size_t)nz + (size_t)izm;
                    size_t id_zp = ((size_t)ix * (size_t)ny + (size_t)iy) * (size_t)nz + (size_t)izp;

                    for (int a = 0; a < 3; ++a) {
                        gradH[a][0] = (nx > 1) ? ((h_ext_a_per_m[3u * id_xp + (size_t)a] - h_ext_a_per_m[3u * id_xm + (size_t)a]) * inv_dx / dx_x) : 0.0;
                        gradH[a][1] = (ny > 1) ? ((h_ext_a_per_m[3u * id_yp + (size_t)a] - h_ext_a_per_m[3u * id_ym + (size_t)a]) * inv_dx / dx_y) : 0.0;
                        gradH[a][2] = (nz > 1) ? ((h_ext_a_per_m[3u * id_zp + (size_t)a] - h_ext_a_per_m[3u * id_zm + (size_t)a]) * inv_dx / dx_z) : 0.0;
                    }
                }
                for (int a = 0; a < 3; ++a) {
                    double m_dot_grad_ha = M[0] * gradH[a][0] + M[1] * gradH[a][1] + M[2] * gradH[a][2];
                    out_kelvin_force_n_m3[3u * idx + (size_t)a] = ULG_MU0_H_PER_M * m_dot_grad_ha;
                }
            }
        }
    }
    return 0;
}

double ulg_llg_verify_so3_equivariance(
    const UlgLlgMultiphysicsConfig* cfg,
    const double* m_unit,
    const double R_3x3[9]
) {
    if (!cfg || !m_unit || !R_3x3) return -1.0;
    size_t n_sites_sz = 0u;
    if (checked_lattice_sites(cfg->nx, cfg->ny, cfg->nz, &n_sites_sz) != 0) return -1.0;
    for (size_t i = 0u; i < 3u * n_sites_sz; ++i) {
        if (!isfinite(m_unit[i])) return -1.0;
    }
    for (int i = 0; i < 9; ++i) {
        if (!isfinite(R_3x3[i])) return -1.0;
    }
    int* src = NULL;
    int* dst = NULL;
    double* vec = NULL;
    int ne = 0;
    if (build_3d_lattice_graph(cfg->nx, cfg->ny, cfg->nz, cfg->periodic, &src, &dst, &vec, &ne) != 0) {
        return -1.0;
    }
    torque_net_graph_t g;
    g.num_nodes = (int)n_sites_sz;
    g.num_edges = ne;
    g.edge_src = src;
    g.edge_dst = dst;
    g.edge_vec = vec;
    torque_net_params_t p = cfg->torque_params;
    if (cfg->enforce_t_odd) torque_net_zero_t_even_weights(&p);
    double res = torque_net_equivariance_residual(&g, m_unit, &p, R_3x3);
    free(src); free(dst); free(vec);
    return res;
}

int ulg_llg_multiphysics_step(
    const UlgLlgMultiphysicsConfig* cfg,
    double* m_io,
    const double* h_ext_a_per_m,
    const double* grad_h_ext_opt,
    double* out_kelvin_force_n_m3,
    UlgLlgMultiphysicsReport* out_report
) {
    if (!cfg || !m_io || !h_ext_a_per_m || !out_kelvin_force_n_m3 || !out_report) return -1;
    if (cfg->n_steps <= 0 ||
        !isfinite(cfg->dx_m) || !(cfg->dx_m > 0.0) ||
        !isfinite(cfg->dt_s) || !(cfg->dt_s > 0.0) ||
        !isfinite(cfg->gamma_rad_per_t_s) || !(cfg->gamma_rad_per_t_s > 0.0) ||
        !isfinite(cfg->t_curie_k) || !(cfg->t_curie_k > 0.0) ||
        !isfinite(cfg->temp_k) || cfg->temp_k < 0.0 ||
        !isfinite(cfg->m_sat_0_a_per_m) || cfg->m_sat_0_a_per_m < 0.0 ||
        !isfinite(cfg->b1_magnetoelastic_j_m3) || !isfinite(cfg->b2_magnetoelastic_j_m3) ||
        !isfinite(cfg->alpha_damping) || cfg->alpha_damping < 0.0) {
        return -1;
    }
    for (int k = 0; k < 6; ++k) {
        if (!isfinite(cfg->strain_voigt[k])) return -1;
    }
    size_t n_sites_sz = 0u;
    if (checked_lattice_sites(cfg->nx, cfg->ny, cfg->nz, &n_sites_sz) != 0) {
        return -1;
    }
    if (grad_h_ext_opt) {
        for (size_t i = 0u; i < 9u * n_sites_sz; ++i) {
            if (!isfinite(grad_h_ext_opt[i])) return -1;
        }
    }
    memset(out_report, 0, sizeof(*out_report));

    const int n_sites = (int)n_sites_sz;
    int* edge_src = NULL;
    int* edge_dst = NULL;
    double* edge_vec = NULL;
    int num_edges = 0;
    if (build_3d_lattice_graph(cfg->nx, cfg->ny, cfg->nz, cfg->periodic,
                               &edge_src, &edge_dst, &edge_vec, &num_edges) != 0) {
        return -1;
    }

    double* b_ext_t = (double*)malloc(n_sites_sz * 3u * sizeof(double));
    double* scratch = (double*)calloc(n_sites_sz * 3u, sizeof(double));
    if (!b_ext_t || !scratch) {
        free(edge_src); free(edge_dst); free(edge_vec); free(b_ext_t); free(scratch);
        return -1;
    }
    for (size_t i = 0u; i < 3u * n_sites_sz; ++i) {
        if (!isfinite(m_io[i]) || !isfinite(h_ext_a_per_m[i])) {
            free(edge_src); free(edge_dst); free(edge_vec); free(b_ext_t); free(scratch);
            return -1;
        }
        b_ext_t[i] = ULG_MU0_H_PER_M * h_ext_a_per_m[i];
    }

    /* Project initial spins cleanly onto S^2 */
    llg_renormalize(m_io, (long)n_sites);

    const double ms_eff = thermal_saturation_ms(cfg);
    /* B_me = -(1/M_s) d(u_me)/dm has exact SI units of Tesla: (J/m^3)/(A/m) = T.
     * Smooth C^inf Tikhonov regularization near M_s -> 0 avoids any jump discontinuity at T -> T_c. */
    const double ms_reg = fmax(1.0e-6 * cfg->m_sat_0_a_per_m, 1.0e-6);
    const double inv_ms = (2.0 * ms_eff) / (ms_eff * ms_eff + ms_reg * ms_reg);

    LlgFieldContext fctx;
    memset(&fctx, 0, sizeof(fctx));
    fctx.graph.num_nodes = n_sites;
    fctx.graph.num_edges = num_edges;
    fctx.graph.edge_src = edge_src;
    fctx.graph.edge_dst = edge_dst;
    fctx.graph.edge_vec = edge_vec;
    fctx.params = cfg->torque_params;
    if (cfg->enforce_t_odd) torque_net_zero_t_even_weights(&fctx.params);
    fctx.b_ext_t = b_ext_t;
    memcpy(fctx.strain_voigt, cfg->strain_voigt, sizeof(fctx.strain_voigt));
    fctx.me_b1_coeff = cfg->b1_magnetoelastic_j_m3 * inv_ms;
    fctx.me_b2_coeff = cfg->b2_magnetoelastic_j_m3 * inv_ms;
    fctx.scratch_torque = scratch;
    fctx.num_sites = n_sites;

    /* Verify SO(3) equivariance (non-trivial 3D rotation) & time-reversal parity */
    const double R_test[9] = {
         0.36, -0.48,  0.80,
         0.80,  0.60,  0.00,
        -0.48,  0.64,  0.60
    };
    double so3_err = torque_net_equivariance_residual(&fctx.graph, m_io, &fctx.params, R_test);
    double tr_err = torque_net_time_reversal_residual(&fctx.graph, m_io, &fctx.params);

    llg_config_t llg_cfg = llg_config_defaults();
    llg_cfg.gamma = cfg->gamma_rad_per_t_s;
    llg_cfg.alpha = cfg->alpha_damping;
    llg_cfg.dt = cfg->dt_s;
    llg_cfg.field_fn = llg_coupled_effective_field;
    llg_cfg.field_user_data = &fctx;

    double e_before = compute_micromagnetic_energy(&fctx, m_io);
    if (!isfinite(e_before)) {
        free(edge_src); free(edge_dst); free(edge_vec); free(b_ext_t); free(scratch);
        return -1;
    }
    double e_prev = e_before;
    double max_norm_err = 0.0;
    double max_de_inc = 0.0;

    for (int step = 0; step < cfg->n_steps; ++step) {
        fctx.field_error = 0;
        if (llg_rk4_step(&llg_cfg, m_io, (long)n_sites) != 0 || fctx.field_error != 0) {
            free(edge_src); free(edge_dst); free(edge_vec); free(b_ext_t); free(scratch);
            return -1;
        }
        for (int i = 0; i < n_sites; ++i) {
            double mx = m_io[(size_t)i * 3u + 0u];
            double my = m_io[(size_t)i * 3u + 1u];
            double mz = m_io[(size_t)i * 3u + 2u];
            if (!isfinite(mx) || !isfinite(my) || !isfinite(mz)) {
                free(edge_src); free(edge_dst); free(edge_vec); free(b_ext_t); free(scratch);
                return -1;
            }
            double nrm = sqrt(mx * mx + my * my + mz * mz);
            double err = fabs(nrm - 1.0);
            if (err > max_norm_err) max_norm_err = err;
        }
        double e_cur = compute_micromagnetic_energy(&fctx, m_io);
        if (!isfinite(e_cur)) {
            free(edge_src); free(edge_dst); free(edge_vec); free(b_ext_t); free(scratch);
            return -1;
        }
        double de = e_cur - e_prev;
        if (de > max_de_inc) max_de_inc = de;
        e_prev = e_cur;
    }

    /* Compute Kelvin magnetic body force feedback f_K = mu_0 (M . grad) H_ext */
    if (ulg_llg_compute_kelvin_body_force(cfg, m_io, h_ext_a_per_m, grad_h_ext_opt, out_kelvin_force_n_m3) != 0) {
        free(edge_src); free(edge_dst); free(edge_vec); free(b_ext_t); free(scratch);
        return -1;
    }

    double max_fk = 0.0;
    double net_fk[3] = { 0.0, 0.0, 0.0 };
    double avg_mx = 0.0, avg_my = 0.0;
    for (int i = 0; i < n_sites; ++i) {
        double fx = out_kelvin_force_n_m3[3 * i + 0];
        double fy = out_kelvin_force_n_m3[3 * i + 1];
        double fz = out_kelvin_force_n_m3[3 * i + 2];
        double fmag = sqrt(fx * fx + fy * fy + fz * fz);
        if (fmag > max_fk) max_fk = fmag;
        net_fk[0] += fx; net_fk[1] += fy; net_fk[2] += fz;
        avg_mx += m_io[3 * i + 0];
        avg_my += m_io[3 * i + 1];
    }

    out_report->num_sites = n_sites;
    out_report->steps_executed = cfg->n_steps;
    out_report->m_sat_eff_a_per_m = ms_eff;
    out_report->max_unit_norm_err = max_norm_err;
    out_report->energy_before_t = e_before;
    out_report->energy_after_t = e_prev;
    out_report->max_step_energy_increase = max_de_inc;
    out_report->energy_dissipative_ok = (cfg->alpha_damping > 0.0)
        ? ((e_prev <= e_before + 1e-11 && max_de_inc <= 1e-11) ? 1 : 0)
        : 1;
    out_report->so3_equivariance_err = so3_err;
    out_report->time_reversal_err = tr_err;
    out_report->max_kelvin_force_n_m3 = max_fk;
    out_report->net_kelvin_force_n_m3[0] = net_fk[0] / (double)n_sites;
    out_report->net_kelvin_force_n_m3[1] = net_fk[1] / (double)n_sites;
    out_report->net_kelvin_force_n_m3[2] = net_fk[2] / (double)n_sites;
    out_report->transverse_spin_order.re = avg_mx / (double)n_sites;
    out_report->transverse_spin_order.im = avg_my / (double)n_sites;

    free(edge_src);
    free(edge_dst);
    free(edge_vec);
    free(b_ext_t);
    free(scratch);
    return 0;
}

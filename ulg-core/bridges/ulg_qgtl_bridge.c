/**
 * @file ulg_qgtl_bridge.c
 * @brief Direct Compiled QGTL Bridge computing exact Quantum Geometric Tensor,
 *        Fubini-Study metric, Berry curvature, QFI = 4 g, and quantized Chern numbers
 *        via QGTL's exact structs & compiled `geometric_compose_qgt` API.
 */

#include "ulg_qgtl_bridge.h"

#include <complex.h>
#include <math.h>
#include <stdlib.h>
#include <string.h>

#ifndef M_PI
#define M_PI 3.14159265358979323846
#endif

static double _Complex inner_prod(
    const double _Complex* a,
    const double _Complex* b,
    size_t dim
) {
    double _Complex acc = 0.0;
    for (size_t i = 0u; i < dim; ++i) {
        acc += conj(a[i]) * b[i];
    }
    return acc;
}

static int normalize_state(double _Complex* psi, size_t dim) {
    double norm2 = creal(inner_prod(psi, psi, dim));
    if (!isfinite(norm2) || norm2 <= 1e-30) return -1;
    double inv_n = 1.0 / sqrt(norm2);
    for (size_t i = 0u; i < dim; ++i) psi[i] *= inv_n;
    return 0;
}

/* Gauge-align |psi_shifted> to |psi0> by removing relative global phase so central
 * differences remain smooth across any parameter patch. Fails closed (-1) if overlap <= 1e-15. */
static int align_phase(const double _Complex* ref, double _Complex* target, size_t dim) {
    double _Complex ov = inner_prod(ref, target, dim);
    double mag = cabs(ov);
    if (!isfinite(mag) || mag <= 1e-15) {
        return -1;
    }
    double _Complex phase = conj(ov) / mag;
    for (size_t i = 0u; i < dim; ++i) target[i] *= phase;
    return 0;
}

static int fhs_link_unit(
    const double _Complex* u_a,
    const double _Complex* u_b,
    size_t dim,
    double _Complex* link_out
) {
    double _Complex ov = inner_prod(u_a, u_b, dim);
    double mag = cabs(ov);
    if (!isfinite(mag) || mag <= 1e-15) {
        return -1;
    }
    *link_out = ov / mag;
    return 0;
}

qgt_error_t ulg_qgtl_eval_point_2d(
    UlgStateEvalFn state_fn,
    void* user_data,
    size_t hilbert_dim,
    double p0,
    double p1,
    double step_h,
    UlgQgtPointResult* out
) {
    if (!state_fn || !out || hilbert_dim == 0u || !isfinite(p0) || !isfinite(p1) ||
        !isfinite(step_h) || step_h < 1e-10) {
        return QGT_ERROR_INVALID_ARGUMENT;
    }
    memset(out, 0, sizeof(*out));

    double _Complex* psi0 = (double _Complex*)calloc(hilbert_dim, sizeof(double _Complex));
    double _Complex* psi_p = (double _Complex*)calloc(hilbert_dim, sizeof(double _Complex));
    double _Complex* psi_m = (double _Complex*)calloc(hilbert_dim, sizeof(double _Complex));
    double _Complex* dpsi[2] = {
        (double _Complex*)calloc(hilbert_dim, sizeof(double _Complex)),
        (double _Complex*)calloc(hilbert_dim, sizeof(double _Complex))
    };
    if (!psi0 || !psi_p || !psi_m || !dpsi[0] || !dpsi[1]) {
        free(psi0); free(psi_p); free(psi_m); free(dpsi[0]); free(dpsi[1]);
        return QGT_ERROR_ALLOCATION_FAILED;
    }

    qgt_error_t status = QGT_SUCCESS;
    double base[2] = { p0, p1 };
    if (state_fn(base, 2u, hilbert_dim, psi0, user_data) != 0 ||
        normalize_state(psi0, hilbert_dim) != 0) {
        status = QGT_ERROR_COMPUTATION_FAILED;
        goto cleanup_vecs;
    }

    for (size_t mu = 0u; mu < 2u; ++mu) {
        double pp[2] = { p0, p1 };
        double pm[2] = { p0, p1 };
        pp[mu] += step_h;
        pm[mu] -= step_h;
        if (state_fn(pp, 2u, hilbert_dim, psi_p, user_data) != 0 ||
            state_fn(pm, 2u, hilbert_dim, psi_m, user_data) != 0 ||
            normalize_state(psi_p, hilbert_dim) != 0 ||
            normalize_state(psi_m, hilbert_dim) != 0) {
            status = QGT_ERROR_COMPUTATION_FAILED;
            goto cleanup_vecs;
        }
        if (align_phase(psi0, psi_p, hilbert_dim) != 0 ||
            align_phase(psi0, psi_m, hilbert_dim) != 0) {
            status = QGT_ERROR_COMPUTATION_FAILED;
            goto cleanup_vecs;
        }
        for (size_t i = 0u; i < hilbert_dim; ++i) {
            dpsi[mu][i] = (psi_p[i] - psi_m[i]) / (2.0 * step_h);
        }
    }

    /* Exact Quantum Geometric Tensor: Q_mu_nu = <d_mu psi | (1 - |psi><psi|) | d_nu psi> */
    double _Complex ov_d[2];
    ov_d[0] = inner_prod(psi0, dpsi[0], hilbert_dim);
    ov_d[1] = inner_prod(psi0, dpsi[1], hilbert_dim);

    double _Complex q_direct[4];
    for (size_t mu = 0u; mu < 2u; ++mu) {
        for (size_t nu = 0u; nu < 2u; ++nu) {
            size_t idx = mu * 2u + nu;
            double _Complex raw = inner_prod(dpsi[mu], dpsi[nu], hilbert_dim)
                                - conj(ov_d[mu]) * ov_d[nu];
            q_direct[idx] = raw;
            out->g_metric[idx] = creal(raw);
            /* Exact QGTL convention from geometric_conventions.h: F_mu_nu = -2 Im Q_mu_nu */
            out->berry_curvature[idx] = qgt_berry_curvature_from_qgt_imag(cimag(raw));
            /* Exact Quantum Fisher Information: QFI = 4 * g */
            out->qfi[idx] = 4.0 * out->g_metric[idx];
        }
    }

    /* Populate live QGTL structs and compose via compiled QGTL `geometric_compose_qgt` */
    quantum_geometric_metric_t* qgtl_metric = NULL;
    quantum_geometric_curvature_t* qgtl_curv = NULL;
    status = geometric_create_metric(&qgtl_metric, GEOMETRIC_METRIC_FUBINI_STUDY, 2u);
    if (status != QGT_SUCCESS) goto cleanup_vecs;
    status = geometric_create_curvature(&qgtl_curv, GEOMETRIC_CURVATURE_BERRY, 2u);
    if (status != QGT_SUCCESS) {
        geometric_destroy_metric(qgtl_metric);
        goto cleanup_vecs;
    }

    for (size_t idx = 0u; idx < 4u; ++idx) {
        qgtl_metric->components[idx].real = (float)out->g_metric[idx];
        qgtl_metric->components[idx].imag = 0.0f;
        qgtl_curv->components[idx].real = (float)out->berry_curvature[idx];
        qgtl_curv->components[idx].imag = 0.0f;
    }
    qgtl_metric->is_symmetric = true;
    qgtl_curv->is_flat = (fabs(out->berry_curvature[1]) < 1e-12);

    status = geometric_compose_qgt(out->qgt_composed, qgtl_metric, qgtl_curv, 2u);
    if (status == QGT_SUCCESS) {
        double max_err = 0.0;
        for (size_t idx = 0u; idx < 4u; ++idx) {
            double er = fabs((double)out->qgt_composed[idx].real - creal(q_direct[idx]));
            double ei = fabs((double)out->qgt_composed[idx].imag - cimag(q_direct[idx]));
            double e = sqrt(er * er + ei * ei);
            if (e > max_err) max_err = e;
        }
        out->compose_max_err = max_err;
    }

    geometric_destroy_curvature(qgtl_curv);
    geometric_destroy_metric(qgtl_metric);

cleanup_vecs:
    free(psi0);
    free(psi_p);
    free(psi_m);
    free(dpsi[0]);
    free(dpsi[1]);
    return status;
}

/* ---- 2-Band QWZ Chern Insulator: H(k) = -d(k) . sigma ---- */

typedef struct QwzCtx {
    double mass_m;
    int    south_chart; /* 0 = north-regular gauge, 1 = south-regular gauge */
} QwzCtx;

/* Ground state |u_occ(k)> of H(k) = -d(k) . sigma is the +1 eigenstate of n(k) . sigma,
 * where d(k) = (sin kx, sin ky, m + cos kx + cos ky), n = d / |d|.
 * Under QGTL's exact convention F = -2 Im Q:
 *   C(m = -1.0) = -1, C(m = +1.0) = +1, C(m = +3.0) = 0. */
static int qwz_occupied_state_eval(
    const double* k,
    size_t param_dim,
    size_t hilbert_dim,
    double _Complex* psi_out,
    void* user_data
) {
    (void)param_dim;
    (void)hilbert_dim;
    const QwzCtx* ctx = (const QwzCtx*)user_data;
    const double dx = sin(k[0]);
    const double dy = sin(k[1]);
    const double dz = ctx->mass_m + cos(k[0]) + cos(k[1]);
    const double r = sqrt(dx * dx + dy * dy + dz * dz);
    if (r < 1e-14) return -1;
    const double nx = dx / r;
    const double ny = dy / r;
    const double nz = dz / r;

    if (!ctx->south_chart) {
        /* Regular everywhere except nz = -1: |u+> = (1 + nz, nx + i ny) / sqrt(2(1 + nz)) */
        double denom = sqrt(2.0 * (1.0 + nz));
        psi_out[0] = (1.0 + nz) / denom;
        psi_out[1] = (nx + I * ny) / denom;
    } else {
        /* Regular everywhere except nz = +1: |u+> = (nx - i ny, 1 - nz) / sqrt(2(1 - nz)) */
        double denom = sqrt(2.0 * (1.0 - nz));
        psi_out[0] = (nx - I * ny) / denom;
        psi_out[1] = (1.0 - nz) / denom;
    }
    return 0;
}

qgt_error_t ulg_qgtl_qwz_chern_insulator(
    double mass_m,
    size_t nk_grid,
    UlgQgtSurfaceResult* out
) {
    if (!out || nk_grid < 8u || nk_grid > 4096u || !isfinite(mass_m)) {
        return QGT_ERROR_INVALID_ARGUMENT;
    }
    memset(out, 0, sizeof(*out));

    const size_t n_pts = nk_grid * nk_grid;
    double _Complex* states = (double _Complex*)calloc(n_pts * 2u, sizeof(double _Complex));
    if (!states) {
        return QGT_ERROR_ALLOCATION_FAILED;
    }

    const double dk = (2.0 * M_PI) / (double)nk_grid;
    const double h = 1e-5;
    double trace_g_acc = 0.0;
    double max_compose = 0.0;
    double max_sym = 0.0;
    double max_antisym = 0.0;

    /* 1. Evaluate periodic Brillouin-zone eigenstates and local QGT metric / QGTL composition */
    for (size_t ix = 0u; ix < nk_grid; ++ix) {
        double kx = -M_PI + ((double)ix + 0.5) * dk;
        for (size_t iy = 0u; iy < nk_grid; ++iy) {
            double ky = -M_PI + ((double)iy + 0.5) * dk;
            double dz = mass_m + cos(kx) + cos(ky);

            QwzCtx ctx;
            ctx.mass_m = mass_m;
            ctx.south_chart = (dz < 0.0) ? 1 : 0;

            double kpt[2] = { kx, ky };
            double _Complex* u = &states[(ix * nk_grid + iy) * 2u];
            if (qwz_occupied_state_eval(kpt, 2u, 2u, u, &ctx) != 0 ||
                normalize_state(u, 2u) != 0) {
                free(states);
                return QGT_ERROR_COMPUTATION_FAILED;
            }

            UlgQgtPointResult pt;
            qgt_error_t err = ulg_qgtl_eval_point_2d(
                qwz_occupied_state_eval, &ctx, 2u, kx, ky, h, &pt
            );
            if (err != QGT_SUCCESS) {
                free(states);
                return err;
            }

            trace_g_acc += (pt.g_metric[0] + pt.g_metric[3]) * dk * dk;
            if (pt.compose_max_err > max_compose) max_compose = pt.compose_max_err;
            double sym = fabs(pt.g_metric[1] - pt.g_metric[2]);
            double asym = fabs(pt.berry_curvature[1] + pt.berry_curvature[2]);
            if (sym > max_sym) max_sym = sym;
            if (asym > max_antisym) max_antisym = asym;
        }
    }

    /* 2. Exact gauge-invariant Fukui-Hatsugai-Suzuki (FHS) plaquette Berry flux:
     *    U_x(k) = <u(k)|u(k+dk_x)> / |...|,  U_y(k) = <u(k)|u(k+dk_y)> / |...|
     *    plaq(k) = U_x(k) * U_y(k+dk_x) * U_x^*(k+dk_y) * U_y^*(k)
     *    Under QGTL's sign convention (geometric_conventions.h):
     *    F_plaq(k) = qgt_principal_phase(-arg(plaq(k))), C = (1 / 2pi) sum F_plaq(k). */
    double flux_acc = 0.0;
    for (size_t ix = 0u; ix < nk_grid; ++ix) {
        size_t ix1 = (ix + 1u) % nk_grid;
        for (size_t iy = 0u; iy < nk_grid; ++iy) {
            size_t iy1 = (iy + 1u) % nk_grid;
            const double _Complex* u00 = &states[(ix  * nk_grid + iy ) * 2u];
            const double _Complex* u10 = &states[(ix1 * nk_grid + iy ) * 2u];
            const double _Complex* u11 = &states[(ix1 * nk_grid + iy1) * 2u];
            const double _Complex* u01 = &states[(ix  * nk_grid + iy1) * 2u];

            double _Complex ux0, uy1, ux1, uy0;
            if (fhs_link_unit(u00, u10, 2u, &ux0) != 0 ||
                fhs_link_unit(u10, u11, 2u, &uy1) != 0 ||
                fhs_link_unit(u01, u11, 2u, &ux1) != 0 ||
                fhs_link_unit(u00, u01, 2u, &uy0) != 0) {
                free(states);
                return QGT_ERROR_COMPUTATION_FAILED;
            }
            double _Complex plaq = ux0 * uy1 * conj(ux1) * conj(uy0);
            double f_plaq = qgt_principal_phase(qgt_berry_phase_from_link_phase_sum(carg(plaq)));
            flux_acc += f_plaq;
        }
    }

    free(states);

    out->berry_flux = flux_acc;
    out->chern_raw = qgt_chern_from_flux(flux_acc);
    out->chern_int = (int)llround(out->chern_raw);
    out->integrated_trace_g = qgt_chern_from_flux(trace_g_acc);
    out->max_compose_err = max_compose;
    out->max_metric_sym_err = max_sym;
    out->max_curv_antisym_err = max_antisym;
    return QGT_SUCCESS;
}

/* ---- Bloch Sphere Spin-1/2 State |psi_-(theta, phi)> ---- */

static int bloch_spin_down_eval(
    const double* angles,
    size_t param_dim,
    size_t hilbert_dim,
    double _Complex* psi_out,
    void* user_data
) {
    (void)param_dim;
    (void)hilbert_dim;
    (void)user_data;
    const double theta = angles[0];
    const double phi = angles[1];
    psi_out[0] = sin(0.5 * theta);
    psi_out[1] = -(cos(phi) + I * sin(phi)) * cos(0.5 * theta);
    return 0;
}

qgt_error_t ulg_qgtl_bloch_spin_half(
    double sample_theta,
    double sample_phi,
    size_t n_theta,
    size_t n_phi,
    UlgQgtPointResult* out_point,
    UlgQgtSurfaceResult* out_sphere
) {
    if (!out_point || !out_sphere || n_theta < 8u || n_phi < 8u ||
        !isfinite(sample_theta) || !isfinite(sample_phi)) {
        return QGT_ERROR_INVALID_ARGUMENT;
    }
    memset(out_point, 0, sizeof(*out_point));
    memset(out_sphere, 0, sizeof(*out_sphere));

    const double h = 1e-5;
    qgt_error_t err = ulg_qgtl_eval_point_2d(
        bloch_spin_down_eval, NULL, 2u, sample_theta, sample_phi, h, out_point
    );
    if (err != QGT_SUCCESS) return err;

    const double dth = M_PI / (double)n_theta;
    const double dph = (2.0 * M_PI) / (double)n_phi;
    double flux_acc = 0.0;
    double tr_g_acc = 0.0;
    double max_compose = out_point->compose_max_err;
    double max_sym = fabs(out_point->g_metric[1] - out_point->g_metric[2]);
    double max_antisym = fabs(out_point->berry_curvature[1] + out_point->berry_curvature[2]);

    for (size_t it = 0u; it < n_theta; ++it) {
        double th = ((double)it + 0.5) * dth;
        for (size_t ip = 0u; ip < n_phi; ++ip) {
            double ph = ((double)ip + 0.5) * dph;
            UlgQgtPointResult pt;
            err = ulg_qgtl_eval_point_2d(bloch_spin_down_eval, NULL, 2u, th, ph, h, &pt);
            if (err != QGT_SUCCESS) return err;
            flux_acc += pt.berry_curvature[1] * dth * dph;
            tr_g_acc += (pt.g_metric[0] + pt.g_metric[3]) * dth * dph;
            if (pt.compose_max_err > max_compose) max_compose = pt.compose_max_err;
            double sym = fabs(pt.g_metric[1] - pt.g_metric[2]);
            double asym = fabs(pt.berry_curvature[1] + pt.berry_curvature[2]);
            if (sym > max_sym) max_sym = sym;
            if (asym > max_antisym) max_antisym = asym;
        }
    }

    out_sphere->berry_flux = flux_acc;
    out_sphere->chern_raw = qgt_chern_from_flux(flux_acc);
    out_sphere->chern_int = (int)llround(out_sphere->chern_raw);
    out_sphere->integrated_trace_g = qgt_chern_from_flux(tr_g_acc);
    out_sphere->max_compose_err = max_compose;
    out_sphere->max_metric_sym_err = max_sym;
    out_sphere->max_curv_antisym_err = max_antisym;
    return QGT_SUCCESS;
}

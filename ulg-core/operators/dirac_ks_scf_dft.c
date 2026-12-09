/**
 * @file dirac_ks_scf_dft.c
 * @brief ULG 2.0 Phase 3 — 4-Component Radial Dirac-Kohn-Sham Atomic Solver &
 *        3D SCF Plane-Wave DFT Crystal Solver linked live to TensorCore FP64
 *        (`tc_eigh_f64`) and `libirrep` (`IRREP_PG_OH`, `IRREP_PG_TD`).
 *
 * Pure C11 (`-std=c11 -O2 -Wall -Wextra -Werror`).
 */

#include "dirac_ks_scf_dft.h"

#include <irrep/point_group.h>
#include <tensorcore/device.h>
#include <tensorcore/linalg.h>
#include <tensorcore/status.h>

#include <math.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#ifndef M_PI
#define M_PI 3.14159265358979323846
#endif

/* ============================================================================
 * 1. Perdew-Zunger 1981 (PZ81) LDA & Collinear Spin-Polarized LSDA XC
 *    (Matches `dirac_ks_scf_dft.esk` laws and symbolic AD chemical potential)
 * ========================================================================== */

static double pz81_corr_unpol(double rs, double* out_vc) {
    double eps_c = 0.0;
    double v_c = 0.0;
    if (rs >= 1.0) {
        const double gamma = -0.1423;
        const double b1 = 1.0529;
        const double b2 = 0.3334;
        double sq = sqrt(rs);
        double den = 1.0 + b1 * sq + b2 * rs;
        eps_c = gamma / den;
        v_c = eps_c * (1.0 + (7.0 / 6.0) * b1 * sq + (4.0 / 3.0) * b2 * rs) / den;
    } else {
        const double A = 0.0311;
        const double B = -0.048;
        const double C = 0.0020;
        const double D = -0.0116;
        double lrs = log(rs);
        eps_c = A * lrs + B + C * rs * lrs + D * rs;
        v_c = A * lrs + (B - A / 3.0) + (2.0 / 3.0) * C * rs * lrs + ((2.0 * D - C) / 3.0) * rs;
    }
    if (out_vc) *out_vc = v_c;
    return eps_c;
}

static double pz81_corr_pol(double rs, double* out_vc) {
    double eps_c = 0.0;
    double v_c = 0.0;
    if (rs >= 1.0) {
        const double gamma = -0.0843;
        const double b1 = 1.3981;
        const double b2 = 0.2611;
        double sq = sqrt(rs);
        double den = 1.0 + b1 * sq + b2 * rs;
        eps_c = gamma / den;
        v_c = eps_c * (1.0 + (7.0 / 6.0) * b1 * sq + (4.0 / 3.0) * b2 * rs) / den;
    } else {
        const double A = 0.01555;
        const double B = -0.0269;
        const double C = 0.0007;
        const double D = -0.0048;
        double lrs = log(rs);
        eps_c = A * lrs + B + C * rs * lrs + D * rs;
        v_c = A * lrs + (B - A / 3.0) + (2.0 / 3.0) * C * rs * lrs + ((2.0 * D - C) / 3.0) * rs;
    }
    if (out_vc) *out_vc = v_c;
    return eps_c;
}

double dirac_ks_pz81_xc(double n, double* out_vxc) {
    if (!isfinite(n)) {
        if (out_vxc) *out_vxc = NAN;
        return NAN;
    }
    if (!(n > 1e-30)) {
        if (out_vxc) *out_vxc = 0.0;
        return 0.0;
    }
    double rs = cbrt(3.0 / (4.0 * M_PI * n));
    if (!isfinite(rs) || !(rs > 0.0)) {
        if (out_vxc) *out_vxc = NAN;
        return NAN;
    }
    /* Dirac/Slater exchange: eps_x = -(3/4)*(9/(4*pi^2))^(1/3)/rs */
    const double cx = -0.4581652932831429;
    double eps_x = cx / rs;
    double v_x = (4.0 / 3.0) * eps_x;
    double v_c = 0.0;
    double eps_c = pz81_corr_unpol(rs, &v_c);
    if (out_vxc) *out_vxc = v_x + v_c;
    return eps_x + eps_c;
}

double dirac_ks_pz81_lsda_xc(double n_up, double n_dn, double* out_vxc_up, double* out_vxc_dn) {
    if (!isfinite(n_up) || !isfinite(n_dn)) {
        if (out_vxc_up) *out_vxc_up = NAN;
        if (out_vxc_dn) *out_vxc_dn = NAN;
        return NAN;
    }
    double nu = n_up > 0.0 ? n_up : 0.0;
    double nd = n_dn > 0.0 ? n_dn : 0.0;
    double n = nu + nd;
    if (!isfinite(n) || !(n > 1e-30)) {
        if (out_vxc_up) *out_vxc_up = isfinite(n) ? 0.0 : NAN;
        if (out_vxc_dn) *out_vxc_dn = isfinite(n) ? 0.0 : NAN;
        return isfinite(n) ? 0.0 : NAN;
    }
    double zeta = (nu - nd) / n;
    if (zeta > 1.0) zeta = 1.0;
    if (zeta < -1.0) zeta = -1.0;

    double rs = cbrt(3.0 / (4.0 * M_PI * n));
    if (!isfinite(rs) || !(rs > 0.0)) {
        if (out_vxc_up) *out_vxc_up = NAN;
        if (out_vxc_dn) *out_vxc_dn = NAN;
        return NAN;
    }
    const double cx = -0.4581652932831429;
    const double cbrt2 = 1.2599210498948732; /* 2^(1/3) */
    const double f_denom = 0.5198420997897463; /* 2^(4/3) - 2 */

    double ex_u = cx / rs;
    double vx_u = (4.0 / 3.0) * ex_u;
    double ex_p = cbrt2 * ex_u;
    double vx_p = (4.0 / 3.0) * ex_p;

    double vc_u = 0.0, vc_p = 0.0;
    double ec_u = pz81_corr_unpol(rs, &vc_u);
    double ec_p = pz81_corr_pol(rs, &vc_p);

    double exc_u = ex_u + ec_u;
    double exc_p = ex_p + ec_p;
    double vxc_u = vx_u + vc_u;
    double vxc_p = vx_p + vc_p;

    double zp = fmax(0.0, 1.0 + zeta);
    double zm = fmax(0.0, 1.0 - zeta);
    double zp_13 = cbrt(zp);
    double zm_13 = cbrt(zm);
    double f_z = (zp * zp_13 + zm * zm_13 - 2.0) / f_denom;
    double df_dz = (4.0 / 3.0) * (zp_13 - zm_13) / f_denom;

    double exc = exc_u + (exc_p - exc_u) * f_z;
    double v_avg = vxc_u + (vxc_p - vxc_u) * f_z;
    double d_exc = exc_p - exc_u;
    if (out_vxc_up) *out_vxc_up = v_avg + (1.0 - zeta) * d_exc * df_dz;
    if (out_vxc_dn) *out_vxc_dn = v_avg - (1.0 + zeta) * d_exc * df_dz;
    return exc;
}

double dirac_ks_exact_hydrogen_1s(int Z, double c_light) {
    if (Z < 1 || !isfinite(c_light) || !(c_light > (double)Z)) {
        return NAN;
    }
    double ratio = (double)Z / c_light;
    double rad = sqrt(1.0 - ratio * ratio);
    return -((double)Z * (double)Z) / (1.0 + rad);
}

/* ============================================================================
 * 2. 4-Component Radial Dirac-Kohn-Sham Atomic Solver
 * ========================================================================== */

#define RAD_N 1200

typedef struct {
    int n;
    int kappa;
    double occ;
} AtomicShellDef;

static int get_atomic_shells(int Z, AtomicShellDef out[DIRAC_KS_MAX_ORBS]) {
    if (Z == 1) {
        out[0] = (AtomicShellDef){ 1, -1, 1.0 };
        return 1;
    }
    if (Z == 2) {
        out[0] = (AtomicShellDef){ 1, -1, 2.0 };
        return 1;
    }
    if (Z == 29) {
        /* Copper [Ar] 3d10 4s1 in full jj-coupled Dirac spinor shells */
        out[0] = (AtomicShellDef){ 1, -1, 2.0 }; /* 1s_1/2 */
        out[1] = (AtomicShellDef){ 2, -1, 2.0 }; /* 2s_1/2 */
        out[2] = (AtomicShellDef){ 2,  1, 2.0 }; /* 2p_1/2 */
        out[3] = (AtomicShellDef){ 2, -2, 4.0 }; /* 2p_3/2 */
        out[4] = (AtomicShellDef){ 3, -1, 2.0 }; /* 3s_1/2 */
        out[5] = (AtomicShellDef){ 3,  1, 2.0 }; /* 3p_1/2 */
        out[6] = (AtomicShellDef){ 3, -2, 4.0 }; /* 3p_3/2 */
        out[7] = (AtomicShellDef){ 3,  2, 4.0 }; /* 3d_3/2 */
        out[8] = (AtomicShellDef){ 3, -3, 6.0 }; /* 3d_5/2 */
        out[9] = (AtomicShellDef){ 4, -1, 1.0 }; /* 4s_1/2 */
        return 10;
    }
    /* General Aufbau relativistic filling up to Z = 36 */
    static const AtomicShellDef aufbau[] = {
        {1, -1, 2.0}, {2, -1, 2.0}, {2,  1, 2.0}, {2, -2, 4.0},
        {3, -1, 2.0}, {3,  1, 2.0}, {3, -2, 4.0}, {4, -1, 2.0},
        {3,  2, 4.0}, {3, -3, 6.0}, {4,  1, 2.0}, {4, -2, 4.0}
    };
    int rem = Z;
    int count = 0;
    size_t max_sh = sizeof(aufbau) / sizeof(aufbau[0]);
    for (size_t i = 0; i < max_sh && rem > 0; ++i) {
        int cap = (int)aufbau[i].occ;
        int fill = rem < cap ? rem : cap;
        out[count] = aufbau[i];
        out[count].occ = (double)fill;
        rem -= fill;
        count++;
    }
    return count;
}

static inline void dirac_rhs_x(
    double r, double v_r, double eps, int kappa, double c,
    double G, double F, double* dGdx, double* dFdx
) {
    double ev_c = (eps - v_r) / c;
    *dGdx = -(double)kappa * G + r * (2.0 * c + ev_c) * F;
    *dFdx =  (double)kappa * F - r * ev_c * G;
}

static void rk4_step_dirac(
    double r0, double v0, double r_mid, double v_mid, double r1, double v1,
    double h, double eps, int kappa, double c,
    double* G, double* F
) {
    double g = *G, f = *F;
    double k1g, k1f, k2g, k2f, k3g, k3f, k4g, k4f;
    dirac_rhs_x(r0, v0, eps, kappa, c, g, f, &k1g, &k1f);
    dirac_rhs_x(r_mid, v_mid, eps, kappa, c, g + 0.5 * h * k1g, f + 0.5 * h * k1f, &k2g, &k2f);
    dirac_rhs_x(r_mid, v_mid, eps, kappa, c, g + 0.5 * h * k2g, f + 0.5 * h * k2f, &k3g, &k3f);
    dirac_rhs_x(r1, v1, eps, kappa, c, g + h * k3g, f + h * k3f, &k4g, &k4f);
    *G = g + (h / 6.0) * (k1g + 2.0 * k2g + 2.0 * k3g + k4g);
    *F = f + (h / 6.0) * (k1f + 2.0 * k2f + 2.0 * k3f + k4f);
}

static inline double cubic_mid(const double* a, int i, int N) {
    if (i > 0 && i + 2 < N) {
        return (-a[i - 1] + 9.0 * a[i] + 9.0 * a[i + 1] - a[i + 2]) * (1.0 / 16.0);
    }
    return 0.5 * (a[i] + a[i + 1]);
}

static int solve_dirac_orbital(
    int Z, int n, int kappa, double c,
    const double* r, const double* v_eff_screen, double h, int N,
    double* G_out, double* F_out, double* eps_out
) {
    int l = (kappa < 0) ? (-kappa - 1) : kappa;
    int target_nodes = n - l - 1;
    double zc = (double)Z / c;
    double gamma = sqrt((double)(kappa * kappa) - zc * zc);
    double exp_half_h = exp(0.5 * h);

    double e_lo = -0.55 * (double)(Z * Z) / (double)(n * n)
                  - 0.5 * (double)(Z * Z) * (double)(Z * Z) / (c * c) - 2.0;
    double e_hi = -1e-7;
    double eps = -0.5 * (double)(Z * Z) / (double)(n * n);
    if (eps <= e_lo) eps = 0.5 * (e_lo + e_hi);

    for (int iter = 0; iter < 120; ++iter) {
        int im = N / 2;
        for (int i = N - 30; i >= 20; --i) {
            double v_i = -(double)Z / r[i] + v_eff_screen[i];
            double v_eff = v_i + 0.5 * (double)(l * (l + 1)) / (r[i] * r[i]);
            if (v_eff < eps) {
                im = i;
                break;
            }
        }
        if (im < 30) im = 30;
        if (im > N - 40) im = N - 40;

        double g, f;
        if (kappa < 0) {
            g = 1.0;
            f = -(zc / (gamma - (double)kappa));
        } else {
            /* Exact cancellation/zero-division-free c_light -> inf limit: g/f = zc / (gamma + kappa) */
            f = 1.0;
            g = zc / (gamma + (double)kappa);
        }
        double s0 = fabs(g) + fabs(f);
        if (s0 > 0.0) { g /= s0; f /= s0; }
        G_out[0] = g;
        F_out[0] = f;
        int nodes = 0;

        for (int i = 0; i < im; ++i) {
            double r_mid = r[i] * exp_half_h;
            double v0 = -(double)Z / r[i] + v_eff_screen[i];
            double v1 = -(double)Z / r[i + 1] + v_eff_screen[i + 1];
            double v_mid = -(double)Z / r_mid + cubic_mid(v_eff_screen, i, N);
            double g_prev = g;
            rk4_step_dirac(r[i], v0, r_mid, v_mid, r[i + 1], v1,
                           h, eps, kappa, c, &g, &f);
            if ((g_prev > 0.0 && g < 0.0) || (g_prev < 0.0 && g > 0.0)) {
                nodes++;
            }
            G_out[i + 1] = g;
            F_out[i + 1] = f;
            double mag = fabs(g) + fabs(f);
            if (mag > 1e8) {
                double inv = 1.0 / mag;
                for (int k = 0; k <= i + 1; ++k) {
                    G_out[k] *= inv;
                    F_out[k] *= inv;
                }
                g *= inv;
                f *= inv;
            }
        }

        if (nodes > target_nodes) {
            e_hi = eps;
            eps = 0.5 * (e_lo + e_hi);
            continue;
        }
        if (nodes < target_nodes) {
            e_lo = eps;
            eps = 0.5 * (e_lo + e_hi);
            continue;
        }

        double g_match_out = G_out[im];
        double f_match_out = F_out[im];

        double lam = sqrt(fmax(1e-12, -2.0 * eps - (eps * eps) / (c * c)));
        int i_far = N - 1;
        for (int i = im + 30; i < N; ++i) {
            if (lam * (r[i] - r[im]) > 38.0) {
                i_far = i;
                break;
            }
        }
        for (int i = i_far + 1; i < N; ++i) {
            G_out[i] = 0.0;
            F_out[i] = 0.0;
        }

        double g_in = 1e-12;
        double f_in = ((-lam + (double)kappa / r[i_far]) / (2.0 * c + eps / c)) * g_in;
        G_out[i_far] = g_in;
        F_out[i_far] = f_in;

        for (int i = i_far; i > im; --i) {
            double r_mid = r[i - 1] * exp_half_h;
            double vi = -(double)Z / r[i] + v_eff_screen[i];
            double vim1 = -(double)Z / r[i - 1] + v_eff_screen[i - 1];
            double v_mid = -(double)Z / r_mid + cubic_mid(v_eff_screen, i - 1, N);
            rk4_step_dirac(r[i], vi, r_mid, v_mid, r[i - 1], vim1,
                           -h, eps, kappa, c, &g_in, &f_in);
            if (i - 1 > im) {
                G_out[i - 1] = g_in;
                F_out[i - 1] = f_in;
            }
            double mag = fabs(g_in) + fabs(f_in);
            if (mag > 1e8) {
                double inv = 1.0 / mag;
                for (int k = i - 1 > im ? i - 1 : im + 1; k <= i_far; ++k) {
                    G_out[k] *= inv;
                    F_out[k] *= inv;
                }
                g_in *= inv;
                f_in *= inv;
            }
        }

        if (fabs(g_in) < 1e-30 || fabs(g_match_out) < 1e-30) {
            double next_p = (iter & 1) ? (0.49 * e_lo + 0.51 * e_hi) : (0.51 * e_lo + 0.49 * e_hi);
            if (fabs(next_p - eps) < 1e-14 * fmax(1.0, fabs(eps))) {
                next_p = 0.52 * e_lo + 0.48 * e_hi;
            }
            eps = next_p;
            continue;
        }
        double scale = g_match_out / g_in;
        double f_match_in = f_in * scale;
        for (int i = im + 1; i <= i_far; ++i) {
            G_out[i] *= scale;
            F_out[i] *= scale;
        }

        double norm = 0.0;
        for (int i = 0; i < N; ++i) {
            double w = (i == 0 || i == N - 1) ? 0.5 : 1.0;
            norm += w * (G_out[i] * G_out[i] + F_out[i] * F_out[i]) * r[i] * h;
        }
        norm += (G_out[0] * G_out[0] + F_out[0] * F_out[0]) * r[0] / (2.0 * gamma + 1.0);

        double de = c * g_match_out * (f_match_out - f_match_in) / fmax(norm, 1e-30);
        if (de > 0.0) e_lo = eps;
        else e_hi = eps;

        if (fabs(de) < 1e-12 * fmax(1.0, fabs(eps)) || fabs(e_hi - e_lo) < 1e-13 * fmax(1.0, fabs(eps))) {
            double inv_sq = 1.0 / sqrt(fmax(norm, 1e-30));
            for (int i = 0; i < N; ++i) {
                G_out[i] *= inv_sq;
                F_out[i] *= inv_sq;
            }
            double cand_eps = eps + de;
            if (!isfinite(cand_eps) || cand_eps <= e_lo || cand_eps >= e_hi) {
                cand_eps = eps;
            }
            *eps_out = cand_eps;
            return 0;
        }

        double next_eps = eps + de;
        if (next_eps > e_lo && next_eps < e_hi && fabs(de) < 0.35 * (e_hi - e_lo)) {
            eps = next_eps;
        } else {
            eps = 0.5 * (e_lo + e_hi);
        }
    }

    double norm = 0.0;
    for (int i = 0; i < N; ++i) {
        double w = (i == 0 || i == N - 1) ? 0.5 : 1.0;
        norm += w * (G_out[i] * G_out[i] + F_out[i] * F_out[i]) * r[i] * h;
    }
    norm += (G_out[0] * G_out[0] + F_out[0] * F_out[0]) * r[0] / (2.0 * gamma + 1.0);
    double inv_sq = 1.0 / sqrt(fmax(norm, 1e-30));
    for (int i = 0; i < N; ++i) {
        G_out[i] *= inv_sq;
        F_out[i] *= inv_sq;
    }
    *eps_out = eps;
    return -1;
}

static void compute_radial_hartree(
    const double* r, const double* rho_rad, double h, int N, double* v_hartree
) {
    double q_in[RAD_N];
    double u_out[RAD_N];
    q_in[0] = 0.5 * rho_rad[0] * r[0] * h;
    for (int i = 1; i < N; ++i) {
        double f0 = rho_rad[i - 1] * r[i - 1];
        double f1 = rho_rad[i] * r[i];
        q_in[i] = q_in[i - 1] + 0.5 * (f0 + f1) * h;
    }
    u_out[N - 1] = 0.0;
    for (int i = N - 2; i >= 0; --i) {
        u_out[i] = u_out[i + 1] + 0.5 * (rho_rad[i] + rho_rad[i + 1]) * h;
    }
    for (int i = 0; i < N; ++i) {
        v_hartree[i] = q_in[i] / r[i] + u_out[i];
    }
}

static int solve_small_linear(int m, double* A, double* b, double* x) {
    for (int k = 0; k < m; ++k) {
        int piv = k;
        double maxv = fabs(A[k * m + k]);
        for (int i = k + 1; i < m; ++i) {
            double v = fabs(A[i * m + k]);
            if (v > maxv) { maxv = v; piv = i; }
        }
        if (maxv < 1e-24) return -1;
        if (piv != k) {
            for (int j = k; j < m; ++j) {
                double t = A[k * m + j];
                A[k * m + j] = A[piv * m + j];
                A[piv * m + j] = t;
            }
            double tb = b[k]; b[k] = b[piv]; b[piv] = tb;
        }
        for (int i = k + 1; i < m; ++i) {
            double fac = A[i * m + k] / A[k * m + k];
            for (int j = k; j < m; ++j) A[i * m + j] -= fac * A[k * m + j];
            b[i] -= fac * b[k];
        }
    }
    for (int i = m - 1; i >= 0; --i) {
        double s = b[i];
        for (int j = i + 1; j < m; ++j) s -= A[i * m + j] * x[j];
        x[i] = s / A[i * m + i];
    }
    return 0;
}

int dirac_ks_solve_atom(
    int Z,
    double c_light,
    int use_xc_hartree,
    int max_scf_iters,
    double tol_ha,
    DiracAtomResult* out
) {
    if (!out || Z < 1 || Z > 36 ||
        !isfinite(c_light) || !(c_light > (double)Z) ||
        !isfinite(tol_ha) || tol_ha < 0.0 ||
        (use_xc_hartree && (max_scf_iters <= 0 || !(tol_ha > 0.0)))) {
        return -1;
    }
    memset(out, 0, sizeof(*out));
    out->Z = Z;
    out->c_light = c_light;
    out->use_xc_hartree = use_xc_hartree;

    AtomicShellDef shells[DIRAC_KS_MAX_ORBS];
    int n_shells = get_atomic_shells(Z, shells);
    out->num_orbitals = n_shells;

    const int N = RAD_N;
    double r[RAD_N], v_nuc[RAD_N], v_eff[RAD_N], v_tot[RAD_N];
    double rho_rad[RAD_N], v_h[RAD_N], v_xc[RAD_N], eps_xc[RAD_N];
    double G[RAD_N], F[RAD_N];

    double r0 = 1e-5 / (double)Z;
    double r_max = 45.0;
    double h = log(r_max / r0) / (double)(N - 1);
    for (int i = 0; i < N; ++i) {
        r[i] = r0 * exp((double)i * h);
        v_nuc[i] = -(double)Z / r[i];
        if (use_xc_hartree && Z > 1) {
            double x_tf = r[i] * pow((double)Z, 1.0 / 3.0) / 0.88534;
            double phi = 1.0 / (1.0 + 0.6 * sqrt(x_tf) + 0.35 * x_tf);
            v_eff[i] = ((double)(Z - 1) / r[i]) * (1.0 - phi);
        } else {
            v_eff[i] = 0.0;
        }
    }

    enum { DIIS_MAX = 6 };
    double* diis_v = (double*)calloc((size_t)DIIS_MAX * (size_t)N, sizeof(double));
    double* diis_r = (double*)calloc((size_t)DIIS_MAX * (size_t)N, sizeof(double));
    if (!diis_v || !diis_r) {
        free(diis_v);
        free(diis_r);
        return -1;
    }
    int diis_len = 0;
    int diis_head = 0;

    int iters = use_xc_hartree ? max_scf_iters : 1;
    double residual = 0.0;
    int converged = 0;

    for (int it = 0; it < iters; ++it) {
        for (int i = 0; i < N; ++i) {
            v_tot[i] = use_xc_hartree ? v_eff[i] : 0.0;
            rho_rad[i] = 0.0;
        }
        (void)v_nuc;

        double sum_eig = 0.0;
        for (int s = 0; s < n_shells; ++s) {
            double eig = 0.0;
            if (solve_dirac_orbital(Z, shells[s].n, shells[s].kappa, c_light, r, v_tot, h, N, G, F, &eig) != 0) {
                free(diis_v);
                free(diis_r);
                return -1;
            }
            int l = (shells[s].kappa < 0) ? (-shells[s].kappa - 1) : shells[s].kappa;
            double j_val = (double)abs(shells[s].kappa) - 0.5;
            double norm = 0.0;
            for (int i = 0; i < N; ++i) {
                double gf2 = G[i] * G[i] + F[i] * F[i];
                rho_rad[i] += shells[s].occ * gf2;
                double w = (i == 0 || i == N - 1) ? 0.5 : 1.0;
                norm += w * gf2 * r[i] * h;
            }
            out->orbitals[s].n = shells[s].n;
            out->orbitals[s].kappa = shells[s].kappa;
            out->orbitals[s].l = l;
            out->orbitals[s].j = j_val;
            out->orbitals[s].occ = shells[s].occ;
            out->orbitals[s].eigenvalue_ha = eig;
            out->orbitals[s].norm_err = fabs(norm - 1.0);
            sum_eig += shells[s].occ * eig;
        }

        if (!use_xc_hartree) {
            out->scf_iters = 1;
            out->scf_residual_ha = 0.0;
            out->converged = 1;
            out->sum_eig_ha = sum_eig;
            out->total_energy_ha = sum_eig;
            converged = 1;
            break;
        }

        compute_radial_hartree(r, rho_rad, h, N, v_h);
        for (int i = 0; i < N; ++i) {
            double n_r = rho_rad[i] / (4.0 * M_PI * r[i] * r[i]);
            eps_xc[i] = dirac_ks_pz81_xc(n_r, &v_xc[i]);
        }

        double res_sq = 0.0;
        double v_new[RAD_N];
        double r_cur[RAD_N];
        for (int i = 0; i < N; ++i) {
            v_new[i] = v_h[i] + v_xc[i];
            r_cur[i] = v_new[i] - v_eff[i];
            double w = (i == 0 || i == N - 1) ? 0.5 : 1.0;
            double dr_w = w * r[i] * h;
            res_sq += r_cur[i] * r_cur[i] * rho_rad[i] * dr_w;
        }
        residual = sqrt(res_sq / (double)Z);

        double e_h = 0.0;
        double e_xc = 0.0;
        double e_vxc = 0.0;
        for (int i = 0; i < N; ++i) {
            double w = (i == 0 || i == N - 1) ? 0.5 : 1.0;
            double dQ = w * rho_rad[i] * r[i] * h;
            e_h += 0.5 * v_h[i] * dQ;
            e_xc += eps_xc[i] * dQ;
            e_vxc += v_xc[i] * dQ;
        }
        out->scf_iters = it + 1;
        out->scf_residual_ha = residual;
        out->sum_eig_ha = sum_eig;
        out->hartree_energy_ha = e_h;
        out->xc_energy_ha = e_xc;
        out->total_energy_ha = sum_eig - e_h + (e_xc - e_vxc);

        if (residual < tol_ha) {
            converged = 1;
            out->converged = 1;
            break;
        }

        memcpy(&diis_v[diis_head * N], v_eff, (size_t)N * sizeof(double));
        memcpy(&diis_r[diis_head * N], r_cur, (size_t)N * sizeof(double));
        diis_head = (diis_head + 1) % DIIS_MAX;
        if (diis_len < DIIS_MAX) diis_len++;

        double beta = 0.30;
        if (diis_len >= 2 && it >= 2) {
            int m = diis_len;
            int dim = m + 1;
            double B[(DIIS_MAX + 1) * (DIIS_MAX + 1)];
            double rhs[DIIS_MAX + 1];
            double sol[DIIS_MAX + 1];
            memset(B, 0, sizeof(B));
            memset(rhs, 0, sizeof(rhs));
            for (int a = 0; a < m; ++a) {
                for (int b = 0; b < m; ++b) {
                    double dot = 0.0;
                    const double* ra = &diis_r[a * N];
                    const double* rb = &diis_r[b * N];
                    for (int i = 0; i < N; ++i) {
                        dot += ra[i] * rb[i] * (rho_rad[i] * r[i] * h + 1e-6);
                    }
                    B[a * dim + b] = dot;
                }
                B[a * dim + a] *= (1.0 + 1e-10);
                B[a * dim + m] = -1.0;
                B[m * dim + a] = -1.0;
            }
            rhs[m] = -1.0;
            if (solve_small_linear(dim, B, rhs, sol) == 0) {
                for (int i = 0; i < N; ++i) {
                    double v_mix = 0.0;
                    for (int a = 0; a < m; ++a) {
                        v_mix += sol[a] * (diis_v[a * N + i] + beta * diis_r[a * N + i]);
                    }
                    v_eff[i] = v_mix;
                }
            } else {
                for (int i = 0; i < N; ++i) v_eff[i] += beta * r_cur[i];
            }
        } else {
            for (int i = 0; i < N; ++i) v_eff[i] += beta * r_cur[i];
        }
    }

    free(diis_v);
    free(diis_r);
    return converged ? 0 : -2;
}

/* ============================================================================
 * 3. Live libirrep O_h / T_d Irreducible Brillouin Zone (IBZ) Reduction
 * ========================================================================== */

static void fcc_lattice_vectors(double a, double A[3][3], double B[3][3]) {
    A[0][0] = 0.0;       A[0][1] = 0.5 * a; A[0][2] = 0.5 * a;
    A[1][0] = 0.5 * a;   A[1][1] = 0.0;     A[1][2] = 0.5 * a;
    A[2][0] = 0.5 * a;   A[2][1] = 0.5 * a; A[2][2] = 0.0;
    double c = 2.0 * M_PI / a;
    B[0][0] = -c; B[0][1] =  c; B[0][2] =  c;
    B[1][0] =  c; B[1][1] = -c; B[1][2] =  c;
    B[2][0] =  c; B[2][1] =  c; B[2][2] = -c;
}

static void bcc_lattice_vectors(double a, double A[3][3], double B[3][3]) {
    A[0][0] = -0.5 * a; A[0][1] =  0.5 * a; A[0][2] =  0.5 * a;
    A[1][0] =  0.5 * a; A[1][1] = -0.5 * a; A[1][2] =  0.5 * a;
    A[2][0] =  0.5 * a; A[2][1] =  0.5 * a; A[2][2] = -0.5 * a;
    double c = 2.0 * M_PI / a;
    B[0][0] = 0.0; B[0][1] = c;   B[0][2] = c;
    B[1][0] = c;   B[1][1] = 0.0; B[1][2] = c;
    B[2][0] = c;   B[2][1] = c;   B[2][2] = 0.0;
}

static double wrap_half(double x) {
    double r = x - floor(x + 0.5);
    if (r >= 0.5 - 1e-12) r -= 1.0;
    if (r < -0.5 - 1e-12) r += 1.0;
    if (fabs(r) < 1e-12) r = 0.0;
    return r;
}

int ibz_reduce_lattice(
    int nk,
    const double A[3][3],
    const double B[3][3],
    int use_td_pg,
    int use_time_reversal,
    int shift_mp,
    IbzMeshResult* out
) {
    if (!out || !A || !B || nk < 1 || nk > 16) return -1;
    for (int i = 0; i < 3; ++i) {
        for (int j = 0; j < 3; ++j) {
            if (!isfinite(A[i][j]) || !isfinite(B[i][j])) return -1;
        }
    }
    memset(out, 0, sizeof(*out));

    irrep_point_group_t pg_enum = use_td_pg ? IRREP_PG_TD : IRREP_PG_OH;
    int expected_order = use_td_pg ? 24 : 48;
    irrep_pg_table_t* pg = irrep_pg_table_build(pg_enum);
    if (!pg) return -1;

    int order = irrep_pg_order(pg);
    int n_irreps = irrep_pg_num_irreps(pg);
    if (order != expected_order) {
        irrep_pg_table_free(pg);
        return -1;
    }
    out->nk = nk;
    out->total_kpts = nk * nk * nk;
    out->pg_order = order;
    out->pg_num_irreps = n_irreps;

    for (int g = 0; g < order; ++g) {
        double R[9];
        int det = 1;
        if (irrep_pg_element(pg, g, R, &det) != 0) {
            irrep_pg_table_free(pg);
            return -1;
        }
        for (int idx = 0; idx < 9; ++idx) {
            out->sym_ops[g][idx] = (double)det * R[idx];
        }
    }
    irrep_pg_table_free(pg);

    int total = nk * nk * nk;
    double (*all_frac)[3] = (double (*)[3])malloc((size_t)total * sizeof(double[3]));
    int* visited = (int*)calloc((size_t)total, sizeof(int));
    IbzKPoint* ibz = (IbzKPoint*)malloc((size_t)total * sizeof(IbzKPoint));
    if (!all_frac || !visited || !ibz) {
        free(all_frac); free(visited); free(ibz);
        return -1;
    }

    int idx = 0;
    for (int i = 0; i < nk; ++i) {
        for (int j = 0; j < nk; ++j) {
            for (int k = 0; k < nk; ++k) {
                double f0 = shift_mp ? (((double)i + 0.5) / (double)nk - 0.5) : ((double)i / (double)nk);
                double f1 = shift_mp ? (((double)j + 0.5) / (double)nk - 0.5) : ((double)j / (double)nk);
                double f2 = shift_mp ? (((double)k + 0.5) / (double)nk - 0.5) : ((double)k / (double)nk);
                all_frac[idx][0] = wrap_half(f0);
                all_frac[idx][1] = wrap_half(f1);
                all_frac[idx][2] = wrap_half(f2);
                idx++;
            }
        }
    }

    int ibz_count = 0;
    double wsum = 0.0;
    int tr_passes = use_time_reversal ? 2 : 1;
    for (int p = 0; p < total; ++p) {
        if (visited[p]) continue;
        double kc[3] = { 0.0, 0.0, 0.0 };
        for (int d = 0; d < 3; ++d) {
            kc[d] = all_frac[p][0] * B[0][d] + all_frac[p][1] * B[1][d] + all_frac[p][2] * B[2][d];
        }
        int mult = 0;
        for (int tr = 0; tr < tr_passes; ++tr) {
            double sgn = (tr == 0) ? 1.0 : -1.0;
            for (int g = 0; g < order; ++g) {
                const double* S = out->sym_ops[g];
                double rk[3] = {
                    sgn * (S[0] * kc[0] + S[1] * kc[1] + S[2] * kc[2]),
                    sgn * (S[3] * kc[0] + S[4] * kc[1] + S[5] * kc[2]),
                    sgn * (S[6] * kc[0] + S[7] * kc[1] + S[8] * kc[2])
                };
                double rf[3];
                for (int m = 0; m < 3; ++m) {
                    rf[m] = wrap_half((A[m][0] * rk[0] + A[m][1] * rk[1] + A[m][2] * rk[2]) / (2.0 * M_PI));
                }
                for (int q = 0; q < total; ++q) {
                    if (visited[q]) continue;
                    double d0 = wrap_half(rf[0] - all_frac[q][0]);
                    double d1 = wrap_half(rf[1] - all_frac[q][1]);
                    double d2 = wrap_half(rf[2] - all_frac[q][2]);
                    if (fabs(d0) < 1e-7 && fabs(d1) < 1e-7 && fabs(d2) < 1e-7) {
                        visited[q] = 1;
                        mult++;
                    }
                }
            }
        }
        ibz[ibz_count].frac[0] = all_frac[p][0];
        ibz[ibz_count].frac[1] = all_frac[p][1];
        ibz[ibz_count].frac[2] = all_frac[p][2];
        ibz[ibz_count].cart[0] = kc[0];
        ibz[ibz_count].cart[1] = kc[1];
        ibz[ibz_count].cart[2] = kc[2];
        ibz[ibz_count].multiplicity = mult;
        ibz[ibz_count].weight = (double)mult / (double)total;
        wsum += ibz[ibz_count].weight;
        ibz_count++;
    }

    free(all_frac);
    free(visited);
    out->ibz_count = ibz_count;
    out->weight_sum = wsum;
    out->kpts = (IbzKPoint*)realloc(ibz, (size_t)ibz_count * sizeof(IbzKPoint));
    if (!out->kpts) out->kpts = ibz;
    return 0;
}

int ibz_reduce_fcc_oh(int nk, double a_bohr, int shift_mp, IbzMeshResult* out) {
    if (!out || !isfinite(a_bohr) || !(a_bohr > 0.0)) return -1;
    double A[3][3], B[3][3];
    fcc_lattice_vectors(a_bohr, A, B);
    return ibz_reduce_lattice(nk, A, B, 0, 0, shift_mp, out);
}

void ibz_mesh_free(IbzMeshResult* mesh) {
    if (!mesh) return;
    free(mesh->kpts);
    mesh->kpts = NULL;
    mesh->ibz_count = 0;
}

/* ============================================================================
 * 4. 3D SCF Plane-Wave DFT (Si, Cu, Zincblende GaAs, Ferromagnetic BCC Fe)
 *    Linked Live to TensorCore FP64 (`tc_eigh_f64`) + `libirrep`
 * ========================================================================== */

static void fft1d_radix2(double* re, double* im, int n, int dir) {
    for (int i = 1, j = 0; i < n; ++i) {
        int bit = n >> 1;
        for (; j & bit; bit >>= 1) j ^= bit;
        j ^= bit;
        if (i < j) {
            double tr = re[i]; re[i] = re[j]; re[j] = tr;
            double ti = im[i]; im[i] = im[j]; im[j] = ti;
        }
    }
    for (int len = 2; len <= n; len <<= 1) {
        double ang = (double)dir * 2.0 * M_PI / (double)len;
        double wlen_r = cos(ang), wlen_i = sin(ang);
        for (int i = 0; i < n; i += len) {
            double wr = 1.0, wi = 0.0;
            for (int j = 0; j < (len >> 1); ++j) {
                int u = i + j;
                int v = i + j + (len >> 1);
                double vr = re[v] * wr - im[v] * wi;
                double vi = re[v] * wi + im[v] * wr;
                re[v] = re[u] - vr;
                im[v] = im[u] - vi;
                re[u] += vr;
                im[u] += vi;
                double nwr = wr * wlen_r - wi * wlen_i;
                wi = wr * wlen_i + wi * wlen_r;
                wr = nwr;
            }
        }
    }
}

static int fft3d_radix2(double* re, double* im, int n, int dir) {
    if (!re || !im || n <= 0 || (n & (n - 1)) != 0) return -1;
    double* tmp_r = (double*)malloc((size_t)n * sizeof(double));
    double* tmp_i = (double*)malloc((size_t)n * sizeof(double));
    if (!tmp_r || !tmp_i) {
        free(tmp_r);
        free(tmp_i);
        return -1;
    }
    int n2 = n * n;
    for (int i = 0; i < n; ++i) {
        for (int j = 0; j < n; ++j) {
            int base = (i * n + j) * n;
            fft1d_radix2(re + base, im + base, n, dir);
        }
    }
    for (int i = 0; i < n; ++i) {
        for (int k = 0; k < n; ++k) {
            for (int j = 0; j < n; ++j) {
                int idx = (i * n + j) * n + k;
                tmp_r[j] = re[idx]; tmp_i[j] = im[idx];
            }
            fft1d_radix2(tmp_r, tmp_i, n, dir);
            for (int j = 0; j < n; ++j) {
                int idx = (i * n + j) * n + k;
                re[idx] = tmp_r[j]; im[idx] = tmp_i[j];
            }
        }
    }
    for (int j = 0; j < n; ++j) {
        for (int k = 0; k < n; ++k) {
            for (int i = 0; i < n; ++i) {
                int idx = i * n2 + j * n + k;
                tmp_r[i] = re[idx]; tmp_i[i] = im[idx];
            }
            fft1d_radix2(tmp_r, tmp_i, n, dir);
            for (int i = 0; i < n; ++i) {
                int idx = i * n2 + j * n + k;
                re[idx] = tmp_r[i]; im[idx] = tmp_i[i];
            }
        }
    }
    free(tmp_r);
    free(tmp_i);
    return 0;
}

/* Pure IEEE-754 FP64 TensorCore real-symmetric eigensolver via live `tc_eigh_f64`.
 * Measures exact relative residual ||H V - V diag(W)||_F / ||H||_F directly on tc_eigh_f64 output. */
static int tc_real_eigh_f64(
    tc_context* tc_ctx,
    tc_buffer* buf_H, tc_buffer* buf_W, tc_buffer* buf_V,
    int n,
    const double* H_f64,
    double* W_f64,
    double* V_f64,
    double* out_tc_residual
) {
    if (!tc_ctx || !buf_H || !buf_W || !buf_V || !H_f64 || !W_f64 || !V_f64 || n <= 0) {
        return -1;
    }
    for (size_t i = 0u; i < (size_t)n * (size_t)n; ++i) {
        if (!isfinite(H_f64[i])) return -1;
    }
    void *pH = NULL, *pW = NULL, *pV = NULL;
    if (tc_buffer_map(buf_H, &pH) != TC_OK ||
        tc_buffer_map(buf_W, &pW) != TC_OK ||
        tc_buffer_map(buf_V, &pV) != TC_OK) {
        return -1;
    }
    memcpy(pH, H_f64, (size_t)n * (size_t)n * sizeof(double));

    tc_status_t st = tc_eigh_f64(tc_ctx, buf_H, buf_W, buf_V, (int32_t)n);
    if (st != TC_OK) return -1;

    const double* w64 = (const double*)pW;
    const double* v64 = (const double*)pV;
    memcpy(W_f64, w64, (size_t)n * sizeof(double));
    memcpy(V_f64, v64, (size_t)n * (size_t)n * sizeof(double));

    double res_sq = 0.0, h_sq = 0.0;
    for (int i = 0; i < n * n; ++i) h_sq += H_f64[i] * H_f64[i];
    for (int col = 0; col < n; ++col) {
        double eig = W_f64[col];
        for (int row = 0; row < n; ++row) {
            double s = 0.0;
            for (int k = 0; k < n; ++k) s += H_f64[row * n + k] * V_f64[k * n + col];
            double d = s - eig * V_f64[row * n + col];
            res_sq += d * d;
        }
    }
    if (out_tc_residual) *out_tc_residual = sqrt(res_sq / fmax(h_sq, 1e-30));
    return 0;
}

/* Exact complex Hermitian N x N eigensolver via 2N x 2N real-symmetric block lift
 *   M = [[Re H, -Im H], [Im H, Re H]]
 * solved natively in IEEE-754 FP64 by live TensorCore `tc_eigh_f64`.
 * Uses cluster-aware column-pivoted complex Modified Gram-Schmidt (pivoted QR)
 * so arbitrary m-fold degeneracies (including m >= 7 cubic/spherical degeneracies)
 * extract exact mutually complex-orthonormal eigenpairs. */
static int tc_hermitian_eigh_f64(
    tc_context* tc_ctx,
    tc_buffer* buf_H2, tc_buffer* buf_W2, tc_buffer* buf_V2,
    int n,
    const double* H_re,
    const double* H_im,
    double* W_out,
    double* V_re_out,
    double* V_im_out,
    double* out_tc_residual
) {
    if (!tc_ctx || !buf_H2 || !buf_W2 || !buf_V2 ||
        !H_re || !H_im || !W_out || !V_re_out || !V_im_out ||
        n <= 0 || n > (INT32_MAX / 2)) {
        return -1;
    }
    const size_t n_sz = (size_t)n;
    const size_t n2_sz = 2u * n_sz;
    if (n2_sz > SIZE_MAX / n2_sz / sizeof(double)) return -1;
    const int n2 = (int)n2_sz;
    void *pH = NULL, *pW = NULL, *pV = NULL;
    if (tc_buffer_map(buf_H2, &pH) != TC_OK ||
        tc_buffer_map(buf_W2, &pW) != TC_OK ||
        tc_buffer_map(buf_V2, &pV) != TC_OK) {
        return -1;
    }
    double* M = (double*)pH;
    for (size_t i = 0u; i < n_sz; ++i) {
        for (size_t j = 0u; j < n_sz; ++j) {
            double re = H_re[i * n_sz + j];
            double im = H_im[i * n_sz + j];
            if (!isfinite(re) || !isfinite(im)) return -1;
            M[i * n2_sz + j]                 =  re;
            M[i * n2_sz + (n_sz + j)]        = -im;
            M[(n_sz + i) * n2_sz + j]        =  im;
            M[(n_sz + i) * n2_sz + (n_sz + j)] = re;
        }
    }

    tc_status_t st = tc_eigh_f64(tc_ctx, buf_H2, buf_W2, buf_V2, (int32_t)n2);
    if (st != TC_OK) return -1;

    const double* w2 = (const double*)pW;
    const double* v2 = (const double*)pV;

    double h_scale = 1.0;
    for (size_t i = 0u; i < n2_sz; ++i) {
        if (!isfinite(w2[i])) return -1;
        if (fabs(w2[i]) > h_scale) h_scale = fabs(w2[i]);
    }
    const double cluster_tol = 1e-11 * h_scale;

    /* Determine maximum degenerate cluster width anchored strictly to w2[c_start] (no chaining) */
    size_t max_cl = 2u;
    for (size_t c_start = 0u; c_start < n2_sz; ) {
        size_t c_end = c_start + 1u;
        while (c_end < n2_sz && fabs(w2[c_end] - w2[c_start]) <= cluster_tol) {
            c_end++;
        }
        if (((c_end - c_start) & 1u) != 0u && c_end < n2_sz) {
            c_end++;
        }
        if (c_end - c_start > max_cl) max_cl = c_end - c_start;
        c_start = c_end;
    }

    if (max_cl > SIZE_MAX / n_sz / sizeof(double)) return -1;
    double* cl_re = (double*)malloc(max_cl * n_sz * sizeof(double));
    double* cl_im = (double*)malloc(max_cl * n_sz * sizeof(double));
    unsigned char* cl_used = (unsigned char*)calloc(max_cl, sizeof(unsigned char));
    if (!cl_re || !cl_im || !cl_used) {
        free(cl_re); free(cl_im); free(cl_used);
        return -1;
    }

    /* Cluster-aware column-pivoted complex MGS:
     * Within each 2m-wide real eigenspace cluster anchored to w2[c_start], sum of remaining
     * complex squared norms after s extractions is 2*(m - s), guaranteeing max_j ||c_j||^2 >= 2/(m+1). */
    size_t extracted = 0u;
    for (size_t c_start = 0u; c_start < n2_sz && extracted < n_sz; ) {
        size_t c_end = c_start + 1u;
        while (c_end < n2_sz && fabs(w2[c_end] - w2[c_start]) <= cluster_tol) {
            c_end++;
        }
        if (((c_end - c_start) & 1u) != 0u && c_end < n2_sz) {
            c_end++;
        }
        const size_t k_cols = c_end - c_start;
        size_t m_need = k_cols / 2u;
        if (extracted + m_need > n_sz) m_need = n_sz - extracted;

        for (size_t j = 0u; j < k_cols; ++j) {
            cl_used[j] = 0u;
            double* cr = &cl_re[j * n_sz];
            double* ci = &cl_im[j * n_sz];
            const size_t col = c_start + j;
            for (size_t r = 0u; r < n_sz; ++r) {
                cr[r] = v2[r * n2_sz + col];
                ci[r] = v2[(n_sz + r) * n2_sz + col];
            }
            /* Re-orthogonalize candidate against all previously extracted complex eigenvectors */
            for (int pass = 0; pass < 2; ++pass) {
                for (size_t k = 0u; k < extracted; ++k) {
                    double dot_re = 0.0, dot_im = 0.0;
                    for (size_t r = 0u; r < n_sz; ++r) {
                        double kr = V_re_out[r * n_sz + k];
                        double ki = V_im_out[r * n_sz + k];
                        dot_re += kr * cr[r] + ki * ci[r];
                        dot_im += kr * ci[r] - ki * cr[r];
                    }
                    for (size_t r = 0u; r < n_sz; ++r) {
                        double kr = V_re_out[r * n_sz + k];
                        double ki = V_im_out[r * n_sz + k];
                        cr[r] -= (dot_re * kr - dot_im * ki);
                        ci[r] -= (dot_re * ki + dot_im * kr);
                    }
                }
            }
        }

        const size_t cl_out_start = extracted;
        for (size_t step = 0u; step < m_need; ++step) {
            size_t best_j = k_cols;
            double best_norm2 = -1.0;
            for (size_t j = 0u; j < k_cols; ++j) {
                if (cl_used[j]) continue;
                const double* cr = &cl_re[j * n_sz];
                const double* ci = &cl_im[j * n_sz];
                double n2_val = 0.0;
                for (size_t r = 0u; r < n_sz; ++r) {
                    n2_val += cr[r] * cr[r] + ci[r] * ci[r];
                }
                if (n2_val > best_norm2) {
                    best_norm2 = n2_val;
                    best_j = j;
                }
            }
            if (best_j >= k_cols || !isfinite(best_norm2) || !(best_norm2 > 1e-24)) {
                free(cl_re); free(cl_im); free(cl_used);
                return -1;
            }
            cl_used[best_j] = 1u;
            const double inv = 1.0 / sqrt(best_norm2);
            const double* br = &cl_re[best_j * n_sz];
            const double* bi = &cl_im[best_j * n_sz];
            for (size_t r = 0u; r < n_sz; ++r) {
                V_re_out[r * n_sz + extracted] = br[r] * inv;
                V_im_out[r * n_sz + extracted] = bi[r] * inv;
            }
            /* Compute exact eigenvalue via Hermitian Rayleigh quotient Re(v^H H v) */
            double rq = 0.0;
            for (size_t row = 0u; row < n_sz; ++row) {
                double sr = 0.0, si = 0.0;
                for (size_t k = 0u; k < n_sz; ++k) {
                    double hr = H_re[row * n_sz + k], hi = H_im[row * n_sz + k];
                    double vr = V_re_out[k * n_sz + extracted], vi = V_im_out[k * n_sz + extracted];
                    sr += hr * vr - hi * vi;
                    si += hr * vi + hi * vr;
                }
                rq += V_re_out[row * n_sz + extracted] * sr + V_im_out[row * n_sz + extracted] * si;
            }
            if (!isfinite(rq)) {
                free(cl_re); free(cl_im); free(cl_used);
                return -1;
            }
            W_out[extracted] = rq;

            /* Project newly extracted eigenvector out of all remaining candidates in cluster (2-pass MGS) */
            for (size_t j = 0u; j < k_cols; ++j) {
                if (cl_used[j]) continue;
                double* cr = &cl_re[j * n_sz];
                double* ci = &cl_im[j * n_sz];
                for (int pass = 0; pass < 2; ++pass) {
                    double dot_re = 0.0, dot_im = 0.0;
                    for (size_t r = 0u; r < n_sz; ++r) {
                        double kr = V_re_out[r * n_sz + extracted];
                        double ki = V_im_out[r * n_sz + extracted];
                        dot_re += kr * cr[r] + ki * ci[r];
                        dot_im += kr * ci[r] - ki * cr[r];
                    }
                    for (size_t r = 0u; r < n_sz; ++r) {
                        double kr = V_re_out[r * n_sz + extracted];
                        double ki = V_im_out[r * n_sz + extracted];
                        cr[r] -= (dot_re * kr - dot_im * ki);
                        ci[r] -= (dot_re * ki + dot_im * kr);
                    }
                }
            }
            extracted++;
        }
        /* Keep eigenvalues sorted ascending within the cluster */
        for (size_t a = cl_out_start; a < extracted; ++a) {
            size_t min_idx = a;
            for (size_t b = a + 1u; b < extracted; ++b) {
                if (W_out[b] < W_out[min_idx]) min_idx = b;
            }
            if (min_idx != a) {
                double tw = W_out[a]; W_out[a] = W_out[min_idx]; W_out[min_idx] = tw;
                for (size_t r = 0u; r < n_sz; ++r) {
                    double tr = V_re_out[r * n_sz + a];
                    double ti = V_im_out[r * n_sz + a];
                    V_re_out[r * n_sz + a] = V_re_out[r * n_sz + min_idx];
                    V_im_out[r * n_sz + a] = V_im_out[r * n_sz + min_idx];
                    V_re_out[r * n_sz + min_idx] = tr;
                    V_im_out[r * n_sz + min_idx] = ti;
                }
            }
        }
        c_start = c_end;
    }

    free(cl_re);
    free(cl_im);
    free(cl_used);
    if (extracted != n_sz) return -1;

    /* Compute exact complex Hermitian residual ||H C - C diag(W)||_F / ||H||_F */
    double res_sq = 0.0, h_sq = 0.0;
    for (size_t i = 0u; i < n_sz * n_sz; ++i) h_sq += H_re[i] * H_re[i] + H_im[i] * H_im[i];
    for (size_t col = 0u; col < n_sz; ++col) {
        double eig = W_out[col];
        for (size_t row = 0u; row < n_sz; ++row) {
            double sr = 0.0, si = 0.0;
            for (size_t k = 0u; k < n_sz; ++k) {
                double hr = H_re[row * n_sz + k], hi = H_im[row * n_sz + k];
                double cr = V_re_out[k * n_sz + col], ci = V_im_out[k * n_sz + col];
                sr += hr * cr - hi * ci;
                si += hr * ci + hi * cr;
            }
            double dr = sr - eig * V_re_out[row * n_sz + col];
            double di = si - eig * V_im_out[row * n_sz + col];
            res_sq += dr * dr + di * di;
        }
    }
    if (out_tc_residual) *out_tc_residual = sqrt(res_sq / fmax(h_sq, 1e-30));
    return 0;
}

int dirac_ks_hermitian_eigh_f64(
    int n,
    const double* H_re,
    const double* H_im,
    double* W_out,
    double* V_re_out,
    double* V_im_out,
    double* out_tc_residual
) {
    if (!H_re || !H_im || !W_out || !V_re_out || !V_im_out || n <= 0) return -1;
    tc_context* tc_ctx = NULL;
    if (tc_init(&tc_ctx) != TC_OK || !tc_ctx) return -1;
    const size_t n2 = (size_t)n * 2u;
    tc_buffer *buf_H = NULL, *buf_W = NULL, *buf_V = NULL;
    int rc = -1;
    if (tc_buffer_alloc(tc_ctx, n2 * n2 * sizeof(double), &buf_H) == TC_OK &&
        tc_buffer_alloc(tc_ctx, n2 * sizeof(double), &buf_W) == TC_OK &&
        tc_buffer_alloc(tc_ctx, n2 * n2 * sizeof(double), &buf_V) == TC_OK) {
        rc = tc_hermitian_eigh_f64(
            tc_ctx, buf_H, buf_W, buf_V, n, H_re, H_im, W_out, V_re_out, V_im_out, out_tc_residual
        );
    }
    if (buf_H) tc_buffer_free(tc_ctx, buf_H);
    if (buf_W) tc_buffer_free(tc_ctx, buf_W);
    if (buf_V) tc_buffer_free(tc_ctx, buf_V);
    tc_shutdown(tc_ctx);
    return rc;
}

static double compute_ewald_energy_multispecies(
    const double A[3][3], const double B[3][3], double omega,
    int n_atoms, const double (*tau_cart)[3], const double* Zv_atom
) {
    if (!A || !B || !tau_cart || !Zv_atom || n_atoms <= 0 || !isfinite(omega) || !(omega > 0.0)) {
        return NAN;
    }
    double eta = 2.0 / cbrt(omega);
    double e_real = 0.0;
    for (int ia = 0; ia < n_atoms; ++ia) {
        for (int ib = 0; ib < n_atoms; ++ib) {
            double zprod = Zv_atom[ia] * Zv_atom[ib];
            for (int n0 = -3; n0 <= 3; ++n0) {
                for (int n1 = -3; n1 <= 3; ++n1) {
                    for (int n2 = -3; n2 <= 3; ++n2) {
                        if (ia == ib && n0 == 0 && n1 == 0 && n2 == 0) continue;
                        double d[3];
                        for (int c = 0; c < 3; ++c) {
                            d[c] = tau_cart[ia][c] - tau_cart[ib][c]
                                   + n0 * A[0][c] + n1 * A[1][c] + n2 * A[2][c];
                        }
                        double dist = sqrt(d[0] * d[0] + d[1] * d[1] + d[2] * d[2]);
                        if (!isfinite(dist) || dist <= 1e-12) return NAN;
                        e_real += 0.5 * zprod * erfc(eta * dist) / dist;
                    }
                }
            }
        }
    }
    double e_recip = 0.0;
    for (int m0 = -4; m0 <= 4; ++m0) {
        for (int m1 = -4; m1 <= 4; ++m1) {
            for (int m2 = -4; m2 <= 4; ++m2) {
                if (m0 == 0 && m1 == 0 && m2 == 0) continue;
                double G[3];
                for (int c = 0; c < 3; ++c) G[c] = m0 * B[0][c] + m1 * B[1][c] + m2 * B[2][c];
                double g2 = G[0] * G[0] + G[1] * G[1] + G[2] * G[2];
                double sr = 0.0, si = 0.0;
                for (int ia = 0; ia < n_atoms; ++ia) {
                    double ph = G[0] * tau_cart[ia][0] + G[1] * tau_cart[ia][1] + G[2] * tau_cart[ia][2];
                    sr += Zv_atom[ia] * cos(ph);
                    si -= Zv_atom[ia] * sin(ph);
                }
                e_recip += (2.0 * M_PI / omega) * (sr * sr + si * si)
                           * exp(-g2 / (4.0 * eta * eta)) / g2;
            }
        }
    }
    double sum_z2 = 0.0, sum_z = 0.0;
    for (int ia = 0; ia < n_atoms; ++ia) {
        sum_z2 += Zv_atom[ia] * Zv_atom[ia];
        sum_z += Zv_atom[ia];
    }
    double e_self = -(eta / sqrt(M_PI)) * sum_z2;
    double e_bg = -M_PI * sum_z * sum_z / (2.0 * omega * eta * eta);
    return e_real + e_recip + e_self + e_bg;
}

/* Analytically unit-normalized l=2 radial 3d projector Fourier transform beta_2(q):
 *   R_2(r) = A * r^2 * exp(-r^2 / (2*rd^2)), int_0^inf R_2(r)^2 r^2 dr = 1
 *   beta_2(q) = (4*pi / sqrt(Omega)) * A * sqrt(pi/2) * rd^7 * q^2 * exp(-0.5*q^2*rd^2) */
static double fe_3d_beta2(double q2, double rd, double omega) {
    double rd7_2 = pow(rd, 3.5);
    double pre = (4.0 * M_PI / sqrt(omega)) * (4.0 * pow(M_PI, 0.25) / sqrt(30.0)) * rd7_2;
    return pre * q2 * exp(-0.5 * q2 * rd * rd);
}

typedef struct {
    int m[3];
    double g[3];
    double g2;
} GVec;

static inline int mod_pos(int a, int n) {
    int r = a % n;
    return r < 0 ? r + n : r;
}

static inline int fft_idx(int m0, int m1, int m2, int n) {
    return (mod_pos(m0, n) * n + mod_pos(m1, n)) * n + mod_pos(m2, n);
}

int pw_scf_dft_solve_crystal(const PwScfConfig* cfg, PwScfResult* out) {
    if (!cfg || !out) return -1;
    if (cfg->crystal != PW_CRYSTAL_DIAMOND_SI &&
        cfg->crystal != PW_CRYSTAL_FCC_CU &&
        cfg->crystal != PW_CRYSTAL_ZINCBLENDE_GAAS &&
        cfg->crystal != PW_CRYSTAL_BCC_FE) {
        return -1;
    }
    if (!isfinite(cfg->a_bohr) || !(cfg->a_bohr > 0.0) ||
        !isfinite(cfg->ecut_ha) || !(cfg->ecut_ha > 0.0) ||
        !isfinite(cfg->smear_ha) || cfg->smear_ha < 0.0 ||
        !isfinite(cfg->density_tol) || !(cfg->density_tol > 0.0) ||
        !isfinite(cfg->init_mag_mu_b) ||
        cfg->fft_n < 0 || cfg->fft_n > 512 || cfg->max_scf_iters <= 0) {
        return -1;
    }
    memset(out, 0, sizeof(*out));

    double a = cfg->a_bohr;
    double A[3][3], B[3][3];
    double omega = 0.0;
    int is_bcc = (cfg->crystal == PW_CRYSTAL_BCC_FE);
    if (is_bcc) {
        bcc_lattice_vectors(a, A, B);
        omega = 0.5 * a * a * a;
    } else {
        fcc_lattice_vectors(a, A, B);
        omega = 0.25 * a * a * a;
    }

    int n_atoms = 1;
    double Zv_atom[2] = { 0.0, 0.0 };
    double rc_atom[2] = { 1.0, 1.0 };
    double alpha_atom[2] = { 0.0, 0.0 };
    int species_atom[2] = { 0, 0 };
    double tau_frac[2][3] = { {0.0, 0.0, 0.0}, {0.0, 0.0, 0.0} };
    double tau_cart[2][3] = { {0.0, 0.0, 0.0}, {0.0, 0.0, 0.0} };
    int use_td_pg = 0;
    int use_fe_3d_kb = 0;

    if (cfg->crystal == PW_CRYSTAL_DIAMOND_SI) {
        n_atoms = 2;
        Zv_atom[0] = 4.0; Zv_atom[1] = 4.0;
        rc_atom[0] = 1.07; rc_atom[1] = 1.07;
        alpha_atom[0] = 0.0; alpha_atom[1] = 0.0;
        species_atom[0] = 0; species_atom[1] = 0;
        tau_frac[0][0] = -0.125; tau_frac[0][1] = -0.125; tau_frac[0][2] = -0.125;
        tau_frac[1][0] =  0.125; tau_frac[1][1] =  0.125; tau_frac[1][2] =  0.125;
    } else if (cfg->crystal == PW_CRYSTAL_FCC_CU) {
        n_atoms = 1;
        Zv_atom[0] = 11.0;
        rc_atom[0] = 1.15;
        alpha_atom[0] = 0.04;
        species_atom[0] = 0;
    } else if (cfg->crystal == PW_CRYSTAL_ZINCBLENDE_GAAS) {
        /* Non-centrosymmetric zincblende GaAs (space group F-43m, point group T_d) */
        n_atoms = 2;
        Zv_atom[0] = 3.0; Zv_atom[1] = 5.0;        /* Ga (3 valence), As (5 valence) */
        rc_atom[0] = 1.12; rc_atom[1] = 1.03;
        alpha_atom[0] = 0.02; alpha_atom[1] = 0.02;
        species_atom[0] = 0; species_atom[1] = 1;
        tau_frac[0][0] = -0.125; tau_frac[0][1] = -0.125; tau_frac[0][2] = -0.125;
        tau_frac[1][0] =  0.125; tau_frac[1][1] =  0.125; tau_frac[1][2] =  0.125;
        use_td_pg = 1;
    } else {
        /* Ferromagnetic BCC Fe (3d6 4s2, Zv=8, nonlocal l=2 3d KB + Hund-Stoner LSDA) */
        n_atoms = 1;
        Zv_atom[0] = 8.0;
        rc_atom[0] = 1.05;
        alpha_atom[0] = 0.03;
        species_atom[0] = 0;
        use_fe_3d_kb = 1;
    }

    double n_elec = 0.0;
    for (int ia = 0; ia < n_atoms; ++ia) {
        n_elec += Zv_atom[ia];
        for (int c = 0; c < 3; ++c) {
            tau_cart[ia][c] = tau_frac[ia][0] * A[0][c] + tau_frac[ia][1] * A[1][c] + tau_frac[ia][2] * A[2][c];
        }
    }

    int n_spin = (cfg->spin_polarized != 0) ? 2 : 1;
    out->spin_polarized = (n_spin == 2) ? 1 : 0;

    /* 1. Build Irreducible Brillouin Zone via live libirrep (IRREP_PG_OH or IRREP_PG_TD) */
    IbzMeshResult ibz;
    if (ibz_reduce_lattice(cfg->nk_grid, A, B, use_td_pg, use_td_pg ? 1 : 0, cfg->shift_mp, &ibz) != 0) {
        return -1;
    }
    out->total_kpts = ibz.total_kpts;
    out->ibz_kpts = ibz.ibz_count;
    out->pg_order = ibz.pg_order;
    out->ibz_weight_sum = ibz.weight_sum;

    /* Discover exact species-preserving space-group translations t_g for all pg_order ops */
    double sym_frac_t[48][3];
    int sym_mat_m[48][9];
    int verified_ops = 0;
    for (int g = 0; g < ibz.pg_order; ++g) {
        const double* S = ibz.sym_ops[g];
        for (int col = 0; col < 3; ++col) {
            double bcol[3] = { B[col][0], B[col][1], B[col][2] };
            double rot[3] = {
                S[0] * bcol[0] + S[3] * bcol[1] + S[6] * bcol[2],
                S[1] * bcol[0] + S[4] * bcol[1] + S[7] * bcol[2],
                S[2] * bcol[0] + S[5] * bcol[1] + S[8] * bcol[2]
            };
            for (int row = 0; row < 3; ++row) {
                double coeff = (A[row][0] * rot[0] + A[row][1] * rot[1] + A[row][2] * rot[2]) / (2.0 * M_PI);
                sym_mat_m[g][row * 3 + col] = (int)llround(coeff);
            }
        }
        int found = 0;
        for (int cand = 0; cand < n_atoms && !found; ++cand) {
            if (species_atom[cand] != species_atom[0]) continue;
            double st0[3] = {
                S[0] * tau_cart[0][0] + S[1] * tau_cart[0][1] + S[2] * tau_cart[0][2],
                S[3] * tau_cart[0][0] + S[4] * tau_cart[0][1] + S[5] * tau_cart[0][2],
                S[6] * tau_cart[0][0] + S[7] * tau_cart[0][1] + S[8] * tau_cart[0][2]
            };
            double tf[3];
            for (int m = 0; m < 3; ++m) {
                double st0_f = (B[m][0] * st0[0] + B[m][1] * st0[1] + B[m][2] * st0[2]) / (2.0 * M_PI);
                tf[m] = wrap_half(tau_frac[cand][m] - st0_f);
            }
            int all_ok = 1;
            for (int ia = 0; ia < n_atoms; ++ia) {
                double sta[3] = {
                    S[0] * tau_cart[ia][0] + S[1] * tau_cart[ia][1] + S[2] * tau_cart[ia][2],
                    S[3] * tau_cart[ia][0] + S[4] * tau_cart[ia][1] + S[5] * tau_cart[ia][2],
                    S[6] * tau_cart[ia][0] + S[7] * tau_cart[ia][1] + S[8] * tau_cart[ia][2]
                };
                double mapped[3];
                for (int m = 0; m < 3; ++m) {
                    double sta_f = (B[m][0] * sta[0] + B[m][1] * sta[1] + B[m][2] * sta[2]) / (2.0 * M_PI);
                    mapped[m] = wrap_half(sta_f + tf[m]);
                }
                int hit = 0;
                for (int ib = 0; ib < n_atoms; ++ib) {
                    if (species_atom[ib] != species_atom[ia]) continue;
                    if (fabs(wrap_half(mapped[0] - tau_frac[ib][0])) < 1e-6 &&
                        fabs(wrap_half(mapped[1] - tau_frac[ib][1])) < 1e-6 &&
                        fabs(wrap_half(mapped[2] - tau_frac[ib][2])) < 1e-6) {
                        hit = 1;
                        break;
                    }
                }
                if (!hit) { all_ok = 0; break; }
            }
            if (all_ok) {
                sym_frac_t[g][0] = tf[0];
                sym_frac_t[g][1] = tf[1];
                sym_frac_t[g][2] = tf[2];
                found = 1;
                verified_ops++;
            }
        }
        if (!found) {
            sym_frac_t[g][0] = sym_frac_t[g][1] = sym_frac_t[g][2] = 0.0;
        }
    }
    out->sym_ops_verified = verified_ops;

    /* 2. Build symmetry-closed plane-wave sphere 0.5 * |G|^2 <= ecut_ha */
    double gmax2 = 2.0 * cfg->ecut_ha;
    double max_a_norm = 0.0;
    for (int i = 0; i < 3; ++i) {
        double an = sqrt(A[i][0] * A[i][0] + A[i][1] * A[i][1] + A[i][2] * A[i][2]);
        if (an > max_a_norm) max_a_norm = an;
    }
    int m_bound = (int)ceil(max_a_norm * sqrt(gmax2) / (2.0 * M_PI)) + 1;
    int gvecs_cap = 128;
    GVec* gvecs = (GVec*)malloc((size_t)gvecs_cap * sizeof(GVec));
    if (!gvecs) {
        ibz_mesh_free(&ibz);
        return -1;
    }
    int npw = 0;
    int max_abs_m = 0;
    for (int m0 = -m_bound; m0 <= m_bound; ++m0) {
        for (int m1 = -m_bound; m1 <= m_bound; ++m1) {
            for (int m2 = -m_bound; m2 <= m_bound; ++m2) {
                double gx = m0 * B[0][0] + m1 * B[1][0] + m2 * B[2][0];
                double gy = m0 * B[0][1] + m1 * B[1][1] + m2 * B[2][1];
                double gz = m0 * B[0][2] + m1 * B[1][2] + m2 * B[2][2];
                double g2 = gx * gx + gy * gy + gz * gz;
                if (g2 <= gmax2 + 1e-12) {
                    if (npw >= gvecs_cap) {
                        int next_cap = gvecs_cap * 2;
                        GVec* next = (GVec*)realloc(gvecs, (size_t)next_cap * sizeof(GVec));
                        if (!next) {
                            free(gvecs);
                            ibz_mesh_free(&ibz);
                            return -1;
                        }
                        gvecs = next;
                        gvecs_cap = next_cap;
                    }
                    gvecs[npw].m[0] = m0; gvecs[npw].m[1] = m1; gvecs[npw].m[2] = m2;
                    gvecs[npw].g[0] = gx; gvecs[npw].g[1] = gy; gvecs[npw].g[2] = gz;
                    gvecs[npw].g2 = g2;
                    if (abs(m0) > max_abs_m) max_abs_m = abs(m0);
                    if (abs(m1) > max_abs_m) max_abs_m = abs(m1);
                    if (abs(m2) > max_abs_m) max_abs_m = abs(m2);
                    npw++;
                }
            }
        }
    }
    out->num_pw = npw;

    int min_req_bands = (n_spin == 2) ? (int)ceil(n_elec) : (int)ceil(0.5 * n_elec);
    if (npw <= min_req_bands) {
        free(gvecs);
        ibz_mesh_free(&ibz);
        return -1;
    }

    int req_fft_n = cfg->fft_n >= 16 ? cfg->fft_n : 16;
    if (req_fft_n < 2 * max_abs_m + 2) req_fft_n = 2 * max_abs_m + 2;
    if (req_fft_n > 512) {
        free(gvecs);
        ibz_mesh_free(&ibz);
        return -1;
    }
    int fft_n = 16;
    while (fft_n < req_fft_n) {
        if (fft_n >= (1 << 9)) {
            free(gvecs);
            ibz_mesh_free(&ibz);
            return -1;
        }
        fft_n <<= 1;
    }
    const size_t ngrid_sz = (size_t)fft_n * (size_t)fft_n * (size_t)fft_n;
    if (ngrid_sz > (size_t)INT32_MAX) {
        free(gvecs);
        ibz_mesh_free(&ibz);
        return -1;
    }
    int ngrid = (int)ngrid_sz;

    /* Verify space-group invariance of complex ionic structure factor S_Z(G) = sum_a Z_a exp(-i G.tau_a)
     * across all pg_order verified ops, and detect non-centrosymmetric Im(S_Z(G)) != 0! */
    double max_im_sf = 0.0;
    double max_sf_err = 0.0;
    for (int p = 0; p < npw; ++p) {
        int m0 = gvecs[p].m[0], m1 = gvecs[p].m[1], m2 = gvecs[p].m[2];
        double sf_re = 0.0, sf_im = 0.0;
        for (int ia = 0; ia < n_atoms; ++ia) {
            double ph = 2.0 * M_PI * (m0 * tau_frac[ia][0] + m1 * tau_frac[ia][1] + m2 * tau_frac[ia][2]);
            sf_re += Zv_atom[ia] * cos(ph);
            sf_im -= Zv_atom[ia] * sin(ph);
        }
        if (fabs(sf_im) > max_im_sf) max_im_sf = fabs(sf_im);
        double sym_re = 0.0, sym_im = 0.0;
        for (int g = 0; g < ibz.pg_order; ++g) {
            const int* M = sym_mat_m[g];
            int rm0 = M[0] * m0 + M[1] * m1 + M[2] * m2;
            int rm1 = M[3] * m0 + M[4] * m1 + M[5] * m2;
            int rm2 = M[6] * m0 + M[7] * m1 + M[8] * m2;
            double sr = 0.0, si = 0.0;
            for (int ia = 0; ia < n_atoms; ++ia) {
                double ph = 2.0 * M_PI * (rm0 * tau_frac[ia][0] + rm1 * tau_frac[ia][1] + rm2 * tau_frac[ia][2]);
                sr += Zv_atom[ia] * cos(ph);
                si -= Zv_atom[ia] * sin(ph);
            }
            double tph = 2.0 * M_PI * (m0 * sym_frac_t[g][0] + m1 * sym_frac_t[g][1] + m2 * sym_frac_t[g][2]);
            double ct = cos(tph), st_ph = -sin(tph);
            sym_re += ct * sr - st_ph * si;
            sym_im += ct * si + st_ph * sr;
        }
        sym_re /= (double)ibz.pg_order;
        sym_im /= (double)ibz.pg_order;
        double err = hypot(sym_re - sf_re, sym_im - sf_im);
        if (err > max_sf_err) max_sf_err = err;
    }
    out->struct_factor_sym_err = max_sf_err;
    int use_complex = (max_im_sf > 1e-10) ? 1 : 0;
    out->used_complex_hermitian = use_complex;

    /* 3. Initialize live TensorCore context & IEEE-754 FP64 eigensolver buffers */
    tc_context* tc_ctx = NULL;
    tc_status_t tc_st = tc_init(&tc_ctx);
    if (tc_st != TC_OK || !tc_ctx) {
        free(gvecs);
        ibz_mesh_free(&ibz);
        return -1;
    }
    tc_device_info dinfo;
    memset(&dinfo, 0, sizeof(dinfo));
    if (tc_device_info_get(tc_ctx, &dinfo) == TC_OK) {
        snprintf(out->tc_device_name, sizeof(out->tc_device_name), "%s", dinfo.name);
    } else {
        snprintf(out->tc_device_name, sizeof(out->tc_device_name), "tensorcore-cpu");
    }

    int eig_dim = use_complex ? (2 * npw) : npw;
    tc_buffer *buf_H = NULL, *buf_W = NULL, *buf_V = NULL;
    size_t mat_bytes = (size_t)eig_dim * (size_t)eig_dim * sizeof(double);
    size_t vec_bytes = (size_t)eig_dim * sizeof(double);
    if (tc_buffer_alloc(tc_ctx, mat_bytes, &buf_H) != TC_OK ||
        tc_buffer_alloc(tc_ctx, vec_bytes, &buf_W) != TC_OK ||
        tc_buffer_alloc(tc_ctx, mat_bytes, &buf_V) != TC_OK) {
        if (buf_H) tc_buffer_free(tc_ctx, buf_H);
        if (buf_W) tc_buffer_free(tc_ctx, buf_W);
        if (buf_V) tc_buffer_free(tc_ctx, buf_V);
        tc_shutdown(tc_ctx);
        free(gvecs);
        ibz_mesh_free(&ibz);
        return -1;
    }

    /* Allocate G-space / real-space arrays (complex-capable, spin-capable) */
    double* v_ion_re = (double*)calloc((size_t)ngrid, sizeof(double));
    double* v_ion_im = (double*)calloc((size_t)ngrid, sizeof(double));
    double* g2_grid  = (double*)calloc((size_t)ngrid, sizeof(double));

    double* n_in_re  = (double*)calloc((size_t)n_spin * (size_t)ngrid, sizeof(double));
    double* n_in_im  = (double*)calloc((size_t)n_spin * (size_t)ngrid, sizeof(double));
    double* n_out_re = (double*)calloc((size_t)n_spin * (size_t)ngrid, sizeof(double));
    double* n_out_im = (double*)calloc((size_t)n_spin * (size_t)ngrid, sizeof(double));
    double* v_eff_re = (double*)calloc((size_t)n_spin * (size_t)ngrid, sizeof(double));
    double* v_eff_im = (double*)calloc((size_t)n_spin * (size_t)ngrid, sizeof(double));
    double* n_in_r   = (double*)calloc((size_t)n_spin * (size_t)ngrid, sizeof(double));
    double* n_raw_r  = (double*)calloc((size_t)n_spin * (size_t)ngrid, sizeof(double));
    double* vxc_r    = (double*)calloc((size_t)n_spin * (size_t)ngrid, sizeof(double));
    double* fft_re   = (double*)calloc((size_t)ngrid, sizeof(double));
    double* fft_im   = (double*)calloc((size_t)ngrid, sizeof(double));

    double* H_re     = (double*)malloc((size_t)npw * (size_t)npw * sizeof(double));
    double* H_im     = (double*)calloc((size_t)npw * (size_t)npw, sizeof(double));
    double* W_all    = (double*)malloc((size_t)n_spin * (size_t)ibz.ibz_count * (size_t)npw * sizeof(double));
    double* V_re_all = (double*)malloc((size_t)n_spin * (size_t)ibz.ibz_count * (size_t)npw * (size_t)npw * sizeof(double));
    double* V_im_all = (double*)calloc((size_t)n_spin * (size_t)ibz.ibz_count * (size_t)npw * (size_t)npw, sizeof(double));

    /* Precomputed nonlocal l=2 3d projector matrix Pi^(2)_pq(k) for BCC Fe */
    double* pi_d_all = use_fe_3d_kb
        ? (double*)calloc((size_t)ibz.ibz_count * (size_t)npw * (size_t)npw, sizeof(double))
        : NULL;

    enum { PW_DIIS_MAX = 7 };
    size_t diis_vec_len = (size_t)n_spin * (size_t)ngrid * (size_t)(use_complex ? 2 : 1) + 1u;
    double* diis_n = (double*)calloc((size_t)PW_DIIS_MAX * diis_vec_len, sizeof(double));
    double* diis_r = (double*)calloc((size_t)PW_DIIS_MAX * diis_vec_len, sizeof(double));

    if (!v_ion_re || !v_ion_im || !g2_grid ||
        !n_in_re || !n_in_im || !n_out_re || !n_out_im ||
        !v_eff_re || !v_eff_im || !n_in_r || !n_raw_r || !vxc_r ||
        !fft_re || !fft_im || !H_re || !H_im || !W_all || !V_re_all || !V_im_all ||
        !diis_n || !diis_r || (use_fe_3d_kb && !pi_d_all)) {
        goto cleanup_fail;
    }

    /* Precompute G^2 and complex local ionic pseudopotential V_ion(G) = sum_a v_a(G) exp(-i G.tau_a) */
    double max_im_vion = 0.0;
    for (int i0 = 0; i0 < fft_n; ++i0) {
        int m0 = (i0 < fft_n / 2) ? i0 : (i0 - fft_n);
        for (int i1 = 0; i1 < fft_n; ++i1) {
            int m1 = (i1 < fft_n / 2) ? i1 : (i1 - fft_n);
            for (int i2 = 0; i2 < fft_n; ++i2) {
                int m2 = (i2 < fft_n / 2) ? i2 : (i2 - fft_n);
                int idx = (i0 * fft_n + i1) * fft_n + i2;
                double gx = m0 * B[0][0] + m1 * B[1][0] + m2 * B[2][0];
                double gy = m0 * B[0][1] + m1 * B[1][1] + m2 * B[2][1];
                double gz = m0 * B[0][2] + m1 * B[1][2] + m2 * B[2][2];
                double g2 = gx * gx + gy * gy + gz * gz;
                g2_grid[idx] = g2;
                if (g2 > 1e-12) {
                    double gmag = sqrt(g2);
                    double vr = 0.0, vi = 0.0;
                    for (int ia = 0; ia < n_atoms; ++ia) {
                        double v_atom = -(4.0 * M_PI * Zv_atom[ia] / (omega * g2))
                                        * cos(gmag * rc_atom[ia]) * exp(-alpha_atom[ia] * g2);
                        double ph = 2.0 * M_PI * (m0 * tau_frac[ia][0] + m1 * tau_frac[ia][1] + m2 * tau_frac[ia][2]);
                        vr += v_atom * cos(ph);
                        vi -= v_atom * sin(ph);
                    }
                    v_ion_re[idx] = vr;
                    v_ion_im[idx] = vi;
                    if (fabs(vi) > max_im_vion) max_im_vion = fabs(vi);
                } else {
                    v_ion_re[idx] = 0.0;
                    v_ion_im[idx] = 0.0;
                }
            }
        }
    }
    out->max_imag_vion_g = max_im_vion;

    /* Precompute O_h-invariant l=2 3d projector matrix Pi^(2)_pq(k) for BCC Fe:
     *   Pi^(2)_pq(k) = beta_2(|k+G_p|) * beta_2(|k+G_q|) * (5/(4*pi)) * P_2(q_hat_p . q_hat_q) */
    const double fe_rd = 1.05;
    const double fe_kb_d2 = -1.35;        /* Attractive 3d KB channel depth (Ha) placing 3d manifold at E_F */
    const double fe_hund_id = 0.215;      /* Variational 3d Hund-Stoner exchange I_d -> ~2.0-2.3 mu_B Fe */
    if (use_fe_3d_kb) {
        for (int ik = 0; ik < ibz.ibz_count; ++ik) {
            const double* kc = ibz.kpts[ik].cart;
            double* Pi = &pi_d_all[(size_t)ik * (size_t)npw * (size_t)npw];
            for (int p = 0; p < npw; ++p) {
                double px = kc[0] + gvecs[p].g[0];
                double py = kc[1] + gvecs[p].g[1];
                double pz = kc[2] + gvecs[p].g[2];
                double p2 = px * px + py * py + pz * pz;
                double pmag = sqrt(p2);
                double bp = fe_3d_beta2(p2, fe_rd, omega);
                for (int q = p; q < npw; ++q) {
                    double qx = kc[0] + gvecs[q].g[0];
                    double qy = kc[1] + gvecs[q].g[1];
                    double qz = kc[2] + gvecs[q].g[2];
                    double q2 = qx * qx + qy * qy + qz * qz;
                    double qmag = sqrt(q2);
                    double bq = fe_3d_beta2(q2, fe_rd, omega);
                    double val = 0.0;
                    if (pmag > 1e-12 && qmag > 1e-12) {
                        double cth = (px * qx + py * qy + pz * qz) / (pmag * qmag);
                        double p2_leg = 0.5 * (3.0 * cth * cth - 1.0);
                        val = bp * bq * (5.0 / (4.0 * M_PI)) * p2_leg;
                    }
                    Pi[p * npw + q] = val;
                    Pi[q * npw + p] = val;
                }
            }
        }
    }

    /* Initial uniform electron density (with spin seed when spin_polarized == 1) */
    double md_in = 0.0; /* 3d projector spin polarization N_d^up - N_d^dn */
    if (n_spin == 1) {
        n_in_re[0] = n_elec / omega;
    } else {
        double m0 = cfg->init_mag_mu_b;
        if (fabs(m0) < 1e-12) m0 = use_fe_3d_kb ? 2.5 : 1.0;
        if (m0 > 0.8 * n_elec) m0 = 0.8 * n_elec;
        if (m0 < -0.8 * n_elec) m0 = -0.8 * n_elec;
        double n_up0 = 0.5 * (n_elec + m0);
        double n_dn0 = 0.5 * (n_elec - m0);
        n_in_re[0] = n_up0 / omega;
        n_in_re[ngrid] = n_dn0 / omega;
        md_in = m0;
    }

    int diis_len = 0;
    int diis_head = 0;
    int nbands_eval = (n_spin == 2) ? ((int)ceil(n_elec) + 6) : ((int)ceil(0.5 * n_elec) + 6);
    if (nbands_eval > npw) nbands_eval = npw;

    double e_ewald = compute_ewald_energy_multispecies(A, B, omega, n_atoms, (const double (*)[3])tau_cart, Zv_atom);
    if (!isfinite(e_ewald)) goto cleanup_fail;
    out->ewald_ha = e_ewald;

    double inv_ng = 1.0 / (double)ngrid;
    double spin_wt = (n_spin == 2) ? 1.0 : 2.0;

    for (int it = 0; it < cfg->max_scf_iters; ++it) {
        /* 1. Transform input G-space density n_sigma(G) -> real-space n_sigma(r) */
        for (int s = 0; s < n_spin; ++s) {
            const double* nin_r_g = &n_in_re[(size_t)s * (size_t)ngrid];
            const double* nin_i_g = &n_in_im[(size_t)s * (size_t)ngrid];
            for (int i = 0; i < ngrid; ++i) {
                fft_re[i] = nin_r_g[i];
                fft_im[i] = use_complex ? nin_i_g[i] : 0.0;
            }
            if (fft3d_radix2(fft_re, fft_im, fft_n, +1) != 0) goto cleanup_fail;
            double* nr_s = &n_in_r[(size_t)s * (size_t)ngrid];
            for (int i = 0; i < ngrid; ++i) nr_s[i] = fmax(fft_re[i], 1e-18);
        }

        /* 2. Evaluate PZ81 LDA or collinear LSDA V_xc,sigma(r) */
        double exch_split_sum = 0.0;
        if (n_spin == 1) {
            for (int i = 0; i < ngrid; ++i) {
                (void)dirac_ks_pz81_xc(n_in_r[i], &vxc_r[i]);
            }
        } else {
            const double* nr_up = &n_in_r[0];
            const double* nr_dn = &n_in_r[ngrid];
            double* vxc_up = &vxc_r[0];
            double* vxc_dn = &vxc_r[ngrid];
            for (int i = 0; i < ngrid; ++i) {
                (void)dirac_ks_pz81_lsda_xc(nr_up[i], nr_dn[i], &vxc_up[i], &vxc_dn[i]);
                exch_split_sum += (vxc_dn[i] - vxc_up[i]);
            }
        }
        out->exchange_splitting_ha = (n_spin == 2) ? (exch_split_sum * inv_ng) : 0.0;

        /* 3. Forward FFT V_xc,sigma(r) -> V_xc,sigma(G) and assemble V_eff,sigma(G) */
        for (int s = 0; s < n_spin; ++s) {
            const double* vx_s = &vxc_r[(size_t)s * (size_t)ngrid];
            for (int i = 0; i < ngrid; ++i) {
                fft_re[i] = vx_s[i];
                fft_im[i] = 0.0;
            }
            if (fft3d_radix2(fft_re, fft_im, fft_n, -1) != 0) goto cleanup_fail;
            double* ve_re = &v_eff_re[(size_t)s * (size_t)ngrid];
            double* ve_im = &v_eff_im[(size_t)s * (size_t)ngrid];
            for (int i = 0; i < ngrid; ++i) {
                double ntot_re = (n_spin == 2) ? (n_in_re[i] + n_in_re[ngrid + i]) : n_in_re[i];
                double ntot_im = use_complex
                    ? ((n_spin == 2) ? (n_in_im[i] + n_in_im[ngrid + i]) : n_in_im[i])
                    : 0.0;
                double vh_re = (g2_grid[i] > 1e-12) ? (4.0 * M_PI * ntot_re / g2_grid[i]) : 0.0;
                double vh_im = (g2_grid[i] > 1e-12 && use_complex) ? (4.0 * M_PI * ntot_im / g2_grid[i]) : 0.0;
                ve_re[i] = v_ion_re[i] + vh_re + fft_re[i] * inv_ng;
                ve_im[i] = use_complex ? (v_ion_im[i] + vh_im + fft_im[i] * inv_ng) : 0.0;
            }
        }

        /* 4. Assemble & diagonalize H_sigma(k) for each spin and IBZ k-point via LIVE tc_eigh_f64 */
        for (int s = 0; s < n_spin; ++s) {
            const double* ve_re = &v_eff_re[(size_t)s * (size_t)ngrid];
            const double* ve_im = &v_eff_im[(size_t)s * (size_t)ngrid];
            double s_sign = (s == 0) ? 1.0 : -1.0;
            double kb_coeff = fe_kb_d2 - ((n_spin == 2) ? (0.5 * fe_hund_id * s_sign * md_in) : 0.0);

            for (int ik = 0; ik < ibz.ibz_count; ++ik) {
                const double* kc = ibz.kpts[ik].cart;
                const double* Pi = use_fe_3d_kb ? &pi_d_all[(size_t)ik * (size_t)npw * (size_t)npw] : NULL;
                for (int p = 0; p < npw; ++p) {
                    double kx = kc[0] + gvecs[p].g[0];
                    double ky = kc[1] + gvecs[p].g[1];
                    double kz = kc[2] + gvecs[p].g[2];
                    double kin = 0.5 * (kx * kx + ky * ky + kz * kz);
                    double kb_pp = Pi ? (kb_coeff * Pi[p * npw + p]) : 0.0;
                    H_re[p * npw + p] = kin + ve_re[0] + kb_pp;
                    H_im[p * npw + p] = 0.0;
                    for (int q = p + 1; q < npw; ++q) {
                        int dm0 = gvecs[p].m[0] - gvecs[q].m[0];
                        int dm1 = gvecs[p].m[1] - gvecs[q].m[1];
                        int dm2 = gvecs[p].m[2] - gvecs[q].m[2];
                        int gidx = fft_idx(dm0, dm1, dm2, fft_n);
                        double kb_pq = Pi ? (kb_coeff * Pi[p * npw + q]) : 0.0;
                        double vpq_r = ve_re[gidx] + kb_pq;
                        H_re[p * npw + q] = vpq_r;
                        H_re[q * npw + p] = vpq_r;
                        if (use_complex) {
                            double vpq_i = ve_im[gidx];
                            H_im[p * npw + q] =  vpq_i;
                            H_im[q * npw + p] = -vpq_i;
                        }
                    }
                }
                size_t w_off = ((size_t)s * (size_t)ibz.ibz_count + (size_t)ik) * (size_t)npw;
                size_t v_off = w_off * (size_t)npw;
                double tc_res = 0.0;
                int eigh_rc;
                if (use_complex) {
                    eigh_rc = tc_hermitian_eigh_f64(
                        tc_ctx, buf_H, buf_W, buf_V, npw, H_re, H_im,
                        &W_all[w_off], &V_re_all[v_off], &V_im_all[v_off], &tc_res
                    );
                } else {
                    eigh_rc = tc_real_eigh_f64(
                        tc_ctx, buf_H, buf_W, buf_V, npw, H_re,
                        &W_all[w_off], &V_re_all[v_off], &tc_res
                    );
                }
                if (eigh_rc != 0) goto cleanup_fail;
                out->tc_eigh_calls++;
                if (tc_res > out->tc_max_eig_residual) out->tc_max_eig_residual = tc_res;
            }
        }

        /* 5. Determine single chemical potential mu_F across all spins & IBZ k-points */
        double e_min = 1e9, e_max = -1e9;
        for (int s = 0; s < n_spin; ++s) {
            for (int ik = 0; ik < ibz.ibz_count; ++ik) {
                size_t w_off = ((size_t)s * (size_t)ibz.ibz_count + (size_t)ik) * (size_t)npw;
                if (W_all[w_off] < e_min) e_min = W_all[w_off];
                if (W_all[w_off + nbands_eval - 1] > e_max) e_max = W_all[w_off + nbands_eval - 1];
            }
        }
        double mu_lo = e_min - 1.0, mu_hi = e_max + 1.0;
        double smear = fmax(cfg->smear_ha, 1e-4);
        double mu = 0.5 * (mu_lo + mu_hi);
        for (int b = 0; b < 90; ++b) {
            mu = 0.5 * (mu_lo + mu_hi);
            double ne = 0.0;
            for (int s = 0; s < n_spin; ++s) {
                for (int ik = 0; ik < ibz.ibz_count; ++ik) {
                    double wk = ibz.kpts[ik].weight;
                    size_t w_off = ((size_t)s * (size_t)ibz.ibz_count + (size_t)ik) * (size_t)npw;
                    for (int band = 0; band < nbands_eval; ++band) {
                        double x = (W_all[w_off + band] - mu) / smear;
                        double occ = (x > 40.0) ? 0.0 : ((x < -40.0) ? 1.0 : 1.0 / (1.0 + exp(x)));
                        ne += spin_wt * wk * occ;
                    }
                }
            }
            if (ne < n_elec) mu_lo = mu;
            else mu_hi = mu;
        }
        out->fermi_ha = mu;

        /* 6. Accumulate real-space density, kinetic energy, and nonlocal KB/3d occupations */
        memset(n_raw_r, 0, (size_t)n_spin * (size_t)ngrid * sizeof(double));
        double e_kin = 0.0;
        double e_nl_kb = 0.0;
        double ne_spin[2] = { 0.0, 0.0 };
        double nd_spin[2] = { 0.0, 0.0 };

        for (int s = 0; s < n_spin; ++s) {
            double* nraw_s = &n_raw_r[(size_t)s * (size_t)ngrid];
            for (int ik = 0; ik < ibz.ibz_count; ++ik) {
                double wk = ibz.kpts[ik].weight;
                const double* kc = ibz.kpts[ik].cart;
                size_t w_off = ((size_t)s * (size_t)ibz.ibz_count + (size_t)ik) * (size_t)npw;
                size_t v_off = w_off * (size_t)npw;
                const double* Vk_re = &V_re_all[v_off];
                const double* Vk_im = &V_im_all[v_off];
                const double* Pi = use_fe_3d_kb ? &pi_d_all[(size_t)ik * (size_t)npw * (size_t)npw] : NULL;

                for (int band = 0; band < nbands_eval; ++band) {
                    double eig = W_all[w_off + band];
                    double x = (eig - mu) / smear;
                    double occ = (x > 40.0) ? 0.0 : ((x < -40.0) ? 1.0 : 1.0 / (1.0 + exp(x)));
                    if (occ < 1e-14) continue;
                    double w_occ = spin_wt * wk * occ;
                    ne_spin[s] += w_occ;

                    memset(fft_re, 0, (size_t)ngrid * sizeof(double));
                    memset(fft_im, 0, (size_t)ngrid * sizeof(double));
                    for (int p = 0; p < npw; ++p) {
                        double c_re = Vk_re[p * npw + band];
                        double c_im = use_complex ? Vk_im[p * npw + band] : 0.0;
                        double c2 = c_re * c_re + c_im * c_im;
                        double kx = kc[0] + gvecs[p].g[0];
                        double ky = kc[1] + gvecs[p].g[1];
                        double kz = kc[2] + gvecs[p].g[2];
                        e_kin += w_occ * 0.5 * (kx * kx + ky * ky + kz * kz) * c2;
                        int gidx = fft_idx(gvecs[p].m[0], gvecs[p].m[1], gvecs[p].m[2], fft_n);
                        fft_re[gidx] = c_re;
                        fft_im[gidx] = c_im;
                    }
                    if (Pi) {
                        double proj = 0.0;
                        for (int p = 0; p < npw; ++p) {
                            double cpr = Vk_re[(size_t)p * (size_t)npw + (size_t)band];
                            double cpi = use_complex ? Vk_im[(size_t)p * (size_t)npw + (size_t)band] : 0.0;
                            double acc_r = 0.0;
                            double acc_i = 0.0;
                            for (int q = 0; q < npw; ++q) {
                                double pij = Pi[(size_t)p * (size_t)npw + (size_t)q];
                                acc_r += pij * Vk_re[(size_t)q * (size_t)npw + (size_t)band];
                                if (use_complex) acc_i += pij * Vk_im[(size_t)q * (size_t)npw + (size_t)band];
                            }
                            proj += cpr * acc_r + cpi * acc_i;
                        }
                        nd_spin[s] += w_occ * proj;
                        e_nl_kb += w_occ * fe_kb_d2 * proj;
                    }
                    if (fft3d_radix2(fft_re, fft_im, fft_n, +1) != 0) goto cleanup_fail;
                    double scale = w_occ / omega;
                    for (int i = 0; i < ngrid; ++i) {
                        nraw_s[i] += scale * (fft_re[i] * fft_re[i] + fft_im[i] * fft_im[i]);
                    }
                }
            }
        }
        double ne_chk = (n_spin == 2) ? (ne_spin[0] + ne_spin[1]) : ne_spin[0];
        out->total_electrons_check = ne_chk;
        if (n_spin == 2) {
            out->n_up_electrons = ne_spin[0];
            out->n_down_electrons = ne_spin[1];
            out->total_mag_mu_b = ne_spin[0] - ne_spin[1];
        } else {
            out->n_up_electrons = 0.5 * ne_spin[0];
            out->n_down_electrons = 0.5 * ne_spin[0];
            out->total_mag_mu_b = 0.0;
        }
        double md_out = (n_spin == 2 && use_fe_3d_kb) ? (nd_spin[0] - nd_spin[1]) : 0.0;

        /* 7. Forward FFT raw density -> G-space, then symmetrize over verified libirrep space-group ops */
        double max_im_n = 0.0;
        for (int s = 0; s < n_spin; ++s) {
            const double* nraw_s = &n_raw_r[(size_t)s * (size_t)ngrid];
            double* nout_r_g = &n_out_re[(size_t)s * (size_t)ngrid];
            double* nout_i_g = &n_out_im[(size_t)s * (size_t)ngrid];
            for (int i = 0; i < ngrid; ++i) {
                fft_re[i] = nraw_s[i];
                fft_im[i] = 0.0;
            }
            if (fft3d_radix2(fft_re, fft_im, fft_n, -1) != 0) goto cleanup_fail;

            const int half_n = fft_n / 2;
            for (int i0 = 0; i0 < fft_n; ++i0) {
                int m0 = (i0 < half_n) ? i0 : (i0 - fft_n);
                for (int i1 = 0; i1 < fft_n; ++i1) {
                    int m1 = (i1 < half_n) ? i1 : (i1 - fft_n);
                    for (int i2 = 0; i2 < fft_n; ++i2) {
                        int m2 = (i2 < half_n) ? i2 : (i2 - fft_n);
                        int idx = (i0 * fft_n + i1) * fft_n + i2;
                        if (abs(m0) >= half_n || abs(m1) >= half_n || abs(m2) >= half_n) {
                            nout_r_g[idx] = 0.0;
                            nout_i_g[idx] = 0.0;
                            continue;
                        }
                        double acc_r = 0.0, acc_i = 0.0;
                        int star_complete = 1;
                        for (int g = 0; g < ibz.pg_order; ++g) {
                            const int* M = sym_mat_m[g];
                            int rm0 = M[0] * m0 + M[1] * m1 + M[2] * m2;
                            int rm1 = M[3] * m0 + M[4] * m1 + M[5] * m2;
                            int rm2 = M[6] * m0 + M[7] * m1 + M[8] * m2;
                            /* Consistent Nyquist-shell exclusion: if any star partner hits or
                             * crosses the Nyquist plane, zero the entire star symmetrically so
                             * no partial-star averaging bias or aliased folding occurs. */
                            if (abs(rm0) >= half_n || abs(rm1) >= half_n || abs(rm2) >= half_n) {
                                star_complete = 0;
                                break;
                            }
                            int ridx = fft_idx(rm0, rm1, rm2, fft_n);
                            double tph = 2.0 * M_PI * (m0 * sym_frac_t[g][0] + m1 * sym_frac_t[g][1] + m2 * sym_frac_t[g][2]);
                            double ct = cos(tph), st_ph = -sin(tph);
                            acc_r += ct * fft_re[ridx] - st_ph * fft_im[ridx];
                            if (use_complex) acc_i += ct * fft_im[ridx] + st_ph * fft_re[ridx];
                        }
                        if (!star_complete) {
                            nout_r_g[idx] = 0.0;
                            nout_i_g[idx] = 0.0;
                            continue;
                        }
                        nout_r_g[idx] = (acc_r / (double)ibz.pg_order) * inv_ng;
                        nout_i_g[idx] = use_complex ? ((acc_i / (double)ibz.pg_order) * inv_ng) : 0.0;
                        if (fabs(nout_i_g[idx]) > max_im_n) max_im_n = fabs(nout_i_g[idx]);
                    }
                }
            }
            nout_r_g[0] = ne_spin[s] / omega;
            nout_i_g[0] = 0.0;
        }
        out->max_imag_density_g = max_im_n;

        /* 8. Compute L2 density residual ||n_out - n_in||_2 (plus 3d magnetization residual if active) */
        double res_sq = 0.0;
        for (int s = 0; s < n_spin; ++s) {
            const double* nin_r_g = &n_in_re[(size_t)s * (size_t)ngrid];
            const double* nin_i_g = &n_in_im[(size_t)s * (size_t)ngrid];
            const double* nout_r_g = &n_out_re[(size_t)s * (size_t)ngrid];
            const double* nout_i_g = &n_out_im[(size_t)s * (size_t)ngrid];
            for (int i = 0; i < ngrid; ++i) {
                double dr = nout_r_g[i] - nin_r_g[i];
                double di = use_complex ? (nout_i_g[i] - nin_i_g[i]) : 0.0;
                res_sq += dr * dr + di * di;
            }
        }
        double d_md = md_out - md_in;
        double dens_res = sqrt(res_sq * omega + d_md * d_md);
        out->scf_iters = it + 1;
        out->final_density_residual = dens_res;

        /* Compute Kohn-Sham total energy components from current symmetrized density */
        double e_loc = e_nl_kb, e_hart = 0.0;
        for (int i = 1; i < ngrid; ++i) {
            double ntot_r = (n_spin == 2) ? (n_out_re[i] + n_out_re[ngrid + i]) : n_out_re[i];
            double ntot_i = use_complex
                ? ((n_spin == 2) ? (n_out_im[i] + n_out_im[ngrid + i]) : n_out_im[i])
                : 0.0;
            /* int V_ion(r) n(r) d^3r = Omega * sum_G V_ion(G)^* n(G) */
            e_loc += omega * (v_ion_re[i] * ntot_r + v_ion_im[i] * ntot_i);
            if (g2_grid[i] > 1e-12) {
                e_hart += 0.5 * omega * (4.0 * M_PI / g2_grid[i]) * (ntot_r * ntot_r + ntot_i * ntot_i);
            }
        }
        double v_core0_sum = 0.0;
        for (int ia = 0; ia < n_atoms; ++ia) {
            /* Exact G -> 0 limit of -(4*pi*Zv/(Omega*G^2)) * [cos(G*rc)*exp(-alpha*G^2) - 1]:
             *   = (2*pi*Zv*rc^2 + 4*pi*Zv*alpha) / Omega */
            v_core0_sum += (2.0 * M_PI * Zv_atom[ia] * rc_atom[ia] * rc_atom[ia]
                            + 4.0 * M_PI * Zv_atom[ia] * alpha_atom[ia]) / omega;
        }
        e_loc += n_elec * v_core0_sum;

        /* Real-space XC energy & absolute magnetization */
        for (int s = 0; s < n_spin; ++s) {
            const double* nout_r_g = &n_out_re[(size_t)s * (size_t)ngrid];
            const double* nout_i_g = &n_out_im[(size_t)s * (size_t)ngrid];
            for (int i = 0; i < ngrid; ++i) {
                fft_re[i] = nout_r_g[i];
                fft_im[i] = use_complex ? nout_i_g[i] : 0.0;
            }
            if (fft3d_radix2(fft_re, fft_im, fft_n, +1) != 0) goto cleanup_fail;
            double* nr_s = &n_in_r[(size_t)s * (size_t)ngrid];
            for (int i = 0; i < ngrid; ++i) nr_s[i] = fmax(fft_re[i], 1e-18);
        }
        double e_xc = 0.0;
        double abs_mag = 0.0;
        if (n_spin == 1) {
            for (int i = 0; i < ngrid; ++i) {
                double dummy_v = 0.0;
                e_xc += n_in_r[i] * dirac_ks_pz81_xc(n_in_r[i], &dummy_v);
            }
        } else {
            for (int i = 0; i < ngrid; ++i) {
                double nu = n_in_r[i];
                double nd = n_in_r[ngrid + i];
                double vu = 0.0, vd = 0.0;
                e_xc += (nu + nd) * dirac_ks_pz81_lsda_xc(nu, nd, &vu, &vd);
                abs_mag += fabs(nu - nd);
            }
        }
        e_xc *= (omega * inv_ng);
        if (n_spin == 2 && use_fe_3d_kb) {
            e_xc += -0.25 * fe_hund_id * md_out * md_out;
        }
        out->abs_mag_mu_b = (n_spin == 2) ? (abs_mag * omega * inv_ng) : 0.0;

        out->kinetic_ha = e_kin;
        out->local_ion_ha = e_loc;
        out->hartree_ha = e_hart;
        out->xc_ha = e_xc;
        out->total_energy_ha = e_kin + e_loc + e_hart + e_xc + e_ewald;

        /* Semiconductor VBM / CBM / band gap for insulating Si & GaAs across all spin channels */
        if (cfg->crystal == PW_CRYSTAL_DIAMOND_SI || cfg->crystal == PW_CRYSTAL_ZINCBLENDE_GAAS) {
            double vbm = -1e30, cbm = 1e30;
            int found_gap = 0;
            for (int s = 0; s < n_spin; ++s) {
                int n_val = (n_spin == 2) ? (int)llround(ne_spin[s]) : (int)llround(0.5 * n_elec);
                if (n_val < 1 || n_val >= npw) continue;
                found_gap = 1;
                for (int ik = 0; ik < ibz.ibz_count; ++ik) {
                    size_t w_off = ((size_t)s * (size_t)ibz.ibz_count + (size_t)ik) * (size_t)npw;
                    if (W_all[w_off + (size_t)(n_val - 1)] > vbm) vbm = W_all[w_off + (size_t)(n_val - 1)];
                    if (W_all[w_off + (size_t)n_val] < cbm) cbm = W_all[w_off + (size_t)n_val];
                }
            }
            if (found_gap) {
                out->vbm_ha = vbm;
                out->cbm_ha = cbm;
                out->band_gap_ha = cbm - vbm;
            }
        }

        if (dens_res < cfg->density_tol) {
            out->converged = 1;
            break;
        }

        /* 9. Kerker-preconditioned Anderson / Pulay DIIS density mixing */
        double* slot_n = &diis_n[(size_t)diis_head * diis_vec_len];
        double* slot_r = &diis_r[(size_t)diis_head * diis_vec_len];
        size_t pos = 0;
        for (int s = 0; s < n_spin; ++s) {
            const double* nin_r_g = &n_in_re[(size_t)s * (size_t)ngrid];
            const double* nout_r_g = &n_out_re[(size_t)s * (size_t)ngrid];
            for (int i = 0; i < ngrid; ++i) {
                slot_n[pos] = nin_r_g[i];
                slot_r[pos] = nout_r_g[i] - nin_r_g[i];
                pos++;
            }
            if (use_complex) {
                const double* nin_i_g = &n_in_im[(size_t)s * (size_t)ngrid];
                const double* nout_i_g = &n_out_im[(size_t)s * (size_t)ngrid];
                for (int i = 0; i < ngrid; ++i) {
                    slot_n[pos] = nin_i_g[i];
                    slot_r[pos] = nout_i_g[i] - nin_i_g[i];
                    pos++;
                }
            }
        }
        slot_n[pos] = md_in;
        slot_r[pos] = md_out - md_in;
        diis_head = (diis_head + 1) % PW_DIIS_MAX;
        if (diis_len < PW_DIIS_MAX) diis_len++;

        const double alpha_mix = (n_spin == 2) ? 0.40 : 0.55;
        const double q0_sq = 0.64;
        int diis_ok = 0;
        double sol[PW_DIIS_MAX + 1];
        if (diis_len >= 2) {
            int m = diis_len;
            int dim = m + 1;
            double Bmat[(PW_DIIS_MAX + 1) * (PW_DIIS_MAX + 1)];
            double rhs[PW_DIIS_MAX + 1];
            memset(Bmat, 0, sizeof(Bmat));
            memset(rhs, 0, sizeof(rhs));
            for (int a_i = 0; a_i < m; ++a_i) {
                for (int b_i = 0; b_i < m; ++b_i) {
                    double dot = 0.0;
                    const double* ra = &diis_r[(size_t)a_i * diis_vec_len];
                    const double* rb = &diis_r[(size_t)b_i * diis_vec_len];
                    size_t off = 0;
                    for (int s = 0; s < n_spin; ++s) {
                        for (int i = 0; i < ngrid; ++i) {
                            double wk_g = (i == 0) ? 1.0 : ((g2_grid[i] + q0_sq) / fmax(g2_grid[i], 1e-4));
                            dot += wk_g * ra[off + i] * rb[off + i];
                        }
                        off += (size_t)ngrid;
                        if (use_complex) {
                            for (int i = 0; i < ngrid; ++i) {
                                double wk_g = (i == 0) ? 1.0 : ((g2_grid[i] + q0_sq) / fmax(g2_grid[i], 1e-4));
                                dot += wk_g * ra[off + i] * rb[off + i];
                            }
                            off += (size_t)ngrid;
                        }
                    }
                    Bmat[a_i * dim + b_i] = dot + ra[off] * rb[off];
                }
                Bmat[a_i * dim + a_i] *= (1.0 + 1e-10);
                Bmat[a_i * dim + m] = -1.0;
                Bmat[m * dim + a_i] = -1.0;
            }
            rhs[m] = -1.0;
            if (solve_small_linear(dim, Bmat, rhs, sol) == 0) diis_ok = 1;
        }

        if (diis_ok) {
            int m = diis_len;
            size_t off = 0;
            for (int s = 0; s < n_spin; ++s) {
                double* nin_r_g = &n_in_re[(size_t)s * (size_t)ngrid];
                for (int i = 0; i < ngrid; ++i) {
                    double kerker = (i == 0) ? alpha_mix : (alpha_mix * g2_grid[i] / (g2_grid[i] + q0_sq));
                    double acc = 0.0;
                    for (int a_i = 0; a_i < m; ++a_i) {
                        size_t idx_d = (size_t)a_i * diis_vec_len + off + (size_t)i;
                        acc += sol[a_i] * (diis_n[idx_d] + kerker * diis_r[idx_d]);
                    }
                    nin_r_g[i] = acc;
                }
                off += (size_t)ngrid;
                if (use_complex) {
                    double* nin_i_g = &n_in_im[(size_t)s * (size_t)ngrid];
                    for (int i = 0; i < ngrid; ++i) {
                        double kerker = (i == 0) ? 0.0 : (alpha_mix * g2_grid[i] / (g2_grid[i] + q0_sq));
                        double acc = 0.0;
                        for (int a_i = 0; a_i < m; ++a_i) {
                            size_t idx_d = (size_t)a_i * diis_vec_len + off + (size_t)i;
                            acc += sol[a_i] * (diis_n[idx_d] + kerker * diis_r[idx_d]);
                        }
                        nin_i_g[i] = acc;
                    }
                    off += (size_t)ngrid;
                }
            }
            if (n_spin == 2 && use_fe_3d_kb) {
                double acc_md = 0.0;
                for (int a_i = 0; a_i < m; ++a_i) {
                    size_t idx_d = (size_t)a_i * diis_vec_len + off;
                    acc_md += sol[a_i] * (diis_n[idx_d] + alpha_mix * diis_r[idx_d]);
                }
                md_in = acc_md;
            }
        } else {
            for (int s = 0; s < n_spin; ++s) {
                double* nin_r_g = &n_in_re[(size_t)s * (size_t)ngrid];
                const double* nout_r_g = &n_out_re[(size_t)s * (size_t)ngrid];
                for (int i = 0; i < ngrid; ++i) {
                    double kerker = (i == 0) ? alpha_mix : (alpha_mix * g2_grid[i] / (g2_grid[i] + q0_sq));
                    nin_r_g[i] += kerker * (nout_r_g[i] - nin_r_g[i]);
                }
                if (use_complex) {
                    double* nin_i_g = &n_in_im[(size_t)s * (size_t)ngrid];
                    const double* nout_i_g = &n_out_im[(size_t)s * (size_t)ngrid];
                    for (int i = 1; i < ngrid; ++i) {
                        double kerker = alpha_mix * g2_grid[i] / (g2_grid[i] + q0_sq);
                        nin_i_g[i] += kerker * (nout_i_g[i] - nin_i_g[i]);
                    }
                }
            }
        }
        /* Re-enforce exact total charge conservation n(G=0) = N_elec / Omega */
        if (n_spin == 1) {
            n_in_re[0] = n_elec / omega;
            n_in_im[0] = 0.0;
        } else {
            double sum0 = n_in_re[0] + n_in_re[ngrid];
            double target0 = n_elec / omega;
            double diff0 = 0.5 * (target0 - sum0);
            n_in_re[0] += diff0;
            n_in_re[ngrid] += diff0;
            n_in_im[0] = 0.0;
            n_in_im[ngrid] = 0.0;
            if (!diis_ok) {
                md_in += alpha_mix * (md_out - md_in);
            }
        }
    }

    int ret = out->converged ? 0 : -2;
    free(gvecs);
    free(v_ion_re); free(v_ion_im); free(g2_grid);
    free(n_in_re); free(n_in_im); free(n_out_re); free(n_out_im);
    free(v_eff_re); free(v_eff_im); free(n_in_r); free(n_raw_r); free(vxc_r);
    free(fft_re); free(fft_im);
    free(H_re); free(H_im); free(W_all); free(V_re_all); free(V_im_all);
    free(pi_d_all); free(diis_n); free(diis_r);
    tc_buffer_free(tc_ctx, buf_H);
    tc_buffer_free(tc_ctx, buf_W);
    tc_buffer_free(tc_ctx, buf_V);
    tc_shutdown(tc_ctx);
    ibz_mesh_free(&ibz);
    return ret;

cleanup_fail:
    free(gvecs);
    free(v_ion_re); free(v_ion_im); free(g2_grid);
    free(n_in_re); free(n_in_im); free(n_out_re); free(n_out_im);
    free(v_eff_re); free(v_eff_im); free(n_in_r); free(n_raw_r); free(vxc_r);
    free(fft_re); free(fft_im);
    free(H_re); free(H_im); free(W_all); free(V_re_all); free(V_im_all);
    free(pi_d_all); free(diis_n); free(diis_r);
    tc_buffer_free(tc_ctx, buf_H);
    tc_buffer_free(tc_ctx, buf_W);
    tc_buffer_free(tc_ctx, buf_V);
    tc_shutdown(tc_ctx);
    ibz_mesh_free(&ibz);
    return -1;
}

/**
 * @file dirac_ks_scf_dft.c
 * @brief ULG 2.0 Step 5 — 4-Component Radial Dirac-Kohn-Sham Atomic Solver &
 *        3D SCF Plane-Wave DFT Crystal Solver linked live to TensorCore and libirrep.
 *
 * Pure C11 (`-std=c11 -O2 -Wall -Wextra -Werror`).
 */

#include "dirac_ks_scf_dft.h"

#include <irrep/point_group.h>
#include <tensorcore/device.h>
#include <tensorcore/linalg.h>
#include <tensorcore/status.h>

#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#ifndef M_PI
#define M_PI 3.14159265358979323846
#endif

/* ============================================================================
 * 1. Perdew-Zunger 1981 (PZ81) Unpolarized LDA Exchange-Correlation
 *    (Matches `dirac_ks_scf_dft.esk` laws and symbolic AD chemical potential)
 * ========================================================================== */

double dirac_ks_pz81_xc(double n, double* out_vxc) {
    if (n <= 1e-30) {
        if (out_vxc) *out_vxc = 0.0;
        return 0.0;
    }
    double rs = cbrt(3.0 / (4.0 * M_PI * n));
    /* Dirac/Slater exchange: eps_x = -(3/4)*(9/(4*pi^2))^(1/3)/rs */
    const double cx = -0.4581652932831429;
    double eps_x = cx / rs;
    double v_x = (4.0 / 3.0) * eps_x;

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
    if (out_vxc) *out_vxc = v_x + v_c;
    return eps_x + eps_c;
}

double dirac_ks_exact_hydrogen_1s(int Z, double c_light) {
    double ratio = (double)Z / c_light;
    return (c_light * c_light) * (sqrt(1.0 - ratio * ratio) - 1.0);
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

/* Integrate radial Dirac system on log grid r[i] = r0 * exp(i * h) using RK4 */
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
        /* Locate classical turning point i_m */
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

        /* Outward integration from i = 0 to i = im */
        double g = pow(r[0], gamma);
        double f = (kappa < 0) ? (-(zc / (gamma - (double)kappa)) * g)
                               : (((gamma + (double)kappa) / zc) * g);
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

        /* Choose safe outer starting index where exp(-lambda * r) doesn't underflow */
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

        /* Compute relativistic norm integral int (G^2 + F^2) dr via trapezoidal rule on x */
        double norm = 0.0;
        for (int i = 0; i < N; ++i) {
            double w = (i == 0 || i == N - 1) ? 0.5 : 1.0;
            norm += w * (G_out[i] * G_out[i] + F_out[i] * F_out[i]) * r[i] * h;
        }
        /* Analytic origin contribution int_0^{r0} r^{2*gamma} dr = r0^{2*gamma+1}/(2*gamma+1) */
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
            *eps_out = eps + de;
            return 0;
        }

        double next_eps = eps + de;
        if (next_eps > e_lo && next_eps < e_hi && fabs(de) < 0.35 * (e_hi - e_lo)) {
            eps = next_eps;
        } else {
            eps = 0.5 * (e_lo + e_hi);
        }
    }

    /* Unconverged after max iters: normalize including analytic [0, r0] integral and fail closed */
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

/* Exact radial Hartree potential via Poisson Green's function on logarithmic grid:
 * V_H(r) = (1/r) * int_0^r rho_rad(r') dr' + int_r^inf (rho_rad(r') / r') dr'
 * where rho_rad(r) = 4 * pi * r^2 * n(r) = sum_i occ_i * (G_i^2 + F_i^2). */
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

/* Small dense linear solver (Gaussian elimination with partial pivoting) for DIIS */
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
    if (!out || Z < 1 || Z > 36 || c_light <= (double)Z) return -1;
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
        /* Thomas-Fermi-like screening initial guess for multi-electron atoms */
        if (use_xc_hartree && Z > 1) {
            double x_tf = r[i] * pow((double)Z, 1.0 / 3.0) / 0.88534;
            double phi = 1.0 / (1.0 + 0.6 * sqrt(x_tf) + 0.35 * x_tf);
            v_eff[i] = ((double)(Z - 1) / r[i]) * (1.0 - phi);
        } else {
            v_eff[i] = 0.0;
        }
    }

    /* Pulay / Anderson DIIS history buffers (depth 6) */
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

        /* Compute potential residual r_i = v_out - v_in weighted by radial density */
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

        /* Compute total Kohn-Sham energy */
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

        /* Store into DIIS ring buffer */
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
 * 3. Live libirrep IRREP_PG_OH Irreducible Brillouin Zone (IBZ) Reduction
 * ========================================================================== */

static void fcc_lattice_vectors(double a, double A[3][3], double B[3][3]) {
    /* Primitive FCC direct lattice vectors a_i (rows) */
    A[0][0] = 0.0;       A[0][1] = 0.5 * a; A[0][2] = 0.5 * a;
    A[1][0] = 0.5 * a;   A[1][1] = 0.0;     A[1][2] = 0.5 * a;
    A[2][0] = 0.5 * a;   A[2][1] = 0.5 * a; A[2][2] = 0.0;
    /* Reciprocal lattice vectors b_i (rows): b_i . a_j = 2*pi*delta_ij */
    double c = 2.0 * M_PI / a;
    B[0][0] = -c; B[0][1] =  c; B[0][2] =  c;
    B[1][0] =  c; B[1][1] = -c; B[1][2] =  c;
    B[2][0] =  c; B[2][1] =  c; B[2][2] = -c;
}

static double wrap_half(double x) {
    double r = x - floor(x + 0.5);
    if (r >= 0.5 - 1e-12) r -= 1.0;
    if (r < -0.5 - 1e-12) r += 1.0;
    if (fabs(r) < 1e-12) r = 0.0;
    return r;
}

int ibz_reduce_fcc_oh(int nk, double a_bohr, int shift_mp, IbzMeshResult* out) {
    if (!out || nk < 1 || nk > 16 || a_bohr <= 0.0) return -1;
    memset(out, 0, sizeof(*out));

    irrep_pg_table_t* pg = irrep_pg_table_build(IRREP_PG_OH);
    if (!pg) return -1;

    int order = irrep_pg_order(pg);
    int n_irreps = irrep_pg_num_irreps(pg);
    if (order != 48) {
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

    double A[3][3], B[3][3];
    fcc_lattice_vectors(a_bohr, A, B);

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
    for (int p = 0; p < total; ++p) {
        if (visited[p]) continue;
        /* Convert representative k_p to Cartesian reciprocal coordinates */
        double kc[3] = { 0.0, 0.0, 0.0 };
        for (int d = 0; d < 3; ++d) {
            kc[d] = all_frac[p][0] * B[0][d] + all_frac[p][1] * B[1][d] + all_frac[p][2] * B[2][d];
        }
        int mult = 0;
        for (int g = 0; g < order; ++g) {
            const double* S = out->sym_ops[g];
            double rk[3] = {
                S[0] * kc[0] + S[1] * kc[1] + S[2] * kc[2],
                S[3] * kc[0] + S[4] * kc[1] + S[5] * kc[2],
                S[6] * kc[0] + S[7] * kc[1] + S[8] * kc[2]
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

void ibz_mesh_free(IbzMeshResult* mesh) {
    if (!mesh) return;
    free(mesh->kpts);
    mesh->kpts = NULL;
    mesh->ibz_count = 0;
}

/* ============================================================================
 * 4. 3D SCF Plane-Wave DFT (Diamond Si & FCC Cu) Linked Live to TensorCore
 * ========================================================================== */

/* In-place radix-2 1D complex FFT (dir = -1 forward, +1 inverse without 1/N) */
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
    /* Axis 2 (fastest: k) */
    for (int i = 0; i < n; ++i) {
        for (int j = 0; j < n; ++j) {
            int base = (i * n + j) * n;
            fft1d_radix2(re + base, im + base, n, dir);
        }
    }
    /* Axis 1 (j) */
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
    /* Axis 0 (i) */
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

/* Cyclic FP64 Jacobi eigensolver on real symmetric matrix A[n x n] -> W[n], V[n x n] (columns) */
static void jacobi_eigh_f64(int n, double* A, double* W, double* V) {
    for (int i = 0; i < n; ++i) {
        for (int j = 0; j < n; ++j) V[i * n + j] = (i == j) ? 1.0 : 0.0;
    }
    for (int sweep = 0; sweep < 60; ++sweep) {
        double off = 0.0;
        for (int p = 0; p < n; ++p) {
            for (int q = p + 1; q < n; ++q) {
                double apq = A[p * n + q];
                off += apq * apq;
            }
        }
        if (sqrt(2.0 * off) < 1e-13) break;
        for (int p = 0; p < n; ++p) {
            for (int q = p + 1; q < n; ++q) {
                double apq = A[p * n + q];
                if (fabs(apq) < 1e-15) continue;
                double app = A[p * n + p];
                double aqq = A[q * n + q];
                double tau = (aqq - app) / (2.0 * apq);
                double t = (tau >= 0.0) ? (1.0 / (tau + sqrt(1.0 + tau * tau)))
                                        : (-1.0 / (-tau + sqrt(1.0 + tau * tau)));
                double cs = 1.0 / sqrt(1.0 + t * t);
                double sn = t * cs;
                A[p * n + p] = app - t * apq;
                A[q * n + q] = aqq + t * apq;
                A[p * n + q] = 0.0;
                A[q * n + p] = 0.0;
                for (int r = 0; r < n; ++r) {
                    if (r == p || r == q) continue;
                    double arp = A[r * n + p];
                    double arq = A[r * n + q];
                    double nrp = cs * arp - sn * arq;
                    double nrq = sn * arp + cs * arq;
                    A[r * n + p] = A[p * n + r] = nrp;
                    A[r * n + q] = A[q * n + r] = nrq;
                }
                for (int r = 0; r < n; ++r) {
                    double vrp = V[r * n + p];
                    double vrq = V[r * n + q];
                    V[r * n + p] = cs * vrp - sn * vrq;
                    V[r * n + q] = sn * vrp + cs * vrq;
                }
            }
        }
    }
    for (int i = 0; i < n; ++i) W[i] = A[i * n + i];
    /* Sort ascending */
    for (int i = 0; i < n - 1; ++i) {
        int m = i;
        for (int j = i + 1; j < n; ++j) if (W[j] < W[m]) m = j;
        if (m != i) {
            double tw = W[i]; W[i] = W[m]; W[m] = tw;
            for (int r = 0; r < n; ++r) {
                double tv = V[r * n + i]; V[r * n + i] = V[r * n + m]; V[r * n + m] = tv;
            }
        }
    }
}

/* Mixed-precision TensorCore-accelerated FP64 symmetric eigensolver:
 *   1. Executes LIVE `tc_eigh_f32` via libtensorcore.0.2.0.dylib
 *   2. Measures TensorCore eigensolve residual ||H V_tc - V_tc diag(W_tc)||_F / ||H||_F
 *   3. Orthonormalizes V_tc in FP64 -> Q, forms nearly-diagonal T = Q^T H Q,
 *      and polishes with 1-2 sweeps of FP64 Jacobi to < 1e-13 accuracy! */
static int tc_mixed_precision_eigh(
    tc_context* tc_ctx,
    tc_buffer* buf_H, tc_buffer* buf_W, tc_buffer* buf_V,
    int n,
    const double* H_f64,
    double* W_f64,
    double* V_f64,
    double* out_tc_residual
) {
    void *pH = NULL, *pW = NULL, *pV = NULL;
    if (tc_buffer_map(buf_H, &pH) != TC_OK ||
        tc_buffer_map(buf_W, &pW) != TC_OK ||
        tc_buffer_map(buf_V, &pV) != TC_OK) {
        return -1;
    }
    float* h32 = (float*)pH;
    for (int i = 0; i < n * n; ++i) h32[i] = (float)H_f64[i];

    tc_status_t st = tc_eigh_f32(tc_ctx, buf_H, buf_W, buf_V, n);
    if (st != TC_OK) return -1;

    const float* w32 = (const float*)pW;
    const float* v32 = (const float*)pV;

    /* Measure TensorCore eigensolve relative residual */
    double res_sq = 0.0, h_sq = 0.0;
    for (int i = 0; i < n; ++i) {
        for (int j = 0; j < n; ++j) h_sq += H_f64[i * n + j] * H_f64[i * n + j];
    }
    /* Compute Q (modified Gram-Schmidt orthonormalized V_tc) and verify residual */
    double* Q = (double*)malloc((size_t)n * (size_t)n * sizeof(double));
    double* HQ = (double*)malloc((size_t)n * (size_t)n * sizeof(double));
    double* T = (double*)malloc((size_t)n * (size_t)n * sizeof(double));
    double* U = (double*)malloc((size_t)n * (size_t)n * sizeof(double));
    if (!Q || !HQ || !T || !U) {
        free(Q); free(HQ); free(T); free(U);
        return -1;
    }
    for (int i = 0; i < n * n; ++i) Q[i] = (double)v32[i];

    for (int col = 0; col < n; ++col) {
        double eig = (double)w32[col];
        for (int row = 0; row < n; ++row) {
            double s = 0.0;
            for (int k = 0; k < n; ++k) s += H_f64[row * n + k] * Q[k * n + col];
            double d = s - eig * Q[row * n + col];
            res_sq += d * d;
        }
    }
    if (out_tc_residual) *out_tc_residual = sqrt(res_sq / fmax(h_sq, 1e-30));

    /* Modified Gram-Schmidt in FP64 */
    for (int j = 0; j < n; ++j) {
        for (int k = 0; k < j; ++k) {
            double dot = 0.0;
            for (int r = 0; r < n; ++r) dot += Q[r * n + k] * Q[r * n + j];
            for (int r = 0; r < n; ++r) Q[r * n + j] -= dot * Q[r * n + k];
        }
        double norm = 0.0;
        for (int r = 0; r < n; ++r) norm += Q[r * n + j] * Q[r * n + j];
        double inv = 1.0 / sqrt(fmax(norm, 1e-30));
        for (int r = 0; r < n; ++r) Q[r * n + j] *= inv;
    }

    /* HQ = H * Q, T = Q^T * HQ (already ~1e-6 diagonal from TensorCore!) */
    for (int i = 0; i < n; ++i) {
        for (int j = 0; j < n; ++j) {
            double s = 0.0;
            for (int k = 0; k < n; ++k) s += H_f64[i * n + k] * Q[k * n + j];
            HQ[i * n + j] = s;
        }
    }
    for (int i = 0; i < n; ++i) {
        for (int j = i; j < n; ++j) {
            double s = 0.0;
            for (int k = 0; k < n; ++k) s += Q[k * n + i] * HQ[k * n + j];
            T[i * n + j] = T[j * n + i] = s;
        }
    }
    jacobi_eigh_f64(n, T, W_f64, U);
    for (int i = 0; i < n; ++i) {
        for (int j = 0; j < n; ++j) {
            double s = 0.0;
            for (int k = 0; k < n; ++k) s += Q[i * n + k] * U[k * n + j];
            V_f64[i * n + j] = s;
        }
    }

    free(Q); free(HQ); free(T); free(U);
    return 0;
}

static double compute_ewald_energy(
    const double A[3][3], const double B[3][3], double omega,
    int n_atoms, const double (*tau_cart)[3], double Zv
) {
    double eta = 2.0 / cbrt(omega);
    double e_real = 0.0;
    for (int ia = 0; ia < n_atoms; ++ia) {
        for (int ib = 0; ib < n_atoms; ++ib) {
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
                        e_real += 0.5 * Zv * Zv * erfc(eta * dist) / dist;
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
                    sr += cos(ph);
                    si -= sin(ph);
                }
                e_recip += (2.0 * M_PI / omega) * (Zv * Zv) * (sr * sr + si * si)
                           * exp(-g2 / (4.0 * eta * eta)) / g2;
            }
        }
    }
    double e_self = -(eta / sqrt(M_PI)) * (double)n_atoms * Zv * Zv;
    double q_tot = (double)n_atoms * Zv;
    double e_bg = -M_PI * q_tot * q_tot / (2.0 * omega * eta * eta);
    return e_real + e_recip + e_self + e_bg;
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
    if (cfg->crystal != PW_CRYSTAL_DIAMOND_SI && cfg->crystal != PW_CRYSTAL_FCC_CU) return -1;
    if (!(cfg->a_bohr > 0.0) || !(cfg->ecut_ha > 0.0) || cfg->fft_n < 0 || cfg->max_scf_iters <= 0) return -1;
    memset(out, 0, sizeof(*out));

    double a = cfg->a_bohr;
    double A[3][3], B[3][3];
    fcc_lattice_vectors(a, A, B);
    double omega = 0.25 * a * a * a;

    int n_atoms = (cfg->crystal == PW_CRYSTAL_DIAMOND_SI) ? 2 : 1;
    double Zv = (cfg->crystal == PW_CRYSTAL_DIAMOND_SI) ? 4.0 : 11.0;
    double rc = (cfg->crystal == PW_CRYSTAL_DIAMOND_SI) ? 1.07 : 1.15;
    double alpha_core = (cfg->crystal == PW_CRYSTAL_DIAMOND_SI) ? 0.0 : 0.04;
    double n_elec = (double)n_atoms * Zv;

    /* Inversion-symmetric crystal basis coordinates */
    double tau_frac[2][3];
    double tau_cart[2][3];
    if (cfg->crystal == PW_CRYSTAL_DIAMOND_SI) {
        tau_frac[0][0] = -0.125; tau_frac[0][1] = -0.125; tau_frac[0][2] = -0.125;
        tau_frac[1][0] =  0.125; tau_frac[1][1] =  0.125; tau_frac[1][2] =  0.125;
    } else {
        tau_frac[0][0] = 0.0; tau_frac[0][1] = 0.0; tau_frac[0][2] = 0.0;
        tau_frac[1][0] = 0.0; tau_frac[1][1] = 0.0; tau_frac[1][2] = 0.0;
    }
    for (int ia = 0; ia < n_atoms; ++ia) {
        for (int c = 0; c < 3; ++c) {
            tau_cart[ia][c] = tau_frac[ia][0] * A[0][c] + tau_frac[ia][1] * A[1][c] + tau_frac[ia][2] * A[2][c];
        }
    }

    /* 1. Build Irreducible Brillouin Zone via live libirrep IRREP_PG_OH */
    IbzMeshResult ibz;
    if (ibz_reduce_fcc_oh(cfg->nk_grid, a, cfg->shift_mp, &ibz) != 0) return -1;
    out->total_kpts = ibz.total_kpts;
    out->ibz_kpts = ibz.ibz_count;
    out->pg_order = ibz.pg_order;
    out->ibz_weight_sum = ibz.weight_sum;

    /* Discover exact space-group translations t_g (fractional) for all 48 O_h ops */
    double sym_frac_t[48][3];
    int sym_mat_m[48][9]; /* Integer Miller transform M_g acting on (m0,m1,m2) for S_g^T G */
    int verified_ops = 0;
    for (int g = 0; g < 48; ++g) {
        const double* S = ibz.sym_ops[g];
        /* Compute integer matrix mapping Miller indices m -> m' where G' = S^T G */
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
        /* Find fractional translation t_g such that {S_g tau_a + t_g} == {tau_b} mod Z^3 */
        int found = 0;
        for (int cand = 0; cand < n_atoms && !found; ++cand) {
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

    /* 2. Build O_h-closed plane-wave sphere 0.5 * |G|^2 <= ecut_ha dynamically (no 512 truncation) */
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

    /* Fail closed if plane-wave basis cannot represent all occupied bands + conduction band */
    int min_req_bands = (int)ceil(0.5 * n_elec);
    if (npw <= min_req_bands) {
        free(gvecs);
        ibz_mesh_free(&ibz);
        return -1;
    }

    /* Enforce strict power-of-two FFT dimension >= max(16, cfg->fft_n, 2 * max_abs_m + 2) */
    int req_fft_n = cfg->fft_n >= 16 ? cfg->fft_n : 16;
    if (req_fft_n < 2 * max_abs_m + 2) req_fft_n = 2 * max_abs_m + 2;
    int fft_n = 16;
    while (fft_n < req_fft_n) {
        if (fft_n > (1 << 10)) {
            free(gvecs);
            ibz_mesh_free(&ibz);
            return -1;
        }
        fft_n <<= 1;
    }
    int ngrid = fft_n * fft_n * fft_n;

    /* Verify centrosymmetry (Im(S(G)) == 0) fail-closed before real-symmetric SCF,
     * and verify space-group invariance of crystal structure factor S(G) across all 48 O_h ops */
    double max_im_sf = 0.0;
    double max_sf_err = 0.0;
    for (int p = 0; p < npw; ++p) {
        int m0 = gvecs[p].m[0], m1 = gvecs[p].m[1], m2 = gvecs[p].m[2];
        double sf_orig = 0.0;
        double sf_im = 0.0;
        for (int ia = 0; ia < n_atoms; ++ia) {
            double ph = 2.0 * M_PI * (m0 * tau_frac[ia][0] + m1 * tau_frac[ia][1] + m2 * tau_frac[ia][2]);
            sf_orig += cos(ph);
            sf_im -= sin(ph);
        }
        if (fabs(sf_im) > max_im_sf) max_im_sf = fabs(sf_im);
        double sf_sym = 0.0;
        for (int g = 0; g < 48; ++g) {
            const int* M = sym_mat_m[g];
            int rm0 = M[0] * m0 + M[1] * m1 + M[2] * m2;
            int rm1 = M[3] * m0 + M[4] * m1 + M[5] * m2;
            int rm2 = M[6] * m0 + M[7] * m1 + M[8] * m2;
            double sr = 0.0;
            for (int ia = 0; ia < n_atoms; ++ia) {
                double ph = 2.0 * M_PI * (rm0 * tau_frac[ia][0] + rm1 * tau_frac[ia][1] + rm2 * tau_frac[ia][2]);
                sr += cos(ph);
            }
            double tph = 2.0 * M_PI * (m0 * sym_frac_t[g][0] + m1 * sym_frac_t[g][1] + m2 * sym_frac_t[g][2]);
            sf_sym += cos(tph) * sr;
        }
        sf_sym /= 48.0;
        double err = fabs(sf_sym - sf_orig);
        if (err > max_sf_err) max_sf_err = err;
    }
    out->struct_factor_sym_err = max_sf_err;
    if (max_im_sf >= 1e-10) {
        free(gvecs);
        ibz_mesh_free(&ibz);
        return -1;
    }

    /* 3. Initialize live TensorCore context & eigensolver buffers */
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

    tc_buffer *buf_H = NULL, *buf_W = NULL, *buf_V = NULL;
    size_t mat_bytes = (size_t)npw * (size_t)npw * sizeof(float);
    size_t vec_bytes = (size_t)npw * sizeof(float);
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

    /* Allocate G-space / real-space arrays */
    double* v_ion_g = (double*)calloc((size_t)ngrid, sizeof(double));
    double* g2_grid = (double*)calloc((size_t)ngrid, sizeof(double));
    double* n_in_g  = (double*)calloc((size_t)ngrid, sizeof(double));
    double* n_out_g = (double*)calloc((size_t)ngrid, sizeof(double));
    double* v_eff_g = (double*)calloc((size_t)ngrid, sizeof(double));
    double* v_h_g   = (double*)calloc((size_t)ngrid, sizeof(double));
    double* fft_re  = (double*)calloc((size_t)ngrid, sizeof(double));
    double* fft_im  = (double*)calloc((size_t)ngrid, sizeof(double));
    double* n_raw_r = (double*)calloc((size_t)ngrid, sizeof(double));
    double* vxc_r   = (double*)calloc((size_t)ngrid, sizeof(double));
    double* exc_r   = (double*)calloc((size_t)ngrid, sizeof(double));

    double* H_f64 = (double*)malloc((size_t)npw * (size_t)npw * sizeof(double));
    double* W_all = (double*)malloc((size_t)ibz.ibz_count * (size_t)npw * sizeof(double));
    double* V_all = (double*)malloc((size_t)ibz.ibz_count * (size_t)npw * (size_t)npw * sizeof(double));

    enum { PW_DIIS_MAX = 7 };
    double* diis_n = (double*)calloc((size_t)PW_DIIS_MAX * (size_t)ngrid, sizeof(double));
    double* diis_r = (double*)calloc((size_t)PW_DIIS_MAX * (size_t)ngrid, sizeof(double));

    if (!v_ion_g || !g2_grid || !n_in_g || !n_out_g || !v_eff_g || !v_h_g ||
        !fft_re || !fft_im || !n_raw_r || !vxc_r || !exc_r ||
        !H_f64 || !W_all || !V_all || !diis_n || !diis_r) {
        goto cleanup_fail;
    }

    /* Precompute G^2 and local ionic pseudopotential V_ion(G) * S(G) on FFT grid */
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
                    double v_atom = -(4.0 * M_PI * Zv / (omega * g2)) * cos(gmag * rc)
                                    * exp(-alpha_core * g2);
                    double sf = 0.0;
                    for (int ia = 0; ia < n_atoms; ++ia) {
                        double ph = 2.0 * M_PI * (m0 * tau_frac[ia][0] + m1 * tau_frac[ia][1] + m2 * tau_frac[ia][2]);
                        sf += cos(ph);
                    }
                    v_ion_g[idx] = v_atom * sf;
                } else {
                    /* Non-Coulomb core G=0 offset (2*pi*Zv*rc^2/Omega per atom) cancels in potential shift
                     * and enters total energy cleanly via E_alpha0 = n_elec * v_core0 */
                    v_ion_g[idx] = 0.0;
                }
            }
        }
    }

    /* Uniform initial electron density n(G=0) = N_elec / Omega */
    n_in_g[0] = n_elec / omega;

    int diis_len = 0;
    int diis_head = 0;
    int nbands_eval = (int)ceil(0.5 * n_elec) + 6;
    if (nbands_eval > npw) nbands_eval = npw;

    double e_ewald = compute_ewald_energy(A, B, omega, n_atoms, (const double (*)[3])tau_cart, Zv);
    out->ewald_ha = e_ewald;

    for (int it = 0; it < cfg->max_scf_iters; ++it) {
        /* 1. Compute real-space n(r) = sum_G n(G) exp(i G.r) */
        for (int i = 0; i < ngrid; ++i) {
            fft_re[i] = n_in_g[i];
            fft_im[i] = 0.0;
        }
        if (fft3d_radix2(fft_re, fft_im, fft_n, +1) != 0) goto cleanup_fail;

        /* 2. Evaluate PZ81 LDA V_xc(r) and eps_xc(r) */
        for (int i = 0; i < ngrid; ++i) {
            double nr = fmax(fft_re[i], 1e-18);
            exc_r[i] = dirac_ks_pz81_xc(nr, &vxc_r[i]);
        }

        /* 3. Forward FFT V_xc(r) -> V_xc(G) (normalize by 1/ngrid) */
        for (int i = 0; i < ngrid; ++i) {
            fft_re[i] = vxc_r[i];
            fft_im[i] = 0.0;
        }
        if (fft3d_radix2(fft_re, fft_im, fft_n, -1) != 0) goto cleanup_fail;
        double inv_ng = 1.0 / (double)ngrid;

        for (int i = 0; i < ngrid; ++i) {
            v_h_g[i] = (g2_grid[i] > 1e-12) ? (4.0 * M_PI * n_in_g[i] / g2_grid[i]) : 0.0;
            v_eff_g[i] = v_ion_g[i] + v_h_g[i] + fft_re[i] * inv_ng;
        }

        /* 4. Assemble and diagonalize H(k) for each IBZ k-point via live libtensorcore */
        for (int ik = 0; ik < ibz.ibz_count; ++ik) {
            const double* kc = ibz.kpts[ik].cart;
            for (int p = 0; p < npw; ++p) {
                double kx = kc[0] + gvecs[p].g[0];
                double ky = kc[1] + gvecs[p].g[1];
                double kz = kc[2] + gvecs[p].g[2];
                double kin = 0.5 * (kx * kx + ky * ky + kz * kz);
                H_f64[p * npw + p] = kin + v_eff_g[0];
                for (int q = p + 1; q < npw; ++q) {
                    int dm0 = gvecs[p].m[0] - gvecs[q].m[0];
                    int dm1 = gvecs[p].m[1] - gvecs[q].m[1];
                    int dm2 = gvecs[p].m[2] - gvecs[q].m[2];
                    double vpq = v_eff_g[fft_idx(dm0, dm1, dm2, fft_n)];
                    H_f64[p * npw + q] = vpq;
                    H_f64[q * npw + p] = vpq;
                }
            }
            double tc_res = 0.0;
            if (tc_mixed_precision_eigh(
                    tc_ctx, buf_H, buf_W, buf_V, npw, H_f64,
                    &W_all[ik * npw], &V_all[ik * npw * npw], &tc_res) != 0) {
                goto cleanup_fail;
            }
            out->tc_eigh_calls++;
            if (tc_res > out->tc_max_eig_residual) out->tc_max_eig_residual = tc_res;
        }

        /* 5. Determine Fermi level mu_F by bisection so sum_{k,n} 2 * w_k * f_FD = N_elec */
        double e_min = 1e9, e_max = -1e9;
        for (int ik = 0; ik < ibz.ibz_count; ++ik) {
            if (W_all[ik * npw] < e_min) e_min = W_all[ik * npw];
            if (W_all[ik * npw + nbands_eval - 1] > e_max) e_max = W_all[ik * npw + nbands_eval - 1];
        }
        double mu_lo = e_min - 1.0, mu_hi = e_max + 1.0;
        double smear = fmax(cfg->smear_ha, 1e-4);
        double mu = 0.5 * (mu_lo + mu_hi);
        for (int b = 0; b < 80; ++b) {
            mu = 0.5 * (mu_lo + mu_hi);
            double ne = 0.0;
            for (int ik = 0; ik < ibz.ibz_count; ++ik) {
                double wk = ibz.kpts[ik].weight;
                for (int band = 0; band < nbands_eval; ++band) {
                    double x = (W_all[ik * npw + band] - mu) / smear;
                    double occ = (x > 40.0) ? 0.0 : ((x < -40.0) ? 1.0 : 1.0 / (1.0 + exp(x)));
                    ne += 2.0 * wk * occ;
                }
            }
            if (ne < n_elec) mu_lo = mu;
            else mu_hi = mu;
        }
        out->fermi_ha = mu;

        /* 6. Accumulate real-space electron density & kinetic energy over IBZ k-points */
        memset(n_raw_r, 0, (size_t)ngrid * sizeof(double));
        double e_kin = 0.0;
        double e_band = 0.0;
        double ne_chk = 0.0;
        for (int ik = 0; ik < ibz.ibz_count; ++ik) {
            double wk = ibz.kpts[ik].weight;
            const double* kc = ibz.kpts[ik].cart;
            const double* Vk = &V_all[ik * npw * npw];
            for (int band = 0; band < nbands_eval; ++band) {
                double eig = W_all[ik * npw + band];
                double x = (eig - mu) / smear;
                double occ = (x > 40.0) ? 0.0 : ((x < -40.0) ? 1.0 : 1.0 / (1.0 + exp(x)));
                if (occ < 1e-14) continue;
                double w_occ = 2.0 * wk * occ;
                ne_chk += w_occ;
                e_band += w_occ * eig;

                memset(fft_re, 0, (size_t)ngrid * sizeof(double));
                memset(fft_im, 0, (size_t)ngrid * sizeof(double));
                for (int p = 0; p < npw; ++p) {
                    double c_pb = Vk[p * npw + band];
                    double kx = kc[0] + gvecs[p].g[0];
                    double ky = kc[1] + gvecs[p].g[1];
                    double kz = kc[2] + gvecs[p].g[2];
                    e_kin += w_occ * 0.5 * (kx * kx + ky * ky + kz * kz) * (c_pb * c_pb);
                    int gidx = fft_idx(gvecs[p].m[0], gvecs[p].m[1], gvecs[p].m[2], fft_n);
                    fft_re[gidx] = c_pb;
                }
                if (fft3d_radix2(fft_re, fft_im, fft_n, +1) != 0) goto cleanup_fail;
                double scale = w_occ / omega;
                for (int i = 0; i < ngrid; ++i) {
                    n_raw_r[i] += scale * (fft_re[i] * fft_re[i] + fft_im[i] * fft_im[i]);
                }
            }
        }
        out->total_electrons_check = ne_chk;

        /* 7. Forward FFT raw density -> G-space, then symmetrize over all 48 libirrep O_h ops */
        for (int i = 0; i < ngrid; ++i) {
            fft_re[i] = n_raw_r[i];
            fft_im[i] = 0.0;
        }
        if (fft3d_radix2(fft_re, fft_im, fft_n, -1) != 0) goto cleanup_fail;

        for (int i0 = 0; i0 < fft_n; ++i0) {
            int m0 = (i0 < fft_n / 2) ? i0 : (i0 - fft_n);
            for (int i1 = 0; i1 < fft_n; ++i1) {
                int m1 = (i1 < fft_n / 2) ? i1 : (i1 - fft_n);
                for (int i2 = 0; i2 < fft_n; ++i2) {
                    int m2 = (i2 < fft_n / 2) ? i2 : (i2 - fft_n);
                    int idx = (i0 * fft_n + i1) * fft_n + i2;
                    /* Only symmetrize frequencies inside the 2*Gmax sphere (avoid Nyquist edge) */
                    if (abs(m0) >= fft_n / 2 || abs(m1) >= fft_n / 2 || abs(m2) >= fft_n / 2) {
                        n_out_g[idx] = 0.0;
                        continue;
                    }
                    double acc = 0.0;
                    for (int g = 0; g < 48; ++g) {
                        const int* M = sym_mat_m[g];
                        int rm0 = M[0] * m0 + M[1] * m1 + M[2] * m2;
                        int rm1 = M[3] * m0 + M[4] * m1 + M[5] * m2;
                        int rm2 = M[6] * m0 + M[7] * m1 + M[8] * m2;
                        if (abs(rm0) >= fft_n / 2 || abs(rm1) >= fft_n / 2 || abs(rm2) >= fft_n / 2) continue;
                        int ridx = fft_idx(rm0, rm1, rm2, fft_n);
                        double tph = 2.0 * M_PI * (m0 * sym_frac_t[g][0] + m1 * sym_frac_t[g][1] + m2 * sym_frac_t[g][2]);
                        double ct = cos(tph), st_ph = -sin(tph);
                        acc += ct * fft_re[ridx] - st_ph * fft_im[ridx];
                    }
                    n_out_g[idx] = (acc / 48.0) * inv_ng;
                }
            }
        }
        /* Enforce exact total charge n(G=0) = N_elec / Omega */
        n_out_g[0] = n_elec / omega;

        /* 8. Compute L2 density residual ||n_out - n_in||_2 */
        double res_sq = 0.0;
        for (int i = 0; i < ngrid; ++i) {
            double d = n_out_g[i] - n_in_g[i];
            res_sq += d * d;
        }
        double dens_res = sqrt(res_sq * omega);
        out->scf_iters = it + 1;
        out->final_density_residual = dens_res;

        /* Compute Kohn-Sham energy components from current converged density */
        double e_loc = 0.0, e_hart = 0.0;
        for (int i = 1; i < ngrid; ++i) {
            e_loc += omega * v_ion_g[i] * n_out_g[i];
            if (g2_grid[i] > 1e-12) {
                e_hart += 0.5 * omega * (4.0 * M_PI / g2_grid[i]) * (n_out_g[i] * n_out_g[i]);
            }
        }
        /* Core G=0 Ashcroft non-Coulomb energy contribution: n_elec * n_atoms * 2*pi*Zv*rc^2 / Omega */
        double e_core0 = n_elec * (double)n_atoms * (2.0 * M_PI * Zv * rc * rc / omega);
        e_loc += e_core0;

        /* XC energy on real-space grid */
        for (int i = 0; i < ngrid; ++i) {
            fft_re[i] = n_out_g[i];
            fft_im[i] = 0.0;
        }
        if (fft3d_radix2(fft_re, fft_im, fft_n, +1) != 0) goto cleanup_fail;
        double e_xc = 0.0;
        for (int i = 0; i < ngrid; ++i) {
            double nr = fmax(fft_re[i], 1e-18);
            double dummy_v = 0.0;
            e_xc += nr * dirac_ks_pz81_xc(nr, &dummy_v);
        }
        e_xc *= (omega * inv_ng);

        out->kinetic_ha = e_kin;
        out->local_ion_ha = e_loc;
        out->hartree_ha = e_hart;
        out->xc_ha = e_xc;
        out->total_energy_ha = e_kin + e_loc + e_hart + e_xc + e_ewald;
        (void)e_band;

        /* Semiconductor VBM / CBM / band gap for insulating Si */
        if (cfg->crystal == PW_CRYSTAL_DIAMOND_SI) {
            int n_val = (int)llround(0.5 * n_elec);
            double vbm = -1e9, cbm = 1e9;
            for (int ik = 0; ik < ibz.ibz_count; ++ik) {
                if (W_all[ik * npw + n_val - 1] > vbm) vbm = W_all[ik * npw + n_val - 1];
                if (W_all[ik * npw + n_val] < cbm) cbm = W_all[ik * npw + n_val];
            }
            out->vbm_ha = vbm;
            out->cbm_ha = cbm;
            out->band_gap_ha = cbm - vbm;
        }

        if (dens_res < cfg->density_tol) {
            out->converged = 1;
            break;
        }

        /* 9. Kerker-preconditioned Anderson / Pulay DIIS density mixing */
        double* slot_n = &diis_n[diis_head * ngrid];
        double* slot_r = &diis_r[diis_head * ngrid];
        for (int i = 0; i < ngrid; ++i) {
            slot_n[i] = n_in_g[i];
            slot_r[i] = n_out_g[i] - n_in_g[i];
        }
        diis_head = (diis_head + 1) % PW_DIIS_MAX;
        if (diis_len < PW_DIIS_MAX) diis_len++;

        const double alpha_mix = 0.55;
        const double q0_sq = 0.64; /* Kerker screening wavevector^2 */
        if (diis_len >= 2) {
            int m = diis_len;
            int dim = m + 1;
            double Bmat[(PW_DIIS_MAX + 1) * (PW_DIIS_MAX + 1)];
            double rhs[PW_DIIS_MAX + 1];
            double sol[PW_DIIS_MAX + 1];
            memset(Bmat, 0, sizeof(Bmat));
            memset(rhs, 0, sizeof(rhs));
            for (int a_i = 0; a_i < m; ++a_i) {
                for (int b_i = 0; b_i < m; ++b_i) {
                    double dot = 0.0;
                    const double* ra = &diis_r[a_i * ngrid];
                    const double* rb = &diis_r[b_i * ngrid];
                    for (int i = 1; i < ngrid; ++i) {
                        double wk_g = (g2_grid[i] + q0_sq) / fmax(g2_grid[i], 1e-4);
                        dot += wk_g * ra[i] * rb[i];
                    }
                    Bmat[a_i * dim + b_i] = dot;
                }
                Bmat[a_i * dim + a_i] *= (1.0 + 1e-10);
                Bmat[a_i * dim + m] = -1.0;
                Bmat[m * dim + a_i] = -1.0;
            }
            rhs[m] = -1.0;
            if (solve_small_linear(dim, Bmat, rhs, sol) == 0) {
                n_in_g[0] = n_elec / omega;
                for (int i = 1; i < ngrid; ++i) {
                    double kerker = alpha_mix * g2_grid[i] / (g2_grid[i] + q0_sq);
                    double acc = 0.0;
                    for (int a_i = 0; a_i < m; ++a_i) {
                        acc += sol[a_i] * (diis_n[a_i * ngrid + i] + kerker * diis_r[a_i * ngrid + i]);
                    }
                    n_in_g[i] = acc;
                }
            } else {
                for (int i = 1; i < ngrid; ++i) {
                    double kerker = alpha_mix * g2_grid[i] / (g2_grid[i] + q0_sq);
                    n_in_g[i] += kerker * (n_out_g[i] - n_in_g[i]);
                }
            }
        } else {
            for (int i = 1; i < ngrid; ++i) {
                double kerker = alpha_mix * g2_grid[i] / (g2_grid[i] + q0_sq);
                n_in_g[i] += kerker * (n_out_g[i] - n_in_g[i]);
            }
        }
    }

    int ret = out->converged ? 0 : -2;
    free(gvecs);
    free(v_ion_g); free(g2_grid); free(n_in_g); free(n_out_g); free(v_eff_g); free(v_h_g);
    free(fft_re); free(fft_im); free(n_raw_r); free(vxc_r); free(exc_r);
    free(H_f64); free(W_all); free(V_all); free(diis_n); free(diis_r);
    tc_buffer_free(tc_ctx, buf_H);
    tc_buffer_free(tc_ctx, buf_W);
    tc_buffer_free(tc_ctx, buf_V);
    tc_shutdown(tc_ctx);
    ibz_mesh_free(&ibz);
    return ret;

cleanup_fail:
    free(gvecs);
    free(v_ion_g); free(g2_grid); free(n_in_g); free(n_out_g); free(v_eff_g); free(v_h_g);
    free(fft_re); free(fft_im); free(n_raw_r); free(vxc_r); free(exc_r);
    free(H_f64); free(W_all); free(V_all); free(diis_n); free(diis_r);
    tc_buffer_free(tc_ctx, buf_H);
    tc_buffer_free(tc_ctx, buf_W);
    tc_buffer_free(tc_ctx, buf_V);
    tc_shutdown(tc_ctx);
    ibz_mesh_free(&ibz);
    return -1;
}

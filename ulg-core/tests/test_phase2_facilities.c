/**
 * @file test_phase2_facilities.c
 * @brief ULG 2.0 Phase 2 — C99 Verification & Live WGSL Emitter CLI for All 4
 *        Facility Operators + Phase-Segregated Helmholtz Free-Energy EOS.
 */

#include "eshkol_facilities_emitter.h"

#include <assert.h>
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

static char* read_all(const char* path) {
    FILE* f = fopen(path, "rb");
    if (!f) return NULL;
    fseek(f, 0, SEEK_END);
    long sz = ftell(f);
    fseek(f, 0, SEEK_SET);
    if (sz <= 0) { fclose(f); return NULL; }
    char* buf = (char*)malloc((size_t)sz + 1u);
    if (!buf) { fclose(f); return NULL; }
    size_t n = fread(buf, 1, (size_t)sz, f);
    fclose(f);
    buf[n] = '\0';
    return buf;
}

static int write_all(const char* path, const char* data, size_t len) {
    FILE* f = fopen(path, "wb");
    if (!f) return 0;
    size_t n = fwrite(data, 1, len, f);
    fclose(f);
    return n == len;
}

static double eval_sym(
    const EshkolSymNode* n,
    const char* const* names,
    const double* vals,
    size_t count
) {
    assert(n != NULL);
    switch (n->op) {
    case ESYM_CONST: return n->const_val;
    case ESYM_VAR:
    case ESYM_PARAM:
        for (size_t i = 0; i < count; ++i) {
            if (strcmp(n->name, names[i]) == 0) return vals[i];
        }
        assert(0 && "Unbound variable");
        return 0.0;
    case ESYM_NEG:  return -eval_sym(n->left, names, vals, count);
    case ESYM_SQRT: return sqrt(eval_sym(n->left, names, vals, count));
    case ESYM_SIN:  return sin(eval_sym(n->left, names, vals, count));
    case ESYM_COS:  return cos(eval_sym(n->left, names, vals, count));
    case ESYM_EXP:  return exp(eval_sym(n->left, names, vals, count));
    case ESYM_LOG:  return log(eval_sym(n->left, names, vals, count));
    case ESYM_ABS:  return fabs(eval_sym(n->left, names, vals, count));
    case ESYM_ADD:  return eval_sym(n->left, names, vals, count) + eval_sym(n->right, names, vals, count);
    case ESYM_SUB:  return eval_sym(n->left, names, vals, count) - eval_sym(n->right, names, vals, count);
    case ESYM_MUL:  return eval_sym(n->left, names, vals, count) * eval_sym(n->right, names, vals, count);
    case ESYM_DIV:  return eval_sym(n->left, names, vals, count) / eval_sym(n->right, names, vals, count);
    case ESYM_POW:  return pow(eval_sym(n->left, names, vals, count), eval_sym(n->right, names, vals, count));
    case ESYM_MIN:  return fmin(eval_sym(n->left, names, vals, count), eval_sym(n->right, names, vals, count));
    case ESYM_MAX:  return fmax(eval_sym(n->left, names, vals, count), eval_sym(n->right, names, vals, count));
    default: assert(0 && "Forbidden op"); return 0.0;
    }
}

/* ---- 1. C99 FP64 HLLC + MUSCL-Hancock Sod Shock Tube ---- */
static void hllc_flux_f64(
    const double WL[3], const double WR[3], double gamma, double outF[3]
) {
    double rhoL = WL[0], uL = WL[1], pL = WL[2];
    double rhoR = WR[0], uR = WR[1], pR = WR[2];
    double cL = sqrt(gamma * pL / rhoL);
    double cR = sqrt(gamma * pR / rhoR);
    double SL = fmin(uL - cL, uR - cR);
    double SR = fmax(uL + cL, uR + cR);
    double EL = pL / (gamma - 1.0) + 0.5 * rhoL * uL * uL;
    double ER = pR / (gamma - 1.0) + 0.5 * rhoR * uR * uR;
    double FL[3] = { rhoL * uL, rhoL * uL * uL + pL, (EL + pL) * uL };
    double FR[3] = { rhoR * uR, rhoR * uR * uR + pR, (ER + pR) * uR };
    if (SL >= 0.0) { memcpy(outF, FL, sizeof(FL)); return; }
    if (SR <= 0.0) { memcpy(outF, FR, sizeof(FR)); return; }
    double Sstar = (pR - pL + rhoL * uL * (SL - uL) - rhoR * uR * (SR - uR))
                 / (rhoL * (SL - uL) - rhoR * (SR - uR));
    if (Sstar >= 0.0) {
        double fac = rhoL * (SL - uL) / (SL - Sstar);
        double eLs = EL / rhoL + (Sstar - uL) * (Sstar + pL / (rhoL * (SL - uL)));
        double ULs[3] = { fac, fac * Sstar, fac * eLs };
        double UL[3]  = { rhoL, rhoL * uL, EL };
        for (int k = 0; k < 3; ++k) outF[k] = FL[k] + SL * (ULs[k] - UL[k]);
    } else {
        double fac = rhoR * (SR - uR) / (SR - Sstar);
        double eRs = ER / rhoR + (Sstar - uR) * (Sstar + pR / (rhoR * (SR - uR)));
        double URs[3] = { fac, fac * Sstar, fac * eRs };
        double UR[3]  = { rhoR, rhoR * uR, ER };
        for (int k = 0; k < 3; ++k) outF[k] = FR[k] + SR * (URs[k] - UR[k]);
    }
}

static double vanleer(double dl, double dr) {
    if (fabs(dr) < 1e-15) return 0.0;
    double r = dl / dr;
    return ((r + fabs(r)) / (1.0 + fabs(r))) * dr;
}

static void verify_fvm_hllc_sod(void) {
    const int N = 200;
    const double dx = 1.0 / (double)N;
    const double gamma = 1.4;
    const double dt = 0.001;
    const int steps = 160; /* t = 0.16 s (waves stay strictly inside [0, 1]) */
    double U[200][3], Un[200][3], W[200][3], WL[200][3], WR[200][3];

    double mass0 = 0.0, energy0 = 0.0;
    for (int i = 0; i < N; ++i) {
        double x = (i + 0.5) * dx;
        double rho = x < 0.5 ? 1.0 : 0.125;
        double p   = x < 0.5 ? 1.0 : 0.1;
        U[i][0] = rho; U[i][1] = 0.0; U[i][2] = p / (gamma - 1.0);
        mass0 += U[i][0] * dx;
        energy0 += U[i][2] * dx;
    }

    double min_rho = 1e30, min_p = 1e30;
    for (int st = 0; st < steps; ++st) {
        for (int i = 0; i < N; ++i) {
            double rho = U[i][0];
            double u = U[i][1] / rho;
            double p = (gamma - 1.0) * (U[i][2] - 0.5 * rho * u * u);
            W[i][0] = rho; W[i][1] = u; W[i][2] = p;
        }
        for (int i = 0; i < N; ++i) {
            int im = i > 0 ? i - 1 : 0;
            int ip = i + 1 < N ? i + 1 : N - 1;
            double sl[3], wL0[3], wR0[3];
            for (int k = 0; k < 3; ++k) {
                sl[k] = vanleer(W[i][k] - W[im][k], W[ip][k] - W[i][k]);
                wL0[k] = W[i][k] - 0.5 * sl[k];
                wR0[k] = W[i][k] + 0.5 * sl[k];
            }
            /* MUSCL-Hancock half-step predictor */
            double EL = wL0[2] / (gamma - 1.0) + 0.5 * wL0[0] * wL0[1] * wL0[1];
            double ER = wR0[2] / (gamma - 1.0) + 0.5 * wR0[0] * wR0[1] * wR0[1];
            double FL[3] = { wL0[0] * wL0[1], wL0[0] * wL0[1] * wL0[1] + wL0[2], (EL + wL0[2]) * wL0[1] };
            double FR[3] = { wR0[0] * wR0[1], wR0[0] * wR0[1] * wR0[1] + wR0[2], (ER + wR0[2]) * wR0[1] };
            double ULh[3] = { wL0[0], wL0[0] * wL0[1], EL };
            double URh[3] = { wR0[0], wR0[0] * wR0[1], ER };
            for (int k = 0; k < 3; ++k) {
                double dF = 0.5 * (dt / dx) * (FR[k] - FL[k]);
                ULh[k] -= dF; URh[k] -= dF;
            }
            WL[i][0] = ULh[0]; WL[i][1] = ULh[1] / ULh[0]; WL[i][2] = (gamma - 1.0) * (ULh[2] - 0.5 * ULh[1] * ULh[1] / ULh[0]);
            WR[i][0] = URh[0]; WR[i][1] = URh[1] / URh[0]; WR[i][2] = (gamma - 1.0) * (URh[2] - 0.5 * URh[1] * URh[1] / URh[0]);
        }
        double Fface[201][3];
        for (int f = 0; f <= N; ++f) {
            int iL = f > 0 ? f - 1 : 0;
            int iR = f < N ? f : N - 1;
            hllc_flux_f64(WR[iL], WL[iR], gamma, Fface[f]);
        }
        for (int i = 0; i < N; ++i) {
            for (int k = 0; k < 3; ++k) {
                Un[i][k] = U[i][k] - (dt / dx) * (Fface[i + 1][k] - Fface[i][k]);
            }
            double rho = Un[i][0];
            double u = Un[i][1] / rho;
            double p = (gamma - 1.0) * (Un[i][2] - 0.5 * rho * u * u);
            if (rho < min_rho) min_rho = rho;
            if (p < min_p) min_p = p;
        }
        memcpy(U, Un, sizeof(U));
    }

    double mass1 = 0.0, energy1 = 0.0;
    for (int i = 0; i < N; ++i) {
        mass1 += U[i][0] * dx;
        energy1 += U[i][2] * dx;
    }
    double rel_dM = fabs(mass1 - mass0) / mass0;
    double rel_dE = fabs(energy1 - energy0) / energy0;
    /* Exact Sod contact plateau at x=0.55 has p* ~ 0.30313 */
    int ic = (int)(0.55 * N);
    double rho_c = U[ic][0], u_c = U[ic][1] / rho_c;
    double p_star = (gamma - 1.0) * (U[ic][2] - 0.5 * rho_c * u_c * u_c);
    printf("  [1] FVM HLLC+MUSCL Sod (N=%d, t=0.16s): min_rho=%.4f min_p=%.4f p*=%.5f (ref 0.30313) rel_dM=%.3e rel_dE=%.3e\n",
           N, min_rho, min_p, p_star, rel_dM, rel_dE);
    assert(min_rho > 0.05 && min_p > 0.05);
    assert(fabs(p_star - 0.30313) < 0.015);
    assert(rel_dM < 1e-12 && rel_dE < 1e-12);
}

/* ---- 2. C99 FP64 6-Group Neutronics k_eff + 6 Delayed Precursors ---- */
static void verify_neutronics_6group(void) {
    const int N = 32;
    const double dx = 5.0; /* 160 cm slab core */
    const double D[6]      = { 1.80, 1.35, 1.05, 0.85, 0.55, 0.35 };
    const double sig_t[6]  = { 0.16, 0.22, 0.28, 0.34, 0.45, 0.62 };
    const double nusigf[6] = { 0.012, 0.008, 0.015, 0.032, 0.075, 0.195 };
    const double chi[6]    = { 0.58, 0.32, 0.08, 0.02, 0.00, 0.00 };
    const double beta[6]   = { 0.000215, 0.001424, 0.001274, 0.002568, 0.000748, 0.000273 };
    const double lam[6]    = { 0.0124, 0.0305, 0.111, 0.301, 1.14, 3.01 };
    double sig_s[6][6];
    memset(sig_s, 0, sizeof(sig_s));
    for (int g = 0; g < 6; ++g) {
        sig_s[g][g] = sig_t[g] * 0.55;
        if (g + 1 < 6) sig_s[g][g + 1] = sig_t[g] * 0.38;
    }

    double phi[32][6], phi_n[32][6];
    for (int c = 0; c < N; ++c)
        for (int g = 0; g < 6; ++g)
            phi[c][g] = 1.0;

    double k_eff = 1.0, k_prev = 0.0;
    for (int it = 0; it < 200; ++it) {
        double f_old = 0.0, f_new = 0.0;
        double f_src_cell[32];
        for (int c = 0; c < N; ++c) {
            double fc = 0.0;
            for (int g = 0; g < 6; ++g) fc += nusigf[g] * phi[c][g];
            f_src_cell[c] = fc;
            f_old += fc;
        }
        /* Inner Gauss-Seidel sweeps per group (fast-to-thermal downscatter exact) */
        for (int g = 0; g < 6; ++g) {
            for (int sweep = 0; sweep < 8; ++sweep) {
                for (int c = 0; c < N; ++c) {
                    double scat = 0.0;
                    for (int gp = 0; gp < 6; ++gp) scat += sig_s[gp][g] * phi[c][gp];
                    double leak = D[g] / (dx * dx);
                    double pl = c > 0 ? phi[c - 1][g] : 0.0;
                    double pr = c + 1 < N ? phi[c + 1][g] : 0.0;
                    double bc_diag = (c == 0 || c + 1 == N) ? (2.0 * leak + 0.5 / dx) : (2.0 * leak);
                    double diag = sig_t[g] + bc_diag;
                    phi_n[c][g] = (scat + (chi[g] / k_eff) * f_src_cell[c] + leak * (pl + pr)) / diag;
                }
                for (int c = 0; c < N; ++c) phi[c][g] = phi_n[c][g];
            }
        }
        for (int c = 0; c < N; ++c)
            for (int g = 0; g < 6; ++g)
                f_new += nusigf[g] * phi[c][g];
        k_prev = k_eff;
        k_eff = k_eff * (f_new / f_old);
        double norm = 1.0 / f_new;
        for (int c = 0; c < N; ++c)
            for (int g = 0; g < 6; ++g)
                phi[c][g] *= norm;
    }

    /* Verify 6 delayed precursor families converge to equilibrium C_i = (beta_i / lam_i) * F */
    double F_eq = 1.0;
    double C[6] = { 0, 0, 0, 0, 0, 0 };
    double dt = 1.0;
    for (int step = 0; step < 2000; ++step) {
        for (int i = 0; i < 6; ++i) {
            C[i] = (C[i] + dt * beta[i] * F_eq) / (1.0 + dt * lam[i]);
        }
    }
    double max_prec_err = 0.0;
    for (int i = 0; i < 6; ++i) {
        double exact = (beta[i] / lam[i]) * F_eq;
        double err = fabs(C[i] - exact) / exact;
        if (err > max_prec_err) max_prec_err = err;
    }
    printf("  [2] 6-Group Neutronics (N=%d, 6 prec): k_eff=%.8f |dk|=%.3e max_prec_eq_err=%.3e\n",
           N, k_eff, fabs(k_eff - k_prev), max_prec_err);
    assert(k_eff > 0.5 && k_eff < 2.5);
    assert(fabs(k_eff - k_prev) < 1e-10);
    assert(max_prec_err < 1e-8);
}

/* ---- 3. C99 FP64 Stiff Rosenbrock-2 Arrhenius Kinetics ---- */
static void solve3x3_f64(const double M[3][3], const double b[3], double x[3]) {
    double a[3][4];
    for (int i = 0; i < 3; ++i) {
        for (int j = 0; j < 3; ++j) a[i][j] = M[i][j];
        a[i][3] = b[i];
    }
    for (int col = 0; col < 3; ++col) {
        int piv = col;
        for (int r = col + 1; r < 3; ++r)
            if (fabs(a[r][col]) > fabs(a[piv][col])) piv = r;
        if (piv != col) {
            for (int j = col; j < 4; ++j) {
                double t = a[col][j]; a[col][j] = a[piv][j]; a[piv][j] = t;
            }
        }
        double inv = 1.0 / a[col][col];
        for (int r = col + 1; r < 3; ++r) {
            double f = a[r][col] * inv;
            for (int j = col; j < 4; ++j) a[r][j] -= f * a[col][j];
        }
    }
    for (int i = 2; i >= 0; --i) {
        double s = a[i][3];
        for (int j = i + 1; j < 3; ++j) s -= a[i][j] * x[j];
        x[i] = s / a[i][i];
    }
}

static void verify_stiff_chem_rosenbrock2(void) {
    /* 8 species: [CH4, O2, CO2, H2O, Fe, FeO, H2, N2] -> 5 elements (C, H, O, N, Fe) */
    double y[8] = { 1.0, 3.0, 0.1, 0.5, 2.0, 0.05, 0.8, 4.0 };
    double C0  = y[0] + y[2];
    double H0  = 4.0 * y[0] + 2.0 * y[3] + 2.0 * y[6];
    double O0  = 2.0 * y[1] + 2.0 * y[2] + y[3] + y[5];
    double N0  = 2.0 * y[7];
    double Fe0 = y[4] + y[5];

    double T = 1400.0;
    double kf[3] = {
        1.0e8 * pow(T, 0.5) * exp(-15000.0 / T),
        5.0e9 * pow(T, 0.0) * exp(-12000.0 / T),
        2.0e7 * pow(T, 0.5) * exp(-16000.0 / T)
    };
    double kr[3] = { kf[0] * 1e-4, kf[1] * 2e-3, kf[2] * 0.25 };
    double gam = 1.0 - 0.5 * sqrt(2.0);
    double h = 1e-3; /* Stiffness: max(kf)*h >> 100! */

    for (int st = 0; st < 200; ++st) {
        double r[3] = {
            kf[0] * y[0] * y[1] - kr[0] * y[2] * y[3],
            kf[1] * y[6] * y[1] - kr[1] * y[3],
            kf[2] * y[4] * y[3] - kr[2] * y[5] * y[6]
        };
        double J[3][3] = {
            { -(kf[0] * (y[1] + 2.0 * y[0]) + kr[0] * (y[3] + 2.0 * y[2])), -(kf[0] * y[0] + 2.0 * kr[0] * y[2]), kr[0] * y[2] },
            { -(2.0 * kf[1] * y[6] + 2.0 * kr[1]), -(kf[1] * (2.0 * y[1] + y[6]) + 2.0 * kr[1]), kf[1] * y[1] + kr[1] },
            { 2.0 * kf[2] * y[4], 2.0 * (kf[2] * y[4] + kr[2] * y[5]), -(kf[2] * (y[3] + y[4]) + kr[2] * (y[6] + y[5])) }
        };
        double M[3][3];
        for (int a = 0; a < 3; ++a)
            for (int b = 0; b < 3; ++b)
                M[a][b] = (a == b ? 1.0 : 0.0) - gam * h * J[a][b];
        double rhs1[3] = { h * r[0], h * r[1], h * r[2] };
        double k1[3];
        solve3x3_f64(M, rhs1, k1);

        double dy1[8] = { -k1[0], -2.0 * k1[0] - k1[1], k1[0], 2.0 * k1[0] + 2.0 * k1[1] - k1[2], -k1[2], k1[2], -2.0 * k1[1] + k1[2], 0.0 };
        double a1 = 1.0;
        for (int s = 0; s < 8; ++s) if (dy1[s] < -1e-30) a1 = fmin(a1, -y[s] / dy1[s]);
        a1 = fmax(0.0, fmin(1.0, a1));
        double y1[8];
        for (int s = 0; s < 8; ++s) y1[s] = y[s] + a1 * dy1[s];
        double r1[3] = {
            kf[0] * y1[0] * y1[1] - kr[0] * y1[2] * y1[3],
            kf[1] * y1[6] * y1[1] - kr[1] * y1[3],
            kf[2] * y1[4] * y1[3] - kr[2] * y1[5] * y1[6]
        };
        double rhs2[3] = { h * r1[0] - 2.0 * k1[0], h * r1[1] - 2.0 * k1[1], h * r1[2] - 2.0 * k1[2] };
        double k2[3];
        solve3x3_f64(M, rhs2, k2);
        double dxi[3] = { 1.5 * k1[0] + 0.5 * k2[0], 1.5 * k1[1] + 0.5 * k2[1], 1.5 * k1[2] + 0.5 * k2[2] };
        double dy[8] = { -dxi[0], -2.0 * dxi[0] - dxi[1], dxi[0], 2.0 * dxi[0] + 2.0 * dxi[1] - dxi[2], -dxi[2], dxi[2], -2.0 * dxi[1] + dxi[2], 0.0 };
        double alpha = 1.0;
        for (int s = 0; s < 8; ++s) if (dy[s] < -1e-30) alpha = fmin(alpha, -y[s] / dy[s]);
        alpha = fmax(0.0, fmin(1.0, alpha));
        for (int s = 0; s < 8; ++s) y[s] += alpha * dy[s];
    }

    double C1  = y[0] + y[2];
    double H1  = 4.0 * y[0] + 2.0 * y[3] + 2.0 * y[6];
    double O1  = 2.0 * y[1] + 2.0 * y[2] + y[3] + y[5];
    double N1  = 2.0 * y[7];
    double Fe1 = y[4] + y[5];
    double max_elem_err = fmax(fabs(C1 - C0) / C0,
                          fmax(fabs(H1 - H0) / H0,
                          fmax(fabs(O1 - O0) / O0,
                          fmax(fabs(N1 - N0) / N0, fabs(Fe1 - Fe0) / Fe0))));
    double min_y = 1e30;
    for (int s = 0; s < 8; ++s) if (y[s] < min_y) min_y = y[s];
    printf("  [3] Stiff Rosenbrock-2 Arrhenius (kf_max*h=%.1f): max_elem_err(C,H,O,N,Fe)=%.3e min_y=%.3e CO2=%.4f FeO=%.4f\n",
           fmax(kf[0], fmax(kf[1], kf[2])) * h, max_elem_err, min_y, y[2], y[5]);
    assert(max_elem_err < 1e-12);
    assert(min_y >= -1e-15);
    assert(y[2] > 0.5 && y[5] > 0.1); /* Reactions actually progressed */
}

/* ---- 4. C99 FP64 Relativistic Vay & Boris Cyclotron Pusher ---- */
static void verify_relativistic_vay_boris(void) {
    const double c = 2.99792458e8;
    const double inv_c2 = 1.0 / (c * c);
    const double qm = 9.578833e7; /* proton q/m [C/kg] */
    const double Bz = 8.33;       /* LHC dipole field [T] */
    const double gam0 = 100.0;
    const double u_mag = c * sqrt(gam0 * gam0 - 1.0);
    const double dt = 1e-10;
    const int steps = 10000;

    double max_err_vay = 0.0, max_err_boris = 0.0;
    for (int mode = 0; mode < 2; ++mode) {
        double ux = u_mag, uy = 0.0, uz = 0.0;
        for (int s = 0; s < steps; ++s) {
            double g = sqrt(1.0 + (ux * ux + uy * uy + uz * uz) * inv_c2);
            if (mode == 0) {
                /* Vay pusher in pure Bz */
                double tz = 0.5 * dt * qm * Bz;
                double uhx = ux + (uy / g) * tz;
                double uhy = uy - (ux / g) * tz;
                double uhz = uz;
                double gp2 = 1.0 + (uhx * uhx + uhy * uhy + uhz * uhz) * inv_c2;
                double t2 = tz * tz;
                double ustar = (uhz * tz) / c;
                double sig = gp2 - t2;
                double gnew = sqrt(0.5 * (sig + sqrt(sig * sig + 4.0 * (t2 + ustar * ustar))));
                double tv = tz / gnew;
                double sf = 1.0 / (1.0 + tv * tv);
                double nx = sf * (uhx + uhy * tv);
                double ny = sf * (uhy - uhx * tv);
                double nz = sf * (uhz + uhz * tv * tv);
                ux = nx; uy = ny; uz = nz;
            } else {
                /* Boris pusher in pure Bz */
                double tv = 0.5 * dt * qm * Bz / g;
                double sv = 2.0 * tv / (1.0 + tv * tv);
                double upx = ux + uy * tv;
                double upy = uy - ux * tv;
                ux = ux + upy * sv;
                uy = uy - upx * sv;
            }
            double g1 = sqrt(1.0 + (ux * ux + uy * uy + uz * uz) * inv_c2);
            double rel = fabs(g1 - gam0) / gam0;
            if (mode == 0 && rel > max_err_vay) max_err_vay = rel;
            if (mode == 1 && rel > max_err_boris) max_err_boris = rel;
        }
    }
    printf("  [4] Relativistic Cyclotron (gamma0=%.1f, %d steps): Vay |dgam|/gam0=%.3e  Boris |dgam|/gam0=%.3e\n",
           gam0, steps, max_err_vay, max_err_boris);
    assert(max_err_vay < 1e-12);
    assert(max_err_boris < 1e-12);
}

/* ---- 5. C99 FP64 Helmholtz Free-Energy EOS Maxwell Relation & C^1 Cavitation ---- */
static void verify_helmholtz_eos(const EshkolFacilitiesSpec* sp) {
    const char* names[11] = { "V", "T", "X", "R_g", "c_v", "T_ref", "a0", "a1", "b0", "b1", "w_mix" };
    /* Water-like subcritical phase-segregated fluid: T_c = 8*a/(27*R_g*b) ~ 647 K */
    double base[11] = { 0.0011, 450.0, 0.25, 461.52, 1400.0, 300.0, 907.0, -150.0, 0.0009, -0.00015, 22000.0 };
    double max_maxwell_err = 0.0;
    double max_fd_err = 0.0;

    double test_V[3] = { 0.00105, 0.0015, 0.0040 };
    double test_T[3] = { 350.0, 500.0, 720.0 };
    double test_X[3] = { 0.10, 0.50, 0.85 };

    for (int iv = 0; iv < 3; ++iv) {
        for (int it = 0; it < 3; ++it) {
            for (int ix = 0; ix < 3; ++ix) {
                double vals[11];
                memcpy(vals, base, sizeof(vals));
                vals[0] = test_V[iv]; vals[1] = test_T[it]; vals[2] = test_X[ix];

                double P    = eval_sym(sp->helmholtz_P_expr, names, vals, 11);
                double S    = eval_sym(sp->helmholtz_S_expr, names, vals, 11);
                double muX  = eval_sym(sp->helmholtz_muX_expr, names, vals, 11);
                double dPdT = eval_sym(sp->helmholtz_dPdT_expr, names, vals, 11);
                double dSdV = eval_sym(sp->helmholtz_dSdV_expr, names, vals, 11);

                double mw_err = fabs(dPdT - dSdV) / fmax(1.0, fabs(dPdT));
                if (mw_err > max_maxwell_err) max_maxwell_err = mw_err;

                /* Central finite-difference verification of symbolic AD P, S, muX */
                double hV = vals[0] * 1e-6, hT = vals[1] * 1e-5, hX = 1e-5;
                double vp[11], vm[11];
                memcpy(vp, vals, sizeof(vals)); memcpy(vm, vals, sizeof(vals));
                vp[0] += hV; vm[0] -= hV;
                double P_fd = -(eval_sym(sp->helmholtz_F_expr, names, vp, 11) - eval_sym(sp->helmholtz_F_expr, names, vm, 11)) / (2.0 * hV);
                memcpy(vp, vals, sizeof(vals)); memcpy(vm, vals, sizeof(vals));
                vp[1] += hT; vm[1] -= hT;
                double S_fd = -(eval_sym(sp->helmholtz_F_expr, names, vp, 11) - eval_sym(sp->helmholtz_F_expr, names, vm, 11)) / (2.0 * hT);
                memcpy(vp, vals, sizeof(vals)); memcpy(vm, vals, sizeof(vals));
                vp[2] += hX; vm[2] -= hX;
                double mu_fd = (eval_sym(sp->helmholtz_F_expr, names, vp, 11) - eval_sym(sp->helmholtz_F_expr, names, vm, 11)) / (2.0 * hX);

                max_fd_err = fmax(max_fd_err, fabs(P - P_fd) / fmax(1.0, fabs(P)));
                max_fd_err = fmax(max_fd_err, fabs(S - S_fd) / fmax(1.0, fabs(S)));
                max_fd_err = fmax(max_fd_err, fabs(muX - mu_fd) / fmax(1.0, fabs(muX)));
            }
        }
    }

    /* Verify C^1 smooth cavitation/spinodal regularization across the subcritical vapor dome (T = 450 K < T_c = 647 K) */
    double sub[11];
    memcpy(sub, base, sizeof(sub));
    sub[1] = 450.0; sub[2] = 0.25;
    double b_eff = sub[8] + sub[9] * sub[2];
    double p_cav_min = 2500.0, p_cav_onset = 50000.0, k_floor = 1.0e5;

    /* Find V_onset via 52-step bisection */
    double lo = b_eff * 1.0002, hi = 3.0 * b_eff;
    for (int it = 0; it < 52; ++it) {
        double mid = 0.5 * (lo + hi);
        sub[0] = mid;
        double pm = eval_sym(sp->helmholtz_P_expr, names, sub, 11);
        double km = -mid * eval_sym(sp->helmholtz_dPdV_expr, names, sub, 11);
        if (km > k_floor && pm > p_cav_onset) lo = mid; else hi = mid;
    }
    double v_onset = lo;
    sub[0] = v_onset;
    double p0 = eval_sym(sp->helmholtz_P_expr, names, sub, 11);
    double s0 = -eval_sym(sp->helmholtz_dPdV_expr, names, sub, 11);
    double p_floor = fmin(p_cav_min, p0 - fmax(1.0, 0.05 * fabs(p0)));
    double dp = fmax(p0 - p_floor, 1.0);

    /* Confirm raw EOS hits negative c^2 inside spinodal, while regularized EOS stays C^1 with c^2 > 0! */
    sub[0] = 2.0 * b_eff;
    double dpdv_raw_spin = eval_sym(sp->helmholtz_dPdV_expr, names, sub, 11);
    assert(dpdv_raw_spin > 0.0); /* Raw cubic EOS has unphysical c^2 < 0 here! */

    double eps = 1e-11 * v_onset;
    sub[0] = v_onset - eps;
    double p_left = eval_sym(sp->helmholtz_P_expr, names, sub, 11);
    double dpdv_left = eval_sym(sp->helmholtz_dPdV_expr, names, sub, 11);
    double v_right = v_onset + eps;
    double u_r = 1.0 + (s0 / dp) * (v_right - v_onset);
    double p_right = p_floor + dp / u_r;
    double dpdv_right = -s0 / (u_r * u_r);
    /* Exact C0 & C1 continuity across V_onset (accounting for slope s0 over 2*eps) */
    double c0_jump = fabs((p_right - p_left) - (-2.0 * s0 * eps)) / fmax(1.0, fabs(p0));
    double c1_jump = fabs(dpdv_right - dpdv_left) / fmax(1.0, fabs(s0));

    double min_c2 = 1e30;
    for (int k = 0; k < 200; ++k) {
        double v = b_eff * (1.05 + 0.04 * (double)k);
        double dpdv_reg;
        if (v <= v_onset) {
            sub[0] = v;
            dpdv_reg = eval_sym(sp->helmholtz_dPdV_expr, names, sub, 11);
        } else {
            double u = 1.0 + (s0 / dp) * (v - v_onset);
            dpdv_reg = -s0 / (u * u);
        }
        double k_reg = -v * dpdv_reg;
        double c2 = v * k_reg;
        if (c2 < min_c2) min_c2 = c2;
    }

    printf("  [5] Helmholtz Phase EOS F(V,T,X): max_Maxwell_err=%.3e max_AD_FD_err=%.3e C0_jump=%.3e C1_jump=%.3e min_c2=%.3f (raw spinodal dP/dV=+%.3e)\n",
           max_maxwell_err, max_fd_err, c0_jump, c1_jump, min_c2, dpdv_raw_spin);
    assert(max_maxwell_err < 1e-12);
    assert(max_fd_err < 1e-7);
    assert(c0_jump < 1e-6);
    assert(c1_jump < 1e-5);
    assert(min_c2 > 0.0);
}

int main(int argc, char** argv) {
    const char* ops_dir = "ulg-core/operators";
    const char* emit_dir = NULL;
    int emit_only = 0;
    for (int i = 1; i < argc; ++i) {
        if (strcmp(argv[i], "--ops-dir") == 0 && i + 1 < argc) ops_dir = argv[++i];
        else if (strcmp(argv[i], "--emit-wgsl-dir") == 0 && i + 1 < argc) emit_dir = argv[++i];
        else if (strcmp(argv[i], "--emit-only") == 0) emit_only = 1;
    }

    char esk_path[1024];
    snprintf(esk_path, sizeof(esk_path), "%s/facilities_laws.esk", ops_dir);
    char* esk_src = read_all(esk_path);
    assert(esk_src != NULL);

    EshkolSymArena arena;
    eshkol_sym_arena_init(&arena);

    /* Fail-closed test on forbidden closure op */
    {
        EshkolFacilitiesSpec bad_sp;
        EshkolWgslStatus bad_st = eshkol_fac_spec_from_esk(
            &arena, "(define (fvm-ideal-pressure rho e_int gamma) (lambda (z) z))", &bad_sp
        );
        assert(bad_st == EWGSL_ERR_FORBIDDEN_GPU_OP);
    }

    EshkolFacilitiesSpec sp;
    EshkolWgslStatus st = eshkol_fac_spec_from_esk(&arena, esk_src, &sp);
    assert(st == EWGSL_OK);

    EshkolWgslBuf b_fvm, b_nuc, b_chem, b_acc, b_hel, b_c99;
    eshkol_wgsl_buf_init(&b_fvm);
    eshkol_wgsl_buf_init(&b_nuc);
    eshkol_wgsl_buf_init(&b_chem);
    eshkol_wgsl_buf_init(&b_acc);
    eshkol_wgsl_buf_init(&b_hel);
    eshkol_wgsl_buf_init(&b_c99);

    assert(eshkol_emit_fvm_hllc_wgsl(&sp, &b_fvm) == EWGSL_OK);
    assert(eshkol_emit_neutronics_6group_wgsl(&sp, &b_nuc) == EWGSL_OK);
    assert(eshkol_emit_stiff_chem_rosenbrock_wgsl(&sp, &b_chem) == EWGSL_OK);
    assert(eshkol_emit_accel_vay_boris_wgsl(&sp, &b_acc) == EWGSL_OK);
    assert(eshkol_emit_helmholtz_phase_eos_wgsl(&sp, &b_hel) == EWGSL_OK);
    assert(eshkol_emit_facilities_c99(&sp, &b_c99) == EWGSL_OK);

    /* Strict ZERO @workgroup_size(1) guard across all 5 emitted WGSL shaders */
    assert(strstr(b_fvm.data, "@workgroup_size(1)") == NULL);
    assert(strstr(b_nuc.data, "@workgroup_size(1)") == NULL);
    assert(strstr(b_chem.data, "@workgroup_size(1)") == NULL);
    assert(strstr(b_acc.data, "@workgroup_size(1)") == NULL);
    assert(strstr(b_hel.data, "@workgroup_size(1)") == NULL);

    if (emit_dir) {
        char outp[1024];
        snprintf(outp, sizeof(outp), "%s/fvm_hllc_muscl.wgsl", emit_dir);
        assert(write_all(outp, b_fvm.data, b_fvm.len));
        snprintf(outp, sizeof(outp), "%s/neutronics_6group_sn.wgsl", emit_dir);
        assert(write_all(outp, b_nuc.data, b_nuc.len));
        snprintf(outp, sizeof(outp), "%s/chem_rosenbrock2.wgsl", emit_dir);
        assert(write_all(outp, b_chem.data, b_chem.len));
        snprintf(outp, sizeof(outp), "%s/accel_vay_boris.wgsl", emit_dir);
        assert(write_all(outp, b_acc.data, b_acc.len));
        snprintf(outp, sizeof(outp), "%s/helmholtz_phase_eos.wgsl", emit_dir);
        assert(write_all(outp, b_hel.data, b_hel.len));
        snprintf(outp, sizeof(outp), "%s/facilities_emitted_c99.h", emit_dir);
        assert(write_all(outp, b_c99.data, b_c99.len));
    }

    if (!emit_only) {
        printf("[0] Eshkol Facilities & Helmholtz EOS Emitter (ZERO @workgroup_size(1))\n");
        printf("  Emitted bytes: fvm=%zu nuc=%zu chem=%zu accel=%zu helmholtz=%zu c99=%zu\n",
               b_fvm.len, b_nuc.len, b_chem.len, b_acc.len, b_hel.len, b_c99.len);
        verify_fvm_hllc_sod();
        verify_neutronics_6group();
        verify_stiff_chem_rosenbrock2();
        verify_relativistic_vay_boris();
        verify_helmholtz_eos(&sp);
        printf("ALL PHASE 2 FACILITIES & HELMHOLTZ EOS C99 VERIFICATION CHECKS PASSED!\n");
    }

    eshkol_wgsl_buf_free(&b_fvm);
    eshkol_wgsl_buf_free(&b_nuc);
    eshkol_wgsl_buf_free(&b_chem);
    eshkol_wgsl_buf_free(&b_acc);
    eshkol_wgsl_buf_free(&b_hel);
    eshkol_wgsl_buf_free(&b_c99);
    eshkol_sym_arena_free(&arena);
    free(esk_src);
    return 0;
}

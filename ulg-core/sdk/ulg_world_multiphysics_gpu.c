/**
 * @file ulg_world_multiphysics_gpu.c
 * @brief Native C11 FP64 Multiphysics Solvers, Exact Reverse-Mode Adjoints &
 *        Apple Metal 3.0 Dispatch Bridge for `libulg_core` (ABI v2.1).
 *
 * Self-contained C11 implementation (no sibling-repo dependencies) compiled
 * into BOTH standalone (`ULG_STANDALONE_GPU_ONLY=1`) and full-stack builds.
 */

#ifdef __APPLE__
#ifndef _DARWIN_C_SOURCE
#define _DARWIN_C_SOURCE 1
#endif
#else
#ifndef _POSIX_C_SOURCE
#define _POSIX_C_SOURCE 200809L
#endif
#endif

#include "ulg_world_multiphysics_gpu.h"

#include <float.h>
#include <math.h>
#include <stdbool.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>

/* ============================================================================
 * Common Utilities, Overflow Guards & Timing
 * ========================================================================== */

static uint64_t mp_monotonic_ns(void) {
    struct timespec ts;
    if (clock_gettime(CLOCK_MONOTONIC, &ts) != 0) {
        return 0u;
    }
    return (uint64_t)ts.tv_sec * 1000000000ull + (uint64_t)ts.tv_nsec;
}

static bool mp_safe_mul_size(size_t a, size_t b, size_t* out) {
    if (!out) return false;
    if (a == 0u || b == 0u) {
        *out = 0u;
        return true;
    }
    if (a > SIZE_MAX / b) {
        return false;
    }
    *out = a * b;
    return true;
}

#ifdef __APPLE__
static inline bool mp_f32_nonzero_ok(double v, double min_abs, double max_abs) {
    if (v == 0.0) return true;
    double av = fabs(v);
    if (av < min_abs || av > max_abs) return false;
    float fv = (float)v;
    return isfinite(fv) && (fv != 0.0f);
}
#endif

uint32_t ulg_mp_abi_version(void) {
    return ULG_MULTIPHYSICS_ABI_VERSION;
}

int ulg_mp_metal_available(void) {
#ifdef __APPLE__
    return ulg_mp_metal_probe_impl(NULL, 0u);
#else
    return 0;
#endif
}

int ulg_mp_metal_device_name(char* buf, size_t cap) {
    if (buf && cap > 0u) {
        buf[0] = '\0';
    }
#ifdef __APPLE__
    return ulg_mp_metal_probe_impl(buf, cap);
#else
    return 0;
#endif
}

/* ============================================================================
 * Solver 1: FVM 1D/3D HLLC + Van Leer MUSCL-Hancock & Exact Reverse-Mode Adjoint
 * ========================================================================== */

void ulg_mp_fvm_config_init(ulg_mp_fvm_config_t* cfg) {
    if (!cfg) return;
    memset(cfg, 0, sizeof(*cfg));
    cfg->n_cells   = 200u;
    cfg->n_vars    = 3u;
    cfg->n_steps   = 1u;
    cfg->bc_mode   = 0u;
    cfg->use_gpu   = 0u;
    cfg->dx        = 0.005;
    cfg->dy        = 0.005;
    cfg->dz        = 0.005;
    cfg->dt        = 0.001;
    cfg->gamma     = 1.4;
    cfg->cfl_max   = ULG_MP_FVM_MAX_CFL;
    cfg->rho_floor = 1e-8;
    cfg->p_floor   = 1e-8;
}

static inline uint32_t fvm_bc_idx(int64_t i, uint32_t n, uint32_t bc_mode) {
    if (bc_mode == 1u) {
        int64_t m = i % (int64_t)n;
        if (m < 0) m += (int64_t)n;
        return (uint32_t)m;
    }
    if (i < 0) return 0u;
    if (i >= (int64_t)n) return n - 1u;
    return (uint32_t)i;
}

static inline double fvm_cons_p_1d(const double U[3], double gamma) {
    if (!(U[0] > 0.0)) return -1.0;
    double u = U[1] / U[0];
    return (gamma - 1.0) * (U[2] - 0.5 * U[0] * u * u);
}

static inline void fvm_cons_to_prim_1d(const double U[3], double gamma, double W[3]) {
    double rho = U[0];
    double u   = U[1] / rho;
    double p   = (gamma - 1.0) * (U[2] - 0.5 * rho * u * u);
    W[0] = rho;
    W[1] = u;
    W[2] = p;
}

static inline void fvm_prim_to_cons_1d(const double W[3], double gamma, double U[3]) {
    double rho = W[0], u = W[1], p = W[2];
    U[0] = rho;
    U[1] = rho * u;
    U[2] = p / (gamma - 1.0) + 0.5 * rho * u * u;
}

static inline void fvm_euler_flux_1d(const double W[3], double gamma, double F[3]) {
    double rho = W[0], u = W[1], p = W[2];
    double E = p / (gamma - 1.0) + 0.5 * rho * u * u;
    F[0] = rho * u;
    F[1] = rho * u * u + p;
    F[2] = (E + p) * u;
}

static inline double fvm_vanleer(double dl, double dr) {
    if (!((dl > 0.0 && dr > 0.0) || (dl < 0.0 && dr < 0.0))) return 0.0;
    double s = dl + dr;
    if (fabs(s) <= 1e-30) return 0.0;
    return (2.0 * dl * dr) / s;
}

static void fvm_hllc_flux_1d(
    const double WL[3],
    const double WR[3],
    double gamma,
    double outF[3]
) {
    double rhoL = WL[0], uL = WL[1], pL = WL[2];
    double rhoR = WR[0], uR = WR[1], pR = WR[2];
    double cL = sqrt(gamma * pL / rhoL);
    double cR = sqrt(gamma * pR / rhoR);
    double SL = fmin(uL - cL, uR - cR);
    double SR = fmax(uL + cL, uR + cR);

    double UL[3], UR[3], FL[3], FR[3];
    fvm_prim_to_cons_1d(WL, gamma, UL);
    fvm_prim_to_cons_1d(WR, gamma, UR);
    fvm_euler_flux_1d(WL, gamma, FL);
    fvm_euler_flux_1d(WR, gamma, FR);

    if (SL >= 0.0) {
        outF[0] = FL[0]; outF[1] = FL[1]; outF[2] = FL[2];
        return;
    }
    if (SR <= 0.0) {
        outF[0] = FR[0]; outF[1] = FR[1]; outF[2] = FR[2];
        return;
    }

    double dSL = SL - uL;
    double dSR = SR - uR;
    double denom = rhoL * dSL - rhoR * dSR;
    double Sstar = (fabs(denom) > 1e-18)
        ? ((pR - pL + rhoL * uL * dSL - rhoR * uR * dSR) / denom)
        : (0.5 * (uL + uR));
    if (Sstar < SL) Sstar = SL;
    if (Sstar > SR) Sstar = SR;

    if (Sstar >= 0.0) {
        double dL = SL - Sstar;
        if (fabs(dL) < 1e-15 || fabs(rhoL * dSL) < 1e-24) {
            outF[0] = FL[0]; outF[1] = FL[1]; outF[2] = FL[2];
            return;
        }
        double fac = rhoL * dSL / dL;
        double eLs = UL[2] / rhoL + (Sstar - uL) * (Sstar + pL / (rhoL * dSL));
        double ULs[3] = { fac, fac * Sstar, fac * eLs };
        for (int k = 0; k < 3; ++k) outF[k] = FL[k] + SL * (ULs[k] - UL[k]);
    } else {
        double dR = SR - Sstar;
        if (fabs(dR) < 1e-15 || fabs(rhoR * dSR) < 1e-24) {
            outF[0] = FR[0]; outF[1] = FR[1]; outF[2] = FR[2];
            return;
        }
        double fac = rhoR * dSR / dR;
        double eRs = UR[2] / rhoR + (Sstar - uR) * (Sstar + pR / (rhoR * dSR));
        double URs[3] = { fac, fac * Sstar, fac * eRs };
        for (int k = 0; k < 3; ++k) outF[k] = FR[k] + SR * (URs[k] - UR[k]);
    }
}

static double fvm_positivity_theta_1d(
    const double Ucell[3],
    double sign_2lam,
    const double F1[3],
    const double F2[3],
    double gamma,
    double rho_floor,
    double p_floor
) {
    const double eps_r = rho_floor * (1.0 + 1e-6);
    const double eps_p = p_floor * (1.0 + 1e-6);
    double U2[3];
    for (int k = 0; k < 3; ++k) U2[k] = Ucell[k] + sign_2lam * F2[k];
    if (U2[0] > eps_r && fvm_cons_p_1d(U2, gamma) > eps_p) return 1.0;

    double U1[3];
    for (int k = 0; k < 3; ++k) U1[k] = Ucell[k] + sign_2lam * F1[k];
    if (!(U1[0] > eps_r && fvm_cons_p_1d(U1, gamma) > eps_p)) return 0.0;

    double hi = 1.0;
    if (U2[0] <= eps_r) {
        double d = U1[0] - U2[0];
        hi = (d > 1e-30) ? ((U1[0] - eps_r) / d) : 0.0;
        if (hi < 0.0) hi = 0.0;
        if (hi > 1.0) hi = 1.0;
    }
    double Uhi[3];
    for (int k = 0; k < 3; ++k) Uhi[k] = U1[k] + hi * (U2[k] - U1[k]);
    if (Uhi[0] > eps_r && fvm_cons_p_1d(Uhi, gamma) > eps_p) return hi;

    /* Exact analytical quadratic root of Q(th) = 2*U0(th)*(U2(th) - e_f) - U1(th)^2 = 0 */
    const double e_f = eps_p / (gamma - 1.0);
    const double r1 = U1[0], m1 = U1[1], E1 = U1[2] - e_f;
    const double dr = U2[0] - U1[0], dm = U2[1] - U1[1], dE = U2[2] - U1[2];
    const double A = 2.0 * dr * dE - dm * dm;
    const double B = 2.0 * (r1 * dE + dr * E1) - 2.0 * m1 * dm;
    const double C = 2.0 * r1 * E1 - m1 * m1;
    if (!(C > 0.0)) return 0.0;

    double disc = B * B - 4.0 * A * C;
    if (disc < 0.0) disc = 0.0;
    double sq = sqrt(disc);
    double th = 0.0;
    if (B <= 0.0) {
        double denom = sq - B;
        th = (denom > 1e-300) ? ((2.0 * C) / denom) : 0.0;
    } else if (A < -1e-300) {
        th = -(B + sq) / (2.0 * A);
    } else {
        th = 0.0;
    }
    if (!isfinite(th) || th < 0.0) th = 0.0;
    if (th > hi) th = hi;

    /* One Newton polish step for full FP64 machine precision */
    double Q = (A * th + B) * th + C;
    double dQ = 2.0 * A * th + B;
    if (dQ < -1e-300 && isfinite(Q)) {
        double th_new = th - Q / dQ;
        if (isfinite(th_new) && th_new >= 0.0 && th_new <= hi) th = th_new;
    }
    return th;
}

static void fvm_positivity_theta_1d_vjp(
    const double Ucell[3],
    double sign_2lam,
    const double F1[3],
    const double F2[3],
    double gamma,
    double rho_floor,
    double p_floor,
    double a_th,
    double aUcell[3],
    double aF1[3],
    double aF2[3]
) {
    if (a_th == 0.0) return;
    const double eps_r = rho_floor * (1.0 + 1e-6);
    const double eps_p = p_floor * (1.0 + 1e-6);
    double U1[3], U2[3];
    for (int k = 0; k < 3; ++k) {
        U1[k] = Ucell[k] + sign_2lam * F1[k];
        U2[k] = Ucell[k] + sign_2lam * F2[k];
    }
    if (U2[0] > eps_r && fvm_cons_p_1d(U2, gamma) > eps_p) return;
    if (!(U1[0] > eps_r && fvm_cons_p_1d(U1, gamma) > eps_p)) return;

    double hi = 1.0;
    int rho_limited = 0;
    if (U2[0] <= eps_r) {
        double d = U1[0] - U2[0];
        if (d > 1e-30) {
            hi = (U1[0] - eps_r) / d;
            if (hi > 0.0 && hi < 1.0) rho_limited = 1;
            if (hi < 0.0) hi = 0.0;
            if (hi > 1.0) hi = 1.0;
        } else {
            hi = 0.0;
        }
    }

    double aU1[3] = { 0.0, 0.0, 0.0 };
    double aU2[3] = { 0.0, 0.0, 0.0 };

    double Uhi[3];
    for (int k = 0; k < 3; ++k) Uhi[k] = U1[k] + hi * (U2[k] - U1[k]);
    if (Uhi[0] > eps_r && fvm_cons_p_1d(Uhi, gamma) > eps_p) {
        if (rho_limited) {
            double d = U1[0] - U2[0];
            if (d > 1e-30) {
                aU1[0] += a_th * (1.0 - hi) / d;
                aU2[0] += a_th * hi / d;
            }
        }
    } else {
        /* Implicit differentiation of Q(U(th)) = 2*U0*(U2 - e_f) - U1^2 = 0 */
        double th = fvm_positivity_theta_1d(Ucell, sign_2lam, F1, F2, gamma, rho_floor, p_floor);
        if (th > 0.0 && th < 1.0) {
            const double e_f = eps_p / (gamma - 1.0);
            double Us[3], D[3];
            for (int k = 0; k < 3; ++k) {
                D[k]  = U2[k] - U1[k];
                Us[k] = U1[k] + th * D[k];
            }
            double gQ[3] = { 2.0 * (Us[2] - e_f), -2.0 * Us[1], 2.0 * Us[0] };
            double dQ_dth = gQ[0] * D[0] + gQ[1] * D[1] + gQ[2] * D[2];
            if (fabs(dQ_dth) > 1e-300 && isfinite(dQ_dth)) {
                double sc = -a_th / dQ_dth;
                for (int k = 0; k < 3; ++k) {
                    aU1[k] += sc * (1.0 - th) * gQ[k];
                    aU2[k] += sc * th * gQ[k];
                }
            }
        }
    }

    for (int k = 0; k < 3; ++k) {
        aUcell[k] += aU1[k] + aU2[k];
        aF1[k]    += sign_2lam * aU1[k];
        aF2[k]    += sign_2lam * aU2[k];
    }
}

/* 3D 5-variable HLLC flux along normal axis (W = [rho, u_n, v_t1, v_t2, p]) */
static void fvm_prim_to_cons_5(const double W[5], double gamma, double U[5]) {
    double rho = W[0], un = W[1], vt1 = W[2], vt2 = W[3], p = W[4];
    double ke = 0.5 * rho * (un * un + vt1 * vt1 + vt2 * vt2);
    U[0] = rho;
    U[1] = rho * un;
    U[2] = rho * vt1;
    U[3] = rho * vt2;
    U[4] = p / (gamma - 1.0) + ke;
}

static void fvm_euler_flux_5(const double W[5], double gamma, double F[5]) {
    double rho = W[0], un = W[1], vt1 = W[2], vt2 = W[3], p = W[4];
    double E = p / (gamma - 1.0) + 0.5 * rho * (un * un + vt1 * vt1 + vt2 * vt2);
    F[0] = rho * un;
    F[1] = rho * un * un + p;
    F[2] = rho * un * vt1;
    F[3] = rho * un * vt2;
    F[4] = (E + p) * un;
}

static inline double fvm_cons_p_5(const double U[5], double gamma) {
    if (!(U[0] > 0.0)) return -1.0;
    double ke = 0.5 * (U[1]*U[1] + U[2]*U[2] + U[3]*U[3]) / U[0];
    return (gamma - 1.0) * (U[4] - ke);
}

static void fvm_llf_flux_5(const double WL[5], const double WR[5], double gamma, double outF[5]) {
    double UL[5], UR[5], FL[5], FR[5];
    fvm_prim_to_cons_5(WL, gamma, UL);
    fvm_prim_to_cons_5(WR, gamma, UR);
    fvm_euler_flux_5(WL, gamma, FL);
    fvm_euler_flux_5(WR, gamma, FR);
    double cL = sqrt(gamma * WL[4] / WL[0]);
    double cR = sqrt(gamma * WR[4] / WR[0]);
    double amax = fmax(fabs(WL[1]) + cL, fabs(WR[1]) + cR);
    for (int k = 0; k < 5; ++k) {
        outF[k] = 0.5 * (FL[k] + FR[k]) - 0.5 * amax * (UR[k] - UL[k]);
    }
}

static double fvm_positivity_theta_5(
    const double Ucell[5],
    double sign_2lam,
    const double F1[5],
    const double F2[5],
    double gamma,
    double rho_floor,
    double p_floor
) {
    const double eps_r = rho_floor * (1.0 + 1e-6);
    const double eps_p = p_floor * (1.0 + 1e-6);
    double U2[5];
    for (int k = 0; k < 5; ++k) U2[k] = Ucell[k] + sign_2lam * F2[k];
    if (U2[0] > eps_r && fvm_cons_p_5(U2, gamma) > eps_p) return 1.0;

    double U1[5];
    for (int k = 0; k < 5; ++k) U1[k] = Ucell[k] + sign_2lam * F1[k];
    if (!(U1[0] > eps_r && fvm_cons_p_5(U1, gamma) > eps_p)) return 0.0;

    double hi = 1.0;
    if (U2[0] <= eps_r) {
        double d = U1[0] - U2[0];
        hi = (d > 1e-30) ? ((U1[0] - eps_r) / d) : 0.0;
        if (hi < 0.0) hi = 0.0;
        if (hi > 1.0) hi = 1.0;
    }
    double Uhi[5];
    for (int k = 0; k < 5; ++k) Uhi[k] = U1[k] + hi * (U2[k] - U1[k]);
    if (Uhi[0] > eps_r && fvm_cons_p_5(Uhi, gamma) > eps_p) return hi;

    /* Exact analytical quadratic root of Q(th) = 2*U0(th)*(U4(th) - e_f) - |m(th)|^2 = 0 */
    const double e_f = eps_p / (gamma - 1.0);
    const double r1 = U1[0], E1 = U1[4] - e_f;
    const double dr = U2[0] - U1[0], dE = U2[4] - U1[4];
    const double dm1 = U2[1] - U1[1], dm2 = U2[2] - U1[2], dm3 = U2[3] - U1[3];
    const double m1_2 = U1[1]*U1[1] + U1[2]*U1[2] + U1[3]*U1[3];
    const double dm_2 = dm1*dm1 + dm2*dm2 + dm3*dm3;
    const double m_dm = U1[1]*dm1 + U1[2]*dm2 + U1[3]*dm3;
    const double A = 2.0 * dr * dE - dm_2;
    const double B = 2.0 * (r1 * dE + dr * E1) - 2.0 * m_dm;
    const double C = 2.0 * r1 * E1 - m1_2;
    if (!(C > 0.0)) return 0.0;

    double disc = B * B - 4.0 * A * C;
    if (disc < 0.0) disc = 0.0;
    double sq = sqrt(disc);
    double th = 0.0;
    if (B <= 0.0) {
        double denom = sq - B;
        th = (denom > 1e-300) ? ((2.0 * C) / denom) : 0.0;
    } else if (A < -1e-300) {
        th = -(B + sq) / (2.0 * A);
    } else {
        th = 0.0;
    }
    if (!isfinite(th) || th < 0.0) th = 0.0;
    if (th > hi) th = hi;

    double Q = (A * th + B) * th + C;
    double dQ = 2.0 * A * th + B;
    if (dQ < -1e-300 && isfinite(Q)) {
        double th_new = th - Q / dQ;
        if (isfinite(th_new) && th_new >= 0.0 && th_new <= hi) th = th_new;
    }
    return th;
}

static void fvm_hllc_flux_5(const double WL[5], const double WR[5], double gamma, double outF[5]) {
    double rhoL = WL[0], uL = WL[1], pL = WL[4];
    double rhoR = WR[0], uR = WR[1], pR = WR[4];
    double cL = sqrt(gamma * pL / rhoL);
    double cR = sqrt(gamma * pR / rhoR);
    double SL = fmin(uL - cL, uR - cR);
    double SR = fmax(uL + cL, uR + cR);

    double UL[5], UR[5], FL[5], FR[5];
    fvm_prim_to_cons_5(WL, gamma, UL);
    fvm_prim_to_cons_5(WR, gamma, UR);
    fvm_euler_flux_5(WL, gamma, FL);
    fvm_euler_flux_5(WR, gamma, FR);

    if (SL >= 0.0) { memcpy(outF, FL, sizeof(FL)); return; }
    if (SR <= 0.0) { memcpy(outF, FR, sizeof(FR)); return; }

    double dSL = SL - uL, dSR = SR - uR;
    double denom = rhoL * dSL - rhoR * dSR;
    double Sstar = (fabs(denom) > 1e-18)
        ? ((pR - pL + rhoL * uL * dSL - rhoR * uR * dSR) / denom)
        : (0.5 * (uL + uR));
    if (Sstar < SL) Sstar = SL;
    if (Sstar > SR) Sstar = SR;

    if (Sstar >= 0.0) {
        double dL = SL - Sstar;
        if (fabs(dL) < 1e-15 || fabs(rhoL * dSL) < 1e-24) {
            memcpy(outF, FL, sizeof(FL));
            return;
        }
        double fac = rhoL * dSL / dL;
        double eLs = UL[4] / rhoL + (Sstar - uL) * (Sstar + pL / (rhoL * dSL));
        double ULs[5] = { fac, fac * Sstar, fac * WL[2], fac * WL[3], fac * eLs };
        for (int k = 0; k < 5; ++k) outF[k] = FL[k] + SL * (ULs[k] - UL[k]);
    } else {
        double dR = SR - Sstar;
        if (fabs(dR) < 1e-15 || fabs(rhoR * dSR) < 1e-24) {
            memcpy(outF, FR, sizeof(FR));
            return;
        }
        double fac = rhoR * dSR / dR;
        double eRs = UR[4] / rhoR + (Sstar - uR) * (Sstar + pR / (rhoR * dSR));
        double URs[5] = { fac, fac * Sstar, fac * WR[2], fac * WR[3], fac * eRs };
        for (int k = 0; k < 5; ++k) outF[k] = FR[k] + SR * (URs[k] - UR[k]);
    }
}

static ulg_status_t fvm_validate_config_and_mode(
    const ulg_mp_fvm_config_t* cfg,
    uint32_t* out_n_vars,
    uint32_t* out_nx,
    uint32_t* out_ny,
    uint32_t* out_nz,
    double* out_dy,
    double* out_dz,
    double* out_cfl_max,
    double* out_rho_floor,
    double* out_p_floor
) {
    if (!cfg || cfg->n_steps == 0u || cfg->n_steps > 1000000u) return ULG_ERR_INVALID_ARG;
    if (cfg->bc_mode > 1u || cfg->use_gpu > 2u) return ULG_ERR_INVALID_ARG;
    if (!isfinite(cfg->dx) || cfg->dx <= 0.0 || !isfinite(cfg->dt) || cfg->dt <= 0.0) {
        return ULG_ERR_INVALID_ARG;
    }
    if (!isfinite(cfg->gamma) || cfg->gamma <= 1.0 || cfg->gamma > 10.0) {
        return ULG_ERR_INVALID_ARG;
    }

    double cfl_max = (cfg->cfl_max == 0.0) ? ULG_MP_FVM_MAX_CFL : cfg->cfl_max;
    if (!isfinite(cfl_max) || cfl_max <= 0.0 || cfl_max > ULG_MP_FVM_MAX_CFL + 1e-12) {
        return ULG_ERR_INVALID_ARG;
    }
    double rho_floor = (cfg->rho_floor == 0.0) ? 1e-8 : cfg->rho_floor;
    double p_floor   = (cfg->p_floor == 0.0)   ? 1e-8 : cfg->p_floor;
    if (!isfinite(rho_floor) || rho_floor <= 0.0 || !isfinite(p_floor) || p_floor <= 0.0) {
        return ULG_ERR_INVALID_ARG;
    }

    uint32_t nx = cfg->nx, ny = cfg->ny, nz = cfg->nz;
    uint32_t n_vars = cfg->n_vars;
    if (ny > 1u || nz > 1u) {
        if (n_vars == 0u) n_vars = 5u;
        if (n_vars != 5u) return ULG_ERR_INVALID_ARG;
        if (nx < 2u || ny < 2u || nz < 2u) return ULG_ERR_INVALID_ARG;
        uint64_t prod = (uint64_t)nx * (uint64_t)ny;
        if (prod > 262144ull || prod * (uint64_t)nz > 262144ull) return ULG_ERR_INVALID_ARG;
        if (cfg->n_cells != 0u && (uint64_t)cfg->n_cells != prod * (uint64_t)nz) {
            return ULG_ERR_INVALID_ARG;
        }
    } else {
        if (n_vars == 0u) n_vars = 3u;
        if (n_vars != 3u) return ULG_ERR_INVALID_ARG;
        if (cfg->n_cells > 0u && nx > 0u && nx != cfg->n_cells) {
            return ULG_ERR_INVALID_ARG;
        }
        uint32_t n = (cfg->n_cells > 0u) ? cfg->n_cells : nx;
        if (n < 2u || n > 4194304u) return ULG_ERR_INVALID_ARG;
        nx = n; ny = 1u; nz = 1u;
    }

    double dy = (cfg->dy == 0.0) ? cfg->dx : cfg->dy;
    double dz = (cfg->dz == 0.0) ? cfg->dx : cfg->dz;
    if (!isfinite(dy) || dy <= 0.0 || !isfinite(dz) || dz <= 0.0) return ULG_ERR_INVALID_ARG;

    *out_n_vars    = n_vars;
    *out_nx        = nx;
    *out_ny        = ny;
    *out_nz        = nz;
    *out_dy        = dy;
    *out_dz        = dz;
    *out_cfl_max   = cfl_max;
    *out_rho_floor = rho_floor;
    *out_p_floor   = p_floor;
    return ULG_OK;
}

static ulg_status_t fvm_step_1d_cpu(
    const ulg_mp_fvm_config_t* cfg,
    uint32_t N,
    double cfl_max,
    double rho_floor,
    double p_floor,
    double* state_u,
    ulg_mp_fvm_stats_t* out_stats
) {
    const uint64_t t0 = mp_monotonic_ns();
    const double dx = cfg->dx;
    const double dt = cfg->dt;
    const double gamma = cfg->gamma;
    const double lam = dt / dx;
    const uint32_t bc = cfg->bc_mode;

    size_t sz3 = 0u, szF = 0u;
    if (!mp_safe_mul_size((size_t)N, 3u * sizeof(double), &sz3) ||
        !mp_safe_mul_size((size_t)N + 1u, 3u * sizeof(double), &szF)) {
        return ULG_ERR_OOM;
    }

    double* U   = (double*)malloc(sz3);
    double* Un  = (double*)malloc(sz3);
    double* W   = (double*)malloc(sz3);
    double* WL  = (double*)malloc(sz3);
    double* WR  = (double*)malloc(sz3);
    double* Ff  = (double*)malloc(szF);
    if (!U || !Un || !W || !WL || !WR || !Ff) {
        free(U); free(Un); free(W); free(WL); free(WR); free(Ff);
        return ULG_ERR_OOM;
    }

    double mass0 = 0.0, energy0 = 0.0;
    for (uint32_t i = 0u; i < N; ++i) {
        double u0 = state_u[3u * i + 0u];
        double u1 = state_u[3u * i + 1u];
        double u2 = state_u[3u * i + 2u];
        if (!isfinite(u0) || !isfinite(u1) || !isfinite(u2)) {
            free(U); free(Un); free(W); free(WL); free(WR); free(Ff);
            return ULG_ERR_INVALID_ARG;
        }
        U[3u * i + 0u] = u0;
        U[3u * i + 1u] = u1;
        U[3u * i + 2u] = u2;
        double p0 = fvm_cons_p_1d(&U[3u * i], gamma);
        if (!(u0 > rho_floor && p0 > p_floor)) {
            free(U); free(Un); free(W); free(WL); free(WR); free(Ff);
            return ULG_ERR_ENVELOPE_EXIT;
        }
        mass0   += u0 * dx;
        energy0 += u2 * dx;
    }

    double min_rho = DBL_MAX, min_p = DBL_MAX, max_cfl = 0.0;

    for (uint32_t st = 0u; st < cfg->n_steps; ++st) {
        double step_cfl = 0.0;
        for (uint32_t i = 0u; i < N; ++i) {
            fvm_cons_to_prim_1d(&U[3u * i], gamma, &W[3u * i]);
            double rho = W[3u * i + 0u];
            double u   = W[3u * i + 1u];
            double p   = W[3u * i + 2u];
            if (!isfinite(rho) || !isfinite(u) || !isfinite(p) ||
                !(rho > rho_floor) || !(p > p_floor)) {
                free(U); free(Un); free(W); free(WL); free(WR); free(Ff);
                return ULG_ERR_ENVELOPE_EXIT;
            }
            double c = sqrt(gamma * p / rho);
            double cfl_i = (fabs(u) + c) * lam;
            if (!isfinite(cfl_i) || cfl_i > cfl_max) {
                free(U); free(Un); free(W); free(WL); free(WR); free(Ff);
                return ULG_ERR_ENVELOPE_EXIT;
            }
            if (cfl_i > step_cfl) step_cfl = cfl_i;
        }
        if (step_cfl > max_cfl) max_cfl = step_cfl;

        /* Van Leer TVD reconstruction + MUSCL-Hancock half-step predictor */
        for (uint32_t i = 0u; i < N; ++i) {
            uint32_t im = fvm_bc_idx((int64_t)i - 1, N, bc);
            uint32_t ip = fvm_bc_idx((int64_t)i + 1, N, bc);
            double wL0[3], wR0[3];
            for (int k = 0; k < 3; ++k) {
                double wc = W[3u * i + (uint32_t)k];
                double sl = fvm_vanleer(wc - W[3u * im + (uint32_t)k],
                                        W[3u * ip + (uint32_t)k] - wc);
                wL0[k] = wc - 0.5 * sl;
                wR0[k] = wc + 0.5 * sl;
            }
            if (wL0[0] < rho_floor) wL0[0] = rho_floor;
            if (wL0[2] < p_floor)   wL0[2] = p_floor;
            if (wR0[0] < rho_floor) wR0[0] = rho_floor;
            if (wR0[2] < p_floor)   wR0[2] = p_floor;

            double UL0[3], UR0[3], FL0[3], FR0[3];
            fvm_prim_to_cons_1d(wL0, gamma, UL0);
            fvm_prim_to_cons_1d(wR0, gamma, UR0);
            fvm_euler_flux_1d(wL0, gamma, FL0);
            fvm_euler_flux_1d(wR0, gamma, FR0);

            double ULh[3], URh[3];
            for (int k = 0; k < 3; ++k) {
                double dF = 0.5 * lam * (FR0[k] - FL0[k]);
                ULh[k] = UL0[k] - dF;
                URh[k] = UR0[k] - dF;
            }
            if (ULh[0] > rho_floor && fvm_cons_p_1d(ULh, gamma) > p_floor) {
                fvm_cons_to_prim_1d(ULh, gamma, &WL[3u * i]);
            } else {
                memcpy(&WL[3u * i], &W[3u * i], 3u * sizeof(double));
            }
            if (URh[0] > rho_floor && fvm_cons_p_1d(URh, gamma) > p_floor) {
                fvm_cons_to_prim_1d(URh, gamma, &WR[3u * i]);
            } else {
                memcpy(&WR[3u * i], &W[3u * i], 3u * sizeof(double));
            }
        }

        /* Face HLLC fluxes + Hu-Adams-Shu convex positivity limiter */
        for (uint32_t f = 0u; f <= N; ++f) {
            uint32_t iL = fvm_bc_idx((int64_t)f - 1, N, bc);
            uint32_t iR = fvm_bc_idx((int64_t)f, N, bc);
            double F2[3], F1[3];
            fvm_hllc_flux_1d(&WR[3u * iL], &WL[3u * iR], gamma, F2);
            fvm_hllc_flux_1d(&W[3u * iL], &W[3u * iR], gamma, F1);
            double thL = fvm_positivity_theta_1d(&U[3u * iL], -2.0 * lam, F1, F2, gamma, rho_floor, p_floor);
            double thR = fvm_positivity_theta_1d(&U[3u * iR],  2.0 * lam, F1, F2, gamma, rho_floor, p_floor);
            double th  = fmin(thL, thR);
            for (int k = 0; k < 3; ++k) {
                Ff[3u * f + (uint32_t)k] = F1[k] + th * (F2[k] - F1[k]);
            }
        }

        /* Conservative cell update */
        for (uint32_t i = 0u; i < N; ++i) {
            for (int k = 0; k < 3; ++k) {
                Un[3u * i + (uint32_t)k] = U[3u * i + (uint32_t)k]
                    - lam * (Ff[3u * (i + 1u) + (uint32_t)k] - Ff[3u * i + (uint32_t)k]);
            }
            double rho = Un[3u * i + 0u];
            double p   = fvm_cons_p_1d(&Un[3u * i], gamma);
            if (!isfinite(rho) || !isfinite(p) || !(rho > rho_floor) || !(p > p_floor)) {
                free(U); free(Un); free(W); free(WL); free(WR); free(Ff);
                return ULG_ERR_ENVELOPE_EXIT;
            }
            if (rho < min_rho) min_rho = rho;
            if (p < min_p)     min_p   = p;
        }
        memcpy(U, Un, sz3);
    }

    double mass1 = 0.0, energy1 = 0.0;
    for (uint32_t i = 0u; i < N; ++i) {
        mass1   += U[3u * i + 0u] * dx;
        energy1 += U[3u * i + 2u] * dx;
    }

    memcpy(state_u, U, sz3);
    free(U); free(Un); free(W); free(WL); free(WR); free(Ff);

    const uint64_t t1 = mp_monotonic_ns();
    if (out_stats) {
        memset(out_stats, 0, sizeof(*out_stats));
        out_stats->steps_executed   = cfg->n_steps;
        out_stats->used_gpu         = 0u;
        out_stats->min_rho          = min_rho;
        out_stats->min_p            = min_p;
        out_stats->max_cfl          = max_cfl;
        out_stats->total_mass       = mass1;
        out_stats->total_energy     = energy1;
        out_stats->rel_mass_drift   = fabs(mass1 - mass0) / fmax(fabs(mass0), 1e-30);
        out_stats->rel_energy_drift = fabs(energy1 - energy0) / fmax(fabs(energy0), 1e-30);
        out_stats->gpu_time_ns      = 0u;
        out_stats->host_time_ns     = (t1 >= t0) ? (t1 - t0) : 1u;
    }
    return ULG_OK;
}

static ulg_status_t fvm_sweep_1d_line_5(
    double* line_u,
    uint32_t L,
    double h,
    double dt,
    double gamma,
    uint32_t bc,
    double rho_floor,
    double p_floor
) {
    double lam = dt / h;
    double* W  = (double*)malloc((size_t)L * 5u * sizeof(double));
    double* WL = (double*)malloc((size_t)L * 5u * sizeof(double));
    double* WR = (double*)malloc((size_t)L * 5u * sizeof(double));
    double* Ff = (double*)malloc(((size_t)L + 1u) * 5u * sizeof(double));
    if (!W || !WL || !WR || !Ff) {
        free(W); free(WL); free(WR); free(Ff);
        return ULG_ERR_OOM;
    }
    for (uint32_t i = 0u; i < L; ++i) {
        double rho = line_u[5u * i + 0u];
        if (!isfinite(rho) || !(rho > rho_floor)) {
            free(W); free(WL); free(WR); free(Ff);
            return ULG_ERR_ENVELOPE_EXIT;
        }
        double un  = line_u[5u * i + 1u] / rho;
        double vt1 = line_u[5u * i + 2u] / rho;
        double vt2 = line_u[5u * i + 3u] / rho;
        double p   = (gamma - 1.0) * (line_u[5u * i + 4u] - 0.5 * rho * (un * un + vt1 * vt1 + vt2 * vt2));
        if (!isfinite(un) || !isfinite(vt1) || !isfinite(vt2) || !isfinite(p) || !(p > p_floor)) {
            free(W); free(WL); free(WR); free(Ff);
            return ULG_ERR_ENVELOPE_EXIT;
        }
        W[5u * i + 0u] = rho; W[5u * i + 1u] = un; W[5u * i + 2u] = vt1; W[5u * i + 3u] = vt2; W[5u * i + 4u] = p;
    }
    for (uint32_t i = 0u; i < L; ++i) {
        uint32_t im = fvm_bc_idx((int64_t)i - 1, L, bc);
        uint32_t ip = fvm_bc_idx((int64_t)i + 1, L, bc);
        double wL0[5], wR0[5];
        for (int k = 0; k < 5; ++k) {
            double wc = W[5u * i + (uint32_t)k];
            double sl = fvm_vanleer(wc - W[5u * im + (uint32_t)k], W[5u * ip + (uint32_t)k] - wc);
            wL0[k] = wc - 0.5 * sl;
            wR0[k] = wc + 0.5 * sl;
        }
        if (wL0[0] < rho_floor) wL0[0] = rho_floor;
        if (wL0[4] < p_floor)   wL0[4] = p_floor;
        if (wR0[0] < rho_floor) wR0[0] = rho_floor;
        if (wR0[4] < p_floor)   wR0[4] = p_floor;

        double UL0[5], UR0[5], FL0[5], FR0[5], ULh[5], URh[5];
        fvm_prim_to_cons_5(wL0, gamma, UL0);
        fvm_prim_to_cons_5(wR0, gamma, UR0);
        fvm_euler_flux_5(wL0, gamma, FL0);
        fvm_euler_flux_5(wR0, gamma, FR0);
        for (int k = 0; k < 5; ++k) {
            double dF = 0.5 * lam * (FR0[k] - FL0[k]);
            ULh[k] = UL0[k] - dF;
            URh[k] = UR0[k] - dF;
        }
        double pLh = fvm_cons_p_5(ULh, gamma);
        double pRh = fvm_cons_p_5(URh, gamma);
        if (ULh[0] > rho_floor && pLh > p_floor) {
            WL[5u*i+0u] = ULh[0]; WL[5u*i+1u] = ULh[1]/ULh[0]; WL[5u*i+2u] = ULh[2]/ULh[0]; WL[5u*i+3u] = ULh[3]/ULh[0]; WL[5u*i+4u] = pLh;
        } else {
            memcpy(&WL[5u * i], &W[5u * i], 5u * sizeof(double));
        }
        if (URh[0] > rho_floor && pRh > p_floor) {
            WR[5u*i+0u] = URh[0]; WR[5u*i+1u] = URh[1]/URh[0]; WR[5u*i+2u] = URh[2]/URh[0]; WR[5u*i+3u] = URh[3]/URh[0]; WR[5u*i+4u] = pRh;
        } else {
            memcpy(&WR[5u * i], &W[5u * i], 5u * sizeof(double));
        }
    }
    /* Face HLLC fluxes + 5-variable Hu-Adams-Shu convex positivity limiter blending with 1st-order LLF */
    for (uint32_t f = 0u; f <= L; ++f) {
        uint32_t iL = fvm_bc_idx((int64_t)f - 1, L, bc);
        uint32_t iR = fvm_bc_idx((int64_t)f, L, bc);
        double F2[5], F1[5];
        fvm_hllc_flux_5(&WR[5u * iL], &WL[5u * iR], gamma, F2);
        fvm_llf_flux_5(&W[5u * iL], &W[5u * iR], gamma, F1);
        double thL = fvm_positivity_theta_5(&line_u[5u * iL], -2.0 * lam, F1, F2, gamma, rho_floor, p_floor);
        double thR = fvm_positivity_theta_5(&line_u[5u * iR],  2.0 * lam, F1, F2, gamma, rho_floor, p_floor);
        double th  = fmin(thL, thR);
        for (int k = 0; k < 5; ++k) {
            Ff[5u * f + (uint32_t)k] = F1[k] + th * (F2[k] - F1[k]);
        }
    }
    for (uint32_t i = 0u; i < L; ++i) {
        for (int k = 0; k < 5; ++k) {
            line_u[5u * i + (uint32_t)k] -= lam * (Ff[5u * (i + 1u) + (uint32_t)k] - Ff[5u * i + (uint32_t)k]);
        }
        double rho = line_u[5u * i + 0u];
        double p   = fvm_cons_p_5(&line_u[5u * i], gamma);
        if (!isfinite(rho) || !isfinite(line_u[5u * i + 1u]) || !isfinite(line_u[5u * i + 2u]) ||
            !isfinite(line_u[5u * i + 3u]) || !isfinite(line_u[5u * i + 4u]) ||
            !isfinite(p) || !(rho > rho_floor) || !(p > p_floor)) {
            free(W); free(WL); free(WR); free(Ff);
            return ULG_ERR_ENVELOPE_EXIT;
        }
    }
    free(W); free(WL); free(WR); free(Ff);
    return ULG_OK;
}

static ulg_status_t fvm_step_3d_cpu(
    const ulg_mp_fvm_config_t* cfg,
    uint32_t nx, uint32_t ny, uint32_t nz,
    double dy, double dz,
    double cfl_max, double rho_floor, double p_floor,
    double* state_u,
    ulg_mp_fvm_stats_t* out_stats
) {
    const uint64_t t0 = mp_monotonic_ns();
    const size_t N = (size_t)nx * (size_t)ny * (size_t)nz;
    const double dx = cfg->dx, dt = cfg->dt, gamma = cfg->gamma;
    const double cell_vol = dx * dy * dz;
    const uint32_t max_dim = (nx > ny ? (nx > nz ? nx : nz) : (ny > nz ? ny : nz));

    double* U    = (double*)malloc(N * 5u * sizeof(double));
    double* line = (double*)malloc((size_t)max_dim * 5u * sizeof(double));
    if (!U || !line) {
        free(U); free(line);
        return ULG_ERR_OOM;
    }

    double mass0 = 0.0, energy0 = 0.0;
    for (size_t i = 0u; i < N; ++i) {
        for (int k = 0; k < 5; ++k) {
            double v = state_u[5u * i + (size_t)k];
            if (!isfinite(v)) { free(U); free(line); return ULG_ERR_INVALID_ARG; }
            U[5u * i + (size_t)k] = v;
        }
        double rho = U[5u * i + 0u];
        double ke = 0.5 * (U[5u*i+1u]*U[5u*i+1u] + U[5u*i+2u]*U[5u*i+2u] + U[5u*i+3u]*U[5u*i+3u]) / fmax(rho, 1e-30);
        double p = (gamma - 1.0) * (U[5u * i + 4u] - ke);
        if (!(rho > rho_floor && p > p_floor)) { free(U); free(line); return ULG_ERR_ENVELOPE_EXIT; }
        mass0 += rho * cell_vol;
        energy0 += U[5u * i + 4u] * cell_vol;
    }

    double min_rho = DBL_MAX, min_p = DBL_MAX, max_cfl = 0.0;
    for (uint32_t st = 0u; st < cfg->n_steps; ++st) {
        double step_cfl = 0.0;
        for (size_t i = 0u; i < N; ++i) {
            double rho = U[5u * i + 0u];
            double vx  = U[5u * i + 1u] / rho;
            double vy  = U[5u * i + 2u] / rho;
            double vz  = U[5u * i + 3u] / rho;
            double p   = (gamma - 1.0) * (U[5u * i + 4u] - 0.5 * rho * (vx*vx + vy*vy + vz*vz));
            if (!isfinite(rho) || !isfinite(p) || !(rho > rho_floor) || !(p > p_floor)) {
                free(U); free(line); return ULG_ERR_ENVELOPE_EXIT;
            }
            double c = sqrt(gamma * p / rho);
            double cfl_i = dt * ((fabs(vx) + c) / dx + (fabs(vy) + c) / dy + (fabs(vz) + c) / dz);
            if (!isfinite(cfl_i) || cfl_i > cfl_max) {
                free(U); free(line); return ULG_ERR_ENVELOPE_EXIT;
            }
            if (cfl_i > step_cfl) step_cfl = cfl_i;
        }
        if (step_cfl > max_cfl) max_cfl = step_cfl;

        /* X-sweep */
        for (uint32_t iz = 0u; iz < nz; ++iz) {
            for (uint32_t iy = 0u; iy < ny; ++iy) {
                for (uint32_t ix = 0u; ix < nx; ++ix) {
                    size_t id = ((size_t)iz * ny + iy) * nx + ix;
                    memcpy(&line[5u * ix], &U[5u * id], 5u * sizeof(double));
                }
                ulg_status_t r = fvm_sweep_1d_line_5(line, nx, dx, dt, gamma, cfg->bc_mode, rho_floor, p_floor);
                if (r != ULG_OK) { free(U); free(line); return r; }
                for (uint32_t ix = 0u; ix < nx; ++ix) {
                    size_t id = ((size_t)iz * ny + iy) * nx + ix;
                    memcpy(&U[5u * id], &line[5u * ix], 5u * sizeof(double));
                }
            }
        }
        /* Y-sweep (permute normal=vy) */
        for (uint32_t iz = 0u; iz < nz; ++iz) {
            for (uint32_t ix = 0u; ix < nx; ++ix) {
                for (uint32_t iy = 0u; iy < ny; ++iy) {
                    size_t id = ((size_t)iz * ny + iy) * nx + ix;
                    line[5u*iy+0u] = U[5u*id+0u];
                    line[5u*iy+1u] = U[5u*id+2u];
                    line[5u*iy+2u] = U[5u*id+1u];
                    line[5u*iy+3u] = U[5u*id+3u];
                    line[5u*iy+4u] = U[5u*id+4u];
                }
                ulg_status_t r = fvm_sweep_1d_line_5(line, ny, dy, dt, gamma, cfg->bc_mode, rho_floor, p_floor);
                if (r != ULG_OK) { free(U); free(line); return r; }
                for (uint32_t iy = 0u; iy < ny; ++iy) {
                    size_t id = ((size_t)iz * ny + iy) * nx + ix;
                    U[5u*id+0u] = line[5u*iy+0u];
                    U[5u*id+2u] = line[5u*iy+1u];
                    U[5u*id+1u] = line[5u*iy+2u];
                    U[5u*id+3u] = line[5u*iy+3u];
                    U[5u*id+4u] = line[5u*iy+4u];
                }
            }
        }
        /* Z-sweep (permute normal=vz) */
        for (uint32_t iy = 0u; iy < ny; ++iy) {
            for (uint32_t ix = 0u; ix < nx; ++ix) {
                for (uint32_t iz = 0u; iz < nz; ++iz) {
                    size_t id = ((size_t)iz * ny + iy) * nx + ix;
                    line[5u*iz+0u] = U[5u*id+0u];
                    line[5u*iz+1u] = U[5u*id+3u];
                    line[5u*iz+2u] = U[5u*id+1u];
                    line[5u*iz+3u] = U[5u*id+2u];
                    line[5u*iz+4u] = U[5u*id+4u];
                }
                ulg_status_t r = fvm_sweep_1d_line_5(line, nz, dz, dt, gamma, cfg->bc_mode, rho_floor, p_floor);
                if (r != ULG_OK) { free(U); free(line); return r; }
                for (uint32_t iz = 0u; iz < nz; ++iz) {
                    size_t id = ((size_t)iz * ny + iy) * nx + ix;
                    U[5u*id+0u] = line[5u*iz+0u];
                    U[5u*id+3u] = line[5u*iz+1u];
                    U[5u*id+1u] = line[5u*iz+2u];
                    U[5u*id+2u] = line[5u*iz+3u];
                    U[5u*id+4u] = line[5u*iz+4u];
                }
            }
        }
        for (size_t i = 0u; i < N; ++i) {
            double rho = U[5u * i + 0u];
            double ke = 0.5 * (U[5u*i+1u]*U[5u*i+1u] + U[5u*i+2u]*U[5u*i+2u] + U[5u*i+3u]*U[5u*i+3u]) / fmax(rho, 1e-30);
            double p = (gamma - 1.0) * (U[5u * i + 4u] - ke);
            if (!isfinite(rho) || !isfinite(p) || !(rho > rho_floor) || !(p > p_floor)) {
                free(U); free(line); return ULG_ERR_ENVELOPE_EXIT;
            }
            if (rho < min_rho) min_rho = rho;
            if (p < min_p)     min_p   = p;
        }
    }

    double mass1 = 0.0, energy1 = 0.0;
    for (size_t i = 0u; i < N; ++i) {
        mass1   += U[5u * i + 0u] * cell_vol;
        energy1 += U[5u * i + 4u] * cell_vol;
    }
    memcpy(state_u, U, N * 5u * sizeof(double));
    free(U); free(line);

    const uint64_t t1 = mp_monotonic_ns();
    if (out_stats) {
        memset(out_stats, 0, sizeof(*out_stats));
        out_stats->steps_executed   = cfg->n_steps;
        out_stats->used_gpu         = 0u;
        out_stats->min_rho          = min_rho;
        out_stats->min_p            = min_p;
        out_stats->max_cfl          = max_cfl;
        out_stats->total_mass       = mass1;
        out_stats->total_energy     = energy1;
        out_stats->rel_mass_drift   = fabs(mass1 - mass0) / fmax(fabs(mass0), 1e-30);
        out_stats->rel_energy_drift = fabs(energy1 - energy0) / fmax(fabs(energy0), 1e-30);
        out_stats->host_time_ns     = (t1 >= t0) ? (t1 - t0) : 1u;
    }
    return ULG_OK;
}

#ifdef __APPLE__
static bool fvm_metal_fp32_in_range(
    const ulg_mp_fvm_config_t* cfg,
    const double* state_u,
    uint32_t N,
    double rho_floor,
    double p_floor
) {
    if (cfg->gamma - 1.0 < 1e-6) return false;
    float gf = (float)cfg->gamma;
    float dxf = (float)cfg->dx;
    float dtf = (float)cfg->dt;
    float rff = (float)rho_floor;
    float pff = (float)p_floor;
    if (!isfinite(gf) || !(gf > 1.0f) || !(gf - 1.0f >= 1e-6f)) return false;
    if (!isfinite(dxf) || !(dxf > 1e-30f) || dxf > 1e30f) return false;
    if (!isfinite(dtf) || !(dtf > 1e-30f) || dtf > 1e30f) return false;
    if (!isfinite(rff) || !(rff > 1e-30f) || !isfinite(pff) || !(pff > 1e-30f)) return false;
    float lam = dtf / dxf;
    if (!isfinite(lam) || !(lam > 0.0f)) return false;
    for (uint32_t i = 0u; i < N; ++i) {
        double r = state_u[3u * i + 0u];
        double m = state_u[3u * i + 1u];
        double e = state_u[3u * i + 2u];
        if (!isfinite(r) || !isfinite(m) || !isfinite(e)) return true; /* let validation catch NaN as INVALID_ARG */
        if (fabs(r) > 1e30 || fabs(m) > 1e30 || fabs(e) > 1e30) return false;
        if (r > 0.0 && r < 1e-30) return false;
        if (m != 0.0 && fabs(m) < 1e-30) return false;
        if (e != 0.0 && fabs(e) < 1e-30) return false;
        float rf = (float)r, mf = (float)m, ef = (float)e;
        if (!(rf > rff)) return false;
        float pf = (gf - 1.0f) * (ef - 0.5f * mf * mf / rf);
        if (!isfinite(pf) || !(pf > pff)) return false;
    }
    return true;
}

static bool fvm_metal_fp32_in_range_3d(
    const ulg_mp_fvm_config_t* cfg,
    const double* state_u,
    uint32_t N,
    double dy,
    double dz,
    double rho_floor,
    double p_floor
) {
    if (cfg->gamma - 1.0 < 1e-6) return false;
    float gf  = (float)cfg->gamma;
    float dxf = (float)cfg->dx, dyf = (float)dy, dzf = (float)dz;
    float dtf = (float)cfg->dt;
    float rff = (float)rho_floor, pff = (float)p_floor;
    if (!isfinite(gf) || !(gf > 1.0f) || !(gf - 1.0f >= 1e-6f)) return false;
    if (!isfinite(dxf) || !(dxf > 1e-30f) || dxf > 1e30f ||
        !isfinite(dyf) || !(dyf > 1e-30f) || dyf > 1e30f ||
        !isfinite(dzf) || !(dzf > 1e-30f) || dzf > 1e30f ||
        !isfinite(dtf) || !(dtf > 1e-30f) || dtf > 1e30f) {
        return false;
    }
    if (!isfinite(rff) || !(rff > 1e-30f) || !isfinite(pff) || !(pff > 1e-30f)) return false;
    if (!isfinite(dtf / dxf) || !(dtf / dxf > 0.0f) ||
        !isfinite(dtf / dyf) || !(dtf / dyf > 0.0f) ||
        !isfinite(dtf / dzf) || !(dtf / dzf > 0.0f)) {
        return false;
    }
    for (uint32_t i = 0u; i < N; ++i) {
        double r = state_u[5u * i + 0u], mx = state_u[5u * i + 1u], my = state_u[5u * i + 2u];
        double mz = state_u[5u * i + 3u], e = state_u[5u * i + 4u];
        if (!isfinite(r) || !isfinite(mx) || !isfinite(my) || !isfinite(mz) || !isfinite(e)) {
            return true; /* let validation catch NaN as INVALID_ARG */
        }
        if (fabs(r) > 1e30 || fabs(mx) > 1e30 || fabs(my) > 1e30 || fabs(mz) > 1e30 || fabs(e) > 1e30) {
            return false;
        }
        if ((r > 0.0 && r < 1e-30) || (mx != 0.0 && fabs(mx) < 1e-30) ||
            (my != 0.0 && fabs(my) < 1e-30) || (mz != 0.0 && fabs(mz) < 1e-30) ||
            (e != 0.0 && fabs(e) < 1e-30)) {
            return false;
        }
        float rf = (float)r, mxf = (float)mx, myf = (float)my, mzf = (float)mz, ef = (float)e;
        if (!(rf > rff)) return false;
        float pf = (gf - 1.0f) * (ef - 0.5f * (mxf*mxf + myf*myf + mzf*mzf) / rf);
        if (!isfinite(pf) || !(pf > pff)) return false;
    }
    return true;
}
#endif

ulg_status_t ulg_mp_step_fvm_hllc(
    const ulg_mp_fvm_config_t* cfg,
    double* state_u,
    ulg_mp_fvm_stats_t* out_stats
) {
    if (!cfg || !state_u) return ULG_ERR_INVALID_ARG;
    uint32_t n_vars = 0u, nx = 0u, ny = 0u, nz = 0u;
    double dy = 0.0, dz = 0.0, cfl_max = 0.0, rho_floor = 0.0, p_floor = 0.0;
    ulg_status_t vst = fvm_validate_config_and_mode(
        cfg, &n_vars, &nx, &ny, &nz, &dy, &dz, &cfl_max, &rho_floor, &p_floor
    );
    if (vst != ULG_OK) return vst;

    if (n_vars == 3u) {
        if (cfg->use_gpu >= 1u) {
#ifdef __APPLE__
            if (ulg_mp_metal_available()) {
                /* Strict < 64 MiB unified-memory buffer check BEFORE touching state_u */
                const uint64_t metal_bytes =
                    48ull + 2ull * (uint64_t)nx * 16ull + 8ull;
                if (metal_bytes >= (uint64_t)ULG_MP_MAX_METAL_BUFFER_BYTES) {
                    return ULG_ERR_CAPACITY;
                }
                if (!fvm_metal_fp32_in_range(cfg, state_u, nx, rho_floor, p_floor)) {
                    if (cfg->use_gpu == 2u) {
                        return ULG_ERR_ENVELOPE_EXIT;
                    }
                    return fvm_step_1d_cpu(cfg, nx, cfl_max, rho_floor, p_floor, state_u, out_stats);
                }
                ulg_mp_fvm_config_t norm_cfg = *cfg;
                norm_cfg.n_cells   = nx;
                norm_cfg.n_vars    = 3u;
                norm_cfg.cfl_max   = cfl_max;
                norm_cfg.rho_floor = rho_floor;
                norm_cfg.p_floor   = p_floor;
                if (cfg->use_gpu == 2u) {
                    return ulg_mp_metal_fvm_hllc_1d(&norm_cfg, state_u, out_stats);
                }
                size_t u_bytes = 0u;
                if (!mp_safe_mul_size((size_t)nx, 3u * sizeof(double), &u_bytes)) {
                    return ULG_ERR_OOM;
                }
                double* tmp_u = (double*)malloc(u_bytes);
                if (!tmp_u) return ULG_ERR_OOM;
                memcpy(tmp_u, state_u, u_bytes);
                ulg_mp_fvm_stats_t tmp_stats;
                ulg_status_t mst = ulg_mp_metal_fvm_hllc_1d(
                    &norm_cfg, tmp_u, out_stats ? &tmp_stats : NULL
                );
                if (mst == ULG_OK) {
                    memcpy(state_u, tmp_u, u_bytes);
                    if (out_stats) *out_stats = tmp_stats;
                    free(tmp_u);
                    return ULG_OK;
                }
                free(tmp_u);
                if (mst != ULG_ERR_ENVELOPE_EXIT && mst != ULG_ERR_UNAVAILABLE) {
                    return mst;
                }
                /* use_gpu == 1 (AUTO): cleanly fall back to exact CPU FP64 on untouched state_u */
            }
#endif
            if (cfg->use_gpu == 2u) {
                return ULG_ERR_UNAVAILABLE;
            }
        }
        return fvm_step_1d_cpu(cfg, nx, cfl_max, rho_floor, p_floor, state_u, out_stats);
    }

    if (cfg->use_gpu >= 1u) {
#ifdef __APPLE__
        if (ulg_mp_metal_available()) {
            const uint32_t N3 = nx * ny * nz;
            const uint64_t metal_bytes = 48ull + 2ull * (uint64_t)N3 * 32ull + 16ull;
            if (metal_bytes >= (uint64_t)ULG_MP_MAX_METAL_BUFFER_BYTES) {
                return ULG_ERR_CAPACITY;
            }
            if (!fvm_metal_fp32_in_range_3d(cfg, state_u, N3, dy, dz, rho_floor, p_floor)) {
                if (cfg->use_gpu == 2u) {
                    return ULG_ERR_ENVELOPE_EXIT;
                }
                return fvm_step_3d_cpu(cfg, nx, ny, nz, dy, dz, cfl_max, rho_floor, p_floor, state_u, out_stats);
            }
            ulg_mp_fvm_config_t norm_cfg = *cfg;
            norm_cfg.n_cells   = N3;
            norm_cfg.nx        = nx;
            norm_cfg.ny        = ny;
            norm_cfg.nz        = nz;
            norm_cfg.n_vars    = 5u;
            norm_cfg.dy        = dy;
            norm_cfg.dz        = dz;
            norm_cfg.cfl_max   = cfl_max;
            norm_cfg.rho_floor = rho_floor;
            norm_cfg.p_floor   = p_floor;
            if (cfg->use_gpu == 2u) {
                return ulg_mp_metal_fvm_hllc_3d(&norm_cfg, state_u, out_stats);
            }
            size_t u_bytes = 0u;
            if (!mp_safe_mul_size((size_t)N3, 5u * sizeof(double), &u_bytes)) {
                return ULG_ERR_OOM;
            }
            double* tmp_u = (double*)malloc(u_bytes);
            if (!tmp_u) return ULG_ERR_OOM;
            memcpy(tmp_u, state_u, u_bytes);
            ulg_mp_fvm_stats_t tmp_stats;
            ulg_status_t mst = ulg_mp_metal_fvm_hllc_3d(
                &norm_cfg, tmp_u, out_stats ? &tmp_stats : NULL
            );
            if (mst == ULG_OK) {
                memcpy(state_u, tmp_u, u_bytes);
                if (out_stats) *out_stats = tmp_stats;
                free(tmp_u);
                return ULG_OK;
            }
            free(tmp_u);
            if (mst != ULG_ERR_ENVELOPE_EXIT && mst != ULG_ERR_UNAVAILABLE) {
                return mst;
            }
            /* use_gpu == 1 (AUTO): cleanly fall back to exact CPU FP64 on untouched state_u */
        }
#endif
        if (cfg->use_gpu == 2u) {
            return ULG_ERR_UNAVAILABLE;
        }
    }
    return fvm_step_3d_cpu(cfg, nx, ny, nz, dy, dz, cfl_max, rho_floor, p_floor, state_u, out_stats);
}

/* ---- Exact Reverse-Mode Adjoint Primitives for 1D FVM HLLC + MUSCL ---- */

static inline void fvm_cons_to_prim_vjp(
    const double U[3], double gamma, const double aW[3], double aU[3]
) {
    double rho = U[0];
    double u   = U[1] / rho;
    double gm1 = gamma - 1.0;
    aU[0] += aW[0] - (u / rho) * aW[1] + 0.5 * gm1 * u * u * aW[2];
    aU[1] += (1.0 / rho) * aW[1] - gm1 * u * aW[2];
    aU[2] += gm1 * aW[2];
}

static inline void fvm_prim_to_cons_vjp(
    const double W[3], double gamma, const double aU[3], double aW[3]
) {
    double rho = W[0], u = W[1];
    aW[0] += aU[0] + u * aU[1] + 0.5 * u * u * aU[2];
    aW[1] += rho * aU[1] + rho * u * aU[2];
    aW[2] += aU[2] / (gamma - 1.0);
}

static inline void fvm_euler_flux_vjp(
    const double W[3], double gamma, const double aF[3], double aW[3]
) {
    double rho = W[0], u = W[1], p = W[2];
    double gg  = gamma / (gamma - 1.0);
    aW[0] += u * aF[0] + u * u * aF[1] + 0.5 * u * u * u * aF[2];
    aW[1] += rho * aF[0] + 2.0 * rho * u * aF[1] + (gg * p + 1.5 * rho * u * u) * aF[2];
    aW[2] += aF[1] + gg * u * aF[2];
}

static void fvm_hllc_flux_vjp(
    const double WL[3],
    const double WR[3],
    double gamma,
    const double aF[3],
    double aWL[3],
    double aWR[3]
) {
    double rhoL = WL[0], uL = WL[1], pL = WL[2];
    double rhoR = WR[0], uR = WR[1], pR = WR[2];
    double cL = sqrt(gamma * pL / rhoL);
    double cR = sqrt(gamma * pR / rhoR);
    int sl_is_L = ((uL - cL) <= (uR - cR));
    int sr_is_L = ((uL + cL) >= (uR + cR));
    double SL = sl_is_L ? (uL - cL) : (uR - cR);
    double SR = sr_is_L ? (uL + cL) : (uR + cR);

    if (SL >= 0.0) {
        fvm_euler_flux_vjp(WL, gamma, aF, aWL);
        return;
    }
    if (SR <= 0.0) {
        fvm_euler_flux_vjp(WR, gamma, aF, aWR);
        return;
    }

    double UL[3], UR[3];
    fvm_prim_to_cons_1d(WL, gamma, UL);
    fvm_prim_to_cons_1d(WR, gamma, UR);

    double dSL = SL - uL;
    double dSR = SR - uR;
    double numS = pR - pL + rhoL * uL * dSL - rhoR * uR * dSR;
    double denS = rhoL * dSL - rhoR * dSR;
    int denom_ok = (fabs(denS) > 1e-18);
    double sstar_raw = denom_ok ? (numS / denS) : (0.5 * (uL + uR));
    int clamped_lo = (sstar_raw < SL);
    int clamped_hi = (sstar_raw > SR);
    double Sstar = clamped_lo ? SL : (clamped_hi ? SR : sstar_raw);

    double aSL = 0.0, aSR = 0.0, aSstar = 0.0;

    if (Sstar >= 0.0) {
        double dL = SL - Sstar;
        double qL = rhoL * dSL;
        if (fabs(dL) < 1e-15 || fabs(qL) < 1e-24) {
            fvm_euler_flux_vjp(WL, gamma, aF, aWL);
            return;
        }
        double fac = qL / dL;
        double term1 = Sstar - uL;
        double term2 = Sstar + pL / qL;
        double eLs = UL[2] / rhoL + term1 * term2;
        double ULs[3] = { fac, fac * Sstar, fac * eLs };

        /* F = FL + SL * (ULs - UL) */
        fvm_euler_flux_vjp(WL, gamma, aF, aWL);
        double aUL[3]  = { -SL * aF[0], -SL * aF[1], -SL * aF[2] };
        double aULs[3] = {  SL * aF[0],  SL * aF[1],  SL * aF[2] };
        aSL += aF[0] * (ULs[0] - UL[0]) + aF[1] * (ULs[1] - UL[1]) + aF[2] * (ULs[2] - UL[2]);

        double afac = aULs[0] + Sstar * aULs[1] + eLs * aULs[2];
        aSstar += fac * aULs[1];
        double aeLs = fac * aULs[2];

        aUL[2] += aeLs / rhoL;
        aWL[0] -= aeLs * UL[2] / (rhoL * rhoL);
        double aterm1 = aeLs * term2;
        double aterm2 = aeLs * term1;
        aSstar += aterm1 + aterm2;
        aWL[1] -= aterm1;
        aWL[2] += aterm2 / qL;
        double aqL = -aterm2 * pL / (qL * qL);

        aqL += afac / dL;
        double adL = -afac * qL / (dL * dL);
        aSL    += adL;
        aSstar -= adL;

        aWL[0] += aqL * dSL;
        double adSL = aqL * rhoL;
        aSL    += adSL;
        aWL[1] -= adSL;

        fvm_prim_to_cons_vjp(WL, gamma, aUL, aWL);
    } else {
        double dR = SR - Sstar;
        double qR = rhoR * dSR;
        if (fabs(dR) < 1e-15 || fabs(qR) < 1e-24) {
            fvm_euler_flux_vjp(WR, gamma, aF, aWR);
            return;
        }
        double fac = qR / dR;
        double term1 = Sstar - uR;
        double term2 = Sstar + pR / qR;
        double eRs = UR[2] / rhoR + term1 * term2;
        double URs[3] = { fac, fac * Sstar, fac * eRs };

        /* F = FR + SR * (URs - UR) */
        fvm_euler_flux_vjp(WR, gamma, aF, aWR);
        double aUR[3]  = { -SR * aF[0], -SR * aF[1], -SR * aF[2] };
        double aURs[3] = {  SR * aF[0],  SR * aF[1],  SR * aF[2] };
        aSR += aF[0] * (URs[0] - UR[0]) + aF[1] * (URs[1] - UR[1]) + aF[2] * (URs[2] - UR[2]);

        double afac = aURs[0] + Sstar * aURs[1] + eRs * aURs[2];
        aSstar += fac * aURs[1];
        double aeRs = fac * aURs[2];

        aUR[2] += aeRs / rhoR;
        aWR[0] -= aeRs * UR[2] / (rhoR * rhoR);
        double aterm1 = aeRs * term2;
        double aterm2 = aeRs * term1;
        aSstar += aterm1 + aterm2;
        aWR[1] -= aterm1;
        aWR[2] += aterm2 / qR;
        double aqR = -aterm2 * pR / (qR * qR);

        aqR += afac / dR;
        double adR = -afac * qR / (dR * dR);
        aSR    += adR;
        aSstar -= adR;

        aWR[0] += aqR * dSR;
        double adSR = aqR * rhoR;
        aSR    += adSR;
        aWR[1] -= adSR;

        fvm_prim_to_cons_vjp(WR, gamma, aUR, aWR);
    }

    /* Backprop aSstar */
    if (clamped_lo) {
        aSL += aSstar;
    } else if (clamped_hi) {
        aSR += aSstar;
    } else if (denom_ok) {
        double anumS = aSstar / denS;
        double adenS = -aSstar * sstar_raw / denS;
        aWR[2] += anumS;
        aWL[2] -= anumS;
        aWL[0] += anumS * uL * dSL + adenS * dSL;
        aWL[1] += anumS * rhoL * (SL - 2.0 * uL) - adenS * rhoL;
        aSL    += anumS * rhoL * uL + adenS * rhoL;
        aWR[0] -= anumS * uR * dSR + adenS * dSR;
        aWR[1] -= anumS * rhoR * (SR - 2.0 * uR) - adenS * rhoR;
        aSR    -= anumS * rhoR * uR + adenS * rhoR;
    } else {
        aWL[1] += 0.5 * aSstar;
        aWR[1] += 0.5 * aSstar;
    }

    /* Backprop aSL, aSR through wave speeds */
    double acL = 0.0, acR = 0.0;
    if (sl_is_L) { aWL[1] += aSL; acL -= aSL; }
    else         { aWR[1] += aSL; acR -= aSL; }

    if (sr_is_L) { aWL[1] += aSR; acL += aSR; }
    else         { aWR[1] += aSR; acR += aSR; }

    aWL[2] += acL * 0.5 * cL / pL;
    aWL[0] -= acL * 0.5 * cL / rhoL;
    aWR[2] += acR * 0.5 * cR / pR;
    aWR[0] -= acR * 0.5 * cR / rhoR;
}

ulg_status_t ulg_mp_fvm_adjoint(
    const ulg_mp_fvm_config_t* cfg,
    const double* rho0,
    const double* u0,
    const double* p0,
    const double* dL_drho_out,
    const double* dL_du_out,
    const double* dL_dp_out,
    const double* dL_dE_out,
    double* rho_out,
    double* u_out,
    double* p_out,
    double* E_out,
    double* dL_drho0,
    double* dL_du0,
    double* dL_dp0
) {
    if (!cfg || !rho0 || !p0) return ULG_ERR_INVALID_ARG;
    uint32_t n_vars = 0u, N = 0u, ny = 0u, nz = 0u;
    double dy = 0.0, dz = 0.0, cfl_max = 0.0, rho_floor = 0.0, p_floor = 0.0;
    ulg_status_t vst = fvm_validate_config_and_mode(
        cfg, &n_vars, &N, &ny, &nz, &dy, &dz, &cfl_max, &rho_floor, &p_floor
    );
    if (vst != ULG_OK || n_vars != 3u) return ULG_ERR_INVALID_ARG;
    if (cfg->n_steps > 20000u) return ULG_ERR_CAPACITY;

    const double dx = cfg->dx, dt = cfg->dt, gamma = cfg->gamma;
    const double lam = dt / dx;
    const uint32_t bc = cfg->bc_mode;
    const uint32_t n_steps = cfg->n_steps;

    size_t tape_elems = 0u, tape_bytes = 0u;
    if (!mp_safe_mul_size((size_t)(n_steps + 1u), (size_t)N * 3u, &tape_elems) ||
        !mp_safe_mul_size(tape_elems, sizeof(double), &tape_bytes) ||
        tape_bytes > 256u * 1024u * 1024u) {
        return ULG_ERR_CAPACITY;
    }

    double* U_tape = (double*)malloc(tape_bytes);
    double* W      = (double*)malloc((size_t)N * 3u * sizeof(double));
    double* WL     = (double*)malloc((size_t)N * 3u * sizeof(double));
    double* WR     = (double*)malloc((size_t)N * 3u * sizeof(double));
    double* Ff     = (double*)malloc(((size_t)N + 1u) * 3u * sizeof(double));
    double* adj_U  = (double*)calloc((size_t)N * 3u, sizeof(double));
    double* adj_Up = (double*)calloc((size_t)N * 3u, sizeof(double));
    double* adj_W  = (double*)calloc((size_t)N * 3u, sizeof(double));
    double* adj_WL = (double*)calloc((size_t)N * 3u, sizeof(double));
    double* adj_WR = (double*)calloc((size_t)N * 3u, sizeof(double));
    double* adj_Ff = (double*)calloc(((size_t)N + 1u) * 3u, sizeof(double));
    if (!U_tape || !W || !WL || !WR || !Ff || !adj_U || !adj_Up || !adj_W || !adj_WL || !adj_WR || !adj_Ff) {
        free(U_tape); free(W); free(WL); free(WR); free(Ff);
        free(adj_U); free(adj_Up); free(adj_W); free(adj_WL); free(adj_WR); free(adj_Ff);
        return ULG_ERR_OOM;
    }

    /* Validate inputs & cotangents, populate initial U_tape[0] */
    for (uint32_t i = 0u; i < N; ++i) {
        double r = rho0[i], v = u0 ? u0[i] : 0.0, p = p0[i];
        if (!isfinite(r) || !isfinite(v) || !isfinite(p)) {
            goto fail_invalid;
        }
        if (!(r > rho_floor && p > p_floor)) {
            goto fail_envelope;
        }
        if ((dL_drho_out && !isfinite(dL_drho_out[i])) ||
            (dL_du_out   && !isfinite(dL_du_out[i])) ||
            (dL_dp_out   && !isfinite(dL_dp_out[i])) ||
            (dL_dE_out   && !isfinite(dL_dE_out[i]))) {
            goto fail_invalid;
        }
        double W0[3] = { r, v, p };
        fvm_prim_to_cons_1d(W0, gamma, &U_tape[3u * i]);
    }

    /* Forward sweep storing U_tape[0..n_steps] */
    for (uint32_t st = 0u; st < n_steps; ++st) {
        const double* U  = &U_tape[(size_t)st * N * 3u];
        double*       Un = &U_tape[(size_t)(st + 1u) * N * 3u];

        for (uint32_t i = 0u; i < N; ++i) {
            fvm_cons_to_prim_1d(&U[3u * i], gamma, &W[3u * i]);
            double rho = W[3u * i + 0u], u = W[3u * i + 1u], p = W[3u * i + 2u];
            if (!isfinite(rho) || !isfinite(u) || !isfinite(p) || !(rho > rho_floor) || !(p > p_floor)) {
                goto fail_envelope;
            }
            double cfl_i = (fabs(u) + sqrt(gamma * p / rho)) * lam;
            if (!isfinite(cfl_i) || cfl_i > cfl_max) goto fail_envelope;
        }
        for (uint32_t i = 0u; i < N; ++i) {
            uint32_t im = fvm_bc_idx((int64_t)i - 1, N, bc);
            uint32_t ip = fvm_bc_idx((int64_t)i + 1, N, bc);
            double wL0[3], wR0[3];
            for (int k = 0; k < 3; ++k) {
                double wc = W[3u * i + (uint32_t)k];
                double sl = fvm_vanleer(wc - W[3u * im + (uint32_t)k], W[3u * ip + (uint32_t)k] - wc);
                wL0[k] = wc - 0.5 * sl;
                wR0[k] = wc + 0.5 * sl;
            }
            if (wL0[0] < rho_floor) wL0[0] = rho_floor;
            if (wL0[2] < p_floor)   wL0[2] = p_floor;
            if (wR0[0] < rho_floor) wR0[0] = rho_floor;
            if (wR0[2] < p_floor)   wR0[2] = p_floor;
            double UL0[3], UR0[3], FL0[3], FR0[3], ULh[3], URh[3];
            fvm_prim_to_cons_1d(wL0, gamma, UL0);
            fvm_prim_to_cons_1d(wR0, gamma, UR0);
            fvm_euler_flux_1d(wL0, gamma, FL0);
            fvm_euler_flux_1d(wR0, gamma, FR0);
            for (int k = 0; k < 3; ++k) {
                double dF = 0.5 * lam * (FR0[k] - FL0[k]);
                ULh[k] = UL0[k] - dF;
                URh[k] = UR0[k] - dF;
            }
            if (ULh[0] > rho_floor && fvm_cons_p_1d(ULh, gamma) > p_floor) {
                fvm_cons_to_prim_1d(ULh, gamma, &WL[3u * i]);
            } else {
                memcpy(&WL[3u * i], &W[3u * i], 3u * sizeof(double));
            }
            if (URh[0] > rho_floor && fvm_cons_p_1d(URh, gamma) > p_floor) {
                fvm_cons_to_prim_1d(URh, gamma, &WR[3u * i]);
            } else {
                memcpy(&WR[3u * i], &W[3u * i], 3u * sizeof(double));
            }
        }
        for (uint32_t f = 0u; f <= N; ++f) {
            uint32_t iL = fvm_bc_idx((int64_t)f - 1, N, bc);
            uint32_t iR = fvm_bc_idx((int64_t)f, N, bc);
            double F2[3], F1[3];
            fvm_hllc_flux_1d(&WR[3u * iL], &WL[3u * iR], gamma, F2);
            fvm_hllc_flux_1d(&W[3u * iL], &W[3u * iR], gamma, F1);
            double thL = fvm_positivity_theta_1d(&U[3u * iL], -2.0 * lam, F1, F2, gamma, rho_floor, p_floor);
            double thR = fvm_positivity_theta_1d(&U[3u * iR],  2.0 * lam, F1, F2, gamma, rho_floor, p_floor);
            double th  = fmin(thL, thR);
            for (int k = 0; k < 3; ++k) Ff[3u * f + (uint32_t)k] = F1[k] + th * (F2[k] - F1[k]);
        }
        for (uint32_t i = 0u; i < N; ++i) {
            for (int k = 0; k < 3; ++k) {
                Un[3u * i + (uint32_t)k] = U[3u * i + (uint32_t)k]
                    - lam * (Ff[3u * (i + 1u) + (uint32_t)k] - Ff[3u * i + (uint32_t)k]);
            }
            if (!(Un[3u * i + 0u] > rho_floor && fvm_cons_p_1d(&Un[3u * i], gamma) > p_floor)) {
                goto fail_envelope;
            }
        }
    }

    /* Seed reverse-mode cotangent adj_U BEFORE writing outputs (pointer-aliasing safe) */
    {
        const double* Ufin = &U_tape[(size_t)n_steps * N * 3u];
        for (uint32_t i = 0u; i < N; ++i) {
            double aWf[3] = {
                dL_drho_out ? dL_drho_out[i] : 0.0,
                dL_du_out   ? dL_du_out[i]   : 0.0,
                dL_dp_out   ? dL_dp_out[i]   : 0.0
            };
            fvm_cons_to_prim_vjp(&Ufin[3u * i], gamma, aWf, &adj_U[3u * i]);
            if (dL_dE_out) adj_U[3u * i + 2u] += dL_dE_out[i];
        }
        for (uint32_t i = 0u; i < N; ++i) {
            double Wf[3];
            fvm_cons_to_prim_1d(&Ufin[3u * i], gamma, Wf);
            if (rho_out) rho_out[i] = Wf[0];
            if (u_out)   u_out[i]   = Wf[1];
            if (p_out)   p_out[i]   = Wf[2];
            if (E_out)   E_out[i]   = Ufin[3u * i + 2u];
        }
    }

    /* Reverse sweep from st = n_steps - 1 down to 0 */
    for (int64_t st = (int64_t)n_steps - 1; st >= 0; --st) {
        const double* U = &U_tape[(size_t)st * N * 3u];

        /* Recompute forward intermediates for step st */
        for (uint32_t i = 0u; i < N; ++i) {
            fvm_cons_to_prim_1d(&U[3u * i], gamma, &W[3u * i]);
        }
        for (uint32_t i = 0u; i < N; ++i) {
            uint32_t im = fvm_bc_idx((int64_t)i - 1, N, bc);
            uint32_t ip = fvm_bc_idx((int64_t)i + 1, N, bc);
            double wL0[3], wR0[3];
            for (int k = 0; k < 3; ++k) {
                double wc = W[3u * i + (uint32_t)k];
                double sl = fvm_vanleer(wc - W[3u * im + (uint32_t)k], W[3u * ip + (uint32_t)k] - wc);
                wL0[k] = wc - 0.5 * sl;
                wR0[k] = wc + 0.5 * sl;
            }
            if (wL0[0] < rho_floor) wL0[0] = rho_floor;
            if (wL0[2] < p_floor)   wL0[2] = p_floor;
            if (wR0[0] < rho_floor) wR0[0] = rho_floor;
            if (wR0[2] < p_floor)   wR0[2] = p_floor;
            double UL0[3], UR0[3], FL0[3], FR0[3], ULh[3], URh[3];
            fvm_prim_to_cons_1d(wL0, gamma, UL0);
            fvm_prim_to_cons_1d(wR0, gamma, UR0);
            fvm_euler_flux_1d(wL0, gamma, FL0);
            fvm_euler_flux_1d(wR0, gamma, FR0);
            for (int k = 0; k < 3; ++k) {
                double dF = 0.5 * lam * (FR0[k] - FL0[k]);
                ULh[k] = UL0[k] - dF;
                URh[k] = UR0[k] - dF;
            }
            if (ULh[0] > rho_floor && fvm_cons_p_1d(ULh, gamma) > p_floor) {
                fvm_cons_to_prim_1d(ULh, gamma, &WL[3u * i]);
            } else {
                memcpy(&WL[3u * i], &W[3u * i], 3u * sizeof(double));
            }
            if (URh[0] > rho_floor && fvm_cons_p_1d(URh, gamma) > p_floor) {
                fvm_cons_to_prim_1d(URh, gamma, &WR[3u * i]);
            } else {
                memcpy(&WR[3u * i], &W[3u * i], 3u * sizeof(double));
            }
        }

        memcpy(adj_Up, adj_U, (size_t)N * 3u * sizeof(double));
        memset(adj_W,  0, (size_t)N * 3u * sizeof(double));
        memset(adj_WL, 0, (size_t)N * 3u * sizeof(double));
        memset(adj_WR, 0, (size_t)N * 3u * sizeof(double));
        memset(adj_Ff, 0, ((size_t)N + 1u) * 3u * sizeof(double));

        /* Stage E adjoint: Un[i] = U[i] - lam * (Ff[i+1] - Ff[i]) */
        for (uint32_t f = 0u; f <= N; ++f) {
            for (int k = 0; k < 3; ++k) {
                double af = 0.0;
                if (f < N)  af += lam * adj_U[3u * f + (uint32_t)k];
                if (f > 0u) af -= lam * adj_U[3u * (f - 1u) + (uint32_t)k];
                adj_Ff[3u * f + (uint32_t)k] = af;
            }
        }

        /* Stage D adjoint: HLLC face fluxes + active positivity limiter theta VJP */
        for (uint32_t f = 0u; f <= N; ++f) {
            uint32_t iL = fvm_bc_idx((int64_t)f - 1, N, bc);
            uint32_t iR = fvm_bc_idx((int64_t)f, N, bc);
            double F2[3], F1[3];
            fvm_hllc_flux_1d(&WR[3u * iL], &WL[3u * iR], gamma, F2);
            fvm_hllc_flux_1d(&W[3u * iL], &W[3u * iR], gamma, F1);
            double thL = fvm_positivity_theta_1d(&U[3u * iL], -2.0 * lam, F1, F2, gamma, rho_floor, p_floor);
            double thR = fvm_positivity_theta_1d(&U[3u * iR],  2.0 * lam, F1, F2, gamma, rho_floor, p_floor);
            double th  = fmin(thL, thR);
            double aF2[3] = { th * adj_Ff[3u*f+0u], th * adj_Ff[3u*f+1u], th * adj_Ff[3u*f+2u] };
            double aF1[3] = { (1.0-th) * adj_Ff[3u*f+0u], (1.0-th) * adj_Ff[3u*f+1u], (1.0-th) * adj_Ff[3u*f+2u] };
            if (th > 0.0 && th < 1.0) {
                double a_th = adj_Ff[3u*f+0u] * (F2[0] - F1[0])
                            + adj_Ff[3u*f+1u] * (F2[1] - F1[1])
                            + adj_Ff[3u*f+2u] * (F2[2] - F1[2]);
                if (thL < thR - 1e-14) {
                    fvm_positivity_theta_1d_vjp(
                        &U[3u * iL], -2.0 * lam, F1, F2, gamma, rho_floor, p_floor,
                        a_th, &adj_Up[3u * iL], aF1, aF2
                    );
                } else if (thR < thL - 1e-14) {
                    fvm_positivity_theta_1d_vjp(
                        &U[3u * iR],  2.0 * lam, F1, F2, gamma, rho_floor, p_floor,
                        a_th, &adj_Up[3u * iR], aF1, aF2
                    );
                } else {
                    fvm_positivity_theta_1d_vjp(
                        &U[3u * iL], -2.0 * lam, F1, F2, gamma, rho_floor, p_floor,
                        0.5 * a_th, &adj_Up[3u * iL], aF1, aF2
                    );
                    fvm_positivity_theta_1d_vjp(
                        &U[3u * iR],  2.0 * lam, F1, F2, gamma, rho_floor, p_floor,
                        0.5 * a_th, &adj_Up[3u * iR], aF1, aF2
                    );
                }
            }
            if (th > 0.0) {
                fvm_hllc_flux_vjp(&WR[3u * iL], &WL[3u * iR], gamma, aF2, &adj_WR[3u * iL], &adj_WL[3u * iR]);
            }
            if (th < 1.0) {
                fvm_hllc_flux_vjp(&W[3u * iL], &W[3u * iR], gamma, aF1, &adj_W[3u * iL], &adj_W[3u * iR]);
            }
        }

        /* Stage C + B adjoint: MUSCL-Hancock predictor + Van Leer slopes */
        for (uint32_t i = 0u; i < N; ++i) {
            uint32_t im = fvm_bc_idx((int64_t)i - 1, N, bc);
            uint32_t ip = fvm_bc_idx((int64_t)i + 1, N, bc);
            double dl[3], dr[3], wL0_raw[3], wR0_raw[3], wL0[3], wR0[3];
            for (int k = 0; k < 3; ++k) {
                double wc = W[3u * i + (uint32_t)k];
                dl[k] = wc - W[3u * im + (uint32_t)k];
                dr[k] = W[3u * ip + (uint32_t)k] - wc;
                double sl = fvm_vanleer(dl[k], dr[k]);
                wL0_raw[k] = wc - 0.5 * sl;
                wR0_raw[k] = wc + 0.5 * sl;
                wL0[k] = wL0_raw[k];
                wR0[k] = wR0_raw[k];
            }
            int clamp_L0 = (wL0[0] < rho_floor), clamp_L2 = (wL0[2] < p_floor);
            int clamp_R0 = (wR0[0] < rho_floor), clamp_R2 = (wR0[2] < p_floor);
            if (clamp_L0) wL0[0] = rho_floor;
            if (clamp_L2) wL0[2] = p_floor;
            if (clamp_R0) wR0[0] = rho_floor;
            if (clamp_R2) wR0[2] = p_floor;

            double UL0[3], UR0[3], FL0[3], FR0[3], ULh[3], URh[3];
            fvm_prim_to_cons_1d(wL0, gamma, UL0);
            fvm_prim_to_cons_1d(wR0, gamma, UR0);
            fvm_euler_flux_1d(wL0, gamma, FL0);
            fvm_euler_flux_1d(wR0, gamma, FR0);
            for (int k = 0; k < 3; ++k) {
                double dF = 0.5 * lam * (FR0[k] - FL0[k]);
                ULh[k] = UL0[k] - dF;
                URh[k] = UR0[k] - dF;
            }
            int okL = (ULh[0] > rho_floor && fvm_cons_p_1d(ULh, gamma) > p_floor);
            int okR = (URh[0] > rho_floor && fvm_cons_p_1d(URh, gamma) > p_floor);

            double aULh[3] = { 0.0, 0.0, 0.0 };
            double aURh[3] = { 0.0, 0.0, 0.0 };
            if (okL) {
                fvm_cons_to_prim_vjp(ULh, gamma, &adj_WL[3u * i], aULh);
            } else {
                for (int k = 0; k < 3; ++k) adj_W[3u * i + (uint32_t)k] += adj_WL[3u * i + (uint32_t)k];
            }
            if (okR) {
                fvm_cons_to_prim_vjp(URh, gamma, &adj_WR[3u * i], aURh);
            } else {
                for (int k = 0; k < 3; ++k) adj_W[3u * i + (uint32_t)k] += adj_WR[3u * i + (uint32_t)k];
            }

            double awL0[3] = { 0.0, 0.0, 0.0 };
            double awR0[3] = { 0.0, 0.0, 0.0 };
            double aFL0[3], aFR0[3];
            for (int k = 0; k < 3; ++k) {
                double adF = -(aULh[k] + aURh[k]);
                aFR0[k] =  0.5 * lam * adF;
                aFL0[k] = -0.5 * lam * adF;
            }
            fvm_prim_to_cons_vjp(wL0, gamma, aULh, awL0);
            fvm_prim_to_cons_vjp(wR0, gamma, aURh, awR0);
            fvm_euler_flux_vjp(wL0, gamma, aFL0, awL0);
            fvm_euler_flux_vjp(wR0, gamma, aFR0, awR0);
            if (clamp_L0) awL0[0] = 0.0;
            if (clamp_L2) awL0[2] = 0.0;
            if (clamp_R0) awR0[0] = 0.0;
            if (clamp_R2) awR0[2] = 0.0;

            for (int k = 0; k < 3; ++k) {
                adj_W[3u * i + (uint32_t)k] += awL0[k] + awR0[k];
                double asl = 0.5 * (awR0[k] - awL0[k]);
                if (((dl[k] > 0.0 && dr[k] > 0.0) || (dl[k] < 0.0 && dr[k] < 0.0)) &&
                    fabs(dl[k] + dr[k]) > 1e-30) {
                    double s = dl[k] + dr[k];
                    double inv_s2 = 1.0 / (s * s);
                    double adl = asl * (2.0 * dr[k] * dr[k] * inv_s2);
                    double adr = asl * (2.0 * dl[k] * dl[k] * inv_s2);
                    adj_W[3u * i  + (uint32_t)k] += adl - adr;
                    adj_W[3u * im + (uint32_t)k] -= adl;
                    adj_W[3u * ip + (uint32_t)k] += adr;
                }
            }
        }

        /* Stage A adjoint: W[i] = cons_to_prim(U[i]) */
        for (uint32_t i = 0u; i < N; ++i) {
            fvm_cons_to_prim_vjp(&U[3u * i], gamma, &adj_W[3u * i], &adj_Up[3u * i]);
        }
        memcpy(adj_U, adj_Up, (size_t)N * 3u * sizeof(double));
    }

    /* Final VJP from initial conservative U0 -> initial primitive (reconstructed from U_tape[0]) */
    for (uint32_t i = 0u; i < N; ++i) {
        double W0[3];
        fvm_cons_to_prim_1d(&U_tape[3u * i], gamma, W0);
        double aW0[3] = { 0.0, 0.0, 0.0 };
        fvm_prim_to_cons_vjp(W0, gamma, &adj_U[3u * i], aW0);
        if (dL_drho0) dL_drho0[i] = aW0[0];
        if (dL_du0)   dL_du0[i]   = aW0[1];
        if (dL_dp0)   dL_dp0[i]   = aW0[2];
    }

    free(U_tape); free(W); free(WL); free(WR); free(Ff);
    free(adj_U); free(adj_Up); free(adj_W); free(adj_WL); free(adj_WR); free(adj_Ff);
    return ULG_OK;

fail_invalid:
    free(U_tape); free(W); free(WL); free(WR); free(Ff);
    free(adj_U); free(adj_Up); free(adj_W); free(adj_WL); free(adj_WR); free(adj_Ff);
    return ULG_ERR_INVALID_ARG;

fail_envelope:
    free(U_tape); free(W); free(WL); free(WR); free(Ff);
    free(adj_U); free(adj_Up); free(adj_W); free(adj_WL); free(adj_WR); free(adj_Ff);
    return ULG_ERR_ENVELOPE_EXIT;
}

/* ============================================================================
 * Solver 2: 6-Group Delayed-Precursor Point/1D Multigroup Neutronics
 * ========================================================================== */

void ulg_mp_neutronics_config_init(
    ulg_mp_neutronics_config_t* cfg,
    uint32_t n_cells,
    uint32_t n_energy_groups
) {
    if (!cfg) return;
    memset(cfg, 0, sizeof(*cfg));
    uint32_t G = (n_energy_groups >= 1u && n_energy_groups <= ULG_MP_NUC_MAX_GROUPS)
                     ? n_energy_groups
                     : 2u;
    cfg->n_cells          = (n_cells >= 1u) ? n_cells : 1u;
    cfg->n_energy_groups  = G;
    cfg->n_steps          = 100u;
    cfg->bc_mode          = 0u;
    cfg->mode             = ULG_MP_NUC_MODE_TRANSIENT;
    cfg->use_keff_scaling = 1u;
    cfg->max_power_iters  = 2000u;
    cfg->dx               = 5.0;
    cfg->dt               = 1.0;
    cfg->keff_tol         = 1e-14;

    /* Canonical U-235 6-group delayed neutron precursors (Keepin) */
    const double beta6[6] = { 0.000215, 0.001424, 0.001274, 0.002568, 0.000748, 0.000273 };
    const double lam6[6]  = { 0.0124,   0.0305,   0.111,    0.301,    1.14,     3.01     };
    for (uint32_t i = 0u; i < ULG_MP_NUC_PREC_GROUPS; ++i) {
        cfg->beta[i]   = beta6[i];
        cfg->lambda[i] = lam6[i];
    }

    if (G == 2u) {
        /* Standard 2-group PWR/LWR benchmark cross-sections [cm, cm^-1] */
        cfg->D[0]          = 1.40;
        cfg->D[1]          = 0.40;
        cfg->sigma_t[0]    = 0.028; /* sigma_a1=0.010, sigma_1->2=0.018 */
        cfg->sigma_t[1]    = 0.085; /* sigma_a2=0.085 */
        cfg->nu_sigma_f[0] = 0.006;
        cfg->nu_sigma_f[1] = 0.135;
        cfg->chi[0]        = 1.0;
        cfg->chi[1]        = 0.0;
        cfg->sigma_s[0u * 6u + 1u] = 0.018;
        cfg->inv_v[0]      = 1.0 / 1.0e7;
        cfg->inv_v[1]      = 1.0 / 2.2e5;
    } else {
        /* 6-group fast-to-thermal cross-sections matching test_phase2_facilities.c */
        const double D6[6]      = { 1.80, 1.35, 1.05, 0.85, 0.55, 0.35 };
        const double sig_t6[6]  = { 0.16, 0.22, 0.28, 0.34, 0.45, 0.62 };
        const double nusigf6[6] = { 0.012, 0.008, 0.015, 0.032, 0.075, 0.195 };
        const double chi6[6]    = { 0.58, 0.32, 0.08, 0.02, 0.00, 0.00 };
        const double inv_v6[6]  = { 1e-8, 5e-8, 2e-7, 8e-7, 2e-6, 4.5e-6 };
        for (uint32_t g = 0u; g < G; ++g) {
            cfg->D[g]          = D6[g];
            cfg->sigma_t[g]    = sig_t6[g];
            cfg->nu_sigma_f[g] = nusigf6[g];
            cfg->chi[g]        = chi6[g];
            cfg->inv_v[g]      = inv_v6[g];
            cfg->sigma_s[g * 6u + g] = sig_t6[g] * 0.55;
            if (g + 1u < G) {
                cfg->sigma_s[g * 6u + (g + 1u)] = sig_t6[g] * 0.38;
            }
        }
    }
}

/* Small dense GxG (G <= 6) pivoted Gaussian elimination solving M * X = RHS (multiple RHS cols) */
static int nuc_solve_small_mat(uint32_t G, double M[6][6], double RHS[6][6], uint32_t n_rhs) {
    double a[6][12];
    for (uint32_t i = 0u; i < G; ++i) {
        for (uint32_t j = 0u; j < G; ++j) a[i][j] = M[i][j];
        for (uint32_t j = 0u; j < n_rhs; ++j) a[i][G + j] = RHS[i][j];
    }
    for (uint32_t col = 0u; col < G; ++col) {
        uint32_t piv = col;
        double best = fabs(a[col][col]);
        for (uint32_t r = col + 1u; r < G; ++r) {
            double v = fabs(a[r][col]);
            if (v > best) { best = v; piv = r; }
        }
        if (!(best > 1e-30) || !isfinite(best)) return 0;
        if (piv != col) {
            for (uint32_t j = col; j < G + n_rhs; ++j) {
                double t = a[col][j]; a[col][j] = a[piv][j]; a[piv][j] = t;
            }
        }
        double inv = 1.0 / a[col][col];
        for (uint32_t r = col + 1u; r < G; ++r) {
            double f = a[r][col] * inv;
            for (uint32_t j = col; j < G + n_rhs; ++j) a[r][j] -= f * a[col][j];
        }
    }
    for (int i = (int)G - 1; i >= 0; --i) {
        double inv = 1.0 / a[i][i];
        for (uint32_t k = 0u; k < n_rhs; ++k) {
            double s = a[i][G + k];
            for (uint32_t j = (uint32_t)i + 1u; j < G; ++j) s -= a[i][j] * RHS[j][k];
            RHS[i][k] = s * inv;
        }
    }
    return 1;
}

/* Exact O(N) scalar tridiagonal solver (Marshak vacuum / reflective / periodic via Sherman-Morrison) */
static int nuc_solve_tridiag_scalar(
    uint32_t N,
    uint32_t bc_mode,
    double diag_int,
    double diag_bnd,
    double off,
    const double* rhs,
    double* x_out
) {
    if (N == 1u) {
        if (!(fabs(diag_int) > 1e-30)) return 0;
        x_out[0] = rhs[0] / diag_int;
        return 1;
    }
    double* cp = (double*)malloc((size_t)N * sizeof(double));
    double* dp = (double*)malloc((size_t)N * sizeof(double));
    if (!cp || !dp) { free(cp); free(dp); return 0; }

    if (bc_mode != 1u || N == 2u) {
        double b0 = (bc_mode == 1u) ? diag_int : diag_bnd;
        double c_off = (bc_mode == 1u && N == 2u) ? (2.0 * off) : off;
        if (!(fabs(b0) > 1e-30)) { free(cp); free(dp); return 0; }
        cp[0] = c_off / b0;
        dp[0] = rhs[0] / b0;
        for (uint32_t i = 1u; i < N; ++i) {
            double bi = (i + 1u == N && bc_mode != 1u) ? diag_bnd : diag_int;
            double ai = c_off;
            double denom = bi - ai * cp[i - 1u];
            if (!(fabs(denom) > 1e-30)) { free(cp); free(dp); return 0; }
            cp[i] = (i + 1u < N) ? (c_off / denom) : 0.0;
            dp[i] = (rhs[i] - ai * dp[i - 1u]) / denom;
        }
        x_out[N - 1u] = dp[N - 1u];
        for (int64_t i = (int64_t)N - 2; i >= 0; --i) {
            x_out[i] = dp[i] - cp[i] * x_out[i + 1];
        }
        free(cp); free(dp);
        return 1;
    }

    /* Periodic tridiagonal via Sherman-Morrison: A = T + u v^T with u=[g,0..0,off], v=[1,0..0,off/g] */
    double gamma_sm = -diag_int;
    double* y = (double*)malloc((size_t)N * sizeof(double));
    double* z = (double*)malloc((size_t)N * sizeof(double));
    if (!y || !z) { free(cp); free(dp); free(y); free(z); return 0; }

    /* Solve T*y = rhs and T*z = u in one Thomas factorization */
    double b0 = diag_int - gamma_sm;
    double bN = diag_int - (off * off) / gamma_sm;
    cp[0] = off / b0;
    dp[0] = rhs[0] / b0;
    z[0]  = gamma_sm / b0;
    for (uint32_t i = 1u; i < N; ++i) {
        double bi = (i + 1u == N) ? bN : diag_int;
        double denom = bi - off * cp[i - 1u];
        if (!(fabs(denom) > 1e-30)) { free(cp); free(dp); free(y); free(z); return 0; }
        cp[i] = (i + 1u < N) ? (off / denom) : 0.0;
        dp[i] = (rhs[i] - off * dp[i - 1u]) / denom;
        double ui = (i + 1u == N) ? off : 0.0;
        z[i]  = (ui - off * z[i - 1u]) / denom;
    }
    y[N - 1u] = dp[N - 1u];
    for (int64_t i = (int64_t)N - 2; i >= 0; --i) {
        y[i] = dp[i] - cp[i] * y[i + 1];
        z[i] = z[i]  - cp[i] * z[i + 1];
    }
    double vdoty = y[0] + (off / gamma_sm) * y[N - 1u];
    double vdotz = z[0] + (off / gamma_sm) * z[N - 1u];
    double factor = vdoty / (1.0 + vdotz);
    for (uint32_t i = 0u; i < N; ++i) x_out[i] = y[i] - factor * z[i];

    free(cp); free(dp); free(y); free(z);
    return 1;
}

/* Exact direct Block-Tridiagonal Thomas Solver for coupled N x G (G <= 6) implicit transient step */
static int nuc_solve_block_tridiag(
    uint32_t N,
    uint32_t G,
    uint32_t bc_mode,
    const double B_int[6][6],
    const double B_bnd[6][6],
    const double off_diag[6],
    const double* rhs_all,
    double* x_all
) {
    if (N == 1u) {
        double M[6][6], R[6][6];
        for (uint32_t g = 0u; g < G; ++g) {
            for (uint32_t gp = 0u; gp < G; ++gp) M[g][gp] = B_int[g][gp];
            R[g][0] = rhs_all[g];
        }
        if (!nuc_solve_small_mat(G, M, R, 1u)) return 0;
        for (uint32_t g = 0u; g < G; ++g) x_all[g] = R[g][0];
        return 1;
    }

    typedef double mat6_t[6][6];
    typedef double vec6_t[6];

    mat6_t* C_prime = (mat6_t*)calloc((size_t)N, sizeof(mat6_t));
    vec6_t* d_prime = (vec6_t*)calloc((size_t)N, sizeof(vec6_t));
    if (!C_prime || !d_prime) {
        free(C_prime); free(d_prime);
        return 0;
    }

    if (bc_mode != 1u || N == 2u) {
        double off_scale = (bc_mode == 1u && N == 2u) ? 2.0 : 1.0;
        for (uint32_t c = 0u; c < N; ++c) {
            double B_cur[6][6];
            const double (*B_src)[6] = ((c == 0u || c + 1u == N) && bc_mode != 1u) ? B_bnd : B_int;
            for (uint32_t r = 0u; r < G; ++r) {
                for (uint32_t col = 0u; col < G; ++col) {
                    B_cur[r][col] = B_src[r][col];
                    if (c > 0u) {
                        B_cur[r][col] -= (off_scale * off_diag[r]) * C_prime[c - 1u][r][col];
                    }
                }
            }
            double RHS_block[6][6];
            memset(RHS_block, 0, sizeof(RHS_block));
            for (uint32_t r = 0u; r < G; ++r) {
                RHS_block[r][0] = rhs_all[(size_t)c * G + r];
                if (c > 0u) RHS_block[r][0] -= (off_scale * off_diag[r]) * d_prime[c - 1u][r];
            }
            if (c + 1u < N) {
                /* Solve B_cur * [d_prime, C_prime] = [rhs_mod, C_c] */
                double rhs_d[6][6];
                memset(rhs_d, 0, sizeof(rhs_d));
                for (uint32_t r = 0u; r < G; ++r) rhs_d[r][0] = RHS_block[r][0];
                double C_rhs[6][6];
                memset(C_rhs, 0, sizeof(C_rhs));
                for (uint32_t r = 0u; r < G; ++r) C_rhs[r][r] = off_scale * off_diag[r];
                if (!nuc_solve_small_mat(G, B_cur, rhs_d, 1u) ||
                    !nuc_solve_small_mat(G, B_cur, C_rhs, G)) {
                    free(C_prime); free(d_prime);
                    return 0;
                }
                for (uint32_t r = 0u; r < G; ++r) {
                    d_prime[c][r] = rhs_d[r][0];
                    for (uint32_t col = 0u; col < G; ++col) C_prime[c][r][col] = C_rhs[r][col];
                }
            } else {
                if (!nuc_solve_small_mat(G, B_cur, RHS_block, 1u)) {
                    free(C_prime); free(d_prime);
                    return 0;
                }
                for (uint32_t r = 0u; r < G; ++r) d_prime[c][r] = RHS_block[r][0];
            }
        }
        for (uint32_t r = 0u; r < G; ++r) x_all[(size_t)(N - 1u) * G + r] = d_prime[N - 1u][r];
        for (int64_t c = (int64_t)N - 2; c >= 0; --c) {
            for (uint32_t r = 0u; r < G; ++r) {
                double s = d_prime[c][r];
                for (uint32_t col = 0u; col < G; ++col) {
                    s -= C_prime[c][r][col] * x_all[(size_t)(c + 1) * G + col];
                }
                x_all[(size_t)c * G + r] = s;
            }
        }
        free(C_prime); free(d_prime);
        return 1;
    }

    /* Periodic block-tridiagonal via Woodbury/Sherman-Morrison on G boundary couplings */
    double B0_mod[6][6], BN_mod[6][6];
    for (uint32_t r = 0u; r < G; ++r) {
        for (uint32_t col = 0u; col < G; ++col) {
            B0_mod[r][col] = B_int[r][col];
            BN_mod[r][col] = B_int[r][col];
        }
        B0_mod[r][r] -= off_diag[r];
        BN_mod[r][r] -= off_diag[r];
    }
    /* Factor modified non-periodic system T_mod */
    mat6_t* Z_sol = (mat6_t*)calloc((size_t)N, sizeof(mat6_t));
    double* y_sol = (double*)calloc((size_t)N * G, sizeof(double));
    if (!Z_sol || !y_sol) { free(C_prime); free(d_prime); free(Z_sol); free(y_sol); return 0; }

    for (uint32_t c = 0u; c < N; ++c) {
        double B_cur[6][6];
        const double (*B_src)[6] = (c == 0u)
            ? (const double (*)[6])B0_mod
            : ((c + 1u == N) ? (const double (*)[6])BN_mod : B_int);
        for (uint32_t r = 0u; r < G; ++r) {
            for (uint32_t col = 0u; col < G; ++col) {
                B_cur[r][col] = B_src[r][col];
                if (c > 0u) B_cur[r][col] -= off_diag[r] * C_prime[c - 1u][r][col];
            }
        }
        double rhs_y[6][6], rhs_z[6][6], rhs_c[6][6];
        memset(rhs_y, 0, sizeof(rhs_y));
        memset(rhs_z, 0, sizeof(rhs_z));
        memset(rhs_c, 0, sizeof(rhs_c));
        for (uint32_t r = 0u; r < G; ++r) {
            rhs_y[r][0] = rhs_all[(size_t)c * G + r] - (c > 0u ? off_diag[r] * d_prime[c - 1u][r] : 0.0);
            if (c == 0u || c + 1u == N) rhs_z[r][r] = off_diag[r];
            if (c > 0u) {
                for (uint32_t col = 0u; col < G; ++col) rhs_z[r][col] -= off_diag[r] * Z_sol[c - 1u][r][col];
            }
            if (c + 1u < N) rhs_c[r][r] = off_diag[r];
        }
        if (!nuc_solve_small_mat(G, B_cur, rhs_y, 1u) ||
            !nuc_solve_small_mat(G, B_cur, rhs_z, G) ||
            (c + 1u < N && !nuc_solve_small_mat(G, B_cur, rhs_c, G))) {
            free(C_prime); free(d_prime); free(Z_sol); free(y_sol);
            return 0;
        }
        for (uint32_t r = 0u; r < G; ++r) {
            d_prime[c][r] = rhs_y[r][0];
            for (uint32_t col = 0u; col < G; ++col) {
                Z_sol[c][r][col] = rhs_z[r][col];
                if (c + 1u < N) C_prime[c][r][col] = rhs_c[r][col];
            }
        }
    }
    for (uint32_t r = 0u; r < G; ++r) y_sol[(size_t)(N - 1u) * G + r] = d_prime[N - 1u][r];
    for (int64_t c = (int64_t)N - 2; c >= 0; --c) {
        for (uint32_t r = 0u; r < G; ++r) {
            double sy = d_prime[c][r];
            for (uint32_t col = 0u; col < G; ++col) {
                sy -= C_prime[c][r][col] * y_sol[(size_t)(c + 1) * G + col];
                for (uint32_t k = 0u; k < G; ++k) {
                    Z_sol[c][r][k] -= C_prime[c][r][col] * Z_sol[c + 1][col][k];
                }
            }
            y_sol[(size_t)c * G + r] = sy;
        }
    }
    /* Solve (I + V^T Z) w = V^T y where V^T x = x_0 + x_{N-1} */
    double Wmat[6][6], Wrhs[6][6];
    memset(Wmat, 0, sizeof(Wmat));
    memset(Wrhs, 0, sizeof(Wrhs));
    for (uint32_t r = 0u; r < G; ++r) {
        Wmat[r][r] = 1.0;
        Wrhs[r][0] = y_sol[r] + y_sol[(size_t)(N - 1u) * G + r];
        for (uint32_t col = 0u; col < G; ++col) {
            Wmat[r][col] += Z_sol[0][r][col] + Z_sol[N - 1u][r][col];
        }
    }
    if (!nuc_solve_small_mat(G, Wmat, Wrhs, 1u)) {
        free(C_prime); free(d_prime); free(Z_sol); free(y_sol);
        return 0;
    }
    for (uint32_t c = 0u; c < N; ++c) {
        for (uint32_t r = 0u; r < G; ++r) {
            double corr = 0.0;
            for (uint32_t k = 0u; k < G; ++k) corr += Z_sol[c][r][k] * Wrhs[k][0];
            x_all[(size_t)c * G + r] = y_sol[(size_t)c * G + r] - corr;
        }
    }
    free(C_prime); free(d_prime); free(Z_sol); free(y_sol);
    return 1;
}

static ulg_status_t nuc_solve_eigenvalue(
    const ulg_mp_neutronics_config_t* cfg,
    double* phi_eig,
    double* out_keff,
    double* out_kres,
    uint32_t* out_iters
) {
    const uint32_t N = cfg->n_cells;
    const uint32_t G = cfg->n_energy_groups;
    const double dx = cfg->dx;
    const double inv_dx2 = 1.0 / (dx * dx);
    const uint32_t max_it = (cfg->max_power_iters > 0u) ? cfg->max_power_iters : 2000u;
    const double tol = (cfg->keff_tol > 0.0) ? cfg->keff_tol : 1e-14;

    double* fiss_cell = (double*)calloc((size_t)N, sizeof(double));
    double* rhs_g     = (double*)calloc((size_t)N, sizeof(double));
    double* sol_g     = (double*)calloc((size_t)N, sizeof(double));
    if (!fiss_cell || !rhs_g || !sol_g) {
        free(fiss_cell); free(rhs_g); free(sol_g);
        return ULG_ERR_OOM;
    }

    for (uint32_t c = 0u; c < N; ++c) {
        for (uint32_t g = 0u; g < G; ++g) phi_eig[(size_t)c * G + g] = 1.0;
    }

    double k_eff = 1.0, k_res = 1.0;
    uint32_t it_used = 0u;
    int converged = 0;

    for (uint32_t it = 0u; it < max_it; ++it) {
        it_used = it + 1u;
        double f_old = 0.0;
        for (uint32_t c = 0u; c < N; ++c) {
            double fc = 0.0;
            for (uint32_t g = 0u; g < G; ++g) fc += cfg->nu_sigma_f[g] * phi_eig[(size_t)c * G + g];
            fiss_cell[c] = fc;
            f_old += fc;
        }
        if (!(f_old > 1e-30)) {
            free(fiss_cell); free(rhs_g); free(sol_g);
            return ULG_ERR_ENVELOPE_EXIT;
        }

        /* Fast-to-thermal Gauss-Seidel group solves (exact tridiagonal per group) */
        for (uint32_t g = 0u; g < G; ++g) {
            double sig_r = cfg->sigma_t[g] - cfg->sigma_s[g * 6u + g];
            double leak  = (N > 1u) ? (cfg->D[g] * inv_dx2) : 0.0;
            double diag_int = sig_r + 2.0 * leak;
            double diag_bnd = sig_r + ((cfg->bc_mode == 0u) ? (2.0 * leak + 0.5 / dx)
                                     : (cfg->bc_mode == 2u) ? (1.0 * leak)
                                     : (2.0 * leak));
            for (uint32_t c = 0u; c < N; ++c) {
                double scat = 0.0;
                for (uint32_t gp = 0u; gp < G; ++gp) {
                    if (gp != g) scat += cfg->sigma_s[gp * 6u + g] * phi_eig[(size_t)c * G + gp];
                }
                rhs_g[c] = scat + (cfg->chi[g] / k_eff) * fiss_cell[c];
            }
            if (!nuc_solve_tridiag_scalar(N, cfg->bc_mode, diag_int, diag_bnd, -leak, rhs_g, sol_g)) {
                free(fiss_cell); free(rhs_g); free(sol_g);
                return ULG_ERR_ENVELOPE_EXIT;
            }
            for (uint32_t c = 0u; c < N; ++c) {
                phi_eig[(size_t)c * G + g] = (sol_g[c] > 0.0) ? sol_g[c] : 0.0;
            }
        }

        double f_new = 0.0;
        for (uint32_t c = 0u; c < N; ++c) {
            for (uint32_t g = 0u; g < G; ++g) {
                f_new += cfg->nu_sigma_f[g] * phi_eig[(size_t)c * G + g];
            }
        }
        if (!(f_new > 1e-30) || !isfinite(f_new)) {
            free(fiss_cell); free(rhs_g); free(sol_g);
            return ULG_ERR_ENVELOPE_EXIT;
        }
        double k_next = k_eff * (f_new / f_old);
        k_res = fabs(k_next - k_eff);
        k_eff = k_next;
        double norm = (double)N / f_new;
        double max_f_diff = 0.0;
        for (uint32_t c = 0u; c < N; ++c) {
            double fc_new = 0.0;
            for (uint32_t g = 0u; g < G; ++g) {
                phi_eig[(size_t)c * G + g] *= norm;
                fc_new += cfg->nu_sigma_f[g] * phi_eig[(size_t)c * G + g];
            }
            double df = fabs(fc_new - fiss_cell[c]) / fmax(fabs(fc_new), 1e-30);
            if (df > max_f_diff) max_f_diff = df;
        }
        if (k_res <= tol && max_f_diff <= fmax(tol * 10.0, 1e-13) && it >= 2u) {
            converged = 1;
            break;
        }
    }

    free(fiss_cell); free(rhs_g); free(sol_g);
    if (!converged || !isfinite(k_eff) || !(k_eff > 0.0) || !isfinite(k_res)) {
        return ULG_ERR_ENVELOPE_EXIT;
    }
    *out_keff  = k_eff;
    *out_kres  = k_res;
    *out_iters = it_used;
    return ULG_OK;
}

#ifdef __APPLE__
static bool nuc_metal_ds_in_range(
    const ulg_mp_neutronics_config_t* cfg,
    const double* phi,
    const double* precursors
) {
    const uint32_t N = cfg->n_cells;
    const uint32_t G = cfg->n_energy_groups;
    if (!mp_f32_nonzero_ok(cfg->dx, 1e-16, 1e16) ||
        !mp_f32_nonzero_ok(cfg->dt, 1e-24, 1e24) ||
        !mp_f32_nonzero_ok(cfg->k_ref, 1e-20, 1e20)) {
        return false;
    }
    const double inv_dx2 = 1.0 / (cfg->dx * cfg->dx);
    const double half_inv_dx = 0.5 / cfg->dx;
    if (!isfinite(inv_dx2) || !mp_f32_nonzero_ok(inv_dx2, 1e-28, 1e28) ||
        !isfinite(half_inv_dx) || !mp_f32_nonzero_ok(half_inv_dx, 1e-28, 1e28)) {
        return false;
    }
    for (uint32_t g = 0u; g < G; ++g) {
        if (!mp_f32_nonzero_ok(cfg->D[g], 1e-20, 1e20) ||
            !mp_f32_nonzero_ok(cfg->sigma_t[g], 1e-20, 1e20) ||
            !mp_f32_nonzero_ok(cfg->nu_sigma_f[g], 1e-24, 1e20) ||
            !mp_f32_nonzero_ok(cfg->chi[g], 1e-24, 1e20) ||
            !mp_f32_nonzero_ok(cfg->inv_v[g], 1e-24, 1e20)) {
            return false;
        }
        for (uint32_t gp = 0u; gp < G; ++gp) {
            if (!mp_f32_nonzero_ok(cfg->sigma_s[g * 6u + gp], 1e-24, 1e20)) return false;
        }
    }
    double beta_exp_sum = 0.0;
    for (uint32_t i = 0u; i < ULG_MP_NUC_PREC_GROUPS; ++i) {
        if (!mp_f32_nonzero_ok(cfg->beta[i], 1e-24, 1.0) ||
            !mp_f32_nonzero_ok(cfg->lambda[i], 1e-24, 1e20)) {
            return false;
        }
        beta_exp_sum += cfg->beta[i] * exp(-cfg->lambda[i] * cfg->dt);
    }
    double max_phi = 0.0;
    for (uint32_t c = 0u; c < N; ++c) {
        for (uint32_t g = 0u; g < G; ++g) {
            double v = phi[(size_t)c * G + g];
            if (!mp_f32_nonzero_ok(v, 1e-30, 1e24)) return false;
            if (v > max_phi) max_phi = v;
        }
        for (uint32_t i = 0u; i < ULG_MP_NUC_PREC_GROUPS; ++i) {
            if (!mp_f32_nonzero_ok(precursors[(size_t)c * 6u + i], 1e-30, 1e24)) return false;
        }
    }
    const double k_scale_est = (cfg->use_keff_scaling != 0u && cfg->k_ref > 0.0) ? cfg->k_ref : 1.0;
    const double w_fiss = (1.0 - beta_exp_sum) / k_scale_est;
    if (!isfinite(w_fiss) || !mp_f32_nonzero_ok(w_fiss, 1e-28, 1e28)) {
        return false;
    }
    for (uint32_t g = 0u; g < G; ++g) {
        double leak = cfg->D[g] * inv_dx2;
        double time_term = cfg->inv_v[g] / cfg->dt;
        double leak_phi = leak * max_phi;
        double sigt_phi = cfg->sigma_t[g] * max_phi;
        if (!isfinite(leak) || !mp_f32_nonzero_ok(leak, 1e-28, 1e28) ||
            !isfinite(time_term) || !mp_f32_nonzero_ok(time_term, 1e-28, 1e28) ||
            !isfinite(leak_phi) || !mp_f32_nonzero_ok(leak_phi, 1e-28, 1e28) ||
            !isfinite(sigt_phi) || !mp_f32_nonzero_ok(sigt_phi, 1e-28, 1e28)) {
            return false;
        }
        if (!isfinite(time_term * max_phi) || fabs(time_term * max_phi) > 1e28 ||
            !isfinite(cfg->nu_sigma_f[g] * max_phi) || fabs(cfg->nu_sigma_f[g] * max_phi) > 1e28) {
            return false;
        }
        for (uint32_t gp = 0u; gp < G; ++gp) {
            double wf_term = w_fiss * cfg->nu_sigma_f[gp] * cfg->chi[g];
            if (!isfinite(wf_term) || !mp_f32_nonzero_ok(wf_term, 1e-28, 1e28)) {
                return false;
            }
        }
    }
    return true;
}
#endif

ulg_status_t ulg_mp_step_neutronics_6group_ex(
    const ulg_mp_neutronics_config_t* cfg,
    uint32_t use_gpu,
    double* phi,
    double* precursors,
    ulg_mp_neutronics_stats_t* out_stats,
    ulg_mp_gpu_exec_stats_t* out_gpu_stats
) {
    if (!cfg || !phi || !precursors) return ULG_ERR_INVALID_ARG;
    if (use_gpu > 2u ||
        cfg->n_cells == 0u || cfg->n_cells > 65536u ||
        cfg->n_energy_groups == 0u || cfg->n_energy_groups > ULG_MP_NUC_MAX_GROUPS ||
        cfg->n_steps == 0u || cfg->n_steps > 1000000u ||
        cfg->max_power_iters > 100000u ||
        cfg->bc_mode > 2u || cfg->mode > 1u) {
        return ULG_ERR_INVALID_ARG;
    }
    if (!isfinite(cfg->dx) || cfg->dx <= 0.0 || !isfinite(cfg->dt) || cfg->dt <= 0.0 ||
        !isfinite(cfg->k_ref) || cfg->k_ref < 0.0 || !isfinite(cfg->keff_tol) || cfg->keff_tol < 0.0) {
        return ULG_ERR_INVALID_ARG;
    }

    const uint32_t N = cfg->n_cells;
    const uint32_t G = cfg->n_energy_groups;
    double chi_sum = 0.0, nusigf_sum = 0.0;
    for (uint32_t g = 0u; g < G; ++g) {
        if (!isfinite(cfg->D[g]) || cfg->D[g] <= 0.0 ||
            !isfinite(cfg->sigma_t[g]) || cfg->sigma_t[g] <= 0.0 ||
            !isfinite(cfg->nu_sigma_f[g]) || cfg->nu_sigma_f[g] < 0.0 ||
            !isfinite(cfg->chi[g]) || cfg->chi[g] < 0.0 ||
            !isfinite(cfg->inv_v[g]) || cfg->inv_v[g] < 0.0) {
            return ULG_ERR_INVALID_ARG;
        }
        for (uint32_t gp = 0u; gp < G; ++gp) {
            double s = cfg->sigma_s[g * 6u + gp];
            if (!isfinite(s) || s < 0.0) return ULG_ERR_INVALID_ARG;
        }
        if (!(cfg->sigma_t[g] - cfg->sigma_s[g * 6u + g] > 1e-15)) {
            return ULG_ERR_INVALID_ARG;
        }
        chi_sum += cfg->chi[g];
        nusigf_sum += cfg->nu_sigma_f[g];
    }
    if (!(chi_sum > 0.0) || !(nusigf_sum > 0.0)) return ULG_ERR_INVALID_ARG;

    double beta_tot = 0.0;
    for (uint32_t i = 0u; i < ULG_MP_NUC_PREC_GROUPS; ++i) {
        if (!isfinite(cfg->beta[i]) || cfg->beta[i] < 0.0 ||
            !isfinite(cfg->lambda[i]) || cfg->lambda[i] <= 0.0) {
            return ULG_ERR_INVALID_ARG;
        }
        beta_tot += cfg->beta[i];
    }
    if (!(beta_tot < 1.0)) return ULG_ERR_INVALID_ARG;

    for (uint32_t c = 0u; c < N; ++c) {
        for (uint32_t g = 0u; g < G; ++g) {
            double v = phi[(size_t)c * G + g];
            if (!isfinite(v) || v < 0.0) return ULG_ERR_INVALID_ARG;
        }
        for (uint32_t i = 0u; i < ULG_MP_NUC_PREC_GROUPS; ++i) {
            double v = precursors[(size_t)c * 6u + i];
            if (!isfinite(v) || v < 0.0) return ULG_ERR_INVALID_ARG;
        }
    }

    if (use_gpu >= 1u) {
#ifdef __APPLE__
        if (ulg_mp_metal_available()) {
            const uint64_t metal_bytes =
                1552ull + (4ull * 48ull + 8ull) * (uint64_t)N + 16ull;
            if (metal_bytes >= (uint64_t)ULG_MP_MAX_METAL_BUFFER_BYTES) {
                return ULG_ERR_CAPACITY;
            }
            if (!nuc_metal_ds_in_range(cfg, phi, precursors)) {
                if (use_gpu == 2u) return ULG_ERR_ENVELOPE_EXIT;
            } else if (use_gpu == 2u) {
                return ulg_mp_metal_neutronics_6group(cfg, phi, precursors, out_stats, out_gpu_stats);
            } else {
                const size_t phi_bytes  = (size_t)N * (size_t)G * sizeof(double);
                const size_t prec_bytes = (size_t)N * 6u * sizeof(double);
                double* tmp_phi  = (double*)malloc(phi_bytes);
                double* tmp_prec = (double*)malloc(prec_bytes);
                if (!tmp_phi || !tmp_prec) {
                    free(tmp_phi); free(tmp_prec);
                    return ULG_ERR_OOM;
                }
                memcpy(tmp_phi,  phi,        phi_bytes);
                memcpy(tmp_prec, precursors, prec_bytes);
                ulg_mp_neutronics_stats_t tmp_stats;
                ulg_mp_gpu_exec_stats_t   tmp_gstats;
                ulg_status_t mst = ulg_mp_metal_neutronics_6group(
                    cfg, tmp_phi, tmp_prec,
                    out_stats ? &tmp_stats : NULL,
                    out_gpu_stats ? &tmp_gstats : NULL
                );
                if (mst == ULG_OK) {
                    memcpy(phi,        tmp_phi,  phi_bytes);
                    memcpy(precursors, tmp_prec, prec_bytes);
                    if (out_stats)     *out_stats     = tmp_stats;
                    if (out_gpu_stats) *out_gpu_stats = tmp_gstats;
                    free(tmp_phi); free(tmp_prec);
                    return ULG_OK;
                }
                free(tmp_phi); free(tmp_prec);
                if (mst != ULG_ERR_ENVELOPE_EXIT && mst != ULG_ERR_UNAVAILABLE) {
                    return mst;
                }
                /* use_gpu == 1 (AUTO): cleanly fall back to exact CPU FP64 on untouched inputs */
            }
        } else if (use_gpu == 2u) {
            return ULG_ERR_UNAVAILABLE;
        }
#else
        if (use_gpu == 2u) return ULG_ERR_UNAVAILABLE;
#endif
    }

    const uint64_t t0 = mp_monotonic_ns();
    double* phi_work  = (double*)malloc((size_t)N * G * sizeof(double));
    double* phi_eig   = (double*)malloc((size_t)N * G * sizeof(double));
    double* prec_work = (double*)malloc((size_t)N * 6u * sizeof(double));
    double* rhs_all   = (double*)malloc((size_t)N * G * sizeof(double));
    if (!phi_work || !phi_eig || !prec_work || !rhs_all) {
        free(phi_work); free(phi_eig); free(prec_work); free(rhs_all);
        return ULG_ERR_OOM;
    }
    memcpy(phi_work,  phi,        (size_t)N * G * sizeof(double));
    memcpy(prec_work, precursors, (size_t)N * 6u * sizeof(double));

    double k_eff = 1.0, k_res = 0.0;
    uint32_t power_iters = 0u;
    ulg_status_t est = nuc_solve_eigenvalue(cfg, phi_eig, &k_eff, &k_res, &power_iters);
    if (est != ULG_OK) {
        free(phi_work); free(phi_eig); free(prec_work); free(rhs_all);
        return est;
    }

    const double dt = cfg->dt;
    const double k_scale = (cfg->use_keff_scaling != 0u)
                               ? ((cfg->k_ref > 0.0) ? cfg->k_ref : k_eff)
                               : 1.0;

    /* Precompute exact stiffness-free exponential factors for all 6 precursor families */
    double exp_lam[6], one_m_exp[6];
    double beta_exp_sum = 0.0;
    for (uint32_t i = 0u; i < ULG_MP_NUC_PREC_GROUPS; ++i) {
        double x = -cfg->lambda[i] * dt;
        exp_lam[i]   = exp(x);
        one_m_exp[i] = -expm1(x);
        beta_exp_sum += cfg->beta[i] * exp_lam[i];
    }

    if (cfg->mode == ULG_MP_NUC_MODE_EIGENVALUE_PREC) {
        /* Update flux to converged fundamental eigenmode and advance 6 delayed precursors */
        memcpy(phi_work, phi_eig, (size_t)N * G * sizeof(double));
        for (uint32_t c = 0u; c < N; ++c) {
            double fiss_c = 0.0;
            for (uint32_t g = 0u; g < G; ++g) {
                fiss_c += cfg->nu_sigma_f[g] * phi_work[(size_t)c * G + g];
            }
            double f_eff = fiss_c / k_scale;
            for (uint32_t st = 0u; st < cfg->n_steps; ++st) {
                for (uint32_t i = 0u; i < ULG_MP_NUC_PREC_GROUPS; ++i) {
                    size_t pid = (size_t)c * 6u + i;
                    prec_work[pid] = exp_lam[i] * prec_work[pid]
                        + (cfg->beta[i] / cfg->lambda[i]) * one_m_exp[i] * f_eff;
                }
            }
        }
    } else {
        /* Coupled implicit backward-Euler flux + exact substituted exponential 6 precursors */
        const double inv_dx2 = 1.0 / (cfg->dx * cfg->dx);
        const double w_fiss = (1.0 - beta_exp_sum) / k_scale;

        double B_int[6][6], B_bnd[6][6], off_diag[6];
        memset(B_int, 0, sizeof(B_int));
        memset(B_bnd, 0, sizeof(B_bnd));
        memset(off_diag, 0, sizeof(off_diag));

        for (uint32_t g = 0u; g < G; ++g) {
            double sig_r = cfg->sigma_t[g] - cfg->sigma_s[g * 6u + g];
            double leak  = (N > 1u) ? (cfg->D[g] * inv_dx2) : 0.0;
            double time_term = cfg->inv_v[g] / dt;
            double bc_int = 2.0 * leak;
            double bc_bnd = (cfg->bc_mode == 0u) ? (2.0 * leak + 0.5 / cfg->dx)
                          : (cfg->bc_mode == 2u) ? (1.0 * leak)
                          : (2.0 * leak);
            off_diag[g] = -leak;
            for (uint32_t gp = 0u; gp < G; ++gp) {
                double m_val = -cfg->chi[g] * w_fiss * cfg->nu_sigma_f[gp];
                if (gp != g) m_val -= cfg->sigma_s[gp * 6u + g];
                B_int[g][gp] = m_val;
                B_bnd[g][gp] = m_val;
            }
            B_int[g][g] += sig_r + time_term + bc_int;
            B_bnd[g][g] += sig_r + time_term + bc_bnd;
        }

        for (uint32_t st = 0u; st < cfg->n_steps; ++st) {
            for (uint32_t c = 0u; c < N; ++c) {
                double s_del_old = 0.0;
                for (uint32_t i = 0u; i < ULG_MP_NUC_PREC_GROUPS; ++i) {
                    s_del_old += cfg->lambda[i] * exp_lam[i] * prec_work[(size_t)c * 6u + i];
                }
                for (uint32_t g = 0u; g < G; ++g) {
                    rhs_all[(size_t)c * G + g] =
                        (cfg->inv_v[g] / dt) * phi_work[(size_t)c * G + g] + cfg->chi[g] * s_del_old;
                }
            }

            if (!nuc_solve_block_tridiag(N, G, cfg->bc_mode, B_int, B_bnd, off_diag, rhs_all, phi_work)) {
                free(phi_work); free(phi_eig); free(prec_work); free(rhs_all);
                return ULG_ERR_ENVELOPE_EXIT;
            }

            for (uint32_t c = 0u; c < N; ++c) {
                double fiss_new = 0.0;
                for (uint32_t g = 0u; g < G; ++g) {
                    double v = phi_work[(size_t)c * G + g];
                    if (!isfinite(v)) {
                        free(phi_work); free(phi_eig); free(prec_work); free(rhs_all);
                        return ULG_ERR_ENVELOPE_EXIT;
                    }
                    if (v < 0.0) v = 0.0;
                    phi_work[(size_t)c * G + g] = v;
                    fiss_new += cfg->nu_sigma_f[g] * v;
                }
                double f_eff = fiss_new / k_scale;
                for (uint32_t i = 0u; i < ULG_MP_NUC_PREC_GROUPS; ++i) {
                    size_t pid = (size_t)c * 6u + i;
                    prec_work[pid] = exp_lam[i] * prec_work[pid]
                        + (cfg->beta[i] / cfg->lambda[i]) * one_m_exp[i] * f_eff;
                }
            }
        }
    }

    double max_prec_err = 0.0, tot_fiss = 0.0, tot_phi = 0.0, tot_prec = 0.0;
    double min_phi = DBL_MAX, min_prec = DBL_MAX;
    for (uint32_t c = 0u; c < N; ++c) {
        double fiss_c = 0.0;
        for (uint32_t g = 0u; g < G; ++g) {
            double v = phi_work[(size_t)c * G + g];
            tot_phi += v;
            if (v < min_phi) min_phi = v;
            fiss_c += cfg->nu_sigma_f[g] * v;
        }
        tot_fiss += fiss_c;
        double f_eff = fiss_c / k_scale;
        for (uint32_t i = 0u; i < ULG_MP_NUC_PREC_GROUPS; ++i) {
            double cp = prec_work[(size_t)c * 6u + i];
            tot_prec += cp;
            if (cp < min_prec) min_prec = cp;
            double exact = (cfg->beta[i] / cfg->lambda[i]) * f_eff;
            if (exact > 1e-30) {
                double err = fabs(cp - exact) / exact;
                if (err > max_prec_err) max_prec_err = err;
            }
        }
    }

    memcpy(phi,        phi_work,  (size_t)N * G * sizeof(double));
    memcpy(precursors, prec_work, (size_t)N * 6u * sizeof(double));
    free(phi_work); free(phi_eig); free(prec_work); free(rhs_all);

    const uint64_t t1 = mp_monotonic_ns();
    if (out_stats) {
        memset(out_stats, 0, sizeof(*out_stats));
        out_stats->steps_executed       = cfg->n_steps;
        out_stats->power_iters          = power_iters;
        out_stats->k_eff                = k_eff;
        out_stats->k_eff_residual       = k_res;
        out_stats->max_precursor_eq_err = max_prec_err;
        out_stats->total_fission_rate   = tot_fiss;
        out_stats->total_flux           = tot_phi;
        out_stats->total_precursors     = tot_prec;
        out_stats->min_flux             = min_phi;
        out_stats->min_precursor        = min_prec;
    }
    if (out_gpu_stats) {
        memset(out_gpu_stats, 0, sizeof(*out_gpu_stats));
        out_gpu_stats->used_gpu     = 0u;
        out_gpu_stats->gpu_time_ns  = 0u;
        out_gpu_stats->host_time_ns = (t1 >= t0) ? (t1 - t0) : 1u;
    }
    return ULG_OK;
}

ulg_status_t ulg_mp_step_neutronics_6group(
    const ulg_mp_neutronics_config_t* cfg,
    double* phi,
    double* precursors,
    ulg_mp_neutronics_stats_t* out_stats
) {
    if (!cfg) return ULG_ERR_INVALID_ARG;
    return ulg_mp_step_neutronics_6group_ex(cfg, cfg->use_gpu, phi, precursors, out_stats, NULL);
}

/* Exact direct Block-Tridiagonal Thomas / Periodic Woodbury solver for per-cell B_blocks[c][6][6] */
static int nuc_solve_block_tridiag_var(
    uint32_t N,
    uint32_t G,
    uint32_t bc_mode,
    const double (*B_blocks)[6][6],
    const double off_diag[6],
    const double* rhs_all,
    double* x_all
) {
    if (N == 1u) {
        double M[6][6], R[6][6];
        memset(M, 0, sizeof(M)); memset(R, 0, sizeof(R));
        for (uint32_t g = 0u; g < G; ++g) {
            for (uint32_t gp = 0u; gp < G; ++gp) M[g][gp] = B_blocks[0][g][gp];
            R[g][0] = rhs_all[g];
        }
        if (!nuc_solve_small_mat(G, M, R, 1u)) return 0;
        for (uint32_t g = 0u; g < G; ++g) x_all[g] = R[g][0];
        return 1;
    }

    typedef double mat6_t[6][6];
    typedef double vec6_t[6];
    mat6_t* C_prime = (mat6_t*)calloc((size_t)N, sizeof(mat6_t));
    vec6_t* d_prime = (vec6_t*)calloc((size_t)N, sizeof(vec6_t));
    if (!C_prime || !d_prime) { free(C_prime); free(d_prime); return 0; }

    if (bc_mode != 1u || N == 2u) {
        double off_scale = (bc_mode == 1u && N == 2u) ? 2.0 : 1.0;
        for (uint32_t c = 0u; c < N; ++c) {
            double B_cur[6][6];
            for (uint32_t r = 0u; r < G; ++r) {
                for (uint32_t col = 0u; col < G; ++col) {
                    B_cur[r][col] = B_blocks[c][r][col];
                    if (c > 0u) B_cur[r][col] -= (off_scale * off_diag[r]) * C_prime[c - 1u][r][col];
                }
            }
            double rhs_d[6][6], C_rhs[6][6];
            memset(rhs_d, 0, sizeof(rhs_d)); memset(C_rhs, 0, sizeof(C_rhs));
            for (uint32_t r = 0u; r < G; ++r) {
                rhs_d[r][0] = rhs_all[(size_t)c * G + r] - (c > 0u ? (off_scale * off_diag[r]) * d_prime[c - 1u][r] : 0.0);
                if (c + 1u < N) C_rhs[r][r] = off_scale * off_diag[r];
            }
            if (!nuc_solve_small_mat(G, B_cur, rhs_d, 1u) ||
                (c + 1u < N && !nuc_solve_small_mat(G, B_cur, C_rhs, G))) {
                free(C_prime); free(d_prime); return 0;
            }
            for (uint32_t r = 0u; r < G; ++r) {
                d_prime[c][r] = rhs_d[r][0];
                if (c + 1u < N) {
                    for (uint32_t col = 0u; col < G; ++col) C_prime[c][r][col] = C_rhs[r][col];
                }
            }
        }
        for (uint32_t r = 0u; r < G; ++r) x_all[(size_t)(N - 1u) * G + r] = d_prime[N - 1u][r];
        for (int64_t c = (int64_t)N - 2; c >= 0; --c) {
            for (uint32_t r = 0u; r < G; ++r) {
                double s = d_prime[c][r];
                for (uint32_t col = 0u; col < G; ++col) s -= C_prime[c][r][col] * x_all[(size_t)(c + 1) * G + col];
                x_all[(size_t)c * G + r] = s;
            }
        }
        free(C_prime); free(d_prime);
        return 1;
    }

    /* Periodic block-tridiagonal via Woodbury on G boundary couplings */
    mat6_t* Z_sol = (mat6_t*)calloc((size_t)N, sizeof(mat6_t));
    double* y_sol = (double*)calloc((size_t)N * G, sizeof(double));
    if (!Z_sol || !y_sol) { free(C_prime); free(d_prime); free(Z_sol); free(y_sol); return 0; }

    for (uint32_t c = 0u; c < N; ++c) {
        double B_cur[6][6];
        for (uint32_t r = 0u; r < G; ++r) {
            for (uint32_t col = 0u; col < G; ++col) {
                B_cur[r][col] = B_blocks[c][r][col];
            }
            if (c == 0u || c + 1u == N) B_cur[r][r] -= off_diag[r];
            if (c > 0u) {
                for (uint32_t col = 0u; col < G; ++col) B_cur[r][col] -= off_diag[r] * C_prime[c - 1u][r][col];
            }
        }
        double rhs_y[6][6], rhs_z[6][6], rhs_c[6][6];
        memset(rhs_y, 0, sizeof(rhs_y)); memset(rhs_z, 0, sizeof(rhs_z)); memset(rhs_c, 0, sizeof(rhs_c));
        for (uint32_t r = 0u; r < G; ++r) {
            rhs_y[r][0] = rhs_all[(size_t)c * G + r] - (c > 0u ? off_diag[r] * d_prime[c - 1u][r] : 0.0);
            if (c == 0u || c + 1u == N) rhs_z[r][r] = off_diag[r];
            if (c > 0u) {
                for (uint32_t col = 0u; col < G; ++col) rhs_z[r][col] -= off_diag[r] * Z_sol[c - 1u][r][col];
            }
            if (c + 1u < N) rhs_c[r][r] = off_diag[r];
        }
        if (!nuc_solve_small_mat(G, B_cur, rhs_y, 1u) ||
            !nuc_solve_small_mat(G, B_cur, rhs_z, G) ||
            (c + 1u < N && !nuc_solve_small_mat(G, B_cur, rhs_c, G))) {
            free(C_prime); free(d_prime); free(Z_sol); free(y_sol); return 0;
        }
        for (uint32_t r = 0u; r < G; ++r) {
            d_prime[c][r] = rhs_y[r][0];
            for (uint32_t col = 0u; col < G; ++col) {
                Z_sol[c][r][col] = rhs_z[r][col];
                if (c + 1u < N) C_prime[c][r][col] = rhs_c[r][col];
            }
        }
    }
    for (uint32_t r = 0u; r < G; ++r) y_sol[(size_t)(N - 1u) * G + r] = d_prime[N - 1u][r];
    for (int64_t c = (int64_t)N - 2; c >= 0; --c) {
        for (uint32_t r = 0u; r < G; ++r) {
            double sy = d_prime[c][r];
            for (uint32_t col = 0u; col < G; ++col) {
                sy -= C_prime[c][r][col] * y_sol[(size_t)(c + 1) * G + col];
                for (uint32_t k = 0u; k < G; ++k) Z_sol[c][r][k] -= C_prime[c][r][col] * Z_sol[c + 1][col][k];
            }
            y_sol[(size_t)c * G + r] = sy;
        }
    }
    double Wmat[6][6], Wrhs[6][6];
    memset(Wmat, 0, sizeof(Wmat)); memset(Wrhs, 0, sizeof(Wrhs));
    for (uint32_t r = 0u; r < G; ++r) {
        Wmat[r][r] = 1.0;
        Wrhs[r][0] = y_sol[r] + y_sol[(size_t)(N - 1u) * G + r];
        for (uint32_t col = 0u; col < G; ++col) Wmat[r][col] += Z_sol[0][r][col] + Z_sol[N - 1u][r][col];
    }
    if (!nuc_solve_small_mat(G, Wmat, Wrhs, 1u)) {
        free(C_prime); free(d_prime); free(Z_sol); free(y_sol); return 0;
    }
    for (uint32_t c = 0u; c < N; ++c) {
        for (uint32_t r = 0u; r < G; ++r) {
            double corr = 0.0;
            for (uint32_t k = 0u; k < G; ++k) corr += Z_sol[c][r][k] * Wrhs[k][0];
            x_all[(size_t)c * G + r] = y_sol[(size_t)c * G + r] - corr;
        }
    }
    free(C_prime); free(d_prime); free(Z_sol); free(y_sol);
    return 1;
}

ulg_status_t ulg_mp_neutronics_adjoint(
    const ulg_mp_neutronics_config_t* cfg,
    const double* phi0,
    const double* prec0,
    const double* cell_sigma_a,
    const double* cell_nu_sigma_f,
    const double* dL_dphi_out,
    const double* dL_dprec_out,
    double* phi_out,
    double* prec_out,
    double* dL_dphi0,
    double* dL_dprec0,
    double* dL_dsigma_a,
    double* dL_dnu_sigma_f
) {
    if (!cfg || !phi0 || !prec0) return ULG_ERR_INVALID_ARG;
    if (cfg->use_gpu == 2u) return ULG_ERR_UNAVAILABLE;
    if (cfg->use_gpu > 2u ||
        cfg->mode != ULG_MP_NUC_MODE_TRANSIENT ||
        cfg->n_cells == 0u || cfg->n_cells > 65536u ||
        cfg->n_energy_groups == 0u || cfg->n_energy_groups > ULG_MP_NUC_MAX_GROUPS ||
        cfg->n_steps == 0u || cfg->n_steps > 20000u ||
        cfg->max_power_iters > 100000u ||
        cfg->bc_mode > 2u) {
        return ULG_ERR_INVALID_ARG;
    }
    if (!isfinite(cfg->dx) || cfg->dx <= 0.0 || !isfinite(cfg->dt) || cfg->dt <= 0.0 ||
        !isfinite(cfg->k_ref) || cfg->k_ref < 0.0 || !isfinite(cfg->keff_tol) || cfg->keff_tol < 0.0) {
        return ULG_ERR_INVALID_ARG;
    }

    const uint32_t N = cfg->n_cells;
    const uint32_t G = cfg->n_energy_groups;
    const uint32_t n_steps = cfg->n_steps;
    const size_t NG = (size_t)N * (size_t)G;
    const size_t N6 = (size_t)N * 6u;

    double out_scat[6] = { 0, 0, 0, 0, 0, 0 };
    double base_sig_a[6] = { 0, 0, 0, 0, 0, 0 };
    double chi_sum = 0.0, nusigf_sum = 0.0;
    for (uint32_t g = 0u; g < G; ++g) {
        if (!isfinite(cfg->D[g]) || cfg->D[g] <= 0.0 ||
            !isfinite(cfg->sigma_t[g]) || cfg->sigma_t[g] <= 0.0 ||
            !isfinite(cfg->nu_sigma_f[g]) || cfg->nu_sigma_f[g] < 0.0 ||
            !isfinite(cfg->chi[g]) || cfg->chi[g] < 0.0 ||
            !isfinite(cfg->inv_v[g]) || cfg->inv_v[g] < 0.0) {
            return ULG_ERR_INVALID_ARG;
        }
        double os = 0.0;
        for (uint32_t gp = 0u; gp < G; ++gp) {
            double s = cfg->sigma_s[g * 6u + gp];
            if (!isfinite(s) || s < 0.0) return ULG_ERR_INVALID_ARG;
            if (gp != g) os += s;
        }
        out_scat[g] = os;
        base_sig_a[g] = cfg->sigma_t[g] - cfg->sigma_s[g * 6u + g] - os;
        if (!(cfg->sigma_t[g] - cfg->sigma_s[g * 6u + g] > 1e-15)) return ULG_ERR_INVALID_ARG;
        chi_sum += cfg->chi[g];
        nusigf_sum += cfg->nu_sigma_f[g];
    }
    if (!(chi_sum > 0.0)) return ULG_ERR_INVALID_ARG;
    if (!cell_nu_sigma_f && !(nusigf_sum > 0.0)) return ULG_ERR_INVALID_ARG;

    double beta_tot = 0.0;
    for (uint32_t i = 0u; i < ULG_MP_NUC_PREC_GROUPS; ++i) {
        if (!isfinite(cfg->beta[i]) || cfg->beta[i] < 0.0 ||
            !isfinite(cfg->lambda[i]) || cfg->lambda[i] <= 0.0) {
            return ULG_ERR_INVALID_ARG;
        }
        beta_tot += cfg->beta[i];
    }
    if (!(beta_tot < 1.0)) return ULG_ERR_INVALID_ARG;

    for (size_t i = 0u; i < NG; ++i) {
        if (!isfinite(phi0[i]) || phi0[i] < 0.0) return ULG_ERR_INVALID_ARG;
        if (dL_dphi_out && !isfinite(dL_dphi_out[i])) return ULG_ERR_INVALID_ARG;
        if (cell_sigma_a) {
            uint32_t g = (uint32_t)(i % G);
            if (!isfinite(cell_sigma_a[i]) || cell_sigma_a[i] < 0.0 ||
                !(cell_sigma_a[i] + out_scat[g] > 1e-15)) {
                return ULG_ERR_INVALID_ARG;
            }
        }
        if (cell_nu_sigma_f && (!isfinite(cell_nu_sigma_f[i]) || cell_nu_sigma_f[i] < 0.0)) {
            return ULG_ERR_INVALID_ARG;
        }
    }
    for (size_t i = 0u; i < N6; ++i) {
        if (!isfinite(prec0[i]) || prec0[i] < 0.0) return ULG_ERR_INVALID_ARG;
        if (dL_dprec_out && !isfinite(dL_dprec_out[i])) return ULG_ERR_INVALID_ARG;
    }

    size_t tape_phi_elems = 0u, tape_phi_bytes = 0u;
    size_t tape_raw_elems = 0u, tape_raw_bytes = 0u;
    if (!mp_safe_mul_size((size_t)(n_steps + 1u), NG, &tape_phi_elems) ||
        !mp_safe_mul_size(tape_phi_elems, sizeof(double), &tape_phi_bytes) ||
        !mp_safe_mul_size((size_t)n_steps, NG, &tape_raw_elems) ||
        !mp_safe_mul_size(tape_raw_elems, sizeof(double), &tape_raw_bytes) ||
        tape_phi_bytes + tape_raw_bytes > 256u * 1024u * 1024u) {
        return ULG_ERR_CAPACITY;
    }

    double k_scale = 1.0;
    if (cfg->use_keff_scaling != 0u) {
        if (cfg->k_ref > 0.0) {
            k_scale = cfg->k_ref;
        } else {
            double* tmp_eig = (double*)malloc(NG * sizeof(double));
            if (!tmp_eig) return ULG_ERR_OOM;
            double ke = 1.0, kr = 0.0;
            uint32_t pit = 0u;
            ulg_status_t est = nuc_solve_eigenvalue(cfg, tmp_eig, &ke, &kr, &pit);
            free(tmp_eig);
            if (est != ULG_OK) return est;
            k_scale = ke;
        }
    }

    typedef double mat6_t[6][6];
    double*  phi_tape  = (double*)malloc(tape_phi_bytes);
    double*  raw_tape  = (double*)malloc(tape_raw_bytes);
    uint8_t* pos_mask  = (uint8_t*)malloc(tape_raw_elems);
    double*  prec_cur  = (double*)malloc(N6 * sizeof(double));
    double*  sig_a     = (double*)malloc(NG * sizeof(double));
    double*  nsf       = (double*)malloc(NG * sizeof(double));
    mat6_t*  B_fwd     = (mat6_t*)calloc((size_t)N, sizeof(mat6_t));
    mat6_t*  B_adj     = (mat6_t*)calloc((size_t)N, sizeof(mat6_t));
    double*  rhs_all   = (double*)malloc(NG * sizeof(double));
    double*  adj_phi   = (double*)calloc(NG, sizeof(double));
    double*  adj_phi_p = (double*)calloc(NG, sizeof(double));
    double*  adj_raw   = (double*)calloc(NG, sizeof(double));
    double*  lam_vec   = (double*)calloc(NG, sizeof(double));
    double*  adj_prec  = (double*)calloc(N6, sizeof(double));
    double*  adj_prec_p= (double*)calloc(N6, sizeof(double));
    double*  g_siga    = (double*)calloc(NG, sizeof(double));
    double*  g_nsf     = (double*)calloc(NG, sizeof(double));

    if (!phi_tape || !raw_tape || !pos_mask || !prec_cur || !sig_a || !nsf ||
        !B_fwd || !B_adj || !rhs_all || !adj_phi || !adj_phi_p || !adj_raw ||
        !lam_vec || !adj_prec || !adj_prec_p || !g_siga || !g_nsf) {
        free(phi_tape); free(raw_tape); free(pos_mask); free(prec_cur); free(sig_a); free(nsf);
        free(B_fwd); free(B_adj); free(rhs_all); free(adj_phi); free(adj_phi_p); free(adj_raw);
        free(lam_vec); free(adj_prec); free(adj_prec_p); free(g_siga); free(g_nsf);
        return ULG_ERR_OOM;
    }

    /* Copy inputs & cotangents BEFORE writing any output (100% pointer-aliasing safe) */
    memcpy(phi_tape, phi0,  NG * sizeof(double));
    memcpy(prec_cur, prec0, N6 * sizeof(double));
    for (uint32_t c = 0u; c < N; ++c) {
        for (uint32_t g = 0u; g < G; ++g) {
            size_t idx = (size_t)c * G + g;
            sig_a[idx]   = cell_sigma_a    ? cell_sigma_a[idx]    : base_sig_a[g];
            nsf[idx]     = cell_nu_sigma_f ? cell_nu_sigma_f[idx] : cfg->nu_sigma_f[g];
            adj_phi[idx] = dL_dphi_out     ? dL_dphi_out[idx]     : 0.0;
        }
        for (uint32_t i = 0u; i < 6u; ++i) {
            size_t pid = (size_t)c * 6u + i;
            adj_prec[pid] = dL_dprec_out ? dL_dprec_out[pid] : 0.0;
        }
    }

    const double dt = cfg->dt;
    const double inv_dx2 = 1.0 / (cfg->dx * cfg->dx);
    double exp_lam[6], one_m_exp[6], beta_exp_sum = 0.0;
    for (uint32_t i = 0u; i < ULG_MP_NUC_PREC_GROUPS; ++i) {
        double x = -cfg->lambda[i] * dt;
        exp_lam[i]   = exp(x);
        one_m_exp[i] = -expm1(x);
        beta_exp_sum += cfg->beta[i] * exp_lam[i];
    }
    const double w_fiss = (1.0 - beta_exp_sum) / k_scale;

    double off_diag[6] = { 0, 0, 0, 0, 0, 0 };
    for (uint32_t g = 0u; g < G; ++g) {
        off_diag[g] = (N > 1u) ? (-cfg->D[g] * inv_dx2) : 0.0;
    }
    for (uint32_t c = 0u; c < N; ++c) {
        int is_bnd = (N > 1u && cfg->bc_mode != 1u && (c == 0u || c + 1u == N));
        for (uint32_t g = 0u; g < G; ++g) {
            double sig_r = sig_a[(size_t)c * G + g] + out_scat[g];
            double leak  = (N > 1u) ? (cfg->D[g] * inv_dx2) : 0.0;
            double time_term = cfg->inv_v[g] / dt;
            double bc_term = is_bnd
                ? ((cfg->bc_mode == 0u) ? (2.0 * leak + 0.5 / cfg->dx) : (1.0 * leak))
                : (2.0 * leak);
            for (uint32_t gp = 0u; gp < G; ++gp) {
                double m_val = -cfg->chi[g] * w_fiss * nsf[(size_t)c * G + gp];
                if (gp != g) m_val -= cfg->sigma_s[gp * 6u + g];
                B_fwd[c][g][gp] = m_val;
            }
            B_fwd[c][g][g] += sig_r + time_term + bc_term;
        }
        for (uint32_t g = 0u; g < G; ++g) {
            for (uint32_t gp = 0u; gp < G; ++gp) {
                B_adj[c][g][gp] = B_fwd[c][gp][g];
            }
        }
    }

    ulg_status_t status = ULG_OK;
    /* Forward transient pass taping phi_tape[0..n_steps], raw_tape[0..n_steps-1], pos_mask */
    for (uint32_t st = 0u; st < n_steps; ++st) {
        const double* phi_prev = &phi_tape[(size_t)st * NG];
        double*       phi_raw  = &raw_tape[(size_t)st * NG];
        uint8_t*      pmask    = &pos_mask[(size_t)st * NG];
        double*       phi_next = &phi_tape[(size_t)(st + 1u) * NG];

        for (uint32_t c = 0u; c < N; ++c) {
            double s_del_old = 0.0;
            for (uint32_t i = 0u; i < 6u; ++i) {
                s_del_old += cfg->lambda[i] * exp_lam[i] * prec_cur[(size_t)c * 6u + i];
            }
            for (uint32_t g = 0u; g < G; ++g) {
                rhs_all[(size_t)c * G + g] =
                    (cfg->inv_v[g] / dt) * phi_prev[(size_t)c * G + g] + cfg->chi[g] * s_del_old;
            }
        }
        if (!nuc_solve_block_tridiag_var(N, G, cfg->bc_mode, (const double (*)[6][6])B_fwd, off_diag, rhs_all, phi_raw)) {
            status = ULG_ERR_ENVELOPE_EXIT;
            break;
        }
        for (uint32_t c = 0u; c < N; ++c) {
            double fiss_new = 0.0;
            for (uint32_t g = 0u; g < G; ++g) {
                size_t idx = (size_t)c * G + g;
                double v = phi_raw[idx];
                if (!isfinite(v)) { status = ULG_ERR_ENVELOPE_EXIT; break; }
                if (v > 0.0) { pmask[idx] = 1u; phi_next[idx] = v; }
                else         { pmask[idx] = 0u; phi_next[idx] = 0.0; }
                fiss_new += nsf[idx] * phi_next[idx];
            }
            if (status != ULG_OK) break;
            double f_eff = fiss_new / k_scale;
            for (uint32_t i = 0u; i < 6u; ++i) {
                size_t pid = (size_t)c * 6u + i;
                prec_cur[pid] = exp_lam[i] * prec_cur[pid]
                    + (cfg->beta[i] / cfg->lambda[i]) * one_m_exp[i] * f_eff;
                if (!isfinite(prec_cur[pid])) { status = ULG_ERR_ENVELOPE_EXIT; break; }
            }
            if (status != ULG_OK) break;
        }
        if (status != ULG_OK) break;
    }

    /* Reverse pass: st = n_steps - 1 down to 0 */
    for (int64_t st = (int64_t)n_steps - 1; st >= 0 && status == ULG_OK; --st) {
        const double*  phi_next = &phi_tape[(size_t)(st + 1) * NG];
        const double*  phi_raw  = &raw_tape[(size_t)st * NG];
        const uint8_t* pmask    = &pos_mask[(size_t)st * NG];

        /* 1. Reverse exponential precursor update */
        for (uint32_t c = 0u; c < N; ++c) {
            double adj_f_eff = 0.0;
            for (uint32_t i = 0u; i < 6u; ++i) {
                size_t pid = (size_t)c * 6u + i;
                double ap = adj_prec[pid];
                adj_f_eff      += (cfg->beta[i] / cfg->lambda[i]) * one_m_exp[i] * ap;
                adj_prec_p[pid] = exp_lam[i] * ap;
            }
            double adj_fiss = adj_f_eff / k_scale;
            for (uint32_t g = 0u; g < G; ++g) {
                size_t idx = (size_t)c * G + g;
                g_nsf[idx]   += adj_fiss * phi_next[idx];
                adj_phi[idx] += adj_fiss * nsf[idx];
            }
        }

        /* 2. Reverse positivity clamp */
        for (size_t i = 0u; i < NG; ++i) {
            adj_raw[i] = pmask[i] ? adj_phi[i] : 0.0;
        }

        /* 3. Reverse implicit linear solve M * phi_raw = rhs -> M^T * lam = adj_raw */
        if (!nuc_solve_block_tridiag_var(N, G, cfg->bc_mode, (const double (*)[6][6])B_adj, off_diag, adj_raw, lam_vec)) {
            status = ULG_ERR_ENVELOPE_EXIT;
            break;
        }

        /* 4. Accumulate parameter sensitivities & reverse RHS assembly */
        for (uint32_t c = 0u; c < N; ++c) {
            double chi_dot_lam = 0.0;
            for (uint32_t g = 0u; g < G; ++g) {
                size_t idx = (size_t)c * G + g;
                double lv = lam_vec[idx];
                if (!isfinite(lv)) { status = ULG_ERR_ENVELOPE_EXIT; break; }
                chi_dot_lam += cfg->chi[g] * lv;
                g_siga[idx] -= lv * phi_raw[idx];
                adj_phi_p[idx] = (cfg->inv_v[g] / dt) * lv;
            }
            if (status != ULG_OK) break;
            for (uint32_t gp = 0u; gp < G; ++gp) {
                size_t idx = (size_t)c * G + gp;
                g_nsf[idx] += chi_dot_lam * w_fiss * phi_raw[idx];
            }
            for (uint32_t i = 0u; i < 6u; ++i) {
                size_t pid = (size_t)c * 6u + i;
                adj_prec_p[pid] += cfg->lambda[i] * exp_lam[i] * chi_dot_lam;
            }
        }
        memcpy(adj_phi,  adj_phi_p,  NG * sizeof(double));
        memcpy(adj_prec, adj_prec_p, N6 * sizeof(double));
    }

    if (status == ULG_OK) {
        for (size_t i = 0u; i < NG; ++i) {
            if (!isfinite(adj_phi[i]) || !isfinite(g_siga[i]) || !isfinite(g_nsf[i])) {
                status = ULG_ERR_ENVELOPE_EXIT;
                break;
            }
        }
        for (size_t i = 0u; i < N6 && status == ULG_OK; ++i) {
            if (!isfinite(adj_prec[i])) {
                status = ULG_ERR_ENVELOPE_EXIT;
                break;
            }
        }
    }

    if (status == ULG_OK) {
        if (phi_out)        memcpy(phi_out,        &phi_tape[(size_t)n_steps * NG], NG * sizeof(double));
        if (prec_out)       memcpy(prec_out,       prec_cur,  N6 * sizeof(double));
        if (dL_dphi0)       memcpy(dL_dphi0,       adj_phi,   NG * sizeof(double));
        if (dL_dprec0)      memcpy(dL_dprec0,      adj_prec,  N6 * sizeof(double));
        if (dL_dsigma_a)    memcpy(dL_dsigma_a,    g_siga,    NG * sizeof(double));
        if (dL_dnu_sigma_f) memcpy(dL_dnu_sigma_f, g_nsf,     NG * sizeof(double));
    }

    free(phi_tape); free(raw_tape); free(pos_mask); free(prec_cur); free(sig_a); free(nsf);
    free(B_fwd); free(B_adj); free(rhs_all); free(adj_phi); free(adj_phi_p); free(adj_raw);
    free(lam_vec); free(adj_prec); free(adj_prec_p); free(g_siga); free(g_nsf);
    return status;
}

/* ============================================================================
 * Solver 3: Stiff Pivoted Rosenbrock-2 Arrhenius 8-Species Chemistry
 * ========================================================================== */

void ulg_mp_chem_config_init(ulg_mp_chem_config_t* cfg) {
    if (!cfg) return;
    memset(cfg, 0, sizeof(*cfg));
    cfg->n_cells = 1u;
    cfg->n_steps = 200u;
    cfg->dt      = 1e-3;
    cfg->temp_k  = 1400.0;
    cfg->A_pre[0]    = 1.0e8;  cfg->b_exp[0] = 0.5; cfg->Ea_R[0] = 15000.0; cfg->K_eq_inv[0] = 1.0e-4;
    cfg->A_pre[1]    = 5.0e9;  cfg->b_exp[1] = 0.0; cfg->Ea_R[1] = 12000.0; cfg->K_eq_inv[1] = 2.0e-3;
    cfg->A_pre[2]    = 2.0e7;  cfg->b_exp[2] = 0.5; cfg->Ea_R[2] = 16000.0; cfg->K_eq_inv[2] = 0.25;
}

/* Row-equilibrated partially-pivoted 3x3 LU linear solver */
static int chem_solve3x3_pivoted(const double M[3][3], const double rhs[3], double x[3]) {
    double a[3][4];
    for (int i = 0; i < 3; ++i) {
        double s = fmax(fabs(M[i][0]), fmax(fabs(M[i][1]), fabs(M[i][2])));
        if (!(s > 1e-300) || !isfinite(s)) return 0;
        for (int j = 0; j < 3; ++j) a[i][j] = M[i][j] / s;
        a[i][3] = rhs[i] / s;
    }
    for (int col = 0; col < 3; ++col) {
        int piv = col;
        double best = fabs(a[col][col]);
        for (int r = col + 1; r < 3; ++r) {
            if (fabs(a[r][col]) > best) { best = fabs(a[r][col]); piv = r; }
        }
        if (!(best > 1e-300) || !isfinite(best)) return 0;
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
        if (!isfinite(x[i])) return 0;
    }
    return 1;
}

/* Apply stoichiometric update for [CH4, O2, CO2, H2O, N2, Fe, FeO, H2] */
static inline void chem_apply_stoich(const double y[8], const double dxi[3], double out[8]) {
    out[ULG_CHEM_CH4] = y[ULG_CHEM_CH4] - dxi[0];
    out[ULG_CHEM_O2]  = y[ULG_CHEM_O2]  - 2.0 * dxi[0] - dxi[1];
    out[ULG_CHEM_CO2] = y[ULG_CHEM_CO2] + dxi[0];
    out[ULG_CHEM_H2O] = y[ULG_CHEM_H2O] + 2.0 * dxi[0] + 2.0 * dxi[1] - dxi[2];
    out[ULG_CHEM_N2]  = y[ULG_CHEM_N2];
    out[ULG_CHEM_FE]  = y[ULG_CHEM_FE]  - dxi[2];
    out[ULG_CHEM_FEO] = y[ULG_CHEM_FEO] + dxi[2];
    out[ULG_CHEM_H2]  = y[ULG_CHEM_H2]  - 2.0 * dxi[1] + dxi[2];
}

static inline void chem_eval_rates(const double y[8], const double kf[3], const double kr[3], double r[3]) {
    double ch4 = fmax(y[ULG_CHEM_CH4], 0.0);
    double o2  = fmax(y[ULG_CHEM_O2],  0.0);
    double co2 = fmax(y[ULG_CHEM_CO2], 0.0);
    double h2o = fmax(y[ULG_CHEM_H2O], 0.0);
    double fe  = fmax(y[ULG_CHEM_FE],  0.0);
    double feo = fmax(y[ULG_CHEM_FEO], 0.0);
    double h2  = fmax(y[ULG_CHEM_H2],  0.0);
    r[0] = kf[0] * ch4 * o2  - kr[0] * co2 * h2o;
    r[1] = kf[1] * h2  * o2  - kr[1] * h2o;
    r[2] = kf[2] * fe  * h2o - kr[2] * feo * h2;
}

static inline bool chem_all_nonneg(const double y[8]) {
    for (int s = 0; s < 8; ++s) {
        if (!isfinite(y[s]) || y[s] < 0.0) return false;
    }
    return true;
}

static void chem_patankar_damp(const double y[8], const double dxi_in[3], double d[3]) {
    double ch4 = fmax(y[ULG_CHEM_CH4], 0.0);
    double o2  = fmax(y[ULG_CHEM_O2],  0.0);
    double co2 = fmax(y[ULG_CHEM_CO2], 0.0);
    double h2o = fmax(y[ULG_CHEM_H2O], 0.0);
    double fe  = fmax(y[ULG_CHEM_FE],  0.0);
    double feo = fmax(y[ULG_CHEM_FEO], 0.0);
    double h2  = fmax(y[ULG_CHEM_H2],  0.0);

    d[0] = fmax(-fmin(co2, 0.5 * h2o), fmin(dxi_in[0], fmin(ch4, 0.5 * o2)));
    d[1] = fmax(-0.5 * h2o,            fmin(dxi_in[1], fmin(0.5 * h2, o2)));
    d[2] = fmax(-fmin(feo, h2),        fmin(dxi_in[2], fmin(fe, h2o)));

    for (int pass = 0; pass < 3; ++pass) {
        /* Shared O2: delta = -2*d[0] - d[1] */
        double c_o2 = fmax(2.0 * d[0], 0.0) + fmax(d[1], 0.0);
        double p_o2 = fmax(-2.0 * d[0], 0.0) + fmax(-d[1], 0.0);
        if (c_o2 > o2 + p_o2 && c_o2 > 1e-30) {
            double sc = (1.0 - 1e-12) * (o2 + p_o2) / c_o2;
            if (d[0] > 0.0) d[0] *= sc;
            if (d[1] > 0.0) d[1] *= sc;
        }
        /* Shared H2O: delta = 2*d[0] + 2*d[1] - d[2] */
        double c_h2o = fmax(-2.0 * d[0], 0.0) + fmax(-2.0 * d[1], 0.0) + fmax(d[2], 0.0);
        double p_h2o = fmax(2.0 * d[0], 0.0) + fmax(2.0 * d[1], 0.0) + fmax(-d[2], 0.0);
        if (c_h2o > h2o + p_h2o && c_h2o > 1e-30) {
            double sc = (1.0 - 1e-12) * (h2o + p_h2o) / c_h2o;
            if (d[0] < 0.0) d[0] *= sc;
            if (d[1] < 0.0) d[1] *= sc;
            if (d[2] > 0.0) d[2] *= sc;
        }
        /* Shared H2: delta = -2*d[1] + d[2] */
        double c_h2 = fmax(2.0 * d[1], 0.0) + fmax(-d[2], 0.0);
        double p_h2 = fmax(-2.0 * d[1], 0.0) + fmax(d[2], 0.0);
        if (c_h2 > h2 + p_h2 && c_h2 > 1e-30) {
            double sc = (1.0 - 1e-12) * (h2 + p_h2) / c_h2;
            if (d[1] > 0.0) d[1] *= sc;
            if (d[2] < 0.0) d[2] *= sc;
        }
    }
    /* Final safety check against floating-point overshoot (strictly stoichiometric scaling) */
    for (int iter = 0; iter < 8; ++iter) {
        double y_chk[8];
        chem_apply_stoich(y, d, y_chk);
        double alpha = 1.0;
        bool any_neg = false;
        for (int s = 0; s < 8; ++s) {
            if (y_chk[s] < 0.0) {
                any_neg = true;
                double dy_s = y_chk[s] - y[s];
                if (dy_s < -1e-300) {
                    double a = -y[s] / dy_s;
                    if (a < alpha) alpha = a;
                } else {
                    alpha = 0.0;
                }
            }
        }
        if (!any_neg) break;
        if (alpha <= 0.0) {
            d[0] = 0.0; d[1] = 0.0; d[2] = 0.0;
            break;
        }
        alpha *= (1.0 - 1e-12);
        if (iter >= 2) alpha *= 0.5;
        d[0] *= alpha; d[1] *= alpha; d[2] *= alpha;
    }
}

#ifdef __APPLE__
static bool chem_metal_ds_in_range(
    const ulg_mp_chem_config_t* cfg,
    const double* species
) {
    if (!mp_f32_nonzero_ok(cfg->dt, 1e-30, 1e30)) return false;
    for (uint32_t c = 0u; c < cfg->n_cells; ++c) {
        double T = cfg->cell_temp_k ? cfg->cell_temp_k[c] : cfg->temp_k;
        double ymax = 0.0;
        for (int s = 0; s < 8; ++s) {
            double v = species[(size_t)c * 8u + (size_t)s];
            if (!mp_f32_nonzero_ok(v, 1e-30, 1e16)) return false;
            if (v > ymax) ymax = v;
        }
        for (int k = 0; k < 3; ++k) {
            double kf = cfg->A_pre[k] * pow(T, cfg->b_exp[k]) * exp(-cfg->Ea_R[k] / T);
            double kr = kf * cfg->K_eq_inv[k];
            if (!isfinite(kf) || !isfinite(kr)) return false;
            if (!mp_f32_nonzero_ok(kf, 1e-30, 1e24) ||
                !mp_f32_nonzero_ok(kr, 1e-30, 1e24)) {
                return false;
            }
            double scale_prod = fmax(kf, kr) * fmax(ymax, 1.0) * fmax(cfg->dt, 1.0);
            if (!isfinite(scale_prod) || scale_prod > 1e16) return false;
        }
    }
    return true;
}
#endif

ulg_status_t ulg_mp_step_chemistry_rosenbrock2_ex(
    const ulg_mp_chem_config_t* cfg,
    uint32_t use_gpu,
    double* species,
    ulg_mp_chem_stats_t* out_stats,
    ulg_mp_gpu_exec_stats_t* out_gpu_stats
) {
    if (!cfg || !species) return ULG_ERR_INVALID_ARG;
    if (use_gpu > 2u ||
        cfg->n_cells == 0u || cfg->n_cells > 1048576u ||
        cfg->n_steps == 0u || cfg->n_steps > 1000000u ||
        !isfinite(cfg->dt) || cfg->dt <= 0.0) {
        return ULG_ERR_INVALID_ARG;
    }
    if (!cfg->cell_temp_k && (!isfinite(cfg->temp_k) || cfg->temp_k <= 0.0)) {
        return ULG_ERR_INVALID_ARG;
    }
    for (int k = 0; k < 3; ++k) {
        if (!isfinite(cfg->A_pre[k]) || cfg->A_pre[k] < 0.0 ||
            !isfinite(cfg->b_exp[k]) ||
            !isfinite(cfg->Ea_R[k])  ||
            !isfinite(cfg->K_eq_inv[k]) || cfg->K_eq_inv[k] < 0.0) {
            return ULG_ERR_INVALID_ARG;
        }
    }

    for (uint32_t c = 0u; c < cfg->n_cells; ++c) {
        if (cfg->cell_temp_k && (!isfinite(cfg->cell_temp_k[c]) || cfg->cell_temp_k[c] <= 0.0)) {
            return ULG_ERR_INVALID_ARG;
        }
        for (int s = 0; s < 8; ++s) {
            double v = species[(size_t)c * 8u + (size_t)s];
            if (!isfinite(v) || v < 0.0) {
                return ULG_ERR_INVALID_ARG;
            }
        }
    }

    if (use_gpu >= 1u) {
#ifdef __APPLE__
        if (ulg_mp_metal_available()) {
            const uint64_t metal_bytes = 32ull + (uint64_t)cfg->n_cells * 128ull + 16ull;
            if (metal_bytes >= (uint64_t)ULG_MP_MAX_METAL_BUFFER_BYTES) {
                return ULG_ERR_CAPACITY;
            }
            if (!chem_metal_ds_in_range(cfg, species)) {
                if (use_gpu == 2u) return ULG_ERR_ENVELOPE_EXIT;
            } else if (use_gpu == 2u) {
                return ulg_mp_metal_chemistry_rosenbrock2(cfg, species, out_stats, out_gpu_stats);
            } else {
                size_t sp_bytes = 0u;
                if (!mp_safe_mul_size((size_t)cfg->n_cells, 8u * sizeof(double), &sp_bytes)) {
                    return ULG_ERR_OOM;
                }
                double* tmp_sp = (double*)malloc(sp_bytes);
                if (!tmp_sp) return ULG_ERR_OOM;
                memcpy(tmp_sp, species, sp_bytes);
                ulg_mp_chem_stats_t     tmp_stats;
                ulg_mp_gpu_exec_stats_t tmp_gstats;
                ulg_status_t mst = ulg_mp_metal_chemistry_rosenbrock2(
                    cfg, tmp_sp,
                    out_stats ? &tmp_stats : NULL,
                    out_gpu_stats ? &tmp_gstats : NULL
                );
                if (mst == ULG_OK) {
                    memcpy(species, tmp_sp, sp_bytes);
                    if (out_stats)     *out_stats     = tmp_stats;
                    if (out_gpu_stats) *out_gpu_stats = tmp_gstats;
                    free(tmp_sp);
                    return ULG_OK;
                }
                free(tmp_sp);
                if (mst != ULG_ERR_ENVELOPE_EXIT && mst != ULG_ERR_UNAVAILABLE) {
                    return mst;
                }
                /* use_gpu == 1 (AUTO): cleanly fall back to exact CPU FP64 on untouched inputs */
            }
        } else if (use_gpu == 2u) {
            return ULG_ERR_UNAVAILABLE;
        }
#else
        if (use_gpu == 2u) return ULG_ERR_UNAVAILABLE;
#endif
    }

    const uint64_t t0 = mp_monotonic_ns();
    size_t work_bytes = 0u;
    if (!mp_safe_mul_size((size_t)cfg->n_cells, 8u * sizeof(double), &work_bytes)) {
        return ULG_ERR_OOM;
    }
    double* work = (double*)malloc(work_bytes);
    if (!work) return ULG_ERR_OOM;
    memcpy(work, species, work_bytes);

    const double gam = 1.0 - 0.5 * sqrt(2.0);
    const double h_nom = cfg->dt;
    double max_kfh = 0.0;
    double err_c = 0.0, err_h = 0.0, err_o = 0.0, err_n = 0.0, err_fe = 0.0;
    double min_y = DBL_MAX;
    uint32_t fb_count = 0u;

    for (uint32_t c = 0u; c < cfg->n_cells; ++c) {
        double* y = &work[(size_t)c * 8u];
        const double T = cfg->cell_temp_k ? cfg->cell_temp_k[c] : cfg->temp_k;

        double C0  = y[ULG_CHEM_CH4] + y[ULG_CHEM_CO2];
        double H0  = 4.0 * y[ULG_CHEM_CH4] + 2.0 * y[ULG_CHEM_H2O] + 2.0 * y[ULG_CHEM_H2];
        double O0  = 2.0 * y[ULG_CHEM_O2] + 2.0 * y[ULG_CHEM_CO2] + y[ULG_CHEM_H2O] + y[ULG_CHEM_FEO];
        double N0  = 2.0 * y[ULG_CHEM_N2];
        double Fe0 = y[ULG_CHEM_FE] + y[ULG_CHEM_FEO];

        double kf[3], kr[3];
        for (int k = 0; k < 3; ++k) {
            kf[k] = cfg->A_pre[k] * pow(T, cfg->b_exp[k]) * exp(-cfg->Ea_R[k] / T);
            kr[k] = kf[k] * cfg->K_eq_inv[k];
            if (!isfinite(kf[k]) || !isfinite(kr[k])) {
                free(work);
                return ULG_ERR_ENVELOPE_EXIT;
            }
            double kfh = kf[k] * h_nom;
            if (kfh > max_kfh) max_kfh = kfh;
        }

        for (uint32_t st = 0u; st < cfg->n_steps; ++st) {
            double t_rem = h_nom;
            double ht = h_nom;
            uint32_t halves = 0u;
            for (uint32_t attempt = 0u; attempt < 32u && t_rem > 1e-13 * h_nom; ++attempt) {
                if (attempt == 31u || ht > t_rem) ht = t_rem;
                double ch4 = fmax(y[ULG_CHEM_CH4], 0.0);
                double o2  = fmax(y[ULG_CHEM_O2],  0.0);
                double co2 = fmax(y[ULG_CHEM_CO2], 0.0);
                double h2o = fmax(y[ULG_CHEM_H2O], 0.0);
                double fe  = fmax(y[ULG_CHEM_FE],  0.0);
                double feo = fmax(y[ULG_CHEM_FEO], 0.0);
                double h2  = fmax(y[ULG_CHEM_H2],  0.0);

                double J[3][3] = {
                    { -(kf[0] * (o2 + 2.0 * ch4) + kr[0] * (h2o + 2.0 * co2)),
                      -(kf[0] * ch4 + 2.0 * kr[0] * co2),
                       kr[0] * co2 },
                    { -(2.0 * kf[1] * h2 + 2.0 * kr[1]),
                      -(kf[1] * (2.0 * o2 + h2) + 2.0 * kr[1]),
                       kf[1] * o2 + kr[1] },
                    {  2.0 * kf[2] * fe,
                       2.0 * (kf[2] * fe + kr[2] * feo),
                      -(kf[2] * (h2o + fe) + kr[2] * (h2 + feo)) }
                };
                for (int a = 0; a < 3; ++a) {
                    for (int b = 0; b < 3; ++b) {
                        if (!isfinite(J[a][b])) {
                            free(work);
                            return ULG_ERR_ENVELOPE_EXIT;
                        }
                    }
                }

                double gh = gam * ht;
                double M[3][3];
                for (int a = 0; a < 3; ++a) {
                    for (int b = 0; b < 3; ++b) {
                        M[a][b] = ((a == b) ? 1.0 : 0.0) - gh * J[a][b];
                    }
                }
                double rn[3], rhs1[3], k1[3];
                chem_eval_rates(y, kf, kr, rn);
                if (!isfinite(rn[0]) || !isfinite(rn[1]) || !isfinite(rn[2])) {
                    free(work);
                    return ULG_ERR_ENVELOPE_EXIT;
                }
                rhs1[0] = ht * rn[0]; rhs1[1] = ht * rn[1]; rhs1[2] = ht * rn[2];

                bool accepted = false;
                if (chem_solve3x3_pivoted(M, rhs1, k1)) {
                    double y1[8];
                    chem_apply_stoich(y, k1, y1);
                    if (chem_all_nonneg(y1)) {
                        double r1[3], rhs2[3], k2[3];
                        chem_eval_rates(y1, kf, kr, r1);
                        rhs2[0] = ht * r1[0] - 2.0 * k1[0];
                        rhs2[1] = ht * r1[1] - 2.0 * k1[1];
                        rhs2[2] = ht * r1[2] - 2.0 * k1[2];
                        if (isfinite(r1[0]) && isfinite(r1[1]) && isfinite(r1[2]) &&
                            chem_solve3x3_pivoted(M, rhs2, k2)) {
                            double dxi[3] = {
                                1.5 * k1[0] + 0.5 * k2[0],
                                1.5 * k1[1] + 0.5 * k2[1],
                                1.5 * k1[2] + 0.5 * k2[2]
                            };
                            double y2[8];
                            chem_apply_stoich(y, dxi, y2);
                            if (chem_all_nonneg(y2)) {
                                memcpy(y, y2, sizeof(y2));
                                t_rem -= ht;
                                ht = fmin(t_rem, ht * 2.0);
                                halves = 0u;
                                accepted = true;
                            }
                        }
                    }
                }
                if (!accepted) {
                    if (halves < 8u && attempt < 28u && ht > 1e-7 * h_nom) {
                        ht *= 0.5;
                        halves++;
                    } else {
                        /* Boundary-pinned L-stable implicit Euler + strictly stoichiometric damper */
                        double h_fb = (attempt >= 31u) ? t_rem : ht;
                        double IE[3][3];
                        for (int a = 0; a < 3; ++a) {
                            for (int b = 0; b < 3; ++b) {
                                IE[a][b] = ((a == b) ? 1.0 : 0.0) - h_fb * J[a][b];
                                if (!isfinite(IE[a][b])) {
                                    free(work);
                                    return ULG_ERR_ENVELOPE_EXIT;
                                }
                            }
                        }
                        double rhs_ie[3] = { h_fb * rn[0], h_fb * rn[1], h_fb * rn[2] };
                        double dxi_ie[3] = { 0.0, 0.0, 0.0 };
                        if (!isfinite(rhs_ie[0]) || !isfinite(rhs_ie[1]) || !isfinite(rhs_ie[2]) ||
                            !chem_solve3x3_pivoted(IE, rhs_ie, dxi_ie)) {
                            free(work);
                            return ULG_ERR_ENVELOPE_EXIT;
                        }
                        double dxi_safe[3];
                        chem_patankar_damp(y, dxi_ie, dxi_safe);
                        double y_fb[8];
                        chem_apply_stoich(y, dxi_safe, y_fb);
                        if (!chem_all_nonneg(y_fb)) {
                            free(work);
                            return ULG_ERR_ENVELOPE_EXIT;
                        }
                        memcpy(y, y_fb, sizeof(y_fb));
                        t_rem -= h_fb;
                        ht = fmin(t_rem, h_fb * 2.0);
                        halves = 0u;
                        fb_count++;
                    }
                }
            }
            if (t_rem > 1e-12 * h_nom) {
                free(work);
                return ULG_ERR_ENVELOPE_EXIT;
            }
        }

        double C1  = y[ULG_CHEM_CH4] + y[ULG_CHEM_CO2];
        double H1  = 4.0 * y[ULG_CHEM_CH4] + 2.0 * y[ULG_CHEM_H2O] + 2.0 * y[ULG_CHEM_H2];
        double O1  = 2.0 * y[ULG_CHEM_O2] + 2.0 * y[ULG_CHEM_CO2] + y[ULG_CHEM_H2O] + y[ULG_CHEM_FEO];
        double N1  = 2.0 * y[ULG_CHEM_N2];
        double Fe1 = y[ULG_CHEM_FE] + y[ULG_CHEM_FEO];

        if (C0  > 1e-30) err_c  = fmax(err_c,  fabs(C1  - C0)  / C0);
        if (H0  > 1e-30) err_h  = fmax(err_h,  fabs(H1  - H0)  / H0);
        if (O0  > 1e-30) err_o  = fmax(err_o,  fabs(O1  - O0)  / O0);
        if (N0  > 1e-30) err_n  = fmax(err_n,  fabs(N1  - N0)  / N0);
        if (Fe0 > 1e-30) err_fe = fmax(err_fe, fabs(Fe1 - Fe0) / Fe0);

        for (int s = 0; s < 8; ++s) {
            if (y[s] < min_y) min_y = y[s];
        }
    }

    memcpy(species, work, work_bytes);
    free(work);

    const uint64_t t1 = mp_monotonic_ns();
    if (out_stats) {
        memset(out_stats, 0, sizeof(*out_stats));
        out_stats->steps_executed    = cfg->n_steps;
        out_stats->fallback_substeps = fb_count;
        out_stats->max_stiffness_kfh = max_kfh;
        out_stats->elem_err_c        = err_c;
        out_stats->elem_err_h        = err_h;
        out_stats->elem_err_o        = err_o;
        out_stats->elem_err_n        = err_n;
        out_stats->elem_err_fe       = err_fe;
        out_stats->max_elem_rel_err  = fmax(err_c, fmax(err_h, fmax(err_o, fmax(err_n, err_fe))));
        out_stats->min_concentration = min_y;
    }
    if (out_gpu_stats) {
        memset(out_gpu_stats, 0, sizeof(*out_gpu_stats));
        out_gpu_stats->used_gpu     = 0u;
        out_gpu_stats->gpu_time_ns  = 0u;
        out_gpu_stats->host_time_ns = (t1 >= t0) ? (t1 - t0) : 1u;
    }
    return ULG_OK;
}

ulg_status_t ulg_mp_step_chemistry_rosenbrock2(
    const ulg_mp_chem_config_t* cfg,
    double* species,
    ulg_mp_chem_stats_t* out_stats
) {
    return ulg_mp_step_chemistry_rosenbrock2_ex(cfg, 0u, species, out_stats, NULL);
}

/* ---- Exact Reverse-Mode Adjoint Primitives for Stiff Rosenbrock-2 Chemistry ---- */

static inline void chem_apply_stoich_vjp(const double ay[8], double adxi[3]) {
    adxi[0] += -ay[ULG_CHEM_CH4] - 2.0 * ay[ULG_CHEM_O2] + ay[ULG_CHEM_CO2] + 2.0 * ay[ULG_CHEM_H2O];
    adxi[1] += -ay[ULG_CHEM_O2] + 2.0 * ay[ULG_CHEM_H2O] - 2.0 * ay[ULG_CHEM_H2];
    adxi[2] += -ay[ULG_CHEM_H2O] - ay[ULG_CHEM_FE] + ay[ULG_CHEM_FEO] + ay[ULG_CHEM_H2];
}

static inline void chem_eval_rates_vjp(
    const double y[8],
    const double kf[3],
    const double kr[3],
    const double ar[3],
    double ay[8],
    double akf[3],
    double akr[3]
) {
    double ch4 = fmax(y[ULG_CHEM_CH4], 0.0);
    double o2  = fmax(y[ULG_CHEM_O2],  0.0);
    double co2 = fmax(y[ULG_CHEM_CO2], 0.0);
    double h2o = fmax(y[ULG_CHEM_H2O], 0.0);
    double fe  = fmax(y[ULG_CHEM_FE],  0.0);
    double feo = fmax(y[ULG_CHEM_FEO], 0.0);
    double h2  = fmax(y[ULG_CHEM_H2],  0.0);

    akf[0] += ar[0] * ch4 * o2;
    akr[0] -= ar[0] * co2 * h2o;
    akf[1] += ar[1] * h2  * o2;
    akr[1] -= ar[1] * h2o;
    akf[2] += ar[2] * fe  * h2o;
    akr[2] -= ar[2] * feo * h2;

    if (y[ULG_CHEM_CH4] > 0.0) ay[ULG_CHEM_CH4] += ar[0] * kf[0] * o2;
    if (y[ULG_CHEM_O2]  > 0.0) ay[ULG_CHEM_O2]  += ar[0] * kf[0] * ch4 + ar[1] * kf[1] * h2;
    if (y[ULG_CHEM_CO2] > 0.0) ay[ULG_CHEM_CO2] -= ar[0] * kr[0] * h2o;
    if (y[ULG_CHEM_H2O] > 0.0) ay[ULG_CHEM_H2O] += -ar[0] * kr[0] * co2 - ar[1] * kr[1] + ar[2] * kf[2] * fe;
    if (y[ULG_CHEM_FE]  > 0.0) ay[ULG_CHEM_FE]  += ar[2] * kf[2] * h2o;
    if (y[ULG_CHEM_FEO] > 0.0) ay[ULG_CHEM_FEO] -= ar[2] * kr[2] * h2;
    if (y[ULG_CHEM_H2]  > 0.0) ay[ULG_CHEM_H2]  += ar[1] * kf[1] * o2 - ar[2] * kr[2] * feo;
}

static inline void chem_jacobian_eval(
    const double y[8], const double kf[3], const double kr[3], double J[3][3]
) {
    double ch4 = fmax(y[ULG_CHEM_CH4], 0.0);
    double o2  = fmax(y[ULG_CHEM_O2],  0.0);
    double co2 = fmax(y[ULG_CHEM_CO2], 0.0);
    double h2o = fmax(y[ULG_CHEM_H2O], 0.0);
    double fe  = fmax(y[ULG_CHEM_FE],  0.0);
    double feo = fmax(y[ULG_CHEM_FEO], 0.0);
    double h2  = fmax(y[ULG_CHEM_H2],  0.0);
    J[0][0] = -(kf[0] * (o2 + 2.0 * ch4) + kr[0] * (h2o + 2.0 * co2));
    J[0][1] = -(kf[0] * ch4 + 2.0 * kr[0] * co2);
    J[0][2] =   kr[0] * co2;
    J[1][0] = -(2.0 * kf[1] * h2 + 2.0 * kr[1]);
    J[1][1] = -(kf[1] * (2.0 * o2 + h2) + 2.0 * kr[1]);
    J[1][2] =   kf[1] * o2 + kr[1];
    J[2][0] =   2.0 * kf[2] * fe;
    J[2][1] =   2.0 * (kf[2] * fe + kr[2] * feo);
    J[2][2] = -(kf[2] * (h2o + fe) + kr[2] * (h2 + feo));
}

static inline void chem_jacobian_vjp(
    const double y[8],
    const double kf[3],
    const double kr[3],
    const double aJ[3][3],
    double ay[8],
    double akf[3],
    double akr[3]
) {
    double ch4 = fmax(y[ULG_CHEM_CH4], 0.0);
    double o2  = fmax(y[ULG_CHEM_O2],  0.0);
    double co2 = fmax(y[ULG_CHEM_CO2], 0.0);
    double h2o = fmax(y[ULG_CHEM_H2O], 0.0);
    double fe  = fmax(y[ULG_CHEM_FE],  0.0);
    double feo = fmax(y[ULG_CHEM_FEO], 0.0);
    double h2  = fmax(y[ULG_CHEM_H2],  0.0);

    double ach4 = 0.0, ao2 = 0.0, aco2 = 0.0, ah2o = 0.0, afe = 0.0, afeo = 0.0, ah2 = 0.0;

    /* Row 0 */
    akf[0] -= aJ[0][0] * (o2 + 2.0 * ch4) + aJ[0][1] * ch4;
    akr[0] += -aJ[0][0] * (h2o + 2.0 * co2) - aJ[0][1] * (2.0 * co2) + aJ[0][2] * co2;
    ao2    -= aJ[0][0] * kf[0];
    ach4   -= (2.0 * aJ[0][0] + aJ[0][1]) * kf[0];
    ah2o   -= aJ[0][0] * kr[0];
    aco2   += (-2.0 * aJ[0][0] - 2.0 * aJ[0][1] + aJ[0][2]) * kr[0];

    /* Row 1 */
    akf[1] += -aJ[1][0] * (2.0 * h2) - aJ[1][1] * (2.0 * o2 + h2) + aJ[1][2] * o2;
    akr[1] += -2.0 * aJ[1][0] - 2.0 * aJ[1][1] + aJ[1][2];
    ah2    -= (2.0 * aJ[1][0] + aJ[1][1]) * kf[1];
    ao2    += (-2.0 * aJ[1][1] + aJ[1][2]) * kf[1];

    /* Row 2 */
    akf[2] += 2.0 * aJ[2][0] * fe + 2.0 * aJ[2][1] * fe - aJ[2][2] * (h2o + fe);
    akr[2] += 2.0 * aJ[2][1] * feo - aJ[2][2] * (h2 + feo);
    afe    += (2.0 * aJ[2][0] + 2.0 * aJ[2][1] - aJ[2][2]) * kf[2];
    ah2o   -= aJ[2][2] * kf[2];
    afeo   += (2.0 * aJ[2][1] - aJ[2][2]) * kr[2];
    ah2    -= aJ[2][2] * kr[2];

    if (y[ULG_CHEM_CH4] > 0.0) ay[ULG_CHEM_CH4] += ach4;
    if (y[ULG_CHEM_O2]  > 0.0) ay[ULG_CHEM_O2]  += ao2;
    if (y[ULG_CHEM_CO2] > 0.0) ay[ULG_CHEM_CO2] += aco2;
    if (y[ULG_CHEM_H2O] > 0.0) ay[ULG_CHEM_H2O] += ah2o;
    if (y[ULG_CHEM_FE]  > 0.0) ay[ULG_CHEM_FE]  += afe;
    if (y[ULG_CHEM_FEO] > 0.0) ay[ULG_CHEM_FEO] += afeo;
    if (y[ULG_CHEM_H2]  > 0.0) ay[ULG_CHEM_H2]  += ah2;
}

/* Exact reverse-mode VJP through `chem_patankar_damp(y, dxi_in, d)` */
static void chem_patankar_damp_vjp(
    const double y[8],
    const double dxi_in[3],
    const double ad_out[3],
    double ay[8],
    double adxi_in[3]
) {
    const double c_eps = 1.0 - 1e-12;
    double ch4 = fmax(y[ULG_CHEM_CH4], 0.0);
    double o2  = fmax(y[ULG_CHEM_O2],  0.0);
    double co2 = fmax(y[ULG_CHEM_CO2], 0.0);
    double h2o = fmax(y[ULG_CHEM_H2O], 0.0);
    double fe  = fmax(y[ULG_CHEM_FE],  0.0);
    double feo = fmax(y[ULG_CHEM_FEO], 0.0);
    double h2  = fmax(y[ULG_CHEM_H2],  0.0);

    /* Forward replay storing compact trace on stack */
    double lo0 = -fmin(co2, 0.5 * h2o), hi0 = fmin(ch4, 0.5 * o2);
    double lo1 = -0.5 * h2o,            hi1 = fmin(0.5 * h2, o2);
    double lo2 = -fmin(feo, h2),        hi2 = fmin(fe, h2o);

    double m0 = fmin(dxi_in[0], hi0), d[3];
    double m1 = fmin(dxi_in[1], hi1);
    double m2 = fmin(dxi_in[2], hi2);
    d[0] = fmax(lo0, m0);
    d[1] = fmax(lo1, m1);
    d[2] = fmax(lo2, m2);

    /* Record 3 passes * 3 species */
    double d_pass[9][3];
    double sc_pass[9], c_pass[9];
    int    trig_pass[9];
    for (int p = 0; p < 3; ++p) {
        /* 0: O2 */
        int idx0 = 3 * p + 0;
        memcpy(d_pass[idx0], d, sizeof(d));
        double c_o2 = fmax(2.0 * d[0], 0.0) + fmax(d[1], 0.0);
        double p_o2 = fmax(-2.0 * d[0], 0.0) + fmax(-d[1], 0.0);
        trig_pass[idx0] = (c_o2 > o2 + p_o2 && c_o2 > 1e-30);
        c_pass[idx0] = c_o2;
        if (trig_pass[idx0]) {
            double sc = c_eps * (o2 + p_o2) / c_o2;
            sc_pass[idx0] = sc;
            if (d[0] > 0.0) d[0] *= sc;
            if (d[1] > 0.0) d[1] *= sc;
        }
        /* 1: H2O */
        int idx1 = 3 * p + 1;
        memcpy(d_pass[idx1], d, sizeof(d));
        double c_h2o = fmax(-2.0 * d[0], 0.0) + fmax(-2.0 * d[1], 0.0) + fmax(d[2], 0.0);
        double p_h2o = fmax(2.0 * d[0], 0.0) + fmax(2.0 * d[1], 0.0) + fmax(-d[2], 0.0);
        trig_pass[idx1] = (c_h2o > h2o + p_h2o && c_h2o > 1e-30);
        c_pass[idx1] = c_h2o;
        if (trig_pass[idx1]) {
            double sc = c_eps * (h2o + p_h2o) / c_h2o;
            sc_pass[idx1] = sc;
            if (d[0] < 0.0) d[0] *= sc;
            if (d[1] < 0.0) d[1] *= sc;
            if (d[2] > 0.0) d[2] *= sc;
        }
        /* 2: H2 */
        int idx2 = 3 * p + 2;
        memcpy(d_pass[idx2], d, sizeof(d));
        double c_h2 = fmax(2.0 * d[1], 0.0) + fmax(-d[2], 0.0);
        double p_h2 = fmax(-2.0 * d[1], 0.0) + fmax(d[2], 0.0);
        trig_pass[idx2] = (c_h2 > h2 + p_h2 && c_h2 > 1e-30);
        c_pass[idx2] = c_h2;
        if (trig_pass[idx2]) {
            double sc = c_eps * (h2 + p_h2) / c_h2;
            sc_pass[idx2] = sc;
            if (d[1] > 0.0) d[1] *= sc;
            if (d[2] < 0.0) d[2] *= sc;
        }
    }

    /* Record up to 8 safety scaling iterations */
    double d_safe[8][3], alpha_safe[8], mult_safe[8], dy_safe[8];
    int    s_safe[8], zero_safe[8];
    int    n_safe = 0;
    for (int iter = 0; iter < 8; ++iter) {
        double y_chk[8];
        chem_apply_stoich(y, d, y_chk);
        double alpha = 1.0;
        int best_s = -1;
        double best_dy = 0.0;
        bool any_neg = false;
        for (int s = 0; s < 8; ++s) {
            if (y_chk[s] < 0.0) {
                any_neg = true;
                double dy_s = y_chk[s] - y[s];
                if (dy_s < -1e-300) {
                    double a = -y[s] / dy_s;
                    if (a < alpha) { alpha = a; best_s = s; best_dy = dy_s; }
                } else {
                    alpha = 0.0; best_s = -1;
                }
            }
        }
        if (!any_neg) break;
        memcpy(d_safe[n_safe], d, sizeof(d));
        s_safe[n_safe] = best_s;
        dy_safe[n_safe] = best_dy;
        if (alpha <= 0.0) {
            zero_safe[n_safe] = 1;
            alpha_safe[n_safe] = 0.0;
            mult_safe[n_safe] = 0.0;
            n_safe++;
            d[0] = 0.0; d[1] = 0.0; d[2] = 0.0;
            break;
        }
        zero_safe[n_safe] = 0;
        double mf = c_eps * ((iter >= 2) ? 0.5 : 1.0);
        alpha_safe[n_safe] = alpha;
        mult_safe[n_safe] = mf;
        n_safe++;
        double scale = alpha * mf;
        d[0] *= scale; d[1] *= scale; d[2] *= scale;
    }

    /* Reverse pass */
    double ad[3] = { ad_out[0], ad_out[1], ad_out[2] };
    double ach4 = 0.0, ao2 = 0.0, aco2 = 0.0, ah2o = 0.0, afe = 0.0, afeo = 0.0, ah2 = 0.0;

    for (int k = n_safe - 1; k >= 0; --k) {
        if (zero_safe[k]) {
            ad[0] = 0.0; ad[1] = 0.0; ad[2] = 0.0;
            continue;
        }
        double scale = alpha_safe[k] * mult_safe[k];
        double a_scale = ad[0] * d_safe[k][0] + ad[1] * d_safe[k][1] + ad[2] * d_safe[k][2];
        ad[0] *= scale; ad[1] *= scale; ad[2] *= scale;
        int bs = s_safe[k];
        if (bs >= 0) {
            double a_alpha = a_scale * mult_safe[k];
            double dy_s = dy_safe[k];
            ay[bs] += a_alpha * (-1.0 / dy_s);
            double a_dy = a_alpha * (y[bs] / (dy_s * dy_s));
            double ay_tmp[8] = { 0, 0, 0, 0, 0, 0, 0, 0 };
            ay_tmp[bs] = a_dy;
            chem_apply_stoich_vjp(ay_tmp, ad);
        }
    }

    for (int p = 2; p >= 0; --p) {
        /* Reverse 2: H2 */
        int idx2 = 3 * p + 2;
        if (trig_pass[idx2]) {
            const double* db = d_pass[idx2];
            double sc = sc_pass[idx2], c_h2 = c_pass[idx2];
            double a_sc = 0.0;
            if (db[1] > 0.0) { a_sc += ad[1] * db[1]; ad[1] *= sc; }
            if (db[2] < 0.0) { a_sc += ad[2] * db[2]; ad[2] *= sc; }
            double a_lim = a_sc * c_eps / c_h2;
            double a_c   = -a_sc * sc / c_h2;
            ah2 += a_lim;
            if (db[1] < 0.0) ad[1] -= 2.0 * a_lim;
            if (db[2] > 0.0) ad[2] += a_lim;
            if (db[1] > 0.0) ad[1] += 2.0 * a_c;
            if (db[2] < 0.0) ad[2] -= a_c;
        }
        /* Reverse 1: H2O */
        int idx1 = 3 * p + 1;
        if (trig_pass[idx1]) {
            const double* db = d_pass[idx1];
            double sc = sc_pass[idx1], c_h2o = c_pass[idx1];
            double a_sc = 0.0;
            if (db[0] < 0.0) { a_sc += ad[0] * db[0]; ad[0] *= sc; }
            if (db[1] < 0.0) { a_sc += ad[1] * db[1]; ad[1] *= sc; }
            if (db[2] > 0.0) { a_sc += ad[2] * db[2]; ad[2] *= sc; }
            double a_lim = a_sc * c_eps / c_h2o;
            double a_c   = -a_sc * sc / c_h2o;
            ah2o += a_lim;
            if (db[0] > 0.0) ad[0] += 2.0 * a_lim;
            if (db[1] > 0.0) ad[1] += 2.0 * a_lim;
            if (db[2] < 0.0) ad[2] -= a_lim;
            if (db[0] < 0.0) ad[0] -= 2.0 * a_c;
            if (db[1] < 0.0) ad[1] -= 2.0 * a_c;
            if (db[2] > 0.0) ad[2] += a_c;
        }
        /* Reverse 0: O2 */
        int idx0 = 3 * p + 0;
        if (trig_pass[idx0]) {
            const double* db = d_pass[idx0];
            double sc = sc_pass[idx0], c_o2 = c_pass[idx0];
            double a_sc = 0.0;
            if (db[0] > 0.0) { a_sc += ad[0] * db[0]; ad[0] *= sc; }
            if (db[1] > 0.0) { a_sc += ad[1] * db[1]; ad[1] *= sc; }
            double a_lim = a_sc * c_eps / c_o2;
            double a_c   = -a_sc * sc / c_o2;
            ao2 += a_lim;
            if (db[0] < 0.0) ad[0] -= 2.0 * a_lim;
            if (db[1] < 0.0) ad[1] -= a_lim;
            if (db[0] > 0.0) ad[0] += 2.0 * a_c;
            if (db[1] > 0.0) ad[1] += a_c;
        }
    }

    /* Reverse box clamps */
    if (lo0 > m0) {
        if (co2 <= 0.5 * h2o) aco2 -= ad[0]; else ah2o -= 0.5 * ad[0];
    } else if (dxi_in[0] <= hi0) {
        adxi_in[0] += ad[0];
    } else {
        if (ch4 <= 0.5 * o2) ach4 += ad[0]; else ao2 += 0.5 * ad[0];
    }

    if (lo1 > m1) {
        ah2o -= 0.5 * ad[1];
    } else if (dxi_in[1] <= hi1) {
        adxi_in[1] += ad[1];
    } else {
        if (0.5 * h2 <= o2) ah2 += 0.5 * ad[1]; else ao2 += ad[1];
    }

    if (lo2 > m2) {
        if (feo <= h2) afeo -= ad[2]; else ah2 -= ad[2];
    } else if (dxi_in[2] <= hi2) {
        adxi_in[2] += ad[2];
    } else {
        if (fe <= h2o) afe += ad[2]; else ah2o += ad[2];
    }

    if (y[ULG_CHEM_CH4] > 0.0) ay[ULG_CHEM_CH4] += ach4;
    if (y[ULG_CHEM_O2]  > 0.0) ay[ULG_CHEM_O2]  += ao2;
    if (y[ULG_CHEM_CO2] > 0.0) ay[ULG_CHEM_CO2] += aco2;
    if (y[ULG_CHEM_H2O] > 0.0) ay[ULG_CHEM_H2O] += ah2o;
    if (y[ULG_CHEM_FE]  > 0.0) ay[ULG_CHEM_FE]  += afe;
    if (y[ULG_CHEM_FEO] > 0.0) ay[ULG_CHEM_FEO] += afeo;
    if (y[ULG_CHEM_H2]  > 0.0) ay[ULG_CHEM_H2]  += ah2;
}

typedef struct chem_substep_rec_t {
    int    kind;    /* 0 = Rosenbrock-2, 1 = Implicit Euler + Patankar */
    double ht;
    double y_in[8];
    double s1[3];   /* k1 for kind==0; dxi_ie for kind==1 */
    double s2[3];   /* k2 for kind==0; unused for kind==1 */
} chem_substep_rec_t;

static inline double chem_d_rate_dT(double rate, double T, double b_exp, double Ea_R, int* ok) {
    if (rate == 0.0 || (b_exp == 0.0 && Ea_R == 0.0)) {
        return 0.0;
    }
    double rate_over_T = rate / T;
    if (rate_over_T == 0.0) {
        return 0.0;
    }
    double inner = b_exp + ((Ea_R == 0.0) ? 0.0 : (Ea_R / T));
    double d = rate_over_T * inner;
    if (!isfinite(d)) {
        if (isfinite(rate_over_T)) {
            double t_b = rate_over_T * b_exp;
            double t_e = (Ea_R == 0.0) ? 0.0 : ((rate_over_T / T) * Ea_R);
            d = t_b + t_e;
        }
        if (!isfinite(d)) {
            *ok = 0;
            return 0.0;
        }
    }
    return d;
}

ulg_status_t ulg_mp_chemistry_adjoint(
    const ulg_mp_chem_config_t* cfg,
    const double* species0,
    const double* dL_dspecies_out,
    double* species_out,
    double* dL_dspecies0,
    double* dL_dtemp_k,
    double  dL_dA_f[3]
) {
    if (!cfg || !species0) return ULG_ERR_INVALID_ARG;
    if (cfg->n_cells == 0u || cfg->n_cells > 1048576u ||
        cfg->n_steps == 0u || cfg->n_steps > 20000u ||
        !isfinite(cfg->dt) || cfg->dt <= 0.0) {
        return ULG_ERR_INVALID_ARG;
    }
    if (!cfg->cell_temp_k && (!isfinite(cfg->temp_k) || cfg->temp_k <= 0.0)) {
        return ULG_ERR_INVALID_ARG;
    }
    for (int k = 0; k < 3; ++k) {
        if (!isfinite(cfg->A_pre[k]) || cfg->A_pre[k] < 0.0 ||
            !isfinite(cfg->b_exp[k]) || !isfinite(cfg->Ea_R[k]) ||
            !isfinite(cfg->K_eq_inv[k]) || cfg->K_eq_inv[k] < 0.0) {
            return ULG_ERR_INVALID_ARG;
        }
    }

    const uint32_t N = cfg->n_cells;
    const uint32_t n_steps = cfg->n_steps;
    for (uint32_t c = 0u; c < N; ++c) {
        if (cfg->cell_temp_k && (!isfinite(cfg->cell_temp_k[c]) || cfg->cell_temp_k[c] <= 0.0)) {
            return ULG_ERR_INVALID_ARG;
        }
        for (int s = 0; s < 8; ++s) {
            size_t idx = (size_t)c * 8u + (size_t)s;
            if (!isfinite(species0[idx]) || species0[idx] < 0.0) return ULG_ERR_INVALID_ARG;
            if (dL_dspecies_out && !isfinite(dL_dspecies_out[idx])) return ULG_ERR_INVALID_ARG;
        }
    }

    size_t max_rec_per_cell = 0u, tape_bytes = 0u;
    if (!mp_safe_mul_size((size_t)n_steps, 32u, &max_rec_per_cell) ||
        !mp_safe_mul_size(max_rec_per_cell, sizeof(chem_substep_rec_t), &tape_bytes) ||
        tape_bytes > 256u * 1024u * 1024u) {
        return ULG_ERR_CAPACITY;
    }

    chem_substep_rec_t* tape = (chem_substep_rec_t*)malloc(tape_bytes);
    double* y_out_buf  = (double*)malloc((size_t)N * 8u * sizeof(double));
    double* g_y0_buf   = (double*)malloc((size_t)N * 8u * sizeof(double));
    double* g_temp_buf = (double*)malloc((size_t)N * sizeof(double));
    double* t_copy     = (double*)malloc((size_t)N * sizeof(double));
    double* y0_copy    = (double*)malloc((size_t)N * 8u * sizeof(double));
    double* cot_copy   = (double*)calloc((size_t)N * 8u, sizeof(double));
    if (!tape || !y_out_buf || !g_y0_buf || !g_temp_buf || !t_copy || !y0_copy || !cot_copy) {
        free(tape); free(y_out_buf); free(g_y0_buf); free(g_temp_buf);
        free(t_copy); free(y0_copy); free(cot_copy);
        return ULG_ERR_OOM;
    }

    /* Copy inputs BEFORE writing any outputs (pointer-aliasing safe) */
    memcpy(y0_copy, species0, (size_t)N * 8u * sizeof(double));
    if (dL_dspecies_out) memcpy(cot_copy, dL_dspecies_out, (size_t)N * 8u * sizeof(double));
    for (uint32_t c = 0u; c < N; ++c) {
        t_copy[c] = cfg->cell_temp_k ? cfg->cell_temp_k[c] : cfg->temp_k;
    }

    const double gam = 1.0 - 0.5 * sqrt(2.0);
    const double h_nom = cfg->dt;
    double total_g_A[3] = { 0.0, 0.0, 0.0 };
    ulg_status_t status = ULG_OK;

    for (uint32_t c = 0u; c < N && status == ULG_OK; ++c) {
        double y[8];
        memcpy(y, &y0_copy[(size_t)c * 8u], sizeof(y));
        const double T = t_copy[c];

        double kf[3], kr[3], base_rate[3], dkf_dT[3], dkr_dT[3];
        for (int k = 0; k < 3; ++k) {
            base_rate[k] = pow(T, cfg->b_exp[k]) * exp(-cfg->Ea_R[k] / T);
            kf[k] = cfg->A_pre[k] * base_rate[k];
            kr[k] = kf[k] * cfg->K_eq_inv[k];
            if (!isfinite(base_rate[k]) || !isfinite(kf[k]) || !isfinite(kr[k])) {
                status = ULG_ERR_ENVELOPE_EXIT;
                break;
            }
            int dr_ok = 1;
            dkf_dT[k] = chem_d_rate_dT(kf[k], T, cfg->b_exp[k], cfg->Ea_R[k], &dr_ok);
            dkr_dT[k] = chem_d_rate_dT(kr[k], T, cfg->b_exp[k], cfg->Ea_R[k], &dr_ok);
            if (!dr_ok) {
                status = ULG_ERR_ENVELOPE_EXIT;
                break;
            }
        }
        if (status != ULG_OK) break;

        size_t n_rec = 0u;
        for (uint32_t st = 0u; st < n_steps && status == ULG_OK; ++st) {
            double t_rem = h_nom;
            double ht = h_nom;
            uint32_t halves = 0u;
            for (uint32_t attempt = 0u; attempt < 32u && t_rem > 1e-13 * h_nom; ++attempt) {
                if (attempt == 31u || ht > t_rem) ht = t_rem;
                double J[3][3];
                chem_jacobian_eval(y, kf, kr, J);
                for (int a = 0; a < 3; ++a) {
                    for (int b = 0; b < 3; ++b) {
                        if (!isfinite(J[a][b])) { status = ULG_ERR_ENVELOPE_EXIT; break; }
                    }
                    if (status != ULG_OK) break;
                }
                if (status != ULG_OK) break;

                double gh = gam * ht;
                double M[3][3];
                for (int a = 0; a < 3; ++a) {
                    for (int b = 0; b < 3; ++b) {
                        M[a][b] = ((a == b) ? 1.0 : 0.0) - gh * J[a][b];
                    }
                }
                double rn[3], rhs1[3], k1[3];
                chem_eval_rates(y, kf, kr, rn);
                if (!isfinite(rn[0]) || !isfinite(rn[1]) || !isfinite(rn[2])) {
                    status = ULG_ERR_ENVELOPE_EXIT;
                    break;
                }
                rhs1[0] = ht * rn[0]; rhs1[1] = ht * rn[1]; rhs1[2] = ht * rn[2];

                bool accepted = false;
                if (chem_solve3x3_pivoted(M, rhs1, k1)) {
                    double y1[8];
                    chem_apply_stoich(y, k1, y1);
                    if (chem_all_nonneg(y1)) {
                        double r1[3], rhs2[3], k2[3];
                        chem_eval_rates(y1, kf, kr, r1);
                        rhs2[0] = ht * r1[0] - 2.0 * k1[0];
                        rhs2[1] = ht * r1[1] - 2.0 * k1[1];
                        rhs2[2] = ht * r1[2] - 2.0 * k1[2];
                        if (isfinite(r1[0]) && isfinite(r1[1]) && isfinite(r1[2]) &&
                            chem_solve3x3_pivoted(M, rhs2, k2)) {
                            double dxi[3] = {
                                1.5 * k1[0] + 0.5 * k2[0],
                                1.5 * k1[1] + 0.5 * k2[1],
                                1.5 * k1[2] + 0.5 * k2[2]
                            };
                            double y2[8];
                            chem_apply_stoich(y, dxi, y2);
                            if (chem_all_nonneg(y2)) {
                                if (n_rec >= max_rec_per_cell) { status = ULG_ERR_CAPACITY; break; }
                                tape[n_rec].kind = 0;
                                tape[n_rec].ht   = ht;
                                memcpy(tape[n_rec].y_in, y, sizeof(y));
                                memcpy(tape[n_rec].s1, k1, sizeof(k1));
                                memcpy(tape[n_rec].s2, k2, sizeof(k2));
                                n_rec++;
                                memcpy(y, y2, sizeof(y2));
                                t_rem -= ht;
                                ht = fmin(t_rem, ht * 2.0);
                                halves = 0u;
                                accepted = true;
                            }
                        }
                    }
                }
                if (!accepted && status == ULG_OK) {
                    if (halves < 8u && attempt < 28u && ht > 1e-7 * h_nom) {
                        ht *= 0.5;
                        halves++;
                    } else {
                        double h_fb = (attempt >= 31u) ? t_rem : ht;
                        double IE[3][3];
                        for (int a = 0; a < 3; ++a) {
                            for (int b = 0; b < 3; ++b) {
                                IE[a][b] = ((a == b) ? 1.0 : 0.0) - h_fb * J[a][b];
                                if (!isfinite(IE[a][b])) status = ULG_ERR_ENVELOPE_EXIT;
                            }
                        }
                        double rhs_ie[3] = { h_fb * rn[0], h_fb * rn[1], h_fb * rn[2] };
                        double dxi_ie[3] = { 0.0, 0.0, 0.0 };
                        if (status != ULG_OK ||
                            !isfinite(rhs_ie[0]) || !isfinite(rhs_ie[1]) || !isfinite(rhs_ie[2]) ||
                            !chem_solve3x3_pivoted(IE, rhs_ie, dxi_ie)) {
                            status = ULG_ERR_ENVELOPE_EXIT;
                            break;
                        }
                        double dxi_safe[3], y_fb[8];
                        chem_patankar_damp(y, dxi_ie, dxi_safe);
                        chem_apply_stoich(y, dxi_safe, y_fb);
                        if (!chem_all_nonneg(y_fb)) { status = ULG_ERR_ENVELOPE_EXIT; break; }
                        if (n_rec >= max_rec_per_cell) { status = ULG_ERR_CAPACITY; break; }
                        tape[n_rec].kind = 1;
                        tape[n_rec].ht   = h_fb;
                        memcpy(tape[n_rec].y_in, y, sizeof(y));
                        memcpy(tape[n_rec].s1, dxi_ie, sizeof(dxi_ie));
                        memset(tape[n_rec].s2, 0, sizeof(tape[n_rec].s2));
                        n_rec++;
                        memcpy(y, y_fb, sizeof(y_fb));
                        t_rem -= h_fb;
                        ht = fmin(t_rem, h_fb * 2.0);
                        halves = 0u;
                    }
                }
            }
            if (status == ULG_OK && t_rem > 1e-12 * h_nom) {
                status = ULG_ERR_ENVELOPE_EXIT;
            }
        }
        if (status != ULG_OK) break;

        memcpy(&y_out_buf[(size_t)c * 8u], y, sizeof(y));

        /* Exact reverse-mode pass through all taped substeps of cell c */
        double adj_y[8];
        memcpy(adj_y, &cot_copy[(size_t)c * 8u], sizeof(adj_y));
        double adj_kf[3] = { 0.0, 0.0, 0.0 };
        double adj_kr[3] = { 0.0, 0.0, 0.0 };

        for (int64_t r = (int64_t)n_rec - 1; r >= 0 && status == ULG_OK; --r) {
            const chem_substep_rec_t* rec = &tape[r];
            const double* yin = rec->y_in;
            const double ht = rec->ht;
            double J[3][3];
            chem_jacobian_eval(yin, kf, kr, J);

            double ay_prev[8];
            memcpy(ay_prev, adj_y, sizeof(ay_prev));

            if (rec->kind == 0) {
                const double* k1 = rec->s1;
                const double* k2 = rec->s2;
                double gh = gam * ht;
                double MT[3][3];
                for (int a = 0; a < 3; ++a) {
                    for (int b = 0; b < 3; ++b) {
                        MT[a][b] = ((a == b) ? 1.0 : 0.0) - gh * J[b][a];
                    }
                }
                double adxi[3] = { 0.0, 0.0, 0.0 };
                chem_apply_stoich_vjp(adj_y, adxi);
                double ak1[3] = { 1.5 * adxi[0], 1.5 * adxi[1], 1.5 * adxi[2] };
                double ak2[3] = { 0.5 * adxi[0], 0.5 * adxi[1], 0.5 * adxi[2] };

                /* Solve M^T * lam2 = ak2 */
                double lam2[3];
                if (!chem_solve3x3_pivoted(MT, ak2, lam2)) { status = ULG_ERR_ENVELOPE_EXIT; break; }
                double aM[3][3];
                for (int a = 0; a < 3; ++a) {
                    for (int b = 0; b < 3; ++b) aM[a][b] = -lam2[a] * k2[b];
                }
                double ar1[3] = { ht * lam2[0], ht * lam2[1], ht * lam2[2] };
                for (int k = 0; k < 3; ++k) ak1[k] -= 2.0 * lam2[k];

                double y1[8];
                chem_apply_stoich(yin, k1, y1);
                double ay1[8] = { 0, 0, 0, 0, 0, 0, 0, 0 };
                chem_eval_rates_vjp(y1, kf, kr, ar1, ay1, adj_kf, adj_kr);
                for (int s = 0; s < 8; ++s) ay_prev[s] += ay1[s];
                chem_apply_stoich_vjp(ay1, ak1);

                /* Solve M^T * lam1 = ak1 */
                double lam1[3];
                if (!chem_solve3x3_pivoted(MT, ak1, lam1)) { status = ULG_ERR_ENVELOPE_EXIT; break; }
                for (int a = 0; a < 3; ++a) {
                    for (int b = 0; b < 3; ++b) aM[a][b] -= lam1[a] * k1[b];
                }
                double arn[3] = { ht * lam1[0], ht * lam1[1], ht * lam1[2] };
                chem_eval_rates_vjp(yin, kf, kr, arn, ay_prev, adj_kf, adj_kr);

                double aJ[3][3];
                for (int a = 0; a < 3; ++a) {
                    for (int b = 0; b < 3; ++b) aJ[a][b] = -gh * aM[a][b];
                }
                chem_jacobian_vjp(yin, kf, kr, aJ, ay_prev, adj_kf, adj_kr);
            } else {
                /* Implicit Euler + Patankar damper VJP */
                const double* dxi_ie = rec->s1;
                double adxi_safe[3] = { 0.0, 0.0, 0.0 };
                chem_apply_stoich_vjp(adj_y, adxi_safe);
                double adxi_ie[3] = { 0.0, 0.0, 0.0 };
                chem_patankar_damp_vjp(yin, dxi_ie, adxi_safe, ay_prev, adxi_ie);

                double IET[3][3];
                for (int a = 0; a < 3; ++a) {
                    for (int b = 0; b < 3; ++b) {
                        IET[a][b] = ((a == b) ? 1.0 : 0.0) - ht * J[b][a];
                    }
                }
                double lam[3];
                if (!chem_solve3x3_pivoted(IET, adxi_ie, lam)) { status = ULG_ERR_ENVELOPE_EXIT; break; }
                double arn[3] = { ht * lam[0], ht * lam[1], ht * lam[2] };
                chem_eval_rates_vjp(yin, kf, kr, arn, ay_prev, adj_kf, adj_kr);

                double aJ[3][3];
                for (int a = 0; a < 3; ++a) {
                    for (int b = 0; b < 3; ++b) aJ[a][b] = ht * lam[a] * dxi_ie[b];
                }
                chem_jacobian_vjp(yin, kf, kr, aJ, ay_prev, adj_kf, adj_kr);
            }
            memcpy(adj_y, ay_prev, sizeof(adj_y));
        }
        if (status != ULG_OK) break;

        double g_T = 0.0;
        for (int k = 0; k < 3; ++k) {
            g_T += adj_kf[k] * dkf_dT[k] + adj_kr[k] * dkr_dT[k];
            total_g_A[k] += (adj_kf[k] + adj_kr[k] * cfg->K_eq_inv[k]) * base_rate[k];
        }
        if (!isfinite(g_T)) { status = ULG_ERR_ENVELOPE_EXIT; break; }
        for (int s = 0; s < 8; ++s) {
            if (!isfinite(adj_y[s])) { status = ULG_ERR_ENVELOPE_EXIT; break; }
            g_y0_buf[(size_t)c * 8u + (size_t)s] = adj_y[s];
        }
        g_temp_buf[c] = g_T;
    }

    if (status == ULG_OK) {
        for (int k = 0; k < 3; ++k) {
            if (!isfinite(total_g_A[k])) status = ULG_ERR_ENVELOPE_EXIT;
        }
    }

    if (status == ULG_OK) {
        if (species_out)  memcpy(species_out,  y_out_buf,  (size_t)N * 8u * sizeof(double));
        if (dL_dspecies0) memcpy(dL_dspecies0, g_y0_buf,   (size_t)N * 8u * sizeof(double));
        if (dL_dtemp_k)   memcpy(dL_dtemp_k,   g_temp_buf, (size_t)N * sizeof(double));
        if (dL_dA_f) {
            dL_dA_f[0] = total_g_A[0];
            dL_dA_f[1] = total_g_A[1];
            dL_dA_f[2] = total_g_A[2];
        }
    }

    free(tape); free(y_out_buf); free(g_y0_buf); free(g_temp_buf);
    free(t_copy); free(y0_copy); free(cot_copy);
    return status;
}

/* ============================================================================
 * Solver 4: Relativistic Vay & Boris Particle Pusher + Exact Vay Adjoint
 * ========================================================================== */

void ulg_mp_accel_config_init(ulg_mp_accel_config_t* cfg) {
    if (!cfg) return;
    memset(cfg, 0, sizeof(*cfg));
    cfg->n_particles = 1u;
    cfg->n_steps     = 100u;
    cfg->pusher_mode = ULG_MP_PUSHER_VAY;
    cfg->use_gpu     = 0u;
    cfg->dt          = 1e-10;
    cfg->c_light     = ULG_MP_C_LIGHT_SI;
}

static inline double mp_gamma_m1_from_w2(double w2) {
    double g = sqrt(1.0 + w2);
    return w2 / (1.0 + g);
}

static inline double mp_gamma_from_w(const double w[3]) {
    double w2 = w[0] * w[0] + w[1] * w[1] + w[2] * w[2];
    return 1.0 + mp_gamma_m1_from_w2(w2);
}

static inline double mp_vay_discriminant_f64(double sig, double q_term) {
    double s_scale = fmax(fabs(sig), 2.0 * sqrt(fmax(0.0, q_term)));
    if (s_scale > 1.0e100) {
        int exp_k = 0;
        (void)frexp(s_scale, &exp_k);
        double sig_s = ldexp(sig, -exp_k);
        double q_s   = ldexp(q_term, -2 * exp_k);
        return ldexp(sqrt(sig_s * sig_s + 4.0 * q_s), exp_k);
    }
    return sqrt(sig * sig + 4.0 * q_term);
}

static inline void mp_cross3(const double a[3], const double b[3], double out[3]) {
    out[0] = a[1] * b[2] - a[2] * b[1];
    out[1] = a[2] * b[0] - a[0] * b[2];
    out[2] = a[0] * b[1] - a[1] * b[0];
}

static inline double mp_dot3(const double a[3], const double b[3]) {
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

static ulg_status_t accel_validate_inputs(
    const ulg_mp_accel_config_t* cfg,
    const double* pos,
    const double* u_vel,
    const double* q_over_m,
    double* out_c
) {
    if (!cfg || !pos || !u_vel || !q_over_m) return ULG_ERR_INVALID_ARG;
    if (cfg->n_particles == 0u || cfg->n_particles > 1048576u ||
        cfg->n_steps == 0u || cfg->n_steps > 10000000u ||
        cfg->pusher_mode > 1u || cfg->use_gpu > 2u) {
        return ULG_ERR_INVALID_ARG;
    }
    if (!isfinite(cfg->dt) || cfg->dt <= 0.0) return ULG_ERR_INVALID_ARG;
    double c = (cfg->c_light == 0.0) ? ULG_MP_C_LIGHT_SI : cfg->c_light;
    if (!isfinite(c) || c <= 0.0) return ULG_ERR_INVALID_ARG;
    for (int k = 0; k < 3; ++k) {
        if (!isfinite(cfg->E_field[k]) || !isfinite(cfg->B_field[k])) return ULG_ERR_INVALID_ARG;
    }
    for (uint32_t i = 0u; i < cfg->n_particles; ++i) {
        if (!isfinite(q_over_m[i]) ||
            !isfinite(pos[3u*i+0u]) || !isfinite(pos[3u*i+1u]) || !isfinite(pos[3u*i+2u]) ||
            !isfinite(u_vel[3u*i+0u]) || !isfinite(u_vel[3u*i+1u]) || !isfinite(u_vel[3u*i+2u])) {
            return ULG_ERR_INVALID_ARG;
        }
    }
    *out_c = c;
    return ULG_OK;
}

#ifdef __APPLE__
static bool accel_metal_ds_in_range(
    const ulg_mp_accel_config_t* cfg,
    const double* pos,
    const double* u_vel,
    const double* q_over_m,
    double c
) {
    const double dt = cfg->dt;
    const double inv_c = 1.0 / c;
    if (!mp_f32_nonzero_ok(dt, 1e-34, 1e34) ||
        !mp_f32_nonzero_ok(0.5 * dt, 1e-34, 1e34) ||
        !mp_f32_nonzero_ok(c, 1e-30, 1e30) ||
        !mp_f32_nonzero_ok(0.5 * c * dt, 1e-34, 1e34)) {
        return false;
    }
    for (int k = 0; k < 3; ++k) {
        if (!mp_f32_nonzero_ok(cfg->E_field[k], 1e-34, 1e34) ||
            !mp_f32_nonzero_ok(cfg->B_field[k], 1e-34, 1e34)) {
            return false;
        }
    }
    for (uint32_t i = 0u; i < cfg->n_particles; ++i) {
        double qm = q_over_m[i];
        if (!mp_f32_nonzero_ok(qm, 1e-34, 1e34)) return false;
        double half_dt_qm = 0.5 * dt * qm;
        if (!mp_f32_nonzero_ok(half_dt_qm, 1e-34, 1e34)) return false;
        for (int k = 0; k < 3; ++k) {
            double xk = pos[3u * i + (uint32_t)k];
            double uk = u_vel[3u * i + (uint32_t)k];
            double wk = uk * inv_c;
            double ek = half_dt_qm * inv_c * cfg->E_field[k];
            double tk = half_dt_qm * cfg->B_field[k];
            if (!mp_f32_nonzero_ok(xk, 1e-34, 1e34) ||
                !mp_f32_nonzero_ok(uk, 1e-34, 1e34) ||
                !mp_f32_nonzero_ok(wk, 1e-17, 1e18) ||
                !mp_f32_nonzero_ok(ek, 1e-34, 1e18) ||
                !mp_f32_nonzero_ok(tk, 1e-34, 1e18)) {
                return false;
            }
        }
    }
    return true;
}
#endif

ulg_status_t ulg_mp_step_accel_vay_boris(
    const ulg_mp_accel_config_t* cfg,
    double* pos,
    double* u_vel,
    const double* q_over_m,
    double* gamma_out,
    double* gamma_m1_out,
    ulg_mp_accel_stats_t* out_stats
) {
    if (!cfg || !pos || !u_vel || !q_over_m) return ULG_ERR_INVALID_ARG;
    if (cfg->n_particles == 0u || cfg->n_particles > 1048576u ||
        cfg->n_steps == 0u || cfg->n_steps > 10000000u ||
        cfg->pusher_mode > 1u || cfg->use_gpu > 2u) {
        return ULG_ERR_INVALID_ARG;
    }
    if (cfg->use_gpu >= 1u) {
#ifdef __APPLE__
        if (ulg_mp_metal_available()) {
            /* Exact Metal buffer size: sizeof(params)=80 + N*sizeof(particle)=80 + flags=16 */
            const uint64_t metal_bytes =
                80ull + (uint64_t)cfg->n_particles * 80ull + 16ull;
            if (metal_bytes >= (uint64_t)ULG_MP_MAX_METAL_BUFFER_BYTES) {
                return ULG_ERR_CAPACITY;
            }
        } else if (cfg->use_gpu == 2u) {
            return ULG_ERR_UNAVAILABLE;
        }
#else
        if (cfg->use_gpu == 2u) {
            return ULG_ERR_UNAVAILABLE;
        }
#endif
    }

    double c = 0.0;
    ulg_status_t vst = accel_validate_inputs(cfg, pos, u_vel, q_over_m, &c);
    if (vst != ULG_OK) return vst;

    if (cfg->use_gpu >= 1u) {
#ifdef __APPLE__
        if (ulg_mp_metal_available()) {
            if (!accel_metal_ds_in_range(cfg, pos, u_vel, q_over_m, c)) {
                if (cfg->use_gpu == 2u) {
                    return ULG_ERR_ENVELOPE_EXIT;
                }
                /* use_gpu == 1 (AUTO): cleanly fall back to exact CPU FP64 */
            } else {
                ulg_mp_accel_config_t norm = *cfg;
                norm.c_light = c;
                if (cfg->use_gpu == 2u) {
                    return ulg_mp_metal_accel_vay_boris(&norm, pos, u_vel, q_over_m, gamma_out, gamma_m1_out, out_stats);
                }
                const size_t n_p = (size_t)cfg->n_particles;
                size_t vec3_bytes = 0u, vec1_bytes = 0u;
                if (!mp_safe_mul_size(n_p, 3u * sizeof(double), &vec3_bytes) ||
                    !mp_safe_mul_size(n_p, sizeof(double), &vec1_bytes)) {
                    return ULG_ERR_OOM;
                }
                double* tmp_pos = (double*)malloc(vec3_bytes);
                double* tmp_u   = (double*)malloc(vec3_bytes);
                double* tmp_gam = gamma_out ? (double*)malloc(vec1_bytes) : NULL;
                double* tmp_gm1 = gamma_m1_out ? (double*)malloc(vec1_bytes) : NULL;
                if (!tmp_pos || !tmp_u || (gamma_out && !tmp_gam) || (gamma_m1_out && !tmp_gm1)) {
                    free(tmp_pos); free(tmp_u); free(tmp_gam); free(tmp_gm1);
                    return ULG_ERR_OOM;
                }
                memcpy(tmp_pos, pos,   vec3_bytes);
                memcpy(tmp_u,   u_vel, vec3_bytes);
                ulg_mp_accel_stats_t tmp_stats;
                ulg_status_t mst = ulg_mp_metal_accel_vay_boris(
                    &norm, tmp_pos, tmp_u, q_over_m, tmp_gam, tmp_gm1,
                    out_stats ? &tmp_stats : NULL
                );
                if (mst == ULG_OK) {
                    memcpy(pos,   tmp_pos, vec3_bytes);
                    memcpy(u_vel, tmp_u,   vec3_bytes);
                    if (gamma_out)    memcpy(gamma_out,    tmp_gam, vec1_bytes);
                    if (gamma_m1_out) memcpy(gamma_m1_out, tmp_gm1, vec1_bytes);
                    if (out_stats)    *out_stats = tmp_stats;
                    free(tmp_pos); free(tmp_u); free(tmp_gam); free(tmp_gm1);
                    return ULG_OK;
                }
                free(tmp_pos); free(tmp_u); free(tmp_gam); free(tmp_gm1);
                if (mst != ULG_ERR_ENVELOPE_EXIT && mst != ULG_ERR_UNAVAILABLE) {
                    return mst;
                }
                /* use_gpu == 1 (AUTO): cleanly fall back to exact CPU FP64 on untouched inputs */
            }
        }
#endif
    }

    const uint64_t t0 = mp_monotonic_ns();
    const uint32_t N = cfg->n_particles;
    const uint32_t n_steps = cfg->n_steps;
    const double dt = cfg->dt;
    const double inv_c = 1.0 / c;
    const double half_cdt = 0.5 * c * dt;

    double max_gam = 0.0, min_gam = DBL_MAX, sum_gam = 0.0;
    double max_rel_gam_drift = 0.0, max_rel_gm1_drift = 0.0;

    for (uint32_t i = 0u; i < N; ++i) {
        double x[3] = { pos[3u*i+0u], pos[3u*i+1u], pos[3u*i+2u] };
        double w[3] = { u_vel[3u*i+0u] * inv_c, u_vel[3u*i+1u] * inv_c, u_vel[3u*i+2u] * inv_c };
        const double qm = q_over_m[i];
        const double half_dt_qm = 0.5 * dt * qm;
        const double e_kick[3] = {
            half_dt_qm * inv_c * cfg->E_field[0],
            half_dt_qm * inv_c * cfg->E_field[1],
            half_dt_qm * inv_c * cfg->E_field[2]
        };
        const double tau[3] = {
            half_dt_qm * cfg->B_field[0],
            half_dt_qm * cfg->B_field[1],
            half_dt_qm * cfg->B_field[2]
        };
        const double tau2 = mp_dot3(tau, tau);

        const double gm1_init = mp_gamma_m1_from_w2(mp_dot3(w, w));
        const double gam_init = 1.0 + gm1_init;

        for (uint32_t s = 0u; s < n_steps; ++s) {
            double gam0 = mp_gamma_from_w(w);
            double inv_g0 = 1.0 / gam0;
            for (int k = 0; k < 3; ++k) x[k] += (w[k] * inv_g0) * half_cdt;

            if (cfg->pusher_mode == ULG_MP_PUSHER_VAY) {
                double v0[3] = { w[0] * inv_g0, w[1] * inv_g0, w[2] * inv_g0 };
                double v0xt[3];
                mp_cross3(v0, tau, v0xt);
                double wp[3];
                for (int k = 0; k < 3; ++k) wp[k] = w[k] + 2.0 * e_kick[k] + v0xt[k];

                double gp2    = 1.0 + mp_dot3(wp, wp);
                double u_star = mp_dot3(wp, tau);
                double sig    = gp2 - tau2;
                double q_term = tau2 + u_star * u_star;
                double disc   = mp_vay_discriminant_f64(sig, q_term);
                double gnew2  = (sig >= 0.0) ? (0.5 * (sig + disc)) : ((2.0 * q_term) / (disc - sig));
                double gnew   = sqrt(gnew2);
                double inv_gn = 1.0 / gnew;
                double tv[3]  = { tau[0] * inv_gn, tau[1] * inv_gn, tau[2] * inv_gn };
                double sfac   = 1.0 / (1.0 + mp_dot3(tv, tv));
                double wpt    = mp_dot3(wp, tv);
                double wpxt[3];
                mp_cross3(wp, tv, wpxt);
                for (int k = 0; k < 3; ++k) {
                    w[k] = sfac * (wp[k] + wpt * tv[k] + wpxt[k]);
                }
            } else {
                double wm[3] = { w[0] + e_kick[0], w[1] + e_kick[1], w[2] + e_kick[2] };
                double inv_gm = 1.0 / mp_gamma_from_w(wm);
                double tv[3]  = { tau[0] * inv_gm, tau[1] * inv_gm, tau[2] * inv_gm };
                double sc     = 2.0 / (1.0 + mp_dot3(tv, tv));
                double sv[3]  = { tv[0] * sc, tv[1] * sc, tv[2] * sc };
                double wmxt[3], wp[3], wpxs[3];
                mp_cross3(wm, tv, wmxt);
                for (int k = 0; k < 3; ++k) wp[k] = wm[k] + wmxt[k];
                mp_cross3(wp, sv, wpxs);
                for (int k = 0; k < 3; ++k) w[k] = wm[k] + wpxs[k] + e_kick[k];
            }

            double inv_g1 = 1.0 / mp_gamma_from_w(w);
            for (int k = 0; k < 3; ++k) x[k] += (w[k] * inv_g1) * half_cdt;
        }

        double gm1_fin = mp_gamma_m1_from_w2(mp_dot3(w, w));
        double gam_fin = 1.0 + gm1_fin;
        if (!isfinite(gam_fin) || !isfinite(gm1_fin) ||
            !isfinite(x[0]) || !isfinite(x[1]) || !isfinite(x[2]) ||
            !isfinite(w[0]) || !isfinite(w[1]) || !isfinite(w[2])) {
            return ULG_ERR_ENVELOPE_EXIT;
        }

        for (int k = 0; k < 3; ++k) {
            pos[3u * i + (uint32_t)k]   = x[k];
            u_vel[3u * i + (uint32_t)k] = w[k] * c;
        }
        if (gamma_out)    gamma_out[i]    = gam_fin;
        if (gamma_m1_out) gamma_m1_out[i] = gm1_fin;

        if (gam_fin > max_gam) max_gam = gam_fin;
        if (gam_fin < min_gam) min_gam = gam_fin;
        sum_gam += gam_fin;

        double dg = fabs(gam_fin - gam_init) / fmax(gam_init, 1.0);
        if (dg > max_rel_gam_drift) max_rel_gam_drift = dg;
        if (gm1_init > 1e-30) {
            double dgm1 = fabs(gm1_fin - gm1_init) / gm1_init;
            if (dgm1 > max_rel_gm1_drift) max_rel_gm1_drift = dgm1;
        }
    }

    const uint64_t t1 = mp_monotonic_ns();
    if (out_stats) {
        memset(out_stats, 0, sizeof(*out_stats));
        out_stats->steps_executed      = n_steps;
        out_stats->used_gpu            = 0u;
        out_stats->max_gamma           = max_gam;
        out_stats->min_gamma           = min_gam;
        out_stats->mean_gamma          = sum_gam / (double)N;
        out_stats->max_rel_gamma_drift = max_rel_gam_drift;
        out_stats->max_rel_gm1_drift   = max_rel_gm1_drift;
        out_stats->gpu_time_ns         = 0u;
        out_stats->host_time_ns        = (t1 >= t0) ? (t1 - t0) : 1u;
    }
    return ULG_OK;
}

ulg_status_t ulg_mp_vay_adjoint(
    const ulg_mp_accel_config_t* cfg,
    const double* pos0,
    const double* u0,
    const double* q_over_m,
    const double* dL_dpos_out,
    const double* dL_du_out,
    const double* dL_dgamma_out,
    double* pos_out,
    double* u_out,
    double* gamma_out,
    double* dL_dpos0,
    double* dL_du0,
    double  dL_dE_out[3],
    double  dL_dB_out[3]
) {
    double c = 0.0;
    ulg_status_t vst = accel_validate_inputs(cfg, pos0, u0, q_over_m, &c);
    if (vst != ULG_OK) return vst;
    if (cfg->pusher_mode != ULG_MP_PUSHER_VAY) return ULG_ERR_INVALID_ARG;
    if (cfg->use_gpu == 2u) return ULG_ERR_UNAVAILABLE;
    if (cfg->n_steps > 200000u) return ULG_ERR_CAPACITY;

    const uint32_t N = cfg->n_particles;
    const uint32_t n_steps = cfg->n_steps;
    const double dt = cfg->dt;
    const double inv_c = 1.0 / c;
    const double half_cdt = 0.5 * c * dt;

    for (uint32_t i = 0u; i < N; ++i) {
        if (dL_dpos_out && (!isfinite(dL_dpos_out[3u*i+0u]) || !isfinite(dL_dpos_out[3u*i+1u]) || !isfinite(dL_dpos_out[3u*i+2u]))) {
            return ULG_ERR_INVALID_ARG;
        }
        if (dL_du_out && (!isfinite(dL_du_out[3u*i+0u]) || !isfinite(dL_du_out[3u*i+1u]) || !isfinite(dL_du_out[3u*i+2u]))) {
            return ULG_ERR_INVALID_ARG;
        }
        if (dL_dgamma_out && !isfinite(dL_dgamma_out[i])) {
            return ULG_ERR_INVALID_ARG;
        }
    }

    size_t tape_bytes = 0u;
    if (!mp_safe_mul_size((size_t)(n_steps + 1u), 3u * sizeof(double), &tape_bytes)) {
        return ULG_ERR_OOM;
    }
    double* w_tape = (double*)malloc(tape_bytes);
    if (!w_tape) return ULG_ERR_OOM;

    double adj_E[3] = { 0.0, 0.0, 0.0 };
    double adj_B[3] = { 0.0, 0.0, 0.0 };

    for (uint32_t i = 0u; i < N; ++i) {
        double x[3] = { pos0[3u*i+0u], pos0[3u*i+1u], pos0[3u*i+2u] };
        w_tape[0] = u0[3u*i+0u] * inv_c;
        w_tape[1] = u0[3u*i+1u] * inv_c;
        w_tape[2] = u0[3u*i+2u] * inv_c;

        const double qm = q_over_m[i];
        const double half_dt_qm = 0.5 * dt * qm;
        const double e_kick[3] = {
            half_dt_qm * inv_c * cfg->E_field[0],
            half_dt_qm * inv_c * cfg->E_field[1],
            half_dt_qm * inv_c * cfg->E_field[2]
        };
        const double tau[3] = {
            half_dt_qm * cfg->B_field[0],
            half_dt_qm * cfg->B_field[1],
            half_dt_qm * cfg->B_field[2]
        };
        const double tau2 = mp_dot3(tau, tau);

        /* Forward Vay pass recording w_tape[0..n_steps] */
        for (uint32_t s = 0u; s < n_steps; ++s) {
            const double* w = &w_tape[3u * s];
            double* wn      = &w_tape[3u * (s + 1u)];
            double gam0 = mp_gamma_from_w(w);
            double inv_g0 = 1.0 / gam0;
            for (int k = 0; k < 3; ++k) x[k] += (w[k] * inv_g0) * half_cdt;

            double v0[3] = { w[0] * inv_g0, w[1] * inv_g0, w[2] * inv_g0 };
            double v0xt[3];
            mp_cross3(v0, tau, v0xt);
            double wp[3] = { w[0] + 2.0*e_kick[0] + v0xt[0], w[1] + 2.0*e_kick[1] + v0xt[1], w[2] + 2.0*e_kick[2] + v0xt[2] };

            double gp2    = 1.0 + mp_dot3(wp, wp);
            double u_star = mp_dot3(wp, tau);
            double sig    = gp2 - tau2;
            double q_term = tau2 + u_star * u_star;
            double disc   = mp_vay_discriminant_f64(sig, q_term);
            double gnew2  = (sig >= 0.0) ? (0.5 * (sig + disc)) : ((2.0 * q_term) / (disc - sig));
            double gnew   = sqrt(gnew2);
            double inv_gn = 1.0 / gnew;
            double tv[3]  = { tau[0] * inv_gn, tau[1] * inv_gn, tau[2] * inv_gn };
            double sfac   = 1.0 / (1.0 + mp_dot3(tv, tv));
            double wpt    = mp_dot3(wp, tv);
            double wpxt[3];
            mp_cross3(wp, tv, wpxt);
            for (int k = 0; k < 3; ++k) wn[k] = sfac * (wp[k] + wpt * tv[k] + wpxt[k]);

            double inv_g1 = 1.0 / mp_gamma_from_w(wn);
            for (int k = 0; k < 3; ++k) x[k] += (wn[k] * inv_g1) * half_cdt;
            if (!isfinite(gnew) || !(gnew > 0.0) ||
                !isfinite(wn[0]) || !isfinite(wn[1]) || !isfinite(wn[2]) ||
                !isfinite(x[0]) || !isfinite(x[1]) || !isfinite(x[2])) {
                free(w_tape);
                return ULG_ERR_ENVELOPE_EXIT;
            }
        }

        const double* w_fin = &w_tape[3u * n_steps];
        double gam_fin = mp_gamma_from_w(w_fin);
        if (!isfinite(gam_fin) || !(gam_fin > 0.0) ||
            !isfinite(x[0]) || !isfinite(x[1]) || !isfinite(x[2]) ||
            !isfinite(w_fin[0]) || !isfinite(w_fin[1]) || !isfinite(w_fin[2])) {
            free(w_tape);
            return ULG_ERR_ENVELOPE_EXIT;
        }

        /* Seed reverse-mode adjoint BEFORE writing outputs (pointer-aliasing safe) */
        double adj_x[3] = {
            dL_dpos_out ? dL_dpos_out[3u*i+0u] : 0.0,
            dL_dpos_out ? dL_dpos_out[3u*i+1u] : 0.0,
            dL_dpos_out ? dL_dpos_out[3u*i+2u] : 0.0
        };
        double a_gam_f = dL_dgamma_out ? dL_dgamma_out[i] : 0.0;
        double adj_w[3] = {
            (dL_du_out ? c * dL_du_out[3u*i+0u] : 0.0) + (a_gam_f / gam_fin) * w_fin[0],
            (dL_du_out ? c * dL_du_out[3u*i+1u] : 0.0) + (a_gam_f / gam_fin) * w_fin[1],
            (dL_du_out ? c * dL_du_out[3u*i+2u] : 0.0) + (a_gam_f / gam_fin) * w_fin[2]
        };

        if (pos_out) {
            pos_out[3u*i+0u] = x[0]; pos_out[3u*i+1u] = x[1]; pos_out[3u*i+2u] = x[2];
        }
        if (u_out) {
            u_out[3u*i+0u] = w_fin[0] * c; u_out[3u*i+1u] = w_fin[1] * c; u_out[3u*i+2u] = w_fin[2] * c;
        }
        if (gamma_out) gamma_out[i] = gam_fin;

        for (int64_t s = (int64_t)n_steps - 1; s >= 0; --s) {
            const double* w  = &w_tape[3u * (size_t)s];
            const double* w1 = &w_tape[3u * (size_t)(s + 1)];

            /* Recompute step forward intermediates */
            double gam0   = mp_gamma_from_w(w);
            double inv_g0 = 1.0 / gam0;
            double v0[3]  = { w[0] * inv_g0, w[1] * inv_g0, w[2] * inv_g0 };
            double v0xt[3];
            mp_cross3(v0, tau, v0xt);
            double wp[3] = { w[0] + 2.0*e_kick[0] + v0xt[0], w[1] + 2.0*e_kick[1] + v0xt[1], w[2] + 2.0*e_kick[2] + v0xt[2] };

            double gp2    = 1.0 + mp_dot3(wp, wp);
            double u_star = mp_dot3(wp, tau);
            double sig    = gp2 - tau2;
            double q_term = tau2 + u_star * u_star;
            double disc   = mp_vay_discriminant_f64(sig, q_term);
            double gnew2  = (sig >= 0.0) ? (0.5 * (sig + disc)) : ((2.0 * q_term) / (disc - sig));
            double gnew   = sqrt(gnew2);
            double inv_gn = 1.0 / gnew;
            double tv[3]  = { tau[0] * inv_gn, tau[1] * inv_gn, tau[2] * inv_gn };
            double denom  = 1.0 + mp_dot3(tv, tv);
            double sfac   = 1.0 / denom;
            double wpt    = mp_dot3(wp, tv);
            double wpxt[3];
            mp_cross3(wp, tv, wpxt);
            double num[3] = { wp[0] + wpt*tv[0] + wpxt[0], wp[1] + wpt*tv[1] + wpxt[1], wp[2] + wpt*tv[2] + wpxt[2] };

            /* Reverse second half-drift: x1 = x_half + (half_cdt / gam1) * w1 */
            double gam1 = mp_gamma_from_w(w1);
            double alpha1 = half_cdt / gam1;
            double ax_dot_w1 = mp_dot3(adj_x, w1);
            double adj_w1[3];
            for (int k = 0; k < 3; ++k) {
                adj_w1[k] = adj_w[k] + alpha1 * adj_x[k] - (alpha1 * ax_dot_w1 / (gam1 * gam1)) * w1[k];
            }

            /* Reverse w1 = sfac * num */
            double adj_sfac  = mp_dot3(adj_w1, num);
            double adj_num[3] = { sfac * adj_w1[0], sfac * adj_w1[1], sfac * adj_w1[2] };
            double adj_denom = -adj_sfac * sfac * sfac;

            /* Reverse num = wp + wpt * tv + wp x tv */
            double adj_wpt = mp_dot3(adj_num, tv);
            double tv_x_anum[3], anum_x_wp[3];
            mp_cross3(tv, adj_num, tv_x_anum);
            mp_cross3(adj_num, wp, anum_x_wp);
            double adj_wp[3], adj_tv[3];
            for (int k = 0; k < 3; ++k) {
                adj_wp[k] = adj_num[k] + adj_wpt * tv[k] + tv_x_anum[k];
                adj_tv[k] = wpt * adj_num[k] + adj_wpt * wp[k] + anum_x_wp[k] + 2.0 * adj_denom * tv[k];
            }

            /* Reverse tv = tau / gnew */
            double adj_tau[3] = { adj_tv[0] * inv_gn, adj_tv[1] * inv_gn, adj_tv[2] * inv_gn };
            double adj_gnew   = -mp_dot3(adj_tv, tau) * inv_gn * inv_gn;

            /* Reverse gnew = sqrt(gnew2) and implicit quadratic gnew2^2 - sig*gnew2 - q_term = 0 */
            double adj_g2  = adj_gnew / (2.0 * gnew);
            double adj_sig = adj_g2 * (gnew2 / disc);
            double adj_q   = adj_g2 / disc;

            double adj_gp2    = adj_sig;
            double adj_tau2   = adj_q - adj_sig;
            double adj_u_star = 2.0 * u_star * adj_q;

            for (int k = 0; k < 3; ++k) {
                adj_wp[k]  += 2.0 * adj_gp2  * wp[k]  + adj_u_star * tau[k];
                adj_tau[k] += 2.0 * adj_tau2 * tau[k] + adj_u_star * wp[k];
            }

            /* Reverse wp = w + 2*e_kick + v0 x tau */
            double adj_ek[3] = { 2.0 * adj_wp[0], 2.0 * adj_wp[1], 2.0 * adj_wp[2] };
            double tau_x_awp[3], awp_x_v0[3];
            mp_cross3(tau, adj_wp, tau_x_awp);
            mp_cross3(adj_wp, v0, awp_x_v0);
            for (int k = 0; k < 3; ++k) adj_tau[k] += awp_x_v0[k];

            /* Reverse v0 = w / gam0 and first half-drift x_half = x + (half_cdt / gam0) * w */
            double av0_dot_w = mp_dot3(tau_x_awp, w);
            double alpha0    = half_cdt * inv_g0;
            double ax_dot_w  = mp_dot3(adj_x, w);
            double inv_g0_3  = inv_g0 * inv_g0 * inv_g0;
            for (int k = 0; k < 3; ++k) {
                adj_w[k] = adj_wp[k]
                         + inv_g0 * tau_x_awp[k] - (av0_dot_w * inv_g0_3) * w[k]
                         + alpha0 * adj_x[k] - (alpha0 * ax_dot_w * inv_g0 * inv_g0) * w[k];
                adj_E[k] += (half_dt_qm * inv_c) * adj_ek[k];
                adj_B[k] += half_dt_qm * adj_tau[k];
                if (!isfinite(adj_w[k]) || !isfinite(adj_E[k]) || !isfinite(adj_B[k])) {
                    free(w_tape);
                    return ULG_ERR_ENVELOPE_EXIT;
                }
            }
        }

        if (!isfinite(adj_x[0]) || !isfinite(adj_x[1]) || !isfinite(adj_x[2]) ||
            !isfinite(adj_w[0] * inv_c) || !isfinite(adj_w[1] * inv_c) || !isfinite(adj_w[2] * inv_c)) {
            free(w_tape);
            return ULG_ERR_ENVELOPE_EXIT;
        }
        if (dL_dpos0) {
            dL_dpos0[3u*i+0u] = adj_x[0];
            dL_dpos0[3u*i+1u] = adj_x[1];
            dL_dpos0[3u*i+2u] = adj_x[2];
        }
        if (dL_du0) {
            dL_du0[3u*i+0u] = adj_w[0] * inv_c;
            dL_du0[3u*i+1u] = adj_w[1] * inv_c;
            dL_du0[3u*i+2u] = adj_w[2] * inv_c;
        }
    }

    free(w_tape);
    if (!isfinite(adj_E[0]) || !isfinite(adj_E[1]) || !isfinite(adj_E[2]) ||
        !isfinite(adj_B[0]) || !isfinite(adj_B[1]) || !isfinite(adj_B[2])) {
        return ULG_ERR_ENVELOPE_EXIT;
    }
    if (dL_dE_out) { dL_dE_out[0] = adj_E[0]; dL_dE_out[1] = adj_E[1]; dL_dE_out[2] = adj_E[2]; }
    if (dL_dB_out) { dL_dB_out[0] = adj_B[0]; dL_dB_out[1] = adj_B[1]; dL_dB_out[2] = adj_B[2]; }
    return ULG_OK;
}

/* ============================================================================
 * Solver 5: High-Contrast 10^12:1 3D DEC Potential AMG-PCG & Maxwell Stress
 * ========================================================================== */

void ulg_mp_dec_config_init(ulg_mp_dec_config_t* cfg, uint32_t nx, uint32_t ny, uint32_t nz) {
    if (!cfg) return;
    memset(cfg, 0, sizeof(*cfg));
    cfg->nx             = (nx >= 2u) ? nx : 16u;
    cfg->ny             = (ny >= 2u) ? ny : 16u;
    cfg->nz             = (nz >= 2u) ? nz : 16u;
    cfg->max_iters      = 80u;
    cfg->pre_smooth     = 2u;
    cfg->post_smooth    = 2u;
    cfg->coarse_sweeps  = 24u;
    cfg->stress_bc_mode = 0u;
    cfg->domain_len[0]  = 1.0;
    cfg->domain_len[1]  = 1.0;
    cfg->domain_len[2]  = 1.0;
    cfg->tol            = 1e-12;
    cfg->mu0            = ULG_MP_MU0_SI;
    cfg->eps0           = ULG_MP_EPS0_SI;
}

static inline size_t dec_idx3(uint32_t ix, uint32_t iy, uint32_t iz, uint32_t nx, uint32_t ny) {
    return ((size_t)iz * (size_t)ny + (size_t)iy) * (size_t)nx + (size_t)ix;
}

static inline double dec_harmonic(double a, double b) {
    if (!(a > 0.0 && b > 0.0)) return 0.0;
    double smin = (a < b) ? a : b;
    double smax = (a < b) ? b : a;
    return smin / (0.5 + 0.5 * (smin / smax));
}

typedef struct dec_mg_level_t {
    uint32_t nx, ny, nz;
    size_t   N;
    uint32_t sx, sy, sz;
    double*  gx;
    double*  gy;
    double*  gz;
    double*  d_diag;
    uint8_t* bc;
    double*  x;
    double*  rhs;
    double*  res;
    uint32_t n_free;
    int32_t* free_idx;
    double*  chol_L;
} dec_mg_level_t;

static void dec_level_free(dec_mg_level_t* lv) {
    if (!lv) return;
    free(lv->gx); free(lv->gy); free(lv->gz); free(lv->d_diag);
    free(lv->bc); free(lv->x); free(lv->rhs); free(lv->res);
    free(lv->free_idx); free(lv->chol_L);
    memset(lv, 0, sizeof(*lv));
}

static void dec_spmv(const dec_mg_level_t* lv, const double* x, double* out) {
    const uint32_t nx = lv->nx, ny = lv->ny, nz = lv->nz;
    const double* gx = lv->gx;
    const double* gy = lv->gy;
    const double* gz = lv->gz;
    const double* dd = lv->d_diag;
    const uint8_t* bc = lv->bc;
    for (uint32_t iz = 0u; iz < nz; ++iz) {
        for (uint32_t iy = 0u; iy < ny; ++iy) {
            for (uint32_t ix = 0u; ix < nx; ++ix) {
                size_t id = dec_idx3(ix, iy, iz, nx, ny);
                if (bc[id]) { out[id] = 0.0; continue; }
                double xc = x[id], acc = dd[id] * xc;
                if (ix > 0u)      { size_t nb = id - 1u;                 acc += gx[nb] * (xc - x[nb]); }
                if (ix + 1u < nx) { size_t nb = id + 1u;                 acc += gx[id] * (xc - x[nb]); }
                if (iy > 0u)      { size_t nb = id - (size_t)nx;         acc += gy[nb] * (xc - x[nb]); }
                if (iy + 1u < ny) { size_t nb = id + (size_t)nx;         acc += gy[id] * (xc - x[nb]); }
                if (iz > 0u)      { size_t nb = id - (size_t)nx * ny;    acc += gz[nb] * (xc - x[nb]); }
                if (iz + 1u < nz) { size_t nb = id + (size_t)nx * ny;    acc += gz[id] * (xc - x[nb]); }
                out[id] = acc;
            }
        }
    }
}

static void dec_rbgs(const dec_mg_level_t* lv, double* x, const double* b, uint32_t color) {
    const uint32_t nx = lv->nx, ny = lv->ny, nz = lv->nz;
    const double* gx = lv->gx;
    const double* gy = lv->gy;
    const double* gz = lv->gz;
    const double* dd = lv->d_diag;
    const uint8_t* bc = lv->bc;
    for (uint32_t iz = 0u; iz < nz; ++iz) {
        for (uint32_t iy = 0u; iy < ny; ++iy) {
            for (uint32_t ix = 0u; ix < nx; ++ix) {
                if (((ix + iy + iz) & 1u) != color) continue;
                size_t id = dec_idx3(ix, iy, iz, nx, ny);
                if (bc[id]) continue;
                double diag = dd[id], nb_sum = 0.0;
                if (ix > 0u)      { size_t nb = id - 1u;              double g = gx[nb]; diag += g; nb_sum += g * x[nb]; }
                if (ix + 1u < nx) { size_t nb = id + 1u;              double g = gx[id]; diag += g; nb_sum += g * x[nb]; }
                if (iy > 0u)      { size_t nb = id - (size_t)nx;      double g = gy[nb]; diag += g; nb_sum += g * x[nb]; }
                if (iy + 1u < ny) { size_t nb = id + (size_t)nx;      double g = gy[id]; diag += g; nb_sum += g * x[nb]; }
                if (iz > 0u)      { size_t nb = id - (size_t)nx * ny; double g = gz[nb]; diag += g; nb_sum += g * x[nb]; }
                if (iz + 1u < nz) { size_t nb = id + (size_t)nx * ny; double g = gz[id]; diag += g; nb_sum += g * x[nb]; }
                if (diag > 0.0) x[id] = (b[id] + nb_sum) / diag;
            }
        }
    }
}

static void dec_build_coarse_cholesky(dec_mg_level_t* lv) {
    uint32_t nf = 0u;
    for (size_t i = 0u; i < lv->N; ++i) {
        if (!lv->bc[i]) nf++;
    }
    lv->n_free = nf;
    if (nf == 0u || nf > 256u) return;

    int32_t* fidx = (int32_t*)malloc(lv->N * sizeof(int32_t));
    double*  L    = (double*)calloc((size_t)nf * (size_t)nf, sizeof(double));
    if (!fidx || !L) {
        free(fidx); free(L);
        return;
    }
    int32_t cur = 0;
    for (size_t i = 0u; i < lv->N; ++i) {
        fidx[i] = lv->bc[i] ? -1 : cur++;
    }

    const uint32_t nx = lv->nx, ny = lv->ny, nz = lv->nz;
    for (uint32_t iz = 0u; iz < nz; ++iz) {
        for (uint32_t iy = 0u; iy < ny; ++iy) {
            for (uint32_t ix = 0u; ix < nx; ++ix) {
                size_t id = dec_idx3(ix, iy, iz, nx, ny);
                int32_t r = fidx[id];
                if (r < 0) continue;
                double diag = lv->d_diag[id];
                if (ix > 0u) {
                    double g = lv->gx[id - 1u];
                    if (g > 0.0) { diag += g; int32_t c = fidx[id - 1u]; if (c >= 0) L[(size_t)r * nf + (size_t)c] -= g; }
                }
                if (ix + 1u < nx) {
                    double g = lv->gx[id];
                    if (g > 0.0) { diag += g; int32_t c = fidx[id + 1u]; if (c >= 0) L[(size_t)r * nf + (size_t)c] -= g; }
                }
                if (iy > 0u) {
                    double g = lv->gy[id - (size_t)nx];
                    if (g > 0.0) { diag += g; int32_t c = fidx[id - (size_t)nx]; if (c >= 0) L[(size_t)r * nf + (size_t)c] -= g; }
                }
                if (iy + 1u < ny) {
                    double g = lv->gy[id];
                    if (g > 0.0) { diag += g; int32_t c = fidx[id + (size_t)nx]; if (c >= 0) L[(size_t)r * nf + (size_t)c] -= g; }
                }
                if (iz > 0u) {
                    double g = lv->gz[id - (size_t)nx * ny];
                    if (g > 0.0) { diag += g; int32_t c = fidx[id - (size_t)nx * ny]; if (c >= 0) L[(size_t)r * nf + (size_t)c] -= g; }
                }
                if (iz + 1u < nz) {
                    double g = lv->gz[id];
                    if (g > 0.0) { diag += g; int32_t c = fidx[id + (size_t)nx * ny]; if (c >= 0) L[(size_t)r * nf + (size_t)c] -= g; }
                }
                L[(size_t)r * nf + (size_t)r] = diag;
            }
        }
    }

    int ok = 1;
    for (uint32_t i = 0u; i < nf && ok; ++i) {
        for (uint32_t j = 0u; j <= i; ++j) {
            double s = L[(size_t)i * nf + j];
            for (uint32_t k = 0u; k < j; ++k) {
                s -= L[(size_t)i * nf + k] * L[(size_t)j * nf + k];
            }
            if (i == j) {
                if (!(s > 0.0) || !isfinite(s)) { ok = 0; break; }
                L[(size_t)i * nf + i] = sqrt(s);
            } else {
                L[(size_t)i * nf + j] = s / L[(size_t)j * nf + j];
            }
        }
    }

    if (ok) {
        lv->free_idx = fidx;
        lv->chol_L   = L;
    } else {
        free(fidx);
        free(L);
    }
}

static void dec_vcycle(
    dec_mg_level_t* levels,
    uint32_t n_levels,
    uint32_t l_idx,
    uint32_t nu_smooth,
    uint32_t coarse_sweeps
) {
    dec_mg_level_t* lv = &levels[l_idx];
    memset(lv->x, 0, lv->N * sizeof(double));
    if (l_idx + 1u == n_levels) {
        if (lv->chol_L && lv->free_idx && lv->n_free > 0u && lv->n_free <= 256u) {
            const uint32_t nf = lv->n_free;
            const double* L = lv->chol_L;
            double y[256];
            for (size_t i = 0u; i < lv->N; ++i) {
                int32_t r = lv->free_idx[i];
                if (r >= 0) y[r] = lv->rhs[i];
            }
            for (uint32_t i = 0u; i < nf; ++i) {
                double s = y[i];
                for (uint32_t k = 0u; k < i; ++k) s -= L[(size_t)i * nf + k] * y[k];
                y[i] = s / L[(size_t)i * nf + i];
            }
            for (int32_t i = (int32_t)nf - 1; i >= 0; --i) {
                double s = y[i];
                for (uint32_t k = (uint32_t)i + 1u; k < nf; ++k) s -= L[(size_t)k * nf + (size_t)i] * y[k];
                y[i] = s / L[(size_t)i * nf + (size_t)i];
            }
            for (size_t i = 0u; i < lv->N; ++i) {
                int32_t r = lv->free_idx[i];
                if (r >= 0) lv->x[i] = y[r];
            }
            return;
        }
        /* Symmetric fallback S^* S on coarsest grid */
        for (uint32_t s = 0u; s < coarse_sweeps; ++s) {
            dec_rbgs(lv, lv->x, lv->rhs, 0u);
            dec_rbgs(lv, lv->x, lv->rhs, 1u);
        }
        for (uint32_t s = 0u; s < coarse_sweeps; ++s) {
            dec_rbgs(lv, lv->x, lv->rhs, 1u);
            dec_rbgs(lv, lv->x, lv->rhs, 0u);
        }
        return;
    }

    /* Pre-smoother: (E_B E_R)^nu */
    for (uint32_t s = 0u; s < nu_smooth; ++s) {
        dec_rbgs(lv, lv->x, lv->rhs, 0u);
        dec_rbgs(lv, lv->x, lv->rhs, 1u);
    }

    dec_spmv(lv, lv->x, lv->res);
    for (size_t i = 0u; i < lv->N; ++i) lv->res[i] = lv->bc[i] ? 0.0 : (lv->rhs[i] - lv->res[i]);

    /* Exact variational adjoint restriction R = P^T (sum over active fine children, NO 1/8 factor) */
    dec_mg_level_t* c = &levels[l_idx + 1u];
    const uint32_t sx = lv->sx, sy = lv->sy, sz = lv->sz;
    memset(c->rhs, 0, c->N * sizeof(double));
    for (uint32_t fz = 0u; fz < lv->nz; ++fz) {
        uint32_t cz = fz >> sz;
        for (uint32_t fy = 0u; fy < lv->ny; ++fy) {
            uint32_t cy = fy >> sy;
            for (uint32_t fx = 0u; fx < lv->nx; ++fx) {
                size_t fid = dec_idx3(fx, fy, fz, lv->nx, lv->ny);
                if (!lv->bc[fid]) {
                    size_t cid = dec_idx3(fx >> sx, cy, cz, c->nx, c->ny);
                    if (!c->bc[cid]) c->rhs[cid] += lv->res[fid];
                }
            }
        }
    }

    dec_vcycle(levels, n_levels, l_idx + 1u, nu_smooth, coarse_sweeps);

    /* Exact piecewise-constant injection prolongation P */
    for (uint32_t fz = 0u; fz < lv->nz; ++fz) {
        uint32_t cz = fz >> sz;
        for (uint32_t fy = 0u; fy < lv->ny; ++fy) {
            uint32_t cy = fy >> sy;
            for (uint32_t fx = 0u; fx < lv->nx; ++fx) {
                size_t fid = dec_idx3(fx, fy, fz, lv->nx, lv->ny);
                if (!lv->bc[fid]) {
                    lv->x[fid] += c->x[dec_idx3(fx >> sx, cy, cz, c->nx, c->ny)];
                }
            }
        }
    }

    /* Post-smoother: exact A-adjoint (E_R E_B)^nu of pre-smoother */
    for (uint32_t s = 0u; s < nu_smooth; ++s) {
        dec_rbgs(lv, lv->x, lv->rhs, 1u);
        dec_rbgs(lv, lv->x, lv->rhs, 0u);
    }
}

static void dec_face_traction(
    int axis,
    const double bL[3], const double eL[3], double muL, double epsL,
    const double bR[3], const double eR[3], double muR, double epsR,
    double mu0, double eps0,
    double out_t[3]
) {
    double inv_mu0 = 1.0 / mu0;
    double mu_ext  = fmin(muL, muR);
    double eps_ext = fmin(epsL, epsR);
    double inv_mu_ext = inv_mu0 / mu_ext;
    double mu_ext_phys = mu0 * mu_ext;

    double hL[3] = { bL[0] * (inv_mu0 / muL), bL[1] * (inv_mu0 / muL), bL[2] * (inv_mu0 / muL) };
    double hR[3] = { bR[0] * (inv_mu0 / muR), bR[1] * (inv_mu0 / muR), bR[2] * (inv_mu0 / muR) };
    double bf[3] = {
        mu_ext_phys * 0.5 * (hL[0] + hR[0]),
        mu_ext_phys * 0.5 * (hL[1] + hR[1]),
        mu_ext_phys * 0.5 * (hL[2] + hR[2])
    };
    double ef[3] = {
        0.5 * (eL[0] + eR[0]),
        0.5 * (eL[1] + eR[1]),
        0.5 * (eL[2] + eR[2])
    };
    bf[axis] = 0.5 * (bL[axis] + bR[axis]);
    ef[axis] = 0.5 * (epsL * eL[axis] + epsR * eR[axis]) / eps_ext;

    double b2 = bf[0]*bf[0] + bf[1]*bf[1] + bf[2]*bf[2];
    double e2 = ef[0]*ef[0] + ef[1]*ef[1] + ef[2]*ef[2];
    double p_mag = 0.5 * inv_mu_ext * b2;
    double p_el  = 0.5 * eps0 * eps_ext * e2;
    double eps_c = eps0 * eps_ext;
    double bn = bf[axis], en = ef[axis];
    for (int k = 0; k < 3; ++k) {
        out_t[k] = inv_mu_ext * bf[k] * bn - ((k == axis) ? p_mag : 0.0)
                 + eps_c * ef[k] * en      - ((k == axis) ? p_el  : 0.0);
    }
}

static ulg_status_t dec_build_hierarchy(
    const ulg_mp_dec_config_t* cfg,
    const double*  sigma,
    const uint8_t* dirichlet_mask,
    double inv_hx2,
    double inv_hy2,
    double inv_hz2,
    dec_mg_level_t levels[16],
    uint32_t* out_n_levels
) {
    memset(levels, 0, 16u * sizeof(dec_mg_level_t));
    uint32_t n_levels = 0u;
    uint32_t lx = cfg->nx, ly = cfg->ny, lz = cfg->nz;
    while (n_levels < 16u) {
        dec_mg_level_t* lv = &levels[n_levels];
        lv->nx = lx; lv->ny = ly; lv->nz = lz;
        lv->N  = (size_t)lx * (size_t)ly * (size_t)lz;
        lv->sx = (lx > 2u) ? 1u : 0u;
        lv->sy = (ly > 2u) ? 1u : 0u;
        lv->sz = (lz > 2u) ? 1u : 0u;
        lv->gx     = (double*)calloc(lv->N, sizeof(double));
        lv->gy     = (double*)calloc(lv->N, sizeof(double));
        lv->gz     = (double*)calloc(lv->N, sizeof(double));
        lv->d_diag = (double*)calloc(lv->N, sizeof(double));
        lv->bc     = (uint8_t*)calloc(lv->N, sizeof(uint8_t));
        lv->x      = (double*)calloc(lv->N, sizeof(double));
        lv->rhs    = (double*)calloc(lv->N, sizeof(double));
        lv->res    = (double*)calloc(lv->N, sizeof(double));
        if (!lv->gx || !lv->gy || !lv->gz || !lv->d_diag || !lv->bc || !lv->x || !lv->rhs || !lv->res) {
            for (uint32_t k = 0u; k <= n_levels; ++k) dec_level_free(&levels[k]);
            return ULG_ERR_OOM;
        }
        n_levels++;
        if ((lv->sx | lv->sy | lv->sz) == 0u) break;
        lx = lv->sx ? ((lx + 1u) >> 1u) : lx;
        ly = lv->sy ? ((ly + 1u) >> 1u) : ly;
        lz = lv->sz ? ((lz + 1u) >> 1u) : lz;
    }

    dec_mg_level_t* L0 = &levels[0];
    const size_t N = L0->N;
    for (size_t i = 0u; i < N; ++i) {
        L0->bc[i] = dirichlet_mask[i] ? 1u : 0u;
    }
    for (uint32_t iz = 0u; iz < cfg->nz; ++iz) {
        for (uint32_t iy = 0u; iy < cfg->ny; ++iy) {
            for (uint32_t ix = 0u; ix < cfg->nx; ++ix) {
                size_t id = dec_idx3(ix, iy, iz, cfg->nx, cfg->ny);
                double sc = sigma[id];
                if (ix + 1u < cfg->nx) {
                    size_t nb = id + 1u;
                    double g = dec_harmonic(sc, sigma[nb]) * inv_hx2;
                    if (!L0->bc[id] && !L0->bc[nb])     L0->gx[id] = g;
                    else if (!L0->bc[id] && L0->bc[nb]) L0->d_diag[id] += g;
                    else if (L0->bc[id] && !L0->bc[nb]) L0->d_diag[nb] += g;
                }
                if (iy + 1u < cfg->ny) {
                    size_t nb = id + (size_t)cfg->nx;
                    double g = dec_harmonic(sc, sigma[nb]) * inv_hy2;
                    if (!L0->bc[id] && !L0->bc[nb])     L0->gy[id] = g;
                    else if (!L0->bc[id] && L0->bc[nb]) L0->d_diag[id] += g;
                    else if (L0->bc[id] && !L0->bc[nb]) L0->d_diag[nb] += g;
                }
                if (iz + 1u < cfg->nz) {
                    size_t nb = id + (size_t)cfg->nx * (size_t)cfg->ny;
                    double g = dec_harmonic(sc, sigma[nb]) * inv_hz2;
                    if (!L0->bc[id] && !L0->bc[nb])     L0->gz[id] = g;
                    else if (!L0->bc[id] && L0->bc[nb]) L0->d_diag[id] += g;
                    else if (L0->bc[id] && !L0->bc[nb]) L0->d_diag[nb] += g;
                }
            }
        }
    }

    /* Exact variational Galerkin coarsening: A_c = P^T A_f P */
    for (uint32_t l = 0u; l + 1u < n_levels; ++l) {
        const dec_mg_level_t* f = &levels[l];
        dec_mg_level_t* c       = &levels[l + 1u];
        const uint32_t sx = f->sx, sy = f->sy, sz = f->sz;
        memset(c->bc, 1, c->N * sizeof(uint8_t));
        for (uint32_t fz = 0u; fz < f->nz; ++fz) {
            uint32_t cz = fz >> sz;
            for (uint32_t fy = 0u; fy < f->ny; ++fy) {
                uint32_t cy = fy >> sy;
                for (uint32_t fx = 0u; fx < f->nx; ++fx) {
                    size_t fid = dec_idx3(fx, fy, fz, f->nx, f->ny);
                    if (f->bc[fid]) continue;
                    uint32_t cx = fx >> sx;
                    size_t cid = dec_idx3(cx, cy, cz, c->nx, c->ny);
                    c->bc[cid] = 0u;
                    c->d_diag[cid] += f->d_diag[fid];
                    if (fx + 1u < f->nx) {
                        double g = f->gx[fid];
                        if (g > 0.0 && ((fx + 1u) >> sx) != cx) c->gx[cid] += g;
                    }
                    if (fy + 1u < f->ny) {
                        double g = f->gy[fid];
                        if (g > 0.0 && ((fy + 1u) >> sy) != cy) c->gy[cid] += g;
                    }
                    if (fz + 1u < f->nz) {
                        double g = f->gz[fid];
                        if (g > 0.0 && ((fz + 1u) >> sz) != cz) c->gz[cid] += g;
                    }
                }
            }
        }
    }

    dec_build_coarse_cholesky(&levels[n_levels - 1u]);
    *out_n_levels = n_levels;
    return ULG_OK;
}

#ifdef __APPLE__
static ulg_status_t dec_vcycle_metal(
    dec_mg_level_t* levels,
    uint32_t n_levels,
    uint32_t nu_smooth,
    uint32_t coarse_sweeps,
    ulg_mp_metal_dec_ctx_t* mctx
) {
    dec_mg_level_t* lv = &levels[0];
    if (n_levels == 1u) {
        dec_vcycle(levels, n_levels, 0u, nu_smooth, coarse_sweeps);
        return ULG_OK;
    }

    /* Fine-level pre-smooth (RB-GS R->B) + residual on Apple Metal 3.0 GPU (48-bit Ds) */
    ulg_status_t st = ulg_mp_metal_dec_ctx_smooth_pre(mctx, nu_smooth, lv->rhs, lv->x, lv->res);
    if (st != ULG_OK) return st;

    /* Exact variational adjoint restriction R = P^T to CPU FP64 coarse hierarchy */
    dec_mg_level_t* c = &levels[1];
    const uint32_t sx = lv->sx, sy = lv->sy, sz = lv->sz;
    memset(c->rhs, 0, c->N * sizeof(double));
    for (uint32_t fz = 0u; fz < lv->nz; ++fz) {
        uint32_t cz = fz >> sz;
        for (uint32_t fy = 0u; fy < lv->ny; ++fy) {
            uint32_t cy = fy >> sy;
            for (uint32_t fx = 0u; fx < lv->nx; ++fx) {
                size_t fid = dec_idx3(fx, fy, fz, lv->nx, lv->ny);
                if (!lv->bc[fid]) {
                    size_t cid = dec_idx3(fx >> sx, cy, cz, c->nx, c->ny);
                    if (!c->bc[cid]) c->rhs[cid] += lv->res[fid];
                }
            }
        }
    }

    dec_vcycle(levels, n_levels, 1u, nu_smooth, coarse_sweeps);

    /* Exact piecewise-constant injection prolongation P */
    for (uint32_t fz = 0u; fz < lv->nz; ++fz) {
        uint32_t cz = fz >> sz;
        for (uint32_t fy = 0u; fy < lv->ny; ++fy) {
            uint32_t cy = fy >> sy;
            for (uint32_t fx = 0u; fx < lv->nx; ++fx) {
                size_t fid = dec_idx3(fx, fy, fz, lv->nx, lv->ny);
                if (!lv->bc[fid]) {
                    lv->x[fid] += c->x[dec_idx3(fx >> sx, cy, cz, c->nx, c->ny)];
                }
            }
        }
    }

    /* Fine-level post-smooth (RB-GS B->R) on Apple Metal 3.0 GPU (48-bit Ds) */
    return ulg_mp_metal_dec_ctx_smooth_post(mctx, nu_smooth, lv->rhs, lv->x);
}
#endif

static ulg_status_t dec_solve_spd_pcg(
    dec_mg_level_t* levels,
    uint32_t n_levels,
    const ulg_mp_dec_config_t* cfg,
    uint32_t use_gpu,
    const double* r_init,
    double* phi_inout,
    uint32_t* out_iters,
    double*   out_init_res,
    double*   out_final_res,
    uint32_t* out_converged,
    uint32_t* out_used_gpu,
    uint64_t* out_gpu_time_ns
) {
    dec_mg_level_t* L0 = &levels[0];
    const size_t N = L0->N;
    const double tol = (cfg->tol == 0.0) ? 1e-12 : cfg->tol;
    const uint32_t max_iters     = (cfg->max_iters     > 0u) ? cfg->max_iters     : 80u;
    const uint32_t pre_smooth    = (cfg->pre_smooth    > 0u) ? cfg->pre_smooth    : 2u;
    const uint32_t post_smooth   = (cfg->post_smooth   > 0u) ? cfg->post_smooth   : 2u;
    const uint32_t nu_smooth     = (pre_smooth >= post_smooth) ? pre_smooth : post_smooth;
    const uint32_t coarse_sweeps = (cfg->coarse_sweeps > 0u) ? cfg->coarse_sweeps : 24u;

    double* r     = (double*)calloc(N, sizeof(double));
    double* diag0 = (double*)calloc(N, sizeof(double));
    double* p     = (double*)calloc(N, sizeof(double));
    double* ap    = (double*)calloc(N, sizeof(double));
    if (!r || !diag0 || !p || !ap) {
        free(r); free(diag0); free(p); free(ap);
        return ULG_ERR_OOM;
    }

    double r0_norm2 = 0.0;
    for (uint32_t iz = 0u; iz < cfg->nz; ++iz) {
        for (uint32_t iy = 0u; iy < cfg->ny; ++iy) {
            for (uint32_t ix = 0u; ix < cfg->nx; ++ix) {
                size_t id = dec_idx3(ix, iy, iz, cfg->nx, cfg->ny);
                r[id] = L0->bc[id] ? 0.0 : r_init[id];
                r0_norm2 += r[id] * r[id];
                if (!L0->bc[id]) {
                    double dg = L0->d_diag[id];
                    if (ix > 0u)           dg += L0->gx[id - 1u];
                    if (ix + 1u < cfg->nx) dg += L0->gx[id];
                    if (iy > 0u)           dg += L0->gy[id - (size_t)cfg->nx];
                    if (iy + 1u < cfg->ny) dg += L0->gy[id];
                    if (iz > 0u)           dg += L0->gz[id - (size_t)cfg->nx * cfg->ny];
                    if (iz + 1u < cfg->nz) dg += L0->gz[id];
                    diag0[id] = dg;
                }
            }
        }
    }

    double init_res = sqrt(r0_norm2);
    if (!isfinite(init_res)) {
        free(r); free(diag0); free(p); free(ap);
        return ULG_ERR_ENVELOPE_EXIT;
    }

    uint32_t used_gpu = 0u;
    uint64_t gpu_ns   = 0u;
#ifdef __APPLE__
    ulg_mp_metal_dec_ctx_t* mctx = NULL;
    double* phi_backup = NULL;
    if (use_gpu >= 1u) {
        if (ulg_mp_metal_available()) {
            /* Check initial residual & iterate estimate (x ~ r/A) dynamic range for GPU Ds */
            double max_r = 0.0, min_diag = DBL_MAX;
            for (size_t i = 0u; i < N; ++i) {
                if (!L0->bc[i]) {
                    double ar = fabs(r[i]);
                    if (ar > max_r) max_r = ar;
                    if (diag0[i] > 0.0 && diag0[i] < min_diag) min_diag = diag0[i];
                }
            }
            bool rhs_ok = (init_res == 0.0) || (init_res >= 1e-30 && init_res <= 1e30);
            if (max_r > 1e30) rhs_ok = false;
            if (max_r > 0.0 && min_diag < DBL_MAX) {
                double est_x = max_r / min_diag;
                if (!isfinite(est_x) || est_x > 1e28) {
                    rhs_ok = false;
                }
            }
            if (!rhs_ok) {
                if (use_gpu == 2u) {
                    free(r); free(diag0); free(p); free(ap);
                    return ULG_ERR_ENVELOPE_EXIT;
                }
            } else {
                ulg_status_t cst = ulg_mp_metal_dec_ctx_create(
                    cfg->nx, cfg->ny, cfg->nz, L0->gx, L0->gy, L0->gz, L0->d_diag, L0->bc, &mctx
                );
                if (cst == ULG_ERR_CAPACITY) {
                    free(r); free(diag0); free(p); free(ap);
                    return ULG_ERR_CAPACITY;
                } else if (cst != ULG_OK) {
                    if (use_gpu == 2u) {
                        free(r); free(diag0); free(p); free(ap);
                        return cst;
                    }
                    mctx = NULL;
                } else {
                    used_gpu = 1u;
                    if (use_gpu == 1u) {
                        phi_backup = (double*)malloc(N * sizeof(double));
                        if (!phi_backup) {
                            ulg_mp_metal_dec_ctx_destroy(mctx);
                            free(r); free(diag0); free(p); free(ap);
                            return ULG_ERR_OOM;
                        }
                        memcpy(phi_backup, phi_inout, N * sizeof(double));
                    }
                }
            }
        } else if (use_gpu == 2u) {
            free(r); free(diag0); free(p); free(ap);
            return ULG_ERR_UNAVAILABLE;
        }
    }
#else
    if (use_gpu == 2u) {
        free(r); free(diag0); free(p); free(ap);
        return ULG_ERR_UNAVAILABLE;
    }
#endif

    double final_res = init_res;
    uint32_t iters_used = 0u;
    uint32_t converged = (init_res == 0.0) ? 1u : 0u;
    int pcg_failed = 0;

    for (int pcg_attempt = 0; pcg_attempt < 2; ++pcg_attempt) {
        const double local_tol = used_gpu ? fmax(0.5 * tol, 1e-12) : fmax(0.01 * tol, 1e-14);
        final_res  = init_res;
        iters_used = 0u;
        converged  = (init_res == 0.0) ? 1u : 0u;
        pcg_failed = 0;

        if (init_res > 0.0) {
            memcpy(L0->rhs, r, N * sizeof(double));
#ifdef __APPLE__
            if (mctx) {
                if (dec_vcycle_metal(levels, n_levels, nu_smooth, coarse_sweeps, mctx) != ULG_OK) pcg_failed = 1;
            } else
#endif
            {
                dec_vcycle(levels, n_levels, 0u, nu_smooth, coarse_sweeps);
            }
            if (!pcg_failed) {
                memcpy(p, L0->x, N * sizeof(double));
                double rz = 0.0;
                for (size_t i = 0u; i < N; ++i) rz += r[i] * L0->x[i];
                if (!isfinite(rz) || !(rz > 0.0)) {
                    pcg_failed = 1;
                } else {
                    const double rz0 = rz;
                    for (uint32_t it = 0u; it < max_iters; ++it) {
                        iters_used = it + 1u;
#ifdef __APPLE__
                        if (mctx) {
                            if (ulg_mp_metal_dec_ctx_spmv(mctx, p, ap) != ULG_OK) { pcg_failed = 1; break; }
                        } else
#endif
                        {
                            dec_spmv(L0, p, ap);
                        }
                        double pAp = 0.0;
                        for (size_t i = 0u; i < N; ++i) pAp += p[i] * ap[i];
                        if (!isfinite(pAp) || !(pAp > 0.0)) { pcg_failed = 1; break; }
                        double alpha = rz / pAp;
                        if (!isfinite(alpha)) { pcg_failed = 1; break; }
                        double r_norm2 = 0.0, phi_max = 0.0, max_local = 0.0;
                        for (size_t i = 0u; i < N; ++i) {
                            if (!L0->bc[i]) {
                                phi_inout[i] += alpha * p[i];
                                r[i]         -= alpha * ap[i];
                                r_norm2      += r[i] * r[i];
                                if (diag0[i] > 0.0) {
                                    double lc = fabs(r[i]) / diag0[i];
                                    if (lc > max_local) max_local = lc;
                                }
                            }
                            double aphi = fabs(phi_inout[i]);
                            if (aphi > phi_max) phi_max = aphi;
                        }
                        final_res = sqrt(r_norm2);
                        if (!isfinite(final_res)) { pcg_failed = 1; break; }
                        memcpy(L0->rhs, r, N * sizeof(double));
#ifdef __APPLE__
                        if (mctx) {
                            if (dec_vcycle_metal(levels, n_levels, nu_smooth, coarse_sweeps, mctx) != ULG_OK) { pcg_failed = 1; break; }
                        } else
#endif
                        {
                            dec_vcycle(levels, n_levels, 0u, nu_smooth, coarse_sweeps);
                        }
                        double rz_new = 0.0;
                        for (size_t i = 0u; i < N; ++i) rz_new += r[i] * L0->x[i];
                        if (!isfinite(rz_new) || (final_res > 0.0 && !(rz_new > 0.0))) { pcg_failed = 1; break; }
                        double rel_r = final_res / init_res;
                        double rel_e = sqrt(fmax(0.0, rz_new) / rz0);
                        double local_rel = (phi_max > 1e-30) ? (max_local / phi_max) : max_local;
                        if (rel_r <= tol && rel_e <= tol && local_rel <= local_tol) {
                            /* Certify true residual against drift in exact FP64 */
                            dec_spmv(L0, phi_inout, ap);
                            double true_norm2 = 0.0, true_max_local = 0.0;
                            for (size_t i = 0u; i < N; ++i) {
                                double rt = L0->bc[i] ? 0.0 : (r_init[i] - ap[i]);
                                r[i] = rt;
                                true_norm2 += rt * rt;
                                if (!L0->bc[i] && diag0[i] > 0.0) {
                                    double lc = fabs(rt) / diag0[i];
                                    if (lc > true_max_local) true_max_local = lc;
                                }
                            }
                            double true_res = sqrt(true_norm2);
                            if (!isfinite(true_res)) { pcg_failed = 1; break; }
                            final_res = true_res;
                            double true_rel_r = true_res / init_res;
                            double true_local_rel = (phi_max > 1e-30) ? (true_max_local / phi_max) : true_max_local;
                            if (true_rel_r <= tol && true_local_rel <= local_tol) {
                                converged = 1u;
                                break;
                            }
                            memcpy(L0->rhs, r, N * sizeof(double));
#ifdef __APPLE__
                            if (mctx) {
                                if (dec_vcycle_metal(levels, n_levels, nu_smooth, coarse_sweeps, mctx) != ULG_OK) { pcg_failed = 1; break; }
                            } else
#endif
                            {
                                dec_vcycle(levels, n_levels, 0u, nu_smooth, coarse_sweeps);
                            }
                            rz_new = 0.0;
                            for (size_t i = 0u; i < N; ++i) {
                                rz_new += r[i] * L0->x[i];
                                p[i] = L0->x[i];
                            }
                            if (!isfinite(rz_new) || (final_res > 0.0 && !(rz_new > 0.0))) { pcg_failed = 1; break; }
                            rz = rz_new;
                            continue;
                        }
                        double beta = rz_new / rz;
                        if (!isfinite(beta)) { pcg_failed = 1; break; }
                        for (size_t i = 0u; i < N; ++i) p[i] = L0->x[i] + beta * p[i];
                        rz = rz_new;
                    }
                }
            }
        }

#ifdef __APPLE__
        if (mctx && use_gpu == 1u && (pcg_failed || !isfinite(final_res) || converged == 0u)) {
            /* Clean AUTO runtime fallback from Metal Ds to exact CPU FP64 Galerkin AMG-PCG */
            ulg_mp_metal_dec_ctx_destroy(mctx);
            mctx = NULL;
            used_gpu = 0u;
            gpu_ns = 0u;
            memcpy(phi_inout, phi_backup, N * sizeof(double));
            memset(p,  0, N * sizeof(double));
            memset(ap, 0, N * sizeof(double));
            dec_spmv(L0, phi_inout, ap);
            double fb_norm2 = 0.0;
            for (size_t i = 0u; i < N; ++i) {
                r[i] = L0->bc[i] ? 0.0 : (r_init[i] - ap[i]);
                fb_norm2 += r[i] * r[i];
            }
            init_res = sqrt(fb_norm2);
            if (!isfinite(init_res)) {
                pcg_failed = 1;
                break;
            }
            continue;
        }
#endif
        break;
    }

#ifdef __APPLE__
    if (mctx) {
        gpu_ns = ulg_mp_metal_dec_ctx_gpu_time_ns(mctx);
        ulg_mp_metal_dec_ctx_destroy(mctx);
    }
    free(phi_backup);
#endif
    free(r); free(diag0); free(p); free(ap);

    if (pcg_failed || !isfinite(final_res) || converged == 0u) {
        return ULG_ERR_ENVELOPE_EXIT;
    }
    if (out_iters)       *out_iters       = iters_used;
    if (out_init_res)    *out_init_res    = init_res;
    if (out_final_res)   *out_final_res   = final_res;
    if (out_converged)   *out_converged   = converged;
    if (out_used_gpu)    *out_used_gpu    = used_gpu;
    if (out_gpu_time_ns) *out_gpu_time_ns = gpu_ns;
    return ULG_OK;
}

ulg_status_t ulg_mp_solve_dec_potential_ex(
    const ulg_mp_dec_config_t* cfg,
    uint32_t       use_gpu,
    const double*  sigma,
    const double*  rhs,
    const uint8_t* dirichlet_mask,
    const double*  dirichlet_val,
    double*        phi_out,
    ulg_mp_dec_stats_t* out_stats,
    ulg_mp_gpu_exec_stats_t* out_gpu_stats
) {
    if (!cfg || !sigma || !dirichlet_mask || !dirichlet_val || !phi_out) return ULG_ERR_INVALID_ARG;
    if (use_gpu > 2u ||
        cfg->nx < 2u || cfg->ny < 2u || cfg->nz < 2u || cfg->stress_bc_mode > 1u ||
        cfg->max_iters > 100000u || cfg->pre_smooth > 1000u ||
        cfg->post_smooth > 1000u || cfg->coarse_sweeps > 10000u) {
        return ULG_ERR_INVALID_ARG;
    }
    uint64_t n64 = (uint64_t)cfg->nx * (uint64_t)cfg->ny;
    if (n64 > 262144ull || n64 * (uint64_t)cfg->nz > 262144ull) return ULG_ERR_CAPACITY;
    const size_t N = (size_t)(n64 * (uint64_t)cfg->nz);

    if (!isfinite(cfg->domain_len[0]) || cfg->domain_len[0] < 0.0 ||
        !isfinite(cfg->domain_len[1]) || cfg->domain_len[1] < 0.0 ||
        !isfinite(cfg->domain_len[2]) || cfg->domain_len[2] < 0.0) {
        return ULG_ERR_INVALID_ARG;
    }
    const double Lx = (cfg->domain_len[0] == 0.0) ? 1.0 : cfg->domain_len[0];
    const double Ly = (cfg->domain_len[1] == 0.0) ? 1.0 : cfg->domain_len[1];
    const double Lz = (cfg->domain_len[2] == 0.0) ? 1.0 : cfg->domain_len[2];

    if (!isfinite(cfg->tol)  || cfg->tol  < 0.0 ||
        !isfinite(cfg->mu0)  || cfg->mu0  < 0.0 ||
        !isfinite(cfg->eps0) || cfg->eps0 < 0.0) {
        return ULG_ERR_INVALID_ARG;
    }
    const double mu0  = (cfg->mu0  == 0.0) ? ULG_MP_MU0_SI  : cfg->mu0;
    const double eps0 = (cfg->eps0 == 0.0) ? ULG_MP_EPS0_SI : cfg->eps0;

    size_t bc_count = 0u;
    double sig_min = DBL_MAX, sig_max = 0.0;
    for (size_t i = 0u; i < N; ++i) {
        double s = sigma[i];
        if (!isfinite(s) || s <= 0.0) return ULG_ERR_INVALID_ARG;
        if (s < sig_min) sig_min = s;
        if (s > sig_max) sig_max = s;
        if (rhs && !isfinite(rhs[i])) return ULG_ERR_INVALID_ARG;
        if (dirichlet_mask[i]) {
            if (!isfinite(dirichlet_val[i])) return ULG_ERR_INVALID_ARG;
            bc_count++;
        }
        if (cfg->mu_r && (!isfinite(cfg->mu_r[i]) || cfg->mu_r[i] <= 0.0)) return ULG_ERR_INVALID_ARG;
        if (cfg->eps_r && (!isfinite(cfg->eps_r[i]) || cfg->eps_r[i] <= 0.0)) return ULG_ERR_INVALID_ARG;
        if (cfg->b_field && (!isfinite(cfg->b_field[3u*i+0u]) || !isfinite(cfg->b_field[3u*i+1u]) || !isfinite(cfg->b_field[3u*i+2u]))) {
            return ULG_ERR_INVALID_ARG;
        }
    }
    if (bc_count == 0u) return ULG_ERR_INVALID_ARG;

    const uint64_t t0 = mp_monotonic_ns();
    const double hx = Lx / (double)cfg->nx;
    const double hy = Ly / (double)cfg->ny;
    const double hz = Lz / (double)cfg->nz;
    const double inv_hx2 = 1.0 / (hx * hx);
    const double inv_hy2 = 1.0 / (hy * hy);
    const double inv_hz2 = 1.0 / (hz * hz);

    dec_mg_level_t levels[16];
    uint32_t n_levels = 0u;
    ulg_status_t hst = dec_build_hierarchy(cfg, sigma, dirichlet_mask, inv_hx2, inv_hy2, inv_hz2, levels, &n_levels);
    if (hst != ULG_OK) return hst;

    double* phi    = (double*)calloc(N, sizeof(double));
    double* r0_rhs = (double*)calloc(N, sizeof(double));
    double* e_fld  = (double*)calloc(N * 3u, sizeof(double));
    if (!phi || !r0_rhs || !e_fld) {
        free(phi); free(r0_rhs); free(e_fld);
        for (uint32_t k = 0u; k < n_levels; ++k) dec_level_free(&levels[k]);
        return ULG_ERR_OOM;
    }

    const dec_mg_level_t* L0 = &levels[0];
    for (size_t i = 0u; i < N; ++i) {
        if (L0->bc[i]) { phi[i] = dirichlet_val[i]; r0_rhs[i] = 0.0; }
        else           { phi[i] = 0.0;              r0_rhs[i] = rhs ? rhs[i] : 0.0; }
    }
    for (uint32_t iz = 0u; iz < cfg->nz; ++iz) {
        for (uint32_t iy = 0u; iy < cfg->ny; ++iy) {
            for (uint32_t ix = 0u; ix < cfg->nx; ++ix) {
                size_t id = dec_idx3(ix, iy, iz, cfg->nx, cfg->ny);
                double sc = sigma[id];
                if (ix + 1u < cfg->nx) {
                    size_t nb = id + 1u;
                    double g = dec_harmonic(sc, sigma[nb]) * inv_hx2;
                    if (!L0->bc[id] && L0->bc[nb])      r0_rhs[id] += g * dirichlet_val[nb];
                    else if (L0->bc[id] && !L0->bc[nb]) r0_rhs[nb] += g * dirichlet_val[id];
                }
                if (iy + 1u < cfg->ny) {
                    size_t nb = id + (size_t)cfg->nx;
                    double g = dec_harmonic(sc, sigma[nb]) * inv_hy2;
                    if (!L0->bc[id] && L0->bc[nb])      r0_rhs[id] += g * dirichlet_val[nb];
                    else if (L0->bc[id] && !L0->bc[nb]) r0_rhs[nb] += g * dirichlet_val[id];
                }
                if (iz + 1u < cfg->nz) {
                    size_t nb = id + (size_t)cfg->nx * (size_t)cfg->ny;
                    double g = dec_harmonic(sc, sigma[nb]) * inv_hz2;
                    if (!L0->bc[id] && L0->bc[nb])      r0_rhs[id] += g * dirichlet_val[nb];
                    else if (L0->bc[id] && !L0->bc[nb]) r0_rhs[nb] += g * dirichlet_val[id];
                }
            }
        }
    }

    uint32_t iters_used = 0u, converged = 0u, used_gpu = 0u;
    double init_res = 0.0, final_res = 0.0;
    uint64_t gpu_ns = 0u;
    ulg_status_t sst = dec_solve_spd_pcg(
        levels, n_levels, cfg, use_gpu, r0_rhs, phi,
        &iters_used, &init_res, &final_res, &converged, &used_gpu, &gpu_ns
    );
    if (sst != ULG_OK) {
        free(phi); free(r0_rhs); free(e_fld);
        for (uint32_t k = 0u; k < n_levels; ++k) dec_level_free(&levels[k]);
        return sst;
    }

    const double contrast = fmax(1.0, sig_max / sig_min);

    /* Compute E = -grad(phi) and integrate continuous-traction Maxwell stress force */
    const double inv_hx = 1.0 / hx, inv_hy = 1.0 / hy, inv_hz = 1.0 / hz;
    const double cell_vol = hx * hy * hz;
    double elec_energy = 0.0, mag_energy = 0.0;

    for (uint32_t iz = 0u; iz < cfg->nz; ++iz) {
        uint32_t zm = (iz > 0u) ? (iz - 1u) : 0u;
        uint32_t zp = (iz + 1u < cfg->nz) ? (iz + 1u) : (cfg->nz - 1u);
        double dz_span = (double)(zp - zm) * hz;
        for (uint32_t iy = 0u; iy < cfg->ny; ++iy) {
            uint32_t ym = (iy > 0u) ? (iy - 1u) : 0u;
            uint32_t yp = (iy + 1u < cfg->ny) ? (iy + 1u) : (cfg->ny - 1u);
            double dy_span = (double)(yp - ym) * hy;
            for (uint32_t ix = 0u; ix < cfg->nx; ++ix) {
                uint32_t xm = (ix > 0u) ? (ix - 1u) : 0u;
                uint32_t xp = (ix + 1u < cfg->nx) ? (ix + 1u) : (cfg->nx - 1u);
                double dx_span = (double)(xp - xm) * hx;
                size_t id = dec_idx3(ix, iy, iz, cfg->nx, cfg->ny);
                double ex = -(phi[dec_idx3(xp, iy, iz, cfg->nx, cfg->ny)] - phi[dec_idx3(xm, iy, iz, cfg->nx, cfg->ny)]) / dx_span;
                double ey = -(phi[dec_idx3(ix, yp, iz, cfg->nx, cfg->ny)] - phi[dec_idx3(ix, ym, iz, cfg->nx, cfg->ny)]) / dy_span;
                double ez = -(phi[dec_idx3(ix, iy, zp, cfg->nx, cfg->ny)] - phi[dec_idx3(ix, iy, zm, cfg->nx, cfg->ny)]) / dz_span;
                e_fld[3u * id + 0u] = ex;
                e_fld[3u * id + 1u] = ey;
                e_fld[3u * id + 2u] = ez;
                double eps_i = cfg->eps_r ? cfg->eps_r[id] : 1.0;
                elec_energy += 0.5 * eps0 * eps_i * (ex*ex + ey*ey + ez*ez) * cell_vol;
                if (cfg->b_field) {
                    double bx = cfg->b_field[3u*id+0u], by = cfg->b_field[3u*id+1u], bz = cfg->b_field[3u*id+2u];
                    double mu_i = cfg->mu_r ? cfg->mu_r[id] : 1.0;
                    mag_energy += 0.5 * (bx*bx + by*by + bz*bz) / (mu0 * mu_i) * cell_vol;
                }
            }
        }
    }

    const double sig_mid = sqrt(sig_min * sig_max);
    const int per = (cfg->stress_bc_mode == 1u);
    double fx_sum = 0.0, fy_sum = 0.0, fz_sum = 0.0;
    const double zero3[3] = { 0.0, 0.0, 0.0 };

    for (uint32_t iz = 0u; iz < cfg->nz; ++iz) {
        uint32_t zm = per ? ((iz == 0u) ? (cfg->nz - 1u) : (iz - 1u)) : ((iz > 0u) ? (iz - 1u) : 0u);
        uint32_t zp = per ? ((iz + 1u == cfg->nz) ? 0u : (iz + 1u))   : ((iz + 1u < cfg->nz) ? (iz + 1u) : (cfg->nz - 1u));
        for (uint32_t iy = 0u; iy < cfg->ny; ++iy) {
            uint32_t ym = per ? ((iy == 0u) ? (cfg->ny - 1u) : (iy - 1u)) : ((iy > 0u) ? (iy - 1u) : 0u);
            uint32_t yp = per ? ((iy + 1u == cfg->ny) ? 0u : (iy + 1u))   : ((iy + 1u < cfg->ny) ? (iy + 1u) : (cfg->ny - 1u));
            for (uint32_t ix = 0u; ix < cfg->nx; ++ix) {
                uint32_t xm = per ? ((ix == 0u) ? (cfg->nx - 1u) : (ix - 1u)) : ((ix > 0u) ? (ix - 1u) : 0u);
                uint32_t xp = per ? ((ix + 1u == cfg->nx) ? 0u : (ix + 1u))   : ((ix + 1u < cfg->nx) ? (ix + 1u) : (cfg->nx - 1u));
                size_t id  = dec_idx3(ix, iy, iz, cfg->nx, cfg->ny);
                int in_body = cfg->body_mask
                    ? (cfg->body_mask[id] != 0u)
                    : ((contrast > 10.0) ? (sigma[id] >= sig_mid) : (ix < cfg->nx / 2u));
                if (!in_body) continue;

                size_t ixm = dec_idx3(xm, iy, iz, cfg->nx, cfg->ny);
                size_t ixp = dec_idx3(xp, iy, iz, cfg->nx, cfg->ny);
                size_t iym = dec_idx3(ix, ym, iz, cfg->nx, cfg->ny);
                size_t iyp = dec_idx3(ix, yp, iz, cfg->nx, cfg->ny);
                size_t izm = dec_idx3(ix, iy, zm, cfg->nx, cfg->ny);
                size_t izp = dec_idx3(ix, iy, zp, cfg->nx, cfg->ny);

                const double* bc_v  = cfg->b_field ? &cfg->b_field[3u * id]  : zero3;
                const double* bxm   = cfg->b_field ? &cfg->b_field[3u * ixm] : zero3;
                const double* bxp   = cfg->b_field ? &cfg->b_field[3u * ixp] : zero3;
                const double* bym   = cfg->b_field ? &cfg->b_field[3u * iym] : zero3;
                const double* byp   = cfg->b_field ? &cfg->b_field[3u * iyp] : zero3;
                const double* bzm   = cfg->b_field ? &cfg->b_field[3u * izm] : zero3;
                const double* bzp   = cfg->b_field ? &cfg->b_field[3u * izp] : zero3;

                double muc  = cfg->mu_r  ? cfg->mu_r[id]   : 1.0;
                double epsc = cfg->eps_r ? cfg->eps_r[id]  : 1.0;
                double txP[3], txM[3], tyP[3], tyM[3], tzP[3], tzM[3];
                dec_face_traction(0, bc_v, &e_fld[3u*id],  muc, epsc, bxp,  &e_fld[3u*ixp], cfg->mu_r ? cfg->mu_r[ixp] : 1.0, cfg->eps_r ? cfg->eps_r[ixp] : 1.0, mu0, eps0, txP);
                dec_face_traction(0, bxm,  &e_fld[3u*ixm], cfg->mu_r ? cfg->mu_r[ixm] : 1.0, cfg->eps_r ? cfg->eps_r[ixm] : 1.0, bc_v, &e_fld[3u*id], muc, epsc, mu0, eps0, txM);
                dec_face_traction(1, bc_v, &e_fld[3u*id],  muc, epsc, byp,  &e_fld[3u*iyp], cfg->mu_r ? cfg->mu_r[iyp] : 1.0, cfg->eps_r ? cfg->eps_r[iyp] : 1.0, mu0, eps0, tyP);
                dec_face_traction(1, bym,  &e_fld[3u*iym], cfg->mu_r ? cfg->mu_r[iym] : 1.0, cfg->eps_r ? cfg->eps_r[iym] : 1.0, bc_v, &e_fld[3u*id], muc, epsc, mu0, eps0, tyM);
                dec_face_traction(2, bc_v, &e_fld[3u*id],  muc, epsc, bzp,  &e_fld[3u*izp], cfg->mu_r ? cfg->mu_r[izp] : 1.0, cfg->eps_r ? cfg->eps_r[izp] : 1.0, mu0, eps0, tzP);
                dec_face_traction(2, bzm,  &e_fld[3u*izm], cfg->mu_r ? cfg->mu_r[izm] : 1.0, cfg->eps_r ? cfg->eps_r[izm] : 1.0, bc_v, &e_fld[3u*id], muc, epsc, mu0, eps0, tzM);

                double fx = (txP[0] - txM[0]) * inv_hx + (tyP[0] - tyM[0]) * inv_hy + (tzP[0] - tzM[0]) * inv_hz;
                double fy = (txP[1] - txM[1]) * inv_hx + (tyP[1] - tyM[1]) * inv_hy + (tzP[1] - tzM[1]) * inv_hz;
                double fz = (txP[2] - txM[2]) * inv_hx + (tyP[2] - tyM[2]) * inv_hy + (tzP[2] - tzM[2]) * inv_hz;
                fx_sum += fx * cell_vol;
                fy_sum += fy * cell_vol;
                fz_sum += fz * cell_vol;
            }
        }
    }

    memcpy(phi_out, phi, N * sizeof(double));
    free(phi); free(r0_rhs); free(e_fld);
    for (uint32_t k = 0u; k < n_levels; ++k) dec_level_free(&levels[k]);

    const uint64_t t1 = mp_monotonic_ns();
    if (out_stats) {
        memset(out_stats, 0, sizeof(*out_stats));
        out_stats->iterations           = iters_used;
        out_stats->converged            = converged;
        out_stats->mg_levels            = n_levels;
        out_stats->used_gpu             = used_gpu;
        out_stats->initial_residual     = init_res;
        out_stats->final_residual       = final_res;
        out_stats->relative_residual    = (init_res > 0.0) ? (final_res / init_res) : 0.0;
        out_stats->contrast_ratio       = contrast;
        out_stats->maxwell_force[0]     = fx_sum;
        out_stats->maxwell_force[1]     = fy_sum;
        out_stats->maxwell_force[2]     = fz_sum;
        out_stats->maxwell_force_mag    = sqrt(fx_sum*fx_sum + fy_sum*fy_sum + fz_sum*fz_sum);
        out_stats->electrostatic_energy = elec_energy;
        out_stats->magnetic_energy      = mag_energy;
    }
    if (out_gpu_stats) {
        memset(out_gpu_stats, 0, sizeof(*out_gpu_stats));
        out_gpu_stats->used_gpu     = used_gpu;
        out_gpu_stats->gpu_time_ns  = gpu_ns;
        out_gpu_stats->host_time_ns = (t1 >= t0) ? (t1 - t0) : 1u;
    }
    return ULG_OK;
}

ulg_status_t ulg_mp_solve_dec_potential(
    const ulg_mp_dec_config_t* cfg,
    const double*  sigma,
    const double*  rhs,
    const uint8_t* dirichlet_mask,
    const double*  dirichlet_val,
    double*        phi_out,
    ulg_mp_dec_stats_t* out_stats
) {
    return ulg_mp_solve_dec_potential_ex(
        cfg, 0u, sigma, rhs, dirichlet_mask, dirichlet_val, phi_out, out_stats, NULL
    );
}

ulg_status_t ulg_mp_dec_adjoint(
    const ulg_mp_dec_config_t* cfg,
    const double*  sigma,
    const double*  rhs,
    const uint8_t* dirichlet_mask,
    const double*  dirichlet_val,
    const double*  dL_dphi_out,
    double*        phi_out,
    double*        dL_dsigma_out,
    double*        dL_drhs_out
) {
    if (!cfg || !sigma || !dirichlet_mask || !dirichlet_val) return ULG_ERR_INVALID_ARG;
    if (cfg->nx < 2u || cfg->ny < 2u || cfg->nz < 2u || cfg->stress_bc_mode > 1u ||
        cfg->max_iters > 100000u || cfg->pre_smooth > 1000u ||
        cfg->post_smooth > 1000u || cfg->coarse_sweeps > 10000u) {
        return ULG_ERR_INVALID_ARG;
    }
    uint64_t n64 = (uint64_t)cfg->nx * (uint64_t)cfg->ny;
    if (n64 > 262144ull || n64 * (uint64_t)cfg->nz > 262144ull) return ULG_ERR_CAPACITY;
    const size_t N = (size_t)(n64 * (uint64_t)cfg->nz);

    if (!isfinite(cfg->domain_len[0]) || cfg->domain_len[0] < 0.0 ||
        !isfinite(cfg->domain_len[1]) || cfg->domain_len[1] < 0.0 ||
        !isfinite(cfg->domain_len[2]) || cfg->domain_len[2] < 0.0 ||
        !isfinite(cfg->tol) || cfg->tol < 0.0) {
        return ULG_ERR_INVALID_ARG;
    }
    const double Lx = (cfg->domain_len[0] == 0.0) ? 1.0 : cfg->domain_len[0];
    const double Ly = (cfg->domain_len[1] == 0.0) ? 1.0 : cfg->domain_len[1];
    const double Lz = (cfg->domain_len[2] == 0.0) ? 1.0 : cfg->domain_len[2];

    size_t bc_count = 0u;
    for (size_t i = 0u; i < N; ++i) {
        if (!isfinite(sigma[i]) || sigma[i] <= 0.0) return ULG_ERR_INVALID_ARG;
        if (rhs && !isfinite(rhs[i])) return ULG_ERR_INVALID_ARG;
        if (dL_dphi_out && !isfinite(dL_dphi_out[i])) return ULG_ERR_INVALID_ARG;
        if (dirichlet_mask[i]) {
            if (!isfinite(dirichlet_val[i])) return ULG_ERR_INVALID_ARG;
            bc_count++;
        }
    }
    if (bc_count == 0u) return ULG_ERR_INVALID_ARG;

    const double hx = Lx / (double)cfg->nx;
    const double hy = Ly / (double)cfg->ny;
    const double hz = Lz / (double)cfg->nz;
    const double inv_hx2 = 1.0 / (hx * hx);
    const double inv_hy2 = 1.0 / (hy * hy);
    const double inv_hz2 = 1.0 / (hz * hz);

    dec_mg_level_t levels[16];
    uint32_t n_levels = 0u;
    ulg_status_t hst = dec_build_hierarchy(cfg, sigma, dirichlet_mask, inv_hx2, inv_hy2, inv_hz2, levels, &n_levels);
    if (hst != ULG_OK) return hst;

    double* sig_copy = (double*)malloc(N * sizeof(double));
    double* phi      = (double*)calloc(N, sizeof(double));
    double* r_fwd    = (double*)calloc(N, sizeof(double));
    double* lam      = (double*)calloc(N, sizeof(double));
    double* r_adj    = (double*)calloc(N, sizeof(double));
    double* g_sig    = (double*)calloc(N, sizeof(double));
    if (!sig_copy || !phi || !r_fwd || !lam || !r_adj || !g_sig) {
        free(sig_copy); free(phi); free(r_fwd); free(lam); free(r_adj); free(g_sig);
        for (uint32_t k = 0u; k < n_levels; ++k) dec_level_free(&levels[k]);
        return ULG_ERR_OOM;
    }

    /* Copy inputs BEFORE writing any outputs (100% pointer-aliasing safe) */
    memcpy(sig_copy, sigma, N * sizeof(double));
    const dec_mg_level_t* L0 = &levels[0];
    int has_adj_rhs = 0;
    for (size_t i = 0u; i < N; ++i) {
        if (L0->bc[i]) {
            phi[i]   = dirichlet_val[i];
            r_fwd[i] = 0.0;
            r_adj[i] = 0.0;
        } else {
            phi[i]   = 0.0;
            r_fwd[i] = rhs ? rhs[i] : 0.0;
            r_adj[i] = dL_dphi_out ? dL_dphi_out[i] : 0.0;
            if (r_adj[i] != 0.0) has_adj_rhs = 1;
        }
    }
    for (uint32_t iz = 0u; iz < cfg->nz; ++iz) {
        for (uint32_t iy = 0u; iy < cfg->ny; ++iy) {
            for (uint32_t ix = 0u; ix < cfg->nx; ++ix) {
                size_t id = dec_idx3(ix, iy, iz, cfg->nx, cfg->ny);
                double sc = sig_copy[id];
                if (ix + 1u < cfg->nx) {
                    size_t nb = id + 1u;
                    double g = dec_harmonic(sc, sig_copy[nb]) * inv_hx2;
                    if (!L0->bc[id] && L0->bc[nb])      r_fwd[id] += g * dirichlet_val[nb];
                    else if (L0->bc[id] && !L0->bc[nb]) r_fwd[nb] += g * dirichlet_val[id];
                }
                if (iy + 1u < cfg->ny) {
                    size_t nb = id + (size_t)cfg->nx;
                    double g = dec_harmonic(sc, sig_copy[nb]) * inv_hy2;
                    if (!L0->bc[id] && L0->bc[nb])      r_fwd[id] += g * dirichlet_val[nb];
                    else if (L0->bc[id] && !L0->bc[nb]) r_fwd[nb] += g * dirichlet_val[id];
                }
                if (iz + 1u < cfg->nz) {
                    size_t nb = id + (size_t)cfg->nx * (size_t)cfg->ny;
                    double g = dec_harmonic(sc, sig_copy[nb]) * inv_hz2;
                    if (!L0->bc[id] && L0->bc[nb])      r_fwd[id] += g * dirichlet_val[nb];
                    else if (L0->bc[id] && !L0->bc[nb]) r_fwd[nb] += g * dirichlet_val[id];
                }
            }
        }
    }

    /* Forward SPD solve: A(sigma) * phi = b */
    ulg_status_t st = dec_solve_spd_pcg(
        levels, n_levels, cfg, 0u, r_fwd, phi,
        NULL, NULL, NULL, NULL, NULL, NULL
    );

    /* Adjoint SPD solve: A(sigma)^T * lam = A(sigma) * lam = dL_dphi (O(1) extra solve!) */
    if (st == ULG_OK && has_adj_rhs) {
        st = dec_solve_spd_pcg(
            levels, n_levels, cfg, 0u, r_adj, lam,
            NULL, NULL, NULL, NULL, NULL, NULL
        );
    }

    /* Exact chain rule through harmonic face conductances + Dirichlet boundary faces */
    if (st == ULG_OK && has_adj_rhs && dL_dsigma_out) {
        for (uint32_t iz = 0u; iz < cfg->nz; ++iz) {
            for (uint32_t iy = 0u; iy < cfg->ny; ++iy) {
                for (uint32_t ix = 0u; ix < cfg->nx; ++ix) {
                    size_t id = dec_idx3(ix, iy, iz, cfg->nx, cfg->ny);
                    double sa = sig_copy[id];
                    if (ix + 1u < cfg->nx) {
                        size_t nb = id + 1u;
                        if (!(L0->bc[id] && L0->bc[nb])) {
                            double sb = sig_copy[nb], sum = sa + sb;
                            double ra = sa / sum, rb = sb / sum;
                            double dL_dg = -(lam[id] - lam[nb]) * (phi[id] - phi[nb]);
                            g_sig[id] += dL_dg * (2.0 * inv_hx2 * rb * rb);
                            g_sig[nb] += dL_dg * (2.0 * inv_hx2 * ra * ra);
                        }
                    }
                    if (iy + 1u < cfg->ny) {
                        size_t nb = id + (size_t)cfg->nx;
                        if (!(L0->bc[id] && L0->bc[nb])) {
                            double sb = sig_copy[nb], sum = sa + sb;
                            double ra = sa / sum, rb = sb / sum;
                            double dL_dg = -(lam[id] - lam[nb]) * (phi[id] - phi[nb]);
                            g_sig[id] += dL_dg * (2.0 * inv_hy2 * rb * rb);
                            g_sig[nb] += dL_dg * (2.0 * inv_hy2 * ra * ra);
                        }
                    }
                    if (iz + 1u < cfg->nz) {
                        size_t nb = id + (size_t)cfg->nx * (size_t)cfg->ny;
                        if (!(L0->bc[id] && L0->bc[nb])) {
                            double sb = sig_copy[nb], sum = sa + sb;
                            double ra = sa / sum, rb = sb / sum;
                            double dL_dg = -(lam[id] - lam[nb]) * (phi[id] - phi[nb]);
                            g_sig[id] += dL_dg * (2.0 * inv_hz2 * rb * rb);
                            g_sig[nb] += dL_dg * (2.0 * inv_hz2 * ra * ra);
                        }
                    }
                }
            }
        }
        for (size_t i = 0u; i < N; ++i) {
            if (!isfinite(g_sig[i]) || !isfinite(lam[i])) {
                st = ULG_ERR_ENVELOPE_EXIT;
                break;
            }
        }
    }

    if (st == ULG_OK) {
        if (phi_out)       memcpy(phi_out,       phi,   N * sizeof(double));
        if (dL_dsigma_out) memcpy(dL_dsigma_out, g_sig, N * sizeof(double));
        if (dL_drhs_out)   memcpy(dL_drhs_out,   lam,   N * sizeof(double));
    }

    free(sig_copy); free(phi); free(r_fwd); free(lam); free(r_adj); free(g_sig);
    for (uint32_t k = 0u; k < n_levels; ++k) dec_level_free(&levels[k]);
    return st;
}

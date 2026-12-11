/* ==========================================================================
 * ULG 2.0 Phase 10A — Emitted C99 Reference Laws & Solver (`sodium-water`)
 * Generated directly from `sodium_water_multimat.esk` by
 * `eshkol_sodium_water_emitter.c` (compile with `-std=c99 -ffp-contract=off`).
 * ========================================================================== */

#ifndef ULG_CORE_SODIUM_WATER_EMITTED_C99_H
#define ULG_CORE_SODIUM_WATER_EMITTED_C99_H

#include <math.h>
#include <stdint.h>
#include <stdlib.h>
#include <string.h>

#define SW_C99_M_NA    0.02298977
#define SW_C99_M_H2O   0.01801528
#define SW_C99_M_NAOH  0.03999711
#define SW_C99_M_H2    0.00201588
#define SW_C99_M_RXN   0.08201010
#define SW_C99_R_H2    (SW_C99_M_H2 / SW_C99_M_RXN)
#define SW_C99_R_NAOH  (1.0 - SW_C99_R_H2)
#define SW_C99_CP_NA   1230.0
#define SW_C99_CP_H2O  4184.0
#define SW_C99_CP_NAOH 1490.0
#define SW_C99_CP_H2   14304.0
#define SW_C99_T_IGN   820.0
#define SW_C99_H2_LHV  1.2e8

typedef struct SwParamsC99 {
    uint32_t u0[4];
    float u1[4], u2[4], u3[4], u4[4], u5[4], u6[4];
    uint32_t u7[4];
} SwParamsC99;

typedef struct SwTelemetryC99 {
    double m_tot, m_na, m_h2o, m_naoh, m_h2, m_steam;
    double t_max, y_h2_max, xi_tot, e_kin, e_therm, q_rxn_tot;
    double elem_na_kg, elem_h_kg, elem_o_kg;
    uint32_t nan_count, active_p_count, hash_lo, hash_hi;
} SwTelemetryC99;

static inline double sw_c99_arrhenius_rate(double T_k, double A_rxn, double Ea_R) {
    return (A_rxn * exp(fmax(-60.0, fmin(40.0, (-((Ea_R / fmax(T_k, 200.0))))))));
}
static inline double sw_c99_water_tait_pressure(double J, double K_w) {
    return ((K_w / 7.0) * (pow((1.0 / fmin(2.0, fmax(0.5, J))), 7.0) - 1.0));
}
static inline double sw_c99_sodium_iso_pressure(double J, double K_na) {
    return (K_na * ((J - 1.0) * J));
}
static inline double sw_c99_sodium_iso_dp_dj(double J, double K_na) {
    (void)J; (void)K_na;
    return (K_na * (J + (J - 1.0)));
}
static inline double sw_c99_gas_ideal_pressure(double rho_g, double R_spec, double T_k) {
    return (rho_g * (R_spec * T_k));
}
static inline double sw_c99_gas_ideal_dp_drho(double rho_g, double R_spec, double T_k) {
    (void)rho_g; (void)R_spec; (void)T_k;
    return (R_spec * T_k);
}
static inline double sw_c99_thermal_diffusivity(double k_th, double rho, double cp) {
    return (k_th / fmax((rho * cp), 1.0));
}
static inline double sw_c99_h2_flare_rate(double T_k, double T_ign, double A_flare) {
    return (A_flare * (fmin(1.0, (fmax(0.0, (T_k - T_ign)) / 250.0)) * fmin(1.0, (fmax(0.0, (T_k - T_ign)) / 250.0))));
}

static inline double sw_c99_clamp(double x, double lo, double hi) { return x < lo ? lo : (x > hi ? hi : x); }
static inline int sw_c99_clampi(int x, int lo, int hi) { return x < lo ? lo : (x > hi ? hi : x); }
static inline double sw_c99_t_ign_h2(uint32_t u7_y) {
    if (u7_y == 0u) return SW_C99_T_IGN;
    float tf = 0.0f; memcpy(&tf, &u7_y, sizeof(tf));
    return (isfinite(tf) && tf >= 300.0f && tf <= 4000.0f) ? (double)tf : SW_C99_T_IGN;
}
static inline double sw_c99_species_cp(double m_na, double m_h2o, double m_naoh, double m_h2) {
    return fmax(1.0e-6, m_na * SW_C99_CP_NA + m_h2o * SW_C99_CP_H2O + m_naoh * SW_C99_CP_NAOH + m_h2 * SW_C99_CP_H2);
}
static inline double sw_c99_node_conductance(double m, double C_i, double dx, double k_scale) {
    double inv_dx = 1.0 / fmax(dx, 1.0e-5);
    double rho_i = fmax(m * inv_dx * inv_dx * inv_dx, 10.0);
    double cp_i = fmax(C_i / fmax(m, 1.0e-12), 200.0);
    double alpha = sw_c99_thermal_diffusivity(8.0 * k_scale, rho_i, cp_i);
    return fmax(0.0, alpha * rho_i * cp_i * dx);
}
static inline void sw_c99_default_params(SwParamsC99* p, uint32_t cap, uint32_t n_substeps) {
    memset(p, 0, sizeof(*p));
    p->u0[0] = cap; p->u0[1] = n_substeps; p->u0[2] = 32u; p->u0[3] = 7u;
    p->u1[0] = 0.001f; p->u1[1] = 3.0f / 32.0f; p->u1[2] = 32.0f / 3.0f; p->u1[3] = -9.81f;
    p->u2[0] = 3.0f; p->u2[1] = 3.0f; p->u2[2] = 3.0f; p->u2[3] = 1.0f;
    p->u3[0] = 2900.0f; p->u3[1] = 280200.0f; p->u3[2] = 4.0e5f; p->u3[3] = 1.5e5f;
    p->u4[0] = 1.5e5f; p->u4[1] = 4124.2f; p->u4[2] = 461.5f; p->u4[3] = 1.0f;
    p->u5[0] = 370.95f; p->u5[1] = 113000.0f; p->u5[2] = 373.15f; p->u5[3] = 2257000.0f;
    p->u6[0] = 293.15f; p->u6[1] = 2.5e4f; p->u6[2] = 1.8e5f; p->u6[3] = 0.15f;
    p->u7[2] = 32u * 32u * 32u;
}

static inline void sw_c99_invert_enthalpy(
    double H_in, double m_na, double m_h2o, double m_naoh, double m_h2,
    double t_melt, double l_fus, double t_boil, double l_vap,
    double* out_T, double* out_am, double* out_av, double* out_H
) {
    double cp = sw_c99_species_cp(m_na, m_h2o, m_naoh, m_h2);
    double q_fus = m_na * l_fus, q_vap = m_h2o * l_vap;
    double h_min = cp * 200.0, h_mlo = cp * t_melt, h_mhi = h_mlo + q_fus;
    double h_blo = h_mhi + cp * (t_boil - t_melt), h_bhi = h_blo + q_vap;
    double H = sw_c99_clamp(H_in, h_min, h_bhi + cp * (4500.0 - t_boil));
    double T = 293.15, am = 0.0, av = 0.0;
    if (H <= h_mlo) T = H / cp;
    else if (H <= h_mhi) { T = t_melt; am = (q_fus > 1.0e-9) ? sw_c99_clamp((H - h_mlo) / q_fus, 0.0, 1.0) : 1.0; }
    else if (H <= h_blo) { T = t_melt + (H - h_mhi) / cp; am = 1.0; }
    else if (H <= h_bhi) { T = t_boil; am = 1.0; av = (q_vap > 1.0e-9) ? sw_c99_clamp((H - h_blo) / q_vap, 0.0, 1.0) : 1.0; }
    else { T = t_boil + (H - h_bhi) / cp; am = 1.0; av = 1.0; }
    *out_T = sw_c99_clamp(T, 200.0, 4500.0); *out_am = am; *out_av = av; *out_H = H;
}

static inline void sw_c99_bspline_w(double f, double w[3]) {
    double a = 1.5 - f, b = f - 1.0, c = f - 0.5;
    w[0] = fmax(0.0, 0.5 * a * a); w[1] = fmax(0.0, 0.75 - b * b); w[2] = fmax(0.0, 0.5 * c * c);
}

static inline double sw_c99_eval_intra_rxn(double M_Na, double M_H2O, double T_rxn, double A_eff, double Ea_R, double dt) {
    if (!(M_Na > 1.0e-9) || !(M_H2O > 1.0e-9)) return 0.0;
    double k_arr = sw_c99_arrhenius_rate(T_rxn, A_eff, Ea_R);
    double geom = (2.0 * fmin(M_Na, M_H2O)) / fmax(M_Na + M_H2O, 1.0e-9);
    double xi_na = M_Na / (2.0 * SW_C99_M_NA), xi_w = M_H2O / (2.0 * SW_C99_M_H2O);
    double xi_max = fmin(xi_na, xi_w);
    double xi_cand = sw_c99_clamp(xi_max * k_arr * geom * dt, 0.0, 0.5 * xi_max);
    double f_na_c = (2.0 * SW_C99_M_NA * xi_cand) / M_Na;
    double f_w_c = (2.0 * SW_C99_M_H2O * xi_cand) / M_H2O;
    if (!(f_na_c >= 1.0e-5) || !(f_w_c >= 1.0e-5)) return 0.0;
    return xi_cand;
}
static inline double sw_c99_eval_face_rxn(
    double M_Na_rem_src, double M_H2O_rem_dst, double T_src, double T_dst,
    double M_Na_tot_src, double M_H2O_tot_dst, double A_eff, double Ea_R, double dt
) {
    if (!(M_Na_rem_src > 1.0e-9) || !(M_H2O_rem_dst > 1.0e-9)) return 0.0;
    double T_face = sw_c99_clamp(0.5 * (T_src + T_dst), 200.0, 4500.0);
    double xi_na = M_Na_rem_src / (2.0 * SW_C99_M_NA), xi_w = M_H2O_rem_dst / (2.0 * SW_C99_M_H2O);
    double xi_rem = fmin(xi_na, xi_w), xi_cap = (0.5 / 6.0) * xi_rem;
    double k_arr = sw_c99_arrhenius_rate(T_face, A_eff, Ea_R);
    double geom = (2.0 * fmin(M_Na_rem_src, M_H2O_rem_dst)) / fmax(M_Na_rem_src + M_H2O_rem_dst, 1.0e-9);
    double xi_cand = sw_c99_clamp(xi_rem * k_arr * geom * dt, 0.0, xi_cap);
    if (!((2.0 * SW_C99_M_NA * xi_cand) >= 1.0e-5 * M_Na_tot_src) ||
        !((2.0 * SW_C99_M_H2O * xi_cand) >= 1.0e-5 * M_H2O_tot_dst)) return 0.0;
    return xi_cand;
}

static inline int sw_c99_step_substeps(const SwParamsC99* sw, float* p_soa, uint32_t substeps) {
    if (!sw || !p_soa || sw->u0[2] < 4u || sw->u0[2] > 32u) return -1;
    const uint32_t cap = sw->u0[0], gn = sw->u0[2], n_grid = gn * gn * gn, flags = sw->u0[3];
    const double dt = (double)sw->u1[0], dx = (double)sw->u1[1], inv_dx = (double)sw->u1[2], g_y = (double)sw->u1[3];
    const double cfl_v2 = (dx / fmax(dt, 1.0e-5)) * (dx / fmax(dt, 1.0e-5));
    const double t_ign_h2 = sw_c99_t_ign_h2(sw->u7[1]);
    double* cell_sp = (double*)calloc((size_t)n_grid * 7u, sizeof(double));
    double* cell_rx = (double*)calloc((size_t)n_grid * 4u, sizeof(double));
    double* cell_st = (double*)calloc((size_t)n_grid * 4u, sizeof(double));
    double* grid_a  = (double*)calloc((size_t)n_grid * 8u, sizeof(double));
    double* grid_b  = (double*)calloc((size_t)n_grid * 8u, sizeof(double));
    if (!cell_sp || !cell_rx || !cell_st || !grid_a || !grid_b) { free(cell_sp); free(cell_rx); free(cell_st); free(grid_a); free(grid_b); return -1; }
    for (uint32_t step = 0u; step < substeps; ++step) {
        memset(cell_sp, 0, sizeof(double) * (size_t)n_grid * 7u);
        memset(cell_rx, 0, sizeof(double) * (size_t)n_grid * 4u);
        memset(cell_st, 0, sizeof(double) * (size_t)n_grid * 4u);
        memset(grid_a,  0, sizeof(double) * (size_t)n_grid * 8u);
        /* Pass A: Cell species & thermal reduction in exact ascending pidx order */
        for (uint32_t pi = 0u; pi < cap; ++pi) {
            const float* pm = p_soa + 4u * pi;
            if (pm[3] <= 0.0f) continue;
            double gx = sw_c99_clamp((double)pm[0] * inv_dx, 1.1, (double)gn - 2.1);
            double gy = sw_c99_clamp((double)pm[1] * inv_dx, 1.1, (double)gn - 2.1);
            double gz = sw_c99_clamp((double)pm[2] * inv_dx, 1.1, (double)gn - 2.1);
            uint32_t bx = (uint32_t)sw_c99_clampi((int)floor(gx - 0.5), 0, (int)gn - 3);
            uint32_t by = (uint32_t)sw_c99_clampi((int)floor(gy - 0.5), 0, (int)gn - 3);
            uint32_t bz = (uint32_t)sw_c99_clampi((int)floor(gz - 0.5), 0, (int)gn - 3);
            uint32_t cid = (bz * gn + by) * gn + bx;
            const float* sp = p_soa + 4u * (2u * cap + pi);
            double T_p = (double)p_soa[4u * (cap + pi) + 3u];
            double cp_p = sw_c99_species_cp(sp[0], sp[1], sp[2], sp[3]);
            double* cs = cell_sp + (size_t)cid * 7u;
            cs[0] += sp[0]; cs[1] += sp[1]; cs[2] += sp[2]; cs[3] += sp[3]; cs[4] += cp_p; cs[5] += cp_p * T_p;
            if (T_p > cs[6]) cs[6] = T_p;
        }
        for (uint32_t cid = 0u; cid < n_grid; ++cid) {
            const double* cs = cell_sp + (size_t)cid * 7u;
            double M_Na = cs[0], M_H2O = cs[1], M_NaOH = cs[2], M_H2 = cs[3], C_c = cs[4], E_c = cs[5];
            double M_tot = M_Na + M_H2O + M_NaOH + M_H2;
            if (M_tot <= 0.0) continue;
            double T_c = (C_c > 1.0e-6) ? sw_c99_clamp(E_c / C_c, 200.0, 4500.0) : (double)sw->u6[0];
            double T_rxn = sw_c99_clamp(0.5 * (T_c + fmax(T_c, cs[6])), 200.0, 4500.0);
            double f_Na = 0.0, f_H2O = 0.0, q_fl = 0.0, xi = 0.0;
            if ((flags & 4u) != 0u && M_Na > 1.0e-9 && M_H2O > 1.0e-9) {
                double k_arr = sw_c99_arrhenius_rate(T_rxn, (double)sw->u6[2] * (double)sw->u2[3], (double)sw->u3[0]);
                double geom = (2.0 * fmin(M_Na, M_H2O)) / fmax(M_Na + M_H2O, 1.0e-9);
                double xi_na = M_Na / (2.0 * SW_C99_M_NA), xi_w = M_H2O / (2.0 * SW_C99_M_H2O);
                double xi_max = fmin(xi_na, xi_w);
                double xi_c = sw_c99_clamp(xi_max * k_arr * geom * dt, 0.0, 0.5 * xi_max);
                double fn_c = fmin(0.5, (2.0 * SW_C99_M_NA * xi_c) / M_Na);
                double fw_c = fmin(0.5, (2.0 * SW_C99_M_H2O * xi_c) / M_H2O);
                if (fn_c >= 1.0e-5 && fw_c >= 1.0e-5) {
                    if (xi_na <= xi_w) {
                        f_Na = fn_c; xi = (f_Na * M_Na) / (2.0 * SW_C99_M_NA);
                        f_H2O = fmin(0.5, (2.0 * SW_C99_M_H2O * xi) / M_H2O);
                    } else {
                        f_H2O = fw_c; xi = (f_H2O * M_H2O) / (2.0 * SW_C99_M_H2O);
                        f_Na = fmin(0.5, (2.0 * SW_C99_M_NA * xi) / M_Na);
                    }
                }
            }
            if ((flags & 1u) != 0u && T_rxn > t_ign_h2 && M_H2 > 1.0e-9 && (M_Na + M_H2O) < 0.35 * M_tot) {
                q_fl = sw_c99_h2_flare_rate(T_rxn, t_ign_h2, 1.0) * 2.5e6 * dt;
            }
            double* cr = cell_rx + (size_t)cid * 4u;
            cr[0] = f_Na; cr[1] = f_H2O; cr[2] = q_fl; cr[3] = xi;
            double* cst = cell_st + (size_t)cid * 4u;
            cst[0] = M_Na; cst[1] = M_H2O; cst[2] = T_rxn; cst[3] = q_fl;
        }
        /* Pass B: P2G momentum, stress, thermal & gas fractions */
        for (uint32_t pi = 0u; pi < cap; ++pi) {
            const float* pm = p_soa + 4u * pi; double mass = (double)pm[3]; if (mass <= 0.0) continue;
            const float* vt = p_soa + 4u * (cap + pi); const float* sp = p_soa + 4u * (2u * cap + pi);
            const float* ph = p_soa + 4u * (3u * cap + pi);
            const float* f0 = p_soa + 4u * (4u * cap + pi); const float* f1 = p_soa + 4u * (5u * cap + pi); const float* f2 = p_soa + 4u * (6u * cap + pi);
            const float* c0 = p_soa + 4u * (7u * cap + pi); const float* c1 = p_soa + 4u * (8u * cap + pi); const float* c2 = p_soa + 4u * (9u * cap + pi);
            double gx = sw_c99_clamp((double)pm[0] * inv_dx, 1.1, (double)gn - 2.1);
            double gy = sw_c99_clamp((double)pm[1] * inv_dx, 1.1, (double)gn - 2.1);
            double gz = sw_c99_clamp((double)pm[2] * inv_dx, 1.1, (double)gn - 2.1);
            int bx = sw_c99_clampi((int)floor(gx - 0.5), 0, (int)gn - 3);
            int by = sw_c99_clampi((int)floor(gy - 0.5), 0, (int)gn - 3);
            int bz = sw_c99_clampi((int)floor(gz - 0.5), 0, (int)gn - 3);
            uint32_t cid = ((uint32_t)bz * gn + (uint32_t)by) * gn + (uint32_t)bx;
            const double* rx = cell_rx + (size_t)cid * 4u;
            double vol0 = fmax(1.0e-7, (double)f2[3]);
            double det_f = (double)f0[0]*((double)f1[1]*f2[2] - (double)f1[2]*f2[1]) -
                           (double)f0[1]*((double)f1[0]*f2[2] - (double)f1[2]*f2[0]) +
                           (double)f0[2]*((double)f1[0]*f2[1] - (double)f1[1]*f2[0]);
            double J = (det_f > 0.05) ? sw_c99_clamp(det_f, 0.45, 2.2) : 0.5;
            double inv_m = 1.0 / mass, am = sw_c99_clamp(ph[0], 0.0, 1.0), av = sw_c99_clamp(ph[1], 0.0, 1.0);
            double y_na_s = ((double)sp[0] * inv_m) * (1.0 - am), y_na_l = ((double)sp[0] * inv_m) * am;
            double y_liq = ((double)sp[1] * (1.0 - av) + (double)sp[2]) * inv_m;
            double p_na = sw_c99_sodium_iso_pressure(J, (double)sw->u3[2]);
            double p_w = fmax(0.0, sw_c99_water_tait_pressure(J, (double)sw->u4[0]));
            double dm_inst = (double)sp[0] * rx[0] + (double)sp[1] * rx[1];
            double m_h2_eff = (double)sp[3] + dm_inst * SW_C99_R_H2, m_st_eff = (double)sp[1] * av;
            double cp_p = sw_c99_species_cp(sp[0], sp[1], sp[2], sp[3]);
            double T_eff = sw_c99_clamp((double)vt[3] + (dm_inst / SW_C99_M_RXN) * (double)sw->u3[1] / cp_p, 200.0, 4500.0);
            double v_cur = fmax(vol0 * J, 1.0e-7);
            double p_gas_raw = sw_c99_gas_ideal_pressure(m_h2_eff / v_cur, (double)sw->u4[1], T_eff) +
                               sw_c99_gas_ideal_pressure(m_st_eff / v_cur, (double)sw->u4[2], T_eff);
            double p_gas = fmin(fmax(0.0, p_gas_raw), fmin(3.5e5, 0.04 * (mass / vol0) * cfl_v2));
            double p_iso = y_na_s * p_na + y_na_l * fmin(p_na, 0.0) - y_liq * p_w - p_gas;
            double b00 = (double)f0[0]*f0[0] + (double)f1[0]*f1[0] + (double)f2[0]*f2[0];
            double b11 = (double)f0[1]*f0[1] + (double)f1[1]*f1[1] + (double)f2[1]*f2[1];
            double b22 = (double)f0[2]*f0[2] + (double)f1[2]*f1[2] + (double)f2[2]*f2[2];
            double b01 = (double)f0[0]*f0[1] + (double)f1[0]*f1[1] + (double)f2[0]*f2[1];
            double b02 = (double)f0[0]*f0[2] + (double)f1[0]*f1[2] + (double)f2[0]*f2[2];
            double b12 = (double)f0[1]*f0[2] + (double)f1[1]*f1[2] + (double)f2[1]*f2[2];
            double gj = (y_na_s * (double)sw->u3[3]) * pow(J, -2.0 / 3.0);
            double p_minus = p_iso - (b00 + b11 + b22) * gj / 3.0;
            double mu_v = (1.0 - y_na_s) * fmin((double)sw->u4[0] * dt * 0.15, 250.0);
            double t01 = gj * b01 + mu_v * ((double)c0[1] + c1[0]);
            double t02 = gj * b02 + mu_v * ((double)c0[2] + c2[0]);
            double t12 = gj * b12 + mu_v * ((double)c1[2] + c2[1]);
            double s_dx = -4.0 * dt * inv_dx;
            double A0[3] = { mass*dx*c0[0] + (p_minus + gj*b00 + mu_v*2.0*c0[0])*vol0*s_dx, mass*dx*c0[1] + t01*vol0*s_dx, mass*dx*c0[2] + t02*vol0*s_dx };
            double A1[3] = { mass*dx*c1[0] + t01*vol0*s_dx, mass*dx*c1[1] + (p_minus + gj*b11 + mu_v*2.0*c1[1])*vol0*s_dx, mass*dx*c1[2] + t12*vol0*s_dx };
            double A2[3] = { mass*dx*c2[0] + t02*vol0*s_dx, mass*dx*c2[1] + t12*vol0*s_dx, mass*dx*c2[2] + (p_minus + gj*b22 + mu_v*2.0*c2[2])*vol0*s_dx };
            double fx = gx - bx, fy = gy - by, fz = gz - bz, wx[3], wy[3], wz[3];
            sw_c99_bspline_w(fx, wx); sw_c99_bspline_w(fy, wy); sw_c99_bspline_w(fz, wz);
            for (int c = 0; c < 3; ++c) for (int b = 0; b < 3; ++b) for (int a = 0; a < 3; ++a) {
                double w = wx[a] * wy[b] * wz[c]; if (w <= 0.0) continue;
                uint32_t ni = (((uint32_t)(bz + c) * gn) + (uint32_t)(by + b)) * gn + (uint32_t)(bx + a);
                double* g = grid_a + (size_t)ni * 8u;
                double dx0 = (double)a - fx, dy0 = (double)b - fy, dz0 = (double)c - fz;
                g[0] += w * (mass*vt[0] + A0[0]*dx0 + A1[0]*dy0 + A2[0]*dz0);
                g[1] += w * (mass*vt[1] + A0[1]*dx0 + A1[1]*dy0 + A2[1]*dz0);
                g[2] += w * (mass*vt[2] + A0[2]*dx0 + A1[2]*dy0 + A2[2]*dz0);
                g[3] += w * (cp_p * (double)vt[3]);
                g[4] += w * mass; g[5] += w * cp_p; g[6] += w * m_h2_eff; g[7] += w * m_st_eff;
            }
        }
        /* Normalize grid_a -> velocity, T, h2_frac, st_frac */
        for (uint32_t ni = 0u; ni < n_grid; ++ni) {
            double* g = grid_a + (size_t)ni * 8u; double m = g[4];
            if (m > 1.0e-12) {
                g[0] /= m; g[1] /= m; g[2] /= m;
                g[3] = (g[5] > 1.0e-6) ? sw_c99_clamp(g[3] / g[5], 200.0, 4500.0) : (double)sw->u6[0];
                g[6] = sw_c99_clamp(g[6] / m, 0.0, 1.0); g[7] = sw_c99_clamp(g[7] / m, 0.0, 1.0);
            } else { g[0] = 0.0; g[1] = 0.0; g[2] = 0.0; g[3] = (double)sw->u6[0]; g[4] = 0.0; g[5] = 0.0; g[6] = 0.0; g[7] = 0.0; }
        }
        /* Grid update: gravity + buoyancy + exact symmetric 6-nbr thermal conduction + BCs */
        for (uint32_t iz = 0u; iz < gn; ++iz) for (uint32_t iy = 0u; iy < gn; ++iy) for (uint32_t ix = 0u; ix < gn; ++ix) {
            uint32_t ni = (iz * gn + iy) * gn + ix;
            const double* ga = grid_a + (size_t)ni * 8u; double* gb = grid_b + (size_t)ni * 8u;
            double m = ga[4], C_i = ga[5];
            if (!(m > 1.0e-12)) { gb[0]=0; gb[1]=0; gb[2]=0; gb[3]=sw->u6[0]; gb[4]=0; gb[5]=0; gb[6]=0; gb[7]=0; continue; }
            double vx = ga[0], vy = ga[1], vz = ga[2], T_i = ga[3], dT_i = 0.0;
            double phi_h2 = (ga[6] * 150.0) / (1.0 + ga[6] * 150.0), phi_st = (ga[7] * 15.0) / (1.0 + ga[7] * 15.0);
            vy += (g_y + 24.5 * fmin(1.0, phi_h2 + 0.65 * phi_st)) * dt;
            if (sw->u6[3] > 0.0f) { double dp = exp(-(double)sw->u6[3] * dt); vx *= dp; vy *= dp; vz *= dp; }
            if ((flags & 2u) != 0u && C_i > 1.0e-6) {
                double Gi = sw_c99_node_conductance(m, C_i, dx, (double)sw->u4[3]), dE = 0.0;
                uint32_t nbrs[6]; int nn = 0;
                if (ix > 0u) nbrs[nn++] = ni - 1u;
                if (ix + 1u < gn) nbrs[nn++] = ni + 1u;
                if (iy > 0u) nbrs[nn++] = ni - gn;
                if (iy + 1u < gn) nbrs[nn++] = ni + gn;
                if (iz > 0u) nbrs[nn++] = ni - gn*gn;
                if (iz + 1u < gn) nbrs[nn++] = ni + gn*gn;
                for (int k = 0; k < nn; ++k) {
                    const double* gj_n = grid_a + (size_t)nbrs[k] * 8u;
                    if (gj_n[4] > 1.0e-12 && gj_n[5] > 1.0e-6) {
                        double Gj = sw_c99_node_conductance(gj_n[4], gj_n[5], dx, (double)sw->u4[3]);
                        double Gij = (2.0 * Gi * Gj) / fmax(Gi + Gj, 1.0e-12);
                        double Gdt = fmin(Gij * dt, 0.10 * fmin(C_i, gj_n[5]));
                        dE += Gdt * (gj_n[3] - T_i);
                    }
                }
                double dT_raw = dE / C_i;
                double T_new = sw_c99_clamp(T_i + dT_raw, 200.0, 4500.0);
                dT_i = (T_new > 200.0 && T_new < 4500.0) ? dT_raw : (T_new - T_i);
                T_i = T_new;
            }
            if (iy <= 2u && vy < 0.0) { vy = 0.0; vx *= 0.96; vz *= 0.96; }
            if (iy >= gn - 3u && vy > 0.0) vy = 0.0;
            if (ix <= 2u && vx < 0.0) vx = 0.0;
            if (ix >= gn - 3u && vx > 0.0) vx = 0.0;
            if (iz <= 2u && vz < 0.0) vz = 0.0;
            if (iz >= gn - 3u && vz > 0.0) vz = 0.0;
            double v_cap = fmin(40.0, 0.45 * dx / fmax(dt, 1.0e-5)), spd = sqrt(vx*vx + vy*vy + vz*vz);
            if (spd > v_cap) { double sc = v_cap / spd; vx *= sc; vy *= sc; vz *= sc; }
            gb[0] = vx; gb[1] = vy; gb[2] = vz; gb[3] = T_i; gb[4] = m; gb[5] = C_i; gb[6] = dT_i; gb[7] = ga[7];
        }
        /* Strictly symmetric intra-cell + 6-neighbor contact-face reaction over active cells [0, gn-3]^3 */
        {
            const double A_eff = (double)sw->u6[2] * (double)sw->u2[3], Ea_R = (double)sw->u3[0];
            const uint32_t gn_lim = gn - 2u;
            for (uint32_t bz = 0u; bz < gn_lim; ++bz) for (uint32_t by = 0u; by < gn_lim; ++by) for (uint32_t bx = 0u; bx < gn_lim; ++bx) {
                uint32_t cid = (bz * gn + by) * gn + bx;
                const double* cst = cell_st + (size_t)cid * 4u;
                double M_Na_c = cst[0], M_H2O_c = cst[1], T_c = cst[2], q_fl = cst[3];
                double f_Na = 0.0, f_H2O = 0.0;
                if ((flags & 4u) != 0u && (M_Na_c > 1.0e-9 || M_H2O_c > 1.0e-9)) {
                    double xi_self_c = sw_c99_eval_intra_rxn(M_Na_c, M_H2O_c, T_c, A_eff, Ea_R, dt);
                    double dM_Na_tot = 2.0 * SW_C99_M_NA * xi_self_c;
                    double dM_H2O_tot = 2.0 * SW_C99_M_H2O * xi_self_c;
                    double M_Na_rem_c = fmax(0.0, M_Na_c - dM_Na_tot);
                    double M_H2O_rem_c = fmax(0.0, M_H2O_c - dM_H2O_tot);
                    uint32_t nbrs[6]; int nn = 0;
                    if (bx > 0u)          nbrs[nn++] = cid - 1u;
                    if (bx + 1u < gn_lim) nbrs[nn++] = cid + 1u;
                    if (by > 0u)          nbrs[nn++] = cid - gn;
                    if (by + 1u < gn_lim) nbrs[nn++] = cid + gn;
                    if (bz > 0u)          nbrs[nn++] = cid - gn * gn;
                    if (bz + 1u < gn_lim) nbrs[nn++] = cid + gn * gn;
                    for (int nb_i = 0; nb_i < nn; ++nb_i) {
                        const double* nst = cell_st + (size_t)nbrs[nb_i] * 4u;
                        double M_Na_n = nst[0], M_H2O_n = nst[1];
                        if (!(M_Na_rem_c > 1.0e-9 && M_H2O_n > 1.0e-9) && !(M_H2O_rem_c > 1.0e-9 && M_Na_n > 1.0e-9)) continue;
                        double T_n = nst[2];
                        double xi_self_n = sw_c99_eval_intra_rxn(M_Na_n, M_H2O_n, T_n, A_eff, Ea_R, dt);
                        double M_Na_rem_n = fmax(0.0, M_Na_n - 2.0 * SW_C99_M_NA * xi_self_n);
                        double M_H2O_rem_n = fmax(0.0, M_H2O_n - 2.0 * SW_C99_M_H2O * xi_self_n);
                        if (M_Na_rem_c > 1.0e-9 && M_H2O_rem_n > 1.0e-9) {
                            dM_Na_tot += 2.0 * SW_C99_M_NA * sw_c99_eval_face_rxn(M_Na_rem_c, M_H2O_rem_n, T_c, T_n, M_Na_c, M_H2O_n, A_eff, Ea_R, dt);
                        }
                        if (M_H2O_rem_c > 1.0e-9 && M_Na_rem_n > 1.0e-9) {
                            dM_H2O_tot += 2.0 * SW_C99_M_H2O * sw_c99_eval_face_rxn(M_Na_rem_n, M_H2O_rem_c, T_n, T_c, M_Na_n, M_H2O_c, A_eff, Ea_R, dt);
                        }
                    }
                    if (M_Na_c > 1.0e-9 && dM_Na_tot > 0.0) f_Na = fmin(0.75, dM_Na_tot / M_Na_c);
                    if (M_H2O_c > 1.0e-9 && dM_H2O_tot > 0.0) f_H2O = fmin(0.75, dM_H2O_tot / M_H2O_c);
                }
                double* cr = cell_rx + (size_t)cid * 4u;
                cr[0] = f_Na; cr[1] = f_H2O; cr[2] = q_fl; cr[3] = (f_Na * M_Na_c + f_H2O * M_H2O_c) / SW_C99_M_RXN;
            }
        }
        /* G2P + exact conservative stoichiometric update + enthalpy/phase inversion + F/J2 */
        for (uint32_t pi = 0u; pi < cap; ++pi) {
            float* pm = p_soa + 4u * pi; double m_tot = (double)pm[3]; if (m_tot <= 0.0) continue;
            double gx = sw_c99_clamp((double)pm[0] * inv_dx, 1.1, (double)gn - 2.1);
            double gy = sw_c99_clamp((double)pm[1] * inv_dx, 1.1, (double)gn - 2.1);
            double gz = sw_c99_clamp((double)pm[2] * inv_dx, 1.1, (double)gn - 2.1);
            int bx = sw_c99_clampi((int)floor(gx - 0.5), 0, (int)gn - 3);
            int by = sw_c99_clampi((int)floor(gy - 0.5), 0, (int)gn - 3);
            int bz = sw_c99_clampi((int)floor(gz - 0.5), 0, (int)gn - 3);
            uint32_t cid = ((uint32_t)bz * gn + (uint32_t)by) * gn + (uint32_t)bx;
            double fx = gx - bx, fy = gy - by, fz = gz - bz, wx[3], wy[3], wz[3];
            sw_c99_bspline_w(fx, wx); sw_c99_bspline_w(fy, wy); sw_c99_bspline_w(fz, wz);
            double vn[3] = {0,0,0}, c0[3] = {0,0,0}, c1[3] = {0,0,0}, c2[3] = {0,0,0}, dt_grid = 0.0;
            for (int c = 0; c < 3; ++c) for (int b = 0; b < 3; ++b) for (int a = 0; a < 3; ++a) {
                double w = wx[a] * wy[b] * wz[c];
                uint32_t ni = (((uint32_t)(bz + c) * gn) + (uint32_t)(by + b)) * gn + (uint32_t)(bx + a);
                const double* gb = grid_b + (size_t)ni * 8u;
                double d0 = ((double)a - fx) * 4.0 * inv_dx, d1 = ((double)b - fy) * 4.0 * inv_dx, d2 = ((double)c - fz) * 4.0 * inv_dx;
                for (int k = 0; k < 3; ++k) { vn[k] += w * gb[k]; c0[k] += w * gb[k] * d0; c1[k] += w * gb[k] * d1; c2[k] += w * gb[k] * d2; }
                if (gb[5] > 1.0e-6) dt_grid += w * gb[6];
            }
            float* vt = p_soa + 4u * (cap + pi); float* sp = p_soa + 4u * (2u * cap + pi);
            float* ph = p_soa + 4u * (3u * cap + pi); float* mt = p_soa + 4u * (11u * cap + pi);
            double m_na = sp[0], m_w = sp[1], m_naoh = sp[2], m_h2 = sp[3];
            double cp_old = sw_c99_species_cp(m_na, m_w, m_naoh, m_h2);
            double T_old = vt[3], am_old = sw_c99_clamp(ph[0], 0.0, 1.0), av_old = sw_c99_clamp(ph[1], 0.0, 1.0);
            double q_rxn_J = 0.0, q_fl_J = 0.0, q_rxn_W = 0.0;
            int reacted = 0;
            const double* rx = cell_rx + (size_t)cid * 4u;
            if (rx[0] > 0.0 || rx[1] > 0.0) {
                reacted = 1;
                double d_na = m_na * rx[0], d_w = m_w * rx[1];
                m_na = fmax(0.0, m_na - d_na); m_w = fmax(0.0, m_w - d_w);
                double d_tot = d_na + d_w, d_h2 = d_tot * SW_C99_R_H2, d_naoh = d_tot - d_h2;
                m_naoh += d_naoh; m_h2 += d_h2;
                double dxi_p = d_tot / SW_C99_M_RXN;
                q_rxn_J = dxi_p * (double)sw->u3[1]; q_rxn_W = q_rxn_J / fmax(dt, 1.0e-6);
                mt[1] = (float)((double)mt[1] + dxi_p);
            }
            if (rx[2] > 0.0 && m_h2 > 0.0) {
                double fl_rem = fmax(0.0, m_h2 * SW_C99_H2_LHV - (double)mt[3]);
                if (fl_rem > 0.0) {
                    q_fl_J = fmin(m_h2 * rx[2], fl_rem);
                    mt[3] = (float)((double)mt[3] + q_fl_J);
                    q_rxn_W += q_fl_J / fmax(dt, 1.0e-6);
                }
            }
            double cp_n = sw_c99_species_cp(m_na, m_w, m_naoh, m_h2);
            double H_cur = (!reacted && ph[2] > 0.0f) ? (double)ph[2]
                : (cp_n * T_old + am_old * m_na * (double)sw->u5[1] + av_old * m_w * (double)sw->u5[3]);
            if ((flags & 2u) != 0u) H_cur += cp_old * dt_grid;
            H_cur += q_rxn_J + q_fl_J;
            double T_n = 293.15, am_n = 0.0, av_n = 0.0, H_n = 0.0;
            sw_c99_invert_enthalpy(H_cur, m_na, m_w, m_naoh, m_h2, sw->u5[0], sw->u5[1], sw->u5[2], sw->u5[3], &T_n, &am_n, &av_n, &H_n);
            double lo_p = 2.05 * dx, hi_p = ((double)gn - 2.05) * dx;
            pm[0] = (float)sw_c99_clamp((double)pm[0] + dt * vn[0], lo_p, hi_p);
            pm[1] = (float)sw_c99_clamp((double)pm[1] + dt * vn[1], lo_p, hi_p);
            pm[2] = (float)sw_c99_clamp((double)pm[2] + dt * vn[2], lo_p, hi_p);
            vt[0] = (float)vn[0]; vt[1] = (float)vn[1]; vt[2] = (float)vn[2]; vt[3] = (float)T_n;
            sp[0] = (float)m_na; sp[1] = (float)m_w; sp[2] = (float)m_naoh; sp[3] = (float)m_h2;
            ph[0] = (float)am_n; ph[1] = (float)av_n; ph[2] = (float)H_n; ph[3] = (float)q_rxn_W;
            float* f0p = p_soa + 4u * (4u * cap + pi); float* f1p = p_soa + 4u * (5u * cap + pi); float* f2p = p_soa + 4u * (6u * cap + pi);
            double pl_str = (double)f1p[3];
            double y_na_s = (m_na / m_tot) * (1.0 - am_n);
            double nf0[3], nf1[3], nf2[3], J_n = 1.0;
            if (y_na_s > 0.25) {
                double fo0[3] = { f0p[0], f0p[1], f0p[2] }, fo1[3] = { f1p[0], f1p[1], f1p[2] }, fo2[3] = { f2p[0], f2p[1], f2p[2] };
                double m00 = 1.0 + dt * c0[0], m01 = dt * c1[0], m02 = dt * c2[0];
                double m10 = dt * c0[1], m11 = 1.0 + dt * c1[1], m12 = dt * c2[1];
                double m20 = dt * c0[2], m21 = dt * c1[2], m22 = 1.0 + dt * c2[2];
                nf0[0] = m00*fo0[0] + m01*fo0[1] + m02*fo0[2]; nf0[1] = m10*fo0[0] + m11*fo0[1] + m12*fo0[2]; nf0[2] = m20*fo0[0] + m21*fo0[1] + m22*fo0[2];
                nf1[0] = m00*fo1[0] + m01*fo1[1] + m02*fo1[2]; nf1[1] = m10*fo1[0] + m11*fo1[1] + m12*fo1[2]; nf1[2] = m20*fo1[0] + m21*fo1[1] + m22*fo1[2];
                nf2[0] = m00*fo2[0] + m01*fo2[1] + m02*fo2[2]; nf2[1] = m10*fo2[0] + m11*fo2[1] + m12*fo2[2]; nf2[2] = m20*fo2[0] + m21*fo2[1] + m22*fo2[2];
                double d_f = nf0[0]*(nf1[1]*nf2[2] - nf1[2]*nf2[1]) - nf0[1]*(nf1[0]*nf2[2] - nf1[2]*nf2[0]) + nf0[2]*(nf1[0]*nf2[1] - nf1[1]*nf2[0]);
                J_n = (d_f > 0.05) ? sw_c99_clamp(d_f, 0.45, 2.2) : 0.5;
                if (d_f > 0.05) {
                    double sc = pow(J_n / d_f, 1.0 / 3.0);
                    for (int k = 0; k < 3; ++k) { nf0[k] *= sc; nf1[k] *= sc; nf2[k] *= sc; }
                } else {
                    double sc = pow(J_n, 1.0 / 3.0);
                    nf0[0] = sc; nf0[1] = 0.0; nf0[2] = 0.0;
                    nf1[0] = 0.0; nf1[1] = sc; nf1[2] = 0.0;
                    nf2[0] = 0.0; nf2[1] = 0.0; nf2[2] = sc;
                }
                double b00 = nf0[0]*nf0[0] + nf1[0]*nf1[0] + nf2[0]*nf2[0];
                double b11 = nf0[1]*nf0[1] + nf1[1]*nf1[1] + nf2[1]*nf2[1];
                double b22 = nf0[2]*nf0[2] + nf1[2]*nf1[2] + nf2[2]*nf2[2];
                double b01 = nf0[0]*nf0[1] + nf1[0]*nf1[1] + nf2[0]*nf2[1];
                double b02 = nf0[0]*nf0[2] + nf1[0]*nf1[2] + nf2[0]*nf2[2];
                double b12 = nf0[1]*nf0[2] + nf1[1]*nf1[2] + nf2[1]*nf2[2];
                double tr3 = (b00 + b11 + b22) / 3.0;
                double d00 = b00 - tr3, d11 = b11 - tr3, d22 = b22 - tr3;
                double dev_n2 = d00*d00 + d11*d11 + d22*d22 + 2.0*(b01*b01 + b02*b02 + b12*b12);
                double tau_eq = (double)sw->u3[3] * pow(J_n, -2.0 / 3.0) * sqrt(fmax(0.0, 1.5 * dev_n2));
                if (tau_eq > (double)sw->u6[1]) {
                    double beta = sw_c99_clamp((double)sw->u6[1] / tau_eq, 0.25, 1.0);
                    double j13 = pow(J_n, 1.0 / 3.0), omb = (1.0 - beta) * j13;
                    nf0[0] = beta*nf0[0] + omb; nf0[1] = beta*nf0[1];       nf0[2] = beta*nf0[2];
                    nf1[0] = beta*nf1[0];       nf1[1] = beta*nf1[1] + omb; nf1[2] = beta*nf1[2];
                    nf2[0] = beta*nf2[0];       nf2[1] = beta*nf2[1];       nf2[2] = beta*nf2[2] + omb;
                    double d_p = nf0[0]*(nf1[1]*nf2[2] - nf1[2]*nf2[1]) - nf0[1]*(nf1[0]*nf2[2] - nf1[2]*nf2[0]) + nf0[2]*(nf1[0]*nf2[1] - nf1[1]*nf2[0]);
                    if (d_p > 0.05) {
                        double sc = pow(J_n / d_p, 1.0 / 3.0);
                        for (int k = 0; k < 3; ++k) { nf0[k] *= sc; nf1[k] *= sc; nf2[k] *= sc; }
                    }
                    pl_str += (1.0 - beta) * 0.5;
                }
            } else {
                J_n = sw_c99_clamp(sw_c99_clamp((double)f0p[3], 0.5, 2.0) * (1.0 + dt * (c0[0] + c1[1] + c2[2])), 0.5, 2.0);
                double sj = pow(J_n, 1.0 / 3.0);
                nf0[0] = sj; nf0[1] = 0.0; nf0[2] = 0.0;
                nf1[0] = 0.0; nf1[1] = sj; nf1[2] = 0.0;
                nf2[0] = 0.0; nf2[1] = 0.0; nf2[2] = sj;
            }
            float pflag = 0.0f;
            if (m_h2 > 0.002 * m_tot || av_n > 0.25) pflag = 4.0f;
            else if (m_naoh > 0.25 * m_tot) pflag = 3.0f;
            else if (mt[0] > 0.5f) pflag = (am_n >= 0.5) ? 2.0f : 1.0f;
            mt[2] = pflag;
            f0p[0]=(float)nf0[0]; f0p[1]=(float)nf0[1]; f0p[2]=(float)nf0[2]; f0p[3]=(float)J_n;
            f1p[0]=(float)nf1[0]; f1p[1]=(float)nf1[1]; f1p[2]=(float)nf1[2]; f1p[3]=(float)pl_str;
            f2p[0]=(float)nf2[0]; f2p[1]=(float)nf2[1]; f2p[2]=(float)nf2[2];
            float* c0p = p_soa + 4u * (7u * cap + pi); float* c1p = p_soa + 4u * (8u * cap + pi); float* c2p = p_soa + 4u * (9u * cap + pi);
            c0p[0]=(float)c0[0]; c0p[1]=(float)c0[1]; c0p[2]=(float)c0[2]; c0p[3]=0.0f;
            c1p[0]=(float)c1[0]; c1p[1]=(float)c1[1]; c1p[2]=(float)c1[2]; c1p[3]=0.0f;
            c2p[0]=(float)c2[0]; c2p[1]=(float)c2[1]; c2p[2]=(float)c2[2]; c2p[3]=0.0f;
        }
    }
    free(cell_sp); free(cell_rx); free(cell_st); free(grid_a); free(grid_b);
    return 0;
}

static inline void sw_c99_telemetry(uint32_t cap, const float* p_soa, SwTelemetryC99* out) {
    memset(out, 0, sizeof(*out));
    uint32_t h_lo = 0x811c9dc5u, h_hi = 0x01000193u;
    for (uint32_t i = 0u; i < cap; ++i) {
        const float* pm = p_soa + 4u * i; const float* vt = p_soa + 4u * (cap + i);
        const float* sp = p_soa + 4u * (2u * cap + i); const float* ph = p_soa + 4u * (3u * cap + i);
        const float* mt = p_soa + 4u * (11u * cap + i);
        if (!isfinite(pm[0]) || !isfinite(pm[1]) || !isfinite(pm[2]) || !isfinite(pm[3]) ||
            !isfinite(vt[0]) || !isfinite(vt[1]) || !isfinite(vt[2]) || !isfinite(vt[3]) ||
            !isfinite(sp[0]) || !isfinite(sp[1]) || !isfinite(sp[2]) || !isfinite(sp[3]) || !isfinite(ph[2])) {
            out->nan_count++; continue;
        }
        if (pm[3] > 0.0f) {
            out->active_p_count++;
            out->m_tot += pm[3]; out->m_na += sp[0]; out->m_h2o += sp[1]; out->m_naoh += sp[2]; out->m_h2 += sp[3];
            out->m_steam += (double)sp[1] * sw_c99_clamp(ph[1], 0.0, 1.0);
            if ((double)vt[3] > out->t_max) out->t_max = vt[3];
            if (sp[3] > 1.0e-7f && (double)pm[1] > out->y_h2_max) out->y_h2_max = pm[1];
            out->xi_tot += mt[1];
            out->e_kin += 0.5 * (double)pm[3] * ((double)vt[0]*vt[0] + (double)vt[1]*vt[1] + (double)vt[2]*vt[2]);
            out->e_therm += ph[2]; out->q_rxn_tot += ph[3];
        }
        uint32_t ux=0, uy=0, uz=0, ut=0, una=0, uh2=0;
        memcpy(&ux, &pm[0], 4); memcpy(&uy, &pm[1], 4); memcpy(&uz, &pm[2], 4);
        memcpy(&ut, &vt[3], 4); memcpy(&una, &sp[0], 4); memcpy(&uh2, &sp[3], 4);
        h_lo = (h_lo ^ (ux ^ (uy * 0x9e3779b1u) ^ uz)) * 0x01000193u;
        h_hi = (h_hi ^ (ut ^ (una * 0x85ebca77u) ^ uh2)) * 0x01000193u;
    }
    /* Exact atomic masses (kg/mol): Na=0.02298977, H=0.00100794, O=0.01599940 */
    const double A_NA = 0.02298977, A_H = 0.00100794, A_O = 0.01599940;
    out->elem_na_kg = out->m_na + out->m_naoh * (A_NA / SW_C99_M_NAOH);
    out->elem_h_kg  = out->m_h2o * (2.0 * A_H / SW_C99_M_H2O) + out->m_naoh * (A_H / SW_C99_M_NAOH) + out->m_h2;
    out->elem_o_kg  = out->m_h2o * (A_O / SW_C99_M_H2O) + out->m_naoh * (A_O / SW_C99_M_NAOH);
    out->hash_lo = h_lo; out->hash_hi = h_hi;
}

#endif /* ULG_CORE_SODIUM_WATER_EMITTED_C99_H */

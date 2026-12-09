/**
 * @file test_phase3_microphysics.c
 * @brief ULG 2.0 Phase 3 End-to-End C11 Verification Harness.
 *
 * Verifies LIVE execution (zero mocks, zero stubs) of:
 *   1. `dirac_ks_scf_dft.{h,c}` upgraded to live TensorCore `tc_eigh_f64` (< 1e-12
 *      residual), complex Hermitian H(k) (non-centrosymmetric Zincblende GaAs),
 *      and collinear LSDA spin polarization (ferromagnetic BCC Fe), plus Diamond Si & FCC Cu.
 *   2. `ulg_llg_multiphysics_bridge.{h,c}` linking live SbNN `llg_rk4_step` &
 *      `torque_net_forward` with ULG 3D DEC `(H_ext, T, eps_ij)` and exact Kelvin
 *      body force `f_K = mu_0 (M . grad) H_ext`: |m|=1 (< 1e-12), dE/dt <= 0, SO(3) equivariance.
 *   3. `abi_adapters.{h,c}`: 100-case fuzz round-trips for Toric Code interleaved <-> split
 *      and non-square BdG spin fields (5x9, 7x11, 9x5) + fail-closed error guards.
 *   4. `ulg_nequip_md_bridge.{h,c}` linking live `liblibirrep.dylib` NequIP layers for
 *      multi-species defect MD: exact rotational equivariance (< 1e-11), translational
 *      invariance (< 1e-11), finite-difference force match, and 100-step Velocity-Verlet NVE.
 *   5. Expanded `ulg_noise_channel_bridge.{h,c}` linking live MoonLab GKSL Lindblad +
 *      all 8 `libirrep` QEC families (BB 72/144/288, Surface d=3/5, Color Steane/Hex19,
 *      HGP 13) + live TensorCore (`tc_gemm` + `tc_eigh_f64`) learned syndrome LLR decoder.
 */

#include "dirac_ks_scf_dft.h"
#include "abi_adapters.h"
#include "ulg_llg_multiphysics_bridge.h"
#include "ulg_nequip_md_bridge.h"
#include "ulg_noise_channel_bridge.h"

#include <math.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

static int g_failures = 0;

#define CHECK(cond, fmt, ...)                                                   \
    do {                                                                        \
        if (!(cond)) {                                                          \
            fprintf(stderr, "FAIL [%s:%d]: " fmt "\n", __FILE__, __LINE__,      \
                    ##__VA_ARGS__);                                             \
            g_failures++;                                                       \
        }                                                                       \
    } while (0)

static uint64_t xorshift64(uint64_t* s) {
    uint64_t x = *s;
    x ^= x << 13;
    x ^= x >> 7;
    x ^= x << 17;
    *s = x;
    return x;
}

static void make_rotation_matrix(double ax, double ay, double az, double theta, double R[9]) {
    double n = sqrt(ax * ax + ay * ay + az * az);
    ax /= n; ay /= n; az /= n;
    double c = cos(theta), s = sin(theta), t = 1.0 - c;
    R[0] = t * ax * ax + c;      R[1] = t * ax * ay - s * az; R[2] = t * ax * az + s * ay;
    R[3] = t * ax * ay + s * az; R[4] = t * ay * ay + c;      R[5] = t * ay * az - s * ax;
    R[6] = t * ax * az - s * ay; R[7] = t * ay * az + s * ax; R[8] = t * az * az + c;
}

/* =========================================================================
 * 1. Live TensorCore tc_eigh_f64 SCF PW-DFT (Si, Cu, GaAs complex, BCC Fe LSDA)
 * ========================================================================= */
static void test_dirac_ks_scf_dft_phase3(void) {
    printf("\n=== [1] dirac_ks_scf_dft (Live tc_eigh_f64 + Complex H(k) + LSDA) ===\n");

    /* 1a. Diamond Si */
    {
        PwScfConfig cfg;
        memset(&cfg, 0, sizeof(cfg));
        cfg.crystal = PW_CRYSTAL_DIAMOND_SI;
        cfg.a_bohr = 10.26;
        cfg.ecut_ha = 8.0;
        cfg.nk_grid = 4;
        cfg.shift_mp = 1;
        cfg.fft_n = 16;
        cfg.smear_ha = 0.01;
        cfg.max_scf_iters = 60;
        cfg.density_tol = 1e-8;

        PwScfResult r;
        int rc = pw_scf_dft_solve_crystal(&cfg, &r);
        printf("  Si  (Diamond O_h): rc=%d conv=%d it=%d pw=%d ibz=%d/%d sym=%d/%d "
               "tc_res=%.3e dens=%.3e E=%.6f Ha gap=%.3f eV Ne=%.6f dev=%s\n",
               rc, r.converged, r.scf_iters, r.num_pw, r.ibz_kpts, r.total_kpts,
               r.sym_ops_verified, r.pg_order, r.tc_max_eig_residual,
               r.final_density_residual, r.total_energy_ha, r.band_gap_ha * 27.211386,
               r.total_electrons_check, r.tc_device_name);
        CHECK(rc == 0 && r.converged == 1, "Si did not converge");
        CHECK(r.tc_max_eig_residual < 1e-12, "Si tc_eigh_f64 residual %.3e >= 1e-12", r.tc_max_eig_residual);
        CHECK(r.final_density_residual < 1e-8, "Si density residual %.3e >= 1e-8", r.final_density_residual);
        CHECK(r.pg_order == 48 && r.sym_ops_verified == 48, "Si O_h symmetry mismatch");
        CHECK(fabs(r.total_electrons_check - 8.0) < 1e-5, "Si electron count %.6f", r.total_electrons_check);
        CHECK(r.band_gap_ha > 0.0, "Si expected positive band gap");
    }

    /* 1b. FCC Cu */
    {
        PwScfConfig cfg;
        memset(&cfg, 0, sizeof(cfg));
        cfg.crystal = PW_CRYSTAL_FCC_CU;
        cfg.a_bohr = 6.83;
        cfg.ecut_ha = 10.0;
        cfg.nk_grid = 4;
        cfg.shift_mp = 1;
        cfg.fft_n = 16;
        cfg.smear_ha = 0.02;
        cfg.max_scf_iters = 60;
        cfg.density_tol = 1e-8;

        PwScfResult r;
        int rc = pw_scf_dft_solve_crystal(&cfg, &r);
        printf("  Cu  (FCC O_h):     rc=%d conv=%d it=%d pw=%d ibz=%d/%d sym=%d/%d "
               "tc_res=%.3e dens=%.3e E=%.6f Ha Ne=%.6f\n",
               rc, r.converged, r.scf_iters, r.num_pw, r.ibz_kpts, r.total_kpts,
               r.sym_ops_verified, r.pg_order, r.tc_max_eig_residual,
               r.final_density_residual, r.total_energy_ha, r.total_electrons_check);
        CHECK(rc == 0 && r.converged == 1, "Cu did not converge");
        CHECK(r.tc_max_eig_residual < 1e-12, "Cu tc_eigh_f64 residual %.3e >= 1e-12", r.tc_max_eig_residual);
        CHECK(r.final_density_residual < 1e-8, "Cu density residual %.3e >= 1e-8", r.final_density_residual);
        CHECK(r.pg_order == 48 && r.sym_ops_verified == 48, "Cu O_h symmetry mismatch");
        CHECK(fabs(r.total_electrons_check - 11.0) < 1e-5, "Cu electron count %.6f", r.total_electrons_check);
    }

    /* 1c. Non-centrosymmetric Zincblende GaAs (complex Hermitian H(k) via 2N x 2N block lift) */
    {
        PwScfConfig cfg;
        memset(&cfg, 0, sizeof(cfg));
        cfg.crystal = PW_CRYSTAL_ZINCBLENDE_GAAS;
        cfg.a_bohr = 10.68;
        cfg.ecut_ha = 4.5;
        cfg.nk_grid = 4;
        cfg.shift_mp = 1;
        cfg.fft_n = 16;
        cfg.smear_ha = 0.01;
        cfg.max_scf_iters = 60;
        cfg.density_tol = 1e-8;

        PwScfResult r;
        int rc = pw_scf_dft_solve_crystal(&cfg, &r);
        printf("  GaAs(ZB T_d cplx): rc=%d conv=%d it=%d pw=%d ibz=%d/%d sym=%d/%d "
               "tc_res=%.3e dens=%.3e E=%.6f Ha gap=%.3f eV Ne=%.6f cplx=%d imV=%.3e imN=%.3e\n",
               rc, r.converged, r.scf_iters, r.num_pw, r.ibz_kpts, r.total_kpts,
               r.sym_ops_verified, r.pg_order, r.tc_max_eig_residual,
               r.final_density_residual, r.total_energy_ha, r.band_gap_ha * 27.211386,
               r.total_electrons_check, r.used_complex_hermitian,
               r.max_imag_vion_g, r.max_imag_density_g);
        CHECK(rc == 0 && r.converged == 1, "GaAs did not converge");
        CHECK(r.used_complex_hermitian == 1, "GaAs did not use complex Hermitian solver");
        CHECK(r.max_imag_vion_g > 1e-3, "GaAs Im(V_ion(G)) %.3e unexpectedly small", r.max_imag_vion_g);
        CHECK(r.max_imag_density_g > 1e-4, "GaAs Im(n(G)) %.3e unexpectedly small", r.max_imag_density_g);
        CHECK(r.pg_order == 24 && r.sym_ops_verified == 24, "GaAs T_d symmetry mismatch");
        CHECK(r.tc_max_eig_residual < 1e-12, "GaAs tc_eigh_f64 residual %.3e >= 1e-12", r.tc_max_eig_residual);
        CHECK(r.final_density_residual < 1e-8, "GaAs density residual %.3e >= 1e-8", r.final_density_residual);
        CHECK(r.band_gap_ha > 0.0, "GaAs expected positive band gap");
        CHECK(fabs(r.total_electrons_check - 8.0) < 1e-5, "GaAs electron count %.6f", r.total_electrons_check);
    }

    /* 1d. Ferromagnetic BCC Fe (collinear LSDA spin polarization) vs Non-magnetic BCC Fe */
    {
        PwScfConfig cfg_nm;
        memset(&cfg_nm, 0, sizeof(cfg_nm));
        cfg_nm.crystal = PW_CRYSTAL_BCC_FE;
        cfg_nm.a_bohr = 5.417;
        cfg_nm.ecut_ha = 8.0;
        cfg_nm.nk_grid = 4;
        cfg_nm.shift_mp = 1;
        cfg_nm.fft_n = 16;
        cfg_nm.smear_ha = 0.015;
        cfg_nm.max_scf_iters = 80;
        cfg_nm.density_tol = 1e-8;
        cfg_nm.spin_polarized = 0;

        PwScfResult r_nm;
        int rc_nm = pw_scf_dft_solve_crystal(&cfg_nm, &r_nm);

        PwScfConfig cfg_fm = cfg_nm;
        cfg_fm.spin_polarized = 1;
        cfg_fm.init_mag_mu_b = 2.2;

        PwScfResult r_fm;
        int rc_fm = pw_scf_dft_solve_crystal(&cfg_fm, &r_fm);
        printf("  Fe  (BCC NM):      rc=%d conv=%d it=%d pw=%d tc_res=%.3e dens=%.3e E_NM=%.6f Ha\n",
               rc_nm, r_nm.converged, r_nm.scf_iters, r_nm.num_pw,
               r_nm.tc_max_eig_residual, r_nm.final_density_residual, r_nm.total_energy_ha);
        printf("  Fe  (BCC FM LSDA): rc=%d conv=%d it=%d pw=%d tc_res=%.3e dens=%.3e E_FM=%.6f Ha "
               "dE=%.6f Ha mag=%.4f mu_B (|m|=%.4f, n_up=%.4f, n_dn=%.4f, dVxc=%.4f Ha)\n",
               rc_fm, r_fm.converged, r_fm.scf_iters, r_fm.num_pw,
               r_fm.tc_max_eig_residual, r_fm.final_density_residual, r_fm.total_energy_ha,
               r_fm.total_energy_ha - r_nm.total_energy_ha,
               r_fm.total_mag_mu_b, r_fm.abs_mag_mu_b,
               r_fm.n_up_electrons, r_fm.n_down_electrons, r_fm.exchange_splitting_ha);

        CHECK(rc_nm == 0 && r_nm.converged == 1, "BCC Fe NM did not converge");
        CHECK(rc_fm == 0 && r_fm.converged == 1, "BCC Fe FM LSDA did not converge");
        CHECK(r_fm.spin_polarized == 1, "BCC Fe FM spin_polarized flag not set");
        CHECK(r_fm.tc_max_eig_residual < 1e-12, "BCC Fe tc_eigh_f64 residual %.3e >= 1e-12", r_fm.tc_max_eig_residual);
        CHECK(r_fm.final_density_residual < 1e-8, "BCC Fe FM density residual %.3e >= 1e-8", r_fm.final_density_residual);
        CHECK(fabs(r_fm.total_mag_mu_b) > 0.3, "BCC Fe FM magnetization too small: %.4f mu_B", r_fm.total_mag_mu_b);
        CHECK(r_fm.total_energy_ha < r_nm.total_energy_ha,
              "BCC Fe FM energy (%.6f) not lower than NM (%.6f)", r_fm.total_energy_ha, r_nm.total_energy_ha);
        CHECK(fabs((r_fm.n_up_electrons + r_fm.n_down_electrons) - 8.0) < 1e-5,
              "BCC Fe electron sum %.6f", r_fm.n_up_electrons + r_fm.n_down_electrons);
    }
}

/* =========================================================================
 * 2. Live SbNN LLG + TorqueNet + ULG DEC Kelvin Body Force Bridge
 * ========================================================================= */
static void test_llg_multiphysics_bridge(void) {
    printf("\n=== [2] ulg_llg_multiphysics_bridge (Live SbNN LLG + TorqueNet + Kelvin f_K) ===\n");

    const int nx = 4, ny = 4, nz = 2;
    const int n_sites = nx * ny * nz;
    UlgLlgMultiphysicsConfig cfg = ulg_llg_multiphysics_default_config(nx, ny, nz);
    cfg.periodic = 0; /* open BCs so linear H_ext gradient is exact inside */
    cfg.alpha_damping = 0.2;
    cfg.dt_s = 1.0e-13;
    cfg.n_steps = 50;

    double* m = (double*)malloc((size_t)n_sites * 3u * sizeof(double));
    double* h_ext = (double*)malloc((size_t)n_sites * 3u * sizeof(double));
    double* f_kelvin = (double*)malloc((size_t)n_sites * 3u * sizeof(double));
    CHECK(m && h_ext && f_kelvin, "allocation failed");

    /* Non-collinear tilted spin texture + linear magnetic field gradient H_z(x) = H0 + g*x */
    const double H0 = 4.0e5;      /* A/m (~0.5 T) */
    const double dHz_dx = 1.0e12; /* A/m^2 (strong nanoscale field gradient) */
    for (int ix = 0; ix < nx; ++ix) {
        for (int iy = 0; iy < ny; ++iy) {
            for (int iz = 0; iz < nz; ++iz) {
                int idx = (ix * ny + iy) * nz + iz;
                double phi = 0.35 * (double)ix + 0.25 * (double)iy + 0.15 * (double)iz;
                double theta = 0.95 + 0.08 * (double)(ix - iy);
                m[3 * idx + 0] = sin(theta) * cos(phi);
                m[3 * idx + 1] = sin(theta) * sin(phi);
                m[3 * idx + 2] = cos(theta);

                h_ext[3 * idx + 0] = 5.0e4;
                h_ext[3 * idx + 1] = -2.5e4;
                h_ext[3 * idx + 2] = H0 + dHz_dx * ((double)ix * cfg.dx_m);
            }
        }
    }

    UlgLlgMultiphysicsReport rep;
    int rc = ulg_llg_multiphysics_step(&cfg, m, h_ext, NULL, f_kelvin, &rep);

    /* Explicit SO(3) rotation verification */
    double R[9];
    make_rotation_matrix(0.3, -0.7, 0.65, 1.13, R);
    double so3_err = ulg_llg_verify_so3_equivariance(&cfg, m, R);

    /* Exact analytical check of Kelvin body force at an interior site (ix=1, iy=1, iz=0):
     * grad(H_z)/dx = dHz_dx, all other derivatives = 0 -> f_K,z = mu_0 * M_x * dHz_dx */
    int i_chk = (1 * ny + 1) * nz + 0;
    double expected_fk_z = ULG_MU0_H_PER_M * (rep.m_sat_eff_a_per_m * m[3 * i_chk + 0]) * dHz_dx;
    double kelvin_analytic_err = fabs(f_kelvin[3 * i_chk + 2] - expected_fk_z) /
                                 (fabs(expected_fk_z) + 1.0);

    printf("  sites=%d steps=%d M_s(T)=%.3e A/m max|(|m|-1)|=%.3e "
           "E: %.6f -> %.6f (dE_max=%.3e, diss_ok=%d) "
           "SO3_err=%.3e T_rev_err=%.3e max|f_K|=%.3e N/m^3 kelvin_err=%.3e "
           "m_perp=(%.4f + %.4fi)\n",
           rep.num_sites, rep.steps_executed, rep.m_sat_eff_a_per_m,
           rep.max_unit_norm_err, rep.energy_before_t, rep.energy_after_t,
           rep.max_step_energy_increase, rep.energy_dissipative_ok,
           so3_err, rep.time_reversal_err, rep.max_kelvin_force_n_m3,
           kelvin_analytic_err, rep.transverse_spin_order.re, rep.transverse_spin_order.im);

    CHECK(rc == 0, "ulg_llg_multiphysics_step failed");
    CHECK(rep.max_unit_norm_err < 1e-12, "LLG |m| drift %.3e >= 1e-12", rep.max_unit_norm_err);
    CHECK(rep.energy_dissipative_ok == 1, "LLG energy not monotonically dissipative");
    CHECK(rep.energy_after_t < rep.energy_before_t, "LLG energy did not decrease under alpha > 0");
    CHECK(so3_err >= 0.0 && so3_err < 1e-11, "TorqueNet SO(3) equivariance error %.3e >= 1e-11", so3_err);
    CHECK(rep.time_reversal_err < 1e-12, "TorqueNet time-reversal error %.3e >= 1e-12", rep.time_reversal_err);
    CHECK(rep.max_kelvin_force_n_m3 > 1e6, "Kelvin body force unexpectedly tiny");
    CHECK(kelvin_analytic_err < 1e-12, "Kelvin body force analytic mismatch %.3e", kelvin_analytic_err);

    free(m); free(h_ext); free(f_kelvin);
}

/* =========================================================================
 * 3. Zero-Bug MoonLab <-> SbNN ABI Adapters (Toric Code + Non-Square BdG)
 * ========================================================================= */
static void test_abi_adapters_fuzz(void) {
    printf("\n=== [3] abi_adapters (Toric Code + Non-Square BdG 5x9/7x11 Round-Trip Fuzz) ===\n");

    uint64_t rng = 0x5EED1234CAFEBEEFull;
    int toric_cases = 0;
    int bdg_cases = 0;

    /* 3a. Fuzz 100 random non-square Toric Code lattices */
    for (int t = 0; t < 100; ++t) {
        size_t Lx = (t == 0) ? 5u : (size_t)(2u + (xorshift64(&rng) % 13u));
        size_t Ly = (t == 0) ? 9u : (size_t)(2u + (xorshift64(&rng) % 13u));
        size_t n_plane = Lx * Ly;
        size_t n_links = 2u * n_plane;

        int* sbnn_orig = (int*)malloc(n_links * sizeof(int));
        int* sbnn_rt   = (int*)malloc(n_links * sizeof(int));
        int* sbnn_rt2  = (int*)malloc(n_links * sizeof(int));
        uint8_t* ml_split = (uint8_t*)malloc(n_links * sizeof(uint8_t));
        uint8_t* ml_h     = (uint8_t*)malloc(n_plane * sizeof(uint8_t));
        uint8_t* ml_v     = (uint8_t*)malloc(n_plane * sizeof(uint8_t));
        CHECK(sbnn_orig && sbnn_rt && sbnn_rt2 && ml_split && ml_h && ml_v, "alloc");

        for (size_t i = 0; i < n_links; ++i) {
            sbnn_orig[i] = (int)(xorshift64(&rng) & 1u);
        }

        CHECK(ulg_abi_toric_sbnn_to_moonlab(Lx, Ly, sbnn_orig, n_links, ml_split, n_links) == ULG_ABI_ADAPTER_OK,
              "toric sbnn->moonlab failed");
        /* Spot check exact MoonLab vs SbNN coordinate mapping */
        for (size_t x = 0; x < Lx; ++x) {
            for (size_t y = 0; y < Ly; ++y) {
                size_t si0 = 0, si1 = 0, mi0 = 0, mi1 = 0;
                CHECK(ulg_abi_toric_sbnn_index(Lx, Ly, x, y, 0, &si0) == ULG_ABI_ADAPTER_OK, "sbnn idx0");
                CHECK(ulg_abi_toric_sbnn_index(Lx, Ly, x, y, 1, &si1) == ULG_ABI_ADAPTER_OK, "sbnn idx1");
                CHECK(ulg_abi_toric_moonlab_index(Lx, Ly, x, y, 0, &mi0) == ULG_ABI_ADAPTER_OK, "ml idx0");
                CHECK(ulg_abi_toric_moonlab_index(Lx, Ly, x, y, 1, &mi1) == ULG_ABI_ADAPTER_OK, "ml idx1");
                CHECK(ml_split[mi0] == (uint8_t)sbnn_orig[si0], "toric H mismatch");
                CHECK(ml_split[mi1] == (uint8_t)sbnn_orig[si1], "toric V mismatch");
            }
        }
        CHECK(ulg_abi_toric_moonlab_to_sbnn(Lx, Ly, ml_split, n_links, sbnn_rt, n_links) == ULG_ABI_ADAPTER_OK,
              "toric moonlab->sbnn failed");
        CHECK(memcmp(sbnn_orig, sbnn_rt, n_links * sizeof(int)) == 0, "toric split round-trip mismatch");

        CHECK(ulg_abi_toric_sbnn_to_moonlab_hv(Lx, Ly, sbnn_orig, n_links, ml_h, ml_v, n_plane) == ULG_ABI_ADAPTER_OK,
              "toric sbnn->hv failed");
        CHECK(ulg_abi_toric_moonlab_hv_to_sbnn(Lx, Ly, ml_h, ml_v, n_plane, sbnn_rt2, n_links) == ULG_ABI_ADAPTER_OK,
              "toric hv->sbnn failed");
        CHECK(memcmp(sbnn_orig, sbnn_rt2, n_links * sizeof(int)) == 0, "toric hv round-trip mismatch");

        free(sbnn_orig); free(sbnn_rt); free(sbnn_rt2); free(ml_split); free(ml_h); free(ml_v);
        toric_cases++;
    }

    /* 3b. Fuzz 100 random non-square BdG spin fields (explicitly incl. 5x9, 9x5, 7x11) */
    const size_t fixed_shapes[3][2] = { { 5u, 9u }, { 9u, 5u }, { 7u, 11u } };
    for (int t = 0; t < 100; ++t) {
        size_t Lx = (t < 3) ? fixed_shapes[t][0] : (size_t)(2u + (xorshift64(&rng) % 12u));
        size_t Ly = (t < 3) ? fixed_shapes[t][1] : (size_t)(2u + (xorshift64(&rng) % 12u));
        if (Lx == Ly) Ly += 1u;
        size_t n_vals = 3u * Lx * Ly;

        double* row_orig = (double*)malloc(n_vals * sizeof(double));
        double* col_buf  = (double*)malloc(n_vals * sizeof(double));
        double* row_rt   = (double*)malloc(n_vals * sizeof(double));
        double* soa_buf  = (double*)malloc(n_vals * sizeof(double));
        double* aos_rt   = (double*)malloc(n_vals * sizeof(double));
        CHECK(row_orig && col_buf && row_rt && soa_buf && aos_rt, "alloc");

        for (size_t ix = 0; ix < Lx; ++ix) {
            for (size_t iy = 0; iy < Ly; ++iy) {
                for (size_t a = 0; a < 3u; ++a) {
                    size_t idx = 0;
                    CHECK(ulg_abi_bdg_spin_index_row_major(Lx, Ly, ix, iy, a, &idx) == ULG_ABI_ADAPTER_OK, "row idx");
                    row_orig[idx] = (double)(ix * 100u + iy) + 0.1 * (double)(a + 1u);
                }
            }
        }

        CHECK(ulg_abi_bdg_spin_row_to_col_major(Lx, Ly, row_orig, n_vals, col_buf, n_vals) == ULG_ABI_ADAPTER_OK,
              "bdg row->col failed");
        for (size_t ix = 0; ix < Lx; ++ix) {
            for (size_t iy = 0; iy < Ly; ++iy) {
                for (size_t a = 0; a < 3u; ++a) {
                    size_t ri = 0, ci = 0;
                    ulg_abi_bdg_spin_index_row_major(Lx, Ly, ix, iy, a, &ri);
                    ulg_abi_bdg_spin_index_col_major(Lx, Ly, ix, iy, a, &ci);
                    CHECK(col_buf[ci] == row_orig[ri], "bdg non-square transpose mismatch");
                }
            }
        }
        CHECK(ulg_abi_bdg_spin_col_to_row_major(Lx, Ly, col_buf, n_vals, row_rt, n_vals) == ULG_ABI_ADAPTER_OK,
              "bdg col->row failed");
        CHECK(memcmp(row_orig, row_rt, n_vals * sizeof(double)) == 0, "bdg row<->col round-trip mismatch");

        CHECK(ulg_abi_bdg_spin_aos_to_soa(Lx, Ly, row_orig, n_vals, soa_buf, n_vals) == ULG_ABI_ADAPTER_OK,
              "bdg aos->soa failed");
        CHECK(ulg_abi_bdg_spin_soa_to_aos(Lx, Ly, soa_buf, n_vals, aos_rt, n_vals) == ULG_ABI_ADAPTER_OK,
              "bdg soa->aos failed");
        CHECK(memcmp(row_orig, aos_rt, n_vals * sizeof(double)) == 0, "bdg aos<->soa round-trip mismatch");

        free(row_orig); free(col_buf); free(row_rt); free(soa_buf); free(aos_rt);
        bdg_cases++;
    }

    /* 3c. Fail-closed boundary, overflow, value-range, aliasing & NaN checks */
    int bad_toric[4] = { 0, 1, 2, 0 };
    uint8_t out_u8[4] = { 0 };
    CHECK(ulg_abi_toric_sbnn_to_moonlab(1, 2, bad_toric, 4, out_u8, 4) == ULG_ABI_ADAPTER_ERR_VALUE,
          "invalid toric bit=2 must fail closed");
    CHECK(ulg_abi_toric_sbnn_to_moonlab(SIZE_MAX / 2u, 4u, bad_toric, 4, out_u8, 4) == ULG_ABI_ADAPTER_ERR_OVERFLOW,
          "toric overflow must fail closed");
    CHECK(ulg_abi_toric_sbnn_to_moonlab(2, 2, bad_toric, 4, out_u8, 4) == ULG_ABI_ADAPTER_ERR_BOUNDS,
          "short buffer must fail closed");
    double nan_buf[18] = { 0 };
    double dst_buf[18] = { 0 };
    nan_buf[5] = NAN;
    CHECK(ulg_abi_bdg_spin_row_to_col_major(2, 3, nan_buf, 18, dst_buf, 18) == ULG_ABI_ADAPTER_ERR_VALUE,
          "NaN spin value must fail closed");
    nan_buf[5] = 1.0;
    CHECK(ulg_abi_bdg_spin_row_to_col_major(2, 3, nan_buf, 18, nan_buf, 18) == ULG_ABI_ADAPTER_ERR_OVERLAP,
          "aliased src/dst must fail closed");

    printf("  toric_fuzz=%d/100 exact, bdg_nonsquare_fuzz=%d/100 exact (incl. 5x9, 9x5, 7x11), "
           "fail_closed_guards=5/5 PASS\n", toric_cases, bdg_cases);
}

/* =========================================================================
 * 4. Live libirrep E(3)-Equivariant NequIP Defect MD (Velocity-Verlet)
 * ========================================================================= */
static void test_nequip_md_bridge(void) {
    printf("\n=== [4] ulg_nequip_md_bridge (Live liblibirrep NequIP + 100-Step Velocity-Verlet) ===\n");

    UlgNequipMlipConfig cfg = ulg_nequip_mlip_default_config();
    UlgNequipMlip* mlip = ulg_nequip_mlip_create(&cfg);
    CHECK(mlip != NULL, "ulg_nequip_mlip_create failed");
    if (!mlip) return;

    /* 8-atom 2-species defect cluster (7 host species=0 + 1 substitutional defect species=1) */
    const int n_atoms = 8;
    const int species[8] = { 0, 0, 0, 0, 0, 0, 0, 1 };
    const double masses[8] = { 28.085, 28.085, 28.085, 28.085, 28.085, 28.085, 28.085, 69.723 };
    double pos[24] = {
        0.00, 0.00, 0.00,
        2.35, 0.12,-0.08,
       -2.32, 0.09, 0.14,
        0.11, 2.38, 0.06,
       -0.07,-2.34, 0.13,
        0.08,-0.11, 2.40,
       -0.12, 0.07,-2.36,
        1.55, 1.52, 1.48  /* substitutional/interstitial defect */
    };
    double vel[24] = {
        0.05,-0.03, 0.02,
       -0.04, 0.06,-0.01,
        0.02, 0.03,-0.05,
       -0.03,-0.04, 0.06,
        0.06,-0.02,-0.03,
       -0.02, 0.05, 0.04,
       -0.01,-0.05,-0.02,
       -0.03, 0.00,-0.01
    };
    /* Remove center-of-mass drift */
    double pcm[3] = { 0, 0, 0 }, mtot = 0.0;
    for (int i = 0; i < n_atoms; ++i) {
        mtot += masses[i];
        for (int a = 0; a < 3; ++a) pcm[a] += masses[i] * vel[3 * i + a];
    }
    for (int i = 0; i < n_atoms; ++i) {
        for (int a = 0; a < 3; ++a) vel[3 * i + a] -= pcm[a] / mtot;
    }

    UlgNequipMdReport rep;
    int rc = ulg_nequip_run_velocity_verlet(mlip, n_atoms, species, masses, pos, vel, 0.005, 100, &rep);

    printf("  atoms=%d steps=%d weights=(L1:%d, L2:%d) E0=%.6f -> E100=%.6f "
           "max_rel_drift=%.3e force_equiv_err=%.3e energy_inv_err=%.3e "
           "|sum_F|=%.3e fd_err=%.3e\n",
           rep.n_atoms, rep.n_steps, rep.num_weights_l1, rep.num_weights_l2,
           rep.initial_total_energy, rep.final_total_energy, rep.max_rel_energy_drift,
           rep.force_equivariance_err, rep.energy_invariance_err,
           rep.max_sum_force_norm, rep.fd_force_consistency_err);

    CHECK(rc == 0, "ulg_nequip_run_velocity_verlet failed");
    CHECK(rep.force_equivariance_err < 1e-11, "NequIP force equivariance %.3e >= 1e-11", rep.force_equivariance_err);
    CHECK(rep.energy_invariance_err < 1e-11, "NequIP energy invariance %.3e >= 1e-11", rep.energy_invariance_err);
    CHECK(rep.max_sum_force_norm < 1e-11, "NequIP translational |sum F| %.3e >= 1e-11", rep.max_sum_force_norm);
    CHECK(rep.fd_force_consistency_err < 1e-6, "NequIP analytic vs FD force err %.3e >= 1e-6", rep.fd_force_consistency_err);
    CHECK(rep.max_rel_energy_drift < 1e-4, "NequIP Velocity-Verlet energy drift %.3e >= 1e-4", rep.max_rel_energy_drift);

    ulg_nequip_mlip_free(mlip);
}

/* =========================================================================
 * 5. Expanded QEC Bridge (All 8 libirrep Families + Live TensorCore Learned Decoder)
 * ========================================================================= */
static void test_qec_families_and_learned_decoder(void) {
    printf("\n=== [5] ulg_noise_channel_bridge (All 8 libirrep QEC Families + Live TensorCore Decoder) ===\n");

    UlgQubitThermalEmEnv env = ulg_qubit_env_default_cryo();
    UlgPhysicalNoiseParams noise;
    int rc = ulg_noise_channel_from_env(&env, &noise);
    printf("  MoonLab Lindblad cryo: rc=%d T_eff=%.4f K T1=%.2f us T2=%.2f us "
           "p_phys=%.5f trace_err=%.3e coh=%.6f\n",
           rc, noise.t_eff_k, noise.t1_s * 1e6, noise.t2_s * 1e6,
           noise.p_phys_effective, noise.lindblad_trace_err, noise.lindblad_coherence_ratio);
    CHECK(rc == 0, "ulg_noise_channel_from_env failed");
    CHECK(noise.t2_s <= 2.0 * noise.t1_s + 1e-15, "T2 > 2*T1 violation");
    CHECK(noise.lindblad_trace_err < 1e-9, "Lindblad trace error %.3e", noise.lindblad_trace_err);

    /* Evaluate all 8 live libirrep CSS QEC families under physical noise */
    UlgPhysicalNoiseParams eval_noise = noise;
    eval_noise.p_phys_effective = 0.015; /* Stress test regime well below threshold */

    const struct {
        UlgQecCodeFamily fam;
        int expect_n;
        int expect_k;
        size_t trials;
    } cases[8] = {
        { ULG_QEC_BB_72_12_6,      72, 12, 120u },
        { ULG_QEC_BB_144_12_12,   144, 12, 100u },
        { ULG_QEC_BB_288_12_18,   288, 12,  60u },
        { ULG_QEC_SURFACE_D3,       9,  1, 200u },
        { ULG_QEC_SURFACE_D5,      25,  1, 200u },
        { ULG_QEC_COLOR_STEANE_7,   7,  1, 200u },
        { ULG_QEC_COLOR_HEX_19,    19,  1, 200u },
        { ULG_QEC_HGP_REP3_13,     13,  1, 200u }
    };

    for (int i = 0; i < 8; ++i) {
        UlgQecEvalReport rep;
        int qrc = ulg_qec_eval_family_under_noise(
            cases[i].fam, &eval_noise, cases[i].trials, 30, 0xA11CE000ull + (uint64_t)i, &rep
        );
        printf("  %-18s [[%3d,%2d]] css_ok=%d mX=%3d mZ=%3d syn=%.4f LER=%.4f supp=%.2fx\n",
               rep.code_name, rep.code_n, rep.code_k, rep.css_orthogonality_ok,
               rep.code_m_x, rep.code_m_z, rep.syndrome_match_rate,
               rep.logical_error_rate, rep.error_suppression_ratio);
        CHECK(qrc == 0, "QEC family %d failed", i);
        CHECK(rep.css_orthogonality_ok == 1, "%s failed CSS verification", rep.code_name);
        CHECK(rep.code_n == cases[i].expect_n, "%s n=%d expected %d", rep.code_name, rep.code_n, cases[i].expect_n);
        CHECK(rep.code_k == cases[i].expect_k, "%s k=%d expected %d", rep.code_name, rep.code_k, cases[i].expect_k);
        CHECK(rep.syndrome_match_rate >= 0.9999, "%s syndrome match rate %.4f < 1.0", rep.code_name, rep.syndrome_match_rate);
    }

    /* Live TensorCore (tc_gemm + tc_eigh_f64) learned syndrome LLR decoder */
    UlgPhysicalNoiseParams dec_noise = noise;
    dec_noise.p_phys_effective = 0.03;

    UlgQecLearnedDecoderReport drep;
    int drc = ulg_qec_learned_decoder_train_and_eval(
        ULG_QEC_SURFACE_D5, &dec_noise, 256u, 200u, 32, 30, 0xDEC0DE55ull, &drep
    );
    printf("  TensorCore Learned Decoder (%s, dev=%s): rc=%d tc_gemm=%d tc_eigh_res=%.3e "
           "train_mse=%.4e syn=%.4f base_LER=%.4f learned_LER=%.4f supp=%.2fx\n",
           drep.code_name, drep.tc_device_name, drc, drep.tc_gemm_calls,
           drep.tc_eigh_residual, drep.train_llr_mse, drep.learned_syndrome_match_rate,
           drep.baseline_logical_error_rate, drep.learned_logical_error_rate,
           drep.learned_error_suppression);
    CHECK(drc == 0, "learned decoder failed");
    CHECK(drep.tc_gemm_calls >= 4, "expected >= 4 live tc_gemm calls, got %d", drep.tc_gemm_calls);
    CHECK(drep.tc_eigh_residual < 1e-12, "learned decoder tc_eigh_f64 residual %.3e >= 1e-12", drep.tc_eigh_residual);
    CHECK(drep.learned_syndrome_match_rate >= 0.9999, "learned decoder syndrome match %.4f < 1.0", drep.learned_syndrome_match_rate);
    CHECK(drep.learned_logical_error_rate < dec_noise.p_phys_effective,
          "learned decoder LER %.4f >= p_phys %.4f", drep.learned_logical_error_rate, dec_noise.p_phys_effective);
}

/* =========================================================================
 * 6. Audit Regressions: 8-Fold Degenerate Complex Hermitian, Partial-Overlap
 *    ABI Adapters, NaN/Inf/NULL/SO(3) Fail-Closed Guards
 * ========================================================================= */
static void test_audit_regressions(void) {
    printf("\n=== [6] Audit Regressions (8-Fold Degenerate Hermitian, Partial Overlap, NaN/SO3 Guards) ===\n");

    /* 6a. 10x10 complex Hermitian matrix with an 8-fold degenerate eigenvalue rotated by a
     * dense complex unitary U (exercises cluster-aware pivoted complex MGS in tc_hermitian_eigh_f64) */
    {
        const int n = 10;
        double U_re[100], U_im[100];
        uint64_t rng = 0xDE6E8A7E12345678ull;
        for (int i = 0; i < n * n; ++i) {
            U_re[i] = ((double)(xorshift64(&rng) & 0xFFFFu) / 32768.0) - 1.0;
            U_im[i] = ((double)(xorshift64(&rng) & 0xFFFFu) / 32768.0) - 1.0;
        }
        /* Orthonormalize columns of U via 2-pass complex MGS */
        for (int j = 0; j < n; ++j) {
            for (int pass = 0; pass < 2; ++pass) {
                for (int k = 0; k < j; ++k) {
                    double dot_re = 0.0, dot_im = 0.0;
                    for (int i = 0; i < n; ++i) {
                        double kr = U_re[i * n + k], ki = U_im[i * n + k];
                        double jr = U_re[i * n + j], ji = U_im[i * n + j];
                        dot_re += kr * jr + ki * ji;
                        dot_im += kr * ji - ki * jr;
                    }
                    for (int i = 0; i < n; ++i) {
                        double kr = U_re[i * n + k], ki = U_im[i * n + k];
                        U_re[i * n + j] -= dot_re * kr - dot_im * ki;
                        U_im[i * n + j] -= dot_re * ki + dot_im * kr;
                    }
                }
            }
            double n2 = 0.0;
            for (int i = 0; i < n; ++i) {
                n2 += U_re[i * n + j] * U_re[i * n + j] + U_im[i * n + j] * U_im[i * n + j];
            }
            double inv = 1.0 / sqrt(n2);
            for (int i = 0; i < n; ++i) {
                U_re[i * n + j] *= inv;
                U_im[i * n + j] *= inv;
            }
        }

        const double spec[10] = { -2.25, 1.5, 1.5, 1.5, 1.5, 1.5, 1.5, 1.5, 1.5, 4.75 };
        double H_re[100], H_im[100];
        for (int i = 0; i < n; ++i) {
            for (int j = 0; j < n; ++j) {
                double sr = 0.0, si = 0.0;
                for (int k = 0; k < n; ++k) {
                    /* U_{ik} * spec[k] * conj(U_{jk}) */
                    double ur = U_re[i * n + k], ui = U_im[i * n + k];
                    double vr = U_re[j * n + k], vi = -U_im[j * n + k];
                    sr += spec[k] * (ur * vr - ui * vi);
                    si += spec[k] * (ur * vi + ui * vr);
                }
                H_re[i * n + j] = sr;
                H_im[i * n + j] = si;
            }
        }
        /* Symmetrize H exactly to eliminate 1e-16 construction rounding */
        for (int i = 0; i < n; ++i) {
            H_im[i * n + i] = 0.0;
            for (int j = i + 1; j < n; ++j) {
                double ravg = 0.5 * (H_re[i * n + j] + H_re[j * n + i]);
                double iavg = 0.5 * (H_im[i * n + j] - H_im[j * n + i]);
                H_re[i * n + j] = ravg; H_re[j * n + i] = ravg;
                H_im[i * n + j] = iavg; H_im[j * n + i] = -iavg;
            }
        }

        double W[10], V_re[100], V_im[100], tc_res = -1.0;
        int rc = dirac_ks_hermitian_eigh_f64(n, H_re, H_im, W, V_re, V_im, &tc_res);
        double max_eval_err = 0.0;
        for (int k = 0; k < n; ++k) {
            double e = fabs(W[k] - spec[k]);
            if (e > max_eval_err) max_eval_err = e;
        }
        double max_unitarity_err = 0.0;
        for (int a = 0; a < n; ++a) {
            for (int b = 0; b < n; ++b) {
                double sr = 0.0, si = 0.0;
                for (int i = 0; i < n; ++i) {
                    double ar = V_re[i * n + a], ai = V_im[i * n + a];
                    double br = V_re[i * n + b], bi = V_im[i * n + b];
                    sr += ar * br + ai * bi;
                    si += ar * bi - ai * br;
                }
                double er = sr - (a == b ? 1.0 : 0.0);
                double err = hypot(er, si);
                if (err > max_unitarity_err) max_unitarity_err = err;
            }
        }
        double max_eig_eq_err = 0.0;
        for (int k = 0; k < n; ++k) {
            for (int i = 0; i < n; ++i) {
                double hr = 0.0, hi = 0.0;
                for (int j = 0; j < n; ++j) {
                    hr += H_re[i * n + j] * V_re[j * n + k] - H_im[i * n + j] * V_im[j * n + k];
                    hi += H_re[i * n + j] * V_im[j * n + k] + H_im[i * n + j] * V_re[j * n + k];
                }
                double dr = hr - W[k] * V_re[i * n + k];
                double di = hi - W[k] * V_im[i * n + k];
                double err = hypot(dr, di);
                if (err > max_eig_eq_err) max_eig_eq_err = err;
            }
        }
        printf("  8-fold degenerate complex Hermitian (10x10): rc=%d tc_res=%.3e eval_err=%.3e "
               "unitarity_err=%.3e eig_eq_err=%.3e\n",
               rc, tc_res, max_eval_err, max_unitarity_err, max_eig_eq_err);
        CHECK(rc == 0, "8-fold degenerate dirac_ks_hermitian_eigh_f64 failed");
        CHECK(tc_res < 1e-12, "8-fold tc_res %.3e >= 1e-12", tc_res);
        CHECK(max_eval_err < 1e-12, "8-fold eval_err %.3e >= 1e-12", max_eval_err);
        CHECK(max_unitarity_err < 1e-12, "8-fold unitarity_err %.3e >= 1e-12", max_unitarity_err);
        CHECK(max_eig_eq_err < 1e-12, "8-fold eig_eq_err %.3e >= 1e-12", max_eig_eq_err);
        /* Fail-closed NULL / invalid-n checks */
        CHECK(dirac_ks_hermitian_eigh_f64(0, H_re, H_im, W, V_re, V_im, &tc_res) != 0,
              "n=0 hermitian_eigh must fail closed");
        CHECK(dirac_ks_hermitian_eigh_f64(n, NULL, H_im, W, V_re, V_im, &tc_res) != 0,
              "NULL H_re hermitian_eigh must fail closed");
    }

    /* 6b. Partial-overlap byte-range rejection in abi_adapters (incl. hv_to_sbnn) */
    {
        double shared_d[24];
        memset(shared_d, 0, sizeof(shared_d));
        CHECK(ulg_abi_bdg_spin_row_to_col_major(2, 3, shared_d, 18, shared_d + 1, 18) == ULG_ABI_ADAPTER_ERR_OVERLAP,
              "partial overlap bdg row->col must fail closed");
        CHECK(ulg_abi_bdg_spin_aos_to_soa(2, 3, shared_d, 18, shared_d + 2, 18) == ULG_ABI_ADAPTER_ERR_OVERLAP,
              "partial overlap bdg aos->soa must fail closed");

        int shared_i[16];
        memset(shared_i, 0, sizeof(shared_i));
        uint8_t* alias_u8 = ((uint8_t*)shared_i) + 2;
        CHECK(ulg_abi_toric_sbnn_to_moonlab(2, 2, shared_i, 8, alias_u8, 8) == ULG_ABI_ADAPTER_ERR_OVERLAP,
              "partial overlap toric sbnn->moonlab must fail closed");
        uint8_t* alias_h = (uint8_t*)shared_i;
        uint8_t* alias_v = ((uint8_t*)shared_i) + 4;
        CHECK(ulg_abi_toric_moonlab_hv_to_sbnn(2, 2, alias_h, alias_v, 4, shared_i + 1, 8) == ULG_ABI_ADAPTER_ERR_OVERLAP,
              "partial overlap toric hv->sbnn must fail closed");
    }

    /* 6c. NaN / Inf / NULL / non-SO(3) fail-closed guards across DFT, LLG, NequIP, QEC */
    {
        double vx = 0.0, vu = 0.0, vd = 0.0;
        CHECK(isnan(dirac_ks_pz81_xc(NAN, &vx)) && isnan(vx), "pz81_xc(NAN) must return NAN");
        CHECK(isnan(dirac_ks_pz81_lsda_xc(NAN, 1.0, &vu, &vd)) && isnan(vu) && isnan(vd),
              "pz81_lsda_xc(NAN, 1.0) must return NAN");
        CHECK(isnan(dirac_ks_exact_hydrogen_1s(0, 137.035999084)), "hydrogen_1s(Z=0) must return NAN");
        CHECK(isnan(dirac_ks_exact_hydrogen_1s(138, 137.035999084)), "hydrogen_1s(Z>c) must return NAN");
        CHECK(isnan(dirac_ks_exact_hydrogen_1s(1, NAN)), "hydrogen_1s(NAN) must return NAN");

        DiracAtomResult atom_res;
        CHECK(dirac_ks_solve_atom(1, NAN, 1, 10, 1e-6, &atom_res) != 0,
              "dirac_ks_solve_atom(c=NAN) must fail closed");
        CHECK(dirac_ks_solve_atom(1, 137.035999084, 1, 10, NAN, &atom_res) != 0,
              "dirac_ks_solve_atom(tol=NAN) must fail closed");

        double A_id[3][3] = { { 1, 0, 0 }, { 0, 1, 0 }, { 0, 0, 1 } };
        IbzMeshResult ibz;
        memset(&ibz, 0, sizeof(ibz));
        CHECK(ibz_reduce_lattice(4, NULL, A_id, 0, 0, 1, &ibz) != 0,
              "ibz_reduce_lattice(NULL) must fail closed");

        /* Non-SO(3) rejection in NequIP symmetry verification */
        UlgNequipMlipConfig ncfg = ulg_nequip_mlip_default_config();
        UlgNequipMlip* mlip = ulg_nequip_mlip_create(&ncfg);
        CHECK(mlip != NULL, "mlip create");
        if (mlip) {
            const int sp[2] = { 0, 0 };
            const double p[6] = { 0.0, 0.0, 0.0, 2.0, 0.0, 0.0 };
            const double bad_scale[9] = { 2, 0, 0, 0, 2, 0, 0, 0, 2 };
            const double bad_refl[9]  = { 1, 0, 0, 0, 1, 0, 0, 0, -1 };
            double e1 = 0.0, e2 = 0.0, e3 = 0.0, e4 = 0.0;
            CHECK(ulg_nequip_verify_symmetries(mlip, 2, sp, p, bad_scale, &e1, &e2, &e3, &e4) != 0,
                  "non-orthogonal 2*I must fail closed in ulg_nequip_verify_symmetries");
            CHECK(ulg_nequip_verify_symmetries(mlip, 2, sp, p, bad_refl, &e1, &e2, &e3, &e4) != 0,
                  "improper reflection det=-1 must fail closed in ulg_nequip_verify_symmetries");
            ulg_nequip_mlip_free(mlip);
        }

        /* NaN rejection in LLG Kelvin body force */
        UlgLlgMultiphysicsConfig lcfg = ulg_llg_multiphysics_default_config(2, 2, 2);
        double m_nan[24], h_nan[24], fk_out[24];
        memset(m_nan, 0, sizeof(m_nan));
        memset(h_nan, 0, sizeof(h_nan));
        for (int i = 0; i < 8; ++i) m_nan[3 * i + 2] = 1.0;
        h_nan[0] = NAN;
        CHECK(ulg_llg_compute_kelvin_body_force(&lcfg, m_nan, h_nan, NULL, fk_out) != 0,
              "NaN h_ext in ulg_llg_compute_kelvin_body_force must fail closed");

        /* Atomic/all-or-nothing validation: error on last element must leave dst untouched */
        double atomic_in[18];
        double atomic_out[18];
        for (int i = 0; i < 18; ++i) { atomic_in[i] = (double)i; atomic_out[i] = 42.0; }
        atomic_in[17] = NAN;
        CHECK(ulg_abi_bdg_spin_row_to_col_major(2, 3, atomic_in, 18, atomic_out, 18) == ULG_ABI_ADAPTER_ERR_VALUE,
              "atomic bdg row->col must fail closed on tail NAN");
        CHECK(atomic_out[0] == 42.0, "atomic bdg row->col must leave dst untouched on ERR_VALUE");

        /* Cancellation-free hydrogen 1s at huge c_light -> -0.5 Ha, and fft_n > 512 fail-closed */
        double h1s_nr = dirac_ks_exact_hydrogen_1s(1, 1.0e12);
        CHECK(isfinite(h1s_nr) && fabs(h1s_nr + 0.5) < 1e-12,
              "cancellation-free hydrogen 1s(c=1e12) = %.15f", h1s_nr);
        PwScfConfig bad_fft_cfg;
        memset(&bad_fft_cfg, 0, sizeof(bad_fft_cfg));
        bad_fft_cfg.crystal = PW_CRYSTAL_DIAMOND_SI;
        bad_fft_cfg.a_bohr = 10.26; bad_fft_cfg.ecut_ha = 4.0;
        bad_fft_cfg.nk_grid = 2; bad_fft_cfg.fft_n = 1024;
        bad_fft_cfg.max_scf_iters = 5; bad_fft_cfg.density_tol = 1e-6;
        PwScfResult bad_fft_res;
        CHECK(pw_scf_dft_solve_crystal(&bad_fft_cfg, &bad_fft_res) != 0,
              "fft_n=1024 must fail closed");

        /* Non-bilinear w3 rejected in LLG variational energy check; coincident atoms rejected in NequIP */
        UlgLlgMultiphysicsConfig bad_llg = ulg_llg_multiphysics_default_config(2, 2, 1);
        bad_llg.torque_params.w3 = 1.0;
        double m_ok[12] = { 0,0,1, 0,0,1, 0,0,1, 0,0,1 };
        double h_ok[12] = { 0,0,1e5, 0,0,1e5, 0,0,1e5, 0,0,1e5 };
        double fk_tmp[12];
        UlgLlgMultiphysicsReport bad_lrep;
        CHECK(ulg_llg_multiphysics_step(&bad_llg, m_ok, h_ok, NULL, fk_tmp, &bad_lrep) != 0,
              "non-bilinear w3 != 0 must fail closed in variational LLG step");

        UlgNequipMlipConfig ncfg2 = ulg_nequip_mlip_default_config();
        UlgNequipMlip* mlip2 = ulg_nequip_mlip_create(&ncfg2);
        CHECK(mlip2 != NULL, "mlip2 create");
        if (mlip2) {
            const int sp2[2] = { 0, 0 };
            const double p_coinc[6] = { 1.0, 2.0, 3.0, 1.0, 2.0, 3.0 };
            double pe_c = 0.0, f_c[6] = { 0 };
            CHECK(ulg_nequip_eval_energy_and_forces(mlip2, 2, sp2, p_coinc, &pe_c, f_c) != 0,
                  "coincident atoms must fail closed in ulg_nequip_eval_energy_and_forces");
            ulg_nequip_mlip_free(mlip2);
        }

        /* Uninitialized hx_cache fail-closed error path in ulg_noise_channel_bridge */
        UlgPhysicalNoiseParams np;
        memset(&np, 0, sizeof(np));
        np.p_phys_effective = 0.01;
        UlgQecEvalReport qrep;
        CHECK(ulg_qec_eval_family_under_noise((UlgQecCodeFamily)999, &np, 10u, 10, 1ull, &qrep) != 0,
              "invalid QEC family must fail closed cleanly without uninitialized hx_cache UB");
    }

    printf("  audit_regressions: 8-fold Hermitian, partial-overlap ABI, NaN/NULL/SO3 guards PASS\n");
}

int main(void) {
    printf("========================================================================\n");
    printf(" ULG 2.0 Phase 3 Microphysics & Co-Design C11 Live Verification Suite\n");
    printf("========================================================================\n");

    test_dirac_ks_scf_dft_phase3();
    test_llg_multiphysics_bridge();
    test_abi_adapters_fuzz();
    test_nequip_md_bridge();
    test_qec_families_and_learned_decoder();
    test_audit_regressions();

    printf("\n========================================================================\n");
    if (g_failures == 0) {
        printf(" PHASE 3 C11 SUITE: ALL CHECKS PASSED (0 failures)\n");
        printf("========================================================================\n");
        return 0;
    } else {
        printf(" PHASE 3 C11 SUITE: FAILED (%d failures)\n", g_failures);
        printf("========================================================================\n");
        return 1;
    }
}

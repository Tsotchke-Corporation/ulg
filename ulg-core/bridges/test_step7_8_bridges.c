/**
 * @file test_step7_8_bridges.c
 * @brief Live C11 verification suite for all 4 Step 8 Hardware Co-Design Bridges:
 *   1. Wannier90 + MD Disorder Export -> live MoonLab `moonlab_wannier90_parse_hr_dat`
 *      + live SbNN `skyrmion_bdg2d_build_with_disorder`
 *   2. Direct Compiled QGTL Bridge -> QWZ Chern insulator (m=-1->-1, m=+1->+1, m=+3->0)
 *      + Bloch sphere spin-1/2 (g_tt=1/4, g_pp=sin^2(th)/4, QFI=1, flux=2pi, C=1)
 *   3. 3D Thermal/EM Crosstalk -> live MoonLab `moonlab_lindblad_evolve` ->
 *      live `libirrep` [[72, 12, 6]] BB QEC (`irrep_bb_code_ibm_72_12_6`,
 *      `irrep_css_code_verify`, `irrep_bp_compute_syndrome`, `irrep_bp_osd_decode`)
 *   4. Cycle-Coupled RTL <-> ULG Thermal/Strain Co-Simulation -> live SbNN
 *      `vmtj_pbit_cell.c` + `photonic_herald_fsm.c`
 */

#include "ulg_noise_channel_bridge.h"
#include "ulg_qgtl_bridge.h"
#include "ulg_rtl_physics_cosim.h"
#include "ulg_wannier_export.h"

#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#ifndef M_PI
#define M_PI 3.14159265358979323846
#endif

static int g_failures = 0;

#define CHECK(cond, msg, ...)                                                    \
    do {                                                                         \
        if (!(cond)) {                                                           \
            fprintf(stderr, "FAIL [%s:%d]: " msg "\n", __FILE__, __LINE__,       \
                    ##__VA_ARGS__);                                              \
            g_failures++;                                                        \
        }                                                                        \
    } while (0)

static void test_wannier_and_md_disorder(void) {
    printf("==> [Step 8.1] Wannier90 + MD Disorder -> Live MoonLab & SbNN BdG...\n");

    UlgCrystalStrainSpec spec = ulg_crystal_strain_spec_default();
    char* hr_text = NULL;
    UlgWannierAuditReport w_rep;
    int rc = ulg_wannier_export_and_audit_moonlab(&spec, &hr_text, &w_rep);
    CHECK(rc == 0, "ulg_wannier_export_and_audit_moonlab failed rc=%d", rc);
    CHECK(hr_text != NULL && strstr(hr_text, "ULG-Wannier90") != NULL, "hr.dat header missing");
    CHECK(w_rep.num_wann == 2u, "Expected num_wann=2, got %zu", w_rep.num_wann);
    CHECK(w_rep.num_terms == 28u, "Expected 7 R-vectors * 4 orbitals = 28 terms, got %zu", w_rep.num_terms);
    CHECK(w_rep.max_bloch_hermiticity_err < 1e-12,
          "Bloch Hermiticity err=%.3e >= 1e-12", w_rep.max_bloch_hermiticity_err);
    /* Verify tensile x-strain reduces |t_x| while compressive y-strain increases |t_y| */
    CHECK(fabs(w_rep.strained_hop_x_ev) < spec.hopping_t0_ev,
          "Expected tensile strain to weaken |t_x|=%.6f", w_rep.strained_hop_x_ev);
    CHECK(fabs(w_rep.strained_hop_y_ev) > spec.hopping_t0_ev,
          "Expected compressive strain to strengthen |t_y|=%.6f", w_rep.strained_hop_y_ev);
    free(hr_text);

    /* Export MD chemical-potential disorder W(r) -> live SbNN 2D BdG */
    const int Lx = 4;
    const int Ly = 4;
    const int N = Lx * Ly;
    double disp_xy[2 * 16];
    double temp_k[16];
    double mag_field[3 * 16];
    double delta_mu[16];

    for (int ix = 0; ix < Lx; ++ix) {
        for (int iy = 0; iy < Ly; ++iy) {
            int s = ix * Ly + iy;
            double x = (double)ix - 1.5;
            double y = (double)iy - 1.5;
            disp_xy[2 * s + 0] = 0.04 * sin(1.3 * (double)ix + 0.5 * (double)iy);
            disp_xy[2 * s + 1] = 0.03 * cos(0.7 * (double)ix - 1.1 * (double)iy);
            temp_k[s] = 300.0 + 18.0 * sin(0.9 * (double)ix) * cos(0.8 * (double)iy);
            /* Skyrmion-like non-collinear texture */
            double r = sqrt(x * x + y * y);
            double theta = M_PI * exp(-0.7 * r);
            double phi = atan2(y, x);
            mag_field[3 * s + 0] = sin(theta) * cos(phi);
            mag_field[3 * s + 1] = sin(theta) * sin(phi);
            mag_field[3 * s + 2] = cos(theta);
        }
    }

    rc = ulg_md_export_chemical_disorder(Lx, Ly, disp_xy, temp_k, 3.5, 2.0e-3, 300.0, delta_mu);
    CHECK(rc == 0, "ulg_md_export_chemical_disorder failed rc=%d", rc);
    double mu_mean = 0.0;
    for (int s = 0; s < N; ++s) mu_mean += delta_mu[s];
    CHECK(fabs(mu_mean / (double)N) < 1e-14, "delta_mu not mean-centered: mean=%.3e", mu_mean / (double)N);

    skyrmion_bdg2d_params_t bdg_p;
    memset(&bdg_p, 0, sizeof(bdg_p));
    bdg_p.Lx = Lx;
    bdg_p.Ly = Ly;
    bdg_p.t = 1.0;
    bdg_p.mu = -2.0;
    bdg_p.Delta = 0.4;
    bdg_p.J = 1.2;
    bdg_p.pbc_x = 1;
    bdg_p.pbc_y = 1;

    UlgDisorderBdgReport bdg_rep;
    rc = ulg_bdg_audit_with_md_disorder(&bdg_p, mag_field, delta_mu, &bdg_rep);
    CHECK(rc == 0, "ulg_bdg_audit_with_md_disorder failed rc=%d", rc);
    CHECK(bdg_rep.dim_bdg == 64, "Expected BdG dim=64, got %d", bdg_rep.dim_bdg);
    CHECK(bdg_rep.clean_hermiticity_err < 1e-12,
          "Clean BdG Hermiticity err=%.3e", bdg_rep.clean_hermiticity_err);
    CHECK(bdg_rep.disorder_hermiticity_err < 1e-12,
          "Disordered BdG Hermiticity err=%.3e", bdg_rep.disorder_hermiticity_err);
    CHECK(bdg_rep.disorder_rms_ev > 1e-2, "Expected nonzero disorder RMS, got %.3e", bdg_rep.disorder_rms_ev);
    CHECK(bdg_rep.ham_frobenius_shift > 0.1, "Expected nonzero BdG Frobenius shift, got %.3e", bdg_rep.ham_frobenius_shift);
    CHECK(bdg_rep.max_eval_shift > 1e-3, "Expected nonzero BdG spectral shift, got %.3e", bdg_rep.max_eval_shift);
    CHECK(bdg_rep.particle_hole_sym_err < 1e-10,
          "BdG particle-hole symmetry err=%.3e", bdg_rep.particle_hole_sym_err);

    printf("  PASS [8.1]: MoonLab Wannier90 terms=%zu herm_err=%.2e | SbNN BdG dim=%d herm_err=%.2e W_rms=%.4f eV dH_F=%.4f dE_max=%.4f ph_err=%.2e\n",
           w_rep.num_terms, w_rep.max_bloch_hermiticity_err,
           bdg_rep.dim_bdg, bdg_rep.disorder_hermiticity_err,
           bdg_rep.disorder_rms_ev, bdg_rep.ham_frobenius_shift,
           bdg_rep.max_eval_shift, bdg_rep.particle_hole_sym_err);
}

static void test_qgtl_direct_bridge(void) {
    printf("==> [Step 8.2] Direct Compiled QGTL Bridge (QWZ Chern + Bloch Spin-1/2)...\n");

    UlgQgtSurfaceResult qwz_m1, qwz_p1, qwz_p3;
    CHECK(ulg_qgtl_qwz_chern_insulator(-1.0, 48u, &qwz_m1) == QGT_SUCCESS, "QWZ m=-1 failed");
    CHECK(ulg_qgtl_qwz_chern_insulator(+1.0, 48u, &qwz_p1) == QGT_SUCCESS, "QWZ m=+1 failed");
    CHECK(ulg_qgtl_qwz_chern_insulator(+3.0, 48u, &qwz_p3) == QGT_SUCCESS, "QWZ m=+3 failed");

    CHECK(qwz_m1.chern_int == -1 && fabs(qwz_m1.chern_raw - (-1.0)) < 1e-3,
          "QWZ m=-1 expected C=-1, got raw=%.6f int=%d", qwz_m1.chern_raw, qwz_m1.chern_int);
    CHECK(qwz_p1.chern_int == +1 && fabs(qwz_p1.chern_raw - (+1.0)) < 1e-3,
          "QWZ m=+1 expected C=+1, got raw=%.6f int=%d", qwz_p1.chern_raw, qwz_p1.chern_int);
    CHECK(qwz_p3.chern_int == 0 && fabs(qwz_p3.chern_raw) < 1e-6,
          "QWZ m=+3 expected C=0, got raw=%.6f int=%d", qwz_p3.chern_raw, qwz_p3.chern_int);

    /* Peotta-Torma geometric bound: (1/2pi) int Tr(g) >= |C| */
    CHECK(qwz_m1.integrated_trace_g + 1e-6 >= fabs(qwz_m1.chern_raw), "Metric bound failed m=-1");
    CHECK(qwz_p1.integrated_trace_g + 1e-6 >= fabs(qwz_p1.chern_raw), "Metric bound failed m=+1");
    CHECK(qwz_m1.max_compose_err < 1e-5, "QGTL compose err=%.3e", qwz_m1.max_compose_err);
    CHECK(qwz_m1.max_metric_sym_err < 1e-10, "Metric sym err=%.3e", qwz_m1.max_metric_sym_err);
    CHECK(qwz_m1.max_curv_antisym_err < 1e-10, "Curv antisym err=%.3e", qwz_m1.max_curv_antisym_err);

    /* Bloch sphere spin-1/2 exact verification at theta = pi/3, phi = 0.7 */
    const double th = M_PI / 3.0;
    const double ph = 0.7;
    UlgQgtPointResult bloch_pt;
    UlgQgtSurfaceResult bloch_sph;
    CHECK(ulg_qgtl_bloch_spin_half(th, ph, 64u, 64u, &bloch_pt, &bloch_sph) == QGT_SUCCESS,
          "Bloch spin-1/2 failed");

    const double exp_g_tt = 0.25;
    const double exp_g_pp = 0.25 * sin(th) * sin(th);
    const double exp_qfi_tt = 1.0;
    const double exp_f_tp = 0.5 * sin(th);

    CHECK(fabs(bloch_pt.g_metric[0] - exp_g_tt) < 1e-8,
          "Bloch g_tt=%.10f expected %.10f", bloch_pt.g_metric[0], exp_g_tt);
    CHECK(fabs(bloch_pt.g_metric[3] - exp_g_pp) < 1e-8,
          "Bloch g_pp=%.10f expected %.10f", bloch_pt.g_metric[3], exp_g_pp);
    CHECK(fabs(bloch_pt.qfi[0] - exp_qfi_tt) < 1e-8,
          "Bloch QFI_tt=%.10f expected %.10f", bloch_pt.qfi[0], exp_qfi_tt);
    CHECK(fabs(bloch_pt.berry_curvature[1] - exp_f_tp) < 1e-8,
          "Bloch F_tp=%.10f expected %.10f", bloch_pt.berry_curvature[1], exp_f_tp);
    CHECK(bloch_pt.compose_max_err < 1e-6,
          "Bloch QGTL compose_max_err=%.3e", bloch_pt.compose_max_err);
    CHECK(fabs(bloch_sph.berry_flux - (2.0 * M_PI)) < 1e-3,
          "Bloch Berry flux=%.6f expected 2*pi=%.6f", bloch_sph.berry_flux, 2.0 * M_PI);
    CHECK(bloch_sph.chern_int == 1,
          "Bloch Chern expected +1, got %d (raw=%.6f)", bloch_sph.chern_int, bloch_sph.chern_raw);

    printf("  PASS [8.2]: QWZ C(m=-1)=%d (%.6f), C(m=+1)=%d (%.6f), C(m=+3)=%d (%.6f) | Bloch g_tt=%.6f g_pp=%.6f QFI=%.6f flux=%.6f C=%d compose_err=%.2e\n",
           qwz_m1.chern_int, qwz_m1.chern_raw,
           qwz_p1.chern_int, qwz_p1.chern_raw,
           qwz_p3.chern_int, qwz_p3.chern_raw,
           bloch_pt.g_metric[0], bloch_pt.g_metric[3],
           bloch_pt.qfi[0], bloch_sph.berry_flux,
           bloch_sph.chern_int, bloch_pt.compose_max_err);
}

static void test_noise_channel_and_libirrep_qec(void) {
    printf("==> [Step 8.3] ULG Thermal/EM -> MoonLab Lindblad -> libirrep [[72,12,6]] QEC...\n");

    /* Regime A: Quiet cryogenic environment (15 mK, low stray EM) -> below BB code threshold */
    UlgQubitThermalEmEnv env_cold = ulg_qubit_env_default_cryo();
    /* Slightly elevate stray EM so p_phys ~ 0.012 produces non-zero physical error shots while
     * staying well below BP+OSD-0 threshold for strong logical error suppression! */
    env_cold.temp_k = 0.035;
    env_cold.stray_b_tesla = 2.0e-5; /* 20 uT residual magnetic crosstalk */
    UlgPhysicalNoiseParams noise_cold;
    CHECK(ulg_noise_channel_from_env(&env_cold, &noise_cold) == 0, "Cold noise channel failed");
    CHECK(noise_cold.t2_s <= 2.0 * noise_cold.t1_s + 1e-18,
          "T2 <= 2*T1 violated: T1=%.3e T2=%.3e", noise_cold.t1_s, noise_cold.t2_s);
    CHECK(noise_cold.lindblad_trace_err < 1e-10,
          "Lindblad trace err=%.3e", noise_cold.lindblad_trace_err);
    CHECK(noise_cold.p_depol > 0.0 && noise_cold.p_zz > 0.0,
          "Expected positive physical noise channels: depol=%.3e zz=%.3e",
          noise_cold.p_depol, noise_cold.p_zz);

    /* Regime B: Hot / high-crosstalk thermal stress environment -> elevated physical error */
    UlgQubitThermalEmEnv env_hot = env_cold;
    env_hot.temp_k = 0.28;            /* 280 mK thermal excursion -> strong quasiparticle + thermal photon load */
    env_hot.joule_flux_w_m3 = 2.0e4;  /* Heavy local Joule dissipation */
    env_hot.stray_b_tesla = 8.0e-4;   /* 0.8 mT stray EM crosstalk */
    UlgPhysicalNoiseParams noise_hot;
    CHECK(ulg_noise_channel_from_env(&env_hot, &noise_hot) == 0, "Hot noise channel failed");
    CHECK(noise_hot.t2_s <= 2.0 * noise_hot.t1_s + 1e-18,
          "Hot T2 <= 2*T1 violated: T1=%.3e T2=%.3e", noise_hot.t1_s, noise_hot.t2_s);
    CHECK(noise_hot.t1_s < noise_cold.t1_s, "Hot T1 must degrade below cold T1");
    CHECK(noise_hot.t2_s < noise_cold.t2_s, "Hot T2 must degrade below cold T2");
    CHECK(noise_hot.p_phys_effective > noise_cold.p_phys_effective,
          "Hot p_phys=%.4f must exceed cold p_phys=%.4f",
          noise_hot.p_phys_effective, noise_cold.p_phys_effective);

    /* Live libirrep [[72, 12, 6]] IBM Bivariate Bicycle QEC evaluation */
    UlgQecEvalReport qec_cold, qec_hot;
    CHECK(ulg_qec_eval_bb72_under_noise(&noise_cold, 250u, 50, 0xCAFEBABE1234ULL, &qec_cold) == 0,
          "Cold QEC eval failed");
    CHECK(ulg_qec_eval_bb72_under_noise(&noise_hot, 250u, 50, 0xCAFEBABE1234ULL, &qec_hot) == 0,
          "Hot QEC eval failed");

    CHECK(qec_cold.code_n == 72 && qec_cold.code_k == 12 && qec_cold.css_orthogonality_ok == 1,
          "BB [[72,12,6]] CSS verification failed");
    CHECK(qec_cold.trials_with_errors > 10u,
          "Expected substantial physical error shots in cold regime, got %zu", qec_cold.trials_with_errors);
    CHECK(qec_cold.syndrome_match_rate >= 0.999999,
          "BP+OSD-0 must match 100%% of syndromes, got %.4f", qec_cold.syndrome_match_rate);
    CHECK(qec_hot.syndrome_match_rate >= 0.999999,
          "Hot BP+OSD-0 must match 100%% of syndromes, got %.4f", qec_hot.syndrome_match_rate);
    CHECK(qec_cold.logical_error_rate < qec_cold.p_phys_input,
          "Expected QEC logical error suppression at cold regime: p_L=%.5f >= p_phys=%.5f",
          qec_cold.logical_error_rate, qec_cold.p_phys_input);
    CHECK(qec_hot.logical_error_rate > qec_cold.logical_error_rate,
          "Expected higher logical error rate under thermal/EM excursion: hot=%.5f cold=%.5f",
          qec_hot.logical_error_rate, qec_cold.logical_error_rate);

    printf("  PASS [8.3]: Cold (T=%.3fK T1=%.1fus T2=%.1fus p_phys=%.5f -> BB72 p_L=%.5f syn_ok=%.2f%% bp=%zu osd0=%zu) | Hot (T=%.3fK T1=%.1fus T2=%.1fus p_phys=%.5f -> BB72 p_L=%.5f bp=%zu osd0=%zu)\n",
           noise_cold.t_eff_k, noise_cold.t1_s * 1e6, noise_cold.t2_s * 1e6,
           qec_cold.p_phys_input, qec_cold.logical_error_rate, qec_cold.syndrome_match_rate * 100.0,
           qec_cold.bp_converged_count, qec_cold.osd0_fallback_count,
           noise_hot.t_eff_k, noise_hot.t1_s * 1e6, noise_hot.t2_s * 1e6,
           qec_hot.p_phys_input, qec_hot.logical_error_rate,
           qec_hot.bp_converged_count, qec_hot.osd0_fallback_count);
}

static void test_rtl_physics_cosim(void) {
    printf("==> [Step 8.4] Cycle-Coupled RTL <-> ULG 3D Thermal/Strain Co-Simulation...\n");

    UlgRtlCosimConfig cfg = ulg_rtl_cosim_config_default();
    UlgRtlPhysicsCosim simA, simB;
    CHECK(ulg_rtl_cosim_init(&simA, &cfg) == 0, "simA init failed");
    CHECK(ulg_rtl_cosim_init(&simB, &cfg) == 0, "simB init failed");

    /* Reset pulse (2 cycles) */
    UlgRtlCycleTelemetry tA, tB;
    for (int cyc = 0; cyc < 2; ++cyc) {
        CHECK(ulg_rtl_cosim_step_cycle(&simA, 0, 0, 0, &tA) == 0, "reset A");
        CHECK(ulg_rtl_cosim_step_cycle(&simB, 0, 0, 0, &tB) == 0, "reset B");
    }

    /* Phase 1: Active pumping + vMTJ p-bit switching (25 cycles inside PH_S_PUMP) */
    double prev_t = cfg.t_ambient_k;
    int pump_monotone_ok = 1;
    double peak_t = cfg.t_ambient_k;
    double peak_strain = 0.0;
    double max_b_stray = 0.0;

    for (int cyc = 0; cyc < 25; ++cyc) {
        uint8_t start_pulse = (cyc == 0) ? 1u : 0u;
        CHECK(ulg_rtl_cosim_step_cycle(&simA, 1, 1, start_pulse, &tA) == 0, "pump step A");
        CHECK(ulg_rtl_cosim_step_cycle(&simB, 1, 1, start_pulse, &tB) == 0, "pump step B");

        /* Bitwise-exact deterministic repeatability between identical co-sim runs */
        CHECK(memcmp(&tA, &tB, sizeof(tA)) == 0, "Determinism mismatch at pump cycle %d", cyc);

        /* Once pump_enable activates (cycle >= 1), temperature must rise monotonically */
        if (cyc >= 1 && !(tA.hotspot_temp_k > prev_t)) {
            pump_monotone_ok = 0;
        }
        prev_t = tA.hotspot_temp_k;
        if (tA.hotspot_temp_k > peak_t) peak_t = tA.hotspot_temp_k;
        if (tA.hotspot_strain > peak_strain) peak_strain = tA.hotspot_strain;
        if (tA.stray_dipole_b_tesla > max_b_stray) max_b_stray = tA.stray_dipole_b_tesla;
    }

    CHECK(pump_monotone_ok == 1, "Hotspot temperature did not rise monotonically under active pumping");
    CHECK(peak_t > cfg.t_ambient_k + 0.5, "Expected measurable thermal rise > 0.5 K, got dT=%.4f K", peak_t - cfg.t_ambient_k);
    CHECK(peak_strain > 1e-6, "Expected measurable thermoelastic strain, got %.3e", peak_strain);
    CHECK(max_b_stray > 0.0, "Expected nonzero stray dipole magnetic field");
    CHECK(simA.total_pump_cycles >= 20u, "Expected live photonic pump_enable pulses, got %llu",
          (unsigned long long)simA.total_pump_cycles);
    CHECK(simA.total_pbit_toggles > 0u, "Expected live vMTJ p-bit switching toggles");

    /* Run FSM through WAIT/COMMIT/RETRY cycles to verify full FSM + thermal/strain detuning feedback */
    for (int cyc = 0; cyc < 40; ++cyc) {
        CHECK(ulg_rtl_cosim_step_cycle(&simA, 1, 1, 0, &tA) == 0, "wait/retry step A");
        CHECK(ulg_rtl_cosim_step_cycle(&simB, 1, 1, 0, &tB) == 0, "wait/retry step B");
        CHECK(memcmp(&tA, &tB, sizeof(tA)) == 0, "Determinism mismatch in wait/retry cycle %d", cyc);
    }

    /* Phase 2: Explicit cooldown (hold FSM in reset / laser off, p-bits idle) -> monotone cooling */
    double cool_start_t = tA.hotspot_temp_k;
    prev_t = cool_start_t;
    int cool_monotone_ok = 1;
    for (int cyc = 0; cyc < 30; ++cyc) {
        CHECK(ulg_rtl_cosim_step_cycle(&simA, 0, 0, 0, &tA) == 0, "cool step A");
        CHECK(ulg_rtl_cosim_step_cycle(&simB, 0, 0, 0, &tB) == 0, "cool step B");
        CHECK(memcmp(&tA, &tB, sizeof(tA)) == 0, "Determinism mismatch in cool cycle %d", cyc);
        if (!(tA.hotspot_temp_k < prev_t)) {
            cool_monotone_ok = 0;
        }
        prev_t = tA.hotspot_temp_k;
    }

    CHECK(cool_monotone_ok == 1, "Hotspot temperature did not cool monotonically during cooldown");
    CHECK(tA.hotspot_temp_k < cool_start_t - 0.1,
          "Expected significant cooling during cooldown: start=%.3f end=%.3f", cool_start_t, tA.hotspot_temp_k);

    printf("  PASS [8.4]: cycles=%llu pump_cycles=%llu pbit_toggles=%llu bells=%llu | T_amb=%.1fK -> T_peak=%.3fK (monotone_rise=%d) -> T_cool=%.3fK (monotone_cool=%d) | peak_strain=%.3e B_stray=%.3eT | deterministic=EXACT\n",
           (unsigned long long)simA.cycle_count,
           (unsigned long long)simA.total_pump_cycles,
           (unsigned long long)simA.total_pbit_toggles,
           (unsigned long long)simA.total_bells_committed,
           cfg.t_ambient_k, peak_t, pump_monotone_ok, tA.hotspot_temp_k, cool_monotone_ok,
           peak_strain, max_b_stray);

    ulg_rtl_cosim_free(&simA);
    ulg_rtl_cosim_free(&simB);
}

static int orthogonal_jump_state_eval(
    const double* params,
    size_t param_dim,
    size_t hilbert_dim,
    double _Complex* psi_out,
    void* user_data
) {
    (void)param_dim;
    (void)hilbert_dim;
    (void)user_data;
    if (params[0] == 0.0 && params[1] == 0.0) {
        psi_out[0] = 1.0;
        psi_out[1] = 0.0;
    } else {
        /* Strictly orthogonal to |psi0> -> |<psi0|psi_p>| == 0 <= 1e-15 */
        psi_out[0] = 0.0;
        psi_out[1] = 1.0;
    }
    return 0;
}

static void test_step8_adversarial_audits(void) {
    printf("==> [Step 8.5] Adversarial Audits (M3 Wannier, M4 FHS QGTL, H9 Noise, H8 RTL Cosim)...\n");

    /* ---- M3: Wannier90 & MD disorder validation, no partial output mutation, overflow guards ---- */
    {
        UlgCrystalStrainSpec bad_spec = ulg_crystal_strain_spec_default();
        bad_spec.soc_lambda_ev = NAN;
        CHECK(ulg_wannier_format_hr_dat_alloc(&bad_spec) == NULL, "M3: NaN soc_lambda_ev must be rejected");

        bad_spec = ulg_crystal_strain_spec_default();
        bad_spec.strain_xy = INFINITY;
        CHECK(ulg_wannier_format_hr_dat_alloc(&bad_spec) == NULL, "M3: Inf strain_xy must be rejected");

        bad_spec = ulg_crystal_strain_spec_default();
        bad_spec.temp_k = NAN;
        CHECK(ulg_wannier_format_hr_dat_alloc(&bad_spec) == NULL, "M3: NaN temp_k must be rejected");

        double disp[2 * 4] = { 0.0, 0.0, 0.01, 0.0, 0.0, 0.01, -0.01, 0.0 };
        double temp[4] = { 300.0, 305.0, 310.0, NAN };
        double out_mu[4] = { 42.0, 42.0, 42.0, 42.0 };
        CHECK(ulg_md_export_chemical_disorder(2, 2, disp, temp, 3.0, 1e-3, 300.0, out_mu) == -1,
              "M3: NaN in temp_k must fail closed");
        for (int i = 0; i < 4; ++i) {
            CHECK(out_mu[i] == 42.0, "M3: delta_mu_out[%d] mutated on failed call (got %.3f)", i, out_mu[i]);
        }
        CHECK(ulg_md_export_chemical_disorder(5000, 2, disp, temp, 3.0, 1e-3, 300.0, out_mu) == -1,
              "M3: Lx > 4096 overflow guard must fail closed");

        skyrmion_bdg2d_params_t bdg_p;
        memset(&bdg_p, 0, sizeof(bdg_p));
        bdg_p.Lx = 2; bdg_p.Ly = 2; bdg_p.t = 1.0; bdg_p.mu = -1.0; bdg_p.Delta = 0.3; bdg_p.J = 1.0;
        double mag[12] = { 0,0,1, 0,0,1, 0,0,1, 0,0,1 };
        double bad_mu[4] = { 0.1, -0.1, NAN, 0.0 };
        UlgDisorderBdgReport rep;
        CHECK(ulg_bdg_audit_with_md_disorder(&bdg_p, mag, bad_mu, &rep) == -1,
              "M3: NaN in delta_mu must fail closed in ulg_bdg_audit_with_md_disorder");
        bdg_p.Lx = 5000;
        CHECK(ulg_bdg_audit_with_md_disorder(&bdg_p, mag, out_mu, &rep) == -1,
              "M3: Lx > 4096 overflow guard must fail closed in ulg_bdg_audit_with_md_disorder");
    }

    /* ---- M4: Exact FHS QWZ Chern integer even at coarse nk = 8 + step_h & overlap guards ---- */
    {
        UlgQgtSurfaceResult c_m1, c_p1, c_p3;
        CHECK(ulg_qgtl_qwz_chern_insulator(-1.0, 8u, &c_m1) == QGT_SUCCESS, "M4: FHS QWZ nk=8 m=-1 failed");
        CHECK(ulg_qgtl_qwz_chern_insulator(+1.0, 8u, &c_p1) == QGT_SUCCESS, "M4: FHS QWZ nk=8 m=+1 failed");
        CHECK(ulg_qgtl_qwz_chern_insulator(+3.0, 8u, &c_p3) == QGT_SUCCESS, "M4: FHS QWZ nk=8 m=+3 failed");

        CHECK(c_m1.chern_int == -1 && fabs(c_m1.chern_raw - (-1.0)) < 1e-12,
              "M4: FHS QWZ nk=8 m=-1 must be exact integer -1, got %.15f", c_m1.chern_raw);
        CHECK(c_p1.chern_int == +1 && fabs(c_p1.chern_raw - (+1.0)) < 1e-12,
              "M4: FHS QWZ nk=8 m=+1 must be exact integer +1, got %.15f", c_p1.chern_raw);
        CHECK(c_p3.chern_int == 0 && fabs(c_p3.chern_raw) < 1e-12,
              "M4: FHS QWZ nk=8 m=+3 must be exact integer 0, got %.15f", c_p3.chern_raw);

        UlgQgtPointResult pt;
        CHECK(ulg_qgtl_eval_point_2d(orthogonal_jump_state_eval, NULL, 2u, 0.0, 0.0, 1e-12, &pt)
                  == QGT_ERROR_INVALID_ARGUMENT,
              "M4: step_h < 1e-10 must be rejected");
        CHECK(ulg_qgtl_eval_point_2d(orthogonal_jump_state_eval, NULL, 2u, 0.0, 0.0, 1e-5, &pt)
                  != QGT_SUCCESS,
              "M4: orthogonal phase overlap |<psi0|psi_p>| == 0 must fail closed");
    }

    /* ---- H9: Negative flux/zz rejected, Bose-Einstein small-x finite, Pauli twirl exact ---- */
    {
        UlgQubitThermalEmEnv bad_env = ulg_qubit_env_default_cryo();
        UlgPhysicalNoiseParams out_noise;
        bad_env.flux_dephase_hz_per_t = -1.0e9;
        CHECK(ulg_noise_channel_from_env(&bad_env, &out_noise) == -1,
              "H9: negative flux_dephase_hz_per_t must fail closed");

        bad_env = ulg_qubit_env_default_cryo();
        bad_env.flux_dephase_hz_per_t = NAN;
        CHECK(ulg_noise_channel_from_env(&bad_env, &out_noise) == -1,
              "H9: NaN flux_dephase_hz_per_t must fail closed");

        bad_env = ulg_qubit_env_default_cryo();
        bad_env.zz_coupling_hz_per_t = -5.0e8;
        CHECK(ulg_noise_channel_from_env(&bad_env, &out_noise) == -1,
              "H9: negative zz_coupling_hz_per_t must fail closed");

        /* Small-x Bose-Einstein regime (x_be < 1e-12) must remain finite (no Inf/NaN) */
        UlgQubitThermalEmEnv hot_be = ulg_qubit_env_default_cryo();
        hot_be.temp_k = 1.0e12;
        hot_be.t1_base_s = 1.0e6;
        hot_be.tphi_base_s = 1.0e6;
        hot_be.gate_time_s = 1.0e-22;
        hot_be.stray_b_tesla = 0.0;
        CHECK(ulg_noise_channel_from_env(&hot_be, &out_noise) == 0,
              "H9: extreme T Bose-Einstein small-x must not fail with NaN/Inf");
        CHECK(isfinite(out_noise.n_thermal) && out_noise.n_thermal > 0.0 && out_noise.n_thermal <= 1.0e12,
              "H9: n_thermal must be finite and capped, got %.3e", out_noise.n_thermal);
        CHECK(isfinite(out_noise.p_depol) && isfinite(out_noise.p_leak) && isfinite(out_noise.p_phys_effective),
              "H9: noise outputs must be finite at small-x Bose-Einstein");

        /* Pure amplitude damping limit (zero pure dephasing, zero stray B, ultra-cold):
         * verify p_depol matches Pauli-twirled AD: p_x+p_y+p_z = 0.25*p_r + 0.5*(1 - sqrt(1 - p_r)) */
        UlgQubitThermalEmEnv ad_env = ulg_qubit_env_default_cryo();
        ad_env.temp_k = 0.005;
        ad_env.joule_flux_w_m3 = 0.0;
        ad_env.stray_b_tesla = 0.0;
        ad_env.t1_base_s = 1.0e-6;
        ad_env.tphi_base_s = 1.0e6; /* negligible pure dephasing */
        ad_env.gate_time_s = 2.0e-7; /* p_relax = 1 - exp(-0.2) ~= 0.18127 */
        CHECK(ulg_noise_channel_from_env(&ad_env, &out_noise) == 0, "H9: pure AD check failed");
        double p_r = 1.0 - exp(-ad_env.gate_time_s / ad_env.t1_base_s);
        double expected_p_depol = 0.25 * p_r + 0.5 * (1.0 - sqrt(1.0 - p_r));
        CHECK(fabs(out_noise.p_depol - expected_p_depol) < 1e-4,
              "H9: Pauli-twirl AD p_depol=%.6f expected=%.6f", out_noise.p_depol, expected_p_depol);
    }

    /* ---- H8: RTL high-CFL fails closed without blow-up, moderate CFL > 16 works, distinct post-reset seeds ---- */
    {
        UlgRtlCosimConfig bad_cfg = ulg_rtl_cosim_config_default();
        UlgRtlPhysicsCosim bad_sim;
        bad_cfg.poisson_nu = 0.5;
        CHECK(ulg_rtl_cosim_init(&bad_sim, &bad_cfg) == -1, "H8: poisson_nu >= 0.5 must be rejected");

        bad_cfg = ulg_rtl_cosim_config_default();
        bad_cfg.h_sink_w_m3k = -1.0;
        CHECK(ulg_rtl_cosim_init(&bad_sim, &bad_cfg) == -1, "H8: negative h_sink must be rejected");

        bad_cfg = ulg_rtl_cosim_config_default();
        bad_cfg.alpha_th_inv_k = NAN;
        CHECK(ulg_rtl_cosim_init(&bad_sim, &bad_cfg) == -1, "H8: NaN alpha_th_inv_k must be rejected");

        bad_cfg = ulg_rtl_cosim_config_default();
        bad_cfg.nx = 10000000; bad_cfg.ny = 10000000; bad_cfg.nz = 10000000;
        CHECK(ulg_rtl_cosim_init(&bad_sim, &bad_cfg) == -1, "H8: size_t grid overflow must be rejected");

        /* Extreme CFL (> 4096 substeps) must fail closed without blowing up temp_grid_k */
        UlgRtlCosimConfig cfl_hi = ulg_rtl_cosim_config_default();
        cfl_hi.k_thermal_w_mk = 1.0e8;
        cfl_hi.dx_m = 1.0e-7;
        cfl_hi.dt_cycle_s = 1.0e-6;
        UlgRtlPhysicsCosim sim_hi;
        CHECK(ulg_rtl_cosim_init(&sim_hi, &cfl_hi) == 0, "H8: init high-CFL sim");
        UlgRtlCycleTelemetry telem_hi;
        CHECK(ulg_rtl_cosim_step_cycle(&sim_hi, 1, 1, 1, &telem_hi) == -1,
              "H8: extreme CFL exceeding 4096 substeps must fail closed (-1)");
        for (size_t i = 0u; i < sim_hi.n_cells; ++i) {
            CHECK(isfinite(sim_hi.temp_grid_k[i]) && sim_hi.temp_grid_k[i] == cfl_hi.t_ambient_k,
                  "H8: failed high-CFL step must not corrupt or blow up temp_grid_k");
        }
        ulg_rtl_cosim_free(&sim_hi);

        /* Moderate high-CFL requiring n_sub ~ 40 (> old unsafe clamp of 16) must stay stable */
        UlgRtlCosimConfig cfl_med = ulg_rtl_cosim_config_default();
        cfl_med.dt_cycle_s = 2.0e-6; /* 6.2 * 7.88e-5 * 2e-6 / 2.5e-11 ~= 39.1 -> n_sub = 40 */
        UlgRtlPhysicsCosim sim_med;
        CHECK(ulg_rtl_cosim_init(&sim_med, &cfl_med) == 0, "H8: init medium-CFL sim");
        UlgRtlCycleTelemetry telem_med;
        for (int cyc = 0; cyc < 5; ++cyc) {
            CHECK(ulg_rtl_cosim_step_cycle(&sim_med, 1, 1, (cyc == 0) ? 1u : 0u, &telem_med) == 0,
                  "H8: n_sub=40 FTCS step %d failed", cyc);
            CHECK(isfinite(telem_med.hotspot_temp_k) && telem_med.hotspot_temp_k >= cfl_med.t_ambient_k - 1.0,
                  "H8: n_sub=40 FTCS must not oscillate/blow up (T=%.3f)", telem_med.hotspot_temp_k);
        }
        ulg_rtl_cosim_free(&sim_med);

        /* Distinct post-reset vMTJ seeds: rst_n=0 -> rst_n=1 MUST NOT collapse cells to 0xC0FFEE12u */
        UlgRtlCosimConfig seed_cfg = ulg_rtl_cosim_config_default();
        seed_cfg.num_pbits = 8;
        UlgRtlPhysicsCosim sim_seed;
        CHECK(ulg_rtl_cosim_init(&sim_seed, &seed_cfg) == 0, "H8: init seed sim");
        UlgRtlCycleTelemetry ts;
        CHECK(ulg_rtl_cosim_step_cycle(&sim_seed, 0, 0, 0, &ts) == 0, "H8: reset cycle 0");
        CHECK(ulg_rtl_cosim_step_cycle(&sim_seed, 0, 0, 0, &ts) == 0, "H8: reset cycle 1");
        CHECK(ulg_rtl_cosim_step_cycle(&sim_seed, 1, 1, 0, &ts) == 0, "H8: release cycle 2");
        for (int i = 0; i < seed_cfg.num_pbits; ++i) {
            CHECK(sim_seed.pbits[i].lfsr != 0u, "H8: pbit[%d] lfsr zero after reset release", i);
            for (int j = i + 1; j < seed_cfg.num_pbits; ++j) {
                CHECK(sim_seed.pbits[i].lfsr != sim_seed.pbits[j].lfsr,
                      "H8: pbit[%d] and pbit[%d] collapsed to identical PRNG state 0x%08x",
                      i, j, sim_seed.pbits[i].lfsr);
            }
        }
        ulg_rtl_cosim_free(&sim_seed);
    }

    printf("  PASS [8.5]: All adversarial C11 audits (M3, M4 FHS nk=8 exact, H9 noise/BE/twirl, H8 CFL/vMTJ seeds) verified!\n");
}

int main(void) {
    test_wannier_and_md_disorder();
    test_qgtl_direct_bridge();
    test_noise_channel_and_libirrep_qec();
    test_rtl_physics_cosim();
    test_step8_adversarial_audits();

    if (g_failures > 0) {
        fprintf(stderr, "\nFAILED: %d assertion(s) failed in Step 8 C11 bridge suite.\n", g_failures);
        return 1;
    }
    printf("\nALL STEP 8 C11 HARDWARE CO-DESIGN BRIDGES PASSED (0 failures).\n");
    return 0;
}

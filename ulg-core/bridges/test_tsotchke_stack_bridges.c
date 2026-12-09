/**
 * @file test_tsotchke_stack_bridges.c
 * @brief Live end-to-end numerical verification suite for Phase 4 Tsotchke Stack
 *        Integration Bridges:
 *   1. MoonLab v1.4.0 (DMFT Hubbard + Peotta-Torma flat-band + QWZ Chern + Kane-Mele Z2)
 *      -> 128-byte UlgUnifiedMatRow -> live Eshkol `.esk` -> WGSL (f32 + sf64) compilation
 *   2. TensorCore 0.2.0 (`tc_so3_exp`, `tc_su2_exp`, `tc_su2_to_so3`, `tc_runtime_capabilities_get`)
 *   3. libirrep v1.4.0 (`irrep_tp_build`/`apply`, `irrep_pg_*`, `irrep_rot_*`, `irrep_wigner_D_matrix`)
 *   4. SbNN C11 (`fno_layer_*`, `fno_layer_2d_*`, `torque_net_forward`, `llg_rk4_step`)
 *      with conservation-projection pass AND forced fail-closed fallback triggers.
 */

#include "ulg_material_abi.h"
#include "ulg_quantum_materials_bridge.h"
#include "ulg_sbnn_surrogate_bridge.h"

#include "eshkol_mpm_emitter.h"

#include <assert.h>
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#ifndef M_PI
#define M_PI 3.14159265358979323846
#endif

static void test_runtime_capabilities(void) {
    printf("=== [1/4] Runtime Capabilities (MoonLab + TensorCore + libirrep) ===\n");
    UlgStackCapabilities caps;
    UlgBridgeStatus st = ulg_qm_runtime_capabilities(&caps);
    assert(st == ULG_BRIDGE_OK);
    assert(caps.moonlab_ok);
    assert(caps.tensorcore_ok);
    assert(caps.libirrep_ok);
    assert(caps.moonlab_state_dtype == 1u);
    assert(caps.tc_version_major == 0u && caps.tc_version_minor == 2u);
    assert(caps.irrep_version_major >= 1);

    printf("  MoonLab    : ABI %d.%d.%d | dtype=%u (complex128) | max_qubits=%u | flags=0x%llx\n",
           caps.moonlab_abi_major, caps.moonlab_abi_minor, caps.moonlab_abi_patch,
           caps.moonlab_state_dtype, caps.moonlab_max_qubits,
           (unsigned long long)caps.moonlab_feature_flags);
    printf("  TensorCore : v%u.%u.%u (ABI %u) | device='%s' (family=%d, unified=%d)\n",
           caps.tc_version_major, caps.tc_version_minor, caps.tc_version_patch,
           caps.tc_abi_version, caps.tc_device_name, caps.tc_device_family,
           caps.tc_unified_memory ? 1 : 0);
    printf("               known_caps=0x%llx avail_caps=0x%llx compiled_be=0x%llx avail_be=0x%llx\n",
           (unsigned long long)caps.tc_known_capability_mask,
           (unsigned long long)caps.tc_available_capability_mask,
           (unsigned long long)caps.tc_compiled_backend_mask,
           (unsigned long long)caps.tc_available_backend_mask);
    printf("  libirrep   : v%d.%d.%d ('%s')\n",
           caps.irrep_version_major, caps.irrep_version_minor, caps.irrep_version_patch,
           caps.irrep_version_str);
    printf("  PASS: runtime capabilities verified live across all 3 compiled libraries\n\n");
}

static void verify_emitted_wgsl(const char* label, const char* esk_src, int use_sf64) {
    char* wgsl = eshkol_mpm_compile_esk_to_wgsl_alloc(esk_src, use_sf64);
    assert(wgsl != NULL);
    size_t len = strlen(wgsl);
    assert(len > 20000u);
    assert(strstr(wgsl, "struct UnifiedMatRow") != NULL);
    assert(strstr(wgsl, "fn eshkol_iso_pressure") != NULL);
    assert(strstr(wgsl, "mpm_cell_reduce_p2g") != NULL);
    printf("  WGSL[%s, %s]: compiled %zu bytes cleanly via eshkol_mpm_emitter.c\n",
           label, use_sf64 ? "sf64" : "f32", len);
    free(wgsl);
}

static void test_moonlab_materials_and_eshkol_wgsl(void) {
    printf("=== [2/4] MoonLab Correlated Materials -> 128B UnifiedMatRow -> Eshkol WGSL ===\n");
    assert(sizeof(UlgUnifiedMatRow) == 128u);

    /* Regime A: Correlated topological flat-band metal/superconductor */
    UlgQuantumMaterialSpec spec_metal = ulg_quantum_material_spec_default();
    spec_metal.hubbard_u_ev = 1.2;
    spec_metal.hopping_t_ev = 1.0;
    spec_metal.inv_temp_beta_inv_ev = 20.0;
    spec_metal.qwz_mass_m = -1.0;
    spec_metal.pairing_delta_ev = 0.05;
    spec_metal.bz_nk_grid = 32u;
    spec_metal.crystal_symmetry = ULG_SYM_OH;

    UlgQuantumMaterialClosure cl_metal;
    UlgBridgeStatus st_a = ulg_qm_derive_correlated_material(&spec_metal, &cl_metal);
    assert(st_a == ULG_BRIDGE_OK);
    assert(cl_metal.dmft_quasiparticle_z > 0.30 && cl_metal.dmft_quasiparticle_z <= 1.0);
    assert(!cl_metal.dmft_is_mott_insulator);
    assert(abs(cl_metal.qwz_chern_int) == 1);
    assert(cl_metal.z2_invariant == 1);
    assert(cl_metal.superfluid_weight_geom_ev + 1e-9 >= cl_metal.superfluid_topo_bound_ev);
    assert(cl_metal.superfluid_topo_bound_ev > 0.03);
    assert(cl_metal.mat_row.em[1] > 50.0f); /* BKT flat-band T_c > 50 K for Delta=50 meV */
    assert(cl_metal.crystal_pg_order == 48);
    assert(cl_metal.stiffness_symmetry_residual < 1e-12);
    assert(cl_metal.so3_orthogonality_err < 1e-6);

    printf("  [Metal/SC Topo] U=%.2f eV t=%.2f eV: Z=%.6f docc=%.6f A(0)=%.6f E_g=%.4f eV mott=%d iters=%zu\n",
           spec_metal.hubbard_u_ev, spec_metal.hopping_t_ev,
           cl_metal.dmft_quasiparticle_z, cl_metal.dmft_double_occupancy,
           cl_metal.dmft_spectral_dos_fermi, cl_metal.dmft_spectral_gap_ev,
           cl_metal.dmft_is_mott_insulator ? 1 : 0, cl_metal.dmft_iters_used);
    printf("                  QWZ C=%d (raw=%.6f) Z2=%d | Tr[g]=%.6f Ds=%.6f eV >= bound=%.6f eV\n",
           cl_metal.qwz_chern_int, cl_metal.flatband_chern_raw, cl_metal.z2_invariant,
           cl_metal.flatband_integrated_metric, cl_metal.superfluid_weight_geom_ev,
           cl_metal.superfluid_topo_bound_ev);
    printf("                  MatRow(128B): K=%.3e Pa G=%.3e Pa sigma_e=%.3e S/m Tc=%.2f K Bc2=%.2f T\n",
           (double)cl_metal.mat_row.mech[1], (double)cl_metal.mat_row.mech[2],
           (double)cl_metal.mat_row.em[0], (double)cl_metal.mat_row.em[1],
           (double)cl_metal.mat_row.em[2]);
    printf("                  Oh(|G|=%d) stiffness sym residual=%.3e | SO3 ortho err=%.3e\n",
           cl_metal.crystal_pg_order, cl_metal.stiffness_symmetry_residual,
           cl_metal.so3_orthogonality_err);

    /* Regime B: Strongly correlated trivial Mott insulator (U >> 2D) */
    UlgQuantumMaterialSpec spec_mott = ulg_quantum_material_spec_default();
    spec_mott.hubbard_u_ev = 8.0;
    spec_mott.hopping_t_ev = 1.0;
    spec_mott.inv_temp_beta_inv_ev = 20.0;
    spec_mott.qwz_mass_m = -3.0;          /* Trivial C = 0 */
    spec_mott.kane_mele_lambda_v_ev = 2.5;/* Trivial Z2 = 0 */
    spec_mott.pairing_delta_ev = 0.01;
    spec_mott.bz_nk_grid = 32u;
    spec_mott.crystal_symmetry = ULG_SYM_D6;

    UlgQuantumMaterialClosure cl_mott;
    UlgBridgeStatus st_b = ulg_qm_derive_correlated_material(&spec_mott, &cl_mott);
    assert(st_b == ULG_BRIDGE_OK);
    assert(cl_mott.dmft_quasiparticle_z < 0.15);
    assert(cl_mott.dmft_is_mott_insulator);
    assert(cl_mott.dmft_spectral_gap_ev > 3.0);
    assert(cl_mott.qwz_chern_int == 0);
    assert(cl_mott.z2_invariant == 0);
    assert(cl_mott.mat_row.em[0] < 1e-4f * cl_metal.mat_row.em[0]);
    assert(cl_mott.crystal_pg_order == 12);
    assert(cl_mott.stiffness_symmetry_residual < 1e-12);

    printf("  [Mott Insul.  ] U=%.2f eV t=%.2f eV: Z=%.6f docc=%.6f A(0)=%.6f E_g=%.4f eV mott=%d iters=%zu\n",
           spec_mott.hubbard_u_ev, spec_mott.hopping_t_ev,
           cl_mott.dmft_quasiparticle_z, cl_mott.dmft_double_occupancy,
           cl_mott.dmft_spectral_dos_fermi, cl_mott.dmft_spectral_gap_ev,
           cl_mott.dmft_is_mott_insulator ? 1 : 0, cl_mott.dmft_iters_used);
    printf("                  QWZ C=%d (raw=%.6f) Z2=%d | sigma_e=%.3e S/m (ratio vs metal=%.3e)\n",
           cl_mott.qwz_chern_int, cl_mott.flatband_chern_raw, cl_mott.z2_invariant,
           (double)cl_mott.mat_row.em[0],
           (double)cl_mott.mat_row.em[0] / (double)cl_metal.mat_row.em[0]);

    /* Live compilation of emitted .esk constitutive overrides into WGSL (f32 + sf64) */
    assert(strcmp(cl_metal.eshkol_law_source, cl_mott.eshkol_law_source) != 0);
    verify_emitted_wgsl("metal-topo", cl_metal.eshkol_law_source, 0);
    verify_emitted_wgsl("metal-topo", cl_metal.eshkol_law_source, 1);
    verify_emitted_wgsl("mott-insul", cl_mott.eshkol_law_source, 0);
    verify_emitted_wgsl("mott-insul", cl_mott.eshkol_law_source, 1);

    /* Pro Audit #8 regression: NaN rotation_omega & invalid bare params MUST fail closed */
    {
        UlgQuantumMaterialSpec bad_spec = ulg_quantum_material_spec_default();
        bad_spec.rotation_omega[1] = NAN;
        UlgQuantumMaterialClosure bad_cl;
        assert(ulg_qm_derive_correlated_material(&bad_spec, &bad_cl) == ULG_BRIDGE_ERR_INVALID_ARG);
    }

    printf("  PASS: MoonLab quantum closures packed into 128B UnifiedMatRow & compiled live to WGSL\n\n");
}

static void test_tensorcore_and_libirrep_symmetry(void) {
    printf("=== [3/4] TensorCore SO(3)/SU(2) + libirrep CG Tensor Product & Point Groups ===\n");
    /* Asymmetric raw stress tensor (Pa) with deliberate antisymmetric couple-stress */
    const double raw_stress[9] = {
         1.20e8,  3.50e7, -1.80e7,
        -1.50e7,  0.80e8,  2.20e7,
         2.40e7,  1.40e7,  2.10e8
    };
    const float omega[3] = { 0.42f, -0.71f, 0.58f };

    const UlgCrystalSymmetryGroup groups[4] = {
        ULG_SYM_SO3_ISOTROPIC, ULG_SYM_OH, ULG_SYM_D6, ULG_SYM_C4V
    };
    const char* names[4] = { "SO(3)-iso", "Oh-cubic", "D6-hex", "C4v-tet" };

    for (int g = 0; g < 4; ++g) {
        UlgSymmetryProjectionResult res;
        UlgBridgeStatus st = ulg_qm_symmetry_project_stress(raw_stress, omega, groups[g], &res);
        assert(st == ULG_BRIDGE_OK);
        assert(res.irrep_rot_valid);
        assert(res.so3_ortho_err < 1e-6);
        assert(fabs(res.so3_det - 1.0) < 1e-6);
        assert(res.su2_double_cover_err < 1e-5);
        assert(res.tc_vs_irrep_rot_err < 1e-5);
        assert(res.irrep_tp_num_paths == 2);
        assert(fabs(res.irrep_iso_scalar_l0) > 1.0e8); /* non-trivial l=0e hydrostatic invariant */
        if (groups[g] != ULG_SYM_OH) {
            double l2_norm = 0.0;
            for (int k = 0; k < 5; ++k) l2_norm += res.irrep_dev_l2[k] * res.irrep_dev_l2[k];
            assert(sqrt(l2_norm) > 1.0e7); /* non-trivial l=2e deviatoric quadrupole */
        }
        assert(res.equivariance_l0_err < 1e-12);
        assert(res.equivariance_l2_err < 1e-12);
        assert(res.antisym_removed_norm > 1.0e7);
        assert(res.pg_invariance_err < 1e-12);

        /* Verify symmetry of projected Cauchy stress */
        for (int i = 0; i < 3; ++i) {
            for (int j = 0; j < 3; ++j) {
                assert(fabs(res.stress_projected_3x3[3 * i + j] -
                            res.stress_projected_3x3[3 * j + i]) < 1e-6);
            }
        }
        /* Oh cubic must reduce any 2nd-rank tensor to isotropic scalar * I */
        if (groups[g] == ULG_SYM_OH) {
            assert(res.pg_order == 48);
            double tr3 = (res.stress_projected_3x3[0] + res.stress_projected_3x3[4] +
                          res.stress_projected_3x3[8]) / 3.0;
            assert(fabs(res.stress_projected_3x3[0] - tr3) < 1e-6);
            assert(fabs(res.stress_projected_3x3[4] - tr3) < 1e-6);
            assert(fabs(res.stress_projected_3x3[8] - tr3) < 1e-6);
            assert(fabs(res.stress_projected_3x3[1]) < 1e-6);
        }
        /* D6 & C4v must enforce s_xx == s_yy while preserving uniaxial s_zz != s_xx */
        if (groups[g] == ULG_SYM_D6 || groups[g] == ULG_SYM_C4V) {
            assert(fabs(res.stress_projected_3x3[0] - res.stress_projected_3x3[4]) < 1e-6);
            assert(fabs(res.stress_projected_3x3[8] - res.stress_projected_3x3[0]) > 1.0e7);
        }

        printf("  [%9s |G|=%2d] ortho=%.2e det=%.7f su2_err=%.2e tc_vs_irrep=%.2e "
               "equiv(l0=%.2e, l2=%.2e) pg_inv=%.2e\n",
               names[g], res.pg_order, res.so3_ortho_err, res.so3_det,
               res.su2_double_cover_err, res.tc_vs_irrep_rot_err,
               res.equivariance_l0_err, res.equivariance_l2_err, res.pg_invariance_err);
    }
    printf("  PASS: TensorCore SO(3)/SU(2) + libirrep CG & crystal point-group symmetry verified\n\n");
}

static void test_sbnn_surrogate_and_gate(void) {
    printf("=== [4/4] SbNN FNO 1D/2D + TorqueNet + LLG RK4 + Fail-Closed Conservation Gate ===\n");

    /* --- 4A. 1D FNO Fit + Conservation Projection PASS + Forced Fail-Closed Fallback --- */
    const int n = 64;
    const int modes = 16;
    const int n_train = 16;
    const double rho_ref = 1.225;
    const double c_sound = 340.0;
    const double phase_shift = 2.0 * M_PI * 2.0 / (double)n; /* exact 2-cell periodic advection */

    UlgFno1dSurrogate* fno1d = ulg_sbnn_fno1d_create(n, modes);
    assert(fno1d != NULL);

    double* rho_in_b  = (double*)malloc((size_t)(n_train * n) * sizeof(double));
    double* rho_out_b = (double*)malloc((size_t)(n_train * n) * sizeof(double));
    double* mom_in_b  = (double*)malloc((size_t)(n_train * n) * sizeof(double));
    double* mom_out_b = (double*)malloc((size_t)(n_train * n) * sizeof(double));
    assert(rho_in_b && rho_out_b && mom_in_b && mom_out_b);

    for (int s = 0; s < n_train; ++s) {
        double amp1 = 0.05 + 0.005 * (double)s;
        double amp2 = 0.02 * cos(0.4 * (double)s);
        double ph   = 0.37 * (double)s;
        for (int i = 0; i < n; ++i) {
            double x  = 2.0 * M_PI * (double)i / (double)n;
            double x2 = x - phase_shift;
            rho_in_b[s * n + i]  = rho_ref + amp1 * sin(x + ph) + amp2 * cos(2.0 * x - ph);
            rho_out_b[s * n + i] = rho_ref + amp1 * sin(x2 + ph) + amp2 * cos(2.0 * x2 - ph);
            mom_in_b[s * n + i]  = 12.0 * rho_in_b[s * n + i] + 4.0 * sin(x + ph);
            mom_out_b[s * n + i] = 12.0 * rho_out_b[s * n + i] + 4.0 * sin(x2 + ph);
        }
    }
    assert(ulg_sbnn_fno1d_fit(fno1d, rho_in_b, rho_out_b, mom_in_b, mom_out_b, n_train, 1e-10) == 0);

    double rho_test[64], mom_test[64], rho_exact[64], mom_exact[64], rho_pred[64], mom_pred[64];
    for (int i = 0; i < n; ++i) {
        double x  = 2.0 * M_PI * (double)i / (double)n;
        double x2 = x - phase_shift;
        rho_test[i]  = rho_ref + 0.08 * sin(x + 1.1) - 0.015 * cos(2.0 * x + 0.4);
        rho_exact[i] = rho_ref + 0.08 * sin(x2 + 1.1) - 0.015 * cos(2.0 * x2 + 0.4);
        mom_test[i]  = 12.0 * rho_test[i] + 4.0 * sin(x + 1.1);
        mom_exact[i] = 12.0 * rho_exact[i] + 4.0 * sin(x2 + 1.1);
    }

    UlgSurrogateGateConfig gcfg;
    memset(&gcfg, 0, sizeof(gcfg));
    gcfg.eps_energy = 1e-3;
    gcfg.eps_sample = 1e-3;
    gcfg.sound_speed = c_sound;
    gcfg.rho_ref = rho_ref;
    gcfg.energy_exact_ref = 0.0;
    gcfg.sample_stride = 4u;

    UlgSurrogateGateReport rep_pass;
    UlgSurrogateGateDecision dec_pass = ulg_sbnn_fno1d_predict_gated(
        fno1d, rho_test, mom_test, rho_exact, mom_exact, &gcfg, rho_pred, mom_pred, &rep_pass
    );
    assert(dec_pass == ULG_SURROGATE_ACCEPT);
    assert(rep_pass.rel_mass_err < 1e-14);
    assert(rep_pass.rel_mom_err < 1e-13);
    assert(rep_pass.rel_energy_err < 1e-3);
    assert(rep_pass.sample_rel_l2_err < 1e-3);
    assert(rep_pass.samples_checked == 16u);

    printf("  [FNO-1D PASS  ] decision=%s | dM/M0=%.2e dP/P0=%.2e dE/E0=%.2e sample_L2=%.2e (n=%zu)\n",
           ulg_surrogate_decision_string(dec_pass),
           rep_pass.rel_mass_err, rep_pass.rel_mom_err, rep_pass.rel_energy_err,
           rep_pass.sample_rel_l2_err, rep_pass.samples_checked);

    /* Force energy violation by perturbing spectral weights 1.35x -> MUST fail closed! */
    for (int k = 1; k < fno1d->mom_op->num_modes; ++k) {
        fno1d->mom_op->weights[k] *= 1.35;
    }
    const double sentinel = -999999.0;
    for (int i = 0; i < n; ++i) { rho_pred[i] = sentinel; mom_pred[i] = sentinel; }

    UlgSurrogateGateReport rep_fail;
    UlgSurrogateGateDecision dec_fail = ulg_sbnn_fno1d_predict_gated(
        fno1d, rho_test, mom_test, NULL, NULL, &gcfg, rho_pred, mom_pred, &rep_fail
    );
    assert(dec_fail == ULG_SURROGATE_FALLBACK_EXACT);
    assert((rep_fail.reject_flags & ULG_REJECT_ENERGY_RESIDUAL) != 0u);
    assert(rho_pred[0] == sentinel && mom_pred[0] == sentinel); /* fail-closed: untouched! */

    printf("  [FNO-1D FALLBK] decision=%s | dE/E0=%.3e > eps=%.1e | flags=0x%x (output untouched)\n",
           ulg_surrogate_decision_string(dec_fail),
           rep_fail.rel_energy_err, gcfg.eps_energy, rep_fail.reject_flags);

    /* NaN injection MUST also fail closed */
    double rho_nan[64];
    memcpy(rho_nan, rho_test, sizeof(rho_nan));
    rho_nan[7] = NAN;
    UlgSurrogateGateReport rep_nan;
    UlgSurrogateGateDecision dec_nan = ulg_sbnn_fno1d_predict_gated(
        fno1d, rho_nan, mom_test, NULL, NULL, &gcfg, rho_pred, mom_pred, &rep_nan
    );
    assert(dec_nan == ULG_SURROGATE_FALLBACK_EXACT);
    assert((rep_nan.reject_flags & ULG_REJECT_NON_FINITE) != 0u);

    /* Pro Audit #2/#9 regression: NaN cfg->eps_energy -> ERR_INVALID; NaN exact sample -> FALLBACK */
    {
        UlgSurrogateGateConfig bad_cfg = gcfg;
        bad_cfg.eps_energy = NAN;
        UlgSurrogateGateReport rep_inv;
        assert(ulg_sbnn_fno1d_predict_gated(
            fno1d, rho_test, mom_test, NULL, NULL, &bad_cfg, rho_pred, mom_pred, &rep_inv
        ) == ULG_SURROGATE_ERR_INVALID);

        double rho_ex_nan[64];
        memcpy(rho_ex_nan, rho_exact, sizeof(rho_ex_nan));
        rho_ex_nan[4] = NAN;
        UlgSurrogateGateReport rep_snan;
        assert(ulg_sbnn_fno1d_predict_gated(
            fno1d, rho_test, mom_test, rho_ex_nan, mom_exact, &gcfg, rho_pred, mom_pred, &rep_snan
        ) == ULG_SURROGATE_FALLBACK_EXACT);
        assert((rep_snan.reject_flags & ULG_REJECT_NON_FINITE) != 0u);
    }

    free(rho_in_b); free(rho_out_b); free(mom_in_b); free(mom_out_b);
    ulg_sbnn_fno1d_free(fno1d);

    /* --- 4B. 2D FNO Spectral Convolution Pass + 1e200 Overflow Fail-Closed Gate --- */
    UlgFno2dSurrogate* fno2d = ulg_sbnn_fno2d_create(16, 16, 4, 4);
    assert(fno2d != NULL);
    double field2d_in[256], field2d_out[256];
    for (int ix = 0; ix < 16; ++ix) {
        for (int iy = 0; iy < 16; ++iy) {
            double x = 2.0 * M_PI * (double)ix / 16.0;
            double y = 2.0 * M_PI * (double)iy / 16.0;
            field2d_in[ix * 16 + iy] = 2.0 + 0.5 * sin(x) * cos(y) + 0.25 * cos(2.0 * x - y);
        }
    }
    UlgSurrogateGateReport rep2d;
    UlgSurrogateGateDecision dec2d = ulg_sbnn_fno2d_predict_gated(
        fno2d, field2d_in, 1e-9, field2d_out, &rep2d
    );
    assert(dec2d == ULG_SURROGATE_ACCEPT);
    assert(rep2d.rel_mass_err < 1e-13);
    assert(rep2d.rel_energy_err < 1e-10);
    printf("  [FNO-2D PASS  ] decision=%s | 16x16 dM/M0=%.2e dE/E0=%.2e\n",
           ulg_surrogate_decision_string(dec2d), rep2d.rel_mass_err, rep2d.rel_energy_err);

    /* Pro Audit #2 regression: 1e200 square-overflow (l2_in = Inf, Inf - Inf = NaN) MUST fail closed! */
    {
        double huge_in[256], huge_out[256];
        for (int i = 0; i < 256; ++i) { huge_in[i] = 1.0e200; huge_out[i] = -77.0; }
        UlgSurrogateGateReport rep_ovf;
        UlgSurrogateGateDecision dec_ovf = ulg_sbnn_fno2d_predict_gated(
            fno2d, huge_in, 1e-3, huge_out, &rep_ovf
        );
        assert(dec_ovf == ULG_SURROGATE_FALLBACK_EXACT);
        assert((rep_ovf.reject_flags & ULG_REJECT_NON_FINITE) != 0u);
        assert(huge_out[0] == -77.0);
    }
    ulg_sbnn_fno2d_free(fno2d);

    /* --- 4C. Spintronic 9-Term SO(3)-Covariant TorqueNet + LLG RK4 --- */
    int *esrc = NULL, *edst = NULL, num_edges = 0;
    double* evec = NULL;
    assert(torque_net_build_grid(4, 4, 1, &esrc, &edst, &evec, &num_edges) == 0);
    torque_net_graph_t graph;
    graph.num_nodes = 16;
    graph.num_edges = num_edges;
    graph.edge_src = esrc;
    graph.edge_dst = edst;
    graph.edge_vec = evec;

    double spins[48];
    for (int i = 0; i < 16; ++i) {
        double theta = 0.65 + 0.12 * sin((double)i * 0.9);
        double phi   = 0.45 * (double)i;
        spins[3 * i + 0] = sin(theta) * cos(phi);
        spins[3 * i + 1] = sin(theta) * sin(phi);
        spins[3 * i + 2] = cos(theta);
    }

    UlgSpinSurrogateConfig scfg;
    memset(&scfg, 0, sizeof(scfg));
    scfg.torque_params.w0 = 0.30;  /* t-even: will be zeroed by enforce_t_odd */
    scfg.torque_params.w1 = 0.25;  /* DMI axial t-odd */
    scfg.torque_params.w2 = -0.20; /* t-even: will be zeroed */
    scfg.torque_params.w3 = 0.05;  /* cubic t-odd */
    scfg.torque_params.w4 = 2.00;  /* Heisenberg exchange t-odd */
    scfg.torque_params.w6 = 0.10;  /* L=2 biquadratic t-odd */
    scfg.torque_params.w8 = 0.15;  /* L=2 dipolar t-odd */
    scfg.torque_params.r_cut = 1.5;
    scfg.torque_params.radial_order = 6.0;
    scfg.gamma = 1.760859644e11;
    scfg.alpha = 0.08;
    scfg.dt = 2.0e-13;
    scfg.b_ext[0] = 0.0; scfg.b_ext[1] = 0.0; scfg.b_ext[2] = 1.5;
    scfg.n_steps = 50;
    scfg.eps_energy = 1e-6;
    scfg.enforce_t_odd = true;

    UlgSpinSurrogateReport srep;
    UlgSurrogateGateDecision sdec = ulg_sbnn_spin_step_gated(&graph, &scfg, spins, &srep);
    assert(sdec == ULG_SURROGATE_ACCEPT);
    assert(srep.max_unit_spin_err < 1e-14);
    assert(srep.so3_equivariance_residual < 1e-12);
    assert(srep.time_reversal_residual < 1e-12);
    assert(srep.energy_after < srep.energy_before);
    assert(srep.avg_mz_after > srep.avg_mz_before);

    printf("  [LLG+TQ PASS  ] decision=%s | max|||S||-1|=%.2e | SO3_eq=%.2e T_rev=%.2e\n",
           ulg_surrogate_decision_string(sdec),
           srep.max_unit_spin_err, srep.so3_equivariance_residual, srep.time_reversal_residual);
    printf("                  E: %.6f -> %.6f (dE/E0=%.4e) | <mz>: %.4f -> %.4f\n",
           srep.energy_before, srep.energy_after, srep.rel_energy_change,
           srep.avg_mz_before, srep.avg_mz_after);

    /* Force energy-increase failure via unphysical negative damping -> MUST fail closed! */
    double spins_saved[48];
    memcpy(spins_saved, spins, sizeof(spins_saved));
    scfg.alpha = -0.25;
    UlgSpinSurrogateReport srep_bad;
    UlgSurrogateGateDecision sdec_bad = ulg_sbnn_spin_step_gated(&graph, &scfg, spins, &srep_bad);
    assert(sdec_bad == ULG_SURROGATE_FALLBACK_EXACT);
    assert((srep_bad.reject_flags & ULG_REJECT_ENERGY_INCREASE) != 0u);
    assert(memcmp(spins, spins_saved, sizeof(spins)) == 0); /* untouched on fallback */

    printf("  [LLG+TQ FALLBK] decision=%s | anti-damped dE/E0=+%.4e | flags=0x%x (spins preserved)\n",
           ulg_surrogate_decision_string(sdec_bad),
           srep_bad.rel_energy_change, srep_bad.reject_flags);

    /* Pro Audit #2 regression: NaN spin eps_energy MUST return ERR_INVALID */
    {
        UlgSpinSurrogateConfig nan_scfg = scfg;
        nan_scfg.eps_energy = NAN;
        UlgSpinSurrogateReport srep_inv;
        assert(ulg_sbnn_spin_step_gated(&graph, &nan_scfg, spins, &srep_inv) == ULG_SURROGATE_ERR_INVALID);
    }

    free(esrc); free(edst); free(evec);
    printf("  PASS: SbNN FNO 1D/2D + TorqueNet + LLG RK4 + fail-closed gates verified live\n\n");
}

int main(void) {
    printf("=========================================================================\n");
    printf(" ULG 2.0 Phase 4 — Real Compiled Tsotchke Stack Integration Verification\n");
    printf("=========================================================================\n\n");

    test_runtime_capabilities();
    test_moonlab_materials_and_eshkol_wgsl();
    test_tensorcore_and_libirrep_symmetry();
    test_sbnn_surrogate_and_gate();

    printf("=========================================================================\n");
    printf(" ALL PHASE 4 REAL STACK BRIDGE TESTS PASSED (ZERO STUBS, ZERO WARNINGS)\n");
    printf("=========================================================================\n");
    return 0;
}

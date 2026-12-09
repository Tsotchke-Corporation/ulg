/**
 * @file test_ulg_world_c.c
 * @brief Comprehensive C11 verification suite for `libulg_core`.
 */

#define _DARWIN_C_SOURCE 1

#include "ulg_world_abi.h"
#include "tensorcore/determinism.h"
#include "tensorcore/device.h"
#include "tensorcore/status.h"

#include <ctype.h>
#include <math.h>
#include <stdbool.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>

#define CHECK(cond, msg)                                                                  \
    do {                                                                                  \
        if (!(cond)) {                                                                    \
            fprintf(stderr, "FAIL [%s:%d]: %s\n", __FILE__, __LINE__, (msg));             \
            return 1;                                                                     \
        }                                                                                 \
    } while (0)

static double rel_err(double a, double b) {
    double denom = fmax(fmax(fabs(a), fabs(b)), 1e-12);
    return fabs(a - b) / denom;
}

static bool is_hex64(const char* s) {
    if (!s || strlen(s) != 64u) return false;
    for (size_t i = 0u; i < 64u; ++i) {
        if (!isxdigit((unsigned char)s[i])) return false;
    }
    return true;
}

/* Populate a well-conditioned 3D multi-particle quench & shear state inside the interior. */
static ulg_status_t seed_quench_particles(ulg_world_t* w, uint32_t n) {
    double*   px  = (double*)calloc(n, sizeof(double));
    double*   py  = (double*)calloc(n, sizeof(double));
    double*   pz  = (double*)calloc(n, sizeof(double));
    double*   vx  = (double*)calloc(n, sizeof(double));
    double*   vy  = (double*)calloc(n, sizeof(double));
    double*   vz  = (double*)calloc(n, sizeof(double));
    double*   m   = (double*)calloc(n, sizeof(double));
    double*   h   = (double*)calloc(n, sizeof(double));
    double*   T   = (double*)calloc(n, sizeof(double));
    double*   J   = (double*)calloc(n, sizeof(double));
    uint32_t* mid = (uint32_t*)calloc(n, sizeof(uint32_t));
    if (!px || !py || !pz || !vx || !vy || !vz || !m || !h || !T || !J || !mid) {
        free(px); free(py); free(pz); free(vx); free(vy); free(vz);
        free(m); free(h); free(T); free(J); free(mid);
        return ULG_ERR_OOM;
    }

    UlgUnifiedMatRow row0;
    ulg_status_t rst = ulg_world_get_material_row(w, 0u, &row0);
    if (rst != ULG_OK) {
        free(px); free(py); free(pz); free(vx); free(vy); free(vz);
        free(m); free(h); free(T); free(J); free(mid);
        return rst;
    }
    double cp0 = (double)row0.thermo[2];

    for (uint32_t i = 0u; i < n; ++i) {
        uint32_t ix = i % 2u;
        uint32_t iy = (i / 2u) % 2u;
        uint32_t iz = (i / 4u);
        px[i]  = 0.36 + 0.09 * (double)ix + 0.013 * (double)iy;
        py[i]  = 0.38 + 0.08 * (double)iy + 0.011 * (double)iz;
        pz[i]  = 0.40 + 0.07 * (double)iz + 0.009 * (double)ix;
        vx[i]  = 0.25 * ((double)ix - 0.5) + 0.15 * ((double)iy - 0.5);
        vy[i]  = -0.20 * ((double)iz - 0.5) + 0.12 * ((double)ix - 0.5);
        vz[i]  = 0.18 * ((double)iy - 0.5);
        m[i]   = 0.04 + 0.005 * (double)(i % 3u);
        T[i]   = 320.0 + 140.0 * (double)ix + 80.0 * (double)iy + 45.0 * (double)iz;
        h[i]   = cp0 * T[i];
        J[i]   = 0.992 + 0.004 * (double)ix - 0.003 * (double)iy + 0.002 * (double)iz;
        mid[i] = 0u;
    }

    ulg_particle_soa_view_t view;
    memset(&view, 0, sizeof(view));
    view.count       = n;
    view.capacity    = n;
    view.pos_x       = px;
    view.pos_y       = py;
    view.pos_z       = pz;
    view.vel_x       = vx;
    view.vel_y       = vy;
    view.vel_z       = vz;
    view.mass        = m;
    view.enthalpy    = h;
    view.temperature = T;
    view.J           = J;
    view.material_id = mid;

    ulg_status_t st = ulg_world_set_particles(w, &view);
    free(px); free(py); free(pz); free(vx); free(vy); free(vz);
    free(m); free(h); free(T); free(J); free(mid);
    return st;
}

static double eval_scalar_loss(
    const ulg_world_t* w,
    const double* dL_dpos,
    const double* dL_dvel
) {
    ulg_particle_soa_view_t v;
    if (ulg_world_get_particles(w, &v) != ULG_OK) return NAN;
    double L = 0.0;
    for (uint32_t p = 0u; p < v.count; ++p) {
        L += dL_dpos[3u * p + 0] * v.pos_x[p] +
             dL_dpos[3u * p + 1] * v.pos_y[p] +
             dL_dpos[3u * p + 2] * v.pos_z[p] +
             dL_dvel[3u * p + 0] * v.vel_x[p] +
             dL_dvel[3u * p + 1] * v.vel_y[p] +
             dL_dvel[3u * p + 2] * v.vel_z[p];
    }
    return L;
}

static bool tc_sha256_bytes(tc_context* ctx, const void* data, size_t len, uint8_t out_digest[32]) {
    if (!ctx || !data || len == 0u || !out_digest) return false;
    long ps_raw = sysconf(_SC_PAGESIZE);
    size_t page_size = (ps_raw > 0) ? (size_t)ps_raw : 16384u;
    size_t padded = ((len + page_size - 1u) / page_size) * page_size;
    if (padded == 0u) padded = page_size;
    void* aligned = NULL;
    if (posix_memalign(&aligned, page_size, padded) != 0 || !aligned) return false;
    memset(aligned, 0, padded);
    memcpy(aligned, data, len);
    tc_buffer* tbuf = NULL;
    tc_status_t st = tc_buffer_from_ptr(ctx, aligned, padded, &tbuf);
    if (st != TC_OK || !tbuf) {
        free(aligned);
        return false;
    }
    st = tc_buffer_sha256(tbuf, 0u, len, out_digest, NULL);
    (void)tc_buffer_free(ctx, tbuf);
    free(aligned);
    return st == TC_OK;
}

int main(void) {
    printf("=== libulg_core C11 ABI Verification Suite ===\n");

    /* 0. H1: Pre-initialize TensorCore in this process BEFORE any libulg_core call */
    tc_context* pre_tc = NULL;
    {
        tc_status_t tc_st = tc_init(&pre_tc);
        CHECK((tc_st == TC_OK || tc_st == TC_ERR_ALREADY_INITIALIZED) && pre_tc != NULL,
              "Pre-init tc_init failed");
    }
    printf("[PASS] 0. H1 TensorCore pre-initialized before libulg_core usage\n");

    /* 1. ABI version, struct_size mismatch, grid overflow & config isfinite guards */
    CHECK(ulg_world_abi_version() == ULG_WORLD_ABI_VERSION, "ABI version constant mismatch");
    {
        ulg_world_config_t bad_ver;
        ulg_world_config_init(&bad_ver);
        bad_ver.abi_version = 0x00010000u;
        ulg_world_t* w_bad = NULL;
        CHECK(ulg_world_create(&bad_ver, &w_bad) == ULG_ERR_ABI_MISMATCH,
              "Wrong ABI version must return ULG_ERR_ABI_MISMATCH");
        CHECK(w_bad == NULL, "out_world must stay NULL on ABI mismatch");

        ulg_world_config_t bad_sz;
        ulg_world_config_init(&bad_sz);
        bad_sz.struct_size = (uint32_t)(sizeof(ulg_world_config_t) - 4u);
        CHECK(ulg_world_create(&bad_sz, &w_bad) == ULG_ERR_ABI_MISMATCH,
              "Wrong struct_size must return ULG_ERR_ABI_MISMATCH");

        /* H5: grid dimension cap (> 512), G > 16777216, and uint32/size_t overflow rejection */
        ulg_world_config_t bad_grid;
        ulg_world_config_init(&bad_grid);
        bad_grid.enable_moonlab_materials = 0u;
        bad_grid.grid_nx = 513u;
        CHECK(ulg_world_create(&bad_grid, &w_bad) == ULG_ERR_INVALID_ARG,
              "grid_nx > 512 must return ULG_ERR_INVALID_ARG");

        ulg_world_config_init(&bad_grid);
        bad_grid.enable_moonlab_materials = 0u;
        bad_grid.grid_nx = 512u;
        bad_grid.grid_ny = 512u;
        bad_grid.grid_nz = 512u;
        CHECK(ulg_world_create(&bad_grid, &w_bad) == ULG_ERR_INVALID_ARG,
              "G > 16777216 must return ULG_ERR_INVALID_ARG");

        ulg_world_config_init(&bad_grid);
        bad_grid.enable_moonlab_materials = 0u;
        bad_grid.grid_nx = 0x1000000u;
        bad_grid.grid_ny = 0x1000000u;
        bad_grid.grid_nz = 6u;
        CHECK(ulg_world_create(&bad_grid, &w_bad) == ULG_ERR_INVALID_ARG,
              "Overflowing grid_nx*grid_ny*grid_nz must return ULG_ERR_INVALID_ARG");

        /* H5: NaN/Inf on moonlab_* config double fields */
        ulg_world_config_t bad_ml;
        ulg_world_config_init(&bad_ml);
        bad_ml.enable_moonlab_materials = 0u;
        bad_ml.moonlab_hubbard_u_ev = NAN;
        CHECK(ulg_world_create(&bad_ml, &w_bad) == ULG_ERR_INVALID_ARG,
              "NaN moonlab_hubbard_u_ev must fail");
        ulg_world_config_init(&bad_ml);
        bad_ml.enable_moonlab_materials = 0u;
        bad_ml.moonlab_hopping_t_ev = INFINITY;
        CHECK(ulg_world_create(&bad_ml, &w_bad) == ULG_ERR_INVALID_ARG,
              "Inf moonlab_hopping_t_ev must fail");
        ulg_world_config_init(&bad_ml);
        bad_ml.enable_moonlab_materials = 0u;
        bad_ml.moonlab_beta_inv_ev = NAN;
        CHECK(ulg_world_create(&bad_ml, &w_bad) == ULG_ERR_INVALID_ARG,
              "NaN moonlab_beta_inv_ev must fail");
        ulg_world_config_init(&bad_ml);
        bad_ml.enable_moonlab_materials = 0u;
        bad_ml.moonlab_qwz_mass_m = -INFINITY;
        CHECK(ulg_world_create(&bad_ml, &w_bad) == ULG_ERR_INVALID_ARG,
              "-Inf moonlab_qwz_mass_m must fail");
        ulg_world_config_init(&bad_ml);
        bad_ml.enable_moonlab_materials = 0u;
        bad_ml.moonlab_pairing_delta_ev = NAN;
        CHECK(ulg_world_create(&bad_ml, &w_bad) == ULG_ERR_INVALID_ARG,
              "NaN moonlab_pairing_delta_ev must fail");
        ulg_world_config_init(&bad_ml);
        bad_ml.enable_moonlab_materials = 0u;
        bad_ml.reserved0 = 1u;
        CHECK(ulg_world_create(&bad_ml, &w_bad) == ULG_ERR_INVALID_ARG,
              "Non-zero reserved0 must fail");
    }
    printf("[PASS] 1. ABI version, struct-size, H5 grid overflow & moonlab isfinite guards\n");

    /* 2. World creation with live MoonLab closure + envelope exit tests */
    ulg_world_config_t cfg;
    ulg_world_config_init(&cfg);
    cfg.max_particles            = 64u;
    cfg.enable_moonlab_materials = 1u;
    cfg.enable_sbnn_surrogate    = 0u;
    cfg.conservation_tol         = 1e-3;

    ulg_world_t* w = NULL;
    CHECK(ulg_world_create(&cfg, &w) == ULG_OK && w != NULL, "ulg_world_create failed");

    ulg_world_stats_t st0;
    CHECK(ulg_world_get_stats(w, &st0) == ULG_OK, "get_stats failed");
    CHECK(st0.moonlab_active == 1u, "MoonLab material closure must be active");
    CHECK(st0.moonlab_dmft_z > 0.2 && st0.moonlab_dmft_z <= 1.0, "MoonLab DMFT Z out of range");
    CHECK(abs(st0.moonlab_qwz_chern) == 1, "MoonLab QWZ Chern number must be +-1");
    CHECK(st0.moonlab_superfluid_weight_ev > 0.0, "MoonLab superfluid weight must be > 0");

    UlgUnifiedMatRow mat0;
    CHECK(ulg_world_get_material_row(w, 0u, &mat0) == ULG_OK, "get_material_row failed");
    CHECK(mat0.mech[0] > 0.0f && mat0.mech[1] > 1.0e9f && mat0.thermo[2] > 10.0f,
          "MoonLab UlgUnifiedMatRow values invalid");
    printf("[PASS] 2. Live MoonLab closure: Z=%.6f, C=%d, Ds=%.6f eV, K=%.3e Pa\n",
           st0.moonlab_dmft_z, st0.moonlab_qwz_chern,
           st0.moonlab_superfluid_weight_ev, (double)mat0.mech[1]);

    /* Envelope exit guard: NaN, J <= 0, out-of-bounds temperature */
    {
        double px = 0.5, py = 0.5, pz = 0.5, vx = 0.0, vy = 0.0, vz = 0.0;
        double m = 0.1, h = 1.0e5, T = 300.0, J = -0.25;
        uint32_t mid = 0u;
        ulg_particle_soa_view_t bad = {
            1u, 1u, &px, &py, &pz, &vx, &vy, &vz, &m, &h, &T, &J, &mid
        };
        CHECK(ulg_world_set_particles(w, &bad) == ULG_ERR_ENVELOPE_EXIT,
              "J <= 0 must fail closed with ULG_ERR_ENVELOPE_EXIT");
        J = 1.0;
        T = 1.0e9;
        CHECK(ulg_world_set_particles(w, &bad) == ULG_ERR_ENVELOPE_EXIT,
              "Temperature > temp_max_k must fail closed with ULG_ERR_ENVELOPE_EXIT");
        T = 300.0;
        px = NAN;
        CHECK(ulg_world_set_particles(w, &bad) == ULG_ERR_ENVELOPE_EXIT,
              "NaN position must fail closed with ULG_ERR_ENVELOPE_EXIT");
    }
    printf("[PASS] 3. Fail-closed envelope exit guard -> ULG_ERR_ENVELOPE_EXIT\n");

    /* 4. Deterministic f64 MLS-MPM stepping & TensorCore SHA-256 receipts */
    const uint32_t N = 8u;
    CHECK(seed_quench_particles(w, N) == ULG_OK, "seed_quench_particles failed");

    ulg_world_stats_t pre_st;
    CHECK(ulg_world_get_stats(w, &pre_st) == ULG_OK, "pre-step stats failed");
    CHECK(is_hex64(pre_st.state_sha256), "pre-step SHA-256 must be 64 hex chars");

    ulg_world_t* w_det = NULL;
    CHECK(ulg_world_create(&cfg, &w_det) == ULG_OK, "determinism peer world create failed");
    CHECK(seed_quench_particles(w_det, N) == ULG_OK, "determinism peer seed failed");

    const double dt = 5.0e-7;
    for (int k = 0; k < 5; ++k) {
        CHECK(ulg_world_step(w, dt, 2u) == ULG_OK, "ulg_world_step failed");
        CHECK(ulg_world_step(w_det, dt, 2u) == ULG_OK, "peer ulg_world_step failed");
    }

    ulg_world_stats_t post_st, det_st;
    CHECK(ulg_world_get_stats(w, &post_st) == ULG_OK, "post-step stats failed");
    CHECK(ulg_world_get_stats(w_det, &det_st) == ULG_OK, "peer stats failed");
    CHECK(strcmp(post_st.state_sha256, det_st.state_sha256) == 0,
          "Identical initial conditions must yield bit-identical TensorCore SHA-256");
    CHECK(strcmp(pre_st.state_sha256, post_st.state_sha256) != 0,
          "Stepped state SHA-256 must differ from pre-step SHA-256");
    CHECK(rel_err(post_st.total_mass_kg, pre_st.total_mass_kg) < 1e-14,
          "Mass conservation error must be < 1e-14");
    CHECK(post_st.conservation_drift_rel < 1e-3,
          "Conservation drift must stay < 1e-3");
    CHECK(post_st.rlvr_pass == 1u, "rlvr_pass must be 1");

    char receipt_small[32];
    CHECK(ulg_world_receipt_json(w, receipt_small, sizeof(receipt_small)) == ULG_ERR_CAPACITY,
          "Small receipt buffer must return ULG_ERR_CAPACITY");
    char receipt_buf[2048];
    CHECK(ulg_world_receipt_json(w, receipt_buf, sizeof(receipt_buf)) == ULG_OK,
          "ulg_world_receipt_json failed");
    CHECK(strstr(receipt_buf, "\"state_sha256\"") != NULL &&
          strstr(receipt_buf, post_st.state_sha256) != NULL &&
          strstr(receipt_buf, "\"rlvr_pass\":true") != NULL &&
          strstr(receipt_buf, "\"momentum_xyz\"") != NULL,
          "Receipt JSON missing required fields");
    ulg_world_destroy(w_det);
    printf("[PASS] 4. Deterministic f64 MPM step + TensorCore SHA-256=%.*s... drift=%.3e\n",
           16, post_st.state_sha256, post_st.conservation_drift_rel);

    /* 5. O(1) CoW Fork & Restore Isolation */
    CHECK(ulg_world_is_cow_shared(w) == 0, "Unforked world must not be CoW shared");
    ulg_world_t* forked = NULL;
    CHECK(ulg_world_fork(w, &forked) == ULG_OK && forked != NULL, "ulg_world_fork failed");
    CHECK(ulg_world_is_cow_shared(w) == 1 && ulg_world_is_cow_shared(forked) == 1,
          "Both parent and fork must be CoW shared before mutation");

    ulg_particle_soa_view_t v_parent, v_fork;
    CHECK(ulg_world_get_particles(w, &v_parent) == ULG_OK, "get_particles parent failed");
    CHECK(ulg_world_get_particles(forked, &v_fork) == ULG_OK, "get_particles fork failed");
    CHECK(v_parent.pos_x == v_fork.pos_x, "O(1) CoW fork must share exact underlying C buffer");

    ulg_world_stats_t fork_pre;
    CHECK(ulg_world_get_stats(forked, &fork_pre) == ULG_OK, "fork pre stats failed");
    CHECK(strcmp(fork_pre.state_sha256, post_st.state_sha256) == 0,
          "Fork must have identical SHA-256 to parent");

    /* Mutate fork -> triggers CoW private copy */
    CHECK(ulg_world_step(forked, dt, 2u) == ULG_OK, "fork step failed");
    CHECK(ulg_world_is_cow_shared(w) == 0 && ulg_world_is_cow_shared(forked) == 0,
          "Stepping fork must detach CoW sharing cleanly");
    CHECK(ulg_world_get_particles(w, &v_parent) == ULG_OK, "get_particles parent after failed");
    CHECK(ulg_world_get_particles(forked, &v_fork) == ULG_OK, "get_particles fork after failed");
    CHECK(v_parent.pos_x != v_fork.pos_x, "Fork must have private particle buffers after step");

    ulg_world_stats_t parent_after, fork_after;
    CHECK(ulg_world_get_stats(w, &parent_after) == ULG_OK, "parent after stats failed");
    CHECK(ulg_world_get_stats(forked, &fork_after) == ULG_OK, "fork after stats failed");
    CHECK(strcmp(parent_after.state_sha256, post_st.state_sha256) == 0,
          "Parent state must remain bit-identical after fork steps");
    CHECK(strcmp(fork_after.state_sha256, post_st.state_sha256) != 0,
          "Fork state must advance after stepping");

    /* Restore fork back to parent snapshot */
    CHECK(ulg_world_restore(forked, w) == ULG_OK, "ulg_world_restore failed");
    CHECK(ulg_world_is_cow_shared(forked) == 1, "Restore must re-establish O(1) CoW sharing");
    ulg_world_stats_t fork_restored;
    CHECK(ulg_world_get_stats(forked, &fork_restored) == ULG_OK, "fork restored stats failed");
    CHECK(strcmp(fork_restored.state_sha256, post_st.state_sha256) == 0,
          "Restored fork must match parent SHA-256 bit-for-bit");
    ulg_world_destroy(forked);
    CHECK(ulg_world_is_cow_shared(w) == 0, "Destroying fork must drop parent refcount to 1");
    printf("[PASS] 5. O(1) CoW fork & restore isolation verified\n");

    /* 6. Quadratic B-Spline Spatial Field Query */
    ulg_field_sample_t fs;
    CHECK(ulg_world_query_field(w, 0.40, 0.42, 0.43, &fs) == ULG_OK, "query_field failed");
    CHECK(fs.weight_sum > 0.0 && fs.density > 0.0, "Field density & kernel weight must be > 0");
    CHECK(fs.temperature > 300.0 && fs.enthalpy > 1.0e5, "Interpolated thermal fields invalid");
    CHECK(isfinite(fs.pressure) && fs.melt_fraction >= 0.0 && fs.melt_fraction <= 1.0,
          "Interpolated pressure & melt fraction invalid");
    CHECK(ulg_world_query_field(w, -0.1, 0.5, 0.5, &fs) == ULG_ERR_INVALID_ARG,
          "Out-of-domain field query must fail with ULG_ERR_INVALID_ARG");
    printf("[PASS] 6. Quadratic B-spline field query: rho=%.3f kg/m^3, T=%.2f K, P=%.3e Pa, mf=%.4f\n",
           fs.density, fs.temperature, fs.pressure, fs.melt_fraction);

    /* 7. Exact Reverse-Mode Adjoint / Eshkol Symbolic AD vs Finite Differences (< 1e-6) */
    {
        ulg_world_config_t ad_cfg;
        ulg_world_config_init(&ad_cfg);
        ad_cfg.max_particles            = 32u;
        ad_cfg.enable_moonlab_materials = 0u;
        ad_cfg.enable_sbnn_surrogate    = 0u;
        ad_cfg.conservation_tol         = 1.0;

        ulg_world_t* wa = NULL;
        CHECK(ulg_world_create(&ad_cfg, &wa) == ULG_OK, "adjoint world create failed");
        const double k_vol_0  = 1.2e7;
        const double mu_0     = 4.5e6;
        const double k_th_0   = 65.0;
        CHECK(ulg_world_set_material_params(wa, 0u, k_vol_0, mu_0, k_th_0) == ULG_OK,
              "set_material_params failed");
        CHECK(seed_quench_particles(wa, N) == ULG_OK, "adjoint seed failed");

        double dL_dpos[3u * 8u];
        double dL_dvel[3u * 8u];
        for (uint32_t i = 0u; i < 3u * N; ++i) {
            dL_dpos[i] = 0.7 * sin((double)(i + 1u) * 1.13);
            dL_dvel[i] = 1.3 * cos((double)(i + 1u) * 0.79);
        }

        const double ad_dt = 2.0e-4;
        ulg_adjoint_grad_t grad;
        memset(&grad, 0, sizeof(grad));
        CHECK(ulg_world_adjoint_step(wa, dL_dpos, dL_dvel, ad_dt, &grad) == ULG_OK,
              "ulg_world_adjoint_step failed");

        /* Check exact symbolic dP/dJ = k_vol * (2*J_0 - 1) */
        ulg_particle_soa_view_t av;
        CHECK(ulg_world_get_particles(wa, &av) == ULG_OK, "adjoint get_particles failed");
        double expected_dPdJ = k_vol_0 * (2.0 * av.J[0] - 1.0);
        CHECK(rel_err(grad.dP_dJ_0, expected_dPdJ) < 1e-12,
              "Symbolic dP/dJ must match k_vol*(2*J - 1)");

        /* Finite difference check: k_vol */
        double eps_k = 1e-5 * k_vol_0;
        ulg_world_t *wp = NULL, *wm = NULL;
        CHECK(ulg_world_fork(wa, &wp) == ULG_OK && ulg_world_fork(wa, &wm) == ULG_OK, "fd fork k_vol");
        CHECK(ulg_world_set_material_params(wp, 0u, k_vol_0 + eps_k, mu_0, k_th_0) == ULG_OK, "fd k+");
        CHECK(ulg_world_set_material_params(wm, 0u, k_vol_0 - eps_k, mu_0, k_th_0) == ULG_OK, "fd k-");
        CHECK(ulg_world_step(wp, ad_dt, 1u) == ULG_OK && ulg_world_step(wm, ad_dt, 1u) == ULG_OK, "fd step k");
        double fd_k_vol = (eval_scalar_loss(wp, dL_dpos, dL_dvel) - eval_scalar_loss(wm, dL_dpos, dL_dvel)) / (2.0 * eps_k);
        ulg_world_destroy(wp); ulg_world_destroy(wm);

        /* Finite difference check: mu_shear */
        double eps_mu = 1e-5 * mu_0;
        CHECK(ulg_world_fork(wa, &wp) == ULG_OK && ulg_world_fork(wa, &wm) == ULG_OK, "fd fork mu");
        CHECK(ulg_world_set_material_params(wp, 0u, k_vol_0, mu_0 + eps_mu, k_th_0) == ULG_OK, "fd mu+");
        CHECK(ulg_world_set_material_params(wm, 0u, k_vol_0, mu_0 - eps_mu, k_th_0) == ULG_OK, "fd mu-");
        CHECK(ulg_world_step(wp, ad_dt, 1u) == ULG_OK && ulg_world_step(wm, ad_dt, 1u) == ULG_OK, "fd step mu");
        double fd_mu = (eval_scalar_loss(wp, dL_dpos, dL_dvel) - eval_scalar_loss(wm, dL_dpos, dL_dvel)) / (2.0 * eps_mu);
        ulg_world_destroy(wp); ulg_world_destroy(wm);

        /* Finite difference check: k_thermal (linear in k_th below CFL cap, so wider eps avoids f64 cancellation) */
        double eps_kt = 0.05 * k_th_0;
        CHECK(ulg_world_fork(wa, &wp) == ULG_OK && ulg_world_fork(wa, &wm) == ULG_OK, "fd fork k_th");
        CHECK(ulg_world_set_material_params(wp, 0u, k_vol_0, mu_0, k_th_0 + eps_kt) == ULG_OK, "fd kt+");
        CHECK(ulg_world_set_material_params(wm, 0u, k_vol_0, mu_0, k_th_0 - eps_kt) == ULG_OK, "fd kt-");
        CHECK(ulg_world_step(wp, ad_dt, 1u) == ULG_OK && ulg_world_step(wm, ad_dt, 1u) == ULG_OK, "fd step kt");
        double fd_k_th = (eval_scalar_loss(wp, dL_dpos, dL_dvel) - eval_scalar_loss(wm, dL_dpos, dL_dvel)) / (2.0 * eps_kt);
        ulg_world_destroy(wp); ulg_world_destroy(wm);

        /* Finite difference check: pos_0[0..2] */
        double fd_pos0[3] = { 0.0, 0.0, 0.0 };
        const double eps_x = 1e-7;
        for (int axis = 0; axis < 3; ++axis) {
            CHECK(ulg_world_fork(wa, &wp) == ULG_OK && ulg_world_fork(wa, &wm) == ULG_OK, "fd fork pos0");
            /* Detach via set_particles on perturbed copies */
            ulg_particle_soa_view_t vp0;
            CHECK(ulg_world_get_particles(wa, &vp0) == ULG_OK, "get p0");
            double pxp[8], pyp[8], pzp[8], pxm[8], pym[8], pzm[8];
            memcpy(pxp, vp0.pos_x, N * sizeof(double)); memcpy(pxm, vp0.pos_x, N * sizeof(double));
            memcpy(pyp, vp0.pos_y, N * sizeof(double)); memcpy(pym, vp0.pos_y, N * sizeof(double));
            memcpy(pzp, vp0.pos_z, N * sizeof(double)); memcpy(pzm, vp0.pos_z, N * sizeof(double));
            if (axis == 0) { pxp[0] += eps_x; pxm[0] -= eps_x; }
            if (axis == 1) { pyp[0] += eps_x; pym[0] -= eps_x; }
            if (axis == 2) { pzp[0] += eps_x; pzm[0] -= eps_x; }

            ulg_particle_soa_view_t vplus = vp0;
            vplus.pos_x = pxp; vplus.pos_y = pyp; vplus.pos_z = pzp;
            ulg_particle_soa_view_t vminus = vp0;
            vminus.pos_x = pxm; vminus.pos_y = pym; vminus.pos_z = pzm;

            CHECK(ulg_world_set_particles(wp, &vplus) == ULG_OK, "set pos+");
            CHECK(ulg_world_set_particles(wm, &vminus) == ULG_OK, "set pos-");
            CHECK(ulg_world_step(wp, ad_dt, 1u) == ULG_OK && ulg_world_step(wm, ad_dt, 1u) == ULG_OK, "step pos");
            fd_pos0[axis] = (eval_scalar_loss(wp, dL_dpos, dL_dvel) - eval_scalar_loss(wm, dL_dpos, dL_dvel)) / (2.0 * eps_x);
            ulg_world_destroy(wp); ulg_world_destroy(wm);
        }

        /* Finite difference check: J_0 (directly exercises dP/dJ = k_vol * (2*J - 1)) */
        double fd_J0 = 0.0;
        {
            const double eps_J = 1e-7;
            CHECK(ulg_world_fork(wa, &wp) == ULG_OK && ulg_world_fork(wa, &wm) == ULG_OK, "fd fork J0");
            ulg_particle_soa_view_t vp0;
            CHECK(ulg_world_get_particles(wa, &vp0) == ULG_OK, "get J0");
            double Jp[8], Jm[8];
            memcpy(Jp, vp0.J, N * sizeof(double)); memcpy(Jm, vp0.J, N * sizeof(double));
            Jp[0] += eps_J; Jm[0] -= eps_J;
            ulg_particle_soa_view_t vplus = vp0; vplus.J = Jp;
            ulg_particle_soa_view_t vminus = vp0; vminus.J = Jm;
            CHECK(ulg_world_set_particles(wp, &vplus) == ULG_OK, "set J+");
            CHECK(ulg_world_set_particles(wm, &vminus) == ULG_OK, "set J-");
            CHECK(ulg_world_step(wp, ad_dt, 1u) == ULG_OK && ulg_world_step(wm, ad_dt, 1u) == ULG_OK, "step J");
            fd_J0 = (eval_scalar_loss(wp, dL_dpos, dL_dvel) - eval_scalar_loss(wm, dL_dpos, dL_dvel)) / (2.0 * eps_J);
            ulg_world_destroy(wp); ulg_world_destroy(wm);
        }

        double err_k  = rel_err(grad.dL_dk_vol, fd_k_vol);
        double err_mu = rel_err(grad.dL_dmu_shear, fd_mu);
        double err_kt = rel_err(grad.dL_dk_thermal, fd_k_th);
        double err_x0 = rel_err(grad.dL_dpos_0[0], fd_pos0[0]);
        double err_y0 = rel_err(grad.dL_dpos_0[1], fd_pos0[1]);
        double err_z0 = rel_err(grad.dL_dpos_0[2], fd_pos0[2]);
        double err_J0 = rel_err(grad.dL_dJ_0, fd_J0);

        printf("[PASS] 7. Adjoint vs FD rel_err: k_vol=%.2e mu=%.2e k_th=%.2e pos0=(%.2e,%.2e,%.2e) J0=%.2e\n",
               err_k, err_mu, err_kt, err_x0, err_y0, err_z0, err_J0);

        CHECK(fabs(fd_k_vol) > 1e-12 && err_k < 1e-6, "dL/dk_vol FD mismatch");
        CHECK(fabs(fd_mu) > 1e-12 && err_mu < 1e-6, "dL/dmu_shear FD mismatch");
        CHECK(fabs(fd_k_th) > 1e-14 && err_kt < 1e-6, "dL/dk_thermal FD mismatch");
        CHECK(err_x0 < 1e-6 && err_y0 < 1e-6 && err_z0 < 1e-6, "dL/dpos_0 FD mismatch");
        CHECK(fabs(fd_J0) > 1e-8 && err_J0 < 1e-6, "dL/dJ_0 FD mismatch");

        /* M1: Adjoint isfinite validation on dL_dpos and dL_dvel */
        {
            double bad_pos[3u * 8u];
            double bad_vel[3u * 8u];
            memcpy(bad_pos, dL_dpos, sizeof(bad_pos));
            memcpy(bad_vel, dL_dvel, sizeof(bad_vel));
            bad_pos[0] = NAN;
            CHECK(ulg_world_adjoint_step(wa, bad_pos, dL_dvel, ad_dt, &grad) == ULG_ERR_INVALID_ARG,
                  "NaN dL_dpos must fail with ULG_ERR_INVALID_ARG");
            bad_vel[1] = INFINITY;
            CHECK(ulg_world_adjoint_step(wa, dL_dpos, bad_vel, ad_dt, &grad) == ULG_ERR_INVALID_ARG,
                  "Inf dL_dvel must fail with ULG_ERR_INVALID_ARG");
        }

        /* M1: Canonical SHA-256 must change when material parameters change */
        {
            ulg_world_t* wm_hash = NULL;
            CHECK(ulg_world_fork(wa, &wm_hash) == ULG_OK && wm_hash != NULL, "hash fork");
            ulg_world_stats_t s_a, s_b;
            CHECK(ulg_world_get_stats(wa, &s_a) == ULG_OK &&
                  ulg_world_get_stats(wm_hash, &s_b) == ULG_OK, "hash stats pre");
            CHECK(strcmp(s_a.state_sha256, s_b.state_sha256) == 0, "fork sha must match");
            CHECK(ulg_world_set_material_params(wm_hash, 0u, k_vol_0 * 1.15, mu_0, k_th_0) == ULG_OK,
                  "set_material_params hash test");
            CHECK(ulg_world_get_stats(wm_hash, &s_b) == ULG_OK, "hash stats post");
            CHECK(strcmp(s_a.state_sha256, s_b.state_sha256) != 0,
                  "Changing mat_f64 MUST change canonical state_sha256");
            ulg_world_destroy(wm_hash);
        }

        ulg_world_destroy(wa);
    }

    /* 8. Deterministic Binary Checkpoint Save / Load, Atomic Save, Tamper & Invalid Meta Rejection */
    {
        const char* tmp_base = getenv("TMPDIR");
        if (!tmp_base || tmp_base[0] == '\0') tmp_base = "/tmp";
        char tmp_dir_tmpl[512];
        int dn = snprintf(tmp_dir_tmpl, sizeof(tmp_dir_tmpl), "%s/ulg_c_test.XXXXXX", tmp_base);
        CHECK(dn > 0 && (size_t)dn < sizeof(tmp_dir_tmpl), "tmp dir template overflow");
        char* tmp_dir = mkdtemp(tmp_dir_tmpl);
        CHECK(tmp_dir != NULL, "mkdtemp failed");

        char ckpt_path[640];
        int pn = snprintf(ckpt_path, sizeof(ckpt_path), "%s/ulg_world_test_ckpt.bin", tmp_dir);
        CHECK(pn > 0 && (size_t)pn < sizeof(ckpt_path), "ckpt path overflow");

        CHECK(ulg_world_checkpoint_save(w, ckpt_path) == ULG_OK, "checkpoint_save failed");

        /* H3: Saving to an unwritable/missing parent must fail cleanly without disturbing existing checkpoint */
        char bad_ckpt_path[700];
        snprintf(bad_ckpt_path, sizeof(bad_ckpt_path), "%s/no_such_subdir/ckpt.bin", tmp_dir);
        CHECK(ulg_world_checkpoint_save(w, bad_ckpt_path) == ULG_ERR_IO,
              "Save to missing directory must fail with ULG_ERR_IO");

        /* Atomic overwrite of existing checkpoint must succeed cleanly */
        CHECK(ulg_world_checkpoint_save(w, ckpt_path) == ULG_OK, "atomic overwrite save failed");

        ulg_world_t* loaded = NULL;
        CHECK(ulg_world_checkpoint_load(ckpt_path, &loaded) == ULG_OK && loaded != NULL,
              "checkpoint_load failed");

        ulg_world_stats_t s_orig, s_load;
        CHECK(ulg_world_get_stats(w, &s_orig) == ULG_OK &&
              ulg_world_get_stats(loaded, &s_load) == ULG_OK, "ckpt stats failed");
        CHECK(strcmp(s_orig.state_sha256, s_load.state_sha256) == 0,
              "Checkpoint loaded SHA-256 must match saved SHA-256 bit-for-bit");
        CHECK(s_orig.step == s_load.step && s_orig.moonlab_active == s_load.moonlab_active,
              "Checkpoint metadata mismatch");
        ulg_world_destroy(loaded);

        /* H5: Craft validly SHA-256-signed checkpoints with invalid mat_f64.rho0=0 and sim_time_s=NaN */
        {
            typedef struct {
                uint8_t  magic[8];
                uint32_t abi_version;
                uint32_t header_size;
                uint64_t payload_bytes;
                uint8_t  payload_sha256[32];
            } test_ckpt_hdr_t;

            FILE* fraw = fopen(ckpt_path, "rb");
            CHECK(fraw != NULL, "fopen ckpt for H5 test failed");
            test_ckpt_hdr_t hdr;
            CHECK(fread(&hdr, 1u, sizeof(hdr), fraw) == sizeof(hdr), "fread hdr failed");
            size_t plen = (size_t)hdr.payload_bytes;
            uint8_t* pbuf = (uint8_t*)malloc(plen);
            CHECK(pbuf != NULL, "malloc pbuf failed");
            CHECK(fread(pbuf, 1u, plen, fraw) == plen, "fread payload failed");
            fclose(fraw);

            const size_t particle_bytes = (size_t)N * (10u * sizeof(double) + sizeof(uint32_t) + 9u * sizeof(double));
            const size_t mat_f64_table_bytes = (size_t)ULG_MAX_MATERIALS * 11u * sizeof(double);
            CHECK(plen > particle_bytes + mat_f64_table_bytes, "unexpected payload layout");
            const size_t mat0_rho0_off = plen - particle_bytes - mat_f64_table_bytes;
            double orig_rho0 = 0.0;
            memcpy(&orig_rho0, pbuf + mat0_rho0_off, sizeof(double));
            CHECK(fabs(orig_rho0 - (double)mat0.mech[0]) < 1.0,
                  "mat_f64[0].rho0 offset verification failed");

            /* Case 1: valid SHA-256 signature, invalid mat_f64[0].rho0 = 0.0 */
            uint8_t* bad_mat_buf = (uint8_t*)malloc(plen);
            CHECK(bad_mat_buf != NULL, "malloc bad_mat_buf failed");
            memcpy(bad_mat_buf, pbuf, plen);
            double zero_rho = 0.0;
            memcpy(bad_mat_buf + mat0_rho0_off, &zero_rho, sizeof(double));
            test_ckpt_hdr_t bad_hdr = hdr;
            CHECK(tc_sha256_bytes(pre_tc, bad_mat_buf, plen, bad_hdr.payload_sha256),
                  "re-sign bad mat_f64 payload failed");

            char bad_mat_path[640];
            snprintf(bad_mat_path, sizeof(bad_mat_path), "%s/bad_mat_ckpt.bin", tmp_dir);
            FILE* fm = fopen(bad_mat_path, "wb");
            CHECK(fm != NULL, "fopen bad_mat_path failed");
            CHECK(fwrite(&bad_hdr, 1u, sizeof(bad_hdr), fm) == sizeof(bad_hdr) &&
                  fwrite(bad_mat_buf, 1u, plen, fm) == plen, "fwrite bad_mat_ckpt failed");
            fclose(fm);
            ulg_world_t* bad_w = NULL;
            CHECK(ulg_world_checkpoint_load(bad_mat_path, &bad_w) == ULG_ERR_IO && bad_w == NULL,
                  "Validly-signed checkpoint with mat_f64.rho0=0 MUST fail closed");
            remove(bad_mat_path);
            free(bad_mat_buf);

            /* Case 2: valid SHA-256 signature, NaN sim_time_s */
            uint8_t* bad_t_buf = (uint8_t*)malloc(plen);
            CHECK(bad_t_buf != NULL, "malloc bad_t_buf failed");
            memcpy(bad_t_buf, pbuf, plen);
            const size_t sim_time_off = sizeof(ulg_world_config_t) + sizeof(uint64_t);
            double orig_t = 0.0;
            memcpy(&orig_t, bad_t_buf + sim_time_off, sizeof(double));
            CHECK(fabs(orig_t - s_orig.sim_time_s) < 1e-15,
                  "sim_time_s offset verification failed");
            double nan_t = NAN;
            memcpy(bad_t_buf + sim_time_off, &nan_t, sizeof(double));
            bad_hdr = hdr;
            CHECK(tc_sha256_bytes(pre_tc, bad_t_buf, plen, bad_hdr.payload_sha256),
                  "re-sign bad sim_time_s payload failed");

            char bad_t_path[640];
            snprintf(bad_t_path, sizeof(bad_t_path), "%s/bad_time_ckpt.bin", tmp_dir);
            FILE* ft = fopen(bad_t_path, "wb");
            CHECK(ft != NULL, "fopen bad_t_path failed");
            CHECK(fwrite(&bad_hdr, 1u, sizeof(bad_hdr), ft) == sizeof(bad_hdr) &&
                  fwrite(bad_t_buf, 1u, plen, ft) == plen, "fwrite bad_t_ckpt failed");
            fclose(ft);
            CHECK(ulg_world_checkpoint_load(bad_t_path, &bad_w) == ULG_ERR_IO && bad_w == NULL,
                  "Validly-signed checkpoint with sim_time_s=NaN MUST fail closed");
            remove(bad_t_path);
            free(bad_t_buf);
            free(pbuf);
        }

        /* Corrupt 1 byte inside payload and confirm fail-closed ULG_ERR_IO */
        FILE* fp = fopen(ckpt_path, "r+b");
        CHECK(fp != NULL, "fopen for tamper test failed");
        CHECK(fseek(fp, 96L, SEEK_SET) == 0, "fseek tamper failed");
        int orig_b = fgetc(fp);
        CHECK(orig_b != EOF, "fgetc tamper failed");
        CHECK(fseek(fp, 96L, SEEK_SET) == 0, "fseek tamper write failed");
        fputc(orig_b ^ 0xFF, fp);
        fclose(fp);

        ulg_world_t* tampered = NULL;
        CHECK(ulg_world_checkpoint_load(ckpt_path, &tampered) == ULG_ERR_IO,
              "Tampered checkpoint MUST fail closed with ULG_ERR_IO");
        CHECK(tampered == NULL, "out_world must be NULL on tamper reject");
        remove(ckpt_path);
        rmdir(tmp_dir);
    }
    printf("[PASS] 8. Atomic binary checkpoint round-trip + tamper & H5 invalid mat_f64/meta rejection\n");

    /* 9. Live SbNN Conservation-Gated FNO Surrogate (Accept, Fallback, Strict Fail) */
    {
        ulg_world_config_t scfg;
        ulg_world_config_init(&scfg);
        scfg.max_particles            = 32u;
        scfg.enable_moonlab_materials = 0u;
        scfg.enable_sbnn_surrogate    = 1u;
        scfg.strict_conservation_fail = 0u;
        scfg.fno_bins                 = 16u;
        scfg.fno_modes                = 9u; /* full real-signal Nyquist modes -> exact pass-through */
        scfg.surrogate_weight_scale   = 1.0;
        scfg.conservation_tol         = 1e-3;

        ulg_world_t* ws = NULL;
        CHECK(ulg_world_create(&scfg, &ws) == ULG_OK, "sbnn world create failed");
        CHECK(seed_quench_particles(ws, N) == ULG_OK, "sbnn seed failed");

        /* Case A: calibrated FNO passes conservation gate without fallback */
        CHECK(ulg_world_step(ws, dt, 1u) == ULG_OK, "calibrated sbnn step failed");
        ulg_world_stats_t s_ok;
        CHECK(ulg_world_get_stats(ws, &s_ok) == ULG_OK, "sbnn ok stats failed");
        CHECK(s_ok.surrogate_calls == 1u && s_ok.surrogate_fallbacks == 0u,
              "Calibrated FNO must accept without fallback");

        /* Case B: drifting FNO (scale=1.45) triggers automatic fail-closed fallback to exact MPM */
        CHECK(ulg_world_set_surrogate_scale(ws, 1.45) == ULG_OK, "set_surrogate_scale failed");
        CHECK(ulg_world_step(ws, dt, 1u) == ULG_OK, "fallback sbnn step failed");
        ulg_world_stats_t s_fb;
        CHECK(ulg_world_get_stats(ws, &s_fb) == ULG_OK, "sbnn fb stats failed");
        CHECK(s_fb.surrogate_calls == 2u && s_fb.surrogate_fallbacks == 1u,
              "Drifting FNO must increment surrogate_fallbacks and execute exact MPM");
        CHECK(s_fb.rlvr_pass == 1u, "Fallback exact MPM step must preserve rlvr_pass");
        ulg_world_destroy(ws);

        /* Case C: strict fail mode returns ULG_ERR_CONSERVATION_DRIFT without mutating state */
        scfg.strict_conservation_fail = 1u;
        scfg.surrogate_weight_scale   = 1.45;
        CHECK(ulg_world_create(&scfg, &ws) == ULG_OK, "strict sbnn world create failed");
        CHECK(seed_quench_particles(ws, N) == ULG_OK, "strict sbnn seed failed");
        ulg_world_stats_t before_strict, after_strict;
        CHECK(ulg_world_get_stats(ws, &before_strict) == ULG_OK, "before strict stats");
        CHECK(ulg_world_step(ws, dt, 1u) == ULG_ERR_CONSERVATION_DRIFT,
              "Strict drifting surrogate MUST return ULG_ERR_CONSERVATION_DRIFT");
        CHECK(ulg_world_get_stats(ws, &after_strict) == ULG_OK, "after strict stats");
        CHECK(strcmp(before_strict.state_sha256, after_strict.state_sha256) == 0,
              "Strict fail must leave committed particle state unchanged");

        /* H4: Non-finite drift (from inverted surrogate mass) MUST fail receipt JSON with ULG_ERR_ENVELOPE_EXIT */
        CHECK(ulg_world_set_surrogate_scale(ws, -1.0) == ULG_OK, "set negative surrogate scale");
        CHECK(ulg_world_step(ws, dt, 1u) == ULG_ERR_CONSERVATION_DRIFT,
              "Negative surrogate mass MUST fail strict conservation");
        char nonfinite_buf[2048];
        CHECK(ulg_world_receipt_json(ws, nonfinite_buf, sizeof(nonfinite_buf)) == ULG_ERR_ENVELOPE_EXIT,
              "Receipt JSON with non-finite drift MUST return ULG_ERR_ENVELOPE_EXIT");
        ulg_world_destroy(ws);
    }
    printf("[PASS] 9. Live SbNN FNO surrogate + H4 non-finite receipt JSON guard\n");

    /* 10. Zero-copy DLPack Export & CoW Pin Safety */
    {
        ulg_particle_soa_view_t view_pre;
        CHECK(ulg_world_get_particles(w, &view_pre) == ULG_OK, "get_particles for dlpack");
        double orig_x0 = view_pre.pos_x[0];

        ulg_dl_managed_tensor_t* dl = NULL;
        CHECK(ulg_world_dlpack_export(w, "pos_x", &dl) == ULG_OK && dl != NULL,
              "ulg_world_dlpack_export failed");
        CHECK((const void*)dl->dl_tensor.data == (const void*)view_pre.pos_x,
              "DLPack tensor must point zero-copy to libulg_core C buffer");
        CHECK(dl->dl_tensor.device.device_type == 1 && dl->dl_tensor.device.device_id == 0,
              "DLPack device must be (kDLCPU=1, 0)");
        CHECK(dl->dl_tensor.ndim == 1 && dl->dl_tensor.shape[0] == (int64_t)N &&
              dl->dl_tensor.strides[0] == 1,
              "DLPack shape/strides mismatch");
        CHECK(dl->dl_tensor.dtype.code == 2u && dl->dl_tensor.dtype.bits == 64u &&
              dl->dl_tensor.dtype.lanes == 1u,
              "DLPack dtype must be float64");

        /* Step world while DLPack tensor is pinned -> CoW keeps exported snapshot intact */
        CHECK(ulg_world_step(w, dt, 1u) == ULG_OK, "step while dlpack pinned failed");
        CHECK(((const double*)dl->dl_tensor.data)[0] == orig_x0,
              "Pinned DLPack buffer must stay immutable across world CoW step");
        ulg_world_dlpack_free(dl);
    }
    printf("[PASS] 10. Zero-copy DLPack C export + CoW pin immutability verified\n");

    /* 11. M1: Non-zero gravity gravitational momentum impulse conservation check */
    {
        ulg_world_config_t gcfg;
        ulg_world_config_init(&gcfg);
        gcfg.max_particles            = 32u;
        gcfg.enable_moonlab_materials = 0u;
        gcfg.enable_sbnn_surrogate    = 0u;
        gcfg.strict_conservation_fail = 1u;
        gcfg.conservation_tol         = 1e-3;
        gcfg.gravity[0]               = 0.0;
        gcfg.gravity[1]               = -9.81;
        gcfg.gravity[2]               = 0.0;

        ulg_world_t* wg = NULL;
        CHECK(ulg_world_create(&gcfg, &wg) == ULG_OK && wg != NULL, "gravity world create failed");
        CHECK(seed_quench_particles(wg, N) == ULG_OK, "gravity seed failed");

        ulg_world_stats_t sg0;
        CHECK(ulg_world_get_stats(wg, &sg0) == ULG_OK, "gravity stats pre failed");
        const double g_dt = 5.0e-7;
        for (int k = 0; k < 3; ++k) {
            CHECK(ulg_world_step(wg, g_dt, 2u) == ULG_OK, "gravity step failed");
        }
        ulg_world_stats_t sg1;
        CHECK(ulg_world_get_stats(wg, &sg1) == ULG_OK, "gravity stats post failed");
        double expected_py = sg0.momentum_xyz[1] + sg0.total_mass_kg * (-9.81) * (3.0 * g_dt);
        CHECK(rel_err(sg1.momentum_xyz[1], expected_py) < 1e-12,
              "Gravitational momentum impulse P_y mismatch");
        CHECK(sg1.rlvr_pass == 1u && sg1.conservation_drift_rel < 1e-3,
              "Gravity step conservation drift out of tolerance");
        ulg_world_destroy(wg);
    }
    printf("[PASS] 11. M1 non-zero gravity momentum impulse check verified\n");

    ulg_world_destroy(w);
    (void)tc_shutdown(pre_tc);
    printf("=== ALL 12 C11 ABI TESTS PASSED ===\n");
    return 0;
}

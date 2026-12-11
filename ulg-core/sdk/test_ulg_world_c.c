/**
 * @file test_ulg_world_c.c
 * @brief Comprehensive C11 verification suite for `libulg_core`.
 */

#ifdef __APPLE__
#define _DARWIN_C_SOURCE 1
#else
#define _POSIX_C_SOURCE 200809L
#endif

#include "ulg_world_abi.h"
#include "ulg_world_gpu_backend.h"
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

    /* 12. Eshkol ABI-v2 fingerprint + ulg.world.v2 Protobuf checkpoint round-trip & corruption rejection */
    {
        const char* fp = ulg_world_abi_fingerprint();
        CHECK(fp != NULL && strcmp(fp, "ulg-world-v2:abi2h32s6a16") == 0,
              "ulg_world_abi_fingerprint must return ulg-world-v2:abi2h32s6a16");
        CHECK(ulg_world_abi_fingerprint_compatible("abi2h32s6a16") == 1,
              "must accept Eshkol ABI-v2 cache tag abi2h32s6a16");
        CHECK(ulg_world_abi_fingerprint_compatible("ulg-world-v2:abi2h32s6a16") == 1,
              "must accept full ABI-v2 fingerprint");
        CHECK(ulg_world_abi_fingerprint_compatible("abi1h8s0a8") == 0,
              "must reject stale ABI-v1 cache tag");
        CHECK(ulg_world_abi_fingerprint_compatible(NULL) == 0 &&
              ulg_world_abi_fingerprint_compatible("") == 0,
              "must fail closed on NULL/empty ABI tag");

        char pb_path[256];
        snprintf(pb_path, sizeof(pb_path), "/tmp/ulg_world_v2_test_%ld.pb", (long)getpid());
        CHECK(ulg_world_checkpoint_save_proto(w, pb_path) == ULG_OK,
              "ulg_world_checkpoint_save_proto failed");

        ulg_world_t* pb_loaded = NULL;
        CHECK(ulg_world_checkpoint_load_proto(pb_path, &pb_loaded) == ULG_OK && pb_loaded != NULL,
              "ulg_world_checkpoint_load_proto failed");

        ulg_world_stats_t s_orig, s_pb;
        CHECK(ulg_world_get_stats(w, &s_orig) == ULG_OK, "stats orig failed");
        CHECK(ulg_world_get_stats(pb_loaded, &s_pb) == ULG_OK, "stats pb_loaded failed");
        CHECK(s_orig.step == s_pb.step && s_orig.particle_count == s_pb.particle_count &&
              s_orig.sim_time_s == s_pb.sim_time_s &&
              strcmp(s_orig.state_sha256, s_pb.state_sha256) == 0,
              "Protobuf round-trip must preserve exact step, sim_time_s, count, and TensorCore SHA-256");

        ulg_particle_soa_view_t v_orig, v_pb;
        CHECK(ulg_world_get_particles(w, &v_orig) == ULG_OK &&
              ulg_world_get_particles(pb_loaded, &v_pb) == ULG_OK,
              "get_particles for protobuf parity failed");
        CHECK(v_orig.count == v_pb.count, "particle count mismatch after protobuf load");
        for (uint32_t i = 0u; i < v_orig.count; ++i) {
            CHECK(v_orig.pos_x[i] == v_pb.pos_x[i] && v_orig.pos_y[i] == v_pb.pos_y[i] &&
                  v_orig.pos_z[i] == v_pb.pos_z[i] && v_orig.vel_x[i] == v_pb.vel_x[i] &&
                  v_orig.enthalpy[i] == v_pb.enthalpy[i] && v_orig.J[i] == v_pb.J[i] &&
                  v_orig.material_id[i] == v_pb.material_id[i],
                  "bit-exact particle SoA mismatch after protobuf load");
        }
        ulg_world_destroy(pb_loaded);

        /* Corruption rejection 1: flip a single byte in payload */
        FILE* cf = fopen(pb_path, "r+b");
        CHECK(cf != NULL, "open pb for corruption test");
        CHECK(fseek(cf, 48, SEEK_SET) == 0, "seek pb");
        int orig_b = fgetc(cf);
        CHECK(orig_b != EOF, "read pb byte");
        CHECK(fseek(cf, 48, SEEK_SET) == 0, "seek back pb");
        fputc(orig_b ^ 0xFF, cf);
        fclose(cf);

        ulg_world_t* corrupt_w = NULL;
        CHECK(ulg_world_checkpoint_load_proto(pb_path, &corrupt_w) != ULG_OK && corrupt_w == NULL,
              "corrupted protobuf checkpoint must be rejected fail-closed");

        /* Corruption rejection 2: truncated file */
        FILE* tf = fopen(pb_path, "wb");
        CHECK(tf != NULL, "open truncated pb");
        const uint8_t trunc_bytes[4] = { 0x08u, 0x80u, 0x80u, 0x80u };
        fwrite(trunc_bytes, 1u, sizeof(trunc_bytes), tf);
        fclose(tf);
        CHECK(ulg_world_checkpoint_load_proto(pb_path, &corrupt_w) == ULG_ERR_IO && corrupt_w == NULL,
              "truncated varint protobuf must fail closed");

        /* Corruption rejection 3: embedded NUL in F_ABI_FINGERPRINT (Audit 1 M5) */
        {
            const char* fp = ulg_world_abi_fingerprint();
            size_t fplen = strlen(fp);
            uint8_t nul_pb[128];
            size_t np = 0u;
            /* Field 1 (abi_version = ULG_WORLD_ABI_VERSION) */
            nul_pb[np++] = (1u << 3u) | 0u;
            uint64_t av = (uint64_t)ULG_WORLD_ABI_VERSION;
            while (av > 0x7Fu) { nul_pb[np++] = (uint8_t)((av & 0x7Fu) | 0x80u); av >>= 7u; }
            nul_pb[np++] = (uint8_t)av;
            /* Field 2 (abi_fingerprint with embedded NUL + trailing bytes) */
            nul_pb[np++] = (2u << 3u) | 2u;
            nul_pb[np++] = (uint8_t)(fplen + 5u);
            memcpy(nul_pb + np, fp, fplen); np += fplen;
            nul_pb[np++] = '\0';
            memcpy(nul_pb + np, "evil", 4u); np += 4u;
            FILE* nf = fopen(pb_path, "wb");
            CHECK(nf != NULL, "open embedded-NUL pb");
            fwrite(nul_pb, 1u, np, nf);
            fclose(nf);
            CHECK(ulg_world_checkpoint_load_proto(pb_path, &corrupt_w) == ULG_ERR_IO && corrupt_w == NULL,
                  "embedded NUL byte in F_ABI_FINGERPRINT must fail closed");
        }

        /* Corruption rejection 4: non-regular file (/dev/null) fails fstat S_ISREG check */
        CHECK(ulg_world_checkpoint_load_proto("/dev/null", &corrupt_w) == ULG_ERR_IO && corrupt_w == NULL,
              "non-regular file /dev/null must fail closed in checkpoint_load_proto");

        /* Config guards: domain_size < 1e-12 and fno_bins > 65536 rejected */
        {
            ulg_world_config_t bad_cfg;
            ulg_world_config_init(&bad_cfg);
            bad_cfg.enable_moonlab_materials = 0u;
            bad_cfg.domain_size = 1e-15;
            ulg_world_t* bw = NULL;
            CHECK(ulg_world_create(&bad_cfg, &bw) == ULG_ERR_INVALID_ARG && bw == NULL,
                  "domain_size < 1e-12 must fail closed");
            ulg_world_config_init(&bad_cfg);
            bad_cfg.enable_moonlab_materials = 0u;
            bad_cfg.enable_sbnn_surrogate = 1u;
            bad_cfg.fno_bins = 131072u;
            bad_cfg.fno_modes = 8u;
            CHECK(ulg_world_create(&bad_cfg, &bw) == ULG_ERR_INVALID_ARG && bw == NULL,
                  "fno_bins > 65536 must fail closed");
        }

        (void)remove(pb_path);
    }
    printf("[PASS] 12. Eshkol ABI-v2 fingerprint + ulg.world.v2 Protobuf checkpoint round-trip & corruption rejection verified\n");

    /* 13. Live Tri-GPU Execution (Metal / CUDA / Vulkan), CPU f64 Parity, Roofline & Fail-Closed Checks */
    {
        char dev_name[128];
        memset(dev_name, 0, sizeof(dev_name));
        CHECK(ulg_gpu_backend_available(ULG_BACKEND_CPU_F64, dev_name, sizeof(dev_name)) == 1,
              "CPU f64 backend must always be available");

        char cuda_dev[128];
        char vk_dev[128];
        memset(cuda_dev, 0, sizeof(cuda_dev));
        memset(vk_dev, 0, sizeof(vk_dev));
        const int cuda_avail = ulg_gpu_backend_available(ULG_BACKEND_CUDA_GPU, cuda_dev, sizeof(cuda_dev));
        const int vk_avail   = ulg_gpu_backend_available(ULG_BACKEND_VULKAN_GPU, vk_dev, sizeof(vk_dev));

        /* Fail-closed verification for any unavailable GPU backend */
        {
            ulg_world_t* w_fc = NULL;
            CHECK(ulg_world_fork(w, &w_fc) == ULG_OK && w_fc != NULL, "fork for fail-closed GPU check failed");
            ulg_world_stats_t s_before_fc, s_after_fc;
            CHECK(ulg_world_get_stats(w_fc, &s_before_fc) == ULG_OK, "stats pre fail-closed failed");

            ulg_gpu_telemetry_t unused_telem;
            memset(&unused_telem, 0, sizeof(unused_telem));
            if (!cuda_avail) {
                CHECK(ulg_world_step_gpu_backend(w_fc, ULG_BACKEND_CUDA_GPU, 2u, dt, &unused_telem) == ULG_ERR_UNAVAILABLE,
                      "CUDA backend must fail closed with ULG_ERR_UNAVAILABLE when driver/NVRTC absent");
            }
            if (!vk_avail) {
                CHECK(ulg_world_step_gpu_backend(w_fc, ULG_BACKEND_VULKAN_GPU, 2u, dt, &unused_telem) == ULG_ERR_UNAVAILABLE,
                      "Vulkan backend must fail closed with ULG_ERR_UNAVAILABLE when Vulkan 1.3 ICD absent");
            }
#ifndef __APPLE__
            CHECK(ulg_gpu_backend_available(ULG_BACKEND_METAL_GPU, dev_name, sizeof(dev_name)) == 0,
                  "Metal backend must be unavailable on non-Apple host");
            CHECK(ulg_world_step_gpu_backend(w_fc, ULG_BACKEND_METAL_GPU, 2u, dt, &unused_telem) == ULG_ERR_UNAVAILABLE,
                  "Metal backend must fail closed with ULG_ERR_UNAVAILABLE on non-Apple host");
#endif
            CHECK(ulg_world_get_stats(w_fc, &s_after_fc) == ULG_OK, "stats post fail-closed failed");
            CHECK(strcmp(s_before_fc.state_sha256, s_after_fc.state_sha256) == 0 &&
                  s_before_fc.step == s_after_fc.step,
                  "Failed GPU dispatch must leave committed world state bit-identical");
            ulg_world_destroy(w_fc);
        }

        /* Live CUDA Driver/NVRTC GPU parity test when NVIDIA GPU + NVRTC are present */
        if (cuda_avail) {
            ulg_world_t* w_cpu = NULL;
            ulg_world_t* w_cu  = NULL;
            CHECK(ulg_world_fork(w, &w_cpu) == ULG_OK && w_cpu != NULL, "fork w_cpu for CUDA failed");
            CHECK(ulg_world_fork(w, &w_cu) == ULG_OK && w_cu != NULL, "fork w_cu failed");
            const double gpu_dt = 2.0e-6;
            const uint32_t gpu_substeps = 4u;
            ulg_gpu_telemetry_t telem_cpu, telem_cu;
            memset(&telem_cpu, 0, sizeof(telem_cpu));
            memset(&telem_cu, 0, sizeof(telem_cu));
            CHECK(ulg_world_step_gpu_backend(w_cpu, ULG_BACKEND_CPU_F64, gpu_substeps, gpu_dt, &telem_cpu) == ULG_OK,
                  "CPU reference step for CUDA failed");
            CHECK(ulg_world_step_gpu_backend(w_cu, ULG_BACKEND_CUDA_GPU, gpu_substeps, gpu_dt, &telem_cu) == ULG_OK,
                  "Live CUDA ulg_world_step_gpu_backend failed");
            CHECK(telem_cu.backend_kind == (uint32_t)ULG_BACKEND_CUDA_GPU, "expected CUDA backend kind");
            CHECK(telem_cu.active_particles == N && telem_cu.substeps_executed == gpu_substeps,
                  "CUDA telemetry counts mismatch");
            CHECK(telem_cu.flops_executed > 0u && telem_cu.bytes_moved > 0u && telem_cu.host_time_ns > 0u,
                  "CUDA telemetry counters invalid");
            ulg_particle_soa_view_t vc, vg;
            CHECK(ulg_world_get_particles(w_cpu, &vc) == ULG_OK &&
                  ulg_world_get_particles(w_cu, &vg) == ULG_OK, "get_particles CUDA parity failed");
            double max_dx = 0.0, max_dv = 0.0, max_dT = 0.0;
            for (uint32_t i = 0u; i < N; ++i) {
                double ex = fmax(fabs(vg.pos_x[i] - vc.pos_x[i]),
                                 fmax(fabs(vg.pos_y[i] - vc.pos_y[i]), fabs(vg.pos_z[i] - vc.pos_z[i])));
                double ev = fmax(fabs(vg.vel_x[i] - vc.vel_x[i]),
                                 fmax(fabs(vg.vel_y[i] - vc.vel_y[i]), fabs(vg.vel_z[i] - vc.vel_z[i])));
                double eT = fabs(vg.temperature[i] - vc.temperature[i]);
                if (ex > max_dx) max_dx = ex;
                if (ev > max_dv) max_dv = ev;
                if (eT > max_dT) max_dT = eT;
            }
            CHECK(max_dx < 1.0e-4 && max_dv < 1.0e-2 && max_dT < 0.5, "CUDA vs CPU f64 parity exceeded tolerance");
            printf("[PASS] 13a. Live CUDA Driver/NVRTC GPU (%s): max|x_cu-x_cpu|=%.3e m, %.3f GFLOP/s, %.3f GB/s (gpu=%llu ns)\n",
                   telem_cu.device_name, max_dx, telem_cu.achieved_gflops, telem_cu.achieved_gbps,
                   (unsigned long long)telem_cu.gpu_time_ns);
            ulg_world_destroy(w_cpu);
            ulg_world_destroy(w_cu);
        }

        /* Live Vulkan 1.3 SPIR-V compute parity test when Vulkan 1.3 ICD is present */
        if (vk_avail) {
            ulg_world_t* w_cpu = NULL;
            ulg_world_t* w_vk  = NULL;
            CHECK(ulg_world_fork(w, &w_cpu) == ULG_OK && w_cpu != NULL, "fork w_cpu for Vulkan failed");
            CHECK(ulg_world_fork(w, &w_vk) == ULG_OK && w_vk != NULL, "fork w_vk failed");
            const double gpu_dt = 2.0e-6;
            const uint32_t gpu_substeps = 4u;
            ulg_gpu_telemetry_t telem_cpu, telem_vk;
            memset(&telem_cpu, 0, sizeof(telem_cpu));
            memset(&telem_vk, 0, sizeof(telem_vk));
            CHECK(ulg_world_step_gpu_backend(w_cpu, ULG_BACKEND_CPU_F64, gpu_substeps, gpu_dt, &telem_cpu) == ULG_OK,
                  "CPU reference step for Vulkan failed");
            CHECK(ulg_world_step_gpu_backend(w_vk, ULG_BACKEND_VULKAN_GPU, gpu_substeps, gpu_dt, &telem_vk) == ULG_OK,
                  "Live Vulkan ulg_world_step_gpu_backend failed");
            CHECK(telem_vk.backend_kind == (uint32_t)ULG_BACKEND_VULKAN_GPU, "expected Vulkan backend kind");
            CHECK(telem_vk.active_particles == N && telem_vk.substeps_executed == gpu_substeps,
                  "Vulkan telemetry counts mismatch");
            CHECK(telem_vk.flops_executed > 0u && telem_vk.bytes_moved > 0u && telem_vk.host_time_ns > 0u,
                  "Vulkan telemetry counters invalid");
            ulg_particle_soa_view_t vc, vg;
            CHECK(ulg_world_get_particles(w_cpu, &vc) == ULG_OK &&
                  ulg_world_get_particles(w_vk, &vg) == ULG_OK, "get_particles Vulkan parity failed");
            double max_dx = 0.0, max_dv = 0.0, max_dT = 0.0;
            for (uint32_t i = 0u; i < N; ++i) {
                double ex = fmax(fabs(vg.pos_x[i] - vc.pos_x[i]),
                                 fmax(fabs(vg.pos_y[i] - vc.pos_y[i]), fabs(vg.pos_z[i] - vc.pos_z[i])));
                double ev = fmax(fabs(vg.vel_x[i] - vc.vel_x[i]),
                                 fmax(fabs(vg.vel_y[i] - vc.vel_y[i]), fabs(vg.vel_z[i] - vc.vel_z[i])));
                double eT = fabs(vg.temperature[i] - vc.temperature[i]);
                if (ex > max_dx) max_dx = ex;
                if (ev > max_dv) max_dv = ev;
                if (eT > max_dT) max_dT = eT;
            }
            CHECK(max_dx < 1.0e-4 && max_dv < 1.0e-2 && max_dT < 0.5, "Vulkan vs CPU f64 parity exceeded tolerance");
            printf("[PASS] 13b. Live Vulkan 1.3 SPIR-V GPU (%s): max|x_vk-x_cpu|=%.3e m, %.3f GFLOP/s, %.3f GB/s (gpu=%llu ns)\n",
                   telem_vk.device_name, max_dx, telem_vk.achieved_gflops, telem_vk.achieved_gbps,
                   (unsigned long long)telem_vk.gpu_time_ns);
            ulg_world_destroy(w_cpu);
            ulg_world_destroy(w_vk);
        }

#ifdef __APPLE__
        memset(dev_name, 0, sizeof(dev_name));
        CHECK(ulg_gpu_backend_available(ULG_BACKEND_METAL_GPU, dev_name, sizeof(dev_name)) == 1 &&
              dev_name[0] != '\0',
              "Apple Silicon Metal GPU backend must be available on macOS");

        /* Compare live Metal GPU step vs exact CPU f64 reference */
        ulg_world_t* w_cpu = NULL;
        ulg_world_t* w_gpu = NULL;
        CHECK(ulg_world_fork(w, &w_cpu) == ULG_OK && w_cpu != NULL, "fork w_cpu failed");
        CHECK(ulg_world_fork(w, &w_gpu) == ULG_OK && w_gpu != NULL, "fork w_gpu failed");

        const double gpu_dt = 2.0e-6;
        const uint32_t gpu_substeps = 4u;
        ulg_gpu_telemetry_t telem_cpu, telem_gpu;
        memset(&telem_cpu, 0, sizeof(telem_cpu));
        memset(&telem_gpu, 0, sizeof(telem_gpu));

        CHECK(ulg_world_step_gpu_backend(w_cpu, ULG_BACKEND_CPU_F64, gpu_substeps, gpu_dt, &telem_cpu) == ULG_OK,
              "CPU reference step failed");
        CHECK(ulg_world_step_gpu(w_gpu, gpu_substeps, gpu_dt, &telem_gpu) == ULG_OK,
              "Live Metal ulg_world_step_gpu failed");

        CHECK(telem_gpu.backend_kind == (uint32_t)ULG_BACKEND_METAL_GPU, "expected Metal backend kind");
        CHECK(telem_gpu.zero_copy_unified_memory == 1u, "expected Apple Silicon unified memory zero-copy");
        CHECK(telem_gpu.active_particles == N && telem_gpu.substeps_executed == gpu_substeps,
              "Metal telemetry counts mismatch");
        CHECK(telem_gpu.gpu_time_ns > 0u && telem_gpu.host_time_ns > 0u,
              "Metal telemetry timings must be positive");
        CHECK(telem_gpu.flops_executed > 0u && telem_gpu.bytes_moved > 0u,
              "Metal telemetry FLOP/byte counters must be positive");
        CHECK(isfinite(telem_gpu.achieved_gflops) && telem_gpu.achieved_gflops > 0.0 &&
              isfinite(telem_gpu.achieved_gbps) && telem_gpu.achieved_gbps > 0.0,
              "Metal roofline GFLOP/s and GB/s must be strictly positive and finite");

        ulg_particle_soa_view_t vc, vg;
        CHECK(ulg_world_get_particles(w_cpu, &vc) == ULG_OK &&
              ulg_world_get_particles(w_gpu, &vg) == ULG_OK,
              "get_particles for GPU vs CPU parity failed");
        double max_pos_err = 0.0;
        double max_vel_err = 0.0;
        double max_temp_err = 0.0;
        for (uint32_t i = 0u; i < N; ++i) {
            double ex = fabs(vg.pos_x[i] - vc.pos_x[i]);
            double ey = fabs(vg.pos_y[i] - vc.pos_y[i]);
            double ez = fabs(vg.pos_z[i] - vc.pos_z[i]);
            double ev = fmax(fabs(vg.vel_x[i] - vc.vel_x[i]),
                             fmax(fabs(vg.vel_y[i] - vc.vel_y[i]), fabs(vg.vel_z[i] - vc.vel_z[i])));
            double eT = fabs(vg.temperature[i] - vc.temperature[i]);
            if (ex > max_pos_err) max_pos_err = ex;
            if (ey > max_pos_err) max_pos_err = ey;
            if (ez > max_pos_err) max_pos_err = ez;
            if (ev > max_vel_err) max_vel_err = ev;
            if (eT > max_temp_err) max_temp_err = eT;
        }
        CHECK(max_pos_err < 1.0e-4, "Metal f32 vs CPU f64 position error exceeded 1e-4");
        CHECK(max_vel_err < 1.0e-2, "Metal f32 vs CPU f64 velocity error exceeded 1e-2");
        CHECK(max_temp_err < 0.5,   "Metal f32 vs CPU f64 temperature error exceeded 0.5 K");
        ulg_world_destroy(w_cpu);
        ulg_world_destroy(w_gpu);

        /* Larger 2048-particle roofline probe (< 2 MiB unified Metal buffers) */
        ulg_world_config_t bcfg;
        ulg_world_config_init(&bcfg);
        bcfg.max_particles            = 2048u;
        bcfg.grid_nx                  = 20u;
        bcfg.grid_ny                  = 20u;
        bcfg.grid_nz                  = 20u;
        bcfg.enable_moonlab_materials = 0u;
        bcfg.enable_sbnn_surrogate    = 0u;

        ulg_world_t* wb = NULL;
        CHECK(ulg_world_create(&bcfg, &wb) == ULG_OK && wb != NULL, "roofline world create failed");
        const uint32_t NB = 2048u;
        double* bpx = (double*)calloc(NB, sizeof(double));
        double* bpy = (double*)calloc(NB, sizeof(double));
        double* bpz = (double*)calloc(NB, sizeof(double));
        double* bvx = (double*)calloc(NB, sizeof(double));
        double* bvy = (double*)calloc(NB, sizeof(double));
        double* bvz = (double*)calloc(NB, sizeof(double));
        double* bm  = (double*)calloc(NB, sizeof(double));
        double* bh  = (double*)calloc(NB, sizeof(double));
        double* bT  = (double*)calloc(NB, sizeof(double));
        double* bJ  = (double*)calloc(NB, sizeof(double));
        uint32_t* bmid = (uint32_t*)calloc(NB, sizeof(uint32_t));
        CHECK(bpx && bpy && bpz && bvx && bvy && bvz && bm && bh && bT && bJ && bmid, "roofline alloc failed");
        UlgUnifiedMatRow r0;
        CHECK(ulg_world_get_material_row(wb, 0u, &r0) == ULG_OK, "get_material_row failed");
        double cp0 = (double)r0.thermo[2];
        for (uint32_t i = 0u; i < NB; ++i) {
            uint32_t gx = i % 16u;
            uint32_t gy = (i / 16u) % 16u;
            uint32_t gz = i / 256u;
            bpx[i] = 0.25 + 0.50 * ((double)gx / 15.0);
            bpy[i] = 0.25 + 0.50 * ((double)gy / 15.0);
            bpz[i] = 0.25 + 0.50 * ((double)gz / 7.0);
            bvx[i] = 0.05 * ((double)gx / 15.0 - 0.5);
            bvy[i] = -0.04 * ((double)gy / 15.0 - 0.5);
            bvz[i] = 0.03 * ((double)gz / 7.0 - 0.5);
            bm[i]  = 0.01;
            bT[i]  = 310.0 + 40.0 * ((double)gx / 15.0);
            bh[i]  = cp0 * bT[i];
            bJ[i]  = 0.999;
            bmid[i] = 0u;
        }
        ulg_particle_soa_view_t bview;
        memset(&bview, 0, sizeof(bview));
        bview.count = NB; bview.capacity = NB;
        bview.pos_x = bpx; bview.pos_y = bpy; bview.pos_z = bpz;
        bview.vel_x = bvx; bview.vel_y = bvy; bview.vel_z = bvz;
        bview.mass = bm; bview.enthalpy = bh; bview.temperature = bT;
        bview.J = bJ; bview.material_id = bmid;
        CHECK(ulg_world_set_particles(wb, &bview) == ULG_OK, "roofline set_particles failed");
        free(bpx); free(bpy); free(bpz); free(bvx); free(bvy); free(bvz);
        free(bm); free(bh); free(bT); free(bJ); free(bmid);

        ulg_gpu_telemetry_t telem_bench;
        memset(&telem_bench, 0, sizeof(telem_bench));
        CHECK(ulg_world_step_gpu(wb, 8u, 4.0e-6, &telem_bench) == ULG_OK, "Metal roofline step failed");
        CHECK(telem_bench.achieved_gflops > 0.0 && telem_bench.achieved_gbps > 0.0,
              "Metal roofline throughput must be > 0");
        printf("[PASS] 13. Native Metal GPU (%s, unified=%u): max|x_gpu-x_cpu|=%.3e m, "
               "2048p x 8 substeps -> %.3f GFLOP/s, %.3f GB/s (gpu=%llu ns, host=%llu ns); "
               "CUDA(avail=%d)/Vulkan(avail=%d) probes verified\n",
               telem_bench.device_name,
               telem_bench.zero_copy_unified_memory,
               max_pos_err,
               telem_bench.achieved_gflops,
               telem_bench.achieved_gbps,
               (unsigned long long)telem_bench.gpu_time_ns,
               (unsigned long long)telem_bench.host_time_ns,
               cuda_avail, vk_avail);
        ulg_world_destroy(wb);
#else
        printf("[PASS] 13. Tri-GPU dispatch probes verified on non-Apple host (cuda=%d, vulkan=%d, metal=0)\n",
               cuda_avail, vk_avail);
#endif
    }

    /* 14. Embedded CUDA Kernel Source & Precompiled Vulkan 1.3 SPIR-V 1.3 Integrity */
    {
        const char* cuda_src = ulg_cuda_get_mpm_kernel_source();
        CHECK(cuda_src != NULL && strlen(cuda_src) > 4096u, "CUDA kernel source missing");
        CHECK(strstr(cuda_src, "ulg_cuda_mpm_grid_clear") != NULL &&
              strstr(cuda_src, "ulg_cuda_mpm_p2g_scatter") != NULL &&
              strstr(cuda_src, "ulg_cuda_mpm_grid_normalize") != NULL &&
              strstr(cuda_src, "ulg_cuda_mpm_fourier_conduction") != NULL &&
              strstr(cuda_src, "ulg_cuda_mpm_thermal_g2p_and_force") != NULL &&
              strstr(cuda_src, "ulg_cuda_mpm_grid_vel_update") != NULL &&
              strstr(cuda_src, "ulg_cuda_mpm_g2p_advect") != NULL &&
              strstr(cuda_src, "ULG_CUDA_F64") != NULL,
              "CUDA kernel source missing required 7 stages or f64 mode");

        CHECK(ulg_vulkan_get_shader_count() == ULG_VULKAN_MPM_SHADER_COUNT,
              "Vulkan shader count must be 7");
        size_t total_spv_bytes = 0u;
        for (uint32_t s = 0u; s < ULG_VULKAN_MPM_SHADER_COUNT; ++s) {
            const char* sname = ulg_vulkan_get_shader_name(s);
            const char* glsl  = ulg_vulkan_get_shader_glsl(s);
            size_t wc = 0u;
            const uint32_t* words = ulg_vulkan_get_shader_spv(s, &wc);
            CHECK(sname != NULL && glsl != NULL && words != NULL && wc >= 5u,
                  "Vulkan shader metadata or SPIR-V missing");
            CHECK(strstr(glsl, "#version 450") != NULL &&
                  strstr(glsl, "local_size_x = 64") != NULL,
                  "Vulkan GLSL 450 header or local_size_x = 64 missing");
            CHECK(words[0] == 0x07230203u, "SPIR-V magic number mismatch");
            CHECK(ulg_vulkan_validate_spirv_words(words, wc) == 1,
                  "Embedded SPIR-V 1.3 binary failed structural validation");
            total_spv_bytes += wc * sizeof(uint32_t);
        }
        uint32_t bad_magic[5] = { 0xdeadbeefu, 0x00010600u, 0u, 16u, 0u };
        CHECK(ulg_vulkan_validate_spirv_words(bad_magic, 5u) == 0,
              "SPIR-V validator must reject bad magic");
        CHECK(ulg_vulkan_validate_spirv_words(bad_magic, 3u) == 0,
              "SPIR-V validator must reject truncated binary");
        printf("[PASS] 14. Embedded CUDA 7-kernel C source (%zu B, f32+f64) & 7/7 Vulkan 1.3 SPIR-V binaries (%zu B) verified\n",
               strlen(cuda_src), total_spv_bytes);
    }

    /* 15. Additive v2.1 Solver 1: FVM 1D/3D HLLC + MUSCL Sod Shock Tube (CPU FP64 + Metal 3.0 GPU Parity) */
    {
        CHECK(ulg_mp_abi_version() == ULG_MULTIPHYSICS_ABI_VERSION, "v2.1 multiphysics ABI version mismatch");
        const uint32_t N_sod = 200u;
        double u_cpu[600], u_gpu[600];
        for (uint32_t i = 0u; i < N_sod; ++i) {
            double x = ((double)i + 0.5) / (double)N_sod;
            double rho = (x < 0.5) ? 1.0 : 0.125;
            double p   = (x < 0.5) ? 1.0 : 0.1;
            u_cpu[3u * i + 0u] = rho;
            u_cpu[3u * i + 1u] = 0.0;
            u_cpu[3u * i + 2u] = p / 0.4;
        }
        memcpy(u_gpu, u_cpu, sizeof(u_cpu));

        ulg_mp_fvm_config_t fcfg;
        ulg_mp_fvm_config_init(&fcfg);
        fcfg.n_cells = N_sod;
        fcfg.n_steps = 160u;
        fcfg.dx      = 1.0 / (double)N_sod;
        fcfg.dt      = 0.001;
        fcfg.gamma   = 1.4;
        fcfg.use_gpu = 0u;

        ulg_mp_fvm_stats_t fst_cpu;
        CHECK(ulg_mp_step_fvm_hllc(&fcfg, u_cpu, &fst_cpu) == ULG_OK, "FVM Sod CPU step failed");
        CHECK(fst_cpu.used_gpu == 0u && fst_cpu.steps_executed == 160u, "FVM CPU stats mismatch");
        CHECK(fst_cpu.min_rho >= 0.12 && fst_cpu.min_p >= 0.09, "FVM Sod positivity bounds violated");
        CHECK(fst_cpu.max_cfl > 0.0 && fst_cpu.max_cfl <= ULG_MP_FVM_MAX_CFL, "FVM Sod CFL out of bounds");
        CHECK(fst_cpu.rel_mass_drift < 1e-13 && fst_cpu.rel_energy_drift < 1e-13,
              "FVM Sod mass/energy conservation drift exceeded 1e-13");
        uint32_t ic = (uint32_t)(0.55 * (double)N_sod);
        double rho_c = u_cpu[3u * ic + 0u];
        double u_c   = u_cpu[3u * ic + 1u] / rho_c;
        double p_star = 0.4 * (u_cpu[3u * ic + 2u] - 0.5 * rho_c * u_c * u_c);
        CHECK(fabs(p_star - 0.30313) < 0.015, "FVM Sod contact pressure p* mismatch");

        /* Metal 3.0 GPU dispatch + parity vs CPU FP64 */
        fcfg.use_gpu = 1u;
        ulg_mp_fvm_stats_t fst_gpu;
        CHECK(ulg_mp_step_fvm_hllc(&fcfg, u_gpu, &fst_gpu) == ULG_OK, "FVM Sod Metal GPU step failed");
        double sq_err = 0.0, sq_ref = 0.0;
        for (uint32_t i = 0u; i < 3u * N_sod; ++i) {
            double d = u_gpu[i] - u_cpu[i];
            sq_err += d * d;
            sq_ref += u_cpu[i] * u_cpu[i];
        }
        double fvm_gpu_rel_err = sqrt(sq_err / sq_ref);
        CHECK(fvm_gpu_rel_err < 1e-4, "FVM Metal GPU vs CPU FP64 relative error exceeded 1e-4");
#ifdef __APPLE__
        CHECK(ulg_mp_metal_available() == 1 && fst_gpu.used_gpu == 1u && fst_gpu.gpu_time_ns > 0u,
              "Apple Silicon Metal 3.0 FVM kernel must execute on GPU");
        /* Strict < 64 MiB Metal buffer budget check */
        ulg_mp_fvm_config_t huge_fvm = fcfg;
        huge_fvm.n_cells = 2100000u;
        huge_fvm.n_steps = 1u;
        huge_fvm.use_gpu = 1u;
        CHECK(ulg_mp_step_fvm_hllc(&huge_fvm, u_gpu, &fst_gpu) == ULG_ERR_CAPACITY,
              "Metal FVM buffer >= 64 MiB must fail closed with ULG_ERR_CAPACITY");
#endif

        /* Fail-closed CFL > 0.45 guard (must not mutate state) */
        double u_save[600];
        memcpy(u_save, u_cpu, sizeof(u_cpu));
        ulg_mp_fvm_config_t bad_cfl = fcfg;
        bad_cfl.use_gpu = 0u;
        bad_cfl.n_steps = 1u;
        bad_cfl.dt      = 0.005; /* CFL > 2.0 > 0.45 */
        CHECK(ulg_mp_step_fvm_hllc(&bad_cfl, u_save, &fst_cpu) == ULG_ERR_ENVELOPE_EXIT,
              "CFL > 0.45 must fail closed with ULG_ERR_ENVELOPE_EXIT");
        CHECK(memcmp(u_save, u_cpu, sizeof(u_cpu)) == 0, "Failed CFL step must leave state unchanged");

        /* 3D directional-split 5-variable FVM check (4x4x4) */
        double u3d[64 * 5];
        for (uint32_t iz = 0u; iz < 4u; ++iz) {
            for (uint32_t iy = 0u; iy < 4u; ++iy) {
                for (uint32_t ix = 0u; ix < 4u; ++ix) {
                    uint32_t id = (iz * 4u + iy) * 4u + ix;
                    double rho = (ix < 2u) ? 1.0 : 0.5;
                    double p   = (ix < 2u) ? 1.0 : 0.4;
                    u3d[5u * id + 0u] = rho;
                    u3d[5u * id + 1u] = 0.0;
                    u3d[5u * id + 2u] = 0.0;
                    u3d[5u * id + 3u] = 0.0;
                    u3d[5u * id + 4u] = p / 0.4;
                }
            }
        }
        ulg_mp_fvm_config_t f3cfg;
        ulg_mp_fvm_config_init(&f3cfg);
        f3cfg.n_cells = 64u; f3cfg.nx = 4u; f3cfg.ny = 4u; f3cfg.nz = 4u; f3cfg.n_vars = 5u;
        f3cfg.n_steps = 5u; f3cfg.dx = 0.25; f3cfg.dy = 0.25; f3cfg.dz = 0.25; f3cfg.dt = 0.01;
        f3cfg.bc_mode = 1u; /* periodic 3D box */
        ulg_mp_fvm_stats_t fst3d;
        CHECK(ulg_mp_step_fvm_hllc(&f3cfg, u3d, &fst3d) == ULG_OK, "FVM 3D step failed");
        CHECK(fst3d.rel_mass_drift < 1e-13 && fst3d.rel_energy_drift < 1e-13,
              "FVM 3D periodic conservation drift exceeded 1e-13");

        printf("[PASS] 15. Solver 1 FVM HLLC+MUSCL Sod (N=200, t=0.16s): min_rho=%.4f min_p=%.4f p*=%.5f "
               "dM=%.2e dE=%.2e metal_rel_err=%.2e (gpu=%llu ns) 3D_dE=%.2e\n",
               fst_cpu.min_rho, fst_cpu.min_p, p_star,
               fst_cpu.rel_mass_drift, fst_cpu.rel_energy_drift,
               fvm_gpu_rel_err, (unsigned long long)fst_gpu.gpu_time_ns, fst3d.rel_energy_drift);
    }

    /* 16. Additive v2.1 Solver 2: 6-Group Delayed-Precursor Point & 1D Neutronics */
    {
        /* 2-group 1D slab + 6 delayed precursors (stiffness-free dt = 10 s -> equilibrium < 1e-10) */
        ulg_mp_neutronics_config_t ncfg2;
        ulg_mp_neutronics_config_init(&ncfg2, 16u, 2u);
        ncfg2.mode             = ULG_MP_NUC_MODE_TRANSIENT;
        ncfg2.use_keff_scaling = 1u;
        ncfg2.dx               = 10.0;
        ncfg2.dt               = 10.0;
        ncfg2.n_steps          = 250u; /* 2500 s -> exp(-0.0124 * 2500) ~ 3.4e-14 */

        double phi2[16 * 2];
        double prec2[16 * 6];
        for (uint32_t i = 0u; i < 32u; ++i) phi2[i] = 1.0;
        memset(prec2, 0, sizeof(prec2));

        /* First obtain eigenmode flux */
        ncfg2.mode = ULG_MP_NUC_MODE_EIGENVALUE_PREC;
        ncfg2.n_steps = 1u;
        ulg_mp_neutronics_stats_t nst_eig;
        CHECK(ulg_mp_step_neutronics_6group(&ncfg2, phi2, prec2, &nst_eig) == ULG_OK,
              "2-group neutronics eigenvalue failed");
        CHECK(nst_eig.k_eff > 0.5 && nst_eig.k_eff < 2.5 && nst_eig.k_eff_residual < 1e-11,
              "2-group k_eff convergence failed");

        /* Now reset precursors=0 and run coupled implicit-flux + exponential-precursor transient */
        memset(prec2, 0, sizeof(prec2));
        ncfg2.mode = ULG_MP_NUC_MODE_TRANSIENT;
        ncfg2.n_steps = 250u;
        ulg_mp_neutronics_stats_t nst2;
        CHECK(ulg_mp_step_neutronics_6group(&ncfg2, phi2, prec2, &nst2) == ULG_OK,
              "2-group neutronics transient failed");
        CHECK(nst2.max_precursor_eq_err < 1e-10, "2-group 6-precursor equilibrium error exceeded 1e-10");
        CHECK(nst2.min_flux > 0.0 && nst2.min_precursor > 0.0, "2-group flux/precursor positivity failed");

        /* Point kinetics (N=1, 2-group): compare k_eff against exact analytical k_inf */
        ulg_mp_neutronics_config_t ncfg_pt;
        ulg_mp_neutronics_config_init(&ncfg_pt, 1u, 2u);
        ncfg_pt.mode = ULG_MP_NUC_MODE_EIGENVALUE_PREC;
        ncfg_pt.n_steps = 250u;
        ncfg_pt.dt = 10.0;
        double phi_pt[2] = { 1.0, 1.0 };
        double prec_pt[6] = { 0, 0, 0, 0, 0, 0 };
        ulg_mp_neutronics_stats_t nst_pt;
        CHECK(ulg_mp_step_neutronics_6group(&ncfg_pt, phi_pt, prec_pt, &nst_pt) == ULG_OK,
              "Point 2-group neutronics failed");
        double k_inf_exact = (ncfg_pt.nu_sigma_f[0] / ncfg_pt.sigma_t[0])
                           + (ncfg_pt.sigma_s[0u * 6u + 1u] / ncfg_pt.sigma_t[0])
                             * (ncfg_pt.nu_sigma_f[1] / ncfg_pt.sigma_t[1]);
        CHECK(rel_err(nst_pt.k_eff, k_inf_exact) < 1e-12, "Point 2-group k_inf mismatch");
        CHECK(nst_pt.max_precursor_eq_err < 1e-10, "Point 6-precursor equilibrium error exceeded 1e-10");

        /* 6-group 1D slab (N=32) matching test_phase2_facilities.c */
        ulg_mp_neutronics_config_t ncfg6;
        ulg_mp_neutronics_config_init(&ncfg6, 32u, 6u);
        ncfg6.mode = ULG_MP_NUC_MODE_EIGENVALUE_PREC;
        ncfg6.n_steps = 250u;
        ncfg6.dt = 10.0;
        double phi6[32 * 6], prec6[32 * 6];
        for (uint32_t i = 0u; i < 32u * 6u; ++i) { phi6[i] = 1.0; prec6[i] = 0.0; }
        ulg_mp_neutronics_stats_t nst6;
        CHECK(ulg_mp_step_neutronics_6group(&ncfg6, phi6, prec6, &nst6) == ULG_OK,
              "6-group 1D neutronics failed");
        CHECK(nst6.k_eff > 0.5 && nst6.k_eff < 2.5 && nst6.k_eff_residual < 1e-11 &&
              nst6.max_precursor_eq_err < 1e-10,
              "6-group 1D neutronics k_eff/precursor check failed");

        printf("[PASS] 16. Solver 2 Neutronics (6 prec): 2g-1D k_eff=%.8f prec_err=%.2e | "
               "2g-pt k_inf=%.8f (err=%.2e) | 6g-1D k_eff=%.8f prec_err=%.2e\n",
               nst2.k_eff, nst2.max_precursor_eq_err,
               nst_pt.k_eff, rel_err(nst_pt.k_eff, k_inf_exact),
               nst6.k_eff, nst6.max_precursor_eq_err);
    }

    /* 17. Additive v2.1 Solver 3: Stiff Pivoted Rosenbrock-2 Arrhenius 8-Species Chemistry */
    {
        ulg_mp_chem_config_t ccfg;
        ulg_mp_chem_config_init(&ccfg);
        ccfg.n_cells = 1u;
        ccfg.n_steps = 200u;
        ccfg.dt      = 1e-3;
        ccfg.temp_k  = 1400.0;

        /* Canonical order: [CH4, O2, CO2, H2O, N2, Fe, FeO, H2] */
        double y[8] = { 1.0, 3.0, 0.1, 0.5, 4.0, 2.0, 0.05, 0.8 };
        ulg_mp_chem_stats_t cst;
        CHECK(ulg_mp_step_chemistry_rosenbrock2(&ccfg, y, &cst) == ULG_OK,
              "Stiff Rosenbrock-2 chemistry failed");
        CHECK(cst.max_stiffness_kfh > 900.0, "Expected stiff regime kf*h > 900");
        CHECK(cst.max_elem_rel_err < 1e-14, "Elemental C/H/O/N/Fe conservation exceeded 1e-14");
        CHECK(cst.min_concentration >= 0.0, "Species concentration became negative");
        CHECK(y[ULG_CHEM_CO2] > 0.5 && y[ULG_CHEM_FEO] > 0.1, "Reactions did not advance physically");

        /* Fail-closed guard on negative concentration */
        double y_bad[8] = { -0.1, 1.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0 };
        CHECK(ulg_mp_step_chemistry_rosenbrock2(&ccfg, y_bad, &cst) == ULG_ERR_INVALID_ARG,
              "Negative initial concentration must fail closed");

        printf("[PASS] 17. Solver 3 Stiff Rosenbrock-2 Chemistry (kf*h=%.1f): "
               "max_elem_err(C,H,O,N,Fe)=%.2e min_y=%.3e CO2=%.4f FeO=%.4f\n",
               cst.max_stiffness_kfh, cst.max_elem_rel_err, cst.min_concentration,
               y[ULG_CHEM_CO2], y[ULG_CHEM_FEO]);
    }

    /* 18. Additive v2.1 Solver 4: Relativistic Vay & Boris Pusher (CPU FP64 + Metal 3.0 Ds) */
    {
        const double c_si = ULG_MP_C_LIGHT_SI;
        const double qm_p = 9.578833e7;

        /* Regime A: Cyclotron gamma = 100 (10,000 steps) — Vay & Boris CPU + Metal Ds */
        ulg_mp_accel_config_t acfg;
        ulg_mp_accel_config_init(&acfg);
        acfg.n_particles = 1u;
        acfg.n_steps     = 10000u;
        acfg.dt          = 1e-10;
        acfg.B_field[2]  = 8.33;

        const double u_g100 = c_si * sqrt(100.0 * 100.0 - 1.0);
        double p_vc[3] = {0,0,0}, u_vc[3] = {u_g100,0,0}, g_vc[1], gm1_vc[1];
        double p_bc[3] = {0,0,0}, u_bc[3] = {u_g100,0,0}, g_bc[1], gm1_bc[1];
        double p_vg[3] = {0,0,0}, u_vg[3] = {u_g100,0,0}, g_vg[1], gm1_vg[1];
        double qm_arr[1] = { qm_p };
        ulg_mp_accel_stats_t st_vc, st_bc, st_vg;

        acfg.pusher_mode = ULG_MP_PUSHER_VAY; acfg.use_gpu = 0u;
        CHECK(ulg_mp_step_accel_vay_boris(&acfg, p_vc, u_vc, qm_arr, g_vc, gm1_vc, &st_vc) == ULG_OK, "Vay CPU g100 failed");
        acfg.pusher_mode = ULG_MP_PUSHER_BORIS; acfg.use_gpu = 0u;
        CHECK(ulg_mp_step_accel_vay_boris(&acfg, p_bc, u_bc, qm_arr, g_bc, gm1_bc, &st_bc) == ULG_OK, "Boris CPU g100 failed");
        acfg.pusher_mode = ULG_MP_PUSHER_VAY; acfg.use_gpu = 1u;
        CHECK(ulg_mp_step_accel_vay_boris(&acfg, p_vg, u_vg, qm_arr, g_vg, gm1_vg, &st_vg) == ULG_OK, "Vay Metal g100 failed");
        CHECK(st_vc.max_rel_gamma_drift < 1e-12 && st_bc.max_rel_gamma_drift < 1e-12,
              "CPU cyclotron gamma=100 conservation exceeded 1e-12");
        CHECK(st_vg.max_rel_gamma_drift < 1e-6, "Metal cyclotron gamma=100 conservation exceeded 1e-6");

        /* Regime B: Low-velocity v = 100 m/s (1,000 steps) — CPU + Metal Ds */
        ulg_mp_accel_config_t lcfg;
        ulg_mp_accel_config_init(&lcfg);
        lcfg.n_particles = 1u; lcfg.n_steps = 1000u; lcfg.dt = 1e-9; lcfg.B_field[2] = 1.0;
        double v_low = 100.0;
        double g_low = 1.0 / sqrt(1.0 - (v_low * v_low) / (c_si * c_si));
        double p_lc[3] = {0,0,0}, u_lc[3] = {g_low * v_low, 0, 0}, gl_c[1], gm1l_c[1];
        double p_lg[3] = {0,0,0}, u_lg[3] = {g_low * v_low, 0, 0}, gl_g[1], gm1l_g[1];
        ulg_mp_accel_stats_t st_lc, st_lg;
        lcfg.use_gpu = 0u;
        CHECK(ulg_mp_step_accel_vay_boris(&lcfg, p_lc, u_lc, qm_arr, gl_c, gm1l_c, &st_lc) == ULG_OK, "Vay CPU v=100 failed");
        lcfg.use_gpu = 1u;
        CHECK(ulg_mp_step_accel_vay_boris(&lcfg, p_lg, u_lg, qm_arr, gl_g, gm1l_g, &st_lg) == ULG_OK, "Vay Metal v=100 failed");
        CHECK(st_lc.max_rel_gm1_drift < 1e-10 && st_lg.max_rel_gm1_drift < 1e-6,
              "Low-velocity v=100 m/s |d(gam-1)|/(gam0-1) exceeded 1e-6");

        /* Regime C: Cosmic-ray gamma = 1e15, E = 1e6 V/m, B = 0 — CPU + Metal Ds */
        ulg_mp_accel_config_t ccfg_cr;
        ulg_mp_accel_config_init(&ccfg_cr);
        ccfg_cr.n_particles = 1u; ccfg_cr.n_steps = 100u; ccfg_cr.dt = 1e-6;
        ccfg_cr.E_field[0] = 1e6;
        double u_cr = c_si * 1.0e15;
        double p_cc[3] = {0,0,0}, u_cc[3] = {u_cr, 0, 0}, g_cc[1], gm1_cc[1];
        double p_cg[3] = {0,0,0}, u_cg[3] = {u_cr, 0, 0}, g_cg[1], gm1_cg[1];
        ulg_mp_accel_stats_t st_cc, st_cg;
        ccfg_cr.use_gpu = 0u;
        CHECK(ulg_mp_step_accel_vay_boris(&ccfg_cr, p_cc, u_cc, qm_arr, g_cc, gm1_cc, &st_cc) == ULG_OK, "Cosmic ray CPU failed");
        ccfg_cr.use_gpu = 1u;
        CHECK(ulg_mp_step_accel_vay_boris(&ccfg_cr, p_cg, u_cg, qm_arr, g_cg, gm1_cg, &st_cg) == ULG_OK, "Cosmic ray Metal failed");
        double cr_rel = rel_err(g_cg[0], g_cc[0]);
        CHECK(isfinite(g_cc[0]) && isfinite(g_cg[0]) && cr_rel < 1e-6,
              "Cosmic-ray gamma=1e15 Metal vs CPU error exceeded 1e-6");
#ifdef __APPLE__
        CHECK(st_vg.used_gpu == 1u && st_lg.used_gpu == 1u && st_cg.used_gpu == 1u,
              "Metal 3.0 Ds Vay kernel must execute on Apple Silicon GPU");
        /* Strict < 64 MiB Metal buffer budget check */
        ulg_mp_accel_config_t huge_ac = acfg;
        huge_ac.n_particles = 900000u;
        huge_ac.n_steps = 1u;
        huge_ac.use_gpu = 1u;
        CHECK(ulg_mp_step_accel_vay_boris(&huge_ac, p_vg, u_vg, qm_arr, g_vg, gm1_vg, &st_vg) == ULG_ERR_CAPACITY,
              "Metal accel buffer >= 64 MiB must fail closed with ULG_ERR_CAPACITY");
#endif

        printf("[PASS] 18. Solver 4 Vay/Boris (CPU + Metal Ds): g100(cpu=%.2e, boris=%.2e, metal=%.2e) "
               "v100_gm1(cpu=%.2e, metal=%.2e) cr1e15_rel=%.2e\n",
               st_vc.max_rel_gamma_drift, st_bc.max_rel_gamma_drift, st_vg.max_rel_gamma_drift,
               st_lc.max_rel_gm1_drift, st_lg.max_rel_gm1_drift, cr_rel);
    }

    /* 19. Additive v2.1 Solver 5: High-Contrast 10^12:1 3D DEC Potential AMG-PCG & Maxwell Stress */
    {
        const uint32_t dn = 16u;
        const size_t dN = (size_t)dn * dn * dn;
        double*  sigma = (double*)malloc(dN * sizeof(double));
        uint8_t* mask  = (uint8_t*)calloc(dN, sizeof(uint8_t));
        double*  bval  = (double*)calloc(dN, sizeof(double));
        double*  phi   = (double*)calloc(dN, sizeof(double));
        double*  bfld  = (double*)calloc(dN * 3u, sizeof(double));
        double*  mu_r  = (double*)malloc(dN * sizeof(double));
        uint8_t* bmask = (uint8_t*)calloc(dN, sizeof(uint8_t));
        CHECK(sigma && mask && bval && phi && bfld && mu_r && bmask, "DEC alloc failed");

        const double B0 = 1.2;
        for (uint32_t iz = 0u; iz < dn; ++iz) {
            for (uint32_t iy = 0u; iy < dn; ++iy) {
                for (uint32_t ix = 0u; ix < dn; ++ix) {
                    size_t id = ((size_t)iz * dn + iy) * dn + ix;
                    sigma[id] = (ix < 8u) ? 5.96e7 : 5.96e-5; /* 10^12:1 Cu / air */
                    if (ix == 0u)        { mask[id] = 1u; bval[id] = 1.0; }
                    else if (ix + 1u == dn) { mask[id] = 1u; bval[id] = 0.0; }
                    bfld[3u * id + 2u] = B0;
                    mu_r[id]  = (iz < 8u) ? 5000.0 : 1.0;
                    bmask[id] = (iz < 8u) ? 1u : 0u;
                }
            }
        }

        ulg_mp_dec_config_t dcfg;
        ulg_mp_dec_config_init(&dcfg, dn, dn, dn);
        dcfg.max_iters = 60u;
        dcfg.tol       = 1e-12;
        dcfg.b_field   = bfld;
        dcfg.mu_r      = mu_r;
        dcfg.body_mask = bmask;

        ulg_mp_dec_stats_t dst;
        CHECK(ulg_mp_solve_dec_potential(&dcfg, sigma, NULL, mask, bval, phi, &dst) == ULG_OK,
              "DEC 10^12:1 AMG-PCG solve failed");
        CHECK(dst.converged == 1u && dst.relative_residual < 1e-12,
              "DEC 10^12:1 AMG-PCG did not converge to < 1e-12");
        CHECK(fabs(dst.contrast_ratio - 1.0e12) / 1.0e12 < 1e-12, "Contrast ratio must be 1e12");

        /* Exact analytical 1D series-resistor potential */
        double g_face[15], r_tot = 0.0;
        for (uint32_t ix = 0u; ix < dn - 1u; ++ix) {
            double sa = (ix < 8u) ? 5.96e7 : 5.96e-5;
            double sb = (ix + 1u < 8u) ? 5.96e7 : 5.96e-5;
            g_face[ix] = (2.0 * sa * sb) / (sa + sb);
            r_tot += 1.0 / g_face[ix];
        }
        double J_cur = 1.0 / r_tot, r_acc = 0.0, max_phi_err = 0.0;
        for (uint32_t ix = 0u; ix < dn; ++ix) {
            double exact = 1.0 - J_cur * r_acc;
            double e = fabs(phi[ix] - exact);
            if (e > max_phi_err) max_phi_err = e;
            if (ix + 1u < dn) r_acc += 1.0 / g_face[ix];
        }
        CHECK(max_phi_err < 1e-12, "DEC 10^12:1 potential vs analytical error exceeded 1e-12");

        /* Verify ferromagnetic air-gap Maxwell stress force Fz = B0^2 * A / (2 mu0) * (1 - 1/5000) */
        double f_gap_exact = (B0 * B0 * 1.0) / (2.0 * ULG_MP_MU0_SI) * (1.0 - 1.0 / 5000.0);
        double f_rel_err = rel_err(dst.maxwell_force[2], f_gap_exact);
        CHECK(f_rel_err < 1e-8, "DEC Maxwell stress air-gap force mismatch");

        printf("[PASS] 19. Solver 5 DEC 10^12:1 AMG-PCG (16^3, %u iters): rel_res=%.2e "
               "phi_err=%.2e F_maxwell_z=%.2f N (rel_err=%.2e)\n",
               dst.iterations, dst.relative_residual, max_phi_err,
               dst.maxwell_force[2], f_rel_err);

        free(sigma); free(mask); free(bval); free(phi); free(bfld); free(mu_r); free(bmask);
    }

    /* 20. Additive v2.1 Exact Reverse-Mode Adjoints (FVM & Vay) vs Central Finite Differences */
    {
        /* 20a. FVM HLLC + MUSCL reverse-mode adjoint vs FD */
        const uint32_t Nf = 16u;
        double rho0[16], u0[16], p0[16];
        double w_p[16], w_E[16];
        for (uint32_t i = 0u; i < Nf; ++i) {
            double th1 = 2.0 * 3.14159265358979323846 * ((double)i + 0.37) / (double)Nf;
            double th2 = 2.0 * 3.14159265358979323846 * ((double)i + 0.23) / (double)Nf;
            double th3 = 2.0 * 3.14159265358979323846 * ((double)i + 0.41) / (double)Nf;
            rho0[i] = 1.0 + 0.18 * sin(th1) + 0.05 * cos(2.0 * th2);
            u0[i]   = 0.25 + 0.12 * cos(th1);
            p0[i]   = 1.2 + 0.22 * cos(th3) - 0.06 * sin(2.0 * th2);
            w_p[i]  = 0.8 * sin((double)(i + 1u) * 0.91);
            w_E[i]  = 0.5 * cos((double)(i + 1u) * 0.63);
        }
        ulg_mp_fvm_config_t afcfg;
        ulg_mp_fvm_config_init(&afcfg);
        afcfg.n_cells = Nf; afcfg.n_steps = 3u; afcfg.bc_mode = 1u;
        afcfg.dx = 1.0 / (double)Nf; afcfg.dt = 0.008; afcfg.gamma = 1.4;

        double dr0[16], du0[16], dp0[16];
        double r_out[16], u_out[16], p_out[16], E_out[16];
        CHECK(ulg_mp_fvm_adjoint(&afcfg, rho0, u0, p0, NULL, NULL, w_p, w_E,
                                 r_out, u_out, p_out, E_out, dr0, du0, dp0) == ULG_OK,
              "ulg_mp_fvm_adjoint failed");

        double max_fvm_adj_err = 0.0;
        const double eps_f = 1e-6;
        for (uint32_t idx = 0u; idx < Nf; idx += 3u) {
            for (int kind = 0; kind < 2; ++kind) {
                double rp[16], rm[16], pp[16], pm[16];
                memcpy(rp, rho0, sizeof(rho0)); memcpy(rm, rho0, sizeof(rho0));
                memcpy(pp, p0,   sizeof(p0));   memcpy(pm, p0,   sizeof(p0));
                if (kind == 0) { rp[idx] += eps_f; rm[idx] -= eps_f; }
                else           { pp[idx] += eps_f; pm[idx] -= eps_f; }

                double Up[48], Um[48];
                for (uint32_t j = 0u; j < Nf; ++j) {
                    Up[3u*j+0u] = rp[j]; Up[3u*j+1u] = rp[j]*u0[j]; Up[3u*j+2u] = pp[j]/0.4 + 0.5*rp[j]*u0[j]*u0[j];
                    Um[3u*j+0u] = rm[j]; Um[3u*j+1u] = rm[j]*u0[j]; Um[3u*j+2u] = pm[j]/0.4 + 0.5*rm[j]*u0[j]*u0[j];
                }
                CHECK(ulg_mp_step_fvm_hllc(&afcfg, Up, NULL) == ULG_OK, "FVM FD+ failed");
                CHECK(ulg_mp_step_fvm_hllc(&afcfg, Um, NULL) == ULG_OK, "FVM FD- failed");
                double Lp = 0.0, Lm = 0.0;
                for (uint32_t j = 0u; j < Nf; ++j) {
                    double pj_p = 0.4 * (Up[3u*j+2u] - 0.5 * Up[3u*j+1u]*Up[3u*j+1u] / Up[3u*j+0u]);
                    double pj_m = 0.4 * (Um[3u*j+2u] - 0.5 * Um[3u*j+1u]*Um[3u*j+1u] / Um[3u*j+0u]);
                    Lp += w_p[j] * pj_p + w_E[j] * Up[3u*j+2u];
                    Lm += w_p[j] * pj_m + w_E[j] * Um[3u*j+2u];
                }
                double fd = (Lp - Lm) / (2.0 * eps_f);
                double ad = (kind == 0) ? dr0[idx] : dp0[idx];
                double e  = rel_err(ad, fd);
                if (e > max_fvm_adj_err) max_fvm_adj_err = e;
            }
        }
        CHECK(max_fvm_adj_err < 1e-6, "FVM reverse-mode adjoint vs FD exceeded 1e-6");

        /* 20b. Vay relativistic reverse-mode adjoint vs FD */
        ulg_mp_accel_config_t avcfg;
        ulg_mp_accel_config_init(&avcfg);
        avcfg.n_particles = 2u; avcfg.n_steps = 6u; avcfg.dt = 1e-9;
        avcfg.E_field[0] = 2.0e5; avcfg.E_field[1] = -1.2e5; avcfg.E_field[2] = 0.7e5;
        avcfg.B_field[0] = 0.25;  avcfg.B_field[1] = -0.40;  avcfg.B_field[2] = 1.80;

        double vpos0[6] = { 0.1, -0.2, 0.05,  -0.15, 0.3, -0.1 };
        double vu0[6]   = { 1.2e8, -0.6e8, 0.4e8,  -0.8e8, 1.5e8, 0.3e8 };
        double vqm[2]   = { 9.578833e7, -1.758820e11 * 1e-3 };
        double dL_dp[6] = { 0.7, -0.4, 0.9,  -0.3, 0.6, 0.5 };
        double dL_du[6] = { 1e-8, -2e-8, 1.5e-8,  -1.2e-8, 0.8e-8, -0.9e-8 };
        double dL_dg[2] = { 1.4, -0.9 };
        double dL_dE[3], dL_dB[3], g_pos0[6], g_u0[6];
        CHECK(ulg_mp_vay_adjoint(&avcfg, vpos0, vu0, vqm, dL_dp, dL_du, dL_dg,
                                 NULL, NULL, NULL, g_pos0, g_u0, dL_dE, dL_dB) == ULG_OK,
              "ulg_mp_vay_adjoint failed");

        double max_vay_adj_err = 0.0;
        for (int axis = 0; axis < 3; ++axis) {
            /* FD w.r.t. E_field[axis] */
            double eps_E = 1.0;
            ulg_mp_accel_config_t cp = avcfg, cm = avcfg;
            cp.E_field[axis] += eps_E; cm.E_field[axis] -= eps_E;
            double pp[6], pm[6], up[6], um[6], gp[2], gm[2];
            memcpy(pp, vpos0, sizeof(pp)); memcpy(pm, vpos0, sizeof(pm));
            memcpy(up, vu0, sizeof(up));   memcpy(um, vu0, sizeof(um));
            CHECK(ulg_mp_step_accel_vay_boris(&cp, pp, up, vqm, gp, NULL, NULL) == ULG_OK, "Vay FD E+ failed");
            CHECK(ulg_mp_step_accel_vay_boris(&cm, pm, um, vqm, gm, NULL, NULL) == ULG_OK, "Vay FD E- failed");
            double Lp = 0.0, Lm = 0.0;
            for (int j = 0; j < 6; ++j) { Lp += dL_dp[j]*pp[j] + dL_du[j]*up[j]; Lm += dL_dp[j]*pm[j] + dL_du[j]*um[j]; }
            for (int j = 0; j < 2; ++j) { Lp += dL_dg[j]*gp[j]; Lm += dL_dg[j]*gm[j]; }
            double fd_E = (Lp - Lm) / (2.0 * eps_E);
            double eE = rel_err(dL_dE[axis], fd_E);
            if (eE > max_vay_adj_err) max_vay_adj_err = eE;

            /* FD w.r.t. B_field[axis] */
            double eps_B = 1e-6;
            cp = avcfg; cm = avcfg;
            cp.B_field[axis] += eps_B; cm.B_field[axis] -= eps_B;
            memcpy(pp, vpos0, sizeof(pp)); memcpy(pm, vpos0, sizeof(pm));
            memcpy(up, vu0, sizeof(up));   memcpy(um, vu0, sizeof(um));
            CHECK(ulg_mp_step_accel_vay_boris(&cp, pp, up, vqm, gp, NULL, NULL) == ULG_OK, "Vay FD B+ failed");
            CHECK(ulg_mp_step_accel_vay_boris(&cm, pm, um, vqm, gm, NULL, NULL) == ULG_OK, "Vay FD B- failed");
            Lp = 0.0; Lm = 0.0;
            for (int j = 0; j < 6; ++j) { Lp += dL_dp[j]*pp[j] + dL_du[j]*up[j]; Lm += dL_dp[j]*pm[j] + dL_du[j]*um[j]; }
            for (int j = 0; j < 2; ++j) { Lp += dL_dg[j]*gp[j]; Lm += dL_dg[j]*gm[j]; }
            double fd_B = (Lp - Lm) / (2.0 * eps_B);
            double eB = rel_err(dL_dB[axis], fd_B);
            if (eB > max_vay_adj_err) max_vay_adj_err = eB;
        }
        CHECK(max_vay_adj_err < 1e-7, "Vay reverse-mode adjoint vs FD exceeded 1e-7");

        printf("[PASS] 20. Exact Reverse-Mode Adjoints vs FD: fvm_max_rel_err=%.2e  vay_EB_max_rel_err=%.2e\n",
               max_fvm_adj_err, max_vay_adj_err);
    }

    /* 21. Phase 8 Audit Regression Suite (All 10 Native C11 / Metal / Adjoint Findings) */
    {
        /* 21a. DEC random unaligned 10^12:1 checkerboard (16^3), max_iters=1 fail-closed, negative scalar guards */
        {
            const uint32_t dn = 16u;
            const size_t dN = (size_t)dn * dn * dn;
            double*  sig  = (double*)malloc(dN * sizeof(double));
            uint8_t* mask = (uint8_t*)calloc(dN, sizeof(uint8_t));
            double*  bval = (double*)calloc(dN, sizeof(double));
            double*  phi  = (double*)calloc(dN, sizeof(double));
            CHECK(sig && mask && bval && phi, "DEC regression alloc failed");

            /* Deterministic xorshift32 unaligned random 10^12:1 checkerboard */
            uint32_t rng = 0x12345678u;
            for (uint32_t iz = 0u; iz < dn; ++iz) {
                for (uint32_t iy = 0u; iy < dn; ++iy) {
                    for (uint32_t ix = 0u; ix < dn; ++ix) {
                        size_t id = ((size_t)iz * dn + iy) * dn + ix;
                        rng ^= rng << 13u; rng ^= rng >> 17u; rng ^= rng << 5u;
                        sig[id] = (rng & 1u) ? 5.96e7 : 5.96e-5;
                        if (ix == 0u)           { mask[id] = 1u; bval[id] = 1.0; }
                        else if (ix + 1u == dn) { mask[id] = 1u; bval[id] = 0.0; }
                    }
                }
            }
            ulg_mp_dec_config_t dcfg;
            ulg_mp_dec_config_init(&dcfg, dn, dn, dn);
            dcfg.max_iters = 500u;
            dcfg.tol = 1e-12;
            ulg_mp_dec_stats_t dst;
            CHECK(ulg_mp_solve_dec_potential(&dcfg, sig, NULL, mask, bval, phi, &dst) == ULG_OK,
                  "DEC random unaligned 10^12:1 checkerboard failed");
            CHECK(dst.converged == 1u && dst.relative_residual < 1e-12,
                  "DEC random unaligned 10^12:1 checkerboard did not reach < 1e-12");

            /* max_iters=1 must fail closed with ULG_ERR_ENVELOPE_EXIT */
            ulg_mp_dec_config_t d1 = dcfg;
            d1.max_iters = 1u;
            CHECK(ulg_mp_solve_dec_potential(&d1, sig, NULL, mask, bval, phi, &dst) == ULG_ERR_ENVELOPE_EXIT,
                  "DEC max_iters=1 must fail closed with ULG_ERR_ENVELOPE_EXIT");

            /* Negative tol / mu0 / eps0 and oversized max_iters must fail with ULG_ERR_INVALID_ARG */
            ulg_mp_dec_config_t dbad = dcfg;
            dbad.tol = -1e-6;
            CHECK(ulg_mp_solve_dec_potential(&dbad, sig, NULL, mask, bval, phi, &dst) == ULG_ERR_INVALID_ARG,
                  "DEC negative tol must fail closed");
            dbad = dcfg; dbad.mu0 = -1.0;
            CHECK(ulg_mp_solve_dec_potential(&dbad, sig, NULL, mask, bval, phi, &dst) == ULG_ERR_INVALID_ARG,
                  "DEC negative mu0 must fail closed");
            dbad = dcfg; dbad.eps0 = -1.0;
            CHECK(ulg_mp_solve_dec_potential(&dbad, sig, NULL, mask, bval, phi, &dst) == ULG_ERR_INVALID_ARG,
                  "DEC negative eps0 must fail closed");
            dbad = dcfg; dbad.max_iters = 200000u;
            CHECK(ulg_mp_solve_dec_potential(&dbad, sig, NULL, mask, bval, phi, &dst) == ULG_ERR_INVALID_ARG,
                  "DEC max_iters > 100000 must fail closed");

            free(sig); free(mask); free(bval); free(phi);
        }

        /* 21b. 3D strong double-rarefaction positivity (rho=1, p=0.01, u=+/-2, dx=0.1) + 1D contradictory nx */
        {
            double u3d[8 * 4 * 4 * 5];
            for (uint32_t iz = 0u; iz < 4u; ++iz) {
                for (uint32_t iy = 0u; iy < 4u; ++iy) {
                    for (uint32_t ix = 0u; ix < 8u; ++ix) {
                        uint32_t id = (iz * 4u + iy) * 8u + ix;
                        double rho = 1.0, p = 0.01;
                        double ux = (ix < 4u) ? -2.0 : 2.0;
                        u3d[5u*id+0u] = rho;
                        u3d[5u*id+1u] = rho * ux;
                        u3d[5u*id+2u] = 0.0;
                        u3d[5u*id+3u] = 0.0;
                        u3d[5u*id+4u] = p / 0.4 + 0.5 * rho * ux * ux;
                    }
                }
            }
            ulg_mp_fvm_config_t r3cfg;
            ulg_mp_fvm_config_init(&r3cfg);
            r3cfg.n_cells = 128u; r3cfg.nx = 8u; r3cfg.ny = 4u; r3cfg.nz = 4u; r3cfg.n_vars = 5u;
            r3cfg.n_steps = 10u; r3cfg.dx = 0.1; r3cfg.dy = 0.1; r3cfg.dz = 0.1; r3cfg.dt = 0.01;
            r3cfg.bc_mode = 0u;
            ulg_mp_fvm_stats_t rst;
            CHECK(ulg_mp_step_fvm_hllc(&r3cfg, u3d, &rst) == ULG_OK,
                  "3D Mach-17 rarefaction positivity limiter failed");
            CHECK(rst.min_rho > r3cfg.rho_floor && rst.min_p > r3cfg.p_floor,
                  "3D rarefaction violated positivity floors");

            /* 1D contradictory nx != n_cells must be rejected */
            ulg_mp_fvm_config_t bad1d;
            ulg_mp_fvm_config_init(&bad1d);
            bad1d.n_cells = 8u; bad1d.nx = 5u; bad1d.ny = 1u; bad1d.nz = 1u; bad1d.n_vars = 3u;
            double u1d[24];
            for (uint32_t i = 0u; i < 8u; ++i) { u1d[3u*i]=1.0; u1d[3u*i+1u]=0.0; u1d[3u*i+2u]=2.5; }
            CHECK(ulg_mp_step_fvm_hllc(&bad1d, u1d, NULL) == ULG_ERR_INVALID_ARG,
                  "1D FVM contradictory nx != n_cells must fail with ULG_ERR_INVALID_ARG");
        }

        /* 21c. Aliased ulg_mp_fvm_adjoint (rho_out == rho0) + active positivity-floor 0 < theta < 1 FD check */
        {
            const uint32_t Nf = 8u;
            double rho0[8], u0[8], p0[8], w_r[8], w_p[8];
            for (uint32_t i = 0u; i < Nf; ++i) {
                double ang1 = 2.0 * 3.14159265358979323846 * ((double)i + 0.37) / (double)Nf;
                double ang2 = 2.0 * 3.14159265358979323846 * ((double)i + 0.23) / (double)Nf;
                rho0[i] = 2.0e-8 + 0.4e-8 * sin(ang1);
                u0[i]   = (i < Nf / 2u) ? (-1.0 + 0.05 * (double)i) : (1.0 + 0.05 * (double)(i - Nf / 2u));
                p0[i]   = 1.5e-8 + 0.3e-8 * cos(ang2);
                w_r[i]  = 0.4 * cos((double)i + 0.3);
                w_p[i]  = 0.7 * sin((double)i + 0.5);
            }
            ulg_mp_fvm_config_t ac;
            ulg_mp_fvm_config_init(&ac);
            ac.n_cells = Nf; ac.n_steps = 2u; ac.bc_mode = 1u;
            ac.dx = 0.1; ac.dt = 0.01; ac.gamma = 1.4;
            ac.rho_floor = 1e-8; ac.p_floor = 1e-8;

            double r_ref[8], u_ref[8], p_ref[8], E_ref[8], dr_ref[8], du_ref[8], dp_ref[8];
            CHECK(ulg_mp_fvm_adjoint(&ac, rho0, u0, p0, w_r, NULL, w_p, NULL,
                                     r_ref, u_ref, p_ref, E_ref, dr_ref, du_ref, dp_ref) == ULG_OK,
                  "Active-theta FVM adjoint failed");

            /* Pointer-aliasing test: rho_out==rho0, u_out==u0, p_out==p0 */
            double r_al[8], u_al[8], p_al[8], dr_al[8], du_al[8], dp_al[8];
            memcpy(r_al, rho0, sizeof(rho0));
            memcpy(u_al, u0, sizeof(u0));
            memcpy(p_al, p0, sizeof(p0));
            CHECK(ulg_mp_fvm_adjoint(&ac, r_al, u_al, p_al, w_r, NULL, w_p, NULL,
                                     r_al, u_al, p_al, NULL, dr_al, du_al, dp_al) == ULG_OK,
                  "Aliased FVM adjoint failed");
            for (uint32_t i = 0u; i < Nf; ++i) {
                CHECK(fabs(dr_al[i] - dr_ref[i]) <= 1e-15 && fabs(du_al[i] - du_ref[i]) <= 1e-15 &&
                      fabs(dp_al[i] - dp_ref[i]) <= 1e-15,
                      "Aliased ulg_mp_fvm_adjoint diverged from unaliased result");
            }

            /* Confirm 0 < theta < 1 is genuinely active (floor sensitivity > 0) and matches central FD < 1e-4 */
            ulg_mp_fvm_config_t ac_bump = ac;
            ac_bump.p_floor = ac.p_floor * (1.0 + 1e-4);
            double p_bump[8];
            CHECK(ulg_mp_fvm_adjoint(&ac_bump, rho0, u0, p0, NULL, NULL, NULL, NULL,
                                     NULL, NULL, p_bump, NULL, NULL, NULL, NULL) == ULG_OK,
                  "Active-theta floor probe failed");
            double floor_sens = 0.0;
            for (uint32_t i = 0u; i < Nf; ++i) floor_sens = fmax(floor_sens, fabs(p_bump[i] - p_ref[i]));
            CHECK(floor_sens > 1e-15, "Expected 0 < theta < 1 positivity limiter to be active");

            double max_th_err = 0.0;
            const double eps_t = 1e-13;
            for (uint32_t idx = 0u; idx < Nf; ++idx) {
                double rp[8], rm[8], rpo[8], rmo[8], ppo[8], pmo[8];
                memcpy(rp, rho0, sizeof(rho0)); memcpy(rm, rho0, sizeof(rho0));
                rp[idx] += eps_t; rm[idx] -= eps_t;
                CHECK(ulg_mp_fvm_adjoint(&ac, rp, u0, p0, NULL, NULL, NULL, NULL,
                                         rpo, NULL, ppo, NULL, NULL, NULL, NULL) == ULG_OK, "Active-theta FD+ failed");
                CHECK(ulg_mp_fvm_adjoint(&ac, rm, u0, p0, NULL, NULL, NULL, NULL,
                                         rmo, NULL, pmo, NULL, NULL, NULL, NULL) == ULG_OK, "Active-theta FD- failed");
                double Lp = 0.0, Lm = 0.0;
                for (uint32_t j = 0u; j < Nf; ++j) {
                    Lp += w_r[j] * rpo[j] + w_p[j] * ppo[j];
                    Lm += w_r[j] * rmo[j] + w_p[j] * pmo[j];
                }
                double fd = (Lp - Lm) / (2.0 * eps_t);
                double e = rel_err(dr_ref[idx], fd);
                if (e > max_th_err) max_th_err = e;
            }
            CHECK(max_th_err < 1e-4, "Active-theta FVM adjoint vs central FD exceeded 1e-4");
        }

        /* 21d. ulg_mp_vay_adjoint rejects Boris (INVALID_ARG) & use_gpu=2 (UNAVAILABLE) */
        {
            ulg_mp_accel_config_t vc;
            ulg_mp_accel_config_init(&vc);
            vc.n_particles = 1u; vc.n_steps = 2u; vc.dt = 1e-9;
            double vp[3] = {0,0,0}, vu[3] = {1e7,0,0}, vq[1] = {1e7};
            vc.pusher_mode = ULG_MP_PUSHER_BORIS;
            CHECK(ulg_mp_vay_adjoint(&vc, vp, vu, vq, NULL, NULL, NULL,
                                     NULL, NULL, NULL, NULL, NULL, NULL, NULL) == ULG_ERR_INVALID_ARG,
                  "ulg_mp_vay_adjoint must reject Boris mode");
            vc.pusher_mode = ULG_MP_PUSHER_VAY;
            vc.use_gpu = 2u;
            CHECK(ulg_mp_vay_adjoint(&vc, vp, vu, vq, NULL, NULL, NULL,
                                     NULL, NULL, NULL, NULL, NULL, NULL, NULL) == ULG_ERR_UNAVAILABLE,
                  "ulg_mp_vay_adjoint must reject use_gpu=2 with ULG_ERR_UNAVAILABLE");
        }

        /* 21e. Metal Ds Vay pre-rescale (gamma=1e15, B=(1,1,1), dt=1e-3) + overflow/underflow/gamma-collapse */
        {
            const double c_si = ULG_MP_C_LIGHT_SI;
            double qm1[1] = { 9.578833e7 };

            /* gamma=1e15, B=(1,1,1), dt=1e-3: runs natively on Metal Ds with ZERO overflow */
            ulg_mp_accel_config_t mc;
            ulg_mp_accel_config_init(&mc);
            mc.n_particles = 1u; mc.n_steps = 10u; mc.dt = 1e-3;
            mc.B_field[0] = 1.0; mc.B_field[1] = 1.0; mc.B_field[2] = 1.0;
            double p0[3] = {0,0,0}, u0[3] = {c_si * 1e15, 0, 0}, g0[1];
            double p1[3] = {0,0,0}, u1[3] = {c_si * 1e15, 0, 0}, g1[1];
            ulg_mp_accel_stats_t s0, s1;
            mc.use_gpu = 0u;
            CHECK(ulg_mp_step_accel_vay_boris(&mc, p0, u0, qm1, g0, NULL, &s0) == ULG_OK, "Vay 1e15+B CPU failed");
            mc.use_gpu = 1u;
            CHECK(ulg_mp_step_accel_vay_boris(&mc, p1, u1, qm1, g1, NULL, &s1) == ULG_OK, "Vay 1e15+B Metal failed");
            CHECK(rel_err(g1[0], g0[0]) < 1e-6, "Vay 1e15+B Metal vs CPU parity exceeded 1e-6");
#ifdef __APPLE__
            CHECK(s1.used_gpu == 1u, "Vay gamma=1e15, B=(1,1,1), dt=1e-3 must run natively on Metal Ds");
#endif

            /* gamma=1.4e19: AUTO (use_gpu=1) falls back cleanly to CPU FP64; STRICT (use_gpu=2) fails closed */
            ulg_mp_accel_config_t ec = mc;
            ec.dt = 1e-6; ec.B_field[0] = 0.0; ec.B_field[1] = 0.0; ec.B_field[2] = 1.0;
            double pe0[3]={0,0,0}, ue0[3]={c_si*1.4e19,0,0}, ge0[1];
            double pe1[3]={0,0,0}, ue1[3]={c_si*1.4e19,0,0}, ge1[1];
            double pe2[3]={0,0,0}, ue2[3]={c_si*1.4e19,0,0}, ge2[1];
            ec.use_gpu = 0u;
            CHECK(ulg_mp_step_accel_vay_boris(&ec, pe0, ue0, qm1, ge0, NULL, &s0) == ULG_OK, "Vay 1.4e19 CPU failed");
            ec.use_gpu = 1u;
            CHECK(ulg_mp_step_accel_vay_boris(&ec, pe1, ue1, qm1, ge1, NULL, &s1) == ULG_OK, "Vay 1.4e19 AUTO failed");
            CHECK(rel_err(ge1[0], ge0[0]) < 1e-12, "Vay 1.4e19 AUTO must match CPU FP64 exactly");
#ifdef __APPLE__
            CHECK(s1.used_gpu == 0u, "Vay 1.4e19 AUTO must fall back to CPU FP64");
            ec.use_gpu = 2u;
            CHECK(ulg_mp_step_accel_vay_boris(&ec, pe2, ue2, qm1, ge2, NULL, NULL) == ULG_ERR_ENVELOPE_EXIT,
                  "Vay 1.4e19 STRICT GPU must fail closed with ULG_ERR_ENVELOPE_EXIT");
#endif

            /* dt=1e-45: AUTO falls back cleanly to CPU FP64; STRICT fails closed */
            ulg_mp_accel_config_t dc;
            ulg_mp_accel_config_init(&dc);
            dc.n_particles = 1u; dc.n_steps = 5u; dc.dt = 1e-45; dc.E_field[0] = 1e6;
            double pd0[3]={0,0,0}, ud0[3]={c_si*10.0,0,0};
            double pd1[3]={0,0,0}, ud1[3]={c_si*10.0,0,0};
            double pd2[3]={0,0,0}, ud2[3]={c_si*10.0,0,0};
            dc.use_gpu = 0u;
            CHECK(ulg_mp_step_accel_vay_boris(&dc, pd0, ud0, qm1, NULL, NULL, &s0) == ULG_OK, "Vay dt=1e-45 CPU failed");
            dc.use_gpu = 1u;
            CHECK(ulg_mp_step_accel_vay_boris(&dc, pd1, ud1, qm1, NULL, NULL, &s1) == ULG_OK, "Vay dt=1e-45 AUTO failed");
            CHECK(pd0[0] > 0.0 && rel_err(pd1[0], pd0[0]) < 1e-12, "Vay dt=1e-45 AUTO must match CPU FP64");
#ifdef __APPLE__
            CHECK(s1.used_gpu == 0u, "Vay dt=1e-45 AUTO must fall back to CPU FP64");
            dc.use_gpu = 2u;
            CHECK(ulg_mp_step_accel_vay_boris(&dc, pd2, ud2, qm1, NULL, NULL, NULL) == ULG_ERR_ENVELOPE_EXIT,
                  "Vay dt=1e-45 STRICT GPU must fail closed");
#endif

            /* FVM gamma=1+1e-9 collapse guard: AUTO falls back to CPU FP64, STRICT fails closed */
            ulg_mp_fvm_config_t gc;
            ulg_mp_fvm_config_init(&gc);
            gc.n_cells = 4u; gc.n_steps = 1u; gc.dx = 0.1; gc.dt = 1e-4; gc.gamma = 1.0 + 1e-9;
            double ug0[12], ug1[12], ug2[12];
            for (uint32_t i = 0u; i < 4u; ++i) {
                ug0[3u*i]=1.0; ug0[3u*i+1u]=0.0; ug0[3u*i+2u]=1.0/1e-9;
            }
            memcpy(ug1, ug0, sizeof(ug0)); memcpy(ug2, ug0, sizeof(ug0));
            ulg_mp_fvm_stats_t fs0, fs1;
            gc.use_gpu = 0u;
            CHECK(ulg_mp_step_fvm_hllc(&gc, ug0, &fs0) == ULG_OK, "FVM gamma=1+1e-9 CPU failed");
            gc.use_gpu = 1u;
            CHECK(ulg_mp_step_fvm_hllc(&gc, ug1, &fs1) == ULG_OK, "FVM gamma=1+1e-9 AUTO failed");
            CHECK(rel_err(fs1.min_p, fs0.min_p) < 1e-12, "FVM gamma=1+1e-9 AUTO must match CPU FP64");
#ifdef __APPLE__
            CHECK(fs1.used_gpu == 0u, "FVM gamma=1+1e-9 AUTO must fall back to CPU FP64");
            gc.use_gpu = 2u;
            CHECK(ulg_mp_step_fvm_hllc(&gc, ug2, NULL) == ULG_ERR_ENVELOPE_EXIT,
                  "FVM gamma=1+1e-9 STRICT GPU must fail closed");

            /* Direct Metal hook input validation (Finding 10) */
            ulg_mp_fvm_config_t bad_mf;
            ulg_mp_fvm_config_init(&bad_mf);
            bad_mf.n_cells = 0u;
            CHECK(ulg_mp_metal_fvm_hllc_1d(&bad_mf, ug0, NULL) == ULG_ERR_INVALID_ARG,
                  "Direct ulg_mp_metal_fvm_hllc_1d N=0 must return ULG_ERR_INVALID_ARG");
            ulg_mp_accel_config_t bad_ma;
            ulg_mp_accel_config_init(&bad_ma);
            bad_ma.n_particles = 0u;
            CHECK(ulg_mp_metal_accel_vay_boris(&bad_ma, p0, u0, qm1, NULL, NULL, NULL) == ULG_ERR_INVALID_ARG,
                  "Direct ulg_mp_metal_accel_vay_boris N=0 must return ULG_ERR_INVALID_ARG");
#endif
        }

        /* 21f. Solver 2 max_power_iters=2 fail-closed + Solver 3 extreme 1e155 fail-closed */
        {
            ulg_mp_neutronics_config_t nc;
            ulg_mp_neutronics_config_init(&nc, 16u, 2u);
            nc.max_power_iters = 2u;
            double phi[32], prec[96];
            for (uint32_t i = 0u; i < 32u; ++i) phi[i] = 1.0;
            memset(prec, 0, sizeof(prec));
            CHECK(ulg_mp_step_neutronics_6group(&nc, phi, prec, NULL) == ULG_ERR_ENVELOPE_EXIT,
                  "Solver 2 max_power_iters=2 must fail closed with ULG_ERR_ENVELOPE_EXIT");
            nc.max_power_iters = 200000u;
            CHECK(ulg_mp_step_neutronics_6group(&nc, phi, prec, NULL) == ULG_ERR_INVALID_ARG,
                  "Solver 2 max_power_iters > 100000 must fail with ULG_ERR_INVALID_ARG");

            ulg_mp_chem_config_t chc;
            ulg_mp_chem_config_init(&chc);
            chc.n_cells = 1u; chc.n_steps = 1u; chc.dt = 1e-3; chc.temp_k = 1400.0;
            double y_ext[8] = { 1e155, 1e155, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0 };
            CHECK(ulg_mp_step_chemistry_rosenbrock2(&chc, y_ext, NULL) == ULG_ERR_ENVELOPE_EXIT,
                  "Solver 3 extreme 1e155 overflow must fail closed with ULG_ERR_ENVELOPE_EXIT");
        }

        printf("[PASS] 21. Phase 8 Remediation Regressions: DEC random 10^12:1 + fail-closed, "
               "3D Mach-17 rarefaction, aliased/active-theta FVM adjoint, Vay adjoint guards, "
               "Metal Ds 1e15+B / 1.4e19 / dt=1e-45 / gamma=1+1e-9, Nuc & Chem fail-closed\n");
    }

    /* 22. Phase 9A Suite: 5/5 Apple Metal 3.0 GPU Multiphysics Parity + 5/5 Exact C11 Reverse-Mode Adjoints */
    {
        /* 22a. ABI v2.2 & v2.1 binary struct layout preservation */
        CHECK(ulg_mp_abi_version() == 0x00020200u, "Multiphysics ABI must be v2.2 (0x00020200)");
        CHECK(offsetof(ulg_mp_neutronics_config_t, use_gpu) == offsetof(ulg_mp_neutronics_config_t, reserved0),
              "ulg_mp_neutronics_config_t use_gpu/reserved0 offset mismatch");
        CHECK(offsetof(ulg_mp_dec_stats_t, used_gpu) == offsetof(ulg_mp_dec_stats_t, reserved0),
              "ulg_mp_dec_stats_t used_gpu/reserved0 offset mismatch");

        /* 22b. Solver 1: 3D FVM HLLC + Van Leer MUSCL-Hancock + 5-var Positivity Limiter on Metal 3.0 */
        double fvm3d_rel = 0.0;
        uint64_t fvm3d_gpu_ns = 0u;
        {
            const uint32_t nx = 6u, ny = 6u, nz = 6u;
            const uint32_t nc = nx * ny * nz;
            double* u_cpu = (double*)malloc((size_t)nc * 5u * sizeof(double));
            double* u_gpu = (double*)malloc((size_t)nc * 5u * sizeof(double));
            double* u_str = (double*)malloc((size_t)nc * 5u * sizeof(double));
            CHECK(u_cpu && u_gpu && u_str, "3D FVM Metal test alloc failed");
            for (uint32_t iz = 0u; iz < nz; ++iz) {
                for (uint32_t iy = 0u; iy < ny; ++iy) {
                    for (uint32_t ix = 0u; ix < nx; ++ix) {
                        uint32_t id = (iz * ny + iy) * nx + ix;
                        int core = (ix >= 2u && ix <= 3u && iy >= 2u && iy <= 3u && iz >= 2u && iz <= 3u);
                        double rho = core ? 1.4 : 0.7;
                        double p   = core ? 1.5 : 0.45;
                        double ux  = 0.15 * sin(2.0 * 3.14159265358979323846 * (double)ix / (double)nx);
                        double uy  = -0.12 * cos(2.0 * 3.14159265358979323846 * (double)iy / (double)ny);
                        double uz  = 0.10 * sin(2.0 * 3.14159265358979323846 * (double)iz / (double)nz);
                        u_cpu[5u*id+0u] = rho;
                        u_cpu[5u*id+1u] = rho * ux;
                        u_cpu[5u*id+2u] = rho * uy;
                        u_cpu[5u*id+3u] = rho * uz;
                        u_cpu[5u*id+4u] = p / 0.4 + 0.5 * rho * (ux*ux + uy*uy + uz*uz);
                    }
                }
            }
            memcpy(u_gpu, u_cpu, (size_t)nc * 5u * sizeof(double));
            memcpy(u_str, u_cpu, (size_t)nc * 5u * sizeof(double));

            ulg_mp_fvm_config_t fc3;
            ulg_mp_fvm_config_init(&fc3);
            fc3.n_cells = nc; fc3.nx = nx; fc3.ny = ny; fc3.nz = nz; fc3.n_vars = 5u;
            fc3.n_steps = 8u; fc3.dx = 0.2; fc3.dy = 0.2; fc3.dz = 0.2; fc3.dt = 0.01;
            fc3.bc_mode = 1u;

            ulg_mp_fvm_stats_t stc, stg, sts;
            fc3.use_gpu = 0u;
            CHECK(ulg_mp_step_fvm_hllc(&fc3, u_cpu, &stc) == ULG_OK, "3D FVM CPU failed");
            fc3.use_gpu = 1u;
            CHECK(ulg_mp_step_fvm_hllc(&fc3, u_gpu, &stg) == ULG_OK, "3D FVM Metal AUTO failed");
            double sqe = 0.0, sqr = 0.0;
            for (size_t i = 0u; i < (size_t)nc * 5u; ++i) {
                double d = u_gpu[i] - u_cpu[i];
                sqe += d * d; sqr += u_cpu[i] * u_cpu[i];
            }
            fvm3d_rel = sqrt(sqe / sqr);
            fvm3d_gpu_ns = stg.gpu_time_ns;
            CHECK(fvm3d_rel < 1e-4, "3D FVM Metal vs CPU parity exceeded 1e-4");
            CHECK(stg.rel_mass_drift < 1e-5 && stg.rel_energy_drift < 1e-5,
                  "3D FVM Metal mass/energy drift exceeded 1e-5");
#ifdef __APPLE__
            CHECK(stg.used_gpu == 1u && stg.gpu_time_ns > 0u, "3D FVM Metal must execute on GPU");
            fc3.use_gpu = 2u;
            CHECK(ulg_mp_step_fvm_hllc(&fc3, u_str, &sts) == ULG_OK && sts.used_gpu == 1u,
                  "3D FVM Metal strict use_gpu=2 failed");
            /* 3D CFL > 0.45 fail-closed on Metal */
            double* u_cfl = (double*)malloc((size_t)nc * 5u * sizeof(double));
            CHECK(u_cfl != NULL, "3D FVM CFL test alloc failed");
            memcpy(u_cfl, u_gpu, (size_t)nc * 5u * sizeof(double));
            ulg_mp_fvm_config_t bad3 = fc3;
            bad3.n_steps = 1u; bad3.dt = 0.5;
            CHECK(ulg_mp_step_fvm_hllc(&bad3, u_cfl, NULL) == ULG_ERR_ENVELOPE_EXIT,
                  "3D FVM Metal CFL > 0.45 must fail closed");
            CHECK(memcmp(u_cfl, u_gpu, (size_t)nc * 5u * sizeof(double)) == 0,
                  "3D FVM Metal failed CFL must leave state unchanged");
            free(u_cfl);
#endif
            free(u_cpu); free(u_gpu); free(u_str);
        }

        /* 22c. Solver 2: 6-Group Delayed-Precursor Neutronics on Metal 3.0 Ds */
        double nuc_keff_err = 0.0, nuc_prec_err = 0.0, nuc_trans_rel = 0.0;
        uint64_t nuc_gpu_ns = 0u;
        {
            const uint32_t nc = 16u, ng = 6u;
            ulg_mp_neutronics_config_t ncfg;
            ulg_mp_neutronics_config_init(&ncfg, nc, ng);
            ncfg.dx = 8.0; ncfg.dt = 10.0; ncfg.n_steps = 200u; /* 2000 s -> exp(-0.0124*2000) ~ 1.7e-11 */
            ncfg.mode = ULG_MP_NUC_MODE_EIGENVALUE_PREC;
            ncfg.use_keff_scaling = 1u;
            ncfg.max_power_iters = 2000u;

            double phi_c[16 * 6], prec_c[16 * 6], phi_g[16 * 6], prec_g[16 * 6];
            for (uint32_t i = 0u; i < nc * ng; ++i) { phi_c[i] = 1.0; phi_g[i] = 1.0; }
            memset(prec_c, 0, sizeof(prec_c)); memset(prec_g, 0, sizeof(prec_g));

            ulg_mp_neutronics_stats_t nsc, nsg;
            ulg_mp_gpu_exec_stats_t gsc, gsg;
            CHECK(ulg_mp_step_neutronics_6group_ex(&ncfg, 0u, phi_c, prec_c, &nsc, &gsc) == ULG_OK,
                  "6-group neutronics CPU eigenvalue failed");
            CHECK(ulg_mp_step_neutronics_6group_ex(&ncfg, 1u, phi_g, prec_g, &nsg, &gsg) == ULG_OK,
                  "6-group neutronics Metal Ds eigenvalue failed");
            nuc_keff_err = rel_err(nsg.k_eff, nsc.k_eff);
            nuc_prec_err = nsg.max_precursor_eq_err;
            nuc_gpu_ns   = gsg.gpu_time_ns;
            CHECK(nuc_keff_err < 1e-5, "6-group neutronics Metal k_eff parity exceeded 1e-5");
            CHECK(nuc_prec_err < 1e-5, "6-group neutronics Metal precursor eq err exceeded 1e-5");
#ifdef __APPLE__
            CHECK(gsg.used_gpu == 1u && gsg.gpu_time_ns > 0u,
                  "6-group neutronics eigenvalue must execute on Metal 3.0 GPU");
#endif
            /* Transient mode parity CPU vs Metal Ds (strict use_gpu=2 on Apple) */
            ncfg.mode = ULG_MP_NUC_MODE_TRANSIENT;
            ncfg.n_steps = 25u; ncfg.dt = 0.5;
            double pt_c[16 * 6], ct_c[16 * 6], pt_g[16 * 6], ct_g[16 * 6];
            memcpy(pt_c, phi_c, sizeof(phi_c)); memcpy(pt_g, phi_c, sizeof(phi_c));
            memset(ct_c, 0, sizeof(ct_c)); memset(ct_g, 0, sizeof(ct_g));
            CHECK(ulg_mp_step_neutronics_6group_ex(&ncfg, 0u, pt_c, ct_c, &nsc, &gsc) == ULG_OK,
                  "6-group neutronics CPU transient failed");
            uint32_t gpu_mode = 1u;
#ifdef __APPLE__
            gpu_mode = 2u;
#endif
            CHECK(ulg_mp_step_neutronics_6group_ex(&ncfg, gpu_mode, pt_g, ct_g, &nsg, &gsg) == ULG_OK,
                  "6-group neutronics Metal Ds transient failed");
            double sqe = 0.0, sqr = 0.0;
            for (uint32_t i = 0u; i < nc * ng; ++i) {
                double d = pt_g[i] - pt_c[i];
                sqe += d * d; sqr += pt_c[i] * pt_c[i];
            }
            for (uint32_t i = 0u; i < nc * 6u; ++i) {
                double d = ct_g[i] - ct_c[i];
                sqe += d * d; sqr += ct_c[i] * ct_c[i];
            }
            nuc_trans_rel = sqrt(sqe / sqr);
            CHECK(nuc_trans_rel < 1e-5, "6-group neutronics transient Metal parity exceeded 1e-5");
#ifdef __APPLE__
            CHECK(gsg.used_gpu == 1u && gsg.gpu_time_ns > 0u,
                  "6-group neutronics transient strict GPU must execute on Metal 3.0");
#endif
        }

        /* 22d. Solver 3: Batched Stiff Rosenbrock-2 Arrhenius Chemistry on Metal 3.0 Ds (kf*h > 900) */
        double chem_gpu_elem = 0.0, chem_gpu_rel = 0.0, chem_kfh = 0.0;
        uint64_t chem_gpu_ns = 0u;
        {
            const uint32_t nc = 32u;
            double sp_c[32 * 8], sp_g[32 * 8], temps[32];
            for (uint32_t c = 0u; c < nc; ++c) {
                temps[c] = 1320.0 + 7.5 * (double)c;
                sp_c[8u*c+0u] = 1.0 + 0.02 * (double)(c % 5u); /* CH4 */
                sp_c[8u*c+1u] = 3.0 + 0.05 * (double)(c % 4u); /* O2  */
                sp_c[8u*c+2u] = 0.1;                           /* CO2 */
                sp_c[8u*c+3u] = 0.5;                           /* H2O */
                sp_c[8u*c+4u] = 4.0;                           /* N2  */
                sp_c[8u*c+5u] = 2.0 + 0.03 * (double)(c % 3u); /* Fe  */
                sp_c[8u*c+6u] = 0.05;                          /* FeO */
                sp_c[8u*c+7u] = 0.8;                           /* H2  */
            }
            memcpy(sp_g, sp_c, sizeof(sp_c));

            ulg_mp_chem_config_t chc;
            ulg_mp_chem_config_init(&chc);
            chc.n_cells = nc; chc.n_steps = 120u; chc.dt = 1e-3;
            chc.temp_k = 1400.0; chc.cell_temp_k = temps;

            ulg_mp_chem_stats_t csc, csg;
            ulg_mp_gpu_exec_stats_t gsc, gsg;
            CHECK(ulg_mp_step_chemistry_rosenbrock2_ex(&chc, 0u, sp_c, &csc, &gsc) == ULG_OK,
                  "Batched chemistry CPU failed");
            uint32_t gpu_mode = 1u;
#ifdef __APPLE__
            gpu_mode = 2u;
#endif
            CHECK(ulg_mp_step_chemistry_rosenbrock2_ex(&chc, gpu_mode, sp_g, &csg, &gsg) == ULG_OK,
                  "Batched chemistry Metal Ds failed");
            chem_kfh = csg.max_stiffness_kfh;
            chem_gpu_elem = csg.max_elem_rel_err;
            chem_gpu_ns = gsg.gpu_time_ns;
            double sqe = 0.0, sqr = 0.0;
            for (uint32_t i = 0u; i < nc * 8u; ++i) {
                double d = sp_g[i] - sp_c[i];
                sqe += d * d; sqr += sp_c[i] * sp_c[i];
            }
            chem_gpu_rel = sqrt(sqe / sqr);
            CHECK(chem_kfh > 900.0, "Batched chemistry Metal test must be stiff (kf*h > 900)");
            CHECK(chem_gpu_elem < 1e-10, "Batched chemistry Metal Ds elemental conservation exceeded 1e-10");
            CHECK(chem_gpu_rel < 1e-5, "Batched chemistry Metal Ds species parity vs CPU FP64 exceeded 1e-5");
            CHECK(csg.min_concentration >= 0.0, "Batched chemistry Metal produced negative concentration");
#ifdef __APPLE__
            CHECK(gsg.used_gpu == 1u && gsg.gpu_time_ns > 0u,
                  "Batched chemistry strict GPU must execute on Metal 3.0 Ds");
#endif
        }

        /* 22e. Solver 5: 10^12:1 3D DEC Elliptic Potential on Metal 3.0 Ds + direct SpMV/RB-GS hook */
        double dec_gpu_res = 0.0, dec_gpu_rel = 0.0;
        uint64_t dec_gpu_ns = 0u;
        {
            const uint32_t dn = 12u;
            const size_t dN = (size_t)dn * dn * dn;
            double*  sig   = (double*)malloc(dN * sizeof(double));
            uint8_t* mask  = (uint8_t*)calloc(dN, sizeof(uint8_t));
            double*  bval  = (double*)calloc(dN, sizeof(double));
            double*  phi_c = (double*)calloc(dN, sizeof(double));
            double*  phi_g = (double*)calloc(dN, sizeof(double));
            CHECK(sig && mask && bval && phi_c && phi_g, "DEC Metal test alloc failed");
            for (uint32_t iz = 0u; iz < dn; ++iz) {
                for (uint32_t iy = 0u; iy < dn; ++iy) {
                    for (uint32_t ix = 0u; ix < dn; ++ix) {
                        size_t id = ((size_t)iz * dn + iy) * dn + ix;
                        sig[id] = (ix < dn / 2u) ? 5.96e7 : 5.96e-5;
                        if (ix == 0u)           { mask[id] = 1u; bval[id] = 1.0; }
                        else if (ix + 1u == dn) { mask[id] = 1u; bval[id] = 0.0; }
                    }
                }
            }
            ulg_mp_dec_config_t dcfg;
            ulg_mp_dec_config_init(&dcfg, dn, dn, dn);
            dcfg.max_iters = 80u; dcfg.tol = 1e-11;

            ulg_mp_dec_stats_t dsc, dsg;
            ulg_mp_gpu_exec_stats_t gsc, gsg;
            CHECK(ulg_mp_solve_dec_potential_ex(&dcfg, 0u, sig, NULL, mask, bval, phi_c, &dsc, &gsc) == ULG_OK,
                  "DEC 10^12:1 CPU failed");
            uint32_t gpu_mode = 1u;
#ifdef __APPLE__
            gpu_mode = 2u;
#endif
            CHECK(ulg_mp_solve_dec_potential_ex(&dcfg, gpu_mode, sig, NULL, mask, bval, phi_g, &dsg, &gsg) == ULG_OK,
                  "DEC 10^12:1 Metal Ds failed");
            dec_gpu_res = dsg.relative_residual;
            dec_gpu_ns  = gsg.gpu_time_ns;
            double sqe = 0.0, sqr = 0.0;
            for (size_t i = 0u; i < dN; ++i) {
                double d = phi_g[i] - phi_c[i];
                sqe += d * d; sqr += phi_c[i] * phi_c[i];
            }
            dec_gpu_rel = sqrt(sqe / sqr);
            CHECK(dsg.converged == 1u && dec_gpu_res < 1e-8, "DEC 10^12:1 Metal Ds rel_res exceeded 1e-8");
            CHECK(dec_gpu_rel < 1e-6, "DEC 10^12:1 Metal Ds phi parity vs CPU FP64 exceeded 1e-6");
#ifdef __APPLE__
            CHECK(dsg.used_gpu == 1u && gsg.used_gpu == 1u && gsg.gpu_time_ns > 0u,
                  "DEC 10^12:1 strict GPU must execute on Metal 3.0 Ds");
            /* Direct ulg_mp_metal_dec_spmv_rbgs guard + SpMV smoke test */
            double gx8[8] = {1,0,1,0,1,0,1,0}, gy8[8] = {1,1,0,0,1,1,0,0}, gz8[8] = {1,1,1,1,0,0,0,0};
            double dd8[8] = {3,3,3,3,3,3,3,3}, x8[8] = {1,2,3,4,5,6,7,8}, out8[8];
            uint8_t bc8[8] = {1,0,0,0,0,0,0,1};
            uint64_t spmv_ns = 0u;
            CHECK(ulg_mp_metal_dec_spmv_rbgs(1u, 2u, 2u, 0u, 1u, gx8, gy8, gz8, dd8, bc8, x8, NULL, out8, &spmv_ns) == ULG_ERR_INVALID_ARG,
                  "ulg_mp_metal_dec_spmv_rbgs nx=1 must fail closed");
            CHECK(ulg_mp_metal_dec_spmv_rbgs(2u, 2u, 2u, 0u, 1u, gx8, gy8, gz8, dd8, bc8, x8, NULL, out8, &spmv_ns) == ULG_OK,
                  "ulg_mp_metal_dec_spmv_rbgs 2x2x2 SpMV failed");
            CHECK(out8[0] == 0.0 && out8[7] == 0.0 && isfinite(out8[1]), "ulg_mp_metal_dec_spmv_rbgs output invalid");
#endif
            free(sig); free(mask); free(bval); free(phi_c); free(phi_g);
        }

        /* 22f. Exact C11 Reverse-Mode Adjoint #3: ulg_mp_chemistry_adjoint vs Central FD */
        double max_chem_adj_err = 0.0;
        {
            const uint32_t nc = 2u;
            double sp0[16] = {
                1.0, 2.8, 0.15, 0.45, 3.5, 1.8, 0.08, 0.7,
                0.8, 2.4, 0.20, 0.60, 3.0, 1.5, 0.12, 0.9
            };
            double ct0[2] = { 1380.0, 1460.0 };
            double cot[16];
            for (int i = 0; i < 16; ++i) cot[i] = 0.3 + 0.25 * sin(1.1 * (double)i + 0.2);

            ulg_mp_chem_config_t cc;
            ulg_mp_chem_config_init(&cc);
            cc.n_cells = nc; cc.n_steps = 4u; cc.dt = 5e-4;
            cc.temp_k = ct0[0]; cc.cell_temp_k = ct0;

            double sp_out[16], g_sp0[16], g_T[2], g_A[3];
            CHECK(ulg_mp_chemistry_adjoint(&cc, sp0, cot, sp_out, g_sp0, g_T, g_A) == ULG_OK,
                  "ulg_mp_chemistry_adjoint failed");

            /* Pointer-aliasing safety check */
            double sp_al[16], g_sp_al[16], g_T_al[2], g_A_al[3];
            memcpy(sp_al, sp0, sizeof(sp0));
            CHECK(ulg_mp_chemistry_adjoint(&cc, sp_al, cot, sp_al, g_sp_al, g_T_al, g_A_al) == ULG_OK,
                  "Aliased ulg_mp_chemistry_adjoint failed");
            for (int i = 0; i < 16; ++i) {
                CHECK(fabs(sp_al[i] - sp_out[i]) <= 1e-15 && fabs(g_sp_al[i] - g_sp0[i]) <= 1e-15,
                      "Aliased ulg_mp_chemistry_adjoint diverged");
            }
            CHECK(fabs(g_T_al[0] - g_T[0]) <= 1e-15 && fabs(g_A_al[0] - g_A[0]) <= 1e-15,
                  "Aliased chemistry adjoint T/A diverged");

            /* Central FD vs dL_dspecies0 */
            const double eps_y = 1e-6;
            for (int idx = 0; idx < 16; ++idx) {
                double yp[16], ym[16];
                memcpy(yp, sp0, sizeof(sp0)); memcpy(ym, sp0, sizeof(sp0));
                yp[idx] += eps_y; ym[idx] -= eps_y;
                CHECK(ulg_mp_step_chemistry_rosenbrock2(&cc, yp, NULL) == ULG_OK, "Chem FD y+ failed");
                CHECK(ulg_mp_step_chemistry_rosenbrock2(&cc, ym, NULL) == ULG_OK, "Chem FD y- failed");
                double Lp = 0.0, Lm = 0.0;
                for (int j = 0; j < 16; ++j) { Lp += cot[j] * yp[j]; Lm += cot[j] * ym[j]; }
                double fd = (Lp - Lm) / (2.0 * eps_y);
                double e = rel_err(g_sp0[idx], fd);
                if (e > max_chem_adj_err) max_chem_adj_err = e;
            }
            /* Central FD vs dL_dtemp_k */
            for (uint32_t c = 0u; c < nc; ++c) {
                double eps_T = 1e-6 * ct0[c];
                double tp[2] = { ct0[0], ct0[1] }, tm[2] = { ct0[0], ct0[1] };
                tp[c] += eps_T; tm[c] -= eps_T;
                ulg_mp_chem_config_t cp = cc, cm = cc;
                cp.cell_temp_k = tp; cm.cell_temp_k = tm;
                double yp[16], ym[16];
                memcpy(yp, sp0, sizeof(sp0)); memcpy(ym, sp0, sizeof(sp0));
                CHECK(ulg_mp_step_chemistry_rosenbrock2(&cp, yp, NULL) == ULG_OK, "Chem FD T+ failed");
                CHECK(ulg_mp_step_chemistry_rosenbrock2(&cm, ym, NULL) == ULG_OK, "Chem FD T- failed");
                double Lp = 0.0, Lm = 0.0;
                for (int j = 0; j < 16; ++j) { Lp += cot[j] * yp[j]; Lm += cot[j] * ym[j]; }
                double fd = (Lp - Lm) / (2.0 * eps_T);
                double e = rel_err(g_T[c], fd);
                if (e > max_chem_adj_err) max_chem_adj_err = e;
            }
            /* Central FD vs dL_dA_f[0..2] */
            for (int r = 0; r < 3; ++r) {
                double eps_A = 1e-6 * cc.A_pre[r];
                ulg_mp_chem_config_t cp = cc, cm = cc;
                cp.A_pre[r] += eps_A; cm.A_pre[r] -= eps_A;
                double yp[16], ym[16];
                memcpy(yp, sp0, sizeof(sp0)); memcpy(ym, sp0, sizeof(sp0));
                CHECK(ulg_mp_step_chemistry_rosenbrock2(&cp, yp, NULL) == ULG_OK, "Chem FD A+ failed");
                CHECK(ulg_mp_step_chemistry_rosenbrock2(&cm, ym, NULL) == ULG_OK, "Chem FD A- failed");
                double Lp = 0.0, Lm = 0.0;
                for (int j = 0; j < 16; ++j) { Lp += cot[j] * yp[j]; Lm += cot[j] * ym[j]; }
                double fd = (Lp - Lm) / (2.0 * eps_A);
                double e = rel_err(g_A[r], fd);
                if (e > max_chem_adj_err) max_chem_adj_err = e;
            }
            CHECK(max_chem_adj_err < 1e-5, "ulg_mp_chemistry_adjoint vs central FD exceeded 1e-5");

            /* Fail-closed guards */
            double bad_sp[16];
            memcpy(bad_sp, sp0, sizeof(sp0)); bad_sp[0] = -0.1;
            CHECK(ulg_mp_chemistry_adjoint(&cc, bad_sp, cot, sp_out, g_sp0, g_T, g_A) == ULG_ERR_INVALID_ARG,
                  "Chemistry adjoint must reject negative concentration");
        }

        /* 22g. Exact C11 Reverse-Mode Adjoint #4: ulg_mp_neutronics_adjoint vs Central FD */
        double max_nuc_adj_err = 0.0;
        {
            const uint32_t nc = 4u, ng = 6u;
            ulg_mp_neutronics_config_t nc6;
            ulg_mp_neutronics_config_init(&nc6, nc, ng);
            nc6.dx = 8.0; nc6.dt = 0.02; nc6.n_steps = 3u;
            nc6.bc_mode = 0u; /* Marshak vacuum */
            nc6.mode = ULG_MP_NUC_MODE_TRANSIENT;
            nc6.use_keff_scaling = 0u;

            double phi0[4 * 6], prec0[4 * 6], sa0[4 * 6], nsf0[4 * 6];
            double w_phi[4 * 6], w_prec[4 * 6];
            for (uint32_t c = 0u; c < nc; ++c) {
                for (uint32_t g = 0u; g < ng; ++g) {
                    size_t id = (size_t)c * ng + g;
                    double sig_s_out = 0.0;
                    for (uint32_t gp = 0u; gp < ng; ++gp) {
                        if (gp != g) sig_s_out += nc6.sigma_s[g * 6u + gp];
                    }
                    double base_sa = nc6.sigma_t[g] - nc6.sigma_s[g * 6u + g] - sig_s_out;
                    phi0[id]  = 1.0 + 0.15 * sin(0.7 * (double)id + 0.2);
                    sa0[id]   = base_sa * (1.0 + 0.08 * (double)c);
                    nsf0[id]  = nc6.nu_sigma_f[g] * (1.0 + 0.05 * (double)(nc - 1u - c));
                    w_phi[id] = 0.5 + 0.3 * cos(0.9 * (double)id + 0.4);
                }
                for (uint32_t k = 0u; k < 6u; ++k) {
                    size_t pid = (size_t)c * 6u + k;
                    prec0[pid]  = 0.2 + 0.05 * (double)(c + k);
                    w_prec[pid] = 0.4 + 0.2 * sin(0.6 * (double)pid + 0.1);
                }
            }

            double phi_out[24], prec_out[24], g_phi0[24], g_prec0[24], g_sa[24], g_nsf[24];
            CHECK(ulg_mp_neutronics_adjoint(&nc6, phi0, prec0, sa0, nsf0, w_phi, w_prec,
                                            phi_out, prec_out, g_phi0, g_prec0, g_sa, g_nsf) == ULG_OK,
                  "6-group ulg_mp_neutronics_adjoint failed");

            /* Pointer-aliasing safety check */
            double phi_al[24], prec_al[24], g_phi_al[24], g_prec_al[24], g_sa_al[24], g_nsf_al[24];
            memcpy(phi_al, phi0, sizeof(phi0)); memcpy(prec_al, prec0, sizeof(prec0));
            CHECK(ulg_mp_neutronics_adjoint(&nc6, phi_al, prec_al, sa0, nsf0, w_phi, w_prec,
                                            phi_al, prec_al, g_phi_al, g_prec_al, g_sa_al, g_nsf_al) == ULG_OK,
                  "Aliased ulg_mp_neutronics_adjoint failed");
            for (int i = 0; i < 24; ++i) {
                CHECK(fabs(phi_al[i] - phi_out[i]) <= 1e-15 && fabs(g_phi_al[i] - g_phi0[i]) <= 1e-15 &&
                      fabs(g_sa_al[i] - g_sa[i]) <= 1e-15 && fabs(g_nsf_al[i] - g_nsf[i]) <= 1e-15,
                      "Aliased ulg_mp_neutronics_adjoint diverged");
            }

            /* Central FD checks across phi0, prec0, cell_sigma_a, cell_nu_sigma_f */
            const double eps_n = 1e-6;
            for (int idx = 0; idx < 24; ++idx) {
                double pp[24], pm[24], po[24], co[24];
                /* dL/dphi0 (fast groups have inv_v/dt ~ 1e-7 -> exact adj ~ 1e-9 while FD rounds to 0; guard abs floor 1e-7) */
                memcpy(pp, phi0, sizeof(phi0)); memcpy(pm, phi0, sizeof(phi0));
                pp[idx] += eps_n; pm[idx] -= eps_n;
                CHECK(ulg_mp_neutronics_adjoint(&nc6, pp, prec0, sa0, nsf0, NULL, NULL, po, co, NULL, NULL, NULL, NULL) == ULG_OK, "Nuc FD phi+ failed");
                double Lp = 0.0, Lm = 0.0;
                for (int j = 0; j < 24; ++j) Lp += w_phi[j] * po[j] + w_prec[j] * co[j];
                CHECK(ulg_mp_neutronics_adjoint(&nc6, pm, prec0, sa0, nsf0, NULL, NULL, po, co, NULL, NULL, NULL, NULL) == ULG_OK, "Nuc FD phi- failed");
                for (int j = 0; j < 24; ++j) Lm += w_phi[j] * po[j] + w_prec[j] * co[j];
                double fd_phi = (Lp - Lm) / (2.0 * eps_n);
                double e1 = fabs(g_phi0[idx] - fd_phi) / fmax(fmax(fabs(fd_phi), fabs(g_phi0[idx])), 1.0);
                if (e1 > max_nuc_adj_err) max_nuc_adj_err = e1;

                /* dL/dprec0 */
                memcpy(pp, prec0, sizeof(prec0)); memcpy(pm, prec0, sizeof(prec0));
                pp[idx] += eps_n; pm[idx] -= eps_n;
                CHECK(ulg_mp_neutronics_adjoint(&nc6, phi0, pp, sa0, nsf0, NULL, NULL, po, co, NULL, NULL, NULL, NULL) == ULG_OK, "Nuc FD prec+ failed");
                Lp = 0.0; Lm = 0.0;
                for (int j = 0; j < 24; ++j) Lp += w_phi[j] * po[j] + w_prec[j] * co[j];
                CHECK(ulg_mp_neutronics_adjoint(&nc6, phi0, pm, sa0, nsf0, NULL, NULL, po, co, NULL, NULL, NULL, NULL) == ULG_OK, "Nuc FD prec- failed");
                for (int j = 0; j < 24; ++j) Lm += w_phi[j] * po[j] + w_prec[j] * co[j];
                double e2 = rel_err(g_prec0[idx], (Lp - Lm) / (2.0 * eps_n));
                if (e2 > max_nuc_adj_err) max_nuc_adj_err = e2;

                /* dL/dsigma_a */
                double eps_sa = eps_n * fmax(1e-3, fabs(sa0[idx]));
                memcpy(pp, sa0, sizeof(sa0)); memcpy(pm, sa0, sizeof(sa0));
                pp[idx] += eps_sa; pm[idx] -= eps_sa;
                CHECK(ulg_mp_neutronics_adjoint(&nc6, phi0, prec0, pp, nsf0, NULL, NULL, po, co, NULL, NULL, NULL, NULL) == ULG_OK, "Nuc FD sa+ failed");
                Lp = 0.0; Lm = 0.0;
                for (int j = 0; j < 24; ++j) Lp += w_phi[j] * po[j] + w_prec[j] * co[j];
                CHECK(ulg_mp_neutronics_adjoint(&nc6, phi0, prec0, pm, nsf0, NULL, NULL, po, co, NULL, NULL, NULL, NULL) == ULG_OK, "Nuc FD sa- failed");
                for (int j = 0; j < 24; ++j) Lm += w_phi[j] * po[j] + w_prec[j] * co[j];
                double e3 = rel_err(g_sa[idx], (Lp - Lm) / (2.0 * eps_sa));
                if (e3 > max_nuc_adj_err) max_nuc_adj_err = e3;

                /* dL/dnu_sigma_f */
                double eps_nf = eps_n * fmax(1e-3, fabs(nsf0[idx]));
                memcpy(pp, nsf0, sizeof(nsf0)); memcpy(pm, nsf0, sizeof(nsf0));
                pp[idx] += eps_nf; pm[idx] -= eps_nf;
                CHECK(ulg_mp_neutronics_adjoint(&nc6, phi0, prec0, sa0, pp, NULL, NULL, po, co, NULL, NULL, NULL, NULL) == ULG_OK, "Nuc FD nsf+ failed");
                Lp = 0.0; Lm = 0.0;
                for (int j = 0; j < 24; ++j) Lp += w_phi[j] * po[j] + w_prec[j] * co[j];
                CHECK(ulg_mp_neutronics_adjoint(&nc6, phi0, prec0, sa0, pm, NULL, NULL, po, co, NULL, NULL, NULL, NULL) == ULG_OK, "Nuc FD nsf- failed");
                for (int j = 0; j < 24; ++j) Lm += w_phi[j] * po[j] + w_prec[j] * co[j];
                double e4 = rel_err(g_nsf[idx], (Lp - Lm) / (2.0 * eps_nf));
                if (e4 > max_nuc_adj_err) max_nuc_adj_err = e4;
            }
            /* Prompt-timescale (dt=1e-7, n_steps=1) non-trivial dL/dphi0 FD verification across all 6 groups */
            {
                ulg_mp_neutronics_config_t nc_fast = nc6;
                nc_fast.dt = 1e-7; nc_fast.n_steps = 1u;
                double gf_phi[24];
                CHECK(ulg_mp_neutronics_adjoint(&nc_fast, phi0, prec0, sa0, nsf0, w_phi, w_prec,
                                                NULL, NULL, gf_phi, NULL, NULL, NULL) == ULG_OK,
                      "Prompt-timescale neutronics adjoint failed");
                for (int idx = 0; idx < 24; ++idx) {
                    double pp[24], pm[24], po[24], co[24];
                    memcpy(pp, phi0, sizeof(phi0)); memcpy(pm, phi0, sizeof(phi0));
                    pp[idx] += eps_n; pm[idx] -= eps_n;
                    CHECK(ulg_mp_neutronics_adjoint(&nc_fast, pp, prec0, sa0, nsf0, NULL, NULL, po, co, NULL, NULL, NULL, NULL) == ULG_OK, "Fast FD+ failed");
                    double Lp = 0.0, Lm = 0.0;
                    for (int j = 0; j < 24; ++j) Lp += w_phi[j] * po[j] + w_prec[j] * co[j];
                    CHECK(ulg_mp_neutronics_adjoint(&nc_fast, pm, prec0, sa0, nsf0, NULL, NULL, po, co, NULL, NULL, NULL, NULL) == ULG_OK, "Fast FD- failed");
                    for (int j = 0; j < 24; ++j) Lm += w_phi[j] * po[j] + w_prec[j] * co[j];
                    double e_fast = rel_err(gf_phi[idx], (Lp - Lm) / (2.0 * eps_n));
                    if (e_fast > max_nuc_adj_err) max_nuc_adj_err = e_fast;
                }
            }
            CHECK(max_nuc_adj_err < 1e-5, "ulg_mp_neutronics_adjoint vs central FD exceeded 1e-5");

            /* Reflective (bc_mode = 2) AND True Periodic Woodbury (bc_mode = 1, N=2 & N=5, G=6 asymmetric upscatter+downscatter) */
            {
                /* Reflective BC (bc_mode = 2) adjoint check vs central FD */
                ulg_mp_neutronics_config_t nc_ref = nc6;
                nc_ref.bc_mode = 2u; /* reflective */
                double p_ref_out[24], c_ref_out[24], gp_ref[24], gsa_ref[24], gnsf_ref[24];
                CHECK(ulg_mp_neutronics_adjoint(&nc_ref, phi0, prec0, sa0, nsf0, w_phi, w_prec,
                                                p_ref_out, c_ref_out, gp_ref, NULL, gsa_ref, gnsf_ref) == ULG_OK,
                      "Reflective bc_mode=2 ulg_mp_neutronics_adjoint failed");
                double eps_sa = 1e-6 * fmax(1e-3, fabs(sa0[7]));
                double pp[24], pm[24], po[24], co[24];
                memcpy(pp, sa0, sizeof(sa0)); memcpy(pm, sa0, sizeof(sa0));
                pp[7] += eps_sa; pm[7] -= eps_sa;
                CHECK(ulg_mp_neutronics_adjoint(&nc_ref, phi0, prec0, pp, nsf0, NULL, NULL, po, co, NULL, NULL, NULL, NULL) == ULG_OK, "Reflective FD+ failed");
                double Lp = 0.0, Lm = 0.0;
                for (int j = 0; j < 24; ++j) Lp += w_phi[j] * po[j] + w_prec[j] * co[j];
                CHECK(ulg_mp_neutronics_adjoint(&nc_ref, phi0, prec0, pm, nsf0, NULL, NULL, po, co, NULL, NULL, NULL, NULL) == ULG_OK, "Reflective FD- failed");
                for (int j = 0; j < 24; ++j) Lm += w_phi[j] * po[j] + w_prec[j] * co[j];
                double e_ref = rel_err(gsa_ref[7], (Lp - Lm) / (2.0 * eps_sa));
                CHECK(e_ref < 1e-5, "Reflective bc_mode=2 neutronics adjoint FD error exceeded 1e-5");
            }
            {
                /* True Periodic Woodbury BC (bc_mode = 1) for BOTH N=2 and N=5, G=6 with asymmetric upscattering + downscattering, dt=1e-7 */
                const uint32_t per_ns[2] = { 2u, 5u };
                for (int ni = 0; ni < 2; ++ni) {
                    const uint32_t pn = per_ns[ni];
                    const uint32_t pg = 6u;
                    const size_t pNG = (size_t)pn * pg;
                    const size_t pN6 = (size_t)pn * 6u;
                    ulg_mp_neutronics_config_t ncp;
                    ulg_mp_neutronics_config_init(&ncp, pn, pg);
                    ncp.bc_mode = 1u; /* true periodic Woodbury */
                    ncp.mode = ULG_MP_NUC_MODE_TRANSIENT;
                    ncp.use_keff_scaling = 0u;
                    ncp.dx = 4.0;
                    ncp.dt = 1e-7;
                    ncp.n_steps = 2u;
                    /* Add asymmetric upscattering (g_from > g_to) + downscattering (g_from < g_to) */
                    for (uint32_t gf = 0u; gf < pg; ++gf) {
                        for (uint32_t gt = 0u; gt < pg; ++gt) {
                            if (gf == gt) continue;
                            if (gf < gt) {
                                ncp.sigma_s[gf * 6u + gt] += 0.015 / (double)(gt - gf);
                            } else {
                                ncp.sigma_s[gf * 6u + gt] += 0.008 / (double)(gf - gt);
                            }
                        }
                        double out_s = 0.0;
                        for (uint32_t gt = 0u; gt < pg; ++gt) {
                            if (gt != gf) out_s += ncp.sigma_s[gf * 6u + gt];
                        }
                        if (ncp.sigma_t[gf] < ncp.sigma_s[gf * 6u + gf] + out_s + 0.05) {
                            ncp.sigma_t[gf] = ncp.sigma_s[gf * 6u + gf] + out_s + 0.05;
                        }
                    }

                    double p_phi0[30], p_prec0[30], p_sa0[30], p_nsf0[30], pw_phi[30], pw_prec[30];
                    for (uint32_t c = 0u; c < pn; ++c) {
                        for (uint32_t g = 0u; g < pg; ++g) {
                            size_t id = (size_t)c * pg + g;
                            double out_s = 0.0;
                            for (uint32_t gt = 0u; gt < pg; ++gt) {
                                if (gt != g) out_s += ncp.sigma_s[g * 6u + gt];
                            }
                            double base_sa = ncp.sigma_t[g] - ncp.sigma_s[g * 6u + g] - out_s;
                            p_phi0[id] = 1.0 + 0.2 * sin(0.8 * (double)id + 0.3);
                            p_sa0[id]  = base_sa * (1.0 + 0.12 * (double)c);
                            p_nsf0[id] = ncp.nu_sigma_f[g] * (1.0 + 0.09 * (double)(pn - 1u - c));
                            pw_phi[id] = 0.6 + 0.35 * cos(0.7 * (double)id + 0.2);
                        }
                        for (uint32_t k = 0u; k < 6u; ++k) {
                            size_t pid = (size_t)c * 6u + k;
                            p_prec0[pid] = 0.25 + 0.04 * (double)(c + k);
                            pw_prec[pid] = 0.3 + 0.2 * sin(0.5 * (double)pid + 0.4);
                        }
                    }

                    double po_p[30], co_p[30], gp_p[30], gc_p[30], gsa_p[30], gnsf_p[30];
                    CHECK(ulg_mp_neutronics_adjoint(&ncp, p_phi0, p_prec0, p_sa0, p_nsf0, pw_phi, pw_prec,
                                                    po_p, co_p, gp_p, gc_p, gsa_p, gnsf_p) == ULG_OK,
                          "True Periodic Woodbury bc_mode=1 ulg_mp_neutronics_adjoint failed");

                    double max_per_err = 0.0;
                    for (size_t idx = 0u; idx < pNG; ++idx) {
                        double pp[30], pm[30], po[30], co[30];
                        double Lp = 0.0, Lm = 0.0;
                        /* dL/dphi0 */
                        memcpy(pp, p_phi0, pNG * sizeof(double));
                        memcpy(pm, p_phi0, pNG * sizeof(double));
                        pp[idx] += eps_n; pm[idx] -= eps_n;
                        CHECK(ulg_mp_neutronics_adjoint(&ncp, pp, p_prec0, p_sa0, p_nsf0, NULL, NULL, po, co, NULL, NULL, NULL, NULL) == ULG_OK, "Per FD phi+ failed");
                        for (size_t j = 0u; j < pNG; ++j) Lp += pw_phi[j] * po[j];
                        for (size_t j = 0u; j < pN6; ++j) Lp += pw_prec[j] * co[j];
                        CHECK(ulg_mp_neutronics_adjoint(&ncp, pm, p_prec0, p_sa0, p_nsf0, NULL, NULL, po, co, NULL, NULL, NULL, NULL) == ULG_OK, "Per FD phi- failed");
                        for (size_t j = 0u; j < pNG; ++j) Lm += pw_phi[j] * po[j];
                        for (size_t j = 0u; j < pN6; ++j) Lm += pw_prec[j] * co[j];
                        double ep = rel_err(gp_p[idx], (Lp - Lm) / (2.0 * eps_n));
                        if (ep > max_per_err) max_per_err = ep;

                        /* dL/dsigma_a (check boundary & interior cells) */
                        if ((idx % 3u) == 0u) {
                            double eps_sa = eps_n * fmax(1e-3, fabs(p_sa0[idx]));
                            memcpy(pp, p_sa0, pNG * sizeof(double));
                            memcpy(pm, p_sa0, pNG * sizeof(double));
                            pp[idx] += eps_sa; pm[idx] -= eps_sa;
                            Lp = 0.0; Lm = 0.0;
                            CHECK(ulg_mp_neutronics_adjoint(&ncp, p_phi0, p_prec0, pp, p_nsf0, NULL, NULL, po, co, NULL, NULL, NULL, NULL) == ULG_OK, "Per FD sa+ failed");
                            for (size_t j = 0u; j < pNG; ++j) Lp += pw_phi[j] * po[j];
                            for (size_t j = 0u; j < pN6; ++j) Lp += pw_prec[j] * co[j];
                            CHECK(ulg_mp_neutronics_adjoint(&ncp, p_phi0, p_prec0, pm, p_nsf0, NULL, NULL, po, co, NULL, NULL, NULL, NULL) == ULG_OK, "Per FD sa- failed");
                            for (size_t j = 0u; j < pNG; ++j) Lm += pw_phi[j] * po[j];
                            for (size_t j = 0u; j < pN6; ++j) Lm += pw_prec[j] * co[j];
                            double esa = rel_err(gsa_p[idx], (Lp - Lm) / (2.0 * eps_sa));
                            if (esa > max_per_err) max_per_err = esa;

                            double eps_nf = eps_n * fmax(1e-3, fabs(p_nsf0[idx]));
                            memcpy(pp, p_nsf0, pNG * sizeof(double));
                            memcpy(pm, p_nsf0, pNG * sizeof(double));
                            pp[idx] += eps_nf; pm[idx] -= eps_nf;
                            Lp = 0.0; Lm = 0.0;
                            CHECK(ulg_mp_neutronics_adjoint(&ncp, p_phi0, p_prec0, p_sa0, pp, NULL, NULL, po, co, NULL, NULL, NULL, NULL) == ULG_OK, "Per FD nsf+ failed");
                            for (size_t j = 0u; j < pNG; ++j) Lp += pw_phi[j] * po[j];
                            for (size_t j = 0u; j < pN6; ++j) Lp += pw_prec[j] * co[j];
                            CHECK(ulg_mp_neutronics_adjoint(&ncp, p_phi0, p_prec0, p_sa0, pm, NULL, NULL, po, co, NULL, NULL, NULL, NULL) == ULG_OK, "Per FD nsf- failed");
                            for (size_t j = 0u; j < pNG; ++j) Lm += pw_phi[j] * po[j];
                            for (size_t j = 0u; j < pN6; ++j) Lm += pw_prec[j] * co[j];
                            double enf = rel_err(gnsf_p[idx], (Lp - Lm) / (2.0 * eps_nf));
                            if (enf > max_per_err) max_per_err = enf;
                        }
                    }
                    CHECK(max_per_err < 1e-5, "True Periodic Woodbury bc_mode=1 (G=6 asymmetric) adjoint FD error exceeded 1e-5");
                    if (max_per_err > max_nuc_adj_err) max_nuc_adj_err = max_per_err;
                }
            }
            ulg_mp_neutronics_config_t bad_nc = nc6;
            bad_nc.use_gpu = 2u;
            CHECK(ulg_mp_neutronics_adjoint(&bad_nc, phi0, prec0, NULL, NULL, w_phi, NULL,
                                            phi_out, prec_out, g_phi0, NULL, NULL, NULL) == ULG_ERR_UNAVAILABLE,
                  "ulg_mp_neutronics_adjoint must reject use_gpu=2 with ULG_ERR_UNAVAILABLE");
            bad_nc.use_gpu = 0u; bad_nc.mode = ULG_MP_NUC_MODE_EIGENVALUE_PREC;
            CHECK(ulg_mp_neutronics_adjoint(&bad_nc, phi0, prec0, NULL, NULL, w_phi, NULL,
                                            phi_out, prec_out, g_phi0, NULL, NULL, NULL) == ULG_ERR_INVALID_ARG,
                  "ulg_mp_neutronics_adjoint must reject eigenvalue mode");
        }

        /* 22h. Exact C11 Reverse-Mode Adjoint #5: O(1)-solve ulg_mp_dec_adjoint vs Central FD */
        double max_dec_adj_err = 0.0;
        {
            const uint32_t dn = 4u;
            const size_t dN = 64u;
            double sig[64], rhs_v[64], dval[64], w_phi[64];
            uint8_t dmask[64];
            for (uint32_t iz = 0u; iz < dn; ++iz) {
                for (uint32_t iy = 0u; iy < dn; ++iy) {
                    for (uint32_t ix = 0u; ix < dn; ++ix) {
                        size_t id = ((size_t)iz * dn + iy) * dn + ix;
                        /* High-contrast 10^4:1 smooth+stepped conductivity field */
                        double base = (ix < 2u) ? 100.0 : 0.05;
                        sig[id]   = base * (1.0 + 0.35 * sin(0.7 * (double)id + 0.3));
                        rhs_v[id] = 0.25 * cos(0.5 * (double)id + 0.1);
                        dmask[id] = (ix == 0u || ix + 1u == dn) ? 1u : 0u;
                        dval[id]  = (ix == 0u) ? 1.0 : 0.0;
                        w_phi[id] = 0.4 + 0.6 * sin(0.8 * (double)id + 0.2);
                    }
                }
            }
            ulg_mp_dec_config_t dc;
            ulg_mp_dec_config_init(&dc, dn, dn, dn);
            dc.max_iters = 160u; dc.tol = 1e-14;

            double phi_out[64], g_sig[64], g_rhs[64];
            CHECK(ulg_mp_dec_adjoint(&dc, sig, rhs_v, dmask, dval, w_phi, phi_out, g_sig, g_rhs) == ULG_OK,
                  "ulg_mp_dec_adjoint failed");

            /* Pointer-aliasing safety check */
            double sig_al[64], phi_al[64], g_rhs_al[64];
            memcpy(sig_al, sig, sizeof(sig));
            CHECK(ulg_mp_dec_adjoint(&dc, sig_al, rhs_v, dmask, dval, w_phi, phi_al, sig_al, g_rhs_al) == ULG_OK,
                  "Aliased ulg_mp_dec_adjoint failed");
            for (size_t i = 0u; i < dN; ++i) {
                CHECK(fabs(phi_al[i] - phi_out[i]) <= 1e-15 && fabs(sig_al[i] - g_sig[i]) <= 1e-15 &&
                      fabs(g_rhs_al[i] - g_rhs[i]) <= 1e-15,
                      "Aliased ulg_mp_dec_adjoint diverged");
            }

            /* Central FD vs dL_dsigma across interior AND Dirichlet-adjacent cells + dL_drhs */
            for (size_t idx = 0u; idx < dN; ++idx) {
                double eps_s = 1e-5 * sig[idx];
                double sp[64], sm[64], pp[64], pm[64];
                memcpy(sp, sig, sizeof(sig)); memcpy(sm, sig, sizeof(sig));
                sp[idx] += eps_s; sm[idx] -= eps_s;
                CHECK(ulg_mp_solve_dec_potential(&dc, sp, rhs_v, dmask, dval, pp, NULL) == ULG_OK, "DEC FD sig+ failed");
                CHECK(ulg_mp_solve_dec_potential(&dc, sm, rhs_v, dmask, dval, pm, NULL) == ULG_OK, "DEC FD sig- failed");
                double dL = 0.0;
                for (size_t j = 0u; j < dN; ++j) dL += w_phi[j] * (pp[j] - pm[j]);
                double fd = dL / (2.0 * eps_s);
                double e = rel_err(g_sig[idx], fd);
                if (e > max_dec_adj_err) max_dec_adj_err = e;

                if (!dmask[idx] && (idx % 4u == 1u)) {
                    double eps_r = 1e-4;
                    double rp[64], rm[64];
                    memcpy(rp, rhs_v, sizeof(rhs_v)); memcpy(rm, rhs_v, sizeof(rhs_v));
                    rp[idx] += eps_r; rm[idx] -= eps_r;
                    CHECK(ulg_mp_solve_dec_potential(&dc, sig, rp, dmask, dval, pp, NULL) == ULG_OK, "DEC FD rhs+ failed");
                    CHECK(ulg_mp_solve_dec_potential(&dc, sig, rm, dmask, dval, pm, NULL) == ULG_OK, "DEC FD rhs- failed");
                    dL = 0.0;
                    for (size_t j = 0u; j < dN; ++j) dL += w_phi[j] * (pp[j] - pm[j]);
                    double er = rel_err(g_rhs[idx], dL / (2.0 * eps_r));
                    if (er > max_dec_adj_err) max_dec_adj_err = er;
                }
            }
            CHECK(max_dec_adj_err < 1e-6, "ulg_mp_dec_adjoint vs central FD exceeded 1e-6");

            /* Fail-closed guards */
            uint8_t zero_mask[64];
            memset(zero_mask, 0, sizeof(zero_mask));
            CHECK(ulg_mp_dec_adjoint(&dc, sig, rhs_v, zero_mask, dval, w_phi, phi_out, g_sig, g_rhs) == ULG_ERR_INVALID_ARG,
                  "DEC adjoint without Dirichlet nodes must fail closed");
        }

        printf("[PASS] 22. Phase 9A 5/5 Metal 3.0 GPU + 5/5 Exact C11 Adjoints: "
               "3D_FVM_metal=%.2e(gpu=%llu ns) Nuc6_metal_k=%.2e/tr=%.2e(gpu=%llu ns) "
               "Chem_metal_elem=%.2e/sp=%.2e/kfh=%.1f(gpu=%llu ns) DEC1e12_metal_res=%.2e/phi=%.2e(gpu=%llu ns) | "
               "FD_adj: chem=%.2e nuc=%.2e dec=%.2e\n",
               fvm3d_rel, (unsigned long long)fvm3d_gpu_ns,
               nuc_keff_err, nuc_trans_rel, (unsigned long long)nuc_gpu_ns,
               chem_gpu_elem, chem_gpu_rel, chem_kfh, (unsigned long long)chem_gpu_ns,
               dec_gpu_res, dec_gpu_rel, (unsigned long long)dec_gpu_ns,
               max_chem_adj_err, max_nuc_adj_err, max_dec_adj_err);
    }

    /* ---- 23. Phase 9A Pro Audit Remediation Regressions (HIGH-1/2, MED-1/2, LOW-3) ---- */
    {
        /* 23a. HIGH-1: DEC 10^15:1 contrast + rhs=1e25 (early AUTO fallback) + runtime mid-PCG GPU Ds overflow fallback */
        {
            const uint32_t dn = 4u;
            const size_t dN = 64u;
            double sig[64], rhs_v[64], dval[64], phi_cpu[64], phi_auto[64], phi_strict[64];
            uint8_t dmask[64];
            for (uint32_t iz = 0u; iz < dn; ++iz) {
                for (uint32_t iy = 0u; iy < dn; ++iy) {
                    for (uint32_t ix = 0u; ix < dn; ++ix) {
                        size_t id = ((size_t)iz * dn + iy) * dn + ix;
                        sig[id]   = (ix < 2u) ? 1.0e5 : 1.0e-10; /* 10^15:1 contrast */
                        rhs_v[id] = 1.0e25;
                        dmask[id] = (ix == 0u || ix + 1u == dn) ? 1u : 0u;
                        dval[id]  = (ix == 0u) ? 1.0 : 0.0;
                    }
                }
            }
            ulg_mp_dec_config_t dc;
            ulg_mp_dec_config_init(&dc, dn, dn, dn);
            dc.max_iters = 200u; dc.tol = 1e-12;

            ulg_mp_dec_stats_t dsc, dsa, dss;
            ulg_mp_gpu_exec_stats_t gsc, gsa, gss;
            CHECK(ulg_mp_solve_dec_potential_ex(&dc, 0u, sig, rhs_v, dmask, dval, phi_cpu, &dsc, &gsc) == ULG_OK,
                  "DEC 10^15:1 rhs=1e25 CPU FP64 failed");
            CHECK(ulg_mp_solve_dec_potential_ex(&dc, 1u, sig, rhs_v, dmask, dval, phi_auto, &dsa, &gsa) == ULG_OK,
                  "DEC 10^15:1 rhs=1e25 AUTO use_gpu=1 must fall back cleanly to CPU FP64");
            CHECK(dsa.used_gpu == 0u && gsa.used_gpu == 0u && dsa.converged == 1u,
                  "DEC 10^15:1 rhs=1e25 AUTO must report used_gpu=0 fallback");
            for (size_t i = 0u; i < dN; ++i) {
                CHECK(isfinite(phi_auto[i]) && rel_err(phi_auto[i], phi_cpu[i]) <= 1e-14,
                      "DEC 10^15:1 rhs=1e25 AUTO fallback must match CPU FP64");
            }
#ifdef __APPLE__
            CHECK(ulg_mp_solve_dec_potential_ex(&dc, 2u, sig, rhs_v, dmask, dval, phi_strict, &dss, &gss) == ULG_ERR_ENVELOPE_EXIT,
                  "DEC 10^15:1 rhs=1e25 strict use_gpu=2 must fail closed with ULG_ERR_ENVELOPE_EXIT");
#endif
        }
        {
            /* 23a-ii. Mid-PCG runtime GPU Ds overflow fallback (passes initial max_r/min_diag<=1e28, exceeds 1e30 during PCG) */
            const uint32_t dn = 16u;
            const size_t dN = (size_t)dn * dn * dn;
            double* sig = (double*)malloc(dN * sizeof(double));
            double* rhs_v = (double*)malloc(dN * sizeof(double));
            double* dval = (double*)calloc(dN, sizeof(double));
            double* phi_cpu = (double*)calloc(dN, sizeof(double));
            double* phi_auto = (double*)calloc(dN, sizeof(double));
            double* phi_strict = (double*)calloc(dN, sizeof(double));
            uint8_t* dmask = (uint8_t*)calloc(dN, sizeof(uint8_t));
            CHECK(sig && rhs_v && dval && phi_cpu && phi_auto && phi_strict && dmask, "OOM in DEC runtime fallback test");
            for (uint32_t iz = 0u; iz < dn; ++iz) {
                for (uint32_t iy = 0u; iy < dn; ++iy) {
                    for (uint32_t ix = 0u; ix < dn; ++ix) {
                        size_t id = ((size_t)iz * dn + iy) * dn + ix;
                        sig[id]   = 1.0;
                        rhs_v[id] = 1.0e27;
                        if (ix == 0u || ix + 1u == dn) dmask[id] = 1u;
                    }
                }
            }
            ulg_mp_dec_config_t dc;
            ulg_mp_dec_config_init(&dc, dn, dn, dn);
            dc.domain_len[0] = 200.0; dc.domain_len[1] = 10.0; dc.domain_len[2] = 10.0;
            dc.max_iters = 100u; dc.tol = 1e-11;
            ulg_mp_dec_stats_t dsc, dsa, dss;
            ulg_mp_gpu_exec_stats_t gsc, gsa, gss;
            CHECK(ulg_mp_solve_dec_potential_ex(&dc, 0u, sig, rhs_v, dmask, dval, phi_cpu, &dsc, &gsc) == ULG_OK,
                  "DEC mid-PCG runtime overflow CPU FP64 failed");
            CHECK(ulg_mp_solve_dec_potential_ex(&dc, 1u, sig, rhs_v, dmask, dval, phi_auto, &dsa, &gsa) == ULG_OK,
                  "DEC mid-PCG runtime overflow AUTO use_gpu=1 must cleanly recover to CPU FP64");
            CHECK(dsa.used_gpu == 0u && gsa.used_gpu == 0u && dsa.converged == 1u,
                  "DEC mid-PCG runtime overflow AUTO must report used_gpu=0");
            for (size_t i = 0u; i < dN; ++i) {
                CHECK(isfinite(phi_auto[i]) && rel_err(phi_auto[i], phi_cpu[i]) <= 1e-13,
                      "DEC mid-PCG runtime overflow AUTO fallback diverged from CPU FP64");
            }
#ifdef __APPLE__
            CHECK(ulg_mp_solve_dec_potential_ex(&dc, 2u, sig, rhs_v, dmask, dval, phi_strict, &dss, &gss) == ULG_ERR_ENVELOPE_EXIT,
                  "DEC mid-PCG runtime overflow strict use_gpu=2 must fail closed with ULG_ERR_ENVELOPE_EXIT");
#endif
            free(sig); free(rhs_v); free(dval); free(phi_cpu); free(phi_auto); free(phi_strict); free(dmask);
        }

        /* 23b. HIGH-2: Neutronics derived-operator overflow (D=sigma_t=nu_sigma_f=1e19, dx=1e-6, dt=1e-10, phi0=1e15) */
        {
            ulg_mp_neutronics_config_t nc;
            ulg_mp_neutronics_config_init(&nc, 4u, 2u);
            nc.bc_mode = 1u;
            nc.mode = ULG_MP_NUC_MODE_TRANSIENT;
            nc.dx = 1e-6;
            nc.dt = 1e-10;
            nc.n_steps = 2u;
            for (uint32_t g = 0u; g < 2u; ++g) {
                nc.D[g]          = 1e19;
                nc.sigma_t[g]    = 1e19;
                nc.nu_sigma_f[g] = 1e19;
            }
            double phi_cpu[8], prec_cpu[24], phi_auto[8], prec_auto[24], phi_strict[8], prec_strict[24];
            for (int i = 0; i < 8; ++i) {
                phi_cpu[i] = phi_auto[i] = phi_strict[i] = 1e15;
            }
            memset(prec_cpu, 0, sizeof(prec_cpu));
            memset(prec_auto, 0, sizeof(prec_auto));
            memset(prec_strict, 0, sizeof(prec_strict));

            ulg_mp_neutronics_stats_t nsc, nsa, nss;
            ulg_mp_gpu_exec_stats_t gsc, gsa, gss;
            CHECK(ulg_mp_step_neutronics_6group_ex(&nc, 0u, phi_cpu, prec_cpu, &nsc, &gsc) == ULG_OK,
                  "Neutronics extreme derived-operator CPU FP64 failed");
            CHECK(ulg_mp_step_neutronics_6group_ex(&nc, 1u, phi_auto, prec_auto, &nsa, &gsa) == ULG_OK,
                  "Neutronics extreme derived-operator AUTO use_gpu=1 must fall back to CPU FP64");
            CHECK(gsa.used_gpu == 0u, "Neutronics extreme derived-operator AUTO must report used_gpu=0");
            for (int i = 0; i < 8; ++i) {
                CHECK(isfinite(phi_auto[i]) && rel_err(phi_auto[i], phi_cpu[i]) <= 1e-14,
                      "Neutronics AUTO fallback phi must match CPU FP64");
            }
            for (int i = 0; i < 24; ++i) {
                CHECK(isfinite(prec_auto[i]) && rel_err(prec_auto[i], prec_cpu[i]) <= 1e-14,
                      "Neutronics AUTO fallback precursors must match CPU FP64");
            }
#ifdef __APPLE__
            CHECK(ulg_mp_step_neutronics_6group_ex(&nc, 2u, phi_strict, prec_strict, &nss, &gss) == ULG_ERR_ENVELOPE_EXIT,
                  "Neutronics extreme derived-operator strict use_gpu=2 must fail closed with ULG_ERR_ENVELOPE_EXIT");
            CHECK(ulg_mp_metal_neutronics_6group(&nc, phi_strict, prec_strict, &nss, &gss) == ULG_ERR_ENVELOPE_EXIT,
                  "Direct ulg_mp_metal_neutronics_6group must reject out-of-range derived operators");
#endif
        }

        /* 23c. MEDIUM-2: ulg_mp_chemistry_adjoint at ultra-low T = 1e-200 (NULL and non-NULL cotangent) */
        {
            ulg_mp_chem_config_t cc;
            ulg_mp_chem_config_init(&cc);
            cc.n_cells = 1u; cc.n_steps = 2u; cc.dt = 1e-3; cc.temp_k = 1e-200;
            double sp0[8] = { 1.0, 2.0, 0.2, 0.5, 3.0, 1.5, 0.1, 0.4 };
            double cot[8] = { 1.0, 2.0, 3.0, 4.0, 5.0, 6.0, 7.0, 8.0 };
            double sp_out[8], g_sp0[8], g_T[1], g_A[3];

            /* NULL dL_dspecies_out */
            CHECK(ulg_mp_chemistry_adjoint(&cc, sp0, NULL, sp_out, g_sp0, g_T, g_A) == ULG_OK,
                  "ulg_mp_chemistry_adjoint at T=1e-200 (NULL cotangent) failed");
            CHECK(isfinite(g_T[0]) && g_T[0] == 0.0, "T=1e-200 dL_dtemp_k must be exact finite 0.0");
            for (int k = 0; k < 3; ++k) CHECK(isfinite(g_A[k]) && g_A[k] == 0.0, "T=1e-200 dL_dA_f must be 0.0");
            for (int s = 0; s < 8; ++s) {
                CHECK(isfinite(g_sp0[s]) && g_sp0[s] == 0.0 && sp_out[s] == sp0[s],
                      "T=1e-200 (NULL cotangent) dL_dspecies0/species_out mismatch");
            }

            /* Non-NULL dL_dspecies_out */
            CHECK(ulg_mp_chemistry_adjoint(&cc, sp0, cot, sp_out, g_sp0, g_T, g_A) == ULG_OK,
                  "ulg_mp_chemistry_adjoint at T=1e-200 (non-NULL cotangent) failed");
            CHECK(isfinite(g_T[0]) && g_T[0] == 0.0, "T=1e-200 (non-NULL) dL_dtemp_k must be exact finite 0.0");
            for (int k = 0; k < 3; ++k) CHECK(isfinite(g_A[k]) && g_A[k] == 0.0, "T=1e-200 (non-NULL) dL_dA_f must be 0.0");
            for (int s = 0; s < 8; ++s) {
                CHECK(isfinite(g_sp0[s]) && fabs(g_sp0[s] - cot[s]) <= 1e-15 && sp_out[s] == sp0[s],
                      "T=1e-200 (non-NULL) dL_dspecies0 must equal cotangent");
            }
        }

        /* 23d. LOW-3: Direct Metal DEC nu_sweeps > 1000u fail-closed guard */
#ifdef __APPLE__
        {
            double gx8[8] = {1,0,1,0,1,0,1,0}, gy8[8] = {1,1,0,0,1,1,0,0}, gz8[8] = {1,1,1,1,0,0,0,0};
            double dd8[8] = {3,3,3,3,3,3,3,3}, x8[8] = {0}, rhs8[8] = {1,1,1,1,1,1,1,1}, out8[8] = {0};
            uint8_t bc8[8] = {1,0,0,0,0,0,0,1};
            uint64_t ns = 0u;
            CHECK(ulg_mp_metal_dec_spmv_rbgs(2u, 2u, 2u, 1u, 1001u, gx8, gy8, gz8, dd8, bc8, x8, rhs8, out8, &ns) == ULG_ERR_INVALID_ARG,
                  "ulg_mp_metal_dec_spmv_rbgs op_mode=1 nu_sweeps=1001 must return ULG_ERR_INVALID_ARG");
            CHECK(ulg_mp_metal_dec_spmv_rbgs(2u, 2u, 2u, 2u, 1001u, gx8, gy8, gz8, dd8, bc8, x8, rhs8, out8, &ns) == ULG_ERR_INVALID_ARG,
                  "ulg_mp_metal_dec_spmv_rbgs op_mode=2 nu_sweeps=1001 must return ULG_ERR_INVALID_ARG");
            ulg_mp_metal_dec_ctx_t* dctx = NULL;
            CHECK(ulg_mp_metal_dec_ctx_create(2u, 2u, 2u, gx8, gy8, gz8, dd8, bc8, &dctx) == ULG_OK && dctx != NULL,
                  "ulg_mp_metal_dec_ctx_create failed");
            CHECK(ulg_mp_metal_dec_ctx_smooth_pre(dctx, 1001u, rhs8, x8, out8) == ULG_ERR_INVALID_ARG,
                  "ulg_mp_metal_dec_ctx_smooth_pre nu_sweeps=1001 must return ULG_ERR_INVALID_ARG");
            CHECK(ulg_mp_metal_dec_ctx_smooth_post(dctx, 1001u, rhs8, x8) == ULG_ERR_INVALID_ARG,
                  "ulg_mp_metal_dec_ctx_smooth_post nu_sweeps=1001 must return ULG_ERR_INVALID_ARG");
            ulg_mp_metal_dec_ctx_destroy(dctx);
        }
#endif

        printf("[PASS] 23. Phase 9A Pro Audit Remediation Regressions: "
               "DEC 1e15:1+mid-PCG AUTO fallback=PASS | Nuc6 derived-op AUTO fallback=PASS | "
               "True Periodic Woodbury(N=2,5,G=6)+Reflective FD=PASS | Chem T=1e-200=PASS | DEC nu_sweeps>1000=PASS\n");
    }

    ulg_world_destroy(w);
    (void)tc_shutdown(pre_tc);
    printf("=== ALL 24 C11 ABI + TRI-GPU + 5/5 METAL MULTIPHYSICS & 5/5 ADJOINT TESTS PASSED ===\n");
    return 0;
}

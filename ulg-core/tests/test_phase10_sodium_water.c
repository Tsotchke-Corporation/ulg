/**
 * @file test_phase10_sodium_water.c
 * @brief ULG 2.0 Phase 10A C99 reference, symbolic AD, stoichiometry,
 *        5-backend hygiene, conservation, determinism, and 4-checkpoint
 *        verification suite for multi-material reacting `sodium-water`.
 */

#include "../generated/sodium_water_emitted_c99.h"

#include <assert.h>
#include <math.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

static void seed_sodium_water_soa(uint32_t cap, float* p_soa, double* out_y_surface) {
    memset(p_soa, 0, sizeof(float) * 4u * 12u * (size_t)cap);
    const double y_surf = 1.00;
    *out_y_surface = y_surf;

    /* ~12.5% solid Na cube suspended 0.30 m (> 3*dx) above 87.5% liquid H2O basin */
    uint32_t n_na_side = (uint32_t)floor(cbrt((double)cap * 0.125) + 0.5);
    if (n_na_side < 4u) n_na_side = 4u;
    uint32_t n_na = n_na_side * n_na_side * n_na_side;
    if (n_na >= cap / 2u) n_na = cap / 4u;
    uint32_t n_w = cap - n_na;

    const double vol_w_tot = 2.30 * 0.78 * 2.30;
    const double vol_na_tot = 0.60 * 0.60 * 0.60;
    const double v0_w = vol_w_tot / (double)n_w;
    const double m_w = 1000.0 * v0_w;
    const double v0_na = vol_na_tot / (double)n_na;
    const double m_na = 968.0 * v0_na;

    /* Water lattice dimensions inside [0.35, 2.65] x [0.22, 1.00] x [0.35, 2.65] */
    uint32_t wy = (uint32_t)fmax(4.0, floor(cbrt((double)n_w * (0.78 * 0.78) / (2.30 * 2.30)) + 0.5));
    uint32_t wxz = (uint32_t)ceil(sqrt((double)n_w / (double)wy));
    if (wxz < 4u) wxz = 4u;

    for (uint32_t i = 0u; i < n_w; ++i) {
        uint32_t ix = i % wxz;
        uint32_t iz = (i / wxz) % wxz;
        uint32_t iy = i / (wxz * wxz);
        double fx = ((double)ix + 0.5) / (double)wxz;
        double fz = ((double)iz + 0.5) / (double)wxz;
        double fy = ((double)iy + 0.5) / (double)fmax(1.0, ceil((double)n_w / (double)(wxz * wxz)));
        float x = (float)(0.35 + 2.30 * fx);
        float y = (float)(0.22 + 0.78 * sw_c99_clamp(fy, 0.0, 0.999));
        float z = (float)(0.35 + 2.30 * fz);

        float* pm = p_soa + 4u * i;
        float* vt = p_soa + 4u * (cap + i);
        float* sp = p_soa + 4u * (2u * cap + i);
        float* ph = p_soa + 4u * (3u * cap + i);
        float* f0 = p_soa + 4u * (4u * cap + i);
        float* f1 = p_soa + 4u * (5u * cap + i);
        float* f2 = p_soa + 4u * (6u * cap + i);
        float* vis = p_soa + 4u * (10u * cap + i);
        float* mt = p_soa + 4u * (11u * cap + i);

        pm[0] = x; pm[1] = y; pm[2] = z; pm[3] = (float)m_w;
        vt[0] = 0.0f; vt[1] = 0.0f; vt[2] = 0.0f; vt[3] = 293.15f;
        sp[0] = 0.0f; sp[1] = (float)m_w; sp[2] = 0.0f; sp[3] = 0.0f;
        ph[0] = 0.0f; ph[1] = 0.0f; ph[2] = (float)(m_w * SW_C99_CP_H2O * 293.15); ph[3] = 0.0f;
        f0[0] = 1.0f; f0[3] = 1.0f;
        f1[1] = 1.0f; f1[3] = 0.0f;
        f2[2] = 1.0f; f2[3] = (float)v0_w;
        vis[0] = 0.08f; vis[1] = 0.42f; vis[2] = 0.78f; vis[3] = 0.0f;
        mt[0] = 0.0f; mt[1] = 0.0f; mt[2] = 0.0f; mt[3] = 0.0f;
    }

    /* Sodium cube inside [1.20, 1.80] x [1.30, 1.90] x [1.20, 1.80], vy = -1.8 m/s */
    for (uint32_t k = 0u; k < n_na; ++k) {
        uint32_t i = n_w + k;
        uint32_t ix = k % n_na_side;
        uint32_t iy = (k / n_na_side) % n_na_side;
        uint32_t iz = k / (n_na_side * n_na_side);
        float x = (float)(1.20 + 0.60 * ((double)ix + 0.5) / (double)n_na_side);
        float y = (float)(1.30 + 0.60 * ((double)iy + 0.5) / (double)n_na_side);
        float z = (float)(1.20 + 0.60 * ((double)iz + 0.5) / (double)n_na_side);

        float* pm = p_soa + 4u * i;
        float* vt = p_soa + 4u * (cap + i);
        float* sp = p_soa + 4u * (2u * cap + i);
        float* ph = p_soa + 4u * (3u * cap + i);
        float* f0 = p_soa + 4u * (4u * cap + i);
        float* f1 = p_soa + 4u * (5u * cap + i);
        float* f2 = p_soa + 4u * (6u * cap + i);
        float* vis = p_soa + 4u * (10u * cap + i);
        float* mt = p_soa + 4u * (11u * cap + i);

        pm[0] = x; pm[1] = y; pm[2] = z; pm[3] = (float)m_na;
        vt[0] = 0.0f; vt[1] = -1.8f; vt[2] = 0.0f; vt[3] = 300.0f;
        sp[0] = (float)m_na; sp[1] = 0.0f; sp[2] = 0.0f; sp[3] = 0.0f;
        ph[0] = 0.0f; ph[1] = 0.0f; ph[2] = (float)(m_na * SW_C99_CP_NA * 300.0); ph[3] = 0.0f;
        f0[0] = 1.0f; f0[3] = 1.0f;
        f1[1] = 1.0f; f1[3] = 0.0f;
        f2[2] = 1.0f; f2[3] = (float)v0_na;
        vis[0] = 0.84f; vis[1] = 0.86f; vis[2] = 0.90f; vis[3] = 0.0f;
        mt[0] = 1.0f; mt[1] = 0.0f; mt[2] = 1.0f; mt[3] = 0.0f;
    }
}

static void verify_laws_and_abi(void) {
    /* 1. ABI & buffer budget checks (< 64 MiB at 262,144 particles!) */
    assert(sizeof(SwParamsC99) == 128u);
    const size_t cap_max = 262144u;
    const size_t p_soa_bytes = cap_max * 12u * 16u;
    const size_t corners_f32_bytes = 32768u * 27u * 32u;
    const size_t corners_sf64_bytes = 32768u * 27u * 48u;
    assert(p_soa_bytes == 50331648u && p_soa_bytes < (64u * 1024u * 1024u));
    assert(corners_f32_bytes < (64u * 1024u * 1024u));
    assert(corners_sf64_bytes < (64u * 1024u * 1024u));

    /* 1b. [M3] Exact round-down face cap constant 0.08333333f (0x3daaaaaa < 1/12 strictly) */
    {
        float c_face = 0.08333333f;
        uint32_t c_bits = 0u;
        memcpy(&c_bits, &c_face, 4u);
        assert(c_bits == 0x3daaaaaau);
        assert((double)c_face < (1.0 / 12.0));
    }

    /* 2. Exact NIST-JANAF SRD 69 stoichiometry */
    double lhs = 2.0 * SW_C99_M_NA + 2.0 * SW_C99_M_H2O;
    double rhs = 2.0 * SW_C99_M_NAOH + 1.0 * SW_C99_M_H2;
    assert(fabs(lhs - rhs) < 1.0e-15);
    assert(fabs((SW_C99_R_H2 + SW_C99_R_NAOH) - 1.0) < 1.0e-15);

    /* 3. Eshkol-emitted laws + symbolic AD finite-difference parity */
    double k295 = sw_c99_arrhenius_rate(295.0, 1.8e5, 2900.0);
    double k800 = sw_c99_arrhenius_rate(800.0, 1.8e5, 2900.0);
    assert(fabs(k295 - 1.8e5 * exp(-2900.0 / 295.0)) < 1.0e-10);
    assert(k800 > 400.0 * k295);
    assert(isfinite(sw_c99_arrhenius_rate(1.0, 1.8e5, 2900.0)));

    double pw_comp = sw_c99_water_tait_pressure(0.95, 1.5e5);
    double pw_exp = sw_c99_water_tait_pressure(1.05, 1.5e5);
    assert(pw_comp > 0.0 && pw_exp < 0.0);

    double J0 = 0.93, K_na = 4.0e5, eps = 1.0e-6;
    double dp_ad = sw_c99_sodium_iso_dp_dj(J0, K_na);
    double dp_fd = (sw_c99_sodium_iso_pressure(J0 + eps, K_na) - sw_c99_sodium_iso_pressure(J0 - eps, K_na)) / (2.0 * eps);
    assert(fabs(dp_ad - dp_fd) / fabs(dp_ad) < 1.0e-8);

    double dg_ad = sw_c99_gas_ideal_dp_drho(0.25, 4124.2, 850.0);
    double dg_fd = (sw_c99_gas_ideal_pressure(0.25 + eps, 4124.2, 850.0) - sw_c99_gas_ideal_pressure(0.25 - eps, 4124.2, 850.0)) / (2.0 * eps);
    assert(fabs(dg_ad - dg_fd) / fabs(dg_ad) < 1.0e-8);

    assert(sw_c99_h2_flare_rate(750.0, 820.0, 1.0) == 0.0);
    assert(fabs(sw_c99_h2_flare_rate(1070.0, 820.0, 1.0) - 1.0) < 1.0e-12);
    assert(fabs(sw_c99_thermal_diffusivity(0.6, 1000.0, 4184.0) - (0.6 / 4.184e6)) < 1.0e-15);

    /* 4. Exact latent heat plateau inversion (Na melt + H2O boil) */
    double T = 0.0, am = 0.0, av = 0.0, H = 0.0;
    double cp = sw_c99_species_cp(0.5, 0.5, 0.0, 0.0);
    double h_mid_melt = cp * 370.95 + 0.5 * (0.5 * 113000.0);
    sw_c99_invert_enthalpy(h_mid_melt, 0.5, 0.5, 0.0, 0.0, 370.95, 113000.0, 373.15, 2257000.0, &T, &am, &av, &H);
    assert(fabs(T - 370.95) < 1.0e-9 && fabs(am - 0.5) < 1.0e-9 && av == 0.0);
    double h_mid_boil = cp * 373.15 + 0.5 * 113000.0 + 0.5 * (0.5 * 2257000.0);
    sw_c99_invert_enthalpy(h_mid_boil, 0.5, 0.5, 0.0, 0.0, 370.95, 113000.0, 373.15, 2257000.0, &T, &am, &av, &H);
    assert(fabs(T - 373.15) < 1.0e-9 && am == 1.0 && fabs(av - 0.5) < 1.0e-9);

    printf("PASS: laws, NIST-JANAF stoichiometry, symbolic AD (<1e-8), latent plateaus & <64 MiB ABI verified\n");
}

static void verify_generated_artifacts(const char* gen_dir) {
    const char* files[] = {
        "sodium_water_f32.wgsl",
        "sodium_water_sf64.wgsl",
        "sodium_water_metal.metal",
#ifdef __APPLE__
        "sodium_water_metal.metallib",
#endif
        "sodium_water_cuda_f32.cu",
        "sodium_water_cuda_f64.cu",
        "sodium_water_vulkan_f32.glsl",
        "sodium_water_vulkan_f64.glsl",
        "sodium_water_emitted_c99.h",
        "ulg_sodium_water_emitter.mjs",
        "ulg_sodium_water_emitter.wasm"
    };
    const size_t n_files = sizeof(files) / sizeof(files[0]);
    for (size_t i = 0; i < n_files; ++i) {
        char path[1024];
        snprintf(path, sizeof(path), "%s/%s", gen_dir, files[i]);
        FILE* f = fopen(path, "rb");
        assert(f != NULL);
        fseek(f, 0, SEEK_END);
        long sz = ftell(f);
        assert(sz > 1000);
        if (strstr(files[i], ".wgsl") || (strstr(files[i], ".metal") && !strstr(files[i], ".metallib")) || strstr(files[i], ".cu") || strstr(files[i], ".glsl")) {
            fseek(f, 0, SEEK_SET);
            char* buf = (char*)malloc((size_t)sz + 1u);
            assert(buf != NULL);
            size_t nr = fread(buf, 1u, (size_t)sz, f);
            buf[nr] = '\0';
            assert(strstr(buf, "atomicCompareExchangeWeak") == NULL);
            assert(strstr(buf, "atomic_compare_exchange") == NULL);
            assert(strstr(buf, "atomicCAS") == NULL);
            assert(strstr(buf, "atomicCompSwap") == NULL);
            assert(strstr(buf, "sw_cell_face_react") != NULL);
            free(buf);
        }
        fclose(f);
    }
    printf("PASS: all 11 generated Phase 10A artifacts verified present, non-empty & zero-CAS in %s\n", gen_dir);
}

static void init_particle(
    float* p_soa, uint32_t cap, uint32_t i,
    float x, float y, float z,
    float m_na, float m_h2o, float m_naoh, float m_h2,
    float T_k, float vol0, float mat_id
) {
    float m_tot = m_na + m_h2o + m_naoh + m_h2;
    float* pm  = p_soa + 4u * i;
    float* vt  = p_soa + 4u * (cap + i);
    float* sp  = p_soa + 4u * (2u * cap + i);
    float* ph  = p_soa + 4u * (3u * cap + i);
    float* f0  = p_soa + 4u * (4u * cap + i);
    float* f1  = p_soa + 4u * (5u * cap + i);
    float* f2  = p_soa + 4u * (6u * cap + i);
    float* mt  = p_soa + 4u * (11u * cap + i);
    double cp = sw_c99_species_cp(m_na, m_h2o, m_naoh, m_h2);
    double am = (T_k > 370.95f) ? 1.0 : 0.0;
    double av = (T_k > 373.15f) ? 1.0 : 0.0;
    double H = cp * (double)T_k + am * (double)m_na * 113000.0 + av * (double)m_h2o * 2257000.0;
    pm[0] = x; pm[1] = y; pm[2] = z; pm[3] = m_tot;
    vt[0] = 0.0f; vt[1] = 0.0f; vt[2] = 0.0f; vt[3] = T_k;
    sp[0] = m_na; sp[1] = m_h2o; sp[2] = m_naoh; sp[3] = m_h2;
    ph[0] = (float)am; ph[1] = (float)av; ph[2] = (float)H; ph[3] = 0.0f;
    f0[0] = 1.0f; f0[3] = 1.0f;
    f1[1] = 1.0f; f1[3] = 0.0f;
    f2[2] = 1.0f; f2[3] = vol0;
    mt[0] = mat_id; mt[1] = 0.0f; mt[2] = 0.0f; mt[3] = 0.0f;
}

static void test_asymmetric_1000_to_1_conservation(void) {
    /* [HIGH-2] Pro Auditor 9A exact repro: 1000 Na (1.0 kg each) + 1 H2O (0.4 kg) at 1800 K in 1 cell */
    const uint32_t cap = 1001u;
    float* p_soa = (float*)calloc(4u * 12u * (size_t)cap, sizeof(float));
    assert(p_soa != NULL);
    for (uint32_t i = 0u; i < 1000u; ++i) {
        init_particle(p_soa, cap, i, 1.50f, 1.50f, 1.50f, 1.0f, 0.0f, 0.0f, 0.0f, 1800.0f, 1.0f / 968.0f, 1.0f);
    }
    init_particle(p_soa, cap, 1000u, 1.50f, 1.50f, 1.50f, 0.0f, 0.4f, 0.0f, 0.0f, 1800.0f, 0.4f / 1000.0f, 0.0f);

    SwParamsC99 sw;
    sw_c99_default_params(&sw, cap, 1u);
    sw.u0[3] = 4u; /* reaction only */
    sw.u1[3] = 0.0f;

    SwTelemetryC99 t0, t1;
    sw_c99_telemetry(cap, p_soa, &t0);
    assert(sw_c99_step_substeps(&sw, p_soa, 1u) == 0);
    sw_c99_telemetry(cap, p_soa, &t1);

    double rel_m  = fabs((t1.m_na + t1.m_h2o + t1.m_naoh + t1.m_h2) - t0.m_tot) / t0.m_tot;
    double rel_na = fabs(t1.elem_na_kg - t0.elem_na_kg) / t0.elem_na_kg;
    double rel_h  = fabs(t1.elem_h_kg - t0.elem_h_kg) / t0.elem_h_kg;
    double rel_o  = fabs(t1.elem_o_kg - t0.elem_o_kg) / t0.elem_o_kg;
    printf("PASS: [HIGH-2] C99 asym 1000Na+1H2O (1 step) | xi=%.4f mol | |dM|=%.2e |dNa|=%.2e |dH|=%.2e |dO|=%.2e\n",
           t1.xi_tot, rel_m, rel_na, rel_h, rel_o);
    assert(t1.xi_tot > 0.0 && t1.m_h2 > 0.0 && t1.nan_count == 0u);
    assert(rel_m < 1.0e-6 && rel_na < 1.0e-6 && rel_h < 1.0e-6 && rel_o < 1.0e-6);
    free(p_soa);
}

static void test_dense_cluster_16k_conservation(void) {
    /* [HIGH-2] Dense cluster: 16,384 particles packed into 1 single cell */
    const uint32_t cap = 16384u;
    float* p_soa = (float*)calloc(4u * 12u * (size_t)cap, sizeof(float));
    assert(p_soa != NULL);
    for (uint32_t i = 0u; i < cap; ++i) {
        if ((i & 1u) == 0u) {
            init_particle(p_soa, cap, i, 1.50f, 1.50f, 1.50f, 0.002f, 0.0f, 0.0f, 0.0f, 650.0f, 2.0e-6f, 1.0f);
        } else {
            init_particle(p_soa, cap, i, 1.50f, 1.50f, 1.50f, 0.0f, 0.002f, 0.0f, 0.0f, 650.0f, 2.0e-6f, 0.0f);
        }
    }
    SwParamsC99 sw;
    sw_c99_default_params(&sw, cap, 5u);
    sw.u0[3] = 4u;
    sw.u1[3] = 0.0f;

    SwTelemetryC99 t0, t1;
    sw_c99_telemetry(cap, p_soa, &t0);
    assert(sw_c99_step_substeps(&sw, p_soa, 5u) == 0);
    sw_c99_telemetry(cap, p_soa, &t1);

    double rel_m  = fabs((t1.m_na + t1.m_h2o + t1.m_naoh + t1.m_h2) - t0.m_tot) / t0.m_tot;
    double rel_na = fabs(t1.elem_na_kg - t0.elem_na_kg) / t0.elem_na_kg;
    double rel_h  = fabs(t1.elem_h_kg - t0.elem_h_kg) / t0.elem_h_kg;
    double rel_o  = fabs(t1.elem_o_kg - t0.elem_o_kg) / t0.elem_o_kg;
    printf("PASS: [HIGH-2] C99 dense 16384/cell (5 steps) | xi=%.4f mol | |dM|=%.2e |dNa|=%.2e |dH|=%.2e |dO|=%.2e\n",
           t1.xi_tot, rel_m, rel_na, rel_h, rel_o);
    assert(t1.xi_tot > 0.0 && t1.nan_count == 0u);
    assert(rel_m < 1.0e-6 && rel_na < 1.0e-6 && rel_h < 1.0e-6 && rel_o < 1.0e-6);
    free(p_soa);
}

static void test_conservative_thermal_conduction_200(void) {
    /* [MEDIUM-7] Pro Auditor 9A exact repro: 200-substep hot-light-Na / cold-heavy-H2O pure conduction */
    const uint32_t cap = 512u;
    float* p_soa = (float*)calloc(4u * 12u * (size_t)cap, sizeof(float));
    assert(p_soa != NULL);
    for (uint32_t i = 0u; i < 256u; ++i) {
        uint32_t ix = i % 8u, iy = (i / 8u) % 8u, iz = i / 64u;
        float x = 1.25f + 0.03f * (float)ix;
        float y = 1.25f + 0.03f * (float)iy;
        float z = 1.25f + 0.03f * (float)iz;
        init_particle(p_soa, cap, i, x, y, z, 0.02f, 0.0f, 0.0f, 0.0f, 1200.0f, 0.02f / 968.0f, 1.0f);
    }
    for (uint32_t i = 0u; i < 256u; ++i) {
        uint32_t ix = i % 8u, iy = (i / 8u) % 8u, iz = i / 64u;
        float x = 1.50f + 0.03f * (float)ix;
        float y = 1.25f + 0.03f * (float)iy;
        float z = 1.25f + 0.03f * (float)iz;
        init_particle(p_soa, cap, 256u + i, x, y, z, 0.0f, 0.40f, 0.0f, 0.0f, 300.0f, 0.40f / 1000.0f, 0.0f);
    }
    SwParamsC99 sw;
    sw_c99_default_params(&sw, cap, 200u);
    sw.u0[3] = 2u;   /* thermal conduction only (no reaction, no flare) */
    sw.u1[0] = 0.004f;
    sw.u1[3] = 0.0f; /* zero gravity */
    sw.u4[3] = 50.0f; /* strong conductivity to exercise flux balance & stability clamp */

    SwTelemetryC99 t0, t1;
    sw_c99_telemetry(cap, p_soa, &t0);
    assert(sw_c99_step_substeps(&sw, p_soa, 200u) == 0);
    sw_c99_telemetry(cap, p_soa, &t1);

    double avg_na_T = 0.0, avg_w_T = 0.0;
    for (uint32_t i = 0u; i < 256u; ++i) avg_na_T += p_soa[4u * (cap + i) + 3u];
    for (uint32_t i = 256u; i < 512u; ++i) avg_w_T += p_soa[4u * (cap + i) + 3u];
    avg_na_T /= 256.0; avg_w_T /= 256.0;
    double rel_eth = fabs(t1.e_therm - t0.e_therm) / t0.e_therm;
    printf("PASS: [MEDIUM-7] C99 200-step thermal cond | T_Na=%.2f K (from 1200) | T_H2O=%.2f K (from 300) | |dE_th|/E0=%.2e\n",
           avg_na_T, avg_w_T, rel_eth);
    assert(t1.nan_count == 0u);
    assert(avg_na_T < 1160.0 && avg_w_T > 300.5);
    assert(rel_eth < 1.0e-6);
    free(p_soa);
}

static void test_gn_bounds_and_flare_cap_and_t_ign(void) {
    /* [MEDIUM-8] Reject gn == 0, gn == 3, gn == 33 fail-closed */
    float dummy[4u * 12u];
    memset(dummy, 0, sizeof(dummy));
    SwParamsC99 sw;
    sw_c99_default_params(&sw, 1u, 1u);
    sw.u0[2] = 0u;  assert(sw_c99_step_substeps(&sw, dummy, 1u) != 0);
    sw.u0[2] = 3u;  assert(sw_c99_step_substeps(&sw, dummy, 1u) != 0);
    sw.u0[2] = 33u; assert(sw_c99_step_substeps(&sw, dummy, 1u) != 0);
    printf("PASS: [MEDIUM-8] C99 gn bounds (0, 3, 33) rejected fail-closed\n");

    /* [LOW-9] Fuel-depleting H2 flare cap & configurable T_ign via SwParams.u7[1] */
    const uint32_t cap = 4u;
    float* p_soa = (float*)calloc(4u * 12u * (size_t)cap, sizeof(float));
    assert(p_soa != NULL);

    /* Case A: T=1000 K, default T_ign=820 K -> flare burns & saturates strictly at m_h2 * 1.2e8 */
    for (uint32_t i = 0u; i < cap; ++i) {
        init_particle(p_soa, cap, i, 1.50f, 1.50f, 1.50f, 0.0f, 0.0f, 0.0f, 0.01f, 1000.0f, 1.0e-3f, 0.0f);
    }
    sw_c99_default_params(&sw, cap, 600u);
    sw.u0[3] = 1u; /* flare only */
    sw.u1[0] = 0.1f;
    sw.u1[3] = 0.0f;
    assert(sw_c99_step_substeps(&sw, p_soa, 600u) == 0);
    double fl_used = (double)p_soa[4u * (11u * cap + 0u) + 3u];
    double fl_cap = 0.01 * SW_C99_H2_LHV;
    assert(fl_used > 0.99 * fl_cap && fl_used <= fl_cap * (1.0 + 1.0e-5));
    /* Step 50 more times: flare must NOT burn any more fuel! */
    assert(sw_c99_step_substeps(&sw, p_soa, 50u) == 0);
    double fl_used2 = (double)p_soa[4u * (11u * cap + 0u) + 3u];
    assert(fabs(fl_used2 - fl_used) <= 1.0e-5 * fl_cap);

    /* Case B: Custom T_ign = 1500 K via u7[1] suppresses flare at 1000 K */
    memset(p_soa, 0, sizeof(float) * 4u * 12u * (size_t)cap);
    for (uint32_t i = 0u; i < cap; ++i) {
        init_particle(p_soa, cap, i, 1.50f, 1.50f, 1.50f, 0.0f, 0.0f, 0.0f, 0.01f, 1000.0f, 1.0e-3f, 0.0f);
    }
    float t_hi = 1500.0f;
    memcpy(&sw.u7[1], &t_hi, sizeof(t_hi));
    assert(sw_c99_step_substeps(&sw, p_soa, 10u) == 0);
    assert(p_soa[4u * (11u * cap + 0u) + 3u] == 0.0f);

    /* Case C: Custom T_ign = 600 K via u7[1] activates flare at 700 K */
    memset(p_soa, 0, sizeof(float) * 4u * 12u * (size_t)cap);
    for (uint32_t i = 0u; i < cap; ++i) {
        init_particle(p_soa, cap, i, 1.50f, 1.50f, 1.50f, 0.0f, 0.0f, 0.0f, 0.01f, 700.0f, 1.0e-3f, 0.0f);
    }
    float t_lo = 600.0f;
    memcpy(&sw.u7[1], &t_lo, sizeof(t_lo));
    assert(sw_c99_step_substeps(&sw, p_soa, 10u) == 0);
    assert(p_soa[4u * (11u * cap + 0u) + 3u] > 0.0f);
    printf("PASS: [LOW-9] C99 H2 flare capped at %.2e J (cap=%.2e J) & custom u7.y T_ign (600K/1500K) verified\n",
           fl_used2, fl_cap);
    free(p_soa);
}

static void test_cross_cell_face_contact_and_1000_to_1(void) {
    const float dx = 3.0f / 32.0f;
    const float c10 = 11.0f * dx; /* cell index 10: floor(11.0 - 0.5) = 10 */
    const float c11 = 12.0f * dx; /* cell index 11: floor(12.0 - 0.5) = 11 */
    const float c12 = 13.0f * dx; /* cell index 12: floor(13.0 - 0.5) = 12 */

    /* Test 1: Pure Na in cell (10,10,10) touching pure H2O in cell (11,10,10) */
    {
        const uint32_t cap = 512u;
        float* p_soa = (float*)calloc(4u * 12u * (size_t)cap, sizeof(float));
        assert(p_soa != NULL);
        for (uint32_t i = 0u; i < 256u; ++i) {
            float m_p = 0.0040f + 0.000013f * (float)i;
            init_particle(p_soa, cap, i, c10, c10, c10, m_p, 0.0f, 0.0f, 0.0f, 300.0f, m_p / 968.0f, 1.0f);
        }
        for (uint32_t i = 0u; i < 256u; ++i) {
            float m_p = 0.0040f + 0.000013f * (float)i;
            init_particle(p_soa, cap, 256u + i, c11, c10, c10, 0.0f, m_p, 0.0f, 0.0f, 293.15f, m_p / 1000.0f, 0.0f);
        }
        SwParamsC99 sw;
        sw_c99_default_params(&sw, cap, 20u);
        sw.u0[3] = 4u; /* reaction only */
        sw.u1[3] = 0.0f;
        SwTelemetryC99 t0, t1;
        sw_c99_telemetry(cap, p_soa, &t0);
        assert(sw_c99_step_substeps(&sw, p_soa, 20u) == 0);
        sw_c99_telemetry(cap, p_soa, &t1);
        double rel_m  = fabs((t1.m_na + t1.m_h2o + t1.m_naoh + t1.m_h2) - t0.m_tot) / t0.m_tot;
        double rel_na = fabs(t1.elem_na_kg - t0.elem_na_kg) / t0.elem_na_kg;
        double rel_h  = fabs(t1.elem_h_kg - t0.elem_h_kg) / t0.elem_h_kg;
        double rel_o  = fabs(t1.elem_o_kg - t0.elem_o_kg) / t0.elem_o_kg;
        printf("PASS: [FACE-1] C99 cross-cell contact (10,10,10)<->(11,10,10) | xi=%.4f mol | Tmax=%.2f K | |dM|=%.2e |dNa|=%.2e |dH|=%.2e |dO|=%.2e\n",
               t1.xi_tot, t1.t_max, rel_m, rel_na, rel_h, rel_o);
        assert(t1.xi_tot > 0.0 && t1.t_max > 500.0 && t1.nan_count == 0u);
        assert(rel_m < 1.0e-9 && rel_na < 1.0e-7 && rel_h < 1.0e-7 && rel_o < 1.0e-7);
        free(p_soa);
    }

    /* Test 2: Pure Na in (10,10,10) separated by 1 empty cell from pure H2O in (12,10,10) -> EXACT 0.0 reaction */
    {
        const uint32_t cap = 16u;
        float* p_soa = (float*)calloc(4u * 12u * (size_t)cap, sizeof(float));
        assert(p_soa != NULL);
        for (uint32_t i = 0u; i < 8u; ++i) {
            init_particle(p_soa, cap, i, c10, c10, c10, 0.125f, 0.0f, 0.0f, 0.0f, 1800.0f, 0.125f / 968.0f, 1.0f);
        }
        for (uint32_t i = 0u; i < 8u; ++i) {
            init_particle(p_soa, cap, 8u + i, c12, c10, c10, 0.0f, 0.125f, 0.0f, 0.0f, 1800.0f, 0.125f / 1000.0f, 0.0f);
        }
        SwParamsC99 sw;
        sw_c99_default_params(&sw, cap, 5u);
        sw.u0[3] = 4u;
        sw.u1[3] = 0.0f;
        SwTelemetryC99 t1;
        assert(sw_c99_step_substeps(&sw, p_soa, 5u) == 0);
        sw_c99_telemetry(cap, p_soa, &t1);
        printf("PASS: [FACE-2] C99 1-cell separated (10,10,10) vs (12,10,10) | xi=%.4e | M_NaOH=%.4e | M_H2=%.4e\n",
               t1.xi_tot, t1.m_naoh, t1.m_h2);
        assert(t1.xi_tot == 0.0 && t1.m_naoh == 0.0 && t1.m_h2 == 0.0 && t1.nan_count == 0u);
        free(p_soa);
    }

    /* Test 3: 1000:1 asymmetric cross-cell contact (1000 Na @ 1.0 kg in (10,10,10) touching 1 H2O @ 0.4 kg in (11,10,10) at 1800 K) */
    {
        const uint32_t cap = 1001u;
        float* p_soa = (float*)calloc(4u * 12u * (size_t)cap, sizeof(float));
        assert(p_soa != NULL);
        for (uint32_t i = 0u; i < 1000u; ++i) {
            init_particle(p_soa, cap, i, c10, c10, c10, 1.0f, 0.0f, 0.0f, 0.0f, 1800.0f, 1.0f / 968.0f, 1.0f);
        }
        init_particle(p_soa, cap, 1000u, c11, c10, c10, 0.0f, 0.4f, 0.0f, 0.0f, 1800.0f, 0.4f / 1000.0f, 0.0f);

        SwParamsC99 sw;
        sw_c99_default_params(&sw, cap, 1u);
        sw.u0[3] = 4u; /* reaction only */
        sw.u1[3] = 0.0f;

        SwTelemetryC99 t0, t1;
        sw_c99_telemetry(cap, p_soa, &t0);
        assert(sw_c99_step_substeps(&sw, p_soa, 1u) == 0);
        sw_c99_telemetry(cap, p_soa, &t1);

        double rel_m  = fabs((t1.m_na + t1.m_h2o + t1.m_naoh + t1.m_h2) - t0.m_tot) / t0.m_tot;
        double rel_na = fabs(t1.elem_na_kg - t0.elem_na_kg) / t0.elem_na_kg;
        double rel_h  = fabs(t1.elem_h_kg - t0.elem_h_kg) / t0.elem_h_kg;
        double rel_o  = fabs(t1.elem_o_kg - t0.elem_o_kg) / t0.elem_o_kg;
        printf("PASS: [FACE-3] C99 cross-cell asym 1000Na+1H2O (1 step) | xi=%.4f mol | |dM|=%.2e |dNa|=%.2e |dH|=%.2e |dO|=%.2e\n",
               t1.xi_tot, rel_m, rel_na, rel_h, rel_o);
        assert(t1.xi_tot > 0.0 && t1.m_h2 > 0.0 && t1.nan_count == 0u);
        assert(rel_m < 1.0e-8 && rel_na < 1.0e-7 && rel_h < 1.0e-7 && rel_o < 1.0e-7);
        free(p_soa);
    }

    /* Test 4 [L2]: Mixed-in-both-cells ((10,10,10) Na-rich+H2O adjacent to (11,10,10) H2O-rich+Na) */
    {
        const uint32_t cap = 4u;
        float* p_soa = (float*)calloc(4u * 12u * (size_t)cap, sizeof(float));
        assert(p_soa != NULL);
        init_particle(p_soa, cap, 0u, c10, c10, c10, 0.80f, 0.0f, 0.0f, 0.0f, 900.0f, 0.80f / 968.0f, 1.0f);
        init_particle(p_soa, cap, 1u, c10, c10, c10, 0.0f, 0.10f, 0.0f, 0.0f, 900.0f, 0.10f / 1000.0f, 0.0f);
        init_particle(p_soa, cap, 2u, c11, c10, c10, 0.10f, 0.0f, 0.0f, 0.0f, 900.0f, 0.10f / 968.0f, 1.0f);
        init_particle(p_soa, cap, 3u, c11, c10, c10, 0.0f, 0.80f, 0.0f, 0.0f, 900.0f, 0.80f / 1000.0f, 0.0f);
        SwParamsC99 sw;
        sw_c99_default_params(&sw, cap, 1u);
        sw.u0[3] = 4u; sw.u1[3] = 0.0f;
        SwTelemetryC99 t0, t1;
        sw_c99_telemetry(cap, p_soa, &t0);
        assert(sw_c99_step_substeps(&sw, p_soa, 1u) == 0);
        sw_c99_telemetry(cap, p_soa, &t1);
        double rel_m  = fabs((t1.m_na + t1.m_h2o + t1.m_naoh + t1.m_h2) - t0.m_tot) / t0.m_tot;
        double rel_na = fabs(t1.elem_na_kg - t0.elem_na_kg) / t0.elem_na_kg;
        double rel_h  = fabs(t1.elem_h_kg - t0.elem_h_kg) / t0.elem_h_kg;
        double rel_o  = fabs(t1.elem_o_kg - t0.elem_o_kg) / t0.elem_o_kg;
        printf("PASS: [FACE-4/L2] C99 mixed-in-both-cells | xi=%.4f mol | |dM|=%.2e |dNa|=%.2e |dH|=%.2e |dO|=%.2e\n",
               t1.xi_tot, rel_m, rel_na, rel_h, rel_o);
        assert(t1.xi_tot > 0.0 && p_soa[4u * (2u * cap + 0u) + 0u] < 0.80f && p_soa[4u * (2u * cap + 3u) + 1u] < 0.80f);
        assert(rel_m < 1.0e-7 && rel_na < 1.0e-7 && rel_h < 1.0e-7 && rel_o < 1.0e-7 && t1.nan_count == 0u);
        free(p_soa);
    }

    /* Test 5 [L2]: 7-cell saturated 0.75 cap (center Na+H2O intra=0.50 + 6 hot excess H2O neighbors=+0.25 -> exact 0.75) */
    {
        const uint32_t cap = 8u;
        float* p_soa = (float*)calloc(4u * 12u * (size_t)cap, sizeof(float));
        assert(p_soa != NULL);
        const int dxs[6] = {-1, 1, 0, 0, 0, 0}, dys[6] = {0, 0, -1, 1, 0, 0}, dzs[6] = {0, 0, 0, 0, -1, 1};
        init_particle(p_soa, cap, 0u, 16.0f * dx, 16.0f * dx, 16.0f * dx, 1.0f, 0.0f, 0.0f, 0.0f, 2500.0f, 1.0f / 968.0f, 1.0f);
        init_particle(p_soa, cap, 1u, 16.0f * dx, 16.0f * dx, 16.0f * dx, 0.0f, 0.85f, 0.0f, 0.0f, 2500.0f, 0.85f / 1000.0f, 0.0f);
        for (int k = 0; k < 6; ++k) {
            init_particle(p_soa, cap, (uint32_t)(k + 2),
                          (float)(16 + dxs[k]) * dx, (float)(16 + dys[k]) * dx, (float)(16 + dzs[k]) * dx,
                          0.0f, 10.0f, 0.0f, 0.0f, 2500.0f, 10.0f / 1000.0f, 0.0f);
        }
        SwParamsC99 sw;
        sw_c99_default_params(&sw, cap, 1u);
        sw.u0[3] = 4u; sw.u1[3] = 0.0f; sw.u1[0] = 0.01f;
        SwTelemetryC99 t0, t1;
        sw_c99_telemetry(cap, p_soa, &t0);
        assert(sw_c99_step_substeps(&sw, p_soa, 1u) == 0);
        sw_c99_telemetry(cap, p_soa, &t1);
        double frac_na = (1.0 - (double)p_soa[4u * (2u * cap + 0u) + 0u]) / 1.0;
        double rel_m  = fabs((t1.m_na + t1.m_h2o + t1.m_naoh + t1.m_h2) - t0.m_tot) / t0.m_tot;
        double rel_na = fabs(t1.elem_na_kg - t0.elem_na_kg) / t0.elem_na_kg;
        double rel_h  = fabs(t1.elem_h_kg - t0.elem_h_kg) / t0.elem_h_kg;
        double rel_o  = fabs(t1.elem_o_kg - t0.elem_o_kg) / t0.elem_o_kg;
        printf("PASS: [FACE-5/L2] C99 7-cell saturated cap | frac_Na=%.4f (exact 0.75 cap) | |dM|=%.2e |dNa|=%.2e |dH|=%.2e |dO|=%.2e\n",
               frac_na, rel_m, rel_na, rel_h, rel_o);
        assert(frac_na > 0.74 && frac_na <= 0.75 + 1.0e-5);
        assert(rel_m < 1.0e-7 && rel_na < 1.0e-7 && rel_h < 1.0e-7 && rel_o < 1.0e-7 && t1.nan_count == 0u);
        free(p_soa);
    }

    /* Test 6 [L2]: bx=0 / bx=gn-3 boundary face-contact + zero wraparound between (29,10,10) and (0,11,10) */
    {
        const uint32_t cap = 4u;
        float* p_soa = (float*)calloc(4u * 12u * (size_t)cap, sizeof(float));
        assert(p_soa != NULL);
        /* Pair A: bx=0 (gx=1.2) <-> bx=1 (gx=2.0); Pair B: bx=28 (gx=29.0) <-> bx=29 (gx=29.8) */
        init_particle(p_soa, cap, 0u,  1.2f * dx, 11.0f * dx, 11.0f * dx, 0.5f, 0.0f, 0.0f, 0.0f, 1200.0f, 0.5f / 968.0f, 1.0f);
        init_particle(p_soa, cap, 1u,  2.0f * dx, 11.0f * dx, 11.0f * dx, 0.0f, 0.5f, 0.0f, 0.0f, 1200.0f, 0.5f / 1000.0f, 0.0f);
        init_particle(p_soa, cap, 2u, 29.0f * dx, 21.0f * dx, 21.0f * dx, 0.5f, 0.0f, 0.0f, 0.0f, 1200.0f, 0.5f / 968.0f, 1.0f);
        init_particle(p_soa, cap, 3u, 29.8f * dx, 21.0f * dx, 21.0f * dx, 0.0f, 0.5f, 0.0f, 0.0f, 1200.0f, 0.5f / 1000.0f, 0.0f);
        SwParamsC99 sw;
        sw_c99_default_params(&sw, cap, 1u);
        sw.u0[3] = 4u; sw.u1[3] = 0.0f;
        SwTelemetryC99 t0, t1, tw;
        sw_c99_telemetry(cap, p_soa, &t0);
        assert(sw_c99_step_substeps(&sw, p_soa, 1u) == 0);
        sw_c99_telemetry(cap, p_soa, &t1);
        double rel_m = fabs((t1.m_na + t1.m_h2o + t1.m_naoh + t1.m_h2) - t0.m_tot) / t0.m_tot;
        assert(p_soa[4u * (2u * cap + 0u) + 0u] < 0.5f && p_soa[4u * (2u * cap + 1u) + 1u] < 0.5f);
        assert(p_soa[4u * (2u * cap + 2u) + 0u] < 0.5f && p_soa[4u * (2u * cap + 3u) + 1u] < 0.5f);
        assert(rel_m < 1.0e-7 && t1.nan_count == 0u);

        /* Wraparound negative test: (29,10,10) Na vs (0,11,10) H2O -> exact 0 reaction */
        memset(p_soa, 0, sizeof(float) * 4u * 12u * (size_t)cap);
        init_particle(p_soa, cap, 0u, 29.8f * dx, 11.0f * dx, 11.0f * dx, 0.5f, 0.0f, 0.0f, 0.0f, 1500.0f, 0.5f / 968.0f, 1.0f);
        init_particle(p_soa, cap, 1u,  1.2f * dx, 12.0f * dx, 11.0f * dx, 0.0f, 0.5f, 0.0f, 0.0f, 1500.0f, 0.5f / 1000.0f, 0.0f);
        assert(sw_c99_step_substeps(&sw, p_soa, 1u) == 0);
        sw_c99_telemetry(cap, p_soa, &tw);
        assert(tw.xi_tot == 0.0 && tw.m_h2 == 0.0 && tw.nan_count == 0u);
        printf("PASS: [FACE-6/L2] C99 bx=0/bx=gn-3 boundary face rxn + zero wraparound verified (xi_bnd=%.4f, xi_wrap=%.1f)\n",
               t1.xi_tot, tw.xi_tot);
        free(p_soa);
    }
}

int main(int argc, char** argv) {
    const char* gen_dir = (argc >= 2) ? argv[1] : "ulg-core/generated";
    verify_laws_and_abi();
    verify_generated_artifacts(gen_dir);

    const uint32_t cap = 10000u;
    const size_t soa_bytes = sizeof(float) * 4u * 12u * (size_t)cap;
    float* p_soa = (float*)malloc(soa_bytes);
    float* p_soa_det = (float*)malloc(soa_bytes);
    assert(p_soa != NULL && p_soa_det != NULL);

    SwParamsC99 sw;
    sw_c99_default_params(&sw, cap, 20u);

    double y_surface = 1.0;
    seed_sodium_water_soa(cap, p_soa, &y_surface);
    SwTelemetryC99 t0, t_pre, t_ign, t_plume, t_det;
    sw_c99_telemetry(cap, p_soa, &t0);

    printf("C99_INIT  | N=%u | M0=%.4f kg (Na=%.4f, H2O=%.4f) | Tmax=%.2f K | Na0=%.4f H0=%.4f O0=%.4f\n",
           cap, t0.m_tot, t0.m_na, t0.m_h2o, t0.t_max, t0.elem_na_kg, t0.elem_h_kg, t0.elem_o_kg);

    /* Checkpoint 1: Pre-contact (t = 0.040 s = 40 substeps) */
    assert(sw_c99_step_substeps(&sw, p_soa, 40u) == 0);
    sw_c99_telemetry(cap, p_soa, &t_pre);
    printf("C99_CP1_PRE   | t=0.040s | xi=%.4e | M_NaOH=%.4e | M_H2=%.4e | Tmax=%.2f K | NaNs=%u\n",
           t_pre.xi_tot, t_pre.m_naoh, t_pre.m_h2, t_pre.t_max, t_pre.nan_count);
    assert(t_pre.xi_tot == 0.0);
    assert(t_pre.m_naoh == 0.0);
    assert(t_pre.m_h2 == 0.0);
    assert(t_pre.t_max <= 300.01);
    assert(t_pre.nan_count == 0u);

    /* Checkpoint 2: Post-contact ignition (t = 0.400 s = +360 substeps, exact parity with Metal/WebGPU) */
    assert(sw_c99_step_substeps(&sw, p_soa, 360u) == 0);
    sw_c99_telemetry(cap, p_soa, &t_ign);
    printf("C99_CP2_IGN   | t=0.400s | xi=%.3f mol | M_NaOH=%.3f kg | M_H2=%.4f kg | Tmax=%.2f K (+%.1f K) | NaNs=%u\n",
           t_ign.xi_tot, t_ign.m_naoh, t_ign.m_h2, t_ign.t_max, t_ign.t_max - 300.0, t_ign.nan_count);
    assert(t_ign.t_max - 300.0 > 100.0);
    assert(t_ign.m_naoh > 0.0);
    assert(t_ign.m_h2 > 0.0);
    assert(t_ign.xi_tot > 0.0);
    assert(t_ign.nan_count == 0u);

    /* Checkpoint 3: Buoyant H2/steam plume rise (t = 0.700 s = +300 substeps) */
    assert(sw_c99_step_substeps(&sw, p_soa, 300u) == 0);
    sw_c99_telemetry(cap, p_soa, &t_plume);
    double h2_rise = t_plume.y_h2_max - y_surface;
    double rel_m  = fabs((t_plume.m_na + t_plume.m_h2o + t_plume.m_naoh + t_plume.m_h2) - t0.m_tot) / t0.m_tot;
    double rel_na = fabs(t_plume.elem_na_kg - t0.elem_na_kg) / t0.elem_na_kg;
    double rel_h  = fabs(t_plume.elem_h_kg - t0.elem_h_kg) / t0.elem_h_kg;
    double rel_o  = fabs(t_plume.elem_o_kg - t0.elem_o_kg) / t0.elem_o_kg;
    printf("C99_CP3_PLUME | t=0.700s | y_H2_max=%.3f m (rise=+%.3f m) | M_steam=%.3f kg | E_kin=%.1f J | Tmax=%.2f K\n",
           t_plume.y_h2_max, h2_rise, t_plume.m_steam, t_plume.e_kin, t_plume.t_max);
    printf("C99_CP4_CONS  | |dM|/M0=%.2e | |dNa|/Na0=%.2e | |dH|/H0=%.2e | |dO|/O0=%.2e | NaNs=%u\n",
           rel_m, rel_na, rel_h, rel_o, t_plume.nan_count);
    assert(h2_rise > 0.15);
    assert(t_plume.e_kin > 10.0);
    assert(rel_m < 1.0e-6);
    assert(rel_na < 1.0e-6);
    assert(rel_h < 1.0e-6);
    assert(rel_o < 1.0e-6);
    assert(t_plume.nan_count == 0u);

    /* Checkpoint 4b: Bitwise determinism across 2 independent runs */
    seed_sodium_water_soa(cap, p_soa_det, &y_surface);
    assert(sw_c99_step_substeps(&sw, p_soa_det, 700u) == 0);
    sw_c99_telemetry(cap, p_soa_det, &t_det);
    assert(memcmp(p_soa, p_soa_det, soa_bytes) == 0);
    assert(t_det.hash_lo == t_plume.hash_lo && t_det.hash_hi == t_plume.hash_hi);
    printf("C99_DET       | bitwise_identical=YES | hash=%08x%08x\n", t_plume.hash_hi, t_plume.hash_lo);

    /* [HIGH-3] Verify 3x3 F advection + von Mises J2 plasticity active in C99 solid Na */
    double max_offdiag_F = 0.0, max_pl_str = 0.0;
    for (uint32_t i = 0u; i < cap; ++i) {
        const float* f0 = p_soa + 4u * (4u * cap + i);
        const float* f1 = p_soa + 4u * (5u * cap + i);
        const float* f2 = p_soa + 4u * (6u * cap + i);
        double od = fmax(fmax(fabs(f0[1]), fabs(f0[2])), fmax(fmax(fabs(f1[0]), fabs(f1[2])), fmax(fabs(f2[0]), fabs(f2[1]))));
        if (od > max_offdiag_F) max_offdiag_F = od;
        if ((double)f1[3] > max_pl_str) max_pl_str = (double)f1[3];
    }
    printf("PASS: [HIGH-3] C99 solid Na F+J2 parity active | max|F_ij(i!=j)|=%.4f | max_pl_str=%.4f\n",
           max_offdiag_F, max_pl_str);
    assert(max_offdiag_F > 1.0e-3 && max_pl_str > 0.0);

    test_asymmetric_1000_to_1_conservation();
    test_dense_cluster_16k_conservation();
    test_conservative_thermal_conduction_200();
    test_gn_bounds_and_flare_cap_and_t_ign();
    test_cross_cell_face_contact_and_1000_to_1();

    free(p_soa);
    free(p_soa_det);
    printf("PASS: ALL C99 SODIUM-WATER CHECKPOINTS, AUDIT REGRESSION TESTS & DETERMINISM VERIFIED!\n");
    return 0;
}

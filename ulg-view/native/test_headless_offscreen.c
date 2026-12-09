/**
 * @file test_headless_offscreen.c
 * @brief Native verification test for `ulg-view/native/` offscreen + Cocoa/Metal
 *        multi-pass renderer (128x96 3D multi-particle scene, all 6 passes,
 *        plus axial-Z camera, n < 1.0 metal Fresnel, and fail-closed NaN/NULL checks).
 */

#include "headless_offscreen.h"

#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

/* Non-removable verification check unaffected by -DNDEBUG */
#define CHECK(cond)                                                               \
    do {                                                                          \
        if (!(cond)) {                                                            \
            fprintf(stderr, "FAIL [%s:%d]: %s\n", __FILE__, __LINE__, #cond);     \
            return 1;                                                             \
        }                                                                         \
    } while (0)

int main(void) {
    const uint32_t W = 128u;
    const uint32_t H = 96u;
    const size_t N_PIX = (size_t)W * (size_t)H;

    /* 1. Offscreen window lifecycle & Eshkol platform.window ABI parity */
    ulg_view_window_t* win = NULL;
    int st = ulg_view_window_create_ex(
        ULG_VIEW_BACKEND_OFFSCREEN, "ULG Headless 6-Pass Test", (int)W, (int)H, 0u, &win);
    CHECK(st == ULG_VIEW_OK && win != NULL);
    CHECK(ulg_view_window_backend(win) == ULG_VIEW_BACKEND_OFFSCREEN);

    ulg_view_event_t ev;
    bool got_show = ulg_view_window_poll_event(win, &ev);
    CHECK(got_show && ev.type == ULG_VIEW_EVENT_WINDOW_SHOW);

    /* 2. Build a 5-particle 3D scene with known front/back depth ordering,
     *    non-zero velocities, hot glowing iron + cool superconducting niobium + water */
    const size_t N = 5u;
    const float positions[15] = {
         0.00f,  0.00f,  0.45f, /* front sphere (closest to camera at z=2.2) */
         0.02f,  0.00f, -0.35f, /* occluded back sphere behind front sphere */
        -0.55f,  0.18f,  0.10f, /* left hot iron sphere (T = 1650 K) */
         0.52f, -0.14f,  0.05f, /* right superconducting Nb sphere */
         0.00f,  0.42f, -0.10f  /* top high-velocity water droplet */
    };
    const float velocities[15] = {
         0.60f,  0.25f,  0.00f,
        -0.20f,  0.10f,  0.05f,
         0.85f, -0.40f,  0.10f,
        -0.50f,  0.65f, -0.15f,
         1.20f, -0.30f,  0.00f
    };
    const float temperatures[5] = { 320.0f, 300.0f, 1650.0f, 4.2f, 295.0f };
    const uint8_t phases[5]     = { 1u, 0u, 0u, 4u, 1u };
    const float radii[5]        = { 0.24f, 0.28f, 0.22f, 0.22f, 0.18f };
    const float pressures[5]    = { 185000.0f, 101325.0f, 240000.0f, 101325.0f, 145000.0f };
    const float densities[5]    = { 1000.0f, 7870.0f, 7870.0f, 8570.0f, 998.0f };
    const uint16_t mat_ids[5]   = { 0u, 1u, 1u, 2u, 0u };

    const ulg_view_optical_desc_t optical_table[4] = {
        { 1.333f, 0.0001f, { 0.16f, 0.48f, 0.78f }, 0.08f, 0.02f }, /* Water */
        { 2.870f, 3.3600f, { 0.62f, 0.60f, 0.58f }, 0.26f, 0.94f }, /* Iron */
        { 2.320f, 2.9400f, { 0.58f, 0.74f, 0.90f }, 0.18f, 0.96f }, /* Niobium */
        { 0.270f, 3.4100f, { 0.96f, 0.64f, 0.52f }, 0.16f, 0.98f }  /* Copper/Gold n < 1.0 metal */
    };

    ulg_view_frame_desc_t desc;
    memset(&desc, 0, sizeof(desc));
    desc.particle_count = N;
    desc.positions = positions;
    desc.velocities = velocities;
    desc.temperatures = temperatures;
    desc.phases = phases;
    desc.radii = radii;
    desc.pressures = pressures;
    desc.densities = densities;
    desc.material_ids = mat_ids;
    desc.optical_table = optical_table;
    desc.optical_count = 4u;
    desc.camera.eye[0] = 0.0f; desc.camera.eye[1] = 0.0f; desc.camera.eye[2] = 2.2f;
    desc.camera.target[0] = 0.0f; desc.camera.target[1] = 0.0f; desc.camera.target[2] = 0.0f;
    desc.camera.up[0] = 0.0f; desc.camera.up[1] = 1.0f; desc.camera.up[2] = 0.0f;
    desc.camera.fov_y_deg = 45.0f;
    desc.camera.near_clip = 0.05f;
    desc.camera.far_clip = 50.0f;
    desc.dt_s = 1.0f / 60.0f;
    desc.ambient_pressure_pa = 101325.0f;
    desc.sound_speed_m_s = 1480.0f;
    desc.bg_rgb[0] = 0.03f; desc.bg_rgb[1] = 0.04f; desc.bg_rgb[2] = 0.07f;

    ulg_view_multipass_t mp;
    CHECK(ulg_view_multipass_init(&mp, W, H) == ULG_VIEW_OK);
    CHECK(ulg_view_window_render_and_present(win, &desc, &mp) == ULG_VIEW_OK);
    CHECK(win->presents == 1u);
    CHECK(mp.hit_pixels > 500u);

    /* 3. Verify all 6 passes: finite energy, exact depth ordering, unit normals,
     *    non-zero optical flow, volumetric density, and acoustic impulse */
    double beauty_energy = 0.0;
    double max_normal_err = 0.0;
    uint32_t normal_hits = 0u;
    float max_flow = 0.0f;
    double total_density = 0.0;
    float max_acoustic = 0.0f;

    for (size_t i = 0u; i < N_PIX; ++i) {
        float r = mp.beauty_rgb_f32[i * 3u + 0u];
        float g = mp.beauty_rgb_f32[i * 3u + 1u];
        float b = mp.beauty_rgb_f32[i * 3u + 2u];
        CHECK(isfinite(r) && isfinite(g) && isfinite(b));
        beauty_energy += (double)r + (double)g + (double)b;

        float d = mp.depth_f32[i];
        CHECK(isfinite(d) && d >= desc.camera.near_clip && d <= desc.camera.far_clip);

        float nx = mp.normal_f32[i * 3u + 0u];
        float ny = mp.normal_f32[i * 3u + 1u];
        float nz = mp.normal_f32[i * 3u + 2u];
        CHECK(isfinite(nx) && isfinite(ny) && isfinite(nz));
        float nlen = sqrtf(nx * nx + ny * ny + nz * nz);
        if (d < desc.camera.far_clip) {
            normal_hits += 1u;
            double err = fabs((double)nlen - 1.0);
            if (err > max_normal_err) max_normal_err = err;
        }

        float fu = mp.optical_flow_f32[i * 2u + 0u];
        float fv = mp.optical_flow_f32[i * 2u + 1u];
        CHECK(isfinite(fu) && isfinite(fv));
        float fmag = sqrtf(fu * fu + fv * fv);
        if (fmag > max_flow) max_flow = fmag;

        float vd = mp.volumetric_density_f32[i];
        CHECK(isfinite(vd) && vd >= 0.0f);
        total_density += (double)vd;

        float ac = mp.acoustic_impulse_f32[i];
        CHECK(isfinite(ac) && ac >= 0.0f);
        if (ac > max_acoustic) max_acoustic = ac;
    }

    /* Center pixel (64, 48) hits front sphere at z = 2.2 - (0.45 + 0.24) = 1.51 m,
     * NOT the occluded back sphere at z = 2.2 - (-0.35 + 0.28) = 2.27 m! */
    const size_t center_idx = (size_t)(H / 2u) * W + (W / 2u);
    const float center_depth = mp.depth_f32[center_idx];
    CHECK(center_depth > 1.45f && center_depth < 1.58f);

    /* Verify read_presented matches beauty_xrgb at center pixel */
    uint32_t readback_px = 0u;
    CHECK(ulg_view_window_read_presented(win, (int)(W / 2u), (int)(H / 2u), &readback_px) == ULG_VIEW_OK);
    CHECK(readback_px == (mp.beauty_xrgb[center_idx] & 0x00FFFFFFu));

    CHECK(beauty_energy > 100.0);
    CHECK(normal_hits == mp.hit_pixels);
    CHECK(max_normal_err < 1e-5);
    CHECK(max_flow > 0.25f);
    CHECK(total_density > 1e4);
    CHECK(max_acoustic > 1e5f);

    /* 3b. Regression: axial-Z camera (forward parallel to up=(0,0,1)) & n < 1.0 metal Fresnel */
    {
        ulg_view_frame_desc_t zdesc = desc;
        const uint16_t cu_ids[5] = { 3u, 3u, 3u, 3u, 3u };
        zdesc.material_ids = cu_ids;
        zdesc.camera.up[0] = 0.0f; zdesc.camera.up[1] = 0.0f; zdesc.camera.up[2] = 1.0f;
        ulg_view_multipass_t zmp;
        CHECK(ulg_view_multipass_init(&zmp, W, H) == ULG_VIEW_OK);
        CHECK(ulg_view_render_frame(&zdesc, &zmp) == ULG_VIEW_OK);
        CHECK(zmp.hit_pixels > 500u);
        for (size_t i = 0u; i < N_PIX; ++i) {
            CHECK(isfinite(zmp.beauty_rgb_f32[i * 3u + 0u]));
            CHECK(isfinite(zmp.depth_f32[i]));
            if (zmp.depth_f32[i] < zdesc.camera.far_clip) {
                float nx = zmp.normal_f32[i * 3u + 0u];
                float ny = zmp.normal_f32[i * 3u + 1u];
                float nz = zmp.normal_f32[i * 3u + 2u];
                CHECK(fabsf(sqrtf(nx * nx + ny * ny + nz * nz) - 1.0f) < 1e-4f);
            }
        }
        /* Compare n=0.27 Cu metal vs n=1.00 clamped reference: n=0.27 gives strictly higher Fresnel */
        ulg_view_optical_desc_t clamped_cu = optical_table[3];
        clamped_cu.n = 1.0f;
        ulg_view_frame_desc_t cdesc = zdesc;
        cdesc.optical_table = &clamped_cu;
        cdesc.optical_count = 1u;
        const uint16_t zero_ids[5] = { 0u, 0u, 0u, 0u, 0u };
        cdesc.material_ids = zero_ids;
        ulg_view_multipass_t cmp_mp;
        CHECK(ulg_view_multipass_init(&cmp_mp, W, H) == ULG_VIEW_OK);
        CHECK(ulg_view_render_frame(&cdesc, &cmp_mp) == ULG_VIEW_OK);
        CHECK(zmp.beauty_rgb_f32[center_idx * 3u + 0u] > cmp_mp.beauty_rgb_f32[center_idx * 3u + 0u]);
        ulg_view_multipass_free(&zmp);
        ulg_view_multipass_free(&cmp_mp);
    }

    /* 3c. Regression: fail-closed validation on NaN arrays and missing pass buffers */
    {
        float bad_temps[5] = { 300.0f, NAN, 300.0f, 300.0f, 300.0f };
        ulg_view_frame_desc_t bdesc = desc;
        bdesc.temperatures = bad_temps;
        CHECK(ulg_view_render_frame(&bdesc, &mp) == ULG_VIEW_EINVAL);

        ulg_view_multipass_t partial_mp = mp;
        partial_mp.acoustic_impulse_f32 = NULL;
        CHECK(ulg_view_render_frame(&desc, &partial_mp) == ULG_VIEW_EINVAL);
    }

    /* 4. Export PPM, PFM, and raw float32 into /tmp verification scratch and check non-empty */
    CHECK(ulg_view_write_ppm("/tmp/ulg_view_test_beauty.ppm", &mp) == ULG_VIEW_OK);
    CHECK(ulg_view_write_pfm("/tmp/ulg_view_test_depth.pfm", mp.depth_f32, W, H, 1) == ULG_VIEW_OK);
    CHECK(ulg_view_write_pfm("/tmp/ulg_view_test_normal.pfm", mp.normal_f32, W, H, 3) == ULG_VIEW_OK);
    CHECK(ulg_view_write_raw_f32("/tmp/ulg_view_test_flow.f32", mp.optical_flow_f32, N_PIX * 2u) == ULG_VIEW_OK);
    remove("/tmp/ulg_view_test_beauty.ppm");
    remove("/tmp/ulg_view_test_depth.pfm");
    remove("/tmp/ulg_view_test_normal.pfm");
    remove("/tmp/ulg_view_test_flow.f32");

    /* 5. Probe macOS Cocoa/Metal backend symbol availability (compiled into same dylib) */
    int cocoa_metal_ok = 0;
#ifdef __APPLE__
    cocoa_metal_ok = ulg_view_cocoa_metal_available();
    CHECK(ulg_view_plat_window_cocoa_ops.backend == ULG_VIEW_BACKEND_COCOA);
    CHECK(ulg_view_plat_window_cocoa_ops.present != NULL);
    /* Exercise hidden Cocoa/Metal surface lifecycle cleanly without popping a GUI window */
    if (cocoa_metal_ok) {
        ulg_view_window_t* mwin = NULL;
        int cst = ulg_view_window_create_ex(
            ULG_VIEW_BACKEND_COCOA, "ULG Metal Hidden Smoke", (int)W, (int)H,
            ULG_VIEW_WINDOW_HIDDEN, &mwin);
        CHECK(cst == ULG_VIEW_OK && mwin != NULL);
        CHECK(ulg_view_window_backend(mwin) == ULG_VIEW_BACKEND_COCOA);
        /* Exercise multiple back-to-back presents across the 3-slot staging texture ring */
        for (int f = 0; f < 5; ++f) {
            CHECK(ulg_view_window_render_and_present(mwin, &desc, &mp) == ULG_VIEW_OK);
        }
        uint32_t m_px = 0u;
        CHECK(ulg_view_window_read_presented(mwin, (int)(W / 2u), (int)(H / 2u), &m_px) == ULG_VIEW_OK);
        CHECK(m_px == readback_px);
        ulg_view_window_destroy(mwin);
    }
#endif

    printf("PASS test_headless_offscreen (%ux%u): hit_pixels=%u beauty_energy=%.2f "
           "center_depth=%.4fm max_normal_err=%.2e max_flow=%.3fpx "
           "total_density=%.1f max_acoustic=%.1fPa cocoa_metal=%d\n",
           W, H, mp.hit_pixels, beauty_energy, center_depth, max_normal_err,
           max_flow, total_density, max_acoustic, cocoa_metal_ok);

    ulg_view_multipass_free(&mp);
    ulg_view_window_destroy(win);
    return 0;
}

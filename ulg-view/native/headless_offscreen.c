/**
 * @file headless_offscreen.c
 * @brief Native C11 Headless Offscreen Display Backend & 6-Pass Analytical 3D
 *        Multi-Pass Renderer conforming to Eshkol `platform.window` (`window_null.c`).
 */

#include "headless_offscreen.h"

#include <math.h>
#include <stdatomic.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#ifndef M_PI
#define M_PI 3.14159265358979323846
#endif

#define ULG_VIEW_WINDOW_MAGIC 0x554C4757u /* 'ULGW' */

static atomic_uint g_next_window_id = 1u;

/* ── Offscreen backend implementation (mirrors Eshkol window_null.c) ───── */
typedef struct offscreen_impl {
    uint32_t* presented;
    uint32_t  pw;
    uint32_t  ph;
    char      title[256];
} offscreen_impl_t;

static int off_available(void) { return 1; }

static int off_create(ulg_view_window_t* w, const char* title) {
    offscreen_impl_t* o = (offscreen_impl_t*)calloc(1u, sizeof(*o));
    if (!o) return ULG_VIEW_ENOMEM;
    if (title) {
        strncpy(o->title, title, sizeof(o->title) - 1u);
        o->title[sizeof(o->title) - 1u] = '\0';
    }
    w->impl = o;
    if (!(w->flags & ULG_VIEW_WINDOW_HIDDEN)) {
        ulg_view_event_t ev;
        memset(&ev, 0, sizeof(ev));
        ev.type = ULG_VIEW_EVENT_WINDOW_SHOW;
        ev.width = w->width;
        ev.height = w->height;
        ulg_view_window_emit_event(w, &ev);
    }
    return ULG_VIEW_OK;
}

static void off_destroy(ulg_view_window_t* w) {
    offscreen_impl_t* o = (offscreen_impl_t*)w->impl;
    if (!o) return;
    free(o->presented);
    free(o);
    w->impl = NULL;
}

static int off_set_size(ulg_view_window_t* w, int width, int height) {
    int st = ulg_view_window_resize_surface(w, width, height);
    if (st != ULG_VIEW_OK) return st;
    ulg_view_event_t ev;
    memset(&ev, 0, sizeof(ev));
    ev.type = ULG_VIEW_EVENT_WINDOW_RESIZE;
    ev.x = w->x;
    ev.y = w->y;
    ev.width = width;
    ev.height = height;
    ulg_view_window_emit_event(w, &ev);
    return ULG_VIEW_OK;
}

static int off_set_position(ulg_view_window_t* w, int x, int y) {
    w->x = x;
    w->y = y;
    ulg_view_event_t ev;
    memset(&ev, 0, sizeof(ev));
    ev.type = ULG_VIEW_EVENT_WINDOW_MOVE;
    ev.x = x;
    ev.y = y;
    ev.width = w->width;
    ev.height = w->height;
    ulg_view_window_emit_event(w, &ev);
    return ULG_VIEW_OK;
}

static int off_set_title(ulg_view_window_t* w, const char* title) {
    offscreen_impl_t* o = (offscreen_impl_t*)w->impl;
    if (!o || !title) return ULG_VIEW_EINVAL;
    strncpy(o->title, title, sizeof(o->title) - 1u);
    o->title[sizeof(o->title) - 1u] = '\0';
    return ULG_VIEW_OK;
}

static int off_present(ulg_view_window_t* w) {
    offscreen_impl_t* o = (offscreen_impl_t*)w->impl;
    if (!o || !w->surface.pixels) return ULG_VIEW_ESTATE;
    size_t n = (size_t)w->surface.width * (size_t)w->surface.height;
    if (o->pw != w->surface.width || o->ph != w->surface.height) {
        uint32_t* p = (uint32_t*)realloc(o->presented, n * sizeof(uint32_t));
        if (!p) return ULG_VIEW_ENOMEM;
        o->presented = p;
        o->pw = w->surface.width;
        o->ph = w->surface.height;
    }
    for (uint32_t r = 0u; r < w->surface.height; ++r) {
        memcpy(o->presented + (size_t)r * o->pw,
               w->surface.pixels + (size_t)r * w->surface.pitch,
               (size_t)o->pw * sizeof(uint32_t));
    }
    return ULG_VIEW_OK;
}

static int off_read_presented(ulg_view_window_t* w, int x, int y, uint32_t* out_xrgb) {
    offscreen_impl_t* o = (offscreen_impl_t*)w->impl;
    if (!o || !o->presented || !out_xrgb ||
        x < 0 || y < 0 || (uint32_t)x >= o->pw || (uint32_t)y >= o->ph) {
        return ULG_VIEW_ESTATE;
    }
    *out_xrgb = o->presented[(size_t)y * o->pw + (size_t)x] & 0x00FFFFFFu;
    return ULG_VIEW_OK;
}

static void off_pump(ulg_view_window_t* w) { (void)w; }

const ulg_view_window_ops_t ulg_view_plat_window_offscreen_ops = {
    ULG_VIEW_BACKEND_OFFSCREEN,
    off_available,
    off_create,
    off_destroy,
    off_set_size,
    off_set_position,
    off_set_title,
    off_present,
    off_read_presented,
    off_pump
};

/* ── Shared Window Management ──────────────────────────────────────────── */
static const ulg_view_window_ops_t* resolve_backend_ops(int backend) {
    if (backend == ULG_VIEW_BACKEND_OFFSCREEN) {
        return &ulg_view_plat_window_offscreen_ops;
    }
#if defined(__APPLE__)
    if (backend == ULG_VIEW_BACKEND_COCOA) {
        return &ulg_view_plat_window_cocoa_ops;
    }
    if (backend == ULG_VIEW_BACKEND_AUTO) {
        if (ulg_view_plat_window_cocoa_ops.available &&
            ulg_view_plat_window_cocoa_ops.available()) {
            return &ulg_view_plat_window_cocoa_ops;
        }
        return &ulg_view_plat_window_offscreen_ops;
    }
#else
    if (backend == ULG_VIEW_BACKEND_AUTO) {
        return &ulg_view_plat_window_offscreen_ops;
    }
#endif
    return NULL;
}

int ulg_view_window_resize_surface(ulg_view_window_t* w, int width, int height) {
    if (!w || width <= 0 || height <= 0 ||
        width > ULG_VIEW_WINDOW_MAX_DIM || height > ULG_VIEW_WINDOW_MAX_DIM) {
        return ULG_VIEW_EINVAL;
    }
    size_t pitch = (size_t)width * 4u;
    size_t bytes = pitch * (size_t)height;
    uint8_t* next = (uint8_t*)calloc(1u, bytes);
    if (!next) return ULG_VIEW_ENOMEM;
    if (w->surface.pixels) {
        uint32_t copy_w = w->surface.width < (uint32_t)width ? w->surface.width : (uint32_t)width;
        uint32_t copy_h = w->surface.height < (uint32_t)height ? w->surface.height : (uint32_t)height;
        for (uint32_t r = 0u; r < copy_h; ++r) {
            memcpy(next + (size_t)r * pitch,
                   w->surface.pixels + (size_t)r * w->surface.pitch,
                   (size_t)copy_w * 4u);
        }
        free(w->surface.pixels);
    }
    w->surface.width = (uint32_t)width;
    w->surface.height = (uint32_t)height;
    w->surface.pitch = (uint32_t)pitch;
    w->surface.format = ULG_VIEW_PIXEL_FORMAT_XRGB8888;
    w->surface.pixels = next;
    w->width = width;
    w->height = height;
    return ULG_VIEW_OK;
}

void ulg_view_window_emit_event(ulg_view_window_t* w, const ulg_view_event_t* ev) {
    if (!w || !ev) return;
    if (w->ev_mutex_init) pthread_mutex_lock(&w->ev_mutex);
    if (w->ev_count >= ULG_VIEW_EVENT_QUEUE_CAP) {
        w->ev_dropped += 1u;
        if (w->ev_mutex_init) pthread_mutex_unlock(&w->ev_mutex);
        return;
    }
    uint32_t slot = (w->ev_head + w->ev_count) % ULG_VIEW_EVENT_QUEUE_CAP;
    w->events[slot] = *ev;
    if (w->events[slot].window_id == 0u) {
        w->events[slot].window_id = w->id;
    }
    w->ev_count += 1u;
    if (w->ev_mutex_init) pthread_mutex_unlock(&w->ev_mutex);
}

bool ulg_view_window_poll_event(ulg_view_window_t* w, ulg_view_event_t* out_ev) {
    if (!w || !out_ev) return false;
    if (w->ops && w->ops->pump) w->ops->pump(w);
    if (w->ev_mutex_init) pthread_mutex_lock(&w->ev_mutex);
    if (w->ev_count == 0u) {
        if (w->ev_mutex_init) pthread_mutex_unlock(&w->ev_mutex);
        return false;
    }
    *out_ev = w->events[w->ev_head];
    w->ev_head = (w->ev_head + 1u) % ULG_VIEW_EVENT_QUEUE_CAP;
    w->ev_count -= 1u;
    if (w->ev_mutex_init) pthread_mutex_unlock(&w->ev_mutex);
    return true;
}

int ulg_view_window_create_ex(int backend, const char* title, int width, int height,
                              uint32_t flags, ulg_view_window_t** out) {
    if (!out || width <= 0 || height <= 0 ||
        width > ULG_VIEW_WINDOW_MAX_DIM || height > ULG_VIEW_WINDOW_MAX_DIM) {
        return ULG_VIEW_EINVAL;
    }
    *out = NULL;
    const ulg_view_window_ops_t* ops = resolve_backend_ops(backend);
    if (!ops || !ops->available || !ops->available()) {
        return ULG_VIEW_EUNAVAILABLE;
    }

    ulg_view_window_t* w = (ulg_view_window_t*)calloc(1u, sizeof(*w));
    if (!w) return ULG_VIEW_ENOMEM;
    w->magic = ULG_VIEW_WINDOW_MAGIC;
    w->ops = ops;
    w->id = atomic_fetch_add_explicit(&g_next_window_id, 1u, memory_order_relaxed);
    w->flags = flags;
    if (pthread_mutex_init(&w->ev_mutex, NULL) != 0) {
        free(w);
        return ULG_VIEW_ESTATE;
    }
    w->ev_mutex_init = 1;

    int st = ulg_view_window_resize_surface(w, width, height);
    if (st != ULG_VIEW_OK) {
        pthread_mutex_destroy(&w->ev_mutex);
        free(w);
        return st;
    }
    st = ops->create(w, title ? title : "ULG View");
    if (st != ULG_VIEW_OK) {
        free(w->surface.pixels);
        pthread_mutex_destroy(&w->ev_mutex);
        free(w);
        return st;
    }
    *out = w;
    return ULG_VIEW_OK;
}

void ulg_view_window_destroy(ulg_view_window_t* w) {
    if (!w) return;
    if (w->ops && w->ops->destroy) w->ops->destroy(w);
    if (w->ev_mutex_init) {
        pthread_mutex_destroy(&w->ev_mutex);
        w->ev_mutex_init = 0;
    }
    free(w->surface.pixels);
    w->surface.pixels = NULL;
    w->magic = 0u;
    free(w);
}

int ulg_view_window_set_size(ulg_view_window_t* w, int width, int height) {
    if (!w || !w->ops || !w->ops->set_size) return ULG_VIEW_EINVAL;
    return w->ops->set_size(w, width, height);
}

int ulg_view_window_set_position(ulg_view_window_t* w, int x, int y) {
    if (!w || !w->ops || !w->ops->set_position) return ULG_VIEW_EINVAL;
    return w->ops->set_position(w, x, y);
}

int ulg_view_window_set_title(ulg_view_window_t* w, const char* title) {
    if (!w || !w->ops || !w->ops->set_title) return ULG_VIEW_EINVAL;
    return w->ops->set_title(w, title);
}

int ulg_view_window_present(ulg_view_window_t* w) {
    if (!w || !w->ops || !w->ops->present) return ULG_VIEW_EINVAL;
    int st = w->ops->present(w);
    if (st == ULG_VIEW_OK) w->presents += 1u;
    return st;
}

int ulg_view_window_read_presented(ulg_view_window_t* w, int x, int y, uint32_t* out_xrgb) {
    if (!w || !w->ops || !w->ops->read_presented || !out_xrgb) return ULG_VIEW_EINVAL;
    return w->ops->read_presented(w, x, y, out_xrgb);
}

int ulg_view_window_backend(const ulg_view_window_t* w) {
    return (w && w->ops) ? w->ops->backend : 0;
}

/* ── Multi-Pass Framebuffer Lifecycle ──────────────────────────────────── */
int ulg_view_multipass_init(ulg_view_multipass_t* mp, uint32_t width, uint32_t height) {
    if (!mp || width == 0u || height == 0u ||
        width > ULG_VIEW_WINDOW_MAX_DIM || height > ULG_VIEW_WINDOW_MAX_DIM) {
        return ULG_VIEW_EINVAL;
    }
    memset(mp, 0, sizeof(*mp));
    size_t n = (size_t)width * (size_t)height;
    mp->width = width;
    mp->height = height;
    mp->beauty_xrgb = (uint32_t*)calloc(n, sizeof(uint32_t));
    mp->beauty_rgb_f32 = (float*)calloc(n * 3u, sizeof(float));
    mp->depth_f32 = (float*)calloc(n, sizeof(float));
    mp->normal_f32 = (float*)calloc(n * 3u, sizeof(float));
    mp->optical_flow_f32 = (float*)calloc(n * 2u, sizeof(float));
    mp->volumetric_density_f32 = (float*)calloc(n, sizeof(float));
    mp->acoustic_impulse_f32 = (float*)calloc(n, sizeof(float));
    if (!mp->beauty_xrgb || !mp->beauty_rgb_f32 || !mp->depth_f32 ||
        !mp->normal_f32 || !mp->optical_flow_f32 ||
        !mp->volumetric_density_f32 || !mp->acoustic_impulse_f32) {
        ulg_view_multipass_free(mp);
        return ULG_VIEW_ENOMEM;
    }
    return ULG_VIEW_OK;
}

void ulg_view_multipass_free(ulg_view_multipass_t* mp) {
    if (!mp) return;
    free(mp->beauty_xrgb);
    free(mp->beauty_rgb_f32);
    free(mp->depth_f32);
    free(mp->normal_f32);
    free(mp->optical_flow_f32);
    free(mp->volumetric_density_f32);
    free(mp->acoustic_impulse_f32);
    memset(mp, 0, sizeof(*mp));
}

/* ── Math & Shading Helpers ────────────────────────────────────────────── */
static float clampf_val(float v, float lo, float hi) {
    if (!isfinite(v)) return lo;
    return v < lo ? lo : (v > hi ? hi : v);
}

static void vec3_sub(const float a[3], const float b[3], float out[3]) {
    out[0] = a[0] - b[0];
    out[1] = a[1] - b[1];
    out[2] = a[2] - b[2];
}

static void vec3_cross(const float a[3], const float b[3], float out[3]) {
    out[0] = a[1] * b[2] - a[2] * b[1];
    out[1] = a[2] * b[0] - a[0] * b[2];
    out[2] = a[0] * b[1] - a[1] * b[0];
}

static float vec3_dot(const float a[3], const float b[3]) {
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

static void vec3_norm(float v[3]) {
    float len = sqrtf(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]);
    if (len > 1e-12f) {
        float inv = 1.0f / len;
        v[0] *= inv;
        v[1] *= inv;
        v[2] *= inv;
    } else {
        v[0] = 0.0f;
        v[1] = 0.0f;
        v[2] = 1.0f;
    }
}

static void blackbody_rgb(float temp_k, float out_rgb[3]) {
    if (!isfinite(temp_k) || temp_k < 700.0f) {
        out_rgb[0] = 0.0f;
        out_rgb[1] = 0.0f;
        out_rgb[2] = 0.0f;
        return;
    }
    float t = clampf_val(temp_k, 700.0f, 25000.0f);
    float intensity = clampf_val(powf((t - 650.0f) / 1400.0f, 2.2f), 0.0f, 6.0f);
    float tn = t * 0.01f;
    float r, g, b;
    if (tn <= 66.0f) {
        r = 1.0f;
        g = clampf_val((99.4708025861f * logf(fmaxf(1.0f, tn)) - 161.1195681661f) / 255.0f, 0.0f, 1.0f);
        b = (tn <= 19.0f)
            ? 0.0f
            : clampf_val((138.5177312231f * logf(fmaxf(1.0f, tn - 10.0f)) - 305.0447927307f) / 255.0f, 0.0f, 1.0f);
    } else {
        r = clampf_val((329.698727446f * powf(tn - 60.0f, -0.1332047592f)) / 255.0f, 0.0f, 1.0f);
        g = clampf_val((288.1221695283f * powf(tn - 60.0f, -0.0755148492f)) / 255.0f, 0.0f, 1.0f);
        b = 1.0f;
    }
    out_rgb[0] = r * intensity;
    out_rgb[1] = g * intensity;
    out_rgb[2] = b * intensity;
}

static uint32_t linear_to_srgb_byte(float v) {
    if (!isfinite(v)) return 0u;
    float x = fmaxf(0.0f, v);
    float aces = clampf_val((x * (2.51f * x + 0.03f)) / (x * (2.43f * x + 0.59f) + 0.14f), 0.0f, 1.0f);
    float s = (aces <= 0.0031308f) ? (12.92f * aces) : (1.055f * powf(aces, 1.0f / 2.4f) - 0.055f);
    float clamped = clampf_val(s, 0.0f, 1.0f) * 255.0f;
    if (!isfinite(clamped)) return 0u;
    long byte_v = lrintf(clamped);
    if (byte_v < 0L) byte_v = 0L;
    if (byte_v > 255L) byte_v = 255L;
    return (uint32_t)byte_v;
}

typedef struct cam_basis {
    float eye[3];
    float right[3];
    float up[3];
    float forward[3];
    float aspect;
    float tan_half_fov;
    float near_clip;
    float far_clip;
} cam_basis_t;

static int project_point(const cam_basis_t* cam, const float p[3],
                         uint32_t w, uint32_t h, float* out_u, float* out_v, float* out_z) {
    float d[3];
    vec3_sub(p, cam->eye, d);
    float z = vec3_dot(d, cam->forward);
    if (z <= cam->near_clip) return 0;
    float x = vec3_dot(d, cam->right);
    float y = vec3_dot(d, cam->up);
    float ndc_x = x / (z * cam->tan_half_fov * cam->aspect);
    float ndc_y = y / (z * cam->tan_half_fov);
    *out_u = (ndc_x * 0.5f + 0.5f) * (float)w;
    *out_v = (0.5f - ndc_y * 0.5f) * (float)h;
    *out_z = z;
    return 1;
}

/* ── Analytical 6-Pass 3D Renderer ─────────────────────────────────────── */
int ulg_view_render_frame(const ulg_view_frame_desc_t* desc, ulg_view_multipass_t* mp) {
    if (!desc || !mp ||
        !mp->beauty_xrgb || !mp->beauty_rgb_f32 || !mp->depth_f32 ||
        !mp->normal_f32 || !mp->optical_flow_f32 ||
        !mp->volumetric_density_f32 || !mp->acoustic_impulse_f32 ||
        mp->width == 0u || mp->height == 0u ||
        mp->width > ULG_VIEW_WINDOW_MAX_DIM || mp->height > ULG_VIEW_WINDOW_MAX_DIM) {
        return ULG_VIEW_EINVAL;
    }
    if (desc->particle_count > 0u && (!desc->positions || !desc->velocities)) {
        return ULG_VIEW_EINVAL;
    }
    if (desc->optical_count > 0u && !desc->optical_table) {
        return ULG_VIEW_EINVAL;
    }

    /* Validate camera, background, scalar parameters, optical table, and all particle arrays upfront */
    for (int k = 0; k < 3; ++k) {
        if (!isfinite(desc->camera.eye[k]) ||
            !isfinite(desc->camera.target[k]) ||
            !isfinite(desc->camera.up[k]) ||
            !isfinite(desc->bg_rgb[k])) {
            return ULG_VIEW_EINVAL;
        }
    }
    if (!isfinite(desc->camera.fov_y_deg) || !isfinite(desc->camera.near_clip) ||
        !isfinite(desc->camera.far_clip) ||
        !isfinite(desc->dt_s) || !isfinite(desc->ambient_pressure_pa) ||
        !isfinite(desc->sound_speed_m_s)) {
        return ULG_VIEW_EINVAL;
    }
    for (size_t oi = 0u; oi < desc->optical_count; ++oi) {
        const ulg_view_optical_desc_t* od = &desc->optical_table[oi];
        if (!isfinite(od->n) || !(od->n > 1e-4f) ||
            !isfinite(od->k) || od->k < 0.0f ||
            !isfinite(od->roughness) || !isfinite(od->metallic) ||
            !isfinite(od->albedo[0]) || !isfinite(od->albedo[1]) || !isfinite(od->albedo[2])) {
            return ULG_VIEW_EINVAL;
        }
    }
    for (size_t i = 0u; i < desc->particle_count; ++i) {
        if (!isfinite(desc->positions[i * 3u + 0u]) ||
            !isfinite(desc->positions[i * 3u + 1u]) ||
            !isfinite(desc->positions[i * 3u + 2u]) ||
            !isfinite(desc->velocities[i * 3u + 0u]) ||
            !isfinite(desc->velocities[i * 3u + 1u]) ||
            !isfinite(desc->velocities[i * 3u + 2u])) {
            return ULG_VIEW_EINVAL;
        }
        if (desc->radii && (!isfinite(desc->radii[i]) || !(desc->radii[i] > 0.0f))) {
            return ULG_VIEW_EINVAL;
        }
        if (desc->temperatures && (!isfinite(desc->temperatures[i]) || desc->temperatures[i] < 0.0f)) {
            return ULG_VIEW_EINVAL;
        }
        if (desc->pressures && !isfinite(desc->pressures[i])) {
            return ULG_VIEW_EINVAL;
        }
        if (desc->densities && (!isfinite(desc->densities[i]) || !(desc->densities[i] > 0.0f))) {
            return ULG_VIEW_EINVAL;
        }
    }

    const uint32_t w = mp->width;
    const uint32_t h = mp->height;
    const size_t n_pix = (size_t)w * (size_t)h;

    cam_basis_t cam;
    memcpy(cam.eye, desc->camera.eye, sizeof(cam.eye));
    vec3_sub(desc->camera.target, desc->camera.eye, cam.forward);
    vec3_norm(cam.forward);
    vec3_cross(cam.forward, desc->camera.up, cam.right);
    if (vec3_dot(cam.right, cam.right) < 1e-10f) {
        /* Guaranteed non-collinear orthogonal fallback even for axial +-Z cameras */
        float fallback_up[3] = {
            0.0f,
            (fabsf(cam.forward[2]) >= 0.9f) ? 1.0f : 0.0f,
            (fabsf(cam.forward[2]) >= 0.9f) ? 0.0f : 1.0f
        };
        vec3_cross(cam.forward, fallback_up, cam.right);
    }
    vec3_norm(cam.right);
    vec3_cross(cam.right, cam.forward, cam.up);
    vec3_norm(cam.up);
    cam.aspect = (float)w / (float)h;
    float fov_deg = (desc->camera.fov_y_deg > 1.0f && desc->camera.fov_y_deg < 179.0f)
        ? desc->camera.fov_y_deg : 45.0f;
    cam.tan_half_fov = tanf((fov_deg * (float)M_PI) / 360.0f);
    cam.near_clip = (desc->camera.near_clip > 0.0f) ? desc->camera.near_clip : 0.02f;
    cam.far_clip = (desc->camera.far_clip > cam.near_clip) ? desc->camera.far_clip : 200.0f;

    /* Clear all 6 pass buffers */
    memset(mp->normal_f32, 0, n_pix * 3u * sizeof(float));
    memset(mp->optical_flow_f32, 0, n_pix * 2u * sizeof(float));
    memset(mp->volumetric_density_f32, 0, n_pix * sizeof(float));
    memset(mp->acoustic_impulse_f32, 0, n_pix * sizeof(float));

    for (uint32_t py = 0u; py < h; ++py) {
        float grad = (h > 1u) ? ((float)py / (float)(h - 1u)) : 0.0f;
        float br = desc->bg_rgb[0] * (1.0f - 0.35f * grad);
        float bg = desc->bg_rgb[1] * (1.0f - 0.25f * grad);
        float bb = desc->bg_rgb[2] * (1.0f + 0.15f * grad);
        for (uint32_t px = 0u; px < w; ++px) {
            size_t idx = (size_t)py * w + px;
            mp->depth_f32[idx] = cam.far_clip;
            mp->beauty_rgb_f32[idx * 3u + 0u] = br;
            mp->beauty_rgb_f32[idx * 3u + 1u] = bg;
            mp->beauty_rgb_f32[idx * 3u + 2u] = bb;
        }
    }

    float key_light[3] = { 0.55f, 0.78f, 0.30f };
    float rim_light[3] = { -0.65f, 0.35f, -0.68f };
    vec3_norm(key_light);
    vec3_norm(rim_light);

    const ulg_view_optical_desc_t default_opt = {
        1.5f, 0.1f, { 0.55f, 0.65f, 0.78f }, 0.3f, 0.25f
    };

    const float dt_s = (desc->dt_s > 0.0f && isfinite(desc->dt_s)) ? desc->dt_s : (1.0f / 60.0f);
    const float p_amb = isfinite(desc->ambient_pressure_pa) ? desc->ambient_pressure_pa : 101325.0f;
    const float c_sound = (desc->sound_speed_m_s > 0.0f && isfinite(desc->sound_speed_m_s))
                        ? desc->sound_speed_m_s : 1480.0f;
    const float focal_y = (0.5f * (float)h) / cam.tan_half_fov;
    const float focal_x = (0.5f * (float)w) / (cam.tan_half_fov * cam.aspect);

    for (size_t i = 0u; i < desc->particle_count; ++i) {
        const float pos[3] = {
            desc->positions[i * 3u + 0u],
            desc->positions[i * 3u + 1u],
            desc->positions[i * 3u + 2u]
        };
        const float vel[3] = {
            desc->velocities[i * 3u + 0u],
            desc->velocities[i * 3u + 1u],
            desc->velocities[i * 3u + 2u]
        };
        if (!isfinite(pos[0]) || !isfinite(pos[1]) || !isfinite(pos[2]) ||
            !isfinite(vel[0]) || !isfinite(vel[1]) || !isfinite(vel[2])) {
            return ULG_VIEW_EINVAL;
        }

        float r = (desc->radii && desc->radii[i] > 1e-4f) ? desc->radii[i] : 0.06f;
        float temp_k = desc->temperatures ? desc->temperatures[i] : 300.0f;
        uint8_t phase = desc->phases ? desc->phases[i] : 0u;
        float pressure = desc->pressures ? desc->pressures[i] : p_amb;
        float density = (desc->densities && desc->densities[i] > 0.0f) ? desc->densities[i] : 1000.0f;

        const ulg_view_optical_desc_t* opt = &default_opt;
        if (desc->optical_table && desc->optical_count > 0u) {
            size_t mid = desc->material_ids ? (desc->material_ids[i] % desc->optical_count) : 0u;
            opt = &desc->optical_table[mid];
        }

        float u0 = 0.0f, v0 = 0.0f, z0 = 0.0f;
        if (!project_point(&cam, pos, w, h, &u0, &v0, &z0)) continue;
        if (z0 - r >= cam.far_clip || z0 + r <= cam.near_clip) continue;

        float next_pos[3] = {
            pos[0] + vel[0] * dt_s,
            pos[1] + vel[1] * dt_s,
            pos[2] + vel[2] * dt_s
        };
        float u1 = u0, v1 = v0, z1 = z0;
        float flow_u = 0.0f, flow_v = 0.0f;
        if (project_point(&cam, next_pos, w, h, &u1, &v1, &z1)) {
            flow_u = u1 - u0;
            flow_v = v1 - v0;
        }

        float z_min = fmaxf(cam.near_clip, z0 - r);
        float raw_span_x = ceilf((r * focal_x) / z_min) + 2.0f;
        float raw_span_y = ceilf((r * focal_y) / z_min) + 2.0f;
        if (!isfinite(u0) || !isfinite(v0) || !isfinite(raw_span_x) || !isfinite(raw_span_y)) {
            continue;
        }
        float fx0 = floorf(u0) - raw_span_x;
        float fx1 = ceilf(u0) + raw_span_x;
        float fy0 = floorf(v0) - raw_span_y;
        float fy1 = ceilf(v0) + raw_span_y;
        if (fx1 < 0.0f || fy1 < 0.0f || fx0 >= (float)w || fy0 >= (float)h) {
            continue;
        }
        int x0 = (fx0 < 0.0f) ? 0 : (int)fminf(fx0, (float)(w - 1u));
        int y0 = (fy0 < 0.0f) ? 0 : (int)fminf(fy0, (float)(h - 1u));
        int x1 = (fx1 >= (float)w) ? ((int)w - 1) : (int)fmaxf(fx1, 0.0f);
        int y1 = (fy1 >= (float)h) ? ((int)h - 1) : (int)fmaxf(fy1, 0.0f);

        /* Complex Fresnel reflectance F0 = ((n-1)^2 + k^2) / ((n+1)^2 + k^2)
         * Allows n < 1.0 metals (Cu, Au, Ag) without unphysical n >= 1.0 clamping. */
        float n_val = fmaxf(1e-4f, opt->n);
        float k_val = fmaxf(0.0f, opt->k);
        float f0 = ((n_val - 1.0f) * (n_val - 1.0f) + k_val * k_val)
                 / fmaxf(1e-6f, (n_val + 1.0f) * (n_val + 1.0f) + k_val * k_val);
        f0 = clampf_val(f0, 0.0f, 1.0f);
        float rough = clampf_val(opt->roughness, 0.02f, 1.0f);
        float metal = clampf_val(opt->metallic, 0.0f, 1.0f);
        float spec_exp = clampf_val(2.0f / fmaxf(rough * rough, 0.015f), 6.0f, 128.0f);

        float emit[3];
        blackbody_rgb(temp_k, emit);

        float speed = sqrtf(vel[0] * vel[0] + vel[1] * vel[1] + vel[2] * vel[2]);
        float acoustic_strength = fabsf(pressure - p_amb) + density * c_sound * speed;
        float phase_scale = (phase == 2u) ? 0.45f : ((phase == 3u) ? 1.35f : 1.0f);

        float oc[3];
        vec3_sub(cam.eye, pos, oc);
        float c_coeff = vec3_dot(oc, oc) - r * r;

        for (int sy = y0; sy <= y1; ++sy) {
            float ndc_y = 1.0f - (2.0f * ((float)sy + 0.5f)) / (float)h;
            float ray_cy = ndc_y * cam.tan_half_fov;
            for (int sx = x0; sx <= x1; ++sx) {
                float ndc_x = (2.0f * ((float)sx + 0.5f)) / (float)w - 1.0f;
                float ray_cx = ndc_x * cam.tan_half_fov * cam.aspect;

                float rd[3] = {
                    cam.forward[0] + ray_cx * cam.right[0] + ray_cy * cam.up[0],
                    cam.forward[1] + ray_cx * cam.right[1] + ray_cy * cam.up[1],
                    cam.forward[2] + ray_cx * cam.right[2] + ray_cy * cam.up[2]
                };
                vec3_norm(rd);

                float b = vec3_dot(oc, rd);
                float disc = b * b - c_coeff;
                if (disc <= 0.0f) continue;

                float sdisc = sqrtf(disc);
                float t_near = -b - sdisc;
                float t_far = -b + sdisc;
                if (t_far <= cam.near_clip) continue;

                float t_hit = (t_near > cam.near_clip) ? t_near : t_far;
                float chord = fmaxf(0.0f, t_far - fmaxf(t_near, cam.near_clip));
                size_t pix = (size_t)sy * w + (size_t)sx;

                mp->volumetric_density_f32[pix] += chord * density * phase_scale;
                mp->acoustic_impulse_f32[pix] += (chord / (2.0f * r)) * acoustic_strength * phase_scale;

                float hit[3] = {
                    cam.eye[0] + t_hit * rd[0],
                    cam.eye[1] + t_hit * rd[1],
                    cam.eye[2] + t_hit * rd[2]
                };
                float hit_rel[3];
                vec3_sub(hit, cam.eye, hit_rel);
                float z_lin = vec3_dot(hit_rel, cam.forward);

                if (z_lin < mp->depth_f32[pix] && z_lin >= cam.near_clip && z_lin < cam.far_clip) {
                    mp->depth_f32[pix] = z_lin;

                    float nrm[3];
                    vec3_sub(hit, pos, nrm);
                    vec3_norm(nrm);
                    mp->normal_f32[pix * 3u + 0u] = nrm[0];
                    mp->normal_f32[pix * 3u + 1u] = nrm[1];
                    mp->normal_f32[pix * 3u + 2u] = nrm[2];

                    mp->optical_flow_f32[pix * 2u + 0u] = flow_u;
                    mp->optical_flow_f32[pix * 2u + 1u] = flow_v;

                    float vdir[3] = { -rd[0], -rd[1], -rd[2] };
                    float ndotv = clampf_val(vec3_dot(nrm, vdir), 0.0f, 1.0f);
                    float ndotl = fmaxf(0.0f, vec3_dot(nrm, key_light));
                    float ndotrim = fmaxf(0.0f, vec3_dot(nrm, rim_light));

                    float half_v[3] = {
                        key_light[0] + vdir[0],
                        key_light[1] + vdir[1],
                        key_light[2] + vdir[2]
                    };
                    vec3_norm(half_v);
                    float ndoth = fmaxf(0.0f, vec3_dot(nrm, half_v));
                    float spec_term = powf(ndoth, spec_exp) * (0.25f + 0.75f * (1.0f - rough));
                    float fres = f0 + (1.0f - f0) * powf(1.0f - ndotv, 5.0f);

                    for (int ch = 0; ch < 3; ++ch) {
                        float diff = opt->albedo[ch] * (1.0f - 0.75f * metal) * (0.16f + 0.92f * ndotl);
                        float spec = fres * (0.85f * spec_term + 0.28f * ndotrim);
                        mp->beauty_rgb_f32[pix * 3u + (size_t)ch] = diff + spec + emit[ch];
                    }
                }
            }
        }
    }

    uint32_t hits = 0u;
    for (size_t p = 0u; p < n_pix; ++p) {
        if (mp->depth_f32[p] < cam.far_clip) hits += 1u;
        uint32_t r8 = linear_to_srgb_byte(mp->beauty_rgb_f32[p * 3u + 0u]);
        uint32_t g8 = linear_to_srgb_byte(mp->beauty_rgb_f32[p * 3u + 1u]);
        uint32_t b8 = linear_to_srgb_byte(mp->beauty_rgb_f32[p * 3u + 2u]);
        mp->beauty_xrgb[p] = (r8 << 16u) | (g8 << 8u) | b8;
    }
    mp->hit_pixels = hits;
    return ULG_VIEW_OK;
}

int ulg_view_window_render_and_present(ulg_view_window_t* w,
                                       const ulg_view_frame_desc_t* desc,
                                       ulg_view_multipass_t* mp) {
    if (!w || !desc || !mp) return ULG_VIEW_EINVAL;
    if (w->surface.width != mp->width || w->surface.height != mp->height) {
        int st = ulg_view_window_set_size(w, (int)mp->width, (int)mp->height);
        if (st != ULG_VIEW_OK) return st;
    }
    int st = ulg_view_render_frame(desc, mp);
    if (st != ULG_VIEW_OK) return st;

    for (uint32_t r = 0u; r < mp->height; ++r) {
        memcpy(w->surface.pixels + (size_t)r * w->surface.pitch,
               mp->beauty_xrgb + (size_t)r * mp->width,
               (size_t)mp->width * sizeof(uint32_t));
    }
    return ulg_view_window_present(w);
}

/* ── PPM / PFM / Raw Float32 Exporters ─────────────────────────────────── */
int ulg_view_write_ppm(const char* path, const ulg_view_multipass_t* mp) {
    if (!path || !mp || !mp->beauty_xrgb || mp->width == 0u || mp->height == 0u) return ULG_VIEW_EINVAL;
    FILE* f = fopen(path, "wb");
    if (!f) return ULG_VIEW_EDEVICE;
    if (fprintf(f, "P6\n%u %u\n255\n", mp->width, mp->height) < 0) {
        (void)fclose(f);
        return ULG_VIEW_EDEVICE;
    }
    size_t n = (size_t)mp->width * (size_t)mp->height;
    for (size_t i = 0u; i < n; ++i) {
        uint32_t px = mp->beauty_xrgb[i];
        uint8_t rgb[3] = {
            (uint8_t)((px >> 16u) & 0xFFu),
            (uint8_t)((px >> 8u) & 0xFFu),
            (uint8_t)(px & 0xFFu)
        };
        if (fwrite(rgb, 1u, 3u, f) != 3u) {
            (void)fclose(f);
            return ULG_VIEW_EDEVICE;
        }
    }
    if (fclose(f) != 0) return ULG_VIEW_EDEVICE;
    return ULG_VIEW_OK;
}

int ulg_view_write_pfm(const char* path, const float* data,
                       uint32_t width, uint32_t height, int channels) {
    if (!path || !data || width == 0u || height == 0u || (channels != 1 && channels != 3)) {
        return ULG_VIEW_EINVAL;
    }
    FILE* f = fopen(path, "wb");
    if (!f) return ULG_VIEW_EDEVICE;
    /* PFM stores scanlines bottom-to-top with negative scale for little-endian IEEE 754 */
    if (fprintf(f, "%s\n%u %u\n-1.0\n", (channels == 3) ? "PF" : "Pf", width, height) < 0) {
        (void)fclose(f);
        return ULG_VIEW_EDEVICE;
    }
    size_t row_floats = (size_t)width * (size_t)channels;
    for (uint32_t y = 0u; y < height; ++y) {
        uint32_t src_y = height - 1u - y;
        const float* row = data + (size_t)src_y * row_floats;
        if (fwrite(row, sizeof(float), row_floats, f) != row_floats) {
            (void)fclose(f);
            return ULG_VIEW_EDEVICE;
        }
    }
    if (fclose(f) != 0) return ULG_VIEW_EDEVICE;
    return ULG_VIEW_OK;
}

int ulg_view_write_raw_f32(const char* path, const float* data, size_t float_count) {
    if (!path || !data || float_count == 0u) return ULG_VIEW_EINVAL;
    FILE* f = fopen(path, "wb");
    if (!f) return ULG_VIEW_EDEVICE;
    size_t written = fwrite(data, sizeof(float), float_count, f);
    int close_rc = fclose(f);
    return (written == float_count && close_rc == 0) ? ULG_VIEW_OK : ULG_VIEW_EDEVICE;
}

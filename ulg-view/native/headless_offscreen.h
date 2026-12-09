/**
 * @file headless_offscreen.h
 * @brief Native C11 Headless Offscreen Multi-Pass Renderer & Window C ABI
 *        conforming to Eshkol `platform.window` (`window_null.c`, ADR-0053).
 *
 * Shared C ABI (`ulg_view_window_t`) implemented identically by:
 *   - `headless_offscreen.c` (offscreen display backend + 6-pass 3D renderer)
 *   - `native_cocoa_window.m` (macOS Cocoa `NSWindow` + `CAMetalLayer` Metal backend)
 *
 * Strictly read-only physics boundary: every particle & optical pointer in
 * `ulg_view_frame_desc_t` is `const`-qualified; the renderer holds zero
 * mutation authority over physics state.
 */

#ifndef ULG_VIEW_NATIVE_HEADLESS_OFFSCREEN_H
#define ULG_VIEW_NATIVE_HEADLESS_OFFSCREEN_H

#include <pthread.h>
#include <stdbool.h>
#include <stddef.h>
#include <stdint.h>

#ifdef __cplusplus
extern "C" {
#endif

/* ── Eshkol platform.window ABI-compatible constants (ADR-0053) ────────── */
#define ULG_VIEW_PIXEL_FORMAT_XRGB8888 1u
#define ULG_VIEW_WINDOW_MAX_DIM        16384
#define ULG_VIEW_EVENT_QUEUE_CAP       256u

#define ULG_VIEW_WINDOW_RESIZABLE      0x01u
#define ULG_VIEW_WINDOW_BORDERLESS     0x02u
#define ULG_VIEW_WINDOW_FULLSCREEN     0x04u
#define ULG_VIEW_WINDOW_HIDDEN         0x08u

typedef enum ulg_view_status {
    ULG_VIEW_OK           =  0,
    ULG_VIEW_EINVAL       = -1,
    ULG_VIEW_ENOMEM       = -2,
    ULG_VIEW_EUNAVAILABLE = -3,
    ULG_VIEW_EDEVICE      = -4,
    ULG_VIEW_ESTATE       = -5,
    ULG_VIEW_EFULL        = -8
} ulg_view_status_t;

typedef enum ulg_view_backend {
    ULG_VIEW_BACKEND_AUTO      = 0,
    ULG_VIEW_BACKEND_OFFSCREEN = 1, /* matches ESHKOL_BACKEND_OFFSCREEN */
    ULG_VIEW_BACKEND_X11       = 2, /* matches ESHKOL_BACKEND_X11 */
    ULG_VIEW_BACKEND_COCOA     = 3  /* matches ESHKOL_BACKEND_COCOA */
} ulg_view_backend_t;

typedef enum ulg_view_event_type {
    ULG_VIEW_EVENT_NONE          = -1,
    ULG_VIEW_EVENT_WINDOW_RESIZE = 14, /* matches ESHKOL_EVENT_WINDOW_RESIZE */
    ULG_VIEW_EVENT_WINDOW_MOVE   = 15, /* matches ESHKOL_EVENT_WINDOW_MOVE */
    ULG_VIEW_EVENT_WINDOW_CLOSE  = 16, /* matches ESHKOL_EVENT_WINDOW_CLOSE */
    ULG_VIEW_EVENT_WINDOW_FOCUS  = 17,
    ULG_VIEW_EVENT_WINDOW_BLUR   = 18,
    ULG_VIEW_EVENT_WINDOW_SHOW   = 19  /* matches ESHKOL_EVENT_WINDOW_SHOW */
} ulg_view_event_type_t;

typedef struct ulg_view_event {
    int32_t  type;
    uint32_t window_id;
    int32_t  x;
    int32_t  y;
    int32_t  width;
    int32_t  height;
} ulg_view_event_t;

/** ABI-identical surface layout to `eshkol_surface_t` (`inc/eshkol/platform/window.h`). */
typedef struct ulg_view_surface {
    uint32_t width;
    uint32_t height;
    uint32_t pitch;   /**< bytes per row = width * 4 */
    uint32_t format;  /**< ULG_VIEW_PIXEL_FORMAT_XRGB8888 */
    uint8_t* pixels;  /**< native-endian uint32_t 0x00RRGGBB pixels */
} ulg_view_surface_t;

typedef struct ulg_view_window ulg_view_window_t;

/** ABI-aligned backend ops vtable matching `eshkol_window_backend_ops_t`. */
typedef struct ulg_view_window_ops {
    int  backend;
    int  (*available)(void);
    int  (*create)(ulg_view_window_t* w, const char* title);
    void (*destroy)(ulg_view_window_t* w);
    int  (*set_size)(ulg_view_window_t* w, int width, int height);
    int  (*set_position)(ulg_view_window_t* w, int x, int y);
    int  (*set_title)(ulg_view_window_t* w, const char* title);
    int  (*present)(ulg_view_window_t* w);
    int  (*read_presented)(ulg_view_window_t* w, int x, int y, uint32_t* out_xrgb);
    void (*pump)(ulg_view_window_t* w);
} ulg_view_window_ops_t;

struct ulg_view_window {
    uint32_t magic;
    const ulg_view_window_ops_t* ops;
    void* impl;
    uint32_t id;
    uint32_t flags;
    int x, y, width, height;
    int should_close;
    ulg_view_surface_t surface;
    uint64_t presents;
    ulg_view_event_t events[ULG_VIEW_EVENT_QUEUE_CAP];
    uint32_t ev_head;
    uint32_t ev_count;
    uint64_t ev_dropped;
    pthread_mutex_t ev_mutex;
    int ev_mutex_init;
};

extern const ulg_view_window_ops_t ulg_view_plat_window_offscreen_ops;
#if defined(__APPLE__)
extern const ulg_view_window_ops_t ulg_view_plat_window_cocoa_ops;
#endif

/* ── Window Lifecycle & Surface API ────────────────────────────────────── */
int  ulg_view_window_create_ex(int backend, const char* title, int width, int height,
                               uint32_t flags, ulg_view_window_t** out);
void ulg_view_window_destroy(ulg_view_window_t* w);
int  ulg_view_window_resize_surface(ulg_view_window_t* w, int width, int height);
int  ulg_view_window_set_size(ulg_view_window_t* w, int width, int height);
int  ulg_view_window_set_position(ulg_view_window_t* w, int x, int y);
int  ulg_view_window_set_title(ulg_view_window_t* w, const char* title);
int  ulg_view_window_present(ulg_view_window_t* w);
int  ulg_view_window_read_presented(ulg_view_window_t* w, int x, int y, uint32_t* out_xrgb);
void ulg_view_window_emit_event(ulg_view_window_t* w, const ulg_view_event_t* ev);
bool ulg_view_window_poll_event(ulg_view_window_t* w, ulg_view_event_t* out_ev);
int  ulg_view_window_backend(const ulg_view_window_t* w);
int  ulg_view_cocoa_metal_available(void);

/* ── Read-Only View Frame Descriptor & Optical Material Contract ───────── */
typedef struct ulg_view_optical_desc {
    float n;          /**< Real refractive index (> 0) */
    float k;          /**< Extinction coefficient (>= 0) */
    float albedo[3];  /**< Linear RGB diffuse albedo */
    float roughness;  /**< Surface roughness [0.02, 1.0] */
    float metallic;   /**< Metallic weight [0.0, 1.0] */
} ulg_view_optical_desc_t;

typedef struct ulg_view_camera {
    float eye[3];
    float target[3];
    float up[3];
    float fov_y_deg;
    float near_clip;
    float far_clip;
} ulg_view_camera_t;

/** Strictly read-only snapshot input for multi-pass offscreen rendering. */
typedef struct ulg_view_frame_desc {
    size_t                         particle_count;
    const float*                   positions;        /**< [3 * N] meters */
    const float*                   velocities;       /**< [3 * N] m/s */
    const float*                   temperatures;     /**< [N] Kelvin */
    const uint8_t*                 phases;           /**< [N] phase code */
    const float*                   radii;            /**< [N] meters */
    const float*                   pressures;        /**< [N] Pa (optional) */
    const float*                   densities;        /**< [N] kg/m^3 (optional) */
    const uint16_t*                material_ids;     /**< [N] optical table index (optional) */
    const ulg_view_optical_desc_t* optical_table;
    size_t                         optical_count;
    ulg_view_camera_t              camera;
    float                          dt_s;
    float                          ambient_pressure_pa;
    float                          sound_speed_m_s;
    float                          bg_rgb[3];
} ulg_view_frame_desc_t;

/* ── 6-Pass Offscreen Framebuffer Bundle ───────────────────────────────── */
typedef struct ulg_view_multipass {
    uint32_t  width;
    uint32_t  height;
    uint32_t  hit_pixels;
    uint32_t* beauty_xrgb;            /**< [W * H] 0x00RRGGBB */
    float*    beauty_rgb_f32;         /**< [3 * W * H] linear HDR RGB */
    float*    depth_f32;              /**< [W * H] linear camera-space depth (m) */
    float*    normal_f32;             /**< [3 * W * H] unit normals */
    float*    optical_flow_f32;       /**< [2 * W * H] pixel motion [du, dv] */
    float*    volumetric_density_f32; /**< [W * H] chord-integrated column density */
    float*    acoustic_impulse_f32;   /**< [W * H] projected acoustic pressure impulse */
} ulg_view_multipass_t;

int  ulg_view_multipass_init(ulg_view_multipass_t* mp, uint32_t width, uint32_t height);
void ulg_view_multipass_free(ulg_view_multipass_t* mp);

/**
 * Render all 6 passes from read-only `desc` into `mp` using analytical 3D
 * ray-sphere intersection, complex `n + ik` Fresnel PBR + blackbody shading,
 * exact linear depth ordering, unit-length surface normals, screen-space
 * optical flow, volumetric density accumulation, and acoustic impulse.
 */
int ulg_view_render_frame(const ulg_view_frame_desc_t* desc, ulg_view_multipass_t* mp);

/**
 * Render `desc` into `mp`, copy `beauty_xrgb` into `w->surface.pixels`,
 * and call `ulg_view_window_present(w)`.
 */
int ulg_view_window_render_and_present(ulg_view_window_t* w,
                                       const ulg_view_frame_desc_t* desc,
                                       ulg_view_multipass_t* mp);

/* ── Headless File Exporters (PPM / PFM / raw float32) ─────────────────── */
int ulg_view_write_ppm(const char* path, const ulg_view_multipass_t* mp);
int ulg_view_write_pfm(const char* path, const float* data,
                       uint32_t width, uint32_t height, int channels);
int ulg_view_write_raw_f32(const char* path, const float* data, size_t float_count);

#ifdef __cplusplus
}
#endif

#endif /* ULG_VIEW_NATIVE_HEADLESS_OFFSCREEN_H */

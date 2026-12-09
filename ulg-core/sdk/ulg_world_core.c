/**
 * @file ulg_world_core.c
 * @brief Unified native C11 implementation of `libulg_core`.
 *
 * Links live against:
 *   - MoonLab v1.4.0 (`libquantumsim`) + libirrep v1.4.0 via `ulg_quantum_materials_bridge.c`
 *   - TensorCore 0.2.0 (`libtensorcore`: `tc_init`, `tc_buffer_from_ptr`, `tc_buffer_sha256`)
 *   - SbNN neural operator (`fft.c`, `neural_operator.c`: `fno_layer_create/apply/free`)
 */

#define _DARWIN_C_SOURCE 1

#include "ulg_world_abi.h"
#include "ulg_world_gpu_backend.h"
#include "ulg_world_protobuf.h"
#include "../bridges/ulg_quantum_materials_bridge.h"
#include "neural_operator/neural_operator.h"
#include "tensorcore/determinism.h"
#include "tensorcore/device.h"
#include "tensorcore/status.h"

#include <complex.h>
#include <fcntl.h>
#include <math.h>
#include <pthread.h>
#include <stdatomic.h>
#include <stdbool.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>
#include <unistd.h>

/* ---- Internal Constants & Structures ---- */

#define ULG_CKPT_MAGIC_LEN 8u
#define ULG_MIN_GRID_DIM   6u
#define ULG_MAX_GRID_DIM   512u
#define ULG_MAX_GRID_NODES 16777216u /* 256^3 */
#define ULG_MAX_PARTICLES  16777216u

static const uint8_t ULG_CKPT_MAGIC[ULG_CKPT_MAGIC_LEN] = {
    'U', 'L', 'G', 'W', 'C', 'K', 'P', '2'
};

static _Atomic uint64_t g_ckpt_tmp_seq = 0u;

typedef struct ulg_mat_f64_t {
    double rho0;
    double k_vol;
    double mu_shear;
    double yield_sigma;
    double t_melt;
    double t_boil;
    double cp;
    double k_th;
    double dh_fus;
    double dh_vap;
    double alpha_th;
} ulg_mat_f64_t;

typedef struct ulg_state_buf_t {
    _Atomic uint32_t refcount;
    uint32_t         capacity;
    uint32_t         count;
    double*          pos_x;
    double*          pos_y;
    double*          pos_z;
    double*          vel_x;
    double*          vel_y;
    double*          vel_z;
    double*          mass;
    double*          enthalpy;
    double*          temperature;
    double*          J;
    uint32_t*        material_id;
    double*          apic_c; /* 9 * capacity */
} ulg_state_buf_t;

typedef struct ulg_grid_scratch_t {
    size_t   num_nodes;
    double*  gm;
    double*  gp;       /* 3 * G */
    double*  gv0;      /* 3 * G */
    double*  gv1;      /* 3 * G */
    double*  gf;       /* 3 * G */
    double*  gTnum;
    double*  gT;
    double*  ggamnum;
    double*  ggam;
    double*  gcpnum;
    double*  gcp;
    double*  gdH;
    uint8_t* bc_clamped; /* 3 * G */
} ulg_grid_scratch_t;

struct ulg_world_t {
    ulg_world_config_t cfg;
    ulg_state_buf_t*   state;
    ulg_grid_scratch_t grid;

    UlgUnifiedMatRow   materials[ULG_MAX_MATERIALS];
    ulg_mat_f64_t      mat_f64[ULG_MAX_MATERIALS];
    uint32_t           material_count;

    uint32_t           moonlab_active;
    int32_t            moonlab_qwz_chern;
    double             moonlab_dmft_z;
    double             moonlab_superfluid_weight_ev;

    fno_layer_t*       fno_rho;
    fno_layer_t*       fno_mom_x;
    fno_layer_t*       fno_enth;

    uint64_t           step;
    double             sim_time_s;
    double             total_mass_0;
    double             total_energy_0;
    double             total_mom_0[3];
    uint32_t           baseline_set;
    double             conservation_drift_rel;
    uint64_t           surrogate_calls;
    uint64_t           surrogate_fallbacks;
    uint32_t           rlvr_pass;
};

typedef struct ulg_dlpack_holder_t {
    ulg_dl_managed_tensor_t managed;
    int64_t                 shape[1];
    int64_t                 strides[1];
    ulg_state_buf_t*        pinned_state;
} ulg_dlpack_holder_t;

typedef struct ulg_ckpt_header_t {
    uint8_t  magic[ULG_CKPT_MAGIC_LEN];
    uint32_t abi_version;
    uint32_t header_size;
    uint64_t payload_bytes;
    uint8_t  payload_sha256[32];
} ulg_ckpt_header_t;

/* ---- Process-Wide TensorCore Context (Thread-Safe Singleton) ---- */

static pthread_mutex_t g_tc_mutex = PTHREAD_MUTEX_INITIALIZER;
static tc_context*     g_tc_ctx   = NULL;

static tc_context* ulg_tc_get_ctx_locked(void) {
    if (g_tc_ctx != NULL) {
        return g_tc_ctx;
    }
    tc_context* ctx = NULL;
    tc_status_t st = tc_init(&ctx);
    if ((st == TC_OK || st == TC_ERR_ALREADY_INITIALIZED) && ctx != NULL) {
        g_tc_ctx = ctx;
        return g_tc_ctx;
    }
    return NULL;
}

static ulg_status_t ulg_tensorcore_sha256(
    const void* data,
    size_t len,
    uint8_t out_digest[32],
    char out_hex[65]
) {
    if (!data || len == 0u || (!out_digest && !out_hex)) {
        return ULG_ERR_INVALID_ARG;
    }

    pthread_mutex_lock(&g_tc_mutex);
    tc_context* ctx = ulg_tc_get_ctx_locked();
    if (!ctx) {
        pthread_mutex_unlock(&g_tc_mutex);
        return ULG_ERR_IO;
    }

    long ps_raw = sysconf(_SC_PAGESIZE);
    size_t page_size = (ps_raw > 0) ? (size_t)ps_raw : 16384u;
    if (len > SIZE_MAX - page_size) {
        pthread_mutex_unlock(&g_tc_mutex);
        return ULG_ERR_INVALID_ARG;
    }
    size_t padded = ((len + page_size - 1u) / page_size) * page_size;
    if (padded == 0u) padded = page_size;

    void* aligned = NULL;
    if (posix_memalign(&aligned, page_size, padded) != 0 || !aligned) {
        pthread_mutex_unlock(&g_tc_mutex);
        return ULG_ERR_OOM;
    }
    memset(aligned, 0, padded);
    memcpy(aligned, data, len);

    tc_buffer* tbuf = NULL;
    tc_status_t st = tc_buffer_from_ptr(ctx, aligned, padded, &tbuf);
    if (st != TC_OK || !tbuf) {
        /* Fallback to managed TensorCore allocation if zero-copy wrap is unavailable. */
        st = tc_buffer_alloc(ctx, padded, &tbuf);
        if (st == TC_OK && tbuf) {
            void* mapped = NULL;
            st = tc_buffer_map(tbuf, &mapped);
            if (st == TC_OK && mapped) {
                memcpy(mapped, data, len);
            } else {
                (void)tc_buffer_free(ctx, tbuf);
                tbuf = NULL;
            }
        }
    }

    if (st != TC_OK || !tbuf) {
        free(aligned);
        pthread_mutex_unlock(&g_tc_mutex);
        return ULG_ERR_IO;
    }

    st = tc_buffer_sha256(tbuf, 0u, len, out_digest, out_hex);
    (void)tc_buffer_free(ctx, tbuf);
    free(aligned);
    pthread_mutex_unlock(&g_tc_mutex);

    return (st == TC_OK) ? ULG_OK : ULG_ERR_IO;
}

/* ---- Helpers ---- */

static double normalize_zero(double v) {
    return (v == 0.0) ? 0.0 : v;
}

static bool is_power_of_two_u32(uint32_t x) {
    return (x != 0u) && ((x & (x - 1u)) == 0u);
}

static bool mul_size_t(size_t a, size_t b, size_t* out) {
    if (!out) return false;
    if (a != 0u && b > SIZE_MAX / a) {
        return false;
    }
    *out = a * b;
    return true;
}

static bool add_size_t(size_t a, size_t b, size_t* out) {
    if (!out) return false;
    if (a > SIZE_MAX - b) {
        return false;
    }
    *out = a + b;
    return true;
}

static bool compute_grid_nodes(uint32_t nx, uint32_t ny, uint32_t nz, size_t* out_G) {
    if (nx < ULG_MIN_GRID_DIM || nx > ULG_MAX_GRID_DIM ||
        ny < ULG_MIN_GRID_DIM || ny > ULG_MAX_GRID_DIM ||
        nz < ULG_MIN_GRID_DIM || nz > ULG_MAX_GRID_DIM) {
        return false;
    }
    size_t nxy = 0u;
    size_t G = 0u;
    if (!mul_size_t((size_t)nx, (size_t)ny, &nxy)) return false;
    if (!mul_size_t(nxy, (size_t)nz, &G)) return false;
    if (G == 0u || G > (size_t)ULG_MAX_GRID_NODES) return false;
    if (out_G) *out_G = G;
    return true;
}

static bool validate_mat_f64(const ulg_mat_f64_t* m) {
    if (!m) return false;
    return isfinite(m->rho0)        && m->rho0 > 0.0 &&
           isfinite(m->k_vol)       && m->k_vol > 0.0 &&
           isfinite(m->mu_shear)    && m->mu_shear >= 0.0 &&
           isfinite(m->yield_sigma) && m->yield_sigma >= 0.0 &&
           isfinite(m->t_melt)      && m->t_melt > 0.0 &&
           isfinite(m->t_boil)      && m->t_boil >= 0.0 &&
           isfinite(m->cp)          && m->cp > 0.0 &&
           isfinite(m->k_th)        && m->k_th >= 0.0 &&
           isfinite(m->dh_fus)      && m->dh_fus >= 0.0 &&
           isfinite(m->dh_vap)      && m->dh_vap >= 0.0 &&
           isfinite(m->alpha_th);
}

static bool validate_mat_row(const UlgUnifiedMatRow* r) {
    if (!r) return false;
    for (int i = 0; i < 4; ++i) {
        if (!isfinite(r->mech[i]) || !isfinite(r->thermo[i]) ||
            !isfinite(r->phase[i]) || !isfinite(r->em[i]) ||
            !isfinite(r->nuc[i]) || !isfinite(r->nuc2[i]) ||
            !isfinite(r->pbr0[i]) || !isfinite(r->pbr1[i])) {
            return false;
        }
    }
    return true;
}

static void sync_mat_f64_from_row(ulg_mat_f64_t* dst, const UlgUnifiedMatRow* row) {
    dst->rho0        = (double)row->mech[0];
    dst->k_vol       = (double)row->mech[1];
    dst->mu_shear    = (double)row->mech[2];
    dst->yield_sigma = (double)row->mech[3];
    dst->t_melt      = (double)row->thermo[0];
    dst->t_boil      = (double)row->thermo[1];
    dst->cp          = (double)row->thermo[2];
    dst->k_th        = (double)row->thermo[3];
    dst->dh_fus      = (double)row->phase[0];
    dst->dh_vap      = (double)row->phase[1];
    dst->alpha_th    = (double)row->phase[2];
}

static void sync_row_from_mat_f64(UlgUnifiedMatRow* row, const ulg_mat_f64_t* src) {
    row->mech[0]   = (float)src->rho0;
    row->mech[1]   = (float)src->k_vol;
    row->mech[2]   = (float)src->mu_shear;
    row->mech[3]   = (float)src->yield_sigma;
    row->thermo[0] = (float)src->t_melt;
    row->thermo[1] = (float)src->t_boil;
    row->thermo[2] = (float)src->cp;
    row->thermo[3] = (float)src->k_th;
    row->phase[0]  = (float)src->dh_fus;
    row->phase[1]  = (float)src->dh_vap;
    row->phase[2]  = (float)src->alpha_th;
}

static void init_default_materials(ulg_world_t* w) {
    memset(w->materials, 0, sizeof(w->materials));
    memset(w->mat_f64, 0, sizeof(w->mat_f64));

    /* Material 0: Iron/alloy default (overwritten by live MoonLab when enabled) */
    UlgUnifiedMatRow* m0 = &w->materials[0];
    m0->mech[0]   = 7870.0f;
    m0->mech[1]   = 1.40e11f;
    m0->mech[2]   = 4.80e10f;
    m0->mech[3]   = 2.20e8f;
    m0->thermo[0] = 1811.0f;
    m0->thermo[1] = 3134.0f;
    m0->thermo[2] = 449.0f;
    m0->thermo[3] = 80.0f;
    m0->phase[0]  = 2.47e5f;
    m0->phase[1]  = 6.09e6f;
    m0->phase[2]  = 1.18e-5f;
    m0->phase[3]  = 0.055845f;
    m0->em[0]     = 1.0e7f;
    m0->pbr0[0]   = 0.56f; m0->pbr0[1] = 0.57f; m0->pbr0[2] = 0.58f; m0->pbr0[3] = 1.0f;
    m0->pbr1[0]   = 0.56f; m0->pbr1[1] = 0.57f; m0->pbr1[2] = 0.58f; m0->pbr1[3] = 0.30f;
    sync_mat_f64_from_row(&w->mat_f64[0], m0);

    /* Material 1: H2O ice/water quench bath */
    UlgUnifiedMatRow* m1 = &w->materials[1];
    m1->mech[0]   = 1000.0f;
    m1->mech[1]   = 2.20e9f;
    m1->mech[2]   = 1.00e6f;
    m1->mech[3]   = 1.00e5f;
    m1->thermo[0] = 273.15f;
    m1->thermo[1] = 373.15f;
    m1->thermo[2] = 4184.0f;
    m1->thermo[3] = 0.60f;
    m1->phase[0]  = 3.34e5f;
    m1->phase[1]  = 2.26e6f;
    m1->phase[2]  = 2.07e-4f;
    m1->phase[3]  = 0.018015f;
    m1->pbr0[0]   = 0.12f; m1->pbr0[1] = 0.45f; m1->pbr0[2] = 0.85f; m1->pbr0[3] = 0.0f;
    m1->pbr1[0]   = 0.02f; m1->pbr1[1] = 0.02f; m1->pbr1[2] = 0.02f; m1->pbr1[3] = 0.05f;
    sync_mat_f64_from_row(&w->mat_f64[1], m1);

    w->material_count = 2u;
}

/* Stefan enthalpy-to-temperature inversion with exact derivative dT/dh. */
static double stefan_temp_and_deriv(
    double h,
    const ulg_mat_f64_t* mat,
    double* out_dT_dh
) {
    double cp     = (mat->cp > 1e-9) ? mat->cp : 1.0;
    double t_melt = mat->t_melt;
    double dh_fus = (mat->dh_fus > 0.0) ? mat->dh_fus : 0.0;
    double h_sol  = cp * t_melt;
    double h_liq  = h_sol + dh_fus;
    if (h < h_sol) {
        if (out_dT_dh) *out_dT_dh = 1.0 / cp;
        return h / cp;
    }
    if (dh_fus > 0.0 && h <= h_liq) {
        if (out_dT_dh) *out_dT_dh = 0.0;
        return t_melt;
    }
    if (out_dT_dh) *out_dT_dh = 1.0 / cp;
    return t_melt + (h - h_liq) / cp;
}

static double stefan_melt_fraction(double h, const ulg_mat_f64_t* mat) {
    if (mat->dh_fus <= 0.0) {
        return (h >= mat->cp * mat->t_melt) ? 1.0 : 0.0;
    }
    double h_sol = mat->cp * mat->t_melt;
    double f = (h - h_sol) / mat->dh_fus;
    if (f < 0.0) return 0.0;
    if (f > 1.0) return 1.0;
    return f;
}

/* ---- State Buffer Lifecycle & CoW Refcounting ---- */

static ulg_state_buf_t* state_buf_alloc(uint32_t capacity) {
    if (capacity == 0u || capacity > ULG_MAX_PARTICLES) return NULL;
    size_t cap = (size_t)capacity;
    size_t apic_elems = 0u;
    size_t apic_bytes = 0u;
    if (!mul_size_t(cap, 9u, &apic_elems) ||
        !mul_size_t(apic_elems, sizeof(double), &apic_bytes)) {
        return NULL;
    }
    ulg_state_buf_t* s = (ulg_state_buf_t*)calloc(1, sizeof(*s));
    if (!s) return NULL;
    atomic_init(&s->refcount, 1u);
    s->capacity = capacity;
    s->count    = 0u;

    s->pos_x       = (double*)calloc(cap, sizeof(double));
    s->pos_y       = (double*)calloc(cap, sizeof(double));
    s->pos_z       = (double*)calloc(cap, sizeof(double));
    s->vel_x       = (double*)calloc(cap, sizeof(double));
    s->vel_y       = (double*)calloc(cap, sizeof(double));
    s->vel_z       = (double*)calloc(cap, sizeof(double));
    s->mass        = (double*)calloc(cap, sizeof(double));
    s->enthalpy    = (double*)calloc(cap, sizeof(double));
    s->temperature = (double*)calloc(cap, sizeof(double));
    s->J           = (double*)calloc(cap, sizeof(double));
    s->material_id = (uint32_t*)calloc(cap, sizeof(uint32_t));
    s->apic_c      = (double*)calloc(apic_elems, sizeof(double));

    if (!s->pos_x || !s->pos_y || !s->pos_z ||
        !s->vel_x || !s->vel_y || !s->vel_z ||
        !s->mass || !s->enthalpy || !s->temperature ||
        !s->J || !s->material_id || !s->apic_c) {
        free(s->pos_x); free(s->pos_y); free(s->pos_z);
        free(s->vel_x); free(s->vel_y); free(s->vel_z);
        free(s->mass);  free(s->enthalpy); free(s->temperature);
        free(s->J);     free(s->material_id); free(s->apic_c);
        free(s);
        return NULL;
    }
    return s;
}

static void state_buf_retain(ulg_state_buf_t* s) {
    if (s) {
        atomic_fetch_add_explicit(&s->refcount, 1u, memory_order_relaxed);
    }
}

static void state_buf_release(ulg_state_buf_t* s) {
    if (!s) return;
    if (atomic_fetch_sub_explicit(&s->refcount, 1u, memory_order_acq_rel) == 1u) {
        free(s->pos_x); free(s->pos_y); free(s->pos_z);
        free(s->vel_x); free(s->vel_y); free(s->vel_z);
        free(s->mass);  free(s->enthalpy); free(s->temperature);
        free(s->J);     free(s->material_id); free(s->apic_c);
        free(s);
    }
}

static ulg_state_buf_t* state_buf_clone(const ulg_state_buf_t* src) {
    if (!src) return NULL;
    ulg_state_buf_t* dst = state_buf_alloc(src->capacity);
    if (!dst) return NULL;
    dst->count = src->count;
    size_t n = (size_t)src->count;
    if (n > 0u) {
        memcpy(dst->pos_x,       src->pos_x,       n * sizeof(double));
        memcpy(dst->pos_y,       src->pos_y,       n * sizeof(double));
        memcpy(dst->pos_z,       src->pos_z,       n * sizeof(double));
        memcpy(dst->vel_x,       src->vel_x,       n * sizeof(double));
        memcpy(dst->vel_y,       src->vel_y,       n * sizeof(double));
        memcpy(dst->vel_z,       src->vel_z,       n * sizeof(double));
        memcpy(dst->mass,        src->mass,        n * sizeof(double));
        memcpy(dst->enthalpy,    src->enthalpy,    n * sizeof(double));
        memcpy(dst->temperature, src->temperature, n * sizeof(double));
        memcpy(dst->J,           src->J,           n * sizeof(double));
        memcpy(dst->material_id, src->material_id, n * sizeof(uint32_t));
        memcpy(dst->apic_c,      src->apic_c,      n * 9u * sizeof(double));
    }
    return dst;
}

static ulg_status_t state_ensure_unique(ulg_world_t* w) {
    if (!w || !w->state) return ULG_ERR_INVALID_ARG;
    if (atomic_load_explicit(&w->state->refcount, memory_order_acquire) == 1u) {
        return ULG_OK;
    }
    ulg_state_buf_t* fresh = state_buf_clone(w->state);
    if (!fresh) return ULG_ERR_OOM;
    state_buf_release(w->state);
    w->state = fresh;
    return ULG_OK;
}

/* ---- Grid Scratch Lifecycle ---- */

static ulg_status_t grid_scratch_init(ulg_grid_scratch_t* g, size_t num_nodes) {
    memset(g, 0, sizeof(*g));
    size_t n3 = 0u;
    size_t bytes_1 = 0u;
    size_t bytes_3 = 0u;
    if (num_nodes == 0u || num_nodes > (size_t)ULG_MAX_GRID_NODES ||
        !mul_size_t(num_nodes, 3u, &n3) ||
        !mul_size_t(num_nodes, sizeof(double), &bytes_1) ||
        !mul_size_t(n3, sizeof(double), &bytes_3)) {
        return ULG_ERR_INVALID_ARG;
    }
    (void)bytes_1;
    (void)bytes_3;

    g->num_nodes  = num_nodes;
    g->gm         = (double*)calloc(num_nodes, sizeof(double));
    g->gp         = (double*)calloc(n3, sizeof(double));
    g->gv0        = (double*)calloc(n3, sizeof(double));
    g->gv1        = (double*)calloc(n3, sizeof(double));
    g->gf         = (double*)calloc(n3, sizeof(double));
    g->gTnum      = (double*)calloc(num_nodes, sizeof(double));
    g->gT         = (double*)calloc(num_nodes, sizeof(double));
    g->ggamnum    = (double*)calloc(num_nodes, sizeof(double));
    g->ggam       = (double*)calloc(num_nodes, sizeof(double));
    g->gcpnum     = (double*)calloc(num_nodes, sizeof(double));
    g->gcp        = (double*)calloc(num_nodes, sizeof(double));
    g->gdH        = (double*)calloc(num_nodes, sizeof(double));
    g->bc_clamped = (uint8_t*)calloc(n3, sizeof(uint8_t));

    if (!g->gm || !g->gp || !g->gv0 || !g->gv1 || !g->gf ||
        !g->gTnum || !g->gT || !g->ggamnum || !g->ggam ||
        !g->gcpnum || !g->gcp || !g->gdH || !g->bc_clamped) {
        free(g->gm); free(g->gp); free(g->gv0); free(g->gv1); free(g->gf);
        free(g->gTnum); free(g->gT); free(g->ggamnum); free(g->ggam);
        free(g->gcpnum); free(g->gcp); free(g->gdH); free(g->bc_clamped);
        memset(g, 0, sizeof(*g));
        return ULG_ERR_OOM;
    }
    return ULG_OK;
}

static void grid_scratch_free(ulg_grid_scratch_t* g) {
    if (!g) return;
    free(g->gm); free(g->gp); free(g->gv0); free(g->gv1); free(g->gf);
    free(g->gTnum); free(g->gT); free(g->ggamnum); free(g->ggam);
    free(g->gcpnum); free(g->gcp); free(g->gdH); free(g->bc_clamped);
    memset(g, 0, sizeof(*g));
}

/* ---- SbNN FNO Surrogate Helpers ---- */

static void apply_fno_scale(fno_layer_t* layer, double scale) {
    if (!layer || !layer->weights) return;
    for (int k = 0; k < layer->num_modes; ++k) {
        layer->weights[k] = scale + 0.0 * I;
    }
}

static ulg_status_t stage_world_fno(
    const ulg_world_config_t* cfg,
    fno_layer_t** out_rho,
    fno_layer_t** out_mom_x,
    fno_layer_t** out_enth
) {
    *out_rho   = NULL;
    *out_mom_x = NULL;
    *out_enth  = NULL;
    if (!cfg || !cfg->enable_sbnn_surrogate) {
        return ULG_OK;
    }
    int n = (int)cfg->fno_bins;
    int m = (int)cfg->fno_modes;
    fno_layer_t* rho   = fno_layer_create(n, m);
    fno_layer_t* mom_x = fno_layer_create(n, m);
    fno_layer_t* enth  = fno_layer_create(n, m);
    if (!rho || !mom_x || !enth) {
        fno_layer_free(rho);
        fno_layer_free(mom_x);
        fno_layer_free(enth);
        return ULG_ERR_OOM;
    }
    apply_fno_scale(rho,   cfg->surrogate_weight_scale);
    apply_fno_scale(mom_x, cfg->surrogate_weight_scale);
    apply_fno_scale(enth,  cfg->surrogate_weight_scale);
    *out_rho   = rho;
    *out_mom_x = mom_x;
    *out_enth  = enth;
    return ULG_OK;
}

static ulg_status_t init_world_fno(ulg_world_t* w) {
    fno_layer_t* new_rho   = NULL;
    fno_layer_t* new_mom_x = NULL;
    fno_layer_t* new_enth  = NULL;
    ulg_status_t st = stage_world_fno(&w->cfg, &new_rho, &new_mom_x, &new_enth);
    if (st != ULG_OK) {
        return st;
    }
    fno_layer_free(w->fno_rho);
    fno_layer_free(w->fno_mom_x);
    fno_layer_free(w->fno_enth);
    w->fno_rho   = new_rho;
    w->fno_mom_x = new_mom_x;
    w->fno_enth  = new_enth;
    return ULG_OK;
}

/* ---- Envelope & Conservation Computation ---- */

static ulg_status_t check_state_envelope(const ulg_world_t* w, const ulg_state_buf_t* s) {
    const double L = w->cfg.domain_size;
    for (uint32_t p = 0u; p < s->count; ++p) {
        if (!isfinite(s->pos_x[p]) || !isfinite(s->pos_y[p]) || !isfinite(s->pos_z[p]) ||
            !isfinite(s->vel_x[p]) || !isfinite(s->vel_y[p]) || !isfinite(s->vel_z[p]) ||
            !isfinite(s->mass[p])  || !isfinite(s->enthalpy[p]) ||
            !isfinite(s->temperature[p]) || !isfinite(s->J[p])) {
            return ULG_ERR_ENVELOPE_EXIT;
        }
        if (s->mass[p] <= 0.0) return ULG_ERR_ENVELOPE_EXIT;
        if (s->J[p] <= 0.0 || s->J[p] < w->cfg.j_min || s->J[p] > w->cfg.j_max) {
            return ULG_ERR_ENVELOPE_EXIT;
        }
        if (s->temperature[p] < w->cfg.temp_min_k || s->temperature[p] > w->cfg.temp_max_k) {
            return ULG_ERR_ENVELOPE_EXIT;
        }
        if (s->pos_x[p] < -L || s->pos_x[p] > 2.0 * L ||
            s->pos_y[p] < -L || s->pos_y[p] > 2.0 * L ||
            s->pos_z[p] < -L || s->pos_z[p] > 2.0 * L) {
            return ULG_ERR_ENVELOPE_EXIT;
        }
        if (s->material_id[p] >= w->material_count) {
            return ULG_ERR_INVALID_ARG;
        }
        const double* c9 = &s->apic_c[(size_t)p * 9u];
        for (size_t k = 0u; k < 9u; ++k) {
            if (!isfinite(c9[k])) {
                return ULG_ERR_ENVELOPE_EXIT;
            }
        }
    }
    return ULG_OK;
}

static void compute_conserved_totals(
    const ulg_world_t* w,
    const ulg_state_buf_t* s,
    double* out_mass,
    double* out_energy,
    double out_mom[3]
) {
    double M = 0.0;
    double E = 0.0;
    double Px = 0.0, Py = 0.0, Pz = 0.0;
    const double gx = w->cfg.gravity[0];
    const double gy = w->cfg.gravity[1];
    const double gz = w->cfg.gravity[2];

    for (uint32_t p = 0u; p < s->count; ++p) {
        uint32_t mid = s->material_id[p];
        const ulg_mat_f64_t* mat = &w->mat_f64[(mid < w->material_count) ? mid : 0u];
        double m  = s->mass[p];
        double vx = s->vel_x[p];
        double vy = s->vel_y[p];
        double vz = s->vel_z[p];
        double v2 = vx * vx + vy * vy + vz * vz;
        double V0 = m / mat->rho0;
        double dJ = s->J[p] - 1.0;
        double dT = s->temperature[p] - w->cfg.temp_ref_k;
        double e_kin = 0.5 * m * v2;
        double e_el  = V0 * (0.5 * mat->k_vol * dJ * dJ
                           - 3.0 * mat->k_vol * mat->alpha_th * dT * dJ);
        double e_th  = m * s->enthalpy[p];
        double e_pot = -m * (gx * s->pos_x[p] + gy * s->pos_y[p] + gz * s->pos_z[p]);

        M  += m;
        Px += m * vx;
        Py += m * vy;
        Pz += m * vz;
        E  += e_kin + e_el + e_th + e_pot;
    }

    if (out_mass) *out_mass = M;
    if (out_energy) *out_energy = E;
    if (out_mom) {
        out_mom[0] = Px;
        out_mom[1] = Py;
        out_mom[2] = Pz;
    }
}

/* ---- Canonical State Serialization & TensorCore SHA-256 ---- */

static ulg_status_t compute_state_sha256(
    const ulg_world_t* w,
    uint8_t out_digest[32],
    char out_hex[65]
) {
    const ulg_state_buf_t* s = w->state;
    const uint32_t n = s->count;
    const uint32_t mcount = w->material_count;
    if (mcount == 0u || mcount > ULG_MAX_MATERIALS) {
        return ULG_ERR_INVALID_ARG;
    }

    const size_t header_bytes =
        8u + sizeof(uint32_t) + sizeof(uint32_t) + sizeof(uint64_t) + sizeof(double);
    const size_t mat_record_bytes = 11u * sizeof(double);
    const size_t particle_record_bytes = 19u * sizeof(double) + sizeof(uint32_t);

    size_t mat_bytes = 0u;
    size_t body_bytes = 0u;
    size_t prefix_bytes = 0u;
    size_t total_bytes = 0u;
    if (!mul_size_t((size_t)mcount, mat_record_bytes, &mat_bytes) ||
        !mul_size_t((size_t)n, particle_record_bytes, &body_bytes) ||
        !add_size_t(header_bytes, mat_bytes, &prefix_bytes) ||
        !add_size_t(prefix_bytes, body_bytes, &total_bytes)) {
        return ULG_ERR_INVALID_ARG;
    }

    uint8_t* buf = (uint8_t*)malloc(total_bytes);
    if (!buf) return ULG_ERR_OOM;

    uint8_t* cur = buf;
    double sim_t = normalize_zero(w->sim_time_s);
    memcpy(cur, "ULGSTAT3", 8u); cur += 8u;
    memcpy(cur, &n, sizeof(uint32_t)); cur += sizeof(uint32_t);
    memcpy(cur, &mcount, sizeof(uint32_t)); cur += sizeof(uint32_t);
    memcpy(cur, &w->step, sizeof(uint64_t)); cur += sizeof(uint64_t);
    memcpy(cur, &sim_t, sizeof(double)); cur += sizeof(double);

    for (uint32_t m = 0u; m < mcount; ++m) {
        const ulg_mat_f64_t* mat = &w->mat_f64[m];
        double mvals[11];
        mvals[0]  = normalize_zero(mat->rho0);
        mvals[1]  = normalize_zero(mat->k_vol);
        mvals[2]  = normalize_zero(mat->mu_shear);
        mvals[3]  = normalize_zero(mat->yield_sigma);
        mvals[4]  = normalize_zero(mat->t_melt);
        mvals[5]  = normalize_zero(mat->t_boil);
        mvals[6]  = normalize_zero(mat->cp);
        mvals[7]  = normalize_zero(mat->k_th);
        mvals[8]  = normalize_zero(mat->dh_fus);
        mvals[9]  = normalize_zero(mat->dh_vap);
        mvals[10] = normalize_zero(mat->alpha_th);
        memcpy(cur, mvals, sizeof(mvals)); cur += sizeof(mvals);
    }

    for (uint32_t p = 0u; p < n; ++p) {
        double vals[10];
        vals[0] = normalize_zero(s->pos_x[p]);
        vals[1] = normalize_zero(s->pos_y[p]);
        vals[2] = normalize_zero(s->pos_z[p]);
        vals[3] = normalize_zero(s->vel_x[p]);
        vals[4] = normalize_zero(s->vel_y[p]);
        vals[5] = normalize_zero(s->vel_z[p]);
        vals[6] = normalize_zero(s->mass[p]);
        vals[7] = normalize_zero(s->enthalpy[p]);
        vals[8] = normalize_zero(s->temperature[p]);
        vals[9] = normalize_zero(s->J[p]);
        memcpy(cur, vals, sizeof(vals)); cur += sizeof(vals);
        uint32_t mid = s->material_id[p];
        memcpy(cur, &mid, sizeof(uint32_t)); cur += sizeof(uint32_t);
        double cvals[9];
        const double* c_src = &s->apic_c[(size_t)p * 9u];
        for (size_t k = 0u; k < 9u; ++k) {
            cvals[k] = normalize_zero(c_src[k]);
        }
        memcpy(cur, cvals, sizeof(cvals)); cur += sizeof(cvals);
    }

    ulg_status_t st = ulg_tensorcore_sha256(buf, total_bytes, out_digest, out_hex);
    free(buf);
    return st;
}

/* ---- Quadratic B-Spline Stencil ---- */

typedef struct ulg_bspline_1d_t {
    int    base;
    double w[3];
    double dw[3];
    double phi[3];   /* Exact MLS-MPM affine gradient basis (4/dx) * w[a] * (a - fx) */
    double dphi[3];  /* Exact derivative d(phi[a])/dx_p */
} ulg_bspline_1d_t;

static void eval_bspline_1d(double x, double dx, uint32_t grid_n, ulg_bspline_1d_t* out) {
    double inv_dx  = 1.0 / dx;
    double inv_dx2 = inv_dx * inv_dx;
    double xg = x * inv_dx;
    int base = (int)floor(xg - 0.5);
    int max_base = (int)grid_n - 3;
    if (base < 0) base = 0;
    if (base > max_base) base = max_base;
    double fx = xg - (double)base;

    out->base  = base;
    out->w[0]  = 0.5 * (1.5 - fx) * (1.5 - fx);
    out->w[1]  = 0.75 - (fx - 1.0) * (fx - 1.0);
    out->w[2]  = 0.5 * (fx - 0.5) * (fx - 0.5);
    out->dw[0] = -(1.5 - fx) * inv_dx;
    out->dw[1] = -2.0 * (fx - 1.0) * inv_dx;
    out->dw[2] =  (fx - 0.5) * inv_dx;
    for (int a = 0; a < 3; ++a) {
        double rel = (double)a - fx;
        out->phi[a]  = 4.0 * inv_dx * out->w[a] * rel;
        out->dphi[a] = 4.0 * inv_dx * out->dw[a] * rel - 4.0 * inv_dx2 * out->w[a];
    }
}

static size_t grid_idx(int ix, int iy, int iz, uint32_t ny, uint32_t nz) {
    return ((size_t)ix * (size_t)ny + (size_t)iy) * (size_t)nz + (size_t)iz;
}

/* ---- Exact f64 MLS-MPM + Conservative Stefan Quench Single Substep ---- */

static ulg_status_t mpm_substep_exact(
    const ulg_world_t* w,
    const ulg_state_buf_t* in_s,
    ulg_state_buf_t* out_s,
    ulg_grid_scratch_t* g,
    double dt,
    double* opt_T_new,
    double* opt_dT_dh,
    double* opt_devD,  /* 9 * N */
    double* opt_tau    /* 9 * N */
) {
    const uint32_t nx = w->cfg.grid_nx;
    const uint32_t ny = w->cfg.grid_ny;
    const uint32_t nz = w->cfg.grid_nz;
    const size_t G    = g->num_nodes;
    const double dx   = w->cfg.domain_size / (double)nx;
    const double dy   = w->cfg.domain_size / (double)ny;
    const double dz   = w->cfg.domain_size / (double)nz;
    const double m_eps = 1e-18;
    const uint32_t N  = in_s->count;

    memset(g->gm,         0, G * sizeof(double));
    memset(g->gp,         0, G * 3u * sizeof(double));
    memset(g->gv0,        0, G * 3u * sizeof(double));
    memset(g->gv1,        0, G * 3u * sizeof(double));
    memset(g->gf,         0, G * 3u * sizeof(double));
    memset(g->gTnum,      0, G * sizeof(double));
    memset(g->gT,         0, G * sizeof(double));
    memset(g->ggamnum,    0, G * sizeof(double));
    memset(g->ggam,       0, G * sizeof(double));
    memset(g->gcpnum,     0, G * sizeof(double));
    memset(g->gcp,        0, G * sizeof(double));
    memset(g->gdH,        0, G * sizeof(double));
    memset(g->bc_clamped, 0, G * 3u * sizeof(uint8_t));

    /* Stage 1: P2G mass, momentum, temperature, thermal diffusivity & cp */
    for (uint32_t p = 0u; p < N; ++p) {
        const ulg_mat_f64_t* mat = &w->mat_f64[in_s->material_id[p]];
        ulg_bspline_1d_t bx, by, bz;
        eval_bspline_1d(in_s->pos_x[p], dx, nx, &bx);
        eval_bspline_1d(in_s->pos_y[p], dy, ny, &by);
        eval_bspline_1d(in_s->pos_z[p], dz, nz, &bz);

        const double mp   = in_s->mass[p];
        const double vx   = in_s->vel_x[p];
        const double vy   = in_s->vel_y[p];
        const double vz   = in_s->vel_z[p];
        const double Tp   = in_s->temperature[p];
        const double gamp = mat->k_th / mat->rho0;
        const double cpp  = mat->cp;

        for (int a = 0; a < 3; ++a) {
            for (int b = 0; b < 3; ++b) {
                double wab = bx.w[a] * by.w[b];
                for (int c = 0; c < 3; ++c) {
                    size_t idx = grid_idx(bx.base + a, by.base + b, bz.base + c, ny, nz);
                    double wm = wab * bz.w[c] * mp;
                    g->gm[idx]         += wm;
                    g->gp[3u * idx + 0] += wm * vx;
                    g->gp[3u * idx + 1] += wm * vy;
                    g->gp[3u * idx + 2] += wm * vz;
                    g->gTnum[idx]      += wm * Tp;
                    g->ggamnum[idx]    += wm * gamp;
                    g->gcpnum[idx]     += wm * cpp;
                }
            }
        }
    }

    for (size_t i = 0u; i < G; ++i) {
        if (g->gm[i] > m_eps) {
            double inv_m = 1.0 / g->gm[i];
            g->gv0[3u * i + 0] = g->gp[3u * i + 0] * inv_m;
            g->gv0[3u * i + 1] = g->gp[3u * i + 1] * inv_m;
            g->gv0[3u * i + 2] = g->gp[3u * i + 2] * inv_m;
            g->gT[i]           = g->gTnum[i] * inv_m;
            g->ggam[i]         = g->ggamnum[i] * inv_m;
            g->gcp[i]          = g->gcpnum[i] * inv_m;
        }
    }

    /* Stage 2: Conservative Grid Fourier Conduction (sum_i gdH[i] == 0 identically) */
    const double d_axis[3] = { dx, dy, dz };
    for (uint32_t ix = 0u; ix < nx; ++ix) {
        for (uint32_t iy = 0u; iy < ny; ++iy) {
            for (uint32_t iz = 0u; iz < nz; ++iz) {
                size_t i = grid_idx((int)ix, (int)iy, (int)iz, ny, nz);
                if (g->gm[i] <= m_eps) continue;

                for (int ax = 0; ax < 3; ++ax) {
                    uint32_t jx = ix + (uint32_t)(ax == 0);
                    uint32_t jy = iy + (uint32_t)(ax == 1);
                    uint32_t jz = iz + (uint32_t)(ax == 2);
                    if (jx >= nx || jy >= ny || jz >= nz) continue;
                    size_t j = grid_idx((int)jx, (int)jy, (int)jz, ny, nz);
                    if (g->gm[j] <= m_eps) continue;

                    double mi = g->gm[i];
                    double mj = g->gm[j];
                    double mbar = (2.0 * mi * mj) / (mi + mj);
                    double gam_avg = 0.5 * (g->ggam[i] + g->ggam[j]);
                    double cp_avg  = 0.5 * (g->gcp[i] + g->gcp[j]);
                    double h2 = d_axis[ax] * d_axis[ax];
                    double alpha_raw = (cp_avg > 1e-12) ? ((gam_avg * dt) / (cp_avg * h2)) : 0.0;
                    double dT = g->gT[j] - g->gT[i];
                    double q;
                    if (alpha_raw <= 0.15) {
                        q = (gam_avg * dt / h2) * mbar * dT;
                    } else {
                        q = 0.15 * cp_avg * mbar * dT;
                    }
                    g->gdH[i] += q;
                    g->gdH[j] -= q;
                }
            }
        }
    }

    /* Stage 3 & 4: Thermal G2P -> Stefan Temp -> Thermo-Elastic Stress -> Force Scatter */
    double* h_new_tmp = out_s ? out_s->enthalpy : NULL;
    double* T_new_tmp = out_s ? out_s->temperature : opt_T_new;
    double* T_local   = NULL;
    if (!T_new_tmp) {
        T_local = (double*)calloc((size_t)N, sizeof(double));
        if (!T_local) return ULG_ERR_OOM;
        T_new_tmp = T_local;
    }

    for (uint32_t p = 0u; p < N; ++p) {
        const ulg_mat_f64_t* mat = &w->mat_f64[in_s->material_id[p]];
        ulg_bspline_1d_t bx, by, bz;
        eval_bspline_1d(in_s->pos_x[p], dx, nx, &bx);
        eval_bspline_1d(in_s->pos_y[p], dy, ny, &by);
        eval_bspline_1d(in_s->pos_z[p], dz, nz, &bz);

        double dh_p = 0.0;
        double L[3][3] = { {0.0, 0.0, 0.0}, {0.0, 0.0, 0.0}, {0.0, 0.0, 0.0} };

        for (int a = 0; a < 3; ++a) {
            for (int b = 0; b < 3; ++b) {
                for (int c = 0; c < 3; ++c) {
                    size_t idx = grid_idx(bx.base + a, by.base + b, bz.base + c, ny, nz);
                    double w_ip = bx.w[a] * by.w[b] * bz.w[c];
                    double gx   = bx.phi[a] * by.w[b] * bz.w[c];
                    double gy   = bx.w[a] * by.phi[b] * bz.w[c];
                    double gz   = bx.w[a] * by.w[b] * bz.phi[c];

                    if (g->gm[idx] > m_eps) {
                        dh_p += w_ip * (g->gdH[idx] / g->gm[idx]);
                    }
                    double vx0 = g->gv0[3u * idx + 0];
                    double vy0 = g->gv0[3u * idx + 1];
                    double vz0 = g->gv0[3u * idx + 2];
                    L[0][0] += vx0 * gx; L[0][1] += vx0 * gy; L[0][2] += vx0 * gz;
                    L[1][0] += vy0 * gx; L[1][1] += vy0 * gy; L[1][2] += vy0 * gz;
                    L[2][0] += vz0 * gx; L[2][1] += vz0 * gy; L[2][2] += vz0 * gz;
                }
            }
        }

        double h_new = in_s->enthalpy[p] + dh_p;
        double dT_dh_val = 0.0;
        double T_new = stefan_temp_and_deriv(h_new, mat, &dT_dh_val);
        if (h_new_tmp) h_new_tmp[p] = h_new;
        T_new_tmp[p] = T_new;
        if (opt_dT_dh) opt_dT_dh[p] = dT_dh_val;

        /* Symmetric rate-of-deformation tensor D and deviatoric part dev(D) */
        double D[3][3];
        for (int r = 0; r < 3; ++r) {
            for (int col = 0; col < 3; ++col) {
                D[r][col] = 0.5 * (L[r][col] + L[col][r]);
            }
        }
        double trD = D[0][0] + D[1][1] + D[2][2];
        double devD[3][3];
        for (int r = 0; r < 3; ++r) {
            for (int col = 0; col < 3; ++col) {
                devD[r][col] = D[r][col] - ((r == col) ? (trD / 3.0) : 0.0);
            }
        }

        /* Eshkol Neo-Hookean Kirchhoff pressure + Duhamel-Neumann thermal stress */
        const double Jp = in_s->J[p];
        const double P_iso = mat->k_vol * (Jp - 1.0) * Jp;
        const double P_th  = -3.0 * mat->k_vol * mat->alpha_th * (T_new - w->cfg.temp_ref_k) * Jp;
        const double P_tot = P_iso + P_th;
        const double shear_coeff = 2.0 * mat->mu_shear * dt;

        double tau[3][3];
        for (int r = 0; r < 3; ++r) {
            for (int col = 0; col < 3; ++col) {
                tau[r][col] = ((r == col) ? P_tot : 0.0) + shear_coeff * devD[r][col];
                if (opt_devD) opt_devD[(size_t)p * 9u + (size_t)r * 3u + (size_t)col] = devD[r][col];
                if (opt_tau)  opt_tau[(size_t)p * 9u + (size_t)r * 3u + (size_t)col]  = tau[r][col];
            }
        }

        const double V0 = in_s->mass[p] / mat->rho0;
        for (int a = 0; a < 3; ++a) {
            for (int b = 0; b < 3; ++b) {
                for (int c = 0; c < 3; ++c) {
                    size_t idx = grid_idx(bx.base + a, by.base + b, bz.base + c, ny, nz);
                    double gx = bx.phi[a] * by.w[b] * bz.w[c];
                    double gy = bx.w[a] * by.phi[b] * bz.w[c];
                    double gz = bx.w[a] * by.w[b] * bz.phi[c];
                    g->gf[3u * idx + 0] -= V0 * (tau[0][0] * gx + tau[0][1] * gy + tau[0][2] * gz);
                    g->gf[3u * idx + 1] -= V0 * (tau[1][0] * gx + tau[1][1] * gy + tau[1][2] * gz);
                    g->gf[3u * idx + 2] -= V0 * (tau[2][0] * gx + tau[2][1] * gy + tau[2][2] * gz);
                }
            }
        }
    }

    free(T_local);

    /* Stage 5: Grid velocity update & reflecting slip boundaries */
    for (uint32_t ix = 0u; ix < nx; ++ix) {
        for (uint32_t iy = 0u; iy < ny; ++iy) {
            for (uint32_t iz = 0u; iz < nz; ++iz) {
                size_t i = grid_idx((int)ix, (int)iy, (int)iz, ny, nz);
                if (g->gm[i] <= m_eps) continue;
                double inv_m = 1.0 / g->gm[i];
                for (int d = 0; d < 3; ++d) {
                    g->gv1[3u * i + (size_t)d] =
                        g->gv0[3u * i + (size_t)d] +
                        dt * inv_m * g->gf[3u * i + (size_t)d] +
                        dt * w->cfg.gravity[d];
                }
                if ((ix < 2u && g->gv1[3u * i + 0] < 0.0) || (ix >= nx - 2u && g->gv1[3u * i + 0] > 0.0)) {
                    g->gv1[3u * i + 0] = 0.0;
                    g->bc_clamped[3u * i + 0] = 1u;
                }
                if ((iy < 2u && g->gv1[3u * i + 1] < 0.0) || (iy >= ny - 2u && g->gv1[3u * i + 1] > 0.0)) {
                    g->gv1[3u * i + 1] = 0.0;
                    g->bc_clamped[3u * i + 1] = 1u;
                }
                if ((iz < 2u && g->gv1[3u * i + 2] < 0.0) || (iz >= nz - 2u && g->gv1[3u * i + 2] > 0.0)) {
                    g->gv1[3u * i + 2] = 0.0;
                    g->bc_clamped[3u * i + 2] = 1u;
                }
            }
        }
    }

    if (!out_s) {
        return ULG_OK;
    }

    /* Stage 6: Mechanical G2P, advection, deformation determinant J update */
    out_s->count = N;
    for (uint32_t p = 0u; p < N; ++p) {
        ulg_bspline_1d_t bx, by, bz;
        eval_bspline_1d(in_s->pos_x[p], dx, nx, &bx);
        eval_bspline_1d(in_s->pos_y[p], dy, ny, &by);
        eval_bspline_1d(in_s->pos_z[p], dz, nz, &bz);

        double vx = 0.0, vy = 0.0, vz = 0.0;
        double C[9] = { 0.0 };

        for (int a = 0; a < 3; ++a) {
            for (int b = 0; b < 3; ++b) {
                for (int c = 0; c < 3; ++c) {
                    size_t idx = grid_idx(bx.base + a, by.base + b, bz.base + c, ny, nz);
                    double w_ip = bx.w[a] * by.w[b] * bz.w[c];
                    double gx   = bx.phi[a] * by.w[b] * bz.w[c];
                    double gy   = bx.w[a] * by.phi[b] * bz.w[c];
                    double gz   = bx.w[a] * by.w[b] * bz.phi[c];

                    double vix = g->gv1[3u * idx + 0];
                    double viy = g->gv1[3u * idx + 1];
                    double viz = g->gv1[3u * idx + 2];

                    vx += w_ip * vix;
                    vy += w_ip * viy;
                    vz += w_ip * viz;

                    C[0] += vix * gx; C[1] += vix * gy; C[2] += vix * gz;
                    C[3] += viy * gx; C[4] += viy * gy; C[5] += viy * gz;
                    C[6] += viz * gx; C[7] += viz * gy; C[8] += viz * gz;
                }
            }
        }

        out_s->vel_x[p]       = vx;
        out_s->vel_y[p]       = vy;
        out_s->vel_z[p]       = vz;
        out_s->pos_x[p]       = in_s->pos_x[p] + dt * vx;
        out_s->pos_y[p]       = in_s->pos_y[p] + dt * vy;
        out_s->pos_z[p]       = in_s->pos_z[p] + dt * vz;
        out_s->mass[p]        = in_s->mass[p];
        out_s->material_id[p] = in_s->material_id[p];
        double div_v = C[0] + C[4] + C[8];
        out_s->J[p] = in_s->J[p] * (1.0 + dt * div_v);
        memcpy(&out_s->apic_c[(size_t)p * 9u], C, sizeof(C));
    }

    return ULG_OK;
}

/* ---- Live SbNN Conservation-Gated FNO Surrogate Evaluation ---- */

static ulg_status_t eval_sbnn_fno_surrogate_gate(
    ulg_world_t* w,
    const ulg_state_buf_t* s,
    double* out_rel_drift,
    bool* out_accepted
) {
    *out_rel_drift = 0.0;
    *out_accepted  = false;

    if (!w->fno_rho || !w->fno_mom_x || !w->fno_enth || s->count == 0u) {
        return ULG_OK;
    }

    const int n = w->fno_rho->n;
    const double L = w->cfg.domain_size;
    double* rho_in  = (double*)calloc((size_t)n, sizeof(double));
    double* rho_out = (double*)calloc((size_t)n, sizeof(double));
    double* px_in   = (double*)calloc((size_t)n, sizeof(double));
    double* px_out  = (double*)calloc((size_t)n, sizeof(double));
    double* h_in    = (double*)calloc((size_t)n, sizeof(double));
    double* h_out   = (double*)calloc((size_t)n, sizeof(double));
    if (!rho_in || !rho_out || !px_in || !px_out || !h_in || !h_out) {
        free(rho_in); free(rho_out);
        free(px_in);  free(px_out);
        free(h_in);   free(h_out);
        return ULG_ERR_OOM;
    }

    /* Project particle mass, x-momentum, and thermal energy onto 1D continuum bins */
    for (uint32_t p = 0u; p < s->count; ++p) {
        double u = (s->pos_x[p] / L) * (double)n;
        int bin = (int)floor(u);
        if (bin < 0) bin = 0;
        if (bin >= n) bin = n - 1;
        double m = s->mass[p];
        rho_in[bin] += m;
        px_in[bin]  += m * s->vel_x[p];
        h_in[bin]   += m * s->enthalpy[p];
    }

    /* Execute real SbNN FNO spectral convolution layers */
    int rc1 = fno_layer_apply(w->fno_rho,   rho_in, rho_out);
    int rc2 = fno_layer_apply(w->fno_mom_x, px_in,  px_out);
    int rc3 = fno_layer_apply(w->fno_enth,  h_in,   h_out);

    bool finite_ok = (rc1 == 0 && rc2 == 0 && rc3 == 0);
    double m_in = 0.0, m_out = 0.0;
    double p_in = 0.0, p_out = 0.0;
    double e_in = 0.0, e_out = 0.0;

    for (int i = 0; i < n; ++i) {
        if (!isfinite(rho_out[i]) || !isfinite(px_out[i]) || !isfinite(h_out[i])) {
            finite_ok = false;
            break;
        }
        m_in  += rho_in[i];
        m_out += rho_out[i];
        p_in  += px_in[i];
        p_out += px_out[i];
        e_in  += h_in[i];
        e_out += h_out[i];
    }

    free(rho_in); free(rho_out);
    free(px_in);  free(px_out);
    free(h_in);   free(h_out);

    if (!finite_ok || m_out <= 0.0) {
        *out_rel_drift = INFINITY;
        *out_accepted  = false;
        return ULG_OK;
    }

    double rel_m = fabs(m_out - m_in) / fmax(fabs(m_in), 1e-30);
    double rel_e = fabs(e_out - e_in) / fmax(fabs(e_in), 1e-30);
    double rel_p = fabs(p_out - p_in) / fmax(fabs(p_in), 1.0);
    double max_drift = fmax(rel_m, fmax(rel_e, rel_p));

    *out_rel_drift = max_drift;
    *out_accepted  = (max_drift <= w->cfg.conservation_tol);
    return ULG_OK;
}

/* ---- Public Core API ---- */

uint32_t ulg_world_abi_version(void) {
    return ULG_WORLD_ABI_VERSION;
}

const char* ulg_world_abi_fingerprint(void) {
#ifdef ESHKOL_OBJECT_ABI_CACHE_TAG
    _Static_assert(sizeof(ESHKOL_OBJECT_ABI_CACHE_TAG) == sizeof(ULG_ESHKOL_ABI_V2_CACHE_TAG),
                   "ESHKOL_OBJECT_ABI_CACHE_TAG size mismatch with ABI-v2");
#endif
    return ULG_WORLD_ABI_FINGERPRINT;
}

int ulg_world_abi_fingerprint_compatible(const char* eshkol_abi_cache_tag) {
    if (!eshkol_abi_cache_tag || eshkol_abi_cache_tag[0] == '\0') {
        return 0;
    }
    if (strcmp(eshkol_abi_cache_tag, ULG_ESHKOL_ABI_V2_CACHE_TAG) == 0 ||
        strcmp(eshkol_abi_cache_tag, ULG_WORLD_ABI_FINGERPRINT) == 0) {
        return 1;
    }
    return 0;
}

const char* ulg_status_string(ulg_status_t st) {
    switch (st) {
    case ULG_OK:                     return "ULG_OK";
    case ULG_ERR_INVALID_ARG:        return "ULG_ERR_INVALID_ARG";
    case ULG_ERR_ABI_MISMATCH:       return "ULG_ERR_ABI_MISMATCH";
    case ULG_ERR_OOM:                return "ULG_ERR_OOM";
    case ULG_ERR_CAPACITY:           return "ULG_ERR_CAPACITY";
    case ULG_ERR_ENVELOPE_EXIT:      return "ULG_ERR_ENVELOPE_EXIT";
    case ULG_ERR_CONSERVATION_DRIFT: return "ULG_ERR_CONSERVATION_DRIFT";
    case ULG_ERR_IO:                 return "ULG_ERR_IO";
    case ULG_ERR_UNAVAILABLE:        return "ULG_ERR_UNAVAILABLE";
    default:                         return "ULG_ERR_UNKNOWN";
    }
}

void ulg_world_config_init(ulg_world_config_t* cfg) {
    if (!cfg) return;
    memset(cfg, 0, sizeof(*cfg));
    cfg->abi_version              = ULG_WORLD_ABI_VERSION;
    cfg->struct_size              = (uint32_t)sizeof(ulg_world_config_t);
    cfg->max_particles            = 1024u;
    cfg->grid_nx                  = 16u;
    cfg->grid_ny                  = 16u;
    cfg->grid_nz                  = 16u;
    cfg->domain_size              = 1.0;
    cfg->gravity[0]               = 0.0;
    cfg->gravity[1]               = 0.0;
    cfg->gravity[2]               = 0.0;
    cfg->temp_ref_k               = 300.0;
    cfg->temp_min_k               = 1.0;
    cfg->temp_max_k               = 1.0e5;
    cfg->j_min                    = 1.0e-4;
    cfg->j_max                    = 1.0e4;
    cfg->conservation_tol         = 1.0e-3;
    cfg->enable_moonlab_materials = 1u;
    cfg->enable_sbnn_surrogate    = 0u;
    cfg->strict_conservation_fail = 0u;
    cfg->fno_bins                 = 16u;
    cfg->fno_modes                = 8u;
    cfg->reserved0                = 0u;
    cfg->surrogate_weight_scale   = 1.0;
    cfg->moonlab_hubbard_u_ev     = 1.2;
    cfg->moonlab_hopping_t_ev     = 1.0;
    cfg->moonlab_beta_inv_ev      = 20.0;
    cfg->moonlab_qwz_mass_m       = -1.0;
    cfg->moonlab_pairing_delta_ev = 0.05;
    cfg->moonlab_bz_nk            = 16u;
    cfg->moonlab_z2_nk            = 8u;
}

static ulg_status_t validate_config(const ulg_world_config_t* cfg) {
    if (!cfg) return ULG_ERR_INVALID_ARG;
    if (cfg->abi_version != ULG_WORLD_ABI_VERSION ||
        cfg->struct_size != (uint32_t)sizeof(ulg_world_config_t)) {
        return ULG_ERR_ABI_MISMATCH;
    }
    size_t G = 0u;
    if (cfg->max_particles == 0u || cfg->max_particles > ULG_MAX_PARTICLES ||
        cfg->reserved0 != 0u ||
        !compute_grid_nodes(cfg->grid_nx, cfg->grid_ny, cfg->grid_nz, &G) ||
        !isfinite(cfg->domain_size) || cfg->domain_size < 1e-12 ||
        !isfinite(cfg->temp_ref_k) || cfg->temp_ref_k < 0.0 ||
        !isfinite(cfg->temp_min_k) || !isfinite(cfg->temp_max_k) ||
        cfg->temp_min_k <= 0.0 || cfg->temp_max_k <= cfg->temp_min_k ||
        !isfinite(cfg->j_min) || !isfinite(cfg->j_max) ||
        cfg->j_min <= 0.0 || cfg->j_max <= cfg->j_min ||
        !isfinite(cfg->conservation_tol) || cfg->conservation_tol < 0.0 ||
        !isfinite(cfg->surrogate_weight_scale) ||
        !isfinite(cfg->gravity[0]) || !isfinite(cfg->gravity[1]) || !isfinite(cfg->gravity[2]) ||
        !isfinite(cfg->moonlab_hubbard_u_ev) ||
        !isfinite(cfg->moonlab_hopping_t_ev) ||
        !isfinite(cfg->moonlab_beta_inv_ev) ||
        !isfinite(cfg->moonlab_qwz_mass_m) ||
        !isfinite(cfg->moonlab_pairing_delta_ev)) {
        return ULG_ERR_INVALID_ARG;
    }
    (void)G;
    if (cfg->enable_sbnn_surrogate) {
        if (cfg->fno_bins < 8u || cfg->fno_bins > 65536u ||
            !is_power_of_two_u32(cfg->fno_bins) ||
            cfg->fno_modes == 0u || cfg->fno_modes > (cfg->fno_bins / 2u + 1u)) {
            return ULG_ERR_INVALID_ARG;
        }
    }
    return ULG_OK;
}

ulg_status_t ulg_world_create(const ulg_world_config_t* cfg, ulg_world_t** out_world) {
    if (!out_world) return ULG_ERR_INVALID_ARG;
    *out_world = NULL;

    ulg_status_t vst = validate_config(cfg);
    if (vst != ULG_OK) return vst;

    size_t G = 0u;
    if (!compute_grid_nodes(cfg->grid_nx, cfg->grid_ny, cfg->grid_nz, &G)) {
        return ULG_ERR_INVALID_ARG;
    }

    ulg_world_t* w = (ulg_world_t*)calloc(1, sizeof(*w));
    if (!w) return ULG_ERR_OOM;

    w->cfg = *cfg;
    w->state = state_buf_alloc(cfg->max_particles);
    if (!w->state) {
        free(w);
        return ULG_ERR_OOM;
    }

    ulg_status_t gst = grid_scratch_init(&w->grid, G);
    if (gst != ULG_OK) {
        state_buf_release(w->state);
        free(w);
        return gst;
    }

    init_default_materials(w);

    /* Live MoonLab quantum-to-continuum closure binding for material 0 */
    if (cfg->enable_moonlab_materials) {
        UlgQuantumMaterialSpec qspec = ulg_quantum_material_spec_default();
        if (cfg->moonlab_hubbard_u_ev >= 0.0)     qspec.hubbard_u_ev         = cfg->moonlab_hubbard_u_ev;
        if (cfg->moonlab_hopping_t_ev > 0.0)      qspec.hopping_t_ev         = cfg->moonlab_hopping_t_ev;
        if (cfg->moonlab_beta_inv_ev > 0.0)       qspec.inv_temp_beta_inv_ev = cfg->moonlab_beta_inv_ev;
        qspec.qwz_mass_m                          = cfg->moonlab_qwz_mass_m;
        if (cfg->moonlab_pairing_delta_ev >= 0.0) qspec.pairing_delta_ev     = cfg->moonlab_pairing_delta_ev;
        if (cfg->moonlab_bz_nk >= 8u)             qspec.bz_nk_grid           = (size_t)cfg->moonlab_bz_nk;
        qspec.z2_nk_grid                          = (size_t)cfg->moonlab_z2_nk;

        UlgQuantumMaterialClosure closure;
        memset(&closure, 0, sizeof(closure));
        UlgBridgeStatus bst = ulg_qm_derive_correlated_material(&qspec, &closure);
        if (bst != ULG_BRIDGE_OK) {
            grid_scratch_free(&w->grid);
            state_buf_release(w->state);
            free(w);
            return ULG_ERR_IO;
        }
        ulg_mat_f64_t derived_f64;
        sync_mat_f64_from_row(&derived_f64, &closure.mat_row);
        if (!validate_mat_row(&closure.mat_row) || !validate_mat_f64(&derived_f64) ||
            !isfinite(closure.dmft_quasiparticle_z) ||
            closure.dmft_quasiparticle_z <= 0.0 || closure.dmft_quasiparticle_z > 1.0 ||
            !isfinite(closure.superfluid_weight_geom_ev) ||
            closure.superfluid_weight_geom_ev < 0.0) {
            grid_scratch_free(&w->grid);
            state_buf_release(w->state);
            free(w);
            return ULG_ERR_ENVELOPE_EXIT;
        }
        w->materials[0]                 = closure.mat_row;
        w->mat_f64[0]                   = derived_f64;
        w->moonlab_active               = 1u;
        w->moonlab_qwz_chern            = closure.qwz_chern_int;
        w->moonlab_dmft_z               = closure.dmft_quasiparticle_z;
        w->moonlab_superfluid_weight_ev = closure.superfluid_weight_geom_ev;
    }

    ulg_status_t fst = init_world_fno(w);
    if (fst != ULG_OK) {
        grid_scratch_free(&w->grid);
        state_buf_release(w->state);
        free(w);
        return fst;
    }

    w->rlvr_pass = 1u;
    *out_world = w;
    return ULG_OK;
}

void ulg_world_destroy(ulg_world_t* w) {
    if (!w) return;
    fno_layer_free(w->fno_rho);
    fno_layer_free(w->fno_mom_x);
    fno_layer_free(w->fno_enth);
    grid_scratch_free(&w->grid);
    state_buf_release(w->state);
    free(w);
}

ulg_status_t ulg_world_set_particles(ulg_world_t* w, const ulg_particle_soa_view_t* view) {
    if (!w || !view) return ULG_ERR_INVALID_ARG;
    if (view->count > w->cfg.max_particles) return ULG_ERR_CAPACITY;
    if (view->count > 0u) {
        if (!view->pos_x || !view->pos_y || !view->pos_z ||
            !view->vel_x || !view->vel_y || !view->vel_z ||
            !view->mass  || !view->enthalpy || !view->temperature ||
            !view->J     || !view->material_id) {
            return ULG_ERR_INVALID_ARG;
        }
    }

    /* Validate candidate particle view before committing (fail-closed) */
    ulg_state_buf_t* tmp = state_buf_alloc(w->cfg.max_particles);
    if (!tmp) return ULG_ERR_OOM;
    tmp->count = view->count;
    size_t n = (size_t)view->count;
    if (n > 0u) {
        memcpy(tmp->pos_x,       view->pos_x,       n * sizeof(double));
        memcpy(tmp->pos_y,       view->pos_y,       n * sizeof(double));
        memcpy(tmp->pos_z,       view->pos_z,       n * sizeof(double));
        memcpy(tmp->vel_x,       view->vel_x,       n * sizeof(double));
        memcpy(tmp->vel_y,       view->vel_y,       n * sizeof(double));
        memcpy(tmp->vel_z,       view->vel_z,       n * sizeof(double));
        memcpy(tmp->mass,        view->mass,        n * sizeof(double));
        memcpy(tmp->enthalpy,    view->enthalpy,    n * sizeof(double));
        memcpy(tmp->temperature, view->temperature, n * sizeof(double));
        memcpy(tmp->J,           view->J,           n * sizeof(double));
        memcpy(tmp->material_id, view->material_id, n * sizeof(uint32_t));
    }

    ulg_status_t est = check_state_envelope(w, tmp);
    if (est != ULG_OK) {
        state_buf_release(tmp);
        return est;
    }

    state_buf_release(w->state);
    w->state = tmp;

    compute_conserved_totals(w, w->state, &w->total_mass_0, &w->total_energy_0, w->total_mom_0);
    w->baseline_set           = 1u;
    w->conservation_drift_rel = 0.0;
    w->rlvr_pass              = 1u;
    return ULG_OK;
}

ulg_status_t ulg_world_get_particles(const ulg_world_t* w, ulg_particle_soa_view_t* out_view) {
    if (!w || !w->state || !out_view) return ULG_ERR_INVALID_ARG;
    out_view->count       = w->state->count;
    out_view->capacity    = w->state->capacity;
    out_view->pos_x       = w->state->pos_x;
    out_view->pos_y       = w->state->pos_y;
    out_view->pos_z       = w->state->pos_z;
    out_view->vel_x       = w->state->vel_x;
    out_view->vel_y       = w->state->vel_y;
    out_view->vel_z       = w->state->vel_z;
    out_view->mass        = w->state->mass;
    out_view->enthalpy    = w->state->enthalpy;
    out_view->temperature = w->state->temperature;
    out_view->J           = w->state->J;
    out_view->material_id = w->state->material_id;
    return ULG_OK;
}

ulg_status_t ulg_world_step(ulg_world_t* w, double dt, uint32_t substeps) {
    if (!w || !w->state || !isfinite(dt) || dt <= 0.0 || substeps == 0u) {
        return ULG_ERR_INVALID_ARG;
    }

    /* Fail-closed pre-step envelope check */
    ulg_status_t est = check_state_envelope(w, w->state);
    if (est != ULG_OK) {
        w->rlvr_pass = 0u;
        return est;
    }

    if (!w->baseline_set) {
        compute_conserved_totals(w, w->state, &w->total_mass_0, &w->total_energy_0, w->total_mom_0);
        w->baseline_set = 1u;
    }

    double M_prev = 0.0, E_prev = 0.0, P_prev[3] = { 0.0, 0.0, 0.0 };
    compute_conserved_totals(w, w->state, &M_prev, &E_prev, P_prev);
    (void)E_prev;

    /* Trigger CoW private copy if shared before mutating */
    ulg_status_t ust = state_ensure_unique(w);
    if (ust != ULG_OK) return ust;

    /* Scratch destination buffer so a mid-step failure leaves committed state intact */
    ulg_state_buf_t* work_in  = state_buf_clone(w->state);
    ulg_state_buf_t* work_out = state_buf_alloc(w->cfg.max_particles);
    if (!work_in || !work_out) {
        state_buf_release(work_in);
        state_buf_release(work_out);
        return ULG_ERR_OOM;
    }

    const double sub_dt = dt / (double)substeps;
    double step_max_drift = 0.0;
    uint64_t staged_surrogate_calls = 0u;
    uint64_t staged_surrogate_fallbacks = 0u;

    for (uint32_t s_idx = 0u; s_idx < substeps; ++s_idx) {
        /* Optional live SbNN FNO surrogate gate */
        if (w->cfg.enable_sbnn_surrogate && work_in->count > 0u) {
            double surr_drift = 0.0;
            bool   surr_ok    = false;
            ulg_status_t sst = eval_sbnn_fno_surrogate_gate(w, work_in, &surr_drift, &surr_ok);
            if (sst != ULG_OK) {
                state_buf_release(work_in);
                state_buf_release(work_out);
                return sst;
            }
            staged_surrogate_calls++;
            if (!surr_ok) {
                staged_surrogate_fallbacks++;
                if (w->cfg.strict_conservation_fail) {
                    w->conservation_drift_rel = surr_drift;
                    w->rlvr_pass = 0u;
                    state_buf_release(work_in);
                    state_buf_release(work_out);
                    return ULG_ERR_CONSERVATION_DRIFT;
                }
                /* Fail-closed automatic fallback to exact f64 MLS-MPM below */
            }
        }

        ulg_status_t mst = mpm_substep_exact(
            w, work_in, work_out, &w->grid, sub_dt, NULL, NULL, NULL, NULL
        );
        if (mst != ULG_OK) {
            state_buf_release(work_in);
            state_buf_release(work_out);
            return mst;
        }

        ulg_status_t post_env = check_state_envelope(w, work_out);
        if (post_env != ULG_OK) {
            w->rlvr_pass = 0u;
            state_buf_release(work_in);
            state_buf_release(work_out);
            return post_env;
        }

        /* Swap buffers */
        ulg_state_buf_t* tmp = work_in;
        work_in  = work_out;
        work_out = tmp;
    }

    /* Conservation residual evaluation against baseline */
    double M1 = 0.0, E1 = 0.0, P1[3] = { 0.0, 0.0, 0.0 };
    compute_conserved_totals(w, work_in, &M1, &E1, P1);

    double rel_m = fabs(M1 - w->total_mass_0) / fmax(fabs(w->total_mass_0), 1e-30);
    double rel_e = fabs(E1 - w->total_energy_0) / fmax(fabs(w->total_energy_0), 1e-30);
    double dp_norm = sqrt(
        (P1[0] - w->total_mom_0[0]) * (P1[0] - w->total_mom_0[0]) +
        (P1[1] - w->total_mom_0[1]) * (P1[1] - w->total_mom_0[1]) +
        (P1[2] - w->total_mom_0[2]) * (P1[2] - w->total_mom_0[2])
    );
    double p0_norm = sqrt(
        w->total_mom_0[0] * w->total_mom_0[0] +
        w->total_mom_0[1] * w->total_mom_0[1] +
        w->total_mom_0[2] * w->total_mom_0[2]
    );
    double g_norm = sqrt(
        w->cfg.gravity[0] * w->cfg.gravity[0] +
        w->cfg.gravity[1] * w->cfg.gravity[1] +
        w->cfg.gravity[2] * w->cfg.gravity[2]
    );
    double rel_p = 0.0;
    if (g_norm > 0.0) {
        double P_exp[3] = {
            P_prev[0] + M_prev * w->cfg.gravity[0] * dt,
            P_prev[1] + M_prev * w->cfg.gravity[1] * dt,
            P_prev[2] + M_prev * w->cfg.gravity[2] * dt
        };
        double err_p = sqrt(
            (P1[0] - P_exp[0]) * (P1[0] - P_exp[0]) +
            (P1[1] - P_exp[1]) * (P1[1] - P_exp[1]) +
            (P1[2] - P_exp[2]) * (P1[2] - P_exp[2])
        );
        double p_exp_norm = sqrt(
            P_exp[0] * P_exp[0] +
            P_exp[1] * P_exp[1] +
            P_exp[2] * P_exp[2]
        );
        double impulse_norm = M_prev * g_norm * dt;
        double denom = fmax(fmax(p_exp_norm, impulse_norm), 1e-12);
        rel_p = err_p / denom;
    } else {
        rel_p = dp_norm / fmax(p0_norm, 1.0);
    }

    if (!isfinite(rel_m) || !isfinite(rel_e) || !isfinite(rel_p)) {
        w->rlvr_pass = 0u;
        state_buf_release(work_in);
        state_buf_release(work_out);
        return ULG_ERR_ENVELOPE_EXIT;
    }

    step_max_drift = fmax(rel_m, fmax(rel_e, rel_p));
    if (w->cfg.strict_conservation_fail && step_max_drift > w->cfg.conservation_tol) {
        w->conservation_drift_rel = step_max_drift;
        w->rlvr_pass = 0u;
        state_buf_release(work_in);
        state_buf_release(work_out);
        return ULG_ERR_CONSERVATION_DRIFT;
    }

    /* Commit stepped state */
    state_buf_release(w->state);
    w->state = work_in;
    state_buf_release(work_out);

    w->step                   += 1u;
    w->sim_time_s             += dt;
    w->conservation_drift_rel  = step_max_drift;
    w->surrogate_calls        += staged_surrogate_calls;
    w->surrogate_fallbacks    += staged_surrogate_fallbacks;
    w->rlvr_pass               = (step_max_drift <= w->cfg.conservation_tol) ? 1u : 0u;
    return ULG_OK;
}

/* ---- Native GPU Execution & Roofline Telemetry ---- */

static uint64_t ulg_monotonic_now_ns(void) {
    struct timespec ts;
    if (clock_gettime(CLOCK_MONOTONIC, &ts) != 0) {
        return 0u;
    }
    return (uint64_t)ts.tv_sec * 1000000000ull + (uint64_t)ts.tv_nsec;
}

ulg_status_t ulg_world_step_gpu_backend(
    ulg_world_t* w,
    ulg_gpu_backend_kind_t backend,
    uint32_t substeps,
    double dt,
    ulg_gpu_telemetry_t* out_telem
) {
    if (!w || !w->state || !isfinite(dt) || dt <= 0.0 || substeps == 0u) {
        return ULG_ERR_INVALID_ARG;
    }
    if ((uint32_t)backend >= 4u) {
        return ULG_ERR_INVALID_ARG;
    }

    if (backend == ULG_BACKEND_CPU_F64) {
        const uint64_t t0 = ulg_monotonic_now_ns();
        ulg_status_t st = ulg_world_step(w, dt, substeps);
        const uint64_t t1 = ulg_monotonic_now_ns();
        if (st != ULG_OK) return st;
        if (out_telem) {
            const uint64_t host_ns = (t1 > t0) ? (t1 - t0) : 1u;
            const uint64_t N = (uint64_t)w->state->count;
            const uint64_t G = (uint64_t)w->grid.num_nodes;
            const uint64_t flops = (2659ull * N + 133ull * G) * (uint64_t)substeps;
            const uint64_t bytes = (3580ull * N + 288ull * G) * (uint64_t)substeps;
            memset(out_telem, 0, sizeof(*out_telem));
            out_telem->backend_kind             = (uint32_t)ULG_BACKEND_CPU_F64;
            out_telem->zero_copy_unified_memory = 1u;
            out_telem->active_particles         = w->state->count;
            out_telem->substeps_executed        = substeps;
            out_telem->gpu_time_ns              = 0u;
            out_telem->host_time_ns             = host_ns;
            out_telem->flops_executed           = flops;
            out_telem->bytes_moved              = bytes;
            out_telem->achieved_gflops          = (double)flops / (double)host_ns;
            out_telem->achieved_gbps            = (double)bytes / (double)host_ns;
            snprintf(out_telem->device_name, sizeof(out_telem->device_name), "CPU-f64-MLS-MPM");
        }
        return ULG_OK;
    }

    /* Fail-closed pre-step envelope check */
    ulg_status_t est = check_state_envelope(w, w->state);
    if (est != ULG_OK) {
        w->rlvr_pass = 0u;
        return est;
    }

    if (!w->baseline_set) {
        compute_conserved_totals(w, w->state, &w->total_mass_0, &w->total_energy_0, w->total_mom_0);
        w->baseline_set = 1u;
    }

    double M_prev = 0.0, E_prev = 0.0, P_prev[3] = { 0.0, 0.0, 0.0 };
    compute_conserved_totals(w, w->state, &M_prev, &E_prev, P_prev);
    (void)E_prev;

    /* Candidate buffer so GPU failure or envelope exit leaves committed state intact */
    ulg_state_buf_t* cand = state_buf_clone(w->state);
    if (!cand) return ULG_ERR_OOM;

    ulg_gpu_step_desc_t desc;
    memset(&desc, 0, sizeof(desc));
    desc.grid_nx        = w->cfg.grid_nx;
    desc.grid_ny        = w->cfg.grid_ny;
    desc.grid_nz        = w->cfg.grid_nz;
    desc.substeps       = substeps;
    desc.domain_size    = w->cfg.domain_size;
    desc.dt             = dt;
    desc.gravity[0]     = w->cfg.gravity[0];
    desc.gravity[1]     = w->cfg.gravity[1];
    desc.gravity[2]     = w->cfg.gravity[2];
    desc.temp_ref_k     = w->cfg.temp_ref_k;
    desc.materials      = w->materials;
    desc.material_count = w->material_count;
    desc.particle_count = cand->count;
    desc.pos_x          = cand->pos_x;
    desc.pos_y          = cand->pos_y;
    desc.pos_z          = cand->pos_z;
    desc.vel_x          = cand->vel_x;
    desc.vel_y          = cand->vel_y;
    desc.vel_z          = cand->vel_z;
    desc.mass           = cand->mass;
    desc.enthalpy       = cand->enthalpy;
    desc.temperature    = cand->temperature;
    desc.J              = cand->J;
    desc.material_id    = cand->material_id;
    desc.apic_c         = cand->apic_c;

    ulg_status_t dst = ulg_gpu_dispatch_step(backend, &desc, out_telem);
    if (dst != ULG_OK) {
        state_buf_release(cand);
        return dst;
    }

    ulg_status_t post_env = check_state_envelope(w, cand);
    if (post_env != ULG_OK) {
        w->rlvr_pass = 0u;
        state_buf_release(cand);
        return post_env;
    }

    double M1 = 0.0, E1 = 0.0, P1[3] = { 0.0, 0.0, 0.0 };
    compute_conserved_totals(w, cand, &M1, &E1, P1);

    double rel_m = fabs(M1 - w->total_mass_0) / fmax(fabs(w->total_mass_0), 1e-30);
    double rel_e = fabs(E1 - w->total_energy_0) / fmax(fabs(w->total_energy_0), 1e-30);
    double dp_norm = sqrt(
        (P1[0] - w->total_mom_0[0]) * (P1[0] - w->total_mom_0[0]) +
        (P1[1] - w->total_mom_0[1]) * (P1[1] - w->total_mom_0[1]) +
        (P1[2] - w->total_mom_0[2]) * (P1[2] - w->total_mom_0[2])
    );
    double p0_norm = sqrt(
        w->total_mom_0[0] * w->total_mom_0[0] +
        w->total_mom_0[1] * w->total_mom_0[1] +
        w->total_mom_0[2] * w->total_mom_0[2]
    );
    double g_norm = sqrt(
        w->cfg.gravity[0] * w->cfg.gravity[0] +
        w->cfg.gravity[1] * w->cfg.gravity[1] +
        w->cfg.gravity[2] * w->cfg.gravity[2]
    );
    double rel_p = 0.0;
    if (g_norm > 0.0) {
        double P_exp[3] = {
            P_prev[0] + M_prev * w->cfg.gravity[0] * dt,
            P_prev[1] + M_prev * w->cfg.gravity[1] * dt,
            P_prev[2] + M_prev * w->cfg.gravity[2] * dt
        };
        double err_p = sqrt(
            (P1[0] - P_exp[0]) * (P1[0] - P_exp[0]) +
            (P1[1] - P_exp[1]) * (P1[1] - P_exp[1]) +
            (P1[2] - P_exp[2]) * (P1[2] - P_exp[2])
        );
        double p_exp_norm = sqrt(
            P_exp[0] * P_exp[0] +
            P_exp[1] * P_exp[1] +
            P_exp[2] * P_exp[2]
        );
        double impulse_norm = M_prev * g_norm * dt;
        double denom = fmax(fmax(p_exp_norm, impulse_norm), 1e-12);
        rel_p = err_p / denom;
    } else {
        rel_p = dp_norm / fmax(p0_norm, 1.0);
    }

    if (!isfinite(rel_m) || !isfinite(rel_e) || !isfinite(rel_p)) {
        w->rlvr_pass = 0u;
        state_buf_release(cand);
        return ULG_ERR_ENVELOPE_EXIT;
    }

    double step_max_drift = fmax(rel_m, fmax(rel_e, rel_p));
    if (w->cfg.strict_conservation_fail && step_max_drift > w->cfg.conservation_tol) {
        w->conservation_drift_rel = step_max_drift;
        w->rlvr_pass = 0u;
        state_buf_release(cand);
        return ULG_ERR_CONSERVATION_DRIFT;
    }

    state_buf_release(w->state);
    w->state = cand;

    w->step                   += 1u;
    w->sim_time_s             += dt;
    w->conservation_drift_rel  = step_max_drift;
    w->rlvr_pass               = (step_max_drift <= w->cfg.conservation_tol) ? 1u : 0u;
    return ULG_OK;
}

ulg_status_t ulg_world_step_gpu(
    ulg_world_t* w,
    uint32_t substeps,
    double dt,
    ulg_gpu_telemetry_t* out_telem
) {
    ulg_gpu_backend_kind_t backend = ulg_gpu_select_default_backend();
    if (backend == ULG_BACKEND_CPU_F64) {
        return ULG_ERR_UNAVAILABLE;
    }
    return ulg_world_step_gpu_backend(w, backend, substeps, dt, out_telem);
}

/* ---- O(1) Copy-on-Write World Fork & Restore ---- */

ulg_status_t ulg_world_fork(const ulg_world_t* src, ulg_world_t** out_fork) {
    if (!src || !src->state || !out_fork) return ULG_ERR_INVALID_ARG;
    *out_fork = NULL;

    ulg_world_t* f = (ulg_world_t*)calloc(1, sizeof(*f));
    if (!f) return ULG_ERR_OOM;

    f->cfg = src->cfg;
    size_t G = 0u;
    if (!compute_grid_nodes(src->cfg.grid_nx, src->cfg.grid_ny, src->cfg.grid_nz, &G)) {
        free(f);
        return ULG_ERR_INVALID_ARG;
    }
    ulg_status_t gst = grid_scratch_init(&f->grid, G);
    if (gst != ULG_OK) {
        free(f);
        return gst;
    }

    /* O(1) CoW refcounted sharing of particle buffers — zero particle bytes copied */
    state_buf_retain(src->state);
    f->state = src->state;

    memcpy(f->materials, src->materials, sizeof(f->materials));
    memcpy(f->mat_f64,   src->mat_f64,   sizeof(f->mat_f64));
    f->material_count               = src->material_count;
    f->moonlab_active               = src->moonlab_active;
    f->moonlab_qwz_chern            = src->moonlab_qwz_chern;
    f->moonlab_dmft_z               = src->moonlab_dmft_z;
    f->moonlab_superfluid_weight_ev = src->moonlab_superfluid_weight_ev;

    f->step                   = src->step;
    f->sim_time_s             = src->sim_time_s;
    f->total_mass_0           = src->total_mass_0;
    f->total_energy_0         = src->total_energy_0;
    f->total_mom_0[0]         = src->total_mom_0[0];
    f->total_mom_0[1]         = src->total_mom_0[1];
    f->total_mom_0[2]         = src->total_mom_0[2];
    f->baseline_set           = src->baseline_set;
    f->conservation_drift_rel = src->conservation_drift_rel;
    f->surrogate_calls        = src->surrogate_calls;
    f->surrogate_fallbacks    = src->surrogate_fallbacks;
    f->rlvr_pass              = src->rlvr_pass;

    ulg_status_t fst = init_world_fno(f);
    if (fst != ULG_OK) {
        grid_scratch_free(&f->grid);
        state_buf_release(f->state);
        free(f);
        return fst;
    }

    *out_fork = f;
    return ULG_OK;
}

int ulg_world_is_cow_shared(const ulg_world_t* w) {
    if (!w || !w->state) return 0;
    return (atomic_load_explicit(&w->state->refcount, memory_order_acquire) > 1u) ? 1 : 0;
}

ulg_status_t ulg_world_restore(ulg_world_t* dst, const ulg_world_t* snapshot) {
    if (!dst || !snapshot || !snapshot->state) return ULG_ERR_INVALID_ARG;
    if (dst == snapshot) return ULG_OK;

    /* Stage ALL fallible allocations (grid + FNO layers) BEFORE mutating dst! */
    int need_new_grid = (dst->cfg.grid_nx != snapshot->cfg.grid_nx ||
                         dst->cfg.grid_ny != snapshot->cfg.grid_ny ||
                         dst->cfg.grid_nz != snapshot->cfg.grid_nz);
    ulg_grid_scratch_t new_grid;
    memset(&new_grid, 0, sizeof(new_grid));
    if (need_new_grid) {
        size_t G = 0u;
        if (!compute_grid_nodes(snapshot->cfg.grid_nx, snapshot->cfg.grid_ny, snapshot->cfg.grid_nz, &G)) {
            return ULG_ERR_INVALID_ARG;
        }
        ulg_status_t gst = grid_scratch_init(&new_grid, G);
        if (gst != ULG_OK) return gst;
    }

    fno_layer_t* new_fno_rho   = NULL;
    fno_layer_t* new_fno_mom_x = NULL;
    fno_layer_t* new_fno_enth  = NULL;
    ulg_status_t fst = stage_world_fno(&snapshot->cfg, &new_fno_rho, &new_fno_mom_x, &new_fno_enth);
    if (fst != ULG_OK) {
        if (need_new_grid) grid_scratch_free(&new_grid);
        return fst;
    }

    /* Commit atomically (infallible from this point onward) */
    if (need_new_grid) {
        grid_scratch_free(&dst->grid);
        dst->grid = new_grid;
    }

    fno_layer_free(dst->fno_rho);
    fno_layer_free(dst->fno_mom_x);
    fno_layer_free(dst->fno_enth);
    dst->fno_rho   = new_fno_rho;
    dst->fno_mom_x = new_fno_mom_x;
    dst->fno_enth  = new_fno_enth;

    state_buf_retain(snapshot->state);
    state_buf_release(dst->state);
    dst->state = snapshot->state;

    dst->cfg = snapshot->cfg;
    memcpy(dst->materials, snapshot->materials, sizeof(dst->materials));
    memcpy(dst->mat_f64,   snapshot->mat_f64,   sizeof(dst->mat_f64));
    dst->material_count               = snapshot->material_count;
    dst->moonlab_active               = snapshot->moonlab_active;
    dst->moonlab_qwz_chern            = snapshot->moonlab_qwz_chern;
    dst->moonlab_dmft_z               = snapshot->moonlab_dmft_z;
    dst->moonlab_superfluid_weight_ev = snapshot->moonlab_superfluid_weight_ev;

    dst->step                   = snapshot->step;
    dst->sim_time_s             = snapshot->sim_time_s;
    dst->total_mass_0           = snapshot->total_mass_0;
    dst->total_energy_0         = snapshot->total_energy_0;
    dst->total_mom_0[0]         = snapshot->total_mom_0[0];
    dst->total_mom_0[1]         = snapshot->total_mom_0[1];
    dst->total_mom_0[2]         = snapshot->total_mom_0[2];
    dst->baseline_set           = snapshot->baseline_set;
    dst->conservation_drift_rel = snapshot->conservation_drift_rel;
    dst->surrogate_calls        = snapshot->surrogate_calls;
    dst->surrogate_fallbacks    = snapshot->surrogate_fallbacks;
    dst->rlvr_pass              = snapshot->rlvr_pass;

    return ULG_OK;
}

/* ---- Quadratic B-Spline Spatial Field Query ---- */

static double bspline_n2_kernel(double u) {
    double a = fabs(u);
    if (a < 0.5) {
        return 0.75 - a * a;
    }
    if (a < 1.5) {
        double t = 1.5 - a;
        return 0.5 * t * t;
    }
    return 0.0;
}

ulg_status_t ulg_world_query_field(
    const ulg_world_t* w,
    double x,
    double y,
    double z,
    ulg_field_sample_t* out
) {
    if (!w || !w->state || !out || !isfinite(x) || !isfinite(y) || !isfinite(z)) {
        return ULG_ERR_INVALID_ARG;
    }
    const double L = w->cfg.domain_size;
    if (x < 0.0 || x > L || y < 0.0 || y > L || z < 0.0 || z > L) {
        return ULG_ERR_INVALID_ARG;
    }

    memset(out, 0, sizeof(*out));
    const double dx = L / (double)w->cfg.grid_nx;
    const double dy = L / (double)w->cfg.grid_ny;
    const double dz = L / (double)w->cfg.grid_nz;
    const double cell_vol = dx * dy * dz;
    const ulg_state_buf_t* s = w->state;

    double w_sum  = 0.0;
    double wm_sum = 0.0;
    double vx_acc = 0.0, vy_acc = 0.0, vz_acc = 0.0;
    double p_acc  = 0.0;
    double T_acc  = 0.0;
    double h_acc  = 0.0;
    double mf_acc = 0.0;

    for (uint32_t p = 0u; p < s->count; ++p) {
        double wx = bspline_n2_kernel((x - s->pos_x[p]) / dx);
        if (wx == 0.0) continue;
        double wy = bspline_n2_kernel((y - s->pos_y[p]) / dy);
        if (wy == 0.0) continue;
        double wz = bspline_n2_kernel((z - s->pos_z[p]) / dz);
        if (wz == 0.0) continue;

        double W  = wx * wy * wz;
        double wm = W * s->mass[p];
        const ulg_mat_f64_t* mat = &w->mat_f64[s->material_id[p]];
        double Jp = s->J[p];
        double P_iso = mat->k_vol * (Jp - 1.0) * Jp;
        double mf    = stefan_melt_fraction(s->enthalpy[p], mat);

        w_sum  += W;
        wm_sum += wm;
        vx_acc += wm * s->vel_x[p];
        vy_acc += wm * s->vel_y[p];
        vz_acc += wm * s->vel_z[p];
        p_acc  += wm * P_iso;
        T_acc  += wm * s->temperature[p];
        h_acc  += wm * s->enthalpy[p];
        mf_acc += wm * mf;
    }

    out->weight_sum = w_sum;
    out->density    = wm_sum / cell_vol;
    if (wm_sum > 1e-30) {
        double inv = 1.0 / wm_sum;
        out->vel_x         = vx_acc * inv;
        out->vel_y         = vy_acc * inv;
        out->vel_z         = vz_acc * inv;
        out->pressure      = p_acc  * inv;
        out->temperature   = T_acc  * inv;
        out->enthalpy      = h_acc  * inv;
        out->melt_fraction = mf_acc * inv;
    }
    return ULG_OK;
}

/* ---- Exact Reverse-Mode Adjoint / Sensitivity Step (Eshkol Symbolic AD) ---- */

ulg_status_t ulg_world_adjoint_step(
    const ulg_world_t* w,
    const double* dL_dpos,
    const double* dL_dvel,
    double dt,
    ulg_adjoint_grad_t* out_grad
) {
    if (!w || !w->state || !out_grad || !isfinite(dt) || dt <= 0.0) {
        return ULG_ERR_INVALID_ARG;
    }
    if (w->state->count > 0u && (!dL_dpos || !dL_dvel)) {
        return ULG_ERR_INVALID_ARG;
    }
    const size_t n_grad_elems = (size_t)w->state->count * 3u;
    for (size_t i = 0u; i < n_grad_elems; ++i) {
        if (!isfinite(dL_dpos[i]) || !isfinite(dL_dvel[i])) {
            return ULG_ERR_INVALID_ARG;
        }
    }

    const ulg_state_buf_t* s = w->state;
    const uint32_t N  = s->count;
    const uint32_t nx = w->cfg.grid_nx;
    const uint32_t ny = w->cfg.grid_ny;
    const uint32_t nz = w->cfg.grid_nz;
    size_t G = 0u;
    if (!compute_grid_nodes(nx, ny, nz, &G)) {
        return ULG_ERR_INVALID_ARG;
    }
    const double dx   = w->cfg.domain_size / (double)nx;
    const double dy   = w->cfg.domain_size / (double)ny;
    const double dz   = w->cfg.domain_size / (double)nz;
    const double m_eps = 1e-18;

    out_grad->dL_dk_vol     = 0.0;
    out_grad->dL_dmu_shear  = 0.0;
    out_grad->dL_dk_thermal = 0.0;
    out_grad->dL_dpos_0[0]  = 0.0;
    out_grad->dL_dpos_0[1]  = 0.0;
    out_grad->dL_dpos_0[2]  = 0.0;
    out_grad->dL_dJ_0       = 0.0;
    out_grad->dP_dJ_0       = 0.0;

    if (N == 0u) return ULG_OK;

    ulg_status_t env = check_state_envelope(w, s);
    if (env != ULG_OK) return env;

    /* Exact symbolic derivative dP/dJ = k_vol * (2*J - 1) on particle 0 */
    {
        const ulg_mat_f64_t* m0 = &w->mat_f64[s->material_id[0]];
        out_grad->dP_dJ_0 = m0->k_vol * (2.0 * s->J[0] - 1.0);
    }

    /* Forward tape on local scratch so `w` remains strictly const & thread-safe */
    ulg_grid_scratch_t g;
    ulg_status_t gst = grid_scratch_init(&g, G);
    if (gst != ULG_OK) return gst;

    double* T_new     = (double*)calloc((size_t)N, sizeof(double));
    double* dT_dh     = (double*)calloc((size_t)N, sizeof(double));
    double* devD_all  = (double*)calloc((size_t)N * 9u, sizeof(double));
    double* tau_all   = (double*)calloc((size_t)N * 9u, sizeof(double));

    double* bar_gv1    = (double*)calloc(G * 3u, sizeof(double));
    double* bar_gv0    = (double*)calloc(G * 3u, sizeof(double));
    double* bar_gf     = (double*)calloc(G * 3u, sizeof(double));
    double* bar_gm     = (double*)calloc(G, sizeof(double));
    double* bar_gdH    = (double*)calloc(G, sizeof(double));
    double* bar_gT     = (double*)calloc(G, sizeof(double));
    double* bar_ggam   = (double*)calloc(G, sizeof(double));
    double* bar_gcp    = (double*)calloc(G, sizeof(double));
    double* bar_gp     = (double*)calloc(G * 3u, sizeof(double));
    double* bar_gTnum  = (double*)calloc(G, sizeof(double));
    double* bar_ggamnum = (double*)calloc(G, sizeof(double));
    double* bar_gcpnum = (double*)calloc(G, sizeof(double));

    double* bar_x    = (double*)calloc((size_t)N * 3u, sizeof(double));
    double* bar_v    = (double*)calloc((size_t)N * 3u, sizeof(double));
    double* bar_J    = (double*)calloc((size_t)N, sizeof(double));
    double* bar_Tnew = (double*)calloc((size_t)N, sizeof(double));

    if (!T_new || !dT_dh || !devD_all || !tau_all ||
        !bar_gv1 || !bar_gv0 || !bar_gf || !bar_gm || !bar_gdH ||
        !bar_gT || !bar_ggam || !bar_gcp || !bar_gp || !bar_gTnum ||
        !bar_ggamnum || !bar_gcpnum || !bar_x || !bar_v || !bar_J || !bar_Tnew) {
        free(T_new); free(dT_dh); free(devD_all); free(tau_all);
        free(bar_gv1); free(bar_gv0); free(bar_gf); free(bar_gm); free(bar_gdH);
        free(bar_gT); free(bar_ggam); free(bar_gcp); free(bar_gp); free(bar_gTnum);
        free(bar_ggamnum); free(bar_gcpnum);
        free(bar_x); free(bar_v); free(bar_J); free(bar_Tnew);
        grid_scratch_free(&g);
        return ULG_ERR_OOM;
    }

    /* Forward pass (Stages 1..5) populating grid & per-particle tape */
    ulg_status_t fst = mpm_substep_exact(
        w, s, NULL, &g, dt, T_new, dT_dh, devD_all, tau_all
    );
    if (fst != ULG_OK) {
        free(T_new); free(dT_dh); free(devD_all); free(tau_all);
        free(bar_gv1); free(bar_gv0); free(bar_gf); free(bar_gm); free(bar_gdH);
        free(bar_gT); free(bar_ggam); free(bar_gcp); free(bar_gp); free(bar_gTnum);
        free(bar_ggamnum); free(bar_gcpnum);
        free(bar_x); free(bar_v); free(bar_J); free(bar_Tnew);
        grid_scratch_free(&g);
        return fst;
    }

    /* Backward Stage 6: Mechanical G2P & advection */
    for (uint32_t p = 0u; p < N; ++p) {
        ulg_bspline_1d_t bx, by, bz;
        eval_bspline_1d(s->pos_x[p], dx, nx, &bx);
        eval_bspline_1d(s->pos_y[p], dy, ny, &by);
        eval_bspline_1d(s->pos_z[p], dz, nz, &bz);

        double dxp[3] = {
            dL_dpos[3u * p + 0],
            dL_dpos[3u * p + 1],
            dL_dpos[3u * p + 2]
        };
        double bv[3] = {
            dL_dvel[3u * p + 0] + dt * dxp[0],
            dL_dvel[3u * p + 1] + dt * dxp[1],
            dL_dvel[3u * p + 2] + dt * dxp[2]
        };

        bar_x[3u * p + 0] += dxp[0];
        bar_x[3u * p + 1] += dxp[1];
        bar_x[3u * p + 2] += dxp[2];

        for (int a = 0; a < 3; ++a) {
            for (int b = 0; b < 3; ++b) {
                for (int c = 0; c < 3; ++c) {
                    size_t idx = grid_idx(bx.base + a, by.base + b, bz.base + c, ny, nz);
                    double w_ip = bx.w[a] * by.w[b] * bz.w[c];
                    double gx   = bx.dw[a] * by.w[b] * bz.w[c];
                    double gy   = bx.w[a] * by.dw[b] * bz.w[c];
                    double gz   = bx.w[a] * by.w[b] * bz.dw[c];

                    bar_gv1[3u * idx + 0] += w_ip * bv[0];
                    bar_gv1[3u * idx + 1] += w_ip * bv[1];
                    bar_gv1[3u * idx + 2] += w_ip * bv[2];

                    double bw = g.gv1[3u * idx + 0] * bv[0] +
                                g.gv1[3u * idx + 1] * bv[1] +
                                g.gv1[3u * idx + 2] * bv[2];
                    bar_x[3u * p + 0] += bw * gx;
                    bar_x[3u * p + 1] += bw * gy;
                    bar_x[3u * p + 2] += bw * gz;
                }
            }
        }
    }

    /* Backward Stage 5: Grid velocity update & boundary clamp */
    for (size_t i = 0u; i < G; ++i) {
        if (g.gm[i] <= m_eps) continue;
        double inv_m  = 1.0 / g.gm[i];
        double inv_m2 = inv_m * inv_m;
        for (int d = 0; d < 3; ++d) {
            if (g.bc_clamped[3u * i + (size_t)d]) {
                bar_gv1[3u * i + (size_t)d] = 0.0;
            }
            double bg = bar_gv1[3u * i + (size_t)d];
            bar_gv0[3u * i + (size_t)d] += bg;
            bar_gf[3u * i + (size_t)d]  += dt * inv_m * bg;
            bar_gm[i]                   -= dt * g.gf[3u * i + (size_t)d] * inv_m2 * bg;
        }
    }

    /* Backward Stage 4: Force scatter, thermo-elastic stress, strain-rate L_p */
    double dL_dk_vol    = 0.0;
    double dL_dmu_shear = 0.0;

    for (uint32_t p = 0u; p < N; ++p) {
        const uint32_t mid = s->material_id[p];
        const ulg_mat_f64_t* mat = &w->mat_f64[mid];
        const double V0 = s->mass[p] / mat->rho0;
        const double* tau  = &tau_all[(size_t)p * 9u];
        const double* devD = &devD_all[(size_t)p * 9u];

        ulg_bspline_1d_t bx, by, bz;
        eval_bspline_1d(s->pos_x[p], dx, nx, &bx);
        eval_bspline_1d(s->pos_y[p], dy, ny, &by);
        eval_bspline_1d(s->pos_z[p], dz, nz, &bz);

        double bar_tau[3][3] = { {0.0, 0.0, 0.0}, {0.0, 0.0, 0.0}, {0.0, 0.0, 0.0} };

        for (int a = 0; a < 3; ++a) {
            for (int b = 0; b < 3; ++b) {
                for (int c = 0; c < 3; ++c) {
                    size_t idx = grid_idx(bx.base + a, by.base + b, bz.base + c, ny, nz);
                    double gx = bx.phi[a] * by.w[b] * bz.w[c];
                    double gy = bx.w[a] * by.phi[b] * bz.w[c];
                    double gz = bx.w[a] * by.w[b] * bz.phi[c];
                    double bgf[3] = {
                        bar_gf[3u * idx + 0],
                        bar_gf[3u * idx + 1],
                        bar_gf[3u * idx + 2]
                    };
                    double gvec[3] = { gx, gy, gz };

                    for (int r = 0; r < 3; ++r) {
                        for (int col = 0; col < 3; ++col) {
                            bar_tau[r][col] -= V0 * bgf[r] * gvec[col];
                        }
                    }

                    /* Backprop into MLS-MPM affine gradient vector gvec -> bar_x */
                    double bar_g[3];
                    for (int col = 0; col < 3; ++col) {
                        bar_g[col] = -V0 * (
                            bgf[0] * tau[0 * 3 + col] +
                            bgf[1] * tau[1 * 3 + col] +
                            bgf[2] * tau[2 * 3 + col]
                        );
                    }
                    double dgx_dx = bx.dphi[a] * by.w[b]    * bz.w[c];
                    double dgx_dy = bx.phi[a]  * by.dw[b]   * bz.w[c];
                    double dgx_dz = bx.phi[a]  * by.w[b]    * bz.dw[c];
                    double dgy_dx = bx.dw[a]   * by.phi[b]  * bz.w[c];
                    double dgy_dy = bx.w[a]    * by.dphi[b] * bz.w[c];
                    double dgy_dz = bx.w[a]    * by.phi[b]  * bz.dw[c];
                    double dgz_dx = bx.dw[a]   * by.w[b]    * bz.phi[c];
                    double dgz_dy = bx.w[a]    * by.dw[b]   * bz.phi[c];
                    double dgz_dz = bx.w[a]    * by.w[b]    * bz.dphi[c];

                    bar_x[3u * p + 0] += bar_g[0] * dgx_dx + bar_g[1] * dgy_dx + bar_g[2] * dgz_dx;
                    bar_x[3u * p + 1] += bar_g[0] * dgx_dy + bar_g[1] * dgy_dy + bar_g[2] * dgz_dy;
                    bar_x[3u * p + 2] += bar_g[0] * dgx_dz + bar_g[1] * dgy_dz + bar_g[2] * dgz_dz;
                }
            }
        }

        const double bar_P = bar_tau[0][0] + bar_tau[1][1] + bar_tau[2][2];
        const double Jp    = s->J[p];
        const double dT_ref = T_new[p] - w->cfg.temp_ref_k;

        /* Exact symbolic derivative dP_iso/dJ = k_vol * (2*J - 1) */
        const double dP_iso_dJ = mat->k_vol * (2.0 * Jp - 1.0);
        const double dP_th_dJ  = -3.0 * mat->k_vol * mat->alpha_th * dT_ref;
        bar_J[p]    = bar_P * (dP_iso_dJ + dP_th_dJ);
        bar_Tnew[p] = bar_P * (-3.0 * mat->k_vol * mat->alpha_th * Jp);

        if (mid == 0u) {
            dL_dk_vol += bar_P * ((Jp - 1.0) * Jp - 3.0 * mat->alpha_th * dT_ref * Jp);
            double inner = 0.0;
            for (int r = 0; r < 3; ++r) {
                for (int col = 0; col < 3; ++col) {
                    inner += bar_tau[r][col] * devD[r * 3 + col];
                }
            }
            dL_dmu_shear += 2.0 * dt * inner;
        }

        /* Backprop deviatoric shear stress -> devD -> D -> L -> gv0 & x */
        double shear_coeff = 2.0 * mat->mu_shear * dt;
        double bar_devD[3][3];
        for (int r = 0; r < 3; ++r) {
            for (int col = 0; col < 3; ++col) {
                bar_devD[r][col] = shear_coeff * bar_tau[r][col];
            }
        }
        double tr_bdev = bar_devD[0][0] + bar_devD[1][1] + bar_devD[2][2];
        double bar_D[3][3];
        for (int r = 0; r < 3; ++r) {
            for (int col = 0; col < 3; ++col) {
                bar_D[r][col] = bar_devD[r][col] - ((r == col) ? (tr_bdev / 3.0) : 0.0);
            }
        }
        double bar_L[3][3];
        for (int r = 0; r < 3; ++r) {
            for (int col = 0; col < 3; ++col) {
                bar_L[r][col] = 0.5 * (bar_D[r][col] + bar_D[col][r]);
            }
        }

        for (int a = 0; a < 3; ++a) {
            for (int b = 0; b < 3; ++b) {
                for (int c = 0; c < 3; ++c) {
                    size_t idx = grid_idx(bx.base + a, by.base + b, bz.base + c, ny, nz);
                    double gx = bx.phi[a] * by.w[b] * bz.w[c];
                    double gy = bx.w[a] * by.phi[b] * bz.w[c];
                    double gz = bx.w[a] * by.w[b] * bz.phi[c];

                    for (int r = 0; r < 3; ++r) {
                        bar_gv0[3u * idx + (size_t)r] +=
                            bar_L[r][0] * gx + bar_L[r][1] * gy + bar_L[r][2] * gz;
                    }

                    double v0[3] = {
                        g.gv0[3u * idx + 0],
                        g.gv0[3u * idx + 1],
                        g.gv0[3u * idx + 2]
                    };
                    double bar_g[3];
                    for (int col = 0; col < 3; ++col) {
                        bar_g[col] = bar_L[0][col] * v0[0] +
                                     bar_L[1][col] * v0[1] +
                                     bar_L[2][col] * v0[2];
                    }
                    double dgx_dx = bx.dphi[a] * by.w[b]    * bz.w[c];
                    double dgx_dy = bx.phi[a]  * by.dw[b]   * bz.w[c];
                    double dgx_dz = bx.phi[a]  * by.w[b]    * bz.dw[c];
                    double dgy_dx = bx.dw[a]   * by.phi[b]  * bz.w[c];
                    double dgy_dy = bx.w[a]    * by.dphi[b] * bz.w[c];
                    double dgy_dz = bx.w[a]    * by.phi[b]  * bz.dw[c];
                    double dgz_dx = bx.dw[a]   * by.w[b]    * bz.phi[c];
                    double dgz_dy = bx.w[a]    * by.dw[b]   * bz.phi[c];
                    double dgz_dz = bx.w[a]    * by.w[b]    * bz.dphi[c];

                    bar_x[3u * p + 0] += bar_g[0] * dgx_dx + bar_g[1] * dgy_dx + bar_g[2] * dgz_dx;
                    bar_x[3u * p + 1] += bar_g[0] * dgx_dy + bar_g[1] * dgy_dy + bar_g[2] * dgz_dy;
                    bar_x[3u * p + 2] += bar_g[0] * dgx_dz + bar_g[1] * dgy_dz + bar_g[2] * dgz_dz;
                }
            }
        }
    }

    /* Backward Stage 3: Stefan temperature & Thermal G2P */
    for (uint32_t p = 0u; p < N; ++p) {
        double bar_h = bar_Tnew[p] * dT_dh[p];
        if (bar_h == 0.0) continue;

        ulg_bspline_1d_t bx, by, bz;
        eval_bspline_1d(s->pos_x[p], dx, nx, &bx);
        eval_bspline_1d(s->pos_y[p], dy, ny, &by);
        eval_bspline_1d(s->pos_z[p], dz, nz, &bz);

        for (int a = 0; a < 3; ++a) {
            for (int b = 0; b < 3; ++b) {
                for (int c = 0; c < 3; ++c) {
                    size_t idx = grid_idx(bx.base + a, by.base + b, bz.base + c, ny, nz);
                    if (g.gm[idx] <= m_eps) continue;
                    double w_ip   = bx.w[a] * by.w[b] * bz.w[c];
                    double gx     = bx.dw[a] * by.w[b] * bz.w[c];
                    double gy     = bx.w[a] * by.dw[b] * bz.w[c];
                    double gz     = bx.w[a] * by.w[b] * bz.dw[c];
                    double inv_m  = 1.0 / g.gm[idx];
                    double dH_m   = g.gdH[idx] * inv_m;

                    bar_gdH[idx] += w_ip * inv_m * bar_h;
                    bar_gm[idx]  -= w_ip * dH_m * inv_m * bar_h;

                    double bw = dH_m * bar_h;
                    bar_x[3u * p + 0] += bw * gx;
                    bar_x[3u * p + 1] += bw * gy;
                    bar_x[3u * p + 2] += bw * gz;
                }
            }
        }
    }

    /* Backward Stage 2: Conservative Grid Fourier Conduction */
    const double d_axis[3] = { dx, dy, dz };
    for (uint32_t ix = 0u; ix < nx; ++ix) {
        for (uint32_t iy = 0u; iy < ny; ++iy) {
            for (uint32_t iz = 0u; iz < nz; ++iz) {
                size_t i = grid_idx((int)ix, (int)iy, (int)iz, ny, nz);
                if (g.gm[i] <= m_eps) continue;

                for (int ax = 0; ax < 3; ++ax) {
                    uint32_t jx = ix + (uint32_t)(ax == 0);
                    uint32_t jy = iy + (uint32_t)(ax == 1);
                    uint32_t jz = iz + (uint32_t)(ax == 2);
                    if (jx >= nx || jy >= ny || jz >= nz) continue;
                    size_t j = grid_idx((int)jx, (int)jy, (int)jz, ny, nz);
                    if (g.gm[j] <= m_eps) continue;

                    double bar_q = bar_gdH[i] - bar_gdH[j];
                    if (bar_q == 0.0) continue;

                    double mi = g.gm[i];
                    double mj = g.gm[j];
                    double ms = mi + mj;
                    double mbar = (2.0 * mi * mj) / ms;
                    double dmbar_dmi = (2.0 * mj * mj) / (ms * ms);
                    double dmbar_dmj = (2.0 * mi * mi) / (ms * ms);
                    double gam_avg = 0.5 * (g.ggam[i] + g.ggam[j]);
                    double cp_avg  = 0.5 * (g.gcp[i] + g.gcp[j]);
                    double h2 = d_axis[ax] * d_axis[ax];
                    double alpha_raw = (cp_avg > 1e-12) ? ((gam_avg * dt) / (cp_avg * h2)) : 0.0;
                    double dT = g.gT[j] - g.gT[i];

                    if (alpha_raw <= 0.15) {
                        double coeff = dt / h2;
                        double bar_gam_avg = bar_q * coeff * mbar * dT;
                        bar_ggam[i] += 0.5 * bar_gam_avg;
                        bar_ggam[j] += 0.5 * bar_gam_avg;
                        double bar_mbar = bar_q * coeff * gam_avg * dT;
                        bar_gm[i] += bar_mbar * dmbar_dmi;
                        bar_gm[j] += bar_mbar * dmbar_dmj;
                        double bar_dT = bar_q * coeff * gam_avg * mbar;
                        bar_gT[j] += bar_dT;
                        bar_gT[i] -= bar_dT;
                    } else {
                        double bar_cp_avg = bar_q * 0.15 * mbar * dT;
                        bar_gcp[i] += 0.5 * bar_cp_avg;
                        bar_gcp[j] += 0.5 * bar_cp_avg;
                        double bar_mbar = bar_q * 0.15 * cp_avg * dT;
                        bar_gm[i] += bar_mbar * dmbar_dmi;
                        bar_gm[j] += bar_mbar * dmbar_dmj;
                        double bar_dT = bar_q * 0.15 * cp_avg * mbar;
                        bar_gT[j] += bar_dT;
                        bar_gT[i] -= bar_dT;
                    }
                }
            }
        }
    }

    /* Backward Stage 1: Grid normalizations & P2G scatter */
    for (size_t i = 0u; i < G; ++i) {
        if (g.gm[i] <= m_eps) continue;
        double inv_m = 1.0 / g.gm[i];
        for (int d = 0; d < 3; ++d) {
            bar_gp[3u * i + (size_t)d] = bar_gv0[3u * i + (size_t)d] * inv_m;
            bar_gm[i] -= bar_gv0[3u * i + (size_t)d] * g.gv0[3u * i + (size_t)d] * inv_m;
        }
        bar_gTnum[i]   = bar_gT[i] * inv_m;
        bar_gm[i]     -= bar_gT[i] * g.gT[i] * inv_m;
        bar_ggamnum[i] = bar_ggam[i] * inv_m;
        bar_gm[i]     -= bar_ggam[i] * g.ggam[i] * inv_m;
        bar_gcpnum[i]  = bar_gcp[i] * inv_m;
        bar_gm[i]     -= bar_gcp[i] * g.gcp[i] * inv_m;
    }

    double dL_dk_thermal = 0.0;
    for (uint32_t p = 0u; p < N; ++p) {
        const uint32_t mid = s->material_id[p];
        const ulg_mat_f64_t* mat = &w->mat_f64[mid];
        ulg_bspline_1d_t bx, by, bz;
        eval_bspline_1d(s->pos_x[p], dx, nx, &bx);
        eval_bspline_1d(s->pos_y[p], dy, ny, &by);
        eval_bspline_1d(s->pos_z[p], dz, nz, &bz);

        const double mp   = s->mass[p];
        const double vx   = s->vel_x[p];
        const double vy   = s->vel_y[p];
        const double vz   = s->vel_z[p];
        const double Tp   = s->temperature[p];
        const double gamp = mat->k_th / mat->rho0;
        const double cpp  = mat->cp;

        for (int a = 0; a < 3; ++a) {
            for (int b = 0; b < 3; ++b) {
                for (int c = 0; c < 3; ++c) {
                    size_t idx = grid_idx(bx.base + a, by.base + b, bz.base + c, ny, nz);
                    double w_ip = bx.w[a] * by.w[b] * bz.w[c];
                    double gx   = bx.dw[a] * by.w[b] * bz.w[c];
                    double gy   = bx.w[a] * by.dw[b] * bz.w[c];
                    double gz   = bx.w[a] * by.w[b] * bz.dw[c];

                    double bar_wm = bar_gm[idx] +
                                    bar_gp[3u * idx + 0] * vx +
                                    bar_gp[3u * idx + 1] * vy +
                                    bar_gp[3u * idx + 2] * vz +
                                    bar_gTnum[idx] * Tp +
                                    bar_ggamnum[idx] * gamp +
                                    bar_gcpnum[idx] * cpp;
                    double bw = bar_wm * mp;
                    bar_x[3u * p + 0] += bw * gx;
                    bar_x[3u * p + 1] += bw * gy;
                    bar_x[3u * p + 2] += bw * gz;

                    bar_v[3u * p + 0] += bar_gp[3u * idx + 0] * w_ip * mp;
                    bar_v[3u * p + 1] += bar_gp[3u * idx + 1] * w_ip * mp;
                    bar_v[3u * p + 2] += bar_gp[3u * idx + 2] * w_ip * mp;

                    if (mid == 0u) {
                        dL_dk_thermal += bar_ggamnum[idx] * w_ip * mp / mat->rho0;
                    }
                }
            }
        }
    }

    out_grad->dL_dk_vol     = dL_dk_vol;
    out_grad->dL_dmu_shear  = dL_dmu_shear;
    out_grad->dL_dk_thermal = dL_dk_thermal;
    out_grad->dL_dpos_0[0]  = bar_x[0];
    out_grad->dL_dpos_0[1]  = bar_x[1];
    out_grad->dL_dpos_0[2]  = bar_x[2];
    out_grad->dL_dJ_0       = bar_J[0];

    if (out_grad->dL_dpos_all) {
        memcpy(out_grad->dL_dpos_all, bar_x, (size_t)N * 3u * sizeof(double));
    }
    if (out_grad->dL_dvel_all) {
        memcpy(out_grad->dL_dvel_all, bar_v, (size_t)N * 3u * sizeof(double));
    }
    if (out_grad->dL_dJ_all) {
        memcpy(out_grad->dL_dJ_all, bar_J, (size_t)N * sizeof(double));
    }

    free(T_new); free(dT_dh); free(devD_all); free(tau_all);
    free(bar_gv1); free(bar_gv0); free(bar_gf); free(bar_gm); free(bar_gdH);
    free(bar_gT); free(bar_ggam); free(bar_gcp); free(bar_gp); free(bar_gTnum);
    free(bar_ggamnum); free(bar_gcpnum);
    free(bar_x); free(bar_v); free(bar_J); free(bar_Tnew);
    grid_scratch_free(&g);
    return ULG_OK;
}

/* ---- Deterministic Binary Checkpoint Save / Load with TensorCore SHA-256 ---- */

typedef struct ulg_ckpt_meta_t {
    ulg_world_config_t cfg;
    uint64_t           step;
    double             sim_time_s;
    double             total_mass_0;
    double             total_energy_0;
    double             total_mom_0[3];
    uint32_t           baseline_set;
    uint32_t           rlvr_pass;
    double             conservation_drift_rel;
    uint64_t           surrogate_calls;
    uint64_t           surrogate_fallbacks;
    uint32_t           material_count;
    uint32_t           moonlab_active;
    int32_t            moonlab_qwz_chern;
    uint32_t           particle_count;
    double             moonlab_dmft_z;
    double             moonlab_superfluid_weight_ev;
    UlgUnifiedMatRow   materials[ULG_MAX_MATERIALS];
    ulg_mat_f64_t      mat_f64[ULG_MAX_MATERIALS];
} ulg_ckpt_meta_t;

static int ct_memcmp_32(const uint8_t a[32], const uint8_t b[32]) {
    uint8_t diff = 0u;
    for (size_t i = 0u; i < 32u; ++i) {
        diff |= (uint8_t)(a[i] ^ b[i]);
    }
    return (int)diff;
}

ulg_status_t ulg_world_checkpoint_save(const ulg_world_t* w, const char* path) {
    if (!w || !w->state || !path || path[0] == '\0') {
        return ULG_ERR_INVALID_ARG;
    }

    const ulg_state_buf_t* s = w->state;
    const size_t n = (size_t)s->count;
    const size_t per_particle_bytes = 10u * sizeof(double) + sizeof(uint32_t) + 9u * sizeof(double);
    size_t particle_bytes = 0u;
    size_t payload_bytes = 0u;
    if (!mul_size_t(n, per_particle_bytes, &particle_bytes) ||
        !add_size_t(sizeof(ulg_ckpt_meta_t), particle_bytes, &payload_bytes)) {
        return ULG_ERR_INVALID_ARG;
    }

    uint8_t* payload = (uint8_t*)calloc(1, payload_bytes);
    if (!payload) return ULG_ERR_OOM;

    ulg_ckpt_meta_t meta;
    memset(&meta, 0, sizeof(meta));
    meta.cfg                          = w->cfg;
    meta.step                         = w->step;
    meta.sim_time_s                   = w->sim_time_s;
    meta.total_mass_0                 = w->total_mass_0;
    meta.total_energy_0               = w->total_energy_0;
    meta.total_mom_0[0]               = w->total_mom_0[0];
    meta.total_mom_0[1]               = w->total_mom_0[1];
    meta.total_mom_0[2]               = w->total_mom_0[2];
    meta.baseline_set                 = w->baseline_set;
    meta.rlvr_pass                    = w->rlvr_pass;
    meta.conservation_drift_rel       = w->conservation_drift_rel;
    meta.surrogate_calls              = w->surrogate_calls;
    meta.surrogate_fallbacks          = w->surrogate_fallbacks;
    meta.material_count               = w->material_count;
    meta.moonlab_active               = w->moonlab_active;
    meta.moonlab_qwz_chern            = w->moonlab_qwz_chern;
    meta.particle_count               = s->count;
    meta.moonlab_dmft_z               = w->moonlab_dmft_z;
    meta.moonlab_superfluid_weight_ev = w->moonlab_superfluid_weight_ev;
    memcpy(meta.materials, w->materials, sizeof(meta.materials));
    memcpy(meta.mat_f64,   w->mat_f64,   sizeof(meta.mat_f64));

    uint8_t* cur = payload;
    memcpy(cur, &meta, sizeof(meta)); cur += sizeof(meta);
    if (n > 0u) {
        memcpy(cur, s->pos_x,       n * sizeof(double));   cur += n * sizeof(double);
        memcpy(cur, s->pos_y,       n * sizeof(double));   cur += n * sizeof(double);
        memcpy(cur, s->pos_z,       n * sizeof(double));   cur += n * sizeof(double);
        memcpy(cur, s->vel_x,       n * sizeof(double));   cur += n * sizeof(double);
        memcpy(cur, s->vel_y,       n * sizeof(double));   cur += n * sizeof(double);
        memcpy(cur, s->vel_z,       n * sizeof(double));   cur += n * sizeof(double);
        memcpy(cur, s->mass,        n * sizeof(double));   cur += n * sizeof(double);
        memcpy(cur, s->enthalpy,    n * sizeof(double));   cur += n * sizeof(double);
        memcpy(cur, s->temperature, n * sizeof(double));   cur += n * sizeof(double);
        memcpy(cur, s->J,           n * sizeof(double));   cur += n * sizeof(double);
        memcpy(cur, s->material_id, n * sizeof(uint32_t)); cur += n * sizeof(uint32_t);
        memcpy(cur, s->apic_c,      n * 9u * sizeof(double));
    }

    ulg_ckpt_header_t hdr;
    memset(&hdr, 0, sizeof(hdr));
    memcpy(hdr.magic, ULG_CKPT_MAGIC, ULG_CKPT_MAGIC_LEN);
    hdr.abi_version   = ULG_WORLD_ABI_VERSION;
    hdr.header_size   = (uint32_t)sizeof(ulg_ckpt_header_t);
    hdr.payload_bytes = (uint64_t)payload_bytes;

    ulg_status_t hst = ulg_tensorcore_sha256(payload, payload_bytes, hdr.payload_sha256, NULL);
    if (hst != ULG_OK) {
        free(payload);
        return hst;
    }

    /* Atomic write: write to sibling temp file, fflush + fsync + fclose, then rename() */
    size_t path_len = strlen(path);
    size_t tmp_cap = 0u;
    if (!add_size_t(path_len, 64u, &tmp_cap)) {
        free(payload);
        return ULG_ERR_INVALID_ARG;
    }
    char* tmp_path = (char*)malloc(tmp_cap);
    if (!tmp_path) {
        free(payload);
        return ULG_ERR_OOM;
    }
    uint64_t seq = atomic_fetch_add_explicit(&g_ckpt_tmp_seq, 1u, memory_order_relaxed);
    int tmp_n = snprintf(tmp_path, tmp_cap, "%s.tmp.%ld.%llu",
                         path, (long)getpid(), (unsigned long long)seq);
    if (tmp_n <= 0 || (size_t)tmp_n >= tmp_cap) {
        free(tmp_path);
        free(payload);
        return ULG_ERR_IO;
    }

    int fd = open(tmp_path, O_WRONLY | O_CREAT | O_EXCL | O_NOFOLLOW, 0600);
    if (fd < 0) {
        free(tmp_path);
        free(payload);
        return ULG_ERR_IO;
    }
    FILE* fp = fdopen(fd, "wb");
    if (!fp) {
        (void)close(fd);
        (void)unlink(tmp_path);
        free(tmp_path);
        free(payload);
        return ULG_ERR_IO;
    }

    bool ok = (fwrite(&hdr, 1u, sizeof(hdr), fp) == sizeof(hdr)) &&
              (fwrite(payload, 1u, payload_bytes, fp) == payload_bytes) &&
              (fflush(fp) == 0);
    if (ok && fsync(fileno(fp)) != 0) {
        ok = false;
    }
    int close_rc = fclose(fp);
    free(payload);

    if (!ok || close_rc != 0) {
        (void)unlink(tmp_path);
        free(tmp_path);
        return ULG_ERR_IO;
    }
    if (rename(tmp_path, path) != 0) {
        (void)unlink(tmp_path);
        free(tmp_path);
        return ULG_ERR_IO;
    }

    free(tmp_path);
    return ULG_OK;
}

ulg_status_t ulg_world_checkpoint_load(const char* path, ulg_world_t** out_world) {
    if (!path || path[0] == '\0' || !out_world) {
        return ULG_ERR_INVALID_ARG;
    }
    *out_world = NULL;

    FILE* fp = fopen(path, "rb");
    if (!fp) return ULG_ERR_IO;

    ulg_ckpt_header_t hdr;
    if (fread(&hdr, 1u, sizeof(hdr), fp) != sizeof(hdr)) {
        fclose(fp);
        return ULG_ERR_IO;
    }

    if (memcmp(hdr.magic, ULG_CKPT_MAGIC, ULG_CKPT_MAGIC_LEN) != 0 ||
        hdr.abi_version != ULG_WORLD_ABI_VERSION ||
        hdr.header_size != (uint32_t)sizeof(ulg_ckpt_header_t) ||
        hdr.payload_bytes < sizeof(ulg_ckpt_meta_t) ||
        hdr.payload_bytes > (256u * 1024u * 1024u)) {
        fclose(fp);
        return ULG_ERR_IO;
    }

    size_t payload_bytes = (size_t)hdr.payload_bytes;
    uint8_t* payload = (uint8_t*)malloc(payload_bytes);
    if (!payload) {
        fclose(fp);
        return ULG_ERR_OOM;
    }

    if (fread(payload, 1u, payload_bytes, fp) != payload_bytes) {
        free(payload);
        fclose(fp);
        return ULG_ERR_IO;
    }

    /* Fail closed on trailing unexpected bytes */
    int extra = fgetc(fp);
    fclose(fp);
    if (extra != EOF) {
        free(payload);
        return ULG_ERR_IO;
    }

    /* Cryptographic integrity check via live TensorCore FIPS 180-4 SHA-256 */
    uint8_t digest[32];
    ulg_status_t hst = ulg_tensorcore_sha256(payload, payload_bytes, digest, NULL);
    if (hst != ULG_OK || ct_memcmp_32(digest, hdr.payload_sha256) != 0) {
        free(payload);
        return ULG_ERR_IO;
    }

    ulg_ckpt_meta_t meta;
    memcpy(&meta, payload, sizeof(meta));
    if (validate_config(&meta.cfg) != ULG_OK ||
        meta.particle_count > meta.cfg.max_particles ||
        meta.material_count == 0u || meta.material_count > ULG_MAX_MATERIALS ||
        meta.baseline_set > 1u || meta.rlvr_pass > 1u || meta.moonlab_active > 1u ||
        !isfinite(meta.sim_time_s) || meta.sim_time_s < 0.0 ||
        !isfinite(meta.total_mass_0) || meta.total_mass_0 < 0.0 ||
        !isfinite(meta.total_energy_0) ||
        !isfinite(meta.total_mom_0[0]) ||
        !isfinite(meta.total_mom_0[1]) ||
        !isfinite(meta.total_mom_0[2]) ||
        !isfinite(meta.conservation_drift_rel) || meta.conservation_drift_rel < 0.0 ||
        !isfinite(meta.moonlab_dmft_z) ||
        !isfinite(meta.moonlab_superfluid_weight_ev)) {
        free(payload);
        return ULG_ERR_IO;
    }
    if (meta.moonlab_active != 0u) {
        if (meta.moonlab_dmft_z <= 0.0 || meta.moonlab_dmft_z > 1.0 ||
            meta.moonlab_superfluid_weight_ev < 0.0) {
            free(payload);
            return ULG_ERR_IO;
        }
    }
    for (uint32_t m = 0u; m < meta.material_count; ++m) {
        if (!validate_mat_f64(&meta.mat_f64[m]) || !validate_mat_row(&meta.materials[m])) {
            free(payload);
            return ULG_ERR_IO;
        }
    }

    const size_t n = (size_t)meta.particle_count;
    const size_t per_particle_bytes = 10u * sizeof(double) + sizeof(uint32_t) + 9u * sizeof(double);
    size_t particle_bytes = 0u;
    size_t expected_bytes = 0u;
    if (!mul_size_t(n, per_particle_bytes, &particle_bytes) ||
        !add_size_t(sizeof(ulg_ckpt_meta_t), particle_bytes, &expected_bytes) ||
        expected_bytes != payload_bytes) {
        free(payload);
        return ULG_ERR_IO;
    }

    size_t G = 0u;
    if (!compute_grid_nodes(meta.cfg.grid_nx, meta.cfg.grid_ny, meta.cfg.grid_nz, &G)) {
        free(payload);
        return ULG_ERR_IO;
    }

    ulg_world_t* w = (ulg_world_t*)calloc(1, sizeof(*w));
    if (!w) {
        free(payload);
        return ULG_ERR_OOM;
    }
    w->cfg   = meta.cfg;
    w->state = state_buf_alloc(meta.cfg.max_particles);
    if (!w->state) {
        free(w);
        free(payload);
        return ULG_ERR_OOM;
    }

    if (grid_scratch_init(&w->grid, G) != ULG_OK) {
        state_buf_release(w->state);
        free(w);
        free(payload);
        return ULG_ERR_OOM;
    }

    w->step                         = meta.step;
    w->sim_time_s                   = meta.sim_time_s;
    w->total_mass_0                 = meta.total_mass_0;
    w->total_energy_0               = meta.total_energy_0;
    w->total_mom_0[0]               = meta.total_mom_0[0];
    w->total_mom_0[1]               = meta.total_mom_0[1];
    w->total_mom_0[2]               = meta.total_mom_0[2];
    w->baseline_set                 = meta.baseline_set;
    w->rlvr_pass                    = meta.rlvr_pass;
    w->conservation_drift_rel       = meta.conservation_drift_rel;
    w->surrogate_calls              = meta.surrogate_calls;
    w->surrogate_fallbacks          = meta.surrogate_fallbacks;
    w->material_count               = meta.material_count;
    w->moonlab_active               = meta.moonlab_active;
    w->moonlab_qwz_chern            = meta.moonlab_qwz_chern;
    w->moonlab_dmft_z               = meta.moonlab_dmft_z;
    w->moonlab_superfluid_weight_ev = meta.moonlab_superfluid_weight_ev;
    memcpy(w->materials, meta.materials, sizeof(w->materials));
    memcpy(w->mat_f64,   meta.mat_f64,   sizeof(w->mat_f64));

    w->state->count = meta.particle_count;
    const uint8_t* cur = payload + sizeof(ulg_ckpt_meta_t);
    if (n > 0u) {
        memcpy(w->state->pos_x,       cur, n * sizeof(double));   cur += n * sizeof(double);
        memcpy(w->state->pos_y,       cur, n * sizeof(double));   cur += n * sizeof(double);
        memcpy(w->state->pos_z,       cur, n * sizeof(double));   cur += n * sizeof(double);
        memcpy(w->state->vel_x,       cur, n * sizeof(double));   cur += n * sizeof(double);
        memcpy(w->state->vel_y,       cur, n * sizeof(double));   cur += n * sizeof(double);
        memcpy(w->state->vel_z,       cur, n * sizeof(double));   cur += n * sizeof(double);
        memcpy(w->state->mass,        cur, n * sizeof(double));   cur += n * sizeof(double);
        memcpy(w->state->enthalpy,    cur, n * sizeof(double));   cur += n * sizeof(double);
        memcpy(w->state->temperature, cur, n * sizeof(double));   cur += n * sizeof(double);
        memcpy(w->state->J,           cur, n * sizeof(double));   cur += n * sizeof(double);
        memcpy(w->state->material_id, cur, n * sizeof(uint32_t)); cur += n * sizeof(uint32_t);
        memcpy(w->state->apic_c,      cur, n * 9u * sizeof(double));
    }
    free(payload);

    if (check_state_envelope(w, w->state) != ULG_OK || init_world_fno(w) != ULG_OK) {
        ulg_world_destroy(w);
        return ULG_ERR_IO;
    }

    *out_world = w;
    return ULG_OK;
}

/* ---- Internal Protobuf v2 Snapshot Bridge (used by ulg_world_protobuf.c) ---- */

ulg_status_t ulg_world_internal_sha256(
    const void* data,
    size_t len,
    uint8_t out_digest[32],
    char out_hex[65]
) {
    return ulg_tensorcore_sha256(data, len, out_digest, out_hex);
}

/* Portable explicit little-endian wire encoding for F_MATERIALS_BLOB (no host struct dump/padding) */
static const uint8_t ULG_META_WIRE_MAGIC[8] = { 'U', 'L', 'G', 'M', 'W', '1', 0u, 0u };
#define ULG_META_WIRE_BYTES (8u + 20u * 4u + 3u * 8u + 25u * 8u + ULG_MAX_MATERIALS * (32u * 4u + 11u * 8u))

static void meta_put_le32(uint8_t** p, uint32_t v) {
    (*p)[0] = (uint8_t)(v & 0xFFu);
    (*p)[1] = (uint8_t)((v >> 8u) & 0xFFu);
    (*p)[2] = (uint8_t)((v >> 16u) & 0xFFu);
    (*p)[3] = (uint8_t)((v >> 24u) & 0xFFu);
    *p += 4u;
}

static void meta_put_le64(uint8_t** p, uint64_t v) {
    for (unsigned i = 0u; i < 8u; ++i) {
        (*p)[i] = (uint8_t)((v >> (8u * i)) & 0xFFu);
    }
    *p += 8u;
}

static void meta_put_f32(uint8_t** p, float f) {
    uint32_t bits = 0u;
    memcpy(&bits, &f, sizeof(bits));
    meta_put_le32(p, bits);
}

static void meta_put_f64(uint8_t** p, double d) {
    uint64_t bits = 0u;
    memcpy(&bits, &d, sizeof(bits));
    meta_put_le64(p, bits);
}

static uint32_t meta_get_le32(const uint8_t** p) {
    uint32_t v = (uint32_t)(*p)[0] | ((uint32_t)(*p)[1] << 8u) |
                 ((uint32_t)(*p)[2] << 16u) | ((uint32_t)(*p)[3] << 24u);
    *p += 4u;
    return v;
}

static uint64_t meta_get_le64(const uint8_t** p) {
    uint64_t v = 0u;
    for (unsigned i = 0u; i < 8u; ++i) {
        v |= ((uint64_t)(*p)[i]) << (8u * i);
    }
    *p += 8u;
    return v;
}

static float meta_get_f32(const uint8_t** p) {
    uint32_t bits = meta_get_le32(p);
    float f = 0.0f;
    memcpy(&f, &bits, sizeof(f));
    return f;
}

static double meta_get_f64(const uint8_t** p) {
    uint64_t bits = meta_get_le64(p);
    double d = 0.0;
    memcpy(&d, &bits, sizeof(d));
    return d;
}

static void encode_ckpt_meta_le(const ulg_ckpt_meta_t* m, uint8_t out[ULG_META_WIRE_BYTES]) {
    uint8_t* p = out;
    memcpy(p, ULG_META_WIRE_MAGIC, 8u); p += 8u;

    meta_put_le32(&p, m->cfg.abi_version);
    meta_put_le32(&p, m->cfg.struct_size);
    meta_put_le32(&p, m->cfg.max_particles);
    meta_put_le32(&p, m->cfg.grid_nx);
    meta_put_le32(&p, m->cfg.grid_ny);
    meta_put_le32(&p, m->cfg.grid_nz);
    meta_put_f64(&p, m->cfg.domain_size);
    meta_put_f64(&p, m->cfg.gravity[0]);
    meta_put_f64(&p, m->cfg.gravity[1]);
    meta_put_f64(&p, m->cfg.gravity[2]);
    meta_put_f64(&p, m->cfg.temp_ref_k);
    meta_put_f64(&p, m->cfg.temp_min_k);
    meta_put_f64(&p, m->cfg.temp_max_k);
    meta_put_f64(&p, m->cfg.j_min);
    meta_put_f64(&p, m->cfg.j_max);
    meta_put_f64(&p, m->cfg.conservation_tol);
    meta_put_le32(&p, m->cfg.enable_moonlab_materials);
    meta_put_le32(&p, m->cfg.enable_sbnn_surrogate);
    meta_put_le32(&p, m->cfg.strict_conservation_fail);
    meta_put_le32(&p, m->cfg.fno_bins);
    meta_put_le32(&p, m->cfg.fno_modes);
    meta_put_le32(&p, m->cfg.reserved0);
    meta_put_f64(&p, m->cfg.surrogate_weight_scale);
    meta_put_f64(&p, m->cfg.moonlab_hubbard_u_ev);
    meta_put_f64(&p, m->cfg.moonlab_hopping_t_ev);
    meta_put_f64(&p, m->cfg.moonlab_beta_inv_ev);
    meta_put_f64(&p, m->cfg.moonlab_qwz_mass_m);
    meta_put_f64(&p, m->cfg.moonlab_pairing_delta_ev);
    meta_put_le32(&p, m->cfg.moonlab_bz_nk);
    meta_put_le32(&p, m->cfg.moonlab_z2_nk);

    meta_put_le64(&p, m->step);
    meta_put_f64(&p, m->sim_time_s);
    meta_put_f64(&p, m->total_mass_0);
    meta_put_f64(&p, m->total_energy_0);
    meta_put_f64(&p, m->total_mom_0[0]);
    meta_put_f64(&p, m->total_mom_0[1]);
    meta_put_f64(&p, m->total_mom_0[2]);
    meta_put_le32(&p, m->baseline_set);
    meta_put_le32(&p, m->rlvr_pass);
    meta_put_f64(&p, m->conservation_drift_rel);
    meta_put_le64(&p, m->surrogate_calls);
    meta_put_le64(&p, m->surrogate_fallbacks);
    meta_put_le32(&p, m->material_count);
    meta_put_le32(&p, m->moonlab_active);
    meta_put_le32(&p, (uint32_t)m->moonlab_qwz_chern);
    meta_put_le32(&p, m->particle_count);
    meta_put_f64(&p, m->moonlab_dmft_z);
    meta_put_f64(&p, m->moonlab_superfluid_weight_ev);

    for (uint32_t i = 0u; i < ULG_MAX_MATERIALS; ++i) {
        const UlgUnifiedMatRow* r = &m->materials[i];
        for (int k = 0; k < 4; ++k) meta_put_f32(&p, r->mech[k]);
        for (int k = 0; k < 4; ++k) meta_put_f32(&p, r->thermo[k]);
        for (int k = 0; k < 4; ++k) meta_put_f32(&p, r->phase[k]);
        for (int k = 0; k < 4; ++k) meta_put_f32(&p, r->em[k]);
        for (int k = 0; k < 4; ++k) meta_put_f32(&p, r->nuc[k]);
        for (int k = 0; k < 4; ++k) meta_put_f32(&p, r->nuc2[k]);
        for (int k = 0; k < 4; ++k) meta_put_f32(&p, r->pbr0[k]);
        for (int k = 0; k < 4; ++k) meta_put_f32(&p, r->pbr1[k]);

        const ulg_mat_f64_t* f = &m->mat_f64[i];
        meta_put_f64(&p, f->rho0);
        meta_put_f64(&p, f->k_vol);
        meta_put_f64(&p, f->mu_shear);
        meta_put_f64(&p, f->yield_sigma);
        meta_put_f64(&p, f->t_melt);
        meta_put_f64(&p, f->t_boil);
        meta_put_f64(&p, f->cp);
        meta_put_f64(&p, f->k_th);
        meta_put_f64(&p, f->dh_fus);
        meta_put_f64(&p, f->dh_vap);
        meta_put_f64(&p, f->alpha_th);
    }
}

static int decode_ckpt_meta_le(const uint8_t* blob, size_t blob_len, ulg_ckpt_meta_t* m) {
    if (!blob || blob_len != ULG_META_WIRE_BYTES || !m) return 0;
    if (memcmp(blob, ULG_META_WIRE_MAGIC, 8u) != 0) return 0;
    memset(m, 0, sizeof(*m));
    const uint8_t* p = blob + 8u;

    m->cfg.abi_version              = meta_get_le32(&p);
    m->cfg.struct_size              = meta_get_le32(&p);
    m->cfg.max_particles            = meta_get_le32(&p);
    m->cfg.grid_nx                  = meta_get_le32(&p);
    m->cfg.grid_ny                  = meta_get_le32(&p);
    m->cfg.grid_nz                  = meta_get_le32(&p);
    m->cfg.domain_size              = meta_get_f64(&p);
    m->cfg.gravity[0]               = meta_get_f64(&p);
    m->cfg.gravity[1]               = meta_get_f64(&p);
    m->cfg.gravity[2]               = meta_get_f64(&p);
    m->cfg.temp_ref_k               = meta_get_f64(&p);
    m->cfg.temp_min_k               = meta_get_f64(&p);
    m->cfg.temp_max_k               = meta_get_f64(&p);
    m->cfg.j_min                    = meta_get_f64(&p);
    m->cfg.j_max                    = meta_get_f64(&p);
    m->cfg.conservation_tol         = meta_get_f64(&p);
    m->cfg.enable_moonlab_materials = meta_get_le32(&p);
    m->cfg.enable_sbnn_surrogate    = meta_get_le32(&p);
    m->cfg.strict_conservation_fail = meta_get_le32(&p);
    m->cfg.fno_bins                 = meta_get_le32(&p);
    m->cfg.fno_modes                = meta_get_le32(&p);
    m->cfg.reserved0                = meta_get_le32(&p);
    m->cfg.surrogate_weight_scale   = meta_get_f64(&p);
    m->cfg.moonlab_hubbard_u_ev     = meta_get_f64(&p);
    m->cfg.moonlab_hopping_t_ev     = meta_get_f64(&p);
    m->cfg.moonlab_beta_inv_ev      = meta_get_f64(&p);
    m->cfg.moonlab_qwz_mass_m       = meta_get_f64(&p);
    m->cfg.moonlab_pairing_delta_ev = meta_get_f64(&p);
    m->cfg.moonlab_bz_nk            = meta_get_le32(&p);
    m->cfg.moonlab_z2_nk            = meta_get_le32(&p);

    m->step                         = meta_get_le64(&p);
    m->sim_time_s                   = meta_get_f64(&p);
    m->total_mass_0                 = meta_get_f64(&p);
    m->total_energy_0               = meta_get_f64(&p);
    m->total_mom_0[0]               = meta_get_f64(&p);
    m->total_mom_0[1]               = meta_get_f64(&p);
    m->total_mom_0[2]               = meta_get_f64(&p);
    m->baseline_set                 = meta_get_le32(&p);
    m->rlvr_pass                    = meta_get_le32(&p);
    m->conservation_drift_rel       = meta_get_f64(&p);
    m->surrogate_calls              = meta_get_le64(&p);
    m->surrogate_fallbacks          = meta_get_le64(&p);
    m->material_count               = meta_get_le32(&p);
    m->moonlab_active               = meta_get_le32(&p);
    m->moonlab_qwz_chern            = (int32_t)meta_get_le32(&p);
    m->particle_count               = meta_get_le32(&p);
    m->moonlab_dmft_z               = meta_get_f64(&p);
    m->moonlab_superfluid_weight_ev = meta_get_f64(&p);

    for (uint32_t i = 0u; i < ULG_MAX_MATERIALS; ++i) {
        UlgUnifiedMatRow* r = &m->materials[i];
        for (int k = 0; k < 4; ++k) r->mech[k]   = meta_get_f32(&p);
        for (int k = 0; k < 4; ++k) r->thermo[k] = meta_get_f32(&p);
        for (int k = 0; k < 4; ++k) r->phase[k]  = meta_get_f32(&p);
        for (int k = 0; k < 4; ++k) r->em[k]     = meta_get_f32(&p);
        for (int k = 0; k < 4; ++k) r->nuc[k]    = meta_get_f32(&p);
        for (int k = 0; k < 4; ++k) r->nuc2[k]   = meta_get_f32(&p);
        for (int k = 0; k < 4; ++k) r->pbr0[k]   = meta_get_f32(&p);
        for (int k = 0; k < 4; ++k) r->pbr1[k]   = meta_get_f32(&p);

        ulg_mat_f64_t* f = &m->mat_f64[i];
        f->rho0        = meta_get_f64(&p);
        f->k_vol       = meta_get_f64(&p);
        f->mu_shear    = meta_get_f64(&p);
        f->yield_sigma = meta_get_f64(&p);
        f->t_melt      = meta_get_f64(&p);
        f->t_boil      = meta_get_f64(&p);
        f->cp          = meta_get_f64(&p);
        f->k_th        = meta_get_f64(&p);
        f->dh_fus      = meta_get_f64(&p);
        f->dh_vap      = meta_get_f64(&p);
        f->alpha_th    = meta_get_f64(&p);
    }
    return (size_t)(p - blob) == ULG_META_WIRE_BYTES;
}

ulg_status_t ulg_world_internal_export_proto_snapshot(
    const ulg_world_t* w,
    ulg_proto_world_snapshot_t* out_snap,
    uint8_t** out_materials_blob,
    size_t* out_materials_blob_len
) {
    if (!w || !w->state || !out_snap || !out_materials_blob || !out_materials_blob_len) {
        return ULG_ERR_INVALID_ARG;
    }
    *out_materials_blob = NULL;
    *out_materials_blob_len = 0u;
    memset(out_snap, 0, sizeof(*out_snap));

    ulg_ckpt_meta_t meta;
    memset(&meta, 0, sizeof(meta));
    meta.cfg                          = w->cfg;
    meta.step                         = w->step;
    meta.sim_time_s                   = w->sim_time_s;
    meta.total_mass_0                 = w->total_mass_0;
    meta.total_energy_0               = w->total_energy_0;
    meta.total_mom_0[0]               = w->total_mom_0[0];
    meta.total_mom_0[1]               = w->total_mom_0[1];
    meta.total_mom_0[2]               = w->total_mom_0[2];
    meta.baseline_set                 = w->baseline_set;
    meta.rlvr_pass                    = w->rlvr_pass;
    meta.conservation_drift_rel       = w->conservation_drift_rel;
    meta.surrogate_calls              = w->surrogate_calls;
    meta.surrogate_fallbacks          = w->surrogate_fallbacks;
    meta.material_count               = w->material_count;
    meta.moonlab_active               = w->moonlab_active;
    meta.moonlab_qwz_chern            = w->moonlab_qwz_chern;
    meta.particle_count               = w->state->count;
    meta.moonlab_dmft_z               = w->moonlab_dmft_z;
    meta.moonlab_superfluid_weight_ev = w->moonlab_superfluid_weight_ev;
    memcpy(meta.materials, w->materials, sizeof(meta.materials));
    memcpy(meta.mat_f64,   w->mat_f64,   sizeof(meta.mat_f64));

    uint8_t* wire_blob = (uint8_t*)malloc(ULG_META_WIRE_BYTES);
    if (!wire_blob) return ULG_ERR_OOM;
    encode_ckpt_meta_le(&meta, wire_blob);

    char hex[65];
    memset(hex, 0, sizeof(hex));
    ulg_status_t hst = compute_state_sha256(w, NULL, hex);
    if (hst != ULG_OK) {
        free(wire_blob);
        return hst;
    }

    out_snap->abi_version    = ULG_WORLD_ABI_VERSION;
    snprintf(out_snap->abi_fingerprint, sizeof(out_snap->abi_fingerprint),
             "%s", ulg_world_abi_fingerprint());
    out_snap->step           = w->step;
    out_snap->sim_time_s     = w->sim_time_s;
    out_snap->particle_count = w->state->count;
    out_snap->material_count = w->material_count;
    out_snap->pos_x          = w->state->pos_x;
    out_snap->pos_y          = w->state->pos_y;
    out_snap->pos_z          = w->state->pos_z;
    out_snap->vel_x          = w->state->vel_x;
    out_snap->vel_y          = w->state->vel_y;
    out_snap->vel_z          = w->state->vel_z;
    out_snap->mass           = w->state->mass;
    out_snap->enthalpy       = w->state->enthalpy;
    out_snap->temperature    = w->state->temperature;
    out_snap->J              = w->state->J;
    out_snap->material_id    = w->state->material_id;
    out_snap->apic_c         = w->state->apic_c;
    memcpy(out_snap->state_sha256, hex, 65u);

    *out_materials_blob     = wire_blob;
    *out_materials_blob_len = ULG_META_WIRE_BYTES;
    return ULG_OK;
}

ulg_status_t ulg_world_internal_import_proto_snapshot(
    const ulg_proto_world_snapshot_t* snap,
    const uint8_t* materials_blob,
    size_t materials_blob_len,
    ulg_world_t** out_world
) {
    if (!snap || !materials_blob || materials_blob_len != ULG_META_WIRE_BYTES || !out_world) {
        return ULG_ERR_IO;
    }
    *out_world = NULL;

    ulg_ckpt_meta_t meta;
    if (!decode_ckpt_meta_le(materials_blob, materials_blob_len, &meta)) {
        return ULG_ERR_IO;
    }

    if (validate_config(&meta.cfg) != ULG_OK ||
        meta.particle_count != snap->particle_count ||
        meta.material_count != snap->material_count ||
        meta.step != snap->step ||
        meta.particle_count > meta.cfg.max_particles ||
        meta.material_count == 0u || meta.material_count > ULG_MAX_MATERIALS ||
        meta.baseline_set > 1u || meta.rlvr_pass > 1u || meta.moonlab_active > 1u ||
        !isfinite(snap->sim_time_s) || snap->sim_time_s < 0.0 ||
        !isfinite(meta.sim_time_s) || meta.sim_time_s != snap->sim_time_s ||
        !isfinite(meta.total_mass_0) || meta.total_mass_0 < 0.0 ||
        !isfinite(meta.total_energy_0) ||
        !isfinite(meta.total_mom_0[0]) ||
        !isfinite(meta.total_mom_0[1]) ||
        !isfinite(meta.total_mom_0[2]) ||
        !isfinite(meta.conservation_drift_rel) || meta.conservation_drift_rel < 0.0 ||
        !isfinite(meta.moonlab_dmft_z) ||
        !isfinite(meta.moonlab_superfluid_weight_ev)) {
        return ULG_ERR_IO;
    }
    if (meta.moonlab_active != 0u) {
        if (meta.moonlab_dmft_z <= 0.0 || meta.moonlab_dmft_z > 1.0 ||
            meta.moonlab_superfluid_weight_ev < 0.0) {
            return ULG_ERR_IO;
        }
    }
    for (uint32_t m = 0u; m < meta.material_count; ++m) {
        if (!validate_mat_f64(&meta.mat_f64[m]) || !validate_mat_row(&meta.materials[m])) {
            return ULG_ERR_IO;
        }
    }

    size_t G = 0u;
    if (!compute_grid_nodes(meta.cfg.grid_nx, meta.cfg.grid_ny, meta.cfg.grid_nz, &G)) {
        return ULG_ERR_IO;
    }

    ulg_world_t* w = (ulg_world_t*)calloc(1u, sizeof(*w));
    if (!w) return ULG_ERR_OOM;

    w->cfg   = meta.cfg;
    w->state = state_buf_alloc(meta.cfg.max_particles);
    if (!w->state) {
        free(w);
        return ULG_ERR_OOM;
    }
    if (grid_scratch_init(&w->grid, G) != ULG_OK) {
        state_buf_release(w->state);
        free(w);
        return ULG_ERR_OOM;
    }

    w->step                         = meta.step;
    w->sim_time_s                   = meta.sim_time_s;
    w->total_mass_0                 = meta.total_mass_0;
    w->total_energy_0               = meta.total_energy_0;
    w->total_mom_0[0]               = meta.total_mom_0[0];
    w->total_mom_0[1]               = meta.total_mom_0[1];
    w->total_mom_0[2]               = meta.total_mom_0[2];
    w->baseline_set                 = meta.baseline_set;
    w->rlvr_pass                    = meta.rlvr_pass;
    w->conservation_drift_rel       = meta.conservation_drift_rel;
    w->surrogate_calls              = meta.surrogate_calls;
    w->surrogate_fallbacks          = meta.surrogate_fallbacks;
    w->material_count               = meta.material_count;
    w->moonlab_active               = meta.moonlab_active;
    w->moonlab_qwz_chern            = meta.moonlab_qwz_chern;
    w->moonlab_dmft_z               = meta.moonlab_dmft_z;
    w->moonlab_superfluid_weight_ev = meta.moonlab_superfluid_weight_ev;
    memcpy(w->materials, meta.materials, sizeof(w->materials));
    memcpy(w->mat_f64,   meta.mat_f64,   sizeof(w->mat_f64));

    const size_t n = (size_t)snap->particle_count;
    w->state->count = snap->particle_count;
    if (n > 0u) {
        memcpy(w->state->pos_x,       snap->pos_x,       n * sizeof(double));
        memcpy(w->state->pos_y,       snap->pos_y,       n * sizeof(double));
        memcpy(w->state->pos_z,       snap->pos_z,       n * sizeof(double));
        memcpy(w->state->vel_x,       snap->vel_x,       n * sizeof(double));
        memcpy(w->state->vel_y,       snap->vel_y,       n * sizeof(double));
        memcpy(w->state->vel_z,       snap->vel_z,       n * sizeof(double));
        memcpy(w->state->mass,        snap->mass,        n * sizeof(double));
        memcpy(w->state->enthalpy,    snap->enthalpy,    n * sizeof(double));
        memcpy(w->state->temperature, snap->temperature, n * sizeof(double));
        memcpy(w->state->J,           snap->J,           n * sizeof(double));
        memcpy(w->state->material_id, snap->material_id, n * sizeof(uint32_t));
        memcpy(w->state->apic_c,      snap->apic_c,      n * 9u * sizeof(double));
    }

    if (check_state_envelope(w, w->state) != ULG_OK || init_world_fno(w) != ULG_OK) {
        ulg_world_destroy(w);
        return ULG_ERR_IO;
    }

    /* Verify live TensorCore state SHA-256 matches the decoded state_sha256 field */
    char recomputed_hex[65];
    memset(recomputed_hex, 0, sizeof(recomputed_hex));
    if (compute_state_sha256(w, NULL, recomputed_hex) != ULG_OK) {
        ulg_world_destroy(w);
        return ULG_ERR_IO;
    }
    uint8_t diff = 0u;
    for (size_t i = 0u; i < 64u; ++i) {
        diff |= (uint8_t)(recomputed_hex[i] ^ snap->state_sha256[i]);
    }
    if (diff != 0u) {
        ulg_world_destroy(w);
        return ULG_ERR_IO;
    }

    *out_world = w;
    return ULG_OK;
}

/* ---- Receipts & Telemetry ---- */

ulg_status_t ulg_world_get_stats(const ulg_world_t* w, ulg_world_stats_t* out_stats) {
    if (!w || !w->state || !out_stats) return ULG_ERR_INVALID_ARG;
    memset(out_stats, 0, sizeof(*out_stats));

    double M = 0.0, E = 0.0, P[3] = { 0.0, 0.0, 0.0 };
    compute_conserved_totals(w, w->state, &M, &E, P);

    char hex[65];
    memset(hex, 0, sizeof(hex));
    ulg_status_t hst = compute_state_sha256(w, NULL, hex);
    if (hst != ULG_OK) return hst;

    bool env_ok = (check_state_envelope(w, w->state) == ULG_OK);
    bool pass   = env_ok && (w->rlvr_pass != 0u) &&
                  isfinite(w->conservation_drift_rel) &&
                  (w->conservation_drift_rel <= w->cfg.conservation_tol);

    out_stats->step                         = w->step;
    out_stats->sim_time_s                   = w->sim_time_s;
    out_stats->particle_count               = w->state->count;
    out_stats->rlvr_pass                    = pass ? 1u : 0u;
    out_stats->total_mass_kg                = M;
    out_stats->total_energy_j               = E;
    out_stats->momentum_xyz[0]              = P[0];
    out_stats->momentum_xyz[1]              = P[1];
    out_stats->momentum_xyz[2]              = P[2];
    out_stats->conservation_drift_rel       = w->conservation_drift_rel;
    out_stats->surrogate_calls              = w->surrogate_calls;
    out_stats->surrogate_fallbacks          = w->surrogate_fallbacks;
    out_stats->moonlab_active               = w->moonlab_active;
    out_stats->moonlab_qwz_chern            = w->moonlab_qwz_chern;
    out_stats->moonlab_dmft_z               = w->moonlab_dmft_z;
    out_stats->moonlab_superfluid_weight_ev = w->moonlab_superfluid_weight_ev;
    memcpy(out_stats->state_sha256, hex, 65u);
    return ULG_OK;
}

ulg_status_t ulg_world_receipt_json(const ulg_world_t* w, char* buf, size_t cap) {
    if (!w || !buf || cap == 0u) return ULG_ERR_INVALID_ARG;

    ulg_world_stats_t st;
    ulg_status_t rc = ulg_world_get_stats(w, &st);
    if (rc != ULG_OK) return rc;

    if (!isfinite(st.sim_time_s) ||
        !isfinite(st.total_mass_kg) ||
        !isfinite(st.total_energy_j) ||
        !isfinite(st.momentum_xyz[0]) ||
        !isfinite(st.momentum_xyz[1]) ||
        !isfinite(st.momentum_xyz[2]) ||
        !isfinite(st.conservation_drift_rel) ||
        !isfinite(st.moonlab_dmft_z) ||
        !isfinite(st.moonlab_superfluid_weight_ev)) {
        return ULG_ERR_ENVELOPE_EXIT;
    }

    int written = snprintf(
        buf,
        cap,
        "{"
        "\"abi_version\":\"0x%08x\","
        "\"abi_fingerprint\":\"%s\","
        "\"step\":%llu,"
        "\"sim_time_s\":%.17g,"
        "\"particle_count\":%u,"
        "\"state_sha256\":\"%s\","
        "\"total_mass_kg\":%.17g,"
        "\"total_energy_j\":%.17g,"
        "\"momentum_xyz\":[%.17g,%.17g,%.17g],"
        "\"conservation_drift_rel\":%.17g,"
        "\"surrogate_calls\":%llu,"
        "\"surrogate_fallbacks\":%llu,"
        "\"moonlab_active\":%s,"
        "\"moonlab_dmft_z\":%.17g,"
        "\"moonlab_qwz_chern\":%d,"
        "\"moonlab_superfluid_weight_ev\":%.17g,"
        "\"rlvr_pass\":%s"
        "}",
        ULG_WORLD_ABI_VERSION,
        ulg_world_abi_fingerprint(),
        (unsigned long long)st.step,
        st.sim_time_s,
        st.particle_count,
        st.state_sha256,
        st.total_mass_kg,
        st.total_energy_j,
        st.momentum_xyz[0], st.momentum_xyz[1], st.momentum_xyz[2],
        st.conservation_drift_rel,
        (unsigned long long)st.surrogate_calls,
        (unsigned long long)st.surrogate_fallbacks,
        st.moonlab_active ? "true" : "false",
        st.moonlab_dmft_z,
        st.moonlab_qwz_chern,
        st.moonlab_superfluid_weight_ev,
        st.rlvr_pass ? "true" : "false"
    );

    if (written < 0 || (size_t)written >= cap) {
        return ULG_ERR_CAPACITY;
    }
    return ULG_OK;
}

/* ---- Material, MoonLab, Control & Surrogate Helpers ---- */

ulg_status_t ulg_world_get_material_row(
    const ulg_world_t* w,
    uint32_t mat_id,
    UlgUnifiedMatRow* out_row
) {
    if (!w || !out_row || mat_id >= w->material_count) {
        return ULG_ERR_INVALID_ARG;
    }
    *out_row = w->materials[mat_id];
    return ULG_OK;
}

ulg_status_t ulg_world_set_material_params(
    ulg_world_t* w,
    uint32_t mat_id,
    double k_vol,
    double mu_shear,
    double k_thermal
) {
    if (!w || mat_id >= w->material_count ||
        !isfinite(k_vol) || k_vol <= 0.0 ||
        !isfinite(mu_shear) || mu_shear < 0.0 ||
        !isfinite(k_thermal) || k_thermal < 0.0) {
        return ULG_ERR_INVALID_ARG;
    }
    w->mat_f64[mat_id].k_vol    = k_vol;
    w->mat_f64[mat_id].mu_shear = mu_shear;
    w->mat_f64[mat_id].k_th     = k_thermal;
    sync_row_from_mat_f64(&w->materials[mat_id], &w->mat_f64[mat_id]);
    return ULG_OK;
}

ulg_status_t ulg_world_bind_moonlab_material(
    ulg_world_t* w,
    uint32_t mat_id,
    const UlgQuantumMaterialSpec* spec,
    UlgQuantumMaterialClosure* out_closure
) {
    if (!w || !spec || mat_id >= ULG_MAX_MATERIALS) {
        return ULG_ERR_INVALID_ARG;
    }
    UlgQuantumMaterialClosure closure;
    memset(&closure, 0, sizeof(closure));
    UlgBridgeStatus bst = ulg_qm_derive_correlated_material(spec, &closure);
    if (bst != ULG_BRIDGE_OK) return ULG_ERR_IO;

    ulg_mat_f64_t derived_f64;
    sync_mat_f64_from_row(&derived_f64, &closure.mat_row);
    if (!validate_mat_row(&closure.mat_row) || !validate_mat_f64(&derived_f64) ||
        !isfinite(closure.dmft_quasiparticle_z) ||
        closure.dmft_quasiparticle_z <= 0.0 || closure.dmft_quasiparticle_z > 1.0 ||
        !isfinite(closure.superfluid_weight_geom_ev) ||
        closure.superfluid_weight_geom_ev < 0.0) {
        return ULG_ERR_ENVELOPE_EXIT;
    }

    w->materials[mat_id] = closure.mat_row;
    w->mat_f64[mat_id]   = derived_f64;
    if (mat_id >= w->material_count) {
        w->material_count = mat_id + 1u;
    }
    if (mat_id == 0u) {
        w->moonlab_active               = 1u;
        w->moonlab_qwz_chern            = closure.qwz_chern_int;
        w->moonlab_dmft_z               = closure.dmft_quasiparticle_z;
        w->moonlab_superfluid_weight_ev = closure.superfluid_weight_geom_ev;
    }
    if (out_closure) *out_closure = closure;
    return ULG_OK;
}

ulg_status_t ulg_world_set_surrogate_scale(ulg_world_t* w, double weight_scale) {
    if (!w || !isfinite(weight_scale)) return ULG_ERR_INVALID_ARG;
    w->cfg.surrogate_weight_scale = weight_scale;
    apply_fno_scale(w->fno_rho,   weight_scale);
    apply_fno_scale(w->fno_mom_x, weight_scale);
    apply_fno_scale(w->fno_enth,  weight_scale);
    return ULG_OK;
}

ulg_status_t ulg_world_apply_control(
    ulg_world_t* w,
    double dvx,
    double dvy,
    double dvz,
    double d_enthalpy
) {
    if (!w || !w->state || !isfinite(dvx) || !isfinite(dvy) ||
        !isfinite(dvz) || !isfinite(d_enthalpy)) {
        return ULG_ERR_INVALID_ARG;
    }

    /* Candidate buffer so an envelope exit leaves committed state intact */
    ulg_state_buf_t* cand = state_buf_clone(w->state);
    if (!cand) return ULG_ERR_OOM;

    for (uint32_t p = 0u; p < cand->count; ++p) {
        cand->vel_x[p]    += dvx;
        cand->vel_y[p]    += dvy;
        cand->vel_z[p]    += dvz;
        cand->enthalpy[p] += d_enthalpy;
        const ulg_mat_f64_t* mat = &w->mat_f64[cand->material_id[p]];
        cand->temperature[p] = stefan_temp_and_deriv(cand->enthalpy[p], mat, NULL);
    }

    ulg_status_t env = check_state_envelope(w, cand);
    if (env != ULG_OK) {
        state_buf_release(cand);
        w->rlvr_pass = 0u;
        return env;
    }

    state_buf_release(w->state);
    w->state = cand;

    /* Re-anchor conservation baseline after explicit external control input */
    compute_conserved_totals(w, w->state, &w->total_mass_0, &w->total_energy_0, w->total_mom_0);
    w->baseline_set = 1u;
    return ULG_OK;
}

/* ---- Zero-Copy DLPack v0.8/v1.0 Export ---- */

static void ulg_dlpack_deleter(ulg_dl_managed_tensor_t* self) {
    if (!self) return;
    ulg_dlpack_holder_t* holder = (ulg_dlpack_holder_t*)self->manager_ctx;
    if (holder) {
        state_buf_release(holder->pinned_state);
        free(holder);
    }
}

ulg_status_t ulg_world_dlpack_export(
    const ulg_world_t* w,
    const char* field_name,
    ulg_dl_managed_tensor_t** out_tensor
) {
    if (!w || !w->state || !field_name || !out_tensor) {
        return ULG_ERR_INVALID_ARG;
    }
    *out_tensor = NULL;

    void*   data_ptr = NULL;
    uint8_t code     = 2u;  /* kDLFloat */
    uint8_t bits     = 64u; /* float64 */

    const ulg_state_buf_t* s = w->state;
    if (strcmp(field_name, "pos_x") == 0)            data_ptr = s->pos_x;
    else if (strcmp(field_name, "pos_y") == 0)       data_ptr = s->pos_y;
    else if (strcmp(field_name, "pos_z") == 0)       data_ptr = s->pos_z;
    else if (strcmp(field_name, "vel_x") == 0)       data_ptr = s->vel_x;
    else if (strcmp(field_name, "vel_y") == 0)       data_ptr = s->vel_y;
    else if (strcmp(field_name, "vel_z") == 0)       data_ptr = s->vel_z;
    else if (strcmp(field_name, "mass") == 0)        data_ptr = s->mass;
    else if (strcmp(field_name, "enthalpy") == 0)    data_ptr = s->enthalpy;
    else if (strcmp(field_name, "temperature") == 0) data_ptr = s->temperature;
    else if (strcmp(field_name, "J") == 0)           data_ptr = s->J;
    else if (strcmp(field_name, "material_id") == 0) {
        data_ptr = s->material_id;
        code     = 1u;  /* kDLUInt */
        bits     = 32u; /* uint32 */
    } else {
        return ULG_ERR_INVALID_ARG;
    }

    ulg_dlpack_holder_t* holder = (ulg_dlpack_holder_t*)calloc(1, sizeof(*holder));
    if (!holder) return ULG_ERR_OOM;

    /* Pin CoW state buffer so zero-copy pointer remains immutable & valid */
    state_buf_retain(w->state);
    holder->pinned_state = w->state;
    holder->shape[0]     = (int64_t)s->count;
    holder->strides[0]   = 1;

    holder->managed.dl_tensor.data               = data_ptr;
    holder->managed.dl_tensor.device.device_type = 1; /* kDLCPU */
    holder->managed.dl_tensor.device.device_id   = 0;
    holder->managed.dl_tensor.ndim               = 1;
    holder->managed.dl_tensor.dtype.code         = code;
    holder->managed.dl_tensor.dtype.bits         = bits;
    holder->managed.dl_tensor.dtype.lanes        = 1u;
    holder->managed.dl_tensor.shape              = holder->shape;
    holder->managed.dl_tensor.strides            = holder->strides;
    holder->managed.dl_tensor.byte_offset        = 0u;
    holder->managed.manager_ctx                  = holder;
    holder->managed.deleter                      = ulg_dlpack_deleter;

    *out_tensor = &holder->managed;
    return ULG_OK;
}

void ulg_world_dlpack_free(ulg_dl_managed_tensor_t* tensor) {
    if (tensor && tensor->deleter) {
        tensor->deleter(tensor);
    }
}

/* ---- Flat C ABI Helpers for Eshkol Native FFI (`ulg_core.esk`) ---- */

void* ulg_eshkol_world_create_default(
    int32_t n_particles,
    int32_t enable_moonlab,
    int32_t enable_sbnn
) {
    if (n_particles <= 0 || n_particles > 4096) return NULL;

    ulg_world_config_t cfg;
    ulg_world_config_init(&cfg);
    cfg.max_particles            = (uint32_t)n_particles;
    cfg.enable_moonlab_materials = (enable_moonlab != 0) ? 1u : 0u;
    cfg.enable_sbnn_surrogate    = (enable_sbnn != 0) ? 1u : 0u;

    ulg_world_t* w = NULL;
    if (ulg_world_create(&cfg, &w) != ULG_OK || !w) {
        return NULL;
    }

    uint32_t n = (uint32_t)n_particles;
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
        ulg_world_destroy(w);
        return NULL;
    }

    const double cp0 = w->mat_f64[0].cp;
    for (uint32_t i = 0u; i < n; ++i) {
        double frac = (n > 1u) ? ((double)i / (double)(n - 1u)) : 0.5;
        px[i]  = 0.30 + 0.40 * frac;
        py[i]  = 0.50;
        pz[i]  = 0.50;
        vx[i]  = 0.05 * (frac - 0.5);
        vy[i]  = 0.0;
        vz[i]  = 0.0;
        m[i]   = 0.05;
        T[i]   = 320.0 + 40.0 * frac;
        h[i]   = cp0 * T[i];
        J[i]   = 0.998 + 0.004 * frac;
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

    if (st != ULG_OK) {
        ulg_world_destroy(w);
        return NULL;
    }
    return (void*)w;
}

void ulg_eshkol_world_destroy(void* w) {
    ulg_world_destroy((ulg_world_t*)w);
}

int32_t ulg_eshkol_world_step(void* w, double dt, int32_t substeps) {
    if (!w || substeps <= 0) return (int32_t)ULG_ERR_INVALID_ARG;
    return (int32_t)ulg_world_step((ulg_world_t*)w, dt, (uint32_t)substeps);
}

void* ulg_eshkol_world_fork(void* src) {
    ulg_world_t* f = NULL;
    if (ulg_world_fork((const ulg_world_t*)src, &f) != ULG_OK) return NULL;
    return (void*)f;
}

int32_t ulg_eshkol_world_is_cow_shared(void* w) {
    return (int32_t)ulg_world_is_cow_shared((const ulg_world_t*)w);
}

int32_t ulg_eshkol_world_restore(void* dst, void* snap) {
    return (int32_t)ulg_world_restore((ulg_world_t*)dst, (const ulg_world_t*)snap);
}

int64_t ulg_eshkol_world_step_count(void* w) {
    const ulg_world_t* ww = (const ulg_world_t*)w;
    return ww ? (int64_t)ww->step : -1;
}

int32_t ulg_eshkol_world_rlvr_pass(void* w) {
    ulg_world_stats_t st;
    if (ulg_world_get_stats((const ulg_world_t*)w, &st) != ULG_OK) return 0;
    return (int32_t)st.rlvr_pass;
}

double ulg_eshkol_world_total_mass(void* w) {
    ulg_world_stats_t st;
    if (ulg_world_get_stats((const ulg_world_t*)w, &st) != ULG_OK) return 0.0;
    return st.total_mass_kg;
}

double ulg_eshkol_world_total_energy(void* w) {
    ulg_world_stats_t st;
    if (ulg_world_get_stats((const ulg_world_t*)w, &st) != ULG_OK) return 0.0;
    return st.total_energy_j;
}

double ulg_eshkol_world_conservation_drift(void* w) {
    ulg_world_stats_t st;
    if (ulg_world_get_stats((const ulg_world_t*)w, &st) != ULG_OK) return 1.0;
    return st.conservation_drift_rel;
}

double ulg_eshkol_world_moonlab_z(void* w) {
    const ulg_world_t* ww = (const ulg_world_t*)w;
    return ww ? ww->moonlab_dmft_z : 0.0;
}

int32_t ulg_eshkol_world_moonlab_chern(void* w) {
    const ulg_world_t* ww = (const ulg_world_t*)w;
    return ww ? ww->moonlab_qwz_chern : 0;
}

double ulg_eshkol_world_query_temp(void* w, double x, double y, double z) {
    ulg_field_sample_t sample;
    if (ulg_world_query_field((const ulg_world_t*)w, x, y, z, &sample) != ULG_OK) {
        return 0.0;
    }
    return sample.temperature;
}

double ulg_eshkol_world_query_density(void* w, double x, double y, double z) {
    ulg_field_sample_t sample;
    if (ulg_world_query_field((const ulg_world_t*)w, x, y, z, &sample) != ULG_OK) {
        return 0.0;
    }
    return sample.density;
}

int32_t ulg_eshkol_world_sha256_matches(void* w1, void* w2) {
    ulg_world_stats_t s1, s2;
    if (ulg_world_get_stats((const ulg_world_t*)w1, &s1) != ULG_OK) return 0;
    if (ulg_world_get_stats((const ulg_world_t*)w2, &s2) != ULG_OK) return 0;
    return (strcmp(s1.state_sha256, s2.state_sha256) == 0) ? 1 : 0;
}

int32_t ulg_eshkol_world_checkpoint_roundtrip_ok(void* w, const char* path) {
    if (!w || !path) return 0;
    if (ulg_world_checkpoint_save((const ulg_world_t*)w, path) != ULG_OK) return 0;
    ulg_world_t* loaded = NULL;
    if (ulg_world_checkpoint_load(path, &loaded) != ULG_OK || !loaded) return 0;
    int32_t match = ulg_eshkol_world_sha256_matches(w, loaded);
    ulg_world_destroy(loaded);
    return match;
}

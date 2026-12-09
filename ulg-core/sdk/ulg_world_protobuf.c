/**
 * @file ulg_world_protobuf.c
 * @brief Strict Protobuf wire-format encoder/decoder for `ulg.world.v2` checkpoints.
 *
 * Wire primitives match Eshkol's `inc/eshkol/core/protobuf_wire.h` bit-for-bit:
 *   - Base-128 unsigned varints (max 10 bytes, 10th byte <= 1)
 *   - Tag keys `(field_number << 3) | wire_type` (field in [1, 2^29 - 1], type in [0, 5])
 *   - Little-endian fixed64 IEEE-754 binary64 values
 *   - Length-delimited packed repeated doubles (8 * N bytes) and uint32 varints
 *   - Live TensorCore FIPS 180-4 SHA-256 (`tc_buffer_sha256`) envelope authentication
 *   - Atomic sibling temp file (`O_CREAT | O_EXCL | O_NOFOLLOW`) + `fsync` + `rename`
 */

#ifdef __APPLE__
#define _DARWIN_C_SOURCE 1
#else
#define _POSIX_C_SOURCE 200809L
#endif

#include "ulg_world_protobuf.h"

#include <fcntl.h>
#include <math.h>
#include <stdatomic.h>
#include <stdbool.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/stat.h>
#include <unistd.h>

/* ============================================================================
 * Protobuf Wire Constants (1-to-1 with inc/eshkol/core/protobuf_wire.h)
 * ============================================================================ */

#define PB_WIRE_VARINT       0u
#define PB_WIRE_FIXED64      1u
#define PB_WIRE_LEN          2u
#define PB_WIRE_FIXED32      5u
#define PB_VARINT_MAX_BYTES  10u
#define PB_MAX_FIELD_NUMBER  536870911u
#define PB_MAX_CKPT_BYTES    (256u * 1024u * 1024u)

/* Field numbers from ulg_world_v2.proto (message UlgWorldCheckpointV2) */
#define F_ABI_VERSION        1u
#define F_ABI_FINGERPRINT    2u
#define F_STEP               3u
#define F_SIM_TIME_S         4u
#define F_PARTICLE_COUNT     5u
#define F_MATERIAL_COUNT     6u
#define F_POS_X              7u
#define F_POS_Y              8u
#define F_POS_Z              9u
#define F_VEL_X              10u
#define F_VEL_Y              11u
#define F_VEL_Z              12u
#define F_MASS               13u
#define F_ENTHALPY           14u
#define F_TEMPERATURE        15u
#define F_J                  16u
#define F_MATERIAL_ID        17u
#define F_APIC_C             18u
#define F_STATE_SHA256       19u
#define F_MATERIALS_BLOB     20u
#define F_ENVELOPE_SHA256    21u

static _Atomic uint64_t g_proto_tmp_seq = 0u;

/* ============================================================================
 * Growable Byte Buffer & Wire Primitives
 * ============================================================================ */

typedef struct {
    uint8_t* data;
    size_t   len;
    size_t   cap;
    int      oom;
} pb_buf_t;

static void pb_buf_init(pb_buf_t* b) {
    b->data = NULL;
    b->len  = 0u;
    b->cap  = 0u;
    b->oom  = 0;
}

static void pb_buf_free(pb_buf_t* b) {
    free(b->data);
    b->data = NULL;
    b->len  = 0u;
    b->cap  = 0u;
    b->oom  = 0;
}

static bool pb_buf_reserve(pb_buf_t* b, size_t extra) {
    if (b->oom) return false;
    if (extra > SIZE_MAX - b->len) {
        b->oom = 1;
        return false;
    }
    size_t need = b->len + extra;
    if (need <= b->cap) return true;
    size_t ncap = b->cap ? b->cap : 4096u;
    while (ncap < need) {
        if (ncap > SIZE_MAX / 2u) {
            ncap = need;
            break;
        }
        ncap *= 2u;
    }
    uint8_t* p = (uint8_t*)realloc(b->data, ncap);
    if (!p) {
        b->oom = 1;
        return false;
    }
    b->data = p;
    b->cap  = ncap;
    return true;
}

static size_t pb_varint_size(uint64_t value) {
    size_t n = 1u;
    while (value > 0x7Fu) {
        value >>= 7u;
        ++n;
    }
    return n;
}

static void pb_write_varint(pb_buf_t* b, uint64_t value) {
    uint8_t tmp[PB_VARINT_MAX_BYTES];
    size_t n = 0u;
    while (value > 0x7Fu) {
        tmp[n++] = (uint8_t)((value & 0x7Fu) | 0x80u);
        value >>= 7u;
    }
    tmp[n++] = (uint8_t)value;
    if (!pb_buf_reserve(b, n)) return;
    memcpy(b->data + b->len, tmp, n);
    b->len += n;
}

static void pb_write_tag(pb_buf_t* b, uint32_t field_number, uint32_t wire_type) {
    uint64_t key = ((uint64_t)field_number << 3u) | (uint64_t)(wire_type & 7u);
    pb_write_varint(b, key);
}

static void pb_write_fixed64_u64(pb_buf_t* b, uint64_t v) {
    if (!pb_buf_reserve(b, 8u)) return;
    for (size_t i = 0u; i < 8u; ++i) {
        b->data[b->len++] = (uint8_t)((v >> (8u * i)) & 0xFFu);
    }
}

static void pb_write_double_val(pb_buf_t* b, double d) {
    uint64_t bits = 0u;
    memcpy(&bits, &d, sizeof(bits));
    pb_write_fixed64_u64(b, bits);
}

static void pb_write_field_varint(pb_buf_t* b, uint32_t field, uint64_t v) {
    pb_write_tag(b, field, PB_WIRE_VARINT);
    pb_write_varint(b, v);
}

static void pb_write_field_double(pb_buf_t* b, uint32_t field, double d) {
    pb_write_tag(b, field, PB_WIRE_FIXED64);
    pb_write_double_val(b, d);
}

static void pb_write_field_bytes(pb_buf_t* b, uint32_t field, const void* ptr, size_t len) {
    pb_write_tag(b, field, PB_WIRE_LEN);
    pb_write_varint(b, (uint64_t)len);
    if (len > 0u) {
        if (!pb_buf_reserve(b, len)) return;
        memcpy(b->data + b->len, ptr, len);
        b->len += len;
    }
}

static void pb_write_packed_doubles(pb_buf_t* b, uint32_t field, const double* arr, size_t count) {
    if (count == 0u) return;
    if (count > SIZE_MAX / 8u) {
        b->oom = 1;
        return;
    }
    size_t byte_len = count * 8u;
    pb_write_tag(b, field, PB_WIRE_LEN);
    pb_write_varint(b, (uint64_t)byte_len);
    if (!pb_buf_reserve(b, byte_len)) return;
    for (size_t i = 0u; i < count; ++i) {
        uint64_t bits = 0u;
        memcpy(&bits, &arr[i], sizeof(bits));
        for (size_t j = 0u; j < 8u; ++j) {
            b->data[b->len++] = (uint8_t)((bits >> (8u * j)) & 0xFFu);
        }
    }
}

static void pb_write_packed_u32(pb_buf_t* b, uint32_t field, const uint32_t* arr, size_t count) {
    if (count == 0u) return;
    size_t byte_len = 0u;
    for (size_t i = 0u; i < count; ++i) {
        byte_len += pb_varint_size((uint64_t)arr[i]);
    }
    pb_write_tag(b, field, PB_WIRE_LEN);
    pb_write_varint(b, (uint64_t)byte_len);
    if (!pb_buf_reserve(b, byte_len)) return;
    for (size_t i = 0u; i < count; ++i) {
        pb_write_varint(b, (uint64_t)arr[i]);
    }
}

/* ---- Strict Bounds-Checked Wire Readers ---- */

static size_t pb_read_varint(const uint8_t* in, size_t avail, uint64_t* value) {
    uint64_t result = 0u;
    for (size_t i = 0u; i < PB_VARINT_MAX_BYTES; ++i) {
        if (i >= avail) return 0u;
        uint8_t byte = in[i];
        if (i == PB_VARINT_MAX_BYTES - 1u && byte > 1u) return 0u;
        result |= (uint64_t)(byte & 0x7Fu) << (7u * i);
        if ((byte & 0x80u) == 0u) {
            *value = result;
            return i + 1u;
        }
    }
    return 0u;
}

static size_t pb_read_tag(const uint8_t* in, size_t avail, uint32_t* field_number, uint32_t* wire_type) {
    uint64_t key = 0u;
    size_t n = pb_read_varint(in, avail, &key);
    if (n == 0u) return 0u;
    uint64_t field = key >> 3u;
    uint32_t wt = (uint32_t)(key & 7u);
    if (field == 0u || field > PB_MAX_FIELD_NUMBER || wt > PB_WIRE_FIXED32) {
        return 0u;
    }
    *field_number = (uint32_t)field;
    *wire_type = wt;
    return n;
}

static size_t pb_read_fixed64_u64(const uint8_t* in, size_t avail, uint64_t* value) {
    if (avail < 8u) return 0u;
    uint64_t res = 0u;
    for (size_t i = 0u; i < 8u; ++i) {
        res |= ((uint64_t)in[i]) << (8u * i);
    }
    *value = res;
    return 8u;
}

static size_t pb_read_len(const uint8_t* in, size_t avail, size_t* payload_off, size_t* payload_len) {
    uint64_t len = 0u;
    size_t n = pb_read_varint(in, avail, &len);
    if (n == 0u || len > (uint64_t)(avail - n)) return 0u;
    *payload_off = n;
    *payload_len = (size_t)len;
    return n + (size_t)len;
}

static int pb_decode_packed_doubles(const uint8_t* payload, size_t len, double** out_arr, size_t* out_count) {
    if ((len % 8u) != 0u) return 0;
    size_t add_count = len / 8u;
    if (add_count == 0u) return 1;
    size_t prev = *out_count;
    if (add_count > (size_t)(PB_MAX_CKPT_BYTES / 8u) ||
        prev > (size_t)(PB_MAX_CKPT_BYTES / 8u) - add_count) {
        return 0;
    }
    size_t total = prev + add_count;
    if (total > SIZE_MAX / sizeof(double)) return 0;
    double* arr = (double*)realloc(*out_arr, total * sizeof(double));
    if (!arr) return 0;
    for (size_t i = 0u; i < add_count; ++i) {
        uint64_t bits = 0u;
        (void)pb_read_fixed64_u64(payload + i * 8u, 8u, &bits);
        memcpy(&arr[prev + i], &bits, sizeof(double));
    }
    *out_arr = arr;
    *out_count = total;
    return 1;
}

static int pb_decode_packed_u32(const uint8_t* payload, size_t len, uint32_t** out_arr, size_t* out_count) {
    if (len == 0u) return 1;
    /* Pass 1: count valid varints strictly */
    size_t pos = 0u, add_count = 0u;
    while (pos < len) {
        uint64_t v = 0u;
        size_t n = pb_read_varint(payload + pos, len - pos, &v);
        if (n == 0u || v > UINT32_MAX) return 0;
        pos += n;
        add_count++;
    }
    size_t prev = *out_count;
    if (add_count > (size_t)PB_MAX_CKPT_BYTES ||
        prev > (size_t)PB_MAX_CKPT_BYTES - add_count) {
        return 0;
    }
    size_t total = prev + add_count;
    if (total > SIZE_MAX / sizeof(uint32_t)) return 0;
    uint32_t* arr = (uint32_t*)realloc(*out_arr, total * sizeof(uint32_t));
    if (!arr) return 0;
    pos = 0u;
    for (size_t i = 0u; i < add_count; ++i) {
        uint64_t v = 0u;
        size_t n = pb_read_varint(payload + pos, len - pos, &v);
        arr[prev + i] = (uint32_t)v;
        pos += n;
    }
    *out_arr = arr;
    *out_count = total;
    return 1;
}

static int pb_ct_memcmp_32(const uint8_t a[32], const uint8_t b[32]) {
    uint8_t diff = 0u;
    for (size_t i = 0u; i < 32u; ++i) {
        diff |= (uint8_t)(a[i] ^ b[i]);
    }
    return (int)diff;
}

/* ============================================================================
 * Public Protobuf Checkpoint Save / Load
 * ============================================================================ */

ulg_status_t ulg_world_checkpoint_save_proto(const ulg_world_t* w, const char* path) {
    if (!w || !path || path[0] == '\0') {
        return ULG_ERR_INVALID_ARG;
    }

    ulg_proto_world_snapshot_t snap;
    memset(&snap, 0, sizeof(snap));
    uint8_t* mat_blob = NULL;
    size_t mat_blob_len = 0u;

    ulg_status_t st = ulg_world_internal_export_proto_snapshot(w, &snap, &mat_blob, &mat_blob_len);
    if (st != ULG_OK) {
        free(mat_blob);
        return st;
    }

    pb_buf_t buf;
    pb_buf_init(&buf);

    /* Serialize fields 1..20 */
    pb_write_field_varint(&buf, F_ABI_VERSION, (uint64_t)snap.abi_version);
    pb_write_field_bytes(&buf, F_ABI_FINGERPRINT, snap.abi_fingerprint, strlen(snap.abi_fingerprint));
    pb_write_field_varint(&buf, F_STEP, snap.step);
    pb_write_field_double(&buf, F_SIM_TIME_S, snap.sim_time_s);
    pb_write_field_varint(&buf, F_PARTICLE_COUNT, (uint64_t)snap.particle_count);
    pb_write_field_varint(&buf, F_MATERIAL_COUNT, (uint64_t)snap.material_count);

    const size_t n = (size_t)snap.particle_count;
    if (n > SIZE_MAX / 9u) {
        free(mat_blob);
        pb_buf_free(&buf);
        return ULG_ERR_INVALID_ARG;
    }
    pb_write_packed_doubles(&buf, F_POS_X, snap.pos_x, n);
    pb_write_packed_doubles(&buf, F_POS_Y, snap.pos_y, n);
    pb_write_packed_doubles(&buf, F_POS_Z, snap.pos_z, n);
    pb_write_packed_doubles(&buf, F_VEL_X, snap.vel_x, n);
    pb_write_packed_doubles(&buf, F_VEL_Y, snap.vel_y, n);
    pb_write_packed_doubles(&buf, F_VEL_Z, snap.vel_z, n);
    pb_write_packed_doubles(&buf, F_MASS, snap.mass, n);
    pb_write_packed_doubles(&buf, F_ENTHALPY, snap.enthalpy, n);
    pb_write_packed_doubles(&buf, F_TEMPERATURE, snap.temperature, n);
    pb_write_packed_doubles(&buf, F_J, snap.J, n);
    pb_write_packed_u32(&buf, F_MATERIAL_ID, snap.material_id, n);
    pb_write_packed_doubles(&buf, F_APIC_C, snap.apic_c, n * 9u);

    pb_write_field_bytes(&buf, F_STATE_SHA256, snap.state_sha256, strlen(snap.state_sha256));
    pb_write_field_bytes(&buf, F_MATERIALS_BLOB, mat_blob, mat_blob_len);
    free(mat_blob);

    if (buf.oom || buf.len == 0u) {
        pb_buf_free(&buf);
        return ULG_ERR_OOM;
    }

    /* Field 21: live TensorCore SHA-256 authenticating serialized fields 1..20 */
    uint8_t env_digest[32];
    st = ulg_world_internal_sha256(buf.data, buf.len, env_digest, NULL);
    if (st != ULG_OK) {
        pb_buf_free(&buf);
        return st;
    }
    pb_write_field_bytes(&buf, F_ENVELOPE_SHA256, env_digest, 32u);
    if (buf.oom) {
        pb_buf_free(&buf);
        return ULG_ERR_OOM;
    }

    /* Atomic write: sibling temp file + fflush + fsync + fclose + rename */
    size_t path_len = strlen(path);
    if (path_len > SIZE_MAX - 64u) {
        pb_buf_free(&buf);
        return ULG_ERR_INVALID_ARG;
    }
    size_t tmp_cap = path_len + 64u;
    char* tmp_path = (char*)malloc(tmp_cap);
    if (!tmp_path) {
        pb_buf_free(&buf);
        return ULG_ERR_OOM;
    }
    uint64_t seq = atomic_fetch_add_explicit(&g_proto_tmp_seq, 1u, memory_order_relaxed);
    int tn = snprintf(tmp_path, tmp_cap, "%s.pbtmp.%ld.%llu",
                      path, (long)getpid(), (unsigned long long)seq);
    if (tn <= 0 || (size_t)tn >= tmp_cap) {
        free(tmp_path);
        pb_buf_free(&buf);
        return ULG_ERR_IO;
    }

    int fd = open(tmp_path, O_WRONLY | O_CREAT | O_EXCL | O_NOFOLLOW, 0600);
    if (fd < 0) {
        free(tmp_path);
        pb_buf_free(&buf);
        return ULG_ERR_IO;
    }
    FILE* fp = fdopen(fd, "wb");
    if (!fp) {
        (void)close(fd);
        (void)unlink(tmp_path);
        free(tmp_path);
        pb_buf_free(&buf);
        return ULG_ERR_IO;
    }

    bool ok = (fwrite(buf.data, 1u, buf.len, fp) == buf.len) && (fflush(fp) == 0);
    if (ok && fsync(fileno(fp)) != 0) ok = false;
    int close_rc = fclose(fp);
    pb_buf_free(&buf);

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

typedef struct {
    double*   pos_x;
    double*   pos_y;
    double*   pos_z;
    double*   vel_x;
    double*   vel_y;
    double*   vel_z;
    double*   mass;
    double*   enthalpy;
    double*   temperature;
    double*   J;
    uint32_t* material_id;
    double*   apic_c;
    size_t    c_px, c_py, c_pz, c_vx, c_vy, c_vz, c_m, c_h, c_T, c_J, c_mid, c_apic;
} pb_decoded_soa_t;

static void pb_decoded_soa_free(pb_decoded_soa_t* s) {
    free(s->pos_x);
    free(s->pos_y);
    free(s->pos_z);
    free(s->vel_x);
    free(s->vel_y);
    free(s->vel_z);
    free(s->mass);
    free(s->enthalpy);
    free(s->temperature);
    free(s->J);
    free(s->material_id);
    free(s->apic_c);
    memset(s, 0, sizeof(*s));
}

ulg_status_t ulg_world_checkpoint_load_proto(const char* path, ulg_world_t** out_world) {
    if (!path || path[0] == '\0' || !out_world) {
        return ULG_ERR_INVALID_ARG;
    }
    *out_world = NULL;

    FILE* fp = fopen(path, "rb");
    if (!fp) return ULG_ERR_IO;
    struct stat st_info;
    if (fstat(fileno(fp), &st_info) != 0 || !S_ISREG(st_info.st_mode)) {
        fclose(fp);
        return ULG_ERR_IO;
    }
    if (fseek(fp, 0, SEEK_END) != 0) {
        fclose(fp);
        return ULG_ERR_IO;
    }
    long sz_raw = ftell(fp);
    if (sz_raw <= 0 || (uint64_t)sz_raw > (uint64_t)PB_MAX_CKPT_BYTES) {
        fclose(fp);
        return ULG_ERR_IO;
    }
    if (fseek(fp, 0, SEEK_SET) != 0) {
        fclose(fp);
        return ULG_ERR_IO;
    }
    size_t file_len = (size_t)sz_raw;
    uint8_t* raw = (uint8_t*)malloc(file_len);
    if (!raw) {
        fclose(fp);
        return ULG_ERR_OOM;
    }
    if (fread(raw, 1u, file_len, fp) != file_len) {
        free(raw);
        fclose(fp);
        return ULG_ERR_IO;
    }
    fclose(fp);

    ulg_proto_world_snapshot_t snap;
    memset(&snap, 0, sizeof(snap));
    pb_decoded_soa_t soa;
    memset(&soa, 0, sizeof(soa));

    const uint8_t* mat_blob_ptr = NULL;
    size_t mat_blob_len = 0u;
    uint8_t env_digest_expected[32];
    memset(env_digest_expected, 0, sizeof(env_digest_expected));
    int has_env_digest = 0;
    size_t env_field_start = 0u;
    int has_abi_ver = 0, has_abi_fp = 0, has_sha = 0, has_mat_blob = 0;

    size_t pos = 0u;
    ulg_status_t rc = ULG_OK;
    while (pos < file_len) {
        if (has_env_digest) {
            /* Fail closed on trailing fields after envelope_sha256 */
            rc = ULG_ERR_IO;
            goto cleanup;
        }
        size_t field_start = pos;
        uint32_t field = 0u, wt = 0u;
        size_t tn = pb_read_tag(raw + pos, file_len - pos, &field, &wt);
        if (tn == 0u) {
            rc = ULG_ERR_IO;
            goto cleanup;
        }
        pos += tn;

        switch (field) {
        case F_ABI_VERSION: {
            uint64_t v = 0u;
            size_t vn = (wt == PB_WIRE_VARINT) ? pb_read_varint(raw + pos, file_len - pos, &v) : 0u;
            if (vn == 0u || v > UINT32_MAX) { rc = ULG_ERR_IO; goto cleanup; }
            snap.abi_version = (uint32_t)v;
            has_abi_ver = 1;
            pos += vn;
            break;
        }
        case F_ABI_FINGERPRINT: {
            size_t off = 0u, plen = 0u;
            size_t ln = (wt == PB_WIRE_LEN) ? pb_read_len(raw + pos, file_len - pos, &off, &plen) : 0u;
            if (ln == 0u || plen == 0u || plen >= sizeof(snap.abi_fingerprint) ||
                memchr(raw + pos + off, '\0', plen) != NULL) {
                rc = ULG_ERR_IO;
                goto cleanup;
            }
            memcpy(snap.abi_fingerprint, raw + pos + off, plen);
            snap.abi_fingerprint[plen] = '\0';
            has_abi_fp = 1;
            pos += ln;
            break;
        }
        case F_STEP: {
            uint64_t v = 0u;
            size_t vn = (wt == PB_WIRE_VARINT) ? pb_read_varint(raw + pos, file_len - pos, &v) : 0u;
            if (vn == 0u) { rc = ULG_ERR_IO; goto cleanup; }
            snap.step = v;
            pos += vn;
            break;
        }
        case F_SIM_TIME_S: {
            uint64_t bits = 0u;
            size_t fn = (wt == PB_WIRE_FIXED64) ? pb_read_fixed64_u64(raw + pos, file_len - pos, &bits) : 0u;
            if (fn == 0u) { rc = ULG_ERR_IO; goto cleanup; }
            memcpy(&snap.sim_time_s, &bits, sizeof(double));
            pos += fn;
            break;
        }
        case F_PARTICLE_COUNT: {
            uint64_t v = 0u;
            size_t vn = (wt == PB_WIRE_VARINT) ? pb_read_varint(raw + pos, file_len - pos, &v) : 0u;
            if (vn == 0u || v > UINT32_MAX) { rc = ULG_ERR_IO; goto cleanup; }
            snap.particle_count = (uint32_t)v;
            pos += vn;
            break;
        }
        case F_MATERIAL_COUNT: {
            uint64_t v = 0u;
            size_t vn = (wt == PB_WIRE_VARINT) ? pb_read_varint(raw + pos, file_len - pos, &v) : 0u;
            if (vn == 0u || v > UINT32_MAX) { rc = ULG_ERR_IO; goto cleanup; }
            snap.material_count = (uint32_t)v;
            pos += vn;
            break;
        }
        case F_POS_X:
        case F_POS_Y:
        case F_POS_Z:
        case F_VEL_X:
        case F_VEL_Y:
        case F_VEL_Z:
        case F_MASS:
        case F_ENTHALPY:
        case F_TEMPERATURE:
        case F_J:
        case F_APIC_C: {
            size_t off = 0u, plen = 0u;
            size_t ln = (wt == PB_WIRE_LEN) ? pb_read_len(raw + pos, file_len - pos, &off, &plen) : 0u;
            if (ln == 0u) { rc = ULG_ERR_IO; goto cleanup; }
            double** dst_arr = NULL;
            size_t* dst_cnt = NULL;
            if (field == F_POS_X)            { dst_arr = &soa.pos_x;       dst_cnt = &soa.c_px; }
            else if (field == F_POS_Y)       { dst_arr = &soa.pos_y;       dst_cnt = &soa.c_py; }
            else if (field == F_POS_Z)       { dst_arr = &soa.pos_z;       dst_cnt = &soa.c_pz; }
            else if (field == F_VEL_X)       { dst_arr = &soa.vel_x;       dst_cnt = &soa.c_vx; }
            else if (field == F_VEL_Y)       { dst_arr = &soa.vel_y;       dst_cnt = &soa.c_vy; }
            else if (field == F_VEL_Z)       { dst_arr = &soa.vel_z;       dst_cnt = &soa.c_vz; }
            else if (field == F_MASS)        { dst_arr = &soa.mass;        dst_cnt = &soa.c_m; }
            else if (field == F_ENTHALPY)    { dst_arr = &soa.enthalpy;    dst_cnt = &soa.c_h; }
            else if (field == F_TEMPERATURE) { dst_arr = &soa.temperature; dst_cnt = &soa.c_T; }
            else if (field == F_J)           { dst_arr = &soa.J;           dst_cnt = &soa.c_J; }
            else                             { dst_arr = &soa.apic_c;      dst_cnt = &soa.c_apic; }
            if (!pb_decode_packed_doubles(raw + pos + off, plen, dst_arr, dst_cnt)) {
                rc = ULG_ERR_IO;
                goto cleanup;
            }
            pos += ln;
            break;
        }
        case F_MATERIAL_ID: {
            size_t off = 0u, plen = 0u;
            size_t ln = (wt == PB_WIRE_LEN) ? pb_read_len(raw + pos, file_len - pos, &off, &plen) : 0u;
            if (ln == 0u || !pb_decode_packed_u32(raw + pos + off, plen, &soa.material_id, &soa.c_mid)) {
                rc = ULG_ERR_IO;
                goto cleanup;
            }
            pos += ln;
            break;
        }
        case F_STATE_SHA256: {
            size_t off = 0u, plen = 0u;
            size_t ln = (wt == PB_WIRE_LEN) ? pb_read_len(raw + pos, file_len - pos, &off, &plen) : 0u;
            if (ln == 0u || plen != 64u || memchr(raw + pos + off, '\0', 64u) != NULL) {
                rc = ULG_ERR_IO;
                goto cleanup;
            }
            memcpy(snap.state_sha256, raw + pos + off, 64u);
            snap.state_sha256[64] = '\0';
            has_sha = 1;
            pos += ln;
            break;
        }
        case F_MATERIALS_BLOB: {
            size_t off = 0u, plen = 0u;
            size_t ln = (wt == PB_WIRE_LEN) ? pb_read_len(raw + pos, file_len - pos, &off, &plen) : 0u;
            if (ln == 0u || plen == 0u) { rc = ULG_ERR_IO; goto cleanup; }
            mat_blob_ptr = raw + pos + off;
            mat_blob_len = plen;
            has_mat_blob = 1;
            pos += ln;
            break;
        }
        case F_ENVELOPE_SHA256: {
            size_t off = 0u, plen = 0u;
            size_t ln = (wt == PB_WIRE_LEN) ? pb_read_len(raw + pos, file_len - pos, &off, &plen) : 0u;
            if (ln == 0u || plen != 32u || field_start == 0u) { rc = ULG_ERR_IO; goto cleanup; }
            memcpy(env_digest_expected, raw + pos + off, 32u);
            env_field_start = field_start;
            has_env_digest = 1;
            pos += ln;
            break;
        }
        default:
            /* Fail closed on unknown fields in authenticated checkpoint schema */
            rc = ULG_ERR_IO;
            goto cleanup;
        }
    }

    if (!has_abi_ver || !has_abi_fp || !has_sha || !has_mat_blob || !has_env_digest) {
        rc = ULG_ERR_IO;
        goto cleanup;
    }

    /* 1. Authenticate entire serialized payload (fields 1..20) via live TensorCore SHA-256 */
    {
        uint8_t computed[32];
        ulg_status_t hst = ulg_world_internal_sha256(raw, env_field_start, computed, NULL);
        if (hst != ULG_OK || pb_ct_memcmp_32(computed, env_digest_expected) != 0) {
            rc = ULG_ERR_IO;
            goto cleanup;
        }
    }

    /* 2. Strict ABI version + Eshkol ABI-v2 fingerprint check */
    if (snap.abi_version != ULG_WORLD_ABI_VERSION ||
        !ulg_world_abi_fingerprint_compatible(snap.abi_fingerprint)) {
        rc = ULG_ERR_ABI_MISMATCH;
        goto cleanup;
    }

    /* 3. Strict SoA length consistency (overflow-safe) */
    {
        size_t n = (size_t)snap.particle_count;
        if (n > SIZE_MAX / 9u ||
            soa.c_px != n || soa.c_py != n || soa.c_pz != n ||
            soa.c_vx != n || soa.c_vy != n || soa.c_vz != n ||
            soa.c_m  != n || soa.c_h  != n || soa.c_T  != n ||
            soa.c_J  != n || soa.c_mid != n || soa.c_apic != n * 9u) {
            rc = ULG_ERR_IO;
            goto cleanup;
        }
    }

    snap.pos_x       = soa.pos_x;
    snap.pos_y       = soa.pos_y;
    snap.pos_z       = soa.pos_z;
    snap.vel_x       = soa.vel_x;
    snap.vel_y       = soa.vel_y;
    snap.vel_z       = soa.vel_z;
    snap.mass        = soa.mass;
    snap.enthalpy    = soa.enthalpy;
    snap.temperature = soa.temperature;
    snap.J           = soa.J;
    snap.material_id = soa.material_id;
    snap.apic_c      = soa.apic_c;

    rc = ulg_world_internal_import_proto_snapshot(&snap, mat_blob_ptr, mat_blob_len, out_world);

cleanup:
    pb_decoded_soa_free(&soa);
    free(raw);
    return rc;
}

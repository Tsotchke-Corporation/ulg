/**
 * @file ulg_capsule_security.c
 * @brief ULG 2.0 Capability Sandbox, Mutual HMAC-SHA-256 PSK Auth, and
 *        FIPS 203 ML-KEM-768 Post-Quantum Capsule Security Implementation.
 */

#define __STDC_WANT_LIB_EXT1__ 1
#if defined(__APPLE__)
#  define _DARWIN_C_SOURCE
#elif defined(__linux__)
#  define _DEFAULT_SOURCE
#endif

#include "ulg_capsule_security.h"

#include <ctype.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#if defined(__linux__)
#  include <fcntl.h>
#  include <unistd.h>
#endif

/* Live Eshkol process-local capability policy symbols (capability_policy.cpp). */
extern int  eshkol_capability_runtime_install(const char* names);
extern int  eshkol_capability_runtime_allows(const char* capability);
extern int  eshkol_capability_runtime_is_active(void);
extern int  eshkol_capability_runtime_clear(void);
extern void eshkol_capability_runtime_host_reset(void);

/* ============================================================================
 * Constant-Time Helpers, Secure Zeroization & OS CSPRNG
 * ============================================================================ */

static void secure_zero(void* ptr, size_t len) {
    if (!ptr || len == 0u) return;
#if defined(__STDC_LIB_EXT1__) || defined(__APPLE__)
    (void)memset_s(ptr, len, 0, len);
#elif (defined(__GLIBC__) && ((__GLIBC__ > 2) || (__GLIBC__ == 2 && __GLIBC_MINOR__ >= 25))) || \
      defined(__FreeBSD__) || defined(__OpenBSD__)
    explicit_bzero(ptr, len);
#else
    volatile uint8_t* p = (volatile uint8_t*)ptr;
    while (len--) {
        *p++ = 0u;
    }
#endif
}

int ulg_sec_ct_equal(const uint8_t* a, const uint8_t* b, size_t len) {
    if (!a || !b) return 0;
    volatile uint8_t diff = 0u;
    for (size_t i = 0; i < len; ++i) {
        diff = (uint8_t)(diff | (uint8_t)(a[i] ^ b[i]));
    }
    return diff == 0u ? 1 : 0;
}

static int csprng_bytes(uint8_t* out, size_t len) {
    if (!out && len > 0u) return 0;
    if (len == 0u) return 1;
#if defined(__APPLE__) || defined(__FreeBSD__) || defined(__OpenBSD__)
    arc4random_buf(out, len);
    return 1;
#elif defined(__linux__)
    int fd = open("/dev/urandom", O_RDONLY);
    if (fd < 0) return 0;
    size_t got = 0u;
    while (got < len) {
        ssize_t n = read(fd, out + got, len - got);
        if (n <= 0) {
            close(fd);
            return 0;
        }
        got += (size_t)n;
    }
    close(fd);
    return 1;
#else
    return 0;
#endif
}

/* ============================================================================
 * FIPS 180-4 SHA-256, RFC 2104 HMAC-SHA-256 & RFC 5869 HKDF-SHA-256
 * ============================================================================ */

typedef struct sha256_ctx_t {
    uint32_t state[8];
    uint8_t  block[64];
    size_t   used;
    uint64_t total_bytes;
} sha256_ctx_t;

static uint32_t rotr32(uint32_t x, unsigned n) {
    return (x >> n) | (x << (32u - n));
}

static uint32_t load_be32(const uint8_t* p) {
    return ((uint32_t)p[0] << 24) | ((uint32_t)p[1] << 16) |
           ((uint32_t)p[2] << 8)  |  (uint32_t)p[3];
}

static void store_be32(uint8_t* p, uint32_t v) {
    p[0] = (uint8_t)(v >> 24);
    p[1] = (uint8_t)(v >> 16);
    p[2] = (uint8_t)(v >> 8);
    p[3] = (uint8_t)v;
}

static void store_le16(uint8_t* p, uint16_t v) {
    p[0] = (uint8_t)v;
    p[1] = (uint8_t)(v >> 8);
}

static uint16_t load_le16(const uint8_t* p) {
    return (uint16_t)p[0] | (uint16_t)((uint16_t)p[1] << 8);
}

static void store_le32(uint8_t* p, uint32_t v) {
    p[0] = (uint8_t)v;
    p[1] = (uint8_t)(v >> 8);
    p[2] = (uint8_t)(v >> 16);
    p[3] = (uint8_t)(v >> 24);
}

static uint32_t load_le32(const uint8_t* p) {
    return (uint32_t)p[0] | ((uint32_t)p[1] << 8) |
           ((uint32_t)p[2] << 16) | ((uint32_t)p[3] << 24);
}

static void store_le64(uint8_t* p, uint64_t v) {
    for (unsigned i = 0; i < 8u; ++i) {
        p[i] = (uint8_t)(v >> (8u * i));
    }
}

static uint64_t load_le64(const uint8_t* p) {
    uint64_t v = 0u;
    for (unsigned i = 0; i < 8u; ++i) {
        v |= ((uint64_t)p[i]) << (8u * i);
    }
    return v;
}

static void sha256_init(sha256_ctx_t* ctx) {
    ctx->state[0] = 0x6a09e667u; ctx->state[1] = 0xbb67ae85u;
    ctx->state[2] = 0x3c6ef372u; ctx->state[3] = 0xa54ff53au;
    ctx->state[4] = 0x510e527fu; ctx->state[5] = 0x9b05688cu;
    ctx->state[6] = 0x1f83d9abu; ctx->state[7] = 0x5be0cd19u;
    memset(ctx->block, 0, sizeof(ctx->block));
    ctx->used = 0u;
    ctx->total_bytes = 0u;
}

static void sha256_transform(sha256_ctx_t* ctx, const uint8_t blk[64]) {
    static const uint32_t k[64] = {
        0x428a2f98u,0x71374491u,0xb5c0fbcfu,0xe9b5dba5u,0x3956c25bu,0x59f111f1u,0x923f82a4u,0xab1c5ed5u,
        0xd807aa98u,0x12835b01u,0x243185beu,0x550c7dc3u,0x72be5d74u,0x80deb1feu,0x9bdc06a7u,0xc19bf174u,
        0xe49b69c1u,0xefbe4786u,0x0fc19dc6u,0x240ca1ccu,0x2de92c6fu,0x4a7484aau,0x5cb0a9dcu,0x76f988dau,
        0x983e5152u,0xa831c66du,0xb00327c8u,0xbf597fc7u,0xc6e00bf3u,0xd5a79147u,0x06ca6351u,0x14292967u,
        0x27b70a85u,0x2e1b2138u,0x4d2c6dfcu,0x53380d13u,0x650a7354u,0x766a0abbu,0x81c2c92eu,0x92722c85u,
        0xa2bfe8a1u,0xa81a664bu,0xc24b8b70u,0xc76c51a3u,0xd192e819u,0xd6990624u,0xf40e3585u,0x106aa070u,
        0x19a4c116u,0x1e376c08u,0x2748774cu,0x34b0bcb5u,0x391c0cb3u,0x4ed8aa4au,0x5b9cca4fu,0x682e6ff3u,
        0x748f82eeu,0x78a5636fu,0x84c87814u,0x8cc70208u,0x90befffau,0xa4506cebu,0xbef9a3f7u,0xc67178f2u
    };
    uint32_t w[64];
    for (size_t i = 0; i < 16u; ++i) {
        w[i] = load_be32(blk + 4u * i);
    }
    for (size_t i = 16u; i < 64u; ++i) {
        uint32_t s0 = rotr32(w[i - 15u], 7u) ^ rotr32(w[i - 15u], 18u) ^ (w[i - 15u] >> 3);
        uint32_t s1 = rotr32(w[i - 2u], 17u) ^ rotr32(w[i - 2u], 19u) ^ (w[i - 2u] >> 10);
        w[i] = w[i - 16u] + s0 + w[i - 7u] + s1;
    }
    uint32_t a = ctx->state[0], b = ctx->state[1], c = ctx->state[2], d = ctx->state[3];
    uint32_t e = ctx->state[4], f = ctx->state[5], g = ctx->state[6], h = ctx->state[7];
    for (size_t i = 0; i < 64u; ++i) {
        uint32_t s1 = rotr32(e, 6u) ^ rotr32(e, 11u) ^ rotr32(e, 25u);
        uint32_t ch = (e & f) ^ ((~e) & g);
        uint32_t t1 = h + s1 + ch + k[i] + w[i];
        uint32_t s0 = rotr32(a, 2u) ^ rotr32(a, 13u) ^ rotr32(a, 22u);
        uint32_t maj = (a & b) ^ (a & c) ^ (b & c);
        uint32_t t2 = s0 + maj;
        h = g; g = f; f = e; e = d + t1;
        d = c; c = b; b = a; a = t1 + t2;
    }
    ctx->state[0] += a; ctx->state[1] += b; ctx->state[2] += c; ctx->state[3] += d;
    ctx->state[4] += e; ctx->state[5] += f; ctx->state[6] += g; ctx->state[7] += h;
    secure_zero(w, sizeof(w));
}

static void sha256_update(sha256_ctx_t* ctx, const void* data, size_t len) {
    const uint8_t* p = (const uint8_t*)data;
    ctx->total_bytes += len;
    while (len > 0u) {
        size_t take = 64u - ctx->used;
        if (len < take) take = len;
        memcpy(ctx->block + ctx->used, p, take);
        ctx->used += take;
        p += take;
        len -= take;
        if (ctx->used == 64u) {
            sha256_transform(ctx, ctx->block);
            ctx->used = 0u;
        }
    }
}

static void sha256_final(sha256_ctx_t* ctx, uint8_t out[ULG_SEC_SHA256_BYTES]) {
    uint64_t total_bits = ctx->total_bytes * UINT64_C(8);
    ctx->block[ctx->used++] = 0x80u;
    if (ctx->used > 56u) {
        memset(ctx->block + ctx->used, 0, 64u - ctx->used);
        sha256_transform(ctx, ctx->block);
        ctx->used = 0u;
    }
    memset(ctx->block + ctx->used, 0, 56u - ctx->used);
    for (unsigned i = 0; i < 8u; ++i) {
        ctx->block[56u + i] = (uint8_t)(total_bits >> (56u - 8u * i));
    }
    sha256_transform(ctx, ctx->block);
    for (size_t i = 0; i < 8u; ++i) {
        store_be32(out + 4u * i, ctx->state[i]);
    }
    secure_zero(ctx, sizeof(*ctx));
}

void ulg_sec_sha256(const void* data, size_t len, uint8_t out[ULG_SEC_SHA256_BYTES]) {
    if (!out) return;
    if (!data && len > 0u) {
        memset(out, 0, ULG_SEC_SHA256_BYTES);
        return;
    }
    sha256_ctx_t ctx;
    sha256_init(&ctx);
    if (data && len > 0u) sha256_update(&ctx, data, len);
    sha256_final(&ctx, out);
}

typedef struct hmac_piece_t {
    const void* data;
    size_t      len;
} hmac_piece_t;

static void hmac_sha256_vec(const uint8_t* key, size_t key_len,
                            const hmac_piece_t* pieces, size_t piece_count,
                            uint8_t out[ULG_SEC_SHA256_BYTES]) {
    if (!out) return;
    if ((!key && key_len > 0u) || (!pieces && piece_count > 0u)) {
        memset(out, 0, ULG_SEC_SHA256_BYTES);
        return;
    }
    for (size_t i = 0; i < piece_count; ++i) {
        if (!pieces[i].data && pieces[i].len > 0u) {
            memset(out, 0, ULG_SEC_SHA256_BYTES);
            return;
        }
    }
    uint8_t norm[64];
    memset(norm, 0, sizeof(norm));
    if (key_len > sizeof(norm)) {
        ulg_sec_sha256(key, key_len, norm);
    } else if (key && key_len > 0u) {
        memcpy(norm, key, key_len);
    }
    uint8_t ipad[64], opad[64];
    for (size_t i = 0; i < 64u; ++i) {
        ipad[i] = (uint8_t)(norm[i] ^ 0x36u);
        opad[i] = (uint8_t)(norm[i] ^ 0x5cu);
    }
    uint8_t inner[ULG_SEC_SHA256_BYTES];
    sha256_ctx_t ictx;
    sha256_init(&ictx);
    sha256_update(&ictx, ipad, sizeof(ipad));
    for (size_t i = 0; i < piece_count; ++i) {
        if (pieces[i].data && pieces[i].len > 0u) {
            sha256_update(&ictx, pieces[i].data, pieces[i].len);
        }
    }
    sha256_final(&ictx, inner);

    sha256_ctx_t octx;
    sha256_init(&octx);
    sha256_update(&octx, opad, sizeof(opad));
    sha256_update(&octx, inner, sizeof(inner));
    sha256_final(&octx, out);

    secure_zero(norm, sizeof(norm));
    secure_zero(ipad, sizeof(ipad));
    secure_zero(opad, sizeof(opad));
    secure_zero(inner, sizeof(inner));
}

static void hmac_sha256_lp_vec(const uint8_t* key, size_t key_len,
                               const hmac_piece_t* fields, size_t field_count,
                               uint8_t out[ULG_SEC_SHA256_BYTES]) {
    if (!out) return;
    if ((!key && key_len > 0u) || (!fields && field_count > 0u)) {
        memset(out, 0, ULG_SEC_SHA256_BYTES);
        return;
    }
    for (size_t i = 0; i < field_count; ++i) {
        if ((!fields[i].data && fields[i].len > 0u) || fields[i].len > UINT32_MAX) {
            memset(out, 0, ULG_SEC_SHA256_BYTES);
            return;
        }
    }
    uint8_t norm[64];
    memset(norm, 0, sizeof(norm));
    if (key_len > sizeof(norm)) {
        ulg_sec_sha256(key, key_len, norm);
    } else if (key && key_len > 0u) {
        memcpy(norm, key, key_len);
    }
    uint8_t ipad[64], opad[64];
    for (size_t i = 0; i < 64u; ++i) {
        ipad[i] = (uint8_t)(norm[i] ^ 0x36u);
        opad[i] = (uint8_t)(norm[i] ^ 0x5cu);
    }
    uint8_t inner[ULG_SEC_SHA256_BYTES];
    sha256_ctx_t ictx;
    sha256_init(&ictx);
    sha256_update(&ictx, ipad, sizeof(ipad));
    for (size_t i = 0; i < field_count; ++i) {
        uint8_t len_le[4];
        store_le32(len_le, (uint32_t)fields[i].len);
        sha256_update(&ictx, len_le, sizeof(len_le));
        if (fields[i].data && fields[i].len > 0u) {
            sha256_update(&ictx, fields[i].data, fields[i].len);
        }
    }
    sha256_final(&ictx, inner);

    sha256_ctx_t octx;
    sha256_init(&octx);
    sha256_update(&octx, opad, sizeof(opad));
    sha256_update(&octx, inner, sizeof(inner));
    sha256_final(&octx, out);

    secure_zero(norm, sizeof(norm));
    secure_zero(ipad, sizeof(ipad));
    secure_zero(opad, sizeof(opad));
    secure_zero(inner, sizeof(inner));
}

void ulg_sec_hmac_sha256(const uint8_t* key, size_t key_len,
                         const void* data, size_t data_len,
                         uint8_t out[ULG_SEC_SHA256_BYTES]) {
    hmac_piece_t piece = { data, data_len };
    hmac_sha256_vec(key, key_len, &piece, 1u, out);
}

ulg_sec_status_t ulg_sec_hkdf_sha256(const uint8_t* salt, size_t salt_len,
                                     const uint8_t* ikm, size_t ikm_len,
                                     const uint8_t* info, size_t info_len,
                                     uint8_t* okm, size_t okm_len) {
    if (!ikm || ikm_len == 0u || !okm || okm_len == 0u || okm_len > 255u * ULG_SEC_SHA256_BYTES ||
        (!salt && salt_len > 0u) || (!info && info_len > 0u)) {
        return ULG_SEC_ERR_INVALID_ARG;
    }
    uint8_t zero_salt[ULG_SEC_SHA256_BYTES];
    memset(zero_salt, 0, sizeof(zero_salt));
    const uint8_t* use_salt = (salt && salt_len > 0u) ? salt : zero_salt;
    size_t use_salt_len = (salt && salt_len > 0u) ? salt_len : sizeof(zero_salt);

    uint8_t prk[ULG_SEC_SHA256_BYTES];
    ulg_sec_hmac_sha256(use_salt, use_salt_len, ikm, ikm_len, prk);

    uint8_t prev[ULG_SEC_SHA256_BYTES];
    size_t prev_len = 0u;
    size_t written = 0u;
    uint8_t counter = 1u;

    while (written < okm_len) {
        hmac_piece_t parts[3] = {
            { prev, prev_len },
            { info, info_len },
            { &counter, 1u }
        };
        uint8_t block[ULG_SEC_SHA256_BYTES];
        hmac_sha256_vec(prk, sizeof(prk), parts, 3u, block);
        size_t take = okm_len - written;
        if (take > sizeof(block)) take = sizeof(block);
        memcpy(okm + written, block, take);
        memcpy(prev, block, sizeof(block));
        prev_len = sizeof(block);
        written += take;
        counter++;
        secure_zero(block, sizeof(block));
    }
    secure_zero(prk, sizeof(prk));
    secure_zero(prev, sizeof(prev));
    return ULG_SEC_OK;
}

static int hmac_self_test_rfc4231(void) {
    static const uint8_t expected[ULG_SEC_SHA256_BYTES] = {
        0xb0,0x34,0x4c,0x61,0xd8,0xdb,0x38,0x53,
        0x5c,0xa8,0xaf,0xce,0xaf,0x0b,0xf1,0x2b,
        0x88,0x1d,0xc2,0x00,0xc9,0x83,0x3d,0xa7,
        0x26,0xe9,0x37,0x6c,0x2e,0x32,0xcf,0xf7
    };
    uint8_t key[20];
    memset(key, 0x0b, sizeof(key));
    uint8_t actual[ULG_SEC_SHA256_BYTES];
    ulg_sec_hmac_sha256(key, sizeof(key), "Hi There", 8u, actual);
    int ok = ulg_sec_ct_equal(actual, expected, sizeof(expected));
    secure_zero(key, sizeof(key));
    secure_zero(actual, sizeof(actual));
    return ok;
}

/* ============================================================================
 * Part 1: Untrusted .esk Law Capability, Recursion & Resource Budget Sandbox
 * ============================================================================ */

void ulg_sec_default_esk_policy(ulg_esk_sandbox_policy_t* out_policy) {
    if (!out_policy) return;
    out_policy->fuel_limit = 50000u;
    out_policy->max_memory_bytes = 4u * 1024u * 1024u;
    out_policy->max_ast_nodes = 8192u;
    out_policy->max_ast_depth = 64u;
    out_policy->max_source_bytes = 262144u;
    out_policy->allow_capabilities_mask = 0u;
}

ulg_sec_status_t ulg_sec_install_eshkol_zero_capability_policy(void) {
    static const char* kAllHostCapabilities[9] = {
        "file-read", "file-write", "env-read", "env-write",
        "subprocess", "shell", "network", "ffi", "keychain"
    };
    if (eshkol_capability_runtime_install("") != 1) {
        return ULG_SEC_ERR_INTERNAL;
    }
    if (eshkol_capability_runtime_is_active() != 1) {
        return ULG_SEC_ERR_INTERNAL;
    }
    /* Verify monotonic fail-closed invariant: clearing MUST be refused while active! */
    if (eshkol_capability_runtime_clear() != 0) {
        return ULG_SEC_ERR_INTERNAL;
    }
    for (size_t i = 0; i < 9u; ++i) {
        if (eshkol_capability_runtime_allows(kAllHostCapabilities[i]) != 0) {
            return ULG_SEC_ERR_INTERNAL;
        }
    }
    return ULG_SEC_OK;
}

void ulg_sec_reset_eshkol_policy_host_only(void) {
    eshkol_capability_runtime_host_reset();
}

ulg_sec_status_t ulg_sec_fuel_consume(ulg_fuel_meter_t* meter, uint64_t cost) {
    if (!meter) return ULG_SEC_ERR_INVALID_ARG;
    if (cost > meter->limit || meter->consumed > meter->limit - cost) {
        meter->consumed = meter->limit;
        return ULG_SEC_ERR_FUEL_EXCEEDED;
    }
    meter->consumed += cost;
    return ULG_SEC_OK;
}

typedef struct denied_rule_t {
    const char* name;
    const char* capability;
    int         is_prefix;
} denied_rule_t;

static const denied_rule_t kDeniedEskSymbols[] = {
    /* Host filesystem I/O */
    { "open-input-file",            "file-read",  0 },
    { "open-binary-input-file",     "file-read",  0 },
    { "open-input-bytevector",      "file-read",  0 },
    { "open-output-bytevector",     "file-write", 0 },
    { "call-with-input-file",       "file-read",  0 },
    { "with-input-from-file",       "file-read",  0 },
    { "read-file",                  "file-read",  0 },
    { "file-exists?",               "file-read",  0 },
    { "directory-list",             "file-read",  0 },
    { "load",                       "file-read",  0 },
    { "include",                    "file-read",  0 },
    { "include-ci",                 "file-read",  0 },
    { "include-shared",             "file-read",  0 },
    { "import",                     "file-read",  0 },
    { "fopen",                      "file-read",  0 },
    { "fread",                      "file-read",  0 },
    { "open-output-file",           "file-write", 0 },
    { "open-binary-output-file",    "file-write", 0 },
    { "call-with-output-file",      "file-write", 0 },
    { "with-output-to-file",        "file-write", 0 },
    { "write-file",                 "file-write", 0 },
    { "delete-file",                "file-write", 0 },
    { "rename-file",                "file-write", 0 },
    { "copy-file",                  "file-write", 0 },
    { "create-directory",           "file-write", 0 },
    { "delete-directory",           "file-write", 0 },
    { "fwrite",                     "file-write", 0 },
    { "unlink",                     "file-write", 0 },
    { "remove",                     "file-write", 0 },
    { "chmod",                      "file-write", 0 },
    { "chown",                      "file-write", 0 },
    /* Processes, pipes, shell */
    { "system",                     "shell",      0 },
    { "shell",                      "shell",      0 },
    { "popen",                      "subprocess", 0 },
    { "pclose",                     "subprocess", 0 },
    { "exec",                       "subprocess", 0 },
    { "execl",                      "subprocess", 0 },
    { "execv",                      "subprocess", 0 },
    { "execve",                     "subprocess", 0 },
    { "process",                    "subprocess", 0 },
    { "process-",                   "subprocess", 1 },
    { "open-process",               "subprocess", 0 },
    { "spawn",                      "subprocess", 0 },
    { "fork",                       "subprocess", 0 },
    { "run-command",                "subprocess", 0 },
    { "exit",                       "subprocess", 0 },
    { "emergency-exit",             "subprocess", 0 },
    { "abort",                      "subprocess", 0 },
    /* Raw FFI / extern / capability bypass */
    { "extern",                     "ffi",        0 },
    { "extern-var",                 "ffi",        0 },
    { "dlopen",                     "ffi",        0 },
    { "dlsym",                      "ffi",        0 },
    { "dlclose",                    "ffi",        0 },
    { "ffi-call",                   "ffi",        0 },
    { "c-lambda",                   "ffi",        0 },
    { "foreign-lambda",             "ffi",        0 },
    { "foreign-procedure",          "ffi",        0 },
    { "eshkol_capability_runtime",  "ffi",        1 },
    /* Network sockets */
    { "socket",                     "network",    0 },
    { "connect",                    "network",    0 },
    { "bind",                       "network",    0 },
    { "listen",                     "network",    0 },
    { "accept",                     "network",    0 },
    { "sendto",                     "network",    0 },
    { "recvfrom",                   "network",    0 },
    { "fetch",                      "network",    0 },
    { "curl",                       "network",    0 },
    { "http-",                      "network",    1 },
    { "https-",                     "network",    1 },
    { "tcp-",                       "network",    1 },
    { "udp-",                       "network",    1 },
    { "ws-",                        "network",    1 },
    { "wss-",                       "network",    1 },
    { "websocket-",                 "network",    1 },
    { "unix-socket-",               "network",    1 },
    { "dns-",                       "network",    1 },
    { "tls-",                       "network",    1 },
    { "net-",                       "network",    1 },
    /* Environment, keychain, dynamic eval / macros / control / symbol forging */
    { "getenv",                     "env-read",   0 },
    { "get-environment-variable",   "env-read",   0 },
    { "get-environment-variables",  "env-read",   0 },
    { "setenv",                     "env-write",  0 },
    { "unsetenv",                   "env-write",  0 },
    { "putenv",                     "env-write",  0 },
    { "keychain",                   "keychain",   1 },
    { "eval",                       "ffi",        0 },
    { "apply",                      "ffi",        0 },
    { "compile",                    "ffi",        0 },
    { "define-syntax",              "ffi",        0 },
    { "syntax-rules",               "ffi",        0 },
    { "define-macro",               "ffi",        0 },
    { "dynamic-wind",               "ffi",        0 },
    { "parameterize",               "ffi",        0 },
    { "environment",                "ffi",        0 },
    { "scheme-report-environment",  "ffi",        0 },
    { "null-environment",           "ffi",        0 },
    { "interaction-environment",    "ffi",        0 },
    { "string->symbol",             "ffi",        0 },
    { "datum->syntax",              "ffi",        0 },
    { "dynamic-require",            "ffi",        0 },
    { "call/cc",                    "ffi",        0 },
    { "call-with-current-continuation", "ffi",    0 }
};

/* Strict closed pure-math, vector, tensor & autodiff primitive allowlist. */
static const char* const kAllowedPurePrimitives[] = {
    /* Pure arithmetic & comparisons */
    "+", "-", "*", "/", "=", "<", "<=", ">", ">=",
    "not", "abs", "min", "max", "sqrt", "exp", "log", "log10", "log2",
    "sin", "cos", "tan", "asin", "acos", "atan", "atan2",
    "sinh", "cosh", "tanh", "asinh", "acosh", "atanh",
    "expt", "pow", "square", "floor", "ceiling", "truncate", "round",
    "modulo", "remainder", "quotient", "gcd", "lcm", "exact", "inexact",
    "zero?", "positive?", "negative?", "even?", "odd?",
    "finite?", "infinite?", "nan?", "number?", "real?", "integer?", "boolean?",
    "eq?", "eqv?", "equal?",
    /* Pure constants */
    "pi", "e", "else", "#t", "#f", "#true", "#false",
    /* Pure list, pair, vector, tensor & autodiff constructors/accessors */
    "cons", "car", "cdr", "caar", "cadr", "cdar", "cddr",
    "list", "list-ref", "length", "null?", "pair?", "list?", "append", "reverse",
    "vector", "make-vector", "vector-ref", "vector-length", "vector?",
    "make-bytevector", "bytevector-length", "make-string", "string-length",
    "tensor", "make-tensor", "tensor-ref", "tensor-shape", "tensor-rank",
    "tensor-add", "tensor-sub", "tensor-mul", "tensor-div", "tensor-scale",
    "tensor-dot", "tensor-matmul", "tensor-transpose", "tensor-trace", "tensor-det",
    "dot", "cross", "norm", "vadd", "vsub", "vmul", "vscale", "vnorm",
    "derivative", "gradient", "jacobian", "hessian", "divergence", "curl", "laplacian",
    "dual", "make-dual", "dual-value", "dual-deriv",
    "taylor-model", "make-taylor-model", "taylor-model-eval", "taylor-model-remainder",
    "interval", "make-interval", "interval-lo", "interval-hi",
    "clamp", "lerp", "fma", "hypot", "copysign", "cbrt", "erf", "erfc"
};

static int is_allowed_pure_primitive(const char* sym_lower) {
    size_t count = sizeof(kAllowedPurePrimitives) / sizeof(kAllowedPurePrimitives[0]);
    for (size_t i = 0; i < count; ++i) {
        if (strcmp(sym_lower, kAllowedPurePrimitives[i]) == 0) return 1;
    }
    return 0;
}

static int is_numeric_literal(const char* tok) {
    if (!tok || tok[0] == '\0') return 0;
    const char* p = tok;
    if (*p == '+' || *p == '-') p++;
    if (*p == '\0') return 0;
    int has_digit = 0;
    int has_dot = 0;
    while (*p) {
        if (isdigit((unsigned char)*p)) {
            has_digit = 1;
            p++;
        } else if (*p == '.' && !has_dot) {
            has_dot = 1;
            p++;
        } else if ((*p == 'e' || *p == 'E') && has_digit) {
            p++;
            if (*p == '+' || *p == '-') p++;
            if (!isdigit((unsigned char)*p)) return 0;
            while (isdigit((unsigned char)*p)) p++;
            return *p == '\0';
        } else {
            return 0;
        }
    }
    return has_digit;
}

static const denied_rule_t* match_denied_symbol(const char* sym_lower) {
    size_t count = sizeof(kDeniedEskSymbols) / sizeof(kDeniedEskSymbols[0]);
    for (size_t i = 0; i < count; ++i) {
        const denied_rule_t* r = &kDeniedEskSymbols[i];
        if (r->is_prefix) {
            size_t plen = strlen(r->name);
            if (strncmp(sym_lower, r->name, plen) == 0) return r;
        } else {
            if (strcmp(sym_lower, r->name) == 0) return r;
        }
    }
    return NULL;
}

static int is_allowed_require_module(const char* mod_lower) {
    if (!mod_lower || mod_lower[0] == '\0') return 0;
    if (strstr(mod_lower, "..") != NULL || strchr(mod_lower, '/') != NULL ||
        strchr(mod_lower, '\\') != NULL) {
        return 0;
    }
    return strncmp(mod_lower, "core.ad.", 8) == 0 ||
           strncmp(mod_lower, "core.math.", 10) == 0 ||
           strncmp(mod_lower, "core.list.", 10) == 0 ||
           strncmp(mod_lower, "core.vector.", 12) == 0;
}

#define MAX_TRACKED_FNS      128u
#define MAX_CALL_EDGES       512u
#define MAX_LOCAL_VARS       256u
#define MAX_UNRESOLVED_REFS 1024u

typedef enum esk_datum_kind_t {
    DATUM_NONE   = 0,
    DATUM_SYMBOL = 1,
    DATUM_NUMBER = 2,
    DATUM_STRING = 3,
    DATUM_LIST   = 4,
    DATUM_QUOTED = 5,
    DATUM_COLON  = 6,
    DATUM_VECTOR = 7
} esk_datum_kind_t;

typedef struct esk_call_edge_t {
    int  caller_fn;
    char callee[64];
} esk_call_edge_t;

typedef struct esk_unresolved_ref_t {
    char name[64];
    int  is_call_head;
} esk_unresolved_ref_t;

typedef struct esk_parser_t {
    const char* src;
    size_t      len;
    size_t      pos;
    const ulg_esk_sandbox_policy_t* policy;
    ulg_esk_audit_report_t*         report;
    uint32_t    depth;
    uint32_t    quote_depth;
    uint32_t    unquote_depth;
    uint32_t    fn_count;
    char        fn_names[MAX_TRACKED_FNS][64];
    uint8_t     fn_is_callable[MAX_TRACKED_FNS];
    uint8_t     fn_calls[MAX_TRACKED_FNS][MAX_TRACKED_FNS];
    uint32_t    edge_count;
    esk_call_edge_t edges[MAX_CALL_EDGES];
    uint32_t    local_count;
    char        local_vars[MAX_LOCAL_VARS][64];
    uint32_t    unresolved_count;
    esk_unresolved_ref_t unresolved[MAX_UNRESOLVED_REFS];
    int         current_fn;
} esk_parser_t;

static void report_fail(esk_parser_t* p, ulg_sec_status_t st,
                        const char* sym, const char* cap, const char* msg) {
    if (p->report->status != ULG_SEC_OK) return;
    p->report->status = st;
    if (sym) {
        snprintf(p->report->denied_symbol, sizeof(p->report->denied_symbol), "%s", sym);
    }
    if (cap) {
        snprintf(p->report->denied_capability, sizeof(p->report->denied_capability), "%s", cap);
    }
    if (msg) {
        snprintf(p->report->detail, sizeof(p->report->detail), "%s", msg);
    }
}

static int find_or_add_fn(esk_parser_t* p, const char* name, int is_callable) {
    for (uint32_t i = 0; i < p->fn_count; ++i) {
        if (strcmp(p->fn_names[i], name) == 0) {
            if (is_callable) p->fn_is_callable[i] = 1u;
            return (int)i;
        }
    }
    if (p->fn_count >= MAX_TRACKED_FNS) {
        report_fail(p, ULG_SEC_ERR_AST_LIMIT, name, NULL,
                    "Tracked definition limit (MAX_TRACKED_FNS) exceeded");
        return -1;
    }
    uint32_t idx = p->fn_count++;
    snprintf(p->fn_names[idx], sizeof(p->fn_names[idx]), "%s", name);
    p->fn_is_callable[idx] = (uint8_t)(is_callable ? 1u : 0u);
    return (int)idx;
}

static int is_local_var(const esk_parser_t* p, const char* name) {
    for (uint32_t i = p->local_count; i > 0u; --i) {
        if (strcmp(p->local_vars[i - 1u], name) == 0) return 1;
    }
    return 0;
}

static int push_local_var(esk_parser_t* p, const char* name) {
    if (p->local_count >= MAX_LOCAL_VARS) {
        report_fail(p, ULG_SEC_ERR_AST_LIMIT, name, NULL,
                    "Lexical binding limit (MAX_LOCAL_VARS) exceeded");
        return 0;
    }
    snprintf(p->local_vars[p->local_count], sizeof(p->local_vars[p->local_count]), "%s", name);
    p->local_count++;
    return 1;
}

static int record_unresolved_ref(esk_parser_t* p, const char* name, int is_call_head) {
    if (p->unresolved_count >= MAX_UNRESOLVED_REFS) {
        report_fail(p, ULG_SEC_ERR_AST_LIMIT, name, NULL,
                    "Symbol reference table limit exceeded");
        return 0;
    }
    snprintf(p->unresolved[p->unresolved_count].name,
             sizeof(p->unresolved[p->unresolved_count].name), "%s", name);
    p->unresolved[p->unresolved_count].is_call_head = is_call_head;
    p->unresolved_count++;
    return 1;
}

static int record_call_edge(esk_parser_t* p, const char* callee) {
    if (p->current_fn < 0) return 1;
    if (p->edge_count >= MAX_CALL_EDGES) {
        report_fail(p, ULG_SEC_ERR_AST_LIMIT, callee, NULL,
                    "Call graph edge limit (MAX_CALL_EDGES) exceeded");
        return 0;
    }
    p->edges[p->edge_count].caller_fn = p->current_fn;
    snprintf(p->edges[p->edge_count].callee, sizeof(p->edges[p->edge_count].callee), "%s", callee);
    p->edge_count++;
    return 1;
}

static int skip_ws_and_comments(esk_parser_t* p) {
    while (p->pos < p->len) {
        char c = p->src[p->pos];
        if (c == ' ' || c == '\t' || c == '\r' || c == '\n') {
            p->pos++;
            continue;
        }
        if (c == ';') {
            while (p->pos < p->len && p->src[p->pos] != '\n') p->pos++;
            continue;
        }
        if (c == '#' && p->pos + 1u < p->len && p->src[p->pos + 1u] == '|') {
            report_fail(p, ULG_SEC_ERR_CAPABILITY_DENIED, "#|", "parser-differential",
                        "Block comment syntax #| is forbidden in untrusted .esk laws");
            return 0;
        }
        if (c == '|' && p->pos + 1u < p->len && p->src[p->pos + 1u] == '#') {
            report_fail(p, ULG_SEC_ERR_CAPABILITY_DENIED, "|#", "parser-differential",
                        "Block comment close |# is forbidden in untrusted .esk laws");
            return 0;
        }
        break;
    }
    return 1;
}

static int is_delim(char c) {
    return c == ' ' || c == '\t' || c == '\r' || c == '\n' ||
           c == '(' || c == ')' || c == '[' || c == ']' ||
           c == '"' || c == ';' || c == '\'' || c == '`' || c == ',' ||
           c == ':';
}

static int check_not_denied(esk_parser_t* p, const char* sym) {
    const denied_rule_t* denied = match_denied_symbol(sym);
    if (denied) {
        if (eshkol_capability_runtime_is_active() == 1 &&
            eshkol_capability_runtime_allows(denied->capability) == 0) {
            report_fail(p, ULG_SEC_ERR_CAPABILITY_DENIED, sym, denied->capability,
                        "Denied by live Eshkol capability policy & ULG sandbox");
            return 0;
        }
        report_fail(p, ULG_SEC_ERR_CAPABILITY_DENIED, sym, denied->capability,
                    "Forbidden host capability primitive in untrusted .esk law");
        return 0;
    }
    return 1;
}

static int read_symbol_lower(esk_parser_t* p, char* out, size_t out_cap) {
    if (p->pos >= p->len) {
        report_fail(p, ULG_SEC_ERR_SYNTAX, NULL, NULL, "Unexpected end of input while reading symbol");
        return 0;
    }
    if (p->src[p->pos] == '|') {
        report_fail(p, ULG_SEC_ERR_CAPABILITY_DENIED, "|", "parser-differential",
                    "Pipe-escaped |...| symbols are forbidden in untrusted .esk laws");
        return 0;
    }
    if (p->src[p->pos] == '\\') {
        report_fail(p, ULG_SEC_ERR_CAPABILITY_DENIED, "\\", "parser-differential",
                    "Backslash-escaped symbols are forbidden in untrusted .esk laws");
        return 0;
    }
    size_t start_pos = p->pos;
    size_t w = 0u;
    while (p->pos < p->len && !is_delim(p->src[p->pos])) {
        char ch = p->src[p->pos++];
        if (ch == '|' || ch == '\\') {
            report_fail(p, ULG_SEC_ERR_CAPABILITY_DENIED,
                        ch == '|' ? "|" : "\\", "parser-differential",
                        "Pipe or backslash escape in symbol is forbidden in untrusted .esk laws");
            return 0;
        }
        if ((unsigned char)ch < 0x21u || (unsigned char)ch > 0x7eu) {
            report_fail(p, ULG_SEC_ERR_SYNTAX, NULL, NULL, "Non-ASCII or control byte in symbol");
            return 0;
        }
        if (w + 1u >= out_cap) {
            report_fail(p, ULG_SEC_ERR_SYNTAX, NULL, NULL, "Symbol exceeds maximum allowed length");
            return 0;
        }
        out[w++] = (char)tolower((unsigned char)ch);
    }
    if (p->pos == start_pos || w == 0u) {
        report_fail(p, ULG_SEC_ERR_SYNTAX, NULL, NULL, "Expected valid symbol token");
        return 0;
    }
    out[w] = '\0';
    return 1;
}

static int account_node_and_fuel(esk_parser_t* p, uint64_t fuel_cost) {
    p->report->ast_node_count++;
    if (p->report->ast_node_count > p->policy->max_ast_nodes) {
        report_fail(p, ULG_SEC_ERR_AST_LIMIT, NULL, NULL, "AST node budget exceeded");
        return 0;
    }
    if (fuel_cost > p->policy->fuel_limit ||
        p->report->estimated_fuel > p->policy->fuel_limit - fuel_cost) {
        p->report->estimated_fuel = p->policy->fuel_limit + 1u;
        report_fail(p, ULG_SEC_ERR_FUEL_EXCEEDED, NULL, NULL, "Static fuel budget exceeded");
        return 0;
    }
    p->report->estimated_fuel += fuel_cost;
    return 1;
}

static int enter_depth(esk_parser_t* p) {
    p->depth++;
    if (p->depth > p->report->max_depth_observed) {
        p->report->max_depth_observed = p->depth;
    }
    if (p->depth > p->policy->max_ast_depth) {
        report_fail(p, ULG_SEC_ERR_AST_LIMIT, NULL, NULL, "AST nesting depth exceeded");
        return 0;
    }
    return 1;
}

static int parse_datum(esk_parser_t* p, char* head_out, size_t head_cap,
                       esk_datum_kind_t* kind_out, int is_call_head);

static int parse_param_list(esk_parser_t* p, int push_locals) {
    if (!skip_ws_and_comments(p)) return 0;
    if (p->pos >= p->len || p->src[p->pos] != '(') {
        report_fail(p, ULG_SEC_ERR_SYNTAX, NULL, NULL, "Expected '(' for parameter list");
        return 0;
    }
    p->pos++;
    if (!enter_depth(p)) return 0;
    if (!account_node_and_fuel(p, 1u)) return 0;

    while (1) {
        if (!skip_ws_and_comments(p)) return 0;
        if (p->pos >= p->len) {
            report_fail(p, ULG_SEC_ERR_SYNTAX, NULL, NULL, "Unclosed parameter list");
            return 0;
        }
        if (p->src[p->pos] == ')') {
            p->pos++;
            break;
        }
        if (is_delim(p->src[p->pos])) {
            report_fail(p, ULG_SEC_ERR_SYNTAX, NULL, NULL, "Non-symbol parameter in signature");
            return 0;
        }
        size_t before_pos = p->pos;
        char arg[64];
        if (!read_symbol_lower(p, arg, sizeof(arg))) return 0;
        if (p->pos <= before_pos) {
            report_fail(p, ULG_SEC_ERR_SYNTAX, NULL, NULL, "Zero-progress parameter parse");
            return 0;
        }
        if (is_numeric_literal(arg) || !check_not_denied(p, arg)) {
            if (p->report->status == ULG_SEC_OK) {
                report_fail(p, ULG_SEC_ERR_SYNTAX, arg, NULL, "Numeric literal cannot be parameter name");
            }
            return 0;
        }
        if (!account_node_and_fuel(p, 1u)) return 0;
        if (push_locals && !push_local_var(p, arg)) return 0;
    }
    p->depth--;
    return 1;
}

static int parse_let_bindings(esk_parser_t* p, int sequential) {
    if (!skip_ws_and_comments(p)) return 0;
    if (p->pos >= p->len || p->src[p->pos] != '(') {
        report_fail(p, ULG_SEC_ERR_SYNTAX, NULL, NULL, "Expected '(' for let binding list");
        return 0;
    }
    p->pos++;
    if (!enter_depth(p)) return 0;
    if (!account_node_and_fuel(p, 1u)) return 0;

    char deferred[MAX_LOCAL_VARS][64];
    uint32_t deferred_count = 0u;

    while (1) {
        if (!skip_ws_and_comments(p)) return 0;
        if (p->pos >= p->len) {
            report_fail(p, ULG_SEC_ERR_SYNTAX, NULL, NULL, "Unclosed let binding list");
            return 0;
        }
        if (p->src[p->pos] == ')') {
            p->pos++;
            break;
        }
        if (p->src[p->pos] != '(' && p->src[p->pos] != '[') {
            report_fail(p, ULG_SEC_ERR_SYNTAX, NULL, NULL, "Expected binding pair '(var expr)' in let");
            return 0;
        }
        char pair_close = (p->src[p->pos] == '[') ? ']' : ')';
        p->pos++;
        if (!enter_depth(p)) return 0;
        if (!account_node_and_fuel(p, 1u)) return 0;

        if (!skip_ws_and_comments(p)) return 0;
        if (p->pos >= p->len || is_delim(p->src[p->pos])) {
            report_fail(p, ULG_SEC_ERR_SYNTAX, NULL, NULL, "Expected binding variable name in let");
            return 0;
        }
        size_t before_pos = p->pos;
        char vname[64];
        if (!read_symbol_lower(p, vname, sizeof(vname))) return 0;
        if (p->pos <= before_pos) {
            report_fail(p, ULG_SEC_ERR_SYNTAX, NULL, NULL, "Zero-progress let variable parse");
            return 0;
        }
        if (is_numeric_literal(vname) || !check_not_denied(p, vname)) {
            if (p->report->status == ULG_SEC_OK) {
                report_fail(p, ULG_SEC_ERR_SYNTAX, vname, NULL, "Invalid let binding name");
            }
            return 0;
        }
        if (!account_node_and_fuel(p, 1u)) return 0;

        /* Parse initializer expression */
        if (!skip_ws_and_comments(p)) return 0;
        if (p->pos >= p->len || p->src[p->pos] == pair_close) {
            report_fail(p, ULG_SEC_ERR_SYNTAX, NULL, NULL, "Missing initializer expression in let binding");
            return 0;
        }
        if (!parse_datum(p, NULL, 0u, NULL, 0)) return 0;

        if (!skip_ws_and_comments(p)) return 0;
        if (p->pos >= p->len || p->src[p->pos] != pair_close) {
            report_fail(p, ULG_SEC_ERR_SYNTAX, NULL, NULL, "Expected closing delimiter after let binding");
            return 0;
        }
        p->pos++;
        p->depth--;

        if (sequential) {
            if (!push_local_var(p, vname)) return 0;
        } else {
            if (deferred_count >= MAX_LOCAL_VARS) {
                report_fail(p, ULG_SEC_ERR_AST_LIMIT, vname, NULL, "Too many let bindings");
                return 0;
            }
            snprintf(deferred[deferred_count], sizeof(deferred[deferred_count]), "%s", vname);
            deferred_count++;
        }
    }

    for (uint32_t i = 0; i < deferred_count; ++i) {
        if (!push_local_var(p, deferred[i])) return 0;
    }
    p->depth--;
    return 1;
}

static int parse_list(esk_parser_t* p, char close_ch) {
    if (!enter_depth(p)) return 0;
    if (!account_node_and_fuel(p, 2u)) return 0;

    int in_quote = (p->quote_depth > p->unquote_depth);

    /* Quoted list datum: inspect every inner datum against parser differentials & deny list */
    if (in_quote) {
        while (1) {
            if (!skip_ws_and_comments(p)) return 0;
            if (p->pos >= p->len) {
                report_fail(p, ULG_SEC_ERR_SYNTAX, NULL, NULL, "Unclosed quoted S-expression list");
                return 0;
            }
            if (p->src[p->pos] == close_ch) {
                p->pos++;
                break;
            }
            if (!parse_datum(p, NULL, 0u, NULL, 0)) return 0;
        }
        p->depth--;
        return 1;
    }

    if (!skip_ws_and_comments(p)) return 0;
    if (p->pos >= p->len) {
        report_fail(p, ULG_SEC_ERR_SYNTAX, NULL, NULL, "Unclosed S-expression list");
        return 0;
    }
    if (p->src[p->pos] == close_ch) {
        report_fail(p, ULG_SEC_ERR_SYNTAX, NULL, NULL, "Empty call expression () is forbidden");
        return 0;
    }

    /* Call-head MUST be a plain unquoted symbol (reject anonymous ((lambda ...) ...) calls!) */
    char head_sym[64];
    head_sym[0] = '\0';
    esk_datum_kind_t head_kind = DATUM_NONE;
    if (p->src[p->pos] == '(' || p->src[p->pos] == '[') {
        report_fail(p, ULG_SEC_ERR_RECURSION, "(...)", "control-flow",
                    "Anonymous / dynamic call head ((...) ...) is forbidden in untrusted .esk laws");
        return 0;
    }
    if (!parse_datum(p, head_sym, sizeof(head_sym), &head_kind, 1)) return 0;
    if (head_kind != DATUM_SYMBOL || head_sym[0] == '\0') {
        report_fail(p, ULG_SEC_ERR_CAPABILITY_DENIED, head_sym, "eval",
                    "Non-symbol operator in call position is forbidden");
        return 0;
    }

    int saved_fn = p->current_fn;
    uint32_t saved_locals = p->local_count;

    /* ---- Special Form: (require mod1 mod2 ...) ---- */
    if (strcmp(head_sym, "require") == 0) {
        int arg_count = 0;
        while (1) {
            if (!skip_ws_and_comments(p)) return 0;
            if (p->pos >= p->len) {
                report_fail(p, ULG_SEC_ERR_SYNTAX, NULL, NULL, "Unclosed (require ...) form");
                return 0;
            }
            if (p->src[p->pos] == close_ch) {
                p->pos++;
                break;
            }
            /* Require arguments MUST be plain unquoted symbols (not strings, lists, or quotes) */
            if (is_delim(p->src[p->pos])) {
                report_fail(p, ULG_SEC_ERR_CAPABILITY_DENIED, "require", "file-read",
                            "Untrusted (require ...) arguments must be pure allowlisted module symbols");
                return 0;
            }
            char mod_tok[64];
            if (!read_symbol_lower(p, mod_tok, sizeof(mod_tok))) return 0;
            if (!account_node_and_fuel(p, 1u)) return 0;
            if (!check_not_denied(p, mod_tok)) return 0;
            if (!is_allowed_require_module(mod_tok)) {
                report_fail(p, ULG_SEC_ERR_CAPABILITY_DENIED, mod_tok, "file-read",
                            "Untrusted .esk law may only require pure core.ad/core.math/core.list/core.vector modules");
                return 0;
            }
            arg_count++;
        }
        if (arg_count == 0) {
            report_fail(p, ULG_SEC_ERR_SYNTAX, "require", NULL, "Empty (require) form");
            return 0;
        }
        p->depth--;
        return 1;
    }

    /* ---- Special Form: (define (fn args...) body...) or (define name expr) ---- */
    if (strcmp(head_sym, "define") == 0) {
        if (!skip_ws_and_comments(p)) return 0;
        if (p->pos >= p->len || p->src[p->pos] == close_ch) {
            report_fail(p, ULG_SEC_ERR_SYNTAX, "define", NULL, "Incomplete (define ...) form");
            return 0;
        }
        int fid = -1;
        if (p->src[p->pos] == '(') {
            p->pos++;
            if (!enter_depth(p)) return 0;
            if (!account_node_and_fuel(p, 1u)) return 0;
            if (!skip_ws_and_comments(p)) return 0;
            if (p->pos >= p->len || is_delim(p->src[p->pos])) {
                report_fail(p, ULG_SEC_ERR_SYNTAX, "define", NULL, "Expected function name in (define (fn ...) ...)");
                return 0;
            }
            size_t before_fn = p->pos;
            char fname[64];
            if (!read_symbol_lower(p, fname, sizeof(fname))) return 0;
            if (p->pos <= before_fn || is_numeric_literal(fname) || !check_not_denied(p, fname)) {
                if (p->report->status == ULG_SEC_OK) {
                    report_fail(p, ULG_SEC_ERR_SYNTAX, fname, NULL, "Invalid function name in define");
                }
                return 0;
            }
            if (!account_node_and_fuel(p, 1u)) return 0;
            fid = find_or_add_fn(p, fname, 1);
            if (fid < 0) return 0;

            /* Parse parameter symbols strictly: reject non-symbol params immediately! */
            while (1) {
                if (!skip_ws_and_comments(p)) return 0;
                if (p->pos >= p->len) {
                    report_fail(p, ULG_SEC_ERR_SYNTAX, fname, NULL, "Unclosed parameter list in define");
                    return 0;
                }
                if (p->src[p->pos] == ')') {
                    p->pos++;
                    break;
                }
                if (is_delim(p->src[p->pos])) {
                    report_fail(p, ULG_SEC_ERR_SYNTAX, fname, NULL, "Non-symbol parameter in (define (fn ...))");
                    return 0;
                }
                size_t before_pos = p->pos;
                char arg[64];
                if (!read_symbol_lower(p, arg, sizeof(arg))) return 0;
                if (p->pos <= before_pos) {
                    report_fail(p, ULG_SEC_ERR_SYNTAX, fname, NULL, "Zero-progress parameter parse in define");
                    return 0;
                }
                if (is_numeric_literal(arg) || !check_not_denied(p, arg)) {
                    if (p->report->status == ULG_SEC_OK) {
                        report_fail(p, ULG_SEC_ERR_SYNTAX, arg, NULL, "Invalid parameter name in define");
                    }
                    return 0;
                }
                if (!account_node_and_fuel(p, 1u)) return 0;
                if (!push_local_var(p, arg)) return 0;
            }
            p->depth--;
        } else {
            if (is_delim(p->src[p->pos])) {
                report_fail(p, ULG_SEC_ERR_SYNTAX, "define", NULL, "Expected symbol name in (define name expr)");
                return 0;
            }
            char vname[64];
            if (!read_symbol_lower(p, vname, sizeof(vname))) return 0;
            if (is_numeric_literal(vname) || !check_not_denied(p, vname)) {
                if (p->report->status == ULG_SEC_OK) {
                    report_fail(p, ULG_SEC_ERR_SYNTAX, vname, NULL, "Invalid identifier name in define");
                }
                return 0;
            }
            if (!account_node_and_fuel(p, 1u)) return 0;
            fid = find_or_add_fn(p, vname, 1);
            if (fid < 0) return 0;
        }

        p->current_fn = fid;
        int body_count = 0;
        while (1) {
            if (!skip_ws_and_comments(p)) return 0;
            if (p->pos >= p->len) {
                report_fail(p, ULG_SEC_ERR_SYNTAX, "define", NULL, "Unclosed (define ...) form");
                return 0;
            }
            if (p->src[p->pos] == close_ch) {
                p->pos++;
                break;
            }
            if (!parse_datum(p, NULL, 0u, NULL, 0)) return 0;
            body_count++;
        }
        p->local_count = saved_locals;
        p->current_fn = saved_fn;
        p->depth--;
        if (body_count == 0) {
            report_fail(p, ULG_SEC_ERR_SYNTAX, "define", NULL, "Missing body in (define ...)");
            return 0;
        }
        return 1;
    }

    /* ---- Special Form: (lambda (params...) body...) ---- */
    if (strcmp(head_sym, "lambda") == 0) {
        if (!parse_param_list(p, 1)) return 0;
        int body_count = 0;
        while (1) {
            if (!skip_ws_and_comments(p)) return 0;
            if (p->pos >= p->len) {
                report_fail(p, ULG_SEC_ERR_SYNTAX, "lambda", NULL, "Unclosed (lambda ...) form");
                return 0;
            }
            if (p->src[p->pos] == close_ch) {
                p->pos++;
                break;
            }
            if (!parse_datum(p, NULL, 0u, NULL, 0)) return 0;
            body_count++;
        }
        p->local_count = saved_locals;
        p->depth--;
        if (body_count == 0) {
            report_fail(p, ULG_SEC_ERR_SYNTAX, "lambda", NULL, "Missing body in (lambda ...)");
            return 0;
        }
        return 1;
    }

    /* ---- Special Form: (let [name] ((v e)...) body...) and (let* ((v e)...) body...) ---- */
    if (strcmp(head_sym, "let") == 0 || strcmp(head_sym, "let*") == 0) {
        int is_seq = (strcmp(head_sym, "let*") == 0);
        int loop_fid = -1;
        if (!skip_ws_and_comments(p)) return 0;
        if (!is_seq && p->pos < p->len && p->src[p->pos] != '(') {
            if (is_delim(p->src[p->pos])) {
                report_fail(p, ULG_SEC_ERR_SYNTAX, "let", NULL, "Invalid named-let identifier");
                return 0;
            }
            char lname[64];
            if (!read_symbol_lower(p, lname, sizeof(lname))) return 0;
            if (is_numeric_literal(lname) || !check_not_denied(p, lname)) {
                if (p->report->status == ULG_SEC_OK) {
                    report_fail(p, ULG_SEC_ERR_SYNTAX, lname, NULL, "Invalid named-let name");
                }
                return 0;
            }
            if (!account_node_and_fuel(p, 32u)) return 0;
            loop_fid = find_or_add_fn(p, lname, 1);
            if (loop_fid < 0) return 0;
        }
        if (!parse_let_bindings(p, is_seq)) return 0;
        if (loop_fid >= 0) p->current_fn = loop_fid;
        int body_count = 0;
        while (1) {
            if (!skip_ws_and_comments(p)) return 0;
            if (p->pos >= p->len) {
                report_fail(p, ULG_SEC_ERR_SYNTAX, head_sym, NULL, "Unclosed (let ...) form");
                return 0;
            }
            if (p->src[p->pos] == close_ch) {
                p->pos++;
                break;
            }
            if (!parse_datum(p, NULL, 0u, NULL, 0)) return 0;
            body_count++;
        }
        p->local_count = saved_locals;
        p->current_fn = saved_fn;
        p->depth--;
        if (body_count == 0) {
            report_fail(p, ULG_SEC_ERR_SYNTAX, head_sym, NULL, "Missing body in (let ...)");
            return 0;
        }
        return 1;
    }

    /* ---- Special Form: (cond (test expr...) ... (else expr...)) ---- */
    if (strcmp(head_sym, "cond") == 0) {
        int clause_count = 0;
        while (1) {
            if (!skip_ws_and_comments(p)) return 0;
            if (p->pos >= p->len) {
                report_fail(p, ULG_SEC_ERR_SYNTAX, "cond", NULL, "Unclosed (cond ...) form");
                return 0;
            }
            if (p->src[p->pos] == close_ch) {
                p->pos++;
                break;
            }
            if (p->src[p->pos] != '(' && p->src[p->pos] != '[') {
                report_fail(p, ULG_SEC_ERR_SYNTAX, "cond", NULL, "Expected clause list in cond");
                return 0;
            }
            char c_close = (p->src[p->pos] == '[') ? ']' : ')';
            p->pos++;
            if (!enter_depth(p)) return 0;
            if (!account_node_and_fuel(p, 1u)) return 0;
            int elems = 0;
            while (1) {
                if (!skip_ws_and_comments(p)) return 0;
                if (p->pos >= p->len) {
                    report_fail(p, ULG_SEC_ERR_SYNTAX, "cond", NULL, "Unclosed cond clause");
                    return 0;
                }
                if (p->src[p->pos] == c_close) {
                    p->pos++;
                    break;
                }
                if (!parse_datum(p, NULL, 0u, NULL, 0)) return 0;
                elems++;
            }
            p->depth--;
            if (elems == 0) {
                report_fail(p, ULG_SEC_ERR_SYNTAX, "cond", NULL, "Empty cond clause");
                return 0;
            }
            clause_count++;
        }
        p->depth--;
        if (clause_count == 0) {
            report_fail(p, ULG_SEC_ERR_SYNTAX, "cond", NULL, "Empty cond form");
            return 0;
        }
        return 1;
    }

    /* ---- Special Form: (case key ((d...) expr...) ... (else expr...)) ---- */
    if (strcmp(head_sym, "case") == 0) {
        if (!skip_ws_and_comments(p)) return 0;
        if (p->pos >= p->len || p->src[p->pos] == close_ch) {
            report_fail(p, ULG_SEC_ERR_SYNTAX, "case", NULL, "Missing key expression in case");
            return 0;
        }
        if (!parse_datum(p, NULL, 0u, NULL, 0)) return 0;
        while (1) {
            if (!skip_ws_and_comments(p)) return 0;
            if (p->pos >= p->len) {
                report_fail(p, ULG_SEC_ERR_SYNTAX, "case", NULL, "Unclosed (case ...) form");
                return 0;
            }
            if (p->src[p->pos] == close_ch) {
                p->pos++;
                break;
            }
            if (p->src[p->pos] != '(' && p->src[p->pos] != '[') {
                report_fail(p, ULG_SEC_ERR_SYNTAX, "case", NULL, "Expected clause list in case");
                return 0;
            }
            char c_close = (p->src[p->pos] == '[') ? ']' : ')';
            p->pos++;
            if (!enter_depth(p)) return 0;
            if (!account_node_and_fuel(p, 1u)) return 0;
            if (!skip_ws_and_comments(p)) return 0;
            if (p->pos < p->len && (p->src[p->pos] == '(' || p->src[p->pos] == '[')) {
                /* Datum list parsed in quote mode (still checks denied symbols) */
                p->quote_depth++;
                int ok = parse_datum(p, NULL, 0u, NULL, 0);
                p->quote_depth--;
                if (!ok) return 0;
            } else {
                char kw[64];
                if (!read_symbol_lower(p, kw, sizeof(kw))) return 0;
                if (strcmp(kw, "else") != 0) {
                    report_fail(p, ULG_SEC_ERR_SYNTAX, kw, NULL, "Expected datum list or else in case clause");
                    return 0;
                }
                if (!account_node_and_fuel(p, 1u)) return 0;
            }
            while (1) {
                if (!skip_ws_and_comments(p)) return 0;
                if (p->pos >= p->len) {
                    report_fail(p, ULG_SEC_ERR_SYNTAX, "case", NULL, "Unclosed case clause");
                    return 0;
                }
                if (p->src[p->pos] == c_close) {
                    p->pos++;
                    break;
                }
                if (!parse_datum(p, NULL, 0u, NULL, 0)) return 0;
            }
            p->depth--;
        }
        p->depth--;
        return 1;
    }

    /* ---- Special Form: (do ((var init [step]) ...) (test res...) body...) ---- */
    if (strcmp(head_sym, "do") == 0) {
        if (!account_node_and_fuel(p, 32u)) return 0;
        if (!skip_ws_and_comments(p)) return 0;
        if (p->pos >= p->len || p->src[p->pos] != '(') {
            report_fail(p, ULG_SEC_ERR_SYNTAX, "do", NULL, "Expected variable clauses in do");
            return 0;
        }
        p->pos++;
        if (!enter_depth(p)) return 0;
        char do_vars[MAX_LOCAL_VARS][64];
        uint32_t do_var_count = 0u;
        while (1) {
            if (!skip_ws_and_comments(p)) return 0;
            if (p->pos >= p->len) {
                report_fail(p, ULG_SEC_ERR_SYNTAX, "do", NULL, "Unclosed do variable list");
                return 0;
            }
            if (p->src[p->pos] == ')') {
                p->pos++;
                break;
            }
            if (p->src[p->pos] != '(') {
                report_fail(p, ULG_SEC_ERR_SYNTAX, "do", NULL, "Expected (var init [step]) in do");
                return 0;
            }
            p->pos++;
            if (!enter_depth(p)) return 0;
            if (!skip_ws_and_comments(p)) return 0;
            if (p->pos >= p->len || is_delim(p->src[p->pos])) {
                report_fail(p, ULG_SEC_ERR_SYNTAX, "do", NULL, "Expected variable symbol in do");
                return 0;
            }
            char dv[64];
            if (!read_symbol_lower(p, dv, sizeof(dv))) return 0;
            if (is_numeric_literal(dv) || !check_not_denied(p, dv)) return 0;
            if (do_var_count >= MAX_LOCAL_VARS) {
                report_fail(p, ULG_SEC_ERR_AST_LIMIT, dv, NULL, "Too many do variables");
                return 0;
            }
            snprintf(do_vars[do_var_count], sizeof(do_vars[do_var_count]), "%s", dv);
            do_var_count++;
            /* init */
            if (!parse_datum(p, NULL, 0u, NULL, 0)) return 0;
            /* optional step (may reference loop vars, so push tentatively below) */
            if (!skip_ws_and_comments(p)) return 0;
            if (p->pos < p->len && p->src[p->pos] != ')') {
                if (!push_local_var(p, dv)) return 0;
                if (!parse_datum(p, NULL, 0u, NULL, 0)) return 0;
                p->local_count--;
            }
            if (!skip_ws_and_comments(p)) return 0;
            if (p->pos >= p->len || p->src[p->pos] != ')') {
                report_fail(p, ULG_SEC_ERR_SYNTAX, "do", NULL, "Unclosed do variable spec");
                return 0;
            }
            p->pos++;
            p->depth--;
        }
        p->depth--;
        for (uint32_t i = 0; i < do_var_count; ++i) {
            if (!push_local_var(p, do_vars[i])) return 0;
        }
        /* (test res...) clause */
        if (!skip_ws_and_comments(p)) return 0;
        if (p->pos >= p->len || p->src[p->pos] != '(') {
            report_fail(p, ULG_SEC_ERR_SYNTAX, "do", NULL, "Expected (test res...) clause in do");
            return 0;
        }
        p->pos++;
        if (!enter_depth(p)) return 0;
        while (1) {
            if (!skip_ws_and_comments(p)) return 0;
            if (p->pos >= p->len) {
                report_fail(p, ULG_SEC_ERR_SYNTAX, "do", NULL, "Unclosed do test clause");
                return 0;
            }
            if (p->src[p->pos] == ')') {
                p->pos++;
                break;
            }
            if (!parse_datum(p, NULL, 0u, NULL, 0)) return 0;
        }
        p->depth--;
        /* body... */
        while (1) {
            if (!skip_ws_and_comments(p)) return 0;
            if (p->pos >= p->len) {
                report_fail(p, ULG_SEC_ERR_SYNTAX, "do", NULL, "Unclosed (do ...) form");
                return 0;
            }
            if (p->src[p->pos] == close_ch) {
                p->pos++;
                break;
            }
            if (!parse_datum(p, NULL, 0u, NULL, 0)) return 0;
        }
        p->local_count = saved_locals;
        p->depth--;
        return 1;
    }

    /* ---- Remaining Pure Special Forms: if, begin, and, or ---- */
    int is_pure_special = (strcmp(head_sym, "if") == 0 ||
                           strcmp(head_sym, "begin") == 0 ||
                           strcmp(head_sym, "and") == 0 ||
                           strcmp(head_sym, "or") == 0);
    int is_alloc = 0;
    if (!is_pure_special) {
        /* Reject calling a local variable/parameter as a function (blocks (lambda (x) (x x))) */
        if (is_local_var(p, head_sym)) {
            report_fail(p, ULG_SEC_ERR_RECURSION, head_sym, "control-flow",
                        "Indirect call through local variable/parameter is forbidden");
            return 0;
        }
        if (is_allowed_pure_primitive(head_sym)) {
            if (strcmp(head_sym, "make-vector") == 0 ||
                strcmp(head_sym, "make-bytevector") == 0 ||
                strcmp(head_sym, "make-string") == 0) {
                is_alloc = 1;
            } else if (strcmp(head_sym, "exp") == 0 || strcmp(head_sym, "sin") == 0 ||
                       strcmp(head_sym, "cos") == 0 || strcmp(head_sym, "log") == 0 ||
                       strcmp(head_sym, "sqrt") == 0 || strcmp(head_sym, "atan") == 0) {
                if (!account_node_and_fuel(p, 4u)) return 0;
            }
        } else {
            /* Must resolve post-parse to a locally defined top-level function! */
            if (!record_unresolved_ref(p, head_sym, 1)) return 0;
            if (!record_call_edge(p, head_sym)) return 0;
        }
    }

    int elem_idx = 1;
    while (1) {
        if (!skip_ws_and_comments(p)) return 0;
        if (p->pos >= p->len) {
            report_fail(p, ULG_SEC_ERR_SYNTAX, NULL, NULL, "Unclosed S-expression list");
            return 0;
        }
        if (p->src[p->pos] == close_ch) {
            p->pos++;
            break;
        }
        char elem_tok[64];
        elem_tok[0] = '\0';
        esk_datum_kind_t elem_kind = DATUM_NONE;
        if (!parse_datum(p, elem_tok, sizeof(elem_tok), &elem_kind, 0)) return 0;
        if (is_alloc && elem_idx == 1 && elem_kind == DATUM_NUMBER && elem_tok[0] != '\0') {
            unsigned long long n_elems = strtoull(elem_tok, NULL, 10);
            size_t bytes = (n_elems > (unsigned long long)(p->policy->max_memory_bytes / 8u + 1u))
                ? p->policy->max_memory_bytes + 1u
                : (size_t)(n_elems * 8u);
            if (bytes > p->policy->max_memory_bytes ||
                p->report->estimated_memory_bytes > p->policy->max_memory_bytes - bytes) {
                p->report->estimated_memory_bytes = p->policy->max_memory_bytes + 1u;
                report_fail(p, ULG_SEC_ERR_MEMORY_EXCEEDED, head_sym, NULL,
                            "Declared allocation exceeds max_memory_bytes");
                return 0;
            }
            p->report->estimated_memory_bytes += bytes;
        }
        elem_idx++;
    }

    p->depth--;
    return 1;
}

static int parse_datum(esk_parser_t* p, char* head_out, size_t head_cap,
                       esk_datum_kind_t* kind_out, int is_call_head) {
    if (head_out && head_cap > 0u) head_out[0] = '\0';
    if (kind_out) *kind_out = DATUM_NONE;
    if (!skip_ws_and_comments(p)) return 0;
    if (p->pos >= p->len) return 1;

    char c = p->src[p->pos];
    /* Quote / quasiquote / unquote / datum comment: enforce depth limit & inspect inner datum! */
    if (c == '\'' || c == '`' || c == ',') {
        p->pos++;
        if (c == ',' && p->pos < p->len && p->src[p->pos] == '@') p->pos++;
        if (!enter_depth(p)) return 0;
        if (!account_node_and_fuel(p, 1u)) return 0;
        if (!skip_ws_and_comments(p)) return 0;
        if (p->pos >= p->len) {
            report_fail(p, ULG_SEC_ERR_SYNTAX, NULL, NULL, "Dangling quote/unquote prefix at EOF");
            return 0;
        }
        if (c == '\'' || c == '`') {
            p->quote_depth++;
            int ok = parse_datum(p, head_out, head_cap, NULL, 0);
            p->quote_depth--;
            p->depth--;
            if (kind_out) *kind_out = DATUM_QUOTED;
            return ok;
        } else {
            p->unquote_depth++;
            int ok = parse_datum(p, head_out, head_cap, NULL, 0);
            p->unquote_depth--;
            p->depth--;
            if (kind_out) *kind_out = DATUM_QUOTED;
            return ok;
        }
    }
    if (c == '#' && p->pos + 1u < p->len && p->src[p->pos + 1u] == ';') {
        p->pos += 2u;
        if (!enter_depth(p)) return 0;
        if (!account_node_and_fuel(p, 1u)) return 0;
        if (!skip_ws_and_comments(p)) return 0;
        if (p->pos >= p->len) {
            report_fail(p, ULG_SEC_ERR_SYNTAX, NULL, NULL, "Dangling #; datum comment at EOF");
            return 0;
        }
        int ok = parse_datum(p, head_out, head_cap, NULL, 0);
        p->depth--;
        if (kind_out) *kind_out = DATUM_QUOTED;
        return ok;
    }
    if (c == '#' && p->pos + 1u < p->len && p->src[p->pos + 1u] == '(') {
        p->pos += 2u;
        p->quote_depth++;
        int ok = parse_list(p, ')');
        p->quote_depth--;
        if (kind_out) *kind_out = DATUM_VECTOR;
        return ok;
    }
    if (c == '(') {
        p->pos++;
        if (kind_out) *kind_out = DATUM_LIST;
        return parse_list(p, ')');
    }
    if (c == '[') {
        p->pos++;
        if (kind_out) *kind_out = DATUM_LIST;
        return parse_list(p, ']');
    }
    if (c == ')' || c == ']') {
        report_fail(p, ULG_SEC_ERR_SYNTAX, NULL, NULL, "Unexpected closing parenthesis");
        return 0;
    }
    if (c == ':') {
        p->pos++;
        if (!account_node_and_fuel(p, 1u)) return 0;
        if (head_out && head_cap > 1u) {
            head_out[0] = ':';
            head_out[1] = '\0';
        }
        if (kind_out) *kind_out = DATUM_COLON;
        return 1;
    }
    if (c == '"') {
        p->pos++;
        size_t str_len = 0u;
        while (p->pos < p->len && p->src[p->pos] != '"') {
            if (p->src[p->pos] == '~' && p->pos + 1u < p->len && p->src[p->pos + 1u] == '{') {
                report_fail(p, ULG_SEC_ERR_CAPABILITY_DENIED, "~{", "eval",
                            "String interpolation ~{...} is forbidden in untrusted .esk laws");
                return 0;
            }
            if (p->src[p->pos] == '\\') {
                if (p->pos + 1u >= p->len) {
                    report_fail(p, ULG_SEC_ERR_SYNTAX, NULL, NULL, "Trailing backslash in string literal");
                    return 0;
                }
                if (p->src[p->pos + 1u] == '~' && p->pos + 2u < p->len && p->src[p->pos + 2u] == '{') {
                    report_fail(p, ULG_SEC_ERR_CAPABILITY_DENIED, "~{", "eval",
                                "Escaped string interpolation \\~{...} is forbidden in untrusted .esk laws");
                    return 0;
                }
                p->pos += 2u;
                str_len++;
                continue;
            }
            p->pos++;
            str_len++;
        }
        if (p->pos >= p->len || p->src[p->pos] != '"') {
            report_fail(p, ULG_SEC_ERR_SYNTAX, NULL, NULL, "Unclosed string literal");
            return 0;
        }
        p->pos++;
        if (str_len > p->policy->max_memory_bytes ||
            p->report->estimated_memory_bytes > p->policy->max_memory_bytes - str_len) {
            report_fail(p, ULG_SEC_ERR_MEMORY_EXCEEDED, NULL, NULL, "String memory exceeds budget");
            return 0;
        }
        p->report->estimated_memory_bytes += str_len;
        if (kind_out) *kind_out = DATUM_STRING;
        return account_node_and_fuel(p, 1u);
    }

    char sym[64];
    if (!read_symbol_lower(p, sym, sizeof(sym))) return 0;
    if (!account_node_and_fuel(p, 1u)) return 0;

    if (head_out && head_cap > 0u) {
        snprintf(head_out, head_cap, "%s", sym);
    }

    if (is_numeric_literal(sym)) {
        if (kind_out) *kind_out = DATUM_NUMBER;
        return 1;
    }

    if (kind_out) *kind_out = DATUM_SYMBOL;

    if (!check_not_denied(p, sym)) return 0;

    /* For call-head symbols, parse_list handles special-form / allowlist / call-edge checks. */
    if (is_call_head) {
        return 1;
    }

    int in_quote = (p->quote_depth > p->unquote_depth);
    if (!in_quote) {
        if (!is_local_var(p, sym) && !is_allowed_pure_primitive(sym)) {
            if (!record_unresolved_ref(p, sym, 0)) return 0;
            if (!record_call_edge(p, sym)) return 0;
        }
    }
    return 1;
}

static int detect_cycle(const esk_parser_t* p, uint32_t u,
                        uint8_t color[MAX_TRACKED_FNS],
                        int* out_offender) {
    color[u] = 1u; /* visiting */
    for (uint32_t v = 0; v < p->fn_count; ++v) {
        if (!p->fn_calls[u][v]) continue;
        if (color[v] == 1u) {
            *out_offender = (int)v;
            return 1;
        } else if (color[v] == 0u) {
            if (detect_cycle(p, v, color, out_offender)) return 1;
        }
    }
    color[u] = 2u; /* visited */
    return 0;
}

ulg_sec_status_t ulg_sec_audit_esk_law(const char* src,
                                       size_t src_len,
                                       const ulg_esk_sandbox_policy_t* policy,
                                       ulg_esk_audit_report_t* report) {
    ulg_esk_sandbox_policy_t def_pol;
    ulg_esk_audit_report_t local_rep;
    if (!report) report = &local_rep;
    memset(report, 0, sizeof(*report));
    report->status = ULG_SEC_OK;

    if (!src || src_len == 0u) {
        report->status = ULG_SEC_ERR_INVALID_ARG;
        snprintf(report->detail, sizeof(report->detail), "Empty or NULL .esk source");
        return report->status;
    }
    if (memchr(src, '\0', src_len) != NULL) {
        report->status = ULG_SEC_ERR_SYNTAX;
        snprintf(report->detail, sizeof(report->detail), "Embedded NUL byte in .esk source");
        return report->status;
    }
    if (!policy) {
        ulg_sec_default_esk_policy(&def_pol);
        policy = &def_pol;
    }
    if (policy->allow_capabilities_mask != 0u) {
        report->status = ULG_SEC_ERR_CAPABILITY_DENIED;
        snprintf(report->detail, sizeof(report->detail), "Non-zero capability grants forbidden for untrusted laws");
        return report->status;
    }
    if (src_len > policy->max_source_bytes) {
        report->status = ULG_SEC_ERR_MEMORY_EXCEEDED;
        snprintf(report->detail, sizeof(report->detail), "Source size exceeds max_source_bytes");
        return report->status;
    }

    esk_parser_t parser;
    memset(&parser, 0, sizeof(parser));
    parser.src = src;
    parser.len = src_len;
    parser.policy = policy;
    parser.report = report;
    parser.current_fn = -1;

    while (parser.pos < parser.len) {
        if (!skip_ws_and_comments(&parser)) return report->status;
        if (parser.pos >= parser.len) break;
        if (!parse_datum(&parser, NULL, 0u, NULL, 0)) return report->status;
    }

    if (report->ast_node_count == 0u) {
        report->status = ULG_SEC_ERR_SYNTAX;
        snprintf(report->detail, sizeof(report->detail), "No executable S-expressions found");
        return report->status;
    }

    /* Strict closed pure-math allowlist check: every non-primitive symbol MUST be locally defined! */
    for (uint32_t r = 0; r < parser.unresolved_count; ++r) {
        int found = 0;
        for (uint32_t j = 0; j < parser.fn_count; ++j) {
            if (strcmp(parser.fn_names[j], parser.unresolved[r].name) == 0) {
                if (!parser.unresolved[r].is_call_head || parser.fn_is_callable[j]) {
                    found = 1;
                }
                break;
            }
        }
        if (!found) {
            report_fail(&parser, ULG_SEC_ERR_CAPABILITY_DENIED,
                        parser.unresolved[r].name, "allowlist",
                        "Symbol not in strict pure-math allowlist or local definitions");
            return report->status;
        }
    }

    /* Resolve recorded call edges against all defined functions (supports forward mutual recursion) */
    for (uint32_t e = 0; e < parser.edge_count; ++e) {
        int caller = parser.edges[e].caller_fn;
        if (caller < 0 || (uint32_t)caller >= parser.fn_count) continue;
        for (uint32_t j = 0; j < parser.fn_count; ++j) {
            if (strcmp(parser.fn_names[j], parser.edges[e].callee) == 0) {
                parser.fn_calls[caller][j] = 1u;
                break;
            }
        }
    }

    /* Fail closed on ANY direct or mutual recursion cycle in untrusted physics laws */
    uint8_t color[MAX_TRACKED_FNS];
    memset(color, 0, sizeof(color));
    for (uint32_t i = 0; i < parser.fn_count; ++i) {
        if (color[i] == 0u) {
            int offender = -1;
            if (detect_cycle(&parser, i, color, &offender)) {
                report->status = ULG_SEC_ERR_RECURSION;
                if (offender >= 0) {
                    snprintf(report->denied_symbol, sizeof(report->denied_symbol), "%s", parser.fn_names[offender]);
                }
                snprintf(report->detail, sizeof(report->detail), "Recursion cycle forbidden in untrusted .esk law");
                return report->status;
            }
        }
    }

    snprintf(report->detail, sizeof(report->detail), "PASS");
    return ULG_SEC_OK;
}

/* ============================================================================
 * Part 2 & 3: Live MoonLab FIPS 203 ML-KEM-768 + Mutual HMAC-SHA-256 PSK Auth
 * ============================================================================ */

static int valid_identity_str(const char* id) {
    if (!id) return 0;
    size_t max_len = TC_TRANSPORT_AUTH_MAX_IDENTITY_BYTES;
    if (max_len > ULG_SEC_MAX_IDENTITY_LEN) max_len = ULG_SEC_MAX_IDENTITY_LEN;
    size_t n = strnlen(id, max_len + 1u);
    if (n == 0u || n > max_len) return 0;
    for (size_t i = 0; i < n; ++i) {
        unsigned char c = (unsigned char)id[i];
        if (c < 0x21u || c > 0x7eu || c == (unsigned char)'|') return 0;
    }
    return 1;
}

static int valid_channel_str(const char* ch) {
    if (!ch) return 0;
    size_t n = strnlen(ch, 256u);
    if (n == 0u || n > 255u) return 0;
    for (size_t i = 0; i < n; ++i) {
        unsigned char c = (unsigned char)ch[i];
        if (c < 0x21u || c > 0x7eu || c == (unsigned char)'|') return 0;
    }
    return 1;
}

static int append_lp_field(uint8_t* buf, size_t cap, size_t* off,
                           const void* data, size_t len) {
    if (!buf || !off || (!data && len > 0u) || len > UINT32_MAX) return 0;
    if (cap - *off < 4u || cap - *off - 4u < len) return 0;
    store_le32(buf + *off, (uint32_t)len);
    *off += 4u;
    if (len > 0u) {
        memcpy(buf + *off, data, len);
        *off += len;
    }
    return 1;
}

static const tc_transport_auth_key* find_auth_key(const tc_transport_auth_config* cfg,
                                                  const char* identity,
                                                  uint64_t key_id) {
    if (!cfg || !cfg->keys || cfg->key_count == 0u || !identity || key_id == 0u) return NULL;
    if (cfg->abi_version != TC_TRANSPORT_AUTH_ABI_VERSION_1) return NULL;
    for (size_t i = 0; i < cfg->key_count; ++i) {
        const tc_transport_auth_key* k = &cfg->keys[i];
        if (!valid_identity_str(k->identity) || k->key_id == 0u ||
            !k->secret || k->secret_bytes < TC_TRANSPORT_AUTH_MIN_SECRET_BYTES) {
            continue;
        }
        if (k->key_id == key_id && strcmp(k->identity, identity) == 0) {
            return k;
        }
    }
    return NULL;
}

ulg_sec_status_t ulg_sec_mlkem768_keygen(ulg_pq_keypair_t* out_kp,
                                         const uint8_t d_opt[32],
                                         const uint8_t z_opt[32]) {
    if (!out_kp) return ULG_SEC_ERR_INVALID_ARG;
    uint8_t d[32], z[32];
    if (d_opt) memcpy(d, d_opt, 32u);
    else if (!csprng_bytes(d, 32u)) return ULG_SEC_ERR_INTERNAL;
    if (z_opt) memcpy(z, z_opt, 32u);
    else if (!csprng_bytes(z, 32u)) {
        secure_zero(d, sizeof(d));
        return ULG_SEC_ERR_INTERNAL;
    }

    moonlab_mlkem768_keygen(out_kp->ek, out_kp->dk, d, z);
    secure_zero(d, sizeof(d));
    secure_zero(z, sizeof(z));

    if (moonlab_mlkem768_check_ek(out_kp->ek) != 1 ||
        moonlab_mlkem768_check_dk(out_kp->dk) != 1) {
        secure_zero(out_kp, sizeof(*out_kp));
        return ULG_SEC_ERR_MLKEM_INVALID_KEY;
    }
    return ULG_SEC_OK;
}

static void compute_client_hello_mac(const tc_transport_auth_key* psk,
                                     const char* channel,
                                     const ulg_pq_handshake_init_t* init_msg,
                                     uint8_t out_mac[ULG_SEC_SHA256_BYTES]) {
    static const char kDomain[] = "ulg-pq-handshake-client-hello-v2";
    uint8_t kid_le[8];
    store_le64(kid_le, init_msg->key_id);
    size_t ch_len = strnlen(channel, 256u);
    size_t cid_len = strnlen(init_msg->client_identity, sizeof(init_msg->client_identity));
    hmac_piece_t parts[6] = {
        { kDomain, sizeof(kDomain) - 1u },
        { channel, ch_len },
        { init_msg->client_identity, cid_len },
        { kid_le, sizeof(kid_le) },
        { init_msg->client_nonce, sizeof(init_msg->client_nonce) },
        { init_msg->ciphertext, sizeof(init_msg->ciphertext) }
    };
    hmac_sha256_lp_vec((const uint8_t*)psk->secret, psk->secret_bytes, parts, 6u, out_mac);
}

static ulg_sec_status_t derive_hybrid_session_key(
    const uint8_t pq_ss[MLKEM_SYMBYTES],
    const tc_transport_auth_key* psk,
    const uint8_t client_nonce[ULG_SEC_HANDSHAKE_NONCE_LEN],
    const uint8_t server_nonce[ULG_SEC_HANDSHAKE_NONCE_LEN],
    const char* channel,
    const char* client_id,
    const char* server_id,
    uint64_t key_id,
    uint8_t out_key[ULG_SEC_SHA256_BYTES]) {

    uint8_t salt[ULG_SEC_HANDSHAKE_NONCE_LEN * 2u];
    memcpy(salt, client_nonce, ULG_SEC_HANDSHAKE_NONCE_LEN);
    memcpy(salt + ULG_SEC_HANDSHAKE_NONCE_LEN, server_nonce, ULG_SEC_HANDSHAKE_NONCE_LEN);

    size_t ikm_len = MLKEM_SYMBYTES + psk->secret_bytes;
    uint8_t* ikm = (uint8_t*)malloc(ikm_len);
    if (!ikm) {
        secure_zero(salt, sizeof(salt));
        return ULG_SEC_ERR_INTERNAL;
    }
    memcpy(ikm, pq_ss, MLKEM_SYMBYTES);
    memcpy(ikm + MLKEM_SYMBYTES, psk->secret, psk->secret_bytes);

    static const char kInfoDomain[] = "ulg.world.v2/mlkem768+hmac-sha256";
    uint8_t kid_le[8];
    store_le64(kid_le, key_id);
    uint8_t info[1024];
    size_t info_len = 0u;
    size_t ch_len = strnlen(channel, 256u);
    size_t cid_len = strnlen(client_id, ULG_SEC_MAX_IDENTITY_LEN + 1u);
    size_t sid_len = strnlen(server_id, ULG_SEC_MAX_IDENTITY_LEN + 1u);

    if (!append_lp_field(info, sizeof(info), &info_len, kInfoDomain, sizeof(kInfoDomain) - 1u) ||
        !append_lp_field(info, sizeof(info), &info_len, channel, ch_len) ||
        !append_lp_field(info, sizeof(info), &info_len, client_id, cid_len) ||
        !append_lp_field(info, sizeof(info), &info_len, server_id, sid_len) ||
        !append_lp_field(info, sizeof(info), &info_len, kid_le, sizeof(kid_le))) {
        secure_zero(ikm, ikm_len);
        free(ikm);
        secure_zero(salt, sizeof(salt));
        return ULG_SEC_ERR_INVALID_ARG;
    }

    ulg_sec_status_t st = ulg_sec_hkdf_sha256(
        salt, sizeof(salt), ikm, ikm_len,
        info, info_len,
        out_key, ULG_SEC_SHA256_BYTES);

    secure_zero(ikm, ikm_len);
    free(ikm);
    secure_zero(salt, sizeof(salt));
    secure_zero(info, sizeof(info));
    return st;
}

static void compute_confirm_mac(const uint8_t session_key[ULG_SEC_SHA256_BYTES],
                                const char* label,
                                const char* channel,
                                const uint8_t client_nonce[ULG_SEC_HANDSHAKE_NONCE_LEN],
                                const uint8_t server_nonce[ULG_SEC_HANDSHAKE_NONCE_LEN],
                                const uint8_t ct[MLKEM768_CIPHERTEXTBYTES],
                                uint8_t out_mac[ULG_SEC_SHA256_BYTES]) {
    hmac_piece_t parts[5] = {
        { label, strnlen(label, 128u) },
        { channel, strnlen(channel, 256u) },
        { client_nonce, ULG_SEC_HANDSHAKE_NONCE_LEN },
        { server_nonce, ULG_SEC_HANDSHAKE_NONCE_LEN },
        { ct, MLKEM768_CIPHERTEXTBYTES }
    };
    hmac_sha256_lp_vec(session_key, ULG_SEC_SHA256_BYTES, parts, 5u, out_mac);
}

ulg_sec_status_t ulg_sec_handshake_client_init(
    const tc_transport_auth_config* client_auth,
    const uint8_t server_ek[MLKEM768_PUBLICKEYBYTES],
    const char* channel,
    const uint8_t encaps_seed_opt[32],
    ulg_pq_handshake_init_t* out_init,
    ulg_pq_client_ephemeral_t* out_eph) {

    if (!client_auth || !server_ek || !valid_channel_str(channel) || !out_init || !out_eph) {
        return ULG_SEC_ERR_INVALID_ARG;
    }
    if (!hmac_self_test_rfc4231()) return ULG_SEC_ERR_INTERNAL;
    if (!valid_identity_str(client_auth->local_identity)) return ULG_SEC_ERR_INVALID_ARG;

    const tc_transport_auth_key* psk = find_auth_key(
        client_auth, client_auth->local_identity, client_auth->active_key_id);
    if (!psk) return ULG_SEC_ERR_AUTH_FAILED;

    /* FIPS 203 Section 7.2 encapsulation-key validation (fail-closed) */
    if (moonlab_mlkem768_check_ek(server_ek) != 1) {
        return ULG_SEC_ERR_MLKEM_INVALID_KEY;
    }

    uint8_t m[32];
    if (encaps_seed_opt) memcpy(m, encaps_seed_opt, 32u);
    else if (!csprng_bytes(m, 32u)) return ULG_SEC_ERR_INTERNAL;

    memset(out_init, 0, sizeof(*out_init));
    memset(out_eph, 0, sizeof(*out_eph));

    if (!csprng_bytes(out_init->client_nonce, sizeof(out_init->client_nonce))) {
        secure_zero(m, sizeof(m));
        return ULG_SEC_ERR_INTERNAL;
    }

    moonlab_mlkem768_encaps(out_init->ciphertext, out_eph->pq_shared_secret, server_ek, m);
    secure_zero(m, sizeof(m));

    out_init->key_id = client_auth->active_key_id;
    snprintf(out_init->client_identity, sizeof(out_init->client_identity), "%s", client_auth->local_identity);
    compute_client_hello_mac(psk, channel, out_init, out_init->client_hello_mac);

    out_eph->key_id = out_init->key_id;
    snprintf(out_eph->local_identity, sizeof(out_eph->local_identity), "%s", out_init->client_identity);
    memcpy(out_eph->client_nonce, out_init->client_nonce, sizeof(out_eph->client_nonce));
    memcpy(out_eph->ciphertext, out_init->ciphertext, sizeof(out_eph->ciphertext));
    return ULG_SEC_OK;
}

ulg_sec_status_t ulg_sec_handshake_server_accept(
    const tc_transport_auth_config* server_auth,
    const ulg_pq_keypair_t* server_kp,
    const char* expected_client_identity,
    const char* channel,
    const ulg_pq_handshake_init_t* init_msg,
    ulg_pq_handshake_reply_t* out_reply,
    ulg_capsule_session_t* out_server_session) {

    if (!server_auth || !server_kp || !valid_channel_str(channel) ||
        !init_msg || !out_reply || !out_server_session) {
        return ULG_SEC_ERR_INVALID_ARG;
    }
    if (!hmac_self_test_rfc4231()) return ULG_SEC_ERR_INTERNAL;
    if (!valid_identity_str(server_auth->local_identity) ||
        !valid_identity_str(init_msg->client_identity)) {
        return ULG_SEC_ERR_AUTH_FAILED;
    }
    /* Reject self-reflection (client_identity == server_identity) */
    if (strcmp(server_auth->local_identity, init_msg->client_identity) == 0) {
        return ULG_SEC_ERR_AUTH_FAILED;
    }
    if (expected_client_identity &&
        strcmp(init_msg->client_identity, expected_client_identity) != 0) {
        return ULG_SEC_ERR_AUTH_FAILED;
    }

    const tc_transport_auth_key* client_psk = find_auth_key(
        server_auth, init_msg->client_identity, init_msg->key_id);
    if (!client_psk) return ULG_SEC_ERR_AUTH_FAILED;

    uint8_t expected_mac[ULG_SEC_SHA256_BYTES];
    compute_client_hello_mac(client_psk, channel, init_msg, expected_mac);
    int mac_ok = ulg_sec_ct_equal(expected_mac, init_msg->client_hello_mac, sizeof(expected_mac));
    secure_zero(expected_mac, sizeof(expected_mac));
    if (!mac_ok) return ULG_SEC_ERR_AUTH_FAILED;

    /* FIPS 203 Section 7.3 decapsulation-key check */
    if (moonlab_mlkem768_check_dk(server_kp->dk) != 1) {
        return ULG_SEC_ERR_MLKEM_INVALID_KEY;
    }

    uint8_t pq_ss[MLKEM_SYMBYTES];
    moonlab_mlkem768_decaps(pq_ss, init_msg->ciphertext, server_kp->dk);

    memset(out_reply, 0, sizeof(*out_reply));
    memset(out_server_session, 0, sizeof(*out_server_session));

    if (!csprng_bytes(out_reply->server_nonce, sizeof(out_reply->server_nonce))) {
        secure_zero(pq_ss, sizeof(pq_ss));
        return ULG_SEC_ERR_INTERNAL;
    }

    out_reply->key_id = init_msg->key_id;
    snprintf(out_reply->server_identity, sizeof(out_reply->server_identity), "%s", server_auth->local_identity);

    ulg_sec_status_t st = derive_hybrid_session_key(
        pq_ss, client_psk,
        init_msg->client_nonce, out_reply->server_nonce,
        channel, init_msg->client_identity, server_auth->local_identity,
        init_msg->key_id, out_server_session->session_key);
    secure_zero(pq_ss, sizeof(pq_ss));
    if (st != ULG_SEC_OK) {
        ulg_sec_session_zeroize(out_server_session);
        return st;
    }

    compute_confirm_mac(out_server_session->session_key, "ulg-server-confirm-v2", channel,
                        init_msg->client_nonce, out_reply->server_nonce,
                        init_msg->ciphertext, out_reply->server_confirm_mac);
    compute_confirm_mac(out_server_session->session_key, "ulg-client-confirm-v2", channel,
                        init_msg->client_nonce, out_reply->server_nonce,
                        init_msg->ciphertext, out_server_session->expected_client_confirm);

    out_server_session->established = 0u;
    out_server_session->handshake_state = ULG_HS_SERVER_ACCEPTED;
    out_server_session->key_id = init_msg->key_id;
    out_server_session->max_clock_skew_s = 30;
    snprintf(out_server_session->local_identity, sizeof(out_server_session->local_identity), "%s", server_auth->local_identity);
    snprintf(out_server_session->peer_identity, sizeof(out_server_session->peer_identity), "%s", init_msg->client_identity);
    memcpy(out_server_session->client_nonce, init_msg->client_nonce, ULG_SEC_HANDSHAKE_NONCE_LEN);
    memcpy(out_server_session->server_nonce, out_reply->server_nonce, ULG_SEC_HANDSHAKE_NONCE_LEN);
    return ULG_SEC_OK;
}

ulg_sec_status_t ulg_sec_handshake_client_finish(
    const tc_transport_auth_config* client_auth,
    const ulg_pq_client_ephemeral_t* eph,
    const char* expected_server_identity,
    const char* channel,
    const ulg_pq_handshake_reply_t* reply_msg,
    ulg_pq_handshake_finish_t* out_finish,
    ulg_capsule_session_t* out_client_session) {

    if (!client_auth || !eph || !expected_server_identity || !valid_channel_str(channel) ||
        !reply_msg || !out_finish || !out_client_session) {
        return ULG_SEC_ERR_INVALID_ARG;
    }
    if (!valid_identity_str(eph->local_identity) ||
        !valid_identity_str(reply_msg->server_identity) ||
        strcmp(reply_msg->server_identity, expected_server_identity) != 0 ||
        strcmp(eph->local_identity, reply_msg->server_identity) == 0 ||
        reply_msg->key_id != eph->key_id) {
        return ULG_SEC_ERR_AUTH_FAILED;
    }

    const tc_transport_auth_key* psk = find_auth_key(client_auth, eph->local_identity, eph->key_id);
    if (!psk) return ULG_SEC_ERR_AUTH_FAILED;

    memset(out_finish, 0, sizeof(*out_finish));
    memset(out_client_session, 0, sizeof(*out_client_session));

    ulg_sec_status_t st = derive_hybrid_session_key(
        eph->pq_shared_secret, psk,
        eph->client_nonce, reply_msg->server_nonce,
        channel, eph->local_identity, reply_msg->server_identity,
        eph->key_id, out_client_session->session_key);
    if (st != ULG_SEC_OK) {
        ulg_sec_session_zeroize(out_client_session);
        return st;
    }

    uint8_t expected_srv_mac[ULG_SEC_SHA256_BYTES];
    compute_confirm_mac(out_client_session->session_key, "ulg-server-confirm-v2", channel,
                        eph->client_nonce, reply_msg->server_nonce,
                        eph->ciphertext, expected_srv_mac);
    int ok = ulg_sec_ct_equal(expected_srv_mac, reply_msg->server_confirm_mac, sizeof(expected_srv_mac));
    secure_zero(expected_srv_mac, sizeof(expected_srv_mac));
    if (!ok) {
        ulg_sec_session_zeroize(out_client_session);
        return ULG_SEC_ERR_AUTH_FAILED;
    }

    compute_confirm_mac(out_client_session->session_key, "ulg-client-confirm-v2", channel,
                        eph->client_nonce, reply_msg->server_nonce,
                        eph->ciphertext, out_finish->client_confirm_mac);

    out_client_session->established = 1u;
    out_client_session->handshake_state = ULG_HS_ESTABLISHED;
    out_client_session->key_id = eph->key_id;
    out_client_session->max_clock_skew_s = 30;
    snprintf(out_client_session->local_identity, sizeof(out_client_session->local_identity), "%s", eph->local_identity);
    snprintf(out_client_session->peer_identity, sizeof(out_client_session->peer_identity), "%s", reply_msg->server_identity);
    memcpy(out_client_session->client_nonce, eph->client_nonce, ULG_SEC_HANDSHAKE_NONCE_LEN);
    memcpy(out_client_session->server_nonce, reply_msg->server_nonce, ULG_SEC_HANDSHAKE_NONCE_LEN);
    return ULG_SEC_OK;
}

ulg_sec_status_t ulg_sec_handshake_server_verify_finish(
    ulg_capsule_session_t* server_session,
    const ulg_pq_handshake_finish_t* finish_msg) {

    if (!server_session || !finish_msg) return ULG_SEC_ERR_INVALID_ARG;
    if (server_session->handshake_state != ULG_HS_SERVER_ACCEPTED ||
        server_session->established != 0u ||
        server_session->key_id == 0u ||
        server_session->peer_identity[0] == '\0' ||
        server_session->local_identity[0] == '\0') {
        return ULG_SEC_ERR_AUTH_FAILED;
    }
    int ok = ulg_sec_ct_equal(server_session->expected_client_confirm,
                              finish_msg->client_confirm_mac,
                              ULG_SEC_SHA256_BYTES);
    secure_zero(server_session->expected_client_confirm, sizeof(server_session->expected_client_confirm));
    if (!ok) {
        ulg_sec_session_zeroize(server_session);
        return ULG_SEC_ERR_AUTH_FAILED;
    }
    server_session->established = 1u;
    server_session->handshake_state = ULG_HS_ESTABLISHED;
    return ULG_SEC_OK;
}

/* ============================================================================
 * Authenticated ulg.world.v2 Capsule Wire Framing (Replay & Expiry Hardened)
 * ============================================================================ */

static const uint8_t kCapsuleMagic[4] = { 'U', 'L', 'G', 'C' };

static int replay_cache_contains(const ulg_capsule_session_t* sess,
                                 const uint8_t nonce[ULG_SEC_FRAME_NONCE_LEN]) {
    uint32_t limit = sess->replay_count < ULG_SEC_REPLAY_CACHE_SLOTS
        ? sess->replay_count
        : ULG_SEC_REPLAY_CACHE_SLOTS;
    for (uint32_t i = 0; i < limit; ++i) {
        if (ulg_sec_ct_equal(sess->replay_nonces[i], nonce, ULG_SEC_FRAME_NONCE_LEN)) {
            return 1;
        }
    }
    return 0;
}

static void replay_cache_insert(ulg_capsule_session_t* sess,
                                const uint8_t nonce[ULG_SEC_FRAME_NONCE_LEN]) {
    memcpy(sess->replay_nonces[sess->replay_cursor], nonce, ULG_SEC_FRAME_NONCE_LEN);
    sess->replay_cursor = (sess->replay_cursor + 1u) % ULG_SEC_REPLAY_CACHE_SLOTS;
    if (sess->replay_count < ULG_SEC_REPLAY_CACHE_SLOTS) sess->replay_count++;
}

static int seq_window_is_replay(const ulg_capsule_session_t* sess, uint64_t seq) {
    if (seq == 0u) return 1;
    if (seq > sess->rx_max_seq) return 0;
    uint64_t delta = sess->rx_max_seq - seq;
    if (delta >= 256u) return 1;
    return (sess->rx_seq_bitmap[delta / 64u] & (UINT64_C(1) << (delta % 64u))) != 0u;
}

static void seq_window_record(ulg_capsule_session_t* sess, uint64_t seq) {
    if (sess->rx_max_seq == 0u) {
        memset(sess->rx_seq_bitmap, 0, sizeof(sess->rx_seq_bitmap));
        sess->rx_max_seq = seq;
        sess->rx_seq_bitmap[0] = UINT64_C(1);
        return;
    }
    if (seq > sess->rx_max_seq) {
        uint64_t shift = seq - sess->rx_max_seq;
        if (shift >= 256u) {
            memset(sess->rx_seq_bitmap, 0, sizeof(sess->rx_seq_bitmap));
        } else {
            uint64_t word_shift = shift / 64u;
            uint64_t bit_shift = shift % 64u;
            uint64_t next[4] = { 0u, 0u, 0u, 0u };
            for (uint64_t i = 0; i < 4u; ++i) {
                if (i + word_shift < 4u) {
                    next[i + word_shift] |= sess->rx_seq_bitmap[i] << bit_shift;
                }
                if (bit_shift != 0u && i + word_shift + 1u < 4u) {
                    next[i + word_shift + 1u] |= sess->rx_seq_bitmap[i] >> (64u - bit_shift);
                }
            }
            memcpy(sess->rx_seq_bitmap, next, sizeof(next));
        }
        sess->rx_max_seq = seq;
        sess->rx_seq_bitmap[0] |= UINT64_C(1);
    } else {
        uint64_t delta = sess->rx_max_seq - seq;
        if (delta < 256u) {
            sess->rx_seq_bitmap[delta / 64u] |= (UINT64_C(1) << (delta % 64u));
        }
    }
}

static void compute_frame_mac(const uint8_t session_key[ULG_SEC_SHA256_BYTES],
                              const char* channel,
                              const uint8_t* frame_body,
                              size_t frame_body_len,
                              uint8_t out_tag[ULG_SEC_CAPSULE_TAG_BYTES]) {
    static const char kFrameDomain[] = "ulg.world.v2/capsule-frame-mac";
    hmac_piece_t parts[3] = {
        { kFrameDomain, sizeof(kFrameDomain) - 1u },
        { channel, strnlen(channel, 256u) },
        { frame_body, frame_body_len }
    };
    hmac_sha256_lp_vec(session_key, ULG_SEC_SHA256_BYTES, parts, 3u, out_tag);
}

ulg_sec_status_t ulg_sec_capsule_seal(
    ulg_capsule_session_t* session,
    const char* channel,
    int64_t now_unix_s,
    uint32_t ttl_s,
    const void* payload,
    size_t payload_len,
    uint8_t* out_frame,
    size_t out_frame_cap,
    size_t* out_frame_len) {

    if (!session || session->established != 1u || session->handshake_state != ULG_HS_ESTABLISHED ||
        !valid_channel_str(channel) || (!payload && payload_len > 0u) ||
        !out_frame || !out_frame_len || ttl_s == 0u) {
        return ULG_SEC_ERR_INVALID_ARG;
    }
    if (session->tx_seq == UINT64_MAX) {
        return ULG_SEC_ERR_INTERNAL;
    }
    size_t id_len = strnlen(session->local_identity, sizeof(session->local_identity));
    const size_t max_payload = (size_t)UINT32_MAX - ULG_SEC_CAPSULE_HEADER_BYTES -
                               ULG_SEC_MAX_IDENTITY_LEN - ULG_SEC_CAPSULE_TAG_BYTES;
    if (id_len == 0u || id_len > ULG_SEC_MAX_IDENTITY_LEN || payload_len > max_payload) {
        return ULG_SEC_ERR_INVALID_ARG;
    }
    size_t body_len = ULG_SEC_CAPSULE_HEADER_BYTES + id_len + payload_len;
    size_t total_len = body_len + ULG_SEC_CAPSULE_TAG_BYTES;
    if (out_frame_cap < total_len) {
        *out_frame_len = total_len;
        return ULG_SEC_ERR_BUFFER_TOO_SMALL;
    }

    uint8_t frame_nonce[ULG_SEC_FRAME_NONCE_LEN];
    if (!csprng_bytes(frame_nonce, sizeof(frame_nonce))) {
        return ULG_SEC_ERR_INTERNAL;
    }

    memcpy(out_frame + 0u, kCapsuleMagic, 4u);
    out_frame[4] = 2u;     /* capsule format v2 */
    out_frame[5] = 0x01u;  /* ML-KEM-768 + HMAC-SHA-256 */
    store_le16(out_frame + 6u, (uint16_t)id_len);
    store_le64(out_frame + 8u, session->key_id);
    store_le64(out_frame + 16u, (uint64_t)now_unix_s);
    store_le32(out_frame + 24u, ttl_s);
    store_le32(out_frame + 28u, (uint32_t)payload_len);
    memcpy(out_frame + 32u, frame_nonce, ULG_SEC_FRAME_NONCE_LEN);
    store_le64(out_frame + 48u, ++session->tx_seq);

    memcpy(out_frame + ULG_SEC_CAPSULE_HEADER_BYTES, session->local_identity, id_len);
    if (payload_len > 0u) {
        memcpy(out_frame + ULG_SEC_CAPSULE_HEADER_BYTES + id_len, payload, payload_len);
    }

    compute_frame_mac(session->session_key, channel, out_frame, body_len, out_frame + body_len);
    *out_frame_len = total_len;
    session->frames_sealed++;
    return ULG_SEC_OK;
}

ulg_sec_status_t ulg_sec_capsule_open(
    ulg_capsule_session_t* session,
    const char* channel,
    int64_t now_unix_s,
    const uint8_t* frame,
    size_t frame_len,
    uint8_t* out_payload,
    size_t out_payload_cap,
    size_t* out_payload_len) {

    if (!session || session->established != 1u || session->handshake_state != ULG_HS_ESTABLISHED ||
        !valid_channel_str(channel) || !frame || !out_payload_len) {
        return ULG_SEC_ERR_INVALID_ARG;
    }
    if (frame_len < ULG_SEC_CAPSULE_HEADER_BYTES + ULG_SEC_CAPSULE_TAG_BYTES) {
        session->auth_failures++;
        return ULG_SEC_ERR_AUTH_FAILED;
    }
    if (memcmp(frame, kCapsuleMagic, 4u) != 0 || frame[4] != 2u || frame[5] != 0x01u) {
        session->auth_failures++;
        return ULG_SEC_ERR_AUTH_FAILED;
    }

    uint16_t id_len = load_le16(frame + 6u);
    uint64_t key_id = load_le64(frame + 8u);
    int64_t  issued_at = (int64_t)load_le64(frame + 16u);
    uint32_t ttl_s = load_le32(frame + 24u);
    uint32_t payload_len = load_le32(frame + 28u);
    const uint8_t* nonce = frame + 32u;
    uint64_t seq = load_le64(frame + 48u);

    if (id_len == 0u || id_len > ULG_SEC_MAX_IDENTITY_LEN || ttl_s == 0u) {
        session->auth_failures++;
        return ULG_SEC_ERR_AUTH_FAILED;
    }
    size_t fixed_overhead = ULG_SEC_CAPSULE_HEADER_BYTES + (size_t)id_len + ULG_SEC_CAPSULE_TAG_BYTES;
    if (frame_len < fixed_overhead || (size_t)payload_len != frame_len - fixed_overhead) {
        session->auth_failures++;
        return ULG_SEC_ERR_AUTH_FAILED;
    }
    size_t body_len = frame_len - ULG_SEC_CAPSULE_TAG_BYTES;
    if (body_len > UINT32_MAX) {
        session->auth_failures++;
        return ULG_SEC_ERR_AUTH_FAILED;
    }

    /* 1. Authenticate ENTIRE header + sender_id + payload FIRST (constant-time)! */
    uint8_t expected_tag[ULG_SEC_CAPSULE_TAG_BYTES];
    compute_frame_mac(session->session_key, channel, frame, body_len, expected_tag);
    int tag_ok = ulg_sec_ct_equal(expected_tag, frame + body_len, ULG_SEC_CAPSULE_TAG_BYTES);
    secure_zero(expected_tag, sizeof(expected_tag));
    if (!tag_ok) {
        session->auth_failures++;
        return ULG_SEC_ERR_AUTH_FAILED;
    }

    /* 2. Verify key_id & peer identity binding (and distinct from local_identity) */
    size_t peer_id_len = strnlen(session->peer_identity, sizeof(session->peer_identity));
    size_t local_id_len = strnlen(session->local_identity, sizeof(session->local_identity));
    if (key_id != session->key_id ||
        peer_id_len == 0u || peer_id_len > ULG_SEC_MAX_IDENTITY_LEN ||
        local_id_len == 0u || local_id_len > ULG_SEC_MAX_IDENTITY_LEN ||
        (peer_id_len == local_id_len && memcmp(session->peer_identity, session->local_identity, peer_id_len) == 0) ||
        peer_id_len != (size_t)id_len ||
        memcmp(frame + ULG_SEC_CAPSULE_HEADER_BYTES, session->peer_identity, id_len) != 0) {
        session->auth_failures++;
        return ULG_SEC_ERR_AUTH_FAILED;
    }

    /* 3. Verify timestamp freshness / expiry window (overflow-safe int64_t arithmetic) */
    int64_t skew = session->max_clock_skew_s;
    if (skew < 0) skew = 0;
    if (now_unix_s < issued_at) {
        uint64_t ahead = (uint64_t)issued_at - (uint64_t)now_unix_s;
        if (ahead > (uint64_t)skew) {
            session->expiry_rejects++;
            return ULG_SEC_ERR_EXPIRED;
        }
    } else {
        uint64_t age = (uint64_t)now_unix_s - (uint64_t)issued_at;
        if (age > (uint64_t)ttl_s) {
            session->expiry_rejects++;
            return ULG_SEC_ERR_EXPIRED;
        }
    }

    /* 4. Reject replayed sequence numbers (monotonic + 256-bit window) and nonces */
    if (seq_window_is_replay(session, seq) || replay_cache_contains(session, nonce)) {
        session->replay_rejects++;
        return ULG_SEC_ERR_REPLAY_NONCE;
    }

    if (payload_len > 0u && !out_payload) {
        return ULG_SEC_ERR_INVALID_ARG;
    }
    if (payload_len > out_payload_cap) {
        *out_payload_len = payload_len;
        return ULG_SEC_ERR_BUFFER_TOO_SMALL;
    }
    if (payload_len > 0u) {
        memcpy(out_payload, frame + ULG_SEC_CAPSULE_HEADER_BYTES + id_len, payload_len);
    }
    seq_window_record(session, seq);
    replay_cache_insert(session, nonce);
    *out_payload_len = payload_len;
    session->frames_verified++;
    return ULG_SEC_OK;
}

void ulg_sec_session_zeroize(ulg_capsule_session_t* session) {
    if (!session) return;
    secure_zero(session, sizeof(*session));
}

void ulg_sec_ephemeral_zeroize(ulg_pq_client_ephemeral_t* eph) {
    if (!eph) return;
    secure_zero(eph, sizeof(*eph));
}

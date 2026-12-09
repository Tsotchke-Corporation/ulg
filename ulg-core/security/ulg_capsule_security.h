/**
 * @file ulg_capsule_security.h
 * @brief ULG 2.0 Capability Sandbox, Mutual HMAC-SHA-256 PSK Auth, and
 *        FIPS 203 ML-KEM-768 Post-Quantum Capsule Security C11 ABI.
 *
 * Integrates directly with:
 *   - Eshkol process-local capability policy (`eshkol/lib/core/capability_policy.cpp`)
 *   - TensorCore mutual PSK transport auth (`tensorcore/include/tensorcore/transport_auth.h`)
 *   - MoonLab FIPS 203 ML-KEM-768 (`quantum_simulator/src/crypto/mlkem/mlkem.h`)
 */

#ifndef ULG_CORE_SECURITY_ULG_CAPSULE_SECURITY_H
#define ULG_CORE_SECURITY_ULG_CAPSULE_SECURITY_H

#include <stddef.h>
#include <stdint.h>

#include "tensorcore/transport_auth.h"
#include "crypto/mlkem/mlkem.h"

#ifdef __cplusplus
extern "C" {
#endif

#define ULG_SEC_ABI_VERSION          0x00020000u
#define ULG_SEC_SHA256_BYTES         32u
#define ULG_SEC_HANDSHAKE_NONCE_LEN  32u
#define ULG_SEC_FRAME_NONCE_LEN      16u
#define ULG_SEC_CAPSULE_HEADER_BYTES 56u
#define ULG_SEC_CAPSULE_TAG_BYTES    32u
#define ULG_SEC_REPLAY_CACHE_SLOTS   256u
#define ULG_SEC_MAX_IDENTITY_LEN     127u

typedef enum ulg_sec_status_t {
    ULG_SEC_OK                    =  0,
    ULG_SEC_ERR_INVALID_ARG       = -1,
    ULG_SEC_ERR_CAPABILITY_DENIED = -2,
    ULG_SEC_ERR_SYNTAX            = -3,
    ULG_SEC_ERR_FUEL_EXCEEDED     = -4,
    ULG_SEC_ERR_MEMORY_EXCEEDED   = -5,
    ULG_SEC_ERR_AST_LIMIT         = -6,
    ULG_SEC_ERR_RECURSION         = -7,
    ULG_SEC_ERR_AUTH_FAILED       = -8,
    ULG_SEC_ERR_REPLAY_NONCE      = -9,
    ULG_SEC_ERR_EXPIRED           = -10,
    ULG_SEC_ERR_MLKEM_INVALID_KEY = -11,
    ULG_SEC_ERR_BUFFER_TOO_SMALL  = -12,
    ULG_SEC_ERR_INTERNAL          = -13
} ulg_sec_status_t;

#define ULG_SEC_ERR_POLICY_DENIED ULG_SEC_ERR_CAPABILITY_DENIED

typedef enum ulg_handshake_state_t {
    ULG_HS_NONE            = 0u,
    ULG_HS_CLIENT_HELLO    = 1u,
    ULG_HS_SERVER_ACCEPTED = 2u,
    ULG_HS_ESTABLISHED     = 3u
} ulg_handshake_state_t;

/* ---- Part 1: Untrusted .esk Law Capability & Budget Sandbox ---- */

typedef struct ulg_esk_sandbox_policy_t {
    uint64_t fuel_limit;             /**< Max static/runtime fuel budget */
    size_t   max_memory_bytes;       /**< Max declared allocation footprint */
    uint32_t max_ast_nodes;          /**< Max parsed S-expression AST nodes */
    uint32_t max_ast_depth;          /**< Max S-expression nesting depth */
    size_t   max_source_bytes;       /**< Max .esk source length in bytes */
    uint32_t allow_capabilities_mask;/**< Must be 0 for untrusted physics laws */
} ulg_esk_sandbox_policy_t;

typedef struct ulg_esk_audit_report_t {
    ulg_sec_status_t status;
    uint32_t         ast_node_count;
    uint32_t         max_depth_observed;
    uint64_t         estimated_fuel;
    size_t           estimated_memory_bytes;
    char             denied_symbol[64];
    char             denied_capability[32];
    char             detail[160];
} ulg_esk_audit_report_t;

typedef struct ulg_fuel_meter_t {
    uint64_t limit;
    uint64_t consumed;
} ulg_fuel_meter_t;

/** Populate strict fail-closed defaults for untrusted .esk physics laws. */
void ulg_sec_default_esk_policy(ulg_esk_sandbox_policy_t* out_policy);

/**
 * Install Eshkol's live deny-all process capability policy (`""`) and verify
 * all 9 host capabilities (file-read, file-write, env-read, env-write,
 * subprocess, shell, network, ffi, keychain) are denied and non-clearable.
 */
ulg_sec_status_t ulg_sec_install_eshkol_zero_capability_policy(void);

/** Host-only reset of Eshkol's process capability policy (for test teardown). */
void ulg_sec_reset_eshkol_policy_host_only(void);

/**
 * Parse and statically audit an untrusted Eshkol `.esk` law against capability,
 * recursion, AST node/depth, memory, and fuel budgets (fail-closed).
 */
ulg_sec_status_t ulg_sec_audit_esk_law(const char* src,
                                       size_t src_len,
                                       const ulg_esk_sandbox_policy_t* policy,
                                       ulg_esk_audit_report_t* report);

/** Consume runtime fuel ticks; fails closed with ULG_SEC_ERR_FUEL_EXCEEDED. */
ulg_sec_status_t ulg_sec_fuel_consume(ulg_fuel_meter_t* meter, uint64_t cost);

/* ---- Part 2 & 3: FIPS 203 ML-KEM-768 + Mutual HMAC-SHA-256 PSK Auth ---- */

typedef struct ulg_pq_keypair_t {
    uint8_t ek[MLKEM768_PUBLICKEYBYTES];
    uint8_t dk[MLKEM768_SECRETKEYBYTES];
} ulg_pq_keypair_t;

typedef struct ulg_pq_handshake_init_t {
    uint64_t key_id;
    char     client_identity[ULG_SEC_MAX_IDENTITY_LEN + 1u];
    uint8_t  client_nonce[ULG_SEC_HANDSHAKE_NONCE_LEN];
    uint8_t  ciphertext[MLKEM768_CIPHERTEXTBYTES];
    uint8_t  client_hello_mac[ULG_SEC_SHA256_BYTES];
} ulg_pq_handshake_init_t;

typedef struct ulg_pq_handshake_reply_t {
    uint64_t key_id;
    char     server_identity[ULG_SEC_MAX_IDENTITY_LEN + 1u];
    uint8_t  server_nonce[ULG_SEC_HANDSHAKE_NONCE_LEN];
    uint8_t  server_confirm_mac[ULG_SEC_SHA256_BYTES];
} ulg_pq_handshake_reply_t;

typedef struct ulg_pq_handshake_finish_t {
    uint8_t  client_confirm_mac[ULG_SEC_SHA256_BYTES];
} ulg_pq_handshake_finish_t;

typedef struct ulg_pq_client_ephemeral_t {
    uint64_t key_id;
    char     local_identity[ULG_SEC_MAX_IDENTITY_LEN + 1u];
    uint8_t  client_nonce[ULG_SEC_HANDSHAKE_NONCE_LEN];
    uint8_t  pq_shared_secret[MLKEM_SYMBYTES];
    uint8_t  ciphertext[MLKEM768_CIPHERTEXTBYTES];
} ulg_pq_client_ephemeral_t;

typedef struct ulg_capsule_session_t {
    uint32_t established;
    uint32_t handshake_state;
    uint64_t key_id;
    uint64_t tx_seq;
    uint64_t rx_max_seq;
    uint64_t rx_seq_bitmap[4];
    int64_t  max_clock_skew_s;
    char     local_identity[ULG_SEC_MAX_IDENTITY_LEN + 1u];
    char     peer_identity[ULG_SEC_MAX_IDENTITY_LEN + 1u];
    uint8_t  session_key[ULG_SEC_SHA256_BYTES];
    uint8_t  client_nonce[ULG_SEC_HANDSHAKE_NONCE_LEN];
    uint8_t  server_nonce[ULG_SEC_HANDSHAKE_NONCE_LEN];
    uint8_t  expected_client_confirm[ULG_SEC_SHA256_BYTES];
    uint8_t  replay_nonces[ULG_SEC_REPLAY_CACHE_SLOTS][ULG_SEC_FRAME_NONCE_LEN];
    uint32_t replay_count;
    uint32_t replay_cursor;
    uint64_t frames_sealed;
    uint64_t frames_verified;
    uint64_t auth_failures;
    uint64_t replay_rejects;
    uint64_t expiry_rejects;
} ulg_capsule_session_t;

/** Generate and validate a live MoonLab FIPS 203 ML-KEM-768 key pair. */
ulg_sec_status_t ulg_sec_mlkem768_keygen(ulg_pq_keypair_t* out_kp,
                                         const uint8_t d_opt[32],
                                         const uint8_t z_opt[32]);

/** Self-contained RFC 6234 SHA-256 / RFC 2104 HMAC-SHA-256 / RFC 5869 HKDF-SHA-256. */
void ulg_sec_sha256(const void* data, size_t len, uint8_t out[ULG_SEC_SHA256_BYTES]);
void ulg_sec_hmac_sha256(const uint8_t* key, size_t key_len,
                         const void* data, size_t data_len,
                         uint8_t out[ULG_SEC_SHA256_BYTES]);
ulg_sec_status_t ulg_sec_hkdf_sha256(const uint8_t* salt, size_t salt_len,
                                     const uint8_t* ikm, size_t ikm_len,
                                     const uint8_t* info, size_t info_len,
                                     uint8_t* okm, size_t okm_len);

/** Constant-time byte comparison (returns 1 if equal, 0 otherwise). */
int ulg_sec_ct_equal(const uint8_t* a, const uint8_t* b, size_t len);

/** Step 1 (Client): Validate server ML-KEM-768 ek, encapsulate PQ secret, sign ClientHello with PSK. */
ulg_sec_status_t ulg_sec_handshake_client_init(
    const tc_transport_auth_config* client_auth,
    const uint8_t server_ek[MLKEM768_PUBLICKEYBYTES],
    const char* channel,
    const uint8_t encaps_seed_opt[32],
    ulg_pq_handshake_init_t* out_init,
    ulg_pq_client_ephemeral_t* out_eph);

/** Step 2 (Server): Verify ClientHello PSK MAC, decapsulate ML-KEM-768 ct, derive hybrid HKDF session key. */
ulg_sec_status_t ulg_sec_handshake_server_accept(
    const tc_transport_auth_config* server_auth,
    const ulg_pq_keypair_t* server_kp,
    const char* expected_client_identity,
    const char* channel,
    const ulg_pq_handshake_init_t* init_msg,
    ulg_pq_handshake_reply_t* out_reply,
    ulg_capsule_session_t* out_server_session);

/** Step 3 (Client): Derive hybrid HKDF session key, verify ServerConfirm MAC, emit ClientFinish MAC. */
ulg_sec_status_t ulg_sec_handshake_client_finish(
    const tc_transport_auth_config* client_auth,
    const ulg_pq_client_ephemeral_t* eph,
    const char* expected_server_identity,
    const char* channel,
    const ulg_pq_handshake_reply_t* reply_msg,
    ulg_pq_handshake_finish_t* out_finish,
    ulg_capsule_session_t* out_client_session);

/** Step 4 (Server): Constant-time verify ClientFinish MAC and mark server session established. */
ulg_sec_status_t ulg_sec_handshake_server_verify_finish(
    ulg_capsule_session_t* server_session,
    const ulg_pq_handshake_finish_t* finish_msg);

/** Authenticate and frame a `ulg.world.v2` capsule payload using the PQ+PSK session key. */
ulg_sec_status_t ulg_sec_capsule_seal(
    ulg_capsule_session_t* session,
    const char* channel,
    int64_t now_unix_s,
    uint32_t ttl_s,
    const void* payload,
    size_t payload_len,
    uint8_t* out_frame,
    size_t out_frame_cap,
    size_t* out_frame_len);

/** Verify freshness, replay-nonce uniqueness, sender identity, and HMAC-SHA-256 tag (fail-closed). */
ulg_sec_status_t ulg_sec_capsule_open(
    ulg_capsule_session_t* session,
    const char* channel,
    int64_t now_unix_s,
    const uint8_t* frame,
    size_t frame_len,
    uint8_t* out_payload,
    size_t out_payload_cap,
    size_t* out_payload_len);

/** Scrub all key material in a capsule session or ephemeral handshake state. */
void ulg_sec_session_zeroize(ulg_capsule_session_t* session);
void ulg_sec_ephemeral_zeroize(ulg_pq_client_ephemeral_t* eph);

#ifdef __cplusplus
}
#endif

#endif /* ULG_CORE_SECURITY_ULG_CAPSULE_SECURITY_H */

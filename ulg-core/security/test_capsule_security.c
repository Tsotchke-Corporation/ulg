/**
 * @file test_capsule_security.c
 * @brief Live verification harness for ULG 2.0 Eshkol Capability Sandbox,
 *        Mutual HMAC-SHA-256 PSK Auth, and MoonLab FIPS 203 ML-KEM-768 PQ Handshake.
 */

#include "ulg_capsule_security.h"

#include <assert.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

static int g_pass = 0;

#define CHECK(cond, msg)                                                      \
    do {                                                                      \
        if (!(cond)) {                                                        \
            fprintf(stderr, "FAIL: %s (line %d)\n", (msg), __LINE__);         \
            exit(1);                                                          \
        }                                                                     \
        g_pass++;                                                             \
    } while (0)

static void test_eshkol_capability_sandbox(void) {
    ulg_sec_status_t st = ulg_sec_install_eshkol_zero_capability_policy();
    CHECK(st == ULG_SEC_OK, "install live Eshkol zero-capability policy");

    ulg_esk_sandbox_policy_t pol;
    ulg_sec_default_esk_policy(&pol);
    ulg_esk_audit_report_t rep;

    /* 1. Clean SE(3) Taylor-model physics law MUST PASS */
    const char* clean_law =
        ";; ULG 2.0 Certified SE(3)-Invariant Surrogate Law\n"
        "(require core.ad.rigorous_taylor_models)\n"
        "(define (neo-hookean-pressure I1 J T-norm)\n"
        "  (let* ((in-box (and (>= I1 2.8) (<= I1 4.2) (>= J 0.85) (<= J 1.25)))\n"
        "         (u0 (/ (- I1 3.5) 0.7))\n"
        "         (u1 (/ (- J 1.05) 0.2)))\n"
        "    (if (not in-box)\n"
        "        'ULG_ERR_ENVELOPE_EXIT\n"
        "        (+ (* 1.25e6 u0) (* 4.5e5 (* u1 u1)) (* -2.0e4 T-norm)))))\n";
    st = ulg_sec_audit_esk_law(clean_law, strlen(clean_law), &pol, &rep);
    CHECK(st == ULG_SEC_OK, "clean physics .esk law passes sandbox");
    CHECK(rep.ast_node_count > 20u && rep.estimated_fuel > 0u, "clean law metrics populated");

    /* 2. Filesystem I/O attacks MUST FAIL CLOSED */
    const char* fs_attacks[] = {
        "(define (f x) (open-input-file \"/etc/passwd\"))",
        "(define (f x) (open-output-file \"/tmp/pwn\"))",
        "(define (f x) (delete-file \"/etc/hosts\"))",
        "(define (f x) (file-exists? \"/etc/shadow\"))",
        "(define (f x) (read-file \"/etc/passwd\"))",
        "(define (f x) (write-file \"/tmp/x\" \"data\"))"
    };
    for (size_t i = 0; i < sizeof(fs_attacks) / sizeof(fs_attacks[0]); ++i) {
        st = ulg_sec_audit_esk_law(fs_attacks[i], strlen(fs_attacks[i]), &pol, &rep);
        CHECK(st == ULG_SEC_ERR_CAPABILITY_DENIED, "filesystem .esk attack denied");
    }

    /* 3. Process / shell / pipe attacks MUST FAIL CLOSED */
    const char* proc_attacks[] = {
        "(define (f x) (system \"id\"))",
        "(define (f x) (popen \"uname -a\" \"r\"))",
        "(define (f x) (exec \"/bin/sh\"))",
        "(define (f x) (process \"ls\"))"
    };
    for (size_t i = 0; i < sizeof(proc_attacks) / sizeof(proc_attacks[0]); ++i) {
        st = ulg_sec_audit_esk_law(proc_attacks[i], strlen(proc_attacks[i]), &pol, &rep);
        CHECK(st == ULG_SEC_ERR_CAPABILITY_DENIED, "process/shell .esk attack denied");
    }

    /* 4. Raw FFI / extern / policy bypass / network attacks MUST FAIL CLOSED */
    const char* ffi_net_attacks[] = {
        "(extern void* dlopen (const char* int))",
        "(define (f x) (ffi-call \"libc\" \"system\" x))",
        "(define (f x) (eshkol_capability_runtime_host_reset))",
        "(define (f x) (socket 2 1 0))",
        "(define (f x) (http-get \"http://169.254.169.254/latest\"))",
        "(define (f x) (tcp-connect \"127.0.0.1\" 8080))",
        "(require core.io.filesystem)"
    };
    for (size_t i = 0; i < sizeof(ffi_net_attacks) / sizeof(ffi_net_attacks[0]); ++i) {
        st = ulg_sec_audit_esk_law(ffi_net_attacks[i], strlen(ffi_net_attacks[i]), &pol, &rep);
        CHECK(st == ULG_SEC_ERR_CAPABILITY_DENIED, "FFI/network/require .esk attack denied");
    }

    /* 5. Comment-hidden, quoted, quasiquoted, pipe-escaped & case-obfuscated tricks */
    const char* sneaky_attacks[] = {
        "; innocent physics comment\n#| nested #| comment |# here |# (system \"whoami\")",
        "(define (f x) '(open-input-file \"/etc/passwd\"))",
        "(define (f x) `(SYSTEM \"rm -rf /\"))",
        "(define (f x) (|open-input-file| \"/etc/passwd\"))",
        "(define (f x) (eval '(+ 1 2)))",
        "(define (f x) (string->symbol \"system\"))",
        "#;(open-output-file \"/tmp/sneak\") (+ 1 2)"
    };
    for (size_t i = 0; i < sizeof(sneaky_attacks) / sizeof(sneaky_attacks[0]); ++i) {
        st = ulg_sec_audit_esk_law(sneaky_attacks[i], strlen(sneaky_attacks[i]), &pol, &rep);
        CHECK(st == ULG_SEC_ERR_CAPABILITY_DENIED, "comment/quoted/escaped .esk trick denied");
    }

    /* 6. Block comments #| ... |# forbidden completely (parser differential) + syntax check */
    const char* bad_comment = "#| unclosed comment (define (f x) x)";
    st = ulg_sec_audit_esk_law(bad_comment, strlen(bad_comment), &pol, &rep);
    CHECK(st == ULG_SEC_ERR_CAPABILITY_DENIED, "#| block comment rejected fail-closed");

    const char* unclosed_list = "(define (f x) (+ x 1)";
    st = ulg_sec_audit_esk_law(unclosed_list, strlen(unclosed_list), &pol, &rep);
    CHECK(st == ULG_SEC_ERR_SYNTAX, "unclosed S-expression rejected as syntax error");

    /* 6b. Explicit negative security tests for ALL 5 Eshkol parser differentials + strict allowlist */
    const char* parser_diff_attacks[] = {
        "(define (f x) \"~{(system 'id)}\")",
        "(define (f x) \"\\~{(system 'id)}\")",
        "#| (system \"id\") |# (define (f x) x)",
        "(define (f x) (|\\x73;ystem| \"id\"))",
        "(define (f x) a\\((system 'id)))",
        "(define (f x) (:system \"id\"))",
        "(define (f x) (+ x :system))",
        "(require core.ad.rigorous_taylor_models core.io.filesystem)",
        "(require \"core.math.trig\")",
        "(define (f x) (unknown-runtime-fn x))",
        "(define (f x) (import (scheme file)))",
        "(define (f x) (include-ci \"/etc/passwd\"))",
        "(define (f x) (define-syntax m (syntax-rules () ((m) 1))))",
        "(define (f x) (apply + '(1 2)))",
        "(define (f x) (unix-socket-connect \"/tmp/s\"))",
        "(define (f x) (websocket-connect \"ws://127.0.0.1\"))",
        "(define (f x) (process-run \"id\"))"
    };
    for (size_t i = 0; i < sizeof(parser_diff_attacks) / sizeof(parser_diff_attacks[0]); ++i) {
        st = ulg_sec_audit_esk_law(parser_diff_attacks[i], strlen(parser_diff_attacks[i]), &pol, &rep);
        CHECK(st == ULG_SEC_ERR_CAPABILITY_DENIED, "parser differential / non-allowlisted .esk attack denied");
    }

    /* 6c. Infinite loop DoS in (define (foo (bar))) and quote-prefix stack exhaustion MUST fail closed */
    const char* bad_def_param = "(define (foo (bar)) (+ 1 2))";
    st = ulg_sec_audit_esk_law(bad_def_param, strlen(bad_def_param), &pol, &rep);
    CHECK(st == ULG_SEC_ERR_SYNTAX, "(define (foo (bar))) fails closed without infinite loop");

    char deep_quotes[512];
    memset(deep_quotes, '\'', 500u);
    memcpy(deep_quotes + 500u, "1", 2u);
    st = ulg_sec_audit_esk_law(deep_quotes, strlen(deep_quotes), &pol, &rep);
    CHECK(st == ULG_SEC_ERR_AST_LIMIT, "deep '''' quote prefix stack exhaustion blocked");

    /* 7. Unbounded direct, mutual, fuel-name-trick & anonymous recursion MUST FAIL CLOSED */
    const char* direct_rec = "(define (spin x) (spin (+ x 1)))";
    st = ulg_sec_audit_esk_law(direct_rec, strlen(direct_rec), &pol, &rep);
    CHECK(st == ULG_SEC_ERR_RECURSION, "direct unbounded recursion rejected");

    const char* mutual_rec =
        "(define (ping x) (pong (+ x 1)))\n"
        "(define (pong x) (ping (+ x 1)))\n";
    st = ulg_sec_audit_esk_law(mutual_rec, strlen(mutual_rec), &pol, &rep);
    CHECK(st == ULG_SEC_ERR_RECURSION, "mutual unbounded recursion rejected");

    const char* fuel_trick = "(define (spin fuel) (if (<= fuel 0) 0 (spin fuel)))";
    st = ulg_sec_audit_esk_law(fuel_trick, strlen(fuel_trick), &pol, &rep);
    CHECK(st == ULG_SEC_ERR_RECURSION, "fuel-name recursion bypass rejected");

    const char* omega_comb = "((lambda (x) (x x)) (lambda (x) (x x)))";
    st = ulg_sec_audit_esk_law(omega_comb, strlen(omega_comb), &pol, &rep);
    CHECK(st == ULG_SEC_ERR_RECURSION, "anonymous self-application omega combinator rejected");

    const char* param_self_call = "(define (f x) (x x))";
    st = ulg_sec_audit_esk_law(param_self_call, strlen(param_self_call), &pol, &rep);
    CHECK(st == ULG_SEC_ERR_RECURSION, "indirect parameter self-call rejected");

    /* 8. Fuel, AST node & memory limits MUST FAIL CLOSED */
    ulg_esk_sandbox_policy_t tight_fuel = pol;
    tight_fuel.fuel_limit = 10u;
    st = ulg_sec_audit_esk_law(clean_law, strlen(clean_law), &tight_fuel, &rep);
    CHECK(st == ULG_SEC_ERR_FUEL_EXCEEDED, "static fuel limit enforced");

    ulg_esk_sandbox_policy_t tight_ast = pol;
    tight_ast.max_ast_nodes = 8u;
    st = ulg_sec_audit_esk_law(clean_law, strlen(clean_law), &tight_ast, &rep);
    CHECK(st == ULG_SEC_ERR_AST_LIMIT, "AST node limit enforced");

    const char* huge_alloc = "(define (oom x) (make-vector 2000000 0.0))";
    st = ulg_sec_audit_esk_law(huge_alloc, strlen(huge_alloc), &pol, &rep);
    CHECK(st == ULG_SEC_ERR_MEMORY_EXCEEDED, "memory allocation budget enforced");

    /* Runtime fuel meter exhaustion */
    ulg_fuel_meter_t meter = { 100u, 0u };
    CHECK(ulg_sec_fuel_consume(&meter, 60u) == ULG_SEC_OK, "runtime fuel within limit");
    CHECK(ulg_sec_fuel_consume(&meter, 40u) == ULG_SEC_OK, "runtime fuel exact boundary");
    CHECK(ulg_sec_fuel_consume(&meter, 1u) == ULG_SEC_ERR_FUEL_EXCEEDED, "runtime fuel exhausted fails closed");

    ulg_sec_reset_eshkol_policy_host_only();
}

static void test_mlkem768_and_capsule_auth(void) {
    /* 1. Generate live MoonLab FIPS 203 ML-KEM-768 key pair */
    ulg_pq_keypair_t server_kp;
    ulg_sec_status_t st = ulg_sec_mlkem768_keygen(&server_kp, NULL, NULL);
    CHECK(st == ULG_SEC_OK, "live MoonLab ML-KEM-768 keygen + check_ek + check_dk");

    /* 2. Configure TensorCore transport_auth_config PSK keyrings */
    uint8_t shared_psk[32];
    uint8_t wrong_psk[32];
    for (size_t i = 0; i < 32u; ++i) {
        shared_psk[i] = (uint8_t)(0xA5u ^ (uint8_t)(i * 13u + 7u));
        wrong_psk[i]  = (uint8_t)(0x5Au ^ (uint8_t)(i * 17u + 3u));
    }

    tc_transport_auth_key client_keys[1] = {{
        .identity = "ulg-node/local-0",
        .key_id = 42u,
        .secret = shared_psk,
        .secret_bytes = sizeof(shared_psk)
    }};
    tc_transport_auth_config client_cfg = {
        .abi_version = TC_TRANSPORT_AUTH_ABI_VERSION_CURRENT,
        .local_identity = "ulg-node/local-0",
        .active_key_id = 42u,
        .keys = client_keys,
        .key_count = 1u
    };

    tc_transport_auth_key server_keys[1] = {{
        .identity = "ulg-node/local-0",
        .key_id = 42u,
        .secret = shared_psk,
        .secret_bytes = sizeof(shared_psk)
    }};
    tc_transport_auth_config server_cfg = {
        .abi_version = TC_TRANSPORT_AUTH_ABI_VERSION_CURRENT,
        .local_identity = "mothra-worker/gpu-0",
        .active_key_id = 42u,
        .keys = server_keys,
        .key_count = 1u
    };

    const char* channel = "peercompute.ulg.world.v2.capsule";

    /* 3. Full live ML-KEM-768 + Mutual HMAC-SHA-256 + HKDF-SHA-256 handshake */
    ulg_pq_handshake_init_t init_msg;
    ulg_pq_client_ephemeral_t client_eph;
    st = ulg_sec_handshake_client_init(&client_cfg, server_kp.ek, channel, NULL, &init_msg, &client_eph);
    CHECK(st == ULG_SEC_OK, "ML-KEM-768 client_init + encaps + ClientHello PSK MAC");

    ulg_pq_handshake_reply_t reply_msg;
    ulg_capsule_session_t server_sess;
    st = ulg_sec_handshake_server_accept(&server_cfg, &server_kp, "ulg-node/local-0",
                                         channel, &init_msg, &reply_msg, &server_sess);
    CHECK(st == ULG_SEC_OK, "ML-KEM-768 server_accept + decaps + HKDF key derivation");

    ulg_pq_handshake_finish_t finish_msg;
    ulg_capsule_session_t client_sess;
    st = ulg_sec_handshake_client_finish(&client_cfg, &client_eph, "mothra-worker/gpu-0",
                                         channel, &reply_msg, &finish_msg, &client_sess);
    CHECK(st == ULG_SEC_OK, "ML-KEM-768 client_finish + ServerConfirm verification");

    st = ulg_sec_handshake_server_verify_finish(&server_sess, &finish_msg);
    CHECK(st == ULG_SEC_OK, "server verifies ClientFinish MAC");
    CHECK(client_sess.established == 1u && server_sess.established == 1u, "both sessions established");
    CHECK(ulg_sec_ct_equal(client_sess.session_key, server_sess.session_key, ULG_SEC_SHA256_BYTES) == 1,
          "client & server derived identical hybrid PQ+PSK session key");

    /* 4. Authenticate & verify serialized ulg.world.v2 capsule frame */
    const char* payload = "{\"schema\":\"ulg.world.v2\",\"step\":128,\"particles\":4096,\"sha256\":\"9f86d081\"}";
    size_t payload_len = strlen(payload);
    uint8_t frame[512];
    size_t frame_len = 0u;
    int64_t t_now = 1796827200;

    st = ulg_sec_capsule_seal(&client_sess, channel, t_now, 60u,
                              payload, payload_len, frame, sizeof(frame), &frame_len);
    CHECK(st == ULG_SEC_OK, "seal authenticated ulg.world.v2 capsule frame");

    uint8_t opened[512];
    size_t opened_len = 0u;
    st = ulg_sec_capsule_open(&server_sess, channel, t_now + 5,
                              frame, frame_len, opened, sizeof(opened), &opened_len);
    CHECK(st == ULG_SEC_OK, "open & verify authentic ulg.world.v2 capsule frame");
    CHECK(opened_len == payload_len && memcmp(opened, payload, payload_len) == 0,
          "opened payload matches byte-for-byte");

    /* 5. Adversarial test: Replayed nonce MUST FAIL CLOSED */
    st = ulg_sec_capsule_open(&server_sess, channel, t_now + 6,
                              frame, frame_len, opened, sizeof(opened), &opened_len);
    CHECK(st == ULG_SEC_ERR_REPLAY_NONCE, "replayed capsule nonce rejected");

    /* 6. Adversarial test: Tampered payload byte MUST FAIL CLOSED */
    uint8_t frame2[512];
    size_t frame2_len = 0u;
    st = ulg_sec_capsule_seal(&client_sess, channel, t_now, 60u,
                              payload, payload_len, frame2, sizeof(frame2), &frame2_len);
    CHECK(st == ULG_SEC_OK, "seal second fresh frame");
    uint8_t tampered_payload[512];
    memcpy(tampered_payload, frame2, frame2_len);
    tampered_payload[ULG_SEC_CAPSULE_HEADER_BYTES + strlen("ulg-node/local-0") + 4u] ^= 0x01u;
    st = ulg_sec_capsule_open(&server_sess, channel, t_now + 5,
                              tampered_payload, frame2_len, opened, sizeof(opened), &opened_len);
    CHECK(st == ULG_SEC_ERR_AUTH_FAILED, "tampered payload byte rejected");

    /* 7. Adversarial test: Tampered nonce byte MUST FAIL CLOSED */
    uint8_t tampered_nonce[512];
    memcpy(tampered_nonce, frame2, frame2_len);
    tampered_nonce[32u] ^= 0x80u;
    st = ulg_sec_capsule_open(&server_sess, channel, t_now + 5,
                              tampered_nonce, frame2_len, opened, sizeof(opened), &opened_len);
    CHECK(st == ULG_SEC_ERR_AUTH_FAILED, "tampered nonce byte rejected");

    /* 8. Adversarial test: Expired timestamp MUST FAIL CLOSED */
    st = ulg_sec_capsule_open(&server_sess, channel, t_now + 61,
                              frame2, frame2_len, opened, sizeof(opened), &opened_len);
    CHECK(st == ULG_SEC_ERR_EXPIRED, "expired capsule frame rejected");

    /* 9. Adversarial test: Far-future timestamp MUST FAIL CLOSED */
    st = ulg_sec_capsule_open(&server_sess, channel, t_now - 120,
                              frame2, frame2_len, opened, sizeof(opened), &opened_len);
    CHECK(st == ULG_SEC_ERR_EXPIRED, "pre-dated / clock-skew capsule frame rejected");

    /* 10. Adversarial test: Wrong channel context MUST FAIL CLOSED */
    st = ulg_sec_capsule_open(&server_sess, "peercompute.wrong.channel", t_now + 5,
                              frame2, frame2_len, opened, sizeof(opened), &opened_len);
    CHECK(st == ULG_SEC_ERR_AUTH_FAILED, "wrong channel context rejected");

    /* 11. Adversarial test: Wrong PSK MUST FAIL CLOSED */
    tc_transport_auth_key bad_keys[1] = {{
        .identity = "ulg-node/local-0",
        .key_id = 42u,
        .secret = wrong_psk,
        .secret_bytes = sizeof(wrong_psk)
    }};
    tc_transport_auth_config bad_server_cfg = server_cfg;
    bad_server_cfg.keys = bad_keys;
    ulg_pq_handshake_reply_t bad_reply;
    ulg_capsule_session_t bad_srv_sess;
    st = ulg_sec_handshake_server_accept(&bad_server_cfg, &server_kp, "ulg-node/local-0",
                                         channel, &init_msg, &bad_reply, &bad_srv_sess);
    CHECK(st == ULG_SEC_ERR_AUTH_FAILED, "wrong PSK rejected fail-closed");

    /* 12. Adversarial test: Tampered ML-KEM-768 ciphertext MUST FAIL CLOSED
     *     (a) Without PSK re-sign -> fails at server_accept ClientHello MAC
     *     (b) Even with PSK re-sign -> MoonLab FO implicit rejection derives different
     *         pq_ss_server != pq_ss_client -> client_finish fails ServerConfirm MAC! */
    ulg_pq_handshake_init_t bad_ct_init = init_msg;
    bad_ct_init.ciphertext[17] ^= 0x04u;
    st = ulg_sec_handshake_server_accept(&server_cfg, &server_kp, "ulg-node/local-0",
                                         channel, &bad_ct_init, &bad_reply, &bad_srv_sess);
    CHECK(st == ULG_SEC_ERR_AUTH_FAILED, "tampered ML-KEM ciphertext rejected at ClientHello MAC");

    /* Now test PQ-specific binding directly via live moonlab_mlkem768_decaps on tampered ct! */
    uint8_t ss_valid[MLKEM_SYMBYTES];
    uint8_t ss_tampered[MLKEM_SYMBYTES];
    moonlab_mlkem768_decaps(ss_valid, init_msg.ciphertext, server_kp.dk);
    moonlab_mlkem768_decaps(ss_tampered, bad_ct_init.ciphertext, server_kp.dk);
    CHECK(ulg_sec_ct_equal(ss_valid, client_eph.pq_shared_secret, MLKEM_SYMBYTES) == 1,
          "valid ML-KEM-768 decaps recovers exact shared secret");
    CHECK(ulg_sec_ct_equal(ss_tampered, client_eph.pq_shared_secret, MLKEM_SYMBYTES) == 0,
          "tampered ML-KEM-768 ciphertext triggers FO implicit rejection (distinct shared secret)");

    /* Even if server derives a reply from tampered ct, client MUST reject ServerConfirm! */
    ulg_pq_handshake_init_t forged_ct_init;
    ulg_pq_client_ephemeral_t forged_eph;
    st = ulg_sec_handshake_client_init(&client_cfg, server_kp.ek, channel, NULL, &forged_ct_init, &forged_eph);
    CHECK(st == ULG_SEC_OK, "fresh client_init for PQ MITM test");
    /* Simulate MITM flipping a ciphertext bit and knowing PSK to re-sign ClientHello:
     * swap ciphertext from a different encapsulation so ClientHello passes with valid PSK
     * while client_eph holds original pq_shared_secret! */
    ulg_pq_handshake_init_t alt_init;
    ulg_pq_client_ephemeral_t alt_eph;
    st = ulg_sec_handshake_client_init(&client_cfg, server_kp.ek, channel, NULL, &alt_init, &alt_eph);
    CHECK(st == ULG_SEC_OK, "second client_init");
    st = ulg_sec_handshake_server_accept(&server_cfg, &server_kp, "ulg-node/local-0",
                                         channel, &alt_init, &bad_reply, &bad_srv_sess);
    CHECK(st == ULG_SEC_OK, "server decapsulates alt ciphertext");
    ulg_pq_handshake_finish_t bad_finish;
    ulg_capsule_session_t bad_cli_sess;
    st = ulg_sec_handshake_client_finish(&client_cfg, &forged_eph, "mothra-worker/gpu-0",
                                         channel, &bad_reply, &bad_finish, &bad_cli_sess);
    CHECK(st == ULG_SEC_ERR_AUTH_FAILED,
          "mismatched ML-KEM-768 shared secret rejected fail-closed at ServerConfirm MAC");

    /* 13. Adversarial test: Invalid ML-KEM-768 public key (coeff >= q = 3329) MUST FAIL CLOSED */
    uint8_t bad_ek[MLKEM768_PUBLICKEYBYTES];
    memset(bad_ek, 0xFF, sizeof(bad_ek));
    st = ulg_sec_handshake_client_init(&client_cfg, bad_ek, channel, NULL, &alt_init, &alt_eph);
    CHECK(st == ULG_SEC_ERR_MLKEM_INVALID_KEY, "invalid ML-KEM-768 ek rejected by FIPS 203 Section 7.2 check");

    /* 14. Adversarial test [C8]: Zero-initialized verify_finish MAC bypass & post-establish replay MUST FAIL CLOSED */
    ulg_capsule_session_t zero_sess;
    ulg_pq_handshake_finish_t zero_fin;
    memset(&zero_sess, 0, sizeof(zero_sess));
    memset(&zero_fin, 0, sizeof(zero_fin));
    st = ulg_sec_handshake_server_verify_finish(&zero_sess, &zero_fin);
    CHECK(st == ULG_SEC_ERR_AUTH_FAILED && zero_sess.established == 0u,
          "zero-initialized verify_finish bypass rejected fail-closed");

    st = ulg_sec_handshake_server_verify_finish(&server_sess, &finish_msg);
    CHECK(st == ULG_SEC_ERR_AUTH_FAILED,
          "post-establishment verify_finish replay rejected fail-closed");

    /* 15. Adversarial test [M3]: Self-reflection & pipe delimiter in identity MUST FAIL CLOSED */
    tc_transport_auth_config self_srv_cfg = server_cfg;
    self_srv_cfg.local_identity = "ulg-node/local-0";
    st = ulg_sec_handshake_server_accept(&self_srv_cfg, &server_kp, NULL,
                                         channel, &init_msg, &bad_reply, &bad_srv_sess);
    CHECK(st == ULG_SEC_ERR_AUTH_FAILED, "self-reflection (client_id == server_id) rejected");

    tc_transport_auth_config pipe_cli_cfg = client_cfg;
    pipe_cli_cfg.local_identity = "ulg-node|evil";
    st = ulg_sec_handshake_client_init(&pipe_cli_cfg, server_kp.ek, channel, NULL, &alt_init, &alt_eph);
    CHECK(st == ULG_SEC_ERR_INVALID_ARG, "pipe character in identity rejected");

    /* 16. Adversarial test [M3]: out_payload == NULL with payload_len > 0 MUST FAIL CLOSED */
    st = ulg_sec_capsule_open(&server_sess, channel, t_now + 5,
                              frame2, frame2_len, NULL, 512u, &opened_len);
    CHECK(st == ULG_SEC_ERR_INVALID_ARG, "NULL out_payload with non-empty payload rejected");

    /* 17. Adversarial test [M3]: 256-slot FIFO eviction replay attack blocked by monotonic rx_max_seq window */
    uint8_t evict_frame[512];
    size_t evict_len = 0u;
    for (int k = 0; k < 260; ++k) {
        st = ulg_sec_capsule_seal(&client_sess, channel, t_now, 60u,
                                  payload, payload_len, evict_frame, sizeof(evict_frame), &evict_len);
        CHECK(st == ULG_SEC_OK, "seal frame for replay-window advance");
        st = ulg_sec_capsule_open(&server_sess, channel, t_now + 5,
                                  evict_frame, evict_len, opened, sizeof(opened), &opened_len);
        CHECK(st == ULG_SEC_OK, "open fresh monotonic frame");
    }
    /* Now replay frame #1 (seq=1) after >256 subsequent frames have evicted its nonce from FIFO cache */
    st = ulg_sec_capsule_open(&server_sess, channel, t_now + 5,
                              frame, frame_len, opened, sizeof(opened), &opened_len);
    CHECK(st == ULG_SEC_ERR_REPLAY_NONCE, "evicted seq=1 replay rejected by monotonic sequence window");

    ulg_sec_session_zeroize(&client_sess);
    ulg_sec_session_zeroize(&server_sess);
    ulg_sec_ephemeral_zeroize(&client_eph);
    ulg_sec_ephemeral_zeroize(&forged_eph);
    ulg_sec_ephemeral_zeroize(&alt_eph);
}

int main(void) {
    test_eshkol_capability_sandbox();
    test_mlkem768_and_capsule_auth();
    printf("PASS: test_capsule_security (%d/%d checks passed — Eshkol capability sandbox + Mutual HMAC-SHA-256 PSK + live MoonLab FIPS 203 ML-KEM-768)\n",
           g_pass, g_pass);
    return 0;
}

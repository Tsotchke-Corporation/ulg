/**
 * @file ulg_sodium_water_compile.c
 * @brief CLI compiler driver & Emscripten WASM browser compiler for ULG 2.0
 *        Phase 10A multi-material reacting `sodium-water` solver.
 *
 * Parses `sodium_water_multimat.esk` -> runs fail-closed GPU safety validation
 * & symbolic AD -> emits all 5 synchronized backends:
 *   - WebGPU WGSL (`f32` + 53-bit IEEE-754 `sf64`)
 *   - Apple Metal Shading Language (MSL 3.0)
 *   - NVIDIA CUDA (`.cu`, `f32` + native hardware `f64`)
 *   - Vulkan 1.3 GLSL 450 / SPIR-V (`f32` + native `fp64`)
 *   - Portable C99 (`-ffp-contract=off`) reference solver header
 */

#include "eshkol_sodium_water_emitter.h"

#include <assert.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>

ESHKOL_WGSL_API uint32_t ulg_sw_emitter_abi_version(void) {
    /* ABI v10.01: 12-plane SoA (192 B/p), 128 B SwParams, <=7 storage bufs/stage */
    return 0x000A0001u;
}

#ifndef __EMSCRIPTEN__

static char* sw_read_file(const char* path) {
    FILE* f = fopen(path, "rb");
    if (!f) return NULL;
    fseek(f, 0, SEEK_END);
    long sz = ftell(f);
    fseek(f, 0, SEEK_SET);
    if (sz <= 0) { fclose(f); return NULL; }
    char* buf = (char*)malloc((size_t)sz + 1u);
    if (!buf) { fclose(f); return NULL; }
    size_t n = fread(buf, 1u, (size_t)sz, f);
    fclose(f);
    buf[n] = '\0';
    return buf;
}

static int sw_write_file(const char* path, const char* data, size_t len) {
    FILE* f = fopen(path, "wb");
    if (!f) return 0;
    size_t n = fwrite(data, 1u, len, f);
    fclose(f);
    return n == len;
}

/* Verify zero single-lane workgroups and zero atomic CAS spin-loops */
static void assert_gpu_shader_hygiene(const char* label, const char* src) {
    assert(src != NULL);
    /* Check no single-lane WGSL workgroup annotation */
    const char* p = src;
    while ((p = strstr(p, "@workgroup_size(")) != NULL) {
        const char* q = p + 16;
        while (*q == ' ' || *q == '\t') q++;
        if (*q == '1') {
            const char* r = q + 1;
            while (*r == ' ' || *r == '\t') r++;
            if (*r == ')' || *r == ',') {
                fprintf(stderr, "FAIL: single-lane workgroup found in %s\n", label);
                abort();
            }
        }
        p += 16;
    }
    /* Check zero CAS spin-loops */
    assert(strstr(src, "atomicCompareExchangeWeak") == NULL);
    assert(strstr(src, "atomic_compare_exchange") == NULL);
    assert(strstr(src, "atomicCAS") == NULL);
    assert(strstr(src, "atomicCompSwap") == NULL);
}

static void run_sw_fail_closed_tests(EshkolSymArena* arena) {
    /* 1. Closure rejection */
    {
        EshkolSymNode* bad = NULL;
        const char* vars[3] = { "T_k", "A_rxn", "Ea_R" };
        EshkolWgslStatus st = eshkol_sw_parse_esk_define(
            arena, "(define (sw-arrhenius-rate T_k A_rxn Ea_R) (lambda (z) (* A_rxn z)))",
            "sw-arrhenius-rate", vars, 3, &bad
        );
        assert(st == EWGSL_ERR_FORBIDDEN_GPU_OP);
    }
    /* 2. Direct recursion rejection */
    {
        EshkolSymNode* bad = NULL;
        const char* vars[2] = { "J", "K_na" };
        EshkolWgslStatus st = eshkol_sw_parse_esk_define(
            arena, "(define (sw-sodium-iso-pressure J K_na) (sw-sodium-iso-pressure J K_na))",
            "sw-sodium-iso-pressure", vars, 2, &bad
        );
        assert(st == EWGSL_ERR_FORBIDDEN_GPU_OP);
    }
    /* 3. IO primitive rejection */
    {
        EshkolSymNode* bad = NULL;
        const char* vars[2] = { "J", "K_w" };
        EshkolWgslStatus st = eshkol_sw_parse_esk_define(
            arena, "(define (sw-water-tait-pressure J K_w) (display J))",
            "sw-water-tait-pressure", vars, 2, &bad
        );
        assert(st == EWGSL_ERR_FORBIDDEN_GPU_OP);
    }
    /* 4. Swapped parameter signature order rejection */
    {
        EshkolSymNode* bad = NULL;
        const char* vars[3] = { "rho_g", "R_spec", "T_k" };
        EshkolWgslStatus st = eshkol_sw_parse_esk_define(
            arena, "(define (sw-gas-ideal-pressure R_spec rho_g T_k) (* rho_g R_spec T_k))",
            "sw-gas-ideal-pressure", vars, 3, &bad
        );
        assert(st == EWGSL_ERR_INVALID_ARG);
    }
    /* 5. Extra formal parameter rejection */
    {
        EshkolSymNode* bad = NULL;
        const char* vars[2] = { "J", "K_na" };
        EshkolWgslStatus st = eshkol_sw_parse_esk_define(
            arena, "(define (sw-sodium-iso-pressure J K_na extra) (* K_na (- J 1.0) J))",
            "sw-sodium-iso-pressure", vars, 2, &bad
        );
        assert(st == EWGSL_ERR_INVALID_ARG);
    }
    /* 6. Trailing form after body rejection */
    {
        EshkolSymNode* bad = NULL;
        const char* vars[2] = { "J", "K_na" };
        EshkolWgslStatus st = eshkol_sw_parse_esk_define(
            arena, "(define (sw-sodium-iso-pressure J K_na) (* K_na (- J 1.0)) (+ J 1.0))",
            "sw-sodium-iso-pressure", vars, 2, &bad
        );
        assert(st != EWGSL_OK);
    }
    /* 7. Parallel `let` cannot reference sibling binding, while `let*` succeeds */
    {
        EshkolSymNode* bad = NULL;
        EshkolSymNode* ok = NULL;
        const char* vars[2] = { "J", "K_na" };
        EshkolWgslStatus s1 = eshkol_sw_parse_esk_define(
            arena, "(define (f J K_na) (let ((a (- J 1.0)) (b (* a K_na))) b))",
            "f", vars, 2, &bad
        );
        assert(s1 != EWGSL_OK);
        EshkolWgslStatus s2 = eshkol_sw_parse_esk_define(
            arena, "(define (f J K_na) (let* ((a (- J 1.0)) (b (* a K_na))) (* b J)))",
            "f", vars, 2, &ok
        );
        assert(s2 == EWGSL_OK && ok != NULL);
    }
    /* 8. Forbidden op in optional `sw-h2-flare-rate` fails closed */
    {
        EshkolSwKernelSpec bad_sp;
        const char* bad_esk =
            "(define (sw-arrhenius-rate T_k A_rxn Ea_R) (* A_rxn (exp (- (/ Ea_R (max T_k 200.0))))))\n"
            "(define (sw-water-tait-pressure J K_w) (* (/ K_w 7.0) (- (expt (/ 1.0 (clamp J 0.5 2.0)) 7.0) 1.0)))\n"
            "(define (sw-sodium-iso-pressure J K_na) (* K_na (* (- J 1.0) J)))\n"
            "(define (sw-gas-ideal-pressure rho_g R_spec T_k) (* rho_g (* R_spec T_k)))\n"
            "(define (sw-thermal-diffusivity k_th rho cp) (/ k_th (max (* rho cp) 1.0)))\n"
            "(define (sw-h2-flare-rate T_k T_ign A_flare) (cons T_k T_ign))\n";
        EshkolWgslStatus st = eshkol_sw_spec_from_esk(arena, bad_esk, ESW_PREC_F32, &bad_sp);
        assert(st == EWGSL_ERR_FORBIDDEN_GPU_OP);
    }
    /* 9. Default spec (esk_source == NULL) succeeds with valid symbolic AD */
    {
        EshkolSwKernelSpec def_sp;
        assert(eshkol_sw_spec_from_esk(arena, NULL, ESW_PREC_SF64, &def_sp) == EWGSL_OK);
        assert(def_sp.sodium_iso_dp_dj_expr != NULL);
        assert(def_sp.gas_ideal_dp_drho_expr != NULL);
    }
    /* 10. [HIGH-4] 22-binding `let*` exponential AST blowup bomb (`dag_bomb_22`) fails closed in < 5 ms */
    {
        EshkolSymArena bomb_arena;
        eshkol_sym_arena_init(&bomb_arena);
        char bomb[2048];
        size_t pos = (size_t)snprintf(bomb, sizeof(bomb),
            "(define (sw-sodium-iso-pressure J K_na) (let* ((v0 (+ J K_na))");
        for (int i = 1; i <= 21; ++i) {
            pos += (size_t)snprintf(bomb + pos, sizeof(bomb) - pos,
                " (v%d (+ v%d v%d))", i, i - 1, i - 1);
        }
        snprintf(bomb + pos, sizeof(bomb) - pos, ") v21))");
        const char* vars[2] = { "J", "K_na" };
        EshkolSymNode* bad = NULL;
        clock_t t0 = clock();
        EshkolWgslStatus st = eshkol_sw_parse_esk_define(
            &bomb_arena, bomb, "sw-sodium-iso-pressure", vars, 2, &bad
        );
        double elapsed_ms = 1000.0 * (double)(clock() - t0) / (double)CLOCKS_PER_SEC;
        assert(st == EWGSL_ERR_ALLOC);
        assert(bad == NULL);
        assert(elapsed_ms < 5.0);
        printf("PASS: [HIGH-4] dag_bomb_22 rejected fail-closed (st=%d) in %.3f ms (< 5 ms)\n", (int)st, elapsed_ms);
        eshkol_sym_arena_free(&bomb_arena);
    }
    /* 11. [MEDIUM-6] Nested `#| ... |#` block comments hide commented-out defines */
    {
        const char* src_c =
            "#| outer comment #| nested (define (f J K_na) (* 999.0 J)) |#\n"
            "   still commented (define (f J K_na) (* 777.0 J)) |#\n"
            "(define (f J K_na) (* K_na (- J 1.0)))\n";
        const char* vars[2] = { "J", "K_na" };
        EshkolSymNode* ok = NULL;
        assert(eshkol_sw_parse_esk_define(arena, src_c, "f", vars, 2, &ok) == EWGSL_OK);
        assert(ok != NULL && ok->op == ESYM_MUL);
    }
    /* 12. [MEDIUM-6] `#\(` and `#\)` char literals preserve paren balance; `[`/`]`/`|` fail closed */
    {
        const char* src_ch =
            "(define (helper x) #\\( )\n"
            "(define (helper2 x) #\\) )\n"
            "(define (f J K_na) (* K_na J))\n";
        const char* vars[2] = { "J", "K_na" };
        EshkolSymNode* ok = NULL;
        assert(eshkol_sw_parse_esk_define(arena, src_ch, "f", vars, 2, &ok) == EWGSL_OK && ok != NULL);

        EshkolSymNode* bad = NULL;
        assert(eshkol_sw_parse_esk_define(arena, "(define (f J K_na) [* K_na J])", "f", vars, 2, &bad) != EWGSL_OK);
        assert(eshkol_sw_parse_esk_define(arena, "(define (f J K_na) (* |K_na| J))", "f", vars, 2, &bad) != EWGSL_OK);
    }
    /* 13. [MEDIUM-6] Full-file EOF scan rejects trailing garbage, unclosed parens & trailing lambda */
    {
        const char* vars[2] = { "J", "K_na" };
        EshkolSymNode* bad = NULL;
        assert(eshkol_sw_parse_esk_define(arena, "(define (f J K_na) (* K_na J)) (", "f", vars, 2, &bad) != EWGSL_OK);
        assert(eshkol_sw_parse_esk_define(arena, "(define (f J K_na) (* K_na J)) )", "f", vars, 2, &bad) != EWGSL_OK);
        assert(eshkol_sw_parse_esk_define(arena, "(define (f J K_na) (* K_na J)) (define (g x) (lambda (y) y))", "f", vars, 2, &bad) == EWGSL_ERR_FORBIDDEN_GPU_OP);
    }
    /* 14. [MEDIUM-6] Last-`define`-wins semantics matching Eshkol/Scheme */
    {
        const char* vars[2] = { "J", "K_na" };
        EshkolSymNode* ok = NULL;
        const char* dup =
            "(define (f J K_na) (+ J K_na))\n"
            "(define (f J K_na) (* J K_na))\n";
        assert(eshkol_sw_parse_esk_define(arena, dup, "f", vars, 2, &ok) == EWGSL_OK);
        assert(ok != NULL && ok->op == ESYM_MUL);
    }
    /* 15. [MEDIUM-6] `1e50` rejected on `f32` targets, accepted on `f64`/`sf64` */
    {
        const char* big_esk =
            "(define (sw-arrhenius-rate T_k A_rxn Ea_R) (* 1e50 (exp (- (/ Ea_R (max T_k 200.0))))))\n"
            "(define (sw-water-tait-pressure J K_w) (* (/ K_w 7.0) (- (expt (/ 1.0 (clamp J 0.5 2.0)) 7.0) 1.0)))\n"
            "(define (sw-sodium-iso-pressure J K_na) (* K_na (* (- J 1.0) J)))\n"
            "(define (sw-gas-ideal-pressure rho_g R_spec T_k) (* rho_g (* R_spec T_k)))\n"
            "(define (sw-thermal-diffusivity k_th rho cp) (/ k_th (max (* rho cp) 1.0)))\n";
        EshkolSwKernelSpec sp_big;
        assert(eshkol_sw_spec_from_esk(arena, big_esk, ESW_PREC_F32, &sp_big) == EWGSL_OK);
        EshkolWgslBuf b;
        eshkol_wgsl_buf_init(&b);
        assert(eshkol_emit_sw_wgsl(&sp_big, &b) == EWGSL_ERR_NON_FINITE_CONST);
        eshkol_wgsl_buf_free(&b);
        eshkol_wgsl_buf_init(&b);
        assert(eshkol_emit_sw_metal(&sp_big, &b) == EWGSL_ERR_NON_FINITE_CONST);
        eshkol_wgsl_buf_free(&b);
        eshkol_wgsl_buf_init(&b);
        assert(eshkol_emit_sw_cuda(&sp_big, &b) == EWGSL_ERR_NON_FINITE_CONST);
        eshkol_wgsl_buf_free(&b);
        eshkol_wgsl_buf_init(&b);
        assert(eshkol_emit_sw_vulkan_glsl(&sp_big, &b) == EWGSL_ERR_NON_FINITE_CONST);
        eshkol_wgsl_buf_free(&b);
        sp_big.precision = ESW_PREC_SF64;
        eshkol_wgsl_buf_init(&b);
        assert(eshkol_emit_sw_wgsl(&sp_big, &b) == EWGSL_OK);
        eshkol_wgsl_buf_free(&b);
    }
    /* 16. [MEDIUM-6] Oversized (>= 128-byte) token/string truncation fails closed */
    {
        char long_tok[320];
        memset(long_tok, 'a', 150);
        long_tok[150] = '\0';
        char bad_src[512];
        snprintf(bad_src, sizeof(bad_src), "(define (f J K_na) (* %s J))", long_tok);
        const char* vars[2] = { "J", "K_na" };
        EshkolSymNode* bad = NULL;
        assert(eshkol_sw_parse_esk_define(arena, bad_src, "f", vars, 2, &bad) != EWGSL_OK);

        char bad_str[512];
        snprintf(bad_str, sizeof(bad_str), "(define (h x) \"%s\") (define (f J K_na) (* J K_na))", long_tok);
        assert(eshkol_sw_parse_esk_define(arena, bad_str, "f", vars, 2, &bad) != EWGSL_OK);
    }
    /* 17. [MEDIUM-6] Safe negative-base `(expt -2.0 2.0)` emits `sw_pow_safe` / `f64_pow_fn` */
    {
        const char* neg_pow_esk =
            "(define (sw-arrhenius-rate T_k A_rxn Ea_R) (* A_rxn (exp (- (/ Ea_R (max T_k 200.0))))))\n"
            "(define (sw-water-tait-pressure J K_w) (* K_w (expt (- J 2.0) 2.0)))\n"
            "(define (sw-sodium-iso-pressure J K_na) (* K_na (* (- J 1.0) J)))\n"
            "(define (sw-gas-ideal-pressure rho_g R_spec T_k) (* rho_g (* R_spec T_k)))\n"
            "(define (sw-thermal-diffusivity k_th rho cp) (/ k_th (max (* rho cp) 1.0)))\n";
        EshkolSwKernelSpec sp_np;
        assert(eshkol_sw_spec_from_esk(arena, neg_pow_esk, ESW_PREC_F32, &sp_np) == EWGSL_OK);
        EshkolWgslBuf b;
        eshkol_wgsl_buf_init(&b);
        assert(eshkol_emit_sw_wgsl(&sp_np, &b) == EWGSL_OK);
        assert(strstr(b.data, "sw_pow_safe(") != NULL);
        eshkol_wgsl_buf_free(&b);
        sp_np.precision = ESW_PREC_SF64;
        eshkol_wgsl_buf_init(&b);
        assert(eshkol_emit_sw_wgsl(&sp_np, &b) == EWGSL_OK);
        assert(strstr(b.data, "f64_pow_fn(") != NULL);
        eshkol_wgsl_buf_free(&b);
    }
    printf("PASS: all 17 fail-closed sodium-water parser & emitter invariant tests passed\n");
}

int main(int argc, char** argv) {
    if (argc < 3) {
        fprintf(stderr, "Usage: %s <sodium_water_multimat.esk> <out_dir>\n", argv[0]);
        return 2;
    }
    const char* esk_path = argv[1];
    const char* out_dir = argv[2];

    char* src = sw_read_file(esk_path);
    if (!src) {
        fprintf(stderr, "Failed to read %s\n", esk_path);
        return 1;
    }

    EshkolSymArena arena;
    eshkol_sym_arena_init(&arena);
    run_sw_fail_closed_tests(&arena);

    EshkolSwKernelSpec spec_f32;
    EshkolWgslStatus st = eshkol_sw_spec_from_esk(&arena, src, ESW_PREC_F32, &spec_f32);
    if (st != EWGSL_OK) {
        fprintf(stderr, "eshkol_sw_spec_from_esk failed: %d\n", (int)st);
        free(src);
        eshkol_sym_arena_free(&arena);
        return 1;
    }
    EshkolSwKernelSpec spec_sf64 = spec_f32;
    spec_sf64.precision = ESW_PREC_SF64;

    char path[1024];
    EshkolWgslBuf buf;

    /* 1. WebGPU WGSL f32 */
    eshkol_wgsl_buf_init(&buf);
    assert(eshkol_emit_sw_wgsl(&spec_f32, &buf) == EWGSL_OK);
    assert_gpu_shader_hygiene("sodium_water_f32.wgsl", buf.data);
    snprintf(path, sizeof(path), "%s/sodium_water_f32.wgsl", out_dir);
    assert(sw_write_file(path, buf.data, buf.len));
    printf("EMIT %s (%zu bytes)\n", path, buf.len);
    eshkol_wgsl_buf_free(&buf);

    /* 2. WebGPU WGSL sf64 */
    eshkol_wgsl_buf_init(&buf);
    assert(eshkol_emit_sw_wgsl(&spec_sf64, &buf) == EWGSL_OK);
    assert_gpu_shader_hygiene("sodium_water_sf64.wgsl", buf.data);
    assert(strstr(buf.data, "fn sw_arrhenius_rate_f64(") != NULL);
    assert(strstr(buf.data, "fn sw_water_tait_pressure_f64(") != NULL);
    assert(strstr(buf.data, "fn sw_sodium_iso_pressure_f64(") != NULL);
    assert(strstr(buf.data, "fn sw_gas_ideal_pressure_f64(") != NULL);
    assert(strstr(buf.data, "fn sw_thermal_diffusivity_f64(") != NULL);
    assert(strstr(buf.data, "fn sw_h2_flare_rate_f64(") != NULL);
    assert(strstr(buf.data, "fn sw_invert_enthalpy_f64(") != NULL);
    snprintf(path, sizeof(path), "%s/sodium_water_sf64.wgsl", out_dir);
    assert(sw_write_file(path, buf.data, buf.len));
    printf("EMIT %s (%zu bytes)\n", path, buf.len);
    eshkol_wgsl_buf_free(&buf);

    /* 3. Apple Metal 3.0 */
    eshkol_wgsl_buf_init(&buf);
    assert(eshkol_emit_sw_metal(&spec_f32, &buf) == EWGSL_OK);
    assert_gpu_shader_hygiene("sodium_water_metal.metal", buf.data);
    snprintf(path, sizeof(path), "%s/sodium_water_metal.metal", out_dir);
    assert(sw_write_file(path, buf.data, buf.len));
    printf("EMIT %s (%zu bytes)\n", path, buf.len);
    eshkol_wgsl_buf_free(&buf);

    /* 4. NVIDIA CUDA f32 & f64 */
    eshkol_wgsl_buf_init(&buf);
    assert(eshkol_emit_sw_cuda(&spec_f32, &buf) == EWGSL_OK);
    assert_gpu_shader_hygiene("sodium_water_cuda_f32.cu", buf.data);
    snprintf(path, sizeof(path), "%s/sodium_water_cuda_f32.cu", out_dir);
    assert(sw_write_file(path, buf.data, buf.len));
    printf("EMIT %s (%zu bytes)\n", path, buf.len);
    eshkol_wgsl_buf_free(&buf);

    eshkol_wgsl_buf_init(&buf);
    assert(eshkol_emit_sw_cuda(&spec_sf64, &buf) == EWGSL_OK);
    assert_gpu_shader_hygiene("sodium_water_cuda_f64.cu", buf.data);
    snprintf(path, sizeof(path), "%s/sodium_water_cuda_f64.cu", out_dir);
    assert(sw_write_file(path, buf.data, buf.len));
    printf("EMIT %s (%zu bytes)\n", path, buf.len);
    eshkol_wgsl_buf_free(&buf);

    /* 5. Vulkan 1.3 GLSL 450 f32 & f64 */
    eshkol_wgsl_buf_init(&buf);
    assert(eshkol_emit_sw_vulkan_glsl(&spec_f32, &buf) == EWGSL_OK);
    assert_gpu_shader_hygiene("sodium_water_vulkan_f32.glsl", buf.data);
    snprintf(path, sizeof(path), "%s/sodium_water_vulkan_f32.glsl", out_dir);
    assert(sw_write_file(path, buf.data, buf.len));
    printf("EMIT %s (%zu bytes)\n", path, buf.len);
    eshkol_wgsl_buf_free(&buf);

    eshkol_wgsl_buf_init(&buf);
    assert(eshkol_emit_sw_vulkan_glsl(&spec_sf64, &buf) == EWGSL_OK);
    assert_gpu_shader_hygiene("sodium_water_vulkan_f64.glsl", buf.data);
    snprintf(path, sizeof(path), "%s/sodium_water_vulkan_f64.glsl", out_dir);
    assert(sw_write_file(path, buf.data, buf.len));
    printf("EMIT %s (%zu bytes)\n", path, buf.len);
    eshkol_wgsl_buf_free(&buf);

    /* 6. Portable C99 reference solver header */
    eshkol_wgsl_buf_init(&buf);
    assert(eshkol_emit_sw_c99(&spec_f32, &buf) == EWGSL_OK);
    snprintf(path, sizeof(path), "%s/sodium_water_emitted_c99.h", out_dir);
    assert(sw_write_file(path, buf.data, buf.len));
    printf("EMIT %s (%zu bytes)\n", path, buf.len);
    eshkol_wgsl_buf_free(&buf);

    free(src);
    eshkol_sym_arena_free(&arena);
    printf("PASS: ulg_sodium_water_compile emitted all 5 backends cleanly from %s (ABI=0x%08x)\n",
           esk_path, ulg_sw_emitter_abi_version());
    return 0;
}

#endif /* __EMSCRIPTEN__ */

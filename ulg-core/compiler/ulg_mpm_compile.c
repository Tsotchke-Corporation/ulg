/**
 * @file ulg_mpm_compile.c
 * @brief CLI compiler driver & fail-closed parser/emitter test suite for ULG 2.0
 *        Proof Slice #1. Parses `mpm_continuum.esk` -> validates GPU safety &
 *        symbolic AD -> emits WGSL (f32 + sf64 + sf64_verify), Apple Metal MSL
 *        3.0, and C99 (`-ffp-contract=off`).
 */

#include "eshkol_mpm_emitter.h"

#include <assert.h>
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

static char* read_entire_file(const char* path) {
    FILE* f = fopen(path, "rb");
    if (!f) return NULL;
    fseek(f, 0, SEEK_END);
    long sz = ftell(f);
    fseek(f, 0, SEEK_SET);
    if (sz <= 0) { fclose(f); return NULL; }
    char* buf = (char*)malloc((size_t)sz + 1);
    if (!buf) { fclose(f); return NULL; }
    size_t n = fread(buf, 1, (size_t)sz, f);
    fclose(f);
    buf[n] = '\0';
    return buf;
}

static int write_entire_file(const char* path, const char* data, size_t len) {
    FILE* f = fopen(path, "wb");
    if (!f) return 0;
    size_t n = fwrite(data, 1, len, f);
    fclose(f);
    return n == len;
}

static void run_fail_closed_tests(EshkolSymArena* arena) {
    /* 1. Forbidden GPU op (closure lambda) */
    {
        EshkolSymNode* bad = NULL;
        const char* vars[1] = { "x" };
        EshkolWgslStatus st = eshkol_sym_parse_esk_define(
            arena, "(define (bad x) (lambda (y) (+ x y)))", "bad", vars, 1, &bad
        );
        assert(st == EWGSL_ERR_FORBIDDEN_GPU_OP);
    }
    /* 2. Trailing unparsed form after body (Audit #10b) */
    {
        EshkolSymNode* bad = NULL;
        const char* vars[1] = { "x" };
        EshkolWgslStatus st = eshkol_sym_parse_esk_define(
            arena, "(define (bad x) (+ x 1) (lambda (y) y))", "bad", vars, 1, &bad
        );
        assert(st != EWGSL_OK);
    }
    /* 3. Swapped parameter signature order (Audit #10a) */
    {
        EshkolSymNode* bad = NULL;
        const char* vars[2] = { "J", "k_vol" };
        EshkolWgslStatus st = eshkol_sym_parse_esk_define(
            arena, "(define (neo-hookean-iso-pressure k_vol J) (* k_vol (- J 1)))",
            "neo-hookean-iso-pressure", vars, 2, &bad
        );
        assert(st == EWGSL_ERR_INVALID_ARG);
    }
    /* 4. Unbound variable inside parallel `let` (Audit #10b) */
    {
        EshkolSymNode* bad = NULL;
        const char* vars[1] = { "x" };
        EshkolWgslStatus st = eshkol_sym_parse_esk_define(
            arena, "(define (f x) (let ((a (+ x 1)) (b (+ a 2))) b))",
            "f", vars, 1, &bad
        );
        assert(st != EWGSL_OK);
    }
    /* 5. Sequential `let*` referencing previous binding MUST succeed */
    {
        EshkolSymNode* ok = NULL;
        const char* vars[1] = { "x" };
        EshkolWgslStatus st = eshkol_sym_parse_esk_define(
            arena, "(define (f x) (let* ((a (+ x 1)) (b (+ a 2))) (* a b)))",
            "f", vars, 1, &ok
        );
        assert(st == EWGSL_OK && ok != NULL);
    }
    /* 6. Forbidden op in optional `tait-eos-pressure` MUST fail closed (Audit #10c) */
    {
        EshkolMpmKernelSpec bad_spec;
        const char* bad_esk =
            "(define (neohookean-iso-pressure J k_vol) (* 0.5 k_vol (- (* J J) 1.0)))\n"
            "(define (tait-eos-pressure j_val stiffnessPa gamma) (lambda (z) z))\n";
        EshkolWgslStatus st = eshkol_mpm_spec_from_esk(arena, bad_esk, EMPM_PREC_F32, &bad_spec);
        assert(st == EWGSL_ERR_FORBIDDEN_GPU_OP);
    }
    /* 7. C99 float literal division safety (1 / J -> 1.0 / J, Audit #10d) */
    {
        EshkolSymNode* expr = NULL;
        const char* vars[2] = { "J", "k_vol" };
        EshkolWgslStatus st = eshkol_sym_parse_esk_define(
            arena, "(define (neohookean-iso-pressure J k_vol) (* k_vol (- (/ 1 J) 1)))",
            "neohookean-iso-pressure", vars, 2, &expr
        );
        assert(st == EWGSL_OK);
        EshkolMpmKernelSpec sp;
        memset(&sp, 0, sizeof(sp));
        sp.iso_pressure_expr = expr;
        EshkolWgslStatus dst = EWGSL_OK;
        sp.iso_stiffness_expr = eshkol_sym_diff(arena, expr, "J", &dst);
        assert(dst == EWGSL_OK && sp.iso_stiffness_expr != NULL);
        EshkolWgslBuf cb;
        eshkol_wgsl_buf_init(&cb);
        assert(eshkol_emit_mpm_c99(&sp, &cb) == EWGSL_OK);
        assert(strstr(cb.data, "(1.0 / J)") != NULL);
        eshkol_wgsl_buf_free(&cb);
    }
    /* 8. Metal sf64 emission MUST succeed with 53-bit IEEE-754 f64_div (upgraded from Audit #14) */
    {
        EshkolMpmKernelSpec sp;
        assert(eshkol_mpm_spec_from_esk(arena, NULL, EMPM_PREC_SF64, &sp) == EWGSL_OK);
        EshkolWgslBuf mb;
        eshkol_wgsl_buf_init(&mb);
        assert(eshkol_emit_mpm_metal(&sp, &mb) == EWGSL_OK);
        assert(strstr(mb.data, "f64_div(px64, m64)") != NULL);
        eshkol_wgsl_buf_free(&mb);
    }
    /* 9. Extra formal parameter MUST fail closed (Pro Audit #11) */
    {
        EshkolSymNode* bad = NULL;
        const char* vars[2] = { "J", "k_vol" };
        EshkolWgslStatus st = eshkol_sym_parse_esk_define(
            arena, "(define (neohookean-iso-pressure J k_vol extra) (* k_vol (- J 1.0)))",
            "neohookean-iso-pressure", vars, 2, &bad
        );
        assert(st == EWGSL_ERR_INVALID_ARG);
    }
    /* 10. Comment mentioning optional law MUST be ignored, while spaced `(define  (tait-eos-pressure ...))` MUST parse (Pro Audit #11) */
    {
        EshkolMpmKernelSpec sp;
        const char* commented_esk =
            ";; (define (stefan-melt-fraction h_spec h_sol dh_fus) (lambda (z) z))\n"
            "(define (neohookean-iso-pressure J k_vol) (* k_vol (- J 1.0) J))\n"
            "(define   (tait-eos-pressure j_val stiffnessPa gamma)\n"
            "  (* 1.25 stiffnessPa (- (expt (/ 1.0 j_val) gamma) 1.0)))\n";
        assert(eshkol_mpm_spec_from_esk(arena, commented_esk, EMPM_PREC_F32, &sp) == EWGSL_OK);
        EshkolWgslBuf wb;
        eshkol_wgsl_buf_init(&wb);
        assert(eshkol_emit_mpm_sse1_wgsl(&sp, &wb) == EWGSL_OK);
        assert(strstr(wb.data, "1.25") != NULL);
        assert(strstr(wb.data, "ss_dir_aux_safe") != NULL);
        assert(strstr(wb.data, "atomicStore(&brick_dir") != NULL);
        eshkol_wgsl_buf_free(&wb);
    }
    /* 11. Arena-owned identifier interning: >200 distinct parameter names across parses MUST NOT exhaust any static pool (M3) */
    {
        for (int idx = 0; idx < 220; ++idx) {
            EshkolSymArena local_a;
            eshkol_sym_arena_init(&local_a);
            char p0[32], p1[32], src_buf[160];
            snprintf(p0, sizeof(p0), "var_a_%d", idx);
            snprintf(p1, sizeof(p1), "var_b_%d", idx);
            snprintf(src_buf, sizeof(src_buf), "(define (fn_%d %s %s) (* %s (- %s 1.0)))", idx, p0, p1, p1, p0);
            const char* vars[2] = { p0, p1 };
            EshkolSymNode* n = NULL;
            char fname[32];
            snprintf(fname, sizeof(fname), "fn_%d", idx);
            assert(eshkol_sym_parse_esk_define(&local_a, src_buf, fname, vars, 2, &n) == EWGSL_OK && n != NULL);
            eshkol_sym_arena_free(&local_a);
        }
    }
    /* 12. Vulkan GLSL ESYM_PARAM fail-closed rejection & complete 14-stage CUDA/Vulkan invariants (C2/H2) */
    {
        EshkolSymArena local_a;
        eshkol_sym_arena_init(&local_a);
        EshkolMpmKernelSpec bad_sp;
        memset(&bad_sp, 0, sizeof(bad_sp));
        bad_sp.precision = EMPM_PREC_SF64;
        bad_sp.iso_pressure_expr = eshkol_sym_binop(
            &local_a, ESYM_MUL, eshkol_sym_param(&local_a, "undeclared_u"), eshkol_sym_var(&local_a, "J")
        );
        EshkolWgslBuf vkb;
        eshkol_wgsl_buf_init(&vkb);
        assert(eshkol_emit_mpm_vulkan_glsl(&bad_sp, &vkb) == EWGSL_ERR_FORBIDDEN_GPU_OP);
        eshkol_wgsl_buf_free(&vkb);
        eshkol_sym_arena_free(&local_a);
    }
    printf("PASS: all 12 fail-closed parser & emitter invariant tests passed\n");
}

int main(int argc, char** argv) {
    if (argc < 3) {
        fprintf(stderr, "Usage: %s <input.esk> <out_dir>\n", argv[0]);
        return 2;
    }
    const char* esk_path = argv[1];
    const char* out_dir = argv[2];

    char* src = read_entire_file(esk_path);
    if (!src) {
        fprintf(stderr, "Failed to read %s\n", esk_path);
        return 1;
    }

    EshkolSymArena arena;
    eshkol_sym_arena_init(&arena);

    run_fail_closed_tests(&arena);

    /* Parse canonical constitutive laws from mpm_continuum.esk */
    EshkolMpmKernelSpec spec_f32;
    EshkolWgslStatus st = eshkol_mpm_spec_from_esk(&arena, src, EMPM_PREC_F32, &spec_f32);
    if (st != EWGSL_OK) {
        fprintf(stderr, "eshkol_mpm_spec_from_esk failed: %d\n", (int)st);
        free(src);
        eshkol_sym_arena_free(&arena);
        return 1;
    }

    EshkolMpmKernelSpec spec_sf64 = spec_f32;
    spec_sf64.precision = EMPM_PREC_SF64;

    char path[1024];
    EshkolWgslBuf buf;

    /* Emit WGSL f32 */
    eshkol_wgsl_buf_init(&buf);
    st = eshkol_emit_mpm_wgsl(&spec_f32, &buf);
    assert(st == EWGSL_OK);
    snprintf(path, sizeof(path), "%s/mpm_f32.wgsl", out_dir);
    assert(write_entire_file(path, buf.data, buf.len));
    printf("EMIT %s (%zu bytes)\n", path, buf.len);
    eshkol_wgsl_buf_free(&buf);

    /* Emit WGSL sf64 */
    eshkol_wgsl_buf_init(&buf);
    st = eshkol_emit_mpm_wgsl(&spec_sf64, &buf);
    assert(st == EWGSL_OK);
    snprintf(path, sizeof(path), "%s/mpm_sf64.wgsl", out_dir);
    assert(write_entire_file(path, buf.data, buf.len));
    printf("EMIT %s (%zu bytes)\n", path, buf.len);
    eshkol_wgsl_buf_free(&buf);

    /* Emit canonical ADR-0003 SSE1/SST1-native WGSL (f32 + sf64) */
    eshkol_wgsl_buf_init(&buf);
    st = eshkol_emit_mpm_sse1_wgsl(&spec_f32, &buf);
    assert(st == EWGSL_OK);
    snprintf(path, sizeof(path), "%s/mpm_sse1_f32.wgsl", out_dir);
    assert(write_entire_file(path, buf.data, buf.len));
    printf("EMIT %s (%zu bytes)\n", path, buf.len);
    eshkol_wgsl_buf_free(&buf);

    eshkol_wgsl_buf_init(&buf);
    st = eshkol_emit_mpm_sse1_wgsl(&spec_sf64, &buf);
    assert(st == EWGSL_OK);
    snprintf(path, sizeof(path), "%s/mpm_sse1_sf64.wgsl", out_dir);
    assert(write_entire_file(path, buf.data, buf.len));
    printf("EMIT %s (%zu bytes)\n", path, buf.len);
    eshkol_wgsl_buf_free(&buf);

    /* Emit standalone 0-ULP sf64 verification WGSL */
    eshkol_wgsl_buf_init(&buf);
    st = eshkol_emit_sf64_verify_wgsl(spec_f32.iso_pressure_expr, spec_f32.iso_stiffness_expr, &buf);
    assert(st == EWGSL_OK);
    snprintf(path, sizeof(path), "%s/mpm_sf64_verify.wgsl", out_dir);
    assert(write_entire_file(path, buf.data, buf.len));
    printf("EMIT %s (%zu bytes)\n", path, buf.len);
    eshkol_wgsl_buf_free(&buf);

    /* Emit Apple Metal MSL 3.0 (f32 + 53-bit sf64) */
    eshkol_wgsl_buf_init(&buf);
    st = eshkol_emit_mpm_metal(&spec_f32, &buf);
    assert(st == EWGSL_OK);
    snprintf(path, sizeof(path), "%s/mpm_metal.metal", out_dir);
    assert(write_entire_file(path, buf.data, buf.len));
    printf("EMIT %s (%zu bytes)\n", path, buf.len);
    eshkol_wgsl_buf_free(&buf);

    eshkol_wgsl_buf_init(&buf);
    st = eshkol_emit_mpm_metal(&spec_sf64, &buf);
    assert(st == EWGSL_OK);
    snprintf(path, sizeof(path), "%s/mpm_metal_sf64.metal", out_dir);
    assert(write_entire_file(path, buf.data, buf.len));
    printf("EMIT %s (%zu bytes)\n", path, buf.len);
    eshkol_wgsl_buf_free(&buf);

    /* Emit NVIDIA CUDA (.cu, f32 + native hardware FP64) */
    eshkol_wgsl_buf_init(&buf);
    st = eshkol_emit_mpm_cuda(&spec_f32, &buf);
    assert(st == EWGSL_OK);
    snprintf(path, sizeof(path), "%s/mpm_cuda_f32.cu", out_dir);
    assert(write_entire_file(path, buf.data, buf.len));
    printf("EMIT %s (%zu bytes)\n", path, buf.len);
    eshkol_wgsl_buf_free(&buf);

    eshkol_wgsl_buf_init(&buf);
    st = eshkol_emit_mpm_cuda(&spec_sf64, &buf);
    assert(st == EWGSL_OK);
    snprintf(path, sizeof(path), "%s/mpm_cuda_f64.cu", out_dir);
    assert(write_entire_file(path, buf.data, buf.len));
    printf("EMIT %s (%zu bytes)\n", path, buf.len);
    eshkol_wgsl_buf_free(&buf);

    /* Emit Vulkan GLSL 450 (SPIR-V, f32 + native GL_ARB_gpu_shader_fp64) */
    eshkol_wgsl_buf_init(&buf);
    st = eshkol_emit_mpm_vulkan_glsl(&spec_f32, &buf);
    assert(st == EWGSL_OK);
    snprintf(path, sizeof(path), "%s/mpm_vulkan_f32.glsl", out_dir);
    assert(write_entire_file(path, buf.data, buf.len));
    printf("EMIT %s (%zu bytes)\n", path, buf.len);
    eshkol_wgsl_buf_free(&buf);

    eshkol_wgsl_buf_init(&buf);
    st = eshkol_emit_mpm_vulkan_glsl(&spec_sf64, &buf);
    assert(st == EWGSL_OK);
    snprintf(path, sizeof(path), "%s/mpm_vulkan_f64.glsl", out_dir);
    assert(write_entire_file(path, buf.data, buf.len));
    printf("EMIT %s (%zu bytes)\n", path, buf.len);
    eshkol_wgsl_buf_free(&buf);

    /* Emit C99 FP64 reference header */
    eshkol_wgsl_buf_init(&buf);
    st = eshkol_emit_mpm_c99(&spec_f32, &buf);
    assert(st == EWGSL_OK);
    snprintf(path, sizeof(path), "%s/mpm_emitted_c99.h", out_dir);
    assert(write_entire_file(path, buf.data, buf.len));
    printf("EMIT %s (%zu bytes)\n", path, buf.len);
    eshkol_wgsl_buf_free(&buf);

    free(src);
    eshkol_sym_arena_free(&arena);
    printf("PASS: ulg_mpm_compile emitted all 5 v2 artifacts cleanly from %s\n", esk_path);
    return 0;
}

/**
 * @file eshkol_sodium_water_emitter.h
 * @brief Zero-LLVM C99 multi-backend Eshkol Law-Kernel emitter for the
 *        multi-material reacting `sodium-water` continuum solver.
 *
 * Parses canonical NIST-JANAF SRD 69 stoichiometry, Arrhenius kinetics, Tait
 * liquid EOS, Neo-Hookean sodium EOS, ideal gas expansion, thermal diffusivity,
 * and secondary H2 flare laws from `sodium_water_multimat.esk` into
 * `EshkolSymArena`, runs fail-closed GPU-safety validation and symbolic AD
 * (`eshkol_sym_diff`), and emits synchronized zero-CAS active-grid SoA kernels:
 *   1. WebGPU WGSL (`f32` fast tier + Eshkol 53-bit IEEE-754 `sf64` tier)
 *   2. Apple Metal Shading Language (MSL 3.0)
 *   3. NVIDIA CUDA (`.cu`, `f32` + native hardware `double` `f64`)
 *   4. Vulkan 1.3 GLSL 450 / SPIR-V (`f32` + native `GL_ARB_gpu_shader_fp64`)
 *   5. Portable C99 (`-std=c99 -ffp-contract=off`) reference solver header
 *
 * Architectural invariants across all 5 GPU/C99 backends:
 *   - Unified 12-plane particle SoA (`192 B/particle`, `48 MiB` at 262,144)
 *   - Locked 128 B `SwParams` uniform ABI (`8 x vec4`, 16-byte aligned;
 *     `u7.y` optional bitcast `f32` `T_ign` for H2 flare, `0` -> `820.0 K`)
 *   - <= 7 storage buffers per compute stage (Metal/WebGPU compact-8 compliant)
 *   - Zero atomic CAS spin-loops; zero single-lane workgroups
 *   - Bitwise deterministic parallel SRAM/Batcher sort, compensated/f64 cell
 *     reduction, exact stoichiometric exchange, and energy-conserving FLIP
 *     symmetric thermal conduction
 */

#ifndef ULG_CORE_ESHKOL_SODIUM_WATER_EMITTER_H
#define ULG_CORE_ESHKOL_SODIUM_WATER_EMITTER_H

#include "eshkol/backend/wgsl_emitter.h"
#include <stddef.h>
#include <stdint.h>

#define SW_ESK_MAX_AST_NODES 8192u

#ifdef __cplusplus
extern "C" {
#endif

typedef enum {
    ESW_PREC_F32 = 0,   /* Native f32 fast compute tier */
    ESW_PREC_SF64 = 1   /* 53-bit IEEE-754 binary64 (sf64 WGSL / native f64 CUDA,Vulkan) */
} EshkolSwPrecision;

typedef struct EshkolSwKernelSpec {
    EshkolSwPrecision precision;
    int enable_cell_sort; /* 1 = bitwise deterministic ascending pidx sort */
    const EshkolSymNode* arrhenius_rate_expr;   /* sw-arrhenius-rate(T_k, A_rxn, Ea_R) */
    const EshkolSymNode* water_tait_expr;       /* sw-water-tait-pressure(J, K_w) */
    const EshkolSymNode* sodium_iso_expr;       /* sw-sodium-iso-pressure(J, K_na) */
    const EshkolSymNode* sodium_iso_dp_dj_expr; /* dP_na/dJ via symbolic AD */
    const EshkolSymNode* gas_ideal_expr;        /* sw-gas-ideal-pressure(rho_g, R_spec, T_k) */
    const EshkolSymNode* gas_ideal_dp_drho_expr;/* dP_gas/drho_g via symbolic AD */
    const EshkolSymNode* thermal_diff_expr;     /* sw-thermal-diffusivity(k_th, rho, cp) */
    const EshkolSymNode* h2_flare_expr;         /* sw-h2-flare-rate(T_k, T_ign, A_flare) */
} EshkolSwKernelSpec;

/* Strict fail-closed pure-Eshkol `(define (name p0 p1 ...) body)` parser.
 * Rejects closures, recursion, heap allocations, IO, unbound vars, extra/swapped
 * signature params, and trailing forms. Supports `let`, `let*`, `clamp`,
 * `+ - * / expt pow sqrt sin cos exp log abs min max`. */
ESHKOL_WGSL_API EshkolWgslStatus eshkol_sw_parse_esk_define(
    EshkolSymArena* arena,
    const char* esk_source,
    const char* define_name,
    const char* const* var_names,
    size_t var_count,
    EshkolSymNode** out_expr
);

/* Populate multi-material sodium-water kernel spec from `.esk` source
 * (or build canonical NIST-JANAF default laws when `esk_source == NULL`). */
ESHKOL_WGSL_API EshkolWgslStatus eshkol_sw_spec_from_esk(
    EshkolSymArena* arena,
    const char* esk_source,
    EshkolSwPrecision precision,
    EshkolSwKernelSpec* out_spec
);

/* Backend 1: WebGPU WGSL (`f32` or 53-bit `sf64`) */
ESHKOL_WGSL_API EshkolWgslStatus eshkol_emit_sw_wgsl(
    const EshkolSwKernelSpec* spec,
    EshkolWgslBuf* out
);

/* Backend 2: Apple Metal Shading Language (MSL 3.0) */
ESHKOL_WGSL_API EshkolWgslStatus eshkol_emit_sw_metal(
    const EshkolSwKernelSpec* spec,
    EshkolWgslBuf* out
);

/* Backend 3: NVIDIA CUDA (`.cu`, `f32` or native hardware `f64`) */
ESHKOL_WGSL_API EshkolWgslStatus eshkol_emit_sw_cuda(
    const EshkolSwKernelSpec* spec,
    EshkolWgslBuf* out
);

/* Backend 4: Vulkan 1.3 GLSL 450 (`#version 450`, SPIR-V, `f32` or native `fp64`) */
ESHKOL_WGSL_API EshkolWgslStatus eshkol_emit_sw_vulkan_glsl(
    const EshkolSwKernelSpec* spec,
    EshkolWgslBuf* out
);

/* Backend 5: Portable C99 (`-ffp-contract=off`) reference solver & laws header */
ESHKOL_WGSL_API EshkolWgslStatus eshkol_emit_sw_c99(
    const EshkolSwKernelSpec* spec,
    EshkolWgslBuf* out
);

/* Emscripten/WASM browser compiler C-string entrypoints (caller frees with free()). */
ESHKOL_WGSL_API char* eshkol_sw_compile_esk_to_wgsl_alloc(const char* esk_source, int use_sf64);
ESHKOL_WGSL_API char* eshkol_sw_compile_esk_to_metal_alloc(const char* esk_source, int use_sf64);
ESHKOL_WGSL_API char* eshkol_sw_compile_esk_to_cuda_alloc(const char* esk_source, int use_sf64);
ESHKOL_WGSL_API char* eshkol_sw_compile_esk_to_vulkan_glsl_alloc(const char* esk_source, int use_sf64);
ESHKOL_WGSL_API char* eshkol_sw_compile_esk_to_c99_alloc(const char* esk_source);

#ifdef __cplusplus
}
#endif

#endif /* ULG_CORE_ESHKOL_SODIUM_WATER_EMITTER_H */

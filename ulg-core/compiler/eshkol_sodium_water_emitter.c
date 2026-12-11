/**
 * @file eshkol_sodium_water_emitter.c
 * @brief Zero-LLVM C99 5-backend Eshkol Law-Kernel emitter for the
 *        multi-material reacting `sodium-water` continuum solver.
 *
 * Emits synchronized zero-CAS active-grid SoA compute pipelines across:
 *   1. WebGPU WGSL (`f32` fast + 53-bit IEEE-754 `sf64` exact accumulation)
 *   2. Apple Metal Shading Language (MSL 3.0)
 *   3. NVIDIA CUDA (`.cu`, `f32` + native hardware `double` `f64`)
 *   4. Vulkan 1.3 GLSL 450 / SPIR-V (`f32` + native `GL_ARB_gpu_shader_fp64`)
 *   5. Portable C99 (`-ffp-contract=off`) reference solver header
 *
 * All compute stages satisfy:
 *   - <= 7 storage buffers per stage (compact-8 compliant)
 *   - Zero atomic CAS spin-loops
 *   - Zero single-lane workgroups (all wg sizes in {32, 64, 128, 256, 4x4x4})
 *   - Exact NIST-JANAF SRD 69 stoichiometry (2 Na + 2 H2O -> 2 NaOH + H2)
 *   - Strict contact-only first-principles Arrhenius reaction & exact
 *     per-particle mass-conserving stoichiometric exchange
 */

#include "eshkol_sodium_water_emitter.h"

#include <ctype.h>
#include <float.h>
#include <math.h>
#include <stdarg.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

/* ============================================================================
 * Overflow-Safe Growable Output Buffer
 * ========================================================================== */

static int swbuf_reserve(EshkolWgslBuf* buf, size_t extra) {
    if (!buf || buf->oom) return 0;
    if (extra > SIZE_MAX - buf->len - 1u) {
        buf->oom = 1;
        return 0;
    }
    size_t needed = buf->len + extra + 1u;
    if (needed <= buf->cap) return 1;
    size_t next_cap = buf->cap ? buf->cap : 8192u;
    while (next_cap < needed) {
        if (next_cap > SIZE_MAX / 2u) {
            next_cap = needed;
            break;
        }
        next_cap *= 2u;
    }
    char* next = (char*)realloc(buf->data, next_cap);
    if (!next) {
        buf->oom = 1;
        return 0;
    }
    buf->data = next;
    buf->cap = next_cap;
    return 1;
}

static void swbuf_cat(EshkolWgslBuf* buf, const char* s) {
    if (!s) return;
    size_t n = strlen(s);
    if (!swbuf_reserve(buf, n)) return;
    memcpy(buf->data + buf->len, s, n);
    buf->len += n;
    buf->data[buf->len] = '\0';
}

static void swbuf_fmt(EshkolWgslBuf* buf, const char* fmt, ...) {
    if (!buf || buf->oom || !fmt) return;
    va_list ap;
    va_start(ap, fmt);
    va_list ap_copy;
    va_copy(ap_copy, ap);
    int needed = vsnprintf(NULL, 0, fmt, ap);
    va_end(ap);
    if (needed < 0) {
        va_end(ap_copy);
        buf->oom = 1;
        return;
    }
    if (!swbuf_reserve(buf, (size_t)needed)) {
        va_end(ap_copy);
        return;
    }
    int written = vsnprintf(buf->data + buf->len, (size_t)needed + 1u, fmt, ap_copy);
    va_end(ap_copy);
    if (written < 0) {
        buf->data[buf->len] = '\0';
        buf->oom = 1;
        return;
    }
    size_t adv = (size_t)written < (size_t)needed ? (size_t)written : (size_t)needed;
    buf->len += adv;
    buf->data[buf->len] = '\0';
}

/* ============================================================================
 * Strict Fail-Closed Pure-Eshkol S-Expression Parser -> EshkolSymArena
 * ========================================================================== */

#define SW_ESK_MAX_DEPTH 64
#define SW_ESK_MAX_PARAMS 16
#define SW_ESK_MAX_BINDINGS 64
#define SW_STR_SLAB_BYTES 1024u
#ifndef SW_ESK_MAX_AST_NODES
#define SW_ESK_MAX_AST_NODES 8192u
#endif

typedef struct {
    const char* src;
    size_t pos;
    size_t len;
    int err;
} SwEskLexer;

typedef struct {
    char name[64];
    EshkolSymNode* node;
} SwEskBinding;

typedef struct {
    EshkolSymSlab slab;
    size_t used;
    size_t cap;
    char data[SW_STR_SLAB_BYTES];
} SwArenaStrSlab;

typedef struct {
    EshkolSymArena* arena;
    size_t node_limit;
    const char* define_name;
    char sig_params[SW_ESK_MAX_PARAMS][64];
    size_t sig_param_count;
    const char* const* var_names;
    size_t var_count;
    SwEskBinding env[SW_ESK_MAX_BINDINGS];
    size_t env_count;
    SwArenaStrSlab* str_slab;
    const char* interns[SW_ESK_MAX_PARAMS];
    size_t intern_count;
    int depth;
    EshkolWgslStatus err;
} SwEskParseCtx;

static const char* sw_arena_intern(SwEskParseCtx* ctx, const char* tok) {
    if (!ctx || !ctx->arena || !tok) return NULL;
    for (size_t i = 0; i < ctx->intern_count; ++i) {
        if (strcmp(ctx->interns[i], tok) == 0) return ctx->interns[i];
    }
    size_t need = strlen(tok) + 1u;
    if (need > SW_STR_SLAB_BYTES) return NULL;
    if (!ctx->str_slab || ctx->str_slab->used + need > ctx->str_slab->cap) {
        SwArenaStrSlab* s = (SwArenaStrSlab*)malloc(sizeof(SwArenaStrSlab));
        if (!s) return NULL;
        s->slab.len = ESHKOL_SYM_SLAB_CAP;
        s->used = 0u;
        s->cap = SW_STR_SLAB_BYTES;
        if (ctx->arena->head) {
            s->slab.next = ctx->arena->head->next;
            ctx->arena->head->next = &s->slab;
        } else {
            s->slab.next = NULL;
            ctx->arena->head = &s->slab;
        }
        ctx->str_slab = s;
    }
    char* dst = ctx->str_slab->data + ctx->str_slab->used;
    memcpy(dst, tok, need);
    ctx->str_slab->used += need;
    if (ctx->intern_count < SW_ESK_MAX_PARAMS) {
        ctx->interns[ctx->intern_count++] = dst;
    }
    return dst;
}

static void sw_lex_skip_ws(SwEskLexer* lx) {
    while (lx->pos < lx->len && !lx->err) {
        char c = lx->src[lx->pos];
        if (c == ';') {
            while (lx->pos < lx->len && lx->src[lx->pos] != '\n') lx->pos++;
        } else if (c == '#' && lx->pos + 1u < lx->len && lx->src[lx->pos + 1u] == '|') {
            lx->pos += 2u;
            int bdepth = 1;
            while (lx->pos < lx->len && bdepth > 0) {
                if (lx->src[lx->pos] == '#' && lx->pos + 1u < lx->len && lx->src[lx->pos + 1u] == '|') {
                    bdepth++;
                    if (bdepth > SW_ESK_MAX_DEPTH * 4) { lx->err = 1; return; }
                    lx->pos += 2u;
                } else if (lx->src[lx->pos] == '|' && lx->pos + 1u < lx->len && lx->src[lx->pos + 1u] == '#') {
                    bdepth--;
                    lx->pos += 2u;
                } else {
                    lx->pos++;
                }
            }
            if (bdepth != 0) {
                lx->err = 1;
                return;
            }
        } else if (isspace((unsigned char)c)) {
            lx->pos++;
        } else {
            break;
        }
    }
}

static int sw_lex_peek(SwEskLexer* lx) {
    sw_lex_skip_ws(lx);
    if (lx->err || lx->pos >= lx->len) return 0;
    return (unsigned char)lx->src[lx->pos];
}

/* Returns: 0=EOF/err, 1=atom/paren, 2=string literal, 3=char literal (#\x) */
static int sw_lex_next(SwEskLexer* lx, char* out, size_t out_cap) {
    if (!out || out_cap < 4u) {
        lx->err = 1;
        return 0;
    }
    sw_lex_skip_ws(lx);
    if (lx->err || lx->pos >= lx->len) return 0;
    char c = lx->src[lx->pos];
    /* Fail-closed on bracket/vertical-bar parser differentials */
    if (c == '[' || c == ']' || c == '|') {
        lx->err = 1;
        return 0;
    }
    if (c == '(' || c == ')') {
        out[0] = c;
        out[1] = '\0';
        lx->pos++;
        return 1;
    }
    /* Character literal: #\<char> (e.g. #\( #\) #\space #\newline) */
    if (c == '#' && lx->pos + 1u < lx->len && lx->src[lx->pos + 1u] == '\\') {
        lx->pos += 2u;
        if (lx->pos >= lx->len) {
            lx->err = 1;
            return 0;
        }
        size_t n = 0;
        char first = lx->src[lx->pos++];
        out[n++] = first;
        if (isalpha((unsigned char)first)) {
            while (lx->pos < lx->len && isalnum((unsigned char)lx->src[lx->pos])) {
                if (n + 1u >= out_cap) {
                    lx->err = 1;
                    return 0;
                }
                out[n++] = lx->src[lx->pos++];
            }
        }
        out[n] = '\0';
        return 3;
    }
    if (c == '"') {
        size_t n = 0;
        lx->pos++;
        int closed = 0;
        while (lx->pos < lx->len) {
            char ch = lx->src[lx->pos++];
            if (ch == '\\') {
                if (lx->pos >= lx->len) { lx->err = 1; return 0; }
                ch = lx->src[lx->pos++];
            } else if (ch == '"') {
                closed = 1;
                break;
            }
            if (n + 1u >= out_cap) {
                lx->err = 1;
                return 0;
            }
            out[n++] = ch;
        }
        if (!closed) { lx->err = 1; return 0; }
        out[n] = '\0';
        return 2;
    }
    size_t n = 0;
    while (lx->pos < lx->len) {
        char ch = lx->src[lx->pos];
        if (isspace((unsigned char)ch) || ch == '(' || ch == ')' || ch == ';' || ch == '"') break;
        if (ch == '[' || ch == ']' || ch == '|') {
            lx->err = 1;
            return 0;
        }
        if (ch == '#' && lx->pos + 1u < lx->len && lx->src[lx->pos + 1u] == '|') break;
        if (n + 1u >= out_cap) {
            lx->err = 1;
            return 0;
        }
        out[n++] = ch;
        lx->pos++;
    }
    out[n] = '\0';
    return n > 0 ? 1 : 0;
}

static int sw_is_global_forbidden_form(const char* op) {
    return strcmp(op, "lambda") == 0 || strcmp(op, "closure") == 0 ||
           strcmp(op, "make-vector") == 0 || strcmp(op, "cons") == 0 ||
           strcmp(op, "list") == 0 || strcmp(op, "set!") == 0 ||
           strcmp(op, "eval") == 0 || strcmp(op, "call/cc") == 0 ||
           strcmp(op, "call-with-current-continuation") == 0;
}

static void sw_lex_skip_form(SwEskLexer* lx, int* out_forbidden) {
    char tok[128];
    int kind = sw_lex_next(lx, tok, sizeof(tok));
    if (lx->err || kind != 1 || strcmp(tok, "(") != 0) {
        lx->err = 1;
        return;
    }
    int depth = 1;
    int prev_lparen = 1;
    while (depth > 0 && !lx->err) {
        kind = sw_lex_next(lx, tok, sizeof(tok));
        if (kind == 0) {
            lx->err = 1;
            return;
        }
        if (kind == 1 && strcmp(tok, "(") == 0) {
            depth++;
            if (depth > SW_ESK_MAX_DEPTH * 4) {
                lx->err = 1;
                return;
            }
            prev_lparen = 1;
        } else if (kind == 1 && strcmp(tok, ")") == 0) {
            depth--;
            prev_lparen = 0;
        } else {
            if (prev_lparen && kind == 1 && sw_is_global_forbidden_form(tok)) {
                if (out_forbidden) *out_forbidden = 1;
            }
            prev_lparen = 0;
        }
    }
    if (depth != 0) lx->err = 1;
}

static int sw_parse_number(const char* s, double* out) {
    if (!s || !s[0]) return 0;
    char* end = NULL;
    double v = strtod(s, &end);
    if (end == s || *end != '\0') return 0;
    *out = v;
    return 1;
}

static EshkolSymNode* sw_sym_clone(
    EshkolSymArena* arena,
    const EshkolSymNode* n,
    int depth,
    size_t max_nodes,
    EshkolWgslStatus* out_err
) {
    if (!n) return NULL;
    if (depth > SW_ESK_MAX_DEPTH) {
        if (out_err && *out_err == EWGSL_OK) *out_err = EWGSL_ERR_INVALID_ARG;
        return NULL;
    }
    if (!arena || arena->total_nodes >= max_nodes) {
        if (out_err && *out_err == EWGSL_OK) *out_err = EWGSL_ERR_ALLOC;
        return NULL;
    }
    EshkolSymNode* res = NULL;
    switch (n->op) {
    case ESYM_CONST:
        res = eshkol_sym_const(arena, n->const_val);
        if (!res && out_err && *out_err == EWGSL_OK) *out_err = EWGSL_ERR_ALLOC;
        return res;
    case ESYM_VAR:
        res = eshkol_sym_var(arena, n->name);
        if (!res && out_err && *out_err == EWGSL_OK) *out_err = EWGSL_ERR_ALLOC;
        return res;
    case ESYM_PARAM:
        res = eshkol_sym_param(arena, n->name);
        if (!res && out_err && *out_err == EWGSL_OK) *out_err = EWGSL_ERR_ALLOC;
        return res;
    default: break;
    }
    if (n->right) {
        EshkolSymNode* l = sw_sym_clone(arena, n->left, depth + 1, max_nodes, out_err);
        if (!l) return NULL;
        EshkolSymNode* r = sw_sym_clone(arena, n->right, depth + 1, max_nodes, out_err);
        if (!r) return NULL;
        if (arena->total_nodes >= max_nodes) {
            if (out_err && *out_err == EWGSL_OK) *out_err = EWGSL_ERR_ALLOC;
            return NULL;
        }
        res = eshkol_sym_binop(arena, n->op, l, r);
        if (!res && out_err && *out_err == EWGSL_OK) *out_err = EWGSL_ERR_ALLOC;
        return res;
    }
    EshkolSymNode* l = sw_sym_clone(arena, n->left, depth + 1, max_nodes, out_err);
    if (!l) return NULL;
    if (arena->total_nodes >= max_nodes) {
        if (out_err && *out_err == EWGSL_OK) *out_err = EWGSL_ERR_ALLOC;
        return NULL;
    }
    res = eshkol_sym_unop(arena, n->op, l);
    if (!res && out_err && *out_err == EWGSL_OK) *out_err = EWGSL_ERR_ALLOC;
    return res;
}

static EshkolSymNode* sw_ctx_const(SwEskParseCtx* ctx, double v) {
    if (ctx->arena->total_nodes >= ctx->node_limit) { ctx->err = EWGSL_ERR_ALLOC; return NULL; }
    EshkolSymNode* n = eshkol_sym_const(ctx->arena, v);
    if (!n) ctx->err = EWGSL_ERR_ALLOC;
    return n;
}

static EshkolSymNode* sw_ctx_var(SwEskParseCtx* ctx, const char* name) {
    if (ctx->arena->total_nodes >= ctx->node_limit) { ctx->err = EWGSL_ERR_ALLOC; return NULL; }
    EshkolSymNode* n = eshkol_sym_var(ctx->arena, name);
    if (!n) ctx->err = EWGSL_ERR_ALLOC;
    return n;
}

static EshkolSymNode* sw_ctx_param(SwEskParseCtx* ctx, const char* name) {
    if (ctx->arena->total_nodes >= ctx->node_limit) { ctx->err = EWGSL_ERR_ALLOC; return NULL; }
    EshkolSymNode* n = eshkol_sym_param(ctx->arena, name);
    if (!n) ctx->err = EWGSL_ERR_ALLOC;
    return n;
}

static EshkolSymNode* sw_ctx_unop(SwEskParseCtx* ctx, EshkolSymOp op, EshkolSymNode* a) {
    if (!a) return NULL;
    if (ctx->arena->total_nodes >= ctx->node_limit) { ctx->err = EWGSL_ERR_ALLOC; return NULL; }
    EshkolSymNode* n = eshkol_sym_unop(ctx->arena, op, a);
    if (!n) ctx->err = EWGSL_ERR_ALLOC;
    return n;
}

static EshkolSymNode* sw_ctx_binop(SwEskParseCtx* ctx, EshkolSymOp op, EshkolSymNode* l, EshkolSymNode* r) {
    if (!l || !r) return NULL;
    if (ctx->arena->total_nodes >= ctx->node_limit) { ctx->err = EWGSL_ERR_ALLOC; return NULL; }
    EshkolSymNode* n = eshkol_sym_binop(ctx->arena, op, l, r);
    if (!n) ctx->err = EWGSL_ERR_ALLOC;
    return n;
}

static EshkolSymNode* sw_parse_expr(SwEskParseCtx* ctx, SwEskLexer* lx);

static EshkolSymNode* sw_parse_list(SwEskParseCtx* ctx, SwEskLexer* lx) {
    if (++ctx->depth > SW_ESK_MAX_DEPTH) {
        ctx->err = EWGSL_ERR_INVALID_ARG;
        ctx->depth--;
        return NULL;
    }
    if (ctx->arena->total_nodes >= ctx->node_limit) {
        ctx->err = EWGSL_ERR_ALLOC;
        ctx->depth--;
        return NULL;
    }
    char op[128];
    int kind = sw_lex_next(lx, op, sizeof(op));
    if (kind != 1 || lx->err) {
        ctx->err = EWGSL_ERR_INVALID_ARG;
        ctx->depth--;
        return NULL;
    }
    /* Explicit fail-closed rejection of closures, recursion, IO, and heap alloc */
    if (sw_is_global_forbidden_form(op) ||
        strcmp(op, "display") == 0 || strcmp(op, "newline") == 0 ||
        strcmp(op, "write") == 0 || strcmp(op, "read") == 0 ||
        strcmp(op, "define") == 0 ||
        (ctx->define_name && strcmp(op, ctx->define_name) == 0)) {
        ctx->err = EWGSL_ERR_FORBIDDEN_GPU_OP;
        ctx->depth--;
        return NULL;
    }
    if (strcmp(op, "let*") == 0 || strcmp(op, "let") == 0) {
        int is_let_star = (strcmp(op, "let*") == 0);
        char tok[128];
        if (sw_lex_next(lx, tok, sizeof(tok)) != 1 || strcmp(tok, "(") != 0) {
            ctx->err = EWGSL_ERR_INVALID_ARG;
            ctx->depth--;
            return NULL;
        }
        size_t saved_env = ctx->env_count;
        SwEskBinding staged[SW_ESK_MAX_BINDINGS];
        size_t staged_count = 0;
        while (sw_lex_peek(lx) == '(') {
            sw_lex_next(lx, tok, sizeof(tok));
            char bname[64];
            if (sw_lex_next(lx, bname, sizeof(bname)) != 1 || lx->err) {
                ctx->err = EWGSL_ERR_INVALID_ARG;
                ctx->env_count = saved_env;
                ctx->depth--;
                return NULL;
            }
            EshkolSymNode* val = sw_parse_expr(ctx, lx);
            if (!val || ctx->err != EWGSL_OK) {
                ctx->env_count = saved_env;
                ctx->depth--;
                return NULL;
            }
            if (sw_lex_next(lx, tok, sizeof(tok)) != 1 || strcmp(tok, ")") != 0 || lx->err) {
                ctx->err = EWGSL_ERR_INVALID_ARG;
                ctx->env_count = saved_env;
                ctx->depth--;
                return NULL;
            }
            if (is_let_star) {
                if (ctx->env_count >= SW_ESK_MAX_BINDINGS) {
                    ctx->err = EWGSL_ERR_ALLOC;
                    ctx->env_count = saved_env;
                    ctx->depth--;
                    return NULL;
                }
                snprintf(ctx->env[ctx->env_count].name, sizeof(ctx->env[0].name), "%s", bname);
                ctx->env[ctx->env_count].node = val;
                ctx->env_count++;
            } else {
                if (staged_count >= SW_ESK_MAX_BINDINGS) {
                    ctx->err = EWGSL_ERR_ALLOC;
                    ctx->env_count = saved_env;
                    ctx->depth--;
                    return NULL;
                }
                snprintf(staged[staged_count].name, sizeof(staged[0].name), "%s", bname);
                staged[staged_count].node = val;
                staged_count++;
            }
        }
        if (lx->err || sw_lex_next(lx, tok, sizeof(tok)) != 1 || strcmp(tok, ")") != 0) {
            ctx->err = EWGSL_ERR_INVALID_ARG;
            ctx->env_count = saved_env;
            ctx->depth--;
            return NULL;
        }
        if (!is_let_star) {
            for (size_t i = 0; i < staged_count; ++i) {
                if (ctx->env_count >= SW_ESK_MAX_BINDINGS) {
                    ctx->err = EWGSL_ERR_ALLOC;
                    ctx->env_count = saved_env;
                    ctx->depth--;
                    return NULL;
                }
                ctx->env[ctx->env_count++] = staged[i];
            }
        }
        EshkolSymNode* body = sw_parse_expr(ctx, lx);
        ctx->env_count = saved_env;
        if (!body || ctx->err != EWGSL_OK) {
            ctx->depth--;
            return NULL;
        }
        if (lx->err || sw_lex_next(lx, tok, sizeof(tok)) != 1 || strcmp(tok, ")") != 0) {
            ctx->err = EWGSL_ERR_INVALID_ARG;
            ctx->depth--;
            return NULL;
        }
        ctx->depth--;
        return body;
    }

    EshkolSymNode* args[16];
    size_t argc = 0;
    while (sw_lex_peek(lx) != ')' && sw_lex_peek(lx) != 0 && !lx->err) {
        if (argc >= 16) {
            ctx->err = EWGSL_ERR_INVALID_ARG;
            ctx->depth--;
            return NULL;
        }
        EshkolSymNode* a = sw_parse_expr(ctx, lx);
        if (!a || ctx->err != EWGSL_OK) {
            ctx->depth--;
            return NULL;
        }
        args[argc++] = a;
    }
    char close_tok[8];
    if (lx->err || sw_lex_next(lx, close_tok, sizeof(close_tok)) != 1 || strcmp(close_tok, ")") != 0) {
        ctx->err = EWGSL_ERR_INVALID_ARG;
        ctx->depth--;
        return NULL;
    }
    ctx->depth--;

    if (strcmp(op, "+") == 0 && argc >= 2) {
        EshkolSymNode* acc = args[0];
        for (size_t i = 1; i < argc; ++i) {
            acc = sw_ctx_binop(ctx, ESYM_ADD, acc, args[i]);
            if (!acc) return NULL;
        }
        return acc;
    }
    if (strcmp(op, "*") == 0 && argc >= 2) {
        EshkolSymNode* acc = args[0];
        for (size_t i = 1; i < argc; ++i) {
            acc = sw_ctx_binop(ctx, ESYM_MUL, acc, args[i]);
            if (!acc) return NULL;
        }
        return acc;
    }
    if (strcmp(op, "-") == 0 && argc == 1) return sw_ctx_unop(ctx, ESYM_NEG, args[0]);
    if (strcmp(op, "-") == 0 && argc >= 2) {
        EshkolSymNode* acc = args[0];
        for (size_t i = 1; i < argc; ++i) {
            acc = sw_ctx_binop(ctx, ESYM_SUB, acc, args[i]);
            if (!acc) return NULL;
        }
        return acc;
    }
    if (strcmp(op, "/") == 0 && argc == 2) return sw_ctx_binop(ctx, ESYM_DIV, args[0], args[1]);
    if ((strcmp(op, "expt") == 0 || strcmp(op, "pow") == 0) && argc == 2) {
        return sw_ctx_binop(ctx, ESYM_POW, args[0], args[1]);
    }
    if (strcmp(op, "min") == 0 && argc == 2) return sw_ctx_binop(ctx, ESYM_MIN, args[0], args[1]);
    if (strcmp(op, "max") == 0 && argc == 2) return sw_ctx_binop(ctx, ESYM_MAX, args[0], args[1]);
    if (strcmp(op, "clamp") == 0 && argc == 3) {
        EshkolSymNode* lo_clamped = sw_ctx_binop(ctx, ESYM_MAX, args[1], args[0]);
        if (!lo_clamped) return NULL;
        return sw_ctx_binop(ctx, ESYM_MIN, args[2], lo_clamped);
    }
    if (strcmp(op, "sqrt") == 0 && argc == 1) return sw_ctx_unop(ctx, ESYM_SQRT, args[0]);
    if (strcmp(op, "sin") == 0 && argc == 1) return sw_ctx_unop(ctx, ESYM_SIN, args[0]);
    if (strcmp(op, "cos") == 0 && argc == 1) return sw_ctx_unop(ctx, ESYM_COS, args[0]);
    if (strcmp(op, "exp") == 0 && argc == 1) return sw_ctx_unop(ctx, ESYM_EXP, args[0]);
    if (strcmp(op, "log") == 0 && argc == 1) return sw_ctx_unop(ctx, ESYM_LOG, args[0]);
    if (strcmp(op, "abs") == 0 && argc == 1) return sw_ctx_unop(ctx, ESYM_ABS, args[0]);

    ctx->err = EWGSL_ERR_FORBIDDEN_GPU_OP;
    return NULL;
}

static EshkolSymNode* sw_parse_expr(SwEskParseCtx* ctx, SwEskLexer* lx) {
    if (ctx->arena->total_nodes >= ctx->node_limit) {
        ctx->err = EWGSL_ERR_ALLOC;
        return NULL;
    }
    char tok[128];
    int kind = sw_lex_next(lx, tok, sizeof(tok));
    if (kind != 1 || lx->err) {
        ctx->err = EWGSL_ERR_INVALID_ARG;
        return NULL;
    }
    if (strcmp(tok, "(") == 0) return sw_parse_list(ctx, lx);
    if (strcmp(tok, ")") == 0) {
        ctx->err = EWGSL_ERR_INVALID_ARG;
        return NULL;
    }
    double num = 0.0;
    if (sw_parse_number(tok, &num)) {
        if (!isfinite(num)) {
            ctx->err = EWGSL_ERR_NON_FINITE_CONST;
            return NULL;
        }
        return sw_ctx_const(ctx, num);
    }
    for (size_t i = ctx->env_count; i > 0; --i) {
        if (strcmp(ctx->env[i - 1].name, tok) == 0) {
            EshkolSymNode* cloned = sw_sym_clone(
                ctx->arena, ctx->env[i - 1].node, ctx->depth, ctx->node_limit, &ctx->err
            );
            if (!cloned && ctx->err == EWGSL_OK) ctx->err = EWGSL_ERR_ALLOC;
            return cloned;
        }
    }
    int declared = 0;
    for (size_t i = 0; i < ctx->sig_param_count; ++i) {
        if (strcmp(ctx->sig_params[i], tok) == 0) {
            declared = 1;
            break;
        }
    }
    if (!declared) {
        ctx->err = EWGSL_ERR_INVALID_ARG;
        return NULL;
    }
    const char* interned = sw_arena_intern(ctx, tok);
    if (!interned) {
        ctx->err = EWGSL_ERR_ALLOC;
        return NULL;
    }
    for (size_t i = 0; i < ctx->var_count; ++i) {
        if (strcmp(ctx->var_names[i], tok) == 0) {
            return sw_ctx_var(ctx, interned);
        }
    }
    return sw_ctx_param(ctx, interned);
}

/* Returns: 1=found, 0=not found, -1=syntax/lexer error, -2=forbidden GPU op */
static int sw_esk_has_define(const char* esk_source, const char* define_name) {
    if (!esk_source || !define_name) return -1;
    SwEskLexer lx;
    lx.src = esk_source;
    lx.pos = 0;
    lx.len = strlen(esk_source);
    lx.err = 0;
    int found = 0;
    int saw_forbidden = 0;
    char tok[128];
    while (sw_lex_peek(&lx) != 0 && !lx.err) {
        if (sw_lex_peek(&lx) != '(') {
            return -1;
        }
        size_t form_start = lx.pos;
        sw_lex_next(&lx, tok, sizeof(tok)); /* '(' */
        int k1 = sw_lex_next(&lx, tok, sizeof(tok));
        if (lx.err) return -1;
        if (k1 == 1 && strcmp(tok, "define") == 0 && sw_lex_peek(&lx) == '(') {
            sw_lex_next(&lx, tok, sizeof(tok)); /* '(' */
            int k2 = sw_lex_next(&lx, tok, sizeof(tok));
            if (lx.err) return -1;
            if (k2 == 1 && strcmp(tok, define_name) == 0) {
                found = 1;
            }
        }
        lx.pos = form_start;
        sw_lex_skip_form(&lx, &saw_forbidden);
        if (lx.err) return -1;
        if (saw_forbidden) return -2;
    }
    if (lx.err) return -1;
    if (saw_forbidden) return -2;
    return found;
}

EshkolWgslStatus eshkol_sw_parse_esk_define(
    EshkolSymArena* arena,
    const char* esk_source,
    const char* define_name,
    const char* const* var_names,
    size_t var_count,
    EshkolSymNode** out_expr
) {
    if (!arena || !esk_source || !define_name || !out_expr) return EWGSL_ERR_INVALID_ARG;
    *out_expr = NULL;

    SwEskLexer lx;
    lx.src = esk_source;
    lx.pos = 0;
    lx.len = strlen(esk_source);
    lx.err = 0;

    EshkolSymNode* found_expr = NULL;
    int saw_forbidden = 0;
    char tok[128];
    while (sw_lex_peek(&lx) != 0 && !lx.err) {
        /* Reject bare top-level garbage tokens / stray ')' fail-closed */
        if (sw_lex_peek(&lx) != '(') {
            return EWGSL_ERR_INVALID_ARG;
        }
        size_t form_start = lx.pos;
        sw_lex_next(&lx, tok, sizeof(tok)); /* '(' */
        int k_def = sw_lex_next(&lx, tok, sizeof(tok));
        if (lx.err) return EWGSL_ERR_INVALID_ARG;
        if (k_def == 1 && strcmp(tok, "define") == 0 && sw_lex_peek(&lx) == '(') {
            sw_lex_next(&lx, tok, sizeof(tok)); /* '(' */
            int k_fn = sw_lex_next(&lx, tok, sizeof(tok));
            if (lx.err) return EWGSL_ERR_INVALID_ARG;
            if (k_fn == 1 && strcmp(tok, define_name) == 0) {
                SwEskParseCtx ctx;
                memset(&ctx, 0, sizeof(ctx));
                ctx.arena = arena;
                ctx.node_limit = (arena->total_nodes <= SIZE_MAX - SW_ESK_MAX_AST_NODES)
                    ? (arena->total_nodes + SW_ESK_MAX_AST_NODES) : SIZE_MAX;
                ctx.define_name = define_name;
                ctx.var_names = var_names;
                ctx.var_count = var_count;
                ctx.err = EWGSL_OK;

                while (sw_lex_peek(&lx) != ')' && sw_lex_peek(&lx) != 0 && !lx.err) {
                    if (ctx.sig_param_count >= SW_ESK_MAX_PARAMS) return EWGSL_ERR_INVALID_ARG;
                    if (sw_lex_next(&lx, tok, sizeof(tok)) != 1 || lx.err) return EWGSL_ERR_INVALID_ARG;
                    if (strlen(tok) >= sizeof(ctx.sig_params[0])) return EWGSL_ERR_INVALID_ARG;
                    snprintf(ctx.sig_params[ctx.sig_param_count],
                             sizeof(ctx.sig_params[0]), "%.63s", tok);
                    ctx.sig_param_count++;
                }
                if (lx.err || sw_lex_next(&lx, tok, sizeof(tok)) != 1 || strcmp(tok, ")") != 0) {
                    return EWGSL_ERR_INVALID_ARG;
                }
                /* Enforce exact formal parameter count & positional order */
                if (ctx.sig_param_count != var_count) {
                    return EWGSL_ERR_INVALID_ARG;
                }
                for (size_t i = 0; i < var_count; ++i) {
                    if (strcmp(ctx.sig_params[i], var_names[i]) != 0) {
                        return EWGSL_ERR_INVALID_ARG;
                    }
                }
                EshkolSymNode* body = sw_parse_expr(&ctx, &lx);
                if (ctx.err != EWGSL_OK || !body) {
                    return ctx.err != EWGSL_OK ? ctx.err : EWGSL_ERR_ALLOC;
                }
                /* Reject trailing forms inside define body fail-closed */
                if (lx.err || sw_lex_next(&lx, tok, sizeof(tok)) != 1 || strcmp(tok, ")") != 0 || lx.err) {
                    return EWGSL_ERR_INVALID_ARG;
                }
                /* Last-define-wins: record and continue scanning entire file to EOF */
                found_expr = body;
                continue;
            }
        }
        lx.pos = form_start;
        sw_lex_skip_form(&lx, &saw_forbidden);
        if (lx.err) return EWGSL_ERR_INVALID_ARG;
        if (saw_forbidden) return EWGSL_ERR_FORBIDDEN_GPU_OP;
    }
    if (lx.err) return EWGSL_ERR_INVALID_ARG;
    if (saw_forbidden) return EWGSL_ERR_FORBIDDEN_GPU_OP;
    if (!found_expr) return EWGSL_ERR_INVALID_ARG;
    *out_expr = found_expr;
    return EWGSL_OK;
}

EshkolWgslStatus eshkol_sw_spec_from_esk(
    EshkolSymArena* arena,
    const char* esk_source,
    EshkolSwPrecision precision,
    EshkolSwKernelSpec* out_spec
) {
    if (!arena || !out_spec) return EWGSL_ERR_INVALID_ARG;
    memset(out_spec, 0, sizeof(*out_spec));
    out_spec->precision = precision;
    out_spec->enable_cell_sort = 1;

    EshkolSymNode* arr_expr = NULL;
    EshkolSymNode* tait_expr = NULL;
    EshkolSymNode* na_expr = NULL;
    EshkolSymNode* gas_expr = NULL;
    EshkolSymNode* diff_expr = NULL;
    EshkolSymNode* flare_expr = NULL;
    EshkolWgslStatus st = EWGSL_OK;

    if (esk_source) {
        const char* arr_vars[3] = { "T_k", "A_rxn", "Ea_R" };
        st = eshkol_sw_parse_esk_define(arena, esk_source, "sw-arrhenius-rate", arr_vars, 3, &arr_expr);
        if (st != EWGSL_OK) return st;

        const char* tait_vars[2] = { "J", "K_w" };
        st = eshkol_sw_parse_esk_define(arena, esk_source, "sw-water-tait-pressure", tait_vars, 2, &tait_expr);
        if (st != EWGSL_OK) return st;

        const char* na_vars[2] = { "J", "K_na" };
        st = eshkol_sw_parse_esk_define(arena, esk_source, "sw-sodium-iso-pressure", na_vars, 2, &na_expr);
        if (st != EWGSL_OK) return st;

        const char* gas_vars[3] = { "rho_g", "R_spec", "T_k" };
        st = eshkol_sw_parse_esk_define(arena, esk_source, "sw-gas-ideal-pressure", gas_vars, 3, &gas_expr);
        if (st != EWGSL_OK) return st;

        const char* diff_vars[3] = { "k_th", "rho", "cp" };
        st = eshkol_sw_parse_esk_define(arena, esk_source, "sw-thermal-diffusivity", diff_vars, 3, &diff_expr);
        if (st != EWGSL_OK) return st;

        int has_flare = sw_esk_has_define(esk_source, "sw-h2-flare-rate");
        if (has_flare == -2) return EWGSL_ERR_FORBIDDEN_GPU_OP;
        if (has_flare < 0) return EWGSL_ERR_INVALID_ARG;
        if (has_flare > 0) {
            const char* fl_vars[3] = { "T_k", "T_ign", "A_flare" };
            st = eshkol_sw_parse_esk_define(arena, esk_source, "sw-h2-flare-rate", fl_vars, 3, &flare_expr);
            if (st != EWGSL_OK) return st;
        }
    } else {
        /* Canonical NIST-JANAF default symbolic ASTs */
        EshkolSymNode* t_safe = eshkol_sym_binop(arena, ESYM_MAX, eshkol_sym_var(arena, "T_k"), eshkol_sym_const(arena, 200.0));
        EshkolSymNode* neg_arg = eshkol_sym_unop(arena, ESYM_NEG, eshkol_sym_binop(arena, ESYM_DIV, eshkol_sym_var(arena, "Ea_R"), t_safe));
        EshkolSymNode* arg = eshkol_sym_binop(arena, ESYM_MAX, eshkol_sym_const(arena, -60.0),
                             eshkol_sym_binop(arena, ESYM_MIN, eshkol_sym_const(arena, 40.0), neg_arg));
        arr_expr = eshkol_sym_binop(arena, ESYM_MUL, eshkol_sym_var(arena, "A_rxn"), eshkol_sym_unop(arena, ESYM_EXP, arg));

        EshkolSymNode* jc = eshkol_sym_binop(arena, ESYM_MIN, eshkol_sym_const(arena, 2.0),
                            eshkol_sym_binop(arena, ESYM_MAX, eshkol_sym_const(arena, 0.5), eshkol_sym_var(arena, "J")));
        tait_expr = eshkol_sym_binop(arena, ESYM_MUL,
            eshkol_sym_binop(arena, ESYM_DIV, eshkol_sym_var(arena, "K_w"), eshkol_sym_const(arena, 7.0)),
            eshkol_sym_binop(arena, ESYM_SUB,
                eshkol_sym_binop(arena, ESYM_POW, eshkol_sym_binop(arena, ESYM_DIV, eshkol_sym_const(arena, 1.0), jc), eshkol_sym_const(arena, 7.0)),
                eshkol_sym_const(arena, 1.0)));

        na_expr = eshkol_sym_binop(arena, ESYM_MUL, eshkol_sym_var(arena, "K_na"),
            eshkol_sym_binop(arena, ESYM_MUL,
                eshkol_sym_binop(arena, ESYM_SUB, eshkol_sym_var(arena, "J"), eshkol_sym_const(arena, 1.0)),
                eshkol_sym_var(arena, "J")));

        gas_expr = eshkol_sym_binop(arena, ESYM_MUL, eshkol_sym_var(arena, "rho_g"),
            eshkol_sym_binop(arena, ESYM_MUL, eshkol_sym_var(arena, "R_spec"), eshkol_sym_var(arena, "T_k")));

        diff_expr = eshkol_sym_binop(arena, ESYM_DIV, eshkol_sym_var(arena, "k_th"),
            eshkol_sym_binop(arena, ESYM_MAX,
                eshkol_sym_binop(arena, ESYM_MUL, eshkol_sym_var(arena, "rho"), eshkol_sym_var(arena, "cp")),
                eshkol_sym_const(arena, 1.0)));
    }

    if (!flare_expr) {
        EshkolSymNode* exc = eshkol_sym_binop(arena, ESYM_MAX, eshkol_sym_const(arena, 0.0),
            eshkol_sym_binop(arena, ESYM_SUB, eshkol_sym_var(arena, "T_k"), eshkol_sym_var(arena, "T_ign")));
        EshkolSymNode* u = eshkol_sym_binop(arena, ESYM_MIN, eshkol_sym_const(arena, 1.0),
            eshkol_sym_binop(arena, ESYM_DIV, exc, eshkol_sym_const(arena, 250.0)));
        size_t lim = (arena->total_nodes <= SIZE_MAX - SW_ESK_MAX_AST_NODES)
            ? (arena->total_nodes + SW_ESK_MAX_AST_NODES) : SIZE_MAX;
        EshkolWgslStatus clone_err = EWGSL_OK;
        EshkolSymNode* u2 = sw_sym_clone(arena, u, 0, lim, &clone_err);
        if (!u2) return clone_err != EWGSL_OK ? clone_err : EWGSL_ERR_ALLOC;
        flare_expr = eshkol_sym_binop(arena, ESYM_MUL, eshkol_sym_var(arena, "A_flare"),
            eshkol_sym_binop(arena, ESYM_MUL, u, u2));
    }

    /* Symbolic AD derivatives via Eshkol `eshkol_sym_diff` */
    EshkolSymNode* na_dp = eshkol_sym_diff(arena, na_expr, "J", &st);
    if (st != EWGSL_OK || !na_dp) return st != EWGSL_OK ? st : EWGSL_ERR_ALLOC;
    EshkolSymNode* gas_dp = eshkol_sym_diff(arena, gas_expr, "rho_g", &st);
    if (st != EWGSL_OK || !gas_dp) return st != EWGSL_OK ? st : EWGSL_ERR_ALLOC;

    out_spec->arrhenius_rate_expr = arr_expr;
    out_spec->water_tait_expr = tait_expr;
    out_spec->sodium_iso_expr = na_expr;
    out_spec->sodium_iso_dp_dj_expr = na_dp;
    out_spec->gas_ideal_expr = gas_expr;
    out_spec->gas_ideal_dp_drho_expr = gas_dp;
    out_spec->thermal_diff_expr = diff_expr;
    out_spec->h2_flare_expr = flare_expr;
    return EWGSL_OK;
}

/* ============================================================================
 * Multi-Target Expression Emitters (Metal MSL, CUDA, C99, GLSL & WGSL f32/f64)
 * ========================================================================== */

typedef enum {
    SW_LANG_C99_F64 = 0,
    SW_LANG_METAL_F32 = 1,
    SW_LANG_CUDA_F32 = 2,
    SW_LANG_CUDA_F64 = 3
} SwCExprLang;

static void sw_append_float_lit(EshkolWgslBuf* out, double v, int is_f32) {
    char tmp[64];
    if (is_f32) snprintf(tmp, sizeof(tmp), "%.9g", v);
    else snprintf(tmp, sizeof(tmp), "%.17g", v);
    swbuf_cat(out, tmp);
    if (!strchr(tmp, '.') && !strchr(tmp, 'e') && !strchr(tmp, 'E')) {
        swbuf_cat(out, ".0");
    }
    if (is_f32) swbuf_cat(out, "f");
}

static EshkolWgslStatus sw_emit_c_expr_depth(const EshkolSymNode* expr, SwCExprLang lang, EshkolWgslBuf* out, int depth) {
    if (!expr) return EWGSL_ERR_NULL;
    if (depth > SW_ESK_MAX_DEPTH) return EWGSL_ERR_INVALID_ARG;
    int is_f32 = (lang == SW_LANG_METAL_F32 || lang == SW_LANG_CUDA_F32);
    switch (expr->op) {
    case ESYM_CONST:
        if (!isfinite(expr->const_val)) return EWGSL_ERR_NON_FINITE_CONST;
        if (is_f32 && fabs(expr->const_val) > (double)FLT_MAX) return EWGSL_ERR_NON_FINITE_CONST;
        sw_append_float_lit(out, expr->const_val, is_f32);
        return out->oom ? EWGSL_ERR_ALLOC : EWGSL_OK;
    case ESYM_VAR:
        swbuf_cat(out, expr->name);
        return out->oom ? EWGSL_ERR_ALLOC : EWGSL_OK;
    case ESYM_PARAM:
        return EWGSL_ERR_FORBIDDEN_GPU_OP;
    case ESYM_NEG:
        swbuf_cat(out, "(-(");
        { EshkolWgslStatus s = sw_emit_c_expr_depth(expr->left, lang, out, depth + 1); if (s != EWGSL_OK) return s; }
        swbuf_cat(out, "))");
        return out->oom ? EWGSL_ERR_ALLOC : EWGSL_OK;
    case ESYM_ADD:
    case ESYM_SUB:
    case ESYM_MUL:
    case ESYM_DIV: {
        const char* sym = expr->op == ESYM_ADD ? " + " : expr->op == ESYM_SUB ? " - " :
                          expr->op == ESYM_MUL ? " * " : " / ";
        swbuf_cat(out, "(");
        EshkolWgslStatus s = sw_emit_c_expr_depth(expr->left, lang, out, depth + 1);
        if (s != EWGSL_OK) return s;
        swbuf_cat(out, sym);
        s = sw_emit_c_expr_depth(expr->right, lang, out, depth + 1);
        if (s != EWGSL_OK) return s;
        swbuf_cat(out, ")");
        return out->oom ? EWGSL_ERR_ALLOC : EWGSL_OK;
    }
    case ESYM_POW:
    case ESYM_MIN:
    case ESYM_MAX: {
        const char* fn = NULL;
        if (expr->op == ESYM_POW) {
            fn = is_f32 ? "sw_pow_safe(" : "pow(";
        } else if (expr->op == ESYM_MIN) {
            fn = (lang == SW_LANG_METAL_F32) ? "min(" : (lang == SW_LANG_CUDA_F32 ? "fminf(" : "fmin(");
        } else {
            fn = (lang == SW_LANG_METAL_F32) ? "max(" : (lang == SW_LANG_CUDA_F32 ? "fmaxf(" : "fmax(");
        }
        swbuf_cat(out, fn);
        EshkolWgslStatus s = sw_emit_c_expr_depth(expr->left, lang, out, depth + 1);
        if (s != EWGSL_OK) return s;
        swbuf_cat(out, ", ");
        s = sw_emit_c_expr_depth(expr->right, lang, out, depth + 1);
        if (s != EWGSL_OK) return s;
        swbuf_cat(out, ")");
        return out->oom ? EWGSL_ERR_ALLOC : EWGSL_OK;
    }
    case ESYM_SQRT:
    case ESYM_SIN:
    case ESYM_COS:
    case ESYM_EXP:
    case ESYM_LOG:
    case ESYM_ABS: {
        int cf = (lang == SW_LANG_CUDA_F32);
        const char* fn = expr->op == ESYM_SQRT ? (cf ? "sqrtf(" : "sqrt(")
                       : expr->op == ESYM_SIN  ? (cf ? "sinf("  : "sin(")
                       : expr->op == ESYM_COS  ? (cf ? "cosf("  : "cos(")
                       : expr->op == ESYM_EXP  ? (cf ? "expf("  : "exp(")
                       : expr->op == ESYM_LOG  ? (cf ? "logf("  : "log(")
                       : (cf ? "fabsf(" : "fabs(");
        swbuf_cat(out, fn);
        EshkolWgslStatus s = sw_emit_c_expr_depth(expr->left, lang, out, depth + 1);
        if (s != EWGSL_OK) return s;
        swbuf_cat(out, ")");
        return out->oom ? EWGSL_ERR_ALLOC : EWGSL_OK;
    }
    default:
        return EWGSL_ERR_FORBIDDEN_GPU_OP;
    }
}

static EshkolWgslStatus sw_emit_c_expr(const EshkolSymNode* expr, SwCExprLang lang, EshkolWgslBuf* out) {
    return sw_emit_c_expr_depth(expr, lang, out, 0);
}

static void sw_append_glsl_lit(EshkolWgslBuf* out, double v, int is_f64) {
    char tmp[64];
    if (is_f64) snprintf(tmp, sizeof(tmp), "%.17g", v);
    else snprintf(tmp, sizeof(tmp), "%.9g", v);
    swbuf_cat(out, tmp);
    if (!strchr(tmp, '.') && !strchr(tmp, 'e') && !strchr(tmp, 'E')) {
        swbuf_cat(out, ".0");
    }
    if (is_f64) swbuf_cat(out, "lf");
}

static EshkolWgslStatus sw_emit_glsl_expr_depth(const EshkolSymNode* expr, int is_f64, EshkolWgslBuf* out, int depth) {
    if (!expr) return EWGSL_ERR_NULL;
    if (depth > SW_ESK_MAX_DEPTH) return EWGSL_ERR_INVALID_ARG;
    switch (expr->op) {
    case ESYM_CONST:
        if (!isfinite(expr->const_val)) return EWGSL_ERR_NON_FINITE_CONST;
        if (!is_f64 && fabs(expr->const_val) > (double)FLT_MAX) return EWGSL_ERR_NON_FINITE_CONST;
        sw_append_glsl_lit(out, expr->const_val, is_f64);
        return out->oom ? EWGSL_ERR_ALLOC : EWGSL_OK;
    case ESYM_VAR:
        swbuf_cat(out, expr->name);
        return out->oom ? EWGSL_ERR_ALLOC : EWGSL_OK;
    case ESYM_PARAM:
        return EWGSL_ERR_FORBIDDEN_GPU_OP;
    case ESYM_NEG:
        swbuf_cat(out, "(-(");
        { EshkolWgslStatus s = sw_emit_glsl_expr_depth(expr->left, is_f64, out, depth + 1); if (s != EWGSL_OK) return s; }
        swbuf_cat(out, "))");
        return out->oom ? EWGSL_ERR_ALLOC : EWGSL_OK;
    case ESYM_ADD:
    case ESYM_SUB:
    case ESYM_MUL:
    case ESYM_DIV: {
        const char* sym = expr->op == ESYM_ADD ? " + " : expr->op == ESYM_SUB ? " - " :
                          expr->op == ESYM_MUL ? " * " : " / ";
        swbuf_cat(out, "(");
        EshkolWgslStatus s = sw_emit_glsl_expr_depth(expr->left, is_f64, out, depth + 1);
        if (s != EWGSL_OK) return s;
        swbuf_cat(out, sym);
        s = sw_emit_glsl_expr_depth(expr->right, is_f64, out, depth + 1);
        if (s != EWGSL_OK) return s;
        swbuf_cat(out, ")");
        return out->oom ? EWGSL_ERR_ALLOC : EWGSL_OK;
    }
    case ESYM_POW:
    case ESYM_MIN:
    case ESYM_MAX: {
        const char* fn = expr->op == ESYM_POW ? (is_f64 ? "sw_pow_f64(" : "sw_pow_safe(")
                       : expr->op == ESYM_MIN ? "min(" : "max(";
        swbuf_cat(out, fn);
        EshkolWgslStatus s = sw_emit_glsl_expr_depth(expr->left, is_f64, out, depth + 1);
        if (s != EWGSL_OK) return s;
        swbuf_cat(out, ", ");
        s = sw_emit_glsl_expr_depth(expr->right, is_f64, out, depth + 1);
        if (s != EWGSL_OK) return s;
        swbuf_cat(out, ")");
        return out->oom ? EWGSL_ERR_ALLOC : EWGSL_OK;
    }
    case ESYM_SQRT:
    case ESYM_SIN:
    case ESYM_COS:
    case ESYM_EXP:
    case ESYM_LOG:
    case ESYM_ABS: {
        const char* fn = expr->op == ESYM_SQRT ? "sqrt("
                       : expr->op == ESYM_ABS  ? "abs("
                       : expr->op == ESYM_SIN  ? (is_f64 ? "sw_sin_f64(" : "sin(")
                       : expr->op == ESYM_COS  ? (is_f64 ? "sw_cos_f64(" : "cos(")
                       : expr->op == ESYM_EXP  ? (is_f64 ? "sw_exp_f64(" : "exp(")
                       : (is_f64 ? "sw_log_f64(" : "log(");
        swbuf_cat(out, fn);
        EshkolWgslStatus s = sw_emit_glsl_expr_depth(expr->left, is_f64, out, depth + 1);
        if (s != EWGSL_OK) return s;
        swbuf_cat(out, ")");
        return out->oom ? EWGSL_ERR_ALLOC : EWGSL_OK;
    }
    default:
        return EWGSL_ERR_FORBIDDEN_GPU_OP;
    }
}

static EshkolWgslStatus sw_emit_glsl_expr(const EshkolSymNode* expr, int is_f64, EshkolWgslBuf* out) {
    return sw_emit_glsl_expr_depth(expr, is_f64, out, 0);
}

static EshkolWgslStatus sw_emit_wgsl_expr_f32_depth(const EshkolSymNode* expr, EshkolWgslBuf* out, int depth) {
    if (!expr) return EWGSL_ERR_NULL;
    if (depth > SW_ESK_MAX_DEPTH) return EWGSL_ERR_INVALID_ARG;
    switch (expr->op) {
    case ESYM_CONST: {
        if (!isfinite(expr->const_val) || fabs(expr->const_val) > (double)FLT_MAX) {
            return EWGSL_ERR_NON_FINITE_CONST;
        }
        if (expr->const_val == 0.0) {
            swbuf_cat(out, "0.0");
        } else {
            char tmp[64];
            snprintf(tmp, sizeof(tmp), "%.9g", expr->const_val);
            swbuf_cat(out, tmp);
            if (!strchr(tmp, '.') && !strchr(tmp, 'e') && !strchr(tmp, 'E')) {
                swbuf_cat(out, ".0");
            }
        }
        return out->oom ? EWGSL_ERR_ALLOC : EWGSL_OK;
    }
    case ESYM_VAR:
        swbuf_cat(out, expr->name);
        return out->oom ? EWGSL_ERR_ALLOC : EWGSL_OK;
    case ESYM_PARAM:
        return EWGSL_ERR_FORBIDDEN_GPU_OP;
    case ESYM_NEG:
        swbuf_cat(out, "(-(");
        { EshkolWgslStatus s = sw_emit_wgsl_expr_f32_depth(expr->left, out, depth + 1); if (s != EWGSL_OK) return s; }
        swbuf_cat(out, "))");
        return out->oom ? EWGSL_ERR_ALLOC : EWGSL_OK;
    case ESYM_ADD:
    case ESYM_SUB:
    case ESYM_MUL:
    case ESYM_DIV: {
        const char* sym = expr->op == ESYM_ADD ? " + " : expr->op == ESYM_SUB ? " - " :
                          expr->op == ESYM_MUL ? " * " : " / ";
        swbuf_cat(out, "(");
        EshkolWgslStatus s = sw_emit_wgsl_expr_f32_depth(expr->left, out, depth + 1);
        if (s != EWGSL_OK) return s;
        swbuf_cat(out, sym);
        s = sw_emit_wgsl_expr_f32_depth(expr->right, out, depth + 1);
        if (s != EWGSL_OK) return s;
        swbuf_cat(out, ")");
        return out->oom ? EWGSL_ERR_ALLOC : EWGSL_OK;
    }
    case ESYM_POW:
    case ESYM_MIN:
    case ESYM_MAX: {
        const char* fn = expr->op == ESYM_POW ? "sw_pow_safe("
                       : expr->op == ESYM_MIN ? "min(" : "max(";
        swbuf_cat(out, fn);
        EshkolWgslStatus s = sw_emit_wgsl_expr_f32_depth(expr->left, out, depth + 1);
        if (s != EWGSL_OK) return s;
        swbuf_cat(out, ", ");
        s = sw_emit_wgsl_expr_f32_depth(expr->right, out, depth + 1);
        if (s != EWGSL_OK) return s;
        swbuf_cat(out, ")");
        return out->oom ? EWGSL_ERR_ALLOC : EWGSL_OK;
    }
    case ESYM_SQRT:
    case ESYM_SIN:
    case ESYM_COS:
    case ESYM_EXP:
    case ESYM_LOG:
    case ESYM_ABS: {
        const char* fn = expr->op == ESYM_SQRT ? "sqrt("
                       : expr->op == ESYM_SIN  ? "sin("
                       : expr->op == ESYM_COS  ? "cos("
                       : expr->op == ESYM_EXP  ? "exp("
                       : expr->op == ESYM_LOG  ? "log(" : "abs(";
        swbuf_cat(out, fn);
        EshkolWgslStatus s = sw_emit_wgsl_expr_f32_depth(expr->left, out, depth + 1);
        if (s != EWGSL_OK) return s;
        swbuf_cat(out, ")");
        return out->oom ? EWGSL_ERR_ALLOC : EWGSL_OK;
    }
    default:
        return EWGSL_ERR_FORBIDDEN_GPU_OP;
    }
}

static EshkolWgslStatus sw_emit_wgsl_expr_sf64_depth(const EshkolSymNode* expr, EshkolWgslBuf* out, int depth) {
    if (!expr) return EWGSL_ERR_NULL;
    if (depth > SW_ESK_MAX_DEPTH) return EWGSL_ERR_INVALID_ARG;
    switch (expr->op) {
    case ESYM_CONST: {
        if (!isfinite(expr->const_val)) return EWGSL_ERR_NON_FINITE_CONST;
        uint64_t bits = 0u;
        double v = expr->const_val;
        memcpy(&bits, &v, sizeof(bits));
        uint32_t lo = (uint32_t)(bits & 0xFFFFFFFFu);
        uint32_t hi = (uint32_t)(bits >> 32u);
        swbuf_fmt(out, "vec2<u32>(0x%08xu, 0x%08xu)", lo, hi);
        return out->oom ? EWGSL_ERR_ALLOC : EWGSL_OK;
    }
    case ESYM_VAR:
        swbuf_cat(out, expr->name);
        return out->oom ? EWGSL_ERR_ALLOC : EWGSL_OK;
    case ESYM_PARAM:
        return EWGSL_ERR_FORBIDDEN_GPU_OP;
    case ESYM_NEG:
    case ESYM_ABS:
    case ESYM_SQRT:
    case ESYM_EXP:
    case ESYM_LOG:
    case ESYM_SIN:
    case ESYM_COS: {
        const char* fn = expr->op == ESYM_NEG  ? "f64_neg("
                       : expr->op == ESYM_ABS  ? "f64_abs("
                       : expr->op == ESYM_SQRT ? "f64_sqrt("
                       : expr->op == ESYM_EXP  ? "f64_exp_fn("
                       : expr->op == ESYM_LOG  ? "f64_log_fn("
                       : expr->op == ESYM_SIN  ? "f64_sin_fn(" : "f64_cos_fn(";
        swbuf_cat(out, fn);
        EshkolWgslStatus s = sw_emit_wgsl_expr_sf64_depth(expr->left, out, depth + 1);
        if (s != EWGSL_OK) return s;
        swbuf_cat(out, ")");
        return out->oom ? EWGSL_ERR_ALLOC : EWGSL_OK;
    }
    case ESYM_ADD:
    case ESYM_SUB:
    case ESYM_MUL:
    case ESYM_DIV:
    case ESYM_POW:
    case ESYM_MIN:
    case ESYM_MAX: {
        const char* fn = expr->op == ESYM_ADD ? "f64_add("
                       : expr->op == ESYM_SUB ? "f64_sub("
                       : expr->op == ESYM_MUL ? "f64_mul("
                       : expr->op == ESYM_DIV ? "f64_div("
                       : expr->op == ESYM_POW ? "f64_pow_fn("
                       : expr->op == ESYM_MIN ? "f64_min(" : "f64_max(";
        swbuf_cat(out, fn);
        EshkolWgslStatus s = sw_emit_wgsl_expr_sf64_depth(expr->left, out, depth + 1);
        if (s != EWGSL_OK) return s;
        swbuf_cat(out, ", ");
        s = sw_emit_wgsl_expr_sf64_depth(expr->right, out, depth + 1);
        if (s != EWGSL_OK) return s;
        swbuf_cat(out, ")");
        return out->oom ? EWGSL_ERR_ALLOC : EWGSL_OK;
    }
    default:
        return EWGSL_ERR_FORBIDDEN_GPU_OP;
    }
}

static int sw_spec_valid(const EshkolSwKernelSpec* spec) {
    return spec && spec->arrhenius_rate_expr && spec->water_tait_expr &&
           spec->sodium_iso_expr && spec->sodium_iso_dp_dj_expr &&
           spec->gas_ideal_expr && spec->gas_ideal_dp_drho_expr &&
           spec->thermal_diff_expr && spec->h2_flare_expr;
}

/* ============================================================================
 * Eshkol Bit-Exact IEEE-754 `sf64` WGSL Prelude (0-ULP add/mul/div + math)
 * ========================================================================== */

static void sw_emit_wgsl_sf64_prelude(EshkolWgslBuf* out) {
    swbuf_cat(out,
        "// ---- Eshkol Bit-Exact IEEE-754 Binary64 Softfloat (sf64) ----\n"
        "const F64_ZERO: vec2<u32> = vec2<u32>(0x00000000u, 0x00000000u);\n"
        "const F64_ONE: vec2<u32> = vec2<u32>(0x00000000u, 0x3ff00000u);\n"
        "const F64_HALF: vec2<u32> = vec2<u32>(0x00000000u, 0x3fe00000u);\n"
        "const F64_TWO: vec2<u32> = vec2<u32>(0x00000000u, 0x40000000u);\n"
        "const F64_QUARTER: vec2<u32> = vec2<u32>(0x00000000u, 0x3fd00000u);\n"
        "const F64_LN2_HI: vec2<u32> = vec2<u32>(0xfee00000u, 0x3fe62e42u);\n"
        "const F64_LN2_LO: vec2<u32> = vec2<u32>(0x00000000u, 0x3dea39efu);\n"
        "const F64_LN2: vec2<u32> = vec2<u32>(0xfefa39efu, 0x3fe62e42u);\n"
        "const F64_SQRT2: vec2<u32> = vec2<u32>(0x667f3bcdu, 0x3ff6a09eu);\n"
        "const F64_TWO_PI: vec2<u32> = vec2<u32>(0x54442d18u, 0x401921fbu);\n"
        "const F64_INV_TWO_PI: vec2<u32> = vec2<u32>(0x6dc9c883u, 0x3fc45f30u);\n"
        "const F64_C3: vec2<u32> = vec2<u32>(0x55555555u, 0x3fc55555u);\n"
        "const F64_C4: vec2<u32> = vec2<u32>(0x55555555u, 0x3fa55555u);\n"
        "const F64_C5: vec2<u32> = vec2<u32>(0x11111111u, 0x3f811111u);\n"
        "const F64_C6: vec2<u32> = vec2<u32>(0x16c16c17u, 0x3f56c16cu);\n"
        "const F64_C7: vec2<u32> = vec2<u32>(0x1a01a01au, 0x3f2a01a0u);\n"
        "const F64_C8: vec2<u32> = vec2<u32>(0x1a01a01au, 0x3efa01a0u);\n"
        "const F64_C9: vec2<u32> = vec2<u32>(0xa556c734u, 0x3ec71de3u);\n"
        "const F64_C10: vec2<u32> = vec2<u32>(0xb7789f5cu, 0x3e927e4fu);\n"
        "const F64_C11: vec2<u32> = vec2<u32>(0x67f544e4u, 0x3e5ae645u);\n"
        "const F64_L3: vec2<u32> = vec2<u32>(0x55555555u, 0x3fd55555u);\n"
        "const F64_L5: vec2<u32> = vec2<u32>(0x9999999au, 0x3fc99999u);\n"
        "const F64_L7: vec2<u32> = vec2<u32>(0x92492492u, 0x3fc24924u);\n"
        "const F64_L9: vec2<u32> = vec2<u32>(0x1c71c71cu, 0x3fbc71c7u);\n"
        "const F64_L11: vec2<u32> = vec2<u32>(0x745d1746u, 0x3fb745d1u);\n"
        "const F64_L13: vec2<u32> = vec2<u32>(0x13b13b14u, 0x3fb3b13bu);\n"
        "const F64_MIN_EXP: vec2<u32> = vec2<u32>(0x00000000u, 0xc085e000u);\n"
        "const F64_MAX_EXP: vec2<u32> = vec2<u32>(0x00000000u, 0x4085e000u);\n"
        "const F64_M_NA: vec2<u32> = vec2<u32>(0x592b955au, 0x3f978aa1u);\n"
        "const F64_M_H2O: vec2<u32> = vec2<u32>(0xf9b68fcau, 0x3f927298u);\n"
        "const F64_2M_NA: vec2<u32> = vec2<u32>(0x592b955au, 0x3fa78aa1u);\n"
        "const F64_2M_H2O: vec2<u32> = vec2<u32>(0xf9b68fcau, 0x3fa27298u);\n"
        "const F64_M_RXN: vec2<u32> = vec2<u32>(0x29711292u, 0x3fb4fe9du);\n"
        "const F64_R_H2: vec2<u32> = vec2<u32>(0x9566ab96u, 0x3f992bbau);\n"
        "const F64_CP_NA: vec2<u32> = vec2<u32>(0x00000000u, 0x40933800u);\n"
        "const F64_CP_H2O: vec2<u32> = vec2<u32>(0x00000000u, 0x40b05800u);\n"
        "const F64_CP_NAOH: vec2<u32> = vec2<u32>(0x00000000u, 0x40974800u);\n"
        "const F64_CP_H2: vec2<u32> = vec2<u32>(0x00000000u, 0x40cbf000u);\n"
        "const F64_T_MIN: vec2<u32> = vec2<u32>(0x00000000u, 0x40690000u);\n"
        "const F64_T_MAX: vec2<u32> = vec2<u32>(0x00000000u, 0x40b19400u);\n"
        "const F64_EPS5: vec2<u32> = vec2<u32>(0x88e368f1u, 0x3ee4f8b5u);\n"
        "const F64_EPS6: vec2<u32> = vec2<u32>(0xa0b5ed8du, 0x3eb0c6f7u);\n"
        "const F64_EPS9: vec2<u32> = vec2<u32>(0xe826d695u, 0x3e112e0bu);\n"
        "const F64_EPS12: vec2<u32> = vec2<u32>(0x812dea11u, 0x3d719799u);\n"
        "const F64_0P10: vec2<u32> = vec2<u32>(0x9999999au, 0x3fb99999u);\n"
        "const F64_0P35: vec2<u32> = vec2<u32>(0x66666666u, 0x3fd66666u);\n"
        "const F64_0P75: vec2<u32> = vec2<u32>(0x00000000u, 0x3fe80000u);\n"
        "const F64_1_12: vec2<u32> = vec2<u32>(0x55555555u, 0x3fb55555u);\n"
        "const F64_8P0: vec2<u32> = vec2<u32>(0x00000000u, 0x40200000u);\n"
        "const F64_10P0: vec2<u32> = vec2<u32>(0x00000000u, 0x40240000u);\n"
        "const F64_2P5E6: vec2<u32> = vec2<u32>(0x00000000u, 0x414312d0u);\n"
        "const F64_1P2E8: vec2<u32> = vec2<u32>(0x00000000u, 0x419c9c38u);\n"
        "fn u64_add(a: vec2<u32>, b: vec2<u32>) -> vec2<u32> {\n"
        "  let lo = a.x + b.x;\n"
        "  return vec2<u32>(lo, a.y + b.y + select(0u, 1u, lo < a.x));\n"
        "}\n"
        "fn u64_sub(a: vec2<u32>, b: vec2<u32>) -> vec2<u32> {\n"
        "  return vec2<u32>(a.x - b.x, a.y - b.y - select(0u, 1u, a.x < b.x));\n"
        "}\n"
        "fn u64_lt(a: vec2<u32>, b: vec2<u32>) -> bool {\n"
        "  return a.y < b.y || (a.y == b.y && a.x < b.x);\n"
        "}\n"
        "fn u64_zero(a: vec2<u32>) -> bool { return (a.x | a.y) == 0u; }\n"
        "fn u64_shl(a: vec2<u32>, n: u32) -> vec2<u32> {\n"
        "  if (n == 0u) { return a; }\n"
        "  if (n >= 64u) { return vec2<u32>(0u, 0u); }\n"
        "  if (n >= 32u) { return vec2<u32>(0u, a.x << (n - 32u)); }\n"
        "  return vec2<u32>(a.x << n, (a.y << n) | (a.x >> (32u - n)));\n"
        "}\n"
        "fn u64_shr(a: vec2<u32>, n: u32) -> vec2<u32> {\n"
        "  if (n == 0u) { return a; }\n"
        "  if (n >= 64u) { return vec2<u32>(0u, 0u); }\n"
        "  if (n >= 32u) { return vec2<u32>(a.y >> (n - 32u), 0u); }\n"
        "  return vec2<u32>((a.x >> n) | (a.y << (32u - n)), a.y >> n);\n"
        "}\n"
        "fn u64_shr_jam(a: vec2<u32>, n: u32) -> vec2<u32> {\n"
        "  if (n == 0u) { return a; }\n"
        "  if (n >= 64u) { return vec2<u32>(select(0u, 1u, !u64_zero(a)), 0u); }\n"
        "  let r = u64_shr(a, n);\n"
        "  let back = u64_shl(r, n);\n"
        "  return vec2<u32>(r.x | select(0u, 1u, back.x != a.x || back.y != a.y), r.y);\n"
        "}\n"
        "fn u64_clz(a: vec2<u32>) -> u32 {\n"
        "  if (a.y != 0u) { return countLeadingZeros(a.y); }\n"
        "  return 32u + countLeadingZeros(a.x);\n"
        "}\n"
        "fn mul32(a: u32, b: u32) -> vec2<u32> {\n"
        "  let a0 = a & 0xFFFFu; let a1 = a >> 16u;\n"
        "  let b0 = b & 0xFFFFu; let b1 = b >> 16u;\n"
        "  let p00 = a0 * b0; let p01 = a0 * b1; let p10 = a1 * b0; let p11 = a1 * b1;\n"
        "  let mid = (p00 >> 16u) + (p01 & 0xFFFFu) + (p10 & 0xFFFFu);\n"
        "  return vec2<u32>((p00 & 0xFFFFu) | (mid << 16u), p11 + (p01 >> 16u) + (p10 >> 16u) + (mid >> 16u));\n"
        "}\n"
        "struct U128 { hi: vec2<u32>, lo: vec2<u32> };\n"
        "fn mul64(a: vec2<u32>, b: vec2<u32>) -> U128 {\n"
        "  let p0 = mul32(a.x, b.x); let p1 = mul32(a.x, b.y);\n"
        "  let p2 = mul32(a.y, b.x); let p3 = mul32(a.y, b.y);\n"
        "  let t1 = p0.y + p1.x; let w1 = t1 + p2.x;\n"
        "  let c1 = select(0u, 1u, t1 < p0.y) + select(0u, 1u, w1 < t1);\n"
        "  let t2 = p1.y + p2.y; let t3 = t2 + p3.x; let w2 = t3 + c1;\n"
        "  let c2 = select(0u, 1u, t2 < p1.y) + select(0u, 1u, t3 < t2) + select(0u, 1u, w2 < t3);\n"
        "  return U128(vec2<u32>(w2, p3.y + c2), vec2<u32>(p0.x, w1));\n"
        "}\n"
    );
    swbuf_cat(out,
        "fn f64_exp(a: vec2<u32>) -> u32 { return (a.y >> 20u) & 0x7FFu; }\n"
        "fn f64_frac(a: vec2<u32>) -> vec2<u32> { return vec2<u32>(a.x, a.y & 0xFFFFFu); }\n"
        "fn f64_neg_bit(a: vec2<u32>) -> bool { return (a.y >> 31u) != 0u; }\n"
        "fn f64_is_nan(a: vec2<u32>) -> bool { return f64_exp(a) == 0x7FFu && !u64_zero(f64_frac(a)); }\n"
        "fn f64_is_zero(a: vec2<u32>) -> bool { return a.x == 0u && (a.y & 0x7FFFFFFFu) == 0u; }\n"
        "fn f64_neg(a: vec2<u32>) -> vec2<u32> { return vec2<u32>(a.x, a.y ^ 0x80000000u); }\n"
        "fn f64_abs(a: vec2<u32>) -> vec2<u32> { return vec2<u32>(a.x, a.y & 0x7FFFFFFFu); }\n"
        "fn f64_nan(a: vec2<u32>, b: vec2<u32>) -> vec2<u32> {\n"
        "  if (f64_is_nan(a)) { return vec2<u32>(a.x, a.y | 0x80000u); }\n"
        "  return vec2<u32>(b.x, b.y | 0x80000u);\n"
        "}\n"
        "fn f64_signed(neg: bool, bits_hi: u32) -> vec2<u32> { return vec2<u32>(0u, bits_hi | select(0u, 0x80000000u, neg)); }\n"
        "fn f64_qnan() -> vec2<u32> { return vec2<u32>(0u, 0x7FF80000u); }\n"
        "fn f64_round_pack(neg: bool, exp_in: i32, sig_in: vec2<u32>) -> vec2<u32> {\n"
        "  var e = exp_in; var sig = sig_in;\n"
        "  if (e < 0) { sig = u64_shr_jam(sig, u32(min(-e, 64))); e = 0; }\n"
        "  else if (e >= 0x7FD) {\n"
        "    if (e > 0x7FD || !u64_lt(u64_add(sig, vec2<u32>(0x200u, 0u)), vec2<u32>(0u, 0x80000000u))) { return f64_signed(neg, 0x7FF00000u); }\n"
        "  }\n"
        "  let round_bits = sig.x & 0x3FFu;\n"
        "  let s_add = u64_add(sig, vec2<u32>(0x200u, 0u));\n"
        "  sig = vec2<u32>((s_add.x >> 10u) | (s_add.y << 22u), s_add.y >> 10u);\n"
        "  if (round_bits == 0x200u) { sig.x = sig.x & 0xFFFFFFFEu; }\n"
        "  if (u64_zero(sig)) { e = 0; }\n"
        "  return u64_add(vec2<u32>(0u, select(0u, 0x80000000u, neg) | (u32(e) << 20u)), sig);\n"
        "}\n"
        "fn f64_add(a_in: vec2<u32>, b_in: vec2<u32>) -> vec2<u32> {\n"
        "  var a = a_in; var b = b_in;\n"
        "  var ma_hi = a.y & 0x7FFFFFFFu; var mb_hi = b.y & 0x7FFFFFFFu;\n"
        "  if (ma_hi < mb_hi || (ma_hi == mb_hi && a.x < b.x)) {\n"
        "    let t = a; a = b; b = t; let th = ma_hi; ma_hi = mb_hi; mb_hi = th;\n"
        "  }\n"
        "  if (ma_hi >= 0x7FF00000u) {\n"
        "    if (ma_hi > 0x7FF00000u || a.x != 0u) { return vec2<u32>(a.x, a.y | 0x00080000u); }\n"
        "    if (mb_hi > 0x7FF00000u || (mb_hi == 0x7FF00000u && b.x != 0u)) { return vec2<u32>(b.x, b.y | 0x00080000u); }\n"
        "    if (mb_hi == 0x7FF00000u && ((a.y ^ b.y) & 0x80000000u) != 0u) { return f64_qnan(); }\n"
        "    return a;\n"
        "  }\n"
        "  if ((mb_hi | b.x) == 0u) { return select(a, vec2<u32>(0u, a.y & b.y), (ma_hi | a.x) == 0u); }\n"
        "  let ea = ma_hi >> 20u; let eb = mb_hi >> 20u;\n"
        "  let d = (ea - select(1u, 0u, ea == 0u)) - (eb - select(1u, 0u, eb == 0u));\n"
        "  if (d >= 55u) { return a; }\n"
        "  let nz = (a.y & 0x80000000u) != 0u;\n"
        "  let same = ((a.y ^ b.y) & 0x80000000u) == 0u;\n"
        "  let fa_hi0 = (ma_hi & 0xFFFFFu) | select(0x100000u, 0u, ea == 0u);\n"
        "  let fb_hi0 = (mb_hi & 0xFFFFFu) | select(0x100000u, 0u, eb == 0u);\n"
        "  let fa = vec2<u32>(a.x << 10u, (fa_hi0 << 10u) | (a.x >> 22u));\n"
        "  let fb = u64_shr_jam(vec2<u32>(b.x << 10u, (fb_hi0 << 10u) | (b.x >> 22u)), d);\n"
        "  var fz = select(u64_sub(fa, fb), u64_add(fa, fb), same);\n"
        "  if ((fz.x | fz.y) == 0u) { return vec2<u32>(0u, 0u); }\n"
        "  var ez = select(i32(ea), 1, ea == 0u);\n"
        "  let lz = u64_clz(fz);\n"
        "  if (lz == 0u) { fz = vec2<u32>((fz.x >> 1u) | (fz.y << 31u) | (fz.x & 1u), fz.y >> 1u); ez = ez + 1; }\n"
        "  else if (lz > 1u) { let s = lz - 1u; fz = u64_shl(fz, s); ez = ez - i32(s); }\n"
        "  return f64_round_pack(nz, ez - 1, fz);\n"
        "}\n"
        "fn f64_sub(a: vec2<u32>, b: vec2<u32>) -> vec2<u32> { return f64_add(a, f64_neg(b)); }\n"
        "fn f64_lt(a: vec2<u32>, b: vec2<u32>) -> bool {\n"
        "  if (f64_is_nan(a) || f64_is_nan(b)) { return false; }\n"
        "  if (f64_is_zero(a) && f64_is_zero(b)) { return false; }\n"
        "  let na = f64_neg_bit(a); let nb = f64_neg_bit(b);\n"
        "  if (na != nb) { return na; }\n"
        "  if (na) { return u64_lt(f64_abs(b), f64_abs(a)); }\n"
        "  return u64_lt(a, b);\n"
        "}\n"
        "fn f64_le(a: vec2<u32>, b: vec2<u32>) -> bool {\n"
        "  if (f64_is_nan(a) || f64_is_nan(b)) { return false; }\n"
        "  return !f64_lt(b, a);\n"
        "}\n"
        "fn f64_min(a: vec2<u32>, b: vec2<u32>) -> vec2<u32> {\n"
        "  if (f64_is_nan(a)) { return b; }\n"
        "  if (f64_is_nan(b)) { return a; }\n"
        "  return select(b, a, f64_lt(a, b));\n"
        "}\n"
        "fn f64_max(a: vec2<u32>, b: vec2<u32>) -> vec2<u32> {\n"
        "  if (f64_is_nan(a)) { return b; }\n"
        "  if (f64_is_nan(b)) { return a; }\n"
        "  return select(a, b, f64_lt(a, b));\n"
        "}\n"
        "fn f64_clamp(x: vec2<u32>, lo: vec2<u32>, hi: vec2<u32>) -> vec2<u32> {\n"
        "  return f64_min(hi, f64_max(lo, x));\n"
        "}\n"
    );
    swbuf_cat(out,
        "struct Norm64 { sig: vec2<u32>, e: i32 };\n"
        "fn f64_norm(a: vec2<u32>) -> Norm64 {\n"
        "  let ea = f64_exp(a); var f = f64_frac(a);\n"
        "  if (ea == 0u) { let s = u64_clz(f) - 11u; return Norm64(u64_shl(f, s), 1 - i32(s)); }\n"
        "  f.y = f.y | 0x100000u; return Norm64(f, i32(ea));\n"
        "}\n"
        "fn f64_mul(a: vec2<u32>, b: vec2<u32>) -> vec2<u32> {\n"
        "  let nz = f64_neg_bit(a) != f64_neg_bit(b);\n"
        "  let ea = f64_exp(a); let eb = f64_exp(b);\n"
        "  if (ea == 0x7FFu || eb == 0x7FFu) {\n"
        "    if (f64_is_nan(a) || f64_is_nan(b)) { return f64_nan(a, b); }\n"
        "    if (ea == 0x7FFu) { if (f64_is_zero(b)) { return f64_qnan(); } return f64_signed(nz, 0x7FF00000u); }\n"
        "    if (f64_is_zero(a)) { return f64_qnan(); }\n"
        "    return f64_signed(nz, 0x7FF00000u);\n"
        "  }\n"
        "  if (f64_is_zero(a) || f64_is_zero(b)) { return f64_signed(nz, 0u); }\n"
        "  let ma = f64_norm(a); let mb = f64_norm(b);\n"
        "  var ez = ma.e + mb.e - 0x3FF;\n"
        "  let a10 = vec2<u32>(ma.sig.x << 10u, (ma.sig.y << 10u) | (ma.sig.x >> 22u));\n"
        "  let b11 = vec2<u32>(mb.sig.x << 11u, (mb.sig.y << 11u) | (mb.sig.x >> 21u));\n"
        "  let prod = mul64(a10, b11);\n"
        "  var fz = prod.hi;\n"
        "  if (!u64_zero(prod.lo)) { fz.x = fz.x | 1u; }\n"
        "  if (fz.y < 0x40000000u) { ez = ez - 1; fz = vec2<u32>(fz.x << 1u, (fz.y << 1u) | (fz.x >> 31u)); }\n"
        "  return f64_round_pack(nz, ez, fz);\n"
        "}\n"
        "fn f64_div(a: vec2<u32>, b: vec2<u32>) -> vec2<u32> {\n"
        "  let nz = f64_neg_bit(a) != f64_neg_bit(b);\n"
        "  let ea = f64_exp(a); let eb = f64_exp(b);\n"
        "  if (ea == 0x7FFu || eb == 0x7FFu) {\n"
        "    if (f64_is_nan(a) || f64_is_nan(b)) { return f64_nan(a, b); }\n"
        "    if (ea == 0x7FFu) { if (eb == 0x7FFu) { return f64_qnan(); } return f64_signed(nz, 0x7FF00000u); }\n"
        "    return f64_signed(nz, 0u);\n"
        "  }\n"
        "  if (f64_is_zero(b)) { if (f64_is_zero(a)) { return f64_qnan(); } return f64_signed(nz, 0x7FF00000u); }\n"
        "  if (f64_is_zero(a)) { return f64_signed(nz, 0u); }\n"
        "  let ma = f64_norm(a); let mb = f64_norm(b);\n"
        "  var ez = ma.e - mb.e + 0x3FE;\n"
        "  var A = ma.sig; let B = mb.sig;\n"
        "  if (u64_lt(A, B)) { ez = ez - 1; A = vec2<u32>(A.x << 1u, (A.y << 1u) | (A.x >> 31u)); }\n"
        "  let B63 = vec2<u32>(B.x << 11u, (B.y << 11u) | (B.x >> 21u));\n"
        "  let b24 = (B.y << 3u) | (B.x >> 29u);\n"
        "  let rf = 1.0 / (f32(b24) * 1.1920928955078125e-7);\n"
        "  let r31 = u32(clamp(rf * 2147483648.0, 1073741824.0, 2147483648.0));\n"
        "  var x = vec2<u32>(r31 << 31u, r31 >> 1u);\n"
        "  for (var it = 0u; it < 2u; it = it + 1u) {\n"
        "    let p = mul64(B63, x).hi;\n"
        "    let e_nr = u64_sub(vec2<u32>(0u, 0x40000000u), p);\n"
        "    let nx = mul64(x, e_nr).hi;\n"
        "    x = vec2<u32>(nx.x << 3u, (nx.y << 3u) | (nx.x >> 29u));\n"
        "  }\n"
        "  let A62 = vec2<u32>(A.x << 10u, (A.y << 10u) | (A.x >> 22u));\n"
        "  let q60 = mul64(A62, x).hi;\n"
        "  var q = vec2<u32>((q60.x >> 7u) | (q60.y << 25u), q60.y >> 7u);\n"
        "  let A_hi = vec2<u32>((A.x >> 11u) | (A.y << 21u), A.y >> 11u);\n"
        "  let A_lo = vec2<u32>(0u, A.x << 21u);\n"
        "  var pr = mul64(q, B);\n"
        "  while (u64_lt(A_hi, pr.hi) || (A_hi.x == pr.hi.x && A_hi.y == pr.hi.y && u64_lt(A_lo, pr.lo))) {\n"
        "    q = u64_sub(q, vec2<u32>(1u, 0u));\n"
        "    let br = select(0u, 1u, u64_lt(pr.lo, B));\n"
        "    pr.lo = u64_sub(pr.lo, B);\n"
        "    pr.hi = u64_sub(pr.hi, vec2<u32>(br, 0u));\n"
        "  }\n"
        "  let b0 = select(0u, 1u, u64_lt(A_lo, pr.lo));\n"
        "  var r_lo = u64_sub(A_lo, pr.lo);\n"
        "  var r_hi = u64_sub(u64_sub(A_hi, pr.hi), vec2<u32>(b0, 0u));\n"
        "  while (!u64_zero(r_hi) || !u64_lt(r_lo, B)) {\n"
        "    q = u64_add(q, vec2<u32>(1u, 0u));\n"
        "    let br = select(0u, 1u, u64_lt(r_lo, B));\n"
        "    r_lo = u64_sub(r_lo, B);\n"
        "    r_hi = u64_sub(r_hi, vec2<u32>(br, 0u));\n"
        "  }\n"
        "  let sig = vec2<u32>((q.x << 9u) | select(0u, 1u, !u64_zero(r_lo)), (q.y << 9u) | (q.x >> 23u));\n"
        "  return f64_round_pack(nz, ez, sig);\n"
        "}\n"
        "fn f32_to_f64(x: f32) -> vec2<u32> {\n"
        "  let u = bitcast<u32>(x);\n"
        "  let sign = u & 0x80000000u;\n"
        "  let exp32 = (u >> 23u) & 0xFFu;\n"
        "  var frac = u & 0x7FFFFFu;\n"
        "  if (exp32 == 0u) {\n"
        "    if (frac == 0u) { return vec2<u32>(0u, sign); }\n"
        "    let lz = countLeadingZeros(frac) - 8u;\n"
        "    frac = (frac << lz) & 0x7FFFFFu;\n"
        "    let exp64 = (1023u - 126u) - lz;\n"
        "    return vec2<u32>(frac << 29u, sign | (exp64 << 20u) | (frac >> 3u));\n"
        "  }\n"
        "  if (exp32 == 0xFFu) { return vec2<u32>(frac << 29u, sign | 0x7FF00000u | (frac >> 3u)); }\n"
        "  let exp64 = exp32 + (1023u - 127u);\n"
        "  return vec2<u32>(frac << 29u, sign | (exp64 << 20u) | (frac >> 3u));\n"
        "}\n"
        "fn f32_mul_to_f64(a: f32, b: f32) -> vec2<u32> {\n"
        "  let ua = bitcast<u32>(a); let ub = bitcast<u32>(b);\n"
        "  let ea = (ua >> 23u) & 0xFFu; let eb = (ub >> 23u) & 0xFFu;\n"
        "  if (ea == 0u || eb == 0u || ea == 0xFFu || eb == 0xFFu) {\n"
        "    return f64_mul(f32_to_f64(a), f32_to_f64(b));\n"
        "  }\n"
        "  let sign = (ua ^ ub) & 0x80000000u;\n"
        "  let sa = (ua & 0x7FFFFFu) | 0x800000u;\n"
        "  let sb = (ub & 0x7FFFFFu) | 0x800000u;\n"
        "  let p = mul32(sa, sb);\n"
        "  let hi_bit = (p.y >> 15u) & 1u;\n"
        "  let exp64 = ea + eb + 769u + hi_bit;\n"
        "  let sh = 6u - hi_bit;\n"
        "  let hi = ((p.y << sh) | (p.x >> (32u - sh))) & 0xFFFFFu;\n"
        "  return vec2<u32>(p.x << sh, sign | (exp64 << 20u) | hi);\n"
        "}\n"
        "fn f64_to_f32(a: vec2<u32>) -> f32 {\n"
        "  let sign = a.y & 0x80000000u;\n"
        "  let exp64 = (a.y >> 20u) & 0x7FFu;\n"
        "  let frac_hi = a.y & 0xFFFFFu;\n"
        "  if (exp64 == 0u) { return bitcast<f32>(sign); }\n"
        "  if (exp64 == 0x7FFu) { return bitcast<f32>(sign | 0x7F800000u | select(0u, 0x400000u, (frac_hi | a.x) != 0u)); }\n"
        "  let e32 = i32(exp64) - (1023 - 127);\n"
        "  if (e32 >= 255) { return bitcast<f32>(sign | 0x7F800000u); }\n"
        "  let sig53 = vec2<u32>(a.x, 0x100000u | frac_hi);\n"
        "  if (e32 <= 0) {\n"
        "    let sh = u32(1 - e32);\n"
        "    if (sh > 25u) { return bitcast<f32>(sign); }\n"
        "    let shifted = u64_shr_jam(sig53, sh);\n"
        "    let q = (shifted.y << 3u) | (shifted.x >> 29u);\n"
        "    let rem = shifted.x & 0x1FFFFFFFu;\n"
        "    let rup = (rem > 0x10000000u) || (rem == 0x10000000u && (q & 1u) != 0u);\n"
        "    return bitcast<f32>(sign | (q + select(0u, 1u, rup)));\n"
        "  }\n"
        "  let sig23 = ((frac_hi << 3u) | (a.x >> 29u)) & 0x7FFFFFu;\n"
        "  let rem29 = a.x & 0x1FFFFFFFu;\n"
        "  let rup = (rem29 > 0x10000000u) || (rem29 == 0x10000000u && (sig23 & 1u) != 0u);\n"
        "  let packed = (u32(e32) << 23u) | sig23;\n"
        "  return bitcast<f32>(sign | (packed + select(0u, 1u, rup)));\n"
        "}\n"
    );
    swbuf_cat(out,
        "fn f64_sqrt(a: vec2<u32>) -> vec2<u32> {\n"
        "  if (f64_is_nan(a)) { return vec2<u32>(a.x, a.y | 0x80000u); }\n"
        "  if (f64_is_zero(a)) { return a; }\n"
        "  if (f64_neg_bit(a)) { return f64_qnan(); }\n"
        "  if (f64_exp(a) == 0x7FFu) { return a; }\n"
        "  let ma = f64_norm(a);\n"
        "  let e_unb = ma.e - 1023;\n"
        "  let odd = (e_unb & 1) != 0;\n"
        "  let e_half = (e_unb - select(0, 1, odd)) / 2;\n"
        "  let m_exp = u32(1023 + select(0, 1, odd));\n"
        "  let m = vec2<u32>(ma.sig.x, (m_exp << 20u) | (ma.sig.y & 0xFFFFFu));\n"
        "  var x = f32_to_f64(sqrt(f64_to_f32(m)));\n"
        "  x = f64_mul(F64_HALF, f64_add(x, f64_div(m, x)));\n"
        "  x = f64_mul(F64_HALF, f64_add(x, f64_div(m, x)));\n"
        "  let sc = vec2<u32>(0u, u32(clamp(e_half + 1023, 1, 2046)) << 20u);\n"
        "  return f64_mul(x, sc);\n"
        "}\n"
        "fn f64_exp_fn(x_in: vec2<u32>) -> vec2<u32> {\n"
        "  if (f64_is_nan(x_in)) { return f64_qnan(); }\n"
        "  let xc = f64_clamp(x_in, F64_MIN_EXP, F64_MAX_EXP);\n"
        "  let ki = i32(floor(f64_to_f32(xc) * 1.44269504 + 0.5));\n"
        "  let kf = f32_to_f64(f32(ki));\n"
        "  let r = f64_sub(f64_sub(xc, f64_mul(kf, F64_LN2_HI)), f64_mul(kf, F64_LN2_LO));\n"
        "  var p = f64_add(F64_C10, f64_mul(r, F64_C11));\n"
        "  p = f64_add(F64_C9, f64_mul(r, p));\n"
        "  p = f64_add(F64_C8, f64_mul(r, p));\n"
        "  p = f64_add(F64_C7, f64_mul(r, p));\n"
        "  p = f64_add(F64_C6, f64_mul(r, p));\n"
        "  p = f64_add(F64_C5, f64_mul(r, p));\n"
        "  p = f64_add(F64_C4, f64_mul(r, p));\n"
        "  p = f64_add(F64_C3, f64_mul(r, p));\n"
        "  p = f64_add(F64_HALF, f64_mul(r, p));\n"
        "  p = f64_add(F64_ONE, f64_mul(r, p));\n"
        "  p = f64_add(F64_ONE, f64_mul(r, p));\n"
        "  let sc = vec2<u32>(0u, u32(clamp(ki + 1023, 1, 2046)) << 20u);\n"
        "  return f64_mul(p, sc);\n"
        "}\n"
        "fn f64_log_fn(a: vec2<u32>) -> vec2<u32> {\n"
        "  if (f64_is_nan(a) || f64_neg_bit(a) || f64_is_zero(a)) { return vec2<u32>(0u, 0xc085e000u); }\n"
        "  let ma = f64_norm(a);\n"
        "  var e = ma.e - 1023;\n"
        "  var m = vec2<u32>(ma.sig.x, (ma.sig.y & 0xFFFFFu) | 0x3FF00000u);\n"
        "  if (f64_lt(F64_SQRT2, m)) { m = f64_mul(m, F64_HALF); e = e + 1; }\n"
        "  let t = f64_div(f64_sub(m, F64_ONE), f64_add(m, F64_ONE));\n"
        "  let t2 = f64_mul(t, t);\n"
        "  var poly = f64_add(F64_L11, f64_mul(t2, F64_L13));\n"
        "  poly = f64_add(F64_L9, f64_mul(t2, poly));\n"
        "  poly = f64_add(F64_L7, f64_mul(t2, poly));\n"
        "  poly = f64_add(F64_L5, f64_mul(t2, poly));\n"
        "  poly = f64_add(F64_L3, f64_mul(t2, poly));\n"
        "  poly = f64_mul(f64_mul(F64_TWO, t), f64_add(F64_ONE, f64_mul(t2, poly)));\n"
        "  return f64_add(poly, f64_mul(f32_to_f64(f32(e)), F64_LN2));\n"
        "}\n"
        "fn f64_pow_fn(x: vec2<u32>, y: vec2<u32>) -> vec2<u32> {\n"
        "  if (f64_is_zero(y)) { return F64_ONE; }\n"
        "  let yf = f64_to_f32(y);\n"
        "  let yi = i32(trunc(yf));\n"
        "  if (abs(yf) <= 64.0 && f64_is_zero(f64_sub(y, f32_to_f64(f32(yi))))) {\n"
        "    var n = abs(yi);\n"
        "    var base = select(x, f64_div(F64_ONE, x), yi < 0);\n"
        "    var acc = F64_ONE;\n"
        "    for (var i = 0; i < 7; i = i + 1) {\n"
        "      if ((n & 1) != 0) { acc = f64_mul(acc, base); }\n"
        "      n = n >> 1;\n"
        "      if (n == 0) { break; }\n"
        "      base = f64_mul(base, base);\n"
        "    }\n"
        "    return acc;\n"
        "  }\n"
        "  return f64_exp_fn(f64_mul(y, f64_log_fn(f64_max(f64_abs(x), vec2<u32>(0u, 0x39b00000u)))));\n"
        "}\n"
        "fn f64_sin_fn(x: vec2<u32>) -> vec2<u32> {\n"
        "  let k = floor(f64_to_f32(f64_mul(x, F64_INV_TWO_PI)) + 0.5);\n"
        "  let r = f64_sub(x, f64_mul(f32_to_f64(k), F64_TWO_PI));\n"
        "  let u = f64_mul(r, F64_QUARTER);\n"
        "  let u2 = f64_mul(u, u);\n"
        "  var sp = f64_sub(F64_C9, f64_mul(u2, F64_C11));\n"
        "  sp = f64_sub(F64_C7, f64_mul(u2, sp));\n"
        "  sp = f64_sub(F64_C5, f64_mul(u2, sp));\n"
        "  sp = f64_sub(F64_C3, f64_mul(u2, sp));\n"
        "  let su = f64_mul(u, f64_sub(F64_ONE, f64_mul(u2, sp)));\n"
        "  var cp = f64_sub(F64_C8, f64_mul(u2, F64_C10));\n"
        "  cp = f64_sub(F64_C6, f64_mul(u2, cp));\n"
        "  cp = f64_sub(F64_C4, f64_mul(u2, cp));\n"
        "  cp = f64_sub(F64_HALF, f64_mul(u2, cp));\n"
        "  let cu = f64_sub(F64_ONE, f64_mul(u2, cp));\n"
        "  let s2 = f64_mul(F64_TWO, f64_mul(su, cu));\n"
        "  let c2 = f64_sub(f64_mul(cu, cu), f64_mul(su, su));\n"
        "  return f64_mul(F64_TWO, f64_mul(s2, c2));\n"
        "}\n"
        "fn f64_cos_fn(x: vec2<u32>) -> vec2<u32> {\n"
        "  let k = floor(f64_to_f32(f64_mul(x, F64_INV_TWO_PI)) + 0.5);\n"
        "  let r = f64_sub(x, f64_mul(f32_to_f64(k), F64_TWO_PI));\n"
        "  let u = f64_mul(r, F64_QUARTER);\n"
        "  let u2 = f64_mul(u, u);\n"
        "  var sp = f64_sub(F64_C9, f64_mul(u2, F64_C11));\n"
        "  sp = f64_sub(F64_C7, f64_mul(u2, sp));\n"
        "  sp = f64_sub(F64_C5, f64_mul(u2, sp));\n"
        "  sp = f64_sub(F64_C3, f64_mul(u2, sp));\n"
        "  let su = f64_mul(u, f64_sub(F64_ONE, f64_mul(u2, sp)));\n"
        "  var cp = f64_sub(F64_C8, f64_mul(u2, F64_C10));\n"
        "  cp = f64_sub(F64_C6, f64_mul(u2, cp));\n"
        "  cp = f64_sub(F64_C4, f64_mul(u2, cp));\n"
        "  cp = f64_sub(F64_HALF, f64_mul(u2, cp));\n"
        "  let cu = f64_sub(F64_ONE, f64_mul(u2, cp));\n"
        "  let s2 = f64_mul(F64_TWO, f64_mul(su, cu));\n"
        "  let c2 = f64_sub(f64_mul(cu, cu), f64_mul(su, su));\n"
        "  return f64_sub(f64_mul(c2, c2), f64_mul(s2, s2));\n"
        "}\n\n"
    );
}

/* ============================================================================
 * Backend 1: WebGPU WGSL (`f32` fast + 53-bit IEEE-754 `sf64` exact)
 * ========================================================================== */

static EshkolWgslStatus sw_emit_wgsl_laws(const EshkolSwKernelSpec* spec, int use_sf64, EshkolWgslBuf* out) {
    EshkolWgslStatus st = EWGSL_OK;

    if (use_sf64) {
        swbuf_cat(out, "fn sw_arrhenius_rate_f64(T_k: vec2<u32>, A_rxn: vec2<u32>, Ea_R: vec2<u32>) -> vec2<u32> {\n  return ");
        st = sw_emit_wgsl_expr_sf64_depth(spec->arrhenius_rate_expr, out, 0);
        if (st != EWGSL_OK) return st;

        swbuf_cat(out, ";\n}\nfn sw_water_tait_pressure_f64(J: vec2<u32>, K_w: vec2<u32>) -> vec2<u32> {\n  return ");
        st = sw_emit_wgsl_expr_sf64_depth(spec->water_tait_expr, out, 0);
        if (st != EWGSL_OK) return st;

        swbuf_cat(out, ";\n}\nfn sw_sodium_iso_pressure_f64(J: vec2<u32>, K_na: vec2<u32>) -> vec2<u32> {\n  return ");
        st = sw_emit_wgsl_expr_sf64_depth(spec->sodium_iso_expr, out, 0);
        if (st != EWGSL_OK) return st;

        swbuf_cat(out, ";\n}\nfn sw_sodium_iso_dp_dj_f64(J: vec2<u32>, K_na: vec2<u32>) -> vec2<u32> {\n  return ");
        st = sw_emit_wgsl_expr_sf64_depth(spec->sodium_iso_dp_dj_expr, out, 0);
        if (st != EWGSL_OK) return st;

        swbuf_cat(out, ";\n}\nfn sw_gas_ideal_pressure_f64(rho_g: vec2<u32>, R_spec: vec2<u32>, T_k: vec2<u32>) -> vec2<u32> {\n  return ");
        st = sw_emit_wgsl_expr_sf64_depth(spec->gas_ideal_expr, out, 0);
        if (st != EWGSL_OK) return st;

        swbuf_cat(out, ";\n}\nfn sw_gas_ideal_dp_drho_f64(rho_g: vec2<u32>, R_spec: vec2<u32>, T_k: vec2<u32>) -> vec2<u32> {\n  return ");
        st = sw_emit_wgsl_expr_sf64_depth(spec->gas_ideal_dp_drho_expr, out, 0);
        if (st != EWGSL_OK) return st;

        swbuf_cat(out, ";\n}\nfn sw_thermal_diffusivity_f64(k_th: vec2<u32>, rho: vec2<u32>, cp: vec2<u32>) -> vec2<u32> {\n  return ");
        st = sw_emit_wgsl_expr_sf64_depth(spec->thermal_diff_expr, out, 0);
        if (st != EWGSL_OK) return st;

        swbuf_cat(out, ";\n}\nfn sw_h2_flare_rate_f64(T_k: vec2<u32>, T_ign: vec2<u32>, A_flare: vec2<u32>) -> vec2<u32> {\n  return ");
        st = sw_emit_wgsl_expr_sf64_depth(spec->h2_flare_expr, out, 0);
        if (st != EWGSL_OK) return st;

        swbuf_cat(out,
            ";\n}\n"
            "fn sw_arrhenius_rate(T_k: f32, A_rxn: f32, Ea_R: f32) -> f32 { return f64_to_f32(sw_arrhenius_rate_f64(f32_to_f64(T_k), f32_to_f64(A_rxn), f32_to_f64(Ea_R))); }\n"
            "fn sw_water_tait_pressure(J: f32, K_w: f32) -> f32 { return f64_to_f32(sw_water_tait_pressure_f64(f32_to_f64(J), f32_to_f64(K_w))); }\n"
            "fn sw_sodium_iso_pressure(J: f32, K_na: f32) -> f32 { return f64_to_f32(sw_sodium_iso_pressure_f64(f32_to_f64(J), f32_to_f64(K_na))); }\n"
            "fn sw_sodium_iso_dp_dj(J: f32, K_na: f32) -> f32 { return f64_to_f32(sw_sodium_iso_dp_dj_f64(f32_to_f64(J), f32_to_f64(K_na))); }\n"
            "fn sw_gas_ideal_pressure(rho_g: f32, R_spec: f32, T_k: f32) -> f32 { return f64_to_f32(sw_gas_ideal_pressure_f64(f32_to_f64(rho_g), f32_to_f64(R_spec), f32_to_f64(T_k))); }\n"
            "fn sw_gas_ideal_dp_drho(rho_g: f32, R_spec: f32, T_k: f32) -> f32 { return f64_to_f32(sw_gas_ideal_dp_drho_f64(f32_to_f64(rho_g), f32_to_f64(R_spec), f32_to_f64(T_k))); }\n"
            "fn sw_thermal_diffusivity(k_th: f32, rho: f32, cp: f32) -> f32 { return f64_to_f32(sw_thermal_diffusivity_f64(f32_to_f64(k_th), f32_to_f64(rho), f32_to_f64(cp))); }\n"
            "fn sw_h2_flare_rate(T_k: f32, T_ign: f32, A_flare: f32) -> f32 { return f64_to_f32(sw_h2_flare_rate_f64(f32_to_f64(T_k), f32_to_f64(T_ign), f32_to_f64(A_flare))); }\n\n"
        );
        return out->oom ? EWGSL_ERR_ALLOC : EWGSL_OK;
    }

    swbuf_cat(out, "fn sw_arrhenius_rate(T_k: f32, A_rxn: f32, Ea_R: f32) -> f32 {\n  return ");
    st = sw_emit_wgsl_expr_f32_depth(spec->arrhenius_rate_expr, out, 0);
    if (st != EWGSL_OK) return st;

    swbuf_cat(out, ";\n}\nfn sw_water_tait_pressure(J: f32, K_w: f32) -> f32 {\n  return ");
    st = sw_emit_wgsl_expr_f32_depth(spec->water_tait_expr, out, 0);
    if (st != EWGSL_OK) return st;

    swbuf_cat(out, ";\n}\nfn sw_sodium_iso_pressure(J: f32, K_na: f32) -> f32 {\n  return ");
    st = sw_emit_wgsl_expr_f32_depth(spec->sodium_iso_expr, out, 0);
    if (st != EWGSL_OK) return st;

    swbuf_cat(out, ";\n}\nfn sw_sodium_iso_dp_dj(J: f32, K_na: f32) -> f32 {\n  return ");
    st = sw_emit_wgsl_expr_f32_depth(spec->sodium_iso_dp_dj_expr, out, 0);
    if (st != EWGSL_OK) return st;

    swbuf_cat(out, ";\n}\nfn sw_gas_ideal_pressure(rho_g: f32, R_spec: f32, T_k: f32) -> f32 {\n  return ");
    st = sw_emit_wgsl_expr_f32_depth(spec->gas_ideal_expr, out, 0);
    if (st != EWGSL_OK) return st;

    swbuf_cat(out, ";\n}\nfn sw_gas_ideal_dp_drho(rho_g: f32, R_spec: f32, T_k: f32) -> f32 {\n  return ");
    st = sw_emit_wgsl_expr_f32_depth(spec->gas_ideal_dp_drho_expr, out, 0);
    if (st != EWGSL_OK) return st;

    swbuf_cat(out, ";\n}\nfn sw_thermal_diffusivity(k_th: f32, rho: f32, cp: f32) -> f32 {\n  return ");
    st = sw_emit_wgsl_expr_f32_depth(spec->thermal_diff_expr, out, 0);
    if (st != EWGSL_OK) return st;

    swbuf_cat(out, ";\n}\nfn sw_h2_flare_rate(T_k: f32, T_ign: f32, A_flare: f32) -> f32 {\n  return ");
    st = sw_emit_wgsl_expr_f32_depth(spec->h2_flare_expr, out, 0);
    if (st != EWGSL_OK) return st;

    swbuf_cat(out, ";\n}\n\n");
    return out->oom ? EWGSL_ERR_ALLOC : EWGSL_OK;
}

EshkolWgslStatus eshkol_emit_sw_wgsl(const EshkolSwKernelSpec* spec, EshkolWgslBuf* out) {
    if (!sw_spec_valid(spec) || !out) return EWGSL_ERR_INVALID_ARG;
    const int use_sf64 = (spec->precision == ESW_PREC_SF64);
    const int do_sort = spec->enable_cell_sort ? 1 : 0;

    swbuf_cat(out,
        "// ============================================================================\n"
        "// ULG 2.0 Phase 10A — Multi-Material Reacting Sodium-Water Solver (WGSL)\n"
        "// Zero-CAS Active-Grid SoA, <= 7 Storage Buffers/Stage, Bitwise Deterministic,\n"
        "// Exact NIST-JANAF SRD 69 Stoichiometry (2 Na + 2 H2O -> 2 NaOH + H2).\n"
        "// ============================================================================\n\n"
    );
    if (use_sf64) sw_emit_wgsl_sf64_prelude(out);

    swbuf_cat(out,
        "struct SwParams {\n"
        "  u0: vec4<u32>,\n"
        "  u1: vec4<f32>,\n"
        "  u2: vec4<f32>,\n"
        "  u3: vec4<f32>,\n"
        "  u4: vec4<f32>,\n"
        "  u5: vec4<f32>,\n"
        "  u6: vec4<f32>,\n"
        "  u7: vec4<u32>,\n"
        "};\n\n"
        "const SW_M_NA: f32 = 0.02298977;\n"
        "const SW_M_H2O: f32 = 0.01801528;\n"
        "const SW_M_NAOH: f32 = 0.03999711;\n"
        "const SW_M_H2: f32 = 0.00201588;\n"
        "const SW_M_RXN: f32 = 0.08201010;\n"
        "const SW_R_H2: f32 = 0.024580875;\n"
        "const SW_RATIO_NA_W: f32 = 1.276126155;\n"
        "const SW_RATIO_W_NA: f32 = 0.783621585;\n"
        "const SW_CP_NA: f32 = 1230.0;\n"
        "const SW_CP_H2O: f32 = 4184.0;\n"
        "const SW_CP_NAOH: f32 = 1490.0;\n"
        "const SW_CP_H2: f32 = 14304.0;\n"
        "const SW_T_IGN_H2: f32 = 820.0;\n"
        "const SW_H2_LHV: f32 = 1.2e8;\n\n"
        "fn sw_is_nonfinite(x: f32) -> bool { return (bitcast<u32>(x) & 0x7F800000u) == 0x7F800000u; }\n"
        "fn sw_t_ign_h2(u7_y: u32) -> f32 {\n"
        "  if (u7_y == 0u) { return SW_T_IGN_H2; }\n"
        "  let v = bitcast<f32>(u7_y);\n"
        "  if (sw_is_nonfinite(v) || !(v > 0.0)) { return SW_T_IGN_H2; }\n"
        "  return clamp(v, 200.0, 4500.0);\n"
        "}\n"
        "fn sw_pow_safe(b: f32, e: f32) -> f32 {\n"
        "  if (e == 0.0) { return 1.0; }\n"
        "  let ei = i32(trunc(e));\n"
        "  if (abs(e) <= 16.0 && f32(ei) == e) {\n"
        "    var n = abs(ei);\n"
        "    var base = select(b, 1.0 / b, ei < 0);\n"
        "    var acc = 1.0;\n"
        "    for (var i = 0; i < 5; i = i + 1) {\n"
        "      if ((n & 1) != 0) { acc = acc * base; }\n"
        "      n = n >> 1;\n"
        "      if (n == 0) { break; }\n"
        "      base = base * base;\n"
        "    }\n"
        "    return acc;\n"
        "  }\n"
        "  return pow(max(abs(b), 1.0e-30), e);\n"
        "}\n\n"
    );

    EshkolWgslStatus st = sw_emit_wgsl_laws(spec, use_sf64, out);
    if (st != EWGSL_OK) return st;

    swbuf_cat(out,
        "fn sw_bspline_w(f: f32) -> vec3<f32> {\n"
        "  let a = 1.5 - f; let b = f - 1.0; let c = f - 0.5;\n"
        "  return vec3<f32>(0.5 * a * a, 0.75 - b * b, 0.5 * c * c);\n"
        "}\n"
        "fn sw_mat3_det(m: mat3x3<f32>) -> f32 { return dot(m[0], cross(m[1], m[2])); }\n"
        "fn sw_species_cp(sp: vec4<f32>) -> f32 {\n"
        "  return max(1.0e-6, sp.x * SW_CP_NA + sp.y * SW_CP_H2O + sp.z * SW_CP_NAOH + sp.w * SW_CP_H2);\n"
        "}\n"
        "fn sw_node_conductance(m_u: f32, C_u: f32, k_scale: f32, inv_dx: f32) -> f32 {\n"
        "  let rho_s = max(m_u * inv_dx * inv_dx * inv_dx, 10.0);\n"
        "  let cp_s = max(C_u / max(m_u, 1.0e-12), 200.0);\n"
        "  let alpha_u = sw_thermal_diffusivity(8.0 * k_scale, rho_s, cp_s);\n"
        "  return max(0.0, alpha_u * rho_s * cp_s / max(inv_dx, 1.0e-6));\n"
        "}\n"
        "fn sw_invert_enthalpy(H_in: f32, sp: vec4<f32>, t_melt: f32, l_fus: f32, t_boil: f32, l_vap: f32) -> vec4<f32> {\n"
        "  let cp = sw_species_cp(sp);\n"
        "  let q_fus = sp.x * l_fus;\n"
        "  let q_vap = sp.y * l_vap;\n"
        "  let h_min = cp * 200.0;\n"
        "  let h_melt_lo = cp * t_melt;\n"
        "  let h_melt_hi = h_melt_lo + q_fus;\n"
        "  let h_boil_lo = h_melt_hi + cp * (t_boil - t_melt);\n"
        "  let h_boil_hi = h_boil_lo + q_vap;\n"
        "  let h_max = h_boil_hi + cp * (4500.0 - t_boil);\n"
        "  let H = clamp(H_in, h_min, h_max);\n"
        "  var T = 293.15; var am = 0.0; var av = 0.0;\n"
        "  if (H <= h_melt_lo) {\n"
        "    T = H / cp; am = 0.0; av = 0.0;\n"
        "  } else if (H <= h_melt_hi) {\n"
        "    T = t_melt; am = select(1.0, clamp((H - h_melt_lo) / max(q_fus, 1.0e-9), 0.0, 1.0), q_fus > 1.0e-9); av = 0.0;\n"
        "  } else if (H <= h_boil_lo) {\n"
        "    T = t_melt + (H - h_melt_hi) / cp; am = 1.0; av = 0.0;\n"
        "  } else if (H <= h_boil_hi) {\n"
        "    T = t_boil; am = 1.0; av = select(1.0, clamp((H - h_boil_lo) / max(q_vap, 1.0e-9), 0.0, 1.0), q_vap > 1.0e-9);\n"
        "  } else {\n"
        "    T = t_boil + (H - h_boil_hi) / cp; am = 1.0; av = 1.0;\n"
        "  }\n"
        "  return vec4<f32>(clamp(T, 200.0, 4500.0), am, av, H);\n"
        "}\n"
    );
    if (use_sf64) {
        swbuf_cat(out,
            "fn sw_species_cp_f64(na: vec2<u32>, w: vec2<u32>, naoh: vec2<u32>, h2: vec2<u32>) -> vec2<u32> {\n"
            "  let s0 = f64_add(f64_mul(na, F64_CP_NA), f64_mul(w, F64_CP_H2O));\n"
            "  let s1 = f64_add(f64_mul(naoh, F64_CP_NAOH), f64_mul(h2, F64_CP_H2));\n"
            "  return f64_max(F64_EPS6, f64_add(s0, s1));\n"
            "}\n"
            "fn sw_node_conductance_f64(m_u: vec2<u32>, C_u: vec2<u32>, k_scale: vec2<u32>, inv_dx: vec2<u32>) -> vec2<u32> {\n"
            "  let inv_dx2 = f64_mul(inv_dx, inv_dx);\n"
            "  let rho_s = f64_max(f64_mul(m_u, f64_mul(inv_dx2, inv_dx)), F64_10P0);\n"
            "  let cp_s = f64_max(f64_div(C_u, f64_max(m_u, F64_EPS12)), F64_T_MIN);\n"
            "  let alpha_u = sw_thermal_diffusivity_f64(f64_mul(F64_8P0, k_scale), rho_s, cp_s);\n"
            "  return f64_max(F64_ZERO, f64_div(f64_mul(alpha_u, f64_mul(rho_s, cp_s)), f64_max(inv_dx, F64_EPS6)));\n"
            "}\n"
            "struct SwTherm64 { T: vec2<u32>, am: vec2<u32>, av: vec2<u32>, H: vec2<u32> };\n"
            "fn sw_invert_enthalpy_f64(\n"
            "    H_in: vec2<u32>, na: vec2<u32>, w: vec2<u32>, naoh: vec2<u32>, h2: vec2<u32>,\n"
            "    t_melt: vec2<u32>, l_fus: vec2<u32>, t_boil: vec2<u32>, l_vap: vec2<u32>\n"
            ") -> SwTherm64 {\n"
            "  let cp = sw_species_cp_f64(na, w, naoh, h2);\n"
            "  let q_fus = f64_mul(na, l_fus);\n"
            "  let q_vap = f64_mul(w, l_vap);\n"
            "  let h_min = f64_mul(cp, F64_T_MIN);\n"
            "  let h_mlo = f64_mul(cp, t_melt);\n"
            "  let h_mhi = f64_add(h_mlo, q_fus);\n"
            "  let h_blo = f64_add(h_mhi, f64_mul(cp, f64_sub(t_boil, t_melt)));\n"
            "  let h_bhi = f64_add(h_blo, q_vap);\n"
            "  let h_max = f64_add(h_bhi, f64_mul(cp, f64_sub(F64_T_MAX, t_boil)));\n"
            "  let H = f64_clamp(H_in, h_min, h_max);\n"
            "  var T = f32_to_f64(293.15); var am = F64_ZERO; var av = F64_ZERO;\n"
            "  if (f64_le(H, h_mlo)) {\n"
            "    T = f64_div(H, cp);\n"
            "  } else if (f64_le(H, h_mhi)) {\n"
            "    T = t_melt;\n"
            "    if (f64_lt(F64_EPS9, q_fus)) { am = f64_clamp(f64_div(f64_sub(H, h_mlo), q_fus), F64_ZERO, F64_ONE); } else { am = F64_ONE; }\n"
            "  } else if (f64_le(H, h_blo)) {\n"
            "    T = f64_add(t_melt, f64_div(f64_sub(H, h_mhi), cp)); am = F64_ONE;\n"
            "  } else if (f64_le(H, h_bhi)) {\n"
            "    T = t_boil; am = F64_ONE;\n"
            "    if (f64_lt(F64_EPS9, q_vap)) { av = f64_clamp(f64_div(f64_sub(H, h_blo), q_vap), F64_ZERO, F64_ONE); } else { av = F64_ONE; }\n"
            "  } else {\n"
            "    T = f64_add(t_boil, f64_div(f64_sub(H, h_bhi), cp)); am = F64_ONE; av = F64_ONE;\n"
            "  }\n"
            "  return SwTherm64(f64_clamp(T, F64_T_MIN, F64_T_MAX), am, av, H);\n"
            "}\n"
            "fn sw_eval_intra_rxn_f64(M_Na: vec2<u32>, M_H2O: vec2<u32>, T_rxn: vec2<u32>, A_eff: vec2<u32>, Ea_R: vec2<u32>, dt: vec2<u32>) -> vec2<u32> {\n"
            "  if (!f64_lt(F64_EPS9, M_Na) || !f64_lt(F64_EPS9, M_H2O)) { return F64_ZERO; }\n"
            "  let k_arr = sw_arrhenius_rate_f64(T_rxn, A_eff, Ea_R);\n"
            "  let geom = f64_div(f64_mul(F64_TWO, f64_min(M_Na, M_H2O)), f64_max(f64_add(M_Na, M_H2O), F64_EPS9));\n"
            "  let xi_na = f64_div(M_Na, F64_2M_NA);\n"
            "  let xi_w = f64_div(M_H2O, F64_2M_H2O);\n"
            "  let xi_max = f64_min(xi_na, xi_w);\n"
            "  let xi_cand = f64_clamp(f64_mul(f64_mul(xi_max, k_arr), f64_mul(geom, dt)), F64_ZERO, f64_mul(F64_HALF, xi_max));\n"
            "  let f_na_c = f64_div(f64_mul(F64_2M_NA, xi_cand), M_Na);\n"
            "  let f_w_c = f64_div(f64_mul(F64_2M_H2O, xi_cand), M_H2O);\n"
            "  if (f64_is_nan(xi_cand) || f64_lt(f_na_c, F64_EPS5) || f64_lt(f_w_c, F64_EPS5)) { return F64_ZERO; }\n"
            "  return xi_cand;\n"
            "}\n"
            "fn sw_eval_face_rxn_f64(\n"
            "    M_Na_rem_src: vec2<u32>, M_H2O_rem_dst: vec2<u32>, T_src: vec2<u32>, T_dst: vec2<u32>,\n"
            "    M_Na_tot_src: vec2<u32>, M_H2O_tot_dst: vec2<u32>, A_eff: vec2<u32>, Ea_R: vec2<u32>, dt: vec2<u32>\n"
            ") -> vec2<u32> {\n"
            "  if (!f64_lt(F64_EPS9, M_Na_rem_src) || !f64_lt(F64_EPS9, M_H2O_rem_dst)) { return F64_ZERO; }\n"
            "  let T_face = f64_clamp(f64_mul(F64_HALF, f64_add(T_src, T_dst)), F64_T_MIN, F64_T_MAX);\n"
            "  let xi_na = f64_div(M_Na_rem_src, F64_2M_NA);\n"
            "  let xi_w = f64_div(M_H2O_rem_dst, F64_2M_H2O);\n"
            "  let xi_rem = f64_min(xi_na, xi_w);\n"
            "  let xi_cap = f64_mul(F64_1_12, xi_rem);\n"
            "  let k_arr = sw_arrhenius_rate_f64(T_face, A_eff, Ea_R);\n"
            "  let geom = f64_div(f64_mul(F64_TWO, f64_min(M_Na_rem_src, M_H2O_rem_dst)), f64_max(f64_add(M_Na_rem_src, M_H2O_rem_dst), F64_EPS9));\n"
            "  let xi_cand = f64_clamp(f64_mul(f64_mul(xi_rem, k_arr), f64_mul(geom, dt)), F64_ZERO, xi_cap);\n"
            "  if (f64_is_nan(xi_cand) ||\n"
            "      f64_lt(f64_mul(F64_2M_NA, xi_cand), f64_mul(F64_EPS5, M_Na_tot_src)) ||\n"
            "      f64_lt(f64_mul(F64_2M_H2O, xi_cand), f64_mul(F64_EPS5, M_H2O_tot_dst))) { return F64_ZERO; }\n"
            "  return xi_cand;\n"
            "}\n"
        );
    } else {
        swbuf_cat(out,
            "fn sw_eval_intra_rxn(M_Na: f32, M_H2O: f32, T_rxn: f32, A_eff: f32, Ea_R: f32, dt: f32) -> f32 {\n"
            "  if (!(M_Na > 1.0e-9) || !(M_H2O > 1.0e-9)) { return 0.0; }\n"
            "  let k_arr = sw_arrhenius_rate(T_rxn, A_eff, Ea_R);\n"
            "  let geom = (2.0 * min(M_Na, M_H2O)) / max(M_Na + M_H2O, 1.0e-9);\n"
            "  let xi_na = M_Na / (2.0 * SW_M_NA);\n"
            "  let xi_w = M_H2O / (2.0 * SW_M_H2O);\n"
            "  let xi_max = min(xi_na, xi_w);\n"
            "  let xi_cand = clamp(xi_max * k_arr * geom * dt, 0.0, 0.5 * xi_max);\n"
            "  let f_na_c = (2.0 * SW_M_NA * xi_cand) / M_Na;\n"
            "  let f_w_c = (2.0 * SW_M_H2O * xi_cand) / M_H2O;\n"
            "  if (!(f_na_c >= 1.0e-5) || !(f_w_c >= 1.0e-5)) { return 0.0; }\n"
            "  return xi_cand;\n"
            "}\n"
            "fn sw_eval_face_rxn(\n"
            "    M_Na_rem_src: f32, M_H2O_rem_dst: f32, T_src: f32, T_dst: f32,\n"
            "    M_Na_tot_src: f32, M_H2O_tot_dst: f32, A_eff: f32, Ea_R: f32, dt: f32\n"
            ") -> f32 {\n"
            "  if (!(M_Na_rem_src > 1.0e-9) || !(M_H2O_rem_dst > 1.0e-9)) { return 0.0; }\n"
            "  let T_face = clamp(0.5 * (T_src + T_dst), 200.0, 4500.0);\n"
            "  let xi_na = M_Na_rem_src / (2.0 * SW_M_NA);\n"
            "  let xi_w = M_H2O_rem_dst / (2.0 * SW_M_H2O);\n"
            "  let xi_rem = min(xi_na, xi_w);\n"
            "  let xi_cap = 0.08333333 * xi_rem;\n"
            "  let k_arr = sw_arrhenius_rate(T_face, A_eff, Ea_R);\n"
            "  let geom = (2.0 * min(M_Na_rem_src, M_H2O_rem_dst)) / max(M_Na_rem_src + M_H2O_rem_dst, 1.0e-9);\n"
            "  let xi_cand = clamp(xi_rem * k_arr * geom * dt, 0.0, xi_cap);\n"
            "  if (!((2.0 * SW_M_NA * xi_cand) >= 1.0e-5 * M_Na_tot_src) ||\n"
            "      !((2.0 * SW_M_H2O * xi_cand) >= 1.0e-5 * M_H2O_tot_dst)) { return 0.0; }\n"
            "  return xi_cand;\n"
            "}\n"
        );
    }
    swbuf_cat(out,
        "fn sw_compute_vis_rgba(sp: vec4<f32>, m_tot: f32, T_p: f32, am: f32, av: f32, q_rxn: f32) -> vec4<f32> {\n"
        "  let inv_m = 1.0 / max(m_tot, 1.0e-9);\n"
        "  let f_na = sp.x * inv_m; let f_h2o = sp.y * inv_m; let f_naoh = sp.z * inv_m; let f_h2 = sp.w * inv_m;\n"
        "  let col_na = mix(vec3<f32>(0.84, 0.86, 0.90), vec3<f32>(0.94, 0.88, 0.78), am);\n"
        "  let col_h2o = mix(vec3<f32>(0.08, 0.42, 0.78), vec3<f32>(0.80, 0.94, 1.00), av);\n"
        "  let col_naoh = vec3<f32>(0.92, 0.94, 0.96);\n"
        "  let col_h2 = vec3<f32>(0.65, 0.96, 1.00);\n"
        "  var col = col_na * f_na + col_h2o * f_h2o + col_naoh * f_naoh + col_h2 * f_h2;\n"
        "  let w_h2_vis = clamp(f_h2 * 30.0, 0.0, 0.85);\n"
        "  col = mix(col, col_h2, w_h2_vis);\n"
        "  let g_th = clamp((T_p - 460.0) / 720.0, 0.0, 1.0);\n"
        "  let g_rxn = clamp(q_rxn / max(m_tot * 1.5e5, 1.0), 0.0, 1.0);\n"
        "  let em = clamp(max(g_th, g_rxn), 0.0, 1.0);\n"
        "  let bb_lo = vec3<f32>(1.0, 0.36, 0.06);\n"
        "  let bb_mid = vec3<f32>(1.0, 0.78, 0.24);\n"
        "  let bb_hi = vec3<f32>(1.0, 0.97, 0.88);\n"
        "  let bb = select(mix(bb_mid, bb_hi, (em - 0.5) * 2.0), mix(bb_lo, bb_mid, em * 2.0), em < 0.5);\n"
        "  col = mix(col, bb, em);\n"
        "  return vec4<f32>(col, em);\n"
        "}\n\n"
    );

    /* Module 0: sw_cell_clear (4 storage buffers) */
    swbuf_cat(out,
        "// === MODULE: sw_cell_clear ===\n"
        "@group(0) @binding(0) var<uniform> sw: SwParams;\n"
        "@group(0) @binding(1) var<storage, read_write> cell_counts: array<u32>;\n"
        "@group(0) @binding(2) var<storage, read_write> active_meta: array<u32>;\n"
        "@group(0) @binding(3) var<storage, read_write> cell_active_id: array<u32>;\n"
        "@group(0) @binding(4) var<storage, read_write> sorted_pidx: array<u32>;\n\n"
        "@compute @workgroup_size(64)\n"
        "fn sw_cell_clear(@builtin(global_invocation_id) gid: vec3<u32>) {\n"
        "  let i = gid.x;\n"
        "  let gn = min(sw.u0.z, 32u); let n_grid = gn * gn * gn; let cap = sw.u0.x;\n"
        "  if (i == 0u) {\n"
        "    active_meta[0u] = 0u; active_meta[1u] = 1u; active_meta[2u] = 1u; active_meta[3u] = 0u;\n"
        "  }\n"
        "  if (i < n_grid) { cell_counts[i] = 0u; cell_active_id[i] = 0xffffffffu; }\n"
        "  if (i < cap) { sorted_pidx[i] = 0xffffffffu; }\n"
        "}\n\n"
    );

    /* Module 1: sw_cell_count (3 storage buffers) */
    swbuf_cat(out,
        "// === MODULE: sw_cell_count ===\n"
        "@group(0) @binding(0) var<uniform> sw: SwParams;\n"
        "@group(0) @binding(1) var<storage, read> p_soa: array<vec4<f32>>;\n"
        "@group(0) @binding(2) var<storage, read_write> cell_counts: array<atomic<u32>>;\n"
        "@group(0) @binding(3) var<storage, read_write> active_meta: array<atomic<u32>>;\n\n"
        "@compute @workgroup_size(64)\n"
        "fn sw_cell_count(@builtin(global_invocation_id) gid: vec3<u32>) {\n"
        "  let pi = gid.x; let cap = sw.u0.x;\n"
        "  let gn = min(sw.u0.z, 32u);\n"
        "  if (pi >= cap || gn < 4u) { return; }\n"
        "  let pm = p_soa[pi];\n"
        "  if (pm.w <= 0.0) { return; }\n"
        "  let inv_dx = sw.u1.z;\n"
        "  let gx = clamp(pm.x * inv_dx, 1.1, f32(gn) - 2.1);\n"
        "  let gy = clamp(pm.y * inv_dx, 1.1, f32(gn) - 2.1);\n"
        "  let gz = clamp(pm.z * inv_dx, 1.1, f32(gn) - 2.1);\n"
        "  let bx = u32(clamp(i32(floor(gx - 0.5)), 0, i32(gn) - 3));\n"
        "  let by = u32(clamp(i32(floor(gy - 0.5)), 0, i32(gn) - 3));\n"
        "  let bz = u32(clamp(i32(floor(gz - 0.5)), 0, i32(gn) - 3));\n"
        "  let cid = (bz * gn + by) * gn + bx;\n"
        "  let prev = atomicAdd(&cell_counts[cid], 1u);\n"
        "  if (prev == 256u) { atomicStore(&active_meta[3u], 1u); }\n"
        "}\n\n"
    );

    /* Module 2: sw_scan_blocks (4 storage buffers, 3-barrier 8-way dual scan) */
    swbuf_cat(out,
        "// === MODULE: sw_scan_blocks ===\n"
        "@group(0) @binding(0) var<uniform> sw: SwParams;\n"
        "@group(0) @binding(1) var<storage, read> cell_counts: array<u32>;\n"
        "@group(0) @binding(2) var<storage, read_write> cell_offsets: array<u32>;\n"
        "@group(0) @binding(3) var<storage, read_write> cell_active_id: array<u32>;\n"
        "@group(0) @binding(4) var<storage, read_write> block_sums: array<u32>;\n\n"
        "var<workgroup> scan_p: array<u32, 256>;\n"
        "var<workgroup> scan_a: array<u32, 256>;\n"
        "var<workgroup> grp_p: array<u32, 32>;\n"
        "var<workgroup> grp_a: array<u32, 32>;\n\n"
        "@compute @workgroup_size(256)\n"
        "fn sw_scan_blocks(@builtin(workgroup_id) wgid: vec3<u32>, @builtin(local_invocation_id) lid: vec3<u32>) {\n"
        "  let tid = lid.x; let gn = min(sw.u0.z, 32u); let n = gn * gn * gn;\n"
        "  let nb = min((n + 511u) / 512u, 64u);\n"
        "  if (gn == 0u || wgid.x >= nb) { return; }\n"
        "  let base = wgid.x * 512u;\n"
        "  let i0 = base + tid * 2u; let i1 = i0 + 1u;\n"
        "  var c0 = 0u; if (i0 < n) { c0 = cell_counts[i0]; }\n"
        "  var c1 = 0u; if (i1 < n) { c1 = cell_counts[i1]; }\n"
        "  let a0 = select(0u, 1u, c0 > 0u); let a1 = select(0u, 1u, c1 > 0u);\n"
        "  scan_p[tid] = c0 + c1; scan_a[tid] = a0 + a1;\n"
        "  workgroupBarrier();\n"
        "  if (tid < 32u) {\n"
        "    var rp = 0u; var ra = 0u; let gb = tid * 8u;\n"
        "    for (var k = 0u; k < 8u; k = k + 1u) {\n"
        "      let vp = scan_p[gb + k]; scan_p[gb + k] = rp; rp = rp + vp;\n"
        "      let va = scan_a[gb + k]; scan_a[gb + k] = ra; ra = ra + va;\n"
        "    }\n"
        "    grp_p[tid] = rp; grp_a[tid] = ra;\n"
        "  }\n"
        "  workgroupBarrier();\n"
        "  if (tid == 0u) {\n"
        "    var tp = 0u; var ta = 0u;\n"
        "    for (var g = 0u; g < 32u; g = g + 1u) {\n"
        "      let vp = grp_p[g]; grp_p[g] = tp; tp = tp + vp;\n"
        "      let va = grp_a[g]; grp_a[g] = ta; ta = ta + va;\n"
        "    }\n"
        "    block_sums[wgid.x] = tp;\n"
        "    block_sums[nb + wgid.x] = ta;\n"
        "  }\n"
        "  workgroupBarrier();\n"
        "  let op = grp_p[tid >> 3u] + scan_p[tid];\n"
        "  let oa = grp_a[tid >> 3u] + scan_a[tid];\n"
        "  if (i0 < n) { cell_offsets[i0] = op; cell_active_id[i0] = select(0xffffffffu, oa, a0 > 0u); }\n"
        "  if (i1 < n) { cell_offsets[i1] = op + c0; cell_active_id[i1] = select(0xffffffffu, oa + a0, a1 > 0u); }\n"
        "}\n\n"
    );

    /* Module 3: sw_scan_tops (7 storage buffers, wg=128, strict gn <= 32u / nb <= 64u) */
    swbuf_cat(out,
        "// === MODULE: sw_scan_tops ===\n"
        "@group(0) @binding(0) var<uniform> sw: SwParams;\n"
        "@group(0) @binding(1) var<storage, read> cell_counts: array<u32>;\n"
        "@group(0) @binding(2) var<storage, read> block_sums: array<u32>;\n"
        "@group(0) @binding(3) var<storage, read_write> cell_offsets: array<u32>;\n"
        "@group(0) @binding(4) var<storage, read_write> cell_cursors: array<u32>;\n"
        "@group(0) @binding(5) var<storage, read_write> cell_active_id: array<u32>;\n"
        "@group(0) @binding(6) var<storage, read_write> active_cids: array<u32>;\n"
        "@group(0) @binding(7) var<storage, read_write> active_meta: array<u32>;\n\n"
        "var<workgroup> top_p: array<u32, 64>;\n"
        "var<workgroup> top_a: array<u32, 64>;\n"
        "var<workgroup> top_total_active: u32;\n\n"
        "@compute @workgroup_size(128)\n"
        "fn sw_scan_tops(@builtin(workgroup_id) wgid: vec3<u32>, @builtin(local_invocation_id) lid: vec3<u32>) {\n"
        "  let tid = lid.x; let gn = min(sw.u0.z, 32u); let n = gn * gn * gn;\n"
        "  let nb = min((n + 511u) / 512u, 64u);\n"
        "  if (gn == 0u || wgid.x >= nb) { return; }\n"
        "  if (tid < nb && tid < 64u) { top_p[tid] = block_sums[tid]; }\n"
        "  if (tid >= 64u && (tid - 64u) < nb && (tid - 64u) < 64u) { top_a[tid - 64u] = block_sums[nb + (tid - 64u)]; }\n"
        "  workgroupBarrier();\n"
        "  if (tid == 0u) {\n"
        "    var sp = 0u;\n"
        "    for (var b = 0u; b < nb; b = b + 1u) { let v = top_p[b]; top_p[b] = sp; sp = sp + v; }\n"
        "  }\n"
        "  if (tid == 1u) {\n"
        "    var sa = 0u;\n"
        "    for (var b = 0u; b < nb; b = b + 1u) { let v = top_a[b]; top_a[b] = sa; sa = sa + v; }\n"
        "    top_total_active = sa;\n"
        "  }\n"
        "  workgroupBarrier();\n"
        "  if (wgid.x == 0u && tid == 0u) {\n"
        "    active_meta[0u] = top_total_active; active_meta[1u] = 1u; active_meta[2u] = 1u;\n"
        "  }\n"
        "  let p_add = top_p[wgid.x]; let a_add = top_a[wgid.x];\n"
        "  let base = wgid.x * 512u;\n"
        "  let ac_cap = arrayLength(&active_cids);\n"
        "  for (var k = 0u; k < 4u; k = k + 1u) {\n"
        "    let idx = base + tid + k * 128u;\n"
        "    if (idx < n) {\n"
        "      let off = cell_offsets[idx] + p_add;\n"
        "      cell_offsets[idx] = off;\n"
        "      cell_cursors[idx] = off;\n"
        "      if (cell_counts[idx] > 0u) {\n"
        "        let aid = cell_active_id[idx] + a_add;\n"
        "        cell_active_id[idx] = aid;\n"
        "        if (aid < ac_cap) { active_cids[aid] = idx; }\n"
        "      }\n"
        "    }\n"
        "  }\n"
        "}\n\n"
    );

    /* Module 4: sw_scatter_sort (3 storage buffers, disjoint atomic slot only) */
    swbuf_cat(out,
        "// === MODULE: sw_scatter_sort ===\n"
        "@group(0) @binding(0) var<uniform> sw: SwParams;\n"
        "@group(0) @binding(1) var<storage, read> p_soa: array<vec4<f32>>;\n"
        "@group(0) @binding(2) var<storage, read_write> cell_cursors: array<atomic<u32>>;\n"
        "@group(0) @binding(3) var<storage, read_write> sorted_pidx: array<u32>;\n\n"
        "@compute @workgroup_size(64)\n"
        "fn sw_scatter_sort(@builtin(global_invocation_id) gid: vec3<u32>) {\n"
        "  let pi = gid.x; let cap = sw.u0.x;\n"
        "  let gn = min(sw.u0.z, 32u);\n"
        "  if (pi >= cap || gn < 4u) { return; }\n"
        "  let pm = p_soa[pi];\n"
        "  if (pm.w <= 0.0) { return; }\n"
        "  let inv_dx = sw.u1.z;\n"
        "  let gx = clamp(pm.x * inv_dx, 1.1, f32(gn) - 2.1);\n"
        "  let gy = clamp(pm.y * inv_dx, 1.1, f32(gn) - 2.1);\n"
        "  let gz = clamp(pm.z * inv_dx, 1.1, f32(gn) - 2.1);\n"
        "  let bx = u32(clamp(i32(floor(gx - 0.5)), 0, i32(gn) - 3));\n"
        "  let by = u32(clamp(i32(floor(gy - 0.5)), 0, i32(gn) - 3));\n"
        "  let bz = u32(clamp(i32(floor(gz - 0.5)), 0, i32(gn) - 3));\n"
        "  let cid = (bz * gn + by) * gn + bx;\n"
        "  let slot = atomicAdd(&cell_cursors[cid], 1u);\n"
        "  if (slot < cap) { sorted_pidx[slot] = pi; }\n"
        "}\n\n"
    );

    /* Module 5: sw_overflow_sort (5 storage buffers, workgroup-parallel SRAM-tiled Batcher mergesort) */
    swbuf_cat(out,
        "// === MODULE: sw_overflow_sort ===\n"
        "@group(0) @binding(0) var<uniform> sw: SwParams;\n"
        "@group(0) @binding(1) var<storage, read> active_meta: array<u32>;\n"
        "@group(0) @binding(2) var<storage, read> active_cids: array<u32>;\n"
        "@group(0) @binding(3) var<storage, read> cell_offsets: array<u32>;\n"
        "@group(0) @binding(4) var<storage, read> cell_counts: array<u32>;\n"
        "@group(0) @binding(5) var<storage, read_write> sorted_pidx: array<u32>;\n\n"
        "var<workgroup> sh_ovf_meta: vec4<u32>;\n"
        "var<workgroup> sh_ovf_sort: array<u32, 256>;\n\n"
        "@compute @workgroup_size(64)\n"
        "fn sw_overflow_sort(@builtin(workgroup_id) wgid: vec3<u32>, @builtin(num_workgroups) nwg: vec3<u32>, @builtin(local_invocation_id) lid: vec3<u32>) {\n"
        "  let tid = lid.x;\n"
        "  if (tid == 0u) { sh_ovf_meta = vec4<u32>(active_meta[0u], active_meta[3u], 0u, 0u); }\n"
        "  let gm = workgroupUniformLoad(&sh_ovf_meta);\n"
        "  if (gm.y == 0u) { return; }\n"
        "  let n_act = gm.x; let cap = sw.u0.x; let stride = max(nwg.x, 1u);\n"
        "  for (var aid = wgid.x; aid < n_act; aid = aid + stride) {\n"
        "    if (tid == 0u) {\n"
        "      let cid0 = active_cids[aid];\n"
        "      sh_ovf_meta = vec4<u32>(cid0, cell_offsets[cid0], cell_counts[cid0], 0u);\n"
        "    }\n"
        "    let span = workgroupUniformLoad(&sh_ovf_meta);\n"
        "    let start = span.y; let cnt = span.z;\n"
        "    if (cnt <= 256u || start > cap || cnt > cap - start) { continue; }\n"
    );
    if (do_sort) {
        swbuf_cat(out,
            "    // Phase 1: 64-thread workgroup-parallel 256-element SRAM bitonic tile sort\n"
            "    for (var tile = 0u; tile < cnt; tile = tile + 256u) {\n"
            "      let t_len = min(256u, cnt - tile);\n"
            "      for (var i = tid; i < 256u; i = i + 64u) {\n"
            "        sh_ovf_sort[i] = select(0xffffffffu, sorted_pidx[start + tile + i], i < t_len);\n"
            "      }\n"
            "      workgroupBarrier();\n"
            "      for (var k = 2u; k <= 256u; k = k << 1u) {\n"
            "        for (var j = k >> 1u; j > 0u; j = j >> 1u) {\n"
            "          let lo_m = j - 1u;\n"
            "          for (var p = tid; p < 128u; p = p + 64u) {\n"
            "            let idx = ((p & ~lo_m) << 1u) | (p & lo_m);\n"
            "            let ixj = idx | j;\n"
            "            let vi = sh_ovf_sort[idx]; let vj = sh_ovf_sort[ixj];\n"
            "            let asc = ((idx & k) == 0u);\n"
            "            if ((asc && vi > vj) || (!asc && vi < vj)) { sh_ovf_sort[idx] = vj; sh_ovf_sort[ixj] = vi; }\n"
            "          }\n"
            "          workgroupBarrier();\n"
            "        }\n"
            "      }\n"
            "      for (var i = tid; i < t_len; i = i + 64u) {\n"
            "        sorted_pidx[start + tile + i] = sh_ovf_sort[i];\n"
            "      }\n"
            "      workgroupBarrier();\n"
            "    }\n"
            "    storageBarrier();\n"
            "    // Phase 2: 64-thread workgroup-parallel global Batcher odd-even mergesort (exact for arbitrary cnt)\n"
            "    var n_pad = 256u;\n"
            "    while (n_pad < cnt) { n_pad = n_pad << 1u; }\n"
            "    let half_pad = n_pad >> 1u;\n"
            "    for (var p = 256u; p < n_pad; p = p << 1u) {\n"
            "      let blk_mask = ~((p << 1u) - 1u);\n"
            "      for (var k = p; k >= 1u; k = k >> 1u) {\n"
            "        let offset = select(k, 0u, k == p);\n"
            "        let lo_mask = k - 1u;\n"
            "        for (var u = tid; u < half_pad; u = u + 64u) {\n"
            "          let i0 = (((u & ~lo_mask) << 1u) | (u & lo_mask)) + offset;\n"
            "          let i1 = i0 + k;\n"
            "          if (i1 >= cnt) { break; }\n"
            "          if ((i0 & blk_mask) == (i1 & blk_mask)) {\n"
            "            let va = sorted_pidx[start + i0];\n"
            "            let vb = sorted_pidx[start + i1];\n"
            "            if (va > vb) { sorted_pidx[start + i0] = vb; sorted_pidx[start + i1] = va; }\n"
            "          }\n"
            "        }\n"
            "        storageBarrier();\n"
            "        workgroupBarrier();\n"
            "      }\n"
            "    }\n"
        );
    } else {
        swbuf_cat(out, "    if (tid == 0u) { sorted_pidx[start] = sorted_pidx[start]; }\n");
    }
    swbuf_cat(out, "  }\n}\n\n");

    /* Module 6: sw_cell_reduce_p2g_react (7 storage buffers, wg=32, INDIRECT) */
    swbuf_cat(out,
        "// === MODULE: sw_cell_reduce_p2g_react ===\n"
        "@group(0) @binding(0) var<uniform> sw: SwParams;\n"
        "@group(0) @binding(1) var<storage, read> active_cids: array<u32>;\n"
        "@group(0) @binding(2) var<storage, read> cell_offsets: array<u32>;\n"
        "@group(0) @binding(3) var<storage, read> cell_counts: array<u32>;\n"
        "@group(0) @binding(4) var<storage, read> sorted_pidx: array<u32>;\n"
        "@group(0) @binding(5) var<storage, read> p_soa: array<vec4<f32>>;\n"
    );
    if (use_sf64) {
        swbuf_cat(out, "@group(0) @binding(6) var<storage, read_write> cell_corners: array<vec4<u32>>;\n");
    } else {
        swbuf_cat(out, "@group(0) @binding(6) var<storage, read_write> cell_corners: array<vec4<f32>>;\n");
    }
    swbuf_cat(out,
        "@group(0) @binding(7) var<storage, read_write> cell_chem: array<vec4<f32>>;\n\n"
        "var<workgroup> sh_cid_span: vec4<u32>;\n"
        "var<workgroup> sh_rxn: vec4<f32>;\n"
        "var<workgroup> sh_pidx: array<u32, 256>;\n"
    );
    if (use_sf64) {
        swbuf_cat(out,
            "var<workgroup> sh_r_na_w: array<vec4<u32>, 32>;\n"
            "var<workgroup> sh_r_oh_h2: array<vec4<u32>, 32>;\n"
            "var<workgroup> sh_r_c_e: array<vec4<u32>, 32>;\n"
            "var<workgroup> sh_r_tmax: array<f32, 32>;\n"
        );
    } else {
        swbuf_cat(out,
            "var<workgroup> sh_red0_s: array<vec4<f32>, 32>;\n"
            "var<workgroup> sh_red0_c: array<vec4<f32>, 32>;\n"
            "var<workgroup> sh_red1_s: array<vec4<f32>, 32>;\n"
            "var<workgroup> sh_red1_c: array<vec4<f32>, 32>;\n"
        );
    }
    swbuf_cat(out,
        "var<workgroup> sh_fpos_m: array<vec4<f32>, 32>;\n"
        "var<workgroup> sh_mv_eth: array<vec4<f32>, 32>;\n"
        "var<workgroup> sh_a0_cp: array<vec4<f32>, 32>;\n"
        "var<workgroup> sh_a1_h2: array<vec4<f32>, 32>;\n"
        "var<workgroup> sh_a2_st: array<vec4<f32>, 32>;\n\n"
        "@compute @workgroup_size(32)\n"
        "fn sw_cell_reduce_p2g_react(@builtin(workgroup_id) wgid: vec3<u32>, @builtin(local_invocation_id) lid: vec3<u32>) {\n"
        "  let aid = wgid.x; let tid = lid.x;\n"
        "  if (tid == 0u) {\n"
        "    let cid0 = active_cids[aid];\n"
        "    sh_cid_span = vec4<u32>(cid0, cell_offsets[cid0], cell_counts[cid0], 0u);\n"
        "  }\n"
        "  let info = workgroupUniformLoad(&sh_cid_span);\n"
        "  let cid = info.x; let start = info.y; let cnt = info.z;\n"
        "  let gn = min(sw.u0.z, 32u);\n"
        "  if (cnt == 0u || gn < 4u) { return; }\n"
        "  let cap = sw.u0.x; let flags = sw.u0.w;\n"
        "  let use_sram = (cnt <= 256u) && (start <= cap) && (cnt <= cap - start);\n"
        "  if (use_sram) {\n"
        "    var n_pad = 1u;\n"
        "    while (n_pad < cnt) { n_pad = n_pad << 1u; }\n"
        "    for (var idx = tid; idx < n_pad; idx = idx + 32u) {\n"
        "      var v = 0xffffffffu;\n"
        "      if (idx < cnt) { v = sorted_pidx[start + idx]; }\n"
        "      sh_pidx[idx] = v;\n"
        "    }\n"
        "    workgroupBarrier();\n"
    );
    if (do_sort) {
        swbuf_cat(out,
            "    if (cnt > 1u) {\n"
            "      for (var k = 2u; k <= n_pad; k = k << 1u) {\n"
            "        for (var j = k >> 1u; j > 0u; j = j >> 1u) {\n"
            "          let lo_mask = j - 1u;\n"
            "          for (var p = tid; p < (n_pad >> 1u); p = p + 32u) {\n"
            "            let idx = ((p & ~lo_mask) << 1u) | (p & lo_mask);\n"
            "            let ixj = idx | j;\n"
            "            let vi = sh_pidx[idx]; let vj = sh_pidx[ixj];\n"
            "            let asc = ((idx & k) == 0u);\n"
            "            if ((asc && vi > vj) || (!asc && vi < vj)) { sh_pidx[idx] = vj; sh_pidx[ixj] = vi; }\n"
            "          }\n"
            "          workgroupBarrier();\n"
            "        }\n"
            "      }\n"
            "    }\n"
        );
    }
    swbuf_cat(out, "  }\n");
    if (use_sf64) {
        swbuf_cat(out,
            "  // Pass A (53-bit sf64): Exact cell species + thermal reduction & Arrhenius reaction\n"
            "  var na_sum = F64_ZERO; var w_sum = F64_ZERO; var naoh_sum = F64_ZERO; var h2_sum = F64_ZERO;\n"
            "  var c_sum = F64_ZERO; var eth_sum = F64_ZERO; var tmax_c = 0.0;\n"
            "  for (var base = 0u; base < cnt; base = base + 32u) {\n"
            "    if (base + tid < cnt) {\n"
            "      var pi = cap;\n"
            "      if (use_sram) { pi = sh_pidx[base + tid]; }\n"
            "      else { let si = start + base + tid; if (si < cap) { pi = sorted_pidx[si]; } }\n"
            "      if (pi < cap) {\n"
            "        let sp = p_soa[2u * cap + pi];\n"
            "        let T_p = p_soa[cap + pi].w;\n"
            "        let na64 = f32_to_f64(sp.x); let w64 = f32_to_f64(sp.y);\n"
            "        let oh64 = f32_to_f64(sp.z); let h264 = f32_to_f64(sp.w);\n"
            "        let cp64 = sw_species_cp_f64(na64, w64, oh64, h264);\n"
            "        na_sum = f64_add(na_sum, na64); w_sum = f64_add(w_sum, w64);\n"
            "        naoh_sum = f64_add(naoh_sum, oh64); h2_sum = f64_add(h2_sum, h264);\n"
            "        c_sum = f64_add(c_sum, cp64);\n"
            "        eth_sum = f64_add(eth_sum, f64_mul(cp64, f32_to_f64(T_p)));\n"
            "        tmax_c = max(tmax_c, T_p);\n"
            "      }\n"
            "    }\n"
            "  }\n"
            "  sh_r_na_w[tid] = vec4<u32>(na_sum, w_sum);\n"
            "  sh_r_oh_h2[tid] = vec4<u32>(naoh_sum, h2_sum);\n"
            "  sh_r_c_e[tid] = vec4<u32>(c_sum, eth_sum);\n"
            "  sh_r_tmax[tid] = tmax_c;\n"
            "  workgroupBarrier();\n"
            "  for (var s = 16u; s > 0u; s = s >> 1u) {\n"
            "    if (tid < s) {\n"
            "      let a0 = sh_r_na_w[tid]; let b0 = sh_r_na_w[tid + s];\n"
            "      let a1 = sh_r_oh_h2[tid]; let b1 = sh_r_oh_h2[tid + s];\n"
            "      let a2 = sh_r_c_e[tid]; let b2 = sh_r_c_e[tid + s];\n"
            "      sh_r_na_w[tid] = vec4<u32>(f64_add(a0.xy, b0.xy), f64_add(a0.zw, b0.zw));\n"
            "      sh_r_oh_h2[tid] = vec4<u32>(f64_add(a1.xy, b1.xy), f64_add(a1.zw, b1.zw));\n"
            "      sh_r_c_e[tid] = vec4<u32>(f64_add(a2.xy, b2.xy), f64_add(a2.zw, b2.zw));\n"
            "      sh_r_tmax[tid] = max(sh_r_tmax[tid], sh_r_tmax[tid + s]);\n"
            "    }\n"
            "    workgroupBarrier();\n"
            "  }\n"
            "  let dt = sw.u1.x;\n"
            "  if (tid == 0u) {\n"
            "    let M_Na = sh_r_na_w[0u].xy; let M_H2O = sh_r_na_w[0u].zw;\n"
            "    let M_NaOH = sh_r_oh_h2[0u].xy; let M_H2 = sh_r_oh_h2[0u].zw;\n"
            "    let M_tot = f64_add(f64_add(M_Na, M_H2O), f64_add(M_NaOH, M_H2));\n"
            "    let C_cell = sh_r_c_e[0u].xy; let E_cell = sh_r_c_e[0u].zw;\n"
            "    var T_cell = f32_to_f64(sw.u6.x);\n"
            "    if (f64_lt(F64_EPS6, C_cell)) { T_cell = f64_clamp(f64_div(E_cell, C_cell), F64_T_MIN, F64_T_MAX); }\n"
            "    let T_rxn = f64_clamp(f64_mul(F64_HALF, f64_add(T_cell, f64_max(T_cell, f32_to_f64(sh_r_tmax[0u])))), F64_T_MIN, F64_T_MAX);\n"
            "    let dt64 = f32_to_f64(dt);\n"
            "    var f_Na = 0.0; var f_H2O = 0.0; var q_flare_kg = 0.0; var xi = 0.0;\n"
            "    if ((flags & 4u) != 0u && f64_lt(F64_EPS9, M_Na) && f64_lt(F64_EPS9, M_H2O)) {\n"
            "      let A_eff = f64_mul(f32_to_f64(sw.u6.z), f32_to_f64(sw.u2.w));\n"
            "      let k_arr = sw_arrhenius_rate_f64(T_rxn, A_eff, f32_to_f64(sw.u3.x));\n"
            "      let geom = f64_div(f64_mul(F64_TWO, f64_min(M_Na, M_H2O)), f64_max(f64_add(M_Na, M_H2O), F64_EPS9));\n"
            "      let xi_na = f64_div(M_Na, F64_2M_NA); let xi_w = f64_div(M_H2O, F64_2M_H2O);\n"
            "      let xi_max = f64_min(xi_na, xi_w);\n"
            "      let xi_cand = f64_clamp(f64_mul(f64_mul(xi_max, k_arr), f64_mul(geom, dt64)), F64_ZERO, f64_mul(F64_HALF, xi_max));\n"
            "      let f_na_c = f64_min(F64_HALF, f64_div(f64_mul(F64_2M_NA, xi_cand), M_Na));\n"
            "      let f_w_c = f64_min(F64_HALF, f64_div(f64_mul(F64_2M_H2O, xi_cand), M_H2O));\n"
            "      if (!f64_is_nan(xi_cand) && !f64_is_nan(f_na_c) && !f64_is_nan(f_w_c) &&\n"
            "          !f64_lt(f_na_c, F64_EPS5) && !f64_lt(f_w_c, F64_EPS5)) {\n"
            "        if (f64_lt(xi_na, xi_w)) {\n"
            "          f_Na = f64_to_f32(f_na_c);\n"
            "          let xi_q = f64_div(f64_mul(f32_to_f64(f_Na), M_Na), F64_2M_NA);\n"
            "          f_H2O = f64_to_f32(f64_min(F64_HALF, f64_div(f64_mul(F64_2M_H2O, xi_q), M_H2O)));\n"
            "          xi = f64_to_f32(xi_q);\n"
            "        } else {\n"
            "          f_H2O = f64_to_f32(f_w_c);\n"
            "          let xi_q = f64_div(f64_mul(f32_to_f64(f_H2O), M_H2O), F64_2M_H2O);\n"
            "          f_Na = f64_to_f32(f64_min(F64_HALF, f64_div(f64_mul(F64_2M_NA, xi_q), M_Na)));\n"
            "          xi = f64_to_f32(xi_q);\n"
            "        }\n"
            "      }\n"
            "    }\n"
            "    let t_ign64 = f32_to_f64(sw_t_ign_h2(sw.u7.y));\n"
            "    if ((flags & 1u) != 0u && f64_lt(t_ign64, T_rxn) && f64_lt(F64_EPS9, M_H2) && f64_lt(f64_add(M_Na, M_H2O), f64_mul(F64_0P35, M_tot))) {\n"
            "      q_flare_kg = f64_to_f32(f64_mul(sw_h2_flare_rate_f64(T_rxn, t_ign64, F64_ONE), f64_mul(F64_2P5E6, dt64)));\n"
            "    }\n"
            "    let rxn_v = vec4<f32>(f_Na, f_H2O, q_flare_kg, xi);\n"
            "    sh_rxn = rxn_v;\n"
            "    if (aid < arrayLength(&cell_chem)) {\n"
            "      cell_chem[aid] = vec4<f32>(f64_to_f32(M_Na), f64_to_f32(M_H2O), f64_to_f32(T_rxn), q_flare_kg);\n"
            "    }\n"
            "  }\n"
        );
    } else {
        swbuf_cat(out,
            "  // Pass A (Neumaier compensated f32): Exact cell species + thermal reduction & Arrhenius reaction\n"
            "  var sp_s = vec4<f32>(0.0); var sp_c = vec4<f32>(0.0);\n"
            "  var c_s = 0.0; var c_c = 0.0; var eth_s = 0.0; var eth_c = 0.0; var tmax_c = 0.0;\n"
            "  for (var base = 0u; base < cnt; base = base + 32u) {\n"
            "    if (base + tid < cnt) {\n"
            "      var pi = cap;\n"
            "      if (use_sram) { pi = sh_pidx[base + tid]; }\n"
            "      else { let si = start + base + tid; if (si < cap) { pi = sorted_pidx[si]; } }\n"
            "      if (pi < cap) {\n"
            "        let sp = p_soa[2u * cap + pi];\n"
            "        let T_p = p_soa[cap + pi].w;\n"
            "        let cp_p = sw_species_cp(sp);\n"
            "        let e_p = cp_p * T_p;\n"
            "        let t_sp = sp_s + sp;\n"
            "        sp_c = sp_c + select((sp - t_sp) + sp_s, (sp_s - t_sp) + sp, abs(sp_s) >= abs(sp));\n"
            "        sp_s = t_sp;\n"
            "        let t_c = c_s + cp_p;\n"
            "        c_c = c_c + select((cp_p - t_c) + c_s, (c_s - t_c) + cp_p, abs(c_s) >= abs(cp_p));\n"
            "        c_s = t_c;\n"
            "        let t_e = eth_s + e_p;\n"
            "        eth_c = eth_c + select((e_p - t_e) + eth_s, (eth_s - t_e) + e_p, abs(eth_s) >= abs(e_p));\n"
            "        eth_s = t_e;\n"
            "        tmax_c = max(tmax_c, T_p);\n"
            "      }\n"
            "    }\n"
            "  }\n"
            "  sh_red0_s[tid] = sp_s; sh_red0_c[tid] = sp_c;\n"
            "  sh_red1_s[tid] = vec4<f32>(c_s, eth_s, tmax_c, 0.0); sh_red1_c[tid] = vec4<f32>(c_c, eth_c, 0.0, 0.0);\n"
            "  workgroupBarrier();\n"
            "  for (var s = 16u; s > 0u; s = s >> 1u) {\n"
            "    if (tid < s) {\n"
            "      let a_s = sh_red0_s[tid]; let b_s = sh_red0_s[tid + s];\n"
            "      let t0 = a_s + b_s;\n"
            "      let d0 = select((b_s - t0) + a_s, (a_s - t0) + b_s, abs(a_s) >= abs(b_s));\n"
            "      sh_red0_s[tid] = t0; sh_red0_c[tid] = sh_red0_c[tid] + sh_red0_c[tid + s] + d0;\n"
            "      let r1a = sh_red1_s[tid]; let r1b = sh_red1_s[tid + s];\n"
            "      let rc_a = sh_red1_c[tid]; let rc_b = sh_red1_c[tid + s];\n"
            "      let tc = r1a.x + r1b.x; let dc = select((r1b.x - tc) + r1a.x, (r1a.x - tc) + r1b.x, abs(r1a.x) >= abs(r1b.x));\n"
            "      let te = r1a.y + r1b.y; let de = select((r1b.y - te) + r1a.y, (r1a.y - te) + r1b.y, abs(r1a.y) >= abs(r1b.y));\n"
            "      sh_red1_s[tid] = vec4<f32>(tc, te, max(r1a.z, r1b.z), 0.0);\n"
            "      sh_red1_c[tid] = vec4<f32>(rc_a.x + rc_b.x + dc, rc_a.y + rc_b.y + de, 0.0, 0.0);\n"
            "    }\n"
            "    workgroupBarrier();\n"
            "  }\n"
            "  let dt = sw.u1.x;\n"
            "  if (tid == 0u) {\n"
            "    let M_sp = sh_red0_s[0u] + sh_red0_c[0u];\n"
            "    let M_Na = M_sp.x; let M_H2O = M_sp.y; let M_NaOH = M_sp.z; let M_H2 = M_sp.w;\n"
            "    let M_tot = M_Na + M_H2O + M_NaOH + M_H2;\n"
            "    let C_cell = sh_red1_s[0u].x + sh_red1_c[0u].x; let E_cell = sh_red1_s[0u].y + sh_red1_c[0u].y;\n"
            "    let T_cell = select(sw.u6.x, clamp(E_cell / max(C_cell, 1.0e-6), 200.0, 4500.0), C_cell > 1.0e-6);\n"
            "    let T_rxn = clamp(0.5 * (T_cell + max(T_cell, sh_red1_s[0u].z)), 200.0, 4500.0);\n"
            "    var f_Na = 0.0; var f_H2O = 0.0; var q_flare_kg = 0.0; var xi = 0.0;\n"
            "    if ((flags & 4u) != 0u && M_Na > 1.0e-9 && M_H2O > 1.0e-9) {\n"
            "      let k_arr = sw_arrhenius_rate(T_rxn, sw.u6.z * sw.u2.w, sw.u3.x);\n"
            "      let geom = (2.0 * min(M_Na, M_H2O)) / max(M_Na + M_H2O, 1.0e-9);\n"
            "      let xi_na = M_Na / (2.0 * SW_M_NA); let xi_w = M_H2O / (2.0 * SW_M_H2O);\n"
            "      let xi_max = min(xi_na, xi_w);\n"
            "      let xi_cand = clamp(xi_max * k_arr * geom * dt, 0.0, 0.5 * xi_max);\n"
            "      let f_na_raw = min(0.5, (2.0 * SW_M_NA * xi_cand) / M_Na);\n"
            "      let f_w_raw = min(0.5, (2.0 * SW_M_H2O * xi_cand) / M_H2O);\n"
            "      if (f_na_raw >= 1.0e-5 && f_w_raw >= 1.0e-5) {\n"
            "        if (xi_na <= xi_w) {\n"
            "          f_Na = f_na_raw;\n"
            "          f_H2O = min(0.5, (f_Na * (M_Na / M_H2O)) * SW_RATIO_W_NA);\n"
            "          xi = (f_Na * M_Na) / (2.0 * SW_M_NA);\n"
            "        } else {\n"
            "          f_H2O = f_w_raw;\n"
            "          f_Na = min(0.5, (f_H2O * (M_H2O / M_Na)) * SW_RATIO_NA_W);\n"
            "          xi = (f_H2O * M_H2O) / (2.0 * SW_M_H2O);\n"
            "        }\n"
            "      }\n"
            "    }\n"
            "    let t_ign = sw_t_ign_h2(sw.u7.y);\n"
            "    if ((flags & 1u) != 0u && T_rxn > t_ign && M_H2 > 1.0e-9 && (M_Na + M_H2O) < 0.35 * M_tot) {\n"
            "      q_flare_kg = sw_h2_flare_rate(T_rxn, t_ign, 1.0) * 2.5e6 * dt;\n"
            "    }\n"
            "    let rxn_v = vec4<f32>(f_Na, f_H2O, q_flare_kg, xi);\n"
            "    sh_rxn = rxn_v;\n"
            "    if (aid < arrayLength(&cell_chem)) {\n"
            "      cell_chem[aid] = vec4<f32>(M_Na, M_H2O, T_rxn, q_flare_kg);\n"
            "    }\n"
            "  }\n"
        );
    }
    swbuf_cat(out,
        "  let rxn_info = workgroupUniformLoad(&sh_rxn);\n"
        "  // Pass B: Multi-material stress + 27-corner quadratic B-spline P2G\n"
        "  let bx = cid % gn; let by = (cid / gn) % gn; let bz = cid / (gn * gn);\n"
        "  let dx = sw.u1.y; let inv_dx = sw.u1.z; let s_dx = -4.0 * dt * inv_dx;\n"
        "  let k_na = sw.u3.z; let mu_na = sw.u3.w; let k_w = sw.u4.x;\n"
        "  let r_h2 = sw.u4.y; let r_st = sw.u4.z; let dh_rxn = sw.u3.y;\n"
        "  let cfl_v2 = (dx / max(dt, 1.0e-5)) * (dx / max(dt, 1.0e-5));\n"
        "  let a_off = i32(tid % 3u); let b_off = i32((tid / 3u) % 3u); let c_off = i32(tid / 9u);\n"
        "  let fa_off = f32(a_off); let fb_off = f32(b_off); let fc_off = f32(c_off);\n"
        "  let ka0 = select(0.0, 0.75, a_off == 1); let ka1 = select(0.5, -1.0, a_off == 1); let ka2 = 1.5 - 0.5 * fa_off;\n"
        "  let kb0 = select(0.0, 0.75, b_off == 1); let kb1 = select(0.5, -1.0, b_off == 1); let kb2 = 1.5 - 0.5 * fb_off;\n"
        "  let kc0 = select(0.0, 0.75, c_off == 1); let kc1 = select(0.5, -1.0, c_off == 1); let kc2 = 1.5 - 0.5 * fc_off;\n"
    );
    if (use_sf64) {
        swbuf_cat(out,
            "  var m_acc = F64_ZERO; var px_acc = F64_ZERO; var py_acc = F64_ZERO; var pz_acc = F64_ZERO;\n"
            "  var eth_acc = F64_ZERO; var cp_acc = F64_ZERO; var h2_acc = 0.0; var st_acc = 0.0;\n"
        );
    } else {
        swbuf_cat(out,
            "  var m_acc = 0.0; var p_acc = vec3<f32>(0.0);\n"
            "  var eth_acc = 0.0; var cp_acc = 0.0; var h2_acc = 0.0; var st_acc = 0.0;\n"
        );
    }
    swbuf_cat(out,
        "  for (var base = 0u; base < cnt; base = base + 32u) {\n"
        "    let chunk = min(32u, cnt - base);\n"
        "    if (tid < chunk) {\n"
        "      var pi = cap;\n"
        "      if (use_sram) { pi = sh_pidx[base + tid]; }\n"
        "      else { let si = start + base + tid; if (si < cap) { pi = sorted_pidx[si]; } }\n"
        "      if (pi < cap) {\n"
        "        let pos_m = p_soa[pi]; let mass = pos_m.w;\n"
        "        if (mass > 0.0) {\n"
        "          let vel_T = p_soa[cap + pi];\n"
        "          let sp = p_soa[2u * cap + pi];\n"
        "          let ph = p_soa[3u * cap + pi];\n"
        "          let f0_j = p_soa[4u * cap + pi]; let f1_pl = p_soa[5u * cap + pi]; let f2_v0 = p_soa[6u * cap + pi];\n"
        "          let c0 = p_soa[7u * cap + pi].xyz; let c1 = p_soa[8u * cap + pi].xyz; let c2 = p_soa[9u * cap + pi].xyz;\n"
        "          let vol0 = max(1.0e-7, f2_v0.w);\n"
        "          let F = mat3x3<f32>(f0_j.xyz, f1_pl.xyz, f2_v0.xyz);\n"
        "          let det_f = sw_mat3_det(F);\n"
        "          let J = select(0.5, clamp(det_f, 0.45, 2.2), det_f > 0.05);\n"
        "          let inv_m = 1.0 / mass;\n"
        "          let am = clamp(ph.x, 0.0, 1.0); let av = clamp(ph.y, 0.0, 1.0);\n"
        "          let y_na_s = (sp.x * inv_m) * (1.0 - am);\n"
        "          let y_na_l = (sp.x * inv_m) * am;\n"
        "          let y_liq = (sp.y * (1.0 - av) + sp.z) * inv_m;\n"
    );
    if (use_sf64) {
        swbuf_cat(out,
            "          let J64 = f32_to_f64(J);\n"
            "          let p_na = f64_to_f32(sw_sodium_iso_pressure_f64(J64, f32_to_f64(k_na)));\n"
            "          let p_w = max(0.0, f64_to_f32(sw_water_tait_pressure_f64(J64, f32_to_f64(k_w))));\n"
            "          let dm_inst = sp.x * rxn_info.x + sp.y * rxn_info.y;\n"
            "          let m_h2_eff = sp.w + dm_inst * SW_R_H2;\n"
            "          let m_st_eff = sp.y * av;\n"
            "          let cp_p = sw_species_cp(sp);\n"
            "          let T_eff = clamp(vel_T.w + (dm_inst / SW_M_RXN) * dh_rxn / cp_p, 200.0, 4500.0);\n"
            "          let v_cur64 = f64_max(f64_mul(f32_to_f64(vol0), J64), f32_to_f64(1.0e-7));\n"
            "          let Teff64 = f32_to_f64(T_eff);\n"
            "          let pg_h2 = sw_gas_ideal_pressure_f64(f64_div(f32_to_f64(m_h2_eff), v_cur64), f32_to_f64(r_h2), Teff64);\n"
            "          let pg_st = sw_gas_ideal_pressure_f64(f64_div(f32_to_f64(m_st_eff), v_cur64), f32_to_f64(r_st), Teff64);\n"
            "          let p_gas_raw = f64_to_f32(f64_add(pg_h2, pg_st));\n"
        );
    } else {
        swbuf_cat(out,
            "          let p_na = sw_sodium_iso_pressure(J, k_na);\n"
            "          let p_w = max(0.0, sw_water_tait_pressure(J, k_w));\n"
            "          let dm_inst = sp.x * rxn_info.x + sp.y * rxn_info.y;\n"
            "          let m_h2_eff = sp.w + dm_inst * SW_R_H2;\n"
            "          let m_st_eff = sp.y * av;\n"
            "          let cp_p = sw_species_cp(sp);\n"
            "          let T_eff = clamp(vel_T.w + (dm_inst / SW_M_RXN) * dh_rxn / cp_p, 200.0, 4500.0);\n"
            "          let v_cur = max(vol0 * J, 1.0e-7);\n"
            "          let p_gas_raw = sw_gas_ideal_pressure(m_h2_eff / v_cur, r_h2, T_eff) +\n"
            "                          sw_gas_ideal_pressure(m_st_eff / v_cur, r_st, T_eff);\n"
        );
    }
    swbuf_cat(out,
        "          let p_gas_cap = min(3.5e5, 0.04 * (mass / vol0) * cfl_v2);\n"
        "          let p_gas = min(max(0.0, p_gas_raw), p_gas_cap);\n"
        "          let p_iso = y_na_s * p_na + y_na_l * min(p_na, 0.0) - y_liq * p_w - p_gas;\n"
        "          let mu_eff = y_na_s * mu_na;\n"
        "          let B = F * transpose(F);\n"
        "          let gj = mu_eff * pow(J, -2.0 / 3.0);\n"
        "          let p_minus = p_iso - (B[0].x + B[1].y + B[2].z) * gj * (1.0 / 3.0);\n"
        "          let mu_v = (1.0 - y_na_s) * min(k_w * dt * 0.15, 250.0);\n"
        "          let t01 = gj * B[0].y + mu_v * (c0.y + c1.x);\n"
        "          let t02 = gj * B[0].z + mu_v * (c0.z + c2.x);\n"
        "          let t12 = gj * B[1].z + mu_v * (c1.z + c2.y);\n"
        "          let tau0 = vec3<f32>(p_minus + gj * B[0].x + mu_v * (2.0 * c0.x), t01, t02);\n"
        "          let tau1 = vec3<f32>(t01, p_minus + gj * B[1].y + mu_v * (2.0 * c1.y), t12);\n"
        "          let tau2 = vec3<f32>(t02, t12, p_minus + gj * B[2].z + mu_v * (2.0 * c2.z));\n"
        "          let A0 = (mass * dx) * c0 + tau0 * (vol0 * s_dx);\n"
        "          let A1 = (mass * dx) * c1 + tau1 * (vol0 * s_dx);\n"
        "          let A2 = (mass * dx) * c2 + tau2 * (vol0 * s_dx);\n"
        "          let gx = clamp(pos_m.x * inv_dx, 1.1, f32(gn) - 2.1);\n"
        "          let gy = clamp(pos_m.y * inv_dx, 1.1, f32(gn) - 2.1);\n"
        "          let gz = clamp(pos_m.z * inv_dx, 1.1, f32(gn) - 2.1);\n"
        "          sh_fpos_m[tid] = vec4<f32>(gx - f32(bx), gy - f32(by), gz - f32(bz), mass);\n"
        "          sh_mv_eth[tid] = vec4<f32>(mass * vel_T.xyz, cp_p * vel_T.w);\n"
        "          sh_a0_cp[tid] = vec4<f32>(A0, cp_p);\n"
        "          sh_a1_h2[tid] = vec4<f32>(A1, m_h2_eff);\n"
        "          sh_a2_st[tid] = vec4<f32>(A2, m_st_eff);\n"
        "        } else { sh_fpos_m[tid] = vec4<f32>(0.0); }\n"
        "      } else { sh_fpos_m[tid] = vec4<f32>(0.0); }\n"
        "    }\n"
        "    workgroupBarrier();\n"
        "    if (tid < 27u) {\n"
        "      for (var k = 0u; k < chunk; k = k + 1u) {\n"
        "        let fm = sh_fpos_m[k]; let mass = fm.w;\n"
        "        if (mass <= 0.0) { continue; }\n"
        "        let da = fm.x - ka2; let db = fm.y - kb2; let dc = fm.z - kc2;\n"
        "        let w = (ka0 + ka1 * da * da) * (kb0 + kb1 * db * db) * (kc0 + kc1 * dc * dc);\n"
        "        if (w <= 0.0) { continue; }\n"
        "        let mv_e = sh_mv_eth[k]; let a0_c = sh_a0_cp[k]; let a1_h = sh_a1_h2[k]; let a2_s = sh_a2_st[k];\n"
        "        let aff = mv_e.xyz + a0_c.xyz * (fa_off - fm.x) + a1_h.xyz * (fb_off - fm.y) + a2_s.xyz * (fc_off - fm.z);\n"
    );
    if (use_sf64) {
        swbuf_cat(out,
            "        m_acc = f64_add(m_acc, f32_mul_to_f64(w, mass));\n"
            "        px_acc = f64_add(px_acc, f32_mul_to_f64(w, aff.x));\n"
            "        py_acc = f64_add(py_acc, f32_mul_to_f64(w, aff.y));\n"
            "        pz_acc = f64_add(pz_acc, f32_mul_to_f64(w, aff.z));\n"
            "        eth_acc = f64_add(eth_acc, f32_mul_to_f64(w, mv_e.w));\n"
            "        cp_acc = f64_add(cp_acc, f32_mul_to_f64(w, a0_c.w));\n"
        );
    } else {
        swbuf_cat(out,
            "        m_acc = m_acc + w * mass; p_acc = p_acc + w * aff;\n"
            "        eth_acc = eth_acc + w * mv_e.w; cp_acc = cp_acc + w * a0_c.w;\n"
        );
    }
    swbuf_cat(out,
        "        h2_acc = h2_acc + w * a1_h.w; st_acc = st_acc + w * a2_s.w;\n"
        "      }\n"
        "    }\n"
        "    workgroupBarrier();\n"
        "  }\n"
    );
    if (use_sf64) {
        swbuf_cat(out,
            "  if (tid < 27u) {\n"
            "    let out_i = (aid * 27u + tid) * 3u;\n"
            "    cell_corners[out_i] = vec4<u32>(px_acc.x, px_acc.y, py_acc.x, py_acc.y);\n"
            "    cell_corners[out_i + 1u] = vec4<u32>(pz_acc.x, pz_acc.y, m_acc.x, m_acc.y);\n"
            "    cell_corners[out_i + 2u] = vec4<u32>(bitcast<u32>(f64_to_f32(eth_acc)), bitcast<u32>(f64_to_f32(cp_acc)), bitcast<u32>(h2_acc), bitcast<u32>(st_acc));\n"
            "  }\n"
            "}\n\n"
        );
    } else {
        swbuf_cat(out,
            "  if (tid < 27u) {\n"
            "    let out_i = (aid * 27u + tid) * 2u;\n"
            "    cell_corners[out_i] = vec4<f32>(p_acc, m_acc);\n"
            "    cell_corners[out_i + 1u] = vec4<f32>(eth_acc, cp_acc, h2_acc, st_acc);\n"
            "  }\n"
            "}\n\n"
        );
    }

    /* Module 6b: sw_cell_face_react (5 storage buffers, wg=64, once per active cell) */
    swbuf_cat(out,
        "// === MODULE: sw_cell_face_react ===\n"
        "@group(0) @binding(0) var<uniform> sw: SwParams;\n"
        "@group(0) @binding(1) var<storage, read> active_meta: array<u32>;\n"
        "@group(0) @binding(2) var<storage, read> active_cids: array<u32>;\n"
        "@group(0) @binding(3) var<storage, read> cell_active_id: array<u32>;\n"
        "@group(0) @binding(4) var<storage, read> cell_chem: array<vec4<f32>>;\n"
        "@group(0) @binding(5) var<storage, read_write> cell_rxn: array<vec4<f32>>;\n\n"
        "@compute @workgroup_size(64)\n"
        "fn sw_cell_face_react(@builtin(global_invocation_id) gid: vec3<u32>, @builtin(num_workgroups) nwg: vec3<u32>) {\n"
        "  let gn = min(sw.u0.z, 32u);\n"
        "  if (gn < 4u) { return; }\n"
        "  let n_act = active_meta[0u];\n"
        "  let chem_len = arrayLength(&cell_chem);\n"
        "  let rxn_len = arrayLength(&cell_rxn);\n"
        "  let cid_len = arrayLength(&active_cids);\n"
        "  let max_aid = min(n_act, min(cid_len, min(chem_len, rxn_len)));\n"
        "  let stride = max(nwg.x * 64u, 1u);\n"
        "  let gn_lim = gn - 2u;\n"
        "  let flags = sw.u0.w; let dt = sw.u1.x;\n"
    );
    if (use_sf64) {
        swbuf_cat(out,
            "  let A_eff64 = f64_mul(f32_to_f64(sw.u6.z), f32_to_f64(sw.u2.w));\n"
            "  let Ea_R64 = f32_to_f64(sw.u3.x); let dt64 = f32_to_f64(dt);\n"
            "  for (var aid = gid.x; aid < max_aid; aid = aid + stride) {\n"
            "    let cid = active_cids[aid];\n"
            "    let bx = cid % gn; let by = (cid / gn) % gn; let bz = cid / (gn * gn);\n"
            "    let cr = cell_chem[aid];\n"
            "    let q_flare_kg = cr.w;\n"
            "    if (bx >= gn_lim || by >= gn_lim || bz >= gn_lim) {\n"
            "      cell_rxn[aid] = vec4<f32>(0.0, 0.0, q_flare_kg, 0.0);\n"
            "      continue;\n"
            "    }\n"
            "    let M_Na_c = f32_to_f64(cr.x); let M_H2O_c = f32_to_f64(cr.y); let T_c = f32_to_f64(cr.z);\n"
            "    var f_Na = 0.0; var f_H2O = 0.0; var xi_tot = 0.0;\n"
            "    if ((flags & 4u) != 0u && (f64_lt(F64_EPS9, M_Na_c) || f64_lt(F64_EPS9, M_H2O_c))) {\n"
            "      let xi_self_c = sw_eval_intra_rxn_f64(M_Na_c, M_H2O_c, T_c, A_eff64, Ea_R64, dt64);\n"
            "      var dM_Na_tot = f64_mul(F64_2M_NA, xi_self_c);\n"
            "      var dM_H2O_tot = f64_mul(F64_2M_H2O, xi_self_c);\n"
            "      let M_Na_rem_c = f64_max(F64_ZERO, f64_sub(M_Na_c, dM_Na_tot));\n"
            "      let M_H2O_rem_c = f64_max(F64_ZERO, f64_sub(M_H2O_c, dM_H2O_tot));\n"
            "      var nbrs = array<u32, 6>(0u, 0u, 0u, 0u, 0u, 0u);\n"
            "      var valid = array<bool, 6>(bx > 0u, bx + 1u < gn_lim, by > 0u, by + 1u < gn_lim, bz > 0u, bz + 1u < gn_lim);\n"
            "      if (bx > 0u)          { nbrs[0] = cid - 1u; }\n"
            "      if (bx + 1u < gn_lim) { nbrs[1] = cid + 1u; }\n"
            "      if (by > 0u)          { nbrs[2] = cid - gn; }\n"
            "      if (by + 1u < gn_lim) { nbrs[3] = cid + gn; }\n"
            "      if (bz > 0u)          { nbrs[4] = cid - gn * gn; }\n"
            "      if (bz + 1u < gn_lim) { nbrs[5] = cid + gn * gn; }\n"
            "      for (var nb_i = 0u; nb_i < 6u; nb_i = nb_i + 1u) {\n"
            "        if (!valid[nb_i]) { continue; }\n"
            "        let naid = cell_active_id[nbrs[nb_i]];\n"
            "        if (naid == 0xffffffffu || naid >= chem_len) { continue; }\n"
            "        let nr = cell_chem[naid];\n"
            "        let M_Na_n = f32_to_f64(nr.x); let M_H2O_n = f32_to_f64(nr.y);\n"
            "        let can_na_w = f64_lt(F64_EPS9, M_Na_rem_c) && f64_lt(F64_EPS9, M_H2O_n);\n"
            "        let can_w_na = f64_lt(F64_EPS9, M_H2O_rem_c) && f64_lt(F64_EPS9, M_Na_n);\n"
            "        if (!can_na_w && !can_w_na) { continue; }\n"
            "        let T_n = f32_to_f64(nr.z);\n"
            "        let xi_self_n = sw_eval_intra_rxn_f64(M_Na_n, M_H2O_n, T_n, A_eff64, Ea_R64, dt64);\n"
            "        let M_Na_rem_n = f64_max(F64_ZERO, f64_sub(M_Na_n, f64_mul(F64_2M_NA, xi_self_n)));\n"
            "        let M_H2O_rem_n = f64_max(F64_ZERO, f64_sub(M_H2O_n, f64_mul(F64_2M_H2O, xi_self_n)));\n"
            "        if (f64_lt(F64_EPS9, M_Na_rem_c) && f64_lt(F64_EPS9, M_H2O_rem_n)) {\n"
            "          let xi_f = sw_eval_face_rxn_f64(M_Na_rem_c, M_H2O_rem_n, T_c, T_n, M_Na_c, M_H2O_n, A_eff64, Ea_R64, dt64);\n"
            "          dM_Na_tot = f64_add(dM_Na_tot, f64_mul(F64_2M_NA, xi_f));\n"
            "        }\n"
            "        if (f64_lt(F64_EPS9, M_H2O_rem_c) && f64_lt(F64_EPS9, M_Na_rem_n)) {\n"
            "          let xi_f = sw_eval_face_rxn_f64(M_Na_rem_n, M_H2O_rem_c, T_n, T_c, M_Na_n, M_H2O_c, A_eff64, Ea_R64, dt64);\n"
            "          dM_H2O_tot = f64_add(dM_H2O_tot, f64_mul(F64_2M_H2O, xi_f));\n"
            "        }\n"
            "      }\n"
            "      var f_Na64 = F64_ZERO; var f_H2O64 = F64_ZERO;\n"
            "      if (f64_lt(F64_EPS9, M_Na_c) && f64_lt(F64_ZERO, dM_Na_tot)) {\n"
            "        f_Na64 = f64_min(F64_0P75, f64_div(dM_Na_tot, M_Na_c));\n"
            "        f_Na = f64_to_f32(f_Na64);\n"
            "      }\n"
            "      if (f64_lt(F64_EPS9, M_H2O_c) && f64_lt(F64_ZERO, dM_H2O_tot)) {\n"
            "        f_H2O64 = f64_min(F64_0P75, f64_div(dM_H2O_tot, M_H2O_c));\n"
            "        f_H2O = f64_to_f32(f_H2O64);\n"
            "      }\n"
            "      let d_tot64 = f64_add(f64_mul(M_Na_c, f_Na64), f64_mul(M_H2O_c, f_H2O64));\n"
            "      xi_tot = f64_to_f32(f64_div(d_tot64, F64_M_RXN));\n"
            "    }\n"
            "    cell_rxn[aid] = vec4<f32>(f_Na, f_H2O, q_flare_kg, xi_tot);\n"
            "  }\n"
            "}\n\n"
        );
    } else {
        swbuf_cat(out,
            "  let A_eff = sw.u6.z * sw.u2.w; let Ea_R = sw.u3.x;\n"
            "  for (var aid = gid.x; aid < max_aid; aid = aid + stride) {\n"
            "    let cid = active_cids[aid];\n"
            "    let bx = cid % gn; let by = (cid / gn) % gn; let bz = cid / (gn * gn);\n"
            "    let cr = cell_chem[aid];\n"
            "    let q_flare_kg = cr.w;\n"
            "    if (bx >= gn_lim || by >= gn_lim || bz >= gn_lim) {\n"
            "      cell_rxn[aid] = vec4<f32>(0.0, 0.0, q_flare_kg, 0.0);\n"
            "      continue;\n"
            "    }\n"
            "    let M_Na_c = cr.x; let M_H2O_c = cr.y; let T_c = cr.z;\n"
            "    var f_Na = 0.0; var f_H2O = 0.0; var xi_tot = 0.0;\n"
            "    if ((flags & 4u) != 0u && (M_Na_c > 1.0e-9 || M_H2O_c > 1.0e-9)) {\n"
            "      let xi_self_c = sw_eval_intra_rxn(M_Na_c, M_H2O_c, T_c, A_eff, Ea_R, dt);\n"
            "      var dM_Na_tot = 2.0 * SW_M_NA * xi_self_c;\n"
            "      var dM_H2O_tot = 2.0 * SW_M_H2O * xi_self_c;\n"
            "      let M_Na_rem_c = max(0.0, M_Na_c - dM_Na_tot);\n"
            "      let M_H2O_rem_c = max(0.0, M_H2O_c - dM_H2O_tot);\n"
            "      var nbrs = array<u32, 6>(0u, 0u, 0u, 0u, 0u, 0u);\n"
            "      var valid = array<bool, 6>(bx > 0u, bx + 1u < gn_lim, by > 0u, by + 1u < gn_lim, bz > 0u, bz + 1u < gn_lim);\n"
            "      if (bx > 0u)          { nbrs[0] = cid - 1u; }\n"
            "      if (bx + 1u < gn_lim) { nbrs[1] = cid + 1u; }\n"
            "      if (by > 0u)          { nbrs[2] = cid - gn; }\n"
            "      if (by + 1u < gn_lim) { nbrs[3] = cid + gn; }\n"
            "      if (bz > 0u)          { nbrs[4] = cid - gn * gn; }\n"
            "      if (bz + 1u < gn_lim) { nbrs[5] = cid + gn * gn; }\n"
            "      for (var nb_i = 0u; nb_i < 6u; nb_i = nb_i + 1u) {\n"
            "        if (!valid[nb_i]) { continue; }\n"
            "        let naid = cell_active_id[nbrs[nb_i]];\n"
            "        if (naid == 0xffffffffu || naid >= chem_len) { continue; }\n"
            "        let nr = cell_chem[naid];\n"
            "        let M_Na_n = nr.x; let M_H2O_n = nr.y;\n"
            "        if (!(M_Na_rem_c > 1.0e-9 && M_H2O_n > 1.0e-9) && !(M_H2O_rem_c > 1.0e-9 && M_Na_n > 1.0e-9)) { continue; }\n"
            "        let T_n = nr.z;\n"
            "        let xi_self_n = sw_eval_intra_rxn(M_Na_n, M_H2O_n, T_n, A_eff, Ea_R, dt);\n"
            "        let M_Na_rem_n = max(0.0, M_Na_n - 2.0 * SW_M_NA * xi_self_n);\n"
            "        let M_H2O_rem_n = max(0.0, M_H2O_n - 2.0 * SW_M_H2O * xi_self_n);\n"
            "        if (M_Na_rem_c > 1.0e-9 && M_H2O_rem_n > 1.0e-9) {\n"
            "          dM_Na_tot = dM_Na_tot + 2.0 * SW_M_NA * sw_eval_face_rxn(M_Na_rem_c, M_H2O_rem_n, T_c, T_n, M_Na_c, M_H2O_n, A_eff, Ea_R, dt);\n"
            "        }\n"
            "        if (M_H2O_rem_c > 1.0e-9 && M_Na_rem_n > 1.0e-9) {\n"
            "          dM_H2O_tot = dM_H2O_tot + 2.0 * SW_M_H2O * sw_eval_face_rxn(M_Na_rem_n, M_H2O_rem_c, T_n, T_c, M_Na_n, M_H2O_c, A_eff, Ea_R, dt);\n"
            "        }\n"
            "      }\n"
            "      if (M_Na_c > 1.0e-9 && dM_Na_tot > 0.0) { f_Na = min(0.75, dM_Na_tot / M_Na_c); }\n"
            "      if (M_H2O_c > 1.0e-9 && dM_H2O_tot > 0.0) { f_H2O = min(0.75, dM_H2O_tot / M_H2O_c); }\n"
            "      xi_tot = (f_Na * M_Na_c + f_H2O * M_H2O_c) / SW_M_RXN;\n"
            "    }\n"
            "    cell_rxn[aid] = vec4<f32>(f_Na, f_H2O, q_flare_kg, xi_tot);\n"
            "  }\n"
            "}\n\n"
        );
    }

    /* Module 7: sw_node_collect (3 storage buffers, wg=(4,4,4), 6x6x6 SRAM halo) */
    swbuf_cat(out,
        "// === MODULE: sw_node_collect ===\n"
        "@group(0) @binding(0) var<uniform> sw: SwParams;\n"
        "@group(0) @binding(1) var<storage, read> cell_active_id: array<u32>;\n"
    );
    if (use_sf64) {
        swbuf_cat(out, "@group(0) @binding(2) var<storage, read> cell_corners: array<vec4<u32>>;\n");
    } else {
        swbuf_cat(out, "@group(0) @binding(2) var<storage, read> cell_corners: array<vec4<f32>>;\n");
    }
    swbuf_cat(out,
        "@group(0) @binding(3) var<storage, read_write> grid_a: array<vec4<f32>>;\n\n"
        "var<workgroup> sh_aid: array<u32, 216>;\n\n"
        "@compute @workgroup_size(4, 4, 4)\n"
        "fn sw_node_collect(@builtin(workgroup_id) wgid: vec3<u32>, @builtin(local_invocation_id) lid: vec3<u32>, @builtin(global_invocation_id) gid: vec3<u32>) {\n"
        "  let gn = min(sw.u0.z, 32u); let n_grid = gn * gn * gn;\n"
        "  if (gn < 4u) { return; }\n"
        "  let lt = lid.z * 16u + lid.y * 4u + lid.x;\n"
        "  let gx0 = i32(wgid.x * 4u); let gy0 = i32(wgid.y * 4u); let gz0 = i32(wgid.z * 4u);\n"
        "  let gn_lim = i32(gn) - 2;\n"
        "  for (var h = lt; h < 216u; h = h + 64u) {\n"
        "    let hx = i32(h % 6u); let hy = i32((h / 6u) % 6u); let hz = i32(h / 36u);\n"
        "    let cx = gx0 + hx - 2; let cy = gy0 + hy - 2; let cz = gz0 + hz - 2;\n"
        "    var aid_v = 0xffffffffu;\n"
        "    if (cx >= 0 && cy >= 0 && cz >= 0 && cx < gn_lim && cy < gn_lim && cz < gn_lim) {\n"
        "      aid_v = cell_active_id[(u32(cz) * gn + u32(cy)) * gn + u32(cx)];\n"
        "    }\n"
        "    sh_aid[h] = aid_v;\n"
        "  }\n"
        "  workgroupBarrier();\n"
        "  let ix = gid.x; let iy = gid.y; let iz = gid.z;\n"
        "  if (ix >= gn || iy >= gn || iz >= gn) { return; }\n"
        "  let n_idx = (iz * gn + iy) * gn + ix;\n"
        "  let cc_len = arrayLength(&cell_corners);\n"
    );
    if (use_sf64) {
        swbuf_cat(out,
            "  var m_acc = F64_ZERO; var px_acc = F64_ZERO; var py_acc = F64_ZERO; var pz_acc = F64_ZERO;\n"
            "  var eth_acc = F64_ZERO; var cp_acc = F64_ZERO; var h2_acc = 0.0; var st_acc = 0.0;\n"
        );
    } else {
        swbuf_cat(out,
            "  var m_acc = 0.0; var p_acc = vec3<f32>(0.0);\n"
            "  var eth_acc = 0.0; var cp_acc = 0.0; var h2_acc = 0.0; var st_acc = 0.0;\n"
        );
    }
    swbuf_cat(out,
        "  for (var dz_i = 0u; dz_i < 3u; dz_i = dz_i + 1u) {\n"
        "    let c_off = 2u - dz_i; let hz_base = (lid.z + dz_i) * 36u;\n"
        "    for (var dy_i = 0u; dy_i < 3u; dy_i = dy_i + 1u) {\n"
        "      let b_off = 2u - dy_i; let hy_base = hz_base + (lid.y + dy_i) * 6u + lid.x;\n"
        "      for (var dx_i = 0u; dx_i < 3u; dx_i = dx_i + 1u) {\n"
        "        let aid = sh_aid[hy_base + dx_i];\n"
        "        if (aid == 0xffffffffu) { continue; }\n"
        "        let corner = (c_off * 3u + b_off) * 3u + (2u - dx_i);\n"
    );
    if (use_sf64) {
        swbuf_cat(out,
            "        let ci = (aid * 27u + corner) * 3u;\n"
            "        if (ci + 2u >= cc_len) { continue; }\n"
            "        let c0 = cell_corners[ci]; let c1 = cell_corners[ci + 1u]; let c2 = cell_corners[ci + 2u];\n"
            "        px_acc = f64_add(px_acc, c0.xy); py_acc = f64_add(py_acc, c0.zw);\n"
            "        pz_acc = f64_add(pz_acc, c1.xy); m_acc = f64_add(m_acc, c1.zw);\n"
            "        eth_acc = f64_add(eth_acc, f32_to_f64(bitcast<f32>(c2.x)));\n"
            "        cp_acc = f64_add(cp_acc, f32_to_f64(bitcast<f32>(c2.y)));\n"
            "        h2_acc = h2_acc + bitcast<f32>(c2.z); st_acc = st_acc + bitcast<f32>(c2.w);\n"
        );
    } else {
        swbuf_cat(out,
            "        let ci = (aid * 27u + corner) * 2u;\n"
            "        if (ci + 1u >= cc_len) { continue; }\n"
            "        let pm = cell_corners[ci]; let th = cell_corners[ci + 1u];\n"
            "        m_acc = m_acc + pm.w; p_acc = p_acc + pm.xyz;\n"
            "        eth_acc = eth_acc + th.x; cp_acc = cp_acc + th.y;\n"
            "        h2_acc = h2_acc + th.z; st_acc = st_acc + th.w;\n"
        );
    }
    swbuf_cat(out, "      }\n    }\n  }\n");
    if (use_sf64) {
        swbuf_cat(out,
            "  let m = f64_to_f32(m_acc);\n"
            "  if (!(m > 1.0e-12)) {\n"
            "    grid_a[n_idx] = vec4<f32>(0.0, 0.0, 0.0, sw.u6.x);\n"
            "    grid_a[n_grid + n_idx] = vec4<f32>(0.0);\n"
            "    return;\n"
            "  }\n"
            "  var v = vec3<f32>(f64_to_f32(f64_div(px_acc, m_acc)), f64_to_f32(f64_div(py_acc, m_acc)), f64_to_f32(f64_div(pz_acc, m_acc)));\n"
            "  let cp_f = f64_to_f32(cp_acc);\n"
            "  var T_node = sw.u6.x;\n"
            "  if (f64_lt(F64_EPS6, cp_acc)) { T_node = f64_to_f32(f64_clamp(f64_div(eth_acc, cp_acc), F64_T_MIN, F64_T_MAX)); }\n"
        );
    } else {
        swbuf_cat(out,
            "  let m = m_acc;\n"
            "  if (!(m > 1.0e-12)) {\n"
            "    grid_a[n_idx] = vec4<f32>(0.0, 0.0, 0.0, sw.u6.x);\n"
            "    grid_a[n_grid + n_idx] = vec4<f32>(0.0);\n"
            "    return;\n"
            "  }\n"
            "  var v = p_acc / m;\n"
            "  let cp_f = cp_acc;\n"
            "  let T_node = select(sw.u6.x, clamp(eth_acc / max(cp_f, 1.0e-6), 200.0, 4500.0), cp_f > 1.0e-6);\n"
        );
    }
    swbuf_cat(out,
        "  if (sw_is_nonfinite(v.x) || sw_is_nonfinite(v.y) || sw_is_nonfinite(v.z)) { v = vec3<f32>(0.0); }\n"
        "  let h2_frac = clamp(h2_acc / m, 0.0, 1.0);\n"
        "  let st_frac = clamp(st_acc / m, 0.0, 1.0);\n"
        "  grid_a[n_idx] = vec4<f32>(v, T_node);\n"
        "  grid_a[n_grid + n_idx] = vec4<f32>(m, cp_f, h2_frac, st_frac);\n"
        "}\n\n"
    );

    /* Module 8: sw_grid_update_thermal (2 storage buffers, exact symmetric 6-nbr conduction q_ij === -q_ji) */
    swbuf_cat(out,
        "// === MODULE: sw_grid_update_thermal ===\n"
        "@group(0) @binding(0) var<uniform> sw: SwParams;\n"
        "@group(0) @binding(1) var<storage, read> grid_a: array<vec4<f32>>;\n"
        "@group(0) @binding(2) var<storage, read_write> grid_b: array<vec4<f32>>;\n\n"
        "@compute @workgroup_size(4, 4, 4)\n"
        "fn sw_grid_update_thermal(@builtin(global_invocation_id) gid: vec3<u32>) {\n"
        "  let gn = min(sw.u0.z, 32u); let n_grid = gn * gn * gn; let flags = sw.u0.w;\n"
        "  let ix = gid.x; let iy = gid.y; let iz = gid.z;\n"
        "  if (gn < 4u || ix >= gn || iy >= gn || iz >= gn) { return; }\n"
        "  let n_idx = (iz * gn + iy) * gn + ix;\n"
        "  let vt = grid_a[n_idx]; let ma = grid_a[n_grid + n_idx];\n"
        "  let m = ma.x; let C_i = ma.y; let h2_f = ma.z; let st_f = ma.w;\n"
        "  if (!(m > 1.0e-12)) {\n"
        "    grid_b[n_idx] = vec4<f32>(0.0, 0.0, 0.0, sw.u6.x);\n"
        "    grid_b[n_grid + n_idx] = vec4<f32>(0.0);\n"
        "    return;\n"
        "  }\n"
        "  let dt = sw.u1.x; let dx = sw.u1.y; let inv_dx = sw.u1.z; let g_y = sw.u1.w;\n"
        "  var v = vt.xyz;\n"
        "  // Real density-contrast buoyancy on H2 and steam gas nodes\n"
        "  let phi_h2 = (h2_f * 150.0) / (1.0 + h2_f * 150.0);\n"
        "  let phi_st = (st_f * 15.0) / (1.0 + st_f * 15.0);\n"
        "  let phi_gas = min(1.0, phi_h2 + 0.65 * phi_st);\n"
        "  v.y = v.y + (g_y + 24.5 * phi_gas) * dt;\n"
        "  if (sw.u6.w > 0.0) { v = v * exp(-sw.u6.w * dt); }\n"
        "  // Strictly symmetric energy-conserving 6-neighbor thermal conduction (q_ij === -q_ji)\n"
        "  let T_pre = vt.w; var T_i = T_pre; var dT_i = 0.0;\n"
        "  if ((flags & 2u) != 0u && C_i > 1.0e-6) {\n"
    );
    if (use_sf64) {
        swbuf_cat(out,
            "    let dt64 = f32_to_f64(dt); let inv_dx64 = f32_to_f64(inv_dx); let ks64 = f32_to_f64(sw.u4.w);\n"
            "    let C_i64 = f32_to_f64(C_i); let T_i64 = f32_to_f64(T_pre);\n"
            "    let G_i = sw_node_conductance_f64(f32_to_f64(m), C_i64, ks64, inv_dx64);\n"
            "    var dE = F64_ZERO;\n"
            "    var nbrs = array<u32, 6>(0u, 0u, 0u, 0u, 0u, 0u);\n"
            "    var valid = array<bool, 6>(ix > 0u, ix + 1u < gn, iy > 0u, iy + 1u < gn, iz > 0u, iz + 1u < gn);\n"
            "    if (ix > 0u)      { nbrs[0] = n_idx - 1u; }\n"
            "    if (ix + 1u < gn) { nbrs[1] = n_idx + 1u; }\n"
            "    if (iy > 0u)      { nbrs[2] = n_idx - gn; }\n"
            "    if (iy + 1u < gn) { nbrs[3] = n_idx + gn; }\n"
            "    if (iz > 0u)      { nbrs[4] = n_idx - gn * gn; }\n"
            "    if (iz + 1u < gn) { nbrs[5] = n_idx + gn * gn; }\n"
            "    for (var nb_i = 0u; nb_i < 6u; nb_i = nb_i + 1u) {\n"
            "      if (!valid[nb_i]) { continue; }\n"
            "      let j = nbrs[nb_i]; let maj = grid_a[n_grid + j];\n"
            "      if (maj.x > 1.0e-12 && maj.y > 1.0e-6) {\n"
            "        let C_j64 = f32_to_f64(maj.y);\n"
            "        let G_j = sw_node_conductance_f64(f32_to_f64(maj.x), C_j64, ks64, inv_dx64);\n"
            "        let G_ij = f64_div(f64_mul(F64_TWO, f64_mul(G_i, G_j)), f64_max(f64_add(G_i, G_j), F64_EPS12));\n"
            "        let G_dt = f64_min(f64_mul(G_ij, dt64), f64_mul(F64_0P10, f64_min(C_i64, C_j64)));\n"
            "        dE = f64_add(dE, f64_mul(G_dt, f64_sub(f32_to_f64(grid_a[j].w), T_i64)));\n"
            "      }\n"
            "    }\n"
            "    let dT64 = f64_div(dE, C_i64);\n"
            "    let T_unclamped = f64_add(T_i64, dT64);\n"
            "    let T_post64 = f64_clamp(T_unclamped, F64_T_MIN, F64_T_MAX);\n"
            "    T_i = f64_to_f32(T_post64);\n"
            "    dT_i = f64_to_f32(f64_sub(T_post64, T_i64));\n"
        );
    } else {
        swbuf_cat(out,
            "    let G_i = sw_node_conductance(m, C_i, sw.u4.w, inv_dx);\n"
            "    var dE = 0.0;\n"
            "    var nbrs = array<u32, 6>(0u, 0u, 0u, 0u, 0u, 0u);\n"
            "    var valid = array<bool, 6>(ix > 0u, ix + 1u < gn, iy > 0u, iy + 1u < gn, iz > 0u, iz + 1u < gn);\n"
            "    if (ix > 0u)      { nbrs[0] = n_idx - 1u; }\n"
            "    if (ix + 1u < gn) { nbrs[1] = n_idx + 1u; }\n"
            "    if (iy > 0u)      { nbrs[2] = n_idx - gn; }\n"
            "    if (iy + 1u < gn) { nbrs[3] = n_idx + gn; }\n"
            "    if (iz > 0u)      { nbrs[4] = n_idx - gn * gn; }\n"
            "    if (iz + 1u < gn) { nbrs[5] = n_idx + gn * gn; }\n"
            "    for (var nb_i = 0u; nb_i < 6u; nb_i = nb_i + 1u) {\n"
            "      if (!valid[nb_i]) { continue; }\n"
            "      let j = nbrs[nb_i]; let maj = grid_a[n_grid + j];\n"
            "      if (maj.x > 1.0e-12 && maj.y > 1.0e-6) {\n"
            "        let G_j = sw_node_conductance(maj.x, maj.y, sw.u4.w, inv_dx);\n"
            "        let G_ij = (2.0 * (G_i * G_j)) / max(G_i + G_j, 1.0e-12);\n"
            "        let G_dt = min(G_ij * dt, 0.10 * min(C_i, maj.y));\n"
            "        dE = dE + G_dt * (grid_a[j].w - T_pre);\n"
            "      }\n"
            "    }\n"
            "    let dT_raw = dE / C_i;\n"
            "    let T_unclamped = T_pre + dT_raw;\n"
            "    T_i = clamp(T_unclamped, 200.0, 4500.0);\n"
            "    dT_i = select(T_i - T_pre, dT_raw, T_unclamped >= 200.0 && T_unclamped <= 4500.0);\n"
        );
    }
    swbuf_cat(out,
        "  }\n"
        "  // Container wall BCs on [0, 3]^3\n"
        "  if (iy <= 2u && v.y < 0.0) { v.y = 0.0; v.x = v.x * 0.96; v.z = v.z * 0.96; }\n"
        "  if (iy >= gn - 3u && v.y > 0.0) { v.y = 0.0; }\n"
        "  if (ix <= 2u && v.x < 0.0) { v.x = 0.0; }\n"
        "  if (ix >= gn - 3u && v.x > 0.0) { v.x = 0.0; }\n"
        "  if (iz <= 2u && v.z < 0.0) { v.z = 0.0; }\n"
        "  if (iz >= gn - 3u && v.z > 0.0) { v.z = 0.0; }\n"
        "  let v_cap = min(40.0, 0.45 * dx / max(dt, 1.0e-5));\n"
        "  let spd = length(v);\n"
        "  if (spd > v_cap) { v = v * (v_cap / spd); }\n"
        "  grid_b[n_idx] = vec4<f32>(v, T_i);\n"
        "  grid_b[n_grid + n_idx] = vec4<f32>(m, C_i, dT_i, st_f);\n"
        "}\n\n"
    );

    /* Module 9: sw_g2p_chem_update (5 storage buffers, exact FLIP dT_grid + direct stoichiometry + capped H2 flare) */
    swbuf_cat(out,
        "// === MODULE: sw_g2p_chem_update ===\n"
        "@group(0) @binding(0) var<uniform> sw: SwParams;\n"
        "@group(0) @binding(1) var<storage, read> grid_b: array<vec4<f32>>;\n"
        "@group(0) @binding(2) var<storage, read> cell_active_id: array<u32>;\n"
        "@group(0) @binding(3) var<storage, read> cell_rxn: array<vec4<f32>>;\n"
        "@group(0) @binding(4) var<storage, read> sorted_pidx: array<u32>;\n"
        "@group(0) @binding(5) var<storage, read_write> p_soa: array<vec4<f32>>;\n\n"
        "@compute @workgroup_size(64)\n"
        "fn sw_g2p_chem_update(@builtin(global_invocation_id) gid: vec3<u32>) {\n"
        "  let si = gid.x; let cap = sw.u0.x;\n"
        "  let gn = min(sw.u0.z, 32u);\n"
        "  if (si >= cap || gn < 4u) { return; }\n"
        "  let pi = sorted_pidx[si];\n"
        "  if (pi >= cap) { return; }\n"
        "  let pos_m = p_soa[pi]; let m_tot = pos_m.w;\n"
        "  if (m_tot <= 0.0) { return; }\n"
        "  let n_grid = gn * gn * gn; let flags = sw.u0.w;\n"
        "  let dt = sw.u1.x; let dx = sw.u1.y; let inv_dx = sw.u1.z;\n"
        "  let gx = clamp(pos_m.x * inv_dx, 1.1, f32(gn) - 2.1);\n"
        "  let gy = clamp(pos_m.y * inv_dx, 1.1, f32(gn) - 2.1);\n"
        "  let gz = clamp(pos_m.z * inv_dx, 1.1, f32(gn) - 2.1);\n"
        "  let bx = i32(clamp(i32(floor(gx - 0.5)), 0, i32(gn) - 3));\n"
        "  let by = i32(clamp(i32(floor(gy - 0.5)), 0, i32(gn) - 3));\n"
        "  let bz = i32(clamp(i32(floor(gz - 0.5)), 0, i32(gn) - 3));\n"
        "  let cid = (u32(bz) * gn + u32(by)) * gn + u32(bx);\n"
        "  let fx = gx - f32(bx); let fy = gy - f32(by); let fz = gz - f32(bz);\n"
        "  let wx = max(sw_bspline_w(fx), vec3<f32>(0.0));\n"
        "  let wy = max(sw_bspline_w(fy), vec3<f32>(0.0));\n"
        "  let wz = max(sw_bspline_w(fz), vec3<f32>(0.0));\n"
        "  let wxd = wx * (vec3<f32>(-fx, 1.0 - fx, 2.0 - fx) * (4.0 * inv_dx));\n"
        "  let wyd = wy * (vec3<f32>(-fy, 1.0 - fy, 2.0 - fy) * (4.0 * inv_dx));\n"
        "  let wzd = wz * (vec3<f32>(-fz, 1.0 - fz, 2.0 - fz) * (4.0 * inv_dx));\n"
        "  var v_new = vec3<f32>(0.0);\n"
        "  var c0 = vec3<f32>(0.0); var c1 = vec3<f32>(0.0); var c2 = vec3<f32>(0.0);\n"
        "  var dt_grid = 0.0;\n"
        "  for (var c = 0; c < 3; c = c + 1) {\n"
        "    let z_base = u32(bz + c) * gn;\n"
        "    var pv = vec3<f32>(0.0); var pc0 = vec3<f32>(0.0); var pc1 = vec3<f32>(0.0);\n"
        "    var pdt = 0.0;\n"
        "    for (var b_i = 0; b_i < 3; b_i = b_i + 1) {\n"
        "      let rb = (z_base + u32(by + b_i)) * gn + u32(bx);\n"
        "      let g0 = grid_b[rb]; let g1 = grid_b[rb + 1u]; let g2 = grid_b[rb + 2u];\n"
        "      let d0 = grid_b[n_grid + rb].z; let d1 = grid_b[n_grid + rb + 1u].z; let d2 = grid_b[n_grid + rb + 2u].z;\n"
        "      let rv = wx.x * g0.xyz + wx.y * g1.xyz + wx.z * g2.xyz;\n"
        "      let rc0 = wxd.x * g0.xyz + wxd.y * g1.xyz + wxd.z * g2.xyz;\n"
        "      let wyb = wy[b_i];\n"
        "      pv = pv + wyb * rv; pc0 = pc0 + wyb * rc0; pc1 = pc1 + wyd[b_i] * rv;\n"
        "      pdt = pdt + wyb * (wx.x * d0 + wx.y * d1 + wx.z * d2);\n"
        "    }\n"
        "    let wzc = wz[c];\n"
        "    v_new = v_new + wzc * pv; c0 = c0 + wzc * pc0; c1 = c1 + wzc * pc1; c2 = c2 + wzd[c] * pv;\n"
        "    dt_grid = dt_grid + wzc * pdt;\n"
        "  }\n"
        "  // Exact conservative stoichiometric mass exchange from host cell\n"
        "  let vel_T = p_soa[cap + pi]; let sp_old = p_soa[2u * cap + pi]; let ph = p_soa[3u * cap + pi];\n"
        "  var pmeta = p_soa[11u * cap + pi];\n"
        "  let T_old = vel_T.w; let am_old = clamp(ph.x, 0.0, 1.0); let av_old = clamp(ph.y, 0.0, 1.0);\n"
        "  let aid = cell_active_id[cid];\n"
        "  var sp = sp_old; var q_rxn_W = 0.0; var T_new = T_old; var am_new = am_old; var av_new = av_old; var H_new = ph.z;\n"
    );
    if (use_sf64) {
        swbuf_cat(out,
            "  var na64 = f32_to_f64(sp_old.x); var w64 = f32_to_f64(sp_old.y);\n"
            "  var oh64 = f32_to_f64(sp_old.z); var h264 = f32_to_f64(sp_old.w);\n"
            "  let cp_old64 = sw_species_cp_f64(na64, w64, oh64, h264);\n"
            "  var q_rxn64 = F64_ZERO; var q_flare64 = F64_ZERO; var reacted = false;\n"
            "  let dt64 = f64_max(f32_to_f64(dt), F64_EPS6);\n"
            "  let rxn_len = arrayLength(&cell_rxn);\n"
            "  if (aid != 0xffffffffu && aid < rxn_len) {\n"
            "    let rx = cell_rxn[aid];\n"
            "    let f_Na = rx.x; let f_H2O = rx.y; let q_flare_kg = rx.z;\n"
            "    if (f_Na > 0.0 || f_H2O > 0.0) {\n"
            "      reacted = true;\n"
            "      let d_na = f64_mul(na64, f32_to_f64(f_Na));\n"
            "      let d_w = f64_mul(w64, f32_to_f64(f_H2O));\n"
            "      na64 = f64_max(F64_ZERO, f64_sub(na64, d_na));\n"
            "      w64 = f64_max(F64_ZERO, f64_sub(w64, d_w));\n"
            "      let d_tot = f64_add(d_na, d_w);\n"
            "      let d_h2 = f64_mul(d_tot, F64_R_H2);\n"
            "      let d_naoh = f64_sub(d_tot, d_h2);\n"
            "      oh64 = f64_add(oh64, d_naoh);\n"
            "      h264 = f64_add(h264, d_h2);\n"
            "      sp = vec4<f32>(f64_to_f32(na64), f64_to_f32(w64), f64_to_f32(oh64), f64_to_f32(h264));\n"
            "      let dxi_p = f64_div(d_tot, F64_M_RXN);\n"
            "      q_rxn64 = f64_mul(dxi_p, f32_to_f64(sw.u3.y));\n"
            "      q_rxn_W = f64_to_f32(f64_div(q_rxn64, dt64));\n"
            "      pmeta.y = f64_to_f32(f64_add(f32_to_f64(pmeta.y), dxi_p));\n"
            "    }\n"
            "    if (q_flare_kg > 0.0 && f64_lt(F64_ZERO, h264)) {\n"
            "      let fl_cap = f64_mul(h264, F64_1P2E8);\n"
            "      let fl_rem = f64_max(F64_ZERO, f64_sub(fl_cap, f32_to_f64(pmeta.w)));\n"
            "      if (f64_lt(F64_ZERO, fl_rem)) {\n"
            "        q_flare64 = f64_min(f64_mul(h264, f32_to_f64(q_flare_kg)), fl_rem);\n"
            "        pmeta.w = f64_to_f32(f64_add(f32_to_f64(pmeta.w), q_flare64));\n"
            "        q_rxn_W = q_rxn_W + f64_to_f32(f64_div(q_flare64, dt64));\n"
            "      }\n"
            "    }\n"
            "  }\n"
            "  let cp_new64 = sw_species_cp_f64(na64, w64, oh64, h264);\n"
            "  let t_melt64 = f32_to_f64(sw.u5.x); let l_fus64 = f32_to_f64(sw.u5.y);\n"
            "  let t_boil64 = f32_to_f64(sw.u5.z); let l_vap64 = f32_to_f64(sw.u5.w);\n"
            "  var H_cur64 = f32_to_f64(ph.z);\n"
            "  if (reacted || !(ph.z > 0.0)) {\n"
            "    H_cur64 = f64_add(f64_mul(cp_new64, f32_to_f64(T_old)),\n"
            "              f64_add(f64_mul(f32_to_f64(am_old), f64_mul(na64, l_fus64)),\n"
            "                      f64_mul(f32_to_f64(av_old), f64_mul(w64, l_vap64))));\n"
            "  }\n"
            "  if ((flags & 2u) != 0u) { H_cur64 = f64_add(H_cur64, f64_mul(cp_old64, f32_to_f64(dt_grid))); }\n"
            "  H_cur64 = f64_add(H_cur64, f64_add(q_rxn64, q_flare64));\n"
            "  let th64 = sw_invert_enthalpy_f64(H_cur64, na64, w64, oh64, h264, t_melt64, l_fus64, t_boil64, l_vap64);\n"
            "  T_new = f64_to_f32(th64.T); am_new = f64_to_f32(th64.am); av_new = f64_to_f32(th64.av); H_new = f64_to_f32(th64.H);\n"
        );
    } else {
        swbuf_cat(out,
            "  let cp_old = sw_species_cp(sp_old);\n"
            "  var q_rxn_J = 0.0; var q_flare_J = 0.0; var reacted = false;\n"
            "  let rxn_len = arrayLength(&cell_rxn);\n"
            "  if (aid != 0xffffffffu && aid < rxn_len) {\n"
            "    let rx = cell_rxn[aid];\n"
            "    let f_Na = rx.x; let f_H2O = rx.y; let q_flare_kg = rx.z;\n"
            "    if (f_Na > 0.0 || f_H2O > 0.0) {\n"
            "      reacted = true;\n"
            "      let d_na = sp.x * f_Na;\n"
            "      let d_w = sp.y * f_H2O;\n"
            "      let m_na_new = max(0.0, sp.x - d_na);\n"
            "      let m_w_new = max(0.0, sp.y - d_w);\n"
            "      let d_tot = d_na + d_w;\n"
            "      let d_h2 = d_tot * SW_R_H2;\n"
            "      let d_naoh = d_tot - d_h2;\n"
            "      sp = vec4<f32>(m_na_new, m_w_new, sp.z + d_naoh, sp.w + d_h2);\n"
            "      let dxi_p = d_tot / SW_M_RXN;\n"
            "      q_rxn_J = dxi_p * sw.u3.y;\n"
            "      q_rxn_W = q_rxn_J / max(dt, 1.0e-6);\n"
            "      pmeta.y = pmeta.y + dxi_p;\n"
            "    }\n"
            "    if (q_flare_kg > 0.0 && sp.w > 0.0) {\n"
            "      let fl_rem = max(0.0, sp.w * SW_H2_LHV - pmeta.w);\n"
            "      if (fl_rem > 0.0) {\n"
            "        q_flare_J = min(sp.w * q_flare_kg, fl_rem);\n"
            "        pmeta.w = pmeta.w + q_flare_J;\n"
            "        q_rxn_W = q_rxn_W + q_flare_J / max(dt, 1.0e-6);\n"
            "      }\n"
            "    }\n"
            "  }\n"
            "  // Enthalpy update (exact FLIP dT_grid) & exact latent-heat plateau inversion\n"
            "  let cp_new = sw_species_cp(sp);\n"
            "  let t_melt = sw.u5.x; let l_fus = sw.u5.y; let t_boil = sw.u5.z; let l_vap = sw.u5.w;\n"
            "  var H_cur = select(cp_new * T_old + am_old * sp.x * l_fus + av_old * sp.y * l_vap, ph.z, !reacted && ph.z > 0.0);\n"
            "  if ((flags & 2u) != 0u) { H_cur = H_cur + cp_old * dt_grid; }\n"
            "  H_cur = H_cur + q_rxn_J + q_flare_J;\n"
            "  let th_res = sw_invert_enthalpy(H_cur, sp, t_melt, l_fus, t_boil, l_vap);\n"
            "  T_new = th_res.x; am_new = th_res.y; av_new = th_res.z; H_new = th_res.w;\n"
        );
    }
    swbuf_cat(out,
        "  // Advect position within [2.05*dx, (gn-2.05)*dx]\n"
        "  let lo_p = 2.05 * dx; let hi_p = (f32(gn) - 2.05) * dx;\n"
        "  var x_new = pos_m.xyz + dt * v_new;\n"
        "  x_new = clamp(x_new, vec3<f32>(lo_p), vec3<f32>(hi_p));\n"
        "  // Deformation gradient F & J2 plasticity / fluid reset\n"
        "  let f0_j = p_soa[4u * cap + pi]; let f1_pl = p_soa[5u * cap + pi]; let f2_v0 = p_soa[6u * cap + pi];\n"
        "  var pl_str = f1_pl.w; let vol0 = f2_v0.w;\n"
        "  let y_na_s = (sp.x / m_tot) * (1.0 - am_new);\n"
        "  var nf0 = vec3<f32>(1.0, 0.0, 0.0); var nf1 = vec3<f32>(0.0, 1.0, 0.0); var nf2 = vec3<f32>(0.0, 0.0, 1.0);\n"
        "  var J_new = 1.0;\n"
        "  if (y_na_s > 0.25) {\n"
        "    let F_old = mat3x3<f32>(f0_j.xyz, f1_pl.xyz, f2_v0.xyz);\n"
        "    let eye = mat3x3<f32>(vec3<f32>(1.0, 0.0, 0.0), vec3<f32>(0.0, 1.0, 0.0), vec3<f32>(0.0, 0.0, 1.0));\n"
        "    let C_m = mat3x3<f32>(c0, c1, c2);\n"
        "    var F_n = (eye + dt * C_m) * F_old;\n"
        "    let d_f = sw_mat3_det(F_n);\n"
        "    J_new = select(0.5, clamp(d_f, 0.45, 2.2), d_f > 0.05);\n"
        "    if (d_f > 0.05) { F_n = F_n * pow(J_new / d_f, 1.0 / 3.0); } else { F_n = eye * pow(J_new, 1.0 / 3.0); }\n"
        "    let B = F_n * transpose(F_n);\n"
        "    let tr3 = (B[0].x + B[1].y + B[2].z) * (1.0 / 3.0);\n"
        "    let d00 = B[0].x - tr3; let d11 = B[1].y - tr3; let d22 = B[2].z - tr3;\n"
        "    let dev_n2 = d00*d00 + d11*d11 + d22*d22 + 2.0*(B[0].y*B[0].y + B[0].z*B[0].z + B[1].z*B[1].z);\n"
        "    let tau_eq = sw.u3.w * pow(J_new, -2.0 / 3.0) * sqrt(max(0.0, 1.5 * dev_n2));\n"
        "    if (tau_eq > sw.u6.y) {\n"
        "      let beta = clamp(sw.u6.y / tau_eq, 0.25, 1.0);\n"
        "      let j13 = pow(J_new, 1.0 / 3.0);\n"
        "      let F_iso = F_n * (1.0 / max(j13, 1.0e-5));\n"
        "      F_n = (beta * F_iso + (1.0 - beta) * eye) * j13;\n"
        "      let d_p = sw_mat3_det(F_n);\n"
        "      if (d_p > 0.05) { F_n = F_n * pow(J_new / d_p, 1.0 / 3.0); }\n"
        "      pl_str = pl_str + (1.0 - beta) * 0.5;\n"
        "    }\n"
        "    nf0 = F_n[0]; nf1 = F_n[1]; nf2 = F_n[2];\n"
        "  } else {\n"
        "    let J_prev = clamp(f0_j.w, 0.5, 2.0);\n"
        "    J_new = clamp(J_prev * (1.0 + dt * (c0.x + c1.y + c2.z)), 0.5, 2.0);\n"
        "    let s_j = pow(J_new, 1.0 / 3.0);\n"
        "    nf0 = vec3<f32>(s_j, 0.0, 0.0); nf1 = vec3<f32>(0.0, s_j, 0.0); nf2 = vec3<f32>(0.0, 0.0, s_j);\n"
        "  }\n"
        "  var pflag = 0.0;\n"
        "  if (sp.w > 0.002 * m_tot || av_new > 0.25) { pflag = 4.0; }\n"
        "  else if (sp.z > 0.25 * m_tot) { pflag = 3.0; }\n"
        "  else if (pmeta.x > 0.5) { pflag = select(1.0, 2.0, am_new >= 0.5); }\n"
        "  pmeta.z = pflag;\n"
        "  let vis = sw_compute_vis_rgba(sp, m_tot, T_new, am_new, av_new, q_rxn_W);\n"
        "  p_soa[pi] = vec4<f32>(x_new, m_tot);\n"
        "  p_soa[cap + pi] = vec4<f32>(v_new, T_new);\n"
        "  p_soa[2u * cap + pi] = sp;\n"
        "  p_soa[3u * cap + pi] = vec4<f32>(am_new, av_new, H_new, q_rxn_W);\n"
        "  p_soa[4u * cap + pi] = vec4<f32>(nf0, J_new);\n"
        "  p_soa[5u * cap + pi] = vec4<f32>(nf1, pl_str);\n"
        "  p_soa[6u * cap + pi] = vec4<f32>(nf2, vol0);\n"
        "  p_soa[7u * cap + pi] = vec4<f32>(c0, 0.0);\n"
        "  p_soa[8u * cap + pi] = vec4<f32>(c1, 0.0);\n"
        "  p_soa[9u * cap + pi] = vec4<f32>(c2, 0.0);\n"
        "  p_soa[10u * cap + pi] = vis;\n"
        "  p_soa[11u * cap + pi] = pmeta;\n"
        "}\n\n"
    );

    /* Module 10: sw_telemetry_reduce (2 storage buffers, wg=64, 64-byte packet, fast-math-proof 53-bit u32-pair IEEE-754 mass reduction) */
    swbuf_cat(out,
        "// === MODULE: sw_telemetry_reduce ===\n"
        "@group(0) @binding(0) var<uniform> sw: SwParams;\n"
        "@group(0) @binding(1) var<storage, read> p_soa: array<vec4<f32>>;\n"
        "@group(0) @binding(2) var<storage, read_write> telemetry_out: array<u32>;\n\n"
    );
    if (!use_sf64) {
        swbuf_cat(out,
            "fn sw_t64_from_pos_f32(x: f32) -> vec2<u32> {\n"
            "  let u = bitcast<u32>(x);\n"
            "  let e32 = (u >> 23u) & 0xFFu;\n"
            "  let fm = u & 0x7FFFFFu;\n"
            "  if ((u & 0x80000000u) != 0u || e32 == 0u || e32 == 0xFFu) { return vec2<u32>(0u, 0u); }\n"
            "  let e64 = e32 + 896u;\n"
            "  return vec2<u32>(fm << 29u, (e64 << 20u) | (fm >> 3u));\n"
            "}\n"
            "fn sw_t64_add_pos(a_in: vec2<u32>, b_in: vec2<u32>) -> vec2<u32> {\n"
            "  if ((a_in.x | a_in.y) == 0u) { return b_in; }\n"
            "  if ((b_in.x | b_in.y) == 0u) { return a_in; }\n"
            "  var a = a_in; var b = b_in;\n"
            "  if (a.y < b.y || (a.y == b.y && a.x < b.x)) { a = b_in; b = a_in; }\n"
            "  var ea = a.y >> 20u; let eb = b.y >> 20u;\n"
            "  let diff = ea - eb;\n"
            "  if (diff >= 55u) { return a; }\n"
            "  let ma = vec2<u32>(a.x, (a.y & 0xFFFFFu) | 0x100000u);\n"
            "  let mb = vec2<u32>(b.x, (b.y & 0xFFFFFu) | 0x100000u);\n"
            "  var sb_lo = mb.x; var sb_hi = mb.y; var sticky = 0u;\n"
            "  if (diff > 0u) {\n"
            "    if (diff < 32u) {\n"
            "      let rsh = 32u - diff;\n"
            "      sticky = select(0u, 1u, (mb.x << rsh) != 0u);\n"
            "      sb_lo = (mb.x >> diff) | (mb.y << rsh);\n"
            "      sb_hi = mb.y >> diff;\n"
            "    } else {\n"
            "      let d2 = diff - 32u;\n"
            "      sticky = select(0u, 1u, mb.x != 0u || (d2 > 0u && (mb.y << (32u - d2)) != 0u));\n"
            "      sb_lo = select(mb.y >> d2, 0u, d2 >= 32u);\n"
            "      sb_hi = 0u;\n"
            "    }\n"
            "  }\n"
            "  var s_lo = ma.x + sb_lo;\n"
            "  let c0 = select(0u, 1u, s_lo < ma.x);\n"
            "  var s_hi = ma.y + sb_hi + c0;\n"
            "  if ((s_hi & 0x200000u) != 0u) {\n"
            "    let rb = s_lo & 1u;\n"
            "    s_lo = (s_lo >> 1u) | (s_hi << 31u);\n"
            "    s_hi = s_hi >> 1u;\n"
            "    ea = ea + 1u;\n"
            "    if (rb != 0u && (sticky != 0u || (s_lo & 1u) != 0u)) {\n"
            "      s_lo = s_lo + 1u;\n"
            "      if (s_lo == 0u) { s_hi = s_hi + 1u; }\n"
            "      if ((s_hi & 0x200000u) != 0u) {\n"
            "        s_lo = (s_lo >> 1u) | (s_hi << 31u);\n"
            "        s_hi = s_hi >> 1u;\n"
            "        ea = ea + 1u;\n"
            "      }\n"
            "    }\n"
            "  }\n"
            "  return vec2<u32>(s_lo, (ea << 20u) | (s_hi & 0xFFFFFu));\n"
            "}\n"
            "fn sw_t64_to_pos_f32_bits(a: vec2<u32>) -> u32 {\n"
            "  if ((a.x | a.y) == 0u) { return 0u; }\n"
            "  let e64 = a.y >> 20u;\n"
            "  if (e64 <= 896u) { return 0u; }\n"
            "  let e32 = e64 - 896u;\n"
            "  if (e32 >= 255u) { return 0x7F800000u; }\n"
            "  let sig23 = ((a.y & 0xFFFFFu) << 3u) | (a.x >> 29u);\n"
            "  let rem29 = a.x & 0x1FFFFFFFu;\n"
            "  let rup = (rem29 > 0x10000000u) || (rem29 == 0x10000000u && (sig23 & 1u) != 0u);\n"
            "  return ((e32 << 23u) | sig23) + select(0u, 1u, rup);\n"
            "}\n"
        );
    }
    swbuf_cat(out,
        "var<workgroup> tr_m_tot_na: array<vec4<u32>, 64>;\n"
        "var<workgroup> tr_m_w_oh: array<vec4<u32>, 64>;\n"
        "var<workgroup> tr_m_h2_st: array<vec4<u32>, 64>;\n"
        "var<workgroup> tr_b: array<vec4<f32>, 64>;\n"
        "var<workgroup> tr_c: array<vec4<f32>, 64>;\n"
        "var<workgroup> tr_u: array<vec4<u32>, 64>;\n\n"
        "@compute @workgroup_size(64)\n"
        "fn sw_telemetry_reduce(@builtin(local_invocation_id) lid: vec3<u32>) {\n"
        "  let tid = lid.x; let cap = sw.u0.x;\n"
        "  var m_tot = vec2<u32>(0u, 0u); var m_na = vec2<u32>(0u, 0u);\n"
        "  var m_h2o = vec2<u32>(0u, 0u); var m_naoh = vec2<u32>(0u, 0u);\n"
        "  var m_h2 = vec2<u32>(0u, 0u); var m_st = vec2<u32>(0u, 0u);\n"
        "  var t_max = 0.0; var y_h2_max = 0.0;\n"
        "  var xi_tot = 0.0; var e_kin = 0.0; var e_th = 0.0; var q_tot = 0.0;\n"
        "  var nans = 0u; var h_lo = 0x811c9dc5u ^ (tid * 0x9e3779b9u); var h_hi = 0x01000193u + tid; var act = 0u;\n"
        "  for (var i = tid; i < cap; i = i + 64u) {\n"
        "    let pm = p_soa[i]; let vt = p_soa[cap + i]; let sp = p_soa[2u * cap + i];\n"
        "    let ph = p_soa[3u * cap + i]; let mt = p_soa[11u * cap + i];\n"
        "    let bad = sw_is_nonfinite(pm.x) || sw_is_nonfinite(pm.y) || sw_is_nonfinite(pm.z) || sw_is_nonfinite(pm.w) ||\n"
        "              sw_is_nonfinite(vt.x) || sw_is_nonfinite(vt.y) || sw_is_nonfinite(vt.z) || sw_is_nonfinite(vt.w) ||\n"
        "              sw_is_nonfinite(sp.x) || sw_is_nonfinite(sp.y) || sw_is_nonfinite(sp.z) || sw_is_nonfinite(sp.w) ||\n"
        "              sw_is_nonfinite(ph.z);\n"
        "    if (bad) { nans = nans + 1u; }\n"
        "    else if (pm.w > 0.0) {\n"
        "      act = act + 1u;\n"
    );
    if (use_sf64) {
        swbuf_cat(out,
            "      m_tot = f64_add(m_tot, f32_to_f64(pm.w));\n"
            "      m_na = f64_add(m_na, f32_to_f64(sp.x));\n"
            "      m_h2o = f64_add(m_h2o, f32_to_f64(sp.y));\n"
            "      m_naoh = f64_add(m_naoh, f32_to_f64(sp.z));\n"
            "      m_h2 = f64_add(m_h2, f32_to_f64(sp.w));\n"
            "      m_st = f64_add(m_st, f32_to_f64(sp.y * clamp(ph.y, 0.0, 1.0)));\n"
        );
    } else {
        swbuf_cat(out,
            "      m_tot = sw_t64_add_pos(m_tot, sw_t64_from_pos_f32(pm.w));\n"
            "      m_na = sw_t64_add_pos(m_na, sw_t64_from_pos_f32(sp.x));\n"
            "      m_h2o = sw_t64_add_pos(m_h2o, sw_t64_from_pos_f32(sp.y));\n"
            "      m_naoh = sw_t64_add_pos(m_naoh, sw_t64_from_pos_f32(sp.z));\n"
            "      m_h2 = sw_t64_add_pos(m_h2, sw_t64_from_pos_f32(sp.w));\n"
            "      m_st = sw_t64_add_pos(m_st, sw_t64_from_pos_f32(sp.y * clamp(ph.y, 0.0, 1.0)));\n"
        );
    }
    swbuf_cat(out,
        "      t_max = max(t_max, vt.w);\n"
        "      if (sp.w > 1.0e-7) { y_h2_max = max(y_h2_max, pm.y); }\n"
        "      xi_tot = xi_tot + mt.y;\n"
        "      e_kin = e_kin + 0.5 * pm.w * dot(vt.xyz, vt.xyz);\n"
        "      e_th = e_th + ph.z; q_tot = q_tot + ph.w;\n"
        "    }\n"
        "    let w0 = bitcast<u32>(pm.x) ^ (bitcast<u32>(pm.y) * 0x9e3779b1u) ^ bitcast<u32>(pm.z);\n"
        "    let w1 = bitcast<u32>(vt.w) ^ (bitcast<u32>(sp.x) * 0x85ebca77u) ^ bitcast<u32>(sp.w);\n"
        "    h_lo = (h_lo ^ w0) * 0x01000193u;\n"
        "    h_hi = (h_hi ^ w1) * 0x01000193u;\n"
        "  }\n"
        "  tr_m_tot_na[tid] = vec4<u32>(m_tot, m_na);\n"
        "  tr_m_w_oh[tid] = vec4<u32>(m_h2o, m_naoh);\n"
        "  tr_m_h2_st[tid] = vec4<u32>(m_h2, m_st);\n"
        "  tr_b[tid] = vec4<f32>(0.0, 0.0, t_max, y_h2_max);\n"
        "  tr_c[tid] = vec4<f32>(xi_tot, e_kin, e_th, q_tot);\n"
        "  tr_u[tid] = vec4<u32>(nans, h_lo, h_hi, act);\n"
        "  workgroupBarrier();\n"
        "  for (var s = 32u; s > 0u; s = s >> 1u) {\n"
        "    if (tid < s) {\n"
        "      let a0 = tr_m_tot_na[tid]; let b0 = tr_m_tot_na[tid + s];\n"
        "      let a1 = tr_m_w_oh[tid]; let b1 = tr_m_w_oh[tid + s];\n"
        "      let a2 = tr_m_h2_st[tid]; let b2 = tr_m_h2_st[tid + s];\n"
    );
    if (use_sf64) {
        swbuf_cat(out,
            "      tr_m_tot_na[tid] = vec4<u32>(f64_add(a0.xy, b0.xy), f64_add(a0.zw, b0.zw));\n"
            "      tr_m_w_oh[tid] = vec4<u32>(f64_add(a1.xy, b1.xy), f64_add(a1.zw, b1.zw));\n"
            "      tr_m_h2_st[tid] = vec4<u32>(f64_add(a2.xy, b2.xy), f64_add(a2.zw, b2.zw));\n"
        );
    } else {
        swbuf_cat(out,
            "      tr_m_tot_na[tid] = vec4<u32>(sw_t64_add_pos(a0.xy, b0.xy), sw_t64_add_pos(a0.zw, b0.zw));\n"
            "      tr_m_w_oh[tid] = vec4<u32>(sw_t64_add_pos(a1.xy, b1.xy), sw_t64_add_pos(a1.zw, b1.zw));\n"
            "      tr_m_h2_st[tid] = vec4<u32>(sw_t64_add_pos(a2.xy, b2.xy), sw_t64_add_pos(a2.zw, b2.zw));\n"
        );
    }
    swbuf_cat(out,
        "      let ob = tr_b[tid + s]; let oc = tr_c[tid + s]; let ou = tr_u[tid + s];\n"
        "      tr_b[tid] = vec4<f32>(0.0, 0.0, max(tr_b[tid].z, ob.z), max(tr_b[tid].w, ob.w));\n"
        "      tr_c[tid] = tr_c[tid] + oc;\n"
        "      tr_u[tid] = vec4<u32>(tr_u[tid].x + ou.x, (tr_u[tid].y ^ ou.y) * 0x01000193u, (tr_u[tid].z ^ ou.z) * 0x01000193u, tr_u[tid].w + ou.w);\n"
        "    }\n"
        "    workgroupBarrier();\n"
        "  }\n"
        "  if (tid == 0u) {\n"
        "    let m0 = tr_m_tot_na[0u]; let m1 = tr_m_w_oh[0u]; let m2 = tr_m_h2_st[0u];\n"
        "    let rb = tr_b[0u]; let rc = tr_c[0u]; let ru = tr_u[0u];\n"
    );
    if (use_sf64) {
        swbuf_cat(out,
            "    telemetry_out[0u] = bitcast<u32>(f64_to_f32(m0.xy)); telemetry_out[1u] = bitcast<u32>(f64_to_f32(m0.zw));\n"
            "    telemetry_out[2u] = bitcast<u32>(f64_to_f32(m1.xy)); telemetry_out[3u] = bitcast<u32>(f64_to_f32(m1.zw));\n"
            "    telemetry_out[4u] = bitcast<u32>(f64_to_f32(m2.xy)); telemetry_out[5u] = bitcast<u32>(f64_to_f32(m2.zw));\n"
        );
    } else {
        swbuf_cat(out,
            "    telemetry_out[0u] = sw_t64_to_pos_f32_bits(m0.xy); telemetry_out[1u] = sw_t64_to_pos_f32_bits(m0.zw);\n"
            "    telemetry_out[2u] = sw_t64_to_pos_f32_bits(m1.xy); telemetry_out[3u] = sw_t64_to_pos_f32_bits(m1.zw);\n"
            "    telemetry_out[4u] = sw_t64_to_pos_f32_bits(m2.xy); telemetry_out[5u] = sw_t64_to_pos_f32_bits(m2.zw);\n"
        );
    }
    swbuf_cat(out,
        "    telemetry_out[6u] = bitcast<u32>(rb.z); telemetry_out[7u] = bitcast<u32>(rb.w);\n"
        "    telemetry_out[8u] = bitcast<u32>(rc.x); telemetry_out[9u] = bitcast<u32>(rc.y);\n"
        "    telemetry_out[10u] = bitcast<u32>(rc.z); telemetry_out[11u] = bitcast<u32>(rc.w);\n"
        "    telemetry_out[12u] = ru.x; telemetry_out[13u] = ru.y;\n"
        "    telemetry_out[14u] = ru.z; telemetry_out[15u] = ru.w;\n"
        "  }\n"
        "}\n"
    );

    return out->oom ? EWGSL_ERR_ALLOC : EWGSL_OK;
}

/* ============================================================================
 * Backend 2: Apple Metal Shading Language (MSL 3.0)
 * ========================================================================== */

static EshkolWgslStatus sw_emit_metal_laws(const EshkolSwKernelSpec* spec, EshkolWgslBuf* out) {
    EshkolWgslStatus st = EWGSL_OK;

    swbuf_cat(out, "inline float sw_arrhenius_rate(float T_k, float A_rxn, float Ea_R) { return ");
    st = sw_emit_c_expr(spec->arrhenius_rate_expr, SW_LANG_METAL_F32, out);
    if (st != EWGSL_OK) return st;

    swbuf_cat(out, "; }\ninline float sw_water_tait_pressure(float J, float K_w) { return ");
    st = sw_emit_c_expr(spec->water_tait_expr, SW_LANG_METAL_F32, out);
    if (st != EWGSL_OK) return st;

    swbuf_cat(out, "; }\ninline float sw_sodium_iso_pressure(float J, float K_na) { return ");
    st = sw_emit_c_expr(spec->sodium_iso_expr, SW_LANG_METAL_F32, out);
    if (st != EWGSL_OK) return st;

    swbuf_cat(out, "; }\ninline float sw_sodium_iso_dp_dj(float J, float K_na) { (void)J; (void)K_na; return ");
    st = sw_emit_c_expr(spec->sodium_iso_dp_dj_expr, SW_LANG_METAL_F32, out);
    if (st != EWGSL_OK) return st;

    swbuf_cat(out, "; }\ninline float sw_gas_ideal_pressure(float rho_g, float R_spec, float T_k) { return ");
    st = sw_emit_c_expr(spec->gas_ideal_expr, SW_LANG_METAL_F32, out);
    if (st != EWGSL_OK) return st;

    swbuf_cat(out, "; }\ninline float sw_gas_ideal_dp_drho(float rho_g, float R_spec, float T_k) { (void)rho_g; (void)R_spec; (void)T_k; return ");
    st = sw_emit_c_expr(spec->gas_ideal_dp_drho_expr, SW_LANG_METAL_F32, out);
    if (st != EWGSL_OK) return st;

    swbuf_cat(out, "; }\ninline float sw_thermal_diffusivity(float k_th, float rho, float cp) { return ");
    st = sw_emit_c_expr(spec->thermal_diff_expr, SW_LANG_METAL_F32, out);
    if (st != EWGSL_OK) return st;

    swbuf_cat(out, "; }\ninline float sw_h2_flare_rate(float T_k, float T_ign, float A_flare) { return ");
    st = sw_emit_c_expr(spec->h2_flare_expr, SW_LANG_METAL_F32, out);
    if (st != EWGSL_OK) return st;

    swbuf_cat(out, "; }\n\n");
    return out->oom ? EWGSL_ERR_ALLOC : EWGSL_OK;
}

EshkolWgslStatus eshkol_emit_sw_metal(const EshkolSwKernelSpec* spec, EshkolWgslBuf* out) {
    if (!sw_spec_valid(spec) || !out) return EWGSL_ERR_INVALID_ARG;
    const int do_sort = spec->enable_cell_sort ? 1 : 0;

    swbuf_cat(out,
        "// ============================================================================\n"
        "// ULG 2.0 Phase 10A — Multi-Material Reacting Sodium-Water Solver (Metal 3.0)\n"
        "// Zero-CAS Active-Grid SoA, <= 7 Storage Buffers/Stage, Bitwise Deterministic,\n"
        "// Exact NIST-JANAF SRD 69 Stoichiometry (2 Na + 2 H2O -> 2 NaOH + H2).\n"
        "// ============================================================================\n\n"
        "#include <metal_stdlib>\n"
        "using namespace metal;\n\n"
        "struct SwParams {\n"
        "  uint4  u0;\n"
        "  float4 u1;\n"
        "  float4 u2;\n"
        "  float4 u3;\n"
        "  float4 u4;\n"
        "  float4 u5;\n"
        "  float4 u6;\n"
        "  uint4  u7;\n"
        "};\n\n"
        "constant float SW_M_NA   = 0.02298977f;\n"
        "constant float SW_M_H2O  = 0.01801528f;\n"
        "constant float SW_M_NAOH = 0.03999711f;\n"
        "constant float SW_M_H2   = 0.00201588f;\n"
        "constant float SW_M_RXN  = 2.0f * SW_M_NA + 2.0f * SW_M_H2O;\n"
        "constant float SW_R_H2   = SW_M_H2 / (2.0f * SW_M_NAOH + SW_M_H2);\n"
        "constant float SW_CP_NA   = 1230.0f;\n"
        "constant float SW_CP_H2O  = 4184.0f;\n"
        "constant float SW_CP_NAOH = 1490.0f;\n"
        "constant float SW_CP_H2   = 14304.0f;\n"
        "constant float SW_T_IGN_H2_DEFAULT = 820.0f;\n"
        "constant float SW_H2_LHV  = 1.2e8f;\n\n"
        "inline float sw_t_ign_h2(uint u7_y) {\n"
        "  if (u7_y == 0u) return SW_T_IGN_H2_DEFAULT;\n"
        "  float t = as_type<float>(u7_y);\n"
        "  return (t >= 300.0f && t <= 4000.0f) ? t : SW_T_IGN_H2_DEFAULT;\n"
        "}\n"
        "inline float sw_pow_safe(float x, float y) {\n"
        "  if (x < 0.0f) {\n"
        "    float yr = rint(y);\n"
        "    if (fabs(y - yr) < 1.0e-5f) {\n"
        "      float p = pow(fabs(x), yr);\n"
        "      int yi = int(yr);\n"
        "      return ((yi & 1) != 0) ? -p : p;\n"
        "    }\n"
        "    return pow(max(fabs(x), 1.0e-30f), y);\n"
        "  }\n"
        "  return pow(max(x, 0.0f), y);\n"
        "}\n\n"
        "/* Bit-exact IEEE-754 binary64 helpers (ulong) — 0-ULP, -ffast-math immune */\n"
        "constant ulong SW_F64_SIGN_MASK = 0x8000000000000000ul;\n"
        "constant ulong SW_F64_ABS_MASK  = 0x7FFFFFFFFFFFFFFFul;\n"
        "constant ulong SW_F64_EXP_MASK  = 0x7FF0000000000000ul;\n"
        "constant ulong SW_F64_FRAC_MASK = 0x000FFFFFFFFFFFFFul;\n"
        "constant ulong SW_F64_QNAN      = 0x7FF8000000000000ul;\n"
        "constant ulong SW_F64_ZERO      = 0x0000000000000000ul;\n"
        "constant ulong SW_F64_HALF      = 0x3fe0000000000000ul;\n"
        "constant ulong SW_F64_TWO       = 0x4000000000000000ul;\n"
        "constant ulong SW_F64_2M_NA     = 0x3fa78aa1592b955aul;\n"
        "constant ulong SW_F64_2M_H2O    = 0x3fa27298f9b68fcaul;\n"
        "constant ulong SW_F64_CP_NA     = 0x4093380000000000ul;\n"
        "constant ulong SW_F64_CP_H2O    = 0x40b0580000000000ul;\n"
        "constant ulong SW_F64_CP_OH     = 0x4097480000000000ul;\n"
        "constant ulong SW_F64_CP_H2     = 0x40cbf00000000000ul;\n"
        "constant ulong SW_F64_T_MIN     = 0x4069000000000000ul;\n"
        "constant ulong SW_F64_T_MAX     = 0x40b1940000000000ul;\n"
        "constant ulong SW_F64_EPS5      = 0x3ee4f8b588e368f1ul;\n"
        "constant ulong SW_F64_EPS6      = 0x3eb0c6f7a0b5ed8dul;\n"
        "constant ulong SW_F64_EPS9      = 0x3e112e0be826d695ul;\n"
        "constant ulong SW_F64_0P35      = 0x3fd6666666666666ul;\n"
        "constant ulong SW_F64_0P75      = 0x3fe8000000000000ul;\n"
        "constant ulong SW_F64_1_12      = 0x3fb5555555555555ul;\n"
        "constant ulong SW_F64_M_RXN     = 0x3fb4fe9d29711292ul;\n"
        "constant ulong SW_F64_R_H2      = 0x3f992bba9566ab96ul;\n"
        "inline ulong sw_u64_shr_jam(ulong a, uint n) {\n"
        "  if (n == 0u) return a;\n"
        "  if (n >= 64u) return (a != 0ul) ? 1ul : 0ul;\n"
        "  ulong r = a >> ulong(n);\n"
        "  ulong lost = a & ((1ul << ulong(n)) - 1ul);\n"
        "  return r | ((lost != 0ul) ? 1ul : 0ul);\n"
        "}\n"
        "inline bool sw_f64_is_nan(ulong a)  { return (a & SW_F64_ABS_MASK) > SW_F64_EXP_MASK; }\n"
        "inline bool sw_f64_is_inf(ulong a)  { return (a & SW_F64_ABS_MASK) == SW_F64_EXP_MASK; }\n"
        "inline bool sw_f64_is_zero(ulong a) { return (a & SW_F64_ABS_MASK) == 0ul; }\n"
        "inline ulong sw_f64_nan(ulong a, ulong b) {\n"
        "  return sw_f64_is_nan(a) ? (a | 0x0008000000000000ul) : (b | 0x0008000000000000ul);\n"
        "}\n"
        "inline ulong sw_f32_to_f64(float x) {\n"
        "  uint u = as_type<uint>(x);\n"
        "  ulong sign = ulong(u >> 31u) << 63ul;\n"
        "  uint exp = (u >> 23u) & 0xFFu;\n"
        "  uint mant = u & 0x7FFFFFu;\n"
        "  if (exp == 0u) {\n"
        "    if (mant == 0u) return sign;\n"
        "    uint lz = uint(clz(mant)) - 8u;\n"
        "    mant = (mant << lz) & 0x7FFFFFu;\n"
        "    uint exp64 = (1023u - 126u) - lz;\n"
        "    return sign | (ulong(exp64) << 52ul) | (ulong(mant) << 29ul);\n"
        "  }\n"
        "  if (exp == 0xFFu) return sign | SW_F64_EXP_MASK | (ulong(mant) << 29ul);\n"
        "  return sign | (ulong(exp + 896u) << 52ul) | (ulong(mant) << 29ul);\n"
        "}\n"
        "inline float sw_f64_to_f32(ulong a) {\n"
        "  uint sign = uint(a >> 63ul) << 31u;\n"
        "  uint exp = uint((a >> 52ul) & 0x7FFul);\n"
        "  ulong mant = a & SW_F64_FRAC_MASK;\n"
        "  if (exp == 0u) return as_type<float>(sign);\n"
        "  if (exp == 0x7FFu) {\n"
        "    return as_type<float>(sign | 0x7F800000u | ((mant != 0ul) ? (0x00400000u | uint(mant >> 29ul)) : 0u));\n"
        "  }\n"
        "  int e32 = int(exp) - 896;\n"
        "  if (e32 >= 255) return as_type<float>(sign | 0x7F800000u);\n"
        "  if (e32 <= 0) {\n"
        "    uint sh = uint(1 - e32);\n"
        "    if (sh > 25u) return as_type<float>(sign);\n"
        "    ulong shifted = sw_u64_shr_jam(0x0010000000000000ul | mant, sh);\n"
        "    uint q = uint(shifted >> 29ul);\n"
        "    ulong rem = shifted & 0x1FFFFFFFul;\n"
        "    uint rup = (rem > 0x10000000ul || (rem == 0x10000000ul && (q & 1u) != 0u)) ? 1u : 0u;\n"
        "    return as_type<float>(sign | (q + rup));\n"
        "  }\n"
        "  uint m23 = uint(mant >> 29ul);\n"
        "  ulong rem = mant & 0x1FFFFFFFul;\n"
        "  uint inc = (rem > 0x10000000ul || (rem == 0x10000000ul && (m23 & 1u) != 0u)) ? 1u : 0u;\n"
        "  return as_type<float>(sign | ((uint(e32) << 23u) + m23 + inc));\n"
        "}\n"
        "inline bool sw_f64_lt(ulong a, ulong b) {\n"
        "  if (sw_f64_is_nan(a) || sw_f64_is_nan(b)) return false;\n"
        "  if (sw_f64_is_zero(a) && sw_f64_is_zero(b)) return false;\n"
        "  bool sa = (a >> 63ul) != 0ul, sb = (b >> 63ul) != 0ul;\n"
        "  if (sa != sb) return sa;\n"
        "  return sa ? (a > b) : (a < b);\n"
        "}\n"
        "inline bool sw_f64_le(ulong a, ulong b) {\n"
        "  if (sw_f64_is_nan(a) || sw_f64_is_nan(b)) return false;\n"
        "  return !sw_f64_lt(b, a);\n"
        "}\n"
        "inline ulong sw_f64_min(ulong a, ulong b) {\n"
        "  if (sw_f64_is_nan(a)) return b;\n"
        "  if (sw_f64_is_nan(b)) return a;\n"
        "  return sw_f64_lt(a, b) ? a : b;\n"
        "}\n"
        "inline ulong sw_f64_max(ulong a, ulong b) {\n"
        "  if (sw_f64_is_nan(a)) return b;\n"
        "  if (sw_f64_is_nan(b)) return a;\n"
        "  return sw_f64_lt(a, b) ? b : a;\n"
        "}\n"
        "inline ulong sw_f64_clamp(ulong x, ulong lo, ulong hi) { return sw_f64_min(hi, sw_f64_max(lo, x)); }\n"
        "inline ulong sw_f64_round_pack(bool neg, int exp_in, ulong sig_in) {\n"
        "  int e = exp_in;\n"
        "  ulong sig = sig_in;\n"
        "  if (e < 0) {\n"
        "    sig = sw_u64_shr_jam(sig, uint(min(-e, 64)));\n"
        "    e = 0;\n"
        "  } else if (e >= 0x7FD) {\n"
        "    if (e > 0x7FD || (sig + 0x200ul) >= 0x8000000000000000ul) {\n"
        "      return (neg ? SW_F64_SIGN_MASK : 0ul) | SW_F64_EXP_MASK;\n"
        "    }\n"
        "  }\n"
        "  ulong round_bits = sig & 0x3FFul;\n"
        "  sig = (sig + 0x200ul) >> 10ul;\n"
        "  if (round_bits == 0x200ul) sig &= ~1ul;\n"
        "  if (sig == 0ul) e = 0;\n"
        "  return ((neg ? SW_F64_SIGN_MASK : 0ul) | (ulong(uint(e)) << 52ul)) + sig;\n"
        "}\n"
        "inline ulong sw_f64_add(ulong a, ulong b) {\n"
        "  ulong ma = a & SW_F64_ABS_MASK, mb = b & SW_F64_ABS_MASK;\n"
        "  if (ma < mb) { ulong t = a; a = b; b = t; ulong tm = ma; ma = mb; mb = tm; }\n"
        "  if (ma >= SW_F64_EXP_MASK) {\n"
        "    if (ma > SW_F64_EXP_MASK) return a | 0x0008000000000000ul;\n"
        "    if (mb > SW_F64_EXP_MASK) return b | 0x0008000000000000ul;\n"
        "    if (mb == SW_F64_EXP_MASK && ((a ^ b) & SW_F64_SIGN_MASK) != 0ul) return SW_F64_QNAN;\n"
        "    return a;\n"
        "  }\n"
        "  if (mb == 0ul) return (ma == 0ul) ? (a & b) : a;\n"
        "  uint ea = uint(ma >> 52ul), eb = uint(mb >> 52ul);\n"
        "  uint d = (ea - ((ea == 0u) ? 0u : 1u)) - (eb - ((eb == 0u) ? 0u : 1u));\n"
        "  if (d >= 56u) return a;\n"
        "  bool nz = (a & SW_F64_SIGN_MASK) != 0ul;\n"
        "  bool same = ((a ^ b) & SW_F64_SIGN_MASK) == 0ul;\n"
        "  ulong fa = ((ma & SW_F64_FRAC_MASK) | ((ea == 0u) ? 0ul : 0x0010000000000000ul)) << 10ul;\n"
        "  ulong fb = sw_u64_shr_jam(((mb & SW_F64_FRAC_MASK) | ((eb == 0u) ? 0ul : 0x0010000000000000ul)) << 10ul, d);\n"
        "  ulong fz = same ? (fa + fb) : (fa - fb);\n"
        "  if (fz == 0ul) return 0ul;\n"
        "  int ez = (ea == 0u) ? 1 : int(ea);\n"
        "  uint lz = uint(clz(fz));\n"
        "  if (lz == 0u) { fz = (fz >> 1ul) | (fz & 1ul); ez += 1; }\n"
        "  else if (lz > 1u) { uint s = lz - 1u; fz <<= ulong(s); ez -= int(s); }\n"
        "  return sw_f64_round_pack(nz, ez - 1, fz);\n"
        "}\n"
        "inline ulong sw_f64_sub(ulong a, ulong b) { return sw_f64_add(a, b ^ SW_F64_SIGN_MASK); }\n"
        "struct SwNorm64 { ulong sig; int e; };\n"
        "inline SwNorm64 sw_f64_norm(ulong a) {\n"
        "  uint ea = uint((a >> 52ul) & 0x7FFul);\n"
        "  ulong f = a & SW_F64_FRAC_MASK;\n"
        "  if (ea == 0u) {\n"
        "    uint s = uint(clz(f)) - 11u;\n"
        "    return SwNorm64{ f << ulong(s), 1 - int(s) };\n"
        "  }\n"
        "  return SwNorm64{ f | 0x0010000000000000ul, int(ea) };\n"
        "}\n"
        "inline ulong sw_f64_mul(ulong a, ulong b) {\n"
        "  bool nz = ((a ^ b) & SW_F64_SIGN_MASK) != 0ul;\n"
        "  uint ea = uint((a >> 52ul) & 0x7FFul), eb = uint((b >> 52ul) & 0x7FFul);\n"
        "  if (ea == 0x7FFu || eb == 0x7FFu) {\n"
        "    if (sw_f64_is_nan(a) || sw_f64_is_nan(b)) return sw_f64_nan(a, b);\n"
        "    if (sw_f64_is_zero(a) || sw_f64_is_zero(b)) return SW_F64_QNAN;\n"
        "    return (nz ? SW_F64_SIGN_MASK : 0ul) | SW_F64_EXP_MASK;\n"
        "  }\n"
        "  if (sw_f64_is_zero(a) || sw_f64_is_zero(b)) return nz ? SW_F64_SIGN_MASK : 0ul;\n"
        "  SwNorm64 ma = sw_f64_norm(a), mb = sw_f64_norm(b);\n"
        "  int ez = ma.e + mb.e - 0x3FF;\n"
        "  ulong a10 = ma.sig << 10ul, b11 = mb.sig << 11ul;\n"
        "  ulong fz = mulhi(a10, b11);\n"
        "  if ((a10 * b11) != 0ul) fz |= 1ul;\n"
        "  if (fz < 0x4000000000000000ul) { ez -= 1; fz <<= 1ul; }\n"
        "  return sw_f64_round_pack(nz, ez, fz);\n"
        "}\n"
        "inline ulong sw_f64_div(ulong a, ulong b) {\n"
        "  bool nz = ((a ^ b) & SW_F64_SIGN_MASK) != 0ul;\n"
        "  uint ea = uint((a >> 52ul) & 0x7FFul), eb = uint((b >> 52ul) & 0x7FFul);\n"
        "  if (ea == 0x7FFu || eb == 0x7FFu) {\n"
        "    if (sw_f64_is_nan(a) || sw_f64_is_nan(b)) return sw_f64_nan(a, b);\n"
        "    if (ea == 0x7FFu) {\n"
        "      if (eb == 0x7FFu) return SW_F64_QNAN;\n"
        "      return (nz ? SW_F64_SIGN_MASK : 0ul) | SW_F64_EXP_MASK;\n"
        "    }\n"
        "    return nz ? SW_F64_SIGN_MASK : 0ul;\n"
        "  }\n"
        "  if (sw_f64_is_zero(b)) {\n"
        "    if (sw_f64_is_zero(a)) return SW_F64_QNAN;\n"
        "    return (nz ? SW_F64_SIGN_MASK : 0ul) | SW_F64_EXP_MASK;\n"
        "  }\n"
        "  if (sw_f64_is_zero(a)) return nz ? SW_F64_SIGN_MASK : 0ul;\n"
        "  SwNorm64 ma = sw_f64_norm(a), mb = sw_f64_norm(b);\n"
        "  int ez = ma.e - mb.e + 0x3FE;\n"
        "  ulong A = ma.sig, B = mb.sig;\n"
        "  if (A < B) { ez -= 1; A <<= 1ul; }\n"
        "  ulong B63 = B << 11ul;\n"
        "  uint b24 = uint(B >> 29ul);\n"
        "  float rf = 1.0f / (float(b24) * 1.1920928955078125e-7f);\n"
        "  uint r31 = uint(clamp(rf * 2147483648.0f, 1073741824.0f, 2147483648.0f));\n"
        "  ulong x = ulong(r31) << 31ul;\n"
        "  for (uint it = 0u; it < 2u; ++it) {\n"
        "    ulong p = mulhi(B63, x);\n"
        "    ulong e_nr = 0x4000000000000000ul - p;\n"
        "    x = mulhi(x, e_nr) << 3ul;\n"
        "  }\n"
        "  ulong A62 = A << 10ul;\n"
        "  ulong q = mulhi(A62, x) >> 7ul;\n"
        "  ulong A_hi = A >> 11ul, A_lo = A << 53ul;\n"
        "  ulong pr_hi = mulhi(q, B), pr_lo = q * B;\n"
        "  while (pr_hi > A_hi || (pr_hi == A_hi && pr_lo > A_lo)) {\n"
        "    q -= 1ul;\n"
        "    ulong br = (pr_lo < B) ? 1ul : 0ul;\n"
        "    pr_lo -= B;\n"
        "    pr_hi -= br;\n"
        "  }\n"
        "  ulong b0 = (A_lo < pr_lo) ? 1ul : 0ul;\n"
        "  ulong r_lo = A_lo - pr_lo;\n"
        "  ulong r_hi = A_hi - pr_hi - b0;\n"
        "  while (r_hi != 0ul || r_lo >= B) {\n"
        "    q += 1ul;\n"
        "    ulong br = (r_lo < B) ? 1ul : 0ul;\n"
        "    r_lo -= B;\n"
        "    r_hi -= br;\n"
        "  }\n"
        "  ulong sig = (q << 9ul) | ((r_lo != 0ul) ? 1ul : 0ul);\n"
        "  return sw_f64_round_pack(nz, ez, sig);\n"
        "}\n"
        "inline ulong sw_species_cp_f64(ulong na, ulong w, ulong oh, ulong h2) {\n"
        "  ulong c0 = sw_f64_add(sw_f64_mul(na, SW_F64_CP_NA), sw_f64_mul(w, SW_F64_CP_H2O));\n"
        "  ulong c1 = sw_f64_add(sw_f64_mul(oh, SW_F64_CP_OH), sw_f64_mul(h2, SW_F64_CP_H2));\n"
        "  return sw_f64_max(SW_F64_EPS6, sw_f64_add(c0, c1));\n"
        "}\n\n"
    );

    EshkolWgslStatus st = sw_emit_metal_laws(spec, out);
    if (st != EWGSL_OK) return st;

    swbuf_cat(out,
        "inline ulong sw_eval_intra_rxn_f64(ulong M_Na, ulong M_H2O, ulong T_rxn, ulong A_eff, ulong Ea_R, ulong dt) {\n"
        "  if (!sw_f64_lt(SW_F64_EPS9, M_Na) || !sw_f64_lt(SW_F64_EPS9, M_H2O)) return SW_F64_ZERO;\n"
        "  ulong k_arr = sw_f32_to_f64(sw_arrhenius_rate(sw_f64_to_f32(T_rxn), sw_f64_to_f32(A_eff), sw_f64_to_f32(Ea_R)));\n"
        "  ulong geom = sw_f64_div(sw_f64_mul(SW_F64_TWO, sw_f64_min(M_Na, M_H2O)),\n"
        "                          sw_f64_max(sw_f64_add(M_Na, M_H2O), SW_F64_EPS9));\n"
        "  ulong xi_na = sw_f64_div(M_Na, SW_F64_2M_NA);\n"
        "  ulong xi_w = sw_f64_div(M_H2O, SW_F64_2M_H2O);\n"
        "  ulong xi_max = sw_f64_min(xi_na, xi_w);\n"
        "  ulong xi_cand = sw_f64_clamp(sw_f64_mul(sw_f64_mul(xi_max, k_arr), sw_f64_mul(geom, dt)),\n"
        "                               SW_F64_ZERO, sw_f64_mul(SW_F64_HALF, xi_max));\n"
        "  ulong f_na_c = sw_f64_div(sw_f64_mul(SW_F64_2M_NA, xi_cand), M_Na);\n"
        "  ulong f_w_c = sw_f64_div(sw_f64_mul(SW_F64_2M_H2O, xi_cand), M_H2O);\n"
        "  if (sw_f64_is_nan(xi_cand) || sw_f64_lt(f_na_c, SW_F64_EPS5) || sw_f64_lt(f_w_c, SW_F64_EPS5)) return SW_F64_ZERO;\n"
        "  return xi_cand;\n"
        "}\n"
        "inline ulong sw_eval_face_rxn_f64(\n"
        "    ulong M_Na_rem_src, ulong M_H2O_rem_dst, ulong T_src, ulong T_dst,\n"
        "    ulong M_Na_tot_src, ulong M_H2O_tot_dst, ulong A_eff, ulong Ea_R, ulong dt) {\n"
        "  if (!sw_f64_lt(SW_F64_EPS9, M_Na_rem_src) || !sw_f64_lt(SW_F64_EPS9, M_H2O_rem_dst)) return SW_F64_ZERO;\n"
        "  ulong T_face = sw_f64_clamp(sw_f64_mul(SW_F64_HALF, sw_f64_add(T_src, T_dst)), SW_F64_T_MIN, SW_F64_T_MAX);\n"
        "  ulong xi_na = sw_f64_div(M_Na_rem_src, SW_F64_2M_NA);\n"
        "  ulong xi_w = sw_f64_div(M_H2O_rem_dst, SW_F64_2M_H2O);\n"
        "  ulong xi_rem = sw_f64_min(xi_na, xi_w);\n"
        "  ulong xi_cap = sw_f64_mul(SW_F64_1_12, xi_rem);\n"
        "  ulong k_arr = sw_f32_to_f64(sw_arrhenius_rate(sw_f64_to_f32(T_face), sw_f64_to_f32(A_eff), sw_f64_to_f32(Ea_R)));\n"
        "  ulong geom = sw_f64_div(sw_f64_mul(SW_F64_TWO, sw_f64_min(M_Na_rem_src, M_H2O_rem_dst)),\n"
        "                          sw_f64_max(sw_f64_add(M_Na_rem_src, M_H2O_rem_dst), SW_F64_EPS9));\n"
        "  ulong xi_cand = sw_f64_clamp(sw_f64_mul(sw_f64_mul(xi_rem, k_arr), sw_f64_mul(geom, dt)),\n"
        "                               SW_F64_ZERO, xi_cap);\n"
        "  if (sw_f64_is_nan(xi_cand) ||\n"
        "      sw_f64_lt(sw_f64_mul(SW_F64_2M_NA, xi_cand), sw_f64_mul(SW_F64_EPS5, M_Na_tot_src)) ||\n"
        "      sw_f64_lt(sw_f64_mul(SW_F64_2M_H2O, xi_cand), sw_f64_mul(SW_F64_EPS5, M_H2O_tot_dst))) return SW_F64_ZERO;\n"
        "  return xi_cand;\n"
        "}\n"
        "inline float sw_node_conductance(float m, float C_i, float dx, float k_scale) {\n"
        "  float inv_dx = 1.0f / max(dx, 1.0e-5f);\n"
        "  float rho_i = max(m * inv_dx * inv_dx * inv_dx, 10.0f);\n"
        "  float cp_i = max(C_i / max(m, 1.0e-12f), 200.0f);\n"
        "  float alpha = sw_thermal_diffusivity(8.0f * k_scale, rho_i, cp_i);\n"
        "  return max(0.0f, alpha * rho_i * cp_i * dx);\n"
        "}\n"
        "inline float3 sw_bspline_w(float f) {\n"
        "  float a = 1.5f - f, b = f - 1.0f, c = f - 0.5f;\n"
        "  return float3(0.5f * a * a, 0.75f - b * b, 0.5f * c * c);\n"
        "}\n"
        "inline float sw_mat3_det(float3x3 m) { return dot(m[0], cross(m[1], m[2])); }\n"
        "inline float sw_species_cp(float4 sp) {\n"
        "  return max(1.0e-6f, sp.x * SW_CP_NA + sp.y * SW_CP_H2O + sp.z * SW_CP_NAOH + sp.w * SW_CP_H2);\n"
        "}\n"
        "inline bool sw_is_nonfinite(float x) { return (as_type<uint>(x) & 0x7F800000u) == 0x7F800000u; }\n"
        "inline float4 sw_invert_enthalpy(float H_in, float4 sp, float t_melt, float l_fus, float t_boil, float l_vap) {\n"
        "  float cp = sw_species_cp(sp);\n"
        "  float q_fus = sp.x * l_fus;\n"
        "  float q_vap = sp.y * l_vap;\n"
        "  float h_min = cp * 200.0f;\n"
        "  float h_melt_lo = cp * t_melt;\n"
        "  float h_melt_hi = h_melt_lo + q_fus;\n"
        "  float h_boil_lo = h_melt_hi + cp * (t_boil - t_melt);\n"
        "  float h_boil_hi = h_boil_lo + q_vap;\n"
        "  float h_max = h_boil_hi + cp * (4500.0f - t_boil);\n"
        "  float H = clamp(H_in, h_min, h_max);\n"
        "  float T = 293.15f, am = 0.0f, av = 0.0f;\n"
        "  if (H <= h_melt_lo) {\n"
        "    T = H / cp;\n"
        "  } else if (H <= h_melt_hi) {\n"
        "    T = t_melt; am = (q_fus > 1.0e-9f) ? clamp((H - h_melt_lo) / q_fus, 0.0f, 1.0f) : 1.0f;\n"
        "  } else if (H <= h_boil_lo) {\n"
        "    T = t_melt + (H - h_melt_hi) / cp; am = 1.0f;\n"
        "  } else if (H <= h_boil_hi) {\n"
        "    T = t_boil; am = 1.0f; av = (q_vap > 1.0e-9f) ? clamp((H - h_boil_lo) / q_vap, 0.0f, 1.0f) : 1.0f;\n"
        "  } else {\n"
        "    T = t_boil + (H - h_boil_hi) / cp; am = 1.0f; av = 1.0f;\n"
        "  }\n"
        "  return float4(clamp(T, 200.0f, 4500.0f), am, av, H);\n"
        "}\n"
        "inline float4 sw_compute_vis_rgba(float4 sp, float m_tot, float T_p, float am, float av, float q_rxn) {\n"
        "  float inv_m = 1.0f / max(m_tot, 1.0e-9f);\n"
        "  float f_na = sp.x * inv_m, f_h2o = sp.y * inv_m, f_naoh = sp.z * inv_m, f_h2 = sp.w * inv_m;\n"
        "  float3 col_na = mix(float3(0.84f, 0.86f, 0.90f), float3(0.94f, 0.88f, 0.78f), am);\n"
        "  float3 col_h2o = mix(float3(0.08f, 0.42f, 0.78f), float3(0.80f, 0.94f, 1.00f), av);\n"
        "  float3 col_naoh = float3(0.92f, 0.94f, 0.96f);\n"
        "  float3 col_h2 = float3(0.65f, 0.96f, 1.00f);\n"
        "  float3 col = col_na * f_na + col_h2o * f_h2o + col_naoh * f_naoh + col_h2 * f_h2;\n"
        "  col = mix(col, col_h2, clamp(f_h2 * 30.0f, 0.0f, 0.85f));\n"
        "  float g_th = clamp((T_p - 460.0f) / 720.0f, 0.0f, 1.0f);\n"
        "  float g_rxn = clamp(q_rxn / max(m_tot * 1.5e5f, 1.0f), 0.0f, 1.0f);\n"
        "  float em = clamp(max(g_th, g_rxn), 0.0f, 1.0f);\n"
        "  float3 bb_lo = float3(1.0f, 0.36f, 0.06f);\n"
        "  float3 bb_mid = float3(1.0f, 0.78f, 0.24f);\n"
        "  float3 bb_hi = float3(1.0f, 0.97f, 0.88f);\n"
        "  float3 bb = (em < 0.5f) ? mix(bb_lo, bb_mid, em * 2.0f) : mix(bb_mid, bb_hi, (em - 0.5f) * 2.0f);\n"
        "  col = mix(col, bb, em);\n"
        "  return float4(col, em);\n"
        "}\n\n"
    );

    /* Kernel 0: sw_cell_clear */
    swbuf_cat(out,
        "kernel void sw_cell_clear(\n"
        "    constant SwParams& sw [[buffer(0)]],\n"
        "    device uint* cell_counts [[buffer(1)]],\n"
        "    device uint* active_meta [[buffer(2)]],\n"
        "    device uint* cell_active_id [[buffer(3)]],\n"
        "    device uint* sorted_pidx [[buffer(4)]],\n"
        "    uint i [[thread_position_in_grid]]) {\n"
        "  uint gn = min(sw.u0.z, 32u), n_grid = gn * gn * gn, cap = sw.u0.x;\n"
        "  if (i == 0u) {\n"
        "    active_meta[0u] = 0u; active_meta[1u] = 1u; active_meta[2u] = 1u; active_meta[3u] = 0u;\n"
        "  }\n"
        "  if (i < n_grid) { cell_counts[i] = 0u; cell_active_id[i] = 0xffffffffu; }\n"
        "  if (i < cap) { sorted_pidx[i] = 0xffffffffu; }\n"
        "}\n\n"
    );

    /* Kernel 1: sw_cell_count */
    swbuf_cat(out,
        "kernel void sw_cell_count(\n"
        "    constant SwParams& sw [[buffer(0)]],\n"
        "    const device float4* p_soa [[buffer(1)]],\n"
        "    device atomic_uint* cell_counts [[buffer(2)]],\n"
        "    device atomic_uint* active_meta [[buffer(3)]],\n"
        "    uint pi [[thread_position_in_grid]]) {\n"
        "  uint gn = min(sw.u0.z, 32u);\n"
        "  if (pi >= sw.u0.x || gn < 4u) return;\n"
        "  float4 pm = p_soa[pi];\n"
        "  if (pm.w <= 0.0f) return;\n"
        "  float inv_dx = sw.u1.z;\n"
        "  float gx = clamp(pm.x * inv_dx, 1.1f, float(gn) - 2.1f);\n"
        "  float gy = clamp(pm.y * inv_dx, 1.1f, float(gn) - 2.1f);\n"
        "  float gz = clamp(pm.z * inv_dx, 1.1f, float(gn) - 2.1f);\n"
        "  uint bx = uint(clamp(int(floor(gx - 0.5f)), 0, int(gn) - 3));\n"
        "  uint by = uint(clamp(int(floor(gy - 0.5f)), 0, int(gn) - 3));\n"
        "  uint bz = uint(clamp(int(floor(gz - 0.5f)), 0, int(gn) - 3));\n"
        "  uint cid = (bz * gn + by) * gn + bx;\n"
        "  uint prev = atomic_fetch_add_explicit(&cell_counts[cid], 1u, memory_order_relaxed);\n"
        "  if (prev == 256u) { atomic_store_explicit(&active_meta[3u], 1u, memory_order_relaxed); }\n"
        "}\n\n"
    );

    /* Kernel 2: sw_scan_blocks (wg=256) */
    swbuf_cat(out,
        "kernel void sw_scan_blocks(\n"
        "    constant SwParams& sw [[buffer(0)]],\n"
        "    const device uint* cell_counts [[buffer(1)]],\n"
        "    device uint* cell_offsets [[buffer(2)]],\n"
        "    device uint* cell_active_id [[buffer(3)]],\n"
        "    device uint* block_sums [[buffer(4)]],\n"
        "    uint wgid [[threadgroup_position_in_grid]],\n"
        "    uint tid [[thread_position_in_threadgroup]]) {\n"
        "  threadgroup uint scan_p[256], scan_a[256], grp_p[32], grp_a[32];\n"
        "  uint gn = min(sw.u0.z, 32u), n = gn * gn * gn, nb = min((n + 511u) / 512u, 64u), base = wgid * 512u;\n"
        "  if (wgid >= nb) return;\n"
        "  uint i0 = base + tid * 2u, i1 = i0 + 1u;\n"
        "  uint c0 = (i0 < n) ? cell_counts[i0] : 0u;\n"
        "  uint c1 = (i1 < n) ? cell_counts[i1] : 0u;\n"
        "  uint a0 = (c0 > 0u) ? 1u : 0u, a1 = (c1 > 0u) ? 1u : 0u;\n"
        "  scan_p[tid] = c0 + c1; scan_a[tid] = a0 + a1;\n"
        "  threadgroup_barrier(mem_flags::mem_threadgroup);\n"
        "  if (tid < 32u) {\n"
        "    uint rp = 0u, ra = 0u, gb = tid * 8u;\n"
        "    for (uint k = 0u; k < 8u; ++k) {\n"
        "      uint vp = scan_p[gb + k]; scan_p[gb + k] = rp; rp += vp;\n"
        "      uint va = scan_a[gb + k]; scan_a[gb + k] = ra; ra += va;\n"
        "    }\n"
        "    grp_p[tid] = rp; grp_a[tid] = ra;\n"
        "  }\n"
        "  threadgroup_barrier(mem_flags::mem_threadgroup);\n"
        "  if (tid == 0u) {\n"
        "    uint tp = 0u, ta = 0u;\n"
        "    for (uint g = 0u; g < 32u; ++g) {\n"
        "      uint vp = grp_p[g]; grp_p[g] = tp; tp += vp;\n"
        "      uint va = grp_a[g]; grp_a[g] = ta; ta += va;\n"
        "    }\n"
        "    block_sums[wgid] = tp;\n"
        "    block_sums[nb + wgid] = ta;\n"
        "  }\n"
        "  threadgroup_barrier(mem_flags::mem_threadgroup);\n"
        "  uint op = grp_p[tid >> 3u] + scan_p[tid];\n"
        "  uint oa = grp_a[tid >> 3u] + scan_a[tid];\n"
        "  if (i0 < n) { cell_offsets[i0] = op; cell_active_id[i0] = (a0 > 0u) ? oa : 0xffffffffu; }\n"
        "  if (i1 < n) { cell_offsets[i1] = op + c0; cell_active_id[i1] = (a1 > 0u) ? (oa + a0) : 0xffffffffu; }\n"
        "}\n\n"
    );

    /* Kernel 3: sw_scan_tops (wg=128) */
    swbuf_cat(out,
        "kernel void sw_scan_tops(\n"
        "    constant SwParams& sw [[buffer(0)]],\n"
        "    const device uint* cell_counts [[buffer(1)]],\n"
        "    const device uint* block_sums [[buffer(2)]],\n"
        "    device uint* cell_offsets [[buffer(3)]],\n"
        "    device uint* cell_cursors [[buffer(4)]],\n"
        "    device uint* cell_active_id [[buffer(5)]],\n"
        "    device uint* active_cids [[buffer(6)]],\n"
        "    device uint* active_meta [[buffer(7)]],\n"
        "    uint wgid [[threadgroup_position_in_grid]],\n"
        "    uint tid [[thread_position_in_threadgroup]]) {\n"
        "  threadgroup uint top_p[64], top_a[64], top_total_active[1];\n"
        "  uint gn = min(sw.u0.z, 32u), n = gn * gn * gn, nb = min((n + 511u) / 512u, 64u);\n"
        "  if (tid < nb && tid < 64u) top_p[tid] = block_sums[tid];\n"
        "  if (tid >= 64u && (tid - 64u) < nb) top_a[tid - 64u] = block_sums[nb + (tid - 64u)];\n"
        "  threadgroup_barrier(mem_flags::mem_threadgroup);\n"
        "  if (tid == 0u) {\n"
        "    uint sp = 0u;\n"
        "    for (uint b = 0u; b < nb; ++b) { uint v = top_p[b]; top_p[b] = sp; sp += v; }\n"
        "  }\n"
        "  if (tid == 1u) {\n"
        "    uint sa = 0u;\n"
        "    for (uint b = 0u; b < nb; ++b) { uint v = top_a[b]; top_a[b] = sa; sa += v; }\n"
        "    top_total_active[0] = sa;\n"
        "  }\n"
        "  threadgroup_barrier(mem_flags::mem_threadgroup);\n"
        "  if (wgid == 0u && tid == 0u) {\n"
        "    active_meta[0u] = top_total_active[0]; active_meta[1u] = 1u; active_meta[2u] = 1u;\n"
        "  }\n"
        "  if (wgid >= nb) return;\n"
        "  uint p_add = top_p[wgid], a_add = top_a[wgid], base = wgid * 512u;\n"
        "  for (uint k = 0u; k < 4u; ++k) {\n"
        "    uint idx = base + tid + k * 128u;\n"
        "    if (idx < n) {\n"
        "      uint off = cell_offsets[idx] + p_add;\n"
        "      cell_offsets[idx] = off;\n"
        "      cell_cursors[idx] = off;\n"
        "      if (cell_counts[idx] > 0u) {\n"
        "        uint aid = cell_active_id[idx] + a_add;\n"
        "        cell_active_id[idx] = aid;\n"
        "        if (aid < n) active_cids[aid] = idx;\n"
        "      }\n"
        "    }\n"
        "  }\n"
        "}\n\n"
    );

    /* Kernel 4 & 5: sw_scatter_sort & sw_overflow_sort */
    swbuf_cat(out,
        "kernel void sw_scatter_sort(\n"
        "    constant SwParams& sw [[buffer(0)]],\n"
        "    const device float4* p_soa [[buffer(1)]],\n"
        "    device atomic_uint* cell_cursors [[buffer(2)]],\n"
        "    device uint* sorted_pidx [[buffer(3)]],\n"
        "    uint pi [[thread_position_in_grid]]) {\n"
        "  uint cap = sw.u0.x, gn = min(sw.u0.z, 32u);\n"
        "  if (pi >= cap || gn < 4u) return;\n"
        "  float4 pm = p_soa[pi];\n"
        "  if (pm.w <= 0.0f) return;\n"
        "  float inv_dx = sw.u1.z;\n"
        "  float gx = clamp(pm.x * inv_dx, 1.1f, float(gn) - 2.1f);\n"
        "  float gy = clamp(pm.y * inv_dx, 1.1f, float(gn) - 2.1f);\n"
        "  float gz = clamp(pm.z * inv_dx, 1.1f, float(gn) - 2.1f);\n"
        "  uint bx = uint(clamp(int(floor(gx - 0.5f)), 0, int(gn) - 3));\n"
        "  uint by = uint(clamp(int(floor(gy - 0.5f)), 0, int(gn) - 3));\n"
        "  uint bz = uint(clamp(int(floor(gz - 0.5f)), 0, int(gn) - 3));\n"
        "  uint cid = (bz * gn + by) * gn + bx;\n"
        "  uint slot = atomic_fetch_add_explicit(&cell_cursors[cid], 1u, memory_order_relaxed);\n"
        "  if (slot < cap) sorted_pidx[slot] = pi;\n"
        "}\n\n"
        "kernel void sw_overflow_sort(\n"
        "    constant SwParams& sw [[buffer(0)]],\n"
        "    const device uint* active_meta [[buffer(1)]],\n"
        "    const device uint* active_cids [[buffer(2)]],\n"
        "    const device uint* cell_offsets [[buffer(3)]],\n"
        "    const device uint* cell_counts [[buffer(4)]],\n"
        "    device uint* sorted_pidx [[buffer(5)]],\n"
        "    uint wgid [[threadgroup_position_in_grid]],\n"
        "    uint n_wg [[threadgroups_per_grid]],\n"
        "    uint tid [[thread_position_in_threadgroup]]) {\n"
        "  if (active_meta[3u] == 0u) return;\n"
        "  uint n_act = active_meta[0u];\n"
        "  uint cap = sw.u0.x;\n"
    );
    if (do_sort) {
        swbuf_cat(out,
            "  threadgroup uint sh_ovf_sort[256];\n"
            "  for (uint aid = wgid; aid < n_act; aid += n_wg) {\n"
            "    uint cid = active_cids[aid];\n"
            "    uint start = cell_offsets[cid], cnt = cell_counts[cid];\n"
            "    if (cnt <= 256u || start > cap || cnt > cap - start) continue;\n"
            "    for (uint tb = 0u; tb < cnt; tb += 256u) {\n"
            "      uint tlen = min(256u, cnt - tb);\n"
            "      for (uint l = tid; l < 256u; l += 64u) {\n"
            "        sh_ovf_sort[l] = (l < tlen) ? sorted_pidx[start + tb + l] : 0xffffffffu;\n"
            "      }\n"
            "      threadgroup_barrier(mem_flags::mem_threadgroup);\n"
            "      for (uint k = 2u; k <= 256u; k <<= 1u) {\n"
            "        for (uint j = k >> 1u; j > 0u; j >>= 1u) {\n"
            "          uint lo_m = j - 1u;\n"
            "          for (uint p = tid; p < 128u; p += 64u) {\n"
            "            uint i0 = ((p & ~lo_m) << 1u) | (p & lo_m);\n"
            "            uint i1 = i0 | j;\n"
            "            uint v0 = sh_ovf_sort[i0], v1 = sh_ovf_sort[i1];\n"
            "            bool asc = ((i0 & k) == 0u);\n"
            "            if ((asc && v0 > v1) || (!asc && v0 < v1)) { sh_ovf_sort[i0] = v1; sh_ovf_sort[i1] = v0; }\n"
            "          }\n"
            "          threadgroup_barrier(mem_flags::mem_threadgroup);\n"
            "        }\n"
            "      }\n"
            "      for (uint l = tid; l < tlen; l += 64u) {\n"
            "        sorted_pidx[start + tb + l] = sh_ovf_sort[l];\n"
            "      }\n"
            "      threadgroup_barrier(mem_flags::mem_device);\n"
            "    }\n"
            "    uint n_pad = 256u;\n"
            "    while (n_pad < cnt) n_pad <<= 1u;\n"
            "    for (uint p = 256u; p < n_pad; p <<= 1u) {\n"
            "      for (uint k = p; k >= 1u; k >>= 1u) {\n"
            "        uint j_lo = (k == p) ? 0u : k;\n"
            "        uint j_hi = cnt - k;\n"
            "        uint k2 = k << 1u;\n"
            "        for (uint j = j_lo + tid * k2; j < j_hi; j += 64u * k2) {\n"
            "          for (uint ii = 0u; ii < k; ++ii) {\n"
            "            uint idx = j + ii;\n"
            "            if (idx + k >= cnt) break;\n"
            "            if ((idx / (p << 1u)) == ((idx + k) / (p << 1u))) {\n"
            "              uint a = sorted_pidx[start + idx], b = sorted_pidx[start + idx + k];\n"
            "              if (a > b) { sorted_pidx[start + idx] = b; sorted_pidx[start + idx + k] = a; }\n"
            "            }\n"
            "          }\n"
            "        }\n"
            "        threadgroup_barrier(mem_flags::mem_device);\n"
            "      }\n"
            "    }\n"
            "  }\n"
        );
    } else {
        swbuf_cat(out, "  (void)wgid; (void)n_wg; (void)tid; (void)n_act; (void)cap;\n");
    }
    swbuf_cat(out, "}\n\n");

    /* Kernel 6: sw_cell_reduce_p2g_react (wg=32, INDIRECT) */
    swbuf_cat(out,
        "kernel void sw_cell_reduce_p2g_react(\n"
        "    constant SwParams& sw [[buffer(0)]],\n"
        "    const device uint* active_cids [[buffer(1)]],\n"
        "    const device uint* cell_offsets [[buffer(2)]],\n"
        "    const device uint* cell_counts [[buffer(3)]],\n"
        "    const device uint* sorted_pidx [[buffer(4)]],\n"
        "    const device float4* p_soa [[buffer(5)]],\n"
        "    device float4* cell_corners [[buffer(6)]],\n"
        "    device float4* cell_chem [[buffer(7)]],\n"
        "    uint aid [[threadgroup_position_in_grid]],\n"
        "    uint tid [[thread_position_in_threadgroup]]) {\n"
        "  threadgroup uint4 sh_cid_span[1];\n"
        "  threadgroup float4 sh_rxn[1];\n"
        "  threadgroup uint sh_pidx[256];\n"
        "  threadgroup ulong4 sh_red0[32];\n"
        "  threadgroup ulong2 sh_red1[32];\n"
        "  threadgroup float sh_tmax[32];\n"
        "  threadgroup float4 sh_fpos_m[32], sh_mv_eth[32], sh_a0_cp[32], sh_a1_h2[32], sh_a2_st[32];\n"
        "  uint gn = min(sw.u0.z, 32u);\n"
        "  if (gn < 4u) return;\n"
        "  if (tid == 0u) {\n"
        "    uint cid0 = active_cids[aid];\n"
        "    sh_cid_span[0] = uint4(cid0, cell_offsets[cid0], cell_counts[cid0], 0u);\n"
        "  }\n"
        "  threadgroup_barrier(mem_flags::mem_threadgroup);\n"
        "  uint cid = sh_cid_span[0].x, start = sh_cid_span[0].y, cnt = sh_cid_span[0].z;\n"
        "  if (cnt == 0u) return;\n"
        "  uint cap = sw.u0.x, n_grid = gn * gn * gn, flags = sw.u0.w;\n"
        "  uint rxn_cap = (sw.u7.z > 0u) ? sw.u7.z : n_grid;\n"
        "  bool use_sram = (cnt <= 256u) && (start <= cap) && (cnt <= cap - start);\n"
        "  if (use_sram) {\n"
        "    uint n_pad = 1u;\n"
        "    while (n_pad < cnt) n_pad <<= 1u;\n"
        "    for (uint idx = tid; idx < n_pad; idx += 32u) {\n"
        "      sh_pidx[idx] = (idx < cnt) ? sorted_pidx[start + idx] : 0xffffffffu;\n"
        "    }\n"
        "    threadgroup_barrier(mem_flags::mem_threadgroup);\n"
    );
    if (do_sort) {
        swbuf_cat(out,
            "    if (cnt > 1u) {\n"
            "      for (uint k = 2u; k <= n_pad; k <<= 1u) {\n"
            "        for (uint j = k >> 1u; j > 0u; j >>= 1u) {\n"
            "          uint lo_mask = j - 1u;\n"
            "          for (uint p = tid; p < (n_pad >> 1u); p += 32u) {\n"
            "            uint idx = ((p & ~lo_mask) << 1u) | (p & lo_mask);\n"
            "            uint ixj = idx | j;\n"
            "            uint vi = sh_pidx[idx], vj = sh_pidx[ixj];\n"
            "            bool asc = ((idx & k) == 0u);\n"
            "            if ((asc && vi > vj) || (!asc && vi < vj)) { sh_pidx[idx] = vj; sh_pidx[ixj] = vi; }\n"
            "          }\n"
            "          threadgroup_barrier(mem_flags::mem_threadgroup);\n"
            "        }\n"
            "      }\n"
            "    }\n"
        );
    }
    swbuf_cat(out,
        "  }\n"
        "  ulong s_na = SW_F64_ZERO, s_w = SW_F64_ZERO, s_oh = SW_F64_ZERO, s_h2 = SW_F64_ZERO;\n"
        "  ulong c_sum = SW_F64_ZERO, eth_sum = SW_F64_ZERO;\n"
        "  float tmax_c = 0.0f;\n"
        "  for (uint base = 0u; base < cnt; base += 32u) {\n"
        "    if (base + tid < cnt) {\n"
        "      uint pi = use_sram ? sh_pidx[base + tid] : ((start + base + tid < cap) ? sorted_pidx[start + base + tid] : cap);\n"
        "      if (pi < cap) {\n"
        "        float4 sp = p_soa[2u * cap + pi];\n"
        "        float T_p = p_soa[cap + pi].w;\n"
        "        ulong na64 = sw_f32_to_f64(sp.x), w64 = sw_f32_to_f64(sp.y);\n"
        "        ulong oh64 = sw_f32_to_f64(sp.z), h264 = sw_f32_to_f64(sp.w);\n"
        "        ulong cp64 = sw_species_cp_f64(na64, w64, oh64, h264);\n"
        "        s_na = sw_f64_add(s_na, na64); s_w = sw_f64_add(s_w, w64);\n"
        "        s_oh = sw_f64_add(s_oh, oh64); s_h2 = sw_f64_add(s_h2, h264);\n"
        "        c_sum = sw_f64_add(c_sum, cp64);\n"
        "        eth_sum = sw_f64_add(eth_sum, sw_f64_mul(cp64, sw_f32_to_f64(T_p)));\n"
        "        tmax_c = max(tmax_c, T_p);\n"
        "      }\n"
        "    }\n"
        "  }\n"
        "  sh_red0[tid] = ulong4(s_na, s_w, s_oh, s_h2);\n"
        "  sh_red1[tid] = ulong2(c_sum, eth_sum);\n"
        "  sh_tmax[tid] = tmax_c;\n"
        "  threadgroup_barrier(mem_flags::mem_threadgroup);\n"
        "  for (uint s = 16u; s > 0u; s >>= 1u) {\n"
        "    if (tid < s) {\n"
        "      ulong4 a0 = sh_red0[tid], b0 = sh_red0[tid + s];\n"
        "      sh_red0[tid] = ulong4(sw_f64_add(a0.x, b0.x), sw_f64_add(a0.y, b0.y),\n"
        "                            sw_f64_add(a0.z, b0.z), sw_f64_add(a0.w, b0.w));\n"
        "      ulong2 a1 = sh_red1[tid], b1 = sh_red1[tid + s];\n"
        "      sh_red1[tid] = ulong2(sw_f64_add(a1.x, b1.x), sw_f64_add(a1.y, b1.y));\n"
        "      sh_tmax[tid] = max(sh_tmax[tid], sh_tmax[tid + s]);\n"
        "    }\n"
        "    threadgroup_barrier(mem_flags::mem_threadgroup);\n"
        "  }\n"
        "  float dt = sw.u1.x;\n"
        "  if (tid == 0u) {\n"
        "    ulong4 M_sp = sh_red0[0u];\n"
        "    ulong M_Na = M_sp.x, M_H2O = M_sp.y, M_NaOH = M_sp.z, M_H2 = M_sp.w;\n"
        "    ulong M_tot = sw_f64_add(sw_f64_add(M_Na, M_H2O), sw_f64_add(M_NaOH, M_H2));\n"
        "    ulong C_cell = sh_red1[0u].x, E_cell = sh_red1[0u].y;\n"
        "    ulong T_cell64 = sw_f64_lt(SW_F64_EPS6, C_cell)\n"
        "      ? sw_f64_clamp(sw_f64_div(E_cell, C_cell), SW_F64_T_MIN, SW_F64_T_MAX)\n"
        "      : sw_f32_to_f64(sw.u6.x);\n"
        "    float T_cell = sw_f64_to_f32(T_cell64);\n"
        "    float T_rxn = clamp(0.5f * (T_cell + max(T_cell, sh_tmax[0u])), 200.0f, 4500.0f);\n"
        "    float f_Na = 0.0f, f_H2O = 0.0f, q_flare_kg = 0.0f, xi = 0.0f;\n"
        "    if ((flags & 4u) != 0u && sw_f64_lt(SW_F64_EPS9, M_Na) && sw_f64_lt(SW_F64_EPS9, M_H2O)) {\n"
        "      ulong k_arr = sw_f32_to_f64(sw_arrhenius_rate(T_rxn, sw.u6.z * sw.u2.w, sw.u3.x));\n"
        "      ulong geom = sw_f64_div(sw_f64_mul(SW_F64_TWO, sw_f64_min(M_Na, M_H2O)),\n"
        "                              sw_f64_max(sw_f64_add(M_Na, M_H2O), SW_F64_EPS9));\n"
        "      ulong xi_na = sw_f64_div(M_Na, SW_F64_2M_NA);\n"
        "      ulong xi_w = sw_f64_div(M_H2O, SW_F64_2M_H2O);\n"
        "      ulong xi_max = sw_f64_min(xi_na, xi_w);\n"
        "      ulong dt64 = sw_f32_to_f64(dt);\n"
        "      ulong xi_cand = sw_f64_clamp(sw_f64_mul(sw_f64_mul(xi_max, k_arr), sw_f64_mul(geom, dt64)),\n"
        "                                   SW_F64_ZERO, sw_f64_mul(SW_F64_HALF, xi_max));\n"
        "      ulong f_na_c = sw_f64_min(SW_F64_HALF, sw_f64_div(sw_f64_mul(SW_F64_2M_NA, xi_cand), M_Na));\n"
        "      ulong f_w_c = sw_f64_min(SW_F64_HALF, sw_f64_div(sw_f64_mul(SW_F64_2M_H2O, xi_cand), M_H2O));\n"
        "      if (!sw_f64_is_nan(xi_cand) && !sw_f64_is_nan(f_na_c) && !sw_f64_is_nan(f_w_c) &&\n"
        "          !sw_f64_lt(f_na_c, SW_F64_EPS5) && !sw_f64_lt(f_w_c, SW_F64_EPS5)) {\n"
        "        if (sw_f64_lt(xi_na, xi_w)) {\n"
        "          f_Na = sw_f64_to_f32(f_na_c);\n"
        "          ulong xi_q = sw_f64_div(sw_f64_mul(sw_f32_to_f64(f_Na), M_Na), SW_F64_2M_NA);\n"
        "          f_H2O = sw_f64_to_f32(sw_f64_min(SW_F64_HALF, sw_f64_div(sw_f64_mul(SW_F64_2M_H2O, xi_q), M_H2O)));\n"
        "          xi = sw_f64_to_f32(xi_q);\n"
        "        } else {\n"
        "          f_H2O = sw_f64_to_f32(f_w_c);\n"
        "          ulong xi_q = sw_f64_div(sw_f64_mul(sw_f32_to_f64(f_H2O), M_H2O), SW_F64_2M_H2O);\n"
        "          f_Na = sw_f64_to_f32(sw_f64_min(SW_F64_HALF, sw_f64_div(sw_f64_mul(SW_F64_2M_NA, xi_q), M_Na)));\n"
        "          xi = sw_f64_to_f32(xi_q);\n"
        "        }\n"
        "      }\n"
        "    }\n"
        "    float t_ign = sw_t_ign_h2(sw.u7.y);\n"
        "    if ((flags & 1u) != 0u && T_rxn > t_ign && sw_f64_lt(SW_F64_EPS9, M_H2) &&\n"
        "        sw_f64_lt(sw_f64_add(M_Na, M_H2O), sw_f64_mul(SW_F64_0P35, M_tot))) {\n"
        "      q_flare_kg = sw_h2_flare_rate(T_rxn, t_ign, 1.0f) * 2.5e6f * dt;\n"
        "    }\n"
        "    float4 rxn_v = float4(f_Na, f_H2O, q_flare_kg, xi);\n"
        "    sh_rxn[0] = rxn_v;\n"
        "    if (aid < rxn_cap) {\n"
        "      cell_chem[aid] = float4(sw_f64_to_f32(M_Na), sw_f64_to_f32(M_H2O), T_rxn, q_flare_kg);\n"
        "    }\n"
        "  }\n"
        "  threadgroup_barrier(mem_flags::mem_threadgroup);\n"
        "  float4 rxn_info = sh_rxn[0];\n"
        "  uint bx = cid % gn, by = (cid / gn) % gn, bz = cid / (gn * gn);\n"
        "  float dx = sw.u1.y, inv_dx = sw.u1.z, s_dx = -4.0f * dt * inv_dx;\n"
        "  float k_na = sw.u3.z, mu_na = sw.u3.w, k_w = sw.u4.x;\n"
        "  float r_h2 = sw.u4.y, r_st = sw.u4.z, dh_rxn = sw.u3.y;\n"
        "  float cfl_v2 = (dx / max(dt, 1.0e-5f)) * (dx / max(dt, 1.0e-5f));\n"
        "  int a_off = int(tid % 3u), b_off = int((tid / 3u) % 3u), c_off = int(tid / 9u);\n"
        "  float fa_off = float(a_off), fb_off = float(b_off), fc_off = float(c_off);\n"
        "  float ka0 = (a_off == 1) ? 0.75f : 0.0f, ka1 = (a_off == 1) ? -1.0f : 0.5f, ka2 = 1.5f - 0.5f * fa_off;\n"
        "  float kb0 = (b_off == 1) ? 0.75f : 0.0f, kb1 = (b_off == 1) ? -1.0f : 0.5f, kb2 = 1.5f - 0.5f * fb_off;\n"
        "  float kc0 = (c_off == 1) ? 0.75f : 0.0f, kc1 = (c_off == 1) ? -1.0f : 0.5f, kc2 = 1.5f - 0.5f * fc_off;\n"
        "  float m_acc = 0.0f, eth_acc = 0.0f, cp_acc = 0.0f, h2_acc = 0.0f, st_acc = 0.0f;\n"
        "  float3 p_acc = float3(0.0f);\n"
        "  for (uint base = 0u; base < cnt; base += 32u) {\n"
        "    uint chunk = min(32u, cnt - base);\n"
        "    if (tid < chunk) {\n"
        "      uint pi = use_sram ? sh_pidx[base + tid] : ((start + base + tid < cap) ? sorted_pidx[start + base + tid] : cap);\n"
        "      if (pi < cap) {\n"
        "        float4 pos_m = p_soa[pi]; float mass = pos_m.w;\n"
        "        if (mass > 0.0f) {\n"
        "          float4 vel_T = p_soa[cap + pi], sp = p_soa[2u * cap + pi], ph = p_soa[3u * cap + pi];\n"
        "          float4 f0_j = p_soa[4u * cap + pi], f1_pl = p_soa[5u * cap + pi], f2_v0 = p_soa[6u * cap + pi];\n"
        "          float3 c0 = p_soa[7u * cap + pi].xyz, c1 = p_soa[8u * cap + pi].xyz, c2 = p_soa[9u * cap + pi].xyz;\n"
        "          float vol0 = max(1.0e-7f, f2_v0.w);\n"
        "          float3x3 F = float3x3(f0_j.xyz, f1_pl.xyz, f2_v0.xyz);\n"
        "          float det_f = sw_mat3_det(F);\n"
        "          float J = (det_f > 0.05f) ? clamp(det_f, 0.45f, 2.2f) : 0.5f;\n"
        "          float inv_m = 1.0f / mass;\n"
        "          float am = clamp(ph.x, 0.0f, 1.0f), av = clamp(ph.y, 0.0f, 1.0f);\n"
        "          float y_na_s = (sp.x * inv_m) * (1.0f - am), y_na_l = (sp.x * inv_m) * am;\n"
        "          float y_liq = (sp.y * (1.0f - av) + sp.z) * inv_m;\n"
        "          float p_na = sw_sodium_iso_pressure(J, k_na);\n"
        "          float p_w = max(0.0f, sw_water_tait_pressure(J, k_w));\n"
        "          float dm_inst = sp.x * rxn_info.x + sp.y * rxn_info.y;\n"
        "          float m_h2_eff = sp.w + dm_inst * SW_R_H2;\n"
        "          float m_st_eff = sp.y * av;\n"
        "          float cp_p = sw_species_cp(sp);\n"
        "          float T_eff = clamp(vel_T.w + (dm_inst / SW_M_RXN) * dh_rxn / cp_p, 200.0f, 4500.0f);\n"
        "          float v_cur = max(vol0 * J, 1.0e-7f);\n"
        "          float p_gas_raw = sw_gas_ideal_pressure(m_h2_eff / v_cur, r_h2, T_eff) +\n"
        "                            sw_gas_ideal_pressure(m_st_eff / v_cur, r_st, T_eff);\n"
        "          float p_gas = min(max(0.0f, p_gas_raw), min(3.5e5f, 0.04f * (mass / vol0) * cfl_v2));\n"
        "          float p_iso = y_na_s * p_na + y_na_l * min(p_na, 0.0f) - y_liq * p_w - p_gas;\n"
        "          float mu_eff = y_na_s * mu_na;\n"
        "          float3x3 B = F * transpose(F);\n"
        "          float gj = mu_eff * pow(J, -2.0f / 3.0f);\n"
        "          float p_minus = p_iso - (B[0].x + B[1].y + B[2].z) * gj * (1.0f / 3.0f);\n"
        "          float mu_v = (1.0f - y_na_s) * min(k_w * dt * 0.15f, 250.0f);\n"
        "          float t01 = gj * B[0].y + mu_v * (c0.y + c1.x);\n"
        "          float t02 = gj * B[0].z + mu_v * (c0.z + c2.x);\n"
        "          float t12 = gj * B[1].z + mu_v * (c1.z + c2.y);\n"
        "          float3 tau0 = float3(p_minus + gj * B[0].x + mu_v * (2.0f * c0.x), t01, t02);\n"
        "          float3 tau1 = float3(t01, p_minus + gj * B[1].y + mu_v * (2.0f * c1.y), t12);\n"
        "          float3 tau2 = float3(t02, t12, p_minus + gj * B[2].z + mu_v * (2.0f * c2.z));\n"
        "          float3 A0 = (mass * dx) * c0 + tau0 * (vol0 * s_dx);\n"
        "          float3 A1 = (mass * dx) * c1 + tau1 * (vol0 * s_dx);\n"
        "          float3 A2 = (mass * dx) * c2 + tau2 * (vol0 * s_dx);\n"
        "          float gx = clamp(pos_m.x * inv_dx, 1.1f, float(gn) - 2.1f);\n"
        "          float gy = clamp(pos_m.y * inv_dx, 1.1f, float(gn) - 2.1f);\n"
        "          float gz = clamp(pos_m.z * inv_dx, 1.1f, float(gn) - 2.1f);\n"
        "          sh_fpos_m[tid] = float4(gx - float(bx), gy - float(by), gz - float(bz), mass);\n"
        "          sh_mv_eth[tid] = float4(mass * vel_T.xyz, cp_p * vel_T.w);\n"
        "          sh_a0_cp[tid] = float4(A0, cp_p);\n"
        "          sh_a1_h2[tid] = float4(A1, m_h2_eff);\n"
        "          sh_a2_st[tid] = float4(A2, m_st_eff);\n"
        "        } else { sh_fpos_m[tid] = float4(0.0f); }\n"
        "      } else { sh_fpos_m[tid] = float4(0.0f); }\n"
        "    }\n"
        "    threadgroup_barrier(mem_flags::mem_threadgroup);\n"
        "    if (tid < 27u) {\n"
        "      for (uint k = 0u; k < chunk; ++k) {\n"
        "        float4 fm = sh_fpos_m[k]; float mass = fm.w;\n"
        "        if (mass <= 0.0f) continue;\n"
        "        float da = fm.x - ka2, db = fm.y - kb2, dc = fm.z - kc2;\n"
        "        float w = (ka0 + ka1 * da * da) * (kb0 + kb1 * db * db) * (kc0 + kc1 * dc * dc);\n"
        "        if (w <= 0.0f) continue;\n"
        "        float4 mv_e = sh_mv_eth[k], a0_c = sh_a0_cp[k], a1_h = sh_a1_h2[k], a2_s = sh_a2_st[k];\n"
        "        float3 aff = mv_e.xyz + a0_c.xyz * (fa_off - fm.x) + a1_h.xyz * (fb_off - fm.y) + a2_s.xyz * (fc_off - fm.z);\n"
        "        m_acc += w * mass; p_acc += w * aff;\n"
        "        eth_acc += w * mv_e.w; cp_acc += w * a0_c.w; h2_acc += w * a1_h.w; st_acc += w * a2_s.w;\n"
        "      }\n"
        "    }\n"
        "    threadgroup_barrier(mem_flags::mem_threadgroup);\n"
        "  }\n"
        "  if (tid < 27u) {\n"
        "    uint out_i = (aid * 27u + tid) * 2u;\n"
        "    cell_corners[out_i] = float4(p_acc, m_acc);\n"
        "    cell_corners[out_i + 1u] = float4(eth_acc, cp_acc, h2_acc, st_acc);\n"
        "  }\n"
        "}\n\n"
    );

    /* Kernel 6b: sw_cell_face_react (5 storage buffers, wg=64, 53-bit ulong f64, once per active cell) */
    swbuf_cat(out,
        "kernel void sw_cell_face_react(\n"
        "    constant SwParams& sw [[buffer(0)]],\n"
        "    const device uint* active_meta [[buffer(1)]],\n"
        "    const device uint* active_cids [[buffer(2)]],\n"
        "    const device uint* cell_active_id [[buffer(3)]],\n"
        "    const device float4* cell_chem [[buffer(4)]],\n"
        "    device float4* cell_rxn [[buffer(5)]],\n"
        "    uint gid [[thread_position_in_grid]],\n"
        "    uint grid_sz [[threads_per_grid]]) {\n"
        "  uint gn = min(sw.u0.z, 32u);\n"
        "  if (gn < 4u) return;\n"
        "  uint n_grid = gn * gn * gn, flags = sw.u0.w;\n"
        "  uint rxn_cap = (sw.u7.z > 0u) ? sw.u7.z : n_grid;\n"
        "  uint n_act = active_meta[0u];\n"
        "  uint max_aid = min(n_act, rxn_cap);\n"
        "  uint gn_lim = gn - 2u;\n"
        "  ulong A_eff64 = sw_f64_mul(sw_f32_to_f64(sw.u6.z), sw_f32_to_f64(sw.u2.w));\n"
        "  ulong Ea_R64 = sw_f32_to_f64(sw.u3.x), dt64 = sw_f32_to_f64(sw.u1.x);\n"
        "  uint stride = max(grid_sz, 1u);\n"
        "  for (uint aid = gid; aid < max_aid; aid += stride) {\n"
        "    uint cid = active_cids[aid];\n"
        "    uint bx = cid % gn, by = (cid / gn) % gn, bz = cid / (gn * gn);\n"
        "    float4 cr = cell_chem[aid];\n"
        "    float q_flare_kg = cr.w;\n"
        "    if (bx >= gn_lim || by >= gn_lim || bz >= gn_lim) {\n"
        "      cell_rxn[aid] = float4(0.0f, 0.0f, q_flare_kg, 0.0f);\n"
        "      continue;\n"
        "    }\n"
        "    ulong M_Na_c = sw_f32_to_f64(cr.x), M_H2O_c = sw_f32_to_f64(cr.y), T_c = sw_f32_to_f64(cr.z);\n"
        "    float f_Na = 0.0f, f_H2O = 0.0f, xi_tot = 0.0f;\n"
        "    if ((flags & 4u) != 0u && (sw_f64_lt(SW_F64_EPS9, M_Na_c) || sw_f64_lt(SW_F64_EPS9, M_H2O_c))) {\n"
        "      ulong xi_self_c = sw_eval_intra_rxn_f64(M_Na_c, M_H2O_c, T_c, A_eff64, Ea_R64, dt64);\n"
        "      ulong dM_Na_tot = sw_f64_mul(SW_F64_2M_NA, xi_self_c);\n"
        "      ulong dM_H2O_tot = sw_f64_mul(SW_F64_2M_H2O, xi_self_c);\n"
        "      ulong M_Na_rem_c = sw_f64_max(SW_F64_ZERO, sw_f64_sub(M_Na_c, dM_Na_tot));\n"
        "      ulong M_H2O_rem_c = sw_f64_max(SW_F64_ZERO, sw_f64_sub(M_H2O_c, dM_H2O_tot));\n"
        "      uint nbrs[6]; int nn = 0;\n"
        "      if (bx > 0u)          nbrs[nn++] = cid - 1u;\n"
        "      if (bx + 1u < gn_lim) nbrs[nn++] = cid + 1u;\n"
        "      if (by > 0u)          nbrs[nn++] = cid - gn;\n"
        "      if (by + 1u < gn_lim) nbrs[nn++] = cid + gn;\n"
        "      if (bz > 0u)          nbrs[nn++] = cid - gn * gn;\n"
        "      if (bz + 1u < gn_lim) nbrs[nn++] = cid + gn * gn;\n"
        "      for (int nb_i = 0; nb_i < nn; ++nb_i) {\n"
        "        uint naid = cell_active_id[nbrs[nb_i]];\n"
        "        if (naid == 0xffffffffu || naid >= rxn_cap) continue;\n"
        "        float4 nr = cell_chem[naid];\n"
        "        ulong M_Na_n = sw_f32_to_f64(nr.x), M_H2O_n = sw_f32_to_f64(nr.y);\n"
        "        bool can_na_w = sw_f64_lt(SW_F64_EPS9, M_Na_rem_c) && sw_f64_lt(SW_F64_EPS9, M_H2O_n);\n"
        "        bool can_w_na = sw_f64_lt(SW_F64_EPS9, M_H2O_rem_c) && sw_f64_lt(SW_F64_EPS9, M_Na_n);\n"
        "        if (!can_na_w && !can_w_na) continue;\n"
        "        ulong T_n = sw_f32_to_f64(nr.z);\n"
        "        ulong xi_self_n = sw_eval_intra_rxn_f64(M_Na_n, M_H2O_n, T_n, A_eff64, Ea_R64, dt64);\n"
        "        ulong M_Na_rem_n = sw_f64_max(SW_F64_ZERO, sw_f64_sub(M_Na_n, sw_f64_mul(SW_F64_2M_NA, xi_self_n)));\n"
        "        ulong M_H2O_rem_n = sw_f64_max(SW_F64_ZERO, sw_f64_sub(M_H2O_n, sw_f64_mul(SW_F64_2M_H2O, xi_self_n)));\n"
        "        if (sw_f64_lt(SW_F64_EPS9, M_Na_rem_c) && sw_f64_lt(SW_F64_EPS9, M_H2O_rem_n)) {\n"
        "          ulong xi_f = sw_eval_face_rxn_f64(M_Na_rem_c, M_H2O_rem_n, T_c, T_n, M_Na_c, M_H2O_n, A_eff64, Ea_R64, dt64);\n"
        "          dM_Na_tot = sw_f64_add(dM_Na_tot, sw_f64_mul(SW_F64_2M_NA, xi_f));\n"
        "        }\n"
        "        if (sw_f64_lt(SW_F64_EPS9, M_H2O_rem_c) && sw_f64_lt(SW_F64_EPS9, M_Na_rem_n)) {\n"
        "          ulong xi_f = sw_eval_face_rxn_f64(M_Na_rem_n, M_H2O_rem_c, T_n, T_c, M_Na_n, M_H2O_c, A_eff64, Ea_R64, dt64);\n"
        "          dM_H2O_tot = sw_f64_add(dM_H2O_tot, sw_f64_mul(SW_F64_2M_H2O, xi_f));\n"
        "        }\n"
        "      }\n"
        "      ulong f_Na64 = SW_F64_ZERO, f_H2O64 = SW_F64_ZERO;\n"
        "      if (sw_f64_lt(SW_F64_EPS9, M_Na_c) && sw_f64_lt(SW_F64_ZERO, dM_Na_tot)) {\n"
        "        f_Na64 = sw_f64_min(SW_F64_0P75, sw_f64_div(dM_Na_tot, M_Na_c));\n"
        "        f_Na = sw_f64_to_f32(f_Na64);\n"
        "      }\n"
        "      if (sw_f64_lt(SW_F64_EPS9, M_H2O_c) && sw_f64_lt(SW_F64_ZERO, dM_H2O_tot)) {\n"
        "        f_H2O64 = sw_f64_min(SW_F64_0P75, sw_f64_div(dM_H2O_tot, M_H2O_c));\n"
        "        f_H2O = sw_f64_to_f32(f_H2O64);\n"
        "      }\n"
        "      ulong d_tot64 = sw_f64_add(sw_f64_mul(M_Na_c, f_Na64), sw_f64_mul(M_H2O_c, f_H2O64));\n"
        "      xi_tot = sw_f64_to_f32(sw_f64_div(d_tot64, SW_F64_M_RXN));\n"
        "    }\n"
        "    cell_rxn[aid] = float4(f_Na, f_H2O, q_flare_kg, xi_tot);\n"
        "  }\n"
        "}\n\n"
    );

    /* Kernel 7: sw_node_collect (wg=(4,4,4)) */
    swbuf_cat(out,
        "kernel void sw_node_collect(\n"
        "    constant SwParams& sw [[buffer(0)]],\n"
        "    const device uint* cell_active_id [[buffer(1)]],\n"
        "    const device float4* cell_corners [[buffer(2)]],\n"
        "    device float4* grid_a [[buffer(3)]],\n"
        "    uint3 wgid [[threadgroup_position_in_grid]],\n"
        "    uint3 lid [[thread_position_in_threadgroup]],\n"
        "    uint3 gid [[thread_position_in_grid]]) {\n"
        "  threadgroup uint sh_aid[216];\n"
        "  uint gn = min(sw.u0.z, 32u), n_grid = gn * gn * gn;\n"
        "  if (gn < 4u) return;\n"
        "  uint lt = lid.z * 16u + lid.y * 4u + lid.x;\n"
        "  int gx0 = int(wgid.x * 4u), gy0 = int(wgid.y * 4u), gz0 = int(wgid.z * 4u), gn_lim = int(gn) - 2;\n"
        "  for (uint h = lt; h < 216u; h += 64u) {\n"
        "    int hx = int(h % 6u), hy = int((h / 6u) % 6u), hz = int(h / 36u);\n"
        "    int cx = gx0 + hx - 2, cy = gy0 + hy - 2, cz = gz0 + hz - 2;\n"
        "    sh_aid[h] = (cx >= 0 && cy >= 0 && cz >= 0 && cx < gn_lim && cy < gn_lim && cz < gn_lim)\n"
        "      ? cell_active_id[(uint(cz) * gn + uint(cy)) * gn + uint(cx)] : 0xffffffffu;\n"
        "  }\n"
        "  threadgroup_barrier(mem_flags::mem_threadgroup);\n"
        "  if (gid.x >= gn || gid.y >= gn || gid.z >= gn) return;\n"
        "  uint n_idx = (gid.z * gn + gid.y) * gn + gid.x;\n"
        "  float m_acc = 0.0f, eth_acc = 0.0f, cp_acc = 0.0f, h2_acc = 0.0f, st_acc = 0.0f;\n"
        "  float3 p_acc = float3(0.0f);\n"
        "  for (uint dz_i = 0u; dz_i < 3u; ++dz_i) {\n"
        "    uint c_off = 2u - dz_i, hz_base = (lid.z + dz_i) * 36u;\n"
        "    for (uint dy_i = 0u; dy_i < 3u; ++dy_i) {\n"
        "      uint b_off = 2u - dy_i, hy_base = hz_base + (lid.y + dy_i) * 6u + lid.x;\n"
        "      for (uint dx_i = 0u; dx_i < 3u; ++dx_i) {\n"
        "        uint aid = sh_aid[hy_base + dx_i];\n"
        "        if (aid == 0xffffffffu) continue;\n"
        "        uint corner = (c_off * 3u + b_off) * 3u + (2u - dx_i);\n"
        "        uint ci = (aid * 27u + corner) * 2u;\n"
        "        float4 pm = cell_corners[ci], th = cell_corners[ci + 1u];\n"
        "        m_acc += pm.w; p_acc += pm.xyz;\n"
        "        eth_acc += th.x; cp_acc += th.y; h2_acc += th.z; st_acc += th.w;\n"
        "      }\n"
        "    }\n"
        "  }\n"
        "  if (!(m_acc > 1.0e-12f)) {\n"
        "    grid_a[n_idx] = float4(0.0f, 0.0f, 0.0f, sw.u6.x);\n"
        "    grid_a[n_grid + n_idx] = float4(0.0f);\n"
        "    return;\n"
        "  }\n"
        "  float3 v = p_acc / m_acc;\n"
        "  if (sw_is_nonfinite(v.x) || sw_is_nonfinite(v.y) || sw_is_nonfinite(v.z)) v = float3(0.0f);\n"
        "  float T_node = (cp_acc > 1.0e-6f) ? clamp(eth_acc / cp_acc, 200.0f, 4500.0f) : sw.u6.x;\n"
        "  grid_a[n_idx] = float4(v, T_node);\n"
        "  grid_a[n_grid + n_idx] = float4(m_acc, cp_acc, clamp(h2_acc / m_acc, 0.0f, 1.0f), clamp(st_acc / m_acc, 0.0f, 1.0f));\n"
        "}\n\n"
    );

    /* Kernel 8: sw_grid_update_thermal (wg=(4,4,4)) */
    swbuf_cat(out,
        "kernel void sw_grid_update_thermal(\n"
        "    constant SwParams& sw [[buffer(0)]],\n"
        "    const device float4* grid_a [[buffer(1)]],\n"
        "    device float4* grid_b [[buffer(2)]],\n"
        "    uint3 gid [[thread_position_in_grid]]) {\n"
        "  uint gn = min(sw.u0.z, 32u), n_grid = gn * gn * gn, flags = sw.u0.w;\n"
        "  uint ix = gid.x, iy = gid.y, iz = gid.z;\n"
        "  if (gn < 4u || ix >= gn || iy >= gn || iz >= gn) return;\n"
        "  uint n_idx = (iz * gn + iy) * gn + ix;\n"
        "  float4 vt = grid_a[n_idx], ma = grid_a[n_grid + n_idx];\n"
        "  float m = ma.x, C_i = ma.y, h2_f = ma.z, st_f = ma.w;\n"
        "  if (!(m > 1.0e-12f)) {\n"
        "    grid_b[n_idx] = float4(0.0f, 0.0f, 0.0f, sw.u6.x);\n"
        "    grid_b[n_grid + n_idx] = float4(0.0f);\n"
        "    return;\n"
        "  }\n"
        "  float dt = sw.u1.x, dx = sw.u1.y, g_y = sw.u1.w;\n"
        "  float3 v = vt.xyz;\n"
        "  float phi_h2 = (h2_f * 150.0f) / (1.0f + h2_f * 150.0f);\n"
        "  float phi_st = (st_f * 15.0f) / (1.0f + st_f * 15.0f);\n"
        "  float phi_gas = min(1.0f, phi_h2 + 0.65f * phi_st);\n"
        "  v.y += (g_y + 24.5f * phi_gas) * dt;\n"
        "  if (sw.u6.w > 0.0f) v *= exp(-sw.u6.w * dt);\n"
        "  float T_i = vt.w, dT_i = 0.0f;\n"
        "  if ((flags & 2u) != 0u && C_i > 1.0e-6f) {\n"
        "    float G_i = sw_node_conductance(m, C_i, dx, sw.u4.w);\n"
        "    float dE = 0.0f;\n"
        "    if (ix > 0u)      { uint j = n_idx - 1u;      float4 maj = grid_a[n_grid + j]; if (maj.x > 1.0e-12f && maj.y > 1.0e-6f) { float Gj = sw_node_conductance(maj.x, maj.y, dx, sw.u4.w); float Gij = (2.0f * G_i * Gj) / max(G_i + Gj, 1.0e-12f); float Gdt = min(Gij * dt, 0.10f * min(C_i, maj.y)); dE += Gdt * (grid_a[j].w - T_i); } }\n"
        "    if (ix + 1u < gn) { uint j = n_idx + 1u;      float4 maj = grid_a[n_grid + j]; if (maj.x > 1.0e-12f && maj.y > 1.0e-6f) { float Gj = sw_node_conductance(maj.x, maj.y, dx, sw.u4.w); float Gij = (2.0f * G_i * Gj) / max(G_i + Gj, 1.0e-12f); float Gdt = min(Gij * dt, 0.10f * min(C_i, maj.y)); dE += Gdt * (grid_a[j].w - T_i); } }\n"
        "    if (iy > 0u)      { uint j = n_idx - gn;      float4 maj = grid_a[n_grid + j]; if (maj.x > 1.0e-12f && maj.y > 1.0e-6f) { float Gj = sw_node_conductance(maj.x, maj.y, dx, sw.u4.w); float Gij = (2.0f * G_i * Gj) / max(G_i + Gj, 1.0e-12f); float Gdt = min(Gij * dt, 0.10f * min(C_i, maj.y)); dE += Gdt * (grid_a[j].w - T_i); } }\n"
        "    if (iy + 1u < gn) { uint j = n_idx + gn;      float4 maj = grid_a[n_grid + j]; if (maj.x > 1.0e-12f && maj.y > 1.0e-6f) { float Gj = sw_node_conductance(maj.x, maj.y, dx, sw.u4.w); float Gij = (2.0f * G_i * Gj) / max(G_i + Gj, 1.0e-12f); float Gdt = min(Gij * dt, 0.10f * min(C_i, maj.y)); dE += Gdt * (grid_a[j].w - T_i); } }\n"
        "    if (iz > 0u)      { uint j = n_idx - gn * gn; float4 maj = grid_a[n_grid + j]; if (maj.x > 1.0e-12f && maj.y > 1.0e-6f) { float Gj = sw_node_conductance(maj.x, maj.y, dx, sw.u4.w); float Gij = (2.0f * G_i * Gj) / max(G_i + Gj, 1.0e-12f); float Gdt = min(Gij * dt, 0.10f * min(C_i, maj.y)); dE += Gdt * (grid_a[j].w - T_i); } }\n"
        "    if (iz + 1u < gn) { uint j = n_idx + gn * gn; float4 maj = grid_a[n_grid + j]; if (maj.x > 1.0e-12f && maj.y > 1.0e-6f) { float Gj = sw_node_conductance(maj.x, maj.y, dx, sw.u4.w); float Gij = (2.0f * G_i * Gj) / max(G_i + Gj, 1.0e-12f); float Gdt = min(Gij * dt, 0.10f * min(C_i, maj.y)); dE += Gdt * (grid_a[j].w - T_i); } }\n"
        "    float dT_raw = dE / C_i;\n"
        "    float T_new = clamp(T_i + dT_raw, 200.0f, 4500.0f);\n"
        "    dT_i = (T_new > 200.0f && T_new < 4500.0f) ? dT_raw : (T_new - T_i);\n"
        "    T_i = T_new;\n"
        "  }\n"
        "  if (iy <= 2u && v.y < 0.0f) { v.y = 0.0f; v.x *= 0.96f; v.z *= 0.96f; }\n"
        "  if (iy >= gn - 3u && v.y > 0.0f) v.y = 0.0f;\n"
        "  if (ix <= 2u && v.x < 0.0f) v.x = 0.0f;\n"
        "  if (ix >= gn - 3u && v.x > 0.0f) v.x = 0.0f;\n"
        "  if (iz <= 2u && v.z < 0.0f) v.z = 0.0f;\n"
        "  if (iz >= gn - 3u && v.z > 0.0f) v.z = 0.0f;\n"
        "  float v_cap = min(40.0f, 0.45f * dx / max(dt, 1.0e-5f));\n"
        "  float spd = length(v);\n"
        "  if (spd > v_cap) v *= (v_cap / spd);\n"
        "  grid_b[n_idx] = float4(v, T_i);\n"
        "  grid_b[n_grid + n_idx] = float4(ma.x, ma.y, dT_i, ma.w);\n"
        "}\n\n"
    );

    /* Kernel 9: sw_g2p_chem_update */
    swbuf_cat(out,
        "kernel void sw_g2p_chem_update(\n"
        "    constant SwParams& sw [[buffer(0)]],\n"
        "    const device float4* grid_b [[buffer(1)]],\n"
        "    const device uint* cell_active_id [[buffer(2)]],\n"
        "    const device float4* cell_rxn [[buffer(3)]],\n"
        "    const device uint* sorted_pidx [[buffer(4)]],\n"
        "    device float4* p_soa [[buffer(5)]],\n"
        "    uint si [[thread_position_in_grid]]) {\n"
        "  uint cap = sw.u0.x, gn = min(sw.u0.z, 32u);\n"
        "  if (si >= cap || gn < 4u) return;\n"
        "  uint pi = sorted_pidx[si];\n"
        "  if (pi >= cap) return;\n"
        "  float4 pos_m = p_soa[pi]; float m_tot = pos_m.w;\n"
        "  if (m_tot <= 0.0f) return;\n"
        "  uint n_grid = gn * gn * gn, flags = sw.u0.w;\n"
        "  uint rxn_cap = (sw.u7.z > 0u) ? sw.u7.z : n_grid;\n"
        "  float dt = sw.u1.x, dx = sw.u1.y, inv_dx = sw.u1.z;\n"
        "  float gx = clamp(pos_m.x * inv_dx, 1.1f, float(gn) - 2.1f);\n"
        "  float gy = clamp(pos_m.y * inv_dx, 1.1f, float(gn) - 2.1f);\n"
        "  float gz = clamp(pos_m.z * inv_dx, 1.1f, float(gn) - 2.1f);\n"
        "  int bx = clamp(int(floor(gx - 0.5f)), 0, int(gn) - 3);\n"
        "  int by = clamp(int(floor(gy - 0.5f)), 0, int(gn) - 3);\n"
        "  int bz = clamp(int(floor(gz - 0.5f)), 0, int(gn) - 3);\n"
        "  uint cid = (uint(bz) * gn + uint(by)) * gn + uint(bx);\n"
        "  float fx = gx - float(bx), fy = gy - float(by), fz = gz - float(bz);\n"
        "  float3 wx = max(sw_bspline_w(fx), float3(0.0f));\n"
        "  float3 wy = max(sw_bspline_w(fy), float3(0.0f));\n"
        "  float3 wz = max(sw_bspline_w(fz), float3(0.0f));\n"
        "  float3 wxd = wx * (float3(-fx, 1.0f - fx, 2.0f - fx) * (4.0f * inv_dx));\n"
        "  float3 wyd = wy * (float3(-fy, 1.0f - fy, 2.0f - fy) * (4.0f * inv_dx));\n"
        "  float3 wzd = wz * (float3(-fz, 1.0f - fz, 2.0f - fz) * (4.0f * inv_dx));\n"
        "  float3 v_new = float3(0.0f), c0 = float3(0.0f), c1 = float3(0.0f), c2 = float3(0.0f);\n"
        "  float dt_grid = 0.0f;\n"
        "  for (int c = 0; c < 3; ++c) {\n"
        "    uint z_base = uint(bz + c) * gn;\n"
        "    float3 pv = float3(0.0f), pc0 = float3(0.0f), pc1 = float3(0.0f);\n"
        "    float pdt = 0.0f;\n"
        "    for (int b_i = 0; b_i < 3; ++b_i) {\n"
        "      uint rb = (z_base + uint(by + b_i)) * gn + uint(bx);\n"
        "      float4 g0 = grid_b[rb], g1 = grid_b[rb + 1u], g2 = grid_b[rb + 2u];\n"
        "      float4 m0 = grid_b[n_grid + rb], m1 = grid_b[n_grid + rb + 1u], m2 = grid_b[n_grid + rb + 2u];\n"
        "      float3 rv = wx.x * g0.xyz + wx.y * g1.xyz + wx.z * g2.xyz;\n"
        "      float3 rc0 = wxd.x * g0.xyz + wxd.y * g1.xyz + wxd.z * g2.xyz;\n"
        "      float wyb = wy[b_i];\n"
        "      pv += wyb * rv; pc0 += wyb * rc0; pc1 += wyd[b_i] * rv;\n"
        "      float f0 = (m0.y > 1.0e-6f) ? wx.x : 0.0f, f1 = (m1.y > 1.0e-6f) ? wx.y : 0.0f, f2 = (m2.y > 1.0e-6f) ? wx.z : 0.0f;\n"
        "      pdt += wyb * (f0 * m0.z + f1 * m1.z + f2 * m2.z);\n"
        "    }\n"
        "    float wzc = wz[c];\n"
        "    v_new += wzc * pv; c0 += wzc * pc0; c1 += wzc * pc1; c2 += wzd[c] * pv;\n"
        "    dt_grid += wzc * pdt;\n"
        "  }\n"
        "  float4 vel_T = p_soa[cap + pi], sp_old = p_soa[2u * cap + pi], ph = p_soa[3u * cap + pi], meta = p_soa[11u * cap + pi];\n"
        "  float4 sp = sp_old;\n"
        "  float cp_old = sw_species_cp(sp_old);\n"
        "  float T_old = vel_T.w, am_old = clamp(ph.x, 0.0f, 1.0f), av_old = clamp(ph.y, 0.0f, 1.0f);\n"
        "  float q_rxn_W = 0.0f, q_rxn_J = 0.0f, q_flare_J = 0.0f;\n"
        "  bool reacted = false;\n"
        "  uint aid = cell_active_id[cid];\n"
        "  if (aid != 0xffffffffu && aid < rxn_cap) {\n"
        "    float4 rx = cell_rxn[aid];\n"
        "    float f_Na = rx.x, f_H2O = rx.y, q_flare_kg = rx.z;\n"
        "    if (f_Na > 0.0f || f_H2O > 0.0f) {\n"
        "      reacted = true;\n"
        "      ulong na64 = sw_f32_to_f64(sp.x), w64 = sw_f32_to_f64(sp.y);\n"
        "      ulong oh64 = sw_f32_to_f64(sp.z), h264 = sw_f32_to_f64(sp.w);\n"
        "      ulong d_na = sw_f64_mul(na64, sw_f32_to_f64(f_Na)), d_w = sw_f64_mul(w64, sw_f32_to_f64(f_H2O));\n"
        "      na64 = sw_f64_max(SW_F64_ZERO, sw_f64_sub(na64, d_na));\n"
        "      w64 = sw_f64_max(SW_F64_ZERO, sw_f64_sub(w64, d_w));\n"
        "      ulong d_tot = sw_f64_add(d_na, d_w);\n"
        "      ulong d_h2 = sw_f64_mul(d_tot, SW_F64_R_H2);\n"
        "      ulong d_naoh = sw_f64_sub(d_tot, d_h2);\n"
        "      oh64 = sw_f64_add(oh64, d_naoh); h264 = sw_f64_add(h264, d_h2);\n"
        "      sp = float4(sw_f64_to_f32(na64), sw_f64_to_f32(w64), sw_f64_to_f32(oh64), sw_f64_to_f32(h264));\n"
        "      float dxi_p = sw_f64_to_f32(sw_f64_div(d_tot, SW_F64_M_RXN));\n"
        "      q_rxn_J = dxi_p * sw.u3.y;\n"
        "      q_rxn_W = q_rxn_J / max(dt, 1.0e-6f);\n"
        "      meta.y += dxi_p;\n"
        "    }\n"
        "    if (q_flare_kg > 0.0f && sp.w > 0.0f) {\n"
        "      float fl_rem = max(0.0f, sp.w * SW_H2_LHV - meta.w);\n"
        "      if (fl_rem > 0.0f) {\n"
        "        q_flare_J = min(sp.w * q_flare_kg, fl_rem);\n"
        "        meta.w += q_flare_J;\n"
        "        q_rxn_W += q_flare_J / max(dt, 1.0e-6f);\n"
        "      }\n"
        "    }\n"
        "  }\n"
        "  float cp_new = sw_species_cp(sp);\n"
        "  float H_cur = (!reacted && ph.z > 0.0f) ? ph.z : (cp_new * T_old + am_old * sp.x * sw.u5.y + av_old * sp.y * sw.u5.w);\n"
        "  if ((flags & 2u) != 0u) H_cur += cp_old * dt_grid;\n"
        "  H_cur += q_rxn_J + q_flare_J;\n"
        "  float4 th_res = sw_invert_enthalpy(H_cur, sp, sw.u5.x, sw.u5.y, sw.u5.z, sw.u5.w);\n"
        "  float T_new = th_res.x, am_new = th_res.y, av_new = th_res.z, H_new = th_res.w;\n"
        "  float lo_p = 2.05f * dx, hi_p = (float(gn) - 2.05f) * dx;\n"
        "  float3 x_new = clamp(pos_m.xyz + dt * v_new, float3(lo_p), float3(hi_p));\n"
        "  float4 f0_j = p_soa[4u * cap + pi], f1_pl = p_soa[5u * cap + pi], f2_v0 = p_soa[6u * cap + pi];\n"
        "  float pl_str = f1_pl.w, vol0 = f2_v0.w;\n"
        "  float y_na_s = (sp.x / m_tot) * (1.0f - am_new);\n"
        "  float3 nf0, nf1, nf2; float J_new = 1.0f;\n"
        "  if (y_na_s > 0.25f) {\n"
        "    float3x3 F_old = float3x3(f0_j.xyz, f1_pl.xyz, f2_v0.xyz);\n"
        "    float3x3 eye = float3x3(float3(1.0f, 0.0f, 0.0f), float3(0.0f, 1.0f, 0.0f), float3(0.0f, 0.0f, 1.0f));\n"
        "    float3x3 C_m = float3x3(c0, c1, c2);\n"
        "    float3x3 F_n = (eye + dt * C_m) * F_old;\n"
        "    float d_f = sw_mat3_det(F_n);\n"
        "    J_new = (d_f > 0.05f) ? clamp(d_f, 0.45f, 2.2f) : 0.5f;\n"
        "    F_n = (d_f > 0.05f) ? (F_n * pow(J_new / d_f, 1.0f / 3.0f)) : (eye * pow(J_new, 1.0f / 3.0f));\n"
        "    float3x3 B = F_n * transpose(F_n);\n"
        "    float tr3 = (B[0].x + B[1].y + B[2].z) * (1.0f / 3.0f);\n"
        "    float d00 = B[0].x - tr3, d11 = B[1].y - tr3, d22 = B[2].z - tr3;\n"
        "    float dev_n2 = d00*d00 + d11*d11 + d22*d22 + 2.0f*(B[0].y*B[0].y + B[0].z*B[0].z + B[1].z*B[1].z);\n"
        "    float tau_eq = sw.u3.w * pow(J_new, -2.0f / 3.0f) * sqrt(max(0.0f, 1.5f * dev_n2));\n"
        "    if (tau_eq > sw.u6.y) {\n"
        "      float beta = clamp(sw.u6.y / tau_eq, 0.25f, 1.0f), j13 = pow(J_new, 1.0f / 3.0f);\n"
        "      float3x3 F_iso = F_n * (1.0f / max(j13, 1.0e-5f));\n"
        "      F_n = (beta * F_iso + (1.0f - beta) * eye) * j13;\n"
        "      float d_p = sw_mat3_det(F_n);\n"
        "      if (d_p > 0.05f) F_n = F_n * pow(J_new / d_p, 1.0f / 3.0f);\n"
        "      pl_str += (1.0f - beta) * 0.5f;\n"
        "    }\n"
        "    nf0 = F_n[0]; nf1 = F_n[1]; nf2 = F_n[2];\n"
        "  } else {\n"
        "    float J_prev = clamp(f0_j.w, 0.5f, 2.0f);\n"
        "    J_new = clamp(J_prev * (1.0f + dt * (c0.x + c1.y + c2.z)), 0.5f, 2.0f);\n"
        "    float s_j = pow(J_new, 1.0f / 3.0f);\n"
        "    nf0 = float3(s_j, 0.0f, 0.0f); nf1 = float3(0.0f, s_j, 0.0f); nf2 = float3(0.0f, 0.0f, s_j);\n"
        "  }\n"
        "  float pflag = 0.0f;\n"
        "  if (sp.w > 0.002f * m_tot || av_new > 0.25f) pflag = 4.0f;\n"
        "  else if (sp.z > 0.25f * m_tot) pflag = 3.0f;\n"
        "  else if (meta.x > 0.5f) pflag = (am_new >= 0.5f) ? 2.0f : 1.0f;\n"
        "  meta.z = pflag;\n"
        "  p_soa[pi] = float4(x_new, m_tot);\n"
        "  p_soa[cap + pi] = float4(v_new, T_new);\n"
        "  p_soa[2u * cap + pi] = sp;\n"
        "  p_soa[3u * cap + pi] = float4(am_new, av_new, H_new, q_rxn_W);\n"
        "  p_soa[4u * cap + pi] = float4(nf0, J_new);\n"
        "  p_soa[5u * cap + pi] = float4(nf1, pl_str);\n"
        "  p_soa[6u * cap + pi] = float4(nf2, vol0);\n"
        "  p_soa[7u * cap + pi] = float4(c0, 0.0f);\n"
        "  p_soa[8u * cap + pi] = float4(c1, 0.0f);\n"
        "  p_soa[9u * cap + pi] = float4(c2, 0.0f);\n"
        "  p_soa[10u * cap + pi] = sw_compute_vis_rgba(sp, m_tot, T_new, am_new, av_new, q_rxn_W);\n"
        "  p_soa[11u * cap + pi] = meta;\n"
        "}\n\n"
    );

    /* Kernel 10: sw_telemetry_reduce (wg=64, 64-byte packet, exact ulong f64 -ffast-math immune) */
    swbuf_cat(out,
        "kernel void sw_telemetry_reduce(\n"
        "    constant SwParams& sw [[buffer(0)]],\n"
        "    const device float4* p_soa [[buffer(1)]],\n"
        "    device uint* telemetry_out [[buffer(2)]],\n"
        "    uint tid [[thread_position_in_threadgroup]]) {\n"
        "  threadgroup ulong4 tr_a64[64];\n"
        "  threadgroup ulong2 tr_hs64[64];\n"
        "  threadgroup float2 tr_max[64];\n"
        "  threadgroup float4 tr_c[64];\n"
        "  threadgroup uint4 tr_u[64];\n"
        "  uint cap = sw.u0.x;\n"
        "  ulong m_tot = SW_F64_ZERO, m_na = SW_F64_ZERO, m_h2o = SW_F64_ZERO, m_naoh = SW_F64_ZERO;\n"
        "  ulong m_h2 = SW_F64_ZERO, m_st = SW_F64_ZERO;\n"
        "  float t_max = 0.0f, y_h2_max = 0.0f;\n"
        "  float xi_tot = 0.0f, e_kin = 0.0f, e_th = 0.0f, q_tot = 0.0f;\n"
        "  uint nans = 0u, h_lo = 0x811c9dc5u ^ (tid * 0x9e3779b9u), h_hi = 0x01000193u + tid, act = 0u;\n"
        "  for (uint i = tid; i < cap; i += 64u) {\n"
        "    float4 pm = p_soa[i], vt = p_soa[cap + i], sp = p_soa[2u * cap + i];\n"
        "    float4 ph = p_soa[3u * cap + i], mt = p_soa[11u * cap + i];\n"
        "    bool bad = sw_is_nonfinite(pm.x) || sw_is_nonfinite(pm.y) || sw_is_nonfinite(pm.z) || sw_is_nonfinite(pm.w) ||\n"
        "               sw_is_nonfinite(vt.x) || sw_is_nonfinite(vt.y) || sw_is_nonfinite(vt.z) || sw_is_nonfinite(vt.w) ||\n"
        "               sw_is_nonfinite(sp.x) || sw_is_nonfinite(sp.y) || sw_is_nonfinite(sp.z) || sw_is_nonfinite(sp.w) ||\n"
        "               sw_is_nonfinite(ph.z);\n"
        "    if (bad) { nans += 1u; }\n"
        "    else if (pm.w > 0.0f) {\n"
        "      act += 1u;\n"
        "      m_tot  = sw_f64_add(m_tot,  sw_f32_to_f64(pm.w));\n"
        "      m_na   = sw_f64_add(m_na,   sw_f32_to_f64(sp.x));\n"
        "      m_h2o  = sw_f64_add(m_h2o,  sw_f32_to_f64(sp.y));\n"
        "      m_naoh = sw_f64_add(m_naoh, sw_f32_to_f64(sp.z));\n"
        "      m_h2   = sw_f64_add(m_h2,   sw_f32_to_f64(sp.w));\n"
        "      m_st   = sw_f64_add(m_st,   sw_f32_to_f64(sp.y * clamp(ph.y, 0.0f, 1.0f)));\n"
        "      t_max = max(t_max, vt.w);\n"
        "      if (sp.w > 1.0e-7f) y_h2_max = max(y_h2_max, pm.y);\n"
        "      xi_tot += mt.y; e_kin += 0.5f * pm.w * dot(vt.xyz, vt.xyz); e_th += ph.z; q_tot += ph.w;\n"
        "    }\n"
        "    uint w0 = as_type<uint>(pm.x) ^ (as_type<uint>(pm.y) * 0x9e3779b1u) ^ as_type<uint>(pm.z);\n"
        "    uint w1 = as_type<uint>(vt.w) ^ (as_type<uint>(sp.x) * 0x85ebca77u) ^ as_type<uint>(sp.w);\n"
        "    h_lo = (h_lo ^ w0) * 0x01000193u;\n"
        "    h_hi = (h_hi ^ w1) * 0x01000193u;\n"
        "  }\n"
        "  tr_a64[tid] = ulong4(m_tot, m_na, m_h2o, m_naoh);\n"
        "  tr_hs64[tid] = ulong2(m_h2, m_st);\n"
        "  tr_max[tid] = float2(t_max, y_h2_max);\n"
        "  tr_c[tid] = float4(xi_tot, e_kin, e_th, q_tot);\n"
        "  tr_u[tid] = uint4(nans, h_lo, h_hi, act);\n"
        "  threadgroup_barrier(mem_flags::mem_threadgroup);\n"
        "  for (uint s = 32u; s > 0u; s >>= 1u) {\n"
        "    if (tid < s) {\n"
        "      ulong4 a0 = tr_a64[tid], b0 = tr_a64[tid + s];\n"
        "      tr_a64[tid] = ulong4(sw_f64_add(a0.x, b0.x), sw_f64_add(a0.y, b0.y),\n"
        "                           sw_f64_add(a0.z, b0.z), sw_f64_add(a0.w, b0.w));\n"
        "      ulong2 h0 = tr_hs64[tid], h1 = tr_hs64[tid + s];\n"
        "      tr_hs64[tid] = ulong2(sw_f64_add(h0.x, h1.x), sw_f64_add(h0.y, h1.y));\n"
        "      float2 om = tr_max[tid + s];\n"
        "      tr_max[tid] = float2(max(tr_max[tid].x, om.x), max(tr_max[tid].y, om.y));\n"
        "      float4 oc = tr_c[tid + s]; uint4 ou = tr_u[tid + s];\n"
        "      tr_c[tid] += oc;\n"
        "      tr_u[tid] = uint4(tr_u[tid].x + ou.x, (tr_u[tid].y ^ ou.y) * 0x01000193u, (tr_u[tid].z ^ ou.z) * 0x01000193u, tr_u[tid].w + ou.w);\n"
        "    }\n"
        "    threadgroup_barrier(mem_flags::mem_threadgroup);\n"
        "  }\n"
        "  if (tid == 0u) {\n"
        "    ulong4 ra = tr_a64[0u]; ulong2 rhs = tr_hs64[0u];\n"
        "    float2 rm = tr_max[0u]; float4 rc = tr_c[0u]; uint4 ru = tr_u[0u];\n"
        "    telemetry_out[0u] = as_type<uint>(sw_f64_to_f32(ra.x));\n"
        "    telemetry_out[1u] = as_type<uint>(sw_f64_to_f32(ra.y));\n"
        "    telemetry_out[2u] = as_type<uint>(sw_f64_to_f32(ra.z));\n"
        "    telemetry_out[3u] = as_type<uint>(sw_f64_to_f32(ra.w));\n"
        "    telemetry_out[4u] = as_type<uint>(sw_f64_to_f32(rhs.x));\n"
        "    telemetry_out[5u] = as_type<uint>(sw_f64_to_f32(rhs.y));\n"
        "    telemetry_out[6u] = as_type<uint>(rm.x); telemetry_out[7u] = as_type<uint>(rm.y);\n"
        "    telemetry_out[8u] = as_type<uint>(rc.x); telemetry_out[9u] = as_type<uint>(rc.y);\n"
        "    telemetry_out[10u] = as_type<uint>(rc.z); telemetry_out[11u] = as_type<uint>(rc.w);\n"
        "    telemetry_out[12u] = ru.x; telemetry_out[13u] = ru.y;\n"
        "    telemetry_out[14u] = ru.z; telemetry_out[15u] = ru.w;\n"
        "  }\n"
        "}\n"
    );

    return out->oom ? EWGSL_ERR_ALLOC : EWGSL_OK;
}

/* ============================================================================
 * Backend 3: NVIDIA CUDA (`.cu`, `f32` + native hardware `double` `f64`)
 * ========================================================================== */

static EshkolWgslStatus sw_emit_cuda_laws(const EshkolSwKernelSpec* spec, EshkolWgslBuf* out, int use_f64) {
    EshkolWgslStatus st = EWGSL_OK;
    const char* ty = use_f64 ? "double" : "float";
    SwCExprLang lang = use_f64 ? SW_LANG_CUDA_F64 : SW_LANG_CUDA_F32;

    swbuf_fmt(out, "__device__ __forceinline__ %s sw_arrhenius_rate(%s T_k, %s A_rxn, %s Ea_R) { return ", ty, ty, ty, ty);
    st = sw_emit_c_expr(spec->arrhenius_rate_expr, lang, out);
    if (st != EWGSL_OK) return st;

    swbuf_fmt(out, "; }\n__device__ __forceinline__ %s sw_water_tait_pressure(%s J, %s K_w) { return ", ty, ty, ty);
    st = sw_emit_c_expr(spec->water_tait_expr, lang, out);
    if (st != EWGSL_OK) return st;

    swbuf_fmt(out, "; }\n__device__ __forceinline__ %s sw_sodium_iso_pressure(%s J, %s K_na) { return ", ty, ty, ty);
    st = sw_emit_c_expr(spec->sodium_iso_expr, lang, out);
    if (st != EWGSL_OK) return st;

    swbuf_fmt(out, "; }\n__device__ __forceinline__ %s sw_sodium_iso_dp_dj(%s J, %s K_na) { (void)J; (void)K_na; return ", ty, ty, ty);
    st = sw_emit_c_expr(spec->sodium_iso_dp_dj_expr, lang, out);
    if (st != EWGSL_OK) return st;

    swbuf_fmt(out, "; }\n__device__ __forceinline__ %s sw_gas_ideal_pressure(%s rho_g, %s R_spec, %s T_k) { return ", ty, ty, ty, ty);
    st = sw_emit_c_expr(spec->gas_ideal_expr, lang, out);
    if (st != EWGSL_OK) return st;

    swbuf_fmt(out, "; }\n__device__ __forceinline__ %s sw_gas_ideal_dp_drho(%s rho_g, %s R_spec, %s T_k) { (void)rho_g; (void)R_spec; (void)T_k; return ", ty, ty, ty, ty);
    st = sw_emit_c_expr(spec->gas_ideal_dp_drho_expr, lang, out);
    if (st != EWGSL_OK) return st;

    swbuf_fmt(out, "; }\n__device__ __forceinline__ %s sw_thermal_diffusivity(%s k_th, %s rho, %s cp) { return ", ty, ty, ty, ty);
    st = sw_emit_c_expr(spec->thermal_diff_expr, lang, out);
    if (st != EWGSL_OK) return st;

    swbuf_fmt(out, "; }\n__device__ __forceinline__ %s sw_h2_flare_rate(%s T_k, %s T_ign, %s A_flare) { return ", ty, ty, ty, ty);
    st = sw_emit_c_expr(spec->h2_flare_expr, lang, out);
    if (st != EWGSL_OK) return st;

    swbuf_cat(out, "; }\n\n");
    return out->oom ? EWGSL_ERR_ALLOC : EWGSL_OK;
}

EshkolWgslStatus eshkol_emit_sw_cuda(const EshkolSwKernelSpec* spec, EshkolWgslBuf* out) {
    if (!sw_spec_valid(spec) || !out) return EWGSL_ERR_INVALID_ARG;
    const int use_f64 = (spec->precision == ESW_PREC_SF64);
    const int do_sort = spec->enable_cell_sort ? 1 : 0;

    swbuf_fmt(out,
        "// ============================================================================\n"
        "// ULG 2.0 Phase 10A — Multi-Material Reacting Sodium-Water Solver (CUDA %s)\n"
        "// Zero-CAS Active-Grid SoA, Native Hardware %s Accumulation, Bitwise Det.\n"
        "// ============================================================================\n\n"
        "#include <stdint.h>\n"
        "#include <math.h>\n"
        "#ifndef __CUDACC__\n"
        "#include <string.h>\n"
        "#endif\n\n"
        "struct SwParamsCuda {\n"
        "  uint4  u0;\n"
        "  float4 u1, u2, u3, u4, u5, u6;\n"
        "  uint4  u7;\n"
        "};\n\n",
        use_f64 ? "FP64" : "FP32", use_f64 ? "IEEE-754 double" : "float"
    );

    if (use_f64) {
        swbuf_cat(out, "struct SwCornerCuda { double px, py, pz, m; double eth, cp; float h2, st; };\n\n");
    } else {
        swbuf_cat(out, "struct SwCornerCuda { float px, py, pz, m; float eth, cp, h2, st; };\n\n");
    }

    swbuf_cat(out,
        "static __device__ __forceinline__ float sw_clampf(float x, float lo, float hi) { return fminf(fmaxf(x, lo), hi); }\n"
        "static __device__ __forceinline__ int sw_clampi(int x, int lo, int hi) { return (x < lo) ? lo : ((x > hi) ? hi : x); }\n"
        "static __device__ __forceinline__ uint32_t sw_f2u(float x) {\n"
        "#ifdef __CUDACC__\n"
        "  return __float_as_uint(x);\n"
        "#else\n"
        "  uint32_t u = 0u; memcpy(&u, &x, sizeof(u)); return u;\n"
        "#endif\n"
        "}\n"
        "static __device__ __forceinline__ float sw_u2f(uint32_t u) {\n"
        "#ifdef __CUDACC__\n"
        "  return __uint_as_float(u);\n"
        "#else\n"
        "  float x = 0.0f; memcpy(&x, &u, sizeof(x)); return x;\n"
        "#endif\n"
        "}\n"
        "static __device__ __forceinline__ float sw_fadd_rn(float a, float b) {\n"
        "#ifdef __CUDACC__\n"
        "  return __fadd_rn(a, b);\n"
        "#else\n"
        "  return a + b;\n"
        "#endif\n"
        "}\n"
        "static __device__ __forceinline__ float sw_fsub_rn(float a, float b) {\n"
        "#ifdef __CUDACC__\n"
        "  return __fsub_rn(a, b);\n"
        "#else\n"
        "  return a - b;\n"
        "#endif\n"
        "}\n"
    );
    if (use_f64) {
        swbuf_cat(out,
            "static __device__ __forceinline__ double sw_clampd(double x, double lo, double hi) { return fmin(fmax(x, lo), hi); }\n"
        );
    } else {
        swbuf_cat(out,
            "static __device__ __forceinline__ float sw_pow_safe(float x, float y) {\n"
            "  if (x < 0.0f) {\n"
            "    float yr = rintf(y);\n"
            "    if (fabsf(y - yr) < 1.0e-5f) {\n"
            "      float p = powf(fabsf(x), yr);\n"
            "      return ((int(yr) & 1) != 0) ? -p : p;\n"
            "    }\n"
            "    return powf(fmaxf(fabsf(x), 1.0e-30f), y);\n"
            "  }\n"
            "  return powf(fmaxf(x, 0.0f), y);\n"
            "}\n"
        );
    }
    swbuf_cat(out,
        "static __device__ __forceinline__ bool sw_is_nonfinite(float x) { return (sw_f2u(x) & 0x7F800000u) == 0x7F800000u; }\n"
        "static __device__ __forceinline__ float3 sw_v3add(float3 a, float3 b) { return make_float3(a.x + b.x, a.y + b.y, a.z + b.z); }\n"
        "static __device__ __forceinline__ float3 sw_v3mul(float3 a, float s) { return make_float3(a.x * s, a.y * s, a.z * s); }\n"
        "static __device__ __forceinline__ float sw_v3dot(float3 a, float3 b) { return a.x * b.x + a.y * b.y + a.z * b.z; }\n"
        "static __device__ __forceinline__ float3 sw_v3cross(float3 a, float3 b) {\n"
        "  return make_float3(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x);\n"
        "}\n"
        "static __device__ __forceinline__ float3 sw_v3mix(float3 a, float3 b, float t) {\n"
        "  return make_float3(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, a.z + (b.z - a.z) * t);\n"
        "}\n"
        "static __device__ __forceinline__ float3 sw_bspline_w(float f) {\n"
        "  float a = 1.5f - f, b = f - 1.0f, c = f - 0.5f;\n"
        "  return make_float3(0.5f * a * a, 0.75f - b * b, 0.5f * c * c);\n"
        "}\n"
        "#define SW_M_NA   0.02298977f\n"
        "#define SW_M_H2O  0.01801528f\n"
        "#define SW_M_NAOH 0.03999711f\n"
        "#define SW_M_H2   0.00201588f\n"
        "#define SW_M_RXN  0.08201010f\n"
        "#define SW_R_H2   0.024580875f\n"
        "#define SW_RATIO_NA_W (SW_M_NA / SW_M_H2O)\n"
        "#define SW_RATIO_W_NA (SW_M_H2O / SW_M_NA)\n"
        "#define SW_M_NA_D   0.02298977\n"
        "#define SW_M_H2O_D  0.01801528\n"
        "#define SW_M_NAOH_D 0.03999711\n"
        "#define SW_M_H2_D   0.00201588\n"
        "#define SW_M_RXN_D  (2.0 * SW_M_NA_D + 2.0 * SW_M_H2O_D)\n"
        "#define SW_R_H2_D   (SW_M_H2_D / (2.0 * SW_M_NAOH_D + SW_M_H2_D))\n"
        "#define SW_CP_NA   1230.0f\n"
        "#define SW_CP_H2O  4184.0f\n"
        "#define SW_CP_NAOH 1490.0f\n"
        "#define SW_CP_H2   14304.0f\n"
        "#define SW_T_IGN_H2_DEFAULT 820.0f\n"
        "#define SW_H2_LHV  1.2e8f\n"
        "static __device__ __forceinline__ float sw_t_ign_h2(uint32_t u7_y) {\n"
        "  if (u7_y == 0u) return SW_T_IGN_H2_DEFAULT;\n"
        "  float t = sw_u2f(u7_y);\n"
        "  return (t >= 300.0f && t <= 4000.0f) ? t : SW_T_IGN_H2_DEFAULT;\n"
        "}\n\n"
    );

    EshkolWgslStatus st = sw_emit_cuda_laws(spec, out, use_f64);
    if (st != EWGSL_OK) return st;

    swbuf_cat(out,
        "static __device__ __forceinline__ float sw_species_cp(float4 sp) {\n"
        "  return fmaxf(1.0e-6f, sp.x * SW_CP_NA + sp.y * SW_CP_H2O + sp.z * SW_CP_NAOH + sp.w * SW_CP_H2);\n"
        "}\n"
    );
    if (use_f64) {
        swbuf_cat(out,
            "static __device__ __forceinline__ double sw_species_cp_d(double na, double w, double oh, double h2) {\n"
            "  return fmax(1.0e-6, na * 1230.0 + w * 4184.0 + oh * 1490.0 + h2 * 14304.0);\n"
            "}\n"
            "static __device__ __forceinline__ double sw_node_conductance_d(double m, double C_i, double dx, double k_scale) {\n"
            "  double inv_dx = 1.0 / fmax(dx, 1.0e-5);\n"
            "  double rho_i = fmax(m * inv_dx * inv_dx * inv_dx, 10.0);\n"
            "  double cp_i = fmax(C_i / fmax(m, 1.0e-12), 200.0);\n"
            "  double alpha = sw_thermal_diffusivity(8.0 * k_scale, rho_i, cp_i);\n"
            "  return fmax(0.0, alpha * rho_i * cp_i * dx);\n"
            "}\n"
            "static __device__ __forceinline__ void sw_invert_enthalpy_d(\n"
            "    double H_in, double m_na, double m_w, double m_oh, double m_h2,\n"
            "    double t_melt, double l_fus, double t_boil, double l_vap,\n"
            "    double* out_T, double* out_am, double* out_av, double* out_H) {\n"
            "  double cp = sw_species_cp_d(m_na, m_w, m_oh, m_h2), q_fus = m_na * l_fus, q_vap = m_w * l_vap;\n"
            "  double h_min = cp * 200.0, h_melt_lo = cp * t_melt, h_melt_hi = h_melt_lo + q_fus;\n"
            "  double h_boil_lo = h_melt_hi + cp * (t_boil - t_melt), h_boil_hi = h_boil_lo + q_vap;\n"
            "  double h_max = h_boil_hi + cp * (4500.0 - t_boil);\n"
            "  double H = sw_clampd(H_in, h_min, h_max);\n"
            "  double T = 293.15, am = 0.0, av = 0.0;\n"
            "  if (H <= h_melt_lo) T = H / cp;\n"
            "  else if (H <= h_melt_hi) { T = t_melt; am = (q_fus > 1.0e-9) ? sw_clampd((H - h_melt_lo) / q_fus, 0.0, 1.0) : 1.0; }\n"
            "  else if (H <= h_boil_lo) { T = t_melt + (H - h_melt_hi) / cp; am = 1.0; }\n"
            "  else if (H <= h_boil_hi) { T = t_boil; am = 1.0; av = (q_vap > 1.0e-9) ? sw_clampd((H - h_boil_lo) / q_vap, 0.0, 1.0) : 1.0; }\n"
            "  else { T = t_boil + (H - h_boil_hi) / cp; am = 1.0; av = 1.0; }\n"
            "  *out_T = sw_clampd(T, 200.0, 4500.0); *out_am = am; *out_av = av; *out_H = H;\n"
            "}\n"
            "static __device__ __forceinline__ double sw_eval_intra_rxn_d(double M_Na, double M_H2O, double T_rxn, double A_eff, double Ea_R, double dt) {\n"
            "  if (!(M_Na > 1.0e-9) || !(M_H2O > 1.0e-9)) return 0.0;\n"
            "  double k_arr = sw_arrhenius_rate(T_rxn, A_eff, Ea_R);\n"
            "  double geom = (2.0 * fmin(M_Na, M_H2O)) / fmax(M_Na + M_H2O, 1.0e-9);\n"
            "  double xi_na = M_Na / (2.0 * SW_M_NA_D), xi_w = M_H2O / (2.0 * SW_M_H2O_D);\n"
            "  double xi_max = fmin(xi_na, xi_w);\n"
            "  double xi_cand = sw_clampd(xi_max * k_arr * geom * dt, 0.0, 0.5 * xi_max);\n"
            "  double f_na_c = (2.0 * SW_M_NA_D * xi_cand) / M_Na;\n"
            "  double f_w_c = (2.0 * SW_M_H2O_D * xi_cand) / M_H2O;\n"
            "  if (!(f_na_c >= 1.0e-5) || !(f_w_c >= 1.0e-5)) return 0.0;\n"
            "  return xi_cand;\n"
            "}\n"
            "static __device__ __forceinline__ double sw_eval_face_rxn_d(\n"
            "    double M_Na_rem_src, double M_H2O_rem_dst, double T_src, double T_dst,\n"
            "    double M_Na_tot_src, double M_H2O_tot_dst, double A_eff, double Ea_R, double dt) {\n"
            "  if (!(M_Na_rem_src > 1.0e-9) || !(M_H2O_rem_dst > 1.0e-9)) return 0.0;\n"
            "  double T_face = sw_clampd(0.5 * (T_src + T_dst), 200.0, 4500.0);\n"
            "  double xi_na = M_Na_rem_src / (2.0 * SW_M_NA_D), xi_w = M_H2O_rem_dst / (2.0 * SW_M_H2O_D);\n"
            "  double xi_rem = fmin(xi_na, xi_w), xi_cap = (0.5 / 6.0) * xi_rem;\n"
            "  double k_arr = sw_arrhenius_rate(T_face, A_eff, Ea_R);\n"
            "  double geom = (2.0 * fmin(M_Na_rem_src, M_H2O_rem_dst)) / fmax(M_Na_rem_src + M_H2O_rem_dst, 1.0e-9);\n"
            "  double xi_cand = sw_clampd(xi_rem * k_arr * geom * dt, 0.0, xi_cap);\n"
            "  if (!((2.0 * SW_M_NA_D * xi_cand) >= 1.0e-5 * M_Na_tot_src) ||\n"
            "      !((2.0 * SW_M_H2O_D * xi_cand) >= 1.0e-5 * M_H2O_tot_dst)) return 0.0;\n"
            "  return xi_cand;\n"
            "}\n"
        );
    } else {
        swbuf_cat(out,
            "static __device__ __forceinline__ float sw_node_conductance(float m, float C_i, float dx, float k_scale) {\n"
            "  float inv_dx = 1.0f / fmaxf(dx, 1.0e-5f);\n"
            "  float rho_i = fmaxf(m * inv_dx * inv_dx * inv_dx, 10.0f);\n"
            "  float cp_i = fmaxf(C_i / fmaxf(m, 1.0e-12f), 200.0f);\n"
            "  float alpha = sw_thermal_diffusivity(8.0f * k_scale, rho_i, cp_i);\n"
            "  return fmaxf(0.0f, alpha * rho_i * cp_i * dx);\n"
            "}\n"
            "static __device__ __forceinline__ float4 sw_invert_enthalpy(float H_in, float4 sp, float t_melt, float l_fus, float t_boil, float l_vap) {\n"
            "  float cp = sw_species_cp(sp), q_fus = sp.x * l_fus, q_vap = sp.y * l_vap;\n"
            "  float h_min = cp * 200.0f, h_melt_lo = cp * t_melt, h_melt_hi = h_melt_lo + q_fus;\n"
            "  float h_boil_lo = h_melt_hi + cp * (t_boil - t_melt), h_boil_hi = h_boil_lo + q_vap;\n"
            "  float h_max = h_boil_hi + cp * (4500.0f - t_boil);\n"
            "  float H = sw_clampf(H_in, h_min, h_max);\n"
            "  float T = 293.15f, am = 0.0f, av = 0.0f;\n"
            "  if (H <= h_melt_lo) T = H / cp;\n"
            "  else if (H <= h_melt_hi) { T = t_melt; am = (q_fus > 1.0e-9f) ? sw_clampf((H - h_melt_lo) / q_fus, 0.0f, 1.0f) : 1.0f; }\n"
            "  else if (H <= h_boil_lo) { T = t_melt + (H - h_melt_hi) / cp; am = 1.0f; }\n"
            "  else if (H <= h_boil_hi) { T = t_boil; am = 1.0f; av = (q_vap > 1.0e-9f) ? sw_clampf((H - h_boil_lo) / q_vap, 0.0f, 1.0f) : 1.0f; }\n"
            "  else { T = t_boil + (H - h_boil_hi) / cp; am = 1.0f; av = 1.0f; }\n"
            "  return make_float4(sw_clampf(T, 200.0f, 4500.0f), am, av, H);\n"
            "}\n"
            "static __device__ __forceinline__ float sw_eval_intra_rxn(float M_Na, float M_H2O, float T_rxn, float A_eff, float Ea_R, float dt) {\n"
            "  if (!(M_Na > 1.0e-9f) || !(M_H2O > 1.0e-9f)) return 0.0f;\n"
            "  float k_arr = sw_arrhenius_rate(T_rxn, A_eff, Ea_R);\n"
            "  float geom = (2.0f * fminf(M_Na, M_H2O)) / fmaxf(M_Na + M_H2O, 1.0e-9f);\n"
            "  float xi_na = M_Na / (2.0f * SW_M_NA), xi_w = M_H2O / (2.0f * SW_M_H2O);\n"
            "  float xi_max = fminf(xi_na, xi_w);\n"
            "  float xi_cand = sw_clampf(xi_max * k_arr * geom * dt, 0.0f, 0.5f * xi_max);\n"
            "  float f_na_c = (2.0f * SW_M_NA * xi_cand) / M_Na;\n"
            "  float f_w_c = (2.0f * SW_M_H2O * xi_cand) / M_H2O;\n"
            "  if (!(f_na_c >= 1.0e-5f) || !(f_w_c >= 1.0e-5f)) return 0.0f;\n"
            "  return xi_cand;\n"
            "}\n"
            "static __device__ __forceinline__ float sw_eval_face_rxn(\n"
            "    float M_Na_rem_src, float M_H2O_rem_dst, float T_src, float T_dst,\n"
            "    float M_Na_tot_src, float M_H2O_tot_dst, float A_eff, float Ea_R, float dt) {\n"
            "  if (!(M_Na_rem_src > 1.0e-9f) || !(M_H2O_rem_dst > 1.0e-9f)) return 0.0f;\n"
            "  float T_face = sw_clampf(0.5f * (T_src + T_dst), 200.0f, 4500.0f);\n"
            "  float xi_na = M_Na_rem_src / (2.0f * SW_M_NA), xi_w = M_H2O_rem_dst / (2.0f * SW_M_H2O);\n"
            "  float xi_rem = fminf(xi_na, xi_w), xi_cap = 0.08333333f * xi_rem;\n"
            "  float k_arr = sw_arrhenius_rate(T_face, A_eff, Ea_R);\n"
            "  float geom = (2.0f * fminf(M_Na_rem_src, M_H2O_rem_dst)) / fmaxf(M_Na_rem_src + M_H2O_rem_dst, 1.0e-9f);\n"
            "  float xi_cand = sw_clampf(xi_rem * k_arr * geom * dt, 0.0f, xi_cap);\n"
            "  if (!((2.0f * SW_M_NA * xi_cand) >= 1.0e-5f * M_Na_tot_src) ||\n"
            "      !((2.0f * SW_M_H2O * xi_cand) >= 1.0e-5f * M_H2O_tot_dst)) return 0.0f;\n"
            "  return xi_cand;\n"
            "}\n"
        );
    }
    swbuf_cat(out,
        "static __device__ __forceinline__ float4 sw_compute_vis_rgba(float4 sp, float m_tot, float T_p, float am, float av, float q_rxn) {\n"
        "  float inv_m = 1.0f / fmaxf(m_tot, 1.0e-9f);\n"
        "  float f_na = sp.x * inv_m, f_h2o = sp.y * inv_m, f_naoh = sp.z * inv_m, f_h2 = sp.w * inv_m;\n"
        "  float3 col_na = sw_v3mix(make_float3(0.84f, 0.86f, 0.90f), make_float3(0.94f, 0.88f, 0.78f), am);\n"
        "  float3 col_h2o = sw_v3mix(make_float3(0.08f, 0.42f, 0.78f), make_float3(0.80f, 0.94f, 1.00f), av);\n"
        "  float3 col_naoh = make_float3(0.92f, 0.94f, 0.96f), col_h2 = make_float3(0.65f, 0.96f, 1.00f);\n"
        "  float3 col = sw_v3add(sw_v3add(sw_v3mul(col_na, f_na), sw_v3mul(col_h2o, f_h2o)),\n"
        "                        sw_v3add(sw_v3mul(col_naoh, f_naoh), sw_v3mul(col_h2, f_h2)));\n"
        "  col = sw_v3mix(col, col_h2, sw_clampf(f_h2 * 30.0f, 0.0f, 0.85f));\n"
        "  float g_th = sw_clampf((T_p - 460.0f) / 720.0f, 0.0f, 1.0f);\n"
        "  float g_rxn = sw_clampf(q_rxn / fmaxf(m_tot * 1.5e5f, 1.0f), 0.0f, 1.0f);\n"
        "  float em = sw_clampf(fmaxf(g_th, g_rxn), 0.0f, 1.0f);\n"
        "  float3 bb_lo = make_float3(1.0f, 0.36f, 0.06f), bb_mid = make_float3(1.0f, 0.78f, 0.24f), bb_hi = make_float3(1.0f, 0.97f, 0.88f);\n"
        "  float3 bb = (em < 0.5f) ? sw_v3mix(bb_lo, bb_mid, em * 2.0f) : sw_v3mix(bb_mid, bb_hi, (em - 0.5f) * 2.0f);\n"
        "  col = sw_v3mix(col, bb, em);\n"
        "  return make_float4(col.x, col.y, col.z, em);\n"
        "}\n\n"
    );

    /* Kernels 0..5: clear, count, scan_blocks, scan_tops, scatter, overflow_sort */
    swbuf_cat(out,
        "extern \"C\" __global__ void sw_cell_clear_cuda(\n"
        "    SwParamsCuda sw, uint32_t* __restrict__ cell_counts, uint32_t* __restrict__ active_meta,\n"
        "    uint32_t* __restrict__ cell_active_id, uint32_t* __restrict__ sorted_pidx) {\n"
        "  uint32_t i = blockIdx.x * blockDim.x + threadIdx.x;\n"
        "  uint32_t gn = (sw.u0.z > 32u) ? 32u : sw.u0.z, n_grid = gn * gn * gn, cap = sw.u0.x;\n"
        "  if (i == 0u) { active_meta[0u] = 0u; active_meta[1u] = 1u; active_meta[2u] = 1u; active_meta[3u] = 0u; }\n"
        "  if (i < n_grid) { cell_counts[i] = 0u; cell_active_id[i] = 0xffffffffu; }\n"
        "  if (i < cap) sorted_pidx[i] = 0xffffffffu;\n"
        "}\n\n"
        "extern \"C\" __global__ void sw_cell_count_cuda(\n"
        "    SwParamsCuda sw, const float4* __restrict__ p_soa,\n"
        "    uint32_t* __restrict__ cell_counts, uint32_t* __restrict__ active_meta) {\n"
        "  uint32_t pi = blockIdx.x * blockDim.x + threadIdx.x;\n"
        "  uint32_t gn = (sw.u0.z > 32u) ? 32u : sw.u0.z;\n"
        "  if (pi >= sw.u0.x || gn < 4u) return;\n"
        "  float4 pm = p_soa[pi]; if (pm.w <= 0.0f) return;\n"
        "  float inv_dx = sw.u1.z;\n"
        "  float gx = sw_clampf(pm.x * inv_dx, 1.1f, float(gn) - 2.1f);\n"
        "  float gy = sw_clampf(pm.y * inv_dx, 1.1f, float(gn) - 2.1f);\n"
        "  float gz = sw_clampf(pm.z * inv_dx, 1.1f, float(gn) - 2.1f);\n"
        "  uint32_t bx = uint32_t(sw_clampi(int(floorf(gx - 0.5f)), 0, int(gn) - 3));\n"
        "  uint32_t by = uint32_t(sw_clampi(int(floorf(gy - 0.5f)), 0, int(gn) - 3));\n"
        "  uint32_t bz = uint32_t(sw_clampi(int(floorf(gz - 0.5f)), 0, int(gn) - 3));\n"
        "  uint32_t cid = (bz * gn + by) * gn + bx;\n"
        "  uint32_t prev = atomicAdd(&cell_counts[cid], 1u);\n"
        "  if (prev == 256u) atomicOr(&active_meta[3u], 1u);\n"
        "}\n\n"
        "extern \"C\" __global__ void sw_scan_blocks_cuda(\n"
        "    SwParamsCuda sw, const uint32_t* __restrict__ cell_counts, uint32_t* __restrict__ cell_offsets,\n"
        "    uint32_t* __restrict__ cell_active_id, uint32_t* __restrict__ block_sums) {\n"
        "  __shared__ uint32_t scan_p[256], scan_a[256], grp_p[32], grp_a[32];\n"
        "  uint32_t tid = threadIdx.x, gn = (sw.u0.z > 32u) ? 32u : sw.u0.z, n = gn * gn * gn;\n"
        "  uint32_t nb_raw = (n + 511u) / 512u, nb = (nb_raw > 64u) ? 64u : nb_raw, base = blockIdx.x * 512u;\n"
        "  if (blockIdx.x >= nb) return;\n"
        "  uint32_t i0 = base + tid * 2u, i1 = i0 + 1u;\n"
        "  uint32_t c0 = (i0 < n) ? cell_counts[i0] : 0u, c1 = (i1 < n) ? cell_counts[i1] : 0u;\n"
        "  uint32_t a0 = (c0 > 0u) ? 1u : 0u, a1 = (c1 > 0u) ? 1u : 0u;\n"
        "  scan_p[tid] = c0 + c1; scan_a[tid] = a0 + a1;\n"
        "  __syncthreads();\n"
        "  if (tid < 32u) {\n"
        "    uint32_t rp = 0u, ra = 0u, gb = tid * 8u;\n"
        "    for (uint32_t k = 0u; k < 8u; ++k) {\n"
        "      uint32_t vp = scan_p[gb + k]; scan_p[gb + k] = rp; rp += vp;\n"
        "      uint32_t va = scan_a[gb + k]; scan_a[gb + k] = ra; ra += va;\n"
        "    }\n"
        "    grp_p[tid] = rp; grp_a[tid] = ra;\n"
        "  }\n"
        "  __syncthreads();\n"
        "  if (tid == 0u) {\n"
        "    uint32_t tp = 0u, ta = 0u;\n"
        "    for (uint32_t g = 0u; g < 32u; ++g) {\n"
        "      uint32_t vp = grp_p[g]; grp_p[g] = tp; tp += vp;\n"
        "      uint32_t va = grp_a[g]; grp_a[g] = ta; ta += va;\n"
        "    }\n"
        "    block_sums[blockIdx.x] = tp; block_sums[nb + blockIdx.x] = ta;\n"
        "  }\n"
        "  __syncthreads();\n"
        "  uint32_t op = grp_p[tid >> 3u] + scan_p[tid], oa = grp_a[tid >> 3u] + scan_a[tid];\n"
        "  if (i0 < n) { cell_offsets[i0] = op; cell_active_id[i0] = (a0 > 0u) ? oa : 0xffffffffu; }\n"
        "  if (i1 < n) { cell_offsets[i1] = op + c0; cell_active_id[i1] = (a1 > 0u) ? (oa + a0) : 0xffffffffu; }\n"
        "}\n\n"
        "extern \"C\" __global__ void sw_scan_tops_cuda(\n"
        "    SwParamsCuda sw, const uint32_t* __restrict__ cell_counts, const uint32_t* __restrict__ block_sums,\n"
        "    uint32_t* __restrict__ cell_offsets, uint32_t* __restrict__ cell_cursors,\n"
        "    uint32_t* __restrict__ cell_active_id, uint32_t* __restrict__ active_cids, uint32_t* __restrict__ active_meta) {\n"
        "  __shared__ uint32_t top_p[64], top_a[64], top_total_active;\n"
        "  uint32_t tid = threadIdx.x, gn = (sw.u0.z > 32u) ? 32u : sw.u0.z, n = gn * gn * gn;\n"
        "  uint32_t nb_raw = (n + 511u) / 512u, nb = (nb_raw > 64u) ? 64u : nb_raw;\n"
        "  if (tid < nb && tid < 64u) top_p[tid] = block_sums[tid];\n"
        "  if (tid >= 64u && (tid - 64u) < nb) top_a[tid - 64u] = block_sums[nb + (tid - 64u)];\n"
        "  __syncthreads();\n"
        "  if (tid == 0u) { uint32_t sp = 0u; for (uint32_t b = 0u; b < nb; ++b) { uint32_t v = top_p[b]; top_p[b] = sp; sp += v; } }\n"
        "  if (tid == 1u) { uint32_t sa = 0u; for (uint32_t b = 0u; b < nb; ++b) { uint32_t v = top_a[b]; top_a[b] = sa; sa += v; } top_total_active = sa; }\n"
        "  __syncthreads();\n"
        "  if (blockIdx.x == 0u && tid == 0u) { active_meta[0u] = top_total_active; active_meta[1u] = 1u; active_meta[2u] = 1u; }\n"
        "  if (blockIdx.x >= nb) return;\n"
        "  uint32_t p_add = top_p[blockIdx.x], a_add = top_a[blockIdx.x], base = blockIdx.x * 512u;\n"
        "  for (uint32_t k = 0u; k < 4u; ++k) {\n"
        "    uint32_t idx = base + tid + k * 128u;\n"
        "    if (idx < n) {\n"
        "      uint32_t off = cell_offsets[idx] + p_add;\n"
        "      cell_offsets[idx] = off; cell_cursors[idx] = off;\n"
        "      if (cell_counts[idx] > 0u) {\n"
        "        uint32_t aid = cell_active_id[idx] + a_add;\n"
        "        cell_active_id[idx] = aid;\n"
        "        if (aid < n) active_cids[aid] = idx;\n"
        "      }\n"
        "    }\n"
        "  }\n"
        "}\n\n"
        "extern \"C\" __global__ void sw_scatter_sort_cuda(\n"
        "    SwParamsCuda sw, const float4* __restrict__ p_soa,\n"
        "    uint32_t* __restrict__ cell_cursors, uint32_t* __restrict__ sorted_pidx) {\n"
        "  uint32_t pi = blockIdx.x * blockDim.x + threadIdx.x, cap = sw.u0.x;\n"
        "  uint32_t gn = (sw.u0.z > 32u) ? 32u : sw.u0.z;\n"
        "  if (pi >= cap || gn < 4u) return;\n"
        "  float4 pm = p_soa[pi]; if (pm.w <= 0.0f) return;\n"
        "  float inv_dx = sw.u1.z;\n"
        "  float gx = sw_clampf(pm.x * inv_dx, 1.1f, float(gn) - 2.1f);\n"
        "  float gy = sw_clampf(pm.y * inv_dx, 1.1f, float(gn) - 2.1f);\n"
        "  float gz = sw_clampf(pm.z * inv_dx, 1.1f, float(gn) - 2.1f);\n"
        "  uint32_t bx = uint32_t(sw_clampi(int(floorf(gx - 0.5f)), 0, int(gn) - 3));\n"
        "  uint32_t by = uint32_t(sw_clampi(int(floorf(gy - 0.5f)), 0, int(gn) - 3));\n"
        "  uint32_t bz = uint32_t(sw_clampi(int(floorf(gz - 0.5f)), 0, int(gn) - 3));\n"
        "  uint32_t cid = (bz * gn + by) * gn + bx;\n"
        "  uint32_t slot = atomicAdd(&cell_cursors[cid], 1u);\n"
        "  if (slot < cap) sorted_pidx[slot] = pi;\n"
        "}\n\n"
        "extern \"C\" __global__ void sw_overflow_sort_cuda(\n"
        "    SwParamsCuda sw, const uint32_t* __restrict__ active_meta, const uint32_t* __restrict__ active_cids,\n"
        "    const uint32_t* __restrict__ cell_offsets, const uint32_t* __restrict__ cell_counts, uint32_t* __restrict__ sorted_pidx) {\n"
        "  if (active_meta[3u] == 0u) return;\n"
        "  uint32_t n_act = active_meta[0u], cap = sw.u0.x, tid = threadIdx.x;\n"
    );
    if (do_sort) {
        swbuf_cat(out,
            "  __shared__ uint32_t sh_ovf_sort[256];\n"
            "  for (uint32_t aid = blockIdx.x; aid < n_act; aid += gridDim.x) {\n"
            "    uint32_t cid = active_cids[aid], start = cell_offsets[cid], cnt = cell_counts[cid];\n"
            "    if (cnt <= 256u || start > cap || cnt > cap - start) continue;\n"
            "    for (uint32_t tb = 0u; tb < cnt; tb += 256u) {\n"
            "      uint32_t tlen = (cnt - tb < 256u) ? (cnt - tb) : 256u;\n"
            "      for (uint32_t l = tid; l < 256u; l += 64u) {\n"
            "        sh_ovf_sort[l] = (l < tlen) ? sorted_pidx[start + tb + l] : 0xffffffffu;\n"
            "      }\n"
            "      __syncthreads();\n"
            "      for (uint32_t k = 2u; k <= 256u; k <<= 1u) {\n"
            "        for (uint32_t j = k >> 1u; j > 0u; j >>= 1u) {\n"
            "          uint32_t lo_m = j - 1u;\n"
            "          for (uint32_t p = tid; p < 128u; p += 64u) {\n"
            "            uint32_t i0 = ((p & ~lo_m) << 1u) | (p & lo_m), i1 = i0 | j;\n"
            "            uint32_t v0 = sh_ovf_sort[i0], v1 = sh_ovf_sort[i1]; bool asc = ((i0 & k) == 0u);\n"
            "            if ((asc && v0 > v1) || (!asc && v0 < v1)) { sh_ovf_sort[i0] = v1; sh_ovf_sort[i1] = v0; }\n"
            "          }\n"
            "          __syncthreads();\n"
            "        }\n"
            "      }\n"
            "      for (uint32_t l = tid; l < tlen; l += 64u) sorted_pidx[start + tb + l] = sh_ovf_sort[l];\n"
            "      __syncthreads();\n"
            "    }\n"
            "    uint32_t n_pad = 256u; while (n_pad < cnt) n_pad <<= 1u;\n"
            "    for (uint32_t p = 256u; p < n_pad; p <<= 1u) {\n"
            "      for (uint32_t k = p; k >= 1u; k >>= 1u) {\n"
            "        uint32_t j_lo = (k == p) ? 0u : k, j_hi = cnt - k, k2 = k << 1u;\n"
            "        for (uint32_t j = j_lo + tid * k2; j < j_hi; j += 64u * k2) {\n"
            "          for (uint32_t ii = 0u; ii < k; ++ii) {\n"
            "            uint32_t idx = j + ii; if (idx + k >= cnt) break;\n"
            "            if ((idx / (p << 1u)) == ((idx + k) / (p << 1u))) {\n"
            "              uint32_t a = sorted_pidx[start + idx], b = sorted_pidx[start + idx + k];\n"
            "              if (a > b) { sorted_pidx[start + idx] = b; sorted_pidx[start + idx + k] = a; }\n"
            "            }\n"
            "          }\n"
            "        }\n"
            "        __syncthreads();\n"
            "      }\n"
            "    }\n"
            "  }\n"
        );
    } else {
        swbuf_cat(out, "  (void)n_act; (void)cap; (void)tid; (void)active_cids; (void)cell_offsets; (void)cell_counts; (void)sorted_pidx;\n");
    }
    swbuf_cat(out, "}\n\n");

    /* Kernel 6: sw_cell_reduce_p2g_react_cuda */
    swbuf_cat(out,
        "extern \"C\" __global__ void sw_cell_reduce_p2g_react_cuda(\n"
        "    SwParamsCuda sw, const uint32_t* __restrict__ active_cids, const uint32_t* __restrict__ cell_offsets,\n"
        "    const uint32_t* __restrict__ cell_counts, const uint32_t* __restrict__ sorted_pidx,\n"
        "    const float4* __restrict__ p_soa, SwCornerCuda* __restrict__ cell_corners, float4* __restrict__ cell_chem) {\n"
        "  __shared__ uint32_t sh_cid, sh_start, sh_cnt, sh_pidx[256];\n"
        "  __shared__ float4 sh_rxn, sh_fpos_m[32], sh_mv_eth[32], sh_a0_cp[32], sh_a1_h2[32], sh_a2_st[32];\n"
    );
    if (use_f64) {
        swbuf_cat(out, "  __shared__ double sh_red0[32][4], sh_red1[32][2];\n  __shared__ float sh_tmax[32];\n");
    } else {
        swbuf_cat(out, "  __shared__ float4 sh_red0_s[32], sh_red0_c[32], sh_red1_s[32], sh_red1_c[32];\n");
    }
    swbuf_cat(out,
        "  uint32_t aid = blockIdx.x, tid = threadIdx.x;\n"
        "  if (tid == 0u) { uint32_t c0 = active_cids[aid]; sh_cid = c0; sh_start = cell_offsets[c0]; sh_cnt = cell_counts[c0]; }\n"
        "  __syncthreads();\n"
        "  uint32_t cid = sh_cid, start = sh_start, cnt = sh_cnt;\n"
        "  uint32_t cap = sw.u0.x, gn = (sw.u0.z > 32u) ? 32u : sw.u0.z, flags = sw.u0.w;\n"
        "  if (cnt == 0u || gn < 4u) return;\n"
        "  uint32_t n_grid = gn * gn * gn, rxn_cap = (sw.u7.z > 0u) ? sw.u7.z : n_grid;\n"
        "  bool use_sram = (cnt <= 256u) && (start <= cap) && (cnt <= cap - start);\n"
        "  if (use_sram) {\n"
        "    uint32_t n_pad = 1u; while (n_pad < cnt) n_pad <<= 1u;\n"
        "    for (uint32_t idx = tid; idx < n_pad; idx += 32u) sh_pidx[idx] = (idx < cnt) ? sorted_pidx[start + idx] : 0xffffffffu;\n"
        "    __syncthreads();\n"
    );
    if (do_sort) {
        swbuf_cat(out,
            "    if (cnt > 1u) {\n"
            "      for (uint32_t k = 2u; k <= n_pad; k <<= 1u) {\n"
            "        for (uint32_t j = k >> 1u; j > 0u; j >>= 1u) {\n"
            "          uint32_t lo_mask = j - 1u;\n"
            "          for (uint32_t p = tid; p < (n_pad >> 1u); p += 32u) {\n"
            "            uint32_t idx = ((p & ~lo_mask) << 1u) | (p & lo_mask), ixj = idx | j;\n"
            "            uint32_t vi = sh_pidx[idx], vj = sh_pidx[ixj]; bool asc = ((idx & k) == 0u);\n"
            "            if ((asc && vi > vj) || (!asc && vi < vj)) { sh_pidx[idx] = vj; sh_pidx[ixj] = vi; }\n"
            "          }\n"
            "          __syncthreads();\n"
            "        }\n"
            "      }\n"
            "    }\n"
        );
    }
    swbuf_cat(out, "  }\n");
    if (use_f64) {
        swbuf_cat(out,
            "  double s_na = 0.0, s_w = 0.0, s_oh = 0.0, s_h2 = 0.0, c_sum = 0.0, eth_sum = 0.0; float tmax_c = 0.0f;\n"
            "  for (uint32_t base = 0u; base < cnt; base += 32u) {\n"
            "    if (base + tid < cnt) {\n"
            "      uint32_t pi = use_sram ? sh_pidx[base + tid] : ((start + base + tid < cap) ? sorted_pidx[start + base + tid] : cap);\n"
            "      if (pi < cap) {\n"
            "        float4 sp = p_soa[2u * cap + pi]; float T_p = p_soa[cap + pi].w;\n"
            "        double na = double(sp.x), w = double(sp.y), oh = double(sp.z), h2 = double(sp.w);\n"
            "        double cp_p = sw_species_cp_d(na, w, oh, h2);\n"
            "        s_na += na; s_w += w; s_oh += oh; s_h2 += h2;\n"
            "        c_sum += cp_p; eth_sum += cp_p * double(T_p); tmax_c = fmaxf(tmax_c, T_p);\n"
            "      }\n"
            "    }\n"
            "  }\n"
            "  sh_red0[tid][0] = s_na; sh_red0[tid][1] = s_w; sh_red0[tid][2] = s_oh; sh_red0[tid][3] = s_h2;\n"
            "  sh_red1[tid][0] = c_sum; sh_red1[tid][1] = eth_sum; sh_tmax[tid] = tmax_c;\n"
            "  __syncthreads();\n"
            "  for (uint32_t s = 16u; s > 0u; s >>= 1u) {\n"
            "    if (tid < s) {\n"
            "      sh_red0[tid][0] += sh_red0[tid + s][0]; sh_red0[tid][1] += sh_red0[tid + s][1];\n"
            "      sh_red0[tid][2] += sh_red0[tid + s][2]; sh_red0[tid][3] += sh_red0[tid + s][3];\n"
            "      sh_red1[tid][0] += sh_red1[tid + s][0]; sh_red1[tid][1] += sh_red1[tid + s][1];\n"
            "      sh_tmax[tid] = fmaxf(sh_tmax[tid], sh_tmax[tid + s]);\n"
            "    }\n"
            "    __syncthreads();\n"
            "  }\n"
            "  float dt = sw.u1.x;\n"
            "  if (tid == 0u) {\n"
            "    double M_Na = sh_red0[0][0], M_H2O = sh_red0[0][1], M_NaOH = sh_red0[0][2], M_H2 = sh_red0[0][3];\n"
            "    double M_tot = M_Na + M_H2O + M_NaOH + M_H2, C_cell = sh_red1[0][0], E_cell = sh_red1[0][1];\n"
            "    double T_cell = (C_cell > 1.0e-6) ? sw_clampd(E_cell / C_cell, 200.0, 4500.0) : double(sw.u6.x);\n"
            "    double T_rxn = sw_clampd(0.5 * (T_cell + fmax(T_cell, double(sh_tmax[0]))), 200.0, 4500.0);\n"
            "    float f_Na = 0.0f, f_H2O = 0.0f, q_flare_kg = 0.0f, xi = 0.0f;\n"
            "    if ((flags & 4u) != 0u && M_Na > 1.0e-9 && M_H2O > 1.0e-9) {\n"
            "      double k_arr = sw_arrhenius_rate(T_rxn, double(sw.u6.z) * double(sw.u2.w), double(sw.u3.x));\n"
            "      double geom = (2.0 * fmin(M_Na, M_H2O)) / fmax(M_Na + M_H2O, 1.0e-9);\n"
            "      double xi_na = M_Na / (2.0 * SW_M_NA_D), xi_w = M_H2O / (2.0 * SW_M_H2O_D);\n"
            "      double xi_max = fmin(xi_na, xi_w);\n"
            "      double xi_cand = sw_clampd(xi_max * k_arr * geom * double(dt), 0.0, 0.5 * xi_max);\n"
            "      double f_na_c = fmin(0.5, (2.0 * SW_M_NA_D * xi_cand) / M_Na);\n"
            "      double f_w_c = fmin(0.5, (2.0 * SW_M_H2O_D * xi_cand) / M_H2O);\n"
            "      if (f_na_c >= 1.0e-5 && f_w_c >= 1.0e-5) {\n"
            "        if (xi_na <= xi_w) {\n"
            "          f_Na = float(f_na_c);\n"
            "          double xi_q = (double(f_Na) * M_Na) / (2.0 * SW_M_NA_D);\n"
            "          f_H2O = float(fmin(0.5, (2.0 * SW_M_H2O_D * xi_q) / M_H2O));\n"
            "          xi = float(xi_q);\n"
            "        } else {\n"
            "          f_H2O = float(f_w_c);\n"
            "          double xi_q = (double(f_H2O) * M_H2O) / (2.0 * SW_M_H2O_D);\n"
            "          f_Na = float(fmin(0.5, (2.0 * SW_M_NA_D * xi_q) / M_Na));\n"
            "          xi = float(xi_q);\n"
            "        }\n"
            "      }\n"
            "    }\n"
            "    double t_ign = double(sw_t_ign_h2(sw.u7.y));\n"
            "    if ((flags & 1u) != 0u && T_rxn > t_ign && M_H2 > 1.0e-9 && (M_Na + M_H2O) < 0.35 * M_tot) {\n"
            "      q_flare_kg = float(sw_h2_flare_rate(T_rxn, t_ign, 1.0) * 2.5e6 * double(dt));\n"
            "    }\n"
            "    float4 rxn_v = make_float4(f_Na, f_H2O, q_flare_kg, xi);\n"
            "    sh_rxn = rxn_v; if (aid < rxn_cap) cell_chem[aid] = make_float4(float(M_Na), float(M_H2O), float(T_rxn), q_flare_kg);\n"
            "  }\n"
        );
    } else {
        swbuf_cat(out,
            "  float4 sp_s = make_float4(0.0f, 0.0f, 0.0f, 0.0f), sp_c = sp_s;\n"
            "  float c_s = 0.0f, c_c = 0.0f, eth_s = 0.0f, eth_c = 0.0f, tmax_c = 0.0f;\n"
            "  for (uint32_t base = 0u; base < cnt; base += 32u) {\n"
            "    if (base + tid < cnt) {\n"
            "      uint32_t pi = use_sram ? sh_pidx[base + tid] : ((start + base + tid < cap) ? sorted_pidx[start + base + tid] : cap);\n"
            "      if (pi < cap) {\n"
            "        float4 sp = p_soa[2u * cap + pi]; float T_p = p_soa[cap + pi].w;\n"
            "        float cp_p = sw_species_cp(sp), e_p = cp_p * T_p;\n"
            "        float tx = sw_fadd_rn(sp_s.x, sp.x); sp_c.x = sw_fadd_rn(sp_c.x, (fabsf(sp_s.x) >= fabsf(sp.x)) ? sw_fadd_rn(sw_fsub_rn(sp_s.x, tx), sp.x) : sw_fadd_rn(sw_fsub_rn(sp.x, tx), sp_s.x)); sp_s.x = tx;\n"
            "        float ty = sw_fadd_rn(sp_s.y, sp.y); sp_c.y = sw_fadd_rn(sp_c.y, (fabsf(sp_s.y) >= fabsf(sp.y)) ? sw_fadd_rn(sw_fsub_rn(sp_s.y, ty), sp.y) : sw_fadd_rn(sw_fsub_rn(sp.y, ty), sp_s.y)); sp_s.y = ty;\n"
            "        float tz = sw_fadd_rn(sp_s.z, sp.z); sp_c.z = sw_fadd_rn(sp_c.z, (fabsf(sp_s.z) >= fabsf(sp.z)) ? sw_fadd_rn(sw_fsub_rn(sp_s.z, tz), sp.z) : sw_fadd_rn(sw_fsub_rn(sp.z, tz), sp_s.z)); sp_s.z = tz;\n"
            "        float tw = sw_fadd_rn(sp_s.w, sp.w); sp_c.w = sw_fadd_rn(sp_c.w, (fabsf(sp_s.w) >= fabsf(sp.w)) ? sw_fadd_rn(sw_fsub_rn(sp_s.w, tw), sp.w) : sw_fadd_rn(sw_fsub_rn(sp.w, tw), sp_s.w)); sp_s.w = tw;\n"
            "        float tc = sw_fadd_rn(c_s, cp_p); c_c = sw_fadd_rn(c_c, (fabsf(c_s) >= fabsf(cp_p)) ? sw_fadd_rn(sw_fsub_rn(c_s, tc), cp_p) : sw_fadd_rn(sw_fsub_rn(cp_p, tc), c_s)); c_s = tc;\n"
            "        float te = sw_fadd_rn(eth_s, e_p); eth_c = sw_fadd_rn(eth_c, (fabsf(eth_s) >= fabsf(e_p)) ? sw_fadd_rn(sw_fsub_rn(eth_s, te), e_p) : sw_fadd_rn(sw_fsub_rn(e_p, te), eth_s)); eth_s = te;\n"
            "        tmax_c = fmaxf(tmax_c, T_p);\n"
            "      }\n"
            "    }\n"
            "  }\n"
            "  sh_red0_s[tid] = sp_s; sh_red0_c[tid] = sp_c;\n"
            "  sh_red1_s[tid] = make_float4(c_s, eth_s, tmax_c, 0.0f); sh_red1_c[tid] = make_float4(c_c, eth_c, 0.0f, 0.0f);\n"
            "  __syncthreads();\n"
            "  for (uint32_t s = 16u; s > 0u; s >>= 1u) {\n"
            "    if (tid < s) {\n"
            "      float4 as = sh_red0_s[tid], bs = sh_red0_s[tid + s], ac = sh_red0_c[tid], bc = sh_red0_c[tid + s];\n"
            "      float tx = sw_fadd_rn(as.x, bs.x); float dx0 = (fabsf(as.x) >= fabsf(bs.x)) ? sw_fadd_rn(sw_fsub_rn(as.x, tx), bs.x) : sw_fadd_rn(sw_fsub_rn(bs.x, tx), as.x);\n"
            "      float ty = sw_fadd_rn(as.y, bs.y); float dy0 = (fabsf(as.y) >= fabsf(bs.y)) ? sw_fadd_rn(sw_fsub_rn(as.y, ty), bs.y) : sw_fadd_rn(sw_fsub_rn(bs.y, ty), as.y);\n"
            "      float tz = sw_fadd_rn(as.z, bs.z); float dz0 = (fabsf(as.z) >= fabsf(bs.z)) ? sw_fadd_rn(sw_fsub_rn(as.z, tz), bs.z) : sw_fadd_rn(sw_fsub_rn(bs.z, tz), as.z);\n"
            "      float tw = sw_fadd_rn(as.w, bs.w); float dw0 = (fabsf(as.w) >= fabsf(bs.w)) ? sw_fadd_rn(sw_fsub_rn(as.w, tw), bs.w) : sw_fadd_rn(sw_fsub_rn(bs.w, tw), as.w);\n"
            "      sh_red0_s[tid] = make_float4(tx, ty, tz, tw);\n"
            "      sh_red0_c[tid] = make_float4(ac.x + bc.x + dx0, ac.y + bc.y + dy0, ac.z + bc.z + dz0, ac.w + bc.w + dw0);\n"
            "      float4 r1a = sh_red1_s[tid], r1b = sh_red1_s[tid + s], rc_a = sh_red1_c[tid], rc_b = sh_red1_c[tid + s];\n"
            "      float tc = sw_fadd_rn(r1a.x, r1b.x); float dc = (fabsf(r1a.x) >= fabsf(r1b.x)) ? sw_fadd_rn(sw_fsub_rn(r1a.x, tc), r1b.x) : sw_fadd_rn(sw_fsub_rn(r1b.x, tc), r1a.x);\n"
            "      float te = sw_fadd_rn(r1a.y, r1b.y); float de = (fabsf(r1a.y) >= fabsf(r1b.y)) ? sw_fadd_rn(sw_fsub_rn(r1a.y, te), r1b.y) : sw_fadd_rn(sw_fsub_rn(r1b.y, te), r1a.y);\n"
            "      sh_red1_s[tid] = make_float4(tc, te, fmaxf(r1a.z, r1b.z), 0.0f);\n"
            "      sh_red1_c[tid] = make_float4(rc_a.x + rc_b.x + dc, rc_a.y + rc_b.y + de, 0.0f, 0.0f);\n"
            "    }\n"
            "    __syncthreads();\n"
            "  }\n"
            "  float dt = sw.u1.x;\n"
            "  if (tid == 0u) {\n"
            "    float M_Na = sh_red0_s[0u].x + sh_red0_c[0u].x, M_H2O = sh_red0_s[0u].y + sh_red0_c[0u].y;\n"
            "    float M_NaOH = sh_red0_s[0u].z + sh_red0_c[0u].z, M_H2 = sh_red0_s[0u].w + sh_red0_c[0u].w;\n"
            "    float M_tot = M_Na + M_H2O + M_NaOH + M_H2;\n"
            "    float C_cell = sh_red1_s[0u].x + sh_red1_c[0u].x, E_cell = sh_red1_s[0u].y + sh_red1_c[0u].y;\n"
            "    float T_cell = (C_cell > 1.0e-6f) ? sw_clampf(E_cell / C_cell, 200.0f, 4500.0f) : sw.u6.x;\n"
            "    float T_rxn = sw_clampf(0.5f * (T_cell + fmaxf(T_cell, sh_red1_s[0u].z)), 200.0f, 4500.0f);\n"
            "    float f_Na = 0.0f, f_H2O = 0.0f, q_flare_kg = 0.0f, xi = 0.0f;\n"
            "    if ((flags & 4u) != 0u && M_Na > 1.0e-9f && M_H2O > 1.0e-9f) {\n"
            "      float k_arr = sw_arrhenius_rate(T_rxn, sw.u6.z * sw.u2.w, sw.u3.x);\n"
            "      float geom = (2.0f * fminf(M_Na, M_H2O)) / fmaxf(M_Na + M_H2O, 1.0e-9f);\n"
            "      float xi_na = M_Na / (2.0f * SW_M_NA), xi_w = M_H2O / (2.0f * SW_M_H2O);\n"
            "      float xi_max = fminf(xi_na, xi_w);\n"
            "      float xi_cand = sw_clampf(xi_max * k_arr * geom * dt, 0.0f, 0.5f * xi_max);\n"
            "      float f_na_raw = fminf(0.5f, (2.0f * SW_M_NA * xi_cand) / M_Na);\n"
            "      float f_w_raw = fminf(0.5f, (2.0f * SW_M_H2O * xi_cand) / M_H2O);\n"
            "      if (f_na_raw >= 1.0e-5f && f_w_raw >= 1.0e-5f) {\n"
            "        if (xi_na <= xi_w) {\n"
            "          f_Na = f_na_raw;\n"
            "          f_H2O = fminf(0.5f, (f_Na * (M_Na / M_H2O)) * SW_RATIO_W_NA);\n"
            "          xi = (f_Na * M_Na) / (2.0f * SW_M_NA);\n"
            "        } else {\n"
            "          f_H2O = f_w_raw;\n"
            "          f_Na = fminf(0.5f, (f_H2O * (M_H2O / M_Na)) * SW_RATIO_NA_W);\n"
            "          xi = (f_H2O * M_H2O) / (2.0f * SW_M_H2O);\n"
            "        }\n"
            "      }\n"
            "    }\n"
            "    float t_ign = sw_t_ign_h2(sw.u7.y);\n"
            "    if ((flags & 1u) != 0u && T_rxn > t_ign && M_H2 > 1.0e-9f && (M_Na + M_H2O) < 0.35f * M_tot) {\n"
            "      q_flare_kg = sw_h2_flare_rate(T_rxn, t_ign, 1.0f) * 2.5e6f * dt;\n"
            "    }\n"
            "    float4 rxn_v = make_float4(f_Na, f_H2O, q_flare_kg, xi);\n"
            "    sh_rxn = rxn_v; if (aid < rxn_cap) cell_chem[aid] = make_float4(M_Na, M_H2O, T_rxn, q_flare_kg);\n"
            "  }\n"
        );
    }
    swbuf_cat(out,
        "  __syncthreads();\n"
        "  float4 rxn_info = sh_rxn;\n"
        "  uint32_t bx = cid % gn, by = (cid / gn) % gn, bz = cid / (gn * gn);\n"
        "  float dx = sw.u1.y, inv_dx = sw.u1.z, s_dx = -4.0f * dt * inv_dx;\n"
        "  float k_na = sw.u3.z, mu_na = sw.u3.w, k_w = sw.u4.x, r_h2 = sw.u4.y, r_st = sw.u4.z, dh_rxn = sw.u3.y;\n"
        "  float cfl_v2 = (dx / fmaxf(dt, 1.0e-5f)) * (dx / fmaxf(dt, 1.0e-5f));\n"
        "  int a_off = int(tid % 3u), b_off = int((tid / 3u) % 3u), c_off = int(tid / 9u);\n"
        "  float fa_off = float(a_off), fb_off = float(b_off), fc_off = float(c_off);\n"
        "  float ka0 = (a_off == 1) ? 0.75f : 0.0f, ka1 = (a_off == 1) ? -1.0f : 0.5f, ka2 = 1.5f - 0.5f * fa_off;\n"
        "  float kb0 = (b_off == 1) ? 0.75f : 0.0f, kb1 = (b_off == 1) ? -1.0f : 0.5f, kb2 = 1.5f - 0.5f * fb_off;\n"
        "  float kc0 = (c_off == 1) ? 0.75f : 0.0f, kc1 = (c_off == 1) ? -1.0f : 0.5f, kc2 = 1.5f - 0.5f * fc_off;\n"
    );
    if (use_f64) {
        swbuf_cat(out, "  double m_acc = 0.0, px_acc = 0.0, py_acc = 0.0, pz_acc = 0.0, eth_acc = 0.0, cp_acc = 0.0;\n");
    } else {
        swbuf_cat(out, "  float m_acc = 0.0f, px_acc = 0.0f, py_acc = 0.0f, pz_acc = 0.0f, eth_acc = 0.0f, cp_acc = 0.0f;\n");
    }
    swbuf_cat(out,
        "  float h2_acc = 0.0f, st_acc = 0.0f;\n"
        "  for (uint32_t base = 0u; base < cnt; base += 32u) {\n"
        "    uint32_t chunk = (cnt - base < 32u) ? (cnt - base) : 32u;\n"
        "    if (tid < chunk) {\n"
        "      uint32_t pi = use_sram ? sh_pidx[base + tid] : ((start + base + tid < cap) ? sorted_pidx[start + base + tid] : cap);\n"
        "      if (pi < cap) {\n"
        "        float4 pos_m = p_soa[pi]; float mass = pos_m.w;\n"
        "        if (mass > 0.0f) {\n"
        "          float4 vel_T = p_soa[cap + pi], sp = p_soa[2u * cap + pi], ph = p_soa[3u * cap + pi];\n"
        "          float4 f0_j = p_soa[4u * cap + pi], f1_pl = p_soa[5u * cap + pi], f2_v0 = p_soa[6u * cap + pi];\n"
        "          float3 f0 = make_float3(f0_j.x, f0_j.y, f0_j.z), f1 = make_float3(f1_pl.x, f1_pl.y, f1_pl.z), f2 = make_float3(f2_v0.x, f2_v0.y, f2_v0.z);\n"
        "          float3 c0 = make_float3(p_soa[7u * cap + pi].x, p_soa[7u * cap + pi].y, p_soa[7u * cap + pi].z);\n"
        "          float3 c1 = make_float3(p_soa[8u * cap + pi].x, p_soa[8u * cap + pi].y, p_soa[8u * cap + pi].z);\n"
        "          float3 c2 = make_float3(p_soa[9u * cap + pi].x, p_soa[9u * cap + pi].y, p_soa[9u * cap + pi].z);\n"
        "          float vol0 = fmaxf(1.0e-7f, f2_v0.w);\n"
        "          float det_f = sw_v3dot(f0, sw_v3cross(f1, f2));\n"
        "          float J = (det_f > 0.05f) ? sw_clampf(det_f, 0.45f, 2.2f) : 0.5f;\n"
        "          float inv_m = 1.0f / mass, am = sw_clampf(ph.x, 0.0f, 1.0f), av = sw_clampf(ph.y, 0.0f, 1.0f);\n"
        "          float y_na_s = (sp.x * inv_m) * (1.0f - am), y_na_l = (sp.x * inv_m) * am, y_liq = (sp.y * (1.0f - av) + sp.z) * inv_m;\n"
        "          float p_na = float(sw_sodium_iso_pressure(J, k_na));\n"
        "          float p_w = fmaxf(0.0f, float(sw_water_tait_pressure(J, k_w)));\n"
        "          float dm_inst = sp.x * rxn_info.x + sp.y * rxn_info.y;\n"
        "          float m_h2_eff = sp.w + dm_inst * SW_R_H2, m_st_eff = sp.y * av;\n"
        "          float cp_p = sw_species_cp(sp);\n"
        "          float T_eff = sw_clampf(vel_T.w + (dm_inst / SW_M_RXN) * dh_rxn / cp_p, 200.0f, 4500.0f);\n"
        "          float v_cur = fmaxf(vol0 * J, 1.0e-7f);\n"
        "          float p_gas_raw = float(sw_gas_ideal_pressure(m_h2_eff / v_cur, r_h2, T_eff)) +\n"
        "                            float(sw_gas_ideal_pressure(m_st_eff / v_cur, r_st, T_eff));\n"
        "          float p_gas = fminf(fmaxf(0.0f, p_gas_raw), fminf(3.5e5f, 0.04f * (mass / vol0) * cfl_v2));\n"
        "          float p_iso = y_na_s * p_na + y_na_l * fminf(p_na, 0.0f) - y_liq * p_w - p_gas;\n"
        "          float b00 = f0.x*f0.x + f1.x*f1.x + f2.x*f2.x, b11 = f0.y*f0.y + f1.y*f1.y + f2.y*f2.y, b22 = f0.z*f0.z + f1.z*f1.z + f2.z*f2.z;\n"
        "          float b01 = f0.x*f0.y + f1.x*f1.y + f2.x*f2.y, b02 = f0.x*f0.z + f1.x*f1.z + f2.x*f2.z, b12 = f0.y*f0.z + f1.y*f1.z + f2.y*f2.z;\n"
        "          float gj = (y_na_s * mu_na) * powf(J, -2.0f / 3.0f);\n"
        "          float p_minus = p_iso - (b00 + b11 + b22) * gj * (1.0f / 3.0f);\n"
        "          float mu_v = (1.0f - y_na_s) * fminf(k_w * dt * 0.15f, 250.0f);\n"
        "          float t01 = gj * b01 + mu_v * (c0.y + c1.x), t02 = gj * b02 + mu_v * (c0.z + c2.x), t12 = gj * b12 + mu_v * (c1.z + c2.y);\n"
        "          float3 tau0 = make_float3(p_minus + gj * b00 + mu_v * (2.0f * c0.x), t01, t02);\n"
        "          float3 tau1 = make_float3(t01, p_minus + gj * b11 + mu_v * (2.0f * c1.y), t12);\n"
        "          float3 tau2 = make_float3(t02, t12, p_minus + gj * b22 + mu_v * (2.0f * c2.z));\n"
        "          float3 A0 = sw_v3add(sw_v3mul(c0, mass * dx), sw_v3mul(tau0, vol0 * s_dx));\n"
        "          float3 A1 = sw_v3add(sw_v3mul(c1, mass * dx), sw_v3mul(tau1, vol0 * s_dx));\n"
        "          float3 A2 = sw_v3add(sw_v3mul(c2, mass * dx), sw_v3mul(tau2, vol0 * s_dx));\n"
        "          float gx = sw_clampf(pos_m.x * inv_dx, 1.1f, float(gn) - 2.1f);\n"
        "          float gy = sw_clampf(pos_m.y * inv_dx, 1.1f, float(gn) - 2.1f);\n"
        "          float gz = sw_clampf(pos_m.z * inv_dx, 1.1f, float(gn) - 2.1f);\n"
        "          sh_fpos_m[tid] = make_float4(gx - float(bx), gy - float(by), gz - float(bz), mass);\n"
        "          sh_mv_eth[tid] = make_float4(mass * vel_T.x, mass * vel_T.y, mass * vel_T.z, cp_p * vel_T.w);\n"
        "          sh_a0_cp[tid] = make_float4(A0.x, A0.y, A0.z, cp_p);\n"
        "          sh_a1_h2[tid] = make_float4(A1.x, A1.y, A1.z, m_h2_eff);\n"
        "          sh_a2_st[tid] = make_float4(A2.x, A2.y, A2.z, m_st_eff);\n"
        "        } else { sh_fpos_m[tid] = make_float4(0.0f, 0.0f, 0.0f, 0.0f); }\n"
        "      } else { sh_fpos_m[tid] = make_float4(0.0f, 0.0f, 0.0f, 0.0f); }\n"
        "    }\n"
        "    __syncthreads();\n"
        "    if (tid < 27u) {\n"
        "      for (uint32_t k = 0u; k < chunk; ++k) {\n"
        "        float4 fm = sh_fpos_m[k]; float mass = fm.w;\n"
        "        if (mass <= 0.0f) continue;\n"
        "        float da = fm.x - ka2, db = fm.y - kb2, dc = fm.z - kc2;\n"
        "        float w = (ka0 + ka1 * da * da) * (kb0 + kb1 * db * db) * (kc0 + kc1 * dc * dc);\n"
        "        if (w <= 0.0f) continue;\n"
        "        float4 mv_e = sh_mv_eth[k], a0_c = sh_a0_cp[k], a1_h = sh_a1_h2[k], a2_s = sh_a2_st[k];\n"
        "        float fx0 = fa_off - fm.x, fy0 = fb_off - fm.y, fz0 = fc_off - fm.z;\n"
        "        float ax = mv_e.x + a0_c.x * fx0 + a1_h.x * fy0 + a2_s.x * fz0;\n"
        "        float ay = mv_e.y + a0_c.y * fx0 + a1_h.y * fy0 + a2_s.y * fz0;\n"
        "        float az = mv_e.z + a0_c.z * fx0 + a1_h.z * fy0 + a2_s.z * fz0;\n"
    );
    if (use_f64) {
        swbuf_cat(out,
            "        m_acc += double(w) * double(mass); px_acc += double(w) * double(ax);\n"
            "        py_acc += double(w) * double(ay); pz_acc += double(w) * double(az);\n"
            "        eth_acc += double(w) * double(mv_e.w); cp_acc += double(w) * double(a0_c.w);\n"
        );
    } else {
        swbuf_cat(out,
            "        m_acc += w * mass; px_acc += w * ax; py_acc += w * ay; pz_acc += w * az;\n"
            "        eth_acc += w * mv_e.w; cp_acc += w * a0_c.w;\n"
        );
    }
    swbuf_cat(out,
        "        h2_acc += w * a1_h.w; st_acc += w * a2_s.w;\n"
        "      }\n"
        "    }\n"
        "    __syncthreads();\n"
        "  }\n"
        "  if (tid < 27u) {\n"
        "    SwCornerCuda c; c.px = px_acc; c.py = py_acc; c.pz = pz_acc; c.m = m_acc;\n"
        "    c.eth = eth_acc; c.cp = cp_acc; c.h2 = h2_acc; c.st = st_acc;\n"
        "    cell_corners[aid * 27u + tid] = c;\n"
        "  }\n"
        "}\n\n"
    );

    /* Kernel 6b: sw_cell_face_react_cuda (once per active cell, persistent grid-stride) */
    swbuf_cat(out,
        "extern \"C\" __global__ void sw_cell_face_react_cuda(\n"
        "    SwParamsCuda sw, const uint32_t* __restrict__ active_meta, const uint32_t* __restrict__ active_cids,\n"
        "    const uint32_t* __restrict__ cell_active_id, const float4* __restrict__ cell_chem, float4* __restrict__ cell_rxn) {\n"
        "  uint32_t gn = (sw.u0.z > 32u) ? 32u : sw.u0.z;\n"
        "  if (gn < 4u) return;\n"
        "  uint32_t n_grid = gn * gn * gn, rxn_cap = (sw.u7.z > 0u) ? sw.u7.z : n_grid;\n"
        "  uint32_t n_act = active_meta[0u];\n"
        "  uint32_t max_aid = (n_act < rxn_cap) ? n_act : rxn_cap;\n"
        "  if (max_aid > n_grid) max_aid = n_grid;\n"
        "  uint32_t stride = (gridDim.x * blockDim.x > 0u) ? (gridDim.x * blockDim.x) : 1u;\n"
        "  uint32_t gn_lim = gn - 2u, flags = sw.u0.w; float dt = sw.u1.x;\n"
    );
    if (use_f64) {
        swbuf_cat(out,
            "  double A_eff = double(sw.u6.z) * double(sw.u2.w), Ea_R = double(sw.u3.x), dt_d = double(dt);\n"
            "  for (uint32_t aid = blockIdx.x * blockDim.x + threadIdx.x; aid < max_aid; aid += stride) {\n"
            "    uint32_t cid = active_cids[aid];\n"
            "    uint32_t bx = cid % gn, by = (cid / gn) % gn, bz = cid / (gn * gn);\n"
            "    float4 cr = cell_chem[aid]; float q_flare_kg = cr.w;\n"
            "    if (bx >= gn_lim || by >= gn_lim || bz >= gn_lim) {\n"
            "      cell_rxn[aid] = make_float4(0.0f, 0.0f, q_flare_kg, 0.0f);\n"
            "      continue;\n"
            "    }\n"
            "    double M_Na_c = double(cr.x), M_H2O_c = double(cr.y), T_c = double(cr.z);\n"
            "    double f_Na = 0.0, f_H2O = 0.0, xi_tot = 0.0;\n"
            "    if ((flags & 4u) != 0u && (M_Na_c > 1.0e-9 || M_H2O_c > 1.0e-9)) {\n"
            "      double xi_self_c = sw_eval_intra_rxn_d(M_Na_c, M_H2O_c, T_c, A_eff, Ea_R, dt_d);\n"
            "      double dM_Na_tot = 2.0 * SW_M_NA_D * xi_self_c;\n"
            "      double dM_H2O_tot = 2.0 * SW_M_H2O_D * xi_self_c;\n"
            "      double M_Na_rem_c = fmax(0.0, M_Na_c - dM_Na_tot);\n"
            "      double M_H2O_rem_c = fmax(0.0, M_H2O_c - dM_H2O_tot);\n"
            "      uint32_t nbrs[6]; int nn = 0;\n"
            "      if (bx > 0u)          nbrs[nn++] = cid - 1u;\n"
            "      if (bx + 1u < gn_lim) nbrs[nn++] = cid + 1u;\n"
            "      if (by > 0u)          nbrs[nn++] = cid - gn;\n"
            "      if (by + 1u < gn_lim) nbrs[nn++] = cid + gn;\n"
            "      if (bz > 0u)          nbrs[nn++] = cid - gn * gn;\n"
            "      if (bz + 1u < gn_lim) nbrs[nn++] = cid + gn * gn;\n"
            "      for (int nb_i = 0; nb_i < nn; ++nb_i) {\n"
            "        uint32_t naid = cell_active_id[nbrs[nb_i]];\n"
            "        if (naid == 0xffffffffu || naid >= rxn_cap) continue;\n"
            "        float4 nr = cell_chem[naid];\n"
            "        double M_Na_n = double(nr.x), M_H2O_n = double(nr.y);\n"
            "        if (!(M_Na_rem_c > 1.0e-9 && M_H2O_n > 1.0e-9) && !(M_H2O_rem_c > 1.0e-9 && M_Na_n > 1.0e-9)) continue;\n"
            "        double T_n = double(nr.z);\n"
            "        double xi_self_n = sw_eval_intra_rxn_d(M_Na_n, M_H2O_n, T_n, A_eff, Ea_R, dt_d);\n"
            "        double M_Na_rem_n = fmax(0.0, M_Na_n - 2.0 * SW_M_NA_D * xi_self_n);\n"
            "        double M_H2O_rem_n = fmax(0.0, M_H2O_n - 2.0 * SW_M_H2O_D * xi_self_n);\n"
            "        if (M_Na_rem_c > 1.0e-9 && M_H2O_rem_n > 1.0e-9) {\n"
            "          dM_Na_tot += 2.0 * SW_M_NA_D * sw_eval_face_rxn_d(M_Na_rem_c, M_H2O_rem_n, T_c, T_n, M_Na_c, M_H2O_n, A_eff, Ea_R, dt_d);\n"
            "        }\n"
            "        if (M_H2O_rem_c > 1.0e-9 && M_Na_rem_n > 1.0e-9) {\n"
            "          dM_H2O_tot += 2.0 * SW_M_H2O_D * sw_eval_face_rxn_d(M_Na_rem_n, M_H2O_rem_c, T_n, T_c, M_Na_n, M_H2O_c, A_eff, Ea_R, dt_d);\n"
            "        }\n"
            "      }\n"
            "      if (M_Na_c > 1.0e-9 && dM_Na_tot > 0.0) f_Na = fmin(0.75, dM_Na_tot / M_Na_c);\n"
            "      if (M_H2O_c > 1.0e-9 && dM_H2O_tot > 0.0) f_H2O = fmin(0.75, dM_H2O_tot / M_H2O_c);\n"
            "      xi_tot = (f_Na * M_Na_c + f_H2O * M_H2O_c) / SW_M_RXN_D;\n"
            "    }\n"
            "    cell_rxn[aid] = make_float4(float(f_Na), float(f_H2O), q_flare_kg, float(xi_tot));\n"
            "  }\n"
            "}\n\n"
        );
    } else {
        swbuf_cat(out,
            "  float A_eff = sw.u6.z * sw.u2.w, Ea_R = sw.u3.x;\n"
            "  for (uint32_t aid = blockIdx.x * blockDim.x + threadIdx.x; aid < max_aid; aid += stride) {\n"
            "    uint32_t cid = active_cids[aid];\n"
            "    uint32_t bx = cid % gn, by = (cid / gn) % gn, bz = cid / (gn * gn);\n"
            "    float4 cr = cell_chem[aid]; float q_flare_kg = cr.w;\n"
            "    if (bx >= gn_lim || by >= gn_lim || bz >= gn_lim) {\n"
            "      cell_rxn[aid] = make_float4(0.0f, 0.0f, q_flare_kg, 0.0f);\n"
            "      continue;\n"
            "    }\n"
            "    float M_Na_c = cr.x, M_H2O_c = cr.y, T_c = cr.z;\n"
            "    float f_Na = 0.0f, f_H2O = 0.0f, xi_tot = 0.0f;\n"
            "    if ((flags & 4u) != 0u && (M_Na_c > 1.0e-9f || M_H2O_c > 1.0e-9f)) {\n"
            "      float xi_self_c = sw_eval_intra_rxn(M_Na_c, M_H2O_c, T_c, A_eff, Ea_R, dt);\n"
            "      float dM_Na_tot = 2.0f * SW_M_NA * xi_self_c;\n"
            "      float dM_H2O_tot = 2.0f * SW_M_H2O * xi_self_c;\n"
            "      float M_Na_rem_c = fmaxf(0.0f, M_Na_c - dM_Na_tot);\n"
            "      float M_H2O_rem_c = fmaxf(0.0f, M_H2O_c - dM_H2O_tot);\n"
            "      uint32_t nbrs[6]; int nn = 0;\n"
            "      if (bx > 0u)          nbrs[nn++] = cid - 1u;\n"
            "      if (bx + 1u < gn_lim) nbrs[nn++] = cid + 1u;\n"
            "      if (by > 0u)          nbrs[nn++] = cid - gn;\n"
            "      if (by + 1u < gn_lim) nbrs[nn++] = cid + gn;\n"
            "      if (bz > 0u)          nbrs[nn++] = cid - gn * gn;\n"
            "      if (bz + 1u < gn_lim) nbrs[nn++] = cid + gn * gn;\n"
            "      for (int nb_i = 0; nb_i < nn; ++nb_i) {\n"
            "        uint32_t naid = cell_active_id[nbrs[nb_i]];\n"
            "        if (naid == 0xffffffffu || naid >= rxn_cap) continue;\n"
            "        float4 nr = cell_chem[naid];\n"
            "        float M_Na_n = nr.x, M_H2O_n = nr.y;\n"
            "        if (!(M_Na_rem_c > 1.0e-9f && M_H2O_n > 1.0e-9f) && !(M_H2O_rem_c > 1.0e-9f && M_Na_n > 1.0e-9f)) continue;\n"
            "        float T_n = nr.z;\n"
            "        float xi_self_n = sw_eval_intra_rxn(M_Na_n, M_H2O_n, T_n, A_eff, Ea_R, dt);\n"
            "        float M_Na_rem_n = fmaxf(0.0f, M_Na_n - 2.0f * SW_M_NA * xi_self_n);\n"
            "        float M_H2O_rem_n = fmaxf(0.0f, M_H2O_n - 2.0f * SW_M_H2O * xi_self_n);\n"
            "        if (M_Na_rem_c > 1.0e-9f && M_H2O_rem_n > 1.0e-9f) {\n"
            "          dM_Na_tot += 2.0f * SW_M_NA * sw_eval_face_rxn(M_Na_rem_c, M_H2O_rem_n, T_c, T_n, M_Na_c, M_H2O_n, A_eff, Ea_R, dt);\n"
            "        }\n"
            "        if (M_H2O_rem_c > 1.0e-9f && M_Na_rem_n > 1.0e-9f) {\n"
            "          dM_H2O_tot += 2.0f * SW_M_H2O * sw_eval_face_rxn(M_Na_rem_n, M_H2O_rem_c, T_n, T_c, M_Na_n, M_H2O_c, A_eff, Ea_R, dt);\n"
            "        }\n"
            "      }\n"
            "      if (M_Na_c > 1.0e-9f && dM_Na_tot > 0.0f) f_Na = fminf(0.75f, dM_Na_tot / M_Na_c);\n"
            "      if (M_H2O_c > 1.0e-9f && dM_H2O_tot > 0.0f) f_H2O = fminf(0.75f, dM_H2O_tot / M_H2O_c);\n"
            "      xi_tot = (f_Na * M_Na_c + f_H2O * M_H2O_c) / SW_M_RXN;\n"
            "    }\n"
            "    cell_rxn[aid] = make_float4(f_Na, f_H2O, q_flare_kg, xi_tot);\n"
            "  }\n"
            "}\n\n"
        );
    }

    /* Kernel 7: sw_node_collect_cuda */
    swbuf_cat(out,
        "extern \"C\" __global__ void sw_node_collect_cuda(\n"
        "    SwParamsCuda sw, const uint32_t* __restrict__ cell_active_id,\n"
        "    const SwCornerCuda* __restrict__ cell_corners, float4* __restrict__ grid_a) {\n"
        "  __shared__ uint32_t sh_aid[216];\n"
        "  uint32_t gn = (sw.u0.z > 32u) ? 32u : sw.u0.z, n_grid = gn * gn * gn;\n"
        "  if (gn < 4u) return;\n"
        "  uint32_t lt = threadIdx.z * 16u + threadIdx.y * 4u + threadIdx.x;\n"
        "  int gx0 = int(blockIdx.x * 4u), gy0 = int(blockIdx.y * 4u), gz0 = int(blockIdx.z * 4u), gn_lim = int(gn) - 2;\n"
        "  for (uint32_t h = lt; h < 216u; h += 64u) {\n"
        "    int hx = int(h % 6u), hy = int((h / 6u) % 6u), hz = int(h / 36u);\n"
        "    int cx = gx0 + hx - 2, cy = gy0 + hy - 2, cz = gz0 + hz - 2;\n"
        "    sh_aid[h] = (cx >= 0 && cy >= 0 && cz >= 0 && cx < gn_lim && cy < gn_lim && cz < gn_lim)\n"
        "      ? cell_active_id[(uint32_t(cz) * gn + uint32_t(cy)) * gn + uint32_t(cx)] : 0xffffffffu;\n"
        "  }\n"
        "  __syncthreads();\n"
        "  uint32_t ix = blockIdx.x * 4u + threadIdx.x, iy = blockIdx.y * 4u + threadIdx.y, iz = blockIdx.z * 4u + threadIdx.z;\n"
        "  if (ix >= gn || iy >= gn || iz >= gn) return;\n"
        "  uint32_t n_idx = (iz * gn + iy) * gn + ix;\n"
    );
    if (use_f64) {
        swbuf_cat(out, "  double m_acc = 0.0, px_acc = 0.0, py_acc = 0.0, pz_acc = 0.0, eth_acc = 0.0, cp_acc = 0.0;\n");
    } else {
        swbuf_cat(out, "  float m_acc = 0.0f, px_acc = 0.0f, py_acc = 0.0f, pz_acc = 0.0f, eth_acc = 0.0f, cp_acc = 0.0f;\n");
    }
    swbuf_cat(out,
        "  float h2_acc = 0.0f, st_acc = 0.0f;\n"
        "  for (uint32_t dz_i = 0u; dz_i < 3u; ++dz_i) {\n"
        "    uint32_t c_off = 2u - dz_i, hz_base = (threadIdx.z + dz_i) * 36u;\n"
        "    for (uint32_t dy_i = 0u; dy_i < 3u; ++dy_i) {\n"
        "      uint32_t b_off = 2u - dy_i, hy_base = hz_base + (threadIdx.y + dy_i) * 6u + threadIdx.x;\n"
        "      for (uint32_t dx_i = 0u; dx_i < 3u; ++dx_i) {\n"
        "        uint32_t aid = sh_aid[hy_base + dx_i];\n"
        "        if (aid == 0xffffffffu) continue;\n"
        "        uint32_t corner = (c_off * 3u + b_off) * 3u + (2u - dx_i);\n"
        "        SwCornerCuda c = cell_corners[aid * 27u + corner];\n"
        "        m_acc += c.m; px_acc += c.px; py_acc += c.py; pz_acc += c.pz;\n"
        "        eth_acc += c.eth; cp_acc += c.cp; h2_acc += c.h2; st_acc += c.st;\n"
        "      }\n"
        "    }\n"
        "  }\n"
        "  float m = float(m_acc);\n"
        "  if (!(m > 1.0e-12f)) {\n"
        "    grid_a[n_idx] = make_float4(0.0f, 0.0f, 0.0f, sw.u6.x);\n"
        "    grid_a[n_grid + n_idx] = make_float4(0.0f, 0.0f, 0.0f, 0.0f);\n"
        "    return;\n"
        "  }\n"
        "  float vx = float(px_acc / m_acc), vy = float(py_acc / m_acc), vz = float(pz_acc / m_acc);\n"
        "  if (sw_is_nonfinite(vx) || sw_is_nonfinite(vy) || sw_is_nonfinite(vz)) { vx = 0.0f; vy = 0.0f; vz = 0.0f; }\n"
    );
    if (use_f64) {
        swbuf_cat(out,
            "  float T_node = (cp_acc > 1.0e-6) ? float(sw_clampd(eth_acc / cp_acc, 200.0, 4500.0)) : sw.u6.x;\n"
            "  grid_a[n_idx] = make_float4(vx, vy, vz, T_node);\n"
            "  grid_a[n_grid + n_idx] = make_float4(m, float(cp_acc), sw_clampf(h2_acc / m, 0.0f, 1.0f), sw_clampf(st_acc / m, 0.0f, 1.0f));\n"
        );
    } else {
        swbuf_cat(out,
            "  float T_node = (cp_acc > 1.0e-6f) ? sw_clampf(eth_acc / cp_acc, 200.0f, 4500.0f) : sw.u6.x;\n"
            "  grid_a[n_idx] = make_float4(vx, vy, vz, T_node);\n"
            "  grid_a[n_grid + n_idx] = make_float4(m, cp_acc, sw_clampf(h2_acc / m, 0.0f, 1.0f), sw_clampf(st_acc / m, 0.0f, 1.0f));\n"
        );
    }
    swbuf_cat(out,
        "}\n\n"
        "extern \"C\" __global__ void sw_grid_update_thermal_cuda(\n"
        "    SwParamsCuda sw, const float4* __restrict__ grid_a, float4* __restrict__ grid_b) {\n"
        "  uint32_t gn = (sw.u0.z > 32u) ? 32u : sw.u0.z, n_grid = gn * gn * gn, flags = sw.u0.w;\n"
        "  uint32_t ix = blockIdx.x * 4u + threadIdx.x, iy = blockIdx.y * 4u + threadIdx.y, iz = blockIdx.z * 4u + threadIdx.z;\n"
        "  if (gn < 4u || ix >= gn || iy >= gn || iz >= gn) return;\n"
        "  uint32_t n_idx = (iz * gn + iy) * gn + ix;\n"
        "  float4 vt = grid_a[n_idx], ma = grid_a[n_grid + n_idx];\n"
        "  float m = ma.x, C_i = ma.y, h2_f = ma.z, st_f = ma.w;\n"
        "  if (!(m > 1.0e-12f)) {\n"
        "    grid_b[n_idx] = make_float4(0.0f, 0.0f, 0.0f, sw.u6.x);\n"
        "    grid_b[n_grid + n_idx] = make_float4(0.0f, 0.0f, 0.0f, 0.0f);\n"
        "    return;\n"
        "  }\n"
        "  float dt = sw.u1.x, dx = sw.u1.y, g_y = sw.u1.w;\n"
        "  float vx = vt.x, vy = vt.y, vz = vt.z;\n"
        "  float phi_h2 = (h2_f * 150.0f) / (1.0f + h2_f * 150.0f), phi_st = (st_f * 15.0f) / (1.0f + st_f * 15.0f);\n"
        "  vy += (g_y + 24.5f * fminf(1.0f, phi_h2 + 0.65f * phi_st)) * dt;\n"
        "  if (sw.u6.w > 0.0f) { float dp = expf(-sw.u6.w * dt); vx *= dp; vy *= dp; vz *= dp; }\n"
        "  float T_i = vt.w, dT_i = 0.0f;\n"
    );
    if (use_f64) {
        swbuf_cat(out,
            "  if ((flags & 2u) != 0u && C_i > 1.0e-6f) {\n"
            "    double m_d = double(m), Ci_d = double(C_i), Ti_d = double(T_i), dt_d = double(dt), dx_d = double(dx), ks_d = double(sw.u4.w);\n"
            "    double Gi = sw_node_conductance_d(m_d, Ci_d, dx_d, ks_d), dE = 0.0;\n"
            "    uint32_t nbrs[6]; int n_nb = 0;\n"
            "    if (ix > 0u)      nbrs[n_nb++] = n_idx - 1u;\n"
            "    if (ix + 1u < gn) nbrs[n_nb++] = n_idx + 1u;\n"
            "    if (iy > 0u)      nbrs[n_nb++] = n_idx - gn;\n"
            "    if (iy + 1u < gn) nbrs[n_nb++] = n_idx + gn;\n"
            "    if (iz > 0u)      nbrs[n_nb++] = n_idx - gn * gn;\n"
            "    if (iz + 1u < gn) nbrs[n_nb++] = n_idx + gn * gn;\n"
            "    for (int k = 0; k < n_nb; ++k) {\n"
            "      uint32_t j = nbrs[k]; float4 maj = grid_a[n_grid + j];\n"
            "      if (maj.x > 1.0e-12f && maj.y > 1.0e-6f) {\n"
            "        double Cj = double(maj.y), Gj = sw_node_conductance_d(double(maj.x), Cj, dx_d, ks_d);\n"
            "        double Gij = (2.0 * Gi * Gj) / fmax(Gi + Gj, 1.0e-12);\n"
            "        double Gdt = fmin(Gij * dt_d, 0.10 * fmin(Ci_d, Cj));\n"
            "        dE += Gdt * (double(grid_a[j].w) - Ti_d);\n"
            "      }\n"
            "    }\n"
            "    double dT_raw = dE / Ci_d, T_new = sw_clampd(Ti_d + dT_raw, 200.0, 4500.0);\n"
            "    dT_i = float((T_new > 200.0 && T_new < 4500.0) ? dT_raw : (T_new - Ti_d));\n"
            "    T_i = float(T_new);\n"
            "  }\n"
        );
    } else {
        swbuf_cat(out,
            "  if ((flags & 2u) != 0u && C_i > 1.0e-6f) {\n"
            "    float Gi = sw_node_conductance(m, C_i, dx, sw.u4.w), dE = 0.0f;\n"
            "    uint32_t nbrs[6]; int n_nb = 0;\n"
            "    if (ix > 0u)      nbrs[n_nb++] = n_idx - 1u;\n"
            "    if (ix + 1u < gn) nbrs[n_nb++] = n_idx + 1u;\n"
            "    if (iy > 0u)      nbrs[n_nb++] = n_idx - gn;\n"
            "    if (iy + 1u < gn) nbrs[n_nb++] = n_idx + gn;\n"
            "    if (iz > 0u)      nbrs[n_nb++] = n_idx - gn * gn;\n"
            "    if (iz + 1u < gn) nbrs[n_nb++] = n_idx + gn * gn;\n"
            "    for (int k = 0; k < n_nb; ++k) {\n"
            "      uint32_t j = nbrs[k]; float4 maj = grid_a[n_grid + j];\n"
            "      if (maj.x > 1.0e-12f && maj.y > 1.0e-6f) {\n"
            "        float Gj = sw_node_conductance(maj.x, maj.y, dx, sw.u4.w);\n"
            "        float Gij = (2.0f * Gi * Gj) / fmaxf(Gi + Gj, 1.0e-12f);\n"
            "        float Gdt = fminf(Gij * dt, 0.10f * fminf(C_i, maj.y));\n"
            "        dE += Gdt * (grid_a[j].w - T_i);\n"
            "      }\n"
            "    }\n"
            "    float dT_raw = dE / C_i, T_new = sw_clampf(T_i + dT_raw, 200.0f, 4500.0f);\n"
            "    dT_i = (T_new > 200.0f && T_new < 4500.0f) ? dT_raw : (T_new - T_i);\n"
            "    T_i = T_new;\n"
            "  }\n"
        );
    }
    swbuf_cat(out,
        "  if (iy <= 2u && vy < 0.0f) { vy = 0.0f; vx *= 0.96f; vz *= 0.96f; }\n"
        "  if (iy >= gn - 3u && vy > 0.0f) vy = 0.0f;\n"
        "  if (ix <= 2u && vx < 0.0f) vx = 0.0f;\n"
        "  if (ix >= gn - 3u && vx > 0.0f) vx = 0.0f;\n"
        "  if (iz <= 2u && vz < 0.0f) vz = 0.0f;\n"
        "  if (iz >= gn - 3u && vz > 0.0f) vz = 0.0f;\n"
        "  float v_cap = fminf(40.0f, 0.45f * dx / fmaxf(dt, 1.0e-5f));\n"
        "  float spd = sqrtf(vx*vx + vy*vy + vz*vz);\n"
        "  if (spd > v_cap) { float s = v_cap / spd; vx *= s; vy *= s; vz *= s; }\n"
        "  grid_b[n_idx] = make_float4(vx, vy, vz, T_i);\n"
        "  grid_b[n_grid + n_idx] = make_float4(ma.x, ma.y, dT_i, ma.w);\n"
        "}\n\n"
        "extern \"C\" __global__ void sw_g2p_chem_update_cuda(\n"
        "    SwParamsCuda sw, const float4* __restrict__ grid_b, const uint32_t* __restrict__ cell_active_id,\n"
        "    const float4* __restrict__ cell_rxn, const uint32_t* __restrict__ sorted_pidx, float4* __restrict__ p_soa) {\n"
        "  uint32_t si = blockIdx.x * blockDim.x + threadIdx.x, cap = sw.u0.x;\n"
        "  uint32_t gn = (sw.u0.z > 32u) ? 32u : sw.u0.z;\n"
        "  if (si >= cap || gn < 4u) return;\n"
        "  uint32_t pi = sorted_pidx[si]; if (pi >= cap) return;\n"
        "  float4 pos_m = p_soa[pi]; float m_tot = pos_m.w; if (m_tot <= 0.0f) return;\n"
        "  uint32_t n_grid = gn * gn * gn, rxn_cap = (sw.u7.z > 0u) ? sw.u7.z : n_grid, flags = sw.u0.w;\n"
        "  float dt = sw.u1.x, dx = sw.u1.y, inv_dx = sw.u1.z;\n"
        "  float gx = sw_clampf(pos_m.x * inv_dx, 1.1f, float(gn) - 2.1f);\n"
        "  float gy = sw_clampf(pos_m.y * inv_dx, 1.1f, float(gn) - 2.1f);\n"
        "  float gz = sw_clampf(pos_m.z * inv_dx, 1.1f, float(gn) - 2.1f);\n"
        "  int bx = sw_clampi(int(floorf(gx - 0.5f)), 0, int(gn) - 3);\n"
        "  int by = sw_clampi(int(floorf(gy - 0.5f)), 0, int(gn) - 3);\n"
        "  int bz = sw_clampi(int(floorf(gz - 0.5f)), 0, int(gn) - 3);\n"
        "  uint32_t cid = (uint32_t(bz) * gn + uint32_t(by)) * gn + uint32_t(bx);\n"
        "  float fx = gx - float(bx), fy = gy - float(by), fz = gz - float(bz);\n"
        "  float3 wx = sw_bspline_w(fx), wy = sw_bspline_w(fy), wz = sw_bspline_w(fz);\n"
        "  float wx_a[3] = { fmaxf(wx.x, 0.0f), fmaxf(wx.y, 0.0f), fmaxf(wx.z, 0.0f) };\n"
        "  float wy_a[3] = { fmaxf(wy.x, 0.0f), fmaxf(wy.y, 0.0f), fmaxf(wy.z, 0.0f) };\n"
        "  float wz_a[3] = { fmaxf(wz.x, 0.0f), fmaxf(wz.y, 0.0f), fmaxf(wz.z, 0.0f) };\n"
        "  float wxd[3] = { wx_a[0]*(-fx)*4.0f*inv_dx, wx_a[1]*(1.0f-fx)*4.0f*inv_dx, wx_a[2]*(2.0f-fx)*4.0f*inv_dx };\n"
        "  float wyd[3] = { wy_a[0]*(-fy)*4.0f*inv_dx, wy_a[1]*(1.0f-fy)*4.0f*inv_dx, wy_a[2]*(2.0f-fy)*4.0f*inv_dx };\n"
        "  float wzd[3] = { wz_a[0]*(-fz)*4.0f*inv_dx, wz_a[1]*(1.0f-fz)*4.0f*inv_dx, wz_a[2]*(2.0f-fz)*4.0f*inv_dx };\n"
        "  float3 v_new = make_float3(0.0f, 0.0f, 0.0f), c0 = v_new, c1 = v_new, c2 = v_new;\n"
        "  float dt_grid = 0.0f;\n"
        "  for (int c = 0; c < 3; ++c) {\n"
        "    uint32_t zb = uint32_t(bz + c) * gn;\n"
        "    float3 pv = make_float3(0.0f, 0.0f, 0.0f), pc0 = pv, pc1 = pv; float pdt = 0.0f;\n"
        "    for (int b_i = 0; b_i < 3; ++b_i) {\n"
        "      uint32_t rb = (zb + uint32_t(by + b_i)) * gn + uint32_t(bx);\n"
        "      float4 g0 = grid_b[rb], g1 = grid_b[rb + 1u], g2 = grid_b[rb + 2u];\n"
        "      float4 m0 = grid_b[n_grid + rb], m1 = grid_b[n_grid + rb + 1u], m2 = grid_b[n_grid + rb + 2u];\n"
        "      float3 rv = make_float3(wx_a[0]*g0.x + wx_a[1]*g1.x + wx_a[2]*g2.x,\n"
        "                              wx_a[0]*g0.y + wx_a[1]*g1.y + wx_a[2]*g2.y,\n"
        "                              wx_a[0]*g0.z + wx_a[1]*g1.z + wx_a[2]*g2.z);\n"
        "      float3 rc0 = make_float3(wxd[0]*g0.x + wxd[1]*g1.x + wxd[2]*g2.x,\n"
        "                               wxd[0]*g0.y + wxd[1]*g1.y + wxd[2]*g2.y,\n"
        "                               wxd[0]*g0.z + wxd[1]*g1.z + wxd[2]*g2.z);\n"
        "      float wyb = wy_a[b_i];\n"
        "      pv = sw_v3add(pv, sw_v3mul(rv, wyb)); pc0 = sw_v3add(pc0, sw_v3mul(rc0, wyb)); pc1 = sw_v3add(pc1, sw_v3mul(rv, wyd[b_i]));\n"
        "      float f0 = (m0.y > 1.0e-6f) ? wx_a[0] : 0.0f, f1 = (m1.y > 1.0e-6f) ? wx_a[1] : 0.0f, f2 = (m2.y > 1.0e-6f) ? wx_a[2] : 0.0f;\n"
        "      pdt += wyb * (f0 * m0.z + f1 * m1.z + f2 * m2.z);\n"
        "    }\n"
        "    float wzc = wz_a[c];\n"
        "    v_new = sw_v3add(v_new, sw_v3mul(pv, wzc)); c0 = sw_v3add(c0, sw_v3mul(pc0, wzc));\n"
        "    c1 = sw_v3add(c1, sw_v3mul(pc1, wzc)); c2 = sw_v3add(c2, sw_v3mul(pv, wzd[c]));\n"
        "    dt_grid += wzc * pdt;\n"
        "  }\n"
        "  float4 vel_T = p_soa[cap + pi], sp_old = p_soa[2u * cap + pi], ph = p_soa[3u * cap + pi], meta = p_soa[11u * cap + pi];\n"
        "  float4 sp = sp_old;\n"
        "  float T_old = vel_T.w, am_old = sw_clampf(ph.x, 0.0f, 1.0f), av_old = sw_clampf(ph.y, 0.0f, 1.0f);\n"
        "  float q_rxn_W = 0.0f, T_new = T_old, am_new = am_old, av_new = av_old, H_new = ph.z;\n"
        "  uint32_t aid = cell_active_id[cid];\n"
    );
    if (use_f64) {
        swbuf_cat(out,
            "  double m_na = double(sp_old.x), m_w = double(sp_old.y), m_oh = double(sp_old.z), m_h2 = double(sp_old.w);\n"
            "  double cp_old_d = sw_species_cp_d(m_na, m_w, m_oh, m_h2), q_rxn_d = 0.0, q_flare_d = 0.0;\n"
            "  bool reacted = false;\n"
            "  if (aid != 0xffffffffu && aid < rxn_cap) {\n"
            "    float4 rx = cell_rxn[aid];\n"
            "    double f_Na = double(rx.x), f_H2O = double(rx.y);\n"
            "    float q_flare_kg = rx.z;\n"
            "    if (f_Na > 0.0 || f_H2O > 0.0) {\n"
            "      reacted = true;\n"
            "      double d_na = m_na * f_Na, d_w = m_w * f_H2O;\n"
            "      m_na = fmax(0.0, m_na - d_na); m_w = fmax(0.0, m_w - d_w);\n"
            "      double d_tot = d_na + d_w, d_h2 = d_tot * SW_R_H2_D, d_naoh = d_tot - d_h2;\n"
            "      m_oh += d_naoh; m_h2 += d_h2;\n"
            "      sp = make_float4(float(m_na), float(m_w), float(m_oh), float(m_h2));\n"
            "      double dxi_p = d_tot / SW_M_RXN_D;\n"
            "      q_rxn_d = dxi_p * double(sw.u3.y); q_rxn_W = float(q_rxn_d / fmax(double(dt), 1.0e-6));\n"
            "      meta.y = float(double(meta.y) + dxi_p);\n"
            "    }\n"
            "    if (q_flare_kg > 0.0f && m_h2 > 0.0) {\n"
            "      double fl_rem = fmax(0.0, m_h2 * 1.2e8 - double(meta.w));\n"
            "      if (fl_rem > 0.0) {\n"
            "        q_flare_d = fmin(m_h2 * double(q_flare_kg), fl_rem);\n"
            "        meta.w = float(double(meta.w) + q_flare_d);\n"
            "        q_rxn_W += float(q_flare_d / fmax(double(dt), 1.0e-6));\n"
            "      }\n"
            "    }\n"
            "  }\n"
            "  double cp_new_d = sw_species_cp_d(m_na, m_w, m_oh, m_h2);\n"
            "  double H_cur_d = (!reacted && ph.z > 0.0f) ? double(ph.z)\n"
            "    : (cp_new_d * double(T_old) + double(am_old) * m_na * double(sw.u5.y) + double(av_old) * m_w * double(sw.u5.w));\n"
            "  if ((flags & 2u) != 0u) H_cur_d += cp_old_d * double(dt_grid);\n"
            "  H_cur_d += q_rxn_d + q_flare_d;\n"
            "  double t_d = 0.0, am_d = 0.0, av_d = 0.0, h_d = 0.0;\n"
            "  sw_invert_enthalpy_d(H_cur_d, m_na, m_w, m_oh, m_h2, double(sw.u5.x), double(sw.u5.y), double(sw.u5.z), double(sw.u5.w),\n"
            "                       &t_d, &am_d, &av_d, &h_d);\n"
            "  T_new = float(t_d); am_new = float(am_d); av_new = float(av_d); H_new = float(h_d);\n"
        );
    } else {
        swbuf_cat(out,
            "  float cp_old = sw_species_cp(sp_old), q_rxn_J = 0.0f, q_flare_J = 0.0f;\n"
            "  bool reacted = false;\n"
            "  if (aid != 0xffffffffu && aid < rxn_cap) {\n"
            "    float4 rx = cell_rxn[aid];\n"
            "    float f_Na = rx.x, f_H2O = rx.y, q_flare_kg = rx.z;\n"
            "    if (f_Na > 0.0f || f_H2O > 0.0f) {\n"
            "      reacted = true;\n"
            "      float d_na = sp.x * f_Na, d_w = sp.y * f_H2O;\n"
            "      float m_na_new = fmaxf(0.0f, sp.x - d_na), m_w_new = fmaxf(0.0f, sp.y - d_w);\n"
            "      float d_tot = d_na + d_w, d_h2 = d_tot * SW_R_H2, d_naoh = d_tot - d_h2;\n"
            "      sp = make_float4(m_na_new, m_w_new, sp.z + d_naoh, sp.w + d_h2);\n"
            "      float dxi_p = d_tot / SW_M_RXN;\n"
            "      q_rxn_J = dxi_p * sw.u3.y; q_rxn_W = q_rxn_J / fmaxf(dt, 1.0e-6f); meta.y += dxi_p;\n"
            "    }\n"
            "    if (q_flare_kg > 0.0f && sp.w > 0.0f) {\n"
            "      float fl_rem = fmaxf(0.0f, sp.w * SW_H2_LHV - meta.w);\n"
            "      if (fl_rem > 0.0f) {\n"
            "        q_flare_J = fminf(sp.w * q_flare_kg, fl_rem);\n"
            "        meta.w += q_flare_J; q_rxn_W += q_flare_J / fmaxf(dt, 1.0e-6f);\n"
            "      }\n"
            "    }\n"
            "  }\n"
            "  float cp_new = sw_species_cp(sp);\n"
            "  float H_cur = (!reacted && ph.z > 0.0f) ? ph.z : (cp_new * T_old + am_old * sp.x * sw.u5.y + av_old * sp.y * sw.u5.w);\n"
            "  if ((flags & 2u) != 0u) H_cur += cp_old * dt_grid;\n"
            "  H_cur += q_rxn_J + q_flare_J;\n"
            "  float4 th_res = sw_invert_enthalpy(H_cur, sp, sw.u5.x, sw.u5.y, sw.u5.z, sw.u5.w);\n"
            "  T_new = th_res.x; am_new = th_res.y; av_new = th_res.z; H_new = th_res.w;\n"
        );
    }
    swbuf_cat(out,
        "  float lo_p = 2.05f * dx, hi_p = (float(gn) - 2.05f) * dx;\n"
        "  float3 x_new = make_float3(sw_clampf(pos_m.x + dt * v_new.x, lo_p, hi_p),\n"
        "                             sw_clampf(pos_m.y + dt * v_new.y, lo_p, hi_p),\n"
        "                             sw_clampf(pos_m.z + dt * v_new.z, lo_p, hi_p));\n"
        "  float4 f0_j = p_soa[4u * cap + pi], f1_pl = p_soa[5u * cap + pi], f2_v0 = p_soa[6u * cap + pi];\n"
        "  float pl_str = f1_pl.w, vol0 = f2_v0.w;\n"
        "  float y_na_s = (sp.x / m_tot) * (1.0f - am_new);\n"
        "  float3 nf0, nf1, nf2; float J_new = 1.0f;\n"
        "  if (y_na_s > 0.25f) {\n"
        "    float3 fo0 = make_float3(f0_j.x, f0_j.y, f0_j.z), fo1 = make_float3(f1_pl.x, f1_pl.y, f1_pl.z), fo2 = make_float3(f2_v0.x, f2_v0.y, f2_v0.z);\n"
        "    float m00 = 1.0f + dt*c0.x, m01 = dt*c1.x, m02 = dt*c2.x;\n"
        "    float m10 = dt*c0.y, m11 = 1.0f + dt*c1.y, m12 = dt*c2.y;\n"
        "    float m20 = dt*c0.z, m21 = dt*c1.z, m22 = 1.0f + dt*c2.z;\n"
        "    nf0 = make_float3(m00*fo0.x + m01*fo0.y + m02*fo0.z, m10*fo0.x + m11*fo0.y + m12*fo0.z, m20*fo0.x + m21*fo0.y + m22*fo0.z);\n"
        "    nf1 = make_float3(m00*fo1.x + m01*fo1.y + m02*fo1.z, m10*fo1.x + m11*fo1.y + m12*fo1.z, m20*fo1.x + m21*fo1.y + m22*fo1.z);\n"
        "    nf2 = make_float3(m00*fo2.x + m01*fo2.y + m02*fo2.z, m10*fo2.x + m11*fo2.y + m12*fo2.z, m20*fo2.x + m21*fo2.y + m22*fo2.z);\n"
        "    float d_f = sw_v3dot(nf0, sw_v3cross(nf1, nf2));\n"
        "    J_new = (d_f > 0.05f) ? sw_clampf(d_f, 0.45f, 2.2f) : 0.5f;\n"
        "    if (d_f > 0.05f) { float sc = powf(J_new / d_f, 1.0f / 3.0f); nf0 = sw_v3mul(nf0, sc); nf1 = sw_v3mul(nf1, sc); nf2 = sw_v3mul(nf2, sc); }\n"
        "    else { float sc = powf(J_new, 1.0f / 3.0f); nf0 = make_float3(sc, 0.0f, 0.0f); nf1 = make_float3(0.0f, sc, 0.0f); nf2 = make_float3(0.0f, 0.0f, sc); }\n"
        "    float b00 = nf0.x*nf0.x + nf1.x*nf1.x + nf2.x*nf2.x, b11 = nf0.y*nf0.y + nf1.y*nf1.y + nf2.y*nf2.y, b22 = nf0.z*nf0.z + nf1.z*nf1.z + nf2.z*nf2.z;\n"
        "    float b01 = nf0.x*nf0.y + nf1.x*nf1.y + nf2.x*nf2.y, b02 = nf0.x*nf0.z + nf1.x*nf1.z + nf2.x*nf2.z, b12 = nf0.y*nf0.z + nf1.y*nf1.z + nf2.y*nf2.z;\n"
        "    float tr3 = (b00 + b11 + b22) * (1.0f / 3.0f);\n"
        "    float d00 = b00 - tr3, d11 = b11 - tr3, d22 = b22 - tr3;\n"
        "    float dev_n2 = d00*d00 + d11*d11 + d22*d22 + 2.0f*(b01*b01 + b02*b02 + b12*b12);\n"
        "    float tau_eq = sw.u3.w * powf(J_new, -2.0f / 3.0f) * sqrtf(fmaxf(0.0f, 1.5f * dev_n2));\n"
        "    if (tau_eq > sw.u6.y) {\n"
        "      float beta = sw_clampf(sw.u6.y / tau_eq, 0.25f, 1.0f), j13 = powf(J_new, 1.0f / 3.0f), omb = (1.0f - beta) * j13;\n"
        "      nf0 = make_float3(beta*nf0.x + omb, beta*nf0.y, beta*nf0.z);\n"
        "      nf1 = make_float3(beta*nf1.x, beta*nf1.y + omb, beta*nf1.z);\n"
        "      nf2 = make_float3(beta*nf2.x, beta*nf2.y, beta*nf2.z + omb);\n"
        "      float d_p = sw_v3dot(nf0, sw_v3cross(nf1, nf2));\n"
        "      if (d_p > 0.05f) { float sc = powf(J_new / d_p, 1.0f / 3.0f); nf0 = sw_v3mul(nf0, sc); nf1 = sw_v3mul(nf1, sc); nf2 = sw_v3mul(nf2, sc); }\n"
        "      pl_str += (1.0f - beta) * 0.5f;\n"
        "    }\n"
        "  } else {\n"
        "    float J_prev = sw_clampf(f0_j.w, 0.5f, 2.0f);\n"
        "    J_new = sw_clampf(J_prev * (1.0f + dt * (c0.x + c1.y + c2.z)), 0.5f, 2.0f);\n"
        "    float s_j = powf(J_new, 1.0f / 3.0f);\n"
        "    nf0 = make_float3(s_j, 0.0f, 0.0f); nf1 = make_float3(0.0f, s_j, 0.0f); nf2 = make_float3(0.0f, 0.0f, s_j);\n"
        "  }\n"
        "  float pflag = 0.0f;\n"
        "  if (sp.w > 0.002f * m_tot || av_new > 0.25f) pflag = 4.0f;\n"
        "  else if (sp.z > 0.25f * m_tot) pflag = 3.0f;\n"
        "  else if (meta.x > 0.5f) pflag = (am_new >= 0.5f) ? 2.0f : 1.0f;\n"
        "  meta.z = pflag;\n"
        "  p_soa[pi] = make_float4(x_new.x, x_new.y, x_new.z, m_tot);\n"
        "  p_soa[cap + pi] = make_float4(v_new.x, v_new.y, v_new.z, T_new);\n"
        "  p_soa[2u * cap + pi] = sp;\n"
        "  p_soa[3u * cap + pi] = make_float4(am_new, av_new, H_new, q_rxn_W);\n"
        "  p_soa[4u * cap + pi] = make_float4(nf0.x, nf0.y, nf0.z, J_new);\n"
        "  p_soa[5u * cap + pi] = make_float4(nf1.x, nf1.y, nf1.z, pl_str);\n"
        "  p_soa[6u * cap + pi] = make_float4(nf2.x, nf2.y, nf2.z, vol0);\n"
        "  p_soa[7u * cap + pi] = make_float4(c0.x, c0.y, c0.z, 0.0f);\n"
        "  p_soa[8u * cap + pi] = make_float4(c1.x, c1.y, c1.z, 0.0f);\n"
        "  p_soa[9u * cap + pi] = make_float4(c2.x, c2.y, c2.z, 0.0f);\n"
        "  p_soa[10u * cap + pi] = sw_compute_vis_rgba(sp, m_tot, T_new, am_new, av_new, q_rxn_W);\n"
        "  p_soa[11u * cap + pi] = meta;\n"
        "}\n\n"
        "extern \"C\" __global__ void sw_telemetry_reduce_cuda(\n"
        "    SwParamsCuda sw, const float4* __restrict__ p_soa, uint32_t* __restrict__ telemetry_out) {\n"
        "  __shared__ float4 tr_a_s[64], tr_a_c[64], tr_b[64], tr_c[64];\n"
        "  __shared__ float2 tr_b_c[64];\n"
        "  __shared__ uint4 tr_u[64];\n"
        "  uint32_t tid = threadIdx.x, cap = sw.u0.x;\n"
        "  float mt_s = 0.0f, mt_c = 0.0f, na_s = 0.0f, na_c = 0.0f, w_s = 0.0f, w_c = 0.0f, oh_s = 0.0f, oh_c = 0.0f;\n"
        "  float h2_s = 0.0f, h2_c = 0.0f, st_s = 0.0f, st_c = 0.0f, t_max = 0.0f, y_h2_max = 0.0f;\n"
        "  float xi_tot = 0.0f, e_kin = 0.0f, e_th = 0.0f, q_tot = 0.0f;\n"
        "  uint32_t nans = 0u, h_lo = 0x811c9dc5u ^ (tid * 0x9e3779b9u), h_hi = 0x01000193u + tid, act = 0u;\n"
        "  for (uint32_t i = tid; i < cap; i += 64u) {\n"
        "    float4 pm = p_soa[i], vt = p_soa[cap + i], sp = p_soa[2u * cap + i];\n"
        "    float4 ph = p_soa[3u * cap + i], mt = p_soa[11u * cap + i];\n"
        "    bool bad = sw_is_nonfinite(pm.x) || sw_is_nonfinite(pm.y) || sw_is_nonfinite(pm.z) || sw_is_nonfinite(pm.w) ||\n"
        "               sw_is_nonfinite(vt.x) || sw_is_nonfinite(vt.y) || sw_is_nonfinite(vt.z) || sw_is_nonfinite(vt.w) ||\n"
        "               sw_is_nonfinite(sp.x) || sw_is_nonfinite(sp.y) || sw_is_nonfinite(sp.z) || sw_is_nonfinite(sp.w) ||\n"
        "               sw_is_nonfinite(ph.z);\n"
        "    if (bad) { nans += 1u; }\n"
        "    else if (pm.w > 0.0f) {\n"
        "      act += 1u;\n"
        "      float st_i = sp.y * sw_clampf(ph.y, 0.0f, 1.0f);\n"
        "      float t0 = sw_fadd_rn(mt_s, pm.w); mt_c = sw_fadd_rn(mt_c, (fabsf(mt_s) >= fabsf(pm.w)) ? sw_fadd_rn(sw_fsub_rn(mt_s, t0), pm.w) : sw_fadd_rn(sw_fsub_rn(pm.w, t0), mt_s)); mt_s = t0;\n"
        "      float t1 = sw_fadd_rn(na_s, sp.x); na_c = sw_fadd_rn(na_c, (fabsf(na_s) >= fabsf(sp.x)) ? sw_fadd_rn(sw_fsub_rn(na_s, t1), sp.x) : sw_fadd_rn(sw_fsub_rn(sp.x, t1), na_s)); na_s = t1;\n"
        "      float t2 = sw_fadd_rn(w_s, sp.y); w_c = sw_fadd_rn(w_c, (fabsf(w_s) >= fabsf(sp.y)) ? sw_fadd_rn(sw_fsub_rn(w_s, t2), sp.y) : sw_fadd_rn(sw_fsub_rn(sp.y, t2), w_s)); w_s = t2;\n"
        "      float t3 = sw_fadd_rn(oh_s, sp.z); oh_c = sw_fadd_rn(oh_c, (fabsf(oh_s) >= fabsf(sp.z)) ? sw_fadd_rn(sw_fsub_rn(oh_s, t3), sp.z) : sw_fadd_rn(sw_fsub_rn(sp.z, t3), oh_s)); oh_s = t3;\n"
        "      float t4 = sw_fadd_rn(h2_s, sp.w); h2_c = sw_fadd_rn(h2_c, (fabsf(h2_s) >= fabsf(sp.w)) ? sw_fadd_rn(sw_fsub_rn(h2_s, t4), sp.w) : sw_fadd_rn(sw_fsub_rn(sp.w, t4), h2_s)); h2_s = t4;\n"
        "      float t5 = sw_fadd_rn(st_s, st_i); st_c = sw_fadd_rn(st_c, (fabsf(st_s) >= fabsf(st_i)) ? sw_fadd_rn(sw_fsub_rn(st_s, t5), st_i) : sw_fadd_rn(sw_fsub_rn(st_i, t5), st_s)); st_s = t5;\n"
        "      t_max = fmaxf(t_max, vt.w); if (sp.w > 1.0e-7f) y_h2_max = fmaxf(y_h2_max, pm.y);\n"
        "      xi_tot += mt.y; e_kin += 0.5f * pm.w * (vt.x*vt.x + vt.y*vt.y + vt.z*vt.z); e_th += ph.z; q_tot += ph.w;\n"
        "    }\n"
        "    uint32_t w0 = sw_f2u(pm.x) ^ (sw_f2u(pm.y) * 0x9e3779b1u) ^ sw_f2u(pm.z);\n"
        "    uint32_t w1 = sw_f2u(vt.w) ^ (sw_f2u(sp.x) * 0x85ebca77u) ^ sw_f2u(sp.w);\n"
        "    h_lo = (h_lo ^ w0) * 0x01000193u; h_hi = (h_hi ^ w1) * 0x01000193u;\n"
        "  }\n"
        "  tr_a_s[tid] = make_float4(mt_s, na_s, w_s, oh_s);\n"
        "  tr_a_c[tid] = make_float4(mt_c, na_c, w_c, oh_c);\n"
        "  tr_b[tid] = make_float4(h2_s, st_s, t_max, y_h2_max);\n"
        "  tr_b_c[tid] = make_float2(h2_c, st_c);\n"
        "  tr_c[tid] = make_float4(xi_tot, e_kin, e_th, q_tot);\n"
        "  tr_u[tid] = make_uint4(nans, h_lo, h_hi, act);\n"
        "  __syncthreads();\n"
        "  for (uint32_t s = 32u; s > 0u; s >>= 1u) {\n"
        "    if (tid < s) {\n"
        "      float4 as = tr_a_s[tid], bs = tr_a_s[tid + s], ac = tr_a_c[tid], bc = tr_a_c[tid + s];\n"
        "      float tx = sw_fadd_rn(as.x, bs.x); float dx0 = (fabsf(as.x) >= fabsf(bs.x)) ? sw_fadd_rn(sw_fsub_rn(as.x, tx), bs.x) : sw_fadd_rn(sw_fsub_rn(bs.x, tx), as.x);\n"
        "      float ty = sw_fadd_rn(as.y, bs.y); float dy0 = (fabsf(as.y) >= fabsf(bs.y)) ? sw_fadd_rn(sw_fsub_rn(as.y, ty), bs.y) : sw_fadd_rn(sw_fsub_rn(bs.y, ty), as.y);\n"
        "      float tz = sw_fadd_rn(as.z, bs.z); float dz0 = (fabsf(as.z) >= fabsf(bs.z)) ? sw_fadd_rn(sw_fsub_rn(as.z, tz), bs.z) : sw_fadd_rn(sw_fsub_rn(bs.z, tz), as.z);\n"
        "      float tw = sw_fadd_rn(as.w, bs.w); float dw0 = (fabsf(as.w) >= fabsf(bs.w)) ? sw_fadd_rn(sw_fsub_rn(as.w, tw), bs.w) : sw_fadd_rn(sw_fsub_rn(bs.w, tw), as.w);\n"
        "      tr_a_s[tid] = make_float4(tx, ty, tz, tw);\n"
        "      tr_a_c[tid] = make_float4(sw_fadd_rn(sw_fadd_rn(ac.x, bc.x), dx0), sw_fadd_rn(sw_fadd_rn(ac.y, bc.y), dy0),\n"
        "                                sw_fadd_rn(sw_fadd_rn(ac.z, bc.z), dz0), sw_fadd_rn(sw_fadd_rn(ac.w, bc.w), dw0));\n"
        "      float4 ob = tr_b[tid + s], oc = tr_c[tid + s]; float2 bc2 = tr_b_c[tid + s]; uint4 ou = tr_u[tid + s];\n"
        "      float th2 = sw_fadd_rn(tr_b[tid].x, ob.x); float dh2 = (fabsf(tr_b[tid].x) >= fabsf(ob.x)) ? sw_fadd_rn(sw_fsub_rn(tr_b[tid].x, th2), ob.x) : sw_fadd_rn(sw_fsub_rn(ob.x, th2), tr_b[tid].x);\n"
        "      float tst = sw_fadd_rn(tr_b[tid].y, ob.y); float dst = (fabsf(tr_b[tid].y) >= fabsf(ob.y)) ? sw_fadd_rn(sw_fsub_rn(tr_b[tid].y, tst), ob.y) : sw_fadd_rn(sw_fsub_rn(ob.y, tst), tr_b[tid].y);\n"
        "      tr_b[tid] = make_float4(th2, tst, fmaxf(tr_b[tid].z, ob.z), fmaxf(tr_b[tid].w, ob.w));\n"
        "      tr_b_c[tid] = make_float2(sw_fadd_rn(sw_fadd_rn(tr_b_c[tid].x, bc2.x), dh2), sw_fadd_rn(sw_fadd_rn(tr_b_c[tid].y, bc2.y), dst));\n"
        "      tr_c[tid] = make_float4(tr_c[tid].x + oc.x, tr_c[tid].y + oc.y, tr_c[tid].z + oc.z, tr_c[tid].w + oc.w);\n"
        "      tr_u[tid] = make_uint4(tr_u[tid].x + ou.x, (tr_u[tid].y ^ ou.y) * 0x01000193u, (tr_u[tid].z ^ ou.z) * 0x01000193u, tr_u[tid].w + ou.w);\n"
        "    }\n"
        "    __syncthreads();\n"
        "  }\n"
        "  if (tid == 0u) {\n"
        "    float4 ra = make_float4(sw_fadd_rn(tr_a_s[0u].x, tr_a_c[0u].x), sw_fadd_rn(tr_a_s[0u].y, tr_a_c[0u].y),\n"
        "                            sw_fadd_rn(tr_a_s[0u].z, tr_a_c[0u].z), sw_fadd_rn(tr_a_s[0u].w, tr_a_c[0u].w));\n"
        "    float4 rb = make_float4(sw_fadd_rn(tr_b[0u].x, tr_b_c[0u].x), sw_fadd_rn(tr_b[0u].y, tr_b_c[0u].y), tr_b[0u].z, tr_b[0u].w);\n"
        "    float4 rc = tr_c[0u]; uint4 ru = tr_u[0u];\n"
        "    telemetry_out[0u] = sw_f2u(ra.x); telemetry_out[1u] = sw_f2u(ra.y);\n"
        "    telemetry_out[2u] = sw_f2u(ra.z); telemetry_out[3u] = sw_f2u(ra.w);\n"
        "    telemetry_out[4u] = sw_f2u(rb.x); telemetry_out[5u] = sw_f2u(rb.y);\n"
        "    telemetry_out[6u] = sw_f2u(rb.z); telemetry_out[7u] = sw_f2u(rb.w);\n"
        "    telemetry_out[8u] = sw_f2u(rc.x); telemetry_out[9u] = sw_f2u(rc.y);\n"
        "    telemetry_out[10u] = sw_f2u(rc.z); telemetry_out[11u] = sw_f2u(rc.w);\n"
        "    telemetry_out[12u] = ru.x; telemetry_out[13u] = ru.y;\n"
        "    telemetry_out[14u] = ru.z; telemetry_out[15u] = ru.w;\n"
        "  }\n"
        "}\n"
    );

    return out->oom ? EWGSL_ERR_ALLOC : EWGSL_OK;
}

/* ============================================================================
 * Backend 4: Vulkan 1.3 GLSL 450 / SPIR-V (`f32` + native `fp64`)
 * ========================================================================== */

static void sw_emit_glsl_fp64_math(EshkolWgslBuf* out) {
    swbuf_cat(out,
        "double sw_exp_f64(double x) {\n"
        "  double xc = clamp(x, -60.0lf, 40.0lf);\n"
        "  double kf = floor(xc * 1.4426950408889634lf + 0.5lf);\n"
        "  double r = xc - kf * 0.6931471805599453lf;\n"
        "  double p = 1.0lf + r * (1.0lf + r * (0.5lf + r * (0.16666666666666666lf +\n"
        "             r * (0.041666666666666664lf + r * (0.008333333333333333lf +\n"
        "             r * (0.001388888888888889lf + r * (0.0001984126984126984lf +\n"
        "             r * (2.48015873015873e-5lf + r * (2.755731922398589e-6lf +\n"
        "             r * (2.755731922398589e-7lf + r * 2.505210838544172e-8lf))))))))));\n"
        "  int ki = int(kf);\n"
        "  double sc = packDouble2x32(uvec2(0u, uint(clamp(ki + 1023, 1, 2046)) << 20u));\n"
        "  return p * sc;\n"
        "}\n"
        "double sw_log_f64(double x) {\n"
        "  if (!(x > 0.0lf)) return -1.0e300lf;\n"
        "  uvec2 bits = unpackDouble2x32(x);\n"
        "  int e = int((bits.y >> 20u) & 0x7FFu) - 1023;\n"
        "  double m = packDouble2x32(uvec2(bits.x, (bits.y & 0x000FFFFFu) | 0x3FF00000u));\n"
        "  if (m > 1.4142135623730951lf) { m *= 0.5lf; e += 1; }\n"
        "  double t = (m - 1.0lf) / (m + 1.0lf); double t2 = t * t;\n"
        "  double poly = 2.0lf * t * (1.0lf + t2 * (0.3333333333333333lf + t2 * (0.2lf +\n"
        "                t2 * (0.14285714285714285lf + t2 * (0.1111111111111111lf +\n"
        "                t2 * (0.09090909090909091lf + t2 * 0.07692307692307693lf))))));\n"
        "  return poly + double(e) * 0.6931471805599453lf;\n"
        "}\n"
        "double sw_pow_f64(double x, double y) {\n"
        "  if (y == 0.0lf) return 1.0lf;\n"
        "  if (y == trunc(y) && abs(y) <= 64.0lf) {\n"
        "    int n = int(abs(y)); double b = (y < 0.0lf) ? (1.0lf / x) : x; double r = 1.0lf;\n"
        "    for (int i = 0; i < 7; ++i) { if ((n & 1) != 0) r *= b; n >>= 1; if (n == 0) break; b *= b; }\n"
        "    return r;\n"
        "  }\n"
        "  return sw_exp_f64(y * sw_log_f64(max(abs(x), 1.0e-300lf)));\n"
        "}\n"
        "double sw_sin_f64(double x) {\n"
        "  double k = floor(x * 0.15915494309189535lf + 0.5lf), r = x - k * 6.283185307179586lf, r2 = r * r;\n"
        "  return r * (1.0lf - r2 * (0.16666666666666666lf - r2 * (0.008333333333333333lf -\n"
        "         r2 * (0.0001984126984126984lf - r2 * (2.7557319223985893e-6lf - r2 * 2.505210838544172e-8lf)))));\n"
        "}\n"
        "double sw_cos_f64(double x) {\n"
        "  double k = floor(x * 0.15915494309189535lf + 0.5lf), r = x - k * 6.283185307179586lf, r2 = r * r;\n"
        "  return 1.0lf - r2 * (0.5lf - r2 * (0.041666666666666664lf -\n"
        "         r2 * (0.001388888888888889lf - r2 * (2.48015873015873e-5lf - r2 * 2.755731922398589e-7lf))));\n"
        "}\n"
    );
}

static void sw_emit_glsl_preamble(EshkolWgslBuf* out, int use_f64) {
    swbuf_cat(out, "#version 450\n");
    if (use_f64) swbuf_cat(out, "#extension GL_ARB_gpu_shader_fp64 : require\n");
    swbuf_cat(out,
        "layout(std140, set = 0, binding = 0) uniform SwParams {\n"
        "  uvec4 u0;\n"
        "  vec4 u1; vec4 u2; vec4 u3; vec4 u4; vec4 u5; vec4 u6;\n"
        "  uvec4 u7;\n"
        "} sw;\n"
        "const float SW_M_NA   = 0.02298977;\n"
        "const float SW_M_H2O  = 0.01801528;\n"
        "const float SW_M_NAOH = 0.03999711;\n"
        "const float SW_M_H2   = 0.00201588;\n"
        "const float SW_M_RXN  = 0.08201010;\n"
        "const float SW_R_H2   = 0.024580875;\n"
        "const float SW_RATIO_NA_W = SW_M_NA / SW_M_H2O;\n"
        "const float SW_RATIO_W_NA = SW_M_H2O / SW_M_NA;\n"
        "const float SW_CP_NA   = 1230.0;\n"
        "const float SW_CP_H2O  = 4184.0;\n"
        "const float SW_CP_NAOH = 1490.0;\n"
        "const float SW_CP_H2   = 14304.0;\n"
        "const float SW_T_IGN_H2_DEFAULT = 820.0;\n"
        "const float SW_H2_LHV  = 1.2e8;\n"
        "float sw_t_ign_h2(uint u7_y) {\n"
        "  if (u7_y == 0u) return SW_T_IGN_H2_DEFAULT;\n"
        "  float t = uintBitsToFloat(u7_y);\n"
        "  return (t >= 300.0 && t <= 4000.0) ? t : SW_T_IGN_H2_DEFAULT;\n"
        "}\n"
        "float sw_pow_safe(float x, float y) {\n"
        "  if (x < 0.0) {\n"
        "    float yr = round(y);\n"
        "    if (abs(y - yr) < 1.0e-5) {\n"
        "      float p = pow(abs(x), yr);\n"
        "      return ((int(yr) & 1) != 0) ? -p : p;\n"
        "    }\n"
        "    return pow(max(abs(x), 1.0e-30), y);\n"
        "  }\n"
        "  return pow(max(x, 0.0), y);\n"
        "}\n"
        "bool sw_is_nonfinite(float x) { return (floatBitsToUint(x) & 0x7F800000u) == 0x7F800000u; }\n"
        "float sw_species_cp(vec4 sp) { return max(1.0e-6, sp.x * SW_CP_NA + sp.y * SW_CP_H2O + sp.z * SW_CP_NAOH + sp.w * SW_CP_H2); }\n"
        "vec3 sw_bspline_w(float f) { float a = 1.5 - f, b = f - 1.0, c = f - 0.5; return vec3(0.5*a*a, 0.75 - b*b, 0.5*c*c); }\n"
    );
    if (use_f64) {
        swbuf_cat(out,
            "const double SW_M_NA_D   = 0.02298977lf;\n"
            "const double SW_M_H2O_D  = 0.01801528lf;\n"
            "const double SW_M_NAOH_D = 0.03999711lf;\n"
            "const double SW_M_H2_D   = 0.00201588lf;\n"
            "const double SW_M_RXN_D  = 2.0lf * SW_M_NA_D + 2.0lf * SW_M_H2O_D;\n"
            "const double SW_R_H2_D   = SW_M_H2_D / (2.0lf * SW_M_NAOH_D + SW_M_H2_D);\n"
            "double sw_species_cp_f64(double na, double w, double oh, double h2) {\n"
            "  return max(1.0e-6lf, na * 1230.0lf + w * 4184.0lf + oh * 1490.0lf + h2 * 14304.0lf);\n"
            "}\n"
        );
    }
}

static EshkolWgslStatus sw_emit_glsl_laws(const EshkolSwKernelSpec* spec, EshkolWgslBuf* out, int use_f64) {
    EshkolWgslStatus st = EWGSL_OK;
    const char* ty = use_f64 ? "double" : "float";
    if (use_f64) sw_emit_glsl_fp64_math(out);

    swbuf_fmt(out, "%s sw_arrhenius_rate(%s T_k, %s A_rxn, %s Ea_R) { return ", ty, ty, ty, ty);
    st = sw_emit_glsl_expr(spec->arrhenius_rate_expr, use_f64, out);
    if (st != EWGSL_OK) return st;

    swbuf_fmt(out, "; }\n%s sw_water_tait_pressure(%s J, %s K_w) { return ", ty, ty, ty);
    st = sw_emit_glsl_expr(spec->water_tait_expr, use_f64, out);
    if (st != EWGSL_OK) return st;

    swbuf_fmt(out, "; }\n%s sw_sodium_iso_pressure(%s J, %s K_na) { return ", ty, ty, ty);
    st = sw_emit_glsl_expr(spec->sodium_iso_expr, use_f64, out);
    if (st != EWGSL_OK) return st;

    swbuf_fmt(out, "; }\n%s sw_sodium_iso_dp_dj(%s J, %s K_na) { return ", ty, ty, ty);
    st = sw_emit_glsl_expr(spec->sodium_iso_dp_dj_expr, use_f64, out);
    if (st != EWGSL_OK) return st;

    swbuf_fmt(out, "; }\n%s sw_gas_ideal_pressure(%s rho_g, %s R_spec, %s T_k) { return ", ty, ty, ty, ty);
    st = sw_emit_glsl_expr(spec->gas_ideal_expr, use_f64, out);
    if (st != EWGSL_OK) return st;

    swbuf_fmt(out, "; }\n%s sw_gas_ideal_dp_drho(%s rho_g, %s R_spec, %s T_k) { return ", ty, ty, ty, ty);
    st = sw_emit_glsl_expr(spec->gas_ideal_dp_drho_expr, use_f64, out);
    if (st != EWGSL_OK) return st;

    swbuf_fmt(out, "; }\n%s sw_thermal_diffusivity(%s k_th, %s rho, %s cp) { return ", ty, ty, ty, ty);
    st = sw_emit_glsl_expr(spec->thermal_diff_expr, use_f64, out);
    if (st != EWGSL_OK) return st;

    swbuf_fmt(out, "; }\n%s sw_h2_flare_rate(%s T_k, %s T_ign, %s A_flare) { return ", ty, ty, ty, ty);
    st = sw_emit_glsl_expr(spec->h2_flare_expr, use_f64, out);
    if (st != EWGSL_OK) return st;

    swbuf_cat(out, "; }\n");
    return out->oom ? EWGSL_ERR_ALLOC : EWGSL_OK;
}

static void sw_emit_glsl_corner_struct(EshkolWgslBuf* out, int use_f64) {
    if (use_f64) {
        swbuf_cat(out, "struct SwCorner { double px; double py; double pz; double m; double eth; double cp; float h2; float st; };\n");
    } else {
        swbuf_cat(out, "struct SwCorner { float px; float py; float pz; float m; float eth; float cp; float h2; float st; };\n");
    }
}

EshkolWgslStatus eshkol_emit_sw_vulkan_glsl(const EshkolSwKernelSpec* spec, EshkolWgslBuf* out) {
    if (!sw_spec_valid(spec) || !out) return EWGSL_ERR_INVALID_ARG;
    const int use_f64 = (spec->precision == ESW_PREC_SF64);
    const int do_sort = spec->enable_cell_sort ? 1 : 0;
    EshkolWgslStatus st = EWGSL_OK;

    /* Module 0: sw_cell_clear */
    swbuf_cat(out, "// === MODULE: vulkan_sw_cell_clear ===\n");
    sw_emit_glsl_preamble(out, use_f64);
    swbuf_cat(out,
        "layout(local_size_x = 64, local_size_y = 1, local_size_z = 1) in;\n"
        "layout(std430, set = 0, binding = 1) writeonly buffer CntBuf { uint cell_counts[]; };\n"
        "layout(std430, set = 0, binding = 2) writeonly buffer MetaBuf { uint active_meta[]; };\n"
        "layout(std430, set = 0, binding = 3) writeonly buffer AidBuf { uint cell_active_id[]; };\n"
        "layout(std430, set = 0, binding = 4) writeonly buffer PidxBuf { uint sorted_pidx[]; };\n"
        "void main() {\n"
        "  uint i = gl_GlobalInvocationID.x, gn = min(sw.u0.z, 32u), n_grid = gn * gn * gn, cap = sw.u0.x;\n"
        "  if (i == 0u) { active_meta[0u] = 0u; active_meta[1u] = 1u; active_meta[2u] = 1u; active_meta[3u] = 0u; }\n"
        "  if (i < n_grid) { cell_counts[i] = 0u; cell_active_id[i] = 0xffffffffu; }\n"
        "  if (i < cap) sorted_pidx[i] = 0xffffffffu;\n"
        "}\n\n"
    );

    /* Module 1: sw_cell_count */
    swbuf_cat(out, "// === MODULE: vulkan_sw_cell_count ===\n");
    sw_emit_glsl_preamble(out, use_f64);
    swbuf_cat(out,
        "layout(local_size_x = 64, local_size_y = 1, local_size_z = 1) in;\n"
        "layout(std430, set = 0, binding = 1) readonly buffer SoaBuf { vec4 p_soa[]; };\n"
        "layout(std430, set = 0, binding = 2) buffer CntBuf { uint cell_counts[]; };\n"
        "layout(std430, set = 0, binding = 3) buffer MetaBuf { uint active_meta[]; };\n"
        "void main() {\n"
        "  uint pi = gl_GlobalInvocationID.x, gn = min(sw.u0.z, 32u);\n"
        "  if (pi >= sw.u0.x || gn < 4u) return;\n"
        "  vec4 pm = p_soa[pi]; if (pm.w <= 0.0) return;\n"
        "  float inv_dx = sw.u1.z;\n"
        "  vec3 gp = clamp(pm.xyz * inv_dx, vec3(1.1), vec3(float(gn) - 2.1));\n"
        "  uvec3 b = uvec3(clamp(ivec3(floor(gp - vec3(0.5))), ivec3(0), ivec3(int(gn) - 3)));\n"
        "  uint cid = (b.z * gn + b.y) * gn + b.x;\n"
        "  uint prev = atomicAdd(cell_counts[cid], 1u);\n"
        "  if (prev == 256u) atomicOr(active_meta[3u], 1u);\n"
        "}\n\n"
    );

    /* Module 2: sw_scan_blocks */
    swbuf_cat(out, "// === MODULE: vulkan_sw_scan_blocks ===\n");
    sw_emit_glsl_preamble(out, use_f64);
    swbuf_cat(out,
        "layout(local_size_x = 256, local_size_y = 1, local_size_z = 1) in;\n"
        "layout(std430, set = 0, binding = 1) readonly buffer CntBuf { uint cell_counts[]; };\n"
        "layout(std430, set = 0, binding = 2) writeonly buffer OffBuf { uint cell_offsets[]; };\n"
        "layout(std430, set = 0, binding = 3) writeonly buffer AidBuf { uint cell_active_id[]; };\n"
        "layout(std430, set = 0, binding = 4) writeonly buffer SumBuf { uint block_sums[]; };\n"
        "shared uint scan_p[256], scan_a[256], grp_p[32], grp_a[32];\n"
        "void main() {\n"
        "  uint tid = gl_LocalInvocationID.x, gn = min(sw.u0.z, 32u), n = gn * gn * gn;\n"
        "  uint nb = min((n + 511u) / 512u, 64u), base = gl_WorkGroupID.x * 512u;\n"
        "  if (gl_WorkGroupID.x >= nb) return;\n"
        "  uint i0 = base + tid * 2u, i1 = i0 + 1u;\n"
        "  uint c0 = (i0 < n) ? cell_counts[i0] : 0u, c1 = (i1 < n) ? cell_counts[i1] : 0u;\n"
        "  uint a0 = (c0 > 0u) ? 1u : 0u, a1 = (c1 > 0u) ? 1u : 0u;\n"
        "  scan_p[tid] = c0 + c1; scan_a[tid] = a0 + a1;\n"
        "  memoryBarrierShared(); barrier();\n"
        "  if (tid < 32u) {\n"
        "    uint rp = 0u, ra = 0u, gb = tid * 8u;\n"
        "    for (uint k = 0u; k < 8u; ++k) {\n"
        "      uint vp = scan_p[gb + k]; scan_p[gb + k] = rp; rp += vp;\n"
        "      uint va = scan_a[gb + k]; scan_a[gb + k] = ra; ra += va;\n"
        "    }\n"
        "    grp_p[tid] = rp; grp_a[tid] = ra;\n"
        "  }\n"
        "  memoryBarrierShared(); barrier();\n"
        "  if (tid == 0u) {\n"
        "    uint tp = 0u, ta = 0u;\n"
        "    for (uint g = 0u; g < 32u; ++g) {\n"
        "      uint vp = grp_p[g]; grp_p[g] = tp; tp += vp;\n"
        "      uint va = grp_a[g]; grp_a[g] = ta; ta += va;\n"
        "    }\n"
        "    block_sums[gl_WorkGroupID.x] = tp; block_sums[nb + gl_WorkGroupID.x] = ta;\n"
        "  }\n"
        "  memoryBarrierShared(); barrier();\n"
        "  uint op = grp_p[tid >> 3u] + scan_p[tid], oa = grp_a[tid >> 3u] + scan_a[tid];\n"
        "  if (i0 < n) { cell_offsets[i0] = op; cell_active_id[i0] = (a0 > 0u) ? oa : 0xffffffffu; }\n"
        "  if (i1 < n) { cell_offsets[i1] = op + c0; cell_active_id[i1] = (a1 > 0u) ? (oa + a0) : 0xffffffffu; }\n"
        "}\n\n"
    );

    /* Module 3: sw_scan_tops */
    swbuf_cat(out, "// === MODULE: vulkan_sw_scan_tops ===\n");
    sw_emit_glsl_preamble(out, use_f64);
    swbuf_cat(out,
        "layout(local_size_x = 128, local_size_y = 1, local_size_z = 1) in;\n"
        "layout(std430, set = 0, binding = 1) readonly buffer CntBuf { uint cell_counts[]; };\n"
        "layout(std430, set = 0, binding = 2) readonly buffer SumBuf { uint block_sums[]; };\n"
        "layout(std430, set = 0, binding = 3) buffer OffBuf { uint cell_offsets[]; };\n"
        "layout(std430, set = 0, binding = 4) writeonly buffer CurBuf { uint cell_cursors[]; };\n"
        "layout(std430, set = 0, binding = 5) buffer AidBuf { uint cell_active_id[]; };\n"
        "layout(std430, set = 0, binding = 6) writeonly buffer CidBuf { uint active_cids[]; };\n"
        "layout(std430, set = 0, binding = 7) writeonly buffer MetaBuf { uint active_meta[]; };\n"
        "shared uint top_p[64], top_a[64], top_total_active;\n"
        "void main() {\n"
        "  uint tid = gl_LocalInvocationID.x, gn = min(sw.u0.z, 32u), n = gn * gn * gn, nb = min((n + 511u) / 512u, 64u);\n"
        "  if (tid < nb && tid < 64u) top_p[tid] = block_sums[tid];\n"
        "  if (tid >= 64u && (tid - 64u) < nb) top_a[tid - 64u] = block_sums[nb + (tid - 64u)];\n"
        "  memoryBarrierShared(); barrier();\n"
        "  if (tid == 0u) { uint sp = 0u; for (uint b = 0u; b < nb; ++b) { uint v = top_p[b]; top_p[b] = sp; sp += v; } }\n"
        "  if (tid == 1u) { uint sa = 0u; for (uint b = 0u; b < nb; ++b) { uint v = top_a[b]; top_a[b] = sa; sa += v; } top_total_active = sa; }\n"
        "  memoryBarrierShared(); barrier();\n"
        "  if (gl_WorkGroupID.x == 0u && tid == 0u) { active_meta[0u] = top_total_active; active_meta[1u] = 1u; active_meta[2u] = 1u; }\n"
        "  if (gl_WorkGroupID.x >= nb) return;\n"
        "  uint p_add = top_p[gl_WorkGroupID.x], a_add = top_a[gl_WorkGroupID.x], base = gl_WorkGroupID.x * 512u;\n"
        "  for (uint k = 0u; k < 4u; ++k) {\n"
        "    uint idx = base + tid + k * 128u;\n"
        "    if (idx < n) {\n"
        "      uint off = cell_offsets[idx] + p_add;\n"
        "      cell_offsets[idx] = off; cell_cursors[idx] = off;\n"
        "      if (cell_counts[idx] > 0u) {\n"
        "        uint aid = cell_active_id[idx] + a_add;\n"
        "        cell_active_id[idx] = aid;\n"
        "        if (aid < uint(active_cids.length())) active_cids[aid] = idx;\n"
        "      }\n"
        "    }\n"
        "  }\n"
        "}\n\n"
    );

    /* Module 4: sw_scatter_sort */
    swbuf_cat(out, "// === MODULE: vulkan_sw_scatter_sort ===\n");
    sw_emit_glsl_preamble(out, use_f64);
    swbuf_cat(out,
        "layout(local_size_x = 64, local_size_y = 1, local_size_z = 1) in;\n"
        "layout(std430, set = 0, binding = 1) readonly buffer SoaBuf { vec4 p_soa[]; };\n"
        "layout(std430, set = 0, binding = 2) buffer CurBuf { uint cell_cursors[]; };\n"
        "layout(std430, set = 0, binding = 3) writeonly buffer PidxBuf { uint sorted_pidx[]; };\n"
        "void main() {\n"
        "  uint pi = gl_GlobalInvocationID.x, cap = sw.u0.x, gn = min(sw.u0.z, 32u);\n"
        "  if (pi >= cap || gn < 4u) return;\n"
        "  vec4 pm = p_soa[pi]; if (pm.w <= 0.0) return;\n"
        "  float inv_dx = sw.u1.z;\n"
        "  vec3 gp = clamp(pm.xyz * inv_dx, vec3(1.1), vec3(float(gn) - 2.1));\n"
        "  uvec3 b = uvec3(clamp(ivec3(floor(gp - vec3(0.5))), ivec3(0), ivec3(int(gn) - 3)));\n"
        "  uint cid = (b.z * gn + b.y) * gn + b.x;\n"
        "  uint slot = atomicAdd(cell_cursors[cid], 1u);\n"
        "  if (slot < cap) sorted_pidx[slot] = pi;\n"
        "}\n\n"
    );

    /* Module 5: sw_overflow_sort (workgroup-parallel SRAM-tiled Batcher odd-even mergesort) */
    swbuf_cat(out, "// === MODULE: vulkan_sw_overflow_sort ===\n");
    sw_emit_glsl_preamble(out, use_f64);
    swbuf_cat(out,
        "layout(local_size_x = 64, local_size_y = 1, local_size_z = 1) in;\n"
        "layout(std430, set = 0, binding = 1) readonly buffer MetaBuf { uint active_meta[]; };\n"
        "layout(std430, set = 0, binding = 2) readonly buffer CidBuf { uint active_cids[]; };\n"
        "layout(std430, set = 0, binding = 3) readonly buffer OffBuf { uint cell_offsets[]; };\n"
        "layout(std430, set = 0, binding = 4) readonly buffer CntBuf { uint cell_counts[]; };\n"
        "layout(std430, set = 0, binding = 5) buffer PidxBuf { uint sorted_pidx[]; };\n"
        "shared uint sh_ovf_sort[256];\n"
        "void main() {\n"
        "  if (active_meta[3u] == 0u) return;\n"
        "  uint n_act = active_meta[0u], cap = sw.u0.x, tid = gl_LocalInvocationID.x;\n"
    );
    if (do_sort) {
        swbuf_cat(out,
            "  for (uint aid = gl_WorkGroupID.x; aid < n_act; aid += gl_NumWorkGroups.x) {\n"
            "    uint cid = active_cids[aid], start = cell_offsets[cid], cnt = cell_counts[cid];\n"
            "    if (cnt <= 256u || start > cap || cnt > cap - start) continue;\n"
            "    for (uint tb = 0u; tb < cnt; tb += 256u) {\n"
            "      uint tlen = min(256u, cnt - tb);\n"
            "      for (uint l = tid; l < 256u; l += 64u) sh_ovf_sort[l] = (l < tlen) ? sorted_pidx[start + tb + l] : 0xffffffffu;\n"
            "      memoryBarrierShared(); barrier();\n"
            "      for (uint k = 2u; k <= 256u; k <<= 1u) {\n"
            "        for (uint j = k >> 1u; j > 0u; j >>= 1u) {\n"
            "          uint lo_m = j - 1u;\n"
            "          for (uint p = tid; p < 128u; p += 64u) {\n"
            "            uint i0 = ((p & ~lo_m) << 1u) | (p & lo_m), i1 = i0 | j;\n"
            "            uint v0 = sh_ovf_sort[i0], v1 = sh_ovf_sort[i1]; bool asc = ((i0 & k) == 0u);\n"
            "            if ((asc && v0 > v1) || (!asc && v0 < v1)) { sh_ovf_sort[i0] = v1; sh_ovf_sort[i1] = v0; }\n"
            "          }\n"
            "          memoryBarrierShared(); barrier();\n"
            "        }\n"
            "      }\n"
            "      for (uint l = tid; l < tlen; l += 64u) sorted_pidx[start + tb + l] = sh_ovf_sort[l];\n"
            "      memoryBarrierBuffer(); barrier();\n"
            "    }\n"
            "    uint n_pad = 256u; while (n_pad < cnt) n_pad <<= 1u;\n"
            "    for (uint p = 256u; p < n_pad; p <<= 1u) {\n"
            "      for (uint k = p; k >= 1u; k >>= 1u) {\n"
            "        uint j_lo = (k == p) ? 0u : k, j_hi = cnt - k, k2 = k << 1u;\n"
            "        for (uint j = j_lo + tid * k2; j < j_hi; j += 64u * k2) {\n"
            "          for (uint ii = 0u; ii < k; ++ii) {\n"
            "            uint idx = j + ii; if (idx + k >= cnt) break;\n"
            "            if ((idx / (p << 1u)) == ((idx + k) / (p << 1u))) {\n"
            "              uint a = sorted_pidx[start + idx], b = sorted_pidx[start + idx + k];\n"
            "              if (a > b) { sorted_pidx[start + idx] = b; sorted_pidx[start + idx + k] = a; }\n"
            "            }\n"
            "          }\n"
            "        }\n"
            "        memoryBarrierBuffer(); barrier();\n"
            "      }\n"
            "    }\n"
            "  }\n"
        );
    }
    swbuf_cat(out, "}\n\n");

    /* Module 6: sw_cell_reduce_p2g_react */
    swbuf_cat(out, "// === MODULE: vulkan_sw_cell_reduce_p2g_react ===\n");
    sw_emit_glsl_preamble(out, use_f64);
    st = sw_emit_glsl_laws(spec, out, use_f64);
    if (st != EWGSL_OK) return st;
    sw_emit_glsl_corner_struct(out, use_f64);
    swbuf_cat(out,
        "layout(local_size_x = 32, local_size_y = 1, local_size_z = 1) in;\n"
        "layout(std430, set = 0, binding = 1) readonly buffer CidBuf { uint active_cids[]; };\n"
        "layout(std430, set = 0, binding = 2) readonly buffer OffBuf { uint cell_offsets[]; };\n"
        "layout(std430, set = 0, binding = 3) readonly buffer CntBuf { uint cell_counts[]; };\n"
        "layout(std430, set = 0, binding = 4) readonly buffer PidxBuf { uint sorted_pidx[]; };\n"
        "layout(std430, set = 0, binding = 5) readonly buffer SoaBuf { vec4 p_soa[]; };\n"
        "layout(std430, set = 0, binding = 6) writeonly buffer CornerBuf { SwCorner cell_corners[]; };\n"
        "layout(std430, set = 0, binding = 7) writeonly buffer ChemBuf { vec4 cell_chem[]; };\n"
        "shared uvec4 sh_cid_span;\n"
        "shared vec4 sh_rxn, sh_fpos_m[32], sh_mv_eth[32], sh_a0_cp[32], sh_a1_h2[32], sh_a2_st[32];\n"
        "shared uint sh_pidx[256];\n"
    );
    if (use_f64) {
        swbuf_cat(out, "shared dvec4 sh_red0[32]; shared dvec2 sh_red1[32]; shared float sh_tmax[32];\n");
    } else {
        swbuf_cat(out, "shared vec4 sh_red0_s[32], sh_red0_c[32], sh_red1_s[32], sh_red1_c[32];\n");
    }
    swbuf_cat(out,
        "void main() {\n"
        "  uint aid = gl_WorkGroupID.x, tid = gl_LocalInvocationID.x;\n"
        "  if (tid == 0u) { uint c0 = active_cids[aid]; sh_cid_span = uvec4(c0, cell_offsets[c0], cell_counts[c0], 0u); }\n"
        "  memoryBarrierShared(); barrier();\n"
        "  uint cid = sh_cid_span.x, start = sh_cid_span.y, cnt = sh_cid_span.z;\n"
        "  uint cap = sw.u0.x, gn = min(sw.u0.z, 32u), flags = sw.u0.w;\n"
        "  if (cnt == 0u || gn < 4u) return;\n"
        "  bool use_sram = (cnt <= 256u) && (start <= cap) && (cnt <= cap - start);\n"
        "  if (use_sram) {\n"
        "    uint n_pad = 1u; while (n_pad < cnt) n_pad <<= 1u;\n"
        "    for (uint idx = tid; idx < n_pad; idx += 32u) sh_pidx[idx] = (idx < cnt) ? sorted_pidx[start + idx] : 0xffffffffu;\n"
        "    memoryBarrierShared(); barrier();\n"
    );
    if (do_sort) {
        swbuf_cat(out,
            "    if (cnt > 1u) {\n"
            "      for (uint k = 2u; k <= n_pad; k <<= 1u) {\n"
            "        for (uint j = k >> 1u; j > 0u; j >>= 1u) {\n"
            "          uint lo_mask = j - 1u;\n"
            "          for (uint p = tid; p < (n_pad >> 1u); p += 32u) {\n"
            "            uint idx = ((p & ~lo_mask) << 1u) | (p & lo_mask), ixj = idx | j;\n"
            "            uint vi = sh_pidx[idx], vj = sh_pidx[ixj]; bool asc = ((idx & k) == 0u);\n"
            "            if ((asc && vi > vj) || (!asc && vi < vj)) { sh_pidx[idx] = vj; sh_pidx[ixj] = vi; }\n"
            "          }\n"
            "          memoryBarrierShared(); barrier();\n"
            "        }\n"
            "      }\n"
            "    }\n"
        );
    }
    swbuf_cat(out, "  }\n");
    if (use_f64) {
        swbuf_cat(out,
            "  dvec4 sp_sum = dvec4(0.0lf); double c_sum = 0.0lf, eth_sum = 0.0lf; float tmax_c = 0.0;\n"
            "  for (uint base = 0u; base < cnt; base += 32u) {\n"
            "    if (base + tid < cnt) {\n"
            "      uint pi = use_sram ? sh_pidx[base + tid] : ((start + base + tid < cap) ? sorted_pidx[start + base + tid] : cap);\n"
            "      if (pi < cap) {\n"
            "        vec4 sp = p_soa[2u*cap + pi]; float T_p = p_soa[cap + pi].w;\n"
            "        dvec4 spd = dvec4(double(sp.x), double(sp.y), double(sp.z), double(sp.w));\n"
            "        double cp_p = sw_species_cp_f64(spd.x, spd.y, spd.z, spd.w);\n"
            "        sp_sum += spd; c_sum += cp_p; eth_sum += cp_p * double(T_p); tmax_c = max(tmax_c, T_p);\n"
            "      }\n"
            "    }\n"
            "  }\n"
            "  sh_red0[tid] = sp_sum; sh_red1[tid] = dvec2(c_sum, eth_sum); sh_tmax[tid] = tmax_c;\n"
            "  memoryBarrierShared(); barrier();\n"
            "  for (uint s = 16u; s > 0u; s >>= 1u) {\n"
            "    if (tid < s) { sh_red0[tid] += sh_red0[tid + s]; sh_red1[tid] += sh_red1[tid + s]; sh_tmax[tid] = max(sh_tmax[tid], sh_tmax[tid + s]); }\n"
            "    memoryBarrierShared(); barrier();\n"
            "  }\n"
            "  float dt = sw.u1.x;\n"
            "  if (tid == 0u) {\n"
            "    dvec4 M_sp = sh_red0[0u]; double M_Na = M_sp.x, M_H2O = M_sp.y, M_NaOH = M_sp.z, M_H2 = M_sp.w;\n"
            "    double M_tot = M_Na + M_H2O + M_NaOH + M_H2, C_cell = sh_red1[0u].x, E_cell = sh_red1[0u].y;\n"
            "    double T_cell = (C_cell > 1.0e-6lf) ? clamp(E_cell / C_cell, 200.0lf, 4500.0lf) : double(sw.u6.x);\n"
            "    double T_rxn = clamp(0.5lf * (T_cell + max(T_cell, double(sh_tmax[0u]))), 200.0lf, 4500.0lf);\n"
            "    float f_Na = 0.0, f_H2O = 0.0, q_flare_kg = 0.0, xi = 0.0;\n"
            "    if ((flags & 4u) != 0u && M_Na > 1.0e-9lf && M_H2O > 1.0e-9lf) {\n"
            "      double k_arr = sw_arrhenius_rate(T_rxn, double(sw.u6.z) * double(sw.u2.w), double(sw.u3.x));\n"
            "      double geom = (2.0lf * min(M_Na, M_H2O)) / max(M_Na + M_H2O, 1.0e-9lf);\n"
            "      double xi_na = M_Na / (2.0lf * SW_M_NA_D), xi_w = M_H2O / (2.0lf * SW_M_H2O_D);\n"
            "      double xi_max = min(xi_na, xi_w);\n"
            "      double xi_cand = clamp(xi_max * k_arr * geom * double(dt), 0.0lf, 0.5lf * xi_max);\n"
            "      double f_na_c = min(0.5lf, (2.0lf * SW_M_NA_D * xi_cand) / M_Na);\n"
            "      double f_w_c = min(0.5lf, (2.0lf * SW_M_H2O_D * xi_cand) / M_H2O);\n"
            "      if (f_na_c >= 1.0e-5lf && f_w_c >= 1.0e-5lf) {\n"
            "        if (xi_na <= xi_w) {\n"
            "          f_Na = float(f_na_c);\n"
            "          double xi_q = (double(f_Na) * M_Na) / (2.0lf * SW_M_NA_D);\n"
            "          f_H2O = float(min(0.5lf, (2.0lf * SW_M_H2O_D * xi_q) / M_H2O));\n"
            "          xi = float(xi_q);\n"
            "        } else {\n"
            "          f_H2O = float(f_w_c);\n"
            "          double xi_q = (double(f_H2O) * M_H2O) / (2.0lf * SW_M_H2O_D);\n"
            "          f_Na = float(min(0.5lf, (2.0lf * SW_M_NA_D * xi_q) / M_Na));\n"
            "          xi = float(xi_q);\n"
            "        }\n"
            "      }\n"
            "    }\n"
            "    double t_ign = double(sw_t_ign_h2(sw.u7.y));\n"
            "    if ((flags & 1u) != 0u && T_rxn > t_ign && M_H2 > 1.0e-9lf && (M_Na + M_H2O) < 0.35lf * M_tot) {\n"
            "      q_flare_kg = float(sw_h2_flare_rate(T_rxn, t_ign, 1.0lf) * 2.5e6lf * double(dt));\n"
            "    }\n"
            "    vec4 rxn_v = vec4(f_Na, f_H2O, q_flare_kg, xi); sh_rxn = rxn_v;\n"
            "    if (aid < uint(cell_chem.length())) cell_chem[aid] = vec4(float(M_Na), float(M_H2O), float(T_rxn), q_flare_kg);\n"
            "  }\n"
        );
    } else {
        swbuf_cat(out,
            "  precise vec4 sp_s = vec4(0.0), sp_c = vec4(0.0);\n"
            "  precise float c_s = 0.0, c_c = 0.0, eth_s = 0.0, eth_c = 0.0; float tmax_c = 0.0;\n"
            "  for (uint base = 0u; base < cnt; base += 32u) {\n"
            "    if (base + tid < cnt) {\n"
            "      uint pi = use_sram ? sh_pidx[base + tid] : ((start + base + tid < cap) ? sorted_pidx[start + base + tid] : cap);\n"
            "      if (pi < cap) {\n"
            "        vec4 sp = p_soa[2u*cap + pi]; float T_p = p_soa[cap + pi].w;\n"
            "        float cp_p = sw_species_cp(sp), e_p = cp_p * T_p;\n"
            "        precise vec4 tsp = sp_s + sp;\n"
            "        sp_c += mix((sp - tsp) + sp_s, (sp_s - tsp) + sp, greaterThanEqual(abs(sp_s), abs(sp)));\n"
            "        sp_s = tsp;\n"
            "        precise float tc = c_s + cp_p;\n"
            "        c_c += (abs(c_s) >= abs(cp_p)) ? ((c_s - tc) + cp_p) : ((cp_p - tc) + c_s); c_s = tc;\n"
            "        precise float te = eth_s + e_p;\n"
            "        eth_c += (abs(eth_s) >= abs(e_p)) ? ((eth_s - te) + e_p) : ((e_p - te) + eth_s); eth_s = te;\n"
            "        tmax_c = max(tmax_c, T_p);\n"
            "      }\n"
            "    }\n"
            "  }\n"
            "  sh_red0_s[tid] = sp_s; sh_red0_c[tid] = sp_c;\n"
            "  sh_red1_s[tid] = vec4(c_s, eth_s, tmax_c, 0.0); sh_red1_c[tid] = vec4(c_c, eth_c, 0.0, 0.0);\n"
            "  memoryBarrierShared(); barrier();\n"
            "  for (uint s = 16u; s > 0u; s >>= 1u) {\n"
            "    if (tid < s) {\n"
            "      precise vec4 as = sh_red0_s[tid], bs = sh_red0_s[tid + s], t0 = as + bs;\n"
            "      precise vec4 d0 = mix((bs - t0) + as, (as - t0) + bs, greaterThanEqual(abs(as), abs(bs)));\n"
            "      sh_red0_s[tid] = t0; sh_red0_c[tid] = sh_red0_c[tid] + sh_red0_c[tid + s] + d0;\n"
            "      vec4 r1a = sh_red1_s[tid], r1b = sh_red1_s[tid + s], rca = sh_red1_c[tid], rcb = sh_red1_c[tid + s];\n"
            "      precise float tc = r1a.x + r1b.x, dc = (abs(r1a.x) >= abs(r1b.x)) ? ((r1a.x - tc) + r1b.x) : ((r1b.x - tc) + r1a.x);\n"
            "      precise float te = r1a.y + r1b.y, de = (abs(r1a.y) >= abs(r1b.y)) ? ((r1a.y - te) + r1b.y) : ((r1b.y - te) + r1a.y);\n"
            "      sh_red1_s[tid] = vec4(tc, te, max(r1a.z, r1b.z), 0.0);\n"
            "      sh_red1_c[tid] = vec4(rca.x + rcb.x + dc, rca.y + rcb.y + de, 0.0, 0.0);\n"
            "    }\n"
            "    memoryBarrierShared(); barrier();\n"
            "  }\n"
            "  float dt = sw.u1.x;\n"
            "  if (tid == 0u) {\n"
            "    vec4 M_sp = sh_red0_s[0u] + sh_red0_c[0u];\n"
            "    float M_Na = M_sp.x, M_H2O = M_sp.y, M_NaOH = M_sp.z, M_H2 = M_sp.w;\n"
            "    float M_tot = M_Na + M_H2O + M_NaOH + M_H2;\n"
            "    float C_cell = sh_red1_s[0u].x + sh_red1_c[0u].x, E_cell = sh_red1_s[0u].y + sh_red1_c[0u].y;\n"
            "    float T_cell = (C_cell > 1.0e-6) ? clamp(E_cell / C_cell, 200.0, 4500.0) : sw.u6.x;\n"
            "    float T_rxn = clamp(0.5 * (T_cell + max(T_cell, sh_red1_s[0u].z)), 200.0, 4500.0);\n"
            "    float f_Na = 0.0, f_H2O = 0.0, q_flare_kg = 0.0, xi = 0.0;\n"
            "    if ((flags & 4u) != 0u && M_Na > 1.0e-9 && M_H2O > 1.0e-9) {\n"
            "      float k_arr = sw_arrhenius_rate(T_rxn, sw.u6.z * sw.u2.w, sw.u3.x);\n"
            "      float geom = (2.0 * min(M_Na, M_H2O)) / max(M_Na + M_H2O, 1.0e-9);\n"
            "      float xi_na = M_Na / (2.0 * SW_M_NA), xi_w = M_H2O / (2.0 * SW_M_H2O);\n"
            "      float xi_max = min(xi_na, xi_w);\n"
            "      float xi_cand = clamp(xi_max * k_arr * geom * dt, 0.0, 0.5 * xi_max);\n"
            "      float f_na_raw = min(0.5, (2.0 * SW_M_NA * xi_cand) / M_Na);\n"
            "      float f_w_raw = min(0.5, (2.0 * SW_M_H2O * xi_cand) / M_H2O);\n"
            "      if (f_na_raw >= 1.0e-5 && f_w_raw >= 1.0e-5) {\n"
            "        if (xi_na <= xi_w) {\n"
            "          f_Na = f_na_raw; f_H2O = min(0.5, (f_Na * (M_Na / M_H2O)) * SW_RATIO_W_NA); xi = (f_Na * M_Na) / (2.0 * SW_M_NA);\n"
            "        } else {\n"
            "          f_H2O = f_w_raw; f_Na = min(0.5, (f_H2O * (M_H2O / M_Na)) * SW_RATIO_NA_W); xi = (f_H2O * M_H2O) / (2.0 * SW_M_H2O);\n"
            "        }\n"
            "      }\n"
            "    }\n"
            "    float t_ign = sw_t_ign_h2(sw.u7.y);\n"
            "    if ((flags & 1u) != 0u && T_rxn > t_ign && M_H2 > 1.0e-9 && (M_Na + M_H2O) < 0.35 * M_tot) {\n"
            "      q_flare_kg = sw_h2_flare_rate(T_rxn, t_ign, 1.0) * 2.5e6 * dt;\n"
            "    }\n"
            "    vec4 rxn_v = vec4(f_Na, f_H2O, q_flare_kg, xi); sh_rxn = rxn_v;\n"
            "    if (aid < uint(cell_chem.length())) cell_chem[aid] = vec4(M_Na, M_H2O, T_rxn, q_flare_kg);\n"
            "  }\n"
        );
    }
    swbuf_cat(out,
        "  memoryBarrierShared(); barrier();\n"
        "  vec4 rxn_info = sh_rxn;\n"
        "  uint bx = cid % gn, by = (cid / gn) % gn, bz = cid / (gn * gn);\n"
        "  float dx = sw.u1.y, inv_dx = sw.u1.z, s_dx = -4.0 * dt * inv_dx;\n"
        "  float k_na = sw.u3.z, mu_na = sw.u3.w, k_w = sw.u4.x, r_h2 = sw.u4.y, r_st = sw.u4.z, dh_rxn = sw.u3.y;\n"
        "  float cfl_v2 = (dx / max(dt, 1.0e-5)) * (dx / max(dt, 1.0e-5));\n"
        "  int a_off = int(tid % 3u), b_off = int((tid / 3u) % 3u), c_off = int(tid / 9u);\n"
        "  float fa_off = float(a_off), fb_off = float(b_off), fc_off = float(c_off);\n"
        "  float ka0 = (a_off == 1) ? 0.75 : 0.0, ka1 = (a_off == 1) ? -1.0 : 0.5, ka2 = 1.5 - 0.5 * fa_off;\n"
        "  float kb0 = (b_off == 1) ? 0.75 : 0.0, kb1 = (b_off == 1) ? -1.0 : 0.5, kb2 = 1.5 - 0.5 * fb_off;\n"
        "  float kc0 = (c_off == 1) ? 0.75 : 0.0, kc1 = (c_off == 1) ? -1.0 : 0.5, kc2 = 1.5 - 0.5 * fc_off;\n"
    );
    if (use_f64) {
        swbuf_cat(out, "  double m_acc = 0.0lf, px_acc = 0.0lf, py_acc = 0.0lf, pz_acc = 0.0lf, eth_acc = 0.0lf, cp_acc = 0.0lf;\n");
    } else {
        swbuf_cat(out, "  float m_acc = 0.0, px_acc = 0.0, py_acc = 0.0, pz_acc = 0.0, eth_acc = 0.0, cp_acc = 0.0;\n");
    }
    swbuf_cat(out,
        "  float h2_acc = 0.0, st_acc = 0.0;\n"
        "  for (uint base = 0u; base < cnt; base += 32u) {\n"
        "    uint chunk = min(32u, cnt - base);\n"
        "    if (tid < chunk) {\n"
        "      uint pi = use_sram ? sh_pidx[base + tid] : ((start + base + tid < cap) ? sorted_pidx[start + base + tid] : cap);\n"
        "      if (pi < cap) {\n"
        "        vec4 pos_m = p_soa[pi]; float mass = pos_m.w;\n"
        "        if (mass > 0.0) {\n"
        "          vec4 vel_T = p_soa[cap + pi], sp = p_soa[2u * cap + pi], ph = p_soa[3u * cap + pi];\n"
        "          vec4 f0_j = p_soa[4u * cap + pi], f1_pl = p_soa[5u * cap + pi], f2_v0 = p_soa[6u * cap + pi];\n"
        "          vec3 c0 = p_soa[7u * cap + pi].xyz, c1 = p_soa[8u * cap + pi].xyz, c2 = p_soa[9u * cap + pi].xyz;\n"
        "          float vol0 = max(1.0e-7, f2_v0.w);\n"
        "          mat3 F = mat3(f0_j.xyz, f1_pl.xyz, f2_v0.xyz);\n"
        "          float det_f = determinant(F);\n"
        "          float J = (det_f > 0.05) ? clamp(det_f, 0.45, 2.2) : 0.5;\n"
        "          float inv_m = 1.0 / mass, am = clamp(ph.x, 0.0, 1.0), av = clamp(ph.y, 0.0, 1.0);\n"
        "          float y_na_s = (sp.x * inv_m) * (1.0 - am), y_na_l = (sp.x * inv_m) * am, y_liq = (sp.y * (1.0 - av) + sp.z) * inv_m;\n"
    );
    if (use_f64) {
        swbuf_cat(out,
            "          float p_na = float(sw_sodium_iso_pressure(double(J), double(k_na)));\n"
            "          float p_w = max(0.0, float(sw_water_tait_pressure(double(J), double(k_w))));\n"
            "          float dm_inst = sp.x * rxn_info.x + sp.y * rxn_info.y;\n"
            "          float m_h2_eff = sp.w + dm_inst * SW_R_H2, m_st_eff = sp.y * av, cp_p = sw_species_cp(sp);\n"
            "          float T_eff = clamp(vel_T.w + (dm_inst / SW_M_RXN) * dh_rxn / cp_p, 200.0, 4500.0);\n"
            "          float v_cur = max(vol0 * J, 1.0e-7);\n"
            "          float p_gas_raw = float(sw_gas_ideal_pressure(double(m_h2_eff / v_cur), double(r_h2), double(T_eff))) +\n"
            "                            float(sw_gas_ideal_pressure(double(m_st_eff / v_cur), double(r_st), double(T_eff)));\n"
        );
    } else {
        swbuf_cat(out,
            "          float p_na = sw_sodium_iso_pressure(J, k_na);\n"
            "          float p_w = max(0.0, sw_water_tait_pressure(J, k_w));\n"
            "          float dm_inst = sp.x * rxn_info.x + sp.y * rxn_info.y;\n"
            "          float m_h2_eff = sp.w + dm_inst * SW_R_H2, m_st_eff = sp.y * av, cp_p = sw_species_cp(sp);\n"
            "          float T_eff = clamp(vel_T.w + (dm_inst / SW_M_RXN) * dh_rxn / cp_p, 200.0, 4500.0);\n"
            "          float v_cur = max(vol0 * J, 1.0e-7);\n"
            "          float p_gas_raw = sw_gas_ideal_pressure(m_h2_eff / v_cur, r_h2, T_eff) +\n"
            "                            sw_gas_ideal_pressure(m_st_eff / v_cur, r_st, T_eff);\n"
        );
    }
    swbuf_cat(out,
        "          float p_gas = min(max(0.0, p_gas_raw), min(3.5e5, 0.04 * (mass / vol0) * cfl_v2));\n"
        "          float p_iso = y_na_s * p_na + y_na_l * min(p_na, 0.0) - y_liq * p_w - p_gas;\n"
        "          mat3 B = F * transpose(F);\n"
        "          float gj = (y_na_s * mu_na) * pow(J, -2.0 / 3.0);\n"
        "          float p_minus = p_iso - (B[0].x + B[1].y + B[2].z) * gj * (1.0 / 3.0);\n"
        "          float mu_v = (1.0 - y_na_s) * min(k_w * dt * 0.15, 250.0);\n"
        "          float t01 = gj * B[0].y + mu_v * (c0.y + c1.x), t02 = gj * B[0].z + mu_v * (c0.z + c2.x), t12 = gj * B[1].z + mu_v * (c1.z + c2.y);\n"
        "          vec3 tau0 = vec3(p_minus + gj * B[0].x + mu_v * (2.0 * c0.x), t01, t02);\n"
        "          vec3 tau1 = vec3(t01, p_minus + gj * B[1].y + mu_v * (2.0 * c1.y), t12);\n"
        "          vec3 tau2 = vec3(t02, t12, p_minus + gj * B[2].z + mu_v * (2.0 * c2.z));\n"
        "          vec3 A0 = (mass * dx) * c0 + tau0 * (vol0 * s_dx);\n"
        "          vec3 A1 = (mass * dx) * c1 + tau1 * (vol0 * s_dx);\n"
        "          vec3 A2 = (mass * dx) * c2 + tau2 * (vol0 * s_dx);\n"
        "          vec3 gp = clamp(pos_m.xyz * inv_dx, vec3(1.1), vec3(float(gn) - 2.1));\n"
        "          sh_fpos_m[tid] = vec4(gp.x - float(bx), gp.y - float(by), gp.z - float(bz), mass);\n"
        "          sh_mv_eth[tid] = vec4(mass * vel_T.xyz, cp_p * vel_T.w);\n"
        "          sh_a0_cp[tid] = vec4(A0, cp_p); sh_a1_h2[tid] = vec4(A1, m_h2_eff); sh_a2_st[tid] = vec4(A2, m_st_eff);\n"
        "        } else { sh_fpos_m[tid] = vec4(0.0); }\n"
        "      } else { sh_fpos_m[tid] = vec4(0.0); }\n"
        "    }\n"
        "    memoryBarrierShared(); barrier();\n"
        "    if (tid < 27u) {\n"
        "      for (uint k = 0u; k < chunk; ++k) {\n"
        "        vec4 fm = sh_fpos_m[k]; float mass = fm.w; if (mass <= 0.0) continue;\n"
        "        float da = fm.x - ka2, db = fm.y - kb2, dc = fm.z - kc2;\n"
        "        float w = (ka0 + ka1 * da * da) * (kb0 + kb1 * db * db) * (kc0 + kc1 * dc * dc);\n"
        "        if (w <= 0.0) continue;\n"
        "        vec4 mv_e = sh_mv_eth[k], a0_c = sh_a0_cp[k], a1_h = sh_a1_h2[k], a2_s = sh_a2_st[k];\n"
        "        vec3 aff = mv_e.xyz + a0_c.xyz * (fa_off - fm.x) + a1_h.xyz * (fb_off - fm.y) + a2_s.xyz * (fc_off - fm.z);\n"
    );
    if (use_f64) {
        swbuf_cat(out,
            "        m_acc += double(w) * double(mass); px_acc += double(w) * double(aff.x);\n"
            "        py_acc += double(w) * double(aff.y); pz_acc += double(w) * double(aff.z);\n"
            "        eth_acc += double(w) * double(mv_e.w); cp_acc += double(w) * double(a0_c.w);\n"
        );
    } else {
        swbuf_cat(out,
            "        m_acc += w * mass; px_acc += w * aff.x; py_acc += w * aff.y; pz_acc += w * aff.z;\n"
            "        eth_acc += w * mv_e.w; cp_acc += w * a0_c.w;\n"
        );
    }
    swbuf_cat(out,
        "        h2_acc += w * a1_h.w; st_acc += w * a2_s.w;\n"
        "      }\n"
        "    }\n"
        "    memoryBarrierShared(); barrier();\n"
        "  }\n"
        "  if (tid < 27u) {\n"
        "    SwCorner c; c.px = px_acc; c.py = py_acc; c.pz = pz_acc; c.m = m_acc;\n"
        "    c.eth = eth_acc; c.cp = cp_acc; c.h2 = h2_acc; c.st = st_acc;\n"
        "    cell_corners[aid * 27u + tid] = c;\n"
        "  }\n"
        "}\n\n"
    );

    /* Module 6b: sw_cell_face_react (5 storage buffers, local_size_x = 64, once per active cell) */
    swbuf_cat(out, "// === MODULE: vulkan_sw_cell_face_react ===\n");
    sw_emit_glsl_preamble(out, use_f64);
    st = sw_emit_glsl_laws(spec, out, use_f64);
    if (st != EWGSL_OK) return st;
    if (use_f64) {
        swbuf_cat(out,
            "double sw_eval_intra_rxn_f64(double M_Na, double M_H2O, double T_rxn, double A_eff, double Ea_R, double dt) {\n"
            "  if (!(M_Na > 1.0e-9lf) || !(M_H2O > 1.0e-9lf)) return 0.0lf;\n"
            "  double k_arr = sw_arrhenius_rate(T_rxn, A_eff, Ea_R);\n"
            "  double geom = (2.0lf * min(M_Na, M_H2O)) / max(M_Na + M_H2O, 1.0e-9lf);\n"
            "  double xi_na = M_Na / (2.0lf * SW_M_NA_D), xi_w = M_H2O / (2.0lf * SW_M_H2O_D);\n"
            "  double xi_max = min(xi_na, xi_w);\n"
            "  double xi_cand = clamp(xi_max * k_arr * geom * dt, 0.0lf, 0.5lf * xi_max);\n"
            "  double f_na_c = (2.0lf * SW_M_NA_D * xi_cand) / M_Na;\n"
            "  double f_w_c = (2.0lf * SW_M_H2O_D * xi_cand) / M_H2O;\n"
            "  if (!(f_na_c >= 1.0e-5lf) || !(f_w_c >= 1.0e-5lf)) return 0.0lf;\n"
            "  return xi_cand;\n"
            "}\n"
            "double sw_eval_face_rxn_f64(\n"
            "    double M_Na_rem_src, double M_H2O_rem_dst, double T_src, double T_dst,\n"
            "    double M_Na_tot_src, double M_H2O_tot_dst, double A_eff, double Ea_R, double dt) {\n"
            "  if (!(M_Na_rem_src > 1.0e-9lf) || !(M_H2O_rem_dst > 1.0e-9lf)) return 0.0lf;\n"
            "  double T_face = clamp(0.5lf * (T_src + T_dst), 200.0lf, 4500.0lf);\n"
            "  double xi_na = M_Na_rem_src / (2.0lf * SW_M_NA_D), xi_w = M_H2O_rem_dst / (2.0lf * SW_M_H2O_D);\n"
            "  double xi_rem = min(xi_na, xi_w), xi_cap = (0.5lf / 6.0lf) * xi_rem;\n"
            "  double k_arr = sw_arrhenius_rate(T_face, A_eff, Ea_R);\n"
            "  double geom = (2.0lf * min(M_Na_rem_src, M_H2O_rem_dst)) / max(M_Na_rem_src + M_H2O_rem_dst, 1.0e-9lf);\n"
            "  double xi_cand = clamp(xi_rem * k_arr * geom * dt, 0.0lf, xi_cap);\n"
            "  if (!((2.0lf * SW_M_NA_D * xi_cand) >= 1.0e-5lf * M_Na_tot_src) ||\n"
            "      !((2.0lf * SW_M_H2O_D * xi_cand) >= 1.0e-5lf * M_H2O_tot_dst)) return 0.0lf;\n"
            "  return xi_cand;\n"
            "}\n"
        );
    } else {
        swbuf_cat(out,
            "float sw_eval_intra_rxn(float M_Na, float M_H2O, float T_rxn, float A_eff, float Ea_R, float dt) {\n"
            "  if (!(M_Na > 1.0e-9) || !(M_H2O > 1.0e-9)) return 0.0;\n"
            "  float k_arr = sw_arrhenius_rate(T_rxn, A_eff, Ea_R);\n"
            "  float geom = (2.0 * min(M_Na, M_H2O)) / max(M_Na + M_H2O, 1.0e-9);\n"
            "  float xi_na = M_Na / (2.0 * SW_M_NA), xi_w = M_H2O / (2.0 * SW_M_H2O);\n"
            "  float xi_max = min(xi_na, xi_w);\n"
            "  float xi_cand = clamp(xi_max * k_arr * geom * dt, 0.0, 0.5 * xi_max);\n"
            "  float f_na_c = (2.0 * SW_M_NA * xi_cand) / M_Na;\n"
            "  float f_w_c = (2.0 * SW_M_H2O * xi_cand) / M_H2O;\n"
            "  if (!(f_na_c >= 1.0e-5) || !(f_w_c >= 1.0e-5)) return 0.0;\n"
            "  return xi_cand;\n"
            "}\n"
            "float sw_eval_face_rxn(\n"
            "    float M_Na_rem_src, float M_H2O_rem_dst, float T_src, float T_dst,\n"
            "    float M_Na_tot_src, float M_H2O_tot_dst, float A_eff, float Ea_R, float dt) {\n"
            "  if (!(M_Na_rem_src > 1.0e-9) || !(M_H2O_rem_dst > 1.0e-9)) return 0.0;\n"
            "  float T_face = clamp(0.5 * (T_src + T_dst), 200.0, 4500.0);\n"
            "  float xi_na = M_Na_rem_src / (2.0 * SW_M_NA), xi_w = M_H2O_rem_dst / (2.0 * SW_M_H2O);\n"
            "  float xi_rem = min(xi_na, xi_w), xi_cap = 0.08333333 * xi_rem;\n"
            "  float k_arr = sw_arrhenius_rate(T_face, A_eff, Ea_R);\n"
            "  float geom = (2.0 * min(M_Na_rem_src, M_H2O_rem_dst)) / max(M_Na_rem_src + M_H2O_rem_dst, 1.0e-9);\n"
            "  float xi_cand = clamp(xi_rem * k_arr * geom * dt, 0.0, xi_cap);\n"
            "  if (!((2.0 * SW_M_NA * xi_cand) >= 1.0e-5 * M_Na_tot_src) ||\n"
            "      !((2.0 * SW_M_H2O * xi_cand) >= 1.0e-5 * M_H2O_tot_dst)) return 0.0;\n"
            "  return xi_cand;\n"
            "}\n"
        );
    }
    swbuf_cat(out,
        "layout(local_size_x = 64, local_size_y = 1, local_size_z = 1) in;\n"
        "layout(std430, set = 0, binding = 1) readonly buffer MetaBuf { uint active_meta[]; };\n"
        "layout(std430, set = 0, binding = 2) readonly buffer CidBuf { uint active_cids[]; };\n"
        "layout(std430, set = 0, binding = 3) readonly buffer AidBuf { uint cell_active_id[]; };\n"
        "layout(std430, set = 0, binding = 4) readonly buffer ChemBuf { vec4 cell_chem[]; };\n"
        "layout(std430, set = 0, binding = 5) writeonly buffer RxnBuf { vec4 cell_rxn[]; };\n"
        "void main() {\n"
        "  uint gn = min(sw.u0.z, 32u);\n"
        "  if (gn < 4u) return;\n"
        "  uint n_act = active_meta[0u];\n"
        "  uint chem_len = uint(cell_chem.length());\n"
        "  uint rxn_len = uint(cell_rxn.length());\n"
        "  uint cid_len = uint(active_cids.length());\n"
        "  uint max_aid = min(n_act, min(cid_len, min(chem_len, rxn_len)));\n"
        "  uint stride = max(gl_NumWorkGroups.x * 64u, 1u);\n"
        "  uint gn_lim = gn - 2u, flags = sw.u0.w; float dt = sw.u1.x;\n"
    );
    if (use_f64) {
        swbuf_cat(out,
            "  double A_eff = double(sw.u6.z) * double(sw.u2.w), Ea_R = double(sw.u3.x), dt_d = double(dt);\n"
            "  for (uint aid = gl_GlobalInvocationID.x; aid < max_aid; aid += stride) {\n"
            "    uint cid = active_cids[aid];\n"
            "    uint bx = cid % gn, by = (cid / gn) % gn, bz = cid / (gn * gn);\n"
            "    vec4 cr = cell_chem[aid]; float q_flare_kg = cr.w;\n"
            "    if (bx >= gn_lim || by >= gn_lim || bz >= gn_lim) {\n"
            "      cell_rxn[aid] = vec4(0.0, 0.0, q_flare_kg, 0.0);\n"
            "      continue;\n"
            "    }\n"
            "    double M_Na_c = double(cr.x), M_H2O_c = double(cr.y), T_c = double(cr.z);\n"
            "    double f_Na = 0.0lf, f_H2O = 0.0lf, xi_tot = 0.0lf;\n"
            "    if ((flags & 4u) != 0u && (M_Na_c > 1.0e-9lf || M_H2O_c > 1.0e-9lf)) {\n"
            "      double xi_self_c = sw_eval_intra_rxn_f64(M_Na_c, M_H2O_c, T_c, A_eff, Ea_R, dt_d);\n"
            "      double dM_Na_tot = 2.0lf * SW_M_NA_D * xi_self_c;\n"
            "      double dM_H2O_tot = 2.0lf * SW_M_H2O_D * xi_self_c;\n"
            "      double M_Na_rem_c = max(0.0lf, M_Na_c - dM_Na_tot);\n"
            "      double M_H2O_rem_c = max(0.0lf, M_H2O_c - dM_H2O_tot);\n"
            "      uint nbrs[6]; int nn = 0;\n"
            "      if (bx > 0u)          nbrs[nn++] = cid - 1u;\n"
            "      if (bx + 1u < gn_lim) nbrs[nn++] = cid + 1u;\n"
            "      if (by > 0u)          nbrs[nn++] = cid - gn;\n"
            "      if (by + 1u < gn_lim) nbrs[nn++] = cid + gn;\n"
            "      if (bz > 0u)          nbrs[nn++] = cid - gn * gn;\n"
            "      if (bz + 1u < gn_lim) nbrs[nn++] = cid + gn * gn;\n"
            "      for (int nb_i = 0; nb_i < nn; ++nb_i) {\n"
            "        uint naid = cell_active_id[nbrs[nb_i]];\n"
            "        if (naid == 0xffffffffu || naid >= chem_len) continue;\n"
            "        vec4 nr = cell_chem[naid];\n"
            "        double M_Na_n = double(nr.x), M_H2O_n = double(nr.y);\n"
            "        if (!(M_Na_rem_c > 1.0e-9lf && M_H2O_n > 1.0e-9lf) && !(M_H2O_rem_c > 1.0e-9lf && M_Na_n > 1.0e-9lf)) continue;\n"
            "        double T_n = double(nr.z);\n"
            "        double xi_self_n = sw_eval_intra_rxn_f64(M_Na_n, M_H2O_n, T_n, A_eff, Ea_R, dt_d);\n"
            "        double M_Na_rem_n = max(0.0lf, M_Na_n - 2.0lf * SW_M_NA_D * xi_self_n);\n"
            "        double M_H2O_rem_n = max(0.0lf, M_H2O_n - 2.0lf * SW_M_H2O_D * xi_self_n);\n"
            "        if (M_Na_rem_c > 1.0e-9lf && M_H2O_rem_n > 1.0e-9lf) {\n"
            "          dM_Na_tot += 2.0lf * SW_M_NA_D * sw_eval_face_rxn_f64(M_Na_rem_c, M_H2O_rem_n, T_c, T_n, M_Na_c, M_H2O_n, A_eff, Ea_R, dt_d);\n"
            "        }\n"
            "        if (M_H2O_rem_c > 1.0e-9lf && M_Na_rem_n > 1.0e-9lf) {\n"
            "          dM_H2O_tot += 2.0lf * SW_M_H2O_D * sw_eval_face_rxn_f64(M_Na_rem_n, M_H2O_rem_c, T_n, T_c, M_Na_n, M_H2O_c, A_eff, Ea_R, dt_d);\n"
            "        }\n"
            "      }\n"
            "      if (M_Na_c > 1.0e-9lf && dM_Na_tot > 0.0lf) f_Na = min(0.75lf, dM_Na_tot / M_Na_c);\n"
            "      if (M_H2O_c > 1.0e-9lf && dM_H2O_tot > 0.0lf) f_H2O = min(0.75lf, dM_H2O_tot / M_H2O_c);\n"
            "      xi_tot = (f_Na * M_Na_c + f_H2O * M_H2O_c) / SW_M_RXN_D;\n"
            "    }\n"
            "    cell_rxn[aid] = vec4(float(f_Na), float(f_H2O), q_flare_kg, float(xi_tot));\n"
            "  }\n"
            "}\n\n"
        );
    } else {
        swbuf_cat(out,
            "  float A_eff = sw.u6.z * sw.u2.w, Ea_R = sw.u3.x;\n"
            "  for (uint aid = gl_GlobalInvocationID.x; aid < max_aid; aid += stride) {\n"
            "    uint cid = active_cids[aid];\n"
            "    uint bx = cid % gn, by = (cid / gn) % gn, bz = cid / (gn * gn);\n"
            "    vec4 cr = cell_chem[aid]; float q_flare_kg = cr.w;\n"
            "    if (bx >= gn_lim || by >= gn_lim || bz >= gn_lim) {\n"
            "      cell_rxn[aid] = vec4(0.0, 0.0, q_flare_kg, 0.0);\n"
            "      continue;\n"
            "    }\n"
            "    float M_Na_c = cr.x, M_H2O_c = cr.y, T_c = cr.z;\n"
            "    float f_Na = 0.0, f_H2O = 0.0, xi_tot = 0.0;\n"
            "    if ((flags & 4u) != 0u && (M_Na_c > 1.0e-9 || M_H2O_c > 1.0e-9)) {\n"
            "      float xi_self_c = sw_eval_intra_rxn(M_Na_c, M_H2O_c, T_c, A_eff, Ea_R, dt);\n"
            "      float dM_Na_tot = 2.0 * SW_M_NA * xi_self_c;\n"
            "      float dM_H2O_tot = 2.0 * SW_M_H2O * xi_self_c;\n"
            "      float M_Na_rem_c = max(0.0, M_Na_c - dM_Na_tot);\n"
            "      float M_H2O_rem_c = max(0.0, M_H2O_c - dM_H2O_tot);\n"
            "      uint nbrs[6]; int nn = 0;\n"
            "      if (bx > 0u)          nbrs[nn++] = cid - 1u;\n"
            "      if (bx + 1u < gn_lim) nbrs[nn++] = cid + 1u;\n"
            "      if (by > 0u)          nbrs[nn++] = cid - gn;\n"
            "      if (by + 1u < gn_lim) nbrs[nn++] = cid + gn;\n"
            "      if (bz > 0u)          nbrs[nn++] = cid - gn * gn;\n"
            "      if (bz + 1u < gn_lim) nbrs[nn++] = cid + gn * gn;\n"
            "      for (int nb_i = 0; nb_i < nn; ++nb_i) {\n"
            "        uint naid = cell_active_id[nbrs[nb_i]];\n"
            "        if (naid == 0xffffffffu || naid >= chem_len) continue;\n"
            "        vec4 nr = cell_chem[naid];\n"
            "        float M_Na_n = nr.x, M_H2O_n = nr.y;\n"
            "        if (!(M_Na_rem_c > 1.0e-9 && M_H2O_n > 1.0e-9) && !(M_H2O_rem_c > 1.0e-9 && M_Na_n > 1.0e-9)) continue;\n"
            "        float T_n = nr.z;\n"
            "        float xi_self_n = sw_eval_intra_rxn(M_Na_n, M_H2O_n, T_n, A_eff, Ea_R, dt);\n"
            "        float M_Na_rem_n = max(0.0, M_Na_n - 2.0 * SW_M_NA * xi_self_n);\n"
            "        float M_H2O_rem_n = max(0.0, M_H2O_n - 2.0 * SW_M_H2O * xi_self_n);\n"
            "        if (M_Na_rem_c > 1.0e-9 && M_H2O_rem_n > 1.0e-9) {\n"
            "          dM_Na_tot += 2.0 * SW_M_NA * sw_eval_face_rxn(M_Na_rem_c, M_H2O_rem_n, T_c, T_n, M_Na_c, M_H2O_n, A_eff, Ea_R, dt);\n"
            "        }\n"
            "        if (M_H2O_rem_c > 1.0e-9 && M_Na_rem_n > 1.0e-9) {\n"
            "          dM_H2O_tot += 2.0 * SW_M_H2O * sw_eval_face_rxn(M_Na_rem_n, M_H2O_rem_c, T_n, T_c, M_Na_n, M_H2O_c, A_eff, Ea_R, dt);\n"
            "        }\n"
            "      }\n"
            "      if (M_Na_c > 1.0e-9 && dM_Na_tot > 0.0) f_Na = min(0.75, dM_Na_tot / M_Na_c);\n"
            "      if (M_H2O_c > 1.0e-9 && dM_H2O_tot > 0.0) f_H2O = min(0.75, dM_H2O_tot / M_H2O_c);\n"
            "      xi_tot = (f_Na * M_Na_c + f_H2O * M_H2O_c) / SW_M_RXN;\n"
            "    }\n"
            "    cell_rxn[aid] = vec4(f_Na, f_H2O, q_flare_kg, xi_tot);\n"
            "  }\n"
            "}\n\n"
        );
    }

    /* Module 7: sw_node_collect */
    swbuf_cat(out, "// === MODULE: vulkan_sw_node_collect ===\n");
    sw_emit_glsl_preamble(out, use_f64);
    sw_emit_glsl_corner_struct(out, use_f64);
    swbuf_cat(out,
        "layout(local_size_x = 4, local_size_y = 4, local_size_z = 4) in;\n"
        "layout(std430, set = 0, binding = 1) readonly buffer AidBuf { uint cell_active_id[]; };\n"
        "layout(std430, set = 0, binding = 2) readonly buffer CornerBuf { SwCorner cell_corners[]; };\n"
        "layout(std430, set = 0, binding = 3) writeonly buffer GridABuf { vec4 grid_a[]; };\n"
        "shared uint sh_aid[216];\n"
        "void main() {\n"
        "  uint gn = min(sw.u0.z, 32u), n_grid = gn * gn * gn;\n"
        "  if (gn < 4u) return;\n"
        "  uvec3 lid = gl_LocalInvocationID, wgid = gl_WorkGroupID, gid = gl_GlobalInvocationID;\n"
        "  uint lt = lid.z * 16u + lid.y * 4u + lid.x;\n"
        "  int gx0 = int(wgid.x * 4u), gy0 = int(wgid.y * 4u), gz0 = int(wgid.z * 4u), gn_lim = int(gn) - 2;\n"
        "  for (uint h = lt; h < 216u; h += 64u) {\n"
        "    int hx = int(h % 6u), hy = int((h / 6u) % 6u), hz = int(h / 36u);\n"
        "    int cx = gx0 + hx - 2, cy = gy0 + hy - 2, cz = gz0 + hz - 2;\n"
        "    sh_aid[h] = (cx >= 0 && cy >= 0 && cz >= 0 && cx < gn_lim && cy < gn_lim && cz < gn_lim)\n"
        "      ? cell_active_id[(uint(cz) * gn + uint(cy)) * gn + uint(cx)] : 0xffffffffu;\n"
        "  }\n"
        "  memoryBarrierShared(); barrier();\n"
        "  if (gid.x >= gn || gid.y >= gn || gid.z >= gn) return;\n"
        "  uint n_idx = (gid.z * gn + gid.y) * gn + gid.x;\n"
    );
    if (use_f64) {
        swbuf_cat(out, "  double m_acc = 0.0lf, px_acc = 0.0lf, py_acc = 0.0lf, pz_acc = 0.0lf, eth_acc = 0.0lf, cp_acc = 0.0lf;\n");
    } else {
        swbuf_cat(out, "  float m_acc = 0.0, px_acc = 0.0, py_acc = 0.0, pz_acc = 0.0, eth_acc = 0.0, cp_acc = 0.0;\n");
    }
    swbuf_cat(out,
        "  float h2_acc = 0.0, st_acc = 0.0;\n"
        "  for (uint dz_i = 0u; dz_i < 3u; ++dz_i) {\n"
        "    uint c_off = 2u - dz_i, hz_base = (lid.z + dz_i) * 36u;\n"
        "    for (uint dy_i = 0u; dy_i < 3u; ++dy_i) {\n"
        "      uint b_off = 2u - dy_i, hy_base = hz_base + (lid.y + dy_i) * 6u + lid.x;\n"
        "      for (uint dx_i = 0u; dx_i < 3u; ++dx_i) {\n"
        "        uint aid = sh_aid[hy_base + dx_i]; if (aid == 0xffffffffu) continue;\n"
        "        uint corner = (c_off * 3u + b_off) * 3u + (2u - dx_i);\n"
        "        SwCorner c = cell_corners[aid * 27u + corner];\n"
        "        m_acc += c.m; px_acc += c.px; py_acc += c.py; pz_acc += c.pz;\n"
        "        eth_acc += c.eth; cp_acc += c.cp; h2_acc += c.h2; st_acc += c.st;\n"
        "      }\n"
        "    }\n"
        "  }\n"
        "  float m = float(m_acc);\n"
        "  if (!(m > 1.0e-12)) { grid_a[n_idx] = vec4(0.0, 0.0, 0.0, sw.u6.x); grid_a[n_grid + n_idx] = vec4(0.0); return; }\n"
        "  vec3 v = vec3(float(px_acc / m_acc), float(py_acc / m_acc), float(pz_acc / m_acc));\n"
        "  if (sw_is_nonfinite(v.x) || sw_is_nonfinite(v.y) || sw_is_nonfinite(v.z)) v = vec3(0.0);\n"
    );
    if (use_f64) {
        swbuf_cat(out,
            "  float T_node = (cp_acc > 1.0e-6lf) ? float(clamp(eth_acc / cp_acc, 200.0lf, 4500.0lf)) : sw.u6.x;\n"
            "  grid_a[n_idx] = vec4(v, T_node);\n"
            "  grid_a[n_grid + n_idx] = vec4(m, float(cp_acc), clamp(h2_acc / m, 0.0, 1.0), clamp(st_acc / m, 0.0, 1.0));\n"
        );
    } else {
        swbuf_cat(out,
            "  float T_node = (cp_acc > 1.0e-6) ? clamp(eth_acc / cp_acc, 200.0, 4500.0) : sw.u6.x;\n"
            "  grid_a[n_idx] = vec4(v, T_node);\n"
            "  grid_a[n_grid + n_idx] = vec4(m, cp_acc, clamp(h2_acc / m, 0.0, 1.0), clamp(st_acc / m, 0.0, 1.0));\n"
        );
    }
    swbuf_cat(out,
        "}\n\n"
    );

    /* Module 8: sw_grid_update_thermal */
    swbuf_cat(out, "// === MODULE: vulkan_sw_grid_update_thermal ===\n");
    sw_emit_glsl_preamble(out, use_f64);
    st = sw_emit_glsl_laws(spec, out, use_f64);
    if (st != EWGSL_OK) return st;
    if (use_f64) {
        swbuf_cat(out,
            "double sw_node_conductance_d(double m, double C_i, double dx, double k_scale) {\n"
            "  double inv_dx = 1.0lf / max(dx, 1.0e-5lf);\n"
            "  double rho_i = max(m * inv_dx * inv_dx * inv_dx, 10.0lf);\n"
            "  double cp_i = max(C_i / max(m, 1.0e-12lf), 200.0lf);\n"
            "  double alpha = sw_thermal_diffusivity(8.0lf * k_scale, rho_i, cp_i);\n"
            "  return max(0.0lf, alpha * rho_i * cp_i * dx);\n"
            "}\n"
        );
    } else {
        swbuf_cat(out,
            "float sw_node_conductance(float m, float C_i, float dx, float k_scale) {\n"
            "  float inv_dx = 1.0 / max(dx, 1.0e-5);\n"
            "  float rho_i = max(m * inv_dx * inv_dx * inv_dx, 10.0);\n"
            "  float cp_i = max(C_i / max(m, 1.0e-12), 200.0);\n"
            "  float alpha = sw_thermal_diffusivity(8.0 * k_scale, rho_i, cp_i);\n"
            "  return max(0.0, alpha * rho_i * cp_i * dx);\n"
            "}\n"
        );
    }
    swbuf_cat(out,
        "layout(local_size_x = 4, local_size_y = 4, local_size_z = 4) in;\n"
        "layout(std430, set = 0, binding = 1) readonly buffer GridABuf { vec4 grid_a[]; };\n"
        "layout(std430, set = 0, binding = 2) writeonly buffer GridBBuf { vec4 grid_b[]; };\n"
        "void main() {\n"
        "  uint gn = min(sw.u0.z, 32u), n_grid = gn * gn * gn, flags = sw.u0.w;\n"
        "  uvec3 gid = gl_GlobalInvocationID; uint ix = gid.x, iy = gid.y, iz = gid.z;\n"
        "  if (gn < 4u || ix >= gn || iy >= gn || iz >= gn) return;\n"
        "  uint n_idx = (iz * gn + iy) * gn + ix;\n"
        "  vec4 vt = grid_a[n_idx], ma = grid_a[n_grid + n_idx];\n"
        "  float m = ma.x, C_i = ma.y, h2_f = ma.z, st_f = ma.w;\n"
        "  if (!(m > 1.0e-12)) { grid_b[n_idx] = vec4(0.0, 0.0, 0.0, sw.u6.x); grid_b[n_grid + n_idx] = vec4(0.0); return; }\n"
        "  float dt = sw.u1.x, dx = sw.u1.y, g_y = sw.u1.w;\n"
        "  vec3 v = vt.xyz;\n"
        "  float phi_h2 = (h2_f * 150.0) / (1.0 + h2_f * 150.0), phi_st = (st_f * 15.0) / (1.0 + st_f * 15.0);\n"
        "  v.y += (g_y + 24.5 * min(1.0, phi_h2 + 0.65 * phi_st)) * dt;\n"
        "  if (sw.u6.w > 0.0) v *= exp(-sw.u6.w * dt);\n"
        "  float T_i = vt.w, dT_i = 0.0;\n"
    );
    if (use_f64) {
        swbuf_cat(out,
            "  if ((flags & 2u) != 0u && C_i > 1.0e-6) {\n"
            "    double m_d = double(m), Ci_d = double(C_i), Ti_d = double(T_i), dt_d = double(dt), dx_d = double(dx), ks_d = double(sw.u4.w);\n"
            "    double Gi = sw_node_conductance_d(m_d, Ci_d, dx_d, ks_d), dE = 0.0lf;\n"
            "    uint nbrs[6]; int nn = 0;\n"
            "    if (ix > 0u)      nbrs[nn++] = n_idx - 1u;\n"
            "    if (ix + 1u < gn) nbrs[nn++] = n_idx + 1u;\n"
            "    if (iy > 0u)      nbrs[nn++] = n_idx - gn;\n"
            "    if (iy + 1u < gn) nbrs[nn++] = n_idx + gn;\n"
            "    if (iz > 0u)      nbrs[nn++] = n_idx - gn * gn;\n"
            "    if (iz + 1u < gn) nbrs[nn++] = n_idx + gn * gn;\n"
            "    for (int k = 0; k < nn; ++k) {\n"
            "      uint j = nbrs[k]; vec4 maj = grid_a[n_grid + j];\n"
            "      if (maj.x > 1.0e-12 && maj.y > 1.0e-6) {\n"
            "        double Cj = double(maj.y), Gj = sw_node_conductance_d(double(maj.x), Cj, dx_d, ks_d);\n"
            "        double Gij = (2.0lf * Gi * Gj) / max(Gi + Gj, 1.0e-12lf);\n"
            "        double Gdt = min(Gij * dt_d, 0.10lf * min(Ci_d, Cj));\n"
            "        dE += Gdt * (double(grid_a[j].w) - Ti_d);\n"
            "      }\n"
            "    }\n"
            "    double dT_raw = dE / Ci_d, T_new = clamp(Ti_d + dT_raw, 200.0lf, 4500.0lf);\n"
            "    dT_i = float((T_new > 200.0lf && T_new < 4500.0lf) ? dT_raw : (T_new - Ti_d));\n"
            "    T_i = float(T_new);\n"
            "  }\n"
        );
    } else {
        swbuf_cat(out,
            "  if ((flags & 2u) != 0u && C_i > 1.0e-6) {\n"
            "    float Gi = sw_node_conductance(m, C_i, dx, sw.u4.w), dE = 0.0;\n"
            "    uint nbrs[6]; int nn = 0;\n"
            "    if (ix > 0u)      nbrs[nn++] = n_idx - 1u;\n"
            "    if (ix + 1u < gn) nbrs[nn++] = n_idx + 1u;\n"
            "    if (iy > 0u)      nbrs[nn++] = n_idx - gn;\n"
            "    if (iy + 1u < gn) nbrs[nn++] = n_idx + gn;\n"
            "    if (iz > 0u)      nbrs[nn++] = n_idx - gn * gn;\n"
            "    if (iz + 1u < gn) nbrs[nn++] = n_idx + gn * gn;\n"
            "    for (int k = 0; k < nn; ++k) {\n"
            "      uint j = nbrs[k]; vec4 maj = grid_a[n_grid + j];\n"
            "      if (maj.x > 1.0e-12 && maj.y > 1.0e-6) {\n"
            "        float Gj = sw_node_conductance(maj.x, maj.y, dx, sw.u4.w);\n"
            "        float Gij = (2.0 * Gi * Gj) / max(Gi + Gj, 1.0e-12);\n"
            "        float Gdt = min(Gij * dt, 0.10 * min(C_i, maj.y));\n"
            "        dE += Gdt * (grid_a[j].w - T_i);\n"
            "      }\n"
            "    }\n"
            "    float dT_raw = dE / C_i, T_new = clamp(T_i + dT_raw, 200.0, 4500.0);\n"
            "    dT_i = (T_new > 200.0 && T_new < 4500.0) ? dT_raw : (T_new - T_i);\n"
            "    T_i = T_new;\n"
            "  }\n"
        );
    }
    swbuf_cat(out,
        "  if (iy <= 2u && v.y < 0.0) { v.y = 0.0; v.x *= 0.96; v.z *= 0.96; }\n"
        "  if (iy >= gn - 3u && v.y > 0.0) v.y = 0.0;\n"
        "  if (ix <= 2u && v.x < 0.0) v.x = 0.0; if (ix >= gn - 3u && v.x > 0.0) v.x = 0.0;\n"
        "  if (iz <= 2u && v.z < 0.0) v.z = 0.0; if (iz >= gn - 3u && v.z > 0.0) v.z = 0.0;\n"
        "  float v_cap = min(40.0, 0.45 * dx / max(dt, 1.0e-5)), spd = length(v);\n"
        "  if (spd > v_cap) v *= (v_cap / spd);\n"
        "  grid_b[n_idx] = vec4(v, T_i); grid_b[n_grid + n_idx] = vec4(ma.x, ma.y, dT_i, ma.w);\n"
        "}\n\n"
    );

    /* Module 9: sw_g2p_chem_update (ultra-lean, zero law helpers or 6-neighbor loop) */
    swbuf_cat(out, "// === MODULE: vulkan_sw_g2p_chem_update ===\n");
    sw_emit_glsl_preamble(out, use_f64);
    swbuf_cat(out,
        "layout(local_size_x = 64, local_size_y = 1, local_size_z = 1) in;\n"
        "layout(std430, set = 0, binding = 1) readonly buffer GridBBuf { vec4 grid_b[]; };\n"
        "layout(std430, set = 0, binding = 2) readonly buffer AidBuf { uint cell_active_id[]; };\n"
        "layout(std430, set = 0, binding = 3) readonly buffer RxnBuf { vec4 cell_rxn[]; };\n"
        "layout(std430, set = 0, binding = 4) readonly buffer PidxBuf { uint sorted_pidx[]; };\n"
        "layout(std430, set = 0, binding = 5) buffer SoaBuf { vec4 p_soa[]; };\n"
    );
    if (use_f64) {
        swbuf_cat(out,
            "dvec4 sw_invert_enthalpy_f64(double H_in, double m_na, double m_w, double m_oh, double m_h2,\n"
            "                             double t_melt, double l_fus, double t_boil, double l_vap) {\n"
            "  double cp = sw_species_cp_f64(m_na, m_w, m_oh, m_h2), q_fus = m_na * l_fus, q_vap = m_w * l_vap;\n"
            "  double h_min = cp * 200.0lf, h_melt_lo = cp * t_melt, h_melt_hi = h_melt_lo + q_fus;\n"
            "  double h_boil_lo = h_melt_hi + cp * (t_boil - t_melt), h_boil_hi = h_boil_lo + q_vap;\n"
            "  double H = clamp(H_in, h_min, h_boil_hi + cp * (4500.0lf - t_boil));\n"
            "  double T = 293.15lf, am = 0.0lf, av = 0.0lf;\n"
            "  if (H <= h_melt_lo) T = H / cp;\n"
            "  else if (H <= h_melt_hi) { T = t_melt; am = (q_fus > 1.0e-9lf) ? clamp((H - h_melt_lo) / q_fus, 0.0lf, 1.0lf) : 1.0lf; }\n"
            "  else if (H <= h_boil_lo) { T = t_melt + (H - h_melt_hi) / cp; am = 1.0lf; }\n"
            "  else if (H <= h_boil_hi) { T = t_boil; am = 1.0lf; av = (q_vap > 1.0e-9lf) ? clamp((H - h_boil_lo) / q_vap, 0.0lf, 1.0lf) : 1.0lf; }\n"
            "  else { T = t_boil + (H - h_boil_hi) / cp; am = 1.0lf; av = 1.0lf; }\n"
            "  return dvec4(clamp(T, 200.0lf, 4500.0lf), am, av, H);\n"
            "}\n"
        );
    } else {
        swbuf_cat(out,
            "vec4 sw_invert_enthalpy(float H_in, vec4 sp, float t_melt, float l_fus, float t_boil, float l_vap) {\n"
            "  float cp = sw_species_cp(sp), q_fus = sp.x * l_fus, q_vap = sp.y * l_vap;\n"
            "  float h_min = cp * 200.0, h_melt_lo = cp * t_melt, h_melt_hi = h_melt_lo + q_fus;\n"
            "  float h_boil_lo = h_melt_hi + cp * (t_boil - t_melt), h_boil_hi = h_boil_lo + q_vap;\n"
            "  float H = clamp(H_in, h_min, h_boil_hi + cp * (4500.0 - t_boil));\n"
            "  float T = 293.15, am = 0.0, av = 0.0;\n"
            "  if (H <= h_melt_lo) T = H / cp;\n"
            "  else if (H <= h_melt_hi) { T = t_melt; am = (q_fus > 1.0e-9) ? clamp((H - h_melt_lo) / q_fus, 0.0, 1.0) : 1.0; }\n"
            "  else if (H <= h_boil_lo) { T = t_melt + (H - h_melt_hi) / cp; am = 1.0; }\n"
            "  else if (H <= h_boil_hi) { T = t_boil; am = 1.0; av = (q_vap > 1.0e-9) ? clamp((H - h_boil_lo) / q_vap, 0.0, 1.0) : 1.0; }\n"
            "  else { T = t_boil + (H - h_boil_hi) / cp; am = 1.0; av = 1.0; }\n"
            "  return vec4(clamp(T, 200.0, 4500.0), am, av, H);\n"
            "}\n"
        );
    }
    swbuf_cat(out,
        "vec4 sw_compute_vis_rgba(vec4 sp, float m_tot, float T_p, float am, float av, float q_rxn) {\n"
        "  float inv_m = 1.0 / max(m_tot, 1.0e-9);\n"
        "  float f_na = sp.x * inv_m, f_h2o = sp.y * inv_m, f_naoh = sp.z * inv_m, f_h2 = sp.w * inv_m;\n"
        "  vec3 col = mix(vec3(0.84,0.86,0.90), vec3(0.94,0.88,0.78), am) * f_na +\n"
        "             mix(vec3(0.08,0.42,0.78), vec3(0.80,0.94,1.00), av) * f_h2o +\n"
        "             vec3(0.92,0.94,0.96) * f_naoh + vec3(0.65,0.96,1.00) * f_h2;\n"
        "  col = mix(col, vec3(0.65,0.96,1.00), clamp(f_h2 * 30.0, 0.0, 0.85));\n"
        "  float em = clamp(max(clamp((T_p - 460.0) / 720.0, 0.0, 1.0), clamp(q_rxn / max(m_tot * 1.5e5, 1.0), 0.0, 1.0)), 0.0, 1.0);\n"
        "  vec3 bb = (em < 0.5) ? mix(vec3(1.0,0.36,0.06), vec3(1.0,0.78,0.24), em * 2.0) : mix(vec3(1.0,0.78,0.24), vec3(1.0,0.97,0.88), (em - 0.5) * 2.0);\n"
        "  return vec4(mix(col, bb, em), em);\n"
        "}\n"
        "void main() {\n"
        "  uint si = gl_GlobalInvocationID.x, cap = sw.u0.x, gn = min(sw.u0.z, 32u);\n"
        "  if (si >= cap || gn < 4u) return;\n"
        "  uint pi = sorted_pidx[si]; if (pi >= cap) return;\n"
        "  vec4 pos_m = p_soa[pi]; float m_tot = pos_m.w; if (m_tot <= 0.0) return;\n"
        "  uint n_grid = gn * gn * gn, flags = sw.u0.w;\n"
        "  float dt = sw.u1.x, dx = sw.u1.y, inv_dx = sw.u1.z;\n"
        "  vec3 gp = clamp(pos_m.xyz * inv_dx, vec3(1.1), vec3(float(gn) - 2.1));\n"
        "  ivec3 b = clamp(ivec3(floor(gp - vec3(0.5))), ivec3(0), ivec3(int(gn) - 3));\n"
        "  uint cid = (uint(b.z) * gn + uint(b.y)) * gn + uint(b.x);\n"
        "  vec3 fp = gp - vec3(b);\n"
        "  vec3 wx = max(sw_bspline_w(fp.x), vec3(0.0)), wy = max(sw_bspline_w(fp.y), vec3(0.0)), wz = max(sw_bspline_w(fp.z), vec3(0.0));\n"
        "  vec3 wxd = wx * (vec3(-fp.x, 1.0 - fp.x, 2.0 - fp.x) * (4.0 * inv_dx));\n"
        "  vec3 wyd = wy * (vec3(-fp.y, 1.0 - fp.y, 2.0 - fp.y) * (4.0 * inv_dx));\n"
        "  vec3 wzd = wz * (vec3(-fp.z, 1.0 - fp.z, 2.0 - fp.z) * (4.0 * inv_dx));\n"
        "  vec3 v_new = vec3(0.0), c0 = vec3(0.0), c1 = vec3(0.0), c2 = vec3(0.0); float dt_grid = 0.0;\n"
        "  for (int c = 0; c < 3; ++c) {\n"
        "    uint zb = uint(b.z + c) * gn;\n"
        "    vec3 pv = vec3(0.0), pc0 = vec3(0.0), pc1 = vec3(0.0); float pdt = 0.0;\n"
        "    for (int bi = 0; bi < 3; ++bi) {\n"
        "      uint rb = (zb + uint(b.y + bi)) * gn + uint(b.x);\n"
        "      vec4 g0 = grid_b[rb], g1 = grid_b[rb + 1u], g2 = grid_b[rb + 2u];\n"
        "      vec4 m0 = grid_b[n_grid + rb], m1 = grid_b[n_grid + rb + 1u], m2 = grid_b[n_grid + rb + 2u];\n"
        "      vec3 rv = wx.x * g0.xyz + wx.y * g1.xyz + wx.z * g2.xyz;\n"
        "      vec3 rc0 = wxd.x * g0.xyz + wxd.y * g1.xyz + wxd.z * g2.xyz;\n"
        "      float wyb = wy[bi];\n"
        "      pv += wyb * rv; pc0 += wyb * rc0; pc1 += wyd[bi] * rv;\n"
        "      float f0 = (m0.y > 1.0e-6) ? wx.x : 0.0, f1 = (m1.y > 1.0e-6) ? wx.y : 0.0, f2 = (m2.y > 1.0e-6) ? wx.z : 0.0;\n"
        "      pdt += wyb * (f0 * m0.z + f1 * m1.z + f2 * m2.z);\n"
        "    }\n"
        "    float wzc = wz[c];\n"
        "    v_new += wzc * pv; c0 += wzc * pc0; c1 += wzc * pc1; c2 += wzd[c] * pv;\n"
        "    dt_grid += wzc * pdt;\n"
        "  }\n"
        "  vec4 vel_T = p_soa[cap + pi], sp_old = p_soa[2u * cap + pi], ph = p_soa[3u * cap + pi], meta = p_soa[11u * cap + pi];\n"
        "  vec4 sp = sp_old;\n"
        "  float T_old = vel_T.w, am_old = clamp(ph.x, 0.0, 1.0), av_old = clamp(ph.y, 0.0, 1.0);\n"
        "  float q_rxn_W = 0.0, T_new = T_old, am_new = am_old, av_new = av_old, H_new = ph.z;\n"
        "  uint aid = cell_active_id[cid];\n"
    );
    if (use_f64) {
        swbuf_cat(out,
            "  double m_na = double(sp_old.x), m_w = double(sp_old.y), m_oh = double(sp_old.z), m_h2 = double(sp_old.w);\n"
            "  double cp_old_d = sw_species_cp_f64(m_na, m_w, m_oh, m_h2), q_rxn_d = 0.0lf, q_flare_d = 0.0lf;\n"
            "  bool reacted = false;\n"
            "  uint rxn_len = uint(cell_rxn.length());\n"
            "  if (aid != 0xffffffffu && aid < rxn_len) {\n"
            "    vec4 rx = cell_rxn[aid];\n"
            "    double f_Na = double(rx.x), f_H2O = double(rx.y);\n"
            "    float q_flare_kg = rx.z;\n"
            "    if (f_Na > 0.0lf || f_H2O > 0.0lf) {\n"
            "      reacted = true;\n"
            "      double d_na = m_na * f_Na, d_w = m_w * f_H2O;\n"
            "      m_na = max(0.0lf, m_na - d_na); m_w = max(0.0lf, m_w - d_w);\n"
            "      double d_tot = d_na + d_w, d_h2 = d_tot * SW_R_H2_D, d_naoh = d_tot - d_h2;\n"
            "      m_oh += d_naoh; m_h2 += d_h2;\n"
            "      sp = vec4(float(m_na), float(m_w), float(m_oh), float(m_h2));\n"
            "      double dxi_p = d_tot / SW_M_RXN_D;\n"
            "      q_rxn_d = dxi_p * double(sw.u3.y); q_rxn_W = float(q_rxn_d / max(double(dt), 1.0e-6lf));\n"
            "      meta.y = float(double(meta.y) + dxi_p);\n"
            "    }\n"
            "    if (q_flare_kg > 0.0 && m_h2 > 0.0lf) {\n"
            "      double fl_rem = max(0.0lf, m_h2 * 1.2e8lf - double(meta.w));\n"
            "      if (fl_rem > 0.0lf) {\n"
            "        q_flare_d = min(m_h2 * double(q_flare_kg), fl_rem);\n"
            "        meta.w = float(double(meta.w) + q_flare_d);\n"
            "        q_rxn_W += float(q_flare_d / max(double(dt), 1.0e-6lf));\n"
            "      }\n"
            "    }\n"
            "  }\n"
            "  double cp_new_d = sw_species_cp_f64(m_na, m_w, m_oh, m_h2);\n"
            "  double H_cur_d = (!reacted && ph.z > 0.0) ? double(ph.z)\n"
            "    : (cp_new_d * double(T_old) + double(am_old) * m_na * double(sw.u5.y) + double(av_old) * m_w * double(sw.u5.w));\n"
            "  if ((flags & 2u) != 0u) H_cur_d += cp_old_d * double(dt_grid);\n"
            "  H_cur_d += q_rxn_d + q_flare_d;\n"
            "  dvec4 th64 = sw_invert_enthalpy_f64(H_cur_d, m_na, m_w, m_oh, m_h2, double(sw.u5.x), double(sw.u5.y), double(sw.u5.z), double(sw.u5.w));\n"
            "  T_new = float(th64.x); am_new = float(th64.y); av_new = float(th64.z); H_new = float(th64.w);\n"
        );
    } else {
        swbuf_cat(out,
            "  float cp_old = sw_species_cp(sp_old), q_rxn_J = 0.0, q_flare_J = 0.0;\n"
            "  bool reacted = false;\n"
            "  uint rxn_len = uint(cell_rxn.length());\n"
            "  if (aid != 0xffffffffu && aid < rxn_len) {\n"
            "    vec4 rx = cell_rxn[aid];\n"
            "    float f_Na = rx.x, f_H2O = rx.y, q_flare_kg = rx.z;\n"
            "    if (f_Na > 0.0 || f_H2O > 0.0) {\n"
            "      reacted = true;\n"
            "      float d_na = sp.x * f_Na, d_w = sp.y * f_H2O;\n"
            "      float m_na_new = max(0.0, sp.x - d_na), m_w_new = max(0.0, sp.y - d_w);\n"
            "      float d_tot = d_na + d_w, d_h2 = d_tot * SW_R_H2, d_naoh = d_tot - d_h2;\n"
            "      sp = vec4(m_na_new, m_w_new, sp.z + d_naoh, sp.w + d_h2);\n"
            "      float dxi_p = d_tot / SW_M_RXN;\n"
            "      q_rxn_J = dxi_p * sw.u3.y; q_rxn_W = q_rxn_J / max(dt, 1.0e-6); meta.y += dxi_p;\n"
            "    }\n"
            "    if (q_flare_kg > 0.0 && sp.w > 0.0) {\n"
            "      float fl_rem = max(0.0, sp.w * SW_H2_LHV - meta.w);\n"
            "      if (fl_rem > 0.0) {\n"
            "        q_flare_J = min(sp.w * q_flare_kg, fl_rem);\n"
            "        meta.w += q_flare_J; q_rxn_W += q_flare_J / max(dt, 1.0e-6);\n"
            "      }\n"
            "    }\n"
            "  }\n"
            "  float cp_new = sw_species_cp(sp);\n"
            "  float H_cur = (!reacted && ph.z > 0.0) ? ph.z : (cp_new * T_old + am_old * sp.x * sw.u5.y + av_old * sp.y * sw.u5.w);\n"
            "  if ((flags & 2u) != 0u) H_cur += cp_old * dt_grid;\n"
            "  H_cur += q_rxn_J + q_flare_J;\n"
            "  vec4 th_res = sw_invert_enthalpy(H_cur, sp, sw.u5.x, sw.u5.y, sw.u5.z, sw.u5.w);\n"
            "  T_new = th_res.x; am_new = th_res.y; av_new = th_res.z; H_new = th_res.w;\n"
        );
    }
    swbuf_cat(out,
        "  float lo_p = 2.05 * dx, hi_p = (float(gn) - 2.05) * dx;\n"
        "  vec3 x_new = clamp(pos_m.xyz + dt * v_new, vec3(lo_p), vec3(hi_p));\n"
        "  vec4 f0_j = p_soa[4u * cap + pi], f1_pl = p_soa[5u * cap + pi], f2_v0 = p_soa[6u * cap + pi];\n"
        "  float pl_str = f1_pl.w, vol0 = f2_v0.w, y_na_s = (sp.x / m_tot) * (1.0 - am_new);\n"
        "  vec3 nf0, nf1, nf2; float J_new = 1.0;\n"
        "  if (y_na_s > 0.25) {\n"
        "    mat3 eye = mat3(1.0), F_n = (eye + dt * mat3(c0, c1, c2)) * mat3(f0_j.xyz, f1_pl.xyz, f2_v0.xyz);\n"
        "    float d_f = determinant(F_n); J_new = (d_f > 0.05) ? clamp(d_f, 0.45, 2.2) : 0.5;\n"
        "    F_n = (d_f > 0.05) ? (F_n * pow(J_new / d_f, 1.0 / 3.0)) : (eye * pow(J_new, 1.0 / 3.0));\n"
        "    mat3 B = F_n * transpose(F_n); float tr3 = (B[0].x + B[1].y + B[2].z) * (1.0 / 3.0);\n"
        "    float d00 = B[0].x - tr3, d11 = B[1].y - tr3, d22 = B[2].z - tr3;\n"
        "    float dev_n2 = d00*d00 + d11*d11 + d22*d22 + 2.0*(B[0].y*B[0].y + B[0].z*B[0].z + B[1].z*B[1].z);\n"
        "    float tau_eq = sw.u3.w * pow(J_new, -2.0 / 3.0) * sqrt(max(0.0, 1.5 * dev_n2));\n"
        "    if (tau_eq > sw.u6.y) {\n"
        "      float beta = clamp(sw.u6.y / tau_eq, 0.25, 1.0), j13 = pow(J_new, 1.0 / 3.0);\n"
        "      F_n = (beta * (F_n * (1.0 / max(j13, 1.0e-5))) + (1.0 - beta) * eye) * j13;\n"
        "      float d_p = determinant(F_n); if (d_p > 0.05) F_n = F_n * pow(J_new / d_p, 1.0 / 3.0);\n"
        "      pl_str += (1.0 - beta) * 0.5;\n"
        "    }\n"
        "    nf0 = F_n[0]; nf1 = F_n[1]; nf2 = F_n[2];\n"
        "  } else {\n"
        "    J_new = clamp(clamp(f0_j.w, 0.5, 2.0) * (1.0 + dt * (c0.x + c1.y + c2.z)), 0.5, 2.0);\n"
        "    float s_j = pow(J_new, 1.0 / 3.0); nf0 = vec3(s_j,0.0,0.0); nf1 = vec3(0.0,s_j,0.0); nf2 = vec3(0.0,0.0,s_j);\n"
        "  }\n"
        "  float pflag = 0.0;\n"
        "  if (sp.w > 0.002 * m_tot || av_new > 0.25) pflag = 4.0;\n"
        "  else if (sp.z > 0.25 * m_tot) pflag = 3.0;\n"
        "  else if (meta.x > 0.5) pflag = (am_new >= 0.5) ? 2.0 : 1.0;\n"
        "  meta.z = pflag;\n"
        "  p_soa[pi] = vec4(x_new, m_tot); p_soa[cap + pi] = vec4(v_new, T_new); p_soa[2u * cap + pi] = sp;\n"
        "  p_soa[3u * cap + pi] = vec4(am_new, av_new, H_new, q_rxn_W);\n"
        "  p_soa[4u * cap + pi] = vec4(nf0, J_new); p_soa[5u * cap + pi] = vec4(nf1, pl_str); p_soa[6u * cap + pi] = vec4(nf2, vol0);\n"
        "  p_soa[7u * cap + pi] = vec4(c0, 0.0); p_soa[8u * cap + pi] = vec4(c1, 0.0); p_soa[9u * cap + pi] = vec4(c2, 0.0);\n"
        "  p_soa[10u * cap + pi] = sw_compute_vis_rgba(sp, m_tot, T_new, am_new, av_new, q_rxn_W);\n"
        "  p_soa[11u * cap + pi] = meta;\n"
        "}\n\n"
    );

    /* Module 10: sw_telemetry_reduce (precise Neumaier compensated f32) */
    swbuf_cat(out, "// === MODULE: vulkan_sw_telemetry_reduce ===\n");
    sw_emit_glsl_preamble(out, use_f64);
    swbuf_cat(out,
        "layout(local_size_x = 64, local_size_y = 1, local_size_z = 1) in;\n"
        "layout(std430, set = 0, binding = 1) readonly buffer SoaBuf { vec4 p_soa[]; };\n"
        "layout(std430, set = 0, binding = 2) writeonly buffer TeleBuf { uint telemetry_out[]; };\n"
        "shared vec4 tr_a_s[64], tr_a_c[64], tr_b[64], tr_c[64];\n"
        "shared vec2 tr_b_c[64];\n"
        "shared uvec4 tr_u[64];\n"
        "void main() {\n"
        "  uint tid = gl_LocalInvocationID.x, cap = sw.u0.x;\n"
        "  precise vec4 ma_s = vec4(0.0), ma_c = vec4(0.0);\n"
        "  precise vec2 mb_s = vec2(0.0), mb_c = vec2(0.0);\n"
        "  float t_max = 0.0, y_h2_max = 0.0, xi_tot = 0.0, e_kin = 0.0, e_th = 0.0, q_tot = 0.0;\n"
        "  uint nans = 0u, h_lo = 0x811c9dc5u ^ (tid * 0x9e3779b9u), h_hi = 0x01000193u + tid, act = 0u;\n"
        "  for (uint i = tid; i < cap; i += 64u) {\n"
        "    vec4 pm = p_soa[i], vt = p_soa[cap + i], sp = p_soa[2u * cap + i], ph = p_soa[3u * cap + i], mt = p_soa[11u * cap + i];\n"
        "    bool bad = sw_is_nonfinite(pm.x) || sw_is_nonfinite(pm.y) || sw_is_nonfinite(pm.z) || sw_is_nonfinite(pm.w) ||\n"
        "               sw_is_nonfinite(vt.x) || sw_is_nonfinite(vt.y) || sw_is_nonfinite(vt.z) || sw_is_nonfinite(vt.w) ||\n"
        "               sw_is_nonfinite(sp.x) || sw_is_nonfinite(sp.y) || sw_is_nonfinite(sp.z) || sw_is_nonfinite(sp.w) || sw_is_nonfinite(ph.z);\n"
        "    if (bad) nans += 1u;\n"
        "    else if (pm.w > 0.0) {\n"
        "      act += 1u;\n"
        "      vec4 va = vec4(pm.w, sp.x, sp.y, sp.z);\n"
        "      precise vec4 ta = ma_s + va;\n"
        "      ma_c += mix((va - ta) + ma_s, (ma_s - ta) + va, greaterThanEqual(abs(ma_s), abs(va)));\n"
        "      ma_s = ta;\n"
        "      vec2 vb = vec2(sp.w, sp.y * clamp(ph.y, 0.0, 1.0));\n"
        "      precise vec2 tb = mb_s + vb;\n"
        "      mb_c += mix((vb - tb) + mb_s, (mb_s - tb) + vb, greaterThanEqual(abs(mb_s), abs(vb)));\n"
        "      mb_s = tb;\n"
        "      t_max = max(t_max, vt.w);\n"
        "      if (sp.w > 1.0e-7) y_h2_max = max(y_h2_max, pm.y);\n"
        "      xi_tot += mt.y; e_kin += 0.5 * pm.w * dot(vt.xyz, vt.xyz); e_th += ph.z; q_tot += ph.w;\n"
        "    }\n"
        "    uint w0 = floatBitsToUint(pm.x) ^ (floatBitsToUint(pm.y) * 0x9e3779b1u) ^ floatBitsToUint(pm.z);\n"
        "    uint w1 = floatBitsToUint(vt.w) ^ (floatBitsToUint(sp.x) * 0x85ebca77u) ^ floatBitsToUint(sp.w);\n"
        "    h_lo = (h_lo ^ w0) * 0x01000193u; h_hi = (h_hi ^ w1) * 0x01000193u;\n"
        "  }\n"
        "  tr_a_s[tid] = ma_s; tr_a_c[tid] = ma_c;\n"
        "  tr_b[tid] = vec4(mb_s.x, mb_s.y, t_max, y_h2_max); tr_b_c[tid] = mb_c;\n"
        "  tr_c[tid] = vec4(xi_tot, e_kin, e_th, q_tot); tr_u[tid] = uvec4(nans, h_lo, h_hi, act);\n"
        "  memoryBarrierShared(); barrier();\n"
        "  for (uint s = 32u; s > 0u; s >>= 1u) {\n"
        "    if (tid < s) {\n"
        "      precise vec4 as = tr_a_s[tid], bs = tr_a_s[tid + s], t0 = as + bs;\n"
        "      precise vec4 d0 = mix((bs - t0) + as, (as - t0) + bs, greaterThanEqual(abs(as), abs(bs)));\n"
        "      tr_a_s[tid] = t0; tr_a_c[tid] = tr_a_c[tid] + tr_a_c[tid + s] + d0;\n"
        "      vec4 ob = tr_b[tid + s], oc = tr_c[tid + s]; uvec4 ou = tr_u[tid + s];\n"
        "      precise vec2 b0 = tr_b[tid].xy, b1 = ob.xy, tb2 = b0 + b1;\n"
        "      precise vec2 db2 = mix((b1 - tb2) + b0, (b0 - tb2) + b1, greaterThanEqual(abs(b0), abs(b1)));\n"
        "      tr_b[tid] = vec4(tb2.x, tb2.y, max(tr_b[tid].z, ob.z), max(tr_b[tid].w, ob.w));\n"
        "      tr_b_c[tid] = tr_b_c[tid] + tr_b_c[tid + s] + db2;\n"
        "      tr_c[tid] += oc;\n"
        "      tr_u[tid] = uvec4(tr_u[tid].x + ou.x, (tr_u[tid].y ^ ou.y) * 0x01000193u, (tr_u[tid].z ^ ou.z) * 0x01000193u, tr_u[tid].w + ou.w);\n"
        "    }\n"
        "    memoryBarrierShared(); barrier();\n"
        "  }\n"
        "  if (tid == 0u) {\n"
        "    precise vec4 ra = tr_a_s[0u] + tr_a_c[0u];\n"
        "    precise vec2 rb2 = tr_b[0u].xy + tr_b_c[0u];\n"
        "    vec4 rb = vec4(rb2.x, rb2.y, tr_b[0u].z, tr_b[0u].w); vec4 rc = tr_c[0u]; uvec4 ru = tr_u[0u];\n"
        "    telemetry_out[0u] = floatBitsToUint(ra.x); telemetry_out[1u] = floatBitsToUint(ra.y);\n"
        "    telemetry_out[2u] = floatBitsToUint(ra.z); telemetry_out[3u] = floatBitsToUint(ra.w);\n"
        "    telemetry_out[4u] = floatBitsToUint(rb.x); telemetry_out[5u] = floatBitsToUint(rb.y);\n"
        "    telemetry_out[6u] = floatBitsToUint(rb.z); telemetry_out[7u] = floatBitsToUint(rb.w);\n"
        "    telemetry_out[8u] = floatBitsToUint(rc.x); telemetry_out[9u] = floatBitsToUint(rc.y);\n"
        "    telemetry_out[10u] = floatBitsToUint(rc.z); telemetry_out[11u] = floatBitsToUint(rc.w);\n"
        "    telemetry_out[12u] = ru.x; telemetry_out[13u] = ru.y; telemetry_out[14u] = ru.z; telemetry_out[15u] = ru.w;\n"
        "  }\n"
        "}\n"
    );

    return out->oom ? EWGSL_ERR_ALLOC : EWGSL_OK;
}

/* ============================================================================
 * Backend 5: Portable C99 (`-ffp-contract=off`) Reference Header & Solver
 * ========================================================================== */

EshkolWgslStatus eshkol_emit_sw_c99(const EshkolSwKernelSpec* spec, EshkolWgslBuf* out) {
    if (!sw_spec_valid(spec) || !out) return EWGSL_ERR_INVALID_ARG;
    EshkolWgslStatus st = EWGSL_OK;

    swbuf_cat(out,
        "/* ==========================================================================\n"
        " * ULG 2.0 Phase 10A — Emitted C99 Reference Laws & Solver (`sodium-water`)\n"
        " * Generated directly from `sodium_water_multimat.esk` by\n"
        " * `eshkol_sodium_water_emitter.c` (compile with `-std=c99 -ffp-contract=off`).\n"
        " * ========================================================================== */\n\n"
        "#ifndef ULG_CORE_SODIUM_WATER_EMITTED_C99_H\n"
        "#define ULG_CORE_SODIUM_WATER_EMITTED_C99_H\n\n"
        "#include <math.h>\n"
        "#include <stdint.h>\n"
        "#include <stdlib.h>\n"
        "#include <string.h>\n\n"
        "#define SW_C99_M_NA    0.02298977\n"
        "#define SW_C99_M_H2O   0.01801528\n"
        "#define SW_C99_M_NAOH  0.03999711\n"
        "#define SW_C99_M_H2    0.00201588\n"
        "#define SW_C99_M_RXN   0.08201010\n"
        "#define SW_C99_R_H2    (SW_C99_M_H2 / SW_C99_M_RXN)\n"
        "#define SW_C99_R_NAOH  (1.0 - SW_C99_R_H2)\n"
        "#define SW_C99_CP_NA   1230.0\n"
        "#define SW_C99_CP_H2O  4184.0\n"
        "#define SW_C99_CP_NAOH 1490.0\n"
        "#define SW_C99_CP_H2   14304.0\n"
        "#define SW_C99_T_IGN   820.0\n"
        "#define SW_C99_H2_LHV  1.2e8\n\n"
        "typedef struct SwParamsC99 {\n"
        "    uint32_t u0[4];\n"
        "    float u1[4], u2[4], u3[4], u4[4], u5[4], u6[4];\n"
        "    uint32_t u7[4];\n"
        "} SwParamsC99;\n\n"
        "typedef struct SwTelemetryC99 {\n"
        "    double m_tot, m_na, m_h2o, m_naoh, m_h2, m_steam;\n"
        "    double t_max, y_h2_max, xi_tot, e_kin, e_therm, q_rxn_tot;\n"
        "    double elem_na_kg, elem_h_kg, elem_o_kg;\n"
        "    uint32_t nan_count, active_p_count, hash_lo, hash_hi;\n"
        "} SwTelemetryC99;\n\n"
    );

    swbuf_cat(out, "static inline double sw_c99_arrhenius_rate(double T_k, double A_rxn, double Ea_R) {\n    return ");
    st = sw_emit_c_expr(spec->arrhenius_rate_expr, SW_LANG_C99_F64, out);
    if (st != EWGSL_OK) return st;

    swbuf_cat(out, ";\n}\nstatic inline double sw_c99_water_tait_pressure(double J, double K_w) {\n    return ");
    st = sw_emit_c_expr(spec->water_tait_expr, SW_LANG_C99_F64, out);
    if (st != EWGSL_OK) return st;

    swbuf_cat(out, ";\n}\nstatic inline double sw_c99_sodium_iso_pressure(double J, double K_na) {\n    return ");
    st = sw_emit_c_expr(spec->sodium_iso_expr, SW_LANG_C99_F64, out);
    if (st != EWGSL_OK) return st;

    swbuf_cat(out, ";\n}\nstatic inline double sw_c99_sodium_iso_dp_dj(double J, double K_na) {\n    (void)J; (void)K_na;\n    return ");
    st = sw_emit_c_expr(spec->sodium_iso_dp_dj_expr, SW_LANG_C99_F64, out);
    if (st != EWGSL_OK) return st;

    swbuf_cat(out, ";\n}\nstatic inline double sw_c99_gas_ideal_pressure(double rho_g, double R_spec, double T_k) {\n    return ");
    st = sw_emit_c_expr(spec->gas_ideal_expr, SW_LANG_C99_F64, out);
    if (st != EWGSL_OK) return st;

    swbuf_cat(out, ";\n}\nstatic inline double sw_c99_gas_ideal_dp_drho(double rho_g, double R_spec, double T_k) {\n    (void)rho_g; (void)R_spec; (void)T_k;\n    return ");
    st = sw_emit_c_expr(spec->gas_ideal_dp_drho_expr, SW_LANG_C99_F64, out);
    if (st != EWGSL_OK) return st;

    swbuf_cat(out, ";\n}\nstatic inline double sw_c99_thermal_diffusivity(double k_th, double rho, double cp) {\n    return ");
    st = sw_emit_c_expr(spec->thermal_diff_expr, SW_LANG_C99_F64, out);
    if (st != EWGSL_OK) return st;

    swbuf_cat(out, ";\n}\nstatic inline double sw_c99_h2_flare_rate(double T_k, double T_ign, double A_flare) {\n    return ");
    st = sw_emit_c_expr(spec->h2_flare_expr, SW_LANG_C99_F64, out);
    if (st != EWGSL_OK) return st;

    swbuf_cat(out,
        ";\n}\n\n"
        "static inline double sw_c99_clamp(double x, double lo, double hi) { return x < lo ? lo : (x > hi ? hi : x); }\n"
        "static inline int sw_c99_clampi(int x, int lo, int hi) { return x < lo ? lo : (x > hi ? hi : x); }\n"
        "static inline double sw_c99_t_ign_h2(uint32_t u7_y) {\n"
        "    if (u7_y == 0u) return SW_C99_T_IGN;\n"
        "    float tf = 0.0f; memcpy(&tf, &u7_y, sizeof(tf));\n"
        "    return (isfinite(tf) && tf >= 300.0f && tf <= 4000.0f) ? (double)tf : SW_C99_T_IGN;\n"
        "}\n"
        "static inline double sw_c99_species_cp(double m_na, double m_h2o, double m_naoh, double m_h2) {\n"
        "    return fmax(1.0e-6, m_na * SW_C99_CP_NA + m_h2o * SW_C99_CP_H2O + m_naoh * SW_C99_CP_NAOH + m_h2 * SW_C99_CP_H2);\n"
        "}\n"
        "static inline double sw_c99_node_conductance(double m, double C_i, double dx, double k_scale) {\n"
        "    double inv_dx = 1.0 / fmax(dx, 1.0e-5);\n"
        "    double rho_i = fmax(m * inv_dx * inv_dx * inv_dx, 10.0);\n"
        "    double cp_i = fmax(C_i / fmax(m, 1.0e-12), 200.0);\n"
        "    double alpha = sw_c99_thermal_diffusivity(8.0 * k_scale, rho_i, cp_i);\n"
        "    return fmax(0.0, alpha * rho_i * cp_i * dx);\n"
        "}\n"
        "static inline void sw_c99_default_params(SwParamsC99* p, uint32_t cap, uint32_t n_substeps) {\n"
        "    memset(p, 0, sizeof(*p));\n"
        "    p->u0[0] = cap; p->u0[1] = n_substeps; p->u0[2] = 32u; p->u0[3] = 7u;\n"
        "    p->u1[0] = 0.001f; p->u1[1] = 3.0f / 32.0f; p->u1[2] = 32.0f / 3.0f; p->u1[3] = -9.81f;\n"
        "    p->u2[0] = 3.0f; p->u2[1] = 3.0f; p->u2[2] = 3.0f; p->u2[3] = 1.0f;\n"
        "    p->u3[0] = 2900.0f; p->u3[1] = 280200.0f; p->u3[2] = 4.0e5f; p->u3[3] = 1.5e5f;\n"
        "    p->u4[0] = 1.5e5f; p->u4[1] = 4124.2f; p->u4[2] = 461.5f; p->u4[3] = 1.0f;\n"
        "    p->u5[0] = 370.95f; p->u5[1] = 113000.0f; p->u5[2] = 373.15f; p->u5[3] = 2257000.0f;\n"
        "    p->u6[0] = 293.15f; p->u6[1] = 2.5e4f; p->u6[2] = 1.8e5f; p->u6[3] = 0.15f;\n"
        "    p->u7[2] = 32u * 32u * 32u;\n"
        "}\n\n"
        "static inline void sw_c99_invert_enthalpy(\n"
        "    double H_in, double m_na, double m_h2o, double m_naoh, double m_h2,\n"
        "    double t_melt, double l_fus, double t_boil, double l_vap,\n"
        "    double* out_T, double* out_am, double* out_av, double* out_H\n"
        ") {\n"
        "    double cp = sw_c99_species_cp(m_na, m_h2o, m_naoh, m_h2);\n"
        "    double q_fus = m_na * l_fus, q_vap = m_h2o * l_vap;\n"
        "    double h_min = cp * 200.0, h_mlo = cp * t_melt, h_mhi = h_mlo + q_fus;\n"
        "    double h_blo = h_mhi + cp * (t_boil - t_melt), h_bhi = h_blo + q_vap;\n"
        "    double H = sw_c99_clamp(H_in, h_min, h_bhi + cp * (4500.0 - t_boil));\n"
        "    double T = 293.15, am = 0.0, av = 0.0;\n"
        "    if (H <= h_mlo) T = H / cp;\n"
        "    else if (H <= h_mhi) { T = t_melt; am = (q_fus > 1.0e-9) ? sw_c99_clamp((H - h_mlo) / q_fus, 0.0, 1.0) : 1.0; }\n"
        "    else if (H <= h_blo) { T = t_melt + (H - h_mhi) / cp; am = 1.0; }\n"
        "    else if (H <= h_bhi) { T = t_boil; am = 1.0; av = (q_vap > 1.0e-9) ? sw_c99_clamp((H - h_blo) / q_vap, 0.0, 1.0) : 1.0; }\n"
        "    else { T = t_boil + (H - h_bhi) / cp; am = 1.0; av = 1.0; }\n"
        "    *out_T = sw_c99_clamp(T, 200.0, 4500.0); *out_am = am; *out_av = av; *out_H = H;\n"
        "}\n\n"
        "static inline void sw_c99_bspline_w(double f, double w[3]) {\n"
        "    double a = 1.5 - f, b = f - 1.0, c = f - 0.5;\n"
        "    w[0] = fmax(0.0, 0.5 * a * a); w[1] = fmax(0.0, 0.75 - b * b); w[2] = fmax(0.0, 0.5 * c * c);\n"
        "}\n\n"
        "static inline double sw_c99_eval_intra_rxn(double M_Na, double M_H2O, double T_rxn, double A_eff, double Ea_R, double dt) {\n"
        "    if (!(M_Na > 1.0e-9) || !(M_H2O > 1.0e-9)) return 0.0;\n"
        "    double k_arr = sw_c99_arrhenius_rate(T_rxn, A_eff, Ea_R);\n"
        "    double geom = (2.0 * fmin(M_Na, M_H2O)) / fmax(M_Na + M_H2O, 1.0e-9);\n"
        "    double xi_na = M_Na / (2.0 * SW_C99_M_NA), xi_w = M_H2O / (2.0 * SW_C99_M_H2O);\n"
        "    double xi_max = fmin(xi_na, xi_w);\n"
        "    double xi_cand = sw_c99_clamp(xi_max * k_arr * geom * dt, 0.0, 0.5 * xi_max);\n"
        "    double f_na_c = (2.0 * SW_C99_M_NA * xi_cand) / M_Na;\n"
        "    double f_w_c = (2.0 * SW_C99_M_H2O * xi_cand) / M_H2O;\n"
        "    if (!(f_na_c >= 1.0e-5) || !(f_w_c >= 1.0e-5)) return 0.0;\n"
        "    return xi_cand;\n"
        "}\n"
        "static inline double sw_c99_eval_face_rxn(\n"
        "    double M_Na_rem_src, double M_H2O_rem_dst, double T_src, double T_dst,\n"
        "    double M_Na_tot_src, double M_H2O_tot_dst, double A_eff, double Ea_R, double dt\n"
        ") {\n"
        "    if (!(M_Na_rem_src > 1.0e-9) || !(M_H2O_rem_dst > 1.0e-9)) return 0.0;\n"
        "    double T_face = sw_c99_clamp(0.5 * (T_src + T_dst), 200.0, 4500.0);\n"
        "    double xi_na = M_Na_rem_src / (2.0 * SW_C99_M_NA), xi_w = M_H2O_rem_dst / (2.0 * SW_C99_M_H2O);\n"
        "    double xi_rem = fmin(xi_na, xi_w), xi_cap = (0.5 / 6.0) * xi_rem;\n"
        "    double k_arr = sw_c99_arrhenius_rate(T_face, A_eff, Ea_R);\n"
        "    double geom = (2.0 * fmin(M_Na_rem_src, M_H2O_rem_dst)) / fmax(M_Na_rem_src + M_H2O_rem_dst, 1.0e-9);\n"
        "    double xi_cand = sw_c99_clamp(xi_rem * k_arr * geom * dt, 0.0, xi_cap);\n"
        "    if (!((2.0 * SW_C99_M_NA * xi_cand) >= 1.0e-5 * M_Na_tot_src) ||\n"
        "        !((2.0 * SW_C99_M_H2O * xi_cand) >= 1.0e-5 * M_H2O_tot_dst)) return 0.0;\n"
        "    return xi_cand;\n"
        "}\n\n"
        "static inline int sw_c99_step_substeps(const SwParamsC99* sw, float* p_soa, uint32_t substeps) {\n"
        "    if (!sw || !p_soa || sw->u0[2] < 4u || sw->u0[2] > 32u) return -1;\n"
        "    const uint32_t cap = sw->u0[0], gn = sw->u0[2], n_grid = gn * gn * gn, flags = sw->u0[3];\n"
        "    const double dt = (double)sw->u1[0], dx = (double)sw->u1[1], inv_dx = (double)sw->u1[2], g_y = (double)sw->u1[3];\n"
        "    const double cfl_v2 = (dx / fmax(dt, 1.0e-5)) * (dx / fmax(dt, 1.0e-5));\n"
        "    const double t_ign_h2 = sw_c99_t_ign_h2(sw->u7[1]);\n"
        "    double* cell_sp = (double*)calloc((size_t)n_grid * 7u, sizeof(double));\n"
        "    double* cell_rx = (double*)calloc((size_t)n_grid * 4u, sizeof(double));\n"
        "    double* cell_st = (double*)calloc((size_t)n_grid * 4u, sizeof(double));\n"
        "    double* grid_a  = (double*)calloc((size_t)n_grid * 8u, sizeof(double));\n"
        "    double* grid_b  = (double*)calloc((size_t)n_grid * 8u, sizeof(double));\n"
        "    if (!cell_sp || !cell_rx || !cell_st || !grid_a || !grid_b) { free(cell_sp); free(cell_rx); free(cell_st); free(grid_a); free(grid_b); return -1; }\n"
        "    for (uint32_t step = 0u; step < substeps; ++step) {\n"
        "        memset(cell_sp, 0, sizeof(double) * (size_t)n_grid * 7u);\n"
        "        memset(cell_rx, 0, sizeof(double) * (size_t)n_grid * 4u);\n"
        "        memset(cell_st, 0, sizeof(double) * (size_t)n_grid * 4u);\n"
        "        memset(grid_a,  0, sizeof(double) * (size_t)n_grid * 8u);\n"
        "        /* Pass A: Cell species & thermal reduction in exact ascending pidx order */\n"
        "        for (uint32_t pi = 0u; pi < cap; ++pi) {\n"
        "            const float* pm = p_soa + 4u * pi;\n"
        "            if (pm[3] <= 0.0f) continue;\n"
        "            double gx = sw_c99_clamp((double)pm[0] * inv_dx, 1.1, (double)gn - 2.1);\n"
        "            double gy = sw_c99_clamp((double)pm[1] * inv_dx, 1.1, (double)gn - 2.1);\n"
        "            double gz = sw_c99_clamp((double)pm[2] * inv_dx, 1.1, (double)gn - 2.1);\n"
        "            uint32_t bx = (uint32_t)sw_c99_clampi((int)floor(gx - 0.5), 0, (int)gn - 3);\n"
        "            uint32_t by = (uint32_t)sw_c99_clampi((int)floor(gy - 0.5), 0, (int)gn - 3);\n"
        "            uint32_t bz = (uint32_t)sw_c99_clampi((int)floor(gz - 0.5), 0, (int)gn - 3);\n"
        "            uint32_t cid = (bz * gn + by) * gn + bx;\n"
        "            const float* sp = p_soa + 4u * (2u * cap + pi);\n"
        "            double T_p = (double)p_soa[4u * (cap + pi) + 3u];\n"
        "            double cp_p = sw_c99_species_cp(sp[0], sp[1], sp[2], sp[3]);\n"
        "            double* cs = cell_sp + (size_t)cid * 7u;\n"
        "            cs[0] += sp[0]; cs[1] += sp[1]; cs[2] += sp[2]; cs[3] += sp[3]; cs[4] += cp_p; cs[5] += cp_p * T_p;\n"
        "            if (T_p > cs[6]) cs[6] = T_p;\n"
        "        }\n"
        "        for (uint32_t cid = 0u; cid < n_grid; ++cid) {\n"
        "            const double* cs = cell_sp + (size_t)cid * 7u;\n"
        "            double M_Na = cs[0], M_H2O = cs[1], M_NaOH = cs[2], M_H2 = cs[3], C_c = cs[4], E_c = cs[5];\n"
        "            double M_tot = M_Na + M_H2O + M_NaOH + M_H2;\n"
        "            if (M_tot <= 0.0) continue;\n"
        "            double T_c = (C_c > 1.0e-6) ? sw_c99_clamp(E_c / C_c, 200.0, 4500.0) : (double)sw->u6[0];\n"
        "            double T_rxn = sw_c99_clamp(0.5 * (T_c + fmax(T_c, cs[6])), 200.0, 4500.0);\n"
        "            double f_Na = 0.0, f_H2O = 0.0, q_fl = 0.0, xi = 0.0;\n"
        "            if ((flags & 4u) != 0u && M_Na > 1.0e-9 && M_H2O > 1.0e-9) {\n"
        "                double k_arr = sw_c99_arrhenius_rate(T_rxn, (double)sw->u6[2] * (double)sw->u2[3], (double)sw->u3[0]);\n"
        "                double geom = (2.0 * fmin(M_Na, M_H2O)) / fmax(M_Na + M_H2O, 1.0e-9);\n"
        "                double xi_na = M_Na / (2.0 * SW_C99_M_NA), xi_w = M_H2O / (2.0 * SW_C99_M_H2O);\n"
        "                double xi_max = fmin(xi_na, xi_w);\n"
        "                double xi_c = sw_c99_clamp(xi_max * k_arr * geom * dt, 0.0, 0.5 * xi_max);\n"
        "                double fn_c = fmin(0.5, (2.0 * SW_C99_M_NA * xi_c) / M_Na);\n"
        "                double fw_c = fmin(0.5, (2.0 * SW_C99_M_H2O * xi_c) / M_H2O);\n"
        "                if (fn_c >= 1.0e-5 && fw_c >= 1.0e-5) {\n"
        "                    if (xi_na <= xi_w) {\n"
        "                        f_Na = fn_c; xi = (f_Na * M_Na) / (2.0 * SW_C99_M_NA);\n"
        "                        f_H2O = fmin(0.5, (2.0 * SW_C99_M_H2O * xi) / M_H2O);\n"
        "                    } else {\n"
        "                        f_H2O = fw_c; xi = (f_H2O * M_H2O) / (2.0 * SW_C99_M_H2O);\n"
        "                        f_Na = fmin(0.5, (2.0 * SW_C99_M_NA * xi) / M_Na);\n"
        "                    }\n"
        "                }\n"
        "            }\n"
        "            if ((flags & 1u) != 0u && T_rxn > t_ign_h2 && M_H2 > 1.0e-9 && (M_Na + M_H2O) < 0.35 * M_tot) {\n"
        "                q_fl = sw_c99_h2_flare_rate(T_rxn, t_ign_h2, 1.0) * 2.5e6 * dt;\n"
        "            }\n"
        "            double* cr = cell_rx + (size_t)cid * 4u;\n"
        "            cr[0] = f_Na; cr[1] = f_H2O; cr[2] = q_fl; cr[3] = xi;\n"
        "            double* cst = cell_st + (size_t)cid * 4u;\n"
        "            cst[0] = M_Na; cst[1] = M_H2O; cst[2] = T_rxn; cst[3] = q_fl;\n"
        "        }\n"
        "        /* Pass B: P2G momentum, stress, thermal & gas fractions */\n"
        "        for (uint32_t pi = 0u; pi < cap; ++pi) {\n"
        "            const float* pm = p_soa + 4u * pi; double mass = (double)pm[3]; if (mass <= 0.0) continue;\n"
        "            const float* vt = p_soa + 4u * (cap + pi); const float* sp = p_soa + 4u * (2u * cap + pi);\n"
        "            const float* ph = p_soa + 4u * (3u * cap + pi);\n"
        "            const float* f0 = p_soa + 4u * (4u * cap + pi); const float* f1 = p_soa + 4u * (5u * cap + pi); const float* f2 = p_soa + 4u * (6u * cap + pi);\n"
        "            const float* c0 = p_soa + 4u * (7u * cap + pi); const float* c1 = p_soa + 4u * (8u * cap + pi); const float* c2 = p_soa + 4u * (9u * cap + pi);\n"
        "            double gx = sw_c99_clamp((double)pm[0] * inv_dx, 1.1, (double)gn - 2.1);\n"
        "            double gy = sw_c99_clamp((double)pm[1] * inv_dx, 1.1, (double)gn - 2.1);\n"
        "            double gz = sw_c99_clamp((double)pm[2] * inv_dx, 1.1, (double)gn - 2.1);\n"
        "            int bx = sw_c99_clampi((int)floor(gx - 0.5), 0, (int)gn - 3);\n"
        "            int by = sw_c99_clampi((int)floor(gy - 0.5), 0, (int)gn - 3);\n"
        "            int bz = sw_c99_clampi((int)floor(gz - 0.5), 0, (int)gn - 3);\n"
        "            uint32_t cid = ((uint32_t)bz * gn + (uint32_t)by) * gn + (uint32_t)bx;\n"
        "            const double* rx = cell_rx + (size_t)cid * 4u;\n"
        "            double vol0 = fmax(1.0e-7, (double)f2[3]);\n"
        "            double det_f = (double)f0[0]*((double)f1[1]*f2[2] - (double)f1[2]*f2[1]) -\n"
        "                           (double)f0[1]*((double)f1[0]*f2[2] - (double)f1[2]*f2[0]) +\n"
        "                           (double)f0[2]*((double)f1[0]*f2[1] - (double)f1[1]*f2[0]);\n"
        "            double J = (det_f > 0.05) ? sw_c99_clamp(det_f, 0.45, 2.2) : 0.5;\n"
        "            double inv_m = 1.0 / mass, am = sw_c99_clamp(ph[0], 0.0, 1.0), av = sw_c99_clamp(ph[1], 0.0, 1.0);\n"
        "            double y_na_s = ((double)sp[0] * inv_m) * (1.0 - am), y_na_l = ((double)sp[0] * inv_m) * am;\n"
        "            double y_liq = ((double)sp[1] * (1.0 - av) + (double)sp[2]) * inv_m;\n"
        "            double p_na = sw_c99_sodium_iso_pressure(J, (double)sw->u3[2]);\n"
        "            double p_w = fmax(0.0, sw_c99_water_tait_pressure(J, (double)sw->u4[0]));\n"
        "            double dm_inst = (double)sp[0] * rx[0] + (double)sp[1] * rx[1];\n"
        "            double m_h2_eff = (double)sp[3] + dm_inst * SW_C99_R_H2, m_st_eff = (double)sp[1] * av;\n"
        "            double cp_p = sw_c99_species_cp(sp[0], sp[1], sp[2], sp[3]);\n"
        "            double T_eff = sw_c99_clamp((double)vt[3] + (dm_inst / SW_C99_M_RXN) * (double)sw->u3[1] / cp_p, 200.0, 4500.0);\n"
        "            double v_cur = fmax(vol0 * J, 1.0e-7);\n"
        "            double p_gas_raw = sw_c99_gas_ideal_pressure(m_h2_eff / v_cur, (double)sw->u4[1], T_eff) +\n"
        "                               sw_c99_gas_ideal_pressure(m_st_eff / v_cur, (double)sw->u4[2], T_eff);\n"
        "            double p_gas = fmin(fmax(0.0, p_gas_raw), fmin(3.5e5, 0.04 * (mass / vol0) * cfl_v2));\n"
        "            double p_iso = y_na_s * p_na + y_na_l * fmin(p_na, 0.0) - y_liq * p_w - p_gas;\n"
        "            double b00 = (double)f0[0]*f0[0] + (double)f1[0]*f1[0] + (double)f2[0]*f2[0];\n"
        "            double b11 = (double)f0[1]*f0[1] + (double)f1[1]*f1[1] + (double)f2[1]*f2[1];\n"
        "            double b22 = (double)f0[2]*f0[2] + (double)f1[2]*f1[2] + (double)f2[2]*f2[2];\n"
        "            double b01 = (double)f0[0]*f0[1] + (double)f1[0]*f1[1] + (double)f2[0]*f2[1];\n"
        "            double b02 = (double)f0[0]*f0[2] + (double)f1[0]*f1[2] + (double)f2[0]*f2[2];\n"
        "            double b12 = (double)f0[1]*f0[2] + (double)f1[1]*f1[2] + (double)f2[1]*f2[2];\n"
        "            double gj = (y_na_s * (double)sw->u3[3]) * pow(J, -2.0 / 3.0);\n"
        "            double p_minus = p_iso - (b00 + b11 + b22) * gj / 3.0;\n"
        "            double mu_v = (1.0 - y_na_s) * fmin((double)sw->u4[0] * dt * 0.15, 250.0);\n"
        "            double t01 = gj * b01 + mu_v * ((double)c0[1] + c1[0]);\n"
        "            double t02 = gj * b02 + mu_v * ((double)c0[2] + c2[0]);\n"
        "            double t12 = gj * b12 + mu_v * ((double)c1[2] + c2[1]);\n"
        "            double s_dx = -4.0 * dt * inv_dx;\n"
        "            double A0[3] = { mass*dx*c0[0] + (p_minus + gj*b00 + mu_v*2.0*c0[0])*vol0*s_dx, mass*dx*c0[1] + t01*vol0*s_dx, mass*dx*c0[2] + t02*vol0*s_dx };\n"
        "            double A1[3] = { mass*dx*c1[0] + t01*vol0*s_dx, mass*dx*c1[1] + (p_minus + gj*b11 + mu_v*2.0*c1[1])*vol0*s_dx, mass*dx*c1[2] + t12*vol0*s_dx };\n"
        "            double A2[3] = { mass*dx*c2[0] + t02*vol0*s_dx, mass*dx*c2[1] + t12*vol0*s_dx, mass*dx*c2[2] + (p_minus + gj*b22 + mu_v*2.0*c2[2])*vol0*s_dx };\n"
        "            double fx = gx - bx, fy = gy - by, fz = gz - bz, wx[3], wy[3], wz[3];\n"
        "            sw_c99_bspline_w(fx, wx); sw_c99_bspline_w(fy, wy); sw_c99_bspline_w(fz, wz);\n"
        "            for (int c = 0; c < 3; ++c) for (int b = 0; b < 3; ++b) for (int a = 0; a < 3; ++a) {\n"
        "                double w = wx[a] * wy[b] * wz[c]; if (w <= 0.0) continue;\n"
        "                uint32_t ni = (((uint32_t)(bz + c) * gn) + (uint32_t)(by + b)) * gn + (uint32_t)(bx + a);\n"
        "                double* g = grid_a + (size_t)ni * 8u;\n"
        "                double dx0 = (double)a - fx, dy0 = (double)b - fy, dz0 = (double)c - fz;\n"
        "                g[0] += w * (mass*vt[0] + A0[0]*dx0 + A1[0]*dy0 + A2[0]*dz0);\n"
        "                g[1] += w * (mass*vt[1] + A0[1]*dx0 + A1[1]*dy0 + A2[1]*dz0);\n"
        "                g[2] += w * (mass*vt[2] + A0[2]*dx0 + A1[2]*dy0 + A2[2]*dz0);\n"
        "                g[3] += w * (cp_p * (double)vt[3]);\n"
        "                g[4] += w * mass; g[5] += w * cp_p; g[6] += w * m_h2_eff; g[7] += w * m_st_eff;\n"
        "            }\n"
        "        }\n"
        "        /* Normalize grid_a -> velocity, T, h2_frac, st_frac */\n"
        "        for (uint32_t ni = 0u; ni < n_grid; ++ni) {\n"
        "            double* g = grid_a + (size_t)ni * 8u; double m = g[4];\n"
        "            if (m > 1.0e-12) {\n"
        "                g[0] /= m; g[1] /= m; g[2] /= m;\n"
        "                g[3] = (g[5] > 1.0e-6) ? sw_c99_clamp(g[3] / g[5], 200.0, 4500.0) : (double)sw->u6[0];\n"
        "                g[6] = sw_c99_clamp(g[6] / m, 0.0, 1.0); g[7] = sw_c99_clamp(g[7] / m, 0.0, 1.0);\n"
        "            } else { g[0] = 0.0; g[1] = 0.0; g[2] = 0.0; g[3] = (double)sw->u6[0]; g[4] = 0.0; g[5] = 0.0; g[6] = 0.0; g[7] = 0.0; }\n"
        "        }\n"
        "        /* Grid update: gravity + buoyancy + exact symmetric 6-nbr thermal conduction + BCs */\n"
        "        for (uint32_t iz = 0u; iz < gn; ++iz) for (uint32_t iy = 0u; iy < gn; ++iy) for (uint32_t ix = 0u; ix < gn; ++ix) {\n"
        "            uint32_t ni = (iz * gn + iy) * gn + ix;\n"
        "            const double* ga = grid_a + (size_t)ni * 8u; double* gb = grid_b + (size_t)ni * 8u;\n"
        "            double m = ga[4], C_i = ga[5];\n"
        "            if (!(m > 1.0e-12)) { gb[0]=0; gb[1]=0; gb[2]=0; gb[3]=sw->u6[0]; gb[4]=0; gb[5]=0; gb[6]=0; gb[7]=0; continue; }\n"
        "            double vx = ga[0], vy = ga[1], vz = ga[2], T_i = ga[3], dT_i = 0.0;\n"
        "            double phi_h2 = (ga[6] * 150.0) / (1.0 + ga[6] * 150.0), phi_st = (ga[7] * 15.0) / (1.0 + ga[7] * 15.0);\n"
        "            vy += (g_y + 24.5 * fmin(1.0, phi_h2 + 0.65 * phi_st)) * dt;\n"
        "            if (sw->u6[3] > 0.0f) { double dp = exp(-(double)sw->u6[3] * dt); vx *= dp; vy *= dp; vz *= dp; }\n"
        "            if ((flags & 2u) != 0u && C_i > 1.0e-6) {\n"
        "                double Gi = sw_c99_node_conductance(m, C_i, dx, (double)sw->u4[3]), dE = 0.0;\n"
        "                uint32_t nbrs[6]; int nn = 0;\n"
        "                if (ix > 0u) nbrs[nn++] = ni - 1u;\n"
        "                if (ix + 1u < gn) nbrs[nn++] = ni + 1u;\n"
        "                if (iy > 0u) nbrs[nn++] = ni - gn;\n"
        "                if (iy + 1u < gn) nbrs[nn++] = ni + gn;\n"
        "                if (iz > 0u) nbrs[nn++] = ni - gn*gn;\n"
        "                if (iz + 1u < gn) nbrs[nn++] = ni + gn*gn;\n"
        "                for (int k = 0; k < nn; ++k) {\n"
        "                    const double* gj_n = grid_a + (size_t)nbrs[k] * 8u;\n"
        "                    if (gj_n[4] > 1.0e-12 && gj_n[5] > 1.0e-6) {\n"
        "                        double Gj = sw_c99_node_conductance(gj_n[4], gj_n[5], dx, (double)sw->u4[3]);\n"
        "                        double Gij = (2.0 * Gi * Gj) / fmax(Gi + Gj, 1.0e-12);\n"
        "                        double Gdt = fmin(Gij * dt, 0.10 * fmin(C_i, gj_n[5]));\n"
        "                        dE += Gdt * (gj_n[3] - T_i);\n"
        "                    }\n"
        "                }\n"
        "                double dT_raw = dE / C_i;\n"
        "                double T_new = sw_c99_clamp(T_i + dT_raw, 200.0, 4500.0);\n"
        "                dT_i = (T_new > 200.0 && T_new < 4500.0) ? dT_raw : (T_new - T_i);\n"
        "                T_i = T_new;\n"
        "            }\n"
        "            if (iy <= 2u && vy < 0.0) { vy = 0.0; vx *= 0.96; vz *= 0.96; }\n"
        "            if (iy >= gn - 3u && vy > 0.0) vy = 0.0;\n"
        "            if (ix <= 2u && vx < 0.0) vx = 0.0;\n"
        "            if (ix >= gn - 3u && vx > 0.0) vx = 0.0;\n"
        "            if (iz <= 2u && vz < 0.0) vz = 0.0;\n"
        "            if (iz >= gn - 3u && vz > 0.0) vz = 0.0;\n"
        "            double v_cap = fmin(40.0, 0.45 * dx / fmax(dt, 1.0e-5)), spd = sqrt(vx*vx + vy*vy + vz*vz);\n"
        "            if (spd > v_cap) { double sc = v_cap / spd; vx *= sc; vy *= sc; vz *= sc; }\n"
        "            gb[0] = vx; gb[1] = vy; gb[2] = vz; gb[3] = T_i; gb[4] = m; gb[5] = C_i; gb[6] = dT_i; gb[7] = ga[7];\n"
        "        }\n"
        "        /* Strictly symmetric intra-cell + 6-neighbor contact-face reaction over active cells [0, gn-3]^3 */\n"
        "        {\n"
        "            const double A_eff = (double)sw->u6[2] * (double)sw->u2[3], Ea_R = (double)sw->u3[0];\n"
        "            const uint32_t gn_lim = gn - 2u;\n"
        "            for (uint32_t bz = 0u; bz < gn_lim; ++bz) for (uint32_t by = 0u; by < gn_lim; ++by) for (uint32_t bx = 0u; bx < gn_lim; ++bx) {\n"
        "                uint32_t cid = (bz * gn + by) * gn + bx;\n"
        "                const double* cst = cell_st + (size_t)cid * 4u;\n"
        "                double M_Na_c = cst[0], M_H2O_c = cst[1], T_c = cst[2], q_fl = cst[3];\n"
        "                double f_Na = 0.0, f_H2O = 0.0;\n"
        "                if ((flags & 4u) != 0u && (M_Na_c > 1.0e-9 || M_H2O_c > 1.0e-9)) {\n"
        "                    double xi_self_c = sw_c99_eval_intra_rxn(M_Na_c, M_H2O_c, T_c, A_eff, Ea_R, dt);\n"
        "                    double dM_Na_tot = 2.0 * SW_C99_M_NA * xi_self_c;\n"
        "                    double dM_H2O_tot = 2.0 * SW_C99_M_H2O * xi_self_c;\n"
        "                    double M_Na_rem_c = fmax(0.0, M_Na_c - dM_Na_tot);\n"
        "                    double M_H2O_rem_c = fmax(0.0, M_H2O_c - dM_H2O_tot);\n"
        "                    uint32_t nbrs[6]; int nn = 0;\n"
        "                    if (bx > 0u)          nbrs[nn++] = cid - 1u;\n"
        "                    if (bx + 1u < gn_lim) nbrs[nn++] = cid + 1u;\n"
        "                    if (by > 0u)          nbrs[nn++] = cid - gn;\n"
        "                    if (by + 1u < gn_lim) nbrs[nn++] = cid + gn;\n"
        "                    if (bz > 0u)          nbrs[nn++] = cid - gn * gn;\n"
        "                    if (bz + 1u < gn_lim) nbrs[nn++] = cid + gn * gn;\n"
        "                    for (int nb_i = 0; nb_i < nn; ++nb_i) {\n"
        "                        const double* nst = cell_st + (size_t)nbrs[nb_i] * 4u;\n"
        "                        double M_Na_n = nst[0], M_H2O_n = nst[1];\n"
        "                        if (!(M_Na_rem_c > 1.0e-9 && M_H2O_n > 1.0e-9) && !(M_H2O_rem_c > 1.0e-9 && M_Na_n > 1.0e-9)) continue;\n"
        "                        double T_n = nst[2];\n"
        "                        double xi_self_n = sw_c99_eval_intra_rxn(M_Na_n, M_H2O_n, T_n, A_eff, Ea_R, dt);\n"
        "                        double M_Na_rem_n = fmax(0.0, M_Na_n - 2.0 * SW_C99_M_NA * xi_self_n);\n"
        "                        double M_H2O_rem_n = fmax(0.0, M_H2O_n - 2.0 * SW_C99_M_H2O * xi_self_n);\n"
        "                        if (M_Na_rem_c > 1.0e-9 && M_H2O_rem_n > 1.0e-9) {\n"
        "                            dM_Na_tot += 2.0 * SW_C99_M_NA * sw_c99_eval_face_rxn(M_Na_rem_c, M_H2O_rem_n, T_c, T_n, M_Na_c, M_H2O_n, A_eff, Ea_R, dt);\n"
        "                        }\n"
        "                        if (M_H2O_rem_c > 1.0e-9 && M_Na_rem_n > 1.0e-9) {\n"
        "                            dM_H2O_tot += 2.0 * SW_C99_M_H2O * sw_c99_eval_face_rxn(M_Na_rem_n, M_H2O_rem_c, T_n, T_c, M_Na_n, M_H2O_c, A_eff, Ea_R, dt);\n"
        "                        }\n"
        "                    }\n"
        "                    if (M_Na_c > 1.0e-9 && dM_Na_tot > 0.0) f_Na = fmin(0.75, dM_Na_tot / M_Na_c);\n"
        "                    if (M_H2O_c > 1.0e-9 && dM_H2O_tot > 0.0) f_H2O = fmin(0.75, dM_H2O_tot / M_H2O_c);\n"
        "                }\n"
        "                double* cr = cell_rx + (size_t)cid * 4u;\n"
        "                cr[0] = f_Na; cr[1] = f_H2O; cr[2] = q_fl; cr[3] = (f_Na * M_Na_c + f_H2O * M_H2O_c) / SW_C99_M_RXN;\n"
        "            }\n"
        "        }\n"
        "        /* G2P + exact conservative stoichiometric update + enthalpy/phase inversion + F/J2 */\n"
        "        for (uint32_t pi = 0u; pi < cap; ++pi) {\n"
        "            float* pm = p_soa + 4u * pi; double m_tot = (double)pm[3]; if (m_tot <= 0.0) continue;\n"
        "            double gx = sw_c99_clamp((double)pm[0] * inv_dx, 1.1, (double)gn - 2.1);\n"
        "            double gy = sw_c99_clamp((double)pm[1] * inv_dx, 1.1, (double)gn - 2.1);\n"
        "            double gz = sw_c99_clamp((double)pm[2] * inv_dx, 1.1, (double)gn - 2.1);\n"
        "            int bx = sw_c99_clampi((int)floor(gx - 0.5), 0, (int)gn - 3);\n"
        "            int by = sw_c99_clampi((int)floor(gy - 0.5), 0, (int)gn - 3);\n"
        "            int bz = sw_c99_clampi((int)floor(gz - 0.5), 0, (int)gn - 3);\n"
        "            uint32_t cid = ((uint32_t)bz * gn + (uint32_t)by) * gn + (uint32_t)bx;\n"
        "            double fx = gx - bx, fy = gy - by, fz = gz - bz, wx[3], wy[3], wz[3];\n"
        "            sw_c99_bspline_w(fx, wx); sw_c99_bspline_w(fy, wy); sw_c99_bspline_w(fz, wz);\n"
        "            double vn[3] = {0,0,0}, c0[3] = {0,0,0}, c1[3] = {0,0,0}, c2[3] = {0,0,0}, dt_grid = 0.0;\n"
        "            for (int c = 0; c < 3; ++c) for (int b = 0; b < 3; ++b) for (int a = 0; a < 3; ++a) {\n"
        "                double w = wx[a] * wy[b] * wz[c];\n"
        "                uint32_t ni = (((uint32_t)(bz + c) * gn) + (uint32_t)(by + b)) * gn + (uint32_t)(bx + a);\n"
        "                const double* gb = grid_b + (size_t)ni * 8u;\n"
        "                double d0 = ((double)a - fx) * 4.0 * inv_dx, d1 = ((double)b - fy) * 4.0 * inv_dx, d2 = ((double)c - fz) * 4.0 * inv_dx;\n"
        "                for (int k = 0; k < 3; ++k) { vn[k] += w * gb[k]; c0[k] += w * gb[k] * d0; c1[k] += w * gb[k] * d1; c2[k] += w * gb[k] * d2; }\n"
        "                if (gb[5] > 1.0e-6) dt_grid += w * gb[6];\n"
        "            }\n"
        "            float* vt = p_soa + 4u * (cap + pi); float* sp = p_soa + 4u * (2u * cap + pi);\n"
        "            float* ph = p_soa + 4u * (3u * cap + pi); float* mt = p_soa + 4u * (11u * cap + pi);\n"
        "            double m_na = sp[0], m_w = sp[1], m_naoh = sp[2], m_h2 = sp[3];\n"
        "            double cp_old = sw_c99_species_cp(m_na, m_w, m_naoh, m_h2);\n"
        "            double T_old = vt[3], am_old = sw_c99_clamp(ph[0], 0.0, 1.0), av_old = sw_c99_clamp(ph[1], 0.0, 1.0);\n"
        "            double q_rxn_J = 0.0, q_fl_J = 0.0, q_rxn_W = 0.0;\n"
        "            int reacted = 0;\n"
        "            const double* rx = cell_rx + (size_t)cid * 4u;\n"
        "            if (rx[0] > 0.0 || rx[1] > 0.0) {\n"
        "                reacted = 1;\n"
        "                double d_na = m_na * rx[0], d_w = m_w * rx[1];\n"
        "                m_na = fmax(0.0, m_na - d_na); m_w = fmax(0.0, m_w - d_w);\n"
        "                double d_tot = d_na + d_w, d_h2 = d_tot * SW_C99_R_H2, d_naoh = d_tot - d_h2;\n"
        "                m_naoh += d_naoh; m_h2 += d_h2;\n"
        "                double dxi_p = d_tot / SW_C99_M_RXN;\n"
        "                q_rxn_J = dxi_p * (double)sw->u3[1]; q_rxn_W = q_rxn_J / fmax(dt, 1.0e-6);\n"
        "                mt[1] = (float)((double)mt[1] + dxi_p);\n"
        "            }\n"
        "            if (rx[2] > 0.0 && m_h2 > 0.0) {\n"
        "                double fl_rem = fmax(0.0, m_h2 * SW_C99_H2_LHV - (double)mt[3]);\n"
        "                if (fl_rem > 0.0) {\n"
        "                    q_fl_J = fmin(m_h2 * rx[2], fl_rem);\n"
        "                    mt[3] = (float)((double)mt[3] + q_fl_J);\n"
        "                    q_rxn_W += q_fl_J / fmax(dt, 1.0e-6);\n"
        "                }\n"
        "            }\n"
        "            double cp_n = sw_c99_species_cp(m_na, m_w, m_naoh, m_h2);\n"
        "            double H_cur = (!reacted && ph[2] > 0.0f) ? (double)ph[2]\n"
        "                : (cp_n * T_old + am_old * m_na * (double)sw->u5[1] + av_old * m_w * (double)sw->u5[3]);\n"
        "            if ((flags & 2u) != 0u) H_cur += cp_old * dt_grid;\n"
        "            H_cur += q_rxn_J + q_fl_J;\n"
        "            double T_n = 293.15, am_n = 0.0, av_n = 0.0, H_n = 0.0;\n"
        "            sw_c99_invert_enthalpy(H_cur, m_na, m_w, m_naoh, m_h2, sw->u5[0], sw->u5[1], sw->u5[2], sw->u5[3], &T_n, &am_n, &av_n, &H_n);\n"
        "            double lo_p = 2.05 * dx, hi_p = ((double)gn - 2.05) * dx;\n"
        "            pm[0] = (float)sw_c99_clamp((double)pm[0] + dt * vn[0], lo_p, hi_p);\n"
        "            pm[1] = (float)sw_c99_clamp((double)pm[1] + dt * vn[1], lo_p, hi_p);\n"
        "            pm[2] = (float)sw_c99_clamp((double)pm[2] + dt * vn[2], lo_p, hi_p);\n"
        "            vt[0] = (float)vn[0]; vt[1] = (float)vn[1]; vt[2] = (float)vn[2]; vt[3] = (float)T_n;\n"
        "            sp[0] = (float)m_na; sp[1] = (float)m_w; sp[2] = (float)m_naoh; sp[3] = (float)m_h2;\n"
        "            ph[0] = (float)am_n; ph[1] = (float)av_n; ph[2] = (float)H_n; ph[3] = (float)q_rxn_W;\n"
        "            float* f0p = p_soa + 4u * (4u * cap + pi); float* f1p = p_soa + 4u * (5u * cap + pi); float* f2p = p_soa + 4u * (6u * cap + pi);\n"
        "            double pl_str = (double)f1p[3];\n"
        "            double y_na_s = (m_na / m_tot) * (1.0 - am_n);\n"
        "            double nf0[3], nf1[3], nf2[3], J_n = 1.0;\n"
        "            if (y_na_s > 0.25) {\n"
        "                double fo0[3] = { f0p[0], f0p[1], f0p[2] }, fo1[3] = { f1p[0], f1p[1], f1p[2] }, fo2[3] = { f2p[0], f2p[1], f2p[2] };\n"
        "                double m00 = 1.0 + dt * c0[0], m01 = dt * c1[0], m02 = dt * c2[0];\n"
        "                double m10 = dt * c0[1], m11 = 1.0 + dt * c1[1], m12 = dt * c2[1];\n"
        "                double m20 = dt * c0[2], m21 = dt * c1[2], m22 = 1.0 + dt * c2[2];\n"
        "                nf0[0] = m00*fo0[0] + m01*fo0[1] + m02*fo0[2]; nf0[1] = m10*fo0[0] + m11*fo0[1] + m12*fo0[2]; nf0[2] = m20*fo0[0] + m21*fo0[1] + m22*fo0[2];\n"
        "                nf1[0] = m00*fo1[0] + m01*fo1[1] + m02*fo1[2]; nf1[1] = m10*fo1[0] + m11*fo1[1] + m12*fo1[2]; nf1[2] = m20*fo1[0] + m21*fo1[1] + m22*fo1[2];\n"
        "                nf2[0] = m00*fo2[0] + m01*fo2[1] + m02*fo2[2]; nf2[1] = m10*fo2[0] + m11*fo2[1] + m12*fo2[2]; nf2[2] = m20*fo2[0] + m21*fo2[1] + m22*fo2[2];\n"
        "                double d_f = nf0[0]*(nf1[1]*nf2[2] - nf1[2]*nf2[1]) - nf0[1]*(nf1[0]*nf2[2] - nf1[2]*nf2[0]) + nf0[2]*(nf1[0]*nf2[1] - nf1[1]*nf2[0]);\n"
        "                J_n = (d_f > 0.05) ? sw_c99_clamp(d_f, 0.45, 2.2) : 0.5;\n"
        "                if (d_f > 0.05) {\n"
        "                    double sc = pow(J_n / d_f, 1.0 / 3.0);\n"
        "                    for (int k = 0; k < 3; ++k) { nf0[k] *= sc; nf1[k] *= sc; nf2[k] *= sc; }\n"
        "                } else {\n"
        "                    double sc = pow(J_n, 1.0 / 3.0);\n"
        "                    nf0[0] = sc; nf0[1] = 0.0; nf0[2] = 0.0;\n"
        "                    nf1[0] = 0.0; nf1[1] = sc; nf1[2] = 0.0;\n"
        "                    nf2[0] = 0.0; nf2[1] = 0.0; nf2[2] = sc;\n"
        "                }\n"
        "                double b00 = nf0[0]*nf0[0] + nf1[0]*nf1[0] + nf2[0]*nf2[0];\n"
        "                double b11 = nf0[1]*nf0[1] + nf1[1]*nf1[1] + nf2[1]*nf2[1];\n"
        "                double b22 = nf0[2]*nf0[2] + nf1[2]*nf1[2] + nf2[2]*nf2[2];\n"
        "                double b01 = nf0[0]*nf0[1] + nf1[0]*nf1[1] + nf2[0]*nf2[1];\n"
        "                double b02 = nf0[0]*nf0[2] + nf1[0]*nf1[2] + nf2[0]*nf2[2];\n"
        "                double b12 = nf0[1]*nf0[2] + nf1[1]*nf1[2] + nf2[1]*nf2[2];\n"
        "                double tr3 = (b00 + b11 + b22) / 3.0;\n"
        "                double d00 = b00 - tr3, d11 = b11 - tr3, d22 = b22 - tr3;\n"
        "                double dev_n2 = d00*d00 + d11*d11 + d22*d22 + 2.0*(b01*b01 + b02*b02 + b12*b12);\n"
        "                double tau_eq = (double)sw->u3[3] * pow(J_n, -2.0 / 3.0) * sqrt(fmax(0.0, 1.5 * dev_n2));\n"
        "                if (tau_eq > (double)sw->u6[1]) {\n"
        "                    double beta = sw_c99_clamp((double)sw->u6[1] / tau_eq, 0.25, 1.0);\n"
        "                    double j13 = pow(J_n, 1.0 / 3.0), omb = (1.0 - beta) * j13;\n"
        "                    nf0[0] = beta*nf0[0] + omb; nf0[1] = beta*nf0[1];       nf0[2] = beta*nf0[2];\n"
        "                    nf1[0] = beta*nf1[0];       nf1[1] = beta*nf1[1] + omb; nf1[2] = beta*nf1[2];\n"
        "                    nf2[0] = beta*nf2[0];       nf2[1] = beta*nf2[1];       nf2[2] = beta*nf2[2] + omb;\n"
        "                    double d_p = nf0[0]*(nf1[1]*nf2[2] - nf1[2]*nf2[1]) - nf0[1]*(nf1[0]*nf2[2] - nf1[2]*nf2[0]) + nf0[2]*(nf1[0]*nf2[1] - nf1[1]*nf2[0]);\n"
        "                    if (d_p > 0.05) {\n"
        "                        double sc = pow(J_n / d_p, 1.0 / 3.0);\n"
        "                        for (int k = 0; k < 3; ++k) { nf0[k] *= sc; nf1[k] *= sc; nf2[k] *= sc; }\n"
        "                    }\n"
        "                    pl_str += (1.0 - beta) * 0.5;\n"
        "                }\n"
        "            } else {\n"
        "                J_n = sw_c99_clamp(sw_c99_clamp((double)f0p[3], 0.5, 2.0) * (1.0 + dt * (c0[0] + c1[1] + c2[2])), 0.5, 2.0);\n"
        "                double sj = pow(J_n, 1.0 / 3.0);\n"
        "                nf0[0] = sj; nf0[1] = 0.0; nf0[2] = 0.0;\n"
        "                nf1[0] = 0.0; nf1[1] = sj; nf1[2] = 0.0;\n"
        "                nf2[0] = 0.0; nf2[1] = 0.0; nf2[2] = sj;\n"
        "            }\n"
        "            float pflag = 0.0f;\n"
        "            if (m_h2 > 0.002 * m_tot || av_n > 0.25) pflag = 4.0f;\n"
        "            else if (m_naoh > 0.25 * m_tot) pflag = 3.0f;\n"
        "            else if (mt[0] > 0.5f) pflag = (am_n >= 0.5) ? 2.0f : 1.0f;\n"
        "            mt[2] = pflag;\n"
        "            f0p[0]=(float)nf0[0]; f0p[1]=(float)nf0[1]; f0p[2]=(float)nf0[2]; f0p[3]=(float)J_n;\n"
        "            f1p[0]=(float)nf1[0]; f1p[1]=(float)nf1[1]; f1p[2]=(float)nf1[2]; f1p[3]=(float)pl_str;\n"
        "            f2p[0]=(float)nf2[0]; f2p[1]=(float)nf2[1]; f2p[2]=(float)nf2[2];\n"
        "            float* c0p = p_soa + 4u * (7u * cap + pi); float* c1p = p_soa + 4u * (8u * cap + pi); float* c2p = p_soa + 4u * (9u * cap + pi);\n"
        "            c0p[0]=(float)c0[0]; c0p[1]=(float)c0[1]; c0p[2]=(float)c0[2]; c0p[3]=0.0f;\n"
        "            c1p[0]=(float)c1[0]; c1p[1]=(float)c1[1]; c1p[2]=(float)c1[2]; c1p[3]=0.0f;\n"
        "            c2p[0]=(float)c2[0]; c2p[1]=(float)c2[1]; c2p[2]=(float)c2[2]; c2p[3]=0.0f;\n"
        "        }\n"
        "    }\n"
        "    free(cell_sp); free(cell_rx); free(cell_st); free(grid_a); free(grid_b);\n"
        "    return 0;\n"
        "}\n\n"
        "static inline void sw_c99_telemetry(uint32_t cap, const float* p_soa, SwTelemetryC99* out) {\n"
        "    memset(out, 0, sizeof(*out));\n"
        "    uint32_t h_lo = 0x811c9dc5u, h_hi = 0x01000193u;\n"
        "    for (uint32_t i = 0u; i < cap; ++i) {\n"
        "        const float* pm = p_soa + 4u * i; const float* vt = p_soa + 4u * (cap + i);\n"
        "        const float* sp = p_soa + 4u * (2u * cap + i); const float* ph = p_soa + 4u * (3u * cap + i);\n"
        "        const float* mt = p_soa + 4u * (11u * cap + i);\n"
        "        if (!isfinite(pm[0]) || !isfinite(pm[1]) || !isfinite(pm[2]) || !isfinite(pm[3]) ||\n"
        "            !isfinite(vt[0]) || !isfinite(vt[1]) || !isfinite(vt[2]) || !isfinite(vt[3]) ||\n"
        "            !isfinite(sp[0]) || !isfinite(sp[1]) || !isfinite(sp[2]) || !isfinite(sp[3]) || !isfinite(ph[2])) {\n"
        "            out->nan_count++; continue;\n"
        "        }\n"
        "        if (pm[3] > 0.0f) {\n"
        "            out->active_p_count++;\n"
        "            out->m_tot += pm[3]; out->m_na += sp[0]; out->m_h2o += sp[1]; out->m_naoh += sp[2]; out->m_h2 += sp[3];\n"
        "            out->m_steam += (double)sp[1] * sw_c99_clamp(ph[1], 0.0, 1.0);\n"
        "            if ((double)vt[3] > out->t_max) out->t_max = vt[3];\n"
        "            if (sp[3] > 1.0e-7f && (double)pm[1] > out->y_h2_max) out->y_h2_max = pm[1];\n"
        "            out->xi_tot += mt[1];\n"
        "            out->e_kin += 0.5 * (double)pm[3] * ((double)vt[0]*vt[0] + (double)vt[1]*vt[1] + (double)vt[2]*vt[2]);\n"
        "            out->e_therm += ph[2]; out->q_rxn_tot += ph[3];\n"
        "        }\n"
        "        uint32_t ux=0, uy=0, uz=0, ut=0, una=0, uh2=0;\n"
        "        memcpy(&ux, &pm[0], 4); memcpy(&uy, &pm[1], 4); memcpy(&uz, &pm[2], 4);\n"
        "        memcpy(&ut, &vt[3], 4); memcpy(&una, &sp[0], 4); memcpy(&uh2, &sp[3], 4);\n"
        "        h_lo = (h_lo ^ (ux ^ (uy * 0x9e3779b1u) ^ uz)) * 0x01000193u;\n"
        "        h_hi = (h_hi ^ (ut ^ (una * 0x85ebca77u) ^ uh2)) * 0x01000193u;\n"
        "    }\n"
        "    /* Exact atomic masses (kg/mol): Na=0.02298977, H=0.00100794, O=0.01599940 */\n"
        "    const double A_NA = 0.02298977, A_H = 0.00100794, A_O = 0.01599940;\n"
        "    out->elem_na_kg = out->m_na + out->m_naoh * (A_NA / SW_C99_M_NAOH);\n"
        "    out->elem_h_kg  = out->m_h2o * (2.0 * A_H / SW_C99_M_H2O) + out->m_naoh * (A_H / SW_C99_M_NAOH) + out->m_h2;\n"
        "    out->elem_o_kg  = out->m_h2o * (A_O / SW_C99_M_H2O) + out->m_naoh * (A_O / SW_C99_M_NAOH);\n"
        "    out->hash_lo = h_lo; out->hash_hi = h_hi;\n"
        "}\n\n"
        "#endif /* ULG_CORE_SODIUM_WATER_EMITTED_C99_H */\n"
    );

    return out->oom ? EWGSL_ERR_ALLOC : EWGSL_OK;
}

/* ============================================================================
 * Emscripten / WASM Browser Compiler C-String Entrypoints
 * ========================================================================== */

char* eshkol_sw_compile_esk_to_wgsl_alloc(const char* esk_source, int use_sf64) {
    EshkolSymArena arena;
    eshkol_sym_arena_init(&arena);
    EshkolSwKernelSpec spec;
    EshkolWgslStatus st = eshkol_sw_spec_from_esk(&arena, esk_source, use_sf64 ? ESW_PREC_SF64 : ESW_PREC_F32, &spec);
    if (st != EWGSL_OK) { eshkol_sym_arena_free(&arena); return NULL; }
    EshkolWgslBuf out;
    eshkol_wgsl_buf_init(&out);
    st = eshkol_emit_sw_wgsl(&spec, &out);
    eshkol_sym_arena_free(&arena);
    if (st != EWGSL_OK) { eshkol_wgsl_buf_free(&out); return NULL; }
    return out.data;
}

char* eshkol_sw_compile_esk_to_metal_alloc(const char* esk_source, int use_sf64) {
    EshkolSymArena arena;
    eshkol_sym_arena_init(&arena);
    EshkolSwKernelSpec spec;
    EshkolWgslStatus st = eshkol_sw_spec_from_esk(&arena, esk_source, use_sf64 ? ESW_PREC_SF64 : ESW_PREC_F32, &spec);
    if (st != EWGSL_OK) { eshkol_sym_arena_free(&arena); return NULL; }
    EshkolWgslBuf out;
    eshkol_wgsl_buf_init(&out);
    st = eshkol_emit_sw_metal(&spec, &out);
    eshkol_sym_arena_free(&arena);
    if (st != EWGSL_OK) { eshkol_wgsl_buf_free(&out); return NULL; }
    return out.data;
}

char* eshkol_sw_compile_esk_to_cuda_alloc(const char* esk_source, int use_sf64) {
    EshkolSymArena arena;
    eshkol_sym_arena_init(&arena);
    EshkolSwKernelSpec spec;
    EshkolWgslStatus st = eshkol_sw_spec_from_esk(&arena, esk_source, use_sf64 ? ESW_PREC_SF64 : ESW_PREC_F32, &spec);
    if (st != EWGSL_OK) { eshkol_sym_arena_free(&arena); return NULL; }
    EshkolWgslBuf out;
    eshkol_wgsl_buf_init(&out);
    st = eshkol_emit_sw_cuda(&spec, &out);
    eshkol_sym_arena_free(&arena);
    if (st != EWGSL_OK) { eshkol_wgsl_buf_free(&out); return NULL; }
    return out.data;
}

char* eshkol_sw_compile_esk_to_vulkan_glsl_alloc(const char* esk_source, int use_sf64) {
    EshkolSymArena arena;
    eshkol_sym_arena_init(&arena);
    EshkolSwKernelSpec spec;
    EshkolWgslStatus st = eshkol_sw_spec_from_esk(&arena, esk_source, use_sf64 ? ESW_PREC_SF64 : ESW_PREC_F32, &spec);
    if (st != EWGSL_OK) { eshkol_sym_arena_free(&arena); return NULL; }
    EshkolWgslBuf out;
    eshkol_wgsl_buf_init(&out);
    st = eshkol_emit_sw_vulkan_glsl(&spec, &out);
    eshkol_sym_arena_free(&arena);
    if (st != EWGSL_OK) { eshkol_wgsl_buf_free(&out); return NULL; }
    return out.data;
}

char* eshkol_sw_compile_esk_to_c99_alloc(const char* esk_source) {
    EshkolSymArena arena;
    eshkol_sym_arena_init(&arena);
    EshkolSwKernelSpec spec;
    EshkolWgslStatus st = eshkol_sw_spec_from_esk(&arena, esk_source, ESW_PREC_F32, &spec);
    if (st != EWGSL_OK) { eshkol_sym_arena_free(&arena); return NULL; }
    EshkolWgslBuf out;
    eshkol_wgsl_buf_init(&out);
    st = eshkol_emit_sw_c99(&spec, &out);
    eshkol_sym_arena_free(&arena);
    if (st != EWGSL_OK) { eshkol_wgsl_buf_free(&out); return NULL; }
    return out.data;
}

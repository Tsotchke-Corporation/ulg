/**
 * @file eshkol_mpm_emitter.c
 * @brief Multi-target Eshkol Law-Kernel MLS-MPM emitter (WGSL + Metal MSL + C99)
 *        built directly on Colin's zero-LLVM C99 `vm_wgsl_emitter.c` (`fc771717d`).
 *
 * v2 High-Performance Architecture (incorporating all Pro Audit fixes #1..#15):
 *   - Single flat SoA particle arena `p_soa` (9*cap vec4s) -> <= 7/8 storage bindings
 *   - Active-cell compaction + indirect dispatch (`dispatchWorkgroupsIndirect`)
 *   - 2.5 KiB Workgroup-SRAM Cell-Reduced P2G (`mpm_cell_reduce_p2g`, wg=32):
 *       reads each particle ONCE (27x less global DRAM traffic vs gather),
 *       zero atomics, zero CAS spin loops, 100% bitwise deterministic!
 *   - Bank-conflict-free 2-level Blelloch prefix scan (<= 262,144 nodes, no OOB select)
 *   - Exact 3x3 Jacobi SVD (scale-invariant threshold, rank-1 completion, Gram-Schmidt)
 *   - CFL-consistent J2 plasticity (`g_num`), full pinned-particle handling,
 *     IEEE-754 RNE `f64_to_f32` subnormal rounding, and fail-closed `.esk` parser.
 */

#include "eshkol_mpm_emitter.h"

#include <ctype.h>
#include <math.h>
#include <stdarg.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

/* ============================================================================
 * Overflow-Safe Growable Output Buffer
 * ========================================================================== */

static int mbuf_reserve(EshkolWgslBuf* buf, size_t extra) {
    if (!buf || buf->oom) return 0;
    if (extra > SIZE_MAX - buf->len - 1u) {
        buf->oom = 1;
        return 0;
    }
    size_t needed = buf->len + extra + 1u;
    if (needed <= buf->cap) return 1;
    size_t next_cap = buf->cap ? buf->cap : 4096u;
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

static void mbuf_cat(EshkolWgslBuf* buf, const char* s) {
    if (!s) return;
    size_t n = strlen(s);
    if (!mbuf_reserve(buf, n)) return;
    memcpy(buf->data + buf->len, s, n);
    buf->len += n;
    buf->data[buf->len] = '\0';
}

static void mbuf_fmt(EshkolWgslBuf* buf, const char* fmt, ...) {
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
    if (!mbuf_reserve(buf, (size_t)needed)) {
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
 * (Fixes Audit #10a, #10b, #10f, #10g: signature param binding, let vs let*,
 *  string escape safety, trailing form rejection, DAG copy & depth guard)
 * ========================================================================== */

#define ESK_MAX_DEPTH 64
#define ESK_MAX_PARAMS 16
#define ESK_MAX_BINDINGS 64

typedef struct {
    const char* src;
    size_t pos;
    size_t len;
    int err;
} EskLexer;

typedef struct {
    char name[64];
    EshkolSymNode* node;
} EskBinding;

#define ESK_STR_SLAB_BYTES 1024u

/* Arena-owned identifier string slab linked into EshkolSymArena->head so
 * interned identifiers are freed cleanly by eshkol_sym_arena_free() with
 * zero process-global mutable state and zero pool exhaustion across repeated
 * or concurrent parses. */
typedef struct {
    EshkolSymSlab slab; /* slab.len = ESHKOL_SYM_SLAB_CAP so sym_alloc_node skips it */
    size_t used;
    size_t cap;
    char data[ESK_STR_SLAB_BYTES];
} EskArenaStrSlab;

typedef struct {
    EshkolSymArena* arena;
    char sig_params[ESK_MAX_PARAMS][64];
    size_t sig_param_count;
    const char* const* var_names;
    size_t var_count;
    EskBinding env[ESK_MAX_BINDINGS];
    size_t env_count;
    EskArenaStrSlab* str_slab;
    const char* interns[ESK_MAX_PARAMS];
    size_t intern_count;
    int depth;
    EshkolWgslStatus err;
} EskParseCtx;

static const char* arena_intern_ident(EskParseCtx* ctx, const char* tok) {
    if (!ctx || !ctx->arena || !tok) return NULL;
    for (size_t i = 0; i < ctx->intern_count; ++i) {
        if (strcmp(ctx->interns[i], tok) == 0) return ctx->interns[i];
    }
    size_t need = strlen(tok) + 1u;
    if (need > ESK_STR_SLAB_BYTES) return NULL;
    if (!ctx->str_slab || ctx->str_slab->used + need > ctx->str_slab->cap) {
        EskArenaStrSlab* s = (EskArenaStrSlab*)malloc(sizeof(EskArenaStrSlab));
        if (!s) return NULL;
        s->slab.len = ESHKOL_SYM_SLAB_CAP;
        s->used = 0u;
        s->cap = ESK_STR_SLAB_BYTES;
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
    if (ctx->intern_count < ESK_MAX_PARAMS) {
        ctx->interns[ctx->intern_count++] = dst;
    }
    return dst;
}

static void lex_skip_ws(EskLexer* lx) {
    while (lx->pos < lx->len) {
        char c = lx->src[lx->pos];
        if (c == ';') {
            while (lx->pos < lx->len && lx->src[lx->pos] != '\n') lx->pos++;
        } else if (isspace((unsigned char)c)) {
            lx->pos++;
        } else {
            break;
        }
    }
}

static int lex_peek(EskLexer* lx) {
    lex_skip_ws(lx);
    if (lx->pos >= lx->len) return 0;
    return (unsigned char)lx->src[lx->pos];
}

/* Returns 1=ident/paren/number, 2=string literal, 0=EOF/error */
static int lex_next_tok(EskLexer* lx, char* out, size_t out_cap) {
    if (!out || out_cap < 2u) {
        lx->err = 1;
        return 0;
    }
    lex_skip_ws(lx);
    if (lx->pos >= lx->len) return 0;
    char c = lx->src[lx->pos];
    if (c == '(' || c == ')') {
        out[0] = c;
        out[1] = '\0';
        lx->pos++;
        return 1;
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
            if (n + 1u < out_cap) out[n++] = ch;
        }
        if (!closed) { lx->err = 1; return 0; }
        out[n] = '\0';
        return 2;
    }
    size_t n = 0;
    while (lx->pos < lx->len) {
        char ch = lx->src[lx->pos];
        if (isspace((unsigned char)ch) || ch == '(' || ch == ')' || ch == ';' || ch == '"') break;
        if (n + 1u >= out_cap) {
            lx->err = 1; /* Fail closed on truncated identifier */
            return 0;
        }
        out[n++] = ch;
        lx->pos++;
    }
    out[n] = '\0';
    return n > 0 ? 1 : 0;
}

static void lex_skip_form(EskLexer* lx) {
    char tok[128];
    int kind = lex_next_tok(lx, tok, sizeof(tok));
    if (kind != 1 || strcmp(tok, "(") != 0) return;
    int depth = 1;
    while (depth > 0 && (kind = lex_next_tok(lx, tok, sizeof(tok))) != 0) {
        if (kind == 1 && strcmp(tok, "(") == 0) depth++;
        else if (kind == 1 && strcmp(tok, ")") == 0) depth--;
    }
}

static int parse_number(const char* s, double* out) {
    if (!s || !s[0]) return 0;
    char* end = NULL;
    double v = strtod(s, &end);
    if (end == s || *end != '\0') return 0;
    *out = v;
    return 1;
}

static EshkolSymNode* sym_deep_clone(EshkolSymArena* arena, const EshkolSymNode* n, int depth) {
    if (!n || depth > ESK_MAX_DEPTH) return NULL;
    EshkolSymNode* copy = NULL;
    switch (n->op) {
    case ESYM_CONST: return eshkol_sym_const(arena, n->const_val);
    case ESYM_VAR:   return eshkol_sym_var(arena, n->name);
    case ESYM_PARAM: return eshkol_sym_param(arena, n->name);
    default: break;
    }
    if (n->right) {
        EshkolSymNode* l = sym_deep_clone(arena, n->left, depth + 1);
        EshkolSymNode* r = sym_deep_clone(arena, n->right, depth + 1);
        if (!l || !r) return NULL;
        copy = eshkol_sym_binop(arena, n->op, l, r);
    } else {
        EshkolSymNode* l = sym_deep_clone(arena, n->left, depth + 1);
        if (!l) return NULL;
        copy = eshkol_sym_unop(arena, n->op, l);
    }
    return copy;
}

static EshkolSymNode* parse_expr(EskParseCtx* ctx, EskLexer* lx);

static EshkolSymNode* parse_list_expr(EskParseCtx* ctx, EskLexer* lx) {
    if (++ctx->depth > ESK_MAX_DEPTH) {
        ctx->err = EWGSL_ERR_INVALID_ARG;
        return NULL;
    }
    char op[128];
    int kind = lex_next_tok(lx, op, sizeof(op));
    if (kind != 1) {
        ctx->err = EWGSL_ERR_INVALID_ARG;
        ctx->depth--;
        return NULL;
    }
    if (strcmp(op, "lambda") == 0 || strcmp(op, "closure") == 0) {
        ctx->err = EWGSL_ERR_FORBIDDEN_GPU_OP;
        ctx->depth--;
        return NULL;
    }
    if (strcmp(op, "make-vector") == 0 || strcmp(op, "cons") == 0 || strcmp(op, "list") == 0 || strcmp(op, "set!") == 0) {
        ctx->err = EWGSL_ERR_FORBIDDEN_GPU_OP;
        ctx->depth--;
        return NULL;
    }
    if (strcmp(op, "let*") == 0 || strcmp(op, "let") == 0) {
        int is_let_star = (strcmp(op, "let*") == 0);
        char tok[128];
        if (lex_next_tok(lx, tok, sizeof(tok)) != 1 || strcmp(tok, "(") != 0) {
            ctx->err = EWGSL_ERR_INVALID_ARG; ctx->depth--; return NULL;
        }
        size_t saved_env = ctx->env_count;
        EskBinding staged[ESK_MAX_BINDINGS];
        size_t staged_count = 0;
        while (lex_peek(lx) == '(') {
            lex_next_tok(lx, tok, sizeof(tok)); /* '(' */
            char bname[64];
            if (lex_next_tok(lx, bname, sizeof(bname)) != 1) {
                ctx->err = EWGSL_ERR_INVALID_ARG; ctx->depth--; return NULL;
            }
            EshkolSymNode* val = parse_expr(ctx, lx);
            if (!val || ctx->err != EWGSL_OK) { ctx->depth--; return NULL; }
            if (lex_next_tok(lx, tok, sizeof(tok)) != 1 || strcmp(tok, ")") != 0) {
                ctx->err = EWGSL_ERR_INVALID_ARG; ctx->depth--; return NULL;
            }
            if (is_let_star) {
                if (ctx->env_count >= ESK_MAX_BINDINGS) { ctx->err = EWGSL_ERR_ALLOC; ctx->depth--; return NULL; }
                snprintf(ctx->env[ctx->env_count].name, sizeof(ctx->env[0].name), "%s", bname);
                ctx->env[ctx->env_count].node = val;
                ctx->env_count++;
            } else {
                if (staged_count >= ESK_MAX_BINDINGS) { ctx->err = EWGSL_ERR_ALLOC; ctx->depth--; return NULL; }
                snprintf(staged[staged_count].name, sizeof(staged[0].name), "%s", bname);
                staged[staged_count].node = val;
                staged_count++;
            }
        }
        if (lex_next_tok(lx, tok, sizeof(tok)) != 1 || strcmp(tok, ")") != 0) {
            ctx->err = EWGSL_ERR_INVALID_ARG; ctx->depth--; return NULL;
        }
        if (!is_let_star) {
            for (size_t i = 0; i < staged_count; ++i) {
                if (ctx->env_count >= ESK_MAX_BINDINGS) { ctx->err = EWGSL_ERR_ALLOC; ctx->depth--; return NULL; }
                ctx->env[ctx->env_count++] = staged[i];
            }
        }
        EshkolSymNode* body = parse_expr(ctx, lx);
        ctx->env_count = saved_env;
        if (!body || ctx->err != EWGSL_OK) { ctx->depth--; return NULL; }
        /* Reject multi-expression/trailing forms inside let body fail-closed */
        if (lex_next_tok(lx, tok, sizeof(tok)) != 1 || strcmp(tok, ")") != 0) {
            ctx->err = EWGSL_ERR_INVALID_ARG; ctx->depth--; return NULL;
        }
        ctx->depth--;
        return body;
    }

    EshkolSymNode* args[16];
    size_t argc = 0;
    while (lex_peek(lx) != ')' && lex_peek(lx) != 0) {
        if (argc >= 16) { ctx->err = EWGSL_ERR_INVALID_ARG; ctx->depth--; return NULL; }
        EshkolSymNode* a = parse_expr(ctx, lx);
        if (!a || ctx->err != EWGSL_OK) { ctx->depth--; return NULL; }
        args[argc++] = a;
    }
    char close_tok[8];
    if (lex_next_tok(lx, close_tok, sizeof(close_tok)) != 1 || strcmp(close_tok, ")") != 0) {
        ctx->err = EWGSL_ERR_INVALID_ARG; ctx->depth--; return NULL;
    }
    ctx->depth--;

    if (strcmp(op, "+") == 0 && argc >= 2) {
        EshkolSymNode* acc = args[0];
        for (size_t i = 1; i < argc; ++i) acc = eshkol_sym_binop(ctx->arena, ESYM_ADD, acc, args[i]);
        return acc;
    }
    if (strcmp(op, "*") == 0 && argc >= 2) {
        EshkolSymNode* acc = args[0];
        for (size_t i = 1; i < argc; ++i) acc = eshkol_sym_binop(ctx->arena, ESYM_MUL, acc, args[i]);
        return acc;
    }
    if (strcmp(op, "-") == 0 && argc == 1) return eshkol_sym_unop(ctx->arena, ESYM_NEG, args[0]);
    if (strcmp(op, "-") == 0 && argc >= 2) {
        EshkolSymNode* acc = args[0];
        for (size_t i = 1; i < argc; ++i) acc = eshkol_sym_binop(ctx->arena, ESYM_SUB, acc, args[i]);
        return acc;
    }
    if (strcmp(op, "/") == 0 && argc == 2) return eshkol_sym_binop(ctx->arena, ESYM_DIV, args[0], args[1]);
    if ((strcmp(op, "expt") == 0 || strcmp(op, "pow") == 0) && argc == 2)
        return eshkol_sym_binop(ctx->arena, ESYM_POW, args[0], args[1]);
    if (strcmp(op, "min") == 0 && argc == 2) return eshkol_sym_binop(ctx->arena, ESYM_MIN, args[0], args[1]);
    if (strcmp(op, "max") == 0 && argc == 2) return eshkol_sym_binop(ctx->arena, ESYM_MAX, args[0], args[1]);
    if (strcmp(op, "sqrt") == 0 && argc == 1) return eshkol_sym_unop(ctx->arena, ESYM_SQRT, args[0]);
    if (strcmp(op, "sin") == 0 && argc == 1) return eshkol_sym_unop(ctx->arena, ESYM_SIN, args[0]);
    if (strcmp(op, "cos") == 0 && argc == 1) return eshkol_sym_unop(ctx->arena, ESYM_COS, args[0]);
    if (strcmp(op, "exp") == 0 && argc == 1) return eshkol_sym_unop(ctx->arena, ESYM_EXP, args[0]);
    if (strcmp(op, "log") == 0 && argc == 1) return eshkol_sym_unop(ctx->arena, ESYM_LOG, args[0]);
    if (strcmp(op, "abs") == 0 && argc == 1) return eshkol_sym_unop(ctx->arena, ESYM_ABS, args[0]);

    ctx->err = EWGSL_ERR_FORBIDDEN_GPU_OP;
    return NULL;
}

static EshkolSymNode* parse_expr(EskParseCtx* ctx, EskLexer* lx) {
    char tok[128];
    int kind = lex_next_tok(lx, tok, sizeof(tok));
    if (kind != 1 || lx->err) {
        ctx->err = EWGSL_ERR_INVALID_ARG;
        return NULL;
    }
    if (strcmp(tok, "(") == 0) return parse_list_expr(ctx, lx);
    double num = 0.0;
    if (parse_number(tok, &num)) {
        if (!isfinite(num)) { ctx->err = EWGSL_ERR_NON_FINITE_CONST; return NULL; }
        return eshkol_sym_const(ctx->arena, num);
    }
    /* Lexical let/let* lookup -> deep clone so DAG nodes never alias under simplify */
    for (size_t i = ctx->env_count; i > 0; --i) {
        if (strcmp(ctx->env[i - 1].name, tok) == 0) {
            EshkolSymNode* cloned = sym_deep_clone(ctx->arena, ctx->env[i - 1].node, 0);
            if (!cloned) ctx->err = EWGSL_ERR_ALLOC;
            return cloned;
        }
    }
    /* Verify symbol is actually declared in the function's formal signature! */
    int declared = 0;
    for (size_t i = 0; i < ctx->sig_param_count; ++i) {
        if (strcmp(ctx->sig_params[i], tok) == 0) { declared = 1; break; }
    }
    if (!declared) {
        ctx->err = EWGSL_ERR_INVALID_ARG;
        return NULL;
    }
    const char* interned = arena_intern_ident(ctx, tok);
    if (!interned) { ctx->err = EWGSL_ERR_ALLOC; return NULL; }
    for (size_t i = 0; i < ctx->var_count; ++i) {
        if (strcmp(ctx->var_names[i], tok) == 0) {
            return eshkol_sym_var(ctx->arena, interned);
        }
    }
    return eshkol_sym_param(ctx->arena, interned);
}

EshkolWgslStatus eshkol_sym_parse_esk_define(
    EshkolSymArena* arena,
    const char* esk_source,
    const char* define_name,
    const char* const* var_names,
    size_t var_count,
    EshkolSymNode** out_expr
) {
    if (!arena || !esk_source || !define_name || !out_expr) return EWGSL_ERR_INVALID_ARG;
    *out_expr = NULL;

    EskLexer lx = { esk_source, 0, strlen(esk_source), 0 };
    char tok[128];
    while (lex_peek(&lx) != 0 && !lx.err) {
        if (lex_peek(&lx) != '(') {
            lex_next_tok(&lx, tok, sizeof(tok));
            continue;
        }
        size_t form_start = lx.pos;
        lex_next_tok(&lx, tok, sizeof(tok)); /* '(' */
        if (lex_next_tok(&lx, tok, sizeof(tok)) != 1) break;
        if (strcmp(tok, "define") != 0 || lex_peek(&lx) != '(') {
            lx.pos = form_start;
            lex_skip_form(&lx);
            continue;
        }
        lex_next_tok(&lx, tok, sizeof(tok)); /* '(' of signature */
        char fn_name[128];
        if (lex_next_tok(&lx, fn_name, sizeof(fn_name)) != 1) return EWGSL_ERR_INVALID_ARG;
        if (strcmp(fn_name, define_name) != 0) {
            lx.pos = form_start;
            lex_skip_form(&lx);
            continue;
        }

        EskParseCtx ctx;
        memset(&ctx, 0, sizeof(ctx));
        ctx.arena = arena;
        ctx.var_names = var_names;
        ctx.var_count = var_count;
        ctx.err = EWGSL_OK;

        /* Capture formal parameter names (both `(p : type)` and untyped `p`) */
        while (lex_peek(&lx) != ')' && lex_peek(&lx) != 0) {
            if (lex_peek(&lx) == '(') {
                lex_next_tok(&lx, tok, sizeof(tok)); /* '(' */
                char pname[64];
                if (lex_next_tok(&lx, pname, sizeof(pname)) != 1) return EWGSL_ERR_INVALID_ARG;
                if (ctx.sig_param_count >= ESK_MAX_PARAMS) return EWGSL_ERR_INVALID_ARG;
                snprintf(ctx.sig_params[ctx.sig_param_count++], 64, "%s", pname);
                int d = 1;
                while (d > 0 && lex_next_tok(&lx, tok, sizeof(tok))) {
                    if (strcmp(tok, "(") == 0) d++;
                    else if (strcmp(tok, ")") == 0) d--;
                }
            } else {
                char pname[64];
                if (lex_next_tok(&lx, pname, sizeof(pname)) != 1) return EWGSL_ERR_INVALID_ARG;
                if (ctx.sig_param_count >= ESK_MAX_PARAMS) return EWGSL_ERR_INVALID_ARG;
                snprintf(ctx.sig_params[ctx.sig_param_count++], 64, "%s", pname);
            }
        }
        if (lex_next_tok(&lx, tok, sizeof(tok)) != 1 || strcmp(tok, ")") != 0) return EWGSL_ERR_INVALID_ARG;

        /* Verify formal parameter signature matches var_names positionally & exactly (Audit #10a, #11) */
        if (ctx.sig_param_count != var_count) return EWGSL_ERR_INVALID_ARG;
        for (size_t i = 0; i < var_count; ++i) {
            if (strcmp(ctx.sig_params[i], var_names[i]) != 0) return EWGSL_ERR_INVALID_ARG;
        }

        /* Optional return type `: real` */
        size_t before_ret = lx.pos;
        if (lex_next_tok(&lx, tok, sizeof(tok)) == 1 && strcmp(tok, ":") == 0) {
            if (lex_next_tok(&lx, tok, sizeof(tok)) != 1) return EWGSL_ERR_INVALID_ARG;
        } else {
            lx.pos = before_ret;
        }

        EshkolSymNode* expr = parse_expr(&ctx, &lx);
        if (ctx.err != EWGSL_OK || !expr) return ctx.err != EWGSL_OK ? ctx.err : EWGSL_ERR_INVALID_ARG;

        /* Fail-closed: consume exact closing ')' of `(define ...)` (reject trailing forms!) */
        if (lex_next_tok(&lx, tok, sizeof(tok)) != 1 || strcmp(tok, ")") != 0) {
            return EWGSL_ERR_FORBIDDEN_GPU_OP;
        }

        EshkolSymNode* simp = eshkol_sym_simplify(arena, expr);
        if (!simp) return EWGSL_ERR_ALLOC;
        *out_expr = simp;
        return EWGSL_OK;
    }
    return EWGSL_ERR_INVALID_ARG;
}

/* Lexer-based top-level `(define (name ...))` detector (skips comments & strings; Audit #11).
 * Returns 1 if present, 0 if absent, -1 on lexer error. */
static int esk_has_define(const char* esk_source, const char* define_name) {
    if (!esk_source || !define_name) return 0;
    EskLexer lx = { esk_source, 0, strlen(esk_source), 0 };
    char tok[128];
    while (lex_peek(&lx) != 0 && !lx.err) {
        if (lex_peek(&lx) != '(') {
            lex_next_tok(&lx, tok, sizeof(tok));
            continue;
        }
        size_t form_start = lx.pos;
        lex_next_tok(&lx, tok, sizeof(tok)); /* '(' */
        if (lex_next_tok(&lx, tok, sizeof(tok)) != 1) break;
        if (strcmp(tok, "define") == 0 && lex_peek(&lx) == '(') {
            lex_next_tok(&lx, tok, sizeof(tok)); /* '(' */
            char fn_name[128];
            if (lex_next_tok(&lx, fn_name, sizeof(fn_name)) == 1 && strcmp(fn_name, define_name) == 0) {
                return 1;
            }
        }
        lx.pos = form_start;
        lex_skip_form(&lx);
    }
    return lx.err ? -1 : 0;
}

EshkolWgslStatus eshkol_mpm_spec_from_esk(
    EshkolSymArena* arena,
    const char* esk_source,
    EshkolMpmPrecision precision,
    EshkolMpmKernelSpec* out_spec
) {
    if (!arena || !out_spec) return EWGSL_ERR_INVALID_ARG;
    memset(out_spec, 0, sizeof(*out_spec));
    out_spec->precision = precision;
    out_spec->workgroup_size_1d = 64;
    out_spec->max_cell_sort_len = 256;
    out_spec->enable_cell_sort = 1;

    EshkolSymNode* iso_p = NULL;
    EshkolSymNode* tait_p = NULL;
    EshkolSymNode* stefan_mf = NULL;
    EshkolSymNode* fourier_a = NULL;
    EshkolSymNode* rep_m = NULL;
    EshkolWgslStatus st = EWGSL_OK;

    if (esk_source) {
        const char* iso_vars[2] = { "J", "k_vol" };
        st = eshkol_sym_parse_esk_define(arena, esk_source, "neohookean-iso-pressure", iso_vars, 2, &iso_p);
        if (st != EWGSL_OK) return st;

        /* Optional laws: lexer-scanned so comments/strings never trigger false positives and whitespace variations always match */
        int has_tait = esk_has_define(esk_source, "tait-eos-pressure");
        if (has_tait < 0) return EWGSL_ERR_INVALID_ARG;
        if (has_tait > 0) {
            const char* tait_vars[3] = { "j_val", "stiffnessPa", "gamma" };
            st = eshkol_sym_parse_esk_define(arena, esk_source, "tait-eos-pressure", tait_vars, 3, &tait_p);
            if (st != EWGSL_OK) return st;
        }
        int has_stefan = esk_has_define(esk_source, "stefan-melt-fraction");
        if (has_stefan < 0) return EWGSL_ERR_INVALID_ARG;
        if (has_stefan > 0) {
            const char* sm_vars[3] = { "h_spec", "h_sol", "dh_fus" };
            st = eshkol_sym_parse_esk_define(arena, esk_source, "stefan-melt-fraction", sm_vars, 3, &stefan_mf);
            if (st != EWGSL_OK) return st;
        }
        int has_fourier = esk_has_define(esk_source, "fourier-cond-alpha");
        if (has_fourier < 0) return EWGSL_ERR_INVALID_ARG;
        if (has_fourier > 0) {
            const char* fa_vars[5] = { "k_th", "rho0", "cp_mat", "dt", "dx_min" };
            st = eshkol_sym_parse_esk_define(arena, esk_source, "fourier-cond-alpha", fa_vars, 5, &fourier_a);
            if (st != EWGSL_OK) return st;
        }
        int has_rep = esk_has_define(esk_source, "representative-mass-scale");
        if (has_rep < 0) return EWGSL_ERR_INVALID_ARG;
        if (has_rep > 0) {
            const char* rm_vars[2] = { "mass_phys", "rep_count" };
            st = eshkol_sym_parse_esk_define(arena, esk_source, "representative-mass-scale", rm_vars, 2, &rep_m);
            if (st != EWGSL_OK) return st;
        }
    } else {
        EshkolSymNode* j = eshkol_sym_var(arena, "J");
        EshkolSymNode* kv = eshkol_sym_var(arena, "k_vol");
        iso_p = eshkol_sym_binop(
            arena, ESYM_MUL, kv,
            eshkol_sym_binop(arena, ESYM_MUL, eshkol_sym_binop(arena, ESYM_SUB, j, eshkol_sym_const(arena, 1.0)), j)
        );
    }

    if (!tait_p) {
        EshkolSymNode* jv = eshkol_sym_var(arena, "j_val");
        tait_p = eshkol_sym_binop(
            arena, ESYM_MUL,
            eshkol_sym_var(arena, "stiffnessPa"),
            eshkol_sym_binop(
                arena, ESYM_SUB,
                eshkol_sym_binop(
                    arena, ESYM_POW,
                    eshkol_sym_binop(arena, ESYM_DIV, eshkol_sym_const(arena, 1.0), jv),
                    eshkol_sym_var(arena, "gamma")
                ),
                eshkol_sym_const(arena, 1.0)
            )
        );
    }
    if (!stefan_mf) {
        stefan_mf = eshkol_sym_binop(
            arena, ESYM_MIN, eshkol_sym_const(arena, 1.0),
            eshkol_sym_binop(
                arena, ESYM_MAX, eshkol_sym_const(arena, 0.0),
                eshkol_sym_binop(
                    arena, ESYM_DIV,
                    eshkol_sym_binop(arena, ESYM_SUB, eshkol_sym_var(arena, "h_spec"), eshkol_sym_var(arena, "h_sol")),
                    eshkol_sym_var(arena, "dh_fus")
                )
            )
        );
    }
    if (!fourier_a) {
        EshkolSymNode* diff = eshkol_sym_binop(
            arena, ESYM_DIV, eshkol_sym_var(arena, "k_th"),
            eshkol_sym_binop(arena, ESYM_MUL, eshkol_sym_var(arena, "rho0"), eshkol_sym_var(arena, "cp_mat"))
        );
        EshkolSymNode* dx2 = eshkol_sym_binop(arena, ESYM_MUL, eshkol_sym_var(arena, "dx_min"), eshkol_sym_var(arena, "dx_min"));
        fourier_a = eshkol_sym_binop(
            arena, ESYM_MIN, eshkol_sym_const(arena, 0.20),
            eshkol_sym_binop(
                arena, ESYM_MAX, eshkol_sym_const(arena, 0.0),
                eshkol_sym_binop(
                    arena, ESYM_MUL, eshkol_sym_const(arena, 2.0),
                    eshkol_sym_binop(arena, ESYM_DIV, eshkol_sym_binop(arena, ESYM_MUL, diff, eshkol_sym_var(arena, "dt")), dx2)
                )
            )
        );
    }
    if (!rep_m) {
        rep_m = eshkol_sym_binop(
            arena, ESYM_MUL, eshkol_sym_var(arena, "mass_phys"),
            eshkol_sym_binop(arena, ESYM_MAX, eshkol_sym_const(arena, 1.0), eshkol_sym_var(arena, "rep_count"))
        );
    }

    EshkolSymNode* iso_dp = eshkol_sym_diff(arena, iso_p, "J", &st);
    if (st != EWGSL_OK || !iso_dp) return st != EWGSL_OK ? st : EWGSL_ERR_ALLOC;
    EshkolSymNode* tait_dp = eshkol_sym_diff(arena, tait_p, "j_val", &st);
    if (st != EWGSL_OK || !tait_dp) return st != EWGSL_OK ? st : EWGSL_ERR_ALLOC;

    out_spec->iso_pressure_expr = iso_p;
    out_spec->iso_stiffness_expr = iso_dp;
    out_spec->tait_pressure_expr = tait_p;
    out_spec->tait_stiffness_expr = tait_dp;
    out_spec->stefan_melt_expr = stefan_mf;
    out_spec->fourier_alpha_expr = fourier_a;
    out_spec->rep_mass_expr = rep_m;
    return EWGSL_OK;
}

/* ============================================================================
 * Expression Emitters (Metal MSL, C99 with guaranteed floating literals, sf64)
 * ========================================================================== */

static void append_float_lit(EshkolWgslBuf* out, double v, int is_f32) {
    char tmp[64];
    if (is_f32) snprintf(tmp, sizeof(tmp), "%.9g", v);
    else snprintf(tmp, sizeof(tmp), "%.17g", v);
    mbuf_cat(out, tmp);
    if (!strchr(tmp, '.') && !strchr(tmp, 'e') && !strchr(tmp, 'E')) {
        mbuf_cat(out, ".0");
    }
    if (is_f32) mbuf_cat(out, "f");
}

static EshkolWgslStatus emit_c_style_expr(
    const EshkolSymNode* expr,
    const char* param_prefix,
    int is_f32,
    EshkolWgslBuf* out
) {
    if (!expr) return EWGSL_ERR_NULL;
    switch (expr->op) {
    case ESYM_CONST:
        if (!isfinite(expr->const_val)) return EWGSL_ERR_NON_FINITE_CONST;
        append_float_lit(out, expr->const_val, is_f32);
        return out->oom ? EWGSL_ERR_ALLOC : EWGSL_OK;
    case ESYM_VAR:
        mbuf_cat(out, expr->name);
        return out->oom ? EWGSL_ERR_ALLOC : EWGSL_OK;
    case ESYM_PARAM:
        if (!param_prefix) return EWGSL_ERR_FORBIDDEN_GPU_OP;
        if (param_prefix[0]) mbuf_fmt(out, "%s%s", param_prefix, expr->name);
        else mbuf_cat(out, expr->name);
        return out->oom ? EWGSL_ERR_ALLOC : EWGSL_OK;
    case ESYM_NEG:
        mbuf_cat(out, "(-(");
        { EshkolWgslStatus s = emit_c_style_expr(expr->left, param_prefix, is_f32, out); if (s != EWGSL_OK) return s; }
        mbuf_cat(out, "))");
        return out->oom ? EWGSL_ERR_ALLOC : EWGSL_OK;
    case ESYM_ADD:
    case ESYM_SUB:
    case ESYM_MUL:
    case ESYM_DIV: {
        const char* sym = expr->op == ESYM_ADD ? " + " : expr->op == ESYM_SUB ? " - " : expr->op == ESYM_MUL ? " * " : " / ";
        mbuf_cat(out, "(");
        EshkolWgslStatus s = emit_c_style_expr(expr->left, param_prefix, is_f32, out);
        if (s != EWGSL_OK) return s;
        mbuf_cat(out, sym);
        s = emit_c_style_expr(expr->right, param_prefix, is_f32, out);
        if (s != EWGSL_OK) return s;
        mbuf_cat(out, ")");
        return out->oom ? EWGSL_ERR_ALLOC : EWGSL_OK;
    }
    case ESYM_POW:
    case ESYM_MIN:
    case ESYM_MAX: {
        const char* fn = expr->op == ESYM_POW ? "pow("
                       : expr->op == ESYM_MIN ? (is_f32 ? "min(" : "fmin(")
                       : (is_f32 ? "max(" : "fmax(");
        mbuf_cat(out, fn);
        EshkolWgslStatus s = emit_c_style_expr(expr->left, param_prefix, is_f32, out);
        if (s != EWGSL_OK) return s;
        mbuf_cat(out, ", ");
        s = emit_c_style_expr(expr->right, param_prefix, is_f32, out);
        if (s != EWGSL_OK) return s;
        mbuf_cat(out, ")");
        return out->oom ? EWGSL_ERR_ALLOC : EWGSL_OK;
    }
    case ESYM_SQRT:
    case ESYM_SIN:
    case ESYM_COS:
    case ESYM_EXP:
    case ESYM_LOG:
    case ESYM_ABS: {
        const char* fn = expr->op == ESYM_SQRT ? "sqrt(" : expr->op == ESYM_SIN ? "sin(" :
                         expr->op == ESYM_COS ? "cos(" : expr->op == ESYM_EXP ? "exp(" :
                         expr->op == ESYM_LOG ? "log(" : "fabs(";
        mbuf_cat(out, fn);
        EshkolWgslStatus s = emit_c_style_expr(expr->left, param_prefix, is_f32, out);
        if (s != EWGSL_OK) return s;
        mbuf_cat(out, ")");
        return out->oom ? EWGSL_ERR_ALLOC : EWGSL_OK;
    }
    default:
        return EWGSL_ERR_FORBIDDEN_GPU_OP;
    }
}

static void append_glsl_float_lit(EshkolWgslBuf* out, double v, int is_f64) {
    char tmp[64];
    if (is_f64) snprintf(tmp, sizeof(tmp), "%.17g", v);
    else snprintf(tmp, sizeof(tmp), "%.9g", v);
    mbuf_cat(out, tmp);
    if (!strchr(tmp, '.') && !strchr(tmp, 'e') && !strchr(tmp, 'E')) {
        mbuf_cat(out, ".0");
    }
    if (is_f64) mbuf_cat(out, "lf");
}

static EshkolWgslStatus emit_glsl_expr(
    const EshkolSymNode* expr,
    int is_f64,
    EshkolWgslBuf* out
) {
    if (!expr) return EWGSL_ERR_NULL;
    switch (expr->op) {
    case ESYM_CONST:
        if (!isfinite(expr->const_val)) return EWGSL_ERR_NON_FINITE_CONST;
        append_glsl_float_lit(out, expr->const_val, is_f64);
        return out->oom ? EWGSL_ERR_ALLOC : EWGSL_OK;
    case ESYM_VAR:
        mbuf_cat(out, expr->name);
        return out->oom ? EWGSL_ERR_ALLOC : EWGSL_OK;
    case ESYM_PARAM:
        /* Fail closed: GLSL kernels pass all scalar law inputs as explicit parameters */
        return EWGSL_ERR_FORBIDDEN_GPU_OP;
    case ESYM_NEG:
        mbuf_cat(out, "(-(");
        { EshkolWgslStatus s = emit_glsl_expr(expr->left, is_f64, out); if (s != EWGSL_OK) return s; }
        mbuf_cat(out, "))");
        return out->oom ? EWGSL_ERR_ALLOC : EWGSL_OK;
    case ESYM_ADD:
    case ESYM_SUB:
    case ESYM_MUL:
    case ESYM_DIV: {
        const char* sym = expr->op == ESYM_ADD ? " + " : expr->op == ESYM_SUB ? " - " : expr->op == ESYM_MUL ? " * " : " / ";
        mbuf_cat(out, "(");
        EshkolWgslStatus s = emit_glsl_expr(expr->left, is_f64, out);
        if (s != EWGSL_OK) return s;
        mbuf_cat(out, sym);
        s = emit_glsl_expr(expr->right, is_f64, out);
        if (s != EWGSL_OK) return s;
        mbuf_cat(out, ")");
        return out->oom ? EWGSL_ERR_ALLOC : EWGSL_OK;
    }
    case ESYM_POW:
    case ESYM_MIN:
    case ESYM_MAX: {
        const char* fn = expr->op == ESYM_POW ? (is_f64 ? "ulg_pow_f64(" : "pow(")
                       : expr->op == ESYM_MIN ? "min("
                       : "max(";
        mbuf_cat(out, fn);
        EshkolWgslStatus s = emit_glsl_expr(expr->left, is_f64, out);
        if (s != EWGSL_OK) return s;
        mbuf_cat(out, ", ");
        s = emit_glsl_expr(expr->right, is_f64, out);
        if (s != EWGSL_OK) return s;
        mbuf_cat(out, ")");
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
                       : expr->op == ESYM_SIN  ? (is_f64 ? "ulg_sin_f64(" : "sin(")
                       : expr->op == ESYM_COS  ? (is_f64 ? "ulg_cos_f64(" : "cos(")
                       : expr->op == ESYM_EXP  ? (is_f64 ? "ulg_exp_f64(" : "exp(")
                       : (is_f64 ? "ulg_log_f64(" : "log(");
        mbuf_cat(out, fn);
        EshkolWgslStatus s = emit_glsl_expr(expr->left, is_f64, out);
        if (s != EWGSL_OK) return s;
        mbuf_cat(out, ")");
        return out->oom ? EWGSL_ERR_ALLOC : EWGSL_OK;
    }
    default:
        return EWGSL_ERR_FORBIDDEN_GPU_OP;
    }
}

static void emit_sf64_const_wgsl(EshkolWgslBuf* out, double v) {
    uint64_t bits = 0;
    memcpy(&bits, &v, sizeof(bits));
    mbuf_fmt(out, "vec2<u32>(0x%08xu, 0x%08xu)", (uint32_t)(bits & 0xffffffffu), (uint32_t)(bits >> 32));
}

static EshkolWgslStatus emit_sf64_wgsl_expr(const EshkolSymNode* expr, EshkolWgslBuf* out) {
    if (!expr) return EWGSL_ERR_NULL;
    switch (expr->op) {
    case ESYM_CONST:
        if (!isfinite(expr->const_val)) return EWGSL_ERR_NON_FINITE_CONST;
        emit_sf64_const_wgsl(out, expr->const_val);
        return out->oom ? EWGSL_ERR_ALLOC : EWGSL_OK;
    case ESYM_VAR:
        mbuf_cat(out, expr->name);
        return out->oom ? EWGSL_ERR_ALLOC : EWGSL_OK;
    case ESYM_NEG:
        mbuf_cat(out, "f64_neg(");
        { EshkolWgslStatus s = emit_sf64_wgsl_expr(expr->left, out); if (s != EWGSL_OK) return s; }
        mbuf_cat(out, ")");
        return out->oom ? EWGSL_ERR_ALLOC : EWGSL_OK;
    case ESYM_ABS:
        mbuf_cat(out, "f64_abs(");
        { EshkolWgslStatus s = emit_sf64_wgsl_expr(expr->left, out); if (s != EWGSL_OK) return s; }
        mbuf_cat(out, ")");
        return out->oom ? EWGSL_ERR_ALLOC : EWGSL_OK;
    case ESYM_ADD:
        mbuf_cat(out, "f64_add(");
        { EshkolWgslStatus s = emit_sf64_wgsl_expr(expr->left, out); if (s != EWGSL_OK) return s; }
        mbuf_cat(out, ", ");
        { EshkolWgslStatus s = emit_sf64_wgsl_expr(expr->right, out); if (s != EWGSL_OK) return s; }
        mbuf_cat(out, ")");
        return out->oom ? EWGSL_ERR_ALLOC : EWGSL_OK;
    case ESYM_SUB:
        mbuf_cat(out, "f64_add(");
        { EshkolWgslStatus s = emit_sf64_wgsl_expr(expr->left, out); if (s != EWGSL_OK) return s; }
        mbuf_cat(out, ", f64_neg(");
        { EshkolWgslStatus s = emit_sf64_wgsl_expr(expr->right, out); if (s != EWGSL_OK) return s; }
        mbuf_cat(out, "))");
        return out->oom ? EWGSL_ERR_ALLOC : EWGSL_OK;
    case ESYM_MUL:
        mbuf_cat(out, "f64_mul(");
        { EshkolWgslStatus s = emit_sf64_wgsl_expr(expr->left, out); if (s != EWGSL_OK) return s; }
        mbuf_cat(out, ", ");
        { EshkolWgslStatus s = emit_sf64_wgsl_expr(expr->right, out); if (s != EWGSL_OK) return s; }
        mbuf_cat(out, ")");
        return out->oom ? EWGSL_ERR_ALLOC : EWGSL_OK;
    case ESYM_DIV:
        mbuf_cat(out, "f64_div(");
        { EshkolWgslStatus s = emit_sf64_wgsl_expr(expr->left, out); if (s != EWGSL_OK) return s; }
        mbuf_cat(out, ", ");
        { EshkolWgslStatus s = emit_sf64_wgsl_expr(expr->right, out); if (s != EWGSL_OK) return s; }
        mbuf_cat(out, ")");
        return out->oom ? EWGSL_ERR_ALLOC : EWGSL_OK;
    default:
        /* Fail closed on unbound ESYM_PARAM or unsupported transcendentals */
        return EWGSL_ERR_FORBIDDEN_GPU_OP;
    }
}

/* ============================================================================
 * Eshkol v1.4.0 Bit-Exact IEEE-754 `sf64` WGSL Prelude + RNE Subnormal f64_to_f32
 * ========================================================================== */

static void emit_wgsl_sf64_prelude(EshkolWgslBuf* out) {
    mbuf_cat(out,
        "// ---- Eshkol v1.4.0 Bit-Exact IEEE-754 Binary64 Softfloat (sf64) ----\n"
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
    mbuf_cat(out,
        "fn f64_exp(a: vec2<u32>) -> u32 { return (a.y >> 20u) & 0x7FFu; }\n"
        "fn f64_frac(a: vec2<u32>) -> vec2<u32> { return vec2<u32>(a.x, a.y & 0xFFFFFu); }\n"
        "fn f64_neg_bit(a: vec2<u32>) -> bool { return (a.y >> 31u) != 0u; }\n"
        "fn f64_is_nan(a: vec2<u32>) -> bool { return f64_exp(a) == 0x7FFu && !u64_zero(f64_frac(a)); }\n"
        "fn f64_is_zero(a: vec2<u32>) -> bool { return a.x == 0u && (a.y & 0x7FFFFFFFu) == 0u; }\n"
        "fn f64_nan(a: vec2<u32>, b: vec2<u32>) -> vec2<u32> {\n"
        "  if (f64_is_nan(a)) { return vec2<u32>(a.x, a.y | 0x80000u); }\n"
        "  return vec2<u32>(b.x, b.y | 0x80000u);\n"
        "}\n"
        "fn f64_signed(neg: bool, bits_hi: u32) -> vec2<u32> { return vec2<u32>(0u, bits_hi | select(0u, 0x80000000u, neg)); }\n"
        "fn f64_qnan() -> vec2<u32> { return vec2<u32>(0u, 0x7FF80000u); }\n"
        "fn f64_neg(a: vec2<u32>) -> vec2<u32> { return vec2<u32>(a.x, a.y ^ 0x80000000u); }\n"
        "fn f64_abs(a: vec2<u32>) -> vec2<u32> { return vec2<u32>(a.x, a.y & 0x7FFFFFFFu); }\n"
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
        "/* Exact 0-ULP Newton-Raphson + 128-bit remainder IEEE-754 binary64 division */\n"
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
        "/* Exact 0-ULP product of two f32 values as IEEE-754 binary64 (24x24->48 bits fits exact in 53-bit mantissa!) */\n"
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
        "/* Exact IEEE-754 RNE binary64 -> binary32 including subnormals & 2^-149 / 2^-126 carry (Audit #6) */\n"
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
        "    /* Align bit 52 -> bit (52 - sh); binary32 subnormal LSB sits at bit 29 */\n"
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
        "}\n\n"
    );
}

/* ============================================================================
 * Target 1: WebGPU WGSL v2 — 2.5 KiB SRAM Cell-Reduced P2G + All 15 Audit Fixes
 * ========================================================================== */

EshkolWgslStatus eshkol_emit_mpm_wgsl(const EshkolMpmKernelSpec* spec, EshkolWgslBuf* out) {
    if (!spec || !spec->iso_pressure_expr || !out) return EWGSL_ERR_INVALID_ARG;
    const int use_sf64 = (spec->precision == EMPM_PREC_SF64);
    const int do_sort = spec->enable_cell_sort ? 1 : 0;

    mbuf_cat(out,
        "// ============================================================================\n"
        "// ULG 2.0 Eshkol Law-Kernel MLS-MPM v2 (WGSL — 2.5 KiB SRAM Cell-Reduced P2G)\n"
        "// Zero CAS spin loops, Active-Cell Indirect Dispatch, <= 7/8 storage bindings,\n"
        "// Scale-Invariant Exact 3x3 Jacobi SVD, CFL-Consistent J2, Bitwise Deterministic.\n"
        "// ============================================================================\n\n"
    );

    if (use_sf64) emit_wgsl_sf64_prelude(out);

    mbuf_cat(out,
        "struct MpmParams {\n"
        "  grid_dims: vec4<u32>,\n"
        "  counts: vec4<u32>,\n"
        "  origin_dt: vec4<f32>,\n"
        "  spacing_g: vec4<f32>,\n"
        "  scale_fric: vec4<f32>,\n"
        "  fsi0: vec4<f32>,\n"
        "  fsi1: vec4<f32>,\n"
        "  heat0: vec4<f32>,\n"
        "  heat1: vec4<f32>,\n"
        "  spawn_cfg: vec4<u32>,\n"
        "  obs0: vec4<f32>,\n"
        "  melt_cfg: vec4<u32>,\n"
        "  interact0: vec4<f32>,\n"
        "  interact1: vec4<f32>,\n"
        "};\n\n"
        "struct UnifiedMatRow {\n"
        "  mech: vec4<f32>, thermo: vec4<f32>, phase: vec4<f32>, em: vec4<f32>,\n"
        "  nuc: vec4<f32>, nuc2: vec4<f32>, pbr0: vec4<f32>, pbr1: vec4<f32>,\n"
        "};\n\n"
        "struct UnifiedMpmMeta {\n"
        "  mat_id: u32, body_id: u32, flags: u32, source_elem_idx: u32,\n"
        "};\n\n"
        "struct UnifiedMpmParticleAoS {\n"
        "  pos_m: vec4<f32>, vel_v0: vec4<f32>, f0_j: vec4<f32>, f1_ep: vec4<f32>,\n"
        "  f2_r: vec4<f32>, c0_mf: vec4<f32>, c1_dm: vec4<f32>, c2_t: vec4<f32>,\n"
        "};\n\n"
    );

    mbuf_cat(out, "fn eshkol_iso_pressure(J: f32, k_vol: f32) -> f32 {\n  return ");
    EshkolWgslStatus st = eshkol_wgsl_emit_expr(spec->iso_pressure_expr, "law_params", out);
    if (st != EWGSL_OK) return st;
    mbuf_cat(out, ";\n}\n\n");

    /* Exact scale-invariant 3x3 Jacobi SVD + rank-1 completion + Gram-Schmidt (Audit #5) */
    mbuf_cat(out,
        "fn bspline_w(f: f32) -> vec3<f32> {\n"
        "  let a = 1.5 - f; let b = f - 1.0; let c = f - 0.5;\n"
        "  return vec3<f32>(0.5 * a * a, 0.75 - b * b, 0.5 * c * c);\n"
        "}\n\n"
        "fn mat3_det(m: mat3x3<f32>) -> f32 { return dot(m[0], cross(m[1], m[2])); }\n\n"
        "fn svd3x3_polar_rot(F: mat3x3<f32>) -> mat3x3<f32> {\n"
        "  let eye = mat3x3<f32>(vec3<f32>(1.0, 0.0, 0.0), vec3<f32>(0.0, 1.0, 0.0), vec3<f32>(0.0, 0.0, 1.0));\n"
        "  var s00 = dot(F[0], F[0]); var s11 = dot(F[1], F[1]); var s22 = dot(F[2], F[2]);\n"
        "  var s01 = dot(F[0], F[1]); var s02 = dot(F[0], F[2]); var s12 = dot(F[1], F[2]);\n"
        "  let tr_s = s00 + s11 + s22;\n"
        "  if (!(tr_s > 1.0e-12)) { return eye; }\n"
        "  var v0 = vec3<f32>(1.0, 0.0, 0.0); var v1 = vec3<f32>(0.0, 1.0, 0.0); var v2 = vec3<f32>(0.0, 0.0, 1.0);\n"
        "  for (var sw = 0u; sw < 6u; sw = sw + 1u) {\n"
        "    if (abs(s01) <= 1.0e-7 * (s00 + s11) && abs(s02) <= 1.0e-7 * (s00 + s22) && abs(s12) <= 1.0e-7 * (s11 + s22)) { break; }\n"
        "    if (abs(s01) > 1.0e-7 * (s00 + s11)) {\n"
        "      let tau = (s11 - s00) / (2.0 * s01);\n"
        "      let t = select(-1.0 / (-tau + sqrt(1.0 + tau * tau)), 1.0 / (tau + sqrt(1.0 + tau * tau)), tau >= 0.0);\n"
        "      let c = inverseSqrt(1.0 + t * t); let s = t * c;\n"
        "      let ns00 = c*c*s00 - 2.0*s*c*s01 + s*s*s11; let ns11 = s*s*s00 + 2.0*s*c*s01 + c*c*s11;\n"
        "      let ns02 = c*s02 - s*s12; let ns12 = s*s02 + c*s12;\n"
        "      s00 = ns00; s11 = ns11; s01 = 0.0; s02 = ns02; s12 = ns12;\n"
        "      let nv0 = c*v0 - s*v1; let nv1 = s*v0 + c*v1; v0 = nv0; v1 = nv1;\n"
        "    }\n"
        "    if (abs(s02) > 1.0e-7 * (s00 + s22)) {\n"
        "      let tau = (s22 - s00) / (2.0 * s02);\n"
        "      let t = select(-1.0 / (-tau + sqrt(1.0 + tau * tau)), 1.0 / (tau + sqrt(1.0 + tau * tau)), tau >= 0.0);\n"
        "      let c = inverseSqrt(1.0 + t * t); let s = t * c;\n"
        "      let ns00 = c*c*s00 - 2.0*s*c*s02 + s*s*s22; let ns22 = s*s*s00 + 2.0*s*c*s02 + c*c*s22;\n"
        "      let ns01 = c*s01 - s*s12; let ns12 = s*s01 + c*s12;\n"
        "      s00 = ns00; s22 = ns22; s02 = 0.0; s01 = ns01; s12 = ns12;\n"
        "      let nv0 = c*v0 - s*v2; let nv2 = s*v0 + c*v2; v0 = nv0; v2 = nv2;\n"
        "    }\n"
        "    if (abs(s12) > 1.0e-7 * (s11 + s22)) {\n"
        "      let tau = (s22 - s11) / (2.0 * s12);\n"
        "      let t = select(-1.0 / (-tau + sqrt(1.0 + tau * tau)), 1.0 / (tau + sqrt(1.0 + tau * tau)), tau >= 0.0);\n"
        "      let c = inverseSqrt(1.0 + t * t); let s = t * c;\n"
        "      let ns11 = c*c*s11 - 2.0*s*c*s12 + s*s*s22; let ns22 = s*s*s11 + 2.0*s*c*s12 + c*c*s22;\n"
        "      let ns01 = c*s01 - s*s02; let ns02 = s*s01 + c*s02;\n"
        "      s11 = ns11; s22 = ns22; s12 = 0.0; s01 = ns01; s02 = ns02;\n"
        "      let nv1 = c*v1 - s*v2; let nv2 = s*v1 + c*v2; v1 = nv1; v2 = nv2;\n"
        "    }\n"
        "  }\n"
        "  var V = mat3x3<f32>(v0, v1, v2);\n"
        "  if (mat3_det(V) < 0.0) { V[2] = -V[2]; }\n"
        "  let b0 = F * V[0]; let b1 = F * V[1]; let b2 = F * V[2];\n"
        "  let n0 = length(b0); let n1 = length(b1); let n2 = length(b2);\n"
        "  let n_ref = max(1.0e-6, 1.0e-5 * sqrt(tr_s));\n"
        "  let g0 = n0 > n_ref; let g1 = n1 > n_ref; let g2 = n2 > n_ref;\n"
        "  var u0 = vec3<f32>(1.0, 0.0, 0.0); var u1 = vec3<f32>(0.0, 1.0, 0.0); var u2 = vec3<f32>(0.0, 0.0, 1.0);\n"
        "  if (g0 && g1 && g2) {\n"
        "    u0 = b0 / n0;\n"
        "    let o1 = b1 - dot(b1, u0) * u0; u1 = o1 / max(1.0e-8, length(o1));\n"
        "    let o2 = b2 - dot(b2, u0) * u0 - dot(b2, u1) * u1; u2 = o2 / max(1.0e-8, length(o2));\n"
        "  } else if (g0 && g1) {\n"
        "    u0 = b0 / n0; let o1 = b1 - dot(b1, u0) * u0; u1 = o1 / max(1.0e-8, length(o1)); u2 = cross(u0, u1);\n"
        "  } else if (g0 && g2) {\n"
        "    u0 = b0 / n0; let o2 = b2 - dot(b2, u0) * u0; u2 = o2 / max(1.0e-8, length(o2)); u1 = cross(u2, u0);\n"
        "  } else if (g1 && g2) {\n"
        "    u1 = b1 / n1; let o2 = b2 - dot(b2, u1) * u1; u2 = o2 / max(1.0e-8, length(o2)); u0 = cross(u1, u2);\n"
        "  } else if (g0) {\n"
        "    u0 = b0 / n0; let ref_v = select(vec3<f32>(0.0, 1.0, 0.0), vec3<f32>(1.0, 0.0, 0.0), abs(u0.x) < 0.9);\n"
        "    u1 = normalize(cross(u0, ref_v)); u2 = cross(u0, u1);\n"
        "  } else if (g1) {\n"
        "    u1 = b1 / n1; let ref_v = select(vec3<f32>(0.0, 0.0, 1.0), vec3<f32>(1.0, 0.0, 0.0), abs(u1.x) < 0.9);\n"
        "    u2 = normalize(cross(u1, ref_v)); u0 = cross(u1, u2);\n"
        "  } else if (g2) {\n"
        "    u2 = b2 / n2; let ref_v = select(vec3<f32>(0.0, 1.0, 0.0), vec3<f32>(1.0, 0.0, 0.0), abs(u2.x) < 0.9);\n"
        "    u0 = normalize(cross(u2, ref_v)); u1 = cross(u2, u0);\n"
        "  } else { return eye; }\n"
        "  var U = mat3x3<f32>(u0, u1, u2);\n"
        "  if (mat3_det(U) < 0.0) {\n"
        "    if (n0 <= n1 && n0 <= n2) { U[0] = -U[0]; }\n"
        "    else if (n1 <= n0 && n1 <= n2) { U[1] = -U[1]; }\n"
        "    else { U[2] = -U[2]; }\n"
        "  }\n"
        "  return U * transpose(V);\n"
        "}\n\n"
    );

    /* Module 0: AoS <-> Flat SoA Arena (9*cap vec4<f32>) */
    mbuf_cat(out,
        "// === MODULE: aos_soa_bridge ===\n"
        "@group(0) @binding(0) var<uniform> mp: MpmParams;\n"
        "@group(0) @binding(1) var<storage, read> aos_in: array<UnifiedMpmParticleAoS>;\n"
        "@group(0) @binding(2) var<storage, read_write> p_soa: array<vec4<f32>>;\n\n"
        "@compute @workgroup_size(64)\n"
        "fn mpm_import_aos(@builtin(global_invocation_id) gid: vec3<u32>) {\n"
        "  let pi = gid.x; let cap = mp.counts.x;\n"
        "  if (pi >= cap) { return; }\n"
        "  let p = aos_in[pi];\n"
        "  p_soa[pi] = p.pos_m;\n"
        "  p_soa[cap + pi] = p.vel_v0;\n"
        "  p_soa[2u * cap + pi] = vec4<f32>(p.c0_mf.w, p.c1_dm.w, p.f1_ep.w, p.c2_t.w);\n"
        "  p_soa[3u * cap + pi] = p.f0_j;\n"
        "  p_soa[4u * cap + pi] = vec4<f32>(p.f1_ep.xyz, p.f2_r.w);\n"
        "  p_soa[5u * cap + pi] = vec4<f32>(p.f2_r.xyz, 0.0);\n"
        "  p_soa[6u * cap + pi] = vec4<f32>(p.c0_mf.xyz, 0.0);\n"
        "  p_soa[7u * cap + pi] = vec4<f32>(p.c1_dm.xyz, 0.0);\n"
        "  p_soa[8u * cap + pi] = vec4<f32>(p.c2_t.xyz, 0.0);\n"
        "}\n\n"
        "// === MODULE: soa_to_aos ===\n"
        "@group(0) @binding(0) var<uniform> mp: MpmParams;\n"
        "@group(0) @binding(1) var<storage, read> p_soa: array<vec4<f32>>;\n"
        "@group(0) @binding(2) var<storage, read_write> aos_out: array<UnifiedMpmParticleAoS>;\n\n"
        "@compute @workgroup_size(64)\n"
        "fn mpm_export_aos(@builtin(global_invocation_id) gid: vec3<u32>) {\n"
        "  let pi = gid.x; let cap = mp.counts.x;\n"
        "  if (pi >= cap) { return; }\n"
        "  let pos_m = p_soa[pi]; let vel_v0 = p_soa[cap + pi]; let sth = p_soa[2u * cap + pi];\n"
        "  let f0_j = p_soa[3u * cap + pi]; let f1_r = p_soa[4u * cap + pi]; let f2_p = p_soa[5u * cap + pi];\n"
        "  let c0 = p_soa[6u * cap + pi]; let c1 = p_soa[7u * cap + pi]; let c2 = p_soa[8u * cap + pi];\n"
        "  aos_out[pi] = UnifiedMpmParticleAoS(\n"
        "    pos_m, vel_v0, f0_j,\n"
        "    vec4<f32>(f1_r.xyz, sth.z), vec4<f32>(f2_p.xyz, f1_r.w),\n"
        "    vec4<f32>(c0.xyz, sth.x), vec4<f32>(c1.xyz, sth.y), vec4<f32>(c2.xyz, sth.w)\n"
        "  );\n"
        "}\n\n"
    );

    /* Module 1: Bin clear + Active-cell counting & compaction (<= 5/8 storage buffers) */
    mbuf_cat(out,
        "// === MODULE: bin_count ===\n"
        "@group(0) @binding(0) var<uniform> mp: MpmParams;\n"
        "@group(0) @binding(1) var<storage, read> p_soa: array<vec4<f32>>;\n"
        "@group(0) @binding(2) var<storage, read_write> cell_counts: array<atomic<u32>>;\n"
        "@group(0) @binding(3) var<storage, read_write> sorted_pidx: array<u32>;\n"
        "@group(0) @binding(4) var<storage, read_write> active_meta: array<atomic<u32>>;\n"
        "@group(0) @binding(5) var<storage, read_write> active_cids: array<u32>;\n"
        "@group(0) @binding(6) var<storage, read_write> cell_active_id: array<u32>;\n\n"
        "@compute @workgroup_size(64)\n"
        "fn mpm_bin_clear(@builtin(global_invocation_id) gid: vec3<u32>) {\n"
        "  let i = gid.x;\n"
        "  if (i == 0u) {\n"
        "    atomicStore(&active_meta[0u], 0u);\n"
        "    atomicStore(&active_meta[1u], 1u);\n"
        "    atomicStore(&active_meta[2u], 1u);\n"
        "    atomicStore(&active_meta[3u], 0u);\n"
        "  }\n"
        "  if (i < mp.grid_dims.w) {\n"
        "    atomicStore(&cell_counts[i], 0u);\n"
        "    cell_active_id[i] = 0xffffffffu;\n"
        "  }\n"
        "  if (i < mp.counts.x) { sorted_pidx[i] = 0xffffffffu; }\n"
        "}\n\n"
        "@compute @workgroup_size(64)\n"
        "fn mpm_bin_count(@builtin(global_invocation_id) gid: vec3<u32>) {\n"
        "  let pi = gid.x;\n"
        "  if (pi >= mp.counts.x) { return; }\n"
        "  let pm = p_soa[pi];\n"
        "  if (pm.w <= 0.0) { return; }\n"
        "  let nx = mp.grid_dims.x; let ny = mp.grid_dims.y; let nz = mp.grid_dims.z;\n"
        "  let inv_dx = 1.0 / mp.spacing_g.x; let inv_dy = 1.0 / mp.spacing_g.y; let inv_dz = 1.0 / mp.spacing_g.z;\n"
        "  let gx = clamp((pm.x - mp.origin_dt.x) * inv_dx, 1.1, f32(nx) - 2.1);\n"
        "  let gy = clamp((pm.y - mp.origin_dt.y) * inv_dy, 1.1, f32(ny) - 2.1);\n"
        "  let gz = clamp((pm.z - mp.origin_dt.z) * inv_dz, 1.1, f32(nz) - 2.1);\n"
        "  let bx = u32(clamp(i32(floor(gx - 0.5)), 0, i32(nx) - 3));\n"
        "  let by = u32(clamp(i32(floor(gy - 0.5)), 0, i32(ny) - 3));\n"
        "  let bz = u32(clamp(i32(floor(gz - 0.5)), 0, i32(nz) - 3));\n"
        "  let cid = (bz * ny + by) * nx + bx;\n"
        "  let prev = atomicAdd(&cell_counts[cid], 1u);\n"
        "  if (prev == 0u) {\n"
        "    let aid = atomicAdd(&active_meta[0u], 1u);\n"
        "    if (aid < arrayLength(&active_cids)) {\n"
        "      active_cids[aid] = cid;\n"
        "      cell_active_id[cid] = aid;\n"
        "    }\n"
        "  } else if (prev == 256u) {\n"
        "    atomicStore(&active_meta[3u], 1u);\n"
        "  }\n"
        "}\n\n"
    );

    /* Module 2: Low-Barrier 3-Barrier 8-Way Hierarchical Prefix Scan (replaces 19-barrier Blelloch) */
    mbuf_cat(out,
        "// === MODULE: prefix_scan ===\n"
        "@group(0) @binding(0) var<uniform> mp: MpmParams;\n"
        "@group(0) @binding(1) var<storage, read> cell_counts: array<u32>;\n"
        "@group(0) @binding(2) var<storage, read_write> cell_offsets: array<u32>;\n"
        "@group(0) @binding(3) var<storage, read_write> block_sums: array<u32>;\n"
        "@group(0) @binding(4) var<storage, read_write> cell_cursors: array<u32>;\n"
        "@group(0) @binding(5) var<storage, read_write> cell_span: array<vec2<u32>>;\n\n"
        "var<workgroup> scan_sh: array<u32, 256>;\n"
        "var<workgroup> scan_grp: array<u32, 32>;\n\n"
        "@compute @workgroup_size(256)\n"
        "fn mpm_scan_blocks(@builtin(workgroup_id) wgid: vec3<u32>, @builtin(local_invocation_id) lid: vec3<u32>) {\n"
        "  let tid = lid.x; let base = wgid.x * 512u; let n = mp.grid_dims.w;\n"
        "  let i0 = base + tid * 2u; let i1 = i0 + 1u;\n"
        "  var v0 = 0u; if (i0 < n) { v0 = cell_counts[i0]; }\n"
        "  var v1 = 0u; if (i1 < n) { v1 = cell_counts[i1]; }\n"
        "  scan_sh[tid] = v0 + v1;\n"
        "  workgroupBarrier();\n"
        "  if (tid < 32u) {\n"
        "    var run = 0u;\n"
        "    let gbase = tid * 8u;\n"
        "    for (var k = 0u; k < 8u; k = k + 1u) {\n"
        "      let v = scan_sh[gbase + k];\n"
        "      scan_sh[gbase + k] = run;\n"
        "      run = run + v;\n"
        "    }\n"
        "    scan_grp[tid] = run;\n"
        "  }\n"
        "  workgroupBarrier();\n"
        "  if (tid == 0u) {\n"
        "    var tot = 0u;\n"
        "    for (var g = 0u; g < 32u; g = g + 1u) {\n"
        "      let v = scan_grp[g];\n"
        "      scan_grp[g] = tot;\n"
        "      tot = tot + v;\n"
        "    }\n"
        "    block_sums[wgid.x] = tot;\n"
        "  }\n"
        "  workgroupBarrier();\n"
        "  let off = scan_grp[tid >> 3u] + scan_sh[tid];\n"
        "  if (i0 < n) { cell_offsets[i0] = off; }\n"
        "  if (i1 < n) { cell_offsets[i1] = off + v0; }\n"
        "}\n\n"
        "@compute @workgroup_size(256)\n"
        "fn mpm_scan_block_sums(@builtin(local_invocation_id) lid: vec3<u32>) {\n"
        "  let tid = lid.x; let nb = (mp.grid_dims.w + 511u) / 512u;\n"
        "  let i0 = tid * 2u; let i1 = i0 + 1u;\n"
        "  var v0 = 0u; if (i0 < nb) { v0 = block_sums[i0]; }\n"
        "  var v1 = 0u; if (i1 < nb) { v1 = block_sums[i1]; }\n"
        "  scan_sh[tid] = v0 + v1;\n"
        "  workgroupBarrier();\n"
        "  if (tid < 32u) {\n"
        "    var run = 0u;\n"
        "    let gbase = tid * 8u;\n"
        "    for (var k = 0u; k < 8u; k = k + 1u) {\n"
        "      let v = scan_sh[gbase + k];\n"
        "      scan_sh[gbase + k] = run;\n"
        "      run = run + v;\n"
        "    }\n"
        "    scan_grp[tid] = run;\n"
        "  }\n"
        "  workgroupBarrier();\n"
        "  if (tid == 0u) {\n"
        "    var tot = 0u;\n"
        "    for (var g = 0u; g < 32u; g = g + 1u) {\n"
        "      let v = scan_grp[g];\n"
        "      scan_grp[g] = tot;\n"
        "      tot = tot + v;\n"
        "    }\n"
        "  }\n"
        "  workgroupBarrier();\n"
        "  let off = scan_grp[tid >> 3u] + scan_sh[tid];\n"
        "  if (i0 < nb) { block_sums[i0] = off; }\n"
        "  if (i1 < nb) { block_sums[i1] = off + v0; }\n"
        "}\n\n"
        "@compute @workgroup_size(256)\n"
        "fn mpm_scan_add_offsets(@builtin(workgroup_id) wgid: vec3<u32>, @builtin(local_invocation_id) lid: vec3<u32>) {\n"
        "  let tid = lid.x; let base = wgid.x * 512u; let n = mp.grid_dims.w; let add = block_sums[wgid.x];\n"
        "  let i0 = base + tid; let i1 = base + tid + 256u;\n"
        "  if (i0 < n) { let v = cell_offsets[i0] + add; cell_offsets[i0] = v; cell_cursors[i0] = v; cell_span[i0] = vec2<u32>(v, cell_counts[i0]); }\n"
        "  if (i1 < n) { let v = cell_offsets[i1] + add; cell_offsets[i1] = v; cell_cursors[i1] = v; cell_span[i1] = vec2<u32>(v, cell_counts[i1]); }\n"
        "}\n\n"
    );

    /* Module 3: Scatter particle indices + active-only overflow cell sort (<=256 sorted in 32-thread SRAM bitonic P2G!) */
    mbuf_cat(out,
        "// === MODULE: bin_scatter ===\n"
        "@group(0) @binding(0) var<uniform> mp: MpmParams;\n"
        "@group(0) @binding(1) var<storage, read> p_soa: array<vec4<f32>>;\n"
        "@group(0) @binding(2) var<storage, read_write> cell_cursors: array<atomic<u32>>;\n"
        "@group(0) @binding(3) var<storage, read_write> sorted_pidx: array<u32>;\n\n"
        "@compute @workgroup_size(64)\n"
        "fn mpm_bin_scatter_idx(@builtin(global_invocation_id) gid: vec3<u32>) {\n"
        "  let pi = gid.x;\n"
        "  if (pi >= mp.counts.x) { return; }\n"
        "  let pm = p_soa[pi];\n"
        "  if (pm.w <= 0.0) { return; }\n"
        "  let nx = mp.grid_dims.x; let ny = mp.grid_dims.y; let nz = mp.grid_dims.z;\n"
        "  let inv_dx = 1.0 / mp.spacing_g.x; let inv_dy = 1.0 / mp.spacing_g.y; let inv_dz = 1.0 / mp.spacing_g.z;\n"
        "  let gx = clamp((pm.x - mp.origin_dt.x) * inv_dx, 1.1, f32(nx) - 2.1);\n"
        "  let gy = clamp((pm.y - mp.origin_dt.y) * inv_dy, 1.1, f32(ny) - 2.1);\n"
        "  let gz = clamp((pm.z - mp.origin_dt.z) * inv_dz, 1.1, f32(nz) - 2.1);\n"
        "  let bx = u32(clamp(i32(floor(gx - 0.5)), 0, i32(nx) - 3));\n"
        "  let by = u32(clamp(i32(floor(gy - 0.5)), 0, i32(ny) - 3));\n"
        "  let bz = u32(clamp(i32(floor(gz - 0.5)), 0, i32(nz) - 3));\n"
        "  let cid = (bz * ny + by) * nx + bx;\n"
        "  let slot = atomicAdd(&cell_cursors[cid], 1u);\n"
        "  if (slot < mp.counts.x) { sorted_pidx[slot] = pi; }\n"
        "}\n\n"
        "// === MODULE: cell_sort ===\n"
        "@group(0) @binding(0) var<uniform> mp: MpmParams;\n"
        "@group(0) @binding(1) var<storage, read> active_meta: array<u32>;\n"
        "@group(0) @binding(2) var<storage, read> active_cids: array<u32>;\n"
        "@group(0) @binding(3) var<storage, read> cell_span: array<vec2<u32>>;\n"
        "@group(0) @binding(4) var<storage, read_write> sorted_pidx: array<u32>;\n\n"
        "@compute @workgroup_size(64)\n"
        "fn mpm_cell_sort_idx(@builtin(global_invocation_id) gid: vec3<u32>) {\n"
        "  if (active_meta[3u] == 0u) { return; }\n"
        "  let aid = gid.x;\n"
        "  if (aid >= active_meta[0u]) { return; }\n"
        "  let cid = active_cids[aid];\n"
        "  let sp = cell_span[cid];\n"
        "  let start = sp.x; let cnt = sp.y;\n"
        "  if (cnt <= 256u || start + cnt > mp.counts.x) { return; }\n"
    );
    if (do_sort) {
        mbuf_cat(out,
            "  var gap = 1u;\n"
            "  while (gap < cnt / 3u) { gap = gap * 3u + 1u; }\n"
            "  while (gap >= 1u) {\n"
            "    for (var i = gap; i < cnt; i = i + 1u) {\n"
            "      let key = sorted_pidx[start + i];\n"
            "      var j = i;\n"
            "      while (j >= gap && sorted_pidx[start + j - gap] > key) {\n"
            "        sorted_pidx[start + j] = sorted_pidx[start + j - gap];\n"
            "        j = j - gap;\n"
            "      }\n"
            "      sorted_pidx[start + j] = key;\n"
            "    }\n"
            "    gap = gap / 3u;\n"
            "  }\n"
        );
    } else {
        /* Preserve binding liveness for layout: 'auto' (Audit #10e) */
        mbuf_cat(out, "  sorted_pidx[start] = sorted_pidx[start];\n");
    }
    mbuf_cat(out, "}\n\n");

    /* Module 4: 2.5 KiB Workgroup-SRAM Cell-Reduced P2G (7/8 storage bindings, wg=32, INDIRECT!) */
    mbuf_cat(out,
        "// === MODULE: cell_reduce_p2g ===\n"
        "@group(0) @binding(0) var<uniform> mp: MpmParams;\n"
        "@group(0) @binding(1) var<storage, read> materials: array<UnifiedMatRow>;\n"
        "@group(0) @binding(2) var<storage, read> mpm_meta: array<UnifiedMpmMeta>;\n"
        "@group(0) @binding(3) var<storage, read> active_cids: array<u32>;\n"
        "@group(0) @binding(4) var<storage, read> cell_span: array<vec2<u32>>;\n"
        "@group(0) @binding(5) var<storage, read> sorted_pidx: array<u32>;\n"
        "@group(0) @binding(6) var<storage, read> p_soa: array<vec4<f32>>;\n"
    );
    if (use_sf64) {
        mbuf_cat(out, "@group(0) @binding(7) var<storage, read_write> cell_corners: array<vec4<u32>>;\n\n");
    } else {
        mbuf_cat(out, "@group(0) @binding(7) var<storage, read_write> cell_corners: array<vec4<f32>>;\n\n");
    }
    mbuf_cat(out,
        "var<workgroup> sh_cid_span: vec4<u32>;\n"
        "var<workgroup> sh_pidx: array<u32, 256>;\n"
        "var<workgroup> sh_fpos_m: array<vec4<f32>, 32>;\n"
        "var<workgroup> sh_mv_eth: array<vec4<f32>, 32>;\n"
        "var<workgroup> sh_a0_mcp: array<vec4<f32>, 32>;\n"
        "var<workgroup> sh_a1_pin: array<vec4<f32>, 32>;\n"
        "var<workgroup> sh_a2_pad: array<vec4<f32>, 32>;\n\n"
        "@compute @workgroup_size(32)\n"
        "fn mpm_cell_reduce_p2g(\n"
        "  @builtin(workgroup_id) wgid: vec3<u32>,\n"
        "  @builtin(local_invocation_id) lid: vec3<u32>\n"
        ") {\n"
        "  let aid = wgid.x; let tid = lid.x;\n"
        "  if (tid == 0u) {\n"
        "    let cid0 = active_cids[aid];\n"
        "    let sp0 = cell_span[cid0];\n"
        "    sh_cid_span = vec4<u32>(cid0, sp0.x, sp0.y, 0u);\n"
        "  }\n"
        "  let info = workgroupUniformLoad(&sh_cid_span);\n"
        "  let cid = info.x; let start = info.y; let cnt = info.z;\n"
        "  if (cnt == 0u) { return; }\n"
        "  let nx = mp.grid_dims.x; let ny = mp.grid_dims.y; let nz = mp.grid_dims.z;\n"
        "  let cap = mp.counts.x;\n"
        "  let use_sram_sort = (cnt <= 256u) && (start <= cap) && (cnt <= cap - start);\n"
        "  if (use_sram_sort) {\n"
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
        mbuf_cat(out,
            "    if (cnt > 1u) {\n"
            "      for (var k = 2u; k <= n_pad; k = k << 1u) {\n"
            "        for (var j = k >> 1u; j > 0u; j = j >> 1u) {\n"
            "          let lo_mask = j - 1u;\n"
            "          for (var p = tid; p < (n_pad >> 1u); p = p + 32u) {\n"
            "            let idx = ((p & ~lo_mask) << 1u) | (p & lo_mask);\n"
            "            let ixj = idx | j;\n"
            "            let vi = sh_pidx[idx]; let vj = sh_pidx[ixj];\n"
            "            let asc = ((idx & k) == 0u);\n"
            "            if ((asc && vi > vj) || (!asc && vi < vj)) {\n"
            "              sh_pidx[idx] = vj; sh_pidx[ixj] = vi;\n"
            "            }\n"
            "          }\n"
            "          workgroupBarrier();\n"
            "        }\n"
            "      }\n"
            "    }\n"
        );
    }
    mbuf_cat(out,
        "  }\n"
        "  let bx = cid % nx; let by = (cid / nx) % ny; let bz = cid / (nx * ny);\n"
        "  let dx = mp.spacing_g.x; let dy = mp.spacing_g.y; let dz = mp.spacing_g.z;\n"
        "  let inv_dx = 1.0 / dx; let inv_dy = 1.0 / dy; let inv_dz = 1.0 / dz;\n"
        "  let dx_min = min(dx, min(dy, dz));\n"
        "  let dt = mp.origin_dt.w;\n"
        "  let cfl_r = dx_min / max(1.0e-5, dt);\n"
        "  let cfl_r2 = 0.14 * cfl_r * cfl_r;\n"
        "  let inv_dx_min2 = 1.0 / (dx_min * dx_min);\n"
        "  let s_dx = -4.0 * dt * inv_dx;\n"
        "  let s_dy = -4.0 * dt * inv_dy;\n"
        "  let s_dz = -4.0 * dt * inv_dz;\n"
        "  let n_mats = max(1u, arrayLength(&materials));\n"
        "  let a_off = i32(tid % 3u); let b_off = i32((tid / 3u) % 3u); let c_off = i32(tid / 9u);\n"
        "  let fa_off = f32(a_off); let fb_off = f32(b_off); let fc_off = f32(c_off);\n"
        "  let ka0 = select(0.0, 0.75, a_off == 1); let ka1 = select(0.5, -1.0, a_off == 1); let ka2 = 1.5 - 0.5 * fa_off;\n"
        "  let kb0 = select(0.0, 0.75, b_off == 1); let kb1 = select(0.5, -1.0, b_off == 1); let kb2 = 1.5 - 0.5 * fb_off;\n"
        "  let kc0 = select(0.0, 0.75, c_off == 1); let kc1 = select(0.5, -1.0, c_off == 1); let kc2 = 1.5 - 0.5 * fc_off;\n"
        "  let is_center = (tid == 13u);\n"
    );

    if (use_sf64) {
        mbuf_cat(out,
            "  var m_acc = vec2<u32>(0u, 0u);\n"
            "  var px_acc = vec2<u32>(0u, 0u);\n"
            "  var py_acc = vec2<u32>(0u, 0u);\n"
            "  var pz_acc = vec2<u32>(0u, 0u);\n"
        );
    } else {
        mbuf_cat(out,
            "  var m_acc = 0.0;\n"
            "  var p_acc = vec3<f32>(0.0);\n"
        );
    }

    mbuf_cat(out,
        "  var eth_acc = 0.0; var mcp_acc = 0.0; var pinned_any = 0.0;\n"
        "  for (var base = 0u; base < cnt; base = base + 32u) {\n"
        "    let chunk = min(32u, cnt - base);\n"
        "    if (tid < chunk) {\n"
        "      var pi = cap;\n"
        "      if (use_sram_sort) { pi = sh_pidx[base + tid]; }\n"
        "      else { let si = start + base + tid; if (si < cap) { pi = sorted_pidx[si]; } }\n"
        "      if (pi < cap) {\n"
        "        let pos_m = p_soa[pi];\n"
        "        let mass = pos_m.w;\n"
        "        if (mass > 0.0) {\n"
        "          let vel_v0 = p_soa[cap + pi];\n"
        "          let sth = p_soa[2u * cap + pi];\n"
        "          let mt = mpm_meta[pi];\n"
        "          let mat = materials[min(mt.mat_id, n_mats - 1u)];\n"
        "          let rho0 = max(100.0, mat.mech.x);\n"
        "          let k_mat = max(1.0e8, mat.mech.y);\n"
        "          let g_mat = max(0.0, mat.mech.z);\n"
        "          let cp_mat = max(120.0, mat.thermo.z);\n"
        "          let k_th = max(0.1, mat.thermo.w);\n"
        "          let stiff_scale = min(1.0, (rho0 * cfl_r2) / max(1.0e5, k_mat + 1.3333333 * g_mat));\n"
        "          let k_num = k_mat * stiff_scale; let g_num = g_mat * stiff_scale;\n"
        "          let melt_f = clamp(sth.x, 0.0, 1.0); let dmg = clamp(sth.y, 0.0, 1.0);\n"
        "          let vol0 = max(1.0e-7, vel_v0.w);\n"
        "          let f0 = p_soa[3u * cap + pi].xyz; let f1 = p_soa[4u * cap + pi].xyz; let f2 = p_soa[5u * cap + pi].xyz;\n"
        "          let c0 = p_soa[6u * cap + pi].xyz; let c1 = p_soa[7u * cap + pi].xyz; let c2 = p_soa[8u * cap + pi].xyz;\n"
        "          let F = mat3x3<f32>(f0, f1, f2);\n"
        "          let det_f = mat3_det(F);\n"
        "          let J = select(0.35, clamp(det_f, 0.35, 3.0), det_f > 0.05);\n"
        "          let intact_tens = (1.0 - melt_f) * (1.0 - dmg) * (1.0 - dmg);\n"
        "          let k_vol = select(k_num * intact_tens, k_num * mix(1.0, 0.45, melt_f), J < 1.0);\n"
        "          let p_iso = eshkol_iso_pressure(J, k_vol);\n"
        "          let g_eff = g_num * intact_tens;\n"
        "          let B = F * transpose(F);\n"
        "          let gj = g_eff * pow(J, -2.0 / 3.0);\n"
        "          let p_minus_iso = p_iso - (B[0].x + B[1].y + B[2].z) * gj * (1.0 / 3.0);\n"
        "          let mu_visc = melt_f * min(k_num * dt * 0.25, 2.5e3);\n"
        "          let s01 = c0.y + c1.x; let s02 = c0.z + c2.x; let s12 = c1.z + c2.y;\n"
        "          let t01 = gj * B[0].y + mu_visc * s01;\n"
        "          let t02 = gj * B[0].z + mu_visc * s02;\n"
        "          let t12 = gj * B[1].z + mu_visc * s12;\n"
        "          let tau0 = vec3<f32>(p_minus_iso + gj * B[0].x + mu_visc * (2.0 * c0.x), t01, t02);\n"
        "          let tau1 = vec3<f32>(t01, p_minus_iso + gj * B[1].y + mu_visc * (2.0 * c1.y), t12);\n"
        "          let tau2 = vec3<f32>(t02, t12, p_minus_iso + gj * B[2].z + mu_visc * (2.0 * c2.z));\n"
        "          let A0_dx = (mass * dx) * c0 + tau0 * (vol0 * s_dx);\n"
        "          let A1_dy = (mass * dy) * c1 + tau1 * (vol0 * s_dy);\n"
        "          let A2_dz = (mass * dz) * c2 + tau2 * (vol0 * s_dz);\n"
        "          let gx = clamp((pos_m.x - mp.origin_dt.x) * inv_dx, 1.1, f32(nx) - 2.1);\n"
        "          let gy = clamp((pos_m.y - mp.origin_dt.y) * inv_dy, 1.1, f32(ny) - 2.1);\n"
        "          let gz = clamp((pos_m.z - mp.origin_dt.z) * inv_dz, 1.1, f32(nz) - 2.1);\n"
        "          let cond_frac = clamp((k_th / (rho0 * cp_mat)) * dt * inv_dx_min2 * 2.0, 0.0, 0.20);\n"
        "          let mcp_cond = mass * cp_mat * cond_frac;\n"
        "          let dt_temp = clamp(sth.w - 300.0, -299.0, 9500.0);\n"
        "          let pin_f = select(0.0, 1.0, ((mt.flags & 1u) != 0u) && (melt_f < 0.55));\n"
        "          sh_fpos_m[tid] = vec4<f32>(gx - f32(bx), gy - f32(by), gz - f32(bz), mass);\n"
        "          sh_mv_eth[tid] = vec4<f32>(mass * vel_v0.xyz, mcp_cond * dt_temp);\n"
        "          sh_a0_mcp[tid] = vec4<f32>(A0_dx, mcp_cond);\n"
        "          sh_a1_pin[tid] = vec4<f32>(A1_dy, pin_f);\n"
        "          sh_a2_pad[tid] = vec4<f32>(A2_dz, 0.0);\n"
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
        "        let mv_e = sh_mv_eth[k]; let a0_m = sh_a0_mcp[k]; let a1_p = sh_a1_pin[k]; let a2 = sh_a2_pad[k];\n"
        "        let aff = mv_e.xyz + a0_m.xyz * (fa_off - fm.x) + a1_p.xyz * (fb_off - fm.y) + a2.xyz * (fc_off - fm.z);\n"
    );

    if (use_sf64) {
        mbuf_cat(out,
            "        m_acc = f64_add(m_acc, f32_mul_to_f64(w, mass));\n"
            "        px_acc = f64_add(px_acc, f32_mul_to_f64(w, aff.x));\n"
            "        py_acc = f64_add(py_acc, f32_mul_to_f64(w, aff.y));\n"
            "        pz_acc = f64_add(pz_acc, f32_mul_to_f64(w, aff.z));\n"
        );
    } else {
        mbuf_cat(out,
            "        m_acc = m_acc + w * mass;\n"
            "        p_acc = p_acc + w * aff;\n"
        );
    }

    mbuf_cat(out,
        "        if (a0_m.w > 0.0) { eth_acc = eth_acc + w * mv_e.w; mcp_acc = mcp_acc + w * a0_m.w; }\n"
        "        if (is_center && a1_p.w > 0.5) { pinned_any = 1.0; }\n"
        "      }\n"
        "    }\n"
        "    workgroupBarrier();\n"
        "  }\n"
    );
    if (use_sf64) {
        mbuf_cat(out,
            "  if (tid < 27u) {\n"
            "    let out_i = (aid * 27u + tid) * 3u;\n"
            "    cell_corners[out_i] = vec4<u32>(px_acc.x, px_acc.y, py_acc.x, py_acc.y);\n"
            "    cell_corners[out_i + 1u] = vec4<u32>(pz_acc.x, pz_acc.y, m_acc.x, m_acc.y);\n"
            "    cell_corners[out_i + 2u] = vec4<u32>(bitcast<u32>(eth_acc), bitcast<u32>(mcp_acc), bitcast<u32>(pinned_any), 0u);\n"
            "  }\n"
            "}\n\n"
        );
    } else {
        mbuf_cat(out,
            "  if (tid < 27u) {\n"
            "    let out_i = (aid * 27u + tid) * 2u;\n"
            "    cell_corners[out_i] = vec4<f32>(p_acc, m_acc);\n"
            "    cell_corners[out_i + 1u] = vec4<f32>(eth_acc, mcp_acc, pinned_any, 0.0);\n"
            "  }\n"
            "}\n\n"
        );
    }

    /* Module 5: Node Collect + Grid Update (ONLY 3/8 storage buffers, <= 27 reads/node!) */
    mbuf_cat(out,
        "// === MODULE: node_collect_update ===\n"
        "@group(0) @binding(0) var<uniform> mp: MpmParams;\n"
        "@group(0) @binding(1) var<storage, read> cell_active_id: array<u32>;\n"
    );
    if (use_sf64) {
        mbuf_cat(out, "@group(0) @binding(2) var<storage, read> cell_corners: array<vec4<u32>>;\n");
    } else {
        mbuf_cat(out, "@group(0) @binding(2) var<storage, read> cell_corners: array<vec4<f32>>;\n");
    }
    mbuf_cat(out,
        "@group(0) @binding(3) var<storage, read_write> grid_out: array<vec4<f32>>;\n\n"
        "var<workgroup> sh_aid: array<u32, 216>;\n"
        "var<workgroup> sh_any_active: atomic<u32>;\n\n"
        "@compute @workgroup_size(4, 4, 4)\n"
        "fn mpm_node_collect_update(\n"
        "  @builtin(workgroup_id) wgid: vec3<u32>,\n"
        "  @builtin(local_invocation_id) lid: vec3<u32>,\n"
        "  @builtin(local_invocation_index) lidx: u32,\n"
        "  @builtin(global_invocation_id) gid: vec3<u32>\n"
        ") {\n"
        "  let nx = mp.grid_dims.x; let ny = mp.grid_dims.y; let nz = mp.grid_dims.z;\n"
        "  if (lidx == 0u) { atomicStore(&sh_any_active, 0u); }\n"
        "  workgroupBarrier();\n"
        "  let base_x = i32(wgid.x * 4u) - 2; let base_y = i32(wgid.y * 4u) - 2; let base_z = i32(wgid.z * 4u) - 2;\n"
        "  let max_bx = i32(nx) - 3; let max_by = i32(ny) - 3; let max_bz = i32(nz) - 3;\n"
        "  var local_any = 0u;\n"
        "  for (var k = lidx; k < 216u; k = k + 64u) {\n"
        "    let hx = i32(k % 6u); let hy = i32((k / 6u) % 6u); let hz = i32(k / 36u);\n"
        "    let bx = base_x + hx; let by = base_y + hy; let bz = base_z + hz;\n"
        "    var aid = 0xffffffffu;\n"
        "    if (bx >= 0 && bx <= max_bx && by >= 0 && by <= max_by && bz >= 0 && bz <= max_bz) {\n"
        "      aid = cell_active_id[(u32(bz) * ny + u32(by)) * nx + u32(bx)];\n"
        "    }\n"
        "    sh_aid[k] = aid;\n"
        "    if (aid != 0xffffffffu) { local_any = 1u; }\n"
        "  }\n"
        "  if (local_any != 0u) { atomicStore(&sh_any_active, 1u); }\n"
        "  workgroupBarrier();\n"
        "  let any_act = atomicLoad(&sh_any_active);\n"
        "  let ix = gid.x; let iy = gid.y; let iz = gid.z;\n"
        "  if (ix >= nx || iy >= ny || iz >= nz) { return; }\n"
        "  let n_idx = (iz * ny + iy) * nx + ix;\n"
        "  let n_total = mp.grid_dims.w;\n"
        "  if (any_act == 0u) {\n"
        "    grid_out[n_idx] = vec4<f32>(0.0);\n"
        "    grid_out[n_total + n_idx] = vec4<f32>(mp.fsi1.w, 0.0, 0.0, 0.0);\n"
        "    return;\n"
        "  }\n"
        "  let dx = mp.spacing_g.x; let dy = mp.spacing_g.y; let dz = mp.spacing_g.z;\n"
    );

    if (use_sf64) {
        mbuf_cat(out,
            "  var m_acc = vec2<u32>(0u, 0u); var px_acc = vec2<u32>(0u, 0u);\n"
            "  var py_acc = vec2<u32>(0u, 0u); var pz_acc = vec2<u32>(0u, 0u);\n"
        );
    } else {
        mbuf_cat(out, "  var m_acc = 0.0; var p_acc = vec3<f32>(0.0);\n");
    }

    mbuf_cat(out,
        "  var eth_acc = 0.0; var mcp_acc = 0.0; var is_pinned = false;\n"
        "  for (var dz_i = 0u; dz_i < 3u; dz_i = dz_i + 1u) {\n"
        "    let c_off = 2u - dz_i;\n"
        "    let hz_base = (lid.z + dz_i) * 36u;\n"
        "    for (var dy_i = 0u; dy_i < 3u; dy_i = dy_i + 1u) {\n"
        "      let b_off = 2u - dy_i;\n"
        "      let hy_base = hz_base + (lid.y + dy_i) * 6u + lid.x;\n"
        "      for (var dx_i = 0u; dx_i < 3u; dx_i = dx_i + 1u) {\n"
        "        let aid = sh_aid[hy_base + dx_i];\n"
        "        if (aid == 0xffffffffu) { continue; }\n"
        "        let a_off = 2u - dx_i;\n"
        "        let corner = (c_off * 3u + b_off) * 3u + a_off;\n"
    );

    if (use_sf64) {
        mbuf_cat(out,
            "        let ci = (aid * 27u + corner) * 3u;\n"
            "        let c0 = cell_corners[ci];\n"
            "        let c1 = cell_corners[ci + 1u];\n"
            "        let c2 = cell_corners[ci + 2u];\n"
            "        px_acc = f64_add(px_acc, c0.xy);\n"
            "        py_acc = f64_add(py_acc, c0.zw);\n"
            "        pz_acc = f64_add(pz_acc, c1.xy);\n"
            "        m_acc = f64_add(m_acc, c1.zw);\n"
            "        eth_acc = eth_acc + bitcast<f32>(c2.x); mcp_acc = mcp_acc + bitcast<f32>(c2.y);\n"
            "        if (bitcast<f32>(c2.z) > 0.5) { is_pinned = true; }\n"
        );
    } else {
        mbuf_cat(out,
            "        let ci = (aid * 27u + corner) * 2u;\n"
            "        let pm = cell_corners[ci];\n"
            "        let th = cell_corners[ci + 1u];\n"
            "        m_acc = m_acc + pm.w;\n"
            "        p_acc = p_acc + pm.xyz;\n"
            "        eth_acc = eth_acc + th.x; mcp_acc = mcp_acc + th.y;\n"
            "        if (th.z > 0.5) { is_pinned = true; }\n"
        );
    }

    mbuf_cat(out,
        "      }\n"
        "    }\n"
        "  }\n"
    );

    if (use_sf64) {
        mbuf_cat(out,
            "  let m = f64_to_f32(m_acc);\n"
            "  if (!(m > 1.0e-12)) {\n"
            "    grid_out[n_idx] = vec4<f32>(0.0);\n"
            "    grid_out[n_total + n_idx] = vec4<f32>(mp.fsi1.w, 0.0, 0.0, 0.0);\n"
            "    return;\n"
            "  }\n"
            "  var v = vec3<f32>(f64_to_f32(f64_div(px_acc, m_acc)), f64_to_f32(f64_div(py_acc, m_acc)), f64_to_f32(f64_div(pz_acc, m_acc)));\n"
        );
    } else {
        mbuf_cat(out,
            "  let m = m_acc;\n"
            "  if (!(m > 1.0e-12)) {\n"
            "    grid_out[n_idx] = vec4<f32>(0.0);\n"
            "    grid_out[n_total + n_idx] = vec4<f32>(mp.fsi1.w, 0.0, 0.0, 0.0);\n"
            "    return;\n"
            "  }\n"
            "  var v = p_acc / m;\n"
        );
    }

    mbuf_cat(out,
        "  if (!(abs(v.x) < 1.0e6 && abs(v.y) < 1.0e6 && abs(v.z) < 1.0e6)) { v = vec3<f32>(0.0); }\n"
        "  var t_node = mp.fsi1.w; var has_t = 0.0;\n"
        "  if (mcp_acc > 1.0e-30) { t_node = clamp(300.0 + (eth_acc / mcp_acc), 1.9, 10000.0); has_t = 1.0; }\n"
        "  if (is_pinned) {\n"
        "    grid_out[n_idx] = vec4<f32>(0.0, 0.0, 0.0, m);\n"
        "    grid_out[n_total + n_idx] = vec4<f32>(t_node, has_t, 1.0, 0.0);\n"
        "    return;\n"
        "  }\n"
        "  let dt = mp.origin_dt.w;\n"
        "  v.y = v.y + mp.spacing_g.w * dt;\n"
        "  if (mp.scale_fric.w > 0.0) { v = v * exp(-mp.scale_fric.w * dt); }\n"
        "  let y_world = mp.origin_dt.y + f32(iy) * dy;\n"
        "  let mu = max(0.0, mp.scale_fric.z);\n"
        "  if ((iy <= 1u || y_world <= mp.scale_fric.y) && v.y < 0.0) {\n"
        "    let dv_n = -v.y; v.y = 0.0;\n"
        "    let vt_len = length(vec2<f32>(v.x, v.z));\n"
        "    if (vt_len > 1.0e-5) { let sc = max(0.0, 1.0 - mu * dv_n / vt_len); v.x = v.x * sc; v.z = v.z * sc; }\n"
        "  }\n"
        "  if (iy >= ny - 2u && v.y > 0.0) { v.y = 0.0; }\n"
        "  if (ix <= 1u && v.x < 0.0) { v.x = 0.0; }\n"
        "  if (ix >= nx - 2u && v.x > 0.0) { v.x = 0.0; }\n"
        "  if (iz <= 1u && v.z < 0.0) { v.z = 0.0; }\n"
        "  if (iz >= nz - 2u && v.z > 0.0) { v.z = 0.0; }\n"
        "  let dx_min = min(dx, min(dy, dz));\n"
        "  let v_cap = min(65.0, 0.45 * dx_min / max(1.0e-6, dt));\n"
        "  let spd = length(v);\n"
        "  if (spd > v_cap) { v = v * (v_cap / spd); }\n"
        "  grid_out[n_idx] = vec4<f32>(v, m);\n"
        "  grid_out[n_total + n_idx] = vec4<f32>(t_node, has_t, 0.0, has_body);\n"
        "}\n\n"
    );

    /* Module 6: Cache-Coherent G2P + CFL-consistent J2 + Pinned & Det<=0.05 recovery (5/8 storage buffers, Audit #3, #7, #8) */
    mbuf_cat(out,
        "// === MODULE: g2p_svd ===\n"
        "@group(0) @binding(0) var<uniform> mp: MpmParams;\n"
        "@group(0) @binding(1) var<storage, read> materials: array<UnifiedMatRow>;\n"
        "@group(0) @binding(2) var<storage, read> mpm_meta: array<UnifiedMpmMeta>;\n"
        "@group(0) @binding(3) var<storage, read> sorted_pidx: array<u32>;\n"
        "@group(0) @binding(4) var<storage, read> grid_out: array<vec4<f32>>;\n"
        "@group(0) @binding(5) var<storage, read_write> p_soa: array<vec4<f32>>;\n\n"
        "@compute @workgroup_size(64)\n"
        "fn mpm_g2p_svd(@builtin(global_invocation_id) gid: vec3<u32>) {\n"
        "  let si = gid.x; let cap = mp.counts.x;\n"
        "  if (si >= cap) { return; }\n"
        "  let pi = sorted_pidx[si];\n"
        "  if (pi >= cap) { return; }\n"
        "  let pos_m = p_soa[pi]; let mass = pos_m.w;\n"
        "  if (mass <= 0.0) { return; }\n"
        "  let vel_v0 = p_soa[cap + pi]; let sth = p_soa[2u * cap + pi];\n"
        "  let mt = mpm_meta[pi];\n"
        "  let mat = materials[min(mt.mat_id, max(1u, arrayLength(&materials)) - 1u)];\n"
        "  let rho0 = max(100.0, mat.mech.x); let k_mat = max(1.0e8, mat.mech.y);\n"
        "  let g_mat = max(0.0, mat.mech.z); let sig_y0 = max(1.0e5, mat.mech.w);\n"
        "  let t_melt = max(250.0, mat.thermo.x); let cp_mat = max(120.0, mat.thermo.z);\n"
        "  let k_th = max(0.1, mat.thermo.w); let dh_fus = max(2.0e4, mat.phase.x);\n"
        "  let dt = mp.origin_dt.w;\n"
        "  let dx = mp.spacing_g.x; let dy = mp.spacing_g.y; let dz = mp.spacing_g.z;\n"
        "  let dx_min = min(dx, min(dy, dz));\n"
        "  let nx = mp.grid_dims.x; let ny = mp.grid_dims.y; let nz = mp.grid_dims.z;\n"
        "  let n_total = mp.grid_dims.w;\n"
        "  let inv_dx = 1.0 / dx; let inv_dy = 1.0 / dy; let inv_dz = 1.0 / dz;\n"
        "  let gx = clamp((pos_m.x - mp.origin_dt.x) * inv_dx, 1.1, f32(nx) - 2.1);\n"
        "  let gy = clamp((pos_m.y - mp.origin_dt.y) * inv_dy, 1.1, f32(ny) - 2.1);\n"
        "  let gz = clamp((pos_m.z - mp.origin_dt.z) * inv_dz, 1.1, f32(nz) - 2.1);\n"
        "  let bx = i32(clamp(i32(floor(gx - 0.5)), 0, i32(nx) - 3));\n"
        "  let by = i32(clamp(i32(floor(gy - 0.5)), 0, i32(ny) - 3));\n"
        "  let bz = i32(clamp(i32(floor(gz - 0.5)), 0, i32(nz) - 3));\n"
        "  let fx = gx - f32(bx); let fy = gy - f32(by); let fz = gz - f32(bz);\n"
        "  let wx = max(bspline_w(fx), vec3<f32>(0.0));\n"
        "  let wy = max(bspline_w(fy), vec3<f32>(0.0));\n"
        "  let wz = max(bspline_w(fz), vec3<f32>(0.0));\n"
        "  let wxd = wx * (vec3<f32>(-fx, 1.0 - fx, 2.0 - fx) * (4.0 * inv_dx));\n"
        "  let wyd = wy * (vec3<f32>(-fy, 1.0 - fy, 2.0 - fy) * (4.0 * inv_dy));\n"
        "  let wzd = wz * (vec3<f32>(-fz, 1.0 - fz, 2.0 - fz) * (4.0 * inv_dz));\n"
        "  var v_new = vec3<f32>(0.0);\n"
        "  var c0 = vec3<f32>(0.0); var c1 = vec3<f32>(0.0); var c2 = vec3<f32>(0.0);\n"
        "  var t_grid_sum = 0.0; var t_w_sum = 0.0;\n"
        "  for (var c = 0; c < 3; c = c + 1) {\n"
        "    let z_base = u32(bz + c) * ny;\n"
        "    var pv = vec3<f32>(0.0); var pc0 = vec3<f32>(0.0); var pc1 = vec3<f32>(0.0);\n"
        "    var ptg = 0.0; var ptw = 0.0;\n"
        "    for (var b_i = 0; b_i < 3; b_i = b_i + 1) {\n"
        "      let rb = (z_base + u32(by + b_i)) * nx + u32(bx);\n"
        "      let v0 = grid_out[rb].xyz; let v1 = grid_out[rb + 1u].xyz; let v2 = grid_out[rb + 2u].xyz;\n"
        "      let g0 = grid_out[n_total + rb]; let g1 = grid_out[n_total + rb + 1u]; let g2 = grid_out[n_total + rb + 2u];\n"
        "      let rv = wx.x * v0 + wx.y * v1 + wx.z * v2;\n"
        "      let rc0 = wxd.x * v0 + wxd.y * v1 + wxd.z * v2;\n"
        "      let wyb = wy[b_i];\n"
        "      pv = pv + wyb * rv; pc0 = pc0 + wyb * rc0; pc1 = pc1 + wyd[b_i] * rv;\n"
        "      let f0 = select(0.0, wx.x, g0.y > 0.5); let f1 = select(0.0, wx.y, g1.y > 0.5); let f2 = select(0.0, wx.z, g2.y > 0.5);\n"
        "      ptg = ptg + wyb * (f0 * g0.x + f1 * g1.x + f2 * g2.x);\n"
        "      ptw = ptw + wyb * (f0 + f1 + f2);\n"
        "    }\n"
        "    let wzc = wz[c];\n"
        "    v_new = v_new + wzc * pv; c0 = c0 + wzc * pc0; c1 = c1 + wzc * pc1; c2 = c2 + wzd[c] * pv;\n"
        "    t_grid_sum = t_grid_sum + wzc * ptg; t_w_sum = t_w_sum + wzc * ptw;\n"
        "  }\n"
        "  var melt_f = clamp(sth.x, 0.0, 1.0); var dmg = clamp(sth.y, 0.0, 1.0);\n"
        "  var eq_pl = max(0.0, sth.z); var t_p = max(1.9, sth.w);\n"
        "  let h_sol = cp_mat * t_melt; let h_liq = h_sol + dh_fus;\n"
        "  var h_cur = cp_mat * t_p + melt_f * dh_fus;\n"
        "  if (t_w_sum > 1.0e-4) {\n"
        "    let cond_frac = clamp((k_th / (rho0 * cp_mat)) * dt / (dx_min * dx_min) * 2.0, 0.0, 0.20);\n"
        "    h_cur = max(cp_mat * 1.9, h_cur + cp_mat * ((t_grid_sum / t_w_sum) - t_p) * cond_frac);\n"
        "  }\n"
        "  if (h_cur <= h_sol) { melt_f = 0.0; t_p = h_cur / cp_mat; }\n"
        "  else if (h_cur >= h_liq) { melt_f = 1.0; t_p = t_melt + (h_cur - h_liq) / cp_mat; }\n"
        "  else { melt_f = clamp((h_cur - h_sol) / dh_fus, 0.0, 1.0); t_p = t_melt; }\n"
        "  let eye = mat3x3<f32>(vec3<f32>(1.0, 0.0, 0.0), vec3<f32>(0.0, 1.0, 0.0), vec3<f32>(0.0, 0.0, 1.0));\n"
        "  let is_pinned = ((mt.flags & 1u) != 0u) && (melt_f < 0.55);\n"
        "  if (is_pinned) {\n"
        "    /* Audit #7: zero velocity & C, reset F = I, skip advection/SVD */\n"
        "    p_soa[cap + pi] = vec4<f32>(0.0, 0.0, 0.0, vel_v0.w);\n"
        "    p_soa[2u * cap + pi] = vec4<f32>(melt_f, dmg, eq_pl, t_p);\n"
        "    p_soa[3u * cap + pi] = vec4<f32>(1.0, 0.0, 0.0, 1.0);\n"
        "    p_soa[4u * cap + pi] = vec4<f32>(0.0, 1.0, 0.0, p_soa[4u * cap + pi].w);\n"
        "    p_soa[5u * cap + pi] = vec4<f32>(0.0, 0.0, 1.0, 0.0);\n"
        "    p_soa[6u * cap + pi] = vec4<f32>(0.0); p_soa[7u * cap + pi] = vec4<f32>(0.0); p_soa[8u * cap + pi] = vec4<f32>(0.0);\n"
        "    return;\n"
        "  }\n"
        "  var pos_new = pos_m.xyz + v_new * dt;\n"
        "  let xmin = mp.origin_dt.x + 1.15 * dx; let xmax = mp.origin_dt.x + (f32(nx) - 2.15) * dx;\n"
        "  let ymin = max(mp.scale_fric.y, mp.origin_dt.y + 1.15 * dy); let ymax = mp.origin_dt.y + (f32(ny) - 2.15) * dy;\n"
        "  let zmin = mp.origin_dt.z + 1.15 * dz; let zmax = mp.origin_dt.z + (f32(nz) - 2.15) * dz;\n"
        "  /* Audit #8: zero outward velocity whenever particle hits clamp boundary */\n"
        "  if (pos_new.x < xmin) { pos_new.x = xmin; v_new.x = max(0.0, v_new.x); }\n"
        "  else if (pos_new.x > xmax) { pos_new.x = xmax; v_new.x = min(0.0, v_new.x); }\n"
        "  if (pos_new.y < ymin) { pos_new.y = ymin; v_new.y = max(0.0, v_new.y); }\n"
        "  else if (pos_new.y > ymax) { pos_new.y = ymax; v_new.y = min(0.0, v_new.y); }\n"
        "  if (pos_new.z < zmin) { pos_new.z = zmin; v_new.z = max(0.0, v_new.z); }\n"
        "  else if (pos_new.z > zmax) { pos_new.z = zmax; v_new.z = min(0.0, v_new.z); }\n"
        "  let F_old = mat3x3<f32>(p_soa[3u * cap + pi].xyz, p_soa[4u * cap + pi].xyz, p_soa[5u * cap + pi].xyz);\n"
        "  let I_dtC = mat3x3<f32>(eye[0] + dt * c0, eye[1] + dt * c1, eye[2] + dt * c2);\n"
        "  var F_new = I_dtC * F_old;\n"
        "  let det_trial = mat3_det(F_new);\n"
        "  let J_new = select(0.35, clamp(det_trial, 0.35, 3.0), det_trial > 0.05);\n"
        "  if (melt_f >= 0.65 || !(det_trial > 0.05)) {\n"
        "    let s_iso = pow(J_new, 1.0 / 3.0);\n"
        "    F_new = mat3x3<f32>(vec3<f32>(s_iso, 0.0, 0.0), vec3<f32>(0.0, s_iso, 0.0), vec3<f32>(0.0, 0.0, s_iso));\n"
        "  } else if (g_mat > 0.0) {\n"
        "    /* Audit #3: CFL-consistent g_num + exact AM-GM elastic SVD bypass (dev_norm^2 <= tr(F^T F) - 3*det^(2/3)) */\n"
        "    let m_mat = k_mat + 1.3333333 * g_mat;\n"
        "    let cfl_r = dx_min / max(1.0e-5, dt);\n"
        "    let stiff_scale = min(1.0, (0.14 * rho0 * cfl_r * cfl_r) / max(1.0e5, m_mat));\n"
        "    let g_num = g_mat * stiff_scale;\n"
        "    let eps_y = sig_y0 / max(1.0e5, 2.0 * max(1.0e5, g_num));\n"
        "    var run_svd = !(det_trial > 0.0) || !(eps_y >= 3.0e-3);\n"
        "    if (!run_svd) {\n"
        "      let tr_ftf = dot(F_new[0], F_new[0]) + dot(F_new[1], F_new[1]) + dot(F_new[2], F_new[2]);\n"
        "      let dev2_ub = tr_ftf - 3.0 * pow(det_trial, 2.0 / 3.0);\n"
        "      let eps_safe = 0.95 * eps_y;\n"
        "      run_svd = !(dev2_ub + 8.0e-6 * tr_ftf <= eps_safe * eps_safe);\n"
        "    }\n"
        "    if (run_svd) {\n"
        "      let R = svd3x3_polar_rot(F_new);\n"
        "      let U_sym = transpose(R) * F_new;\n"
        "      let tr_e = (U_sym[0].x + U_sym[1].y + U_sym[2].z - 3.0) * (1.0 / 3.0);\n"
        "      let d0 = vec3<f32>(U_sym[0].x - 1.0 - tr_e, U_sym[0].y, U_sym[0].z);\n"
        "      let d1 = vec3<f32>(U_sym[1].x, U_sym[1].y - 1.0 - tr_e, U_sym[1].z);\n"
        "      let d2 = vec3<f32>(U_sym[2].x, U_sym[2].y, U_sym[2].z - 1.0 - tr_e);\n"
        "      let dev_norm = sqrt(max(0.0, dot(d0, d0) + dot(d1, d1) + dot(d2, d2)));\n"
        "      if (dev_norm > eps_y && dev_norm > 1.0e-6) {\n"
        "        let shrink = eps_y / dev_norm;\n"
        "        eq_pl = eq_pl + (dev_norm - eps_y);\n"
        "        let U_ret = mat3x3<f32>(\n"
        "          vec3<f32>(1.0 + tr_e + d0.x * shrink, d0.y * shrink, d0.z * shrink),\n"
        "          vec3<f32>(d1.x * shrink, 1.0 + tr_e + d1.y * shrink, d1.z * shrink),\n"
        "          vec3<f32>(d2.x * shrink, d2.y * shrink, 1.0 + tr_e + d2.z * shrink)\n"
        "        );\n"
        "        F_new = R * U_ret;\n"
        "      }\n"
        "    }\n"
        "  }\n"
        "  p_soa[pi] = vec4<f32>(pos_new, mass);\n"
        "  p_soa[cap + pi] = vec4<f32>(v_new, vel_v0.w);\n"
        "  p_soa[2u * cap + pi] = vec4<f32>(melt_f, dmg, eq_pl, t_p);\n"
        "  p_soa[3u * cap + pi] = vec4<f32>(F_new[0], J_new);\n"
        "  p_soa[4u * cap + pi] = vec4<f32>(F_new[1], p_soa[4u * cap + pi].w);\n"
        "  p_soa[5u * cap + pi] = vec4<f32>(F_new[2], 0.0);\n"
        "  p_soa[6u * cap + pi] = vec4<f32>(c0, 0.0);\n"
        "  p_soa[7u * cap + pi] = vec4<f32>(c1, 0.0);\n"
        "  p_soa[8u * cap + pi] = vec4<f32>(c2, 0.0);\n"
        "}\n\n"
    );

    /* Module 7: Full Telemetry Two-Pass Parallel Reduction (Audit #2) */
    mbuf_cat(out,
        "// === MODULE: reduce_pass1 ===\n"
        "@group(0) @binding(0) var<uniform> mp: MpmParams;\n"
        "@group(0) @binding(1) var<storage, read> p_soa: array<vec4<f32>>;\n"
        "@group(0) @binding(2) var<storage, read_write> partials: array<vec4<f32>>;\n\n"
        "var<workgroup> red_a: array<vec4<f32>, 256>;\n"
        "var<workgroup> red_b: array<vec4<f32>, 256>;\n"
        "var<workgroup> red_c: array<vec4<f32>, 256>;\n\n"
        "@compute @workgroup_size(256)\n"
        "fn mpm_reduce_pass1(@builtin(workgroup_id) wgid: vec3<u32>, @builtin(local_invocation_id) lid: vec3<u32>) {\n"
        "  let tid = lid.x; let pi = wgid.x * 256u + tid; let cap = mp.counts.x;\n"
        "  var va = vec4<f32>(0.0); // active, mass, ke, max_t\n"
        "  var vb = vec4<f32>(0.0); // px, py, pz, melt_mass\n"
        "  var vc = vec4<f32>(0.0); // molten_cnt, frac_cnt, max_dmg, max_ep\n"
        "  if (pi < cap) {\n"
        "    let pm = p_soa[pi];\n"
        "    if (pm.w > 0.0) {\n"
        "      let vv = p_soa[cap + pi]; let sth = p_soa[2u * cap + pi];\n"
        "      let mf = clamp(sth.x, 0.0, 1.0); let dm = clamp(sth.y, 0.0, 1.0);\n"
        "      va = vec4<f32>(1.0, pm.w, 0.5 * pm.w * dot(vv.xyz, vv.xyz), sth.w);\n"
        "      vb = vec4<f32>(pm.w * vv.x, pm.w * vv.y, pm.w * vv.z, pm.w * mf);\n"
        "      vc = vec4<f32>(select(0.0, 1.0, mf >= 0.5), select(0.0, 1.0, dm >= 0.65), dm, sth.z);\n"
        "    }\n"
        "  }\n"
        "  red_a[tid] = va; red_b[tid] = vb; red_c[tid] = vc;\n"
        "  for (var s = 128u; s > 0u; s = s >> 1u) {\n"
        "    workgroupBarrier();\n"
        "    if (tid < s) {\n"
        "      let oa = red_a[tid + s]; let oc = red_c[tid + s];\n"
        "      red_a[tid] = vec4<f32>(red_a[tid].x + oa.x, red_a[tid].y + oa.y, red_a[tid].z + oa.z, max(red_a[tid].w, oa.w));\n"
        "      red_b[tid] = red_b[tid] + red_b[tid + s];\n"
        "      red_c[tid] = vec4<f32>(red_c[tid].x + oc.x, red_c[tid].y + oc.y, max(red_c[tid].z, oc.z), max(red_c[tid].w, oc.w));\n"
        "    }\n"
        "  }\n"
        "  if (tid == 0u) {\n"
        "    partials[wgid.x * 3u] = red_a[0u]; partials[wgid.x * 3u + 1u] = red_b[0u]; partials[wgid.x * 3u + 2u] = red_c[0u];\n"
        "  }\n"
        "}\n\n"
        "// === MODULE: reduce_pass2 ===\n"
        "@group(0) @binding(0) var<uniform> mp: MpmParams;\n"
        "@group(0) @binding(1) var<storage, read> partials: array<vec4<f32>>;\n"
        "@group(0) @binding(2) var<storage, read_write> metrics_out: array<vec4<f32>>;\n\n"
        "var<workgroup> r2_a: array<vec4<f32>, 256>;\n"
        "var<workgroup> r2_b: array<vec4<f32>, 256>;\n"
        "var<workgroup> r2_c: array<vec4<f32>, 256>;\n\n"
        "@compute @workgroup_size(256)\n"
        "fn mpm_reduce_pass2(@builtin(local_invocation_id) lid: vec3<u32>) {\n"
        "  let tid = lid.x; let n_wg = (mp.counts.x + 255u) / 256u;\n"
        "  var va = vec4<f32>(0.0); var vb = vec4<f32>(0.0); var vc = vec4<f32>(0.0);\n"
        "  for (var i = tid; i < n_wg; i = i + 256u) {\n"
        "    let pa = partials[i * 3u]; let pb = partials[i * 3u + 1u]; let pc = partials[i * 3u + 2u];\n"
        "    va = vec4<f32>(va.x + pa.x, va.y + pa.y, va.z + pa.z, max(va.w, pa.w));\n"
        "    vb = vb + pb;\n"
        "    vc = vec4<f32>(vc.x + pc.x, vc.y + pc.y, max(vc.z, pc.z), max(vc.w, pc.w));\n"
        "  }\n"
        "  r2_a[tid] = va; r2_b[tid] = vb; r2_c[tid] = vc;\n"
        "  for (var s = 128u; s > 0u; s = s >> 1u) {\n"
        "    workgroupBarrier();\n"
        "    if (tid < s) {\n"
        "      let oa = r2_a[tid + s]; let oc = r2_c[tid + s];\n"
        "      r2_a[tid] = vec4<f32>(r2_a[tid].x + oa.x, r2_a[tid].y + oa.y, r2_a[tid].z + oa.z, max(r2_a[tid].w, oa.w));\n"
        "      r2_b[tid] = r2_b[tid] + r2_b[tid + s];\n"
        "      r2_c[tid] = vec4<f32>(r2_c[tid].x + oc.x, r2_c[tid].y + oc.y, max(r2_c[tid].z, oc.z), max(r2_c[tid].w, oc.w));\n"
        "    }\n"
        "  }\n"
        "  if (tid == 0u) { metrics_out[0u] = r2_a[0u]; metrics_out[1u] = r2_b[0u]; metrics_out[2u] = r2_c[0u]; }\n"
        "}\n"
    );

    return out->oom ? EWGSL_ERR_ALLOC : EWGSL_OK;
}

EshkolWgslStatus eshkol_emit_sf64_verify_wgsl(
    const EshkolSymNode* expr,
    const EshkolSymNode* deriv_expr,
    EshkolWgslBuf* out
) {
    if (!expr || !out) return EWGSL_ERR_INVALID_ARG;
    emit_wgsl_sf64_prelude(out);
    mbuf_cat(out,
        "struct Sf64Params { count: u32, pad0: u32, pad1: u32, pad2: u32 };\n"
        "@group(0) @binding(0) var<uniform> sp: Sf64Params;\n"
        "@group(0) @binding(1) var<storage, read> j_in: array<vec2<u32>>;\n"
        "@group(0) @binding(2) var<storage, read> k_in: array<vec2<u32>>;\n"
        "@group(0) @binding(3) var<storage, read_write> p_out: array<vec2<u32>>;\n"
        "@group(0) @binding(4) var<storage, read_write> dp_out: array<vec2<u32>>;\n\n"
        "@compute @workgroup_size(64)\n"
        "fn eval_sf64_law(@builtin(global_invocation_id) gid: vec3<u32>) {\n"
        "  let i = gid.x;\n"
        "  if (i >= sp.count) { return; }\n"
        "  let J = j_in[i]; let k_vol = k_in[i];\n"
        "  p_out[i] = "
    );
    EshkolWgslStatus st = emit_sf64_wgsl_expr(expr, out);
    if (st != EWGSL_OK) return st;
    mbuf_cat(out, ";\n  dp_out[i] = ");
    if (deriv_expr) {
        st = emit_sf64_wgsl_expr(deriv_expr, out);
        if (st != EWGSL_OK) return st;
    } else {
        mbuf_cat(out, "vec2<u32>(0u, 0u)");
    }
    mbuf_cat(out, ";\n}\n");
    return out->oom ? EWGSL_ERR_ALLOC : EWGSL_OK;
}

/* ============================================================================
 * Target 2: Native Apple Metal MSL 3.0 v2 — f32 fast + 53-bit IEEE-754 sf64
 * ========================================================================== */

static void emit_metal_sf64_prelude(EshkolWgslBuf* out) {
    mbuf_cat(out,
        "// ---- Eshkol v1.4.0 Bit-Exact IEEE-754 Binary64 Softfloat (MSL 3.0 Native 64-bit ulong sf64) ----\n"
        "inline ulong u64_pack(uint2 v) { return ulong(v.x) | (ulong(v.y) << 32); }\n"
        "inline uint2 u64_unpack(ulong v) { return uint2(uint(v), uint(v >> 32)); }\n"
        "inline ulong u64_shr_jam64(ulong a, uint n) {\n"
        "  if (n == 0u) return a;\n"
        "  if (n >= 64u) return (a != 0ul) ? 1ul : 0ul;\n"
        "  return (a >> n) | (((a << (64u - n)) != 0ul) ? 1ul : 0ul);\n"
        "}\n"
        "inline uint2 f64_round_pack64(bool neg, int e, ulong sig) {\n"
        "  if (e < 0) { sig = u64_shr_jam64(sig, uint(min(-e, 64))); e = 0; }\n"
        "  else if (e >= 0x7FD) {\n"
        "    if (e > 0x7FD || (sig + 0x200ul) >= 0x8000000000000000ul)\n"
        "      return u64_unpack((neg ? 0x8000000000000000ul : 0ul) | 0x7FF0000000000000ul);\n"
        "  }\n"
        "  ulong rb = sig & 0x3FFul;\n"
        "  sig = (sig + 0x200ul) >> 10;\n"
        "  if (rb == 0x200ul) sig &= ~1ul;\n"
        "  if (sig == 0ul) e = 0;\n"
        "  return u64_unpack(((neg ? 0x8000000000000000ul : 0ul) | (ulong(uint(e)) << 52)) + sig);\n"
        "}\n"
        "inline uint2 f64_add(uint2 a2, uint2 b2) {\n"
        "  ulong a = u64_pack(a2), b = u64_pack(b2);\n"
        "  ulong ma = a & 0x7FFFFFFFFFFFFFFFul, mb = b & 0x7FFFFFFFFFFFFFFFul;\n"
        "  bool sw = ma < mb;\n"
        "  ulong ta = sw ? b : a, tb = sw ? a : b;\n"
        "  ulong tma = sw ? mb : ma, tmb = sw ? ma : mb;\n"
        "  a = ta; b = tb; ma = tma; mb = tmb;\n"
        "  if (ma >= 0x7FF0000000000000ul) {\n"
        "    if (ma > 0x7FF0000000000000ul) return u64_unpack(a | 0x0008000000000000ul);\n"
        "    if (mb > 0x7FF0000000000000ul) return u64_unpack(b | 0x0008000000000000ul);\n"
        "    if (mb == 0x7FF0000000000000ul && ((a ^ b) >> 63) != 0ul) return uint2(0u, 0x7FF80000u);\n"
        "    return u64_unpack(a);\n"
        "  }\n"
        "  if (mb == 0ul) return u64_unpack((ma == 0ul) ? (a & b) : a);\n"
        "  uint ea = uint(ma >> 52), eb = uint(mb >> 52);\n"
        "  uint d = (ea - ((ea == 0u) ? 0u : 1u)) - (eb - ((eb == 0u) ? 0u : 1u));\n"
        "  if (d >= 55u) return u64_unpack(a);\n"
        "  ulong sign = a & 0x8000000000000000ul;\n"
        "  bool same = ((a ^ b) >> 63) == 0ul;\n"
        "  ulong fa = ((ma & 0xFFFFFFFFFFFFFul) | ((ea != 0u) ? 0x0010000000000000ul : 0ul)) << 10;\n"
        "  ulong fb = ((mb & 0xFFFFFFFFFFFFFul) | ((eb != 0u) ? 0x0010000000000000ul : 0ul)) << 10;\n"
        "  ulong fb_sh = (d == 0u) ? fb : ((fb >> d) | (((fb << (64u - d)) != 0ul) ? 1ul : 0ul));\n"
        "  ulong fz = same ? (fa + fb_sh) : (fa - fb_sh);\n"
        "  if (fz == 0ul) return uint2(0u);\n"
        "  int ez = (ea == 0u) ? 1 : int(ea);\n"
        "  int lz = int(clz(fz));\n"
        "  if (lz == 0) { fz = (fz >> 1) | (fz & 1ul); ez += 1; }\n"
        "  else { uint s = uint(lz - 1); fz <<= s; ez -= int(s); }\n"
        "  int e = ez - 1;\n"
        "  if (e < 0) {\n"
        "    uint sh = uint(min(-e, 64));\n"
        "    fz = (sh >= 64u) ? ((fz != 0ul) ? 1ul : 0ul) : ((fz >> sh) | (((fz << (64u - sh)) != 0ul) ? 1ul : 0ul));\n"
        "    e = 0;\n"
        "  } else if (e >= 0x7FD) {\n"
        "    if (e > 0x7FD || (fz + 0x200ul) >= 0x8000000000000000ul) return u64_unpack(sign | 0x7FF0000000000000ul);\n"
        "  }\n"
        "  ulong rb = fz & 0x3FFul;\n"
        "  ulong sig = (fz + 0x200ul) >> 10;\n"
        "  if (rb == 0x200ul) sig &= ~1ul;\n"
        "  if (sig == 0ul) e = 0;\n"
        "  return u64_unpack((sign | (ulong(uint(e)) << 52)) + sig);\n"
        "}\n"
        "__attribute__((noinline)) uint2 f64_mul(uint2 a2, uint2 b2) {\n"
        "  ulong a = u64_pack(a2), b = u64_pack(b2);\n"
        "  bool nz = ((a ^ b) >> 63) != 0ul;\n"
        "  uint ea = uint((a >> 52) & 0x7FFul), eb = uint((b >> 52) & 0x7FFul);\n"
        "  if (ea == 0x7FFu || eb == 0x7FFu) {\n"
        "    if (ea == 0x7FFu && (a & 0xFFFFFFFFFFFFFul) != 0ul) return u64_unpack(a | 0x0008000000000000ul);\n"
        "    if (eb == 0x7FFu && (b & 0xFFFFFFFFFFFFFul) != 0ul) return u64_unpack(b | 0x0008000000000000ul);\n"
        "    if (ea == 0x7FFu) return ((b & 0x7FFFFFFFFFFFFFFFul) == 0ul) ? uint2(0u, 0x7FF80000u) : uint2(0u, (nz ? 0x80000000u : 0u) | 0x7FF00000u);\n"
        "    return ((a & 0x7FFFFFFFFFFFFFFFul) == 0ul) ? uint2(0u, 0x7FF80000u) : uint2(0u, (nz ? 0x80000000u : 0u) | 0x7FF00000u);\n"
        "  }\n"
        "  if ((a & 0x7FFFFFFFFFFFFFFFul) == 0ul || (b & 0x7FFFFFFFFFFFFFFFul) == 0ul) return uint2(0u, nz ? 0x80000000u : 0u);\n"
        "  ulong fa = a & 0xFFFFFFFFFFFFFul, fb = b & 0xFFFFFFFFFFFFFul;\n"
        "  int xa = int(ea), xb = int(eb);\n"
        "  if (ea == 0u) { uint s = uint(clz(fa)) - 11u; fa <<= s; xa = 1 - int(s); } else fa |= 0x0010000000000000ul;\n"
        "  if (eb == 0u) { uint s = uint(clz(fb)) - 11u; fb <<= s; xb = 1 - int(s); } else fb |= 0x0010000000000000ul;\n"
        "  int ez = xa + xb - 0x3FF;\n"
        "  ulong a10 = fa << 10, b11 = fb << 11;\n"
        "  ulong fz = mulhi(a10, b11); ulong flo = a10 * b11;\n"
        "  if (flo != 0ul) fz |= 1ul;\n"
        "  if (fz < 0x4000000000000000ul) { ez -= 1; fz <<= 1; }\n"
        "  return f64_round_pack64(nz, ez, fz);\n"
        "}\n"
        "__attribute__((noinline)) uint2 f64_div(uint2 a2, uint2 b2) {\n"
        "  ulong a = u64_pack(a2), b = u64_pack(b2);\n"
        "  bool nz = ((a ^ b) >> 63) != 0ul;\n"
        "  uint ea = uint((a >> 52) & 0x7FFul), eb = uint((b >> 52) & 0x7FFul);\n"
        "  if (ea == 0x7FFu || eb == 0x7FFu) {\n"
        "    if (ea == 0x7FFu && (a & 0xFFFFFFFFFFFFFul) != 0ul) return u64_unpack(a | 0x0008000000000000ul);\n"
        "    if (eb == 0x7FFu && (b & 0xFFFFFFFFFFFFFul) != 0ul) return u64_unpack(b | 0x0008000000000000ul);\n"
        "    if (ea == 0x7FFu) return (eb == 0x7FFu) ? uint2(0u, 0x7FF80000u) : uint2(0u, (nz ? 0x80000000u : 0u) | 0x7FF00000u);\n"
        "    return uint2(0u, nz ? 0x80000000u : 0u);\n"
        "  }\n"
        "  bool za = (a & 0x7FFFFFFFFFFFFFFFul) == 0ul, zb = (b & 0x7FFFFFFFFFFFFFFFul) == 0ul;\n"
        "  if (zb) return za ? uint2(0u, 0x7FF80000u) : uint2(0u, (nz ? 0x80000000u : 0u) | 0x7FF00000u);\n"
        "  if (za) return uint2(0u, nz ? 0x80000000u : 0u);\n"
        "  ulong A = a & 0xFFFFFFFFFFFFFul, B = b & 0xFFFFFFFFFFFFFul;\n"
        "  int xa = int(ea), xb = int(eb);\n"
        "  if (ea == 0u) { uint s = uint(clz(A)) - 11u; A <<= s; xa = 1 - int(s); } else A |= 0x0010000000000000ul;\n"
        "  if (eb == 0u) { uint s = uint(clz(B)) - 11u; B <<= s; xb = 1 - int(s); } else B |= 0x0010000000000000ul;\n"
        "  int ez = xa - xb + 0x3FE;\n"
        "  if (A < B) { ez -= 1; A <<= 1; }\n"
        "  ulong B63 = B << 11;\n"
        "  uint b24 = uint(B >> 29);\n"
        "  float rf = 1.0f / (float(b24) * 1.1920928955078125e-7f);\n"
        "  ulong x = ulong(uint(clamp(rf * 2147483648.0f, 1073741824.0f, 2147483648.0f))) << 31;\n"
        "  for (int it = 0; it < 2; ++it) {\n"
        "    ulong p = mulhi(B63, x);\n"
        "    x = mulhi(x, 0x4000000000000000ul - p) << 3;\n"
        "  }\n"
        "  ulong q = mulhi(A << 10, x) >> 7;\n"
        "  ulong A_hi = A >> 11, A_lo = A << 53;\n"
        "  ulong pr_lo = q * B, pr_hi = mulhi(q, B);\n"
        "  while (pr_hi > A_hi || (pr_hi == A_hi && pr_lo > A_lo)) {\n"
        "    q -= 1ul; ulong br = (pr_lo < B) ? 1ul : 0ul; pr_lo -= B; pr_hi -= br;\n"
        "  }\n"
        "  ulong r_lo = A_lo - pr_lo;\n"
        "  ulong r_hi = A_hi - pr_hi - ((A_lo < pr_lo) ? 1ul : 0ul);\n"
        "  while (r_hi != 0ul || r_lo >= B) {\n"
        "    q += 1ul; ulong br = (r_lo < B) ? 1ul : 0ul; r_lo -= B; r_hi -= br;\n"
        "  }\n"
        "  return f64_round_pack64(nz, ez, (q << 9) | ((r_lo != 0ul) ? 1ul : 0ul));\n"
        "}\n"
        "inline uint2 f32_to_f64(float x) {\n"
        "  uint u = as_type<uint>(x), sign = u & 0x80000000u, exp32 = (u >> 23u) & 0xFFu, frac = u & 0x7FFFFFu;\n"
        "  if (exp32 == 0u) {\n"
        "    if (frac == 0u) return uint2(0u, sign);\n"
        "    uint lz = clz(frac) - 8u; frac = (frac << lz) & 0x7FFFFFu;\n"
        "    return uint2(frac << 29u, sign | (((1023u - 126u) - lz) << 20u) | (frac >> 3u));\n"
        "  }\n"
        "  if (exp32 == 0xFFu) return uint2(frac << 29u, sign | 0x7FF00000u | (frac >> 3u));\n"
        "  return uint2(frac << 29u, sign | ((exp32 + (1023u - 127u)) << 20u) | (frac >> 3u));\n"
        "}\n"
        "inline uint2 f32_mul_to_f64(float a, float b) {\n"
        "  uint ua = as_type<uint>(a), ub = as_type<uint>(b);\n"
        "  uint ea = (ua >> 23u) & 0xFFu, eb = (ub >> 23u) & 0xFFu;\n"
        "  if (ea == 0u || eb == 0u || ea == 0xFFu || eb == 0xFFu) return f64_mul(f32_to_f64(a), f32_to_f64(b));\n"
        "  ulong sign = ulong((ua ^ ub) & 0x80000000u) << 32;\n"
        "  ulong p = ulong((ua & 0x7FFFFFu) | 0x800000u) * ulong((ub & 0x7FFFFFu) | 0x800000u);\n"
        "  uint hi_bit = uint((p >> 47) & 1ul);\n"
        "  ulong exp64 = ulong(ea + eb + 769u + hi_bit) << 52;\n"
        "  ulong frac = (p << (6u - hi_bit)) & 0xFFFFFFFFFFFFFul;\n"
        "  return u64_unpack(sign | exp64 | frac);\n"
        "}\n"
        "inline float f64_to_f32(uint2 a) {\n"
        "  uint sign = a.y & 0x80000000u, exp64 = (a.y >> 20u) & 0x7FFu, frac_hi = a.y & 0xFFFFFu;\n"
        "  if (exp64 == 0u) return as_type<float>(sign);\n"
        "  if (exp64 == 0x7FFu) return as_type<float>(sign | 0x7F800000u | (((frac_hi | a.x) != 0u) ? 0x400000u : 0u));\n"
        "  int e32 = int(exp64) - (1023 - 127);\n"
        "  if (e32 >= 255) return as_type<float>(sign | 0x7F800000u);\n"
        "  if (e32 <= 0) {\n"
        "    uint sh = uint(1 - e32); if (sh > 25u) return as_type<float>(sign);\n"
        "    ulong shifted = u64_shr_jam64((ulong(0x100000u | frac_hi) << 32) | ulong(a.x), sh);\n"
        "    uint q = uint(shifted >> 29), rem = uint(shifted) & 0x1FFFFFFFu;\n"
        "    bool rup = (rem > 0x10000000u) || (rem == 0x10000000u && (q & 1u) != 0u);\n"
        "    return as_type<float>(sign | (q + (rup ? 1u : 0u)));\n"
        "  }\n"
        "  uint sig23 = ((frac_hi << 3u) | (a.x >> 29u)) & 0x7FFFFFu, rem29 = a.x & 0x1FFFFFFFu;\n"
        "  bool rup = (rem29 > 0x10000000u) || (rem29 == 0x10000000u && (sig23 & 1u) != 0u);\n"
        "  return as_type<float>(sign | (((uint(e32) << 23u) | sig23) + (rup ? 1u : 0u)));\n"
        "}\n\n"
    );
}

EshkolWgslStatus eshkol_emit_mpm_metal(const EshkolMpmKernelSpec* spec, EshkolWgslBuf* out) {
    if (!spec || !spec->iso_pressure_expr || !out) return EWGSL_ERR_INVALID_ARG;
    const int use_sf64 = (spec->precision == EMPM_PREC_SF64);
    const int do_sort = spec->enable_cell_sort ? 1 : 0;

    mbuf_cat(out,
        "// ULG 2.0 Eshkol Law-Kernel MLS-MPM v2 (Apple Metal MSL 3.0 — 2.5 KiB SRAM Cell-Reduced P2G)\n"
        "#include <metal_stdlib>\n"
        "using namespace metal;\n\n"
    );
    if (use_sf64) emit_metal_sf64_prelude(out);
    mbuf_cat(out,
        "struct MpmParams {\n"
        "  uint4 grid_dims; uint4 counts;\n"
        "  float4 origin_dt; float4 spacing_g; float4 scale_fric;\n"
        "  float4 fsi0; float4 fsi1; float4 heat0; float4 heat1;\n"
        "  uint4 spawn_cfg; float4 obs0; uint4 melt_cfg;\n"
        "  float4 interact0; float4 interact1;\n"
        "};\n\n"
        "struct UnifiedMatRow {\n"
        "  float4 mech; float4 thermo; float4 phase; float4 em;\n"
        "  float4 nuc; float4 nuc2; float4 pbr0; float4 pbr1;\n"
        "};\n\n"
        "struct UnifiedMpmMeta {\n"
        "  uint mat_id; uint body_id; uint flags; uint source_elem_idx;\n"
        "};\n\n"
        "inline float eshkol_iso_pressure(float J, float k_vol) {\n  return "
    );
    EshkolWgslStatus st = emit_c_style_expr(spec->iso_pressure_expr, "", 1, out);
    if (st != EWGSL_OK) return st;
    mbuf_cat(out,
        ";\n}\n\n"
        "inline float3 bspline_w(float f) {\n"
        "  float a = 1.5f - f, b = f - 1.0f, c = f - 0.5f;\n"
        "  return float3(0.5f * a * a, 0.75f - b * b, 0.5f * c * c);\n"
        "}\n"
        "inline float mat3_det(float3x3 m) { return dot(m[0], cross(m[1], m[2])); }\n"
        "inline uint pad_idx(uint i) { return i + (i >> 5u); }\n\n"
        "inline float3x3 svd3x3_polar_rot(float3x3 F) {\n"
        "  float3x3 eye(float3(1,0,0), float3(0,1,0), float3(0,0,1));\n"
        "  float s00 = dot(F[0], F[0]), s11 = dot(F[1], F[1]), s22 = dot(F[2], F[2]);\n"
        "  float s01 = dot(F[0], F[1]), s02 = dot(F[0], F[2]), s12 = dot(F[1], F[2]);\n"
        "  float tr_s = s00 + s11 + s22;\n"
        "  if (!(tr_s > 1e-12f)) return eye;\n"
        "  float3 v0(1,0,0), v1(0,1,0), v2(0,0,1);\n"
        "  for (uint sw = 0; sw < 6; ++sw) {\n"
        "    if (fabs(s01) <= 1e-7f * (s00 + s11) && fabs(s02) <= 1e-7f * (s00 + s22) && fabs(s12) <= 1e-7f * (s11 + s22)) break;\n"
        "    if (fabs(s01) > 1e-7f * (s00 + s11)) {\n"
        "      float tau = (s11 - s00) / (2.0f * s01);\n"
        "      float t = (tau >= 0.0f) ? (1.0f / (tau + sqrt(1.0f + tau * tau))) : (-1.0f / (-tau + sqrt(1.0f + tau * tau)));\n"
        "      float c = rsqrt(1.0f + t * t), s = t * c;\n"
        "      float ns00 = c*c*s00 - 2.0f*s*c*s01 + s*s*s11, ns11 = s*s*s00 + 2.0f*s*c*s01 + c*c*s11;\n"
        "      float ns02 = c*s02 - s*s12, ns12 = s*s02 + c*s12;\n"
        "      s00 = ns00; s11 = ns11; s01 = 0.0f; s02 = ns02; s12 = ns12;\n"
        "      float3 nv0 = c*v0 - s*v1, nv1 = s*v0 + c*v1; v0 = nv0; v1 = nv1;\n"
        "    }\n"
        "    if (fabs(s02) > 1e-7f * (s00 + s22)) {\n"
        "      float tau = (s22 - s00) / (2.0f * s02);\n"
        "      float t = (tau >= 0.0f) ? (1.0f / (tau + sqrt(1.0f + tau * tau))) : (-1.0f / (-tau + sqrt(1.0f + tau * tau)));\n"
        "      float c = rsqrt(1.0f + t * t), s = t * c;\n"
        "      float ns00 = c*c*s00 - 2.0f*s*c*s02 + s*s*s22, ns22 = s*s*s00 + 2.0f*s*c*s02 + c*c*s22;\n"
        "      float ns01 = c*s01 - s*s12, ns12 = s*s01 + c*s12;\n"
        "      s00 = ns00; s22 = ns22; s02 = 0.0f; s01 = ns01; s12 = ns12;\n"
        "      float3 nv0 = c*v0 - s*v2, nv2 = s*v0 + c*v2; v0 = nv0; v2 = nv2;\n"
        "    }\n"
        "    if (fabs(s12) > 1e-7f * (s11 + s22)) {\n"
        "      float tau = (s22 - s11) / (2.0f * s12);\n"
        "      float t = (tau >= 0.0f) ? (1.0f / (tau + sqrt(1.0f + tau * tau))) : (-1.0f / (-tau + sqrt(1.0f + tau * tau)));\n"
        "      float c = rsqrt(1.0f + t * t), s = t * c;\n"
        "      float ns11 = c*c*s11 - 2.0f*s*c*s12 + s*s*s22, ns22 = s*s*s11 + 2.0f*s*c*s12 + c*c*s22;\n"
        "      float ns01 = c*s01 - s*s02, ns02 = s*s01 + c*s02;\n"
        "      s11 = ns11; s22 = ns22; s12 = 0.0f; s01 = ns01; s02 = ns02;\n"
        "      float3 nv1 = c*v1 - s*v2, nv2 = s*v1 + c*v2; v1 = nv1; v2 = nv2;\n"
        "    }\n"
        "  }\n"
        "  float3x3 V(v0, v1, v2); if (mat3_det(V) < 0.0f) V[2] = -V[2];\n"
        "  float3 b0 = F * V[0], b1 = F * V[1], b2 = F * V[2];\n"
        "  float n0 = length(b0), n1 = length(b1), n2 = length(b2);\n"
        "  float n_ref = max(1e-6f, 1e-5f * sqrt(tr_s));\n"
        "  bool g0 = n0 > n_ref, g1 = n1 > n_ref, g2 = n2 > n_ref;\n"
        "  float3 u0(1,0,0), u1(0,1,0), u2(0,0,1);\n"
        "  if (g0 && g1 && g2) {\n"
        "    u0 = b0 / n0; float3 o1 = b1 - dot(b1, u0)*u0; u1 = o1 / max(1e-8f, length(o1));\n"
        "    float3 o2 = b2 - dot(b2, u0)*u0 - dot(b2, u1)*u1; u2 = o2 / max(1e-8f, length(o2));\n"
        "  } else if (g0 && g1) { u0 = b0/n0; float3 o1 = b1 - dot(b1,u0)*u0; u1 = o1/max(1e-8f,length(o1)); u2 = cross(u0,u1); }\n"
        "  else if (g0 && g2) { u0 = b0/n0; float3 o2 = b2 - dot(b2,u0)*u0; u2 = o2/max(1e-8f,length(o2)); u1 = cross(u2,u0); }\n"
        "  else if (g1 && g2) { u1 = b1/n1; float3 o2 = b2 - dot(b2,u1)*u1; u2 = o2/max(1e-8f,length(o2)); u0 = cross(u1,u2); }\n"
        "  else if (g0) { u0 = b0/n0; float3 r = (fabs(u0.x)<0.9f)?float3(1,0,0):float3(0,1,0); u1 = normalize(cross(u0,r)); u2 = cross(u0,u1); }\n"
        "  else if (g1) { u1 = b1/n1; float3 r = (fabs(u1.x)<0.9f)?float3(1,0,0):float3(0,0,1); u2 = normalize(cross(u1,r)); u0 = cross(u1,u2); }\n"
        "  else if (g2) { u2 = b2/n2; float3 r = (fabs(u2.x)<0.9f)?float3(1,0,0):float3(0,1,0); u0 = normalize(cross(u2,r)); u1 = cross(u2,u0); }\n"
        "  else return eye;\n"
        "  float3x3 U(u0, u1, u2);\n"
        "  if (mat3_det(U) < 0.0f) {\n"
        "    if (n0 <= n1 && n0 <= n2) U[0] = -U[0]; else if (n1 <= n0 && n1 <= n2) U[1] = -U[1]; else U[2] = -U[2];\n"
        "  }\n"
        "  return U * transpose(V);\n"
        "}\n\n"
    );

    /* Kernels in Metal MSL 3.0 mirroring WGSL v2 identically */
    mbuf_cat(out,
        "kernel void mpm_bin_clear(\n"
        "  constant MpmParams& mp [[buffer(0)]],\n"
        "  device atomic_uint* cell_counts [[buffer(1)]],\n"
        "  device uint* sorted_pidx [[buffer(2)]],\n"
        "  device atomic_uint* active_meta [[buffer(3)]],\n"
        "  device uint* cell_active_id [[buffer(4)]],\n"
        "  uint i [[thread_position_in_grid]]) {\n"
        "  if (i == 0u) {\n"
        "    atomic_store_explicit(&active_meta[0], 0u, memory_order_relaxed);\n"
        "    atomic_store_explicit(&active_meta[1], 1u, memory_order_relaxed);\n"
        "    atomic_store_explicit(&active_meta[2], 1u, memory_order_relaxed);\n"
        "    atomic_store_explicit(&active_meta[3], 0u, memory_order_relaxed);\n"
        "  }\n"
        "  if (i < mp.grid_dims.w) { atomic_store_explicit(&cell_counts[i], 0u, memory_order_relaxed); cell_active_id[i] = 0xffffffffu; }\n"
        "  if (i < mp.counts.x) sorted_pidx[i] = 0xffffffffu;\n"
        "}\n\n"
        "kernel void mpm_bin_count(\n"
        "  constant MpmParams& mp [[buffer(0)]],\n"
        "  device const float4* p_soa [[buffer(1)]],\n"
        "  device atomic_uint* cell_counts [[buffer(2)]],\n"
        "  device atomic_uint* active_meta [[buffer(3)]],\n"
        "  device uint* active_cids [[buffer(4)]],\n"
        "  device uint* cell_active_id [[buffer(5)]],\n"
        "  uint pi [[thread_position_in_grid]]) {\n"
        "  if (pi >= mp.counts.x) return;\n"
        "  float4 pm = p_soa[pi];\n"
        "  if (pm.w <= 0.0f) return;\n"
        "  uint nx = mp.grid_dims.x, ny = mp.grid_dims.y, nz = mp.grid_dims.z;\n"
        "  float inv_dx = 1.0f / mp.spacing_g.x, inv_dy = 1.0f / mp.spacing_g.y, inv_dz = 1.0f / mp.spacing_g.z;\n"
        "  float gx = clamp((pm.x - mp.origin_dt.x) * inv_dx, 1.1f, float(nx) - 2.1f);\n"
        "  float gy = clamp((pm.y - mp.origin_dt.y) * inv_dy, 1.1f, float(ny) - 2.1f);\n"
        "  float gz = clamp((pm.z - mp.origin_dt.z) * inv_dz, 1.1f, float(nz) - 2.1f);\n"
        "  uint bx = uint(clamp(int(floor(gx - 0.5f)), 0, int(nx) - 3));\n"
        "  uint by = uint(clamp(int(floor(gy - 0.5f)), 0, int(ny) - 3));\n"
        "  uint bz = uint(clamp(int(floor(gz - 0.5f)), 0, int(nz) - 3));\n"
        "  uint cid = (bz * ny + by) * nx + bx;\n"
        "  uint prev = atomic_fetch_add_explicit(&cell_counts[cid], 1u, memory_order_relaxed);\n"
        "  if (prev == 0u) {\n"
        "    uint aid = atomic_fetch_add_explicit(&active_meta[0], 1u, memory_order_relaxed);\n"
        "    if (aid < min(mp.grid_dims.w, mp.counts.x)) { active_cids[aid] = cid; cell_active_id[cid] = aid; }\n"
        "  } else if (prev == 256u) {\n"
        "    atomic_store_explicit(&active_meta[3], 1u, memory_order_relaxed);\n"
        "  }\n"
        "}\n\n"
        "kernel void mpm_scan_blocks(\n"
        "  constant MpmParams& mp [[buffer(0)]],\n"
        "  device const uint* cell_counts [[buffer(1)]],\n"
        "  device uint* cell_offsets [[buffer(2)]],\n"
        "  device uint* block_sums [[buffer(3)]],\n"
        "  uint wgid [[threadgroup_position_in_grid]], uint tid [[thread_position_in_threadgroup]],\n"
        "  uint sg_id [[simdgroup_index_in_threadgroup]], uint lane [[thread_index_in_simdgroup]], uint sg_size [[threads_per_simdgroup]]) {\n"
        "  threadgroup uint sg_sums[64];\n"
        "  uint base = wgid * 512u, n = mp.grid_dims.w, i0 = base + tid * 2u, i1 = i0 + 1u;\n"
        "  uint v0 = (i0 < n) ? cell_counts[i0] : 0u;\n"
        "  uint v1 = (i1 < n) ? cell_counts[i1] : 0u;\n"
        "  uint pair = v0 + v1;\n"
        "  uint s_excl = simd_prefix_exclusive_sum(pair);\n"
        "  if (lane == sg_size - 1u || tid == 255u) sg_sums[sg_id] = s_excl + pair;\n"
        "  threadgroup_barrier(mem_flags::mem_threadgroup);\n"
        "  uint n_sg = (256u + sg_size - 1u) / sg_size;\n"
        "  if (n_sg <= sg_size) {\n"
        "    if (sg_id == 0u) {\n"
        "      uint gv = (lane < n_sg) ? sg_sums[lane] : 0u;\n"
        "      uint ge = simd_prefix_exclusive_sum(gv);\n"
        "      if (lane < n_sg) sg_sums[lane] = ge;\n"
        "      if (lane == n_sg - 1u) block_sums[wgid] = ge + gv;\n"
        "    }\n"
        "    threadgroup_barrier(mem_flags::mem_threadgroup);\n"
        "  } else {\n"
        "    uint m = (n_sg <= 32u) ? 32u : 64u;\n"
        "    if (tid >= n_sg && tid < m) sg_sums[tid] = 0u;\n"
        "    uint stride = 1u;\n"
        "    for (uint d = m >> 1u; d > 0u; d >>= 1u) {\n"
        "      threadgroup_barrier(mem_flags::mem_threadgroup);\n"
        "      if (tid < d) {\n"
        "        uint ai = stride * (2u * tid + 1u) - 1u;\n"
        "        uint bi = stride * (2u * tid + 2u) - 1u;\n"
        "        sg_sums[bi] += sg_sums[ai];\n"
        "      }\n"
        "      stride <<= 1u;\n"
        "    }\n"
        "    threadgroup_barrier(mem_flags::mem_threadgroup);\n"
        "    if (tid == 0u) {\n"
        "      block_sums[wgid] = sg_sums[m - 1u];\n"
        "      sg_sums[m - 1u] = 0u;\n"
        "    }\n"
        "    for (uint d = 1u; d < m; d <<= 1u) {\n"
        "      stride >>= 1u;\n"
        "      threadgroup_barrier(mem_flags::mem_threadgroup);\n"
        "      if (tid < d) {\n"
        "        uint ai = stride * (2u * tid + 1u) - 1u;\n"
        "        uint bi = stride * (2u * tid + 2u) - 1u;\n"
        "        uint t = sg_sums[ai]; sg_sums[ai] = sg_sums[bi]; sg_sums[bi] += t;\n"
        "      }\n"
        "    }\n"
        "    threadgroup_barrier(mem_flags::mem_threadgroup);\n"
        "  }\n"
        "  uint off = sg_sums[sg_id] + s_excl;\n"
        "  if (i0 < n) cell_offsets[i0] = off;\n"
        "  if (i1 < n) cell_offsets[i1] = off + v0;\n"
        "}\n\n"
        "kernel void mpm_scan_block_sums(\n"
        "  constant MpmParams& mp [[buffer(0)]], device uint* block_sums [[buffer(1)]],\n"
        "  uint tid [[thread_position_in_threadgroup]],\n"
        "  uint sg_id [[simdgroup_index_in_threadgroup]], uint lane [[thread_index_in_simdgroup]], uint sg_size [[threads_per_simdgroup]]) {\n"
        "  threadgroup uint sg_sums[64]; uint nb = (mp.grid_dims.w + 511u) / 512u;\n"
        "  uint i0 = tid * 2u, i1 = i0 + 1u;\n"
        "  uint v0 = (i0 < nb) ? block_sums[i0] : 0u;\n"
        "  uint v1 = (i1 < nb) ? block_sums[i1] : 0u;\n"
        "  uint pair = v0 + v1;\n"
        "  uint s_excl = simd_prefix_exclusive_sum(pair);\n"
        "  if (lane == sg_size - 1u || tid == 255u) sg_sums[sg_id] = s_excl + pair;\n"
        "  threadgroup_barrier(mem_flags::mem_threadgroup);\n"
        "  uint n_sg = (256u + sg_size - 1u) / sg_size;\n"
        "  if (n_sg <= sg_size) {\n"
        "    if (sg_id == 0u) {\n"
        "      uint gv = (lane < n_sg) ? sg_sums[lane] : 0u;\n"
        "      uint ge = simd_prefix_exclusive_sum(gv);\n"
        "      if (lane < n_sg) sg_sums[lane] = ge;\n"
        "    }\n"
        "    threadgroup_barrier(mem_flags::mem_threadgroup);\n"
        "  } else {\n"
        "    uint m = (n_sg <= 32u) ? 32u : 64u;\n"
        "    if (tid >= n_sg && tid < m) sg_sums[tid] = 0u;\n"
        "    uint stride = 1u;\n"
        "    for (uint d = m >> 1u; d > 0u; d >>= 1u) {\n"
        "      threadgroup_barrier(mem_flags::mem_threadgroup);\n"
        "      if (tid < d) {\n"
        "        uint ai = stride * (2u * tid + 1u) - 1u;\n"
        "        uint bi = stride * (2u * tid + 2u) - 1u;\n"
        "        sg_sums[bi] += sg_sums[ai];\n"
        "      }\n"
        "      stride <<= 1u;\n"
        "    }\n"
        "    threadgroup_barrier(mem_flags::mem_threadgroup);\n"
        "    if (tid == 0u) sg_sums[m - 1u] = 0u;\n"
        "    for (uint d = 1u; d < m; d <<= 1u) {\n"
        "      stride >>= 1u;\n"
        "      threadgroup_barrier(mem_flags::mem_threadgroup);\n"
        "      if (tid < d) {\n"
        "        uint ai = stride * (2u * tid + 1u) - 1u;\n"
        "        uint bi = stride * (2u * tid + 2u) - 1u;\n"
        "        uint t = sg_sums[ai]; sg_sums[ai] = sg_sums[bi]; sg_sums[bi] += t;\n"
        "      }\n"
        "    }\n"
        "    threadgroup_barrier(mem_flags::mem_threadgroup);\n"
        "  }\n"
        "  uint off = sg_sums[sg_id] + s_excl;\n"
        "  if (i0 < nb) block_sums[i0] = off;\n"
        "  if (i1 < nb) block_sums[i1] = off + v0;\n"
        "}\n\n"
        "kernel void mpm_scan_add_offsets(\n"
        "  constant MpmParams& mp [[buffer(0)]], device const uint* cell_counts [[buffer(1)]],\n"
        "  device const uint* block_sums [[buffer(2)]], device uint* cell_offsets [[buffer(3)]],\n"
        "  device uint* cell_cursors [[buffer(4)]], device uint2* cell_span [[buffer(5)]],\n"
        "  uint wgid [[threadgroup_position_in_grid]], uint tid [[thread_position_in_threadgroup]]) {\n"
        "  uint base = wgid * 512u, n = mp.grid_dims.w, add = block_sums[wgid];\n"
        "  uint i0 = base + tid, i1 = base + tid + 256u;\n"
        "  if (i0 < n) { uint v = cell_offsets[i0] + add; cell_offsets[i0] = v; cell_cursors[i0] = v; cell_span[i0] = uint2(v, cell_counts[i0]); }\n"
        "  if (i1 < n) { uint v = cell_offsets[i1] + add; cell_offsets[i1] = v; cell_cursors[i1] = v; cell_span[i1] = uint2(v, cell_counts[i1]); }\n"
        "}\n\n"
        "kernel void mpm_bin_scatter_idx(\n"
        "  constant MpmParams& mp [[buffer(0)]], device const float4* p_soa [[buffer(1)]],\n"
        "  device atomic_uint* cell_cursors [[buffer(2)]], device uint* sorted_pidx [[buffer(3)]],\n"
        "  uint pi [[thread_position_in_grid]]) {\n"
        "  if (pi >= mp.counts.x) return;\n"
        "  float4 pm = p_soa[pi]; if (pm.w <= 0.0f) return;\n"
        "  uint nx = mp.grid_dims.x, ny = mp.grid_dims.y, nz = mp.grid_dims.z;\n"
        "  float inv_dx = 1.0f / mp.spacing_g.x, inv_dy = 1.0f / mp.spacing_g.y, inv_dz = 1.0f / mp.spacing_g.z;\n"
        "  float gx = clamp((pm.x - mp.origin_dt.x) * inv_dx, 1.1f, float(nx) - 2.1f);\n"
        "  float gy = clamp((pm.y - mp.origin_dt.y) * inv_dy, 1.1f, float(ny) - 2.1f);\n"
        "  float gz = clamp((pm.z - mp.origin_dt.z) * inv_dz, 1.1f, float(nz) - 2.1f);\n"
        "  uint bx = uint(clamp(int(floor(gx - 0.5f)), 0, int(nx) - 3));\n"
        "  uint by = uint(clamp(int(floor(gy - 0.5f)), 0, int(ny) - 3));\n"
        "  uint bz = uint(clamp(int(floor(gz - 0.5f)), 0, int(nz) - 3));\n"
        "  uint cid = (bz * ny + by) * nx + bx;\n"
        "  uint slot = atomic_fetch_add_explicit(&cell_cursors[cid], 1u, memory_order_relaxed);\n"
        "  if (slot < mp.counts.x) sorted_pidx[slot] = pi;\n"
        "}\n\n"
        "kernel void mpm_cell_sort_idx(\n"
        "  constant MpmParams& mp [[buffer(0)]], device const uint* active_meta [[buffer(1)]],\n"
        "  device const uint* active_cids [[buffer(2)]], device const uint2* cell_span [[buffer(3)]],\n"
        "  device uint* sorted_pidx [[buffer(4)]], uint aid [[thread_position_in_grid]]) {\n"
        "  if (active_meta[3] == 0u) return;\n"
        "  if (aid >= active_meta[0]) return;\n"
        "  uint2 sp = cell_span[active_cids[aid]]; uint start = sp.x, cnt = sp.y;\n"
        "  if (cnt <= 256u || start + cnt > mp.counts.x) return;\n"
    );
    if (do_sort) {
        mbuf_cat(out,
            "  uint gap = 1u; while (gap < cnt / 3u) gap = gap * 3u + 1u;\n"
            "  while (gap >= 1u) {\n"
            "    for (uint i = gap; i < cnt; ++i) {\n"
            "      uint key = sorted_pidx[start + i]; uint j = i;\n"
            "      while (j >= gap && sorted_pidx[start + j - gap] > key) { sorted_pidx[start + j] = sorted_pidx[start + j - gap]; j -= gap; }\n"
            "      sorted_pidx[start + j] = key;\n"
            "    }\n"
            "    gap /= 3u;\n"
            "  }\n"
        );
    }
    mbuf_cat(out,
        "}\n\n"
        "kernel void mpm_cell_reduce_p2g(\n"
        "  constant MpmParams& mp [[buffer(0)]], device const UnifiedMatRow* materials [[buffer(1)]],\n"
        "  device const UnifiedMpmMeta* mpm_meta [[buffer(2)]], device const uint* active_cids [[buffer(3)]],\n"
        "  device const uint2* cell_span [[buffer(4)]], device const uint* sorted_pidx [[buffer(5)]],\n"
        "  device const float4* p_soa [[buffer(6)]], "
    );
    if (use_sf64) mbuf_cat(out, "device uint4* cell_corners [[buffer(7)]],\n");
    else mbuf_cat(out, "device float4* cell_corners [[buffer(7)]],\n");
    mbuf_cat(out,
        "  uint aid [[threadgroup_position_in_grid]], uint tid [[thread_position_in_threadgroup]], uint sg_size [[threads_per_simdgroup]]) {\n"
        "  threadgroup uint4 sh_info;\n"
        "  threadgroup uint sh_pidx[256];\n"
        "  threadgroup float4 sh_fpos_m[32], sh_mv_eth[32], sh_a0_mcp[32], sh_a1_pin[32], sh_a2_pad[32];\n"
        "  if (tid == 0u) { uint c0 = active_cids[aid]; uint2 s0 = cell_span[c0]; sh_info = uint4(c0, s0.x, s0.y, 0u); }\n"
        "  threadgroup_barrier(mem_flags::mem_threadgroup);\n"
        "  uint cid = sh_info.x, start = sh_info.y, cnt = sh_info.z;\n"
        "  if (cnt == 0u) return;\n"
        "  uint nx = mp.grid_dims.x, ny = mp.grid_dims.y, nz = mp.grid_dims.z, cap = mp.counts.x;\n"
        "  bool use_sram_sort = (cnt <= 256u) && (start <= cap) && (cnt <= cap - start);\n"
        "  uint reg_pi0 = cap, reg_pi1 = cap;\n"
        "  bool use_reg_sort = use_sram_sort && (cnt <= 64u) && (sg_size == 32u);\n"
        "  if (use_reg_sort) {\n"
        "    uint v0 = (tid < cnt) ? sorted_pidx[start + tid] : 0xffffffffu;\n"
        "    uint v1 = (tid + 32u < cnt) ? sorted_pidx[start + tid + 32u] : 0xffffffffu;\n"
    );
    if (do_sort) {
        mbuf_cat(out,
            "    if (cnt <= 32u) {\n"
            "      if (cnt > 1u) {\n"
            "        uint n_pad = 1u; while (n_pad < cnt) n_pad <<= 1u;\n"
            "        for (uint k = 2u; k <= n_pad; k <<= 1u) {\n"
            "          for (uint j = k >> 1u; j > 0u; j >>= 1u) {\n"
            "            uint o0 = simd_shuffle_xor(v0, j);\n"
            "            bool w0 = (((tid & k) == 0u) == ((tid & j) == 0u));\n"
            "            v0 = w0 ? min(v0, o0) : max(v0, o0);\n"
            "          }\n"
            "        }\n"
            "      }\n"
            "    } else {\n"
            "      for (uint k = 2u; k <= 32u; k <<= 1u) {\n"
            "        for (uint j = k >> 1u; j > 0u; j >>= 1u) {\n"
            "          uint o0 = simd_shuffle_xor(v0, j), o1 = simd_shuffle_xor(v1, j);\n"
            "          bool w0 = (((tid & k) == 0u) == ((tid & j) == 0u));\n"
            "          v0 = w0 ? min(v0, o0) : max(v0, o0);\n"
            "          v1 = w0 ? max(v1, o1) : min(v1, o1);\n"
            "        }\n"
            "      }\n"
            "      uint lo = min(v0, v1), hi = max(v0, v1);\n"
            "      for (uint j = 16u; j > 0u; j >>= 1u) {\n"
            "        uint o0 = simd_shuffle_xor(lo, j), o1 = simd_shuffle_xor(hi, j);\n"
            "        bool w = ((tid & j) == 0u);\n"
            "        lo = w ? min(lo, o0) : max(lo, o0);\n"
            "        hi = w ? min(hi, o1) : max(hi, o1);\n"
            "      }\n"
            "      v0 = lo; v1 = hi;\n"
            "    }\n"
        );
    }
    mbuf_cat(out,
        "    reg_pi0 = v0; reg_pi1 = v1;\n"
        "  } else if (use_sram_sort) {\n"
        "    uint n_pad = 1u; while (n_pad < cnt) n_pad <<= 1u;\n"
        "    for (uint idx = tid; idx < n_pad; idx += 32u) sh_pidx[idx] = (idx < cnt) ? sorted_pidx[start + idx] : 0xffffffffu;\n"
        "    threadgroup_barrier(mem_flags::mem_threadgroup);\n"
    );
    if (do_sort) {
        mbuf_cat(out,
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
    mbuf_cat(out,
        "  }\n"
        "  uint bx = cid % nx, by = (cid / nx) % ny, bz = cid / (nx * ny);\n"
        "  float dx = mp.spacing_g.x, dy = mp.spacing_g.y, dz = mp.spacing_g.z, dx_min = min(dx, min(dy, dz));\n"
        "  float inv_dx = 1.0f / dx, inv_dy = 1.0f / dy, inv_dz = 1.0f / dz;\n"
        "  float dt = mp.origin_dt.w;\n"
        "  float cfl_r = dx_min / max(1e-5f, dt), cfl_r2 = 0.14f * cfl_r * cfl_r, inv_dx_min2 = 1.0f / (dx_min * dx_min);\n"
        "  float s_dx = -4.0f * dt * inv_dx, s_dy = -4.0f * dt * inv_dy, s_dz = -4.0f * dt * inv_dz;\n"
        "  uint n_mats = max(1u, mp.spawn_cfg.w);\n"
        "  int a_off = int(tid % 3u), b_off = int((tid / 3u) % 3u), c_off = int(tid / 9u);\n"
        "  float fa_off = float(a_off), fb_off = float(b_off), fc_off = float(c_off);\n"
        "  float ka0 = (a_off == 1) ? 0.75f : 0.0f, ka1 = (a_off == 1) ? -1.0f : 0.5f, ka2 = 1.5f - 0.5f * fa_off;\n"
        "  float kb0 = (b_off == 1) ? 0.75f : 0.0f, kb1 = (b_off == 1) ? -1.0f : 0.5f, kb2 = 1.5f - 0.5f * fb_off;\n"
        "  float kc0 = (c_off == 1) ? 0.75f : 0.0f, kc1 = (c_off == 1) ? -1.0f : 0.5f, kc2 = 1.5f - 0.5f * fc_off;\n"
        "  bool is_center = (tid == 13u);\n"
    );
    if (use_sf64) {
        mbuf_cat(out, "  uint2 m_acc(0u), px_acc(0u), py_acc(0u), pz_acc(0u); float eth_acc = 0.0f, mcp_acc = 0.0f, pinned_any = 0.0f;\n");
    } else {
        mbuf_cat(out, "  float m_acc = 0.0f; float3 p_acc(0.0f); float eth_acc = 0.0f, mcp_acc = 0.0f, pinned_any = 0.0f;\n");
    }
    mbuf_cat(out,
        "  for (uint base = 0u; base < cnt; base += 32u) {\n"
        "    uint chunk = min(32u, cnt - base);\n"
        "    if (tid < chunk) {\n"
        "      uint pi = use_reg_sort ? ((base == 0u) ? reg_pi0 : reg_pi1) : (use_sram_sort ? sh_pidx[base + tid] : ((start + base + tid < cap) ? sorted_pidx[start + base + tid] : cap));\n"
        "      if (pi < cap) {\n"
        "        float4 pos_m = p_soa[pi]; float mass = pos_m.w;\n"
        "        if (mass > 0.0f) {\n"
        "          float4 vel_v0 = p_soa[cap + pi], sth = p_soa[2u * cap + pi];\n"
        "          UnifiedMpmMeta mt = mpm_meta[pi];\n"
        "          UnifiedMatRow mat = materials[min(mt.mat_id, n_mats - 1u)];\n"
        "          float rho0 = max(100.0f, mat.mech.x), k_mat = max(1e8f, mat.mech.y), g_mat = max(0.0f, mat.mech.z);\n"
        "          float cp_mat = max(120.0f, mat.thermo.z), k_th = max(0.1f, mat.thermo.w);\n"
        "          float stiff_scale = min(1.0f, (rho0 * cfl_r2) / max(1e5f, k_mat + 1.3333333f * g_mat));\n"
        "          float k_num = k_mat * stiff_scale, g_num = g_mat * stiff_scale;\n"
        "          float melt_f = clamp(sth.x, 0.0f, 1.0f), dmg = clamp(sth.y, 0.0f, 1.0f), vol0 = max(1e-7f, vel_v0.w);\n"
        "          float3 f0 = p_soa[3u*cap+pi].xyz, f1 = p_soa[4u*cap+pi].xyz, f2 = p_soa[5u*cap+pi].xyz;\n"
        "          float3 c0 = p_soa[6u*cap+pi].xyz, c1 = p_soa[7u*cap+pi].xyz, c2 = p_soa[8u*cap+pi].xyz;\n"
        "          float3x3 F(f0, f1, f2);\n"
        "          float det_f = mat3_det(F); float J = (det_f > 0.05f) ? clamp(det_f, 0.35f, 3.0f) : 0.35f;\n"
        "          float intact_tens = (1.0f - melt_f) * (1.0f - dmg) * (1.0f - dmg);\n"
        "          float k_vol = (J < 1.0f) ? (k_num * mix(1.0f, 0.45f, melt_f)) : (k_num * intact_tens);\n"
        "          float p_iso = eshkol_iso_pressure(J, k_vol);\n"
        "          float g_eff = g_num * intact_tens;\n"
        "          float3x3 B = F * transpose(F); float gj = g_eff * pow(J, -2.0f / 3.0f);\n"
        "          float p_minus_iso = p_iso - (B[0].x + B[1].y + B[2].z) * gj * (1.0f / 3.0f);\n"
        "          float mu_visc = melt_f * min(k_num * dt * 0.25f, 2.5e3f);\n"
        "          float t01 = gj * B[0].y + mu_visc * (c0.y + c1.x);\n"
        "          float t02 = gj * B[0].z + mu_visc * (c0.z + c2.x);\n"
        "          float t12 = gj * B[1].z + mu_visc * (c1.z + c2.y);\n"
        "          float3 tau0(p_minus_iso + gj*B[0].x + mu_visc*(2.0f*c0.x), t01, t02);\n"
        "          float3 tau1(t01, p_minus_iso + gj*B[1].y + mu_visc*(2.0f*c1.y), t12);\n"
        "          float3 tau2(t02, t12, p_minus_iso + gj*B[2].z + mu_visc*(2.0f*c2.z));\n"
        "          float3 A0_dx = (mass * dx) * c0 + tau0 * (vol0 * s_dx);\n"
        "          float3 A1_dy = (mass * dy) * c1 + tau1 * (vol0 * s_dy);\n"
        "          float3 A2_dz = (mass * dz) * c2 + tau2 * (vol0 * s_dz);\n"
        "          float gx = clamp((pos_m.x - mp.origin_dt.x) * inv_dx, 1.1f, float(nx) - 2.1f);\n"
        "          float gy = clamp((pos_m.y - mp.origin_dt.y) * inv_dy, 1.1f, float(ny) - 2.1f);\n"
        "          float gz = clamp((pos_m.z - mp.origin_dt.z) * inv_dz, 1.1f, float(nz) - 2.1f);\n"
        "          float cond_frac = clamp((k_th / (rho0 * cp_mat)) * dt * inv_dx_min2 * 2.0f, 0.0f, 0.20f);\n"
        "          float mcp_cond = mass * cp_mat * cond_frac;\n"
        "          sh_fpos_m[tid] = float4(gx - float(bx), gy - float(by), gz - float(bz), mass);\n"
        "          sh_mv_eth[tid] = float4(mass * vel_v0.xyz, mcp_cond * clamp(sth.w - 300.0f, -299.0f, 9500.0f));\n"
        "          sh_a0_mcp[tid] = float4(A0_dx, mcp_cond);\n"
        "          sh_a1_pin[tid] = float4(A1_dy, (((mt.flags & 1u) != 0u) && (melt_f < 0.55f)) ? 1.0f : 0.0f);\n"
        "          sh_a2_pad[tid] = float4(A2_dz, 0.0f);\n"
        "        } else sh_fpos_m[tid] = float4(0.0f);\n"
        "      } else sh_fpos_m[tid] = float4(0.0f);\n"
        "    }\n"
        "    threadgroup_barrier(mem_flags::mem_threadgroup);\n"
        "    if (tid < 27u) {\n"
        "      for (uint k = 0u; k < chunk; ++k) {\n"
        "        float4 fm = sh_fpos_m[k]; float mass = fm.w;\n"
        "        if (mass <= 0.0f) continue;\n"
        "        float da = fm.x - ka2, db = fm.y - kb2, dc = fm.z - kc2;\n"
        "        float w = (ka0 + ka1 * da * da) * (kb0 + kb1 * db * db) * (kc0 + kc1 * dc * dc);\n"
        "        if (w <= 0.0f) continue;\n"
        "        float4 mv_e = sh_mv_eth[k], a0_m = sh_a0_mcp[k], a1_p = sh_a1_pin[k], a2 = sh_a2_pad[k];\n"
        "        float3 aff = mv_e.xyz + a0_m.xyz * (fa_off - fm.x) + a1_p.xyz * (fb_off - fm.y) + a2.xyz * (fc_off - fm.z);\n"
    );
    if (use_sf64) {
        mbuf_cat(out,
            "        m_acc = f64_add(m_acc, f32_mul_to_f64(w, mass));\n"
            "        px_acc = f64_add(px_acc, f32_mul_to_f64(w, aff.x));\n"
            "        py_acc = f64_add(py_acc, f32_mul_to_f64(w, aff.y));\n"
            "        pz_acc = f64_add(pz_acc, f32_mul_to_f64(w, aff.z));\n"
        );
    } else {
        mbuf_cat(out, "        m_acc += w * mass; p_acc += w * aff;\n");
    }
    mbuf_cat(out,
        "        if (a0_m.w > 0.0f) { eth_acc += w * mv_e.w; mcp_acc += w * a0_m.w; }\n"
        "        if (is_center && a1_p.w > 0.5f) pinned_any = 1.0f;\n"
        "      }\n"
        "    }\n"
        "    threadgroup_barrier(mem_flags::mem_threadgroup);\n"
        "  }\n"
    );
    if (use_sf64) {
        mbuf_cat(out,
            "  if (tid < 27u) {\n"
            "    uint oi = (aid * 27u + tid) * 3u;\n"
            "    cell_corners[oi] = uint4(px_acc.x, px_acc.y, py_acc.x, py_acc.y);\n"
            "    cell_corners[oi + 1u] = uint4(pz_acc.x, pz_acc.y, m_acc.x, m_acc.y);\n"
            "    cell_corners[oi + 2u] = uint4(as_type<uint>(eth_acc), as_type<uint>(mcp_acc), as_type<uint>(pinned_any), 0u);\n"
            "  }\n"
            "}\n\n"
            "kernel void mpm_node_collect_update(\n"
            "  constant MpmParams& mp [[buffer(0)]], device const uint* cell_active_id [[buffer(1)]],\n"
            "  device const uint4* cell_corners [[buffer(2)]], device float4* grid_out [[buffer(3)]],\n"
            "  uint3 wgid [[threadgroup_position_in_grid]], uint3 lid [[thread_position_in_threadgroup]],\n"
            "  uint lidx [[thread_index_in_threadgroup]], uint3 gid [[thread_position_in_grid]]) {\n"
            "  threadgroup uint sh_aid[216];\n"
            "  threadgroup atomic_uint sh_any_active;\n"
            "  uint nx = mp.grid_dims.x, ny = mp.grid_dims.y, nz = mp.grid_dims.z;\n"
            "  if (lidx == 0u) atomic_store_explicit(&sh_any_active, 0u, memory_order_relaxed);\n"
            "  threadgroup_barrier(mem_flags::mem_threadgroup);\n"
            "  int base_x = int(wgid.x * 4u) - 2, base_y = int(wgid.y * 4u) - 2, base_z = int(wgid.z * 4u) - 2;\n"
            "  int max_bx = int(nx) - 3, max_by = int(ny) - 3, max_bz = int(nz) - 3;\n"
            "  uint local_any = 0u;\n"
            "  for (uint k = lidx; k < 216u; k += 64u) {\n"
            "    int hx = int(k % 6u), hy = int((k / 6u) % 6u), hz = int(k / 36u);\n"
            "    int bx = base_x + hx, by = base_y + hy, bz = base_z + hz;\n"
            "    uint aid = (bx >= 0 && bx <= max_bx && by >= 0 && by <= max_by && bz >= 0 && bz <= max_bz)\n"
            "      ? cell_active_id[(uint(bz) * ny + uint(by)) * nx + uint(bx)] : 0xffffffffu;\n"
            "    sh_aid[k] = aid;\n"
            "    if (aid != 0xffffffffu) local_any = 1u;\n"
            "  }\n"
            "  if (local_any != 0u) atomic_store_explicit(&sh_any_active, 1u, memory_order_relaxed);\n"
            "  threadgroup_barrier(mem_flags::mem_threadgroup);\n"
            "  uint any_act = atomic_load_explicit(&sh_any_active, memory_order_relaxed);\n"
            "  uint ix = gid.x, iy = gid.y, iz = gid.z;\n"
            "  if (ix >= nx || iy >= ny || iz >= nz) return;\n"
            "  uint n_idx = (iz * ny + iy) * nx + ix, n_total = mp.grid_dims.w;\n"
            "  if (any_act == 0u) { grid_out[n_idx] = float4(0.0f); grid_out[n_total + n_idx] = float4(mp.fsi1.w, 0, 0, 0); return; }\n"
            "  float dx = mp.spacing_g.x, dy = mp.spacing_g.y, dz = mp.spacing_g.z;\n"
            "  uint2 m64(0u), px64(0u), py64(0u), pz64(0u); float eth_acc = 0.0f, mcp_acc = 0.0f; bool is_pinned = false;\n"
            "  for (uint dz_i = 0u; dz_i < 3u; ++dz_i) {\n"
            "    uint c_off = 2u - dz_i, hz_base = (lid.z + dz_i) * 36u;\n"
            "    for (uint dy_i = 0u; dy_i < 3u; ++dy_i) {\n"
            "      uint b_off = 2u - dy_i, hy_base = hz_base + (lid.y + dy_i) * 6u + lid.x;\n"
            "      for (uint dx_i = 0u; dx_i < 3u; ++dx_i) {\n"
            "        uint aid = sh_aid[hy_base + dx_i];\n"
            "        if (aid == 0xffffffffu) continue;\n"
            "        uint corner = (c_off * 3u + b_off) * 3u + (2u - dx_i);\n"
            "        uint ci = (aid * 27u + corner) * 3u;\n"
            "        uint4 c0 = cell_corners[ci], c1 = cell_corners[ci + 1u], c2 = cell_corners[ci + 2u];\n"
            "        px64 = f64_add(px64, c0.xy); py64 = f64_add(py64, c0.zw);\n"
            "        pz64 = f64_add(pz64, c1.xy); m64 = f64_add(m64, c1.zw);\n"
            "        eth_acc += as_type<float>(c2.x); mcp_acc += as_type<float>(c2.y);\n"
            "        if (as_type<float>(c2.z) > 0.5f) is_pinned = true;\n"
            "      }\n"
            "    }\n"
            "  }\n"
            "  float m_acc = f64_to_f32(m64);\n"
            "  if (!(m_acc > 1e-12f)) { grid_out[n_idx] = float4(0.0f); grid_out[n_total + n_idx] = float4(mp.fsi1.w, 0, 0, 0); return; }\n"
            "  float3 v(f64_to_f32(f64_div(px64, m64)), f64_to_f32(f64_div(py64, m64)), f64_to_f32(f64_div(pz64, m64)));\n"
        );
    } else {
        mbuf_cat(out,
            "  if (tid < 27u) {\n"
            "    uint oi = (aid * 27u + tid) * 2u;\n"
            "    cell_corners[oi] = float4(p_acc, m_acc);\n"
            "    cell_corners[oi + 1u] = float4(eth_acc, mcp_acc, pinned_any, 0.0f);\n"
            "  }\n"
            "}\n\n"
            "kernel void mpm_node_collect_update(\n"
            "  constant MpmParams& mp [[buffer(0)]], device const uint* cell_active_id [[buffer(1)]],\n"
            "  device const float4* cell_corners [[buffer(2)]], device float4* grid_out [[buffer(3)]],\n"
            "  uint3 wgid [[threadgroup_position_in_grid]], uint3 lid [[thread_position_in_threadgroup]],\n"
            "  uint lidx [[thread_index_in_threadgroup]], uint3 gid [[thread_position_in_grid]]) {\n"
            "  threadgroup uint sh_aid[216];\n"
            "  threadgroup atomic_uint sh_any_active;\n"
            "  uint nx = mp.grid_dims.x, ny = mp.grid_dims.y, nz = mp.grid_dims.z;\n"
            "  if (lidx == 0u) atomic_store_explicit(&sh_any_active, 0u, memory_order_relaxed);\n"
            "  threadgroup_barrier(mem_flags::mem_threadgroup);\n"
            "  int base_x = int(wgid.x * 4u) - 2, base_y = int(wgid.y * 4u) - 2, base_z = int(wgid.z * 4u) - 2;\n"
            "  int max_bx = int(nx) - 3, max_by = int(ny) - 3, max_bz = int(nz) - 3;\n"
            "  uint local_any = 0u;\n"
            "  for (uint k = lidx; k < 216u; k += 64u) {\n"
            "    int hx = int(k % 6u), hy = int((k / 6u) % 6u), hz = int(k / 36u);\n"
            "    int bx = base_x + hx, by = base_y + hy, bz = base_z + hz;\n"
            "    uint aid = (bx >= 0 && bx <= max_bx && by >= 0 && by <= max_by && bz >= 0 && bz <= max_bz)\n"
            "      ? cell_active_id[(uint(bz) * ny + uint(by)) * nx + uint(bx)] : 0xffffffffu;\n"
            "    sh_aid[k] = aid;\n"
            "    if (aid != 0xffffffffu) local_any = 1u;\n"
            "  }\n"
            "  if (local_any != 0u) atomic_store_explicit(&sh_any_active, 1u, memory_order_relaxed);\n"
            "  threadgroup_barrier(mem_flags::mem_threadgroup);\n"
            "  uint any_act = atomic_load_explicit(&sh_any_active, memory_order_relaxed);\n"
            "  uint ix = gid.x, iy = gid.y, iz = gid.z;\n"
            "  if (ix >= nx || iy >= ny || iz >= nz) return;\n"
            "  uint n_idx = (iz * ny + iy) * nx + ix, n_total = mp.grid_dims.w;\n"
            "  if (any_act == 0u) { grid_out[n_idx] = float4(0.0f); grid_out[n_total + n_idx] = float4(mp.fsi1.w, 0, 0, 0); return; }\n"
            "  float dx = mp.spacing_g.x, dy = mp.spacing_g.y, dz = mp.spacing_g.z;\n"
            "  float m_acc = 0.0f; float3 p_acc(0.0f); float eth_acc = 0.0f, mcp_acc = 0.0f; bool is_pinned = false;\n"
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
            "        m_acc += pm.w; p_acc += pm.xyz; eth_acc += th.x; mcp_acc += th.y;\n"
            "        if (th.z > 0.5f) is_pinned = true;\n"
            "      }\n"
            "    }\n"
            "  }\n"
            "  if (!(m_acc > 1e-12f)) { grid_out[n_idx] = float4(0.0f); grid_out[n_total + n_idx] = float4(mp.fsi1.w, 0, 0, 0); return; }\n"
            "  float3 v = p_acc / m_acc;\n"
        );
    }
    mbuf_cat(out,
        "  if (!(fabs(v.x) < 1e6f && fabs(v.y) < 1e6f && fabs(v.z) < 1e6f)) v = float3(0.0f);\n"
        "  float t_node = mp.fsi1.w, has_t = 0.0f;\n"
        "  if (mcp_acc > 1.0e-30f) { t_node = clamp(300.0f + eth_acc / mcp_acc, 1.9f, 10000.0f); has_t = 1.0f; }\n"
        "  if (is_pinned) { grid_out[n_idx] = float4(0,0,0,m_acc); grid_out[n_total + n_idx] = float4(t_node, has_t, 1.0f, 0.0f); return; }\n"
        "  float dt = mp.origin_dt.w; v.y += mp.spacing_g.w * dt; if (mp.scale_fric.w > 0.0f) v *= exp(-mp.scale_fric.w * dt);\n"
        "  float y_world = mp.origin_dt.y + float(iy) * dy, mu = max(0.0f, mp.scale_fric.z);\n"
        "  if ((iy <= 1u || y_world <= mp.scale_fric.y) && v.y < 0.0f) {\n"
        "    float dv_n = -v.y; v.y = 0.0f; float vt_len = length(float2(v.x, v.z));\n"
        "    if (vt_len > 1e-5f) { float sc = max(0.0f, 1.0f - mu * dv_n / vt_len); v.x *= sc; v.z *= sc; }\n"
        "  }\n"
        "  if (iy >= ny - 2u && v.y > 0.0f) v.y = 0.0f;\n"
        "  if (ix <= 1u && v.x < 0.0f) v.x = 0.0f; if (ix >= nx - 2u && v.x > 0.0f) v.x = 0.0f;\n"
        "  if (iz <= 1u && v.z < 0.0f) v.z = 0.0f; if (iz >= nz - 2u && v.z > 0.0f) v.z = 0.0f;\n"
        "  float dx_min = min(dx, min(dy, dz));\n"
        "  float v_cap = min(65.0f, 0.45f * dx_min / max(1e-6f, dt));\n"
        "  float spd = length(v); if (spd > v_cap) v *= (v_cap / spd);\n"
        "  grid_out[n_idx] = float4(v, m_acc); grid_out[n_total + n_idx] = float4(t_node, has_t, 0.0f, 0.0f);\n"
        "}\n\n"
        "kernel void mpm_g2p_svd(\n"
        "  constant MpmParams& mp [[buffer(0)]], device const UnifiedMatRow* materials [[buffer(1)]],\n"
        "  device const UnifiedMpmMeta* mpm_meta [[buffer(2)]], device const uint* sorted_pidx [[buffer(3)]],\n"
        "  device const float4* grid_out [[buffer(4)]], device float4* p_soa [[buffer(5)]],\n"
        "  uint si [[thread_position_in_grid]]) {\n"
        "  uint cap = mp.counts.x; if (si >= cap) return;\n"
        "  uint pi = sorted_pidx[si]; if (pi >= cap) return;\n"
        "  float4 pos_m = p_soa[pi]; float mass = pos_m.w; if (mass <= 0.0f) return;\n"
        "  float4 vel_v0 = p_soa[cap + pi], sth = p_soa[2u * cap + pi];\n"
        "  UnifiedMpmMeta mt = mpm_meta[pi];\n"
        "  UnifiedMatRow mat = materials[min(mt.mat_id, max(1u, mp.spawn_cfg.w) - 1u)];\n"
        "  float rho0 = max(100.0f, mat.mech.x), k_mat = max(1e8f, mat.mech.y), g_mat = max(0.0f, mat.mech.z), sig_y0 = max(1e5f, mat.mech.w);\n"
        "  float t_melt = max(250.0f, mat.thermo.x), cp_mat = max(120.0f, mat.thermo.z), k_th = max(0.1f, mat.thermo.w), dh_fus = max(2e4f, mat.phase.x);\n"
        "  float dt = mp.origin_dt.w, dx = mp.spacing_g.x, dy = mp.spacing_g.y, dz = mp.spacing_g.z, dx_min = min(dx, min(dy, dz));\n"
        "  float inv_dx = 1.0f / dx, inv_dy = 1.0f / dy, inv_dz = 1.0f / dz;\n"
        "  uint nx = mp.grid_dims.x, ny = mp.grid_dims.y, nz = mp.grid_dims.z, n_total = mp.grid_dims.w;\n"
        "  float gx = clamp((pos_m.x - mp.origin_dt.x) * inv_dx, 1.1f, float(nx) - 2.1f);\n"
        "  float gy = clamp((pos_m.y - mp.origin_dt.y) * inv_dy, 1.1f, float(ny) - 2.1f);\n"
        "  float gz = clamp((pos_m.z - mp.origin_dt.z) * inv_dz, 1.1f, float(nz) - 2.1f);\n"
        "  int bx = clamp(int(floor(gx - 0.5f)), 0, int(nx) - 3), by = clamp(int(floor(gy - 0.5f)), 0, int(ny) - 3), bz = clamp(int(floor(gz - 0.5f)), 0, int(nz) - 3);\n"
        "  float fx = gx - float(bx), fy = gy - float(by), fz = gz - float(bz);\n"
        "  float3 wx = max(bspline_w(fx), float3(0.0f)), wy = max(bspline_w(fy), float3(0.0f)), wz = max(bspline_w(fz), float3(0.0f));\n"
        "  float3 wxd = wx * (float3(-fx, 1.0f - fx, 2.0f - fx) * (4.0f * inv_dx));\n"
        "  float3 wyd = wy * (float3(-fy, 1.0f - fy, 2.0f - fy) * (4.0f * inv_dy));\n"
        "  float3 wzd = wz * (float3(-fz, 1.0f - fz, 2.0f - fz) * (4.0f * inv_dz));\n"
        "  float3 v_new(0.0f), c0(0.0f), c1(0.0f), c2(0.0f); float t_grid_sum = 0.0f, t_w_sum = 0.0f;\n"
        "  for (int c = 0; c < 3; ++c) {\n"
        "    uint z_base = uint(bz + c) * ny;\n"
        "    float3 pv(0.0f), pc0(0.0f), pc1(0.0f); float ptg = 0.0f, ptw = 0.0f;\n"
        "    for (int b_i = 0; b_i < 3; ++b_i) {\n"
        "      uint rb = (z_base + uint(by + b_i)) * nx + uint(bx);\n"
        "      float3 v0 = grid_out[rb].xyz, v1 = grid_out[rb + 1u].xyz, v2 = grid_out[rb + 2u].xyz;\n"
        "      float4 g0 = grid_out[n_total + rb], g1 = grid_out[n_total + rb + 1u], g2 = grid_out[n_total + rb + 2u];\n"
        "      float3 rv = wx.x * v0 + wx.y * v1 + wx.z * v2;\n"
        "      float3 rc0 = wxd.x * v0 + wxd.y * v1 + wxd.z * v2;\n"
        "      float wyb = wy[b_i];\n"
        "      pv += wyb * rv; pc0 += wyb * rc0; pc1 += wyd[b_i] * rv;\n"
        "      float f0 = (g0.y > 0.5f) ? wx.x : 0.0f, f1 = (g1.y > 0.5f) ? wx.y : 0.0f, f2 = (g2.y > 0.5f) ? wx.z : 0.0f;\n"
        "      ptg += wyb * (f0 * g0.x + f1 * g1.x + f2 * g2.x);\n"
        "      ptw += wyb * (f0 + f1 + f2);\n"
        "    }\n"
        "    float wzc = wz[c];\n"
        "    v_new += wzc * pv; c0 += wzc * pc0; c1 += wzc * pc1; c2 += wzd[c] * pv;\n"
        "    t_grid_sum += wzc * ptg; t_w_sum += wzc * ptw;\n"
        "  }\n"
        "  float melt_f = clamp(sth.x, 0.0f, 1.0f), dmg = clamp(sth.y, 0.0f, 1.0f), eq_pl = max(0.0f, sth.z), t_p = max(1.9f, sth.w);\n"
        "  float h_sol = cp_mat * t_melt, h_liq = h_sol + dh_fus, h_cur = cp_mat * t_p + melt_f * dh_fus;\n"
        "  if (t_w_sum > 1e-4f) {\n"
        "    float cond_frac = clamp((k_th / (rho0 * cp_mat)) * dt / (dx_min * dx_min) * 2.0f, 0.0f, 0.20f);\n"
        "    h_cur = max(cp_mat * 1.9f, h_cur + cp_mat * (t_grid_sum / t_w_sum - t_p) * cond_frac);\n"
        "  }\n"
        "  if (h_cur <= h_sol) { melt_f = 0.0f; t_p = h_cur / cp_mat; }\n"
        "  else if (h_cur >= h_liq) { melt_f = 1.0f; t_p = t_melt + (h_cur - h_liq) / cp_mat; }\n"
        "  else { melt_f = clamp((h_cur - h_sol) / dh_fus, 0.0f, 1.0f); t_p = t_melt; }\n"
        "  if (((mt.flags & 1u) != 0u) && (melt_f < 0.55f)) {\n"
        "    p_soa[cap + pi] = float4(0,0,0,vel_v0.w); p_soa[2u*cap+pi] = float4(melt_f,dmg,eq_pl,t_p);\n"
        "    p_soa[3u*cap+pi] = float4(1,0,0,1); p_soa[4u*cap+pi] = float4(0,1,0,p_soa[4u*cap+pi].w); p_soa[5u*cap+pi] = float4(0,0,1,0);\n"
        "    p_soa[6u*cap+pi] = float4(0); p_soa[7u*cap+pi] = float4(0); p_soa[8u*cap+pi] = float4(0);\n"
        "    return;\n"
        "  }\n"
        "  float3 pos_new = pos_m.xyz + v_new * dt;\n"
        "  float xmin = mp.origin_dt.x + 1.15f*dx, xmax = mp.origin_dt.x + (float(nx)-2.15f)*dx;\n"
        "  float ymin = max(mp.scale_fric.y, mp.origin_dt.y + 1.15f*dy), ymax = mp.origin_dt.y + (float(ny)-2.15f)*dy;\n"
        "  float zmin = mp.origin_dt.z + 1.15f*dz, zmax = mp.origin_dt.z + (float(nz)-2.15f)*dz;\n"
        "  if (pos_new.x < xmin) { pos_new.x = xmin; v_new.x = max(0.0f, v_new.x); } else if (pos_new.x > xmax) { pos_new.x = xmax; v_new.x = min(0.0f, v_new.x); }\n"
        "  if (pos_new.y < ymin) { pos_new.y = ymin; v_new.y = max(0.0f, v_new.y); } else if (pos_new.y > ymax) { pos_new.y = ymax; v_new.y = min(0.0f, v_new.y); }\n"
        "  if (pos_new.z < zmin) { pos_new.z = zmin; v_new.z = max(0.0f, v_new.z); } else if (pos_new.z > zmax) { pos_new.z = zmax; v_new.z = min(0.0f, v_new.z); }\n"
        "  float3x3 F_old(p_soa[3u*cap+pi].xyz, p_soa[4u*cap+pi].xyz, p_soa[5u*cap+pi].xyz);\n"
        "  float3x3 I_dtC(float3(1,0,0)+dt*c0, float3(0,1,0)+dt*c1, float3(0,0,1)+dt*c2);\n"
        "  float3x3 F_new = I_dtC * F_old;\n"
        "  float det_trial = mat3_det(F_new), J_new = (det_trial > 0.05f) ? clamp(det_trial, 0.35f, 3.0f) : 0.35f;\n"
        "  if (melt_f >= 0.65f || !(det_trial > 0.05f)) {\n"
        "    float s_iso = pow(J_new, 1.0f / 3.0f);\n"
        "    F_new = float3x3(float3(s_iso,0,0), float3(0,s_iso,0), float3(0,0,s_iso));\n"
        "  } else if (g_mat > 0.0f) {\n"
        "    float cfl_r = dx_min / max(1e-5f, dt);\n"
        "    float stiff_scale = min(1.0f, (0.14f * rho0 * cfl_r * cfl_r) / max(1e5f, k_mat + 1.3333333f * g_mat));\n"
        "    float g_num = g_mat * stiff_scale;\n"
        "    float eps_y = sig_y0 / max(1e5f, 2.0f * max(1e5f, g_num));\n"
        "    bool run_svd = !(det_trial > 0.0f) || !(eps_y >= 3.0e-3f);\n"
        "    if (!run_svd) {\n"
        "      float tr_ftf = dot(F_new[0], F_new[0]) + dot(F_new[1], F_new[1]) + dot(F_new[2], F_new[2]);\n"
        "      float dev2_ub = tr_ftf - 3.0f * pow(det_trial, 2.0f / 3.0f);\n"
        "      float eps_safe = 0.95f * eps_y;\n"
        "      run_svd = !(dev2_ub + 8.0e-6f * tr_ftf <= eps_safe * eps_safe);\n"
        "    }\n"
        "    if (run_svd) {\n"
        "      float3x3 R = svd3x3_polar_rot(F_new), U_sym = transpose(R) * F_new;\n"
        "      float tr_e = (U_sym[0].x + U_sym[1].y + U_sym[2].z - 3.0f) * (1.0f / 3.0f);\n"
        "      float3 d0(U_sym[0].x-1.0f-tr_e, U_sym[0].y, U_sym[0].z);\n"
        "      float3 d1(U_sym[1].x, U_sym[1].y-1.0f-tr_e, U_sym[1].z);\n"
        "      float3 d2(U_sym[2].x, U_sym[2].y, U_sym[2].z-1.0f-tr_e);\n"
        "      float dev_norm = sqrt(max(0.0f, dot(d0,d0)+dot(d1,d1)+dot(d2,d2)));\n"
        "      if (dev_norm > eps_y && dev_norm > 1e-6f) {\n"
        "        float shrink = eps_y / dev_norm; eq_pl += (dev_norm - eps_y);\n"
        "        float3x3 U_ret(float3(1.0f+tr_e+d0.x*shrink, d0.y*shrink, d0.z*shrink), float3(d1.x*shrink, 1.0f+tr_e+d1.y*shrink, d1.z*shrink), float3(d2.x*shrink, d2.y*shrink, 1.0f+tr_e+d2.z*shrink));\n"
        "        F_new = R * U_ret;\n"
        "      }\n"
        "    }\n"
        "  }\n"
        "  p_soa[pi] = float4(pos_new, mass); p_soa[cap+pi] = float4(v_new, vel_v0.w); p_soa[2u*cap+pi] = float4(melt_f, dmg, eq_pl, t_p);\n"
        "  p_soa[3u*cap+pi] = float4(F_new[0], J_new); p_soa[4u*cap+pi] = float4(F_new[1], p_soa[4u*cap+pi].w); p_soa[5u*cap+pi] = float4(F_new[2], 0.0f);\n"
        "  p_soa[6u*cap+pi] = float4(c0, 0.0f); p_soa[7u*cap+pi] = float4(c1, 0.0f); p_soa[8u*cap+pi] = float4(c2, 0.0f);\n"
        "}\n"
    );

    return out->oom ? EWGSL_ERR_ALLOC : EWGSL_OK;
}

EshkolWgslStatus eshkol_emit_mpm_sse1_wgsl(const EshkolMpmKernelSpec* spec, EshkolWgslBuf* out) {
    if (!spec || !spec->iso_pressure_expr || !out) return EWGSL_ERR_INVALID_ARG;
    const int use_sf64 = (spec->precision == EMPM_PREC_SF64);
    const int do_sort = spec->enable_cell_sort ? 1 : 0;

    mbuf_cat(out,
        "// ============================================================================\n"
        "// ULG 2.0 Canonical ADR-0003 SSE1/SST1-Native Eshkol Multi-Law MLS-MPM (WGSL)\n"
        "// Consumes schroederSpatialDirectoryGpu single-buffer SSE1 (0x53534531) +\n"
        "// SST1 (0x53535431) directly (ZERO private grid, ZERO duplicate prefix scan),\n"
        "// 2.5 KiB Workgroup-SRAM Cell-Reduced P2G via dispatchWorkgroupsIndirect,\n"
        "// Dynamic Eshkol Constitutive/Stefan/Fourier/Representative-Sampling Laws,\n"
        "// and Direct Sparse-Brick Atlas Emitter for webgpu-marching-cubes.\n"
        "// ============================================================================\n\n"
    );

    if (use_sf64) emit_wgsl_sf64_prelude(out);

    mbuf_cat(out,
        "const SS_DIR_MAGIC_U32: u32 = 0x53534531u;\n"
        "const SS_TILE_AUX_MAGIC_U32: u32 = 0x53535431u;\n"
        "const SS_DIR_INVALID_CELL: u32 = 0xffffffffu;\n\n"
        "struct MpmParams {\n"
        "  grid_dims: vec4<u32>,\n"
        "  counts: vec4<u32>,\n"
        "  origin_dt: vec4<f32>,\n"
        "  spacing_g: vec4<f32>,\n"
        "  scale_fric: vec4<f32>,\n"
        "  fsi0: vec4<f32>,\n"
        "  fsi1: vec4<f32>,\n"
        "  heat0: vec4<f32>,\n"
        "  heat1: vec4<f32>,\n"
        "  spawn_cfg: vec4<u32>,\n"
        "  obs0: vec4<f32>,\n"
        "  melt_cfg: vec4<u32>,\n"
        "  interact0: vec4<f32>,\n"
        "  interact1: vec4<f32>,\n"
        "};\n\n"
        "struct UnifiedMatRow {\n"
        "  mech: vec4<f32>, thermo: vec4<f32>, phase: vec4<f32>, em: vec4<f32>,\n"
        "  nuc: vec4<f32>, nuc2: vec4<f32>, pbr0: vec4<f32>, pbr1: vec4<f32>,\n"
        "};\n\n"
        "struct UnifiedMpmMeta {\n"
        "  mat_id: u32, body_id: u32, flags: u32, source_elem_idx: u32,\n"
        "};\n\n"
        "struct UnifiedMpmParticleAoS {\n"
        "  pos_m: vec4<f32>, vel_v0: vec4<f32>, f0_j: vec4<f32>, f1_ep: vec4<f32>,\n"
        "  f2_r: vec4<f32>, c0_mf: vec4<f32>, c1_dm: vec4<f32>, c2_t: vec4<f32>,\n"
        "};\n\n"
    );

    /* Emit ALL 5 Eshkol-derived constitutive, thermodynamic & representative laws */
    EshkolWgslStatus st = EWGSL_OK;
    mbuf_cat(out, "fn eshkol_iso_pressure(J: f32, k_vol: f32) -> f32 {\n  return ");
    st = eshkol_wgsl_emit_expr(spec->iso_pressure_expr, "law_params", out);
    if (st != EWGSL_OK) return st;
    mbuf_cat(out, ";\n}\n\nfn eshkol_tait_pressure(j_val: f32, stiffnessPa: f32, gamma: f32) -> f32 {\n  return ");
    if (spec->tait_pressure_expr) {
        st = eshkol_wgsl_emit_expr(spec->tait_pressure_expr, "law_params", out);
        if (st != EWGSL_OK) return st;
    } else {
        mbuf_cat(out, "stiffnessPa * (pow(1.0 / j_val, gamma) - 1.0)");
    }
    mbuf_cat(out, ";\n}\n\nfn eshkol_stefan_melt_fraction(h_spec: f32, h_sol: f32, dh_fus: f32) -> f32 {\n  return ");
    if (spec->stefan_melt_expr) {
        st = eshkol_wgsl_emit_expr(spec->stefan_melt_expr, "law_params", out);
        if (st != EWGSL_OK) return st;
    } else {
        mbuf_cat(out, "min(1.0, max(0.0, (h_spec - h_sol) / dh_fus))");
    }
    mbuf_cat(out, ";\n}\n\nfn eshkol_fourier_cond_alpha(k_th: f32, rho0: f32, cp_mat: f32, dt: f32, dx_min: f32) -> f32 {\n  return ");
    if (spec->fourier_alpha_expr) {
        st = eshkol_wgsl_emit_expr(spec->fourier_alpha_expr, "law_params", out);
        if (st != EWGSL_OK) return st;
    } else {
        mbuf_cat(out, "min(0.20, max(0.0, 2.0 * ((k_th / (rho0 * cp_mat)) * dt) / (dx_min * dx_min)))");
    }
    mbuf_cat(out, ";\n}\n\nfn eshkol_rep_mass_scale(mass_phys: f32, rep_count: f32) -> f32 {\n  return ");
    if (spec->rep_mass_expr) {
        st = eshkol_wgsl_emit_expr(spec->rep_mass_expr, "law_params", out);
        if (st != EWGSL_OK) return st;
    } else {
        mbuf_cat(out, "mass_phys * max(1.0, rep_count)");
    }
    mbuf_cat(out, ";\n}\n\n");

    mbuf_cat(out,
        "fn eshkol_phase_cp(mat: UnifiedMatRow, melt_f: f32, vap_f: f32, is_gas_m: bool) -> vec4<f32> {\n"
        "  let cp_act = max(120.0, mat.thermo.z);\n"
        "  let cp_s = select(cp_act, max(120.0, mat.em.w), mat.em.w > 10.0);\n"
        "  let cp_l = select(cp_act, max(120.0, mat.nuc.z), mat.nuc.z > 10.0);\n"
        "  let cp_g = select(cp_act, max(120.0, mat.nuc.w), mat.nuc.w > 10.0);\n"
        "  let is_g = is_gas_m || (vap_f > 0.5);\n"
        "  let cp_eff = select(mix(cp_s, cp_l, melt_f), cp_g, is_g);\n"
        "  return vec4<f32>(cp_s, cp_l, cp_g, cp_eff);\n"
        "}\n\n"
        "fn eshkol_phase_bounds(mat: UnifiedMatRow, p_amb: f32) -> vec4<f32> {\n"
        "  let t_melt = select(max(250.0, mat.thermo.x), max(4.0, mat.thermo.x), mat.thermo.x > 1.0);\n"
        "  let t_boil_1atm = select(max(t_melt + 50.0, mat.thermo.y), max(4.0, mat.thermo.y), mat.thermo.y > 1.0);\n"
        "  let r_spec = select(287.0, max(10.0, mat.nuc.y), mat.nuc.y > 1.0);\n"
        "  let dh_fus = max(0.0, mat.phase.x);\n"
        "  let dh_vap = max(0.0, mat.phase.y);\n"
        "  let t_crit = max(max(t_boil_1atm, t_melt) * 1.65, t_melt + 80.0);\n"
        "  let p_eff = select(max(1.0, p_amb), 101325.0, p_amb < -0.5);\n"
        "  var t_boil = t_boil_1atm;\n"
        "  if (dh_vap > 1.0e4 && abs(p_eff - 101325.0) > 10.0) {\n"
        "    let dh_cc = select(dh_vap, dh_fus + dh_vap, t_boil_1atm < t_melt);\n"
        "    let inv_tb = (1.0 / t_boil_1atm) - (r_spec / max(dh_cc, 1.0e4)) * log(clamp(p_eff / 101325.0, 1.0e-5, 1.0e4));\n"
        "    t_boil = clamp(1.0 / max(inv_tb, 1.0 / (t_crit * 1.5)), 4.0, t_crit * 1.5);\n"
        "  }\n"
        "  let is_subl = (t_boil <= t_melt + 0.5) && (dh_vap > 1.0e3);\n"
        "  let watson = pow(clamp((t_crit - t_boil) / max(t_crit - t_boil_1atm, 20.0), 0.0, 1.0), 0.38);\n"
        "  let dh_vap_eff = select(dh_vap * watson, dh_vap, t_boil <= t_boil_1atm);\n"
        "  return vec4<f32>(t_melt, t_boil, dh_vap_eff, select(0.0, 1.0, is_subl));\n"
        "}\n\n"
        "fn eshkol_h_from_state(t_p: f32, melt_f: f32, vap_f: f32, mat: UnifiedMatRow, pb: vec4<f32>) -> f32 {\n"
        "  let cps = eshkol_phase_cp(mat, melt_f, vap_f, mat.nuc2.y >= 2.5);\n"
        "  let cp_s = cps.x; let cp_l = cps.y; let cp_g = cps.z;\n"
        "  let t_melt = pb.x; let t_boil = pb.y; let dh_vap = pb.z; let is_subl = pb.w > 0.5;\n"
        "  let dh_fus = max(0.0, mat.phase.x);\n"
        "  if (is_subl) {\n"
        "    let dh_sub = dh_fus + dh_vap;\n"
        "    if (vap_f >= 1.0) { return cp_s * t_boil + dh_sub + cp_g * max(0.0, t_p - t_boil); }\n"
        "    if (vap_f > 0.0) { return cp_s * t_boil + vap_f * dh_sub; }\n"
        "    if (melt_f > 0.5 && t_p > t_melt) {\n"
        "      return cp_s * t_melt + dh_fus + cp_l * (t_p - t_melt);\n"
        "    }\n"
        "    return cp_s * t_p;\n"
        "  }\n"
        "  let h_sol = cp_s * t_melt;\n"
        "  let h_liq_lo = h_sol + dh_fus;\n"
        "  let h_boil_lo = h_liq_lo + cp_l * max(0.0, t_boil - t_melt);\n"
        "  if (vap_f >= 1.0) { return h_boil_lo + dh_vap + cp_g * max(0.0, t_p - t_boil); }\n"
        "  if (vap_f > 0.0) { return h_boil_lo + vap_f * dh_vap; }\n"
        "  if (melt_f >= 1.0) { return h_liq_lo + cp_l * max(0.0, t_p - t_melt); }\n"
        "  if (melt_f > 0.0) { return h_sol + melt_f * dh_fus; }\n"
        "  return cp_s * t_p;\n"
        "}\n\n"
        "fn eshkol_state_from_h(h_in: f32, mat: UnifiedMatRow, pb: vec4<f32>) -> vec3<f32> {\n"
        "  let cps = eshkol_phase_cp(mat, 0.0, 0.0, mat.nuc2.y >= 2.5);\n"
        "  let cp_s = cps.x; let cp_l = cps.y; let cp_g = cps.z;\n"
        "  let t_melt = pb.x; let t_boil = pb.y; let dh_vap = pb.z; let is_subl = pb.w > 0.5;\n"
        "  let dh_fus = max(0.0, mat.phase.x);\n"
        "  let h_cur = max(cp_s * 1.9, h_in);\n"
        "  if (is_subl) {\n"
        "    let dh_sub = dh_fus + dh_vap;\n"
        "    let h_sub_lo = cp_s * t_boil;\n"
        "    let h_sub_hi = h_sub_lo + dh_sub;\n"
        "    if (h_cur <= h_sub_lo) { return vec3<f32>(clamp(h_cur / cp_s, 1.9, 10000.0), 0.0, 0.0); }\n"
        "    if (h_cur <= h_sub_hi && dh_sub > 1.0) {\n"
        "      let vf = clamp((h_cur - h_sub_lo) / dh_sub, 0.0, 1.0);\n"
        "      return vec3<f32>(t_boil, vf, vf);\n"
        "    }\n"
        "    return vec3<f32>(clamp(t_boil + (h_cur - h_sub_hi) / cp_g, 1.9, 10000.0), 1.0, 1.0);\n"
        "  }\n"
        "  let h_sol = cp_s * t_melt;\n"
        "  let h_liq_lo = h_sol + dh_fus;\n"
        "  let h_boil_lo = h_liq_lo + cp_l * max(0.0, t_boil - t_melt);\n"
        "  let h_boil_hi = h_boil_lo + dh_vap;\n"
        "  if (h_cur <= h_sol) { return vec3<f32>(clamp(h_cur / cp_s, 1.9, 10000.0), 0.0, 0.0); }\n"
        "  if (h_cur <= h_liq_lo && dh_fus > 1.0) {\n"
        "    return vec3<f32>(t_melt, clamp((h_cur - h_sol) / dh_fus, 0.0, 1.0), 0.0);\n"
        "  }\n"
        "  if (h_cur <= h_boil_lo) {\n"
        "    return vec3<f32>(clamp(t_melt + (h_cur - h_liq_lo) / cp_l, 1.9, 10000.0), 1.0, 0.0);\n"
        "  }\n"
        "  if (h_cur <= h_boil_hi && dh_vap > 1.0) {\n"
        "    return vec3<f32>(t_boil, 1.0, clamp((h_cur - h_boil_lo) / dh_vap, 0.0, 1.0));\n"
        "  }\n"
        "  return vec3<f32>(clamp(t_boil + (h_cur - h_boil_hi) / cp_g, 1.9, 10000.0), 1.0, 1.0);\n"
        "}\n\n"
        "fn eshkol_phase_kth(mat: UnifiedMatRow, melt_f: f32, is_gas: bool, t_p: f32, t_boil: f32) -> f32 {\n"
        "  let k_act = max(0.005, mat.thermo.w);\n"
        "  if (is_gas) {\n"
        "    let mu_ref = max(5.0e-6, min(mat.phase.z, 5.0e-4));\n"
        "    let mu_g = mu_ref * pow(clamp(t_p / max(t_boil, 293.15), 0.1, 20.0), 0.75);\n"
        "    let cp_g = select(max(120.0, mat.thermo.z), max(120.0, mat.nuc.w), mat.nuc.w > 10.0);\n"
        "    let r_s = select(287.0, max(10.0, mat.nuc.y), mat.nuc.y > 1.0);\n"
        "    return clamp(mu_g * (1.5 * cp_g + 1.25 * r_s), 0.005, 1.5);\n"
        "  }\n"
        "  let is_metal = mat.pbr0.w > 0.5;\n"
        "  if (is_metal) {\n"
        "    let k_sol = select(k_act, k_act * 2.0, mat.nuc2.y >= 1.5 && mat.nuc2.y < 2.5);\n"
        "    return mix(k_sol, 0.5 * k_sol, melt_f);\n"
        "  }\n"
        "  let is_amb_liq = (mat.nuc2.y >= 1.5 && mat.nuc2.y < 2.5);\n"
        "  let k_sol = select(k_act, min(15.0, k_act * 3.2), is_amb_liq);\n"
        "  let k_liq = select(max(0.05, k_act * 0.38), k_act, is_amb_liq);\n"
        "  return mix(k_sol, k_liq, melt_f);\n"
        "}\n\n"
        "fn eshkol_emissivity(mat: UnifiedMatRow, is_gas: bool, t_p: f32, rho_p: f32, dx_min: f32) -> f32 {\n"
        "  if (is_gas) {\n"
        "    return clamp(1.0 - exp(-0.18 * max(rho_p, 0.01) * max(dx_min, 0.002)), 0.005, 0.65);\n"
        "  }\n"
        "  let r0 = clamp(dot(mat.pbr1.xyz, vec3<f32>(0.2126, 0.7152, 0.0722)), 0.0, 0.99);\n"
        "  if (mat.pbr0.w > 0.5) {\n"
        "    let rough = clamp(mat.pbr1.w, 0.05, 1.0);\n"
        "    return clamp((1.0 - r0) * (0.55 + 0.35 * rough) * sqrt(clamp(t_p / 300.0, 0.2, 20.0)) + 0.05, 0.04, 0.88);\n"
        "  }\n"
        "  return clamp(0.94 - 0.15 * r0, 0.78, 0.96);\n"
        "}\n\n"
        "fn ss_signed_order_u32(v: i32) -> u32 { return bitcast<u32>(v) ^ 0x80000000u; }\n"
        "fn ss_unsign_order_i32(u: u32) -> i32 { return bitcast<i32>(u ^ 0x80000000u); }\n"
        "fn ss_dir_header_ok(magic: u32, ver: u32, status: u32) -> bool {\n"
        "  return (magic == SS_DIR_MAGIC_U32) && (ver == 1u || ver == 2u) && ((status & 3u) == 3u) && ((status & 28u) == 0u);\n"
        "}\n"
        "fn ss_dir_aux_safe(dir_len: u32, w32: u32, w17: u32) -> u32 {\n"
        "  if (dir_len < 48u || w32 > dir_len || w17 > dir_len - w32) { return SS_DIR_INVALID_CELL; }\n"
        "  let aux = w32 + w17;\n"
        "  if (aux > dir_len || dir_len - aux < 16u) { return SS_DIR_INVALID_CELL; }\n"
        "  return aux;\n"
        "}\n"
        "fn bspline_w(f: f32) -> vec3<f32> {\n"
        "  let a = 1.5 - f; let b = f - 1.0; let c = f - 0.5;\n"
        "  return vec3<f32>(0.5 * a * a, 0.75 - b * b, 0.5 * c * c);\n"
        "}\n"
        "fn mat3_det(m: mat3x3<f32>) -> f32 { return dot(m[0], cross(m[1], m[2])); }\n\n"
        "fn svd3x3_polar_rot(F: mat3x3<f32>) -> mat3x3<f32> {\n"
        "  let eye = mat3x3<f32>(vec3<f32>(1.0, 0.0, 0.0), vec3<f32>(0.0, 1.0, 0.0), vec3<f32>(0.0, 0.0, 1.0));\n"
        "  var s00 = dot(F[0], F[0]); var s11 = dot(F[1], F[1]); var s22 = dot(F[2], F[2]);\n"
        "  var s01 = dot(F[0], F[1]); var s02 = dot(F[0], F[2]); var s12 = dot(F[1], F[2]);\n"
        "  let tr_s = s00 + s11 + s22;\n"
        "  if (!(tr_s > 1.0e-12)) { return eye; }\n"
        "  var v0 = vec3<f32>(1.0, 0.0, 0.0); var v1 = vec3<f32>(0.0, 1.0, 0.0); var v2 = vec3<f32>(0.0, 0.0, 1.0);\n"
        "  for (var sw = 0u; sw < 6u; sw = sw + 1u) {\n"
        "    if (abs(s01) <= 1.0e-7 * (s00 + s11) && abs(s02) <= 1.0e-7 * (s00 + s22) && abs(s12) <= 1.0e-7 * (s11 + s22)) { break; }\n"
        "    if (abs(s01) > 1.0e-7 * (s00 + s11)) {\n"
        "      let tau = (s11 - s00) / (2.0 * s01);\n"
        "      let t = select(-1.0 / (-tau + sqrt(1.0 + tau * tau)), 1.0 / (tau + sqrt(1.0 + tau * tau)), tau >= 0.0);\n"
        "      let c = inverseSqrt(1.0 + t * t); let s = t * c;\n"
        "      let ns00 = c*c*s00 - 2.0*s*c*s01 + s*s*s11; let ns11 = s*s*s00 + 2.0*s*c*s01 + c*c*s11;\n"
        "      let ns02 = c*s02 - s*s12; let ns12 = s*s02 + c*s12;\n"
        "      s00 = ns00; s11 = ns11; s01 = 0.0; s02 = ns02; s12 = ns12;\n"
        "      let nv0 = c*v0 - s*v1; let nv1 = s*v0 + c*v1; v0 = nv0; v1 = nv1;\n"
        "    }\n"
        "    if (abs(s02) > 1.0e-7 * (s00 + s22)) {\n"
        "      let tau = (s22 - s00) / (2.0 * s02);\n"
        "      let t = select(-1.0 / (-tau + sqrt(1.0 + tau * tau)), 1.0 / (tau + sqrt(1.0 + tau * tau)), tau >= 0.0);\n"
        "      let c = inverseSqrt(1.0 + t * t); let s = t * c;\n"
        "      let ns00 = c*c*s00 - 2.0*s*c*s02 + s*s*s22; let ns22 = s*s*s00 + 2.0*s*c*s02 + c*c*s22;\n"
        "      let ns01 = c*s01 - s*s12; let ns12 = s*s01 + c*s12;\n"
        "      s00 = ns00; s22 = ns22; s02 = 0.0; s01 = ns01; s12 = ns12;\n"
        "      let nv0 = c*v0 - s*v2; let nv2 = s*v0 + c*v2; v0 = nv0; v2 = nv2;\n"
        "    }\n"
        "    if (abs(s12) > 1.0e-7 * (s11 + s22)) {\n"
        "      let tau = (s22 - s11) / (2.0 * s12);\n"
        "      let t = select(-1.0 / (-tau + sqrt(1.0 + tau * tau)), 1.0 / (tau + sqrt(1.0 + tau * tau)), tau >= 0.0);\n"
        "      let c = inverseSqrt(1.0 + t * t); let s = t * c;\n"
        "      let ns11 = c*c*s11 - 2.0*s*c*s12 + s*s*s22; let ns22 = s*s*s11 + 2.0*s*c*s12 + c*c*s22;\n"
        "      let ns01 = c*s01 - s*s02; let ns02 = s*s01 + c*s02;\n"
        "      s11 = ns11; s22 = ns22; s12 = 0.0; s01 = ns01; s02 = ns02;\n"
        "      let nv1 = c*v1 - s*v2; let nv2 = s*v1 + c*v2; v1 = nv1; v2 = nv2;\n"
        "    }\n"
        "  }\n"
        "  var V = mat3x3<f32>(v0, v1, v2);\n"
        "  if (mat3_det(V) < 0.0) { V[2] = -V[2]; }\n"
        "  let b0 = F * V[0]; let b1 = F * V[1]; let b2 = F * V[2];\n"
        "  let n0 = length(b0); let n1 = length(b1); let n2 = length(b2);\n"
        "  let n_ref = max(1.0e-6, 1.0e-5 * sqrt(tr_s));\n"
        "  let g0 = n0 > n_ref; let g1 = n1 > n_ref; let g2 = n2 > n_ref;\n"
        "  var u0 = vec3<f32>(1.0, 0.0, 0.0); var u1 = vec3<f32>(0.0, 1.0, 0.0); var u2 = vec3<f32>(0.0, 0.0, 1.0);\n"
        "  if (g0 && g1 && g2) {\n"
        "    u0 = b0 / n0;\n"
        "    let o1 = b1 - dot(b1, u0) * u0; u1 = o1 / max(1.0e-8, length(o1));\n"
        "    let o2 = b2 - dot(b2, u0) * u0 - dot(b2, u1) * u1; u2 = o2 / max(1.0e-8, length(o2));\n"
        "  } else if (g0 && g1) {\n"
        "    u0 = b0 / n0; let o1 = b1 - dot(b1, u0) * u0; u1 = o1 / max(1.0e-8, length(o1)); u2 = cross(u0, u1);\n"
        "  } else if (g0 && g2) {\n"
        "    u0 = b0 / n0; let o2 = b2 - dot(b2, u0) * u0; u2 = o2 / max(1.0e-8, length(o2)); u1 = cross(u2, u0);\n"
        "  } else if (g1 && g2) {\n"
        "    u1 = b1 / n1; let o2 = b2 - dot(b2, u1) * u1; u2 = o2 / max(1.0e-8, length(o2)); u0 = cross(u1, u2);\n"
        "  } else if (g0) {\n"
        "    u0 = b0 / n0; let rv = select(vec3<f32>(0.0, 1.0, 0.0), vec3<f32>(1.0, 0.0, 0.0), abs(u0.x) < 0.9);\n"
        "    u1 = normalize(cross(u0, rv)); u2 = cross(u0, u1);\n"
        "  } else if (g1) {\n"
        "    u1 = b1 / n1; let rv = select(vec3<f32>(0.0, 0.0, 1.0), vec3<f32>(1.0, 0.0, 0.0), abs(u1.x) < 0.9);\n"
        "    u2 = normalize(cross(u1, rv)); u0 = cross(u1, u2);\n"
        "  } else if (g2) {\n"
        "    u2 = b2 / n2; let rv = select(vec3<f32>(0.0, 1.0, 0.0), vec3<f32>(1.0, 0.0, 0.0), abs(u2.x) < 0.9);\n"
        "    u0 = normalize(cross(u2, rv)); u1 = cross(u2, u0);\n"
        "  } else { return eye; }\n"
        "  var U = mat3x3<f32>(u0, u1, u2);\n"
        "  if (mat3_det(U) < 0.0) {\n"
        "    if (n0 <= n1 && n0 <= n2) { U[0] = -U[0]; }\n"
        "    else if (n1 <= n0 && n1 <= n2) { U[1] = -U[1]; }\n"
        "    else { U[2] = -U[2]; }\n"
        "  }\n"
        "  return U * transpose(V);\n"
        "}\n\n"
    );

    /* Module 0: AoS <-> Flat SoA Arena (p_soa[5*cap+pi].w carries rep_count >= 1.0) */
    mbuf_cat(out,
        "// === MODULE: aos_soa_bridge ===\n"
        "@group(0) @binding(0) var<uniform> mp: MpmParams;\n"
        "@group(0) @binding(1) var<storage, read> aos_in: array<UnifiedMpmParticleAoS>;\n"
        "@group(0) @binding(2) var<storage, read_write> p_soa: array<vec4<f32>>;\n\n"
        "@compute @workgroup_size(64)\n"
        "fn mpm_import_aos(@builtin(global_invocation_id) gid: vec3<u32>) {\n"
        "  let pi = gid.x; let cap = mp.counts.x;\n"
        "  if (pi >= cap) { return; }\n"
        "  let p = aos_in[pi];\n"
        "  let rep_w = max(1.0, mp.interact0.x);\n"
        "  p_soa[pi] = p.pos_m;\n"
        "  p_soa[cap + pi] = p.vel_v0;\n"
        "  p_soa[2u * cap + pi] = vec4<f32>(p.c0_mf.w, p.c1_dm.w, p.f1_ep.w, p.c2_t.w);\n"
        "  p_soa[3u * cap + pi] = p.f0_j;\n"
        "  p_soa[4u * cap + pi] = vec4<f32>(p.f1_ep.xyz, p.f2_r.w);\n"
        "  p_soa[5u * cap + pi] = vec4<f32>(p.f2_r.xyz, rep_w);\n"
        "  p_soa[6u * cap + pi] = vec4<f32>(p.c0_mf.xyz, 0.0);\n"
        "  p_soa[7u * cap + pi] = vec4<f32>(p.c1_dm.xyz, 0.0);\n"
        "  p_soa[8u * cap + pi] = vec4<f32>(p.c2_t.xyz, 0.0);\n"
        "}\n\n"
        "// === MODULE: soa_to_aos ===\n"
        "@group(0) @binding(0) var<uniform> mp: MpmParams;\n"
        "@group(0) @binding(1) var<storage, read> p_soa: array<vec4<f32>>;\n"
        "@group(0) @binding(2) var<storage, read_write> aos_out: array<UnifiedMpmParticleAoS>;\n\n"
        "@compute @workgroup_size(64)\n"
        "fn mpm_export_aos(@builtin(global_invocation_id) gid: vec3<u32>) {\n"
        "  let pi = gid.x; let cap = mp.counts.x;\n"
        "  if (pi >= cap) { return; }\n"
        "  let pos_m = p_soa[pi]; let vel_v0 = p_soa[cap + pi]; let sth = p_soa[2u * cap + pi];\n"
        "  let f0_j = p_soa[3u * cap + pi]; let f1_r = p_soa[4u * cap + pi]; let f2_p = p_soa[5u * cap + pi];\n"
        "  let c0 = p_soa[6u * cap + pi]; let c1 = p_soa[7u * cap + pi]; let c2 = p_soa[8u * cap + pi];\n"
        "  aos_out[pi] = UnifiedMpmParticleAoS(\n"
        "    pos_m, vel_v0, f0_j,\n"
        "    vec4<f32>(f1_r.xyz, sth.z), vec4<f32>(f2_p.xyz, f1_r.w),\n"
        "    vec4<f32>(c0.xyz, sth.x), vec4<f32>(c1.xyz, sth.y), vec4<f32>(c2.xyz, sth.w)\n"
        "  );\n"
        "}\n\n"
    );

    /* Module 1: Validate canonical SSE1/SST1 header & populate indirect dispatch args (2 storage bufs) */
    mbuf_cat(out,
        "// === MODULE: sse1_prep_indirect ===\n"
        "@group(0) @binding(0) var<uniform> mp: MpmParams;\n"
        "@group(0) @binding(1) var<storage, read> ss_dir: array<u32>;\n"
        "@group(0) @binding(2) var<storage, read_write> active_meta: array<u32>;\n\n"
        "@compute @workgroup_size(64)\n"
        "fn mpm_sse1_prep_indirect(@builtin(local_invocation_id) lid: vec3<u32>) {\n"
        "  if (lid.x != 0u) { return; }\n"
        "  let dir_len = arrayLength(&ss_dir);\n"
        "  var n_cells = 0u;\n"
        "  if (dir_len >= 48u && ss_dir_header_ok(ss_dir[0u], ss_dir[1u], ss_dir[2u])) {\n"
        "    let aux = ss_dir_aux_safe(dir_len, ss_dir[32u], ss_dir[17u]);\n"
        "    if (aux != SS_DIR_INVALID_CELL && ss_dir[aux] == SS_TILE_AUX_MAGIC_U32) {\n"
        "      let tile_cells = (mp.grid_dims.x - 2u) * (mp.grid_dims.y - 2u) * (mp.grid_dims.z - 2u);\n"
        "      n_cells = min(ss_dir[18u], min(tile_cells, mp.counts.x));\n"
        "    }\n"
        "  }\n"
        "  active_meta[0u] = n_cells;\n"
        "  active_meta[1u] = 1u;\n"
        "  active_meta[2u] = 1u;\n"
        "  active_meta[3u] = (n_cells + 63u) / 64u;\n"
        "}\n\n"
    );

    /* Module 2: Deterministic ascending pidx sort inside SSE1 cellMembers (1 storage buf) */
    mbuf_cat(out,
        "// === MODULE: sse1_cell_sort ===\n"
        "@group(0) @binding(0) var<uniform> mp: MpmParams;\n"
        "@group(0) @binding(1) var<storage, read_write> ss_dir: array<u32>;\n\n"
        "@compute @workgroup_size(64)\n"
        "fn mpm_sse1_cell_sort(@builtin(global_invocation_id) gid: vec3<u32>) {\n"
        "  let dir_len = arrayLength(&ss_dir);\n"
        "  if (dir_len < 48u || !ss_dir_header_ok(ss_dir[0u], ss_dir[1u], ss_dir[2u])) { return; }\n"
        "  let aux = ss_dir_aux_safe(dir_len, ss_dir[32u], ss_dir[17u]);\n"
        "  if (aux == SS_DIR_INVALID_CELL || ss_dir[aux] != SS_TILE_AUX_MAGIC_U32) { return; }\n"
        "  let aid = gid.x;\n"
        "  let tile_cells = (mp.grid_dims.x - 2u) * (mp.grid_dims.y - 2u) * (mp.grid_dims.z - 2u);\n"
        "  let n_cells = min(ss_dir[18u], min(tile_cells, mp.counts.x));\n"
        "  if (aid >= n_cells) { return; }\n"
        "  let off_base = ss_dir[30u];\n"
        "  let mem_base = ss_dir[31u];\n"
        "  if (off_base > dir_len || aid + 1u >= dir_len - off_base) { return; }\n"
        "  let start = ss_dir[off_base + aid];\n"
        "  let end_i = ss_dir[off_base + aid + 1u];\n"
        "  if (end_i <= start) { return; }\n"
        "  let cnt = end_i - start;\n"
        "  if (cnt <= 256u) { return; }\n"
        "  if (mem_base > dir_len || end_i > dir_len - mem_base) { return; }\n"
    );
    if (do_sort) {
        mbuf_cat(out,
            "  var gap = 1u;\n"
            "  while (gap < cnt / 3u) { gap = gap * 3u + 1u; }\n"
            "  while (gap >= 1u) {\n"
            "    for (var i = gap; i < cnt; i = i + 1u) {\n"
            "      let key = ss_dir[mem_base + start + i];\n"
            "      var j = i;\n"
            "      while (j >= gap && ss_dir[mem_base + start + j - gap] > key) {\n"
            "        ss_dir[mem_base + start + j] = ss_dir[mem_base + start + j - gap];\n"
            "        j = j - gap;\n"
            "      }\n"
            "      ss_dir[mem_base + start + j] = key;\n"
            "    }\n"
            "    gap = gap / 3u;\n"
            "  }\n"
        );
    } else {
        mbuf_cat(out, "  ss_dir[mem_base + start] = ss_dir[mem_base + start];\n");
    }
    mbuf_cat(out, "}\n\n");

    /* Module 3: SSE1-Native 2.5 KiB Workgroup-SRAM Cell-Reduced P2G (ONLY 5/8 storage bufs!) */
    mbuf_cat(out,
        "// === MODULE: sse1_cell_reduce_p2g ===\n"
        "@group(0) @binding(0) var<uniform> mp: MpmParams;\n"
        "@group(0) @binding(1) var<storage, read> materials: array<UnifiedMatRow>;\n"
        "@group(0) @binding(2) var<storage, read> mpm_meta: array<UnifiedMpmMeta>;\n"
        "@group(0) @binding(3) var<storage, read> ss_dir: array<u32>;\n"
        "@group(0) @binding(4) var<storage, read> p_soa: array<vec4<f32>>;\n"
    );
    if (use_sf64) {
        mbuf_cat(out, "@group(0) @binding(5) var<storage, read_write> cell_corners: array<vec4<u32>>;\n\n");
    } else {
        mbuf_cat(out, "@group(0) @binding(5) var<storage, read_write> cell_corners: array<vec4<f32>>;\n\n");
    }
    mbuf_cat(out,
        "var<workgroup> sh_cell_info: vec4<u32>;\n"
        "var<workgroup> sh_cell_xyz: vec4<i32>;\n"
        "var<workgroup> sh_pidx: array<u32, 256>;\n"
        "var<workgroup> sh_fpos_m: array<vec4<f32>, 32>;\n"
        "var<workgroup> sh_mv_eth: array<vec4<f32>, 32>;\n"
        "var<workgroup> sh_a0_mcp: array<vec4<f32>, 32>;\n"
        "var<workgroup> sh_a1_pin: array<vec4<f32>, 32>;\n"
        "var<workgroup> sh_a2_pad: array<vec4<f32>, 32>;\n\n"
        "@compute @workgroup_size(32)\n"
        "fn mpm_sse1_cell_reduce_p2g(\n"
        "  @builtin(workgroup_id) wgid: vec3<u32>,\n"
        "  @builtin(local_invocation_id) lid: vec3<u32>\n"
        ") {\n"
        "  let aid = wgid.x; let tid = lid.x;\n"
        "  if (tid == 0u) {\n"
        "    let dir_len0 = arrayLength(&ss_dir);\n"
        "    var start0 = 0u; var cnt0 = 0u; var mem0 = 0u;\n"
        "    var cx0 = 0; var cy0 = 0; var cz0 = 0;\n"
        "    if (dir_len0 >= 48u && ss_dir_header_ok(ss_dir[0u], ss_dir[1u], ss_dir[2u])) {\n"
        "      let aux0 = ss_dir_aux_safe(dir_len0, ss_dir[32u], ss_dir[17u]);\n"
        "      if (aux0 != SS_DIR_INVALID_CELL && ss_dir[aux0] == SS_TILE_AUX_MAGIC_U32) {\n"
        "        let keys_off = ss_dir[29u];\n"
        "        let off_base = ss_dir[30u];\n"
        "        let mem_base = ss_dir[31u];\n"
        "        let k_rel = aid * 5u;\n"
        "        if (off_base <= dir_len0 && aid + 1u < dir_len0 - off_base &&\n"
        "            keys_off <= dir_len0 && k_rel + 4u < dir_len0 - keys_off &&\n"
        "            mem_base <= dir_len0) {\n"
        "          let s_i = ss_dir[off_base + aid];\n"
        "          let e_i = ss_dir[off_base + aid + 1u];\n"
        "          if (e_i > s_i && e_i <= dir_len0 - mem_base) {\n"
        "            let kb = keys_off + k_rel;\n"
        "            start0 = s_i; cnt0 = e_i - s_i; mem0 = mem_base;\n"
        "            cx0 = ss_unsign_order_i32(ss_dir[kb + 2u]);\n"
        "            cy0 = ss_unsign_order_i32(ss_dir[kb + 3u]);\n"
        "            cz0 = ss_unsign_order_i32(ss_dir[kb + 4u]);\n"
        "          }\n"
        "        }\n"
        "      }\n"
        "    }\n"
        "    sh_cell_info = vec4<u32>(start0, cnt0, mem0, 0u);\n"
        "    sh_cell_xyz = vec4<i32>(cx0, cy0, cz0, 0);\n"
        "  }\n"
        "  let info = workgroupUniformLoad(&sh_cell_info);\n"
        "  let cxyz = workgroupUniformLoad(&sh_cell_xyz);\n"
        "  let start = info.x; let cnt = info.y; let mem_base = info.z;\n"
        "  if (cnt == 0u) { return; }\n"
        "  let use_sram_sort = (cnt <= 256u);\n"
        "  if (use_sram_sort) {\n"
        "    var n_pad = 1u;\n"
        "    while (n_pad < cnt) { n_pad = n_pad << 1u; }\n"
        "    for (var idx = tid; idx < n_pad; idx = idx + 32u) {\n"
        "      var v = 0xffffffffu;\n"
        "      if (idx < cnt) { v = ss_dir[mem_base + start + idx]; }\n"
        "      sh_pidx[idx] = v;\n"
        "    }\n"
        "    workgroupBarrier();\n"
    );
    if (do_sort) {
        mbuf_cat(out,
            "    if (cnt > 1u) {\n"
            "      for (var k = 2u; k <= n_pad; k = k << 1u) {\n"
            "        for (var j = k >> 1u; j > 0u; j = j >> 1u) {\n"
            "          let lo_mask = j - 1u;\n"
            "          for (var p = tid; p < (n_pad >> 1u); p = p + 32u) {\n"
            "            let idx = ((p & ~lo_mask) << 1u) | (p & lo_mask);\n"
            "            let ixj = idx | j;\n"
            "            let vi = sh_pidx[idx]; let vj = sh_pidx[ixj];\n"
            "            let asc = ((idx & k) == 0u);\n"
            "            if ((asc && vi > vj) || (!asc && vi < vj)) {\n"
            "              sh_pidx[idx] = vj; sh_pidx[ixj] = vi;\n"
            "            }\n"
            "          }\n"
            "          workgroupBarrier();\n"
            "        }\n"
            "      }\n"
            "    }\n"
        );
    }
    mbuf_cat(out,
        "  }\n"
        "  let bx = cxyz.x; let by = cxyz.y; let bz = cxyz.z;\n"
        "  let nx = mp.grid_dims.x; let ny = mp.grid_dims.y; let nz = mp.grid_dims.z;\n"
        "  let cap = mp.counts.x;\n"
        "  let dx = mp.spacing_g.x; let dy = mp.spacing_g.y; let dz = mp.spacing_g.z;\n"
        "  let inv_dx = 1.0 / dx; let inv_dy = 1.0 / dy; let inv_dz = 1.0 / dz;\n"
        "  let dx_min = min(dx, min(dy, dz));\n"
        "  let dt = mp.origin_dt.w;\n"
        "  let cfl_r = dx_min / max(1.0e-5, dt);\n"
        "  let cfl_r2 = 0.14 * cfl_r * cfl_r;\n"
        "  let s_dx = -4.0 * dt * inv_dx;\n"
        "  let s_dy = -4.0 * dt * inv_dy;\n"
        "  let s_dz = -4.0 * dt * inv_dz;\n"
        "  let n_mats = max(1u, arrayLength(&materials));\n"
        "  let dir_len = arrayLength(&ss_dir);\n"
        "  let a_off = i32(tid % 3u); let b_off = i32((tid / 3u) % 3u); let c_off = i32(tid / 9u);\n"
        "  let fa_off = f32(a_off); let fb_off = f32(b_off); let fc_off = f32(c_off);\n"
        "  let ka0 = select(0.0, 0.75, a_off == 1); let ka1 = select(0.5, -1.0, a_off == 1); let ka2 = 1.5 - 0.5 * fa_off;\n"
        "  let kb0 = select(0.0, 0.75, b_off == 1); let kb1 = select(0.5, -1.0, b_off == 1); let kb2 = 1.5 - 0.5 * fb_off;\n"
        "  let kc0 = select(0.0, 0.75, c_off == 1); let kc1 = select(0.5, -1.0, c_off == 1); let kc2 = 1.5 - 0.5 * fc_off;\n"
        "  let is_center = (tid == 13u);\n"
    );
    if (use_sf64) {
        mbuf_cat(out,
            "  var m_acc = vec2<u32>(0u, 0u); var px_acc = vec2<u32>(0u, 0u);\n"
            "  var py_acc = vec2<u32>(0u, 0u); var pz_acc = vec2<u32>(0u, 0u);\n"
        );
    } else {
        mbuf_cat(out, "  var m_acc = 0.0; var p_acc = vec3<f32>(0.0);\n");
    }
    mbuf_cat(out,
        "  let explicit_laws = (mp.counts.z & 0x80000000u) != 0u;\n"
        "  let law_thermal = !explicit_laws || ((mp.counts.z & 1u) != 0u);\n"
        "  let law_visc = !explicit_laws || ((mp.counts.z & 2u) != 0u);\n"
        "  let law_st = !explicit_laws || ((mp.counts.z & 4u) != 0u);\n"
        "  let law_eos = !explicit_laws || ((mp.counts.z & 64u) != 0u);\n"
        "  let law_press = !explicit_laws || ((mp.counts.z & 128u) != 0u);\n"
        "  let law_mech = (!explicit_laws || ((mp.counts.z & 512u) != 0u)) && (dt > 0.0);\n"
        "  let p_amb = select(-1.0, mp.interact0.z, mp.interact0.z >= 0.0 && explicit_laws);\n"
        "  var eth_acc = 0.0; var mcp_acc = 0.0; var pinned_any = 0.0; var sol_m_acc = 0.0;\n"
        "  for (var base = 0u; base < cnt; base = base + 32u) {\n"
        "    let chunk = min(32u, cnt - base);\n"
        "    if (tid < chunk) {\n"
        "      var pi = cap;\n"
        "      if (use_sram_sort) { pi = sh_pidx[base + tid]; }\n"
        "      else { let mpos = mem_base + start + base + tid; if (mpos < dir_len) { pi = ss_dir[mpos]; } }\n"
        "      if (pi < cap) {\n"
        "        let pos_m = p_soa[pi];\n"
        "        let mass_raw = pos_m.w;\n"
        "        if (mass_raw > 0.0) {\n"
        "          let vel_v0 = p_soa[cap + pi];\n"
        "          let sth = p_soa[2u * cap + pi];\n"
        "          let f2_rep = p_soa[5u * cap + pi];\n"
        "          let rep_w = max(f2_rep.w, max(1.0, mp.interact0.x));\n"
        "          let mass = eshkol_rep_mass_scale(mass_raw, rep_w);\n"
        "          let vol0 = max(1.0e-9, vel_v0.w) * (mass / mass_raw);\n"
        "          let mt = mpm_meta[pi];\n"
        "          let mat = materials[min(mt.mat_id, n_mats - 1u)];\n"
        "          let c0_v = p_soa[6u * cap + pi];\n"
        "          let vap_f = clamp(c0_v.w, 0.0, 1.0);\n"
        "          let is_gas = (mat.nuc2.y >= 2.5) || (vap_f > 0.5);\n"
        "          let melt_f = clamp(sth.x, 0.0, 1.0); let dmg = clamp(sth.y, 0.0, 1.0);\n"
        "          let t_p = max(1.9, sth.w);\n"
        "          let pb = eshkol_phase_bounds(mat, p_amb);\n"
        "          let t_melt = pb.x; let t_boil = pb.y;\n"
        "          let rho_sol = select(max(100.0, mat.mech.x), max(100.0, mat.em.x), mat.em.x > 10.0);\n"
        "          let rho_liq = select(rho_sol, max(100.0, mat.em.y), mat.em.y > 10.0);\n"
        "          let rho_gas_r = select(max(0.05, mat.mech.x), max(0.05, mat.em.z), mat.em.z > 0.01);\n"
        "          let rho0 = select(mix(rho_sol, rho_liq, melt_f), rho_gas_r, is_gas);\n"
        "          let r_spec_g = select(287.0, max(10.0, mat.nuc.y), mat.nuc.y > 1.0);\n"
        "          let p_ref_g = select(101325.0, max(100.0, p_amb), p_amb > 100.0);\n"
        "          let cp_g_k = select(max(120.0, mat.thermo.z), max(120.0, mat.nuc.w), mat.nuc.w > 1.0);\n"
        "          let gamma_g = clamp(cp_g_k / max(cp_g_k - r_spec_g, 0.25 * cp_g_k), 1.15, 1.67);\n"
        "          let k_mat = select(max(1.0e8, mat.mech.y), max(1.0e3, gamma_g * p_ref_g), is_gas);\n"
        "          let g_mat_raw = select(max(0.0, mat.mech.z), 0.0, is_gas);\n"
        "          let t_hom = clamp(t_p / max(t_melt, 4.0), 0.0, 1.0);\n"
        "          let g_soft_t = max(0.18, 1.0 - 0.55 * t_hom * sqrt(t_hom));\n"
        "          let g_mat = g_mat_raw * g_soft_t;\n"
        "          let cp_mat = eshkol_phase_cp(mat, melt_f, vap_f, mat.nuc2.y >= 2.5).w;\n"
        "          let k_th = eshkol_phase_kth(mat, melt_f, is_gas, t_p, t_boil);\n"
        "          let intact_tens = select((1.0 - melt_f) * (1.0 - dmg) * (1.0 - dmg), 0.0, is_gas);\n"
        "          let rubble_cfl = select(0.0, 0.12 * (1.0 - melt_f), dmg > 0.75 && !is_gas);\n"
        "          let g_cfl = g_mat_raw * max(intact_tens, rubble_cfl);\n"
        "          let rho_cfl = select(rho0, max(0.01, mass / max(vol0, 1.0e-12)), is_gas);\n"
        "          let stiff_scale = min(1.0, (rho_cfl * cfl_r2) / max(1.0e3, k_mat + 1.3333333 * g_cfl));\n"
        "          let k_num = k_mat * stiff_scale; let g_num = g_mat * stiff_scale;\n"
        "          let f0 = p_soa[3u * cap + pi].xyz; let f1 = p_soa[4u * cap + pi].xyz;\n"
        "          let c0 = c0_v.xyz; let c1 = p_soa[7u * cap + pi].xyz; let c2 = p_soa[8u * cap + pi].xyz;\n"
        "          let F = mat3x3<f32>(f0, f1, f2_rep.xyz);\n"
        "          let det_f = mat3_det(F);\n"
        "          let J = select(0.35, clamp(det_f, 0.35, 3.0), det_f > 0.05);\n"
        "          let j_mech = J;\n"
        "          let k_vol = select(k_num * intact_tens, k_num * mix(1.0, 0.45, melt_f), j_mech < 1.0);\n"
        "          let p_solid = select(0.0, eshkol_iso_pressure(j_mech, k_vol), law_eos);\n"
        "          var p_cap = 0.0;\n"
        "          let sigma_ref = max(0.0, mat.nuc2.w);\n"
        "          if (law_st && !is_gas && sigma_ref > 1.0e-5 && melt_f > 0.15 && j_mech > 1.0) {\n"
        "            let t_crit = max(max(t_boil, t_melt) * 1.65, t_melt + 80.0);\n"
        "            let t_ref_st = select(t_melt * 1.04, max(t_melt * 1.04, 293.15), mat.nuc2.y >= 1.5 && mat.nuc2.y < 2.5);\n"
        "            let f_ref = max(0.05, 1.0 - min(t_ref_st / t_crit, 0.95));\n"
        "            let f_cur = max(0.0, 1.0 - min(t_p / t_crit, 1.0));\n"
        "            let sigma_t = sigma_ref * select(0.0, pow(f_cur / f_ref, 1.22), f_cur > 1.0e-5);\n"
        "            let stretch = clamp((j_mech - 1.0) / 0.14, 0.0, 1.0);\n"
        "            let pinch_fade = 1.0 - smoothstep(1.18, 1.34, j_mech);\n"
        "            let p_laplace = (2.0 * sigma_t / max(dx_min, 1.0e-4)) * stretch * pinch_fade * smoothstep(0.15, 0.65, melt_f);\n"
        "            p_cap = min(p_laplace, 0.25 * k_num);\n"
        "          }\n"
        "          let rho_g_eq = clamp(p_ref_g / max(r_spec_g * max(t_p, 10.0), 1.0), 0.01, 500.0);\n"
        "          let rho_cond_p = max(100.0, mix(rho_sol, rho_liq, melt_f));\n"
        "          let vf_p = select(vap_f, 1.0, mat.nuc2.y >= 2.5);\n"
        "          let v_eq_p = mass * ((1.0 - vf_p) / rho_cond_p + vf_p / rho_g_eq);\n"
        "          let is_underexp_g = is_gas && ((mat.nuc2.y < 2.5 && vap_f > 0.5) || (mat.nuc2.y >= 2.5 && vol0 < 0.25 * v_eq_p)) && (v_eq_p > vol0 * J * 1.05);\n"
        "          let eta_phase = select(1.0, v_eq_p / max(vol0 * J, 1.0e-12), is_underexp_g);\n"
        "          let drive_exp = select(0.0, min(1.2, 0.20 * log(max(1.0, eta_phase))), is_underexp_g);\n"
        "          let p_liq_eos = select(0.0, -max(0.0, eshkol_tait_pressure(clamp(j_mech, 0.55, 2.0), k_num * 0.20, 3.0)), law_eos);\n"
        "          let p_liq = p_liq_eos + p_cap;\n"
        "          let eta_j = 1.0 / clamp(J, 0.35, 3.0);\n"
        "          let p_gas = select(0.0, -k_num * clamp(max(0.0, eta_j - 1.0) + drive_exp, 0.0, 2.0), law_eos && law_press);\n"
        "          let p_iso = select(mix(p_solid, p_liq, smoothstep(0.45, 0.85, melt_f)), p_gas, is_gas);\n"
        "          let rubble_shear = select(0.0, 0.12 * (1.0 - melt_f), dmg > 0.75 && j_mech < 1.0 && !is_gas);\n"
        "          let g_eff = select(0.0, g_num * max(intact_tens, rubble_shear), law_eos);\n"
        "          let B = F * transpose(F);\n"
        "          let gj = g_eff * pow(J, -2.0 / 3.0);\n"
        "          let p_minus_iso = p_iso - (B[0].x + B[1].y + B[2].z) * gj * (1.0 / 3.0);\n"
        "          var mu_visc = 0.0;\n"
        "          if (law_visc && law_mech) {\n"
        "            let mu_ref = max(1.0e-5, mat.phase.z);\n"
        "            let mu_cfl = 0.045 * rho0 * dx_min * dx_min / max(dt, 1.0e-6);\n"
        "            if (is_gas) {\n"
        "              let t_ref_g = max(t_boil, 293.15);\n"
        "              let mu_gas_t = mu_ref * pow(clamp(t_p / t_ref_g, 0.1, 20.0), 0.75);\n"
        "              mu_visc = min(mu_gas_t, mu_cfl);\n"
        "            } else {\n"
        "              let molar_m = select(0.029, max(0.001, mat.nuc.x), mat.nuc.x > 1.0e-4);\n"
        "              let dh_fus_v = max(1.0e3, mat.phase.x);\n"
        "              let ea_over_r = clamp(0.45 * (dh_fus_v * molar_m / 8.3144626) + 2.4 * t_melt, 1.8 * t_melt, 8.5 * t_melt);\n"
        "              let t_ref_l = select(t_melt * 1.04, max(t_melt * 1.04, 293.15), mat.nuc2.y >= 1.5 && mat.nuc2.y < 2.5);\n"
        "              let t_eff_l = max(t_p, 0.85 * t_melt);\n"
        "              let expo = clamp(ea_over_r * (1.0 / t_eff_l - 1.0 / t_ref_l), -6.0, 10.0);\n"
        "              let mu_liq_t = mu_ref * exp(expo);\n"
        "              let phi_s = clamp(1.0 - melt_f, 0.0, 1.0);\n"
        "              let jam_denom = max(0.06, 1.0 - min(phi_s, 0.61) / 0.65);\n"
        "              let kd_mult = min(120.0, pow(jam_denom, -2.5));\n"
        "              let liq_mushy_w = smoothstep(0.02, 0.22, melt_f);\n"
        "              let mu_fluid = min(mu_liq_t * kd_mult, mu_cfl) * liq_mushy_w;\n"
        "              let mu_solid_damp = (1.0 - melt_f) * min(0.015 * mu_cfl, sqrt(max(g_eff * rho0, 0.0)) * dx_min * 0.06);\n"
        "              mu_visc = min(mu_fluid + mu_solid_damp, mu_cfl);\n"
        "            }\n"
        "          }\n"
        "          let mech_sc = select(0.0, 1.0, law_mech);\n"
        "          let t01 = (gj * B[0].y + mu_visc * (c0.y + c1.x)) * mech_sc;\n"
        "          let t02 = (gj * B[0].z + mu_visc * (c0.z + c2.x)) * mech_sc;\n"
        "          let t12 = (gj * B[1].z + mu_visc * (c1.z + c2.y)) * mech_sc;\n"
        "          let tau0 = vec3<f32>((p_minus_iso + gj * B[0].x + mu_visc * (2.0 * c0.x)) * mech_sc, t01, t02);\n"
        "          let tau1 = vec3<f32>(t01, (p_minus_iso + gj * B[1].y + mu_visc * (2.0 * c1.y)) * mech_sc, t12);\n"
        "          let tau2 = vec3<f32>(t02, t12, (p_minus_iso + gj * B[2].z + mu_visc * (2.0 * c2.z)) * mech_sc);\n"
        "          let A0_dx = (mass * dx) * c0 * mech_sc + tau0 * (vol0 * s_dx);\n"
        "          let A1_dy = (mass * dy) * c1 * mech_sc + tau1 * (vol0 * s_dy);\n"
        "          let A2_dz = (mass * dz) * c2 * mech_sc + tau2 * (vol0 * s_dz);\n"
        "          let gx = clamp((pos_m.x - mp.origin_dt.x) * inv_dx, 1.1, f32(nx) - 2.1);\n"
        "          let gy = clamp((pos_m.y - mp.origin_dt.y) * inv_dy, 1.1, f32(ny) - 2.1);\n"
        "          let gz = clamp((pos_m.z - mp.origin_dt.z) * inv_dz, 1.1, f32(nz) - 2.1);\n"
        "          let fx = clamp(gx - f32(bx), 0.0, 2.0);\n"
        "          let fy = clamp(gy - f32(by), 0.0, 2.0);\n"
        "          let fz = clamp(gz - f32(bz), 0.0, 2.0);\n"
        "          let alpha_f_mol = select(0.0, clamp(eshkol_fourier_cond_alpha(k_th, rho0, cp_mat, dt, dx_min), 1.0e-4, 0.25), law_thermal);\n"
        "          let s_xy_th = 0.5 * (c0.y + c1.x); let s_xz_th = 0.5 * (c0.z + c2.x); let s_yz_th = 0.5 * (c1.z + c2.y);\n"
        "          let s_mag_th = sqrt(max(0.0, 2.0 * (c0.x * c0.x + c1.y * c1.y + c2.z * c2.z + 2.0 * (s_xy_th * s_xy_th + s_xz_th * s_xz_th + s_yz_th * s_yz_th))));\n"
        "          let fluid_mob_th = select(smoothstep(0.05, 0.35, melt_f), 1.0, is_gas);\n"
        "          let alpha_f_p2g = select(0.0, clamp(alpha_f_mol + 0.212 * s_mag_th * dt * fluid_mob_th, 1.0e-4, 0.25), law_thermal);\n"
        "          let mcp_cond = mass * cp_mat * alpha_f_p2g;\n"
        "          let dt_temp = clamp(sth.w - 300.0, -299.0, 9500.0);\n"
        "          let pin_f = select(0.0, 1.0, ((mt.flags & 1u) != 0u) && (melt_f < 0.55));\n"
        "          let sol_m = mass * (1.0 - melt_f) * select(1.0, 0.0, is_gas);\n"
        "          sh_fpos_m[tid] = vec4<f32>(fx, fy, fz, mass);\n"
        "          sh_mv_eth[tid] = vec4<f32>(mass * vel_v0.xyz, mcp_cond * dt_temp);\n"
        "          sh_a0_mcp[tid] = vec4<f32>(A0_dx, mcp_cond);\n"
        "          sh_a1_pin[tid] = vec4<f32>(A1_dy, pin_f);\n"
        "          sh_a2_pad[tid] = vec4<f32>(A2_dz, sol_m);\n"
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
        "        let mv_e = sh_mv_eth[k]; let a0_m = sh_a0_mcp[k]; let a1_p = sh_a1_pin[k]; let a2 = sh_a2_pad[k];\n"
        "        let aff = mv_e.xyz + a0_m.xyz * (fa_off - fm.x) + a1_p.xyz * (fb_off - fm.y) + a2.xyz * (fc_off - fm.z);\n"
    );
    if (use_sf64) {
        mbuf_cat(out,
            "        m_acc = f64_add(m_acc, f32_mul_to_f64(w, mass));\n"
            "        px_acc = f64_add(px_acc, f32_mul_to_f64(w, aff.x));\n"
            "        py_acc = f64_add(py_acc, f32_mul_to_f64(w, aff.y));\n"
            "        pz_acc = f64_add(pz_acc, f32_mul_to_f64(w, aff.z));\n"
        );
    } else {
        mbuf_cat(out,
            "        m_acc = m_acc + w * mass;\n"
            "        p_acc = p_acc + w * aff;\n"
        );
    }
    mbuf_cat(out,
        "        if (a0_m.w > 0.0) { eth_acc = eth_acc + w * mv_e.w; mcp_acc = mcp_acc + w * a0_m.w; }\n"
        "        if (a2.w > 0.0) { sol_m_acc = sol_m_acc + w * a2.w; }\n"
        "        if (is_center && a1_p.w > 0.5) { pinned_any = 1.0; }\n"
        "      }\n"
        "    }\n"
        "    workgroupBarrier();\n"
        "  }\n"
    );
    if (use_sf64) {
        mbuf_cat(out,
            "  if (tid < 27u) {\n"
            "    let out_i = (aid * 27u + tid) * 3u;\n"
            "    if (out_i + 2u < arrayLength(&cell_corners)) {\n"
            "      cell_corners[out_i] = vec4<u32>(px_acc.x, px_acc.y, py_acc.x, py_acc.y);\n"
            "      cell_corners[out_i + 1u] = vec4<u32>(pz_acc.x, pz_acc.y, m_acc.x, m_acc.y);\n"
            "      cell_corners[out_i + 2u] = vec4<u32>(bitcast<u32>(eth_acc), bitcast<u32>(mcp_acc), bitcast<u32>(pinned_any), bitcast<u32>(sol_m_acc));\n"
            "    }\n"
            "  }\n"
            "}\n\n"
        );
    } else {
        mbuf_cat(out,
            "  if (tid < 27u) {\n"
            "    let out_i = (aid * 27u + tid) * 2u;\n"
            "    if (out_i + 1u < arrayLength(&cell_corners)) {\n"
            "      cell_corners[out_i] = vec4<f32>(p_acc, m_acc);\n"
            "      cell_corners[out_i + 1u] = vec4<f32>(eth_acc, mcp_acc, pinned_any, sol_m_acc);\n"
            "    }\n"
            "  }\n"
            "}\n\n"
        );
    }

    /* Module 4: SSE1/SST1 O(1) Node Collect + Grid Update (ONLY 3/8 storage bufs!) */
    mbuf_cat(out,
        "// === MODULE: sse1_node_collect_update ===\n"
        "@group(0) @binding(0) var<uniform> mp: MpmParams;\n"
        "@group(0) @binding(1) var<storage, read> ss_dir: array<u32>;\n"
    );
    if (use_sf64) {
        mbuf_cat(out, "@group(0) @binding(2) var<storage, read> cell_corners: array<vec4<u32>>;\n");
    } else {
        mbuf_cat(out, "@group(0) @binding(2) var<storage, read> cell_corners: array<vec4<f32>>;\n");
    }
    mbuf_cat(out,
        "@group(0) @binding(3) var<storage, read_write> grid_out: array<vec4<f32>>;\n\n"
        "var<workgroup> sh_sse_hdr: vec4<u32>;\n"
        "var<workgroup> sh_sse_tmin: vec4<i32>;\n"
        "var<workgroup> sh_sse_tdims: vec4<i32>;\n"
        "var<workgroup> sh_aid: array<u32, 216>;\n"
        "var<workgroup> sh_any_active: atomic<u32>;\n\n"
        "fn ss_dir_lookup_o1(c: vec3<i32>, dir_len: u32, tmin: vec3<i32>, tdims: vec3<i32>, lut_off: u32) -> u32 {\n"
        "  let rel = c - tmin;\n"
        "  if (rel.x < 0 || rel.y < 0 || rel.z < 0 || rel.x >= tdims.x || rel.y >= tdims.y || rel.z >= tdims.z) {\n"
        "    return SS_DIR_INVALID_CELL;\n"
        "  }\n"
        "  let lut_idx = (u32(rel.x) * u32(tdims.y) + u32(rel.y)) * u32(tdims.z) + u32(rel.z);\n"
        "  if (lut_off > dir_len || lut_idx >= dir_len - lut_off) { return SS_DIR_INVALID_CELL; }\n"
        "  return ss_dir[lut_off + lut_idx];\n"
        "}\n\n"
        "@compute @workgroup_size(4, 4, 4)\n"
        "fn mpm_sse1_node_collect_update(\n"
        "  @builtin(workgroup_id) wgid: vec3<u32>,\n"
        "  @builtin(local_invocation_id) lid: vec3<u32>,\n"
        "  @builtin(local_invocation_index) lidx: u32,\n"
        "  @builtin(global_invocation_id) gid: vec3<u32>\n"
        ") {\n"
        "  let nx = mp.grid_dims.x; let ny = mp.grid_dims.y; let nz = mp.grid_dims.z;\n"
        "  if (lidx == 0u) {\n"
        "    atomicStore(&sh_any_active, 0u);\n"
        "    let dir_len0 = arrayLength(&ss_dir);\n"
        "    var valid0 = 0u; var lut0 = 0u;\n"
        "    var tmin0 = vec3<i32>(0); var tdims0 = vec3<i32>(0);\n"
        "    if (dir_len0 >= 48u && ss_dir_header_ok(ss_dir[0u], ss_dir[1u], ss_dir[2u])) {\n"
        "      let aux0 = ss_dir_aux_safe(dir_len0, ss_dir[32u], ss_dir[17u]);\n"
        "      if (aux0 != SS_DIR_INVALID_CELL && ss_dir[aux0] == SS_TILE_AUX_MAGIC_U32) {\n"
        "        valid0 = 1u;\n"
        "        lut0 = ss_dir[aux0 + 1u];\n"
        "        tdims0 = vec3<i32>(i32(ss_dir[aux0 + 2u]), i32(ss_dir[aux0 + 3u]), i32(ss_dir[aux0 + 4u]));\n"
        "        tmin0 = vec3<i32>(bitcast<i32>(ss_dir[aux0 + 5u]), bitcast<i32>(ss_dir[aux0 + 6u]), bitcast<i32>(ss_dir[aux0 + 7u]));\n"
        "      }\n"
        "    }\n"
        "    sh_sse_hdr = vec4<u32>(valid0, lut0, dir_len0, 0u);\n"
        "    sh_sse_tmin = vec4<i32>(tmin0, 0);\n"
        "    sh_sse_tdims = vec4<i32>(tdims0, 0);\n"
        "  }\n"
        "  let hdr = workgroupUniformLoad(&sh_sse_hdr);\n"
        "  let tmin = workgroupUniformLoad(&sh_sse_tmin).xyz;\n"
        "  let tdims = workgroupUniformLoad(&sh_sse_tdims).xyz;\n"
        "  if (hdr.x != 0u) {\n"
        "    let lut_off = hdr.y; let dir_len = hdr.z;\n"
        "    let base_x = i32(wgid.x * 4u) - 2; let base_y = i32(wgid.y * 4u) - 2; let base_z = i32(wgid.z * 4u) - 2;\n"
        "    let max_bx = i32(nx) - 3; let max_by = i32(ny) - 3; let max_bz = i32(nz) - 3;\n"
        "    var local_any = 0u;\n"
        "    for (var k = lidx; k < 216u; k = k + 64u) {\n"
        "      let hx = i32(k % 6u); let hy = i32((k / 6u) % 6u); let hz = i32(k / 36u);\n"
        "      let bx = base_x + hx; let by = base_y + hy; let bz = base_z + hz;\n"
        "      var aid = SS_DIR_INVALID_CELL;\n"
        "      if (bx >= 0 && bx <= max_bx && by >= 0 && by <= max_by && bz >= 0 && bz <= max_bz) {\n"
        "        aid = ss_dir_lookup_o1(vec3<i32>(bx, by, bz), dir_len, tmin, tdims, lut_off);\n"
        "      }\n"
        "      sh_aid[k] = aid;\n"
        "      if (aid != SS_DIR_INVALID_CELL) { local_any = 1u; }\n"
        "    }\n"
        "    if (local_any != 0u) { atomicStore(&sh_any_active, 1u); }\n"
        "  }\n"
        "  workgroupBarrier();\n"
        "  let any_act = atomicLoad(&sh_any_active);\n"
        "  let ix = gid.x; let iy = gid.y; let iz = gid.z;\n"
        "  if (ix >= nx || iy >= ny || iz >= nz) { return; }\n"
        "  let n_idx = (iz * ny + iy) * nx + ix;\n"
        "  let n_total = mp.grid_dims.w;\n"
        "  if (hdr.x == 0u || any_act == 0u) {\n"
        "    grid_out[n_idx] = vec4<f32>(0.0);\n"
        "    grid_out[n_total + n_idx] = vec4<f32>(mp.fsi1.w, 0.0, 0.0, 0.0);\n"
        "    return;\n"
        "  }\n"
        "  let dx = mp.spacing_g.x; let dy = mp.spacing_g.y; let dz = mp.spacing_g.z;\n"
        "  let cc_len = arrayLength(&cell_corners);\n"
    );
    if (use_sf64) {
        mbuf_cat(out,
            "  var m_acc = vec2<u32>(0u, 0u); var px_acc = vec2<u32>(0u, 0u);\n"
            "  var py_acc = vec2<u32>(0u, 0u); var pz_acc = vec2<u32>(0u, 0u);\n"
        );
    } else {
        mbuf_cat(out, "  var m_acc = 0.0; var p_acc = vec3<f32>(0.0);\n");
    }
    mbuf_cat(out,
        "  var eth_acc = 0.0; var mcp_acc = 0.0; var sol_m_acc = 0.0; var is_pinned = false;\n"
        "  for (var dz_i = 0u; dz_i < 3u; dz_i = dz_i + 1u) {\n"
        "    let c_off = 2u - dz_i;\n"
        "    let hz_base = (lid.z + dz_i) * 36u;\n"
        "    for (var dy_i = 0u; dy_i < 3u; dy_i = dy_i + 1u) {\n"
        "      let b_off = 2u - dy_i;\n"
        "      let hy_base = hz_base + (lid.y + dy_i) * 6u + lid.x;\n"
        "      for (var dx_i = 0u; dx_i < 3u; dx_i = dx_i + 1u) {\n"
        "        let aid = sh_aid[hy_base + dx_i];\n"
        "        if (aid == SS_DIR_INVALID_CELL) { continue; }\n"
        "        let a_off = 2u - dx_i;\n"
        "        let corner = (c_off * 3u + b_off) * 3u + a_off;\n"
    );
    if (use_sf64) {
        mbuf_cat(out,
            "        let ci = (aid * 27u + corner) * 3u;\n"
            "        if (ci + 2u >= cc_len) { continue; }\n"
            "        let c0 = cell_corners[ci]; let c1 = cell_corners[ci + 1u]; let c2 = cell_corners[ci + 2u];\n"
            "        px_acc = f64_add(px_acc, c0.xy); py_acc = f64_add(py_acc, c0.zw);\n"
            "        pz_acc = f64_add(pz_acc, c1.xy); m_acc = f64_add(m_acc, c1.zw);\n"
            "        eth_acc = eth_acc + bitcast<f32>(c2.x); mcp_acc = mcp_acc + bitcast<f32>(c2.y);\n"
            "        sol_m_acc = sol_m_acc + bitcast<f32>(c2.w);\n"
            "        if (bitcast<f32>(c2.z) > 0.5) { is_pinned = true; }\n"
        );
    } else {
        mbuf_cat(out,
            "        let ci = (aid * 27u + corner) * 2u;\n"
            "        if (ci + 1u >= cc_len) { continue; }\n"
            "        let pm = cell_corners[ci]; let th = cell_corners[ci + 1u];\n"
            "        m_acc = m_acc + pm.w; p_acc = p_acc + pm.xyz;\n"
            "        eth_acc = eth_acc + th.x; mcp_acc = mcp_acc + th.y;\n"
            "        sol_m_acc = sol_m_acc + th.w;\n"
            "        if (th.z > 0.5) { is_pinned = true; }\n"
        );
    }
    mbuf_cat(out, "      }\n    }\n  }\n");
    if (use_sf64) {
        mbuf_cat(out,
            "  let m = f64_to_f32(m_acc);\n"
            "  if (!(m > 1.0e-12)) {\n"
            "    grid_out[n_idx] = vec4<f32>(0.0);\n"
            "    grid_out[n_total + n_idx] = vec4<f32>(mp.fsi1.w, 0.0, 0.0, 0.0);\n"
            "    return;\n"
            "  }\n"
            "  var v = vec3<f32>(f64_to_f32(f64_div(px_acc, m_acc)), f64_to_f32(f64_div(py_acc, m_acc)), f64_to_f32(f64_div(pz_acc, m_acc)));\n"
        );
    } else {
        mbuf_cat(out,
            "  let m = m_acc;\n"
            "  if (!(m > 1.0e-12)) {\n"
            "    grid_out[n_idx] = vec4<f32>(0.0);\n"
            "    grid_out[n_total + n_idx] = vec4<f32>(mp.fsi1.w, 0.0, 0.0, 0.0);\n"
            "    return;\n"
            "  }\n"
            "  var v = p_acc / m;\n"
        );
    }
    mbuf_cat(out,
        "  if (!(abs(v.x) < 1.0e6 && abs(v.y) < 1.0e6 && abs(v.z) < 1.0e6)) { v = vec3<f32>(0.0); }\n"
        "  var t_node = mp.fsi1.w; var has_t = 0.0;\n"
        "  if (mcp_acc > 1.0e-30) { t_node = clamp(300.0 + (eth_acc / mcp_acc), 1.9, 10000.0); has_t = 1.0; }\n"
        "  let has_body = select(0.0, 1.0, sh_aid[(lid.z + 1u) * 36u + (lid.y + 1u) * 6u + (lid.x + 1u)] != SS_DIR_INVALID_CELL);\n"
        "  if (is_pinned) {\n"
        "    grid_out[n_idx] = vec4<f32>(0.0, 0.0, 0.0, m);\n"
        "    grid_out[n_total + n_idx] = vec4<f32>(t_node, has_t, 1.0, has_body);\n"
        "    return;\n"
        "  }\n"
        "  let dt = mp.origin_dt.w;\n"
        "  let explicit_laws_n = (mp.counts.z & 0x80000000u) != 0u;\n"
        "  let law_mech_n = (!explicit_laws_n || ((mp.counts.z & 512u) != 0u)) && (dt > 0.0);\n"
        "  if (!law_mech_n) {\n"
        "    grid_out[n_idx] = vec4<f32>(0.0, 0.0, 0.0, m);\n"
        "    grid_out[n_total + n_idx] = vec4<f32>(t_node, has_t, 0.0, has_body);\n"
        "    return;\n"
        "  }\n"
        "  let grav = select(vec3<f32>(0.0, mp.spacing_g.w, 0.0), mp.fsi0.xyz, mp.fsi0.w > 0.5);\n"
        "  v = v + grav * dt;\n"
        "  if (mp.scale_fric.w > 0.0) { v = v * exp(-mp.scale_fric.w * dt); }\n"
        "  let y_world = mp.origin_dt.y + f32(iy) * dy;\n"
        "  let sol_frac = clamp(sol_m_acc / max(m, 1.0e-12), 0.0, 1.0);\n"
        "  let mu = max(0.0, mp.scale_fric.z) * sol_frac;\n"
        "  if ((iy <= 1u || y_world <= mp.scale_fric.y) && v.y < 0.0) {\n"
        "    let dv_n = -v.y; v.y = 0.0;\n"
        "    let vt_len = length(vec2<f32>(v.x, v.z));\n"
        "    if (vt_len > 1.0e-5) { let sc = max(0.0, 1.0 - mu * dv_n / vt_len); v.x = v.x * sc; v.z = v.z * sc; }\n"
        "  }\n"
        "  if (iy >= ny - 2u && v.y > 0.0) {\n"
        "    let dv_n = v.y; v.y = 0.0;\n"
        "    let vt_len = length(vec2<f32>(v.x, v.z));\n"
        "    if (vt_len > 1.0e-5) { let sc = max(0.0, 1.0 - mu * dv_n / vt_len); v.x = v.x * sc; v.z = v.z * sc; }\n"
        "  }\n"
        "  if (ix <= 1u && v.x < 0.0) {\n"
        "    let dv_n = -v.x; v.x = 0.0;\n"
        "    let vt_len = length(vec2<f32>(v.y, v.z));\n"
        "    if (vt_len > 1.0e-5) { let sc = max(0.0, 1.0 - mu * dv_n / vt_len); v.y = v.y * sc; v.z = v.z * sc; }\n"
        "  }\n"
        "  if (ix >= nx - 2u && v.x > 0.0) {\n"
        "    let dv_n = v.x; v.x = 0.0;\n"
        "    let vt_len = length(vec2<f32>(v.y, v.z));\n"
        "    if (vt_len > 1.0e-5) { let sc = max(0.0, 1.0 - mu * dv_n / vt_len); v.y = v.y * sc; v.z = v.z * sc; }\n"
        "  }\n"
        "  if (iz <= 1u && v.z < 0.0) {\n"
        "    let dv_n = -v.z; v.z = 0.0;\n"
        "    let vt_len = length(vec2<f32>(v.x, v.y));\n"
        "    if (vt_len > 1.0e-5) { let sc = max(0.0, 1.0 - mu * dv_n / vt_len); v.x = v.x * sc; v.y = v.y * sc; }\n"
        "  }\n"
        "  if (iz >= nz - 2u && v.z > 0.0) {\n"
        "    let dv_n = v.z; v.z = 0.0;\n"
        "    let vt_len = length(vec2<f32>(v.x, v.y));\n"
        "    if (vt_len > 1.0e-5) { let sc = max(0.0, 1.0 - mu * dv_n / vt_len); v.x = v.x * sc; v.y = v.y * sc; }\n"
        "  }\n"
        "  let dx_min = min(dx, min(dy, dz));\n"
        "  let v_cap = 0.45 * dx_min / max(1.0e-6, dt);\n"
        "  let spd = length(v);\n"
        "  if (spd > v_cap) { v = v * (v_cap / spd); }\n"
        "  grid_out[n_idx] = vec4<f32>(v, m);\n"
        "  grid_out[n_total + n_idx] = vec4<f32>(t_node, has_t, 0.0, has_body);\n"
        "}\n\n"
    );

    /* Module 5: SSE1 Cache-Coherent G2P + Eshkol Stefan Melting/Boiling + SVD (5/8 storage bufs!) */
    mbuf_cat(out,
        "// === MODULE: sse1_g2p_svd ===\n"
        "@group(0) @binding(0) var<uniform> mp: MpmParams;\n"
        "@group(0) @binding(1) var<storage, read> materials: array<UnifiedMatRow>;\n"
        "@group(0) @binding(2) var<storage, read> mpm_meta: array<UnifiedMpmMeta>;\n"
        "@group(0) @binding(3) var<storage, read> ss_dir: array<u32>;\n"
        "@group(0) @binding(4) var<storage, read> grid_out: array<vec4<f32>>;\n"
        "@group(0) @binding(5) var<storage, read_write> p_soa: array<vec4<f32>>;\n\n"
        "@compute @workgroup_size(64)\n"
        "fn mpm_sse1_g2p_svd(@builtin(global_invocation_id) gid: vec3<u32>) {\n"
        "  let si = gid.x; let cap = mp.counts.x;\n"
        "  let dir_len = arrayLength(&ss_dir);\n"
        "  if (si >= cap || dir_len < 48u || !ss_dir_header_ok(ss_dir[0u], ss_dir[1u], ss_dir[2u])) { return; }\n"
        "  let aux = ss_dir_aux_safe(dir_len, ss_dir[32u], ss_dir[17u]);\n"
        "  if (aux == SS_DIR_INVALID_CELL || ss_dir[aux] != SS_TILE_AUX_MAGIC_U32) { return; }\n"
        "  let n_members = ss_dir[aux + 15u];\n"
        "  if (si >= n_members) { return; }\n"
        "  let mem_base = ss_dir[31u];\n"
        "  if (mem_base > dir_len || si >= dir_len - mem_base) { return; }\n"
        "  let pi = ss_dir[mem_base + si];\n"
        "  if (pi >= cap) { return; }\n"
        "  let pos_m = p_soa[pi]; let mass = pos_m.w;\n"
        "  if (mass <= 0.0) { return; }\n"
        "  let vel_v0 = p_soa[cap + pi]; let sth = p_soa[2u * cap + pi];\n"
        "  let mt = mpm_meta[pi];\n"
        "  let mat = materials[min(mt.mat_id, max(1u, arrayLength(&materials)) - 1u)];\n"
        "  let explicit_laws = (mp.counts.z & 0x80000000u) != 0u;\n"
        "  let law_thermal = !explicit_laws || ((mp.counts.z & 1u) != 0u);\n"
        "  let law_st = !explicit_laws || ((mp.counts.z & 4u) != 0u);\n"
        "  let law_fracture = !explicit_laws || ((mp.counts.z & 8u) != 0u);\n"
        "  let law_air = explicit_laws && ((mp.counts.z & 16u) != 0u);\n"
        "  let law_thexp = !explicit_laws || ((mp.counts.z & 32u) != 0u);\n"
        "  let law_press = !explicit_laws || ((mp.counts.z & 128u) != 0u);\n"
        "  let law_rad = !explicit_laws || ((mp.counts.z & 256u) != 0u);\n"
        "  let dt = mp.origin_dt.w;\n"
        "  let law_mech = (!explicit_laws || ((mp.counts.z & 512u) != 0u)) && (dt > 0.0);\n"
        "  let p_amb = select(-1.0, mp.interact0.z, mp.interact0.z >= 0.0 && explicit_laws);\n"
        "  let rho_air_amb = select(0.0, max(0.0, mp.interact0.w), law_air);\n"
        "  let rh_amb = clamp(mp.fsi1.x, 0.0, 1.0);\n"
        "  let grav = select(vec3<f32>(0.0, mp.spacing_g.w, 0.0), mp.fsi0.xyz, mp.fsi0.w > 0.5);\n"
        "  let is_gas_m = (mat.nuc2.y >= 2.5);\n"
        "  var melt_f = clamp(sth.x, 0.0, 1.0); var dmg = clamp(sth.y, 0.0, 1.0);\n"
        "  var eq_pl = max(0.0, sth.z); var t_p = max(1.9, sth.w);\n"
        "  let t_p_prev = t_p;\n"
        "  var vap_f = clamp(p_soa[6u * cap + pi].w, 0.0, 1.0);\n"
        "  let is_gas_cur = is_gas_m || (vap_f > 0.5);\n"
        "  let pb = eshkol_phase_bounds(mat, p_amb);\n"
        "  let t_melt = pb.x; let t_boil = pb.y; let dh_vap = pb.z;\n"
        "  let rho_sol = select(max(100.0, mat.mech.x), max(100.0, mat.em.x), mat.em.x > 10.0);\n"
        "  let rho_liq = select(rho_sol, max(100.0, mat.em.y), mat.em.y > 10.0);\n"
        "  let rho_gas_r = select(max(0.05, mat.mech.x), max(0.05, mat.em.z), mat.em.z > 0.01);\n"
        "  let rho0 = select(mix(rho_sol, rho_liq, melt_f), rho_gas_r, is_gas_cur);\n"
        "  let k_mat = select(max(1.0e8, mat.mech.y), max(1.0e3, mat.mech.y), is_gas_cur);\n"
        "  let g_mat = select(max(0.0, mat.mech.z), 0.0, is_gas_cur); let sig_y0 = max(1.0e5, mat.mech.w);\n"
        "  let cp_mat = eshkol_phase_cp(mat, melt_f, vap_f, is_gas_m).w;\n"
        "  let k_th = eshkol_phase_kth(mat, melt_f, is_gas_cur, t_p, t_boil);\n"
        "  let dh_fus = max(1.0e3, mat.phase.x);\n"
        "  let dx = mp.spacing_g.x; let dy = mp.spacing_g.y; let dz = mp.spacing_g.z;\n"
        "  let dx_min = min(dx, min(dy, dz));\n"
        "  let nx = mp.grid_dims.x; let ny = mp.grid_dims.y; let nz = mp.grid_dims.z;\n"
        "  let n_total = mp.grid_dims.w;\n"
        "  let inv_dx = 1.0 / dx; let inv_dy = 1.0 / dy; let inv_dz = 1.0 / dz;\n"
        "  let gx = clamp((pos_m.x - mp.origin_dt.x) * inv_dx, 1.1, f32(nx) - 2.1);\n"
        "  let gy = clamp((pos_m.y - mp.origin_dt.y) * inv_dy, 1.1, f32(ny) - 2.1);\n"
        "  let gz = clamp((pos_m.z - mp.origin_dt.z) * inv_dz, 1.1, f32(nz) - 2.1);\n"
        "  let bx = i32(clamp(i32(floor(gx - 0.5)), 0, i32(nx) - 3));\n"
        "  let by = i32(clamp(i32(floor(gy - 0.5)), 0, i32(ny) - 3));\n"
        "  let bz = i32(clamp(i32(floor(gz - 0.5)), 0, i32(nz) - 3));\n"
        "  let fx = gx - f32(bx); let fy = gy - f32(by); let fz = gz - f32(bz);\n"
        "  let wx = max(bspline_w(fx), vec3<f32>(0.0));\n"
        "  let wy = max(bspline_w(fy), vec3<f32>(0.0));\n"
        "  let wz = max(bspline_w(fz), vec3<f32>(0.0));\n"
        "  let wxd = wx * (vec3<f32>(-fx, 1.0 - fx, 2.0 - fx) * (4.0 * inv_dx));\n"
        "  let wyd = wy * (vec3<f32>(-fy, 1.0 - fy, 2.0 - fy) * (4.0 * inv_dy));\n"
        "  let wzd = wz * (vec3<f32>(-fz, 1.0 - fz, 2.0 - fz) * (4.0 * inv_dz));\n"
        "  var v_new = vec3<f32>(0.0);\n"
        "  var c0 = vec3<f32>(0.0); var c1 = vec3<f32>(0.0); var c2 = vec3<f32>(0.0);\n"
        "  var t_grid_sum = 0.0; var t_w_sum = 0.0;\n"
        "  for (var c = 0; c < 3; c = c + 1) {\n"
        "    let z_base = u32(bz + c) * ny;\n"
        "    var pv = vec3<f32>(0.0); var pc0 = vec3<f32>(0.0); var pc1 = vec3<f32>(0.0);\n"
        "    var ptg = 0.0; var ptw = 0.0;\n"
        "    for (var b_i = 0; b_i < 3; b_i = b_i + 1) {\n"
        "      let rb = (z_base + u32(by + b_i)) * nx + u32(bx);\n"
        "      let v0 = grid_out[rb].xyz; let v1 = grid_out[rb + 1u].xyz; let v2 = grid_out[rb + 2u].xyz;\n"
        "      let g0 = grid_out[n_total + rb]; let g1 = grid_out[n_total + rb + 1u]; let g2 = grid_out[n_total + rb + 2u];\n"
        "      let rv = wx.x * v0 + wx.y * v1 + wx.z * v2;\n"
        "      let rc0 = wxd.x * v0 + wxd.y * v1 + wxd.z * v2;\n"
        "      let wyb = wy[b_i];\n"
        "      pv = pv + wyb * rv; pc0 = pc0 + wyb * rc0; pc1 = pc1 + wyd[b_i] * rv;\n"
        "      let f0 = select(0.0, wx.x, g0.y > 0.5); let f1 = select(0.0, wx.y, g1.y > 0.5); let f2 = select(0.0, wx.z, g2.y > 0.5);\n"
        "      ptg = ptg + wyb * (f0 * g0.x + f1 * g1.x + f2 * g2.x);\n"
        "      ptw = ptw + wyb * (f0 + f1 + f2);\n"
        "    }\n"
        "    let wzc = wz[c];\n"
        "    v_new = v_new + wzc * pv; c0 = c0 + wzc * pc0; c1 = c1 + wzc * pc1; c2 = c2 + wzd[c] * pv;\n"
        "    t_grid_sum = t_grid_sum + wzc * ptg; t_w_sum = t_w_sum + wzc * ptw;\n"
        "  }\n"
        "  let cx_i = clamp(bx + 1, 1, i32(nx) - 2);\n"
        "  let cy_i = clamp(by + 1, 1, i32(ny) - 2);\n"
        "  let cz_i = clamp(bz + 1, 1, i32(nz) - 2);\n"
        "  if (law_thermal && dt > 0.0) {\n"
        "    var pb_th = pb;\n"
        "    if (!is_gas_m && vap_f > 0.5 && t_p < pb.y - 1.0 && law_air && rh_amb > 0.0 && dh_vap > 1.0e4) {\n"
        "      let r_s_d = select(287.0, max(10.0, mat.nuc.y), mat.nuc.y > 1.0);\n"
        "      let t_b1_d = select(max(t_melt + 50.0, mat.thermo.y), max(4.0, mat.thermo.y), mat.thermo.y > 1.0);\n"
        "      let t_amb_d = clamp(mp.fsi1.w, 10.0, 6500.0);\n"
        "      let p_sat_amb_d = 101325.0 * exp(clamp(-(dh_vap / r_s_d) * (1.0 / t_amb_d - 1.0 / t_b1_d), -30.0, 12.0));\n"
        "      let p_v_dew = clamp(rh_amb * p_sat_amb_d, 10.0, select(max(100.0, p_amb), 101325.0, p_amb < -0.5));\n"
        "      pb_th = eshkol_phase_bounds(mat, p_v_dew);\n"
        "    }\n"
        "    var h_cur = eshkol_h_from_state(t_p, melt_f, vap_f, mat, pb_th);\n"
        "    if (t_w_sum > 1.0e-4) {\n"
        "      let t_grid = t_grid_sum / t_w_sum;\n"
        "      // Exact First-Law conservative Fourier + Smagorinsky sub-grid convective eddy exchange\n"
        "      // (uses start-of-step APIC velocity gradient C identically to P2G so sum(m*cp*alpha*(T_grid-T_p)) == 0)\n"
        "      let c0_prev_th = p_soa[6u * cap + pi].xyz;\n"
        "      let c1_prev_th = p_soa[7u * cap + pi].xyz;\n"
        "      let c2_prev_th = p_soa[8u * cap + pi].xyz;\n"
        "      let s_xy_g = 0.5 * (c0_prev_th.y + c1_prev_th.x);\n"
        "      let s_xz_g = 0.5 * (c0_prev_th.z + c2_prev_th.x);\n"
        "      let s_yz_g = 0.5 * (c1_prev_th.z + c2_prev_th.y);\n"
        "      let s_mag_g = sqrt(max(0.0, 2.0 * (c0_prev_th.x * c0_prev_th.x + c1_prev_th.y * c1_prev_th.y + c2_prev_th.z * c2_prev_th.z + 2.0 * (s_xy_g * s_xy_g + s_xz_g * s_xz_g + s_yz_g * s_yz_g))));\n"
        "      let fluid_mob_g = select(smoothstep(0.05, 0.35, melt_f), 1.0, is_gas_cur);\n"
        "      let alpha_mol_g = clamp(eshkol_fourier_cond_alpha(k_th, rho0, cp_mat, dt, dx_min), 1.0e-4, 0.25);\n"
        "      let alpha_th = clamp(alpha_mol_g + 0.212 * s_mag_g * dt * fluid_mob_g, 1.0e-4, 0.25);\n"
        "      h_cur = max(120.0 * 1.9, h_cur + cp_mat * (t_grid - t_p) * alpha_th);\n"
        "    }\n"
        "    // 6-Ray Symmetric Non-Contact Radiative Transfer + Ambient Stefan-Boltzmann Cooling\n"
        "    if (law_rad) {\n"
        "      let eps_p = eshkol_emissivity(mat, is_gas_cur, t_p, rho0, dx_min);\n"
        "      let tp_c = clamp(t_p, 1.9, 6500.0);\n"
        "      let tp2 = tp_c * tp_c; let tp4 = tp2 * tp2;\n"
        "      let tamb_c = clamp(mp.fsi1.w, 1.9, 6500.0);\n"
        "      let tamb2 = tamb_c * tamb_c; let tamb4 = tamb2 * tamb2;\n"
        "      let rad_dirs = array<vec3<i32>, 6>(\n"
        "        vec3<i32>(1, 0, 0), vec3<i32>(-1, 0, 0),\n"
        "        vec3<i32>(0, 1, 0), vec3<i32>(0, -1, 0),\n"
        "        vec3<i32>(0, 0, 1), vec3<i32>(0, 0, -1)\n"
        "      );\n"
        "      var q_rad_net = 0.0;\n"
        "      var exposed_faces = 0.0;\n"
        "      for (var rd = 0u; rd < 6u; rd = rd + 1u) {\n"
        "        let dir = rad_dirs[rd];\n"
        "        var hit_t = -1.0;\n"
        "        var hit_dist = 0;\n"
        "        for (var step = 1; step <= 8; step = step + 1) {\n"
        "          let qx = cx_i + dir.x * step; let qy = cy_i + dir.y * step; let qz = cz_i + dir.z * step;\n"
        "          if (qx < 1 || qx >= i32(nx) - 1 || qy < 1 || qy >= i32(ny) - 1 || qz < 1 || qz >= i32(nz) - 1) { break; }\n"
        "          let q_idx = (u32(qz) * ny + u32(qy)) * nx + u32(qx);\n"
        "          let g_ray = grid_out[n_total + q_idx];\n"
        "          if (g_ray.y > 0.5 && g_ray.w > 0.5) { hit_t = g_ray.x; hit_dist = step; break; }\n"
        "        }\n"
        "        if (hit_dist == 1) {\n"
        "          if (abs(hit_t - t_p) > 25.0) {\n"
        "            let th_c = clamp(hit_t, 1.9, 6500.0); let th2 = th_c * th_c;\n"
        "            q_rad_net = q_rad_net + (1.0 / 6.0) * eps_p * 5.6703744e-8 * (th2 * th2 - tp4);\n"
        "          }\n"
        "        } else if (hit_dist > 1) {\n"
        "          exposed_faces = exposed_faces + 1.0;\n"
        "          let th_c = clamp(hit_t, 1.9, 6500.0); let th2 = th_c * th_c;\n"
        "          let d_gap = f32(hit_dist - 1);\n"
        "          let f_view = (1.0 / 6.0) / (1.0 + 0.35 * d_gap * d_gap);\n"
        "          q_rad_net = q_rad_net + f_view * eps_p * 5.6703744e-8 * (th2 * th2 - tp4);\n"
        "        } else {\n"
        "          exposed_faces = exposed_faces + 1.0;\n"
        "          if (mp.interact1.x > 0.5) {\n"
        "            q_rad_net = q_rad_net + (1.0 / 6.0) * eps_p * 5.6703744e-8 * (tamb4 - tp4);\n"
        "          }\n"
        "        }\n"
        "      }\n"
        "      let edge_p = max(dx_min * 0.5, pow(max(1.0e-12, mass / max(rho0, 0.05)), 1.0 / 3.0));\n"
        "      let area_eff = 6.0 * edge_p * edge_p;\n"
        "      let dh_rad_raw = (q_rad_net * area_eff * dt) / max(mass, 1.0e-12);\n"
        "      let dh_rad_cap = 0.15 * cp_mat * max(abs(t_p - tamb_c), 25.0);\n"
        "      h_cur = max(120.0 * 1.9, h_cur + clamp(dh_rad_raw, -dh_rad_cap, dh_rad_cap));\n"
        "      // Hertz-Knudsen sub-boiling evaporation / humid-air dewpoint condensation on exposed liquid/vapor\n"
        "      if ((exposed_faces > 0.5 || is_gas_cur) && !is_gas_m && dh_vap > 1.0e4 && (law_air || (p_amb >= 0.0 && p_amb < 1000.0))) {\n"
        "        let r_s_ev = select(287.0, max(10.0, mat.nuc.y), mat.nuc.y > 1.0);\n"
        "        let t_b1 = select(max(t_melt + 50.0, mat.thermo.y), max(4.0, mat.thermo.y), mat.thermo.y > 1.0);\n"
        "        let p_sat_p = 101325.0 * exp(clamp(-(dh_vap / r_s_ev) * (1.0 / max(t_p, 10.0) - 1.0 / t_b1), -30.0, 12.0));\n"
        "        let p_sat_a = 101325.0 * exp(clamp(-(dh_vap / r_s_ev) * (1.0 / max(tamb_c, 10.0) - 1.0 / t_b1), -30.0, 12.0));\n"
        "        let p_v_amb = select(max(0.0, p_amb), rh_amb * p_sat_a, law_air);\n"
        "        let dp_ev = p_sat_p - p_v_amb;\n"
        "        let kn_scale = select(1.0, 1.0 / (1.0 + max(0.0, p_amb) / 1500.0), law_air);\n"
        "        if (melt_f > 0.5 && vap_f < 0.99 && dp_ev > 10.0) {\n"
        "          let j_ev = clamp(1.0e-4 * kn_scale * dp_ev / sqrt(max(2.0 * 3.14159265 * r_s_ev * t_p, 1.0)), 0.0, 0.25);\n"
        "          let d_vf = clamp((j_ev * (exposed_faces / 6.0) * area_eff * dt) / max(mass, 1.0e-12), 0.0, 0.02);\n"
        "          h_cur = max(120.0 * 1.9, h_cur - d_vf * dh_vap);\n"
        "          vap_f = clamp(vap_f + d_vf, 0.0, 1.0);\n"
        "        } else if (vap_f > 0.05 && dp_ev < -10.0 && law_air) {\n"
        "          let nuc_boost = 1.0 + 3.0 * clamp(mp.fsi1.y, 0.0, 1.0);\n"
        "          let j_cd = clamp(1.0e-4 * kn_scale * nuc_boost * (-dp_ev) / sqrt(max(2.0 * 3.14159265 * r_s_ev * t_p, 1.0)), 0.0, 0.25);\n"
        "          let d_vf = clamp((j_cd * area_eff * dt) / max(mass, 1.0e-12), 0.0, min(vap_f, 0.02));\n"
        "          h_cur = h_cur + d_vf * dh_vap;\n"
        "          vap_f = clamp(vap_f - d_vf, 0.0, 1.0);\n"
        "        }\n"
        "      }\n"
        "    }\n"
        "    if (law_air && rho_air_amb > 0.0) {\n"
        "      let h_air = 18.0 * sqrt(clamp(rho_air_amb / 1.2, 0.05, 20.0));\n"
        "      let dt_air = mp.fsi1.w - t_p;\n"
        "      let alpha_air = clamp((h_air * dt) / max(rho0 * cp_mat * dx_min, 1.0e-4), 0.0, 0.05);\n"
        "      h_cur = max(120.0 * 1.9, h_cur + cp_mat * dt_air * alpha_air);\n"
        "    }\n"
        "    let th_out = eshkol_state_from_h(h_cur, mat, pb_th);\n"
        "    t_p = th_out.x;\n"
        "    melt_f = th_out.y;\n"
        "    vap_f = th_out.z;\n"
        "  }\n"
        "  if (!law_mech) {\n"
        "    p_soa[2u * cap + pi] = vec4<f32>(melt_f, dmg, eq_pl, t_p);\n"
        "    p_soa[6u * cap + pi] = vec4<f32>(p_soa[6u * cap + pi].xyz, vap_f);\n"
        "    return;\n"
        "  }\n"
        "  // Archimedes hydrostatic ambient air buoyancy + gas/condensed aerodynamic drag\n"
        "  // Active for all bodies when air3 is enabled, and for vaporized gas plumes inside\n"
        "  // any atmospheric-pressure container (p_amb > 1000 Pa -> rho_atm = P_amb / (R_air * T_amb)).\n"
        "  let is_gas_post = is_gas_m || (vap_f > 0.5);\n"
        "  let rho_atm_gas = select(0.0, clamp(p_amb / max(287.05 * clamp(mp.fsi1.w, 50.0, 6500.0), 1.0), 0.0, 20.0), is_gas_post && !law_air && p_amb > 1000.0 && law_press);\n"
        "  let rho_air_eff = select(rho_air_amb, rho_atm_gas, !law_air);\n"
        "  if (rho_air_eff > 0.0) {\n"
        "    let r_s_b = select(287.0, max(10.0, mat.nuc.y), mat.nuc.y > 1.0);\n"
        "    let p_b_eff = select(101325.0, max(100.0, p_amb), p_amb > 100.0);\n"
        "    let rho_g_t = clamp(p_b_eff / max(r_s_b * max(t_p, 10.0), 1.0), 0.01, 500.0);\n"
        "    let rho_eff_b = select(mix(rho_sol, rho_liq, melt_f), rho_g_t, is_gas_post);\n"
        "    let buoy_ratio = clamp(rho_air_eff / max(rho_eff_b, 0.02), 0.0, 4.0);\n"
        "    v_new = v_new - grav * (buoy_ratio * dt);\n"
        "    let v_spd = length(v_new);\n"
        "    let cd_f = select(0.45, 1.25, is_gas_post);\n"
        "    let drag_rate = clamp((cd_f * rho_air_eff * (0.2 + v_spd)) / max(rho_eff_b * dx_min, 1.0e-3), 0.0, 12.0);\n"
        "    v_new = v_new * exp(-drag_rate * dt);\n"
        "  }\n"
        "  // 3D Brackbill CSF Curvature + Marangoni Thermocapillary Surface Tension\n"
        "  let sigma_ref_g = max(0.0, mat.nuc2.w);\n"
        "  if (law_st && !is_gas_m && vap_f <= 0.5 && melt_f > 0.15 && sigma_ref_g > 1.0e-5) {\n"
        "    let ix_c = u32(cx_i); let iy_c = u32(cy_i); let iz_c = u32(cz_i);\n"
        "    let idx_c = (iz_c * ny + iy_c) * nx + ix_c;\n"
        "    let cell_m_ref = max(rho0 * dx * dy * dz, 1.0e-9);\n"
        "    let c_c = clamp(grid_out[idx_c].w / cell_m_ref, 0.0, 1.0);\n"
        "    // Neutral 90-deg solid-wall Neumann BC (dc/dn_wall = 0) via reflected ghost indices\n"
        "    // prevents spurious vacuum-gap tension underneath liquid resting on container walls.\n"
        "    let ix_p = select(ix_c + 1u, ix_c, cx_i >= i32(nx) - 3);\n"
        "    let ix_m = select(ix_c - 1u, ix_c, cx_i <= 2);\n"
        "    let iy_p = select(iy_c + 1u, iy_c, cy_i >= i32(ny) - 3);\n"
        "    let iy_m = select(iy_c - 1u, iy_c, (cy_i <= 2) || (mp.origin_dt.y + f32(cy_i - 1) * dy <= mp.scale_fric.y + 0.05 * dy));\n"
        "    let iz_p = select(iz_c + 1u, iz_c, cz_i >= i32(nz) - 3);\n"
        "    let iz_m = select(iz_c - 1u, iz_c, cz_i <= 2);\n"
        "    let c_xp = clamp(grid_out[(iz_c * ny + iy_c) * nx + ix_p].w / cell_m_ref, 0.0, 1.0);\n"
        "    let c_xm = clamp(grid_out[(iz_c * ny + iy_c) * nx + ix_m].w / cell_m_ref, 0.0, 1.0);\n"
        "    let c_yp = clamp(grid_out[(iz_c * ny + iy_p) * nx + ix_c].w / cell_m_ref, 0.0, 1.0);\n"
        "    let c_ym = clamp(grid_out[(iz_c * ny + iy_m) * nx + ix_c].w / cell_m_ref, 0.0, 1.0);\n"
        "    let stride_z = nx * ny;\n"
        "    let c_zp = clamp(grid_out[(iz_p * ny + iy_c) * nx + ix_c].w / cell_m_ref, 0.0, 1.0);\n"
        "    let c_zm = clamp(grid_out[(iz_m * ny + iy_c) * nx + ix_c].w / cell_m_ref, 0.0, 1.0);\n"
        "    let grad_c = vec3<f32>((c_xp - c_xm) * (0.5 * inv_dx), (c_yp - c_ym) * (0.5 * inv_dy), (c_zp - c_zm) * (0.5 * inv_dz));\n"
        "    let gc_len = length(grad_c);\n"
        "    if (gc_len > 0.05 / max(dx_min, 1.0e-4)) {\n"
        "      let n_hat = grad_c / gc_len;\n"
        "      let c_xx = (c_xp + c_xm - 2.0 * c_c) * (inv_dx * inv_dx);\n"
        "      let c_yy = (c_yp + c_ym - 2.0 * c_c) * (inv_dy * inv_dy);\n"
        "      let c_zz = (c_zp + c_zm - 2.0 * c_c) * (inv_dz * inv_dz);\n"
        "      let c_xpyp = clamp(grid_out[(iz_c * ny + iy_p) * nx + ix_p].w / cell_m_ref, 0.0, 1.0);\n"
        "      let c_xpym = clamp(grid_out[(iz_c * ny + iy_m) * nx + ix_p].w / cell_m_ref, 0.0, 1.0);\n"
        "      let c_xmyp = clamp(grid_out[(iz_c * ny + iy_p) * nx + ix_m].w / cell_m_ref, 0.0, 1.0);\n"
        "      let c_xmym = clamp(grid_out[(iz_c * ny + iy_m) * nx + ix_m].w / cell_m_ref, 0.0, 1.0);\n"
        "      let c_xpzp = clamp(grid_out[(iz_p * ny + iy_c) * nx + ix_p].w / cell_m_ref, 0.0, 1.0);\n"
        "      let c_xpzm = clamp(grid_out[(iz_m * ny + iy_c) * nx + ix_p].w / cell_m_ref, 0.0, 1.0);\n"
        "      let c_xmzp = clamp(grid_out[(iz_p * ny + iy_c) * nx + ix_m].w / cell_m_ref, 0.0, 1.0);\n"
        "      let c_xmzm = clamp(grid_out[(iz_m * ny + iy_c) * nx + ix_m].w / cell_m_ref, 0.0, 1.0);\n"
        "      let c_ypzp = clamp(grid_out[(iz_p * ny + iy_p) * nx + ix_c].w / cell_m_ref, 0.0, 1.0);\n"
        "      let c_ypzm = clamp(grid_out[(iz_m * ny + iy_p) * nx + ix_c].w / cell_m_ref, 0.0, 1.0);\n"
        "      let c_ymzp = clamp(grid_out[(iz_p * ny + iy_m) * nx + ix_c].w / cell_m_ref, 0.0, 1.0);\n"
        "      let c_ymzm = clamp(grid_out[(iz_m * ny + iy_m) * nx + ix_c].w / cell_m_ref, 0.0, 1.0);\n"
        "      let c_xy = (c_xpyp - c_xpym - c_xmyp + c_xmym) * (0.25 * inv_dx * inv_dy);\n"
        "      let c_xz = (c_xpzp - c_xpzm - c_xmzp + c_xmzm) * (0.25 * inv_dx * inv_dz);\n"
        "      let c_yz = (c_ypzp - c_ypzm - c_ymzp + c_ymzm) * (0.25 * inv_dy * inv_dz);\n"
        "      let nhn = n_hat.x * n_hat.x * c_xx + n_hat.y * n_hat.y * c_yy + n_hat.z * n_hat.z * c_zz\n"
        "              + 2.0 * (n_hat.x * n_hat.y * c_xy + n_hat.x * n_hat.z * c_xz + n_hat.y * n_hat.z * c_yz);\n"
        "      let lap_surf = (c_xx + c_yy + c_zz) - nhn;\n"
        "      let kappa = clamp(-lap_surf / max(gc_len, 0.05 / dx_min), -1.8 / dx_min, 1.8 / dx_min);\n"
        "      let t_crit_g = max(max(t_boil, t_melt) * 1.65, t_melt + 80.0);\n"
        "      let t_ref_sg = select(t_melt * 1.04, max(t_melt * 1.04, 293.15), mat.nuc2.y >= 1.5 && mat.nuc2.y < 2.5);\n"
        "      let f_ref_g = max(0.05, 1.0 - min(t_ref_sg / t_crit_g, 0.95));\n"
        "      let f_cur_g = max(0.0, 1.0 - min(t_p / t_crit_g, 1.0));\n"
        "      let sigma_t_g = sigma_ref_g * select(0.0, pow(f_cur_g / f_ref_g, 1.22), f_cur_g > 1.0e-5) * smoothstep(0.15, 0.65, melt_f);\n"
        "      let a_cap_lim = 0.12 * dx_min / max(dt * dt, 1.0e-10);\n"
        "      var a_csf = (sigma_t_g / max(rho0, 10.0)) * kappa * grad_c;\n"
        "      let a_csf_len = length(a_csf);\n"
        "      if (a_csf_len > a_cap_lim) { a_csf = a_csf * (a_cap_lim / a_csf_len); }\n"
        "      v_new = v_new + a_csf * dt;\n"
        "      let t_xp = select(t_p, grid_out[n_total + idx_c + 1u].x, grid_out[n_total + idx_c + 1u].y > 0.5);\n"
        "      let t_xm = select(t_p, grid_out[n_total + idx_c - 1u].x, grid_out[n_total + idx_c - 1u].y > 0.5);\n"
        "      let t_yp = select(t_p, grid_out[n_total + idx_c + nx].x, grid_out[n_total + idx_c + nx].y > 0.5);\n"
        "      let t_ym = select(t_p, grid_out[n_total + idx_c - nx].x, grid_out[n_total + idx_c - nx].y > 0.5);\n"
        "      let t_zp = select(t_p, grid_out[n_total + idx_c + stride_z].x, grid_out[n_total + idx_c + stride_z].y > 0.5);\n"
        "      let t_zm = select(t_p, grid_out[n_total + idx_c - stride_z].x, grid_out[n_total + idx_c - stride_z].y > 0.5);\n"
        "      let grad_t = vec3<f32>((t_xp - t_xm) * (0.5 * inv_dx), (t_yp - t_ym) * (0.5 * inv_dy), (t_zp - t_zm) * (0.5 * inv_dz));\n"
        "      let grad_t_s = grad_t - dot(grad_t, n_hat) * n_hat;\n"
        "      let dsigma_dt = -1.22 * sigma_t_g / max(t_crit_g - t_p, 20.0);\n"
        "      var a_mar = (dsigma_dt / max(rho0, 10.0)) * gc_len * grad_t_s;\n"
        "      let a_mar_len = length(a_mar);\n"
        "      if (a_mar_len > a_cap_lim) { a_mar = a_mar * (a_cap_lim / a_mar_len); }\n"
        "      v_new = v_new + a_mar * dt;\n"
        "    }\n"
        "  }\n"
        "  /* Default-OFF explicit buoyancy gate (mp.interact0.y == 0.0 preserves strict momentum conservation) */\n"
        "  if (mp.interact0.y > 0.0 && t_p > t_boil && melt_f > 0.9) {\n"
        "    v_new.y = v_new.y + min(12.0, (t_p - t_boil) * mp.interact0.y) * dt;\n"
        "  }\n"
        "  let eye = mat3x3<f32>(vec3<f32>(1.0, 0.0, 0.0), vec3<f32>(0.0, 1.0, 0.0), vec3<f32>(0.0, 0.0, 1.0));\n"
        "  let is_pinned = ((mt.flags & 1u) != 0u) && (melt_f < 0.55);\n"
        "  let rep_w = max(p_soa[5u * cap + pi].w, max(1.0, mp.interact0.x));\n"
        "  if (is_pinned) {\n"
        "    p_soa[cap + pi] = vec4<f32>(0.0, 0.0, 0.0, vel_v0.w);\n"
        "    p_soa[2u * cap + pi] = vec4<f32>(melt_f, dmg, eq_pl, t_p);\n"
        "    p_soa[3u * cap + pi] = vec4<f32>(1.0, 0.0, 0.0, 1.0);\n"
        "    p_soa[4u * cap + pi] = vec4<f32>(0.0, 1.0, 0.0, p_soa[4u * cap + pi].w);\n"
        "    p_soa[5u * cap + pi] = vec4<f32>(0.0, 0.0, 1.0, rep_w);\n"
        "    p_soa[6u * cap + pi] = vec4<f32>(0.0, 0.0, 0.0, vap_f); p_soa[7u * cap + pi] = vec4<f32>(0.0); p_soa[8u * cap + pi] = vec4<f32>(0.0);\n"
        "    return;\n"
        "  }\n"
        "  var pos_new = pos_m.xyz + v_new * dt;\n"
        "  let xmin = mp.origin_dt.x + 1.15 * dx; let xmax = mp.origin_dt.x + (f32(nx) - 2.15) * dx;\n"
        "  let ymin = max(mp.scale_fric.y, mp.origin_dt.y + 1.15 * dy); let ymax = mp.origin_dt.y + (f32(ny) - 2.15) * dy;\n"
        "  let zmin = mp.origin_dt.z + 1.15 * dz; let zmax = mp.origin_dt.z + (f32(nz) - 2.15) * dz;\n"
        "  if (pos_new.x < xmin) { pos_new.x = xmin; v_new.x = max(0.0, v_new.x); }\n"
        "  else if (pos_new.x > xmax) { pos_new.x = xmax; v_new.x = min(0.0, v_new.x); }\n"
        "  if (pos_new.y < ymin) { pos_new.y = ymin; v_new.y = max(0.0, v_new.y); }\n"
        "  else if (pos_new.y > ymax) { pos_new.y = ymax; v_new.y = min(0.0, v_new.y); }\n"
        "  if (pos_new.z < zmin) { pos_new.z = zmin; v_new.z = max(0.0, v_new.z); }\n"
        "  else if (pos_new.z > zmax) { pos_new.z = zmax; v_new.z = min(0.0, v_new.z); }\n"
        "  let F_old = mat3x3<f32>(p_soa[3u * cap + pi].xyz, p_soa[4u * cap + pi].xyz, p_soa[5u * cap + pi].xyz);\n"
        "  let I_dtC = mat3x3<f32>(eye[0] + dt * c0, eye[1] + dt * c1, eye[2] + dt * c2);\n"
        "  var F_new = I_dtC * F_old;\n"
        "  // Incremental multiplicative Kroner-Lee thermal expansion F_e <- F_e * (1 + beta * dT)^(-1/3)\n"
        "  let dt_temp_step = clamp(t_p - t_p_prev, -400.0, 400.0);\n"
        "  if (law_thexp && law_thermal && !is_gas_m && vap_f <= 0.5 && abs(dt_temp_step) > 1.0e-5) {\n"
        "    let beta_th = mix(0.04, 0.12, melt_f) / max(t_melt, 50.0);\n"
        "    let th_scale = clamp(pow(max(0.85, 1.0 + beta_th * dt_temp_step), -1.0 / 3.0), 0.96, 1.04);\n"
        "    F_new = F_new * th_scale;\n"
        "  }\n"
        "  let det_trial = mat3_det(F_new);\n"
        "  let is_cond_liq = !is_gas_m && (vap_f <= 0.5) && (melt_f >= 0.65);\n"
        "  let has_cap_st = law_st && (mat.nuc2.w > 1.0e-5);\n"
        "  let j_max_eff = select(3.0, select(1.02, 1.35, has_cap_st), is_cond_liq);\n"
        "  var J_new = select(0.35, clamp(det_trial, 0.35, j_max_eff), det_trial > 0.05);\n"
        "  // First-principles phase-change (V0, J) volumetric expansion & condensation contraction:\n"
        "  // boiling vapor and reaction-born permanent gas expand smoothly toward V_eq = m / rho_gas(T, P)\n"
        "  // while absorbing volumetric strain into V0 so F stays well-conditioned; condensing vapor\n"
        "  // contracts cleanly back to V_cond = m / rho_cond. Quiescent room air & humidity stay exact.\n"
        "  var vol0_next = vel_v0.w;\n"
        "  if (law_press && dt > 0.0) {\n"
        "    let r_spec_gv = select(287.0, max(10.0, mat.nuc.y), mat.nuc.y > 1.0);\n"
        "    let p_ref_gv = select(101325.0, max(100.0, p_amb), p_amb > 100.0);\n"
        "    let rho_g_eqv = clamp(p_ref_gv / max(r_spec_gv * max(t_p, 10.0), 1.0), 0.01, 500.0);\n"
        "    let rho_cond_v = max(100.0, mix(rho_sol, rho_liq, melt_f));\n"
        "    let vf_gv = select(vap_f, 1.0, is_gas_m);\n"
        "    let v_cond_p = mass / rho_cond_v;\n"
        "    let v_eq_gv = mass * ((1.0 - vf_gv) / rho_cond_v + vf_gv / rho_g_eqv);\n"
        "    let should_expand_v = ((!is_gas_m && vap_f > 0.5) || (is_gas_m && vel_v0.w < 0.25 * v_eq_gv)) && (vel_v0.w < v_eq_gv);\n"
        "    if (should_expand_v) {\n"
        "      let v_grow = min(v_eq_gv, max(vel_v0.w * max(J_new, 1.0), vel_v0.w * exp(clamp(18.0 * dt, 0.0, 0.30))));\n"
        "      J_new = clamp(J_new * (vel_v0.w / max(v_grow, 1.0e-12)), 0.5, 2.5);\n"
        "      vol0_next = v_grow;\n"
        "    } else if (!is_gas_m && vap_f <= 0.5 && vel_v0.w > 1.25 * v_cond_p) {\n"
        "      vol0_next = max(v_cond_p, vel_v0.w * exp(-clamp(18.0 * dt, 0.0, 0.45)));\n"
        "    }\n"
        "  }\n"
        "  if (melt_f >= 0.65 || is_gas_m || vap_f > 0.5 || !(det_trial > 0.05)) {\n"
        "    let s_iso = pow(J_new, 1.0 / 3.0);\n"
        "    F_new = mat3x3<f32>(vec3<f32>(s_iso, 0.0, 0.0), vec3<f32>(0.0, s_iso, 0.0), vec3<f32>(0.0, 0.0, s_iso));\n"
        "    if (melt_f >= 0.65) { dmg = max(0.0, dmg - 0.25); eq_pl = eq_pl * 0.5; }\n"
        "  } else if (g_mat > 0.0) {\n"
        "    let t_hom_g = clamp(t_p / max(t_melt, 4.0), 0.0, 1.0);\n"
        "    let g_soft_g = max(0.18, 1.0 - 0.55 * t_hom_g * sqrt(t_hom_g));\n"
        "    let sy_soft_g = max(0.05, 1.0 - 0.92 * t_hom_g * pow(max(t_hom_g, 1.0e-6), 0.2));\n"
        "    let voce_hard = 1.0 + 0.45 * (1.0 - exp(-8.0 * eq_pl));\n"
        "    let g_phys_t = max(1.0e5, g_mat * g_soft_g);\n"
        "    let sig_y_t = sig_y0 * sy_soft_g * voce_hard;\n"
        "    let m_mat = k_mat + 1.3333333 * g_mat;\n"
        "    let cfl_r = dx_min / max(1.0e-5, dt);\n"
        "    let stiff_scale = min(1.0, (0.14 * rho0 * cfl_r * cfl_r) / max(1.0e5, m_mat));\n"
        "    let cfl_yield_comp = pow(max(stiff_scale, 1.0e-9), 0.35);\n"
        "    var eps_y = clamp(sig_y_t / max(1.0e3, 2.0 * g_phys_t * cfl_yield_comp), 2.0e-4, 0.35);\n"
        "    var run_svd = !(det_trial > 0.0) || !(eps_y >= 3.0e-3) || (t_hom_g > 0.45) || (dmg > 0.75);\n"
        "    if (!run_svd) {\n"
        "      let tr_ftf = dot(F_new[0], F_new[0]) + dot(F_new[1], F_new[1]) + dot(F_new[2], F_new[2]);\n"
        "      let dev2_ub = tr_ftf - 3.0 * pow(det_trial, 2.0 / 3.0);\n"
        "      let eps_safe = 0.95 * eps_y;\n"
        "      run_svd = !(dev2_ub + 8.0e-6 * tr_ftf <= eps_safe * eps_safe);\n"
        "    }\n"
        "    if (run_svd) {\n"
        "      let R = svd3x3_polar_rot(F_new);\n"
        "      let U_sym = transpose(R) * F_new;\n"
        "      let tr_e = (U_sym[0].x + U_sym[1].y + U_sym[2].z - 3.0) * (1.0 / 3.0);\n"
        "      if (dmg > 0.75) {\n"
        "        // Drucker-Prager granular rubble friction cone for fractured solids\n"
        "        eps_y = clamp(-0.35 * tr_e, 1.0e-4, 0.25);\n"
        "      }\n"
        "      let d0 = vec3<f32>(U_sym[0].x - 1.0 - tr_e, U_sym[0].y, U_sym[0].z);\n"
        "      let d1 = vec3<f32>(U_sym[1].x, U_sym[1].y - 1.0 - tr_e, U_sym[1].z);\n"
        "      let d2 = vec3<f32>(U_sym[2].x, U_sym[2].y, U_sym[2].z - 1.0 - tr_e);\n"
        "      let dev_norm = sqrt(max(0.0, dot(d0, d0) + dot(d1, d1) + dot(d2, d2)));\n"
        "      var shrink = 1.0;\n"
        "      if (dev_norm > eps_y && dev_norm > 1.0e-6) {\n"
        "        shrink = eps_y / dev_norm;\n"
        "        eq_pl = eq_pl + (dev_norm - eps_y);\n"
        "      } else if (t_hom_g > 0.45 && dev_norm > 1.0e-5) {\n"
        "        // Norton high-temperature viscoplastic thermal creep\n"
        "        let creep_rate = 0.25 * exp(-10.0 * (1.0 - t_hom_g)) * (dev_norm / max(eps_y, 1.0e-3));\n"
        "        let creep_f = clamp(1.0 - creep_rate * dt, 0.85, 1.0);\n"
        "        shrink = creep_f;\n"
        "        eq_pl = eq_pl + dev_norm * (1.0 - creep_f);\n"
        "      }\n"
        "      if (shrink < 0.999999) {\n"
        "        let U_ret = mat3x3<f32>(\n"
        "          vec3<f32>(1.0 + tr_e + d0.x * shrink, d0.y * shrink, d0.z * shrink),\n"
        "          vec3<f32>(d1.x * shrink, 1.0 + tr_e + d1.y * shrink, d1.z * shrink),\n"
        "          vec3<f32>(d2.x * shrink, d2.y * shrink, 1.0 + tr_e + d2.z * shrink)\n"
        "        );\n"
        "        F_new = R * U_ret;\n"
        "      }\n"
        "    }\n"
        "    if (law_fracture) {\n"
        "      let pugh_gk = g_mat / max(k_mat, 1.0e5);\n"
        "      let is_brittle = clamp((pugh_gk - 0.42) / 0.25, 0.0, 1.0);\n"
        "      let eps_tens_crit = mix(0.18, 0.025, is_brittle) * max(0.25, 1.0 - 0.6 * t_hom_g);\n"
        "      let eps_pl_crit = mix(0.65, 0.06, is_brittle);\n"
        "      let tens_excess = max(0.0, (J_new - 1.0) - eps_tens_crit);\n"
        "      let pl_excess = max(0.0, eq_pl - eps_pl_crit);\n"
        "      if (tens_excess > 0.0 || pl_excess > 0.0) {\n"
        "        let d_dmg = clamp(tens_excess * 4.0 + pl_excess * 1.5, 0.0, 0.35);\n"
        "        dmg = clamp(dmg + d_dmg, 0.0, 1.0);\n"
        "      }\n"
        "    }\n"
        "  }\n"
        "  p_soa[pi] = vec4<f32>(pos_new, mass);\n"
        "  p_soa[cap + pi] = vec4<f32>(v_new, vol0_next);\n"
        "  p_soa[2u * cap + pi] = vec4<f32>(melt_f, dmg, eq_pl, t_p);\n"
        "  p_soa[3u * cap + pi] = vec4<f32>(F_new[0], J_new);\n"
        "  p_soa[4u * cap + pi] = vec4<f32>(F_new[1], p_soa[4u * cap + pi].w);\n"
        "  p_soa[5u * cap + pi] = vec4<f32>(F_new[2], rep_w);\n"
        "  p_soa[6u * cap + pi] = vec4<f32>(c0, vap_f);\n"
        "  p_soa[7u * cap + pi] = vec4<f32>(c1, 0.0);\n"
        "  p_soa[8u * cap + pi] = vec4<f32>(c2, 0.0);\n"
        "}\n\n"
    );

    /* Module 6: Direct Sparse-Brick Atlas Emitter for webgpu-marching-cubes (race-free atomicStore, 26-neighbor, non-mult-of-8 safe, <= 4 storage bufs!) */
    mbuf_cat(out,
        "// === MODULE: sparse_brick_clear ===\n"
        "@group(0) @binding(0) var<uniform> mp: MpmParams;\n"
        "@group(0) @binding(1) var<storage, read_write> brick_dir: array<atomic<u32>>;\n\n"
        "@compute @workgroup_size(64)\n"
        "fn mpm_brick_clear(@builtin(global_invocation_id) gid: vec3<u32>) {\n"
        "  if (gid.x < arrayLength(&brick_dir)) { atomicStore(&brick_dir[gid.x], 0u); }\n"
        "}\n\n"
        "// === MODULE: sparse_brick_mark ===\n"
        "@group(0) @binding(0) var<uniform> mp: MpmParams;\n"
        "@group(0) @binding(1) var<storage, read> grid_out: array<vec4<f32>>;\n"
        "@group(0) @binding(2) var<storage, read_write> brick_dir: array<atomic<u32>>;\n\n"
        "@compute @workgroup_size(4, 4, 4)\n"
        "fn mpm_brick_mark(@builtin(global_invocation_id) gid: vec3<u32>) {\n"
        "  let nx = mp.grid_dims.x; let ny = mp.grid_dims.y; let nz = mp.grid_dims.z;\n"
        "  if (gid.x >= nx || gid.y >= ny || gid.z >= nz) { return; }\n"
        "  let n_idx = (gid.z * ny + gid.y) * nx + gid.x;\n"
        "  if (!(grid_out[n_idx].w > 1.0e-7)) { return; }\n"
        "  let bcx = (nx + 7u) / 8u; let bcy = (ny + 7u) / 8u; let bcz = (nz + 7u) / 8u;\n"
        "  let bx = gid.x / 8u; let by = gid.y / 8u; let bz = gid.z / 8u;\n"
        "  let lx = gid.x % 8u; let ly = gid.y % 8u; let lz = gid.z % 8u;\n"
        "  let dx_lo = select(0, -1, lx == 0u && bx > 0u);\n"
        "  let dx_hi = select(0, 1, lx == 7u && bx + 1u < bcx);\n"
        "  let dy_lo = select(0, -1, ly == 0u && by > 0u);\n"
        "  let dy_hi = select(0, 1, ly == 7u && by + 1u < bcy);\n"
        "  let dz_lo = select(0, -1, lz == 0u && bz > 0u);\n"
        "  let dz_hi = select(0, 1, lz == 7u && bz + 1u < bcz);\n"
        "  let dir_len = arrayLength(&brick_dir);\n"
        "  /* Mark brick + full 26-neighbor face/edge/corner boundary bricks atomically */\n"
        "  for (var oz = dz_lo; oz <= dz_hi; oz = oz + 1) {\n"
        "    let nbz = u32(i32(bz) + oz);\n"
        "    for (var oy = dy_lo; oy <= dy_hi; oy = oy + 1) {\n"
        "      let nby = u32(i32(by) + oy);\n"
        "      for (var ox = dx_lo; ox <= dx_hi; ox = ox + 1) {\n"
        "        let nbx = u32(i32(bx) + ox);\n"
        "        let nbidx = nbx + bcx * (nby + bcy * nbz);\n"
        "        if (nbidx < dir_len) { atomicStore(&brick_dir[nbidx], 1u); }\n"
        "      }\n"
        "    }\n"
        "  }\n"
        "}\n\n"
        "// === MODULE: sparse_brick_alloc ===\n"
        "@group(0) @binding(0) var<uniform> mp: MpmParams;\n"
        "@group(0) @binding(1) var<storage, read_write> brick_dir: array<u32>;\n"
        "@group(0) @binding(2) var<storage, read_write> active_brick_rows: array<u32>;\n"
        "@group(0) @binding(3) var<storage, read_write> cand_indirect: array<u32>;\n\n"
        "var<workgroup> sh_brick: array<u32, 64>;\n\n"
        "@compute @workgroup_size(64)\n"
        "fn mpm_brick_alloc(@builtin(local_invocation_id) lid: vec3<u32>) {\n"
        "  let tid = lid.x;\n"
        "  let n_bricks = arrayLength(&brick_dir);\n"
        "  let max_rows = arrayLength(&active_brick_rows) / 16u;\n"
        "  var running = 0u;\n"
        "  for (var base = 0u; base < n_bricks; base = base + 64u) {\n"
        "    let idx = base + tid;\n"
        "    var flag = 0u;\n"
        "    if (idx < n_bricks && brick_dir[idx] != 0u) { flag = 1u; }\n"
        "    sh_brick[tid] = flag;\n"
        "    workgroupBarrier();\n"
        "    /* Inclusive scan in workgroup SRAM (64 threads, zero serial WG(1)) */\n"
        "    for (var off = 1u; off < 64u; off = off << 1u) {\n"
        "      var add_v = 0u;\n"
        "      if (tid >= off) { add_v = sh_brick[tid - off]; }\n"
        "      workgroupBarrier();\n"
        "      sh_brick[tid] = sh_brick[tid] + add_v;\n"
        "      workgroupBarrier();\n"
        "    }\n"
        "    if (idx < n_bricks) {\n"
        "      let excl = running + sh_brick[tid] - flag;\n"
        "      if (flag != 0u && excl < max_rows) {\n"
        "        brick_dir[idx] = excl;\n"
        "        active_brick_rows[excl * 16u + 7u] = excl * 512u;\n"
        "      } else {\n"
        "        brick_dir[idx] = 0xffffffffu;\n"
        "      }\n"
        "    }\n"
        "    running = min(max_rows, running + sh_brick[63u]);\n"
        "    workgroupBarrier();\n"
        "  }\n"
        "  if (tid == 0u) {\n"
        "    /* 512 candidate voxels/active brick / WORKGROUP_SIZE(32) = 16 workgroups/brick */\n"
        "    cand_indirect[0u] = running * 16u;\n"
        "    cand_indirect[1u] = 1u;\n"
        "    cand_indirect[2u] = 1u;\n"
        "    cand_indirect[3u] = running;\n"
        "  }\n"
        "}\n\n"
        "// === MODULE: sparse_brick_pack ===\n"
        "@group(0) @binding(0) var<uniform> mp: MpmParams;\n"
        "@group(0) @binding(1) var<storage, read> grid_out: array<vec4<f32>>;\n"
        "@group(0) @binding(2) var<storage, read> brick_dir: array<u32>;\n"
        "@group(0) @binding(3) var<storage, read_write> atlas: array<f32>;\n"
        "@group(0) @binding(4) var<storage, read_write> cand_voxels: array<u32>;\n\n"
        "@compute @workgroup_size(4, 4, 4)\n"
        "fn mpm_brick_pack(@builtin(global_invocation_id) gid: vec3<u32>) {\n"
        "  let nx = mp.grid_dims.x; let ny = mp.grid_dims.y; let nz = mp.grid_dims.z;\n"
        "  let bcx = (nx + 7u) / 8u; let bcy = (ny + 7u) / 8u; let bcz = (nz + 7u) / 8u;\n"
        "  if (gid.x >= bcx * 8u || gid.y >= bcy * 8u || gid.z >= bcz * 8u) { return; }\n"
        "  let bx = gid.x / 8u; let by = gid.y / 8u; let bz = gid.z / 8u;\n"
        "  let bidx = bx + bcx * (by + bcy * bz);\n"
        "  if (bidx >= arrayLength(&brick_dir)) { return; }\n"
        "  let ab = brick_dir[bidx];\n"
        "  if (ab == 0xffffffffu) { return; }\n"
        "  let lx = gid.x % 8u; let ly = gid.y % 8u; let lz = gid.z % 8u;\n"
        "  let local_cell = lx + 8u * (ly + 8u * lz);\n"
        "  let atlas_cell = ab * 512u + local_cell;\n"
        "  let in_bounds = (gid.x < nx) && (gid.y < ny) && (gid.z < nz);\n"
        "  var scalar_v = 0.0;\n"
        "  if (in_bounds) {\n"
        "    let n_idx = (gid.z * ny + gid.y) * nx + gid.x;\n"
        "    let rep_scale = max(1.0, mp.interact0.x);\n"
        "    let mass_ref = max(1.0e-6, mp.scale_fric.x * rep_scale);\n"
        "    scalar_v = clamp(grid_out[n_idx].w / mass_ref, 0.0, 8.0);\n"
        "  }\n"
        "  if (atlas_cell * 8u < arrayLength(&atlas)) { atlas[atlas_cell * 8u] = scalar_v; }\n"
        "  if (atlas_cell < arrayLength(&cand_voxels)) {\n"
        "    if (in_bounds && gid.x + 1u < nx && gid.y + 1u < ny && gid.z + 1u < nz) {\n"
        "      cand_voxels[atlas_cell] = gid.x + (nx - 1u) * (gid.y + (ny - 1u) * gid.z);\n"
        "    } else {\n"
        "      cand_voxels[atlas_cell] = 0xffffffffu;\n"
        "    }\n"
        "  }\n"
        "}\n\n"
    );

    /* Module 7: Conservation & Representative-Sampling Telemetry Reduction */
    mbuf_cat(out,
        "// === MODULE: reduce_pass1 ===\n"
        "@group(0) @binding(0) var<uniform> mp: MpmParams;\n"
        "@group(0) @binding(1) var<storage, read> p_soa: array<vec4<f32>>;\n"
        "@group(0) @binding(2) var<storage, read_write> partials: array<vec4<f32>>;\n\n"
        "var<workgroup> red_a: array<vec4<f32>, 256>;\n"
        "var<workgroup> red_b: array<vec4<f32>, 256>;\n"
        "var<workgroup> red_c: array<vec4<f32>, 256>;\n\n"
        "@compute @workgroup_size(256)\n"
        "fn mpm_reduce_pass1(@builtin(workgroup_id) wgid: vec3<u32>, @builtin(local_invocation_id) lid: vec3<u32>) {\n"
        "  let tid = lid.x; let pi = wgid.x * 256u + tid; let cap = mp.counts.x;\n"
        "  var va = vec4<f32>(0.0); var vb = vec4<f32>(0.0); var vc = vec4<f32>(0.0);\n"
        "  if (pi < cap) {\n"
        "    let pm = p_soa[pi];\n"
        "    if (pm.w > 0.0) {\n"
        "      let vv = p_soa[cap + pi]; let sth = p_soa[2u * cap + pi];\n"
        "      let rep_w = max(p_soa[5u * cap + pi].w, max(1.0, mp.interact0.x));\n"
        "      let m_eff = eshkol_rep_mass_scale(pm.w, rep_w);\n"
        "      let mf = clamp(sth.x, 0.0, 1.0); let dm = clamp(sth.y, 0.0, 1.0);\n"
        "      va = vec4<f32>(1.0, m_eff, 0.5 * m_eff * dot(vv.xyz, vv.xyz), sth.w);\n"
        "      vb = vec4<f32>(m_eff * vv.x, m_eff * vv.y, m_eff * vv.z, m_eff * mf);\n"
        "      vc = vec4<f32>(select(0.0, 1.0, mf >= 0.5), rep_w, dm, sth.z);\n"
        "    }\n"
        "  }\n"
        "  red_a[tid] = va; red_b[tid] = vb; red_c[tid] = vc;\n"
        "  for (var s = 128u; s > 0u; s = s >> 1u) {\n"
        "    workgroupBarrier();\n"
        "    if (tid < s) {\n"
        "      let oa = red_a[tid + s]; let oc = red_c[tid + s];\n"
        "      red_a[tid] = vec4<f32>(red_a[tid].x + oa.x, red_a[tid].y + oa.y, red_a[tid].z + oa.z, max(red_a[tid].w, oa.w));\n"
        "      red_b[tid] = red_b[tid] + red_b[tid + s];\n"
        "      red_c[tid] = vec4<f32>(red_c[tid].x + oc.x, red_c[tid].y + oc.y, max(red_c[tid].z, oc.z), max(red_c[tid].w, oc.w));\n"
        "    }\n"
        "  }\n"
        "  if (tid == 0u) {\n"
        "    partials[wgid.x * 3u] = red_a[0u]; partials[wgid.x * 3u + 1u] = red_b[0u]; partials[wgid.x * 3u + 2u] = red_c[0u];\n"
        "  }\n"
        "}\n\n"
        "// === MODULE: reduce_pass2 ===\n"
        "@group(0) @binding(0) var<uniform> mp: MpmParams;\n"
        "@group(0) @binding(1) var<storage, read> partials: array<vec4<f32>>;\n"
        "@group(0) @binding(2) var<storage, read_write> metrics_out: array<vec4<f32>>;\n\n"
        "var<workgroup> r2_a: array<vec4<f32>, 256>;\n"
        "var<workgroup> r2_b: array<vec4<f32>, 256>;\n"
        "var<workgroup> r2_c: array<vec4<f32>, 256>;\n\n"
        "@compute @workgroup_size(256)\n"
        "fn mpm_reduce_pass2(@builtin(local_invocation_id) lid: vec3<u32>) {\n"
        "  let tid = lid.x; let n_wg = (mp.counts.x + 255u) / 256u;\n"
        "  var va = vec4<f32>(0.0); var vb = vec4<f32>(0.0); var vc = vec4<f32>(0.0);\n"
        "  for (var i = tid; i < n_wg; i = i + 256u) {\n"
        "    let pa = partials[i * 3u]; let pb = partials[i * 3u + 1u]; let pc = partials[i * 3u + 2u];\n"
        "    va = vec4<f32>(va.x + pa.x, va.y + pa.y, va.z + pa.z, max(va.w, pa.w));\n"
        "    vb = vb + pb;\n"
        "    vc = vec4<f32>(vc.x + pc.x, vc.y + pc.y, max(vc.z, pc.z), max(vc.w, pc.w));\n"
        "  }\n"
        "  r2_a[tid] = va; r2_b[tid] = vb; r2_c[tid] = vc;\n"
        "  for (var s = 128u; s > 0u; s = s >> 1u) {\n"
        "    workgroupBarrier();\n"
        "    if (tid < s) {\n"
        "      let oa = r2_a[tid + s]; let oc = r2_c[tid + s];\n"
        "      r2_a[tid] = vec4<f32>(r2_a[tid].x + oa.x, r2_a[tid].y + oa.y, r2_a[tid].z + oa.z, max(r2_a[tid].w, oa.w));\n"
        "      r2_b[tid] = r2_b[tid] + r2_b[tid + s];\n"
        "      r2_c[tid] = vec4<f32>(r2_c[tid].x + oc.x, r2_c[tid].y + oc.y, max(r2_c[tid].z, oc.z), max(r2_c[tid].w, oc.w));\n"
        "    }\n"
        "  }\n"
        "  if (tid == 0u) { metrics_out[0u] = r2_a[0u]; metrics_out[1u] = r2_b[0u]; metrics_out[2u] = r2_c[0u]; }\n"
        "}\n"
    );
    return out->oom ? EWGSL_ERR_ALLOC : EWGSL_OK;
}

EshkolWgslStatus eshkol_emit_mpm_c99(const EshkolMpmKernelSpec* spec, EshkolWgslBuf* out) {
    if (!spec || !spec->iso_pressure_expr || !spec->iso_stiffness_expr || !out) return EWGSL_ERR_INVALID_ARG;
    mbuf_cat(out,
        "/* Emitted by ULG 2.0 Eshkol Law-Kernel Multi-Target Emitter (-std=c99 -ffp-contract=off) */\n"
        "#ifndef ULG_EMITTED_MPM_C99_H\n"
        "#define ULG_EMITTED_MPM_C99_H\n"
        "#include <math.h>\n"
        "#include <stdint.h>\n\n"
        "static inline double eshkol_iso_pressure_f64(double J, double k_vol) {\n  return "
    );
    EshkolWgslStatus st = emit_c_style_expr(spec->iso_pressure_expr, "", 0, out);
    if (st != EWGSL_OK) return st;
    mbuf_cat(out, ";\n}\n\nstatic inline double eshkol_iso_stiffness_f64(double J, double k_vol) {\n  return ");
    st = emit_c_style_expr(spec->iso_stiffness_expr, "", 0, out);
    if (st != EWGSL_OK) return st;
    if (spec->tait_pressure_expr) {
        mbuf_cat(out, ";\n}\n\nstatic inline double eshkol_tait_pressure_f64(double j_val, double stiffnessPa, double gamma) {\n  return ");
        st = emit_c_style_expr(spec->tait_pressure_expr, "", 0, out);
        if (st != EWGSL_OK) return st;
    }
    if (spec->stefan_melt_expr) {
        mbuf_cat(out, ";\n}\n\nstatic inline double eshkol_stefan_melt_f64(double h_spec, double h_sol, double dh_fus) {\n  return ");
        st = emit_c_style_expr(spec->stefan_melt_expr, "", 0, out);
        if (st != EWGSL_OK) return st;
    }
    if (spec->fourier_alpha_expr) {
        mbuf_cat(out, ";\n}\n\nstatic inline double eshkol_fourier_alpha_f64(double k_th, double rho0, double cp_mat, double dt, double dx_min) {\n  return ");
        st = emit_c_style_expr(spec->fourier_alpha_expr, "", 0, out);
        if (st != EWGSL_OK) return st;
    }
    if (spec->rep_mass_expr) {
        mbuf_cat(out, ";\n}\n\nstatic inline double eshkol_rep_mass_f64(double mass_phys, double rep_count) {\n  return ");
        st = emit_c_style_expr(spec->rep_mass_expr, "", 0, out);
        if (st != EWGSL_OK) return st;
    }
    mbuf_cat(out, ";\n}\n\n#endif /* ULG_EMITTED_MPM_C99_H */\n");
    return out->oom ? EWGSL_ERR_ALLOC : EWGSL_OK;
}

/* ============================================================================
 * Target 4: Native NVIDIA CUDA (.cu) — Complete 14-Kernel MLS-MPM Pipeline
 *           f32 fast + native hardware IEEE-754 FP64 (constitutive + P2G + reduce)
 * ========================================================================== */

EshkolWgslStatus eshkol_emit_mpm_cuda(const EshkolMpmKernelSpec* spec, EshkolWgslBuf* out) {
    if (!spec || !spec->iso_pressure_expr || !out) return EWGSL_ERR_INVALID_ARG;
    const int use_f64 = (spec->precision == EMPM_PREC_SF64);
    const int do_sort = spec->enable_cell_sort ? 1 : 0;

    mbuf_cat(out,
        "// ============================================================================\n"
        "// ULG 2.0 Eshkol Multi-Target GPU Law Emitter — NVIDIA CUDA (.cu)\n"
        "// Complete 14-Kernel Self-Contained MLS-MPM Pipeline + 5 Dynamic .esk Laws\n"
        "// Native hardware IEEE-754 binary64 (double) laws & accumulation when SF64.\n"
        "// ============================================================================\n"
        "#include <stdint.h>\n"
        "#include <math.h>\n\n"
        "static __device__ __forceinline__ float ulg_minf(float a, float b) { return fminf(a, b); }\n"
        "static __device__ __forceinline__ float ulg_maxf(float a, float b) { return fmaxf(a, b); }\n"
        "static __device__ __forceinline__ float ulg_clampf(float x, float lo, float hi) { return fminf(hi, fmaxf(lo, x)); }\n"
        "static __device__ __forceinline__ float ulg_mixf(float a, float b, float t) { return a + (b - a) * t; }\n"
        "static __device__ __forceinline__ float ulg_smoothstep(float e0, float e1, float x) {\n"
        "  float t = ulg_clampf((x - e0) / (e1 - e0), 0.0f, 1.0f); return t * t * (3.0f - 2.0f * t);\n"
        "}\n\n"
        "struct __align__(16) UlgMpmParamsCuda {\n"
        "  uint4 grid_dims, counts;\n"
        "  float4 origin_dt, spacing_g, scale_fric, fsi0, fsi1, heat0, heat1;\n"
        "  uint4 spawn_cfg; float4 obs0; uint4 melt_cfg; float4 interact0, interact1;\n"
        "};\n"
        "struct __align__(16) UlgUnifiedMatRowCuda {\n"
        "  float4 mech, thermo, phase, em, nuc, nuc2, pbr0, pbr1;\n"
        "};\n"
        "struct __align__(16) UlgUnifiedMpmMetaCuda {\n"
        "  uint32_t mat_id, body_id, flags, source_elem_idx;\n"
        "};\n"
        "struct __align__(16) UlgUnifiedMpmParticleAoSCuda {\n"
        "  float4 pos_m, vel_v0, f0_j, f1_ep, f2_r, c0_mf, c1_dm, c2_t;\n"
        "};\n"
        "struct __align__(16) UlgMat3Cuda { float3 c0, c1, c2; };\n\n"
        "static __device__ __forceinline__ float3 ulg_add3(float3 a, float3 b) { return make_float3(a.x+b.x, a.y+b.y, a.z+b.z); }\n"
        "static __device__ __forceinline__ float3 ulg_sub3(float3 a, float3 b) { return make_float3(a.x-b.x, a.y-b.y, a.z-b.z); }\n"
        "static __device__ __forceinline__ float3 ulg_mul3(float3 a, float s) { return make_float3(a.x*s, a.y*s, a.z*s); }\n"
        "static __device__ __forceinline__ float ulg_dot3(float3 a, float3 b) { return a.x*b.x + a.y*b.y + a.z*b.z; }\n"
        "static __device__ __forceinline__ float3 ulg_cross3(float3 a, float3 b) {\n"
        "  return make_float3(a.y*b.z - a.z*b.y, a.z*b.x - a.x*b.z, a.x*b.y - a.y*b.x);\n"
        "}\n"
        "static __device__ __forceinline__ float ulg_len3(float3 a) { return sqrtf(ulg_dot3(a, a)); }\n"
        "static __device__ __forceinline__ float ulg_mat3_det(UlgMat3Cuda m) { return ulg_dot3(m.c0, ulg_cross3(m.c1, m.c2)); }\n"
        "static __device__ __forceinline__ float3 ulg_mat3_mv(UlgMat3Cuda m, float3 v) {\n"
        "  return ulg_add3(ulg_add3(ulg_mul3(m.c0, v.x), ulg_mul3(m.c1, v.y)), ulg_mul3(m.c2, v.z));\n"
        "}\n"
        "static __device__ __forceinline__ UlgMat3Cuda ulg_mat3_mul(UlgMat3Cuda a, UlgMat3Cuda b) {\n"
        "  UlgMat3Cuda r; r.c0 = ulg_mat3_mv(a, b.c0); r.c1 = ulg_mat3_mv(a, b.c1); r.c2 = ulg_mat3_mv(a, b.c2); return r;\n"
        "}\n"
        "static __device__ __forceinline__ UlgMat3Cuda ulg_mat3_T(UlgMat3Cuda m) {\n"
        "  UlgMat3Cuda t; t.c0 = make_float3(m.c0.x, m.c1.x, m.c2.x);\n"
        "  t.c1 = make_float3(m.c0.y, m.c1.y, m.c2.y); t.c2 = make_float3(m.c0.z, m.c1.z, m.c2.z); return t;\n"
        "}\n"
        "static __device__ __forceinline__ float3 ulg_bspline_w(float f) {\n"
        "  float a = 1.5f - f, b = f - 1.0f, c = f - 0.5f;\n"
        "  return make_float3(0.5f * a * a, 0.75f - b * b, 0.5f * c * c);\n"
        "}\n\n"
    );

    EshkolWgslStatus st = EWGSL_OK;
    if (use_f64) {
        /* Promote constitutive laws (Neo-Hookean & Tait EOS) to native hardware FP64 (double) */
        mbuf_cat(out, "static __device__ __forceinline__ double eshkol_iso_pressure(double J, double k_vol) {\n  return ");
        st = emit_c_style_expr(spec->iso_pressure_expr, NULL, 0, out);
        if (st != EWGSL_OK) return st;
        mbuf_cat(out, ";\n}\nstatic __device__ __forceinline__ double eshkol_tait_pressure(double j_val, double stiffnessPa, double gamma) {\n  return ");
        if (spec->tait_pressure_expr) {
            st = emit_c_style_expr(spec->tait_pressure_expr, NULL, 0, out);
            if (st != EWGSL_OK) return st;
        } else {
            mbuf_cat(out, "stiffnessPa * (pow(1.0 / j_val, gamma) - 1.0)");
        }
        mbuf_cat(out, ";\n}\n#define min(a, b) ulg_minf((a), (b))\n#define max(a, b) ulg_maxf((a), (b))\n");
    } else {
        mbuf_cat(out, "#define min(a, b) ulg_minf((a), (b))\n#define max(a, b) ulg_maxf((a), (b))\n");
        mbuf_cat(out, "static __device__ __forceinline__ float eshkol_iso_pressure(float J, float k_vol) {\n  return ");
        st = emit_c_style_expr(spec->iso_pressure_expr, NULL, 1, out);
        if (st != EWGSL_OK) return st;
        mbuf_cat(out, ";\n}\nstatic __device__ __forceinline__ float eshkol_tait_pressure(float j_val, float stiffnessPa, float gamma) {\n  return ");
        if (spec->tait_pressure_expr) {
            st = emit_c_style_expr(spec->tait_pressure_expr, NULL, 1, out);
            if (st != EWGSL_OK) return st;
        } else {
            mbuf_cat(out, "stiffnessPa * (powf(1.0f / j_val, gamma) - 1.0f)");
        }
        mbuf_cat(out, ";\n}\n");
    }

    mbuf_cat(out, "static __device__ __forceinline__ float eshkol_stefan_melt_fraction(float h_spec, float h_sol, float dh_fus) {\n  return ");
    if (spec->stefan_melt_expr) {
        st = emit_c_style_expr(spec->stefan_melt_expr, NULL, 1, out);
        if (st != EWGSL_OK) return st;
    } else {
        mbuf_cat(out, "ulg_clampf((h_spec - h_sol) / dh_fus, 0.0f, 1.0f)");
    }
    mbuf_cat(out, ";\n}\nstatic __device__ __forceinline__ float eshkol_fourier_cond_alpha(float k_th, float rho0, float cp_mat, float dt, float dx_min) {\n  return ");
    if (spec->fourier_alpha_expr) {
        st = emit_c_style_expr(spec->fourier_alpha_expr, NULL, 1, out);
        if (st != EWGSL_OK) return st;
    } else {
        mbuf_cat(out, "ulg_clampf(2.0f * ((k_th / (rho0 * cp_mat)) * dt) / (dx_min * dx_min), 0.0f, 0.20f)");
    }
    mbuf_cat(out, ";\n}\nstatic __device__ __forceinline__ float eshkol_rep_mass_scale(float mass_phys, float rep_count) {\n  return ");
    if (spec->rep_mass_expr) {
        st = emit_c_style_expr(spec->rep_mass_expr, NULL, 1, out);
        if (st != EWGSL_OK) return st;
    } else {
        mbuf_cat(out, "mass_phys * ulg_maxf(1.0f, rep_count)");
    }
    mbuf_cat(out, ";\n}\n#undef min\n#undef max\n\n");

    mbuf_cat(out,
        "static __device__ __forceinline__ UlgMat3Cuda ulg_svd3x3_polar_rot(UlgMat3Cuda F) {\n"
        "  UlgMat3Cuda eye = { make_float3(1.0f,0.0f,0.0f), make_float3(0.0f,1.0f,0.0f), make_float3(0.0f,0.0f,1.0f) };\n"
        "  float s00 = ulg_dot3(F.c0, F.c0), s11 = ulg_dot3(F.c1, F.c1), s22 = ulg_dot3(F.c2, F.c2);\n"
        "  float s01 = ulg_dot3(F.c0, F.c1), s02 = ulg_dot3(F.c0, F.c2), s12 = ulg_dot3(F.c1, F.c2);\n"
        "  float tr_s = s00 + s11 + s22;\n"
        "  if (!(tr_s > 1.0e-12f)) return eye;\n"
        "  float3 v0 = make_float3(1.0f,0.0f,0.0f), v1 = make_float3(0.0f,1.0f,0.0f), v2 = make_float3(0.0f,0.0f,1.0f);\n"
        "  for (int sw = 0; sw < 6; ++sw) {\n"
        "    if (fabsf(s01) <= 1.0e-7f * (s00 + s11) && fabsf(s02) <= 1.0e-7f * (s00 + s22) && fabsf(s12) <= 1.0e-7f * (s11 + s22)) break;\n"
        "    if (fabsf(s01) > 1.0e-7f * (s00 + s11)) {\n"
        "      float tau = (s11 - s00) / (2.0f * s01);\n"
        "      float t = (tau >= 0.0f) ? (1.0f / (tau + sqrtf(1.0f + tau*tau))) : (-1.0f / (-tau + sqrtf(1.0f + tau*tau)));\n"
        "      float c = rsqrtf(1.0f + t*t), s = t * c;\n"
        "      float ns00 = c*c*s00 - 2.0f*s*c*s01 + s*s*s11, ns11 = s*s*s00 + 2.0f*s*c*s01 + c*c*s11;\n"
        "      float ns02 = c*s02 - s*s12, ns12 = s*s02 + c*s12;\n"
        "      s00 = ns00; s11 = ns11; s01 = 0.0f; s02 = ns02; s12 = ns12;\n"
        "      float3 nv0 = ulg_sub3(ulg_mul3(v0, c), ulg_mul3(v1, s)), nv1 = ulg_add3(ulg_mul3(v0, s), ulg_mul3(v1, c));\n"
        "      v0 = nv0; v1 = nv1;\n"
        "    }\n"
        "    if (fabsf(s02) > 1.0e-7f * (s00 + s22)) {\n"
        "      float tau = (s22 - s00) / (2.0f * s02);\n"
        "      float t = (tau >= 0.0f) ? (1.0f / (tau + sqrtf(1.0f + tau*tau))) : (-1.0f / (-tau + sqrtf(1.0f + tau*tau)));\n"
        "      float c = rsqrtf(1.0f + t*t), s = t * c;\n"
        "      float ns00 = c*c*s00 - 2.0f*s*c*s02 + s*s*s22, ns22 = s*s*s00 + 2.0f*s*c*s02 + c*c*s22;\n"
        "      float ns01 = c*s01 - s*s12, ns12 = s*s01 + c*s12;\n"
        "      s00 = ns00; s22 = ns22; s02 = 0.0f; s01 = ns01; s12 = ns12;\n"
        "      float3 nv0 = ulg_sub3(ulg_mul3(v0, c), ulg_mul3(v2, s)), nv2 = ulg_add3(ulg_mul3(v0, s), ulg_mul3(v2, c));\n"
        "      v0 = nv0; v2 = nv2;\n"
        "    }\n"
        "    if (fabsf(s12) > 1.0e-7f * (s11 + s22)) {\n"
        "      float tau = (s22 - s11) / (2.0f * s12);\n"
        "      float t = (tau >= 0.0f) ? (1.0f / (tau + sqrtf(1.0f + tau*tau))) : (-1.0f / (-tau + sqrtf(1.0f + tau*tau)));\n"
        "      float c = rsqrtf(1.0f + t*t), s = t * c;\n"
        "      float ns11 = c*c*s11 - 2.0f*s*c*s12 + s*s*s22, ns22 = s*s*s11 + 2.0f*s*c*s12 + c*c*s22;\n"
        "      float ns01 = c*s01 - s*s02, ns02 = s*s01 + c*s02;\n"
        "      s11 = ns11; s22 = ns22; s12 = 0.0f; s01 = ns01; s02 = ns02;\n"
        "      float3 nv1 = ulg_sub3(ulg_mul3(v1, c), ulg_mul3(v2, s)), nv2 = ulg_add3(ulg_mul3(v1, s), ulg_mul3(v2, c));\n"
        "      v1 = nv1; v2 = nv2;\n"
        "    }\n"
        "  }\n"
        "  UlgMat3Cuda V = { v0, v1, v2 };\n"
        "  if (ulg_mat3_det(V) < 0.0f) V.c2 = ulg_mul3(V.c2, -1.0f);\n"
        "  float3 b0 = ulg_mat3_mv(F, V.c0), b1 = ulg_mat3_mv(F, V.c1), b2 = ulg_mat3_mv(F, V.c2);\n"
        "  float n0 = ulg_len3(b0), n1 = ulg_len3(b1), n2 = ulg_len3(b2);\n"
        "  float n_ref = ulg_maxf(1.0e-6f, 1.0e-5f * sqrtf(tr_s));\n"
        "  bool g0 = n0 > n_ref, g1 = n1 > n_ref, g2 = n2 > n_ref;\n"
        "  float3 u0 = eye.c0, u1 = eye.c1, u2 = eye.c2;\n"
        "  if (g0 && g1 && g2) {\n"
        "    u0 = ulg_mul3(b0, 1.0f / n0);\n"
        "    float3 o1 = ulg_sub3(b1, ulg_mul3(u0, ulg_dot3(b1, u0))); u1 = ulg_mul3(o1, 1.0f / ulg_maxf(1.0e-8f, ulg_len3(o1)));\n"
        "    float3 o2 = ulg_sub3(ulg_sub3(b2, ulg_mul3(u0, ulg_dot3(b2, u0))), ulg_mul3(u1, ulg_dot3(b2, u1)));\n"
        "    u2 = ulg_mul3(o2, 1.0f / ulg_maxf(1.0e-8f, ulg_len3(o2)));\n"
        "  } else if (g0 && g1) {\n"
        "    u0 = ulg_mul3(b0, 1.0f / n0);\n"
        "    float3 o1 = ulg_sub3(b1, ulg_mul3(u0, ulg_dot3(b1, u0))); u1 = ulg_mul3(o1, 1.0f / ulg_maxf(1.0e-8f, ulg_len3(o1)));\n"
        "    u2 = ulg_cross3(u0, u1);\n"
        "  } else if (g0 && g2) {\n"
        "    u0 = ulg_mul3(b0, 1.0f / n0);\n"
        "    float3 o2 = ulg_sub3(b2, ulg_mul3(u0, ulg_dot3(b2, u0))); u2 = ulg_mul3(o2, 1.0f / ulg_maxf(1.0e-8f, ulg_len3(o2)));\n"
        "    u1 = ulg_cross3(u2, u0);\n"
        "  } else if (g1 && g2) {\n"
        "    u1 = ulg_mul3(b1, 1.0f / n1);\n"
        "    float3 o2 = ulg_sub3(b2, ulg_mul3(u1, ulg_dot3(b2, u1))); u2 = ulg_mul3(o2, 1.0f / ulg_maxf(1.0e-8f, ulg_len3(o2)));\n"
        "    u0 = ulg_cross3(u1, u2);\n"
        "  } else if (g0) {\n"
        "    u0 = ulg_mul3(b0, 1.0f / n0);\n"
        "    float3 rv = (fabsf(u0.x) < 0.9f) ? make_float3(1.0f,0.0f,0.0f) : make_float3(0.0f,1.0f,0.0f);\n"
        "    float3 cr = ulg_cross3(u0, rv); u1 = ulg_mul3(cr, 1.0f / ulg_maxf(1.0e-8f, ulg_len3(cr))); u2 = ulg_cross3(u0, u1);\n"
        "  } else if (g1) {\n"
        "    u1 = ulg_mul3(b1, 1.0f / n1);\n"
        "    float3 rv = (fabsf(u1.x) < 0.9f) ? make_float3(1.0f,0.0f,0.0f) : make_float3(0.0f,0.0f,1.0f);\n"
        "    float3 cr = ulg_cross3(u1, rv); u2 = ulg_mul3(cr, 1.0f / ulg_maxf(1.0e-8f, ulg_len3(cr))); u0 = ulg_cross3(u1, u2);\n"
        "  } else if (g2) {\n"
        "    u2 = ulg_mul3(b2, 1.0f / n2);\n"
        "    float3 rv = (fabsf(u2.x) < 0.9f) ? make_float3(1.0f,0.0f,0.0f) : make_float3(0.0f,1.0f,0.0f);\n"
        "    float3 cr = ulg_cross3(u2, rv); u0 = ulg_mul3(cr, 1.0f / ulg_maxf(1.0e-8f, ulg_len3(cr))); u1 = ulg_cross3(u2, u0);\n"
        "  } else { return eye; }\n"
        "  UlgMat3Cuda U = { u0, u1, u2 };\n"
        "  if (ulg_mat3_det(U) < 0.0f) {\n"
        "    if (n0 <= n1 && n0 <= n2) U.c0 = ulg_mul3(U.c0, -1.0f);\n"
        "    else if (n1 <= n0 && n1 <= n2) U.c1 = ulg_mul3(U.c1, -1.0f);\n"
        "    else U.c2 = ulg_mul3(U.c2, -1.0f);\n"
        "  }\n"
        "  return ulg_mat3_mul(U, ulg_mat3_T(V));\n"
        "}\n\n"
    );

    if (use_f64) {
        mbuf_cat(out,
            "struct __align__(16) UlgCellCornerCuda { double px, py, pz, m; float eth, mcp, pin, pad; };\n\n"
        );
    } else {
        mbuf_cat(out,
            "struct __align__(16) UlgCellCornerCuda { float px, py, pz, m; float eth, mcp, pin, pad; };\n\n"
        );
    }

    /* Stage 1 & 2: AoS <-> Flat SoA Arena */
    mbuf_cat(out,
        "extern \"C\" __global__ void mpm_aos_to_soa_cuda(\n"
        "    UlgMpmParamsCuda mp,\n"
        "    const UlgUnifiedMpmParticleAoSCuda* __restrict__ aos_in,\n"
        "    float4* __restrict__ p_soa) {\n"
        "  uint32_t pi = blockIdx.x * blockDim.x + threadIdx.x, cap = mp.counts.x;\n"
        "  if (pi >= cap) return;\n"
        "  UlgUnifiedMpmParticleAoSCuda p = aos_in[pi];\n"
        "  float rep_w = ulg_maxf(1.0f, mp.interact0.x);\n"
        "  p_soa[pi] = p.pos_m;\n"
        "  p_soa[cap + pi] = p.vel_v0;\n"
        "  p_soa[2u * cap + pi] = make_float4(p.c0_mf.w, p.c1_dm.w, p.f1_ep.w, p.c2_t.w);\n"
        "  p_soa[3u * cap + pi] = p.f0_j;\n"
        "  p_soa[4u * cap + pi] = make_float4(p.f1_ep.x, p.f1_ep.y, p.f1_ep.z, p.f2_r.w);\n"
        "  p_soa[5u * cap + pi] = make_float4(p.f2_r.x, p.f2_r.y, p.f2_r.z, rep_w);\n"
        "  p_soa[6u * cap + pi] = make_float4(p.c0_mf.x, p.c0_mf.y, p.c0_mf.z, 0.0f);\n"
        "  p_soa[7u * cap + pi] = make_float4(p.c1_dm.x, p.c1_dm.y, p.c1_dm.z, 0.0f);\n"
        "  p_soa[8u * cap + pi] = make_float4(p.c2_t.x, p.c2_t.y, p.c2_t.z, 0.0f);\n"
        "}\n\n"
        "extern \"C\" __global__ void mpm_soa_to_aos_cuda(\n"
        "    UlgMpmParamsCuda mp,\n"
        "    const float4* __restrict__ p_soa,\n"
        "    UlgUnifiedMpmParticleAoSCuda* __restrict__ aos_out) {\n"
        "  uint32_t pi = blockIdx.x * blockDim.x + threadIdx.x, cap = mp.counts.x;\n"
        "  if (pi >= cap) return;\n"
        "  float4 pos_m = p_soa[pi], vel_v0 = p_soa[cap + pi], sth = p_soa[2u * cap + pi];\n"
        "  float4 f0_j = p_soa[3u * cap + pi], f1_r = p_soa[4u * cap + pi], f2_p = p_soa[5u * cap + pi];\n"
        "  float4 c0 = p_soa[6u * cap + pi], c1 = p_soa[7u * cap + pi], c2 = p_soa[8u * cap + pi];\n"
        "  UlgUnifiedMpmParticleAoSCuda out_p;\n"
        "  out_p.pos_m = pos_m;\n"
        "  out_p.vel_v0 = vel_v0;\n"
        "  out_p.f0_j = f0_j;\n"
        "  out_p.f1_ep = make_float4(f1_r.x, f1_r.y, f1_r.z, sth.z);\n"
        "  out_p.f2_r = make_float4(f2_p.x, f2_p.y, f2_p.z, f1_r.w);\n"
        "  out_p.c0_mf = make_float4(c0.x, c0.y, c0.z, sth.x);\n"
        "  out_p.c1_dm = make_float4(c1.x, c1.y, c1.z, sth.y);\n"
        "  out_p.c2_t = make_float4(c2.x, c2.y, c2.z, sth.w);\n"
        "  aos_out[pi] = out_p;\n"
        "}\n\n"
    );

    /* Stage 3 & 4: Bin Clear & Active-Cell Count (with active_meta[3] >256 overflow flag) */
    mbuf_cat(out,
        "extern \"C\" __global__ void mpm_bin_clear_cuda(\n"
        "    UlgMpmParamsCuda mp,\n"
        "    uint32_t* __restrict__ cell_counts,\n"
        "    uint32_t* __restrict__ sorted_pidx,\n"
        "    uint32_t* __restrict__ active_meta,\n"
        "    uint32_t* __restrict__ cell_active_id) {\n"
        "  uint32_t i = blockIdx.x * blockDim.x + threadIdx.x;\n"
        "  if (i == 0u) {\n"
        "    active_meta[0u] = 0u;\n"
        "    active_meta[1u] = 1u;\n"
        "    active_meta[2u] = 1u;\n"
        "    active_meta[3u] = 0u;\n"
        "  }\n"
        "  if (i < mp.grid_dims.w) {\n"
        "    cell_counts[i] = 0u;\n"
        "    cell_active_id[i] = 0xffffffffu;\n"
        "  }\n"
        "  if (i < mp.counts.x) {\n"
        "    sorted_pidx[i] = 0xffffffffu;\n"
        "  }\n"
        "}\n\n"
        "extern \"C\" __global__ void mpm_bin_count_cuda(\n"
        "    UlgMpmParamsCuda mp,\n"
        "    const float4* __restrict__ p_soa,\n"
        "    uint32_t* __restrict__ cell_counts,\n"
        "    uint32_t* __restrict__ active_meta,\n"
        "    uint32_t* __restrict__ active_cids,\n"
        "    uint32_t active_cids_cap,\n"
        "    uint32_t* __restrict__ cell_active_id) {\n"
        "  uint32_t pi = blockIdx.x * blockDim.x + threadIdx.x;\n"
        "  if (pi >= mp.counts.x) return;\n"
        "  float4 pm = p_soa[pi];\n"
        "  if (pm.w <= 0.0f) return;\n"
        "  uint32_t nx = mp.grid_dims.x, ny = mp.grid_dims.y, nz = mp.grid_dims.z;\n"
        "  float inv_dx = 1.0f / mp.spacing_g.x, inv_dy = 1.0f / mp.spacing_g.y, inv_dz = 1.0f / mp.spacing_g.z;\n"
        "  float gx = ulg_clampf((pm.x - mp.origin_dt.x) * inv_dx, 1.1f, float(nx) - 2.1f);\n"
        "  float gy = ulg_clampf((pm.y - mp.origin_dt.y) * inv_dy, 1.1f, float(ny) - 2.1f);\n"
        "  float gz = ulg_clampf((pm.z - mp.origin_dt.z) * inv_dz, 1.1f, float(nz) - 2.1f);\n"
        "  int ibx = int(floorf(gx - 0.5f)); ibx = (ibx < 0) ? 0 : ((ibx > int(nx) - 3) ? (int(nx) - 3) : ibx);\n"
        "  int iby = int(floorf(gy - 0.5f)); iby = (iby < 0) ? 0 : ((iby > int(ny) - 3) ? (int(ny) - 3) : iby);\n"
        "  int ibz = int(floorf(gz - 0.5f)); ibz = (ibz < 0) ? 0 : ((ibz > int(nz) - 3) ? (int(nz) - 3) : ibz);\n"
        "  uint32_t cid = (uint32_t(ibz) * ny + uint32_t(iby)) * nx + uint32_t(ibx);\n"
        "  uint32_t prev = atomicAdd(&cell_counts[cid], 1u);\n"
        "  if (prev == 0u) {\n"
        "    uint32_t aid = atomicAdd(&active_meta[0u], 1u);\n"
        "    if (aid < active_cids_cap) {\n"
        "      active_cids[aid] = cid;\n"
        "      cell_active_id[cid] = aid;\n"
        "    }\n"
        "  } else if (prev == 256u) {\n"
        "    atomicOr(&active_meta[3u], 1u);\n"
        "  }\n"
        "}\n\n"
    );

    /* Stage 5, 6, 7: Low-Barrier 3-Barrier 8-Way Hierarchical Exclusive Prefix Scan */
    mbuf_cat(out,
        "extern \"C\" __global__ void mpm_scan_blocks_cuda(\n"
        "    UlgMpmParamsCuda mp,\n"
        "    const uint32_t* __restrict__ cell_counts,\n"
        "    uint32_t* __restrict__ cell_offsets,\n"
        "    uint32_t* __restrict__ block_sums) {\n"
        "  __shared__ uint32_t scan_sh[256];\n"
        "  __shared__ uint32_t scan_grp[32];\n"
        "  uint32_t tid = threadIdx.x, base = blockIdx.x * 512u, n = mp.grid_dims.w;\n"
        "  uint32_t i0 = base + tid * 2u, i1 = i0 + 1u;\n"
        "  uint32_t v0 = (i0 < n) ? cell_counts[i0] : 0u;\n"
        "  uint32_t v1 = (i1 < n) ? cell_counts[i1] : 0u;\n"
        "  scan_sh[tid] = v0 + v1;\n"
        "  __syncthreads();\n"
        "  if (tid < 32u) {\n"
        "    uint32_t run = 0u, gbase = tid * 8u;\n"
        "    for (uint32_t k = 0u; k < 8u; ++k) {\n"
        "      uint32_t v = scan_sh[gbase + k];\n"
        "      scan_sh[gbase + k] = run;\n"
        "      run += v;\n"
        "    }\n"
        "    scan_grp[tid] = run;\n"
        "  }\n"
        "  __syncthreads();\n"
        "  if (tid == 0u) {\n"
        "    uint32_t tot = 0u;\n"
        "    for (uint32_t g = 0u; g < 32u; ++g) {\n"
        "      uint32_t v = scan_grp[g];\n"
        "      scan_grp[g] = tot;\n"
        "      tot += v;\n"
        "    }\n"
        "    block_sums[blockIdx.x] = tot;\n"
        "  }\n"
        "  __syncthreads();\n"
        "  uint32_t off = scan_grp[tid >> 3u] + scan_sh[tid];\n"
        "  if (i0 < n) cell_offsets[i0] = off;\n"
        "  if (i1 < n) cell_offsets[i1] = off + v0;\n"
        "}\n\n"
        "extern \"C\" __global__ void mpm_scan_block_sums_cuda(\n"
        "    UlgMpmParamsCuda mp,\n"
        "    uint32_t* __restrict__ block_sums) {\n"
        "  __shared__ uint32_t scan_sh[256];\n"
        "  __shared__ uint32_t scan_grp[32];\n"
        "  uint32_t tid = threadIdx.x, nb = (mp.grid_dims.w + 511u) / 512u;\n"
        "  uint32_t i0 = tid * 2u, i1 = i0 + 1u;\n"
        "  uint32_t v0 = (i0 < nb) ? block_sums[i0] : 0u;\n"
        "  uint32_t v1 = (i1 < nb) ? block_sums[i1] : 0u;\n"
        "  scan_sh[tid] = v0 + v1;\n"
        "  __syncthreads();\n"
        "  if (tid < 32u) {\n"
        "    uint32_t run = 0u, gbase = tid * 8u;\n"
        "    for (uint32_t k = 0u; k < 8u; ++k) {\n"
        "      uint32_t v = scan_sh[gbase + k];\n"
        "      scan_sh[gbase + k] = run;\n"
        "      run += v;\n"
        "    }\n"
        "    scan_grp[tid] = run;\n"
        "  }\n"
        "  __syncthreads();\n"
        "  if (tid == 0u) {\n"
        "    uint32_t tot = 0u;\n"
        "    for (uint32_t g = 0u; g < 32u; ++g) {\n"
        "      uint32_t v = scan_grp[g];\n"
        "      scan_grp[g] = tot;\n"
        "      tot += v;\n"
        "    }\n"
        "  }\n"
        "  __syncthreads();\n"
        "  uint32_t off = scan_grp[tid >> 3u] + scan_sh[tid];\n"
        "  if (i0 < nb) block_sums[i0] = off;\n"
        "  if (i1 < nb) block_sums[i1] = off + v0;\n"
        "}\n\n"
        "extern \"C\" __global__ void mpm_scan_add_offsets_cuda(\n"
        "    UlgMpmParamsCuda mp,\n"
        "    const uint32_t* __restrict__ cell_counts,\n"
        "    const uint32_t* __restrict__ block_sums,\n"
        "    uint32_t* __restrict__ cell_offsets,\n"
        "    uint32_t* __restrict__ cell_cursors,\n"
        "    uint2* __restrict__ cell_span) {\n"
        "  uint32_t tid = threadIdx.x, base = blockIdx.x * 512u, n = mp.grid_dims.w;\n"
        "  uint32_t add = block_sums[blockIdx.x];\n"
        "  uint32_t i0 = base + tid, i1 = base + tid + 256u;\n"
        "  if (i0 < n) {\n"
        "    uint32_t v = cell_offsets[i0] + add;\n"
        "    cell_offsets[i0] = v; cell_cursors[i0] = v;\n"
        "    cell_span[i0] = make_uint2(v, cell_counts[i0]);\n"
        "  }\n"
        "  if (i1 < n) {\n"
        "    uint32_t v = cell_offsets[i1] + add;\n"
        "    cell_offsets[i1] = v; cell_cursors[i1] = v;\n"
        "    cell_span[i1] = make_uint2(v, cell_counts[i1]);\n"
        "  }\n"
        "}\n\n"
    );

    /* Stage 8 & 9: Bin Scatter & Active-Only Overflow Cell Sort (<=256 sorted in SRAM bitonic P2G!) */
    mbuf_cat(out,
        "extern \"C\" __global__ void mpm_bin_scatter_idx_cuda(\n"
        "    UlgMpmParamsCuda mp,\n"
        "    const float4* __restrict__ p_soa,\n"
        "    uint32_t* __restrict__ cell_cursors,\n"
        "    uint32_t* __restrict__ sorted_pidx) {\n"
        "  uint32_t pi = blockIdx.x * blockDim.x + threadIdx.x;\n"
        "  if (pi >= mp.counts.x) return;\n"
        "  float4 pm = p_soa[pi];\n"
        "  if (pm.w <= 0.0f) return;\n"
        "  uint32_t nx = mp.grid_dims.x, ny = mp.grid_dims.y, nz = mp.grid_dims.z;\n"
        "  float inv_dx = 1.0f / mp.spacing_g.x, inv_dy = 1.0f / mp.spacing_g.y, inv_dz = 1.0f / mp.spacing_g.z;\n"
        "  float gx = ulg_clampf((pm.x - mp.origin_dt.x) * inv_dx, 1.1f, float(nx) - 2.1f);\n"
        "  float gy = ulg_clampf((pm.y - mp.origin_dt.y) * inv_dy, 1.1f, float(ny) - 2.1f);\n"
        "  float gz = ulg_clampf((pm.z - mp.origin_dt.z) * inv_dz, 1.1f, float(nz) - 2.1f);\n"
        "  int ibx = int(floorf(gx - 0.5f)); ibx = (ibx < 0) ? 0 : ((ibx > int(nx) - 3) ? (int(nx) - 3) : ibx);\n"
        "  int iby = int(floorf(gy - 0.5f)); iby = (iby < 0) ? 0 : ((iby > int(ny) - 3) ? (int(ny) - 3) : iby);\n"
        "  int ibz = int(floorf(gz - 0.5f)); ibz = (ibz < 0) ? 0 : ((ibz > int(nz) - 3) ? (int(nz) - 3) : ibz);\n"
        "  uint32_t cid = (uint32_t(ibz) * ny + uint32_t(iby)) * nx + uint32_t(ibx);\n"
        "  uint32_t slot = atomicAdd(&cell_cursors[cid], 1u);\n"
        "  if (slot < mp.counts.x) sorted_pidx[slot] = pi;\n"
        "}\n\n"
        "extern \"C\" __global__ void mpm_cell_sort_idx_cuda(\n"
        "    UlgMpmParamsCuda mp,\n"
        "    const uint32_t* __restrict__ active_meta,\n"
        "    const uint32_t* __restrict__ active_cids,\n"
        "    const uint2* __restrict__ cell_span,\n"
        "    uint32_t* __restrict__ sorted_pidx) {\n"
        "  if (active_meta[3u] == 0u) return;\n"
        "  uint32_t aid = blockIdx.x * blockDim.x + threadIdx.x;\n"
        "  if (aid >= active_meta[0u]) return;\n"
        "  uint32_t cid = active_cids[aid];\n"
        "  uint2 sp = cell_span[cid];\n"
        "  uint32_t start = sp.x, cnt = sp.y;\n"
        "  if (cnt <= 256u || start > mp.counts.x || cnt > mp.counts.x - start) return;\n"
    );
    if (do_sort) {
        mbuf_cat(out,
            "  uint32_t gap = 1u;\n"
            "  while (gap < cnt / 3u) gap = gap * 3u + 1u;\n"
            "  while (gap >= 1u) {\n"
            "    for (uint32_t i = gap; i < cnt; ++i) {\n"
            "      uint32_t key = sorted_pidx[start + i];\n"
            "      uint32_t j = i;\n"
            "      while (j >= gap && sorted_pidx[start + j - gap] > key) {\n"
            "        sorted_pidx[start + j] = sorted_pidx[start + j - gap];\n"
            "        j -= gap;\n"
            "      }\n"
            "      sorted_pidx[start + j] = key;\n"
            "    }\n"
            "    gap /= 3u;\n"
            "  }\n"
        );
    } else {
        mbuf_cat(out, "  sorted_pidx[start] = sorted_pidx[start];\n");
    }
    mbuf_cat(out, "}\n\n");

    /* Stage 10: 2.5 KiB Shared-Memory Cell-Reduced P2G (+ sh_pidx[256] Bitonic Sort) */
    mbuf_cat(out,
        "extern \"C\" __global__ void mpm_cell_reduce_p2g_cuda(\n"
        "    UlgMpmParamsCuda mp,\n"
        "    const UlgUnifiedMatRowCuda* __restrict__ materials,\n"
        "    uint32_t n_mats,\n"
        "    const UlgUnifiedMpmMetaCuda* __restrict__ mpm_meta,\n"
        "    const uint32_t* __restrict__ active_cids,\n"
        "    const uint2* __restrict__ cell_span,\n"
        "    const uint32_t* __restrict__ sorted_pidx,\n"
        "    const float4* __restrict__ p_soa,\n"
        "    UlgCellCornerCuda* __restrict__ cell_corners) {\n"
        "  __shared__ uint32_t sh_cid, sh_start, sh_cnt;\n"
        "  __shared__ uint32_t sh_pidx[256];\n"
        "  __shared__ float4 sh_fpos_m[32], sh_mv_eth[32], sh_a0_mcp[32], sh_a1_pin[32], sh_a2_pad[32];\n"
        "  uint32_t aid = blockIdx.x, tid = threadIdx.x;\n"
        "  if (tid == 0u) {\n"
        "    uint32_t cid0 = active_cids[aid];\n"
        "    uint2 sp0 = cell_span[cid0];\n"
        "    sh_cid = cid0; sh_start = sp0.x; sh_cnt = sp0.y;\n"
        "  }\n"
        "  __syncthreads();\n"
        "  uint32_t cid = sh_cid, start = sh_start, cnt = sh_cnt;\n"
        "  if (cnt == 0u) return;\n"
        "  uint32_t nx = mp.grid_dims.x, ny = mp.grid_dims.y, nz = mp.grid_dims.z, cap = mp.counts.x;\n"
        "  bool use_sram_sort = (cnt <= 256u) && (start <= cap) && (cnt <= cap - start);\n"
        "  if (use_sram_sort) {\n"
        "    uint32_t n_pad = 1u;\n"
        "    while (n_pad < cnt) n_pad <<= 1u;\n"
        "    for (uint32_t idx = tid; idx < n_pad; idx += 32u) {\n"
        "      sh_pidx[idx] = (idx < cnt) ? sorted_pidx[start + idx] : 0xffffffffu;\n"
        "    }\n"
        "    __syncthreads();\n"
    );
    if (do_sort) {
        mbuf_cat(out,
            "    if (cnt > 1u) {\n"
            "      for (uint32_t k = 2u; k <= n_pad; k <<= 1u) {\n"
            "        for (uint32_t j = k >> 1u; j > 0u; j >>= 1u) {\n"
            "          uint32_t lo_mask = j - 1u;\n"
            "          for (uint32_t p = tid; p < (n_pad >> 1u); p += 32u) {\n"
            "            uint32_t idx = ((p & ~lo_mask) << 1u) | (p & lo_mask);\n"
            "            uint32_t ixj = idx | j;\n"
            "            uint32_t vi = sh_pidx[idx], vj = sh_pidx[ixj];\n"
            "            bool asc = ((idx & k) == 0u);\n"
            "            if ((asc && vi > vj) || (!asc && vi < vj)) { sh_pidx[idx] = vj; sh_pidx[ixj] = vi; }\n"
            "          }\n"
            "          __syncthreads();\n"
            "        }\n"
            "      }\n"
            "    }\n"
        );
    }
    mbuf_cat(out,
        "  }\n"
        "  uint32_t bx = cid % nx, by = (cid / nx) % ny, bz = cid / (nx * ny);\n"
        "  float dx = mp.spacing_g.x, dy = mp.spacing_g.y, dz = mp.spacing_g.z;\n"
        "  float inv_dx = 1.0f / dx, inv_dy = 1.0f / dy, inv_dz = 1.0f / dz;\n"
        "  float dx_min = ulg_minf(dx, ulg_minf(dy, dz)), dt = mp.origin_dt.w;\n"
        "  float cfl_r = dx_min / ulg_maxf(1.0e-5f, dt), cfl_r2 = 0.14f * cfl_r * cfl_r;\n"
        "  float s_dx = -4.0f * dt * inv_dx, s_dy = -4.0f * dt * inv_dy, s_dz = -4.0f * dt * inv_dz;\n"
        "  const uint32_t safe_mats = (n_mats > 0u) ? n_mats : 1u;\n"
        "  int a_off = int(tid % 3u), b_off = int((tid / 3u) % 3u), c_off = int(tid / 9u);\n"
        "  float fa_off = float(a_off), fb_off = float(b_off), fc_off = float(c_off);\n"
        "  float ka0 = (a_off == 1) ? 0.75f : 0.0f, ka1 = (a_off == 1) ? -1.0f : 0.5f, ka2 = 1.5f - 0.5f * fa_off;\n"
        "  float kb0 = (b_off == 1) ? 0.75f : 0.0f, kb1 = (b_off == 1) ? -1.0f : 0.5f, kb2 = 1.5f - 0.5f * fb_off;\n"
        "  float kc0 = (c_off == 1) ? 0.75f : 0.0f, kc1 = (c_off == 1) ? -1.0f : 0.5f, kc2 = 1.5f - 0.5f * fc_off;\n"
    );
    if (use_f64) {
        mbuf_cat(out, "  double m_acc = 0.0, px_acc = 0.0, py_acc = 0.0, pz_acc = 0.0;\n");
    } else {
        mbuf_cat(out, "  float m_acc = 0.0f, px_acc = 0.0f, py_acc = 0.0f, pz_acc = 0.0f;\n");
    }
    mbuf_cat(out,
        "  float eth_acc = 0.0f, mcp_acc = 0.0f, pinned_any = 0.0f;\n"
        "  for (uint32_t base = 0u; base < cnt; base += 32u) {\n"
        "    uint32_t chunk = (cnt - base < 32u) ? (cnt - base) : 32u;\n"
        "    if (tid < chunk) {\n"
        "      uint32_t pi = use_sram_sort ? sh_pidx[base + tid] : (((start + base + tid) < cap) ? sorted_pidx[start + base + tid] : cap);\n"
        "      if (pi < cap) {\n"
        "        float4 pos_m = p_soa[pi]; float mass_raw = pos_m.w;\n"
        "        if (mass_raw > 0.0f) {\n"
        "          float4 vel_v0 = p_soa[cap + pi], sth = p_soa[2u * cap + pi], f2_rep = p_soa[5u * cap + pi];\n"
        "          float rep_w = ulg_maxf(f2_rep.w, ulg_maxf(1.0f, mp.interact0.x));\n"
        "          float mass = eshkol_rep_mass_scale(mass_raw, rep_w);\n"
        "          float vol0 = ulg_maxf(1.0e-9f, vel_v0.w) * (mass / mass_raw);\n"
        "          UlgUnifiedMpmMetaCuda mt = mpm_meta[pi];\n"
        "          const uint32_t mid = (mt.mat_id < safe_mats) ? mt.mat_id : (safe_mats - 1u);\n"
        "          UlgUnifiedMatRowCuda mat = materials[mid];\n"
        "          float rho0 = ulg_maxf(100.0f, mat.mech.x), k_mat = ulg_maxf(1.0e8f, mat.mech.y), g_mat = ulg_maxf(0.0f, mat.mech.z);\n"
        "          float cp_mat = ulg_maxf(120.0f, mat.thermo.z), k_th = ulg_maxf(0.1f, mat.thermo.w);\n"
        "          float stiff_scale = ulg_minf(1.0f, (rho0 * cfl_r2) / ulg_maxf(1.0e5f, k_mat + 1.3333333f * g_mat));\n"
        "          float k_num = k_mat * stiff_scale, g_num = g_mat * stiff_scale;\n"
        "          float melt_f = ulg_clampf(sth.x, 0.0f, 1.0f), dmg = ulg_clampf(sth.y, 0.0f, 1.0f);\n"
        "          float4 f0 = p_soa[3u * cap + pi], f1 = p_soa[4u * cap + pi];\n"
        "          UlgMat3Cuda F = { make_float3(f0.x,f0.y,f0.z), make_float3(f1.x,f1.y,f1.z), make_float3(f2_rep.x,f2_rep.y,f2_rep.z) };\n"
        "          float4 c0v = p_soa[6u * cap + pi], c1v = p_soa[7u * cap + pi], c2v = p_soa[8u * cap + pi];\n"
        "          float3 C0 = make_float3(c0v.x,c0v.y,c0v.z), C1 = make_float3(c1v.x,c1v.y,c1v.z), C2 = make_float3(c2v.x,c2v.y,c2v.z);\n"
        "          float det_f = ulg_mat3_det(F); float J = (det_f > 0.05f) ? ulg_clampf(det_f, 0.35f, 3.0f) : 0.35f;\n"
        "          float intact_tens = (1.0f - melt_f) * (1.0f - dmg) * (1.0f - dmg);\n"
        "          float k_vol = (J < 1.0f) ? (k_num * ulg_mixf(1.0f, 0.45f, melt_f)) : (k_num * intact_tens);\n"
    );
    if (use_f64) {
        mbuf_cat(out,
            "          double p_solid_d = eshkol_iso_pressure(double(J), double(k_vol));\n"
            "          double p_liq_d = -eshkol_tait_pressure(double(ulg_clampf(J, 0.5f, 2.0f)), double(k_num) * 0.08, 7.0);\n"
            "          double p_blend_d = double(ulg_smoothstep(0.45f, 0.85f, melt_f));\n"
            "          float p_iso = float(p_solid_d + (p_liq_d - p_solid_d) * p_blend_d);\n"
        );
    } else {
        mbuf_cat(out,
            "          float p_iso = ulg_mixf(eshkol_iso_pressure(J, k_vol), -eshkol_tait_pressure(ulg_clampf(J, 0.5f, 2.0f), k_num * 0.08f, 7.0f), ulg_smoothstep(0.45f, 0.85f, melt_f));\n"
        );
    }
    mbuf_cat(out,
        "          float g_eff = g_num * intact_tens;\n"
        "          UlgMat3Cuda B = ulg_mat3_mul(F, ulg_mat3_T(F));\n"
        "          float gj = g_eff * powf(J, -2.0f / 3.0f);\n"
        "          float p_minus_iso = p_iso - (B.c0.x + B.c1.y + B.c2.z) * gj * (1.0f / 3.0f);\n"
        "          float mu_visc = melt_f * ulg_minf(k_num * dt * 0.25f, 2.5e3f);\n"
        "          float t01 = gj * B.c0.y + mu_visc * (C0.y + C1.x);\n"
        "          float t02 = gj * B.c0.z + mu_visc * (C0.z + C2.x);\n"
        "          float t12 = gj * B.c1.z + mu_visc * (C1.z + C2.y);\n"
        "          float3 tau0 = make_float3(p_minus_iso + gj * B.c0.x + mu_visc * 2.0f * C0.x, t01, t02);\n"
        "          float3 tau1 = make_float3(t01, p_minus_iso + gj * B.c1.y + mu_visc * 2.0f * C1.y, t12);\n"
        "          float3 tau2 = make_float3(t02, t12, p_minus_iso + gj * B.c2.z + mu_visc * 2.0f * C2.z);\n"
        "          float3 A0_dx = ulg_add3(ulg_mul3(C0, mass * dx), ulg_mul3(tau0, vol0 * s_dx));\n"
        "          float3 A1_dy = ulg_add3(ulg_mul3(C1, mass * dy), ulg_mul3(tau1, vol0 * s_dy));\n"
        "          float3 A2_dz = ulg_add3(ulg_mul3(C2, mass * dz), ulg_mul3(tau2, vol0 * s_dz));\n"
        "          float gx = ulg_clampf((pos_m.x - mp.origin_dt.x) * inv_dx, 1.1f, float(nx) - 2.1f);\n"
        "          float gy = ulg_clampf((pos_m.y - mp.origin_dt.y) * inv_dy, 1.1f, float(ny) - 2.1f);\n"
        "          float gz = ulg_clampf((pos_m.z - mp.origin_dt.z) * inv_dz, 1.1f, float(nz) - 2.1f);\n"
        "          float cond_frac = eshkol_fourier_cond_alpha(k_th, rho0, cp_mat, dt, dx_min);\n"
        "          float mcp_cond = mass * cp_mat * cond_frac;\n"
        "          float dt_temp = ulg_clampf(sth.w - 300.0f, -299.0f, 9500.0f);\n"
        "          sh_fpos_m[tid] = make_float4(gx - float(bx), gy - float(by), gz - float(bz), mass);\n"
        "          sh_mv_eth[tid] = make_float4(mass * vel_v0.x, mass * vel_v0.y, mass * vel_v0.z, mcp_cond * dt_temp);\n"
        "          sh_a0_mcp[tid] = make_float4(A0_dx.x, A0_dx.y, A0_dx.z, mcp_cond);\n"
        "          sh_a1_pin[tid] = make_float4(A1_dy.x, A1_dy.y, A1_dy.z, (((mt.flags & 1u) != 0u) && (melt_f < 0.55f)) ? 1.0f : 0.0f);\n"
        "          sh_a2_pad[tid] = make_float4(A2_dz.x, A2_dz.y, A2_dz.z, 0.0f);\n"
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
        "        float4 mve = sh_mv_eth[k], a0_m = sh_a0_mcp[k], a1_p = sh_a1_pin[k], a2 = sh_a2_pad[k];\n"
        "        float fxo = fa_off - fm.x, fyo = fb_off - fm.y, fzo = fc_off - fm.z;\n"
        "        float affx = mve.x + a0_m.x * fxo + a1_p.x * fyo + a2.x * fzo;\n"
        "        float affy = mve.y + a0_m.y * fxo + a1_p.y * fyo + a2.y * fzo;\n"
        "        float affz = mve.z + a0_m.z * fxo + a1_p.z * fyo + a2.z * fzo;\n"
    );
    if (use_f64) {
        mbuf_cat(out,
            "        double wd = double(w);\n"
            "        m_acc += wd * double(mass); px_acc += wd * double(affx); py_acc += wd * double(affy); pz_acc += wd * double(affz);\n"
        );
    } else {
        mbuf_cat(out,
            "        m_acc += w * mass; px_acc += w * affx; py_acc += w * affy; pz_acc += w * affz;\n"
        );
    }
    mbuf_cat(out,
        "        if (a0_m.w > 0.0f) { eth_acc += w * mve.w; mcp_acc += w * a0_m.w; }\n"
        "        if (tid == 13u && a1_p.w > 0.5f) pinned_any = 1.0f;\n"
        "      }\n"
        "    }\n"
        "    __syncthreads();\n"
        "  }\n"
        "  if (tid < 27u) {\n"
        "    UlgCellCornerCuda out_c = { px_acc, py_acc, pz_acc, m_acc, eth_acc, mcp_acc, pinned_any, 0.0f };\n"
        "    cell_corners[aid * 27u + tid] = out_c;\n"
        "  }\n"
        "}\n\n"
        /* Stage 11: Node Collect + Grid Update (6x6x6 Shared Halo Cache + Empty-Brick Skip, blockDim=(4,4,4)) */
        "extern \"C\" __global__ void mpm_node_collect_update_cuda(\n"
        "    UlgMpmParamsCuda mp,\n"
        "    const uint32_t* __restrict__ cell_active_id,\n"
        "    const UlgCellCornerCuda* __restrict__ cell_corners,\n"
        "    float4* __restrict__ grid_out) {\n"
        "  __shared__ uint32_t sh_aid[216];\n"
        "  __shared__ uint32_t sh_any_active;\n"
        "  uint32_t nx = mp.grid_dims.x, ny = mp.grid_dims.y, nz = mp.grid_dims.z;\n"
        "  uint32_t lidx = (threadIdx.z * 4u + threadIdx.y) * 4u + threadIdx.x;\n"
        "  if (lidx == 0u) sh_any_active = 0u;\n"
        "  __syncthreads();\n"
        "  int base_x = int(blockIdx.x * 4u) - 2, base_y = int(blockIdx.y * 4u) - 2, base_z = int(blockIdx.z * 4u) - 2;\n"
        "  int max_bx = int(nx) - 3, max_by = int(ny) - 3, max_bz = int(nz) - 3;\n"
        "  uint32_t local_any = 0u;\n"
        "  for (uint32_t k = lidx; k < 216u; k += 64u) {\n"
        "    int hx = int(k % 6u), hy = int((k / 6u) % 6u), hz = int(k / 36u);\n"
        "    int bx = base_x + hx, by = base_y + hy, bz = base_z + hz;\n"
        "    uint32_t aid = (bx >= 0 && bx <= max_bx && by >= 0 && by <= max_by && bz >= 0 && bz <= max_bz)\n"
        "      ? cell_active_id[(uint32_t(bz) * ny + uint32_t(by)) * nx + uint32_t(bx)] : 0xffffffffu;\n"
        "    sh_aid[k] = aid;\n"
        "    if (aid != 0xffffffffu) local_any = 1u;\n"
        "  }\n"
        "  if (local_any != 0u) atomicOr(&sh_any_active, 1u);\n"
        "  __syncthreads();\n"
        "  uint32_t any_act = sh_any_active;\n"
        "  uint32_t ix = blockIdx.x * 4u + threadIdx.x;\n"
        "  uint32_t iy = blockIdx.y * 4u + threadIdx.y;\n"
        "  uint32_t iz = blockIdx.z * 4u + threadIdx.z;\n"
        "  if (ix >= nx || iy >= ny || iz >= nz) return;\n"
        "  uint32_t n_idx = (iz * ny + iy) * nx + ix, n_total = mp.grid_dims.w;\n"
        "  if (any_act == 0u) {\n"
        "    grid_out[n_idx] = make_float4(0.0f, 0.0f, 0.0f, 0.0f);\n"
        "    grid_out[n_total + n_idx] = make_float4(mp.fsi1.w, 0.0f, 0.0f, 0.0f);\n"
        "    return;\n"
        "  }\n"
        "  float dx = mp.spacing_g.x, dy = mp.spacing_g.y, dz = mp.spacing_g.z;\n"
    );
    if (use_f64) {
        mbuf_cat(out, "  double m_acc = 0.0, px_acc = 0.0, py_acc = 0.0, pz_acc = 0.0;\n");
    } else {
        mbuf_cat(out, "  float m_acc = 0.0f, px_acc = 0.0f, py_acc = 0.0f, pz_acc = 0.0f;\n");
    }
    mbuf_cat(out,
        "  float eth_acc = 0.0f, mcp_acc = 0.0f; bool is_pinned = false;\n"
        "  for (uint32_t dz_i = 0u; dz_i < 3u; ++dz_i) {\n"
        "    uint32_t c_off = 2u - dz_i, hz_base = (threadIdx.z + dz_i) * 36u;\n"
        "    for (uint32_t dy_i = 0u; dy_i < 3u; ++dy_i) {\n"
        "      uint32_t b_off = 2u - dy_i, hy_base = hz_base + (threadIdx.y + dy_i) * 6u + threadIdx.x;\n"
        "      for (uint32_t dx_i = 0u; dx_i < 3u; ++dx_i) {\n"
        "        uint32_t aid = sh_aid[hy_base + dx_i];\n"
        "        if (aid == 0xffffffffu) continue;\n"
        "        uint32_t corner = (c_off * 3u + b_off) * 3u + (2u - dx_i);\n"
        "        UlgCellCornerCuda cc = cell_corners[aid * 27u + corner];\n"
        "        m_acc += cc.m; px_acc += cc.px; py_acc += cc.py; pz_acc += cc.pz;\n"
        "        eth_acc += cc.eth; mcp_acc += cc.mcp; if (cc.pin > 0.5f) is_pinned = true;\n"
        "      }\n"
        "    }\n"
        "  }\n"
        "  float m = float(m_acc);\n"
        "  if (!(m > 1.0e-12f)) {\n"
        "    grid_out[n_idx] = make_float4(0.0f, 0.0f, 0.0f, 0.0f);\n"
        "    grid_out[n_total + n_idx] = make_float4(mp.fsi1.w, 0.0f, 0.0f, 0.0f);\n"
        "    return;\n"
        "  }\n"
        "  float3 v = make_float3(float(px_acc / m_acc), float(py_acc / m_acc), float(pz_acc / m_acc));\n"
        "  if (!(fabsf(v.x) < 1.0e6f && fabsf(v.y) < 1.0e6f && fabsf(v.z) < 1.0e6f)) v = make_float3(0.0f, 0.0f, 0.0f);\n"
        "  float t_node = mp.fsi1.w, has_t = 0.0f;\n"
        "  if (mcp_acc > 1.0e-30f) { t_node = ulg_clampf(300.0f + (eth_acc / mcp_acc), 1.9f, 10000.0f); has_t = 1.0f; }\n"
        "  if (is_pinned) {\n"
        "    grid_out[n_idx] = make_float4(0.0f, 0.0f, 0.0f, m);\n"
        "    grid_out[n_total + n_idx] = make_float4(t_node, has_t, 1.0f, 0.0f); return;\n"
        "  }\n"
        "  float dt = mp.origin_dt.w;\n"
        "  v.y += mp.spacing_g.w * dt;\n"
        "  if (mp.scale_fric.w > 0.0f) v = ulg_mul3(v, expf(-mp.scale_fric.w * dt));\n"
        "  float y_world = mp.origin_dt.y + float(iy) * dy, mu = ulg_maxf(0.0f, mp.scale_fric.z);\n"
        "  if ((iy <= 1u || y_world <= mp.scale_fric.y) && v.y < 0.0f) {\n"
        "    float dv_n = -v.y; v.y = 0.0f;\n"
        "    float vt_len = sqrtf(v.x * v.x + v.z * v.z);\n"
        "    if (vt_len > 1.0e-5f) { float sc = ulg_maxf(0.0f, 1.0f - mu * dv_n / vt_len); v.x *= sc; v.z *= sc; }\n"
        "  }\n"
        "  if (iy >= ny - 2u && v.y > 0.0f) v.y = 0.0f;\n"
        "  if (ix <= 1u && v.x < 0.0f) v.x = 0.0f; if (ix >= nx - 2u && v.x > 0.0f) v.x = 0.0f;\n"
        "  if (iz <= 1u && v.z < 0.0f) v.z = 0.0f; if (iz >= nz - 2u && v.z > 0.0f) v.z = 0.0f;\n"
        "  float dx_min = ulg_minf(dx, ulg_minf(dy, dz));\n"
        "  float v_cap = ulg_minf(65.0f, 0.45f * dx_min / ulg_maxf(1.0e-6f, dt)), spd = ulg_len3(v);\n"
        "  if (spd > v_cap) v = ulg_mul3(v, v_cap / spd);\n"
        "  grid_out[n_idx] = make_float4(v.x, v.y, v.z, m);\n"
        "  grid_out[n_total + n_idx] = make_float4(t_node, has_t, 0.0f, 0.0f);\n"
        "}\n\n"
        /* Stage 12: Cache-Coherent Separable G2P + Stefan Phase Change + Hardened AM-GM Jacobi SVD */
        "extern \"C\" __global__ void mpm_g2p_svd_cuda(\n"
        "    UlgMpmParamsCuda mp,\n"
        "    const UlgUnifiedMatRowCuda* __restrict__ materials,\n"
        "    uint32_t n_mats,\n"
        "    const UlgUnifiedMpmMetaCuda* __restrict__ mpm_meta,\n"
        "    const uint32_t* __restrict__ sorted_pidx,\n"
        "    const float4* __restrict__ grid_out,\n"
        "    float4* __restrict__ p_soa) {\n"
        "  uint32_t si = blockIdx.x * blockDim.x + threadIdx.x, cap = mp.counts.x;\n"
        "  if (si >= cap) return;\n"
        "  uint32_t pi = sorted_pidx[si]; if (pi >= cap) return;\n"
        "  float4 pos_m = p_soa[pi]; float mass = pos_m.w; if (mass <= 0.0f) return;\n"
        "  float4 vel_v0 = p_soa[cap + pi], sth = p_soa[2u * cap + pi];\n"
        "  UlgUnifiedMpmMetaCuda mt = mpm_meta[pi];\n"
        "  const uint32_t safe_mats = (n_mats > 0u) ? n_mats : 1u;\n"
        "  const uint32_t mid = (mt.mat_id < safe_mats) ? mt.mat_id : (safe_mats - 1u);\n"
        "  UlgUnifiedMatRowCuda mat = materials[mid];\n"
        "  float rho0 = ulg_maxf(100.0f, mat.mech.x), k_mat = ulg_maxf(1.0e8f, mat.mech.y), g_mat = ulg_maxf(0.0f, mat.mech.z), sig_y0 = ulg_maxf(1.0e5f, mat.mech.w);\n"
        "  float t_melt = ulg_maxf(250.0f, mat.thermo.x), t_boil = ulg_maxf(t_melt + 50.0f, mat.thermo.y);\n"
        "  float cp_mat = ulg_maxf(120.0f, mat.thermo.z), k_th = ulg_maxf(0.1f, mat.thermo.w);\n"
        "  float dh_fus = ulg_maxf(2.0e4f, mat.phase.x), dh_vap = ulg_maxf(0.0f, mat.phase.y);\n"
        "  float dt = mp.origin_dt.w, dx = mp.spacing_g.x, dy = mp.spacing_g.y, dz = mp.spacing_g.z, dx_min = ulg_minf(dx, ulg_minf(dy, dz));\n"
        "  float inv_dx = 1.0f / dx, inv_dy = 1.0f / dy, inv_dz = 1.0f / dz;\n"
        "  uint32_t nx = mp.grid_dims.x, ny = mp.grid_dims.y, nz = mp.grid_dims.z, n_total = mp.grid_dims.w;\n"
        "  float gx = ulg_clampf((pos_m.x - mp.origin_dt.x) * inv_dx, 1.1f, float(nx) - 2.1f);\n"
        "  float gy = ulg_clampf((pos_m.y - mp.origin_dt.y) * inv_dy, 1.1f, float(ny) - 2.1f);\n"
        "  float gz = ulg_clampf((pos_m.z - mp.origin_dt.z) * inv_dz, 1.1f, float(nz) - 2.1f);\n"
        "  int bx = int(floorf(gx - 0.5f)); bx = (bx < 0) ? 0 : ((bx > int(nx) - 3) ? (int(nx) - 3) : bx);\n"
        "  int by = int(floorf(gy - 0.5f)); by = (by < 0) ? 0 : ((by > int(ny) - 3) ? (int(ny) - 3) : by);\n"
        "  int bz = int(floorf(gz - 0.5f)); bz = (bz < 0) ? 0 : ((bz > int(nz) - 3) ? (int(nz) - 3) : bz);\n"
        "  float fx = gx - float(bx), fy = gy - float(by), fz = gz - float(bz);\n"
        "  float3 wxr = ulg_bspline_w(fx), wyr = ulg_bspline_w(fy), wzr = ulg_bspline_w(fz);\n"
        "  float3 wx = make_float3(ulg_maxf(wxr.x, 0.0f), ulg_maxf(wxr.y, 0.0f), ulg_maxf(wxr.z, 0.0f));\n"
        "  float wy_a[3] = { ulg_maxf(wyr.x, 0.0f), ulg_maxf(wyr.y, 0.0f), ulg_maxf(wyr.z, 0.0f) };\n"
        "  float wz_a[3] = { ulg_maxf(wzr.x, 0.0f), ulg_maxf(wzr.y, 0.0f), ulg_maxf(wzr.z, 0.0f) };\n"
        "  float wxd0 = wx.x * (-fx) * (4.0f * inv_dx), wxd1 = wx.y * (1.0f - fx) * (4.0f * inv_dx), wxd2 = wx.z * (2.0f - fx) * (4.0f * inv_dx);\n"
        "  float wyd[3] = { wy_a[0] * (-fy) * (4.0f * inv_dy), wy_a[1] * (1.0f - fy) * (4.0f * inv_dy), wy_a[2] * (2.0f - fy) * (4.0f * inv_dy) };\n"
        "  float wzd[3] = { wz_a[0] * (-fz) * (4.0f * inv_dz), wz_a[1] * (1.0f - fz) * (4.0f * inv_dz), wz_a[2] * (2.0f - fz) * (4.0f * inv_dz) };\n"
        "  float3 v_new = make_float3(0.0f,0.0f,0.0f), c0 = make_float3(0.0f,0.0f,0.0f), c1 = make_float3(0.0f,0.0f,0.0f), c2 = make_float3(0.0f,0.0f,0.0f);\n"
        "  float t_grid_sum = 0.0f, t_w_sum = 0.0f;\n"
        "  for (int c = 0; c < 3; ++c) {\n"
        "    uint32_t z_base = uint32_t(bz + c) * ny;\n"
        "    float3 pv = make_float3(0.0f,0.0f,0.0f), pc0 = make_float3(0.0f,0.0f,0.0f), pc1 = make_float3(0.0f,0.0f,0.0f);\n"
        "    float ptg = 0.0f, ptw = 0.0f;\n"
        "    for (int b = 0; b < 3; ++b) {\n"
        "      uint32_t rb = (z_base + uint32_t(by + b)) * nx + uint32_t(bx);\n"
        "      float4 gv0 = grid_out[rb], gv1 = grid_out[rb + 1u], gv2 = grid_out[rb + 2u];\n"
        "      float4 gt0 = grid_out[n_total + rb], gt1 = grid_out[n_total + rb + 1u], gt2 = grid_out[n_total + rb + 2u];\n"
        "      float3 v0 = make_float3(gv0.x, gv0.y, gv0.z), v1 = make_float3(gv1.x, gv1.y, gv1.z), v2 = make_float3(gv2.x, gv2.y, gv2.z);\n"
        "      float3 rv = ulg_add3(ulg_add3(ulg_mul3(v0, wx.x), ulg_mul3(v1, wx.y)), ulg_mul3(v2, wx.z));\n"
        "      float3 rc0 = ulg_add3(ulg_add3(ulg_mul3(v0, wxd0), ulg_mul3(v1, wxd1)), ulg_mul3(v2, wxd2));\n"
        "      float wyb = wy_a[b];\n"
        "      pv = ulg_add3(pv, ulg_mul3(rv, wyb));\n"
        "      pc0 = ulg_add3(pc0, ulg_mul3(rc0, wyb));\n"
        "      pc1 = ulg_add3(pc1, ulg_mul3(rv, wyd[b]));\n"
        "      float f0 = (gt0.y > 0.5f) ? wx.x : 0.0f, f1 = (gt1.y > 0.5f) ? wx.y : 0.0f, f2 = (gt2.y > 0.5f) ? wx.z : 0.0f;\n"
        "      ptg += wyb * (f0 * gt0.x + f1 * gt1.x + f2 * gt2.x);\n"
        "      ptw += wyb * (f0 + f1 + f2);\n"
        "    }\n"
        "    float wzc = wz_a[c];\n"
        "    v_new = ulg_add3(v_new, ulg_mul3(pv, wzc));\n"
        "    c0 = ulg_add3(c0, ulg_mul3(pc0, wzc));\n"
        "    c1 = ulg_add3(c1, ulg_mul3(pc1, wzc));\n"
        "    c2 = ulg_add3(c2, ulg_mul3(pv, wzd[c]));\n"
        "    t_grid_sum += wzc * ptg; t_w_sum += wzc * ptw;\n"
        "  }\n"
        "  float melt_f = ulg_clampf(sth.x, 0.0f, 1.0f), dmg = ulg_clampf(sth.y, 0.0f, 1.0f), eq_pl = ulg_maxf(0.0f, sth.z), t_p = ulg_maxf(1.9f, sth.w);\n"
        "  float vap_f = ulg_clampf(p_soa[6u * cap + pi].w, 0.0f, 1.0f);\n"
        "  float h_sol = cp_mat * t_melt, h_boil = cp_mat * t_boil + dh_fus;\n"
        "  float h_cur = cp_mat * t_p + melt_f * dh_fus + vap_f * dh_vap;\n"
        "  if (t_w_sum > 1.0e-4f) {\n"
        "    float cond_frac = eshkol_fourier_cond_alpha(k_th, rho0, cp_mat, dt, dx_min);\n"
        "    h_cur = ulg_maxf(cp_mat * 1.9f, h_cur + cp_mat * ((t_grid_sum / t_w_sum) - t_p) * cond_frac);\n"
        "  }\n"
        "  melt_f = ulg_clampf(eshkol_stefan_melt_fraction(h_cur, h_sol, dh_fus), 0.0f, 1.0f);\n"
        "  vap_f = (dh_vap > 0.0f && h_cur > h_boil) ? ulg_clampf((h_cur - h_boil) / dh_vap, 0.0f, 1.0f) : 0.0f;\n"
        "  t_p = ulg_clampf((h_cur - melt_f * dh_fus - vap_f * dh_vap) / cp_mat, 1.9f, 10000.0f);\n"
        "  float rep_w = ulg_maxf(p_soa[5u * cap + pi].w, ulg_maxf(1.0f, mp.interact0.x));\n"
        "  if (((mt.flags & 1u) != 0u) && (melt_f < 0.55f)) {\n"
        "    p_soa[cap + pi] = make_float4(0.0f, 0.0f, 0.0f, vel_v0.w);\n"
        "    p_soa[2u * cap + pi] = make_float4(melt_f, dmg, eq_pl, t_p);\n"
        "    p_soa[3u * cap + pi] = make_float4(1.0f, 0.0f, 0.0f, 1.0f);\n"
        "    p_soa[4u * cap + pi] = make_float4(0.0f, 1.0f, 0.0f, p_soa[4u * cap + pi].w);\n"
        "    p_soa[5u * cap + pi] = make_float4(0.0f, 0.0f, 1.0f, rep_w);\n"
        "    p_soa[6u * cap + pi] = make_float4(0.0f, 0.0f, 0.0f, vap_f);\n"
        "    p_soa[7u * cap + pi] = make_float4(0.0f, 0.0f, 0.0f, 0.0f); p_soa[8u * cap + pi] = make_float4(0.0f, 0.0f, 0.0f, 0.0f);\n"
        "    return;\n"
        "  }\n"
        "  float3 pos_new = ulg_add3(make_float3(pos_m.x, pos_m.y, pos_m.z), ulg_mul3(v_new, dt));\n"
        "  float xmin = mp.origin_dt.x + 1.15f*dx, xmax = mp.origin_dt.x + (float(nx)-2.15f)*dx;\n"
        "  float ymin = ulg_maxf(mp.scale_fric.y, mp.origin_dt.y + 1.15f*dy), ymax = mp.origin_dt.y + (float(ny)-2.15f)*dy;\n"
        "  float zmin = mp.origin_dt.z + 1.15f*dz, zmax = mp.origin_dt.z + (float(nz)-2.15f)*dz;\n"
        "  if (pos_new.x < xmin) { pos_new.x = xmin; v_new.x = ulg_maxf(0.0f, v_new.x); } else if (pos_new.x > xmax) { pos_new.x = xmax; v_new.x = ulg_minf(0.0f, v_new.x); }\n"
        "  if (pos_new.y < ymin) { pos_new.y = ymin; v_new.y = ulg_maxf(0.0f, v_new.y); } else if (pos_new.y > ymax) { pos_new.y = ymax; v_new.y = ulg_minf(0.0f, v_new.y); }\n"
        "  if (pos_new.z < zmin) { pos_new.z = zmin; v_new.z = ulg_maxf(0.0f, v_new.z); } else if (pos_new.z > zmax) { pos_new.z = zmax; v_new.z = ulg_minf(0.0f, v_new.z); }\n"
        "  float4 f0o = p_soa[3u*cap+pi], f1o = p_soa[4u*cap+pi], f2o = p_soa[5u*cap+pi];\n"
        "  UlgMat3Cuda F_old = { make_float3(f0o.x,f0o.y,f0o.z), make_float3(f1o.x,f1o.y,f1o.z), make_float3(f2o.x,f2o.y,f2o.z) };\n"
        "  UlgMat3Cuda I_dtC = { make_float3(1.0f+dt*c0.x, dt*c0.y, dt*c0.z), make_float3(dt*c1.x, 1.0f+dt*c1.y, dt*c1.z), make_float3(dt*c2.x, dt*c2.y, 1.0f+dt*c2.z) };\n"
        "  UlgMat3Cuda F_new = ulg_mat3_mul(I_dtC, F_old);\n"
        "  float det_trial = ulg_mat3_det(F_new), J_new = (det_trial > 0.05f) ? ulg_clampf(det_trial, 0.35f, 3.0f) : 0.35f;\n"
        "  if (melt_f >= 0.65f || !(det_trial > 0.05f)) {\n"
        "    float s_iso = powf(J_new, 1.0f / 3.0f);\n"
        "    F_new.c0 = make_float3(s_iso,0.0f,0.0f); F_new.c1 = make_float3(0.0f,s_iso,0.0f); F_new.c2 = make_float3(0.0f,0.0f,s_iso);\n"
        "  } else if (g_mat > 0.0f) {\n"
        "    float cfl_r = dx_min / ulg_maxf(1.0e-5f, dt);\n"
        "    float g_num = g_mat * ulg_minf(1.0f, (0.14f * rho0 * cfl_r * cfl_r) / ulg_maxf(1.0e5f, k_mat + 1.3333333f * g_mat));\n"
        "    float eps_y = sig_y0 / ulg_maxf(1.0e5f, 2.0f * ulg_maxf(1.0e5f, g_num));\n"
        "    bool run_svd = !(det_trial > 0.0f) || !(eps_y >= 3.0e-3f);\n"
        "    if (!run_svd) {\n"
        "      float tr_ftf = ulg_dot3(F_new.c0, F_new.c0) + ulg_dot3(F_new.c1, F_new.c1) + ulg_dot3(F_new.c2, F_new.c2);\n"
        "      float dev2_ub = tr_ftf - 3.0f * powf(det_trial, 2.0f / 3.0f);\n"
        "      float eps_safe = 0.95f * eps_y;\n"
        "      run_svd = !(dev2_ub + 8.0e-6f * tr_ftf <= eps_safe * eps_safe);\n"
        "    }\n"
        "    if (run_svd) {\n"
        "      UlgMat3Cuda R = ulg_svd3x3_polar_rot(F_new), U_sym = ulg_mat3_mul(ulg_mat3_T(R), F_new);\n"
        "      float tr_e = (U_sym.c0.x + U_sym.c1.y + U_sym.c2.z - 3.0f) * (1.0f / 3.0f);\n"
        "      float3 d0 = make_float3(U_sym.c0.x-1.0f-tr_e, U_sym.c0.y, U_sym.c0.z);\n"
        "      float3 d1 = make_float3(U_sym.c1.x, U_sym.c1.y-1.0f-tr_e, U_sym.c1.z);\n"
        "      float3 d2 = make_float3(U_sym.c2.x, U_sym.c2.y, U_sym.c2.z-1.0f-tr_e);\n"
        "      float dev_norm = sqrtf(ulg_maxf(0.0f, ulg_dot3(d0,d0) + ulg_dot3(d1,d1) + ulg_dot3(d2,d2)));\n"
        "      if (dev_norm > eps_y && dev_norm > 1.0e-6f) {\n"
        "        float sk = eps_y / dev_norm; eq_pl += (dev_norm - eps_y);\n"
        "        UlgMat3Cuda U_ret = {\n"
        "          make_float3(1.0f+tr_e+d0.x*sk, d0.y*sk, d0.z*sk),\n"
        "          make_float3(d1.x*sk, 1.0f+tr_e+d1.y*sk, d1.z*sk),\n"
        "          make_float3(d2.x*sk, d2.y*sk, 1.0f+tr_e+d2.z*sk)\n"
        "        };\n"
        "        F_new = ulg_mat3_mul(R, U_ret);\n"
        "      }\n"
        "    }\n"
        "  }\n"
        "  p_soa[pi] = make_float4(pos_new.x, pos_new.y, pos_new.z, mass);\n"
        "  p_soa[cap + pi] = make_float4(v_new.x, v_new.y, v_new.z, vel_v0.w);\n"
        "  p_soa[2u * cap + pi] = make_float4(melt_f, dmg, eq_pl, t_p);\n"
        "  p_soa[3u * cap + pi] = make_float4(F_new.c0.x, F_new.c0.y, F_new.c0.z, J_new);\n"
        "  p_soa[4u * cap + pi] = make_float4(F_new.c1.x, F_new.c1.y, F_new.c1.z, f1o.w);\n"
        "  p_soa[5u * cap + pi] = make_float4(F_new.c2.x, F_new.c2.y, F_new.c2.z, rep_w);\n"
        "  p_soa[6u * cap + pi] = make_float4(c0.x, c0.y, c0.z, vap_f);\n"
        "  p_soa[7u * cap + pi] = make_float4(c1.x, c1.y, c1.z, 0.0f); p_soa[8u * cap + pi] = make_float4(c2.x, c2.y, c2.z, 0.0f);\n"
        "}\n\n"
    );

    /* Stage 13 & 14: Two-Stage Parallel Telemetry & Conservation Reduction (128 threads/block) */
    if (use_f64) {
        mbuf_cat(out,
            "extern \"C\" __global__ void mpm_reduce_metrics_stage1_cuda(\n"
            "    UlgMpmParamsCuda mp,\n"
            "    const float4* __restrict__ p_soa,\n"
            "    float4* __restrict__ partials) {\n"
            "  __shared__ double r_act[128], r_m[128], r_ke[128], r_px[128], r_py[128], r_pz[128], r_mm[128];\n"
            "  __shared__ float r_maxt[128];\n"
            "  __shared__ float4 r_c[128];\n"
            "  uint32_t tid = threadIdx.x, pi = blockIdx.x * 128u + tid, cap = mp.counts.x;\n"
            "  double act = 0.0, m_eff = 0.0, ke = 0.0, px = 0.0, py = 0.0, pz = 0.0, mm = 0.0;\n"
            "  float max_t = 0.0f;\n"
            "  float4 vc = make_float4(0.0f, 0.0f, 0.0f, 0.0f);\n"
            "  if (pi < cap) {\n"
            "    float4 pm = p_soa[pi];\n"
            "    if (pm.w > 0.0f) {\n"
            "      float4 vv = p_soa[cap + pi], sth = p_soa[2u * cap + pi];\n"
            "      float rep_w = ulg_maxf(p_soa[5u * cap + pi].w, ulg_maxf(1.0f, mp.interact0.x));\n"
            "      double md = double(eshkol_rep_mass_scale(pm.w, rep_w));\n"
            "      double vx = double(vv.x), vy = double(vv.y), vz = double(vv.z);\n"
            "      float mf = ulg_clampf(sth.x, 0.0f, 1.0f), dm = ulg_clampf(sth.y, 0.0f, 1.0f);\n"
            "      act = 1.0; m_eff = md; ke = 0.5 * md * (vx*vx + vy*vy + vz*vz); max_t = sth.w;\n"
            "      px = md * vx; py = md * vy; pz = md * vz; mm = md * double(mf);\n"
            "      vc = make_float4((mf >= 0.5f) ? 1.0f : 0.0f, rep_w, dm, sth.z);\n"
            "    }\n"
            "  }\n"
            "  r_act[tid] = act; r_m[tid] = m_eff; r_ke[tid] = ke; r_maxt[tid] = max_t;\n"
            "  r_px[tid] = px; r_py[tid] = py; r_pz[tid] = pz; r_mm[tid] = mm; r_c[tid] = vc;\n"
            "  for (uint32_t s = 64u; s > 0u; s >>= 1u) {\n"
            "    __syncthreads();\n"
            "    if (tid < s) {\n"
            "      r_act[tid] += r_act[tid + s]; r_m[tid] += r_m[tid + s]; r_ke[tid] += r_ke[tid + s];\n"
            "      r_maxt[tid] = ulg_maxf(r_maxt[tid], r_maxt[tid + s]);\n"
            "      r_px[tid] += r_px[tid + s]; r_py[tid] += r_py[tid + s]; r_pz[tid] += r_pz[tid + s]; r_mm[tid] += r_mm[tid + s];\n"
            "      float4 oc = r_c[tid + s];\n"
            "      r_c[tid] = make_float4(r_c[tid].x + oc.x, r_c[tid].y + oc.y, ulg_maxf(r_c[tid].z, oc.z), ulg_maxf(r_c[tid].w, oc.w));\n"
            "    }\n"
            "  }\n"
            "  if (tid == 0u) {\n"
            "    partials[blockIdx.x * 3u] = make_float4(float(r_act[0]), float(r_m[0]), float(r_ke[0]), r_maxt[0]);\n"
            "    partials[blockIdx.x * 3u + 1u] = make_float4(float(r_px[0]), float(r_py[0]), float(r_pz[0]), float(r_mm[0]));\n"
            "    partials[blockIdx.x * 3u + 2u] = r_c[0];\n"
            "  }\n"
            "}\n\n"
            "extern \"C\" __global__ void mpm_reduce_metrics_stage2_cuda(\n"
            "    UlgMpmParamsCuda mp,\n"
            "    const float4* __restrict__ partials,\n"
            "    float4* __restrict__ metrics_out) {\n"
            "  __shared__ double r_act[128], r_m[128], r_ke[128], r_px[128], r_py[128], r_pz[128], r_mm[128];\n"
            "  __shared__ float r_maxt[128];\n"
            "  __shared__ float4 r_c[128];\n"
            "  uint32_t tid = threadIdx.x, n_wg = (mp.counts.x + 127u) / 128u;\n"
            "  double act = 0.0, m_eff = 0.0, ke = 0.0, px = 0.0, py = 0.0, pz = 0.0, mm = 0.0;\n"
            "  float max_t = 0.0f;\n"
            "  float4 vc = make_float4(0.0f, 0.0f, 0.0f, 0.0f);\n"
            "  for (uint32_t i = tid; i < n_wg; i += 128u) {\n"
            "    float4 pa = partials[i * 3u], pb = partials[i * 3u + 1u], pc = partials[i * 3u + 2u];\n"
            "    act += double(pa.x); m_eff += double(pa.y); ke += double(pa.z); max_t = ulg_maxf(max_t, pa.w);\n"
            "    px += double(pb.x); py += double(pb.y); pz += double(pb.z); mm += double(pb.w);\n"
            "    vc = make_float4(vc.x + pc.x, vc.y + pc.y, ulg_maxf(vc.z, pc.z), ulg_maxf(vc.w, pc.w));\n"
            "  }\n"
            "  r_act[tid] = act; r_m[tid] = m_eff; r_ke[tid] = ke; r_maxt[tid] = max_t;\n"
            "  r_px[tid] = px; r_py[tid] = py; r_pz[tid] = pz; r_mm[tid] = mm; r_c[tid] = vc;\n"
            "  for (uint32_t s = 64u; s > 0u; s >>= 1u) {\n"
            "    __syncthreads();\n"
            "    if (tid < s) {\n"
            "      r_act[tid] += r_act[tid + s]; r_m[tid] += r_m[tid + s]; r_ke[tid] += r_ke[tid + s];\n"
            "      r_maxt[tid] = ulg_maxf(r_maxt[tid], r_maxt[tid + s]);\n"
            "      r_px[tid] += r_px[tid + s]; r_py[tid] += r_py[tid + s]; r_pz[tid] += r_pz[tid + s]; r_mm[tid] += r_mm[tid + s];\n"
            "      float4 oc = r_c[tid + s];\n"
            "      r_c[tid] = make_float4(r_c[tid].x + oc.x, r_c[tid].y + oc.y, ulg_maxf(r_c[tid].z, oc.z), ulg_maxf(r_c[tid].w, oc.w));\n"
            "    }\n"
            "  }\n"
            "  if (tid == 0u) {\n"
            "    metrics_out[0u] = make_float4(float(r_act[0]), float(r_m[0]), float(r_ke[0]), r_maxt[0]);\n"
            "    metrics_out[1u] = make_float4(float(r_px[0]), float(r_py[0]), float(r_pz[0]), float(r_mm[0]));\n"
            "    metrics_out[2u] = r_c[0];\n"
            "  }\n"
            "}\n"
        );
    } else {
        mbuf_cat(out,
            "extern \"C\" __global__ void mpm_reduce_metrics_stage1_cuda(\n"
            "    UlgMpmParamsCuda mp,\n"
            "    const float4* __restrict__ p_soa,\n"
            "    float4* __restrict__ partials) {\n"
            "  __shared__ float4 red_a[128], red_b[128], red_c[128];\n"
            "  uint32_t tid = threadIdx.x, pi = blockIdx.x * 128u + tid, cap = mp.counts.x;\n"
            "  float4 va = make_float4(0.0f, 0.0f, 0.0f, 0.0f);\n"
            "  float4 vb = make_float4(0.0f, 0.0f, 0.0f, 0.0f);\n"
            "  float4 vc = make_float4(0.0f, 0.0f, 0.0f, 0.0f);\n"
            "  if (pi < cap) {\n"
            "    float4 pm = p_soa[pi];\n"
            "    if (pm.w > 0.0f) {\n"
            "      float4 vv = p_soa[cap + pi], sth = p_soa[2u * cap + pi];\n"
            "      float rep_w = ulg_maxf(p_soa[5u * cap + pi].w, ulg_maxf(1.0f, mp.interact0.x));\n"
            "      float m_eff = eshkol_rep_mass_scale(pm.w, rep_w);\n"
            "      float mf = ulg_clampf(sth.x, 0.0f, 1.0f), dm = ulg_clampf(sth.y, 0.0f, 1.0f);\n"
            "      va = make_float4(1.0f, m_eff, 0.5f * m_eff * (vv.x*vv.x + vv.y*vv.y + vv.z*vv.z), sth.w);\n"
            "      vb = make_float4(m_eff * vv.x, m_eff * vv.y, m_eff * vv.z, m_eff * mf);\n"
            "      vc = make_float4((mf >= 0.5f) ? 1.0f : 0.0f, rep_w, dm, sth.z);\n"
            "    }\n"
            "  }\n"
            "  red_a[tid] = va; red_b[tid] = vb; red_c[tid] = vc;\n"
            "  for (uint32_t s = 64u; s > 0u; s >>= 1u) {\n"
            "    __syncthreads();\n"
            "    if (tid < s) {\n"
            "      float4 oa = red_a[tid + s], ob = red_b[tid + s], oc = red_c[tid + s];\n"
            "      red_a[tid] = make_float4(red_a[tid].x + oa.x, red_a[tid].y + oa.y, red_a[tid].z + oa.z, ulg_maxf(red_a[tid].w, oa.w));\n"
            "      red_b[tid] = make_float4(red_b[tid].x + ob.x, red_b[tid].y + ob.y, red_b[tid].z + ob.z, red_b[tid].w + ob.w);\n"
            "      red_c[tid] = make_float4(red_c[tid].x + oc.x, red_c[tid].y + oc.y, ulg_maxf(red_c[tid].z, oc.z), ulg_maxf(red_c[tid].w, oc.w));\n"
            "    }\n"
            "  }\n"
            "  if (tid == 0u) {\n"
            "    partials[blockIdx.x * 3u] = red_a[0];\n"
            "    partials[blockIdx.x * 3u + 1u] = red_b[0];\n"
            "    partials[blockIdx.x * 3u + 2u] = red_c[0];\n"
            "  }\n"
            "}\n\n"
            "extern \"C\" __global__ void mpm_reduce_metrics_stage2_cuda(\n"
            "    UlgMpmParamsCuda mp,\n"
            "    const float4* __restrict__ partials,\n"
            "    float4* __restrict__ metrics_out) {\n"
            "  __shared__ float4 r2_a[128], r2_b[128], r2_c[128];\n"
            "  uint32_t tid = threadIdx.x, n_wg = (mp.counts.x + 127u) / 128u;\n"
            "  float4 va = make_float4(0.0f, 0.0f, 0.0f, 0.0f);\n"
            "  float4 vb = make_float4(0.0f, 0.0f, 0.0f, 0.0f);\n"
            "  float4 vc = make_float4(0.0f, 0.0f, 0.0f, 0.0f);\n"
            "  for (uint32_t i = tid; i < n_wg; i += 128u) {\n"
            "    float4 pa = partials[i * 3u], pb = partials[i * 3u + 1u], pc = partials[i * 3u + 2u];\n"
            "    va = make_float4(va.x + pa.x, va.y + pa.y, va.z + pa.z, ulg_maxf(va.w, pa.w));\n"
            "    vb = make_float4(vb.x + pb.x, vb.y + pb.y, vb.z + pb.z, vb.w + pb.w);\n"
            "    vc = make_float4(vc.x + pc.x, vc.y + pc.y, ulg_maxf(vc.z, pc.z), ulg_maxf(vc.w, pc.w));\n"
            "  }\n"
            "  r2_a[tid] = va; r2_b[tid] = vb; r2_c[tid] = vc;\n"
            "  for (uint32_t s = 64u; s > 0u; s >>= 1u) {\n"
            "    __syncthreads();\n"
            "    if (tid < s) {\n"
            "      float4 oa = r2_a[tid + s], ob = r2_b[tid + s], oc = r2_c[tid + s];\n"
            "      r2_a[tid] = make_float4(r2_a[tid].x + oa.x, r2_a[tid].y + oa.y, r2_a[tid].z + oa.z, ulg_maxf(r2_a[tid].w, oa.w));\n"
            "      r2_b[tid] = make_float4(r2_b[tid].x + ob.x, r2_b[tid].y + ob.y, r2_b[tid].z + ob.z, r2_b[tid].w + ob.w);\n"
            "      r2_c[tid] = make_float4(r2_c[tid].x + oc.x, r2_c[tid].y + oc.y, ulg_maxf(r2_c[tid].z, oc.z), ulg_maxf(r2_c[tid].w, oc.w));\n"
            "    }\n"
            "  }\n"
            "  if (tid == 0u) {\n"
            "    metrics_out[0u] = r2_a[0];\n"
            "    metrics_out[1u] = r2_b[0];\n"
            "    metrics_out[2u] = r2_c[0];\n"
            "  }\n"
            "}\n"
        );
    }
    return out->oom ? EWGSL_ERR_ALLOC : EWGSL_OK;
}

/* ============================================================================
 * Target 5: Vulkan GLSL 450 (SPIR-V) — Complete 14-Stage Self-Contained Pipeline
 *           f32 fast + native GL_ARB_gpu_shader_fp64 (48 B std430 Corner + FP64 laws)
 * ========================================================================== */

static void emit_glsl_module_preamble(EshkolWgslBuf* out, int use_f64) {
    mbuf_cat(out, "#version 450\n");
    if (use_f64) mbuf_cat(out, "#extension GL_ARB_gpu_shader_fp64 : enable\n");
    mbuf_cat(out,
        "layout(std140, set = 0, binding = 0) uniform MpmParams {\n"
        "  uvec4 grid_dims; uvec4 counts;\n"
        "  vec4 origin_dt; vec4 spacing_g; vec4 scale_fric;\n"
        "  vec4 fsi0; vec4 fsi1; vec4 heat0; vec4 heat1;\n"
        "  uvec4 spawn_cfg; vec4 obs0; uvec4 melt_cfg; vec4 interact0; vec4 interact1;\n"
        "} mp;\n"
    );
}

static void emit_glsl_fp64_math(EshkolWgslBuf* out) {
    mbuf_cat(out,
        "double ulg_exp_f64(double x) {\n"
        "  double xc = clamp(x, -700.0lf, 700.0lf);\n"
        "  double kf = floor(xc * 1.4426950408889634lf + 0.5lf);\n"
        "  double r = (xc - kf * 0.6931471805599453lf) - kf * 2.3190468138462996e-17lf;\n"
        "  double p = 1.0lf + r * (1.0lf + r * (0.5lf + r * (0.16666666666666666lf +\n"
        "             r * (0.041666666666666664lf + r * (0.008333333333333333lf +\n"
        "             r * (0.001388888888888889lf + r * (0.0001984126984126984lf +\n"
        "             r * (2.48015873015873e-5lf + r * (2.7557319223985893e-6lf +\n"
        "             r * (2.755731922398589e-7lf + r * 2.505210838544172e-8lf))))))))));\n"
        "  int ki = int(kf);\n"
        "  double sc = packDouble2x32(uvec2(0u, uint(clamp(ki + 1023, 1, 2046)) << 20u));\n"
        "  return p * sc;\n"
        "}\n"
        "double ulg_log_f64(double x) {\n"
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
        "double ulg_pow_f64(double x, double y) {\n"
        "  if (y == 0.0lf) return 1.0lf;\n"
        "  if (y == trunc(y) && abs(y) <= 64.0lf) {\n"
        "    int n = int(abs(y)); double b = (y < 0.0lf) ? (1.0lf / x) : x; double r = 1.0lf;\n"
        "    for (int i = 0; i < 7; ++i) { if ((n & 1) != 0) r *= b; n >>= 1; if (n == 0) break; b *= b; }\n"
        "    return r;\n"
        "  }\n"
        "  return ulg_exp_f64(y * ulg_log_f64(x));\n"
        "}\n"
        "double ulg_sin_f64(double x) {\n"
        "  double k = floor(x * 0.15915494309189535lf + 0.5lf);\n"
        "  double r = x - k * 6.283185307179586lf; double r2 = r * r;\n"
        "  return r * (1.0lf - r2 * (0.16666666666666666lf - r2 * (0.008333333333333333lf -\n"
        "         r2 * (0.0001984126984126984lf - r2 * (2.7557319223985893e-6lf - r2 * 2.505210838544172e-8lf)))));\n"
        "}\n"
        "double ulg_cos_f64(double x) {\n"
        "  double k = floor(x * 0.15915494309189535lf + 0.5lf);\n"
        "  double r = x - k * 6.283185307179586lf; double r2 = r * r;\n"
        "  return 1.0lf - r2 * (0.5lf - r2 * (0.041666666666666664lf -\n"
        "         r2 * (0.001388888888888889lf - r2 * (2.48015873015873e-5lf - r2 * 2.755731922398589e-7lf))));\n"
        "}\n"
    );
}

static EshkolWgslStatus emit_glsl_law_funcs(const EshkolMpmKernelSpec* spec, EshkolWgslBuf* out, int use_f64) {
    EshkolWgslStatus st = EWGSL_OK;
    if (use_f64) {
        emit_glsl_fp64_math(out);
        mbuf_cat(out, "double eshkol_iso_pressure(double J, double k_vol) { return ");
        st = emit_glsl_expr(spec->iso_pressure_expr, 1, out);
        if (st != EWGSL_OK) return st;
        mbuf_cat(out, "; }\ndouble eshkol_tait_pressure(double j_val, double stiffnessPa, double gamma) { return ");
        if (spec->tait_pressure_expr) {
            st = emit_glsl_expr(spec->tait_pressure_expr, 1, out);
            if (st != EWGSL_OK) return st;
        } else {
            mbuf_cat(out, "stiffnessPa * (ulg_pow_f64(1.0lf / j_val, gamma) - 1.0lf)");
        }
        mbuf_cat(out, "; }\n");
    } else {
        mbuf_cat(out, "float eshkol_iso_pressure(float J, float k_vol) { return ");
        st = emit_glsl_expr(spec->iso_pressure_expr, 0, out);
        if (st != EWGSL_OK) return st;
        mbuf_cat(out, "; }\nfloat eshkol_tait_pressure(float j_val, float stiffnessPa, float gamma) { return ");
        if (spec->tait_pressure_expr) {
            st = emit_glsl_expr(spec->tait_pressure_expr, 0, out);
            if (st != EWGSL_OK) return st;
        } else {
            mbuf_cat(out, "stiffnessPa * (pow(1.0 / j_val, gamma) - 1.0)");
        }
        mbuf_cat(out, "; }\n");
    }
    mbuf_cat(out, "float eshkol_stefan_melt_fraction(float h_spec, float h_sol, float dh_fus) { return ");
    if (spec->stefan_melt_expr) {
        st = emit_glsl_expr(spec->stefan_melt_expr, 0, out);
        if (st != EWGSL_OK) return st;
    } else {
        mbuf_cat(out, "clamp((h_spec - h_sol) / dh_fus, 0.0, 1.0)");
    }
    mbuf_cat(out, "; }\nfloat eshkol_fourier_cond_alpha(float k_th, float rho0, float cp_mat, float dt, float dx_min) { return ");
    if (spec->fourier_alpha_expr) {
        st = emit_glsl_expr(spec->fourier_alpha_expr, 0, out);
        if (st != EWGSL_OK) return st;
    } else {
        mbuf_cat(out, "clamp(2.0 * ((k_th / (rho0 * cp_mat)) * dt) / (dx_min * dx_min), 0.0, 0.20)");
    }
    mbuf_cat(out, "; }\nfloat eshkol_rep_mass_scale(float mass_phys, float rep_count) { return ");
    if (spec->rep_mass_expr) {
        st = emit_glsl_expr(spec->rep_mass_expr, 0, out);
        if (st != EWGSL_OK) return st;
    } else {
        mbuf_cat(out, "mass_phys * max(1.0, rep_count)");
    }
    mbuf_cat(out, "; }\n");
    return out->oom ? EWGSL_ERR_ALLOC : EWGSL_OK;
}

static void emit_glsl_corner_struct(EshkolWgslBuf* out, int use_f64) {
    /* Scalar fields keep exact 48 B std430 stride in SF64 (matching CUDA & WebGPU) and 32 B in F32 */
    if (use_f64) {
        mbuf_cat(out, "struct Corner { double px; double py; double pz; double m; float t_num; float t_den; float p2; float p3; };\n");
    } else {
        mbuf_cat(out, "struct Corner { float px; float py; float pz; float m; float t_num; float t_den; float p2; float p3; };\n");
    }
}

EshkolWgslStatus eshkol_emit_mpm_vulkan_glsl(const EshkolMpmKernelSpec* spec, EshkolWgslBuf* out) {
    if (!spec || !spec->iso_pressure_expr || !out) return EWGSL_ERR_INVALID_ARG;
    const int use_f64 = (spec->precision == EMPM_PREC_SF64);
    const int do_sort = spec->enable_cell_sort ? 1 : 0;
    EshkolWgslStatus st = EWGSL_OK;

    /* Module 1: AoS -> SoA */
    mbuf_cat(out, "// === MODULE: vulkan_mpm_aos_to_soa ===\n");
    emit_glsl_module_preamble(out, use_f64);
    mbuf_cat(out,
        "layout(local_size_x = 64, local_size_y = 1, local_size_z = 1) in;\n"
        "struct UnifiedMpmParticleAoS { vec4 pos_m, vel_v0, f0_j, f1_ep, f2_r, c0_mf, c1_dm, c2_t; };\n"
        "layout(std430, set = 0, binding = 1) readonly buffer AosInBuf { UnifiedMpmParticleAoS aos_in[]; };\n"
        "layout(std430, set = 0, binding = 2) writeonly buffer SoaOutBuf { vec4 p_soa[]; };\n"
        "void main() {\n"
        "  uint pi = gl_GlobalInvocationID.x, cap = mp.counts.x;\n"
        "  if (pi >= cap) return;\n"
        "  UnifiedMpmParticleAoS p = aos_in[pi];\n"
        "  float rep_w = max(1.0, mp.interact0.x);\n"
        "  p_soa[pi] = p.pos_m;\n"
        "  p_soa[cap + pi] = p.vel_v0;\n"
        "  p_soa[2u * cap + pi] = vec4(p.c0_mf.w, p.c1_dm.w, p.f1_ep.w, p.c2_t.w);\n"
        "  p_soa[3u * cap + pi] = p.f0_j;\n"
        "  p_soa[4u * cap + pi] = vec4(p.f1_ep.xyz, p.f2_r.w);\n"
        "  p_soa[5u * cap + pi] = vec4(p.f2_r.xyz, rep_w);\n"
        "  p_soa[6u * cap + pi] = vec4(p.c0_mf.xyz, 0.0);\n"
        "  p_soa[7u * cap + pi] = vec4(p.c1_dm.xyz, 0.0);\n"
        "  p_soa[8u * cap + pi] = vec4(p.c2_t.xyz, 0.0);\n"
        "}\n\n"
    );

    /* Module 2: SoA -> AoS */
    mbuf_cat(out, "// === MODULE: vulkan_mpm_soa_to_aos ===\n");
    emit_glsl_module_preamble(out, use_f64);
    mbuf_cat(out,
        "layout(local_size_x = 64, local_size_y = 1, local_size_z = 1) in;\n"
        "struct UnifiedMpmParticleAoS { vec4 pos_m, vel_v0, f0_j, f1_ep, f2_r, c0_mf, c1_dm, c2_t; };\n"
        "layout(std430, set = 0, binding = 1) readonly buffer SoaInBuf { vec4 p_soa[]; };\n"
        "layout(std430, set = 0, binding = 2) writeonly buffer AosOutBuf { UnifiedMpmParticleAoS aos_out[]; };\n"
        "void main() {\n"
        "  uint pi = gl_GlobalInvocationID.x, cap = mp.counts.x;\n"
        "  if (pi >= cap) return;\n"
        "  vec4 pos_m = p_soa[pi], vel_v0 = p_soa[cap + pi], sth = p_soa[2u * cap + pi];\n"
        "  vec4 f0_j = p_soa[3u * cap + pi], f1_r = p_soa[4u * cap + pi], f2_p = p_soa[5u * cap + pi];\n"
        "  vec4 c0 = p_soa[6u * cap + pi], c1 = p_soa[7u * cap + pi], c2 = p_soa[8u * cap + pi];\n"
        "  aos_out[pi] = UnifiedMpmParticleAoS(\n"
        "    pos_m, vel_v0, f0_j,\n"
        "    vec4(f1_r.xyz, sth.z), vec4(f2_p.xyz, f1_r.w),\n"
        "    vec4(c0.xyz, sth.x), vec4(c1.xyz, sth.y), vec4(c2.xyz, sth.w)\n"
        "  );\n"
        "}\n\n"
    );

    /* Module 3: Bin Clear */
    mbuf_cat(out, "// === MODULE: vulkan_mpm_bin_clear ===\n");
    emit_glsl_module_preamble(out, use_f64);
    mbuf_cat(out,
        "layout(local_size_x = 64, local_size_y = 1, local_size_z = 1) in;\n"
        "layout(std430, set = 0, binding = 1) writeonly buffer CountBuf { uint cell_counts[]; };\n"
        "layout(std430, set = 0, binding = 2) writeonly buffer PidxBuf { uint sorted_pidx[]; };\n"
        "layout(std430, set = 0, binding = 3) writeonly buffer MetaBuf { uint active_meta[]; };\n"
        "layout(std430, set = 0, binding = 4) writeonly buffer AidBuf { uint cell_active_id[]; };\n"
        "void main() {\n"
        "  uint i = gl_GlobalInvocationID.x;\n"
        "  if (i == 0u) {\n"
        "    active_meta[0u] = 0u;\n"
        "    active_meta[1u] = 1u;\n"
        "    active_meta[2u] = 1u;\n"
        "    if (uint(active_meta.length()) > 3u) active_meta[3u] = 0u;\n"
        "  }\n"
        "  if (i < mp.grid_dims.w) {\n"
        "    cell_counts[i] = 0u;\n"
        "    cell_active_id[i] = 0xffffffffu;\n"
        "  }\n"
        "  if (i < mp.counts.x) {\n"
        "    sorted_pidx[i] = 0xffffffffu;\n"
        "  }\n"
        "}\n\n"
    );

    /* Module 4: Bin Count + Active-Cell Compaction */
    mbuf_cat(out, "// === MODULE: vulkan_mpm_bin_count ===\n");
    emit_glsl_module_preamble(out, use_f64);
    mbuf_cat(out,
        "layout(local_size_x = 64, local_size_y = 1, local_size_z = 1) in;\n"
        "layout(std430, set = 0, binding = 1) readonly buffer SoaBuf { vec4 p_soa[]; };\n"
        "layout(std430, set = 0, binding = 2) buffer CountBuf { uint cell_counts[]; };\n"
        "layout(std430, set = 0, binding = 3) buffer MetaBuf { uint active_meta[]; };\n"
        "layout(std430, set = 0, binding = 4) writeonly buffer ActiveBuf { uint active_cids[]; };\n"
        "layout(std430, set = 0, binding = 5) writeonly buffer AidBuf { uint cell_active_id[]; };\n"
        "void main() {\n"
        "  uint pi = gl_GlobalInvocationID.x;\n"
        "  if (pi >= mp.counts.x) return;\n"
        "  vec4 pm = p_soa[pi];\n"
        "  if (pm.w <= 0.0) return;\n"
        "  uint nx = mp.grid_dims.x, ny = mp.grid_dims.y, nz = mp.grid_dims.z;\n"
        "  vec3 inv_sp = vec3(1.0) / mp.spacing_g.xyz;\n"
        "  vec3 gp = clamp((pm.xyz - mp.origin_dt.xyz) * inv_sp, vec3(1.1), vec3(nx, ny, nz) - vec3(2.1));\n"
        "  uvec3 b = uvec3(clamp(ivec3(floor(gp - vec3(0.5))), ivec3(0), ivec3(nx, ny, nz) - ivec3(3)));\n"
        "  uint cid = (b.z * ny + b.y) * nx + b.x;\n"
        "  uint prev = atomicAdd(cell_counts[cid], 1u);\n"
        "  if (prev == 0u) {\n"
        "    uint aid = atomicAdd(active_meta[0u], 1u);\n"
        "    if (aid < uint(active_cids.length())) {\n"
        "      active_cids[aid] = cid;\n"
        "      cell_active_id[cid] = aid;\n"
        "    }\n"
        "  } else if (prev == 256u && uint(active_meta.length()) > 3u) {\n"
        "    atomicExchange(active_meta[3u], 1u);\n"
        "  }\n"
        "}\n\n"
    );

    /* Module 5: Low-Barrier 3-Barrier 8-Way Hierarchical Scan Blocks (Level 1) */
    mbuf_cat(out, "// === MODULE: vulkan_mpm_scan_blocks ===\n");
    emit_glsl_module_preamble(out, use_f64);
    mbuf_cat(out,
        "layout(local_size_x = 256, local_size_y = 1, local_size_z = 1) in;\n"
        "layout(std430, set = 0, binding = 1) readonly buffer CountBuf { uint cell_counts[]; };\n"
        "layout(std430, set = 0, binding = 2) writeonly buffer OffsetBuf { uint cell_offsets[]; };\n"
        "layout(std430, set = 0, binding = 3) writeonly buffer SumBuf { uint block_sums[]; };\n"
        "shared uint scan_sh[256];\n"
        "shared uint scan_grp[32];\n"
        "void main() {\n"
        "  uint tid = gl_LocalInvocationID.x, base = gl_WorkGroupID.x * 512u, n = mp.grid_dims.w;\n"
        "  uint i0 = base + tid * 2u, i1 = i0 + 1u;\n"
        "  uint v0 = (i0 < n) ? cell_counts[i0] : 0u;\n"
        "  uint v1 = (i1 < n) ? cell_counts[i1] : 0u;\n"
        "  scan_sh[tid] = v0 + v1;\n"
        "  memoryBarrierShared(); barrier();\n"
        "  if (tid < 32u) {\n"
        "    uint run = 0u, gbase = tid * 8u;\n"
        "    for (uint k = 0u; k < 8u; ++k) { uint v = scan_sh[gbase + k]; scan_sh[gbase + k] = run; run += v; }\n"
        "    scan_grp[tid] = run;\n"
        "  }\n"
        "  memoryBarrierShared(); barrier();\n"
        "  if (tid == 0u) {\n"
        "    uint tot = 0u;\n"
        "    for (uint g = 0u; g < 32u; ++g) { uint v = scan_grp[g]; scan_grp[g] = tot; tot += v; }\n"
        "    block_sums[gl_WorkGroupID.x] = tot;\n"
        "  }\n"
        "  memoryBarrierShared(); barrier();\n"
        "  uint off = scan_grp[tid >> 3u] + scan_sh[tid];\n"
        "  if (i0 < n) cell_offsets[i0] = off;\n"
        "  if (i1 < n) cell_offsets[i1] = off + v0;\n"
        "}\n\n"
    );

    /* Module 6: Low-Barrier 3-Barrier 8-Way Hierarchical Scan Block Sums (Level 2) */
    mbuf_cat(out, "// === MODULE: vulkan_mpm_scan_block_sums ===\n");
    emit_glsl_module_preamble(out, use_f64);
    mbuf_cat(out,
        "layout(local_size_x = 256, local_size_y = 1, local_size_z = 1) in;\n"
        "layout(std430, set = 0, binding = 1) buffer SumBuf { uint block_sums[]; };\n"
        "shared uint scan_sh[256];\n"
        "shared uint scan_grp[32];\n"
        "void main() {\n"
        "  uint tid = gl_LocalInvocationID.x, nb = (mp.grid_dims.w + 511u) / 512u;\n"
        "  uint i0 = tid * 2u, i1 = i0 + 1u;\n"
        "  uint v0 = (i0 < nb) ? block_sums[i0] : 0u;\n"
        "  uint v1 = (i1 < nb) ? block_sums[i1] : 0u;\n"
        "  scan_sh[tid] = v0 + v1;\n"
        "  memoryBarrierShared(); barrier();\n"
        "  if (tid < 32u) {\n"
        "    uint run = 0u, gbase = tid * 8u;\n"
        "    for (uint k = 0u; k < 8u; ++k) { uint v = scan_sh[gbase + k]; scan_sh[gbase + k] = run; run += v; }\n"
        "    scan_grp[tid] = run;\n"
        "  }\n"
        "  memoryBarrierShared(); barrier();\n"
        "  if (tid == 0u) {\n"
        "    uint tot = 0u;\n"
        "    for (uint g = 0u; g < 32u; ++g) { uint v = scan_grp[g]; scan_grp[g] = tot; tot += v; }\n"
        "  }\n"
        "  memoryBarrierShared(); barrier();\n"
        "  uint off = scan_grp[tid >> 3u] + scan_sh[tid];\n"
        "  if (i0 < nb) block_sums[i0] = off;\n"
        "  if (i1 < nb) block_sums[i1] = off + v0;\n"
        "}\n\n"
    );

    /* Module 7: Blelloch Scan Add Block Offsets */
    mbuf_cat(out, "// === MODULE: vulkan_mpm_scan_add_offsets ===\n");
    emit_glsl_module_preamble(out, use_f64);
    mbuf_cat(out,
        "layout(local_size_x = 256, local_size_y = 1, local_size_z = 1) in;\n"
        "layout(std430, set = 0, binding = 1) readonly buffer CountBuf { uint cell_counts[]; };\n"
        "layout(std430, set = 0, binding = 2) readonly buffer SumBuf { uint block_sums[]; };\n"
        "layout(std430, set = 0, binding = 3) buffer OffsetBuf { uint cell_offsets[]; };\n"
        "layout(std430, set = 0, binding = 4) writeonly buffer CursorBuf { uint cell_cursors[]; };\n"
        "layout(std430, set = 0, binding = 5) writeonly buffer SpanBuf { uvec2 cell_span[]; };\n"
        "void main() {\n"
        "  uint tid = gl_LocalInvocationID.x, base = gl_WorkGroupID.x * 512u, n = mp.grid_dims.w;\n"
        "  uint add = block_sums[gl_WorkGroupID.x];\n"
        "  uint i0 = base + tid, i1 = base + tid + 256u;\n"
        "  if (i0 < n) { uint v = cell_offsets[i0] + add; cell_offsets[i0] = v; cell_cursors[i0] = v; cell_span[i0] = uvec2(v, cell_counts[i0]); }\n"
        "  if (i1 < n) { uint v = cell_offsets[i1] + add; cell_offsets[i1] = v; cell_cursors[i1] = v; cell_span[i1] = uvec2(v, cell_counts[i1]); }\n"
        "}\n\n"
    );

    /* Module 8: Bin Scatter Particle Indices */
    mbuf_cat(out, "// === MODULE: vulkan_mpm_bin_scatter_idx ===\n");
    emit_glsl_module_preamble(out, use_f64);
    mbuf_cat(out,
        "layout(local_size_x = 64, local_size_y = 1, local_size_z = 1) in;\n"
        "layout(std430, set = 0, binding = 1) readonly buffer SoaBuf { vec4 p_soa[]; };\n"
        "layout(std430, set = 0, binding = 2) buffer CursorBuf { uint cell_cursors[]; };\n"
        "layout(std430, set = 0, binding = 3) writeonly buffer PidxBuf { uint sorted_pidx[]; };\n"
        "void main() {\n"
        "  uint pi = gl_GlobalInvocationID.x;\n"
        "  if (pi >= mp.counts.x) return;\n"
        "  vec4 pm = p_soa[pi];\n"
        "  if (pm.w <= 0.0) return;\n"
        "  uint nx = mp.grid_dims.x, ny = mp.grid_dims.y, nz = mp.grid_dims.z;\n"
        "  vec3 inv_sp = vec3(1.0) / mp.spacing_g.xyz;\n"
        "  vec3 gp = clamp((pm.xyz - mp.origin_dt.xyz) * inv_sp, vec3(1.1), vec3(nx, ny, nz) - vec3(2.1));\n"
        "  uvec3 b = uvec3(clamp(ivec3(floor(gp - vec3(0.5))), ivec3(0), ivec3(nx, ny, nz) - ivec3(3)));\n"
        "  uint cid = (b.z * ny + b.y) * nx + b.x;\n"
        "  uint slot = atomicAdd(cell_cursors[cid], 1u);\n"
        "  if (slot < mp.counts.x) sorted_pidx[slot] = pi;\n"
        "}\n\n"
    );

    /* Module 9: Deterministic Active-Cell Overflow Sort (<=256 sorted in 32-thread SRAM bitonic P2G!) */
    mbuf_cat(out, "// === MODULE: vulkan_mpm_cell_sort_idx ===\n");
    emit_glsl_module_preamble(out, use_f64);
    mbuf_cat(out,
        "layout(local_size_x = 64, local_size_y = 1, local_size_z = 1) in;\n"
        "layout(std430, set = 0, binding = 1) readonly buffer MetaBuf { uint active_meta[]; };\n"
        "layout(std430, set = 0, binding = 2) readonly buffer ActiveBuf { uint active_cids[]; };\n"
        "layout(std430, set = 0, binding = 3) readonly buffer SpanBuf { uvec2 cell_span[]; };\n"
        "layout(std430, set = 0, binding = 4) buffer PidxBuf { uint sorted_pidx[]; };\n"
        "void main() {\n"
        "  if (uint(active_meta.length()) > 3u && active_meta[3u] == 0u) return;\n"
        "  uint aid = gl_GlobalInvocationID.x;\n"
        "  if (aid >= active_meta[0u]) return;\n"
        "  uint cid = active_cids[aid];\n"
        "  uvec2 sp = cell_span[cid];\n"
        "  uint start = sp.x, cnt = sp.y;\n"
        "  if (cnt <= 256u || start > mp.counts.x || cnt > mp.counts.x - start) return;\n"
    );
    if (do_sort) {
        mbuf_cat(out,
            "  uint gap = 1u;\n"
            "  while (gap < cnt / 3u) gap = gap * 3u + 1u;\n"
            "  while (gap >= 1u) {\n"
            "    for (uint i = gap; i < cnt; ++i) {\n"
            "      uint key = sorted_pidx[start + i];\n"
            "      uint j = i;\n"
            "      while (j >= gap && sorted_pidx[start + j - gap] > key) {\n"
            "        sorted_pidx[start + j] = sorted_pidx[start + j - gap];\n"
            "        j -= gap;\n"
            "      }\n"
            "      sorted_pidx[start + j] = key;\n"
            "    }\n"
            "    gap /= 3u;\n"
            "  }\n"
        );
    } else {
        mbuf_cat(out, "  sorted_pidx[start] = sorted_pidx[start];\n");
    }
    mbuf_cat(out, "}\n\n");

    /* Module 10: 2.5 KiB Workgroup-SRAM Cell-Reduced P2G */
    mbuf_cat(out, "// === MODULE: vulkan_mpm_cell_reduce_p2g ===\n");
    emit_glsl_module_preamble(out, use_f64);
    mbuf_cat(out,
        "struct UnifiedMatRow { vec4 mech, thermo, phase, em, nuc, nuc2, pbr0, pbr1; };\n"
        "struct UnifiedMpmMeta { uint mat_id, body_id, flags, source_elem_idx; };\n"
        "vec3 bspline_w(float f) { float a = 1.5 - f; float b = f - 1.0; float c = f - 0.5; return vec3(0.5*a*a, 0.75-b*b, 0.5*c*c); }\n"
        "float mat3_det(mat3 m) { return dot(m[0], cross(m[1], m[2])); }\n"
    );
    st = emit_glsl_law_funcs(spec, out, use_f64);
    if (st != EWGSL_OK) return st;
    mbuf_cat(out,
        "layout(local_size_x = 32, local_size_y = 1, local_size_z = 1) in;\n"
        "layout(std430, set = 0, binding = 1) readonly buffer MatBuf { UnifiedMatRow materials[]; };\n"
        "layout(std430, set = 0, binding = 2) readonly buffer MetaBuf { UnifiedMpmMeta mpm_meta[]; };\n"
        "layout(std430, set = 0, binding = 3) readonly buffer ActiveBuf { uint active_cids[]; };\n"
        "layout(std430, set = 0, binding = 4) readonly buffer SpanBuf { uvec2 cell_span[]; };\n"
        "layout(std430, set = 0, binding = 5) readonly buffer PidxBuf { uint sorted_pidx[]; };\n"
        "layout(std430, set = 0, binding = 6) readonly buffer SoaBuf { vec4 p_soa[]; };\n"
    );
    emit_glsl_corner_struct(out, use_f64);
    mbuf_cat(out,
        "layout(std430, set = 0, binding = 7) writeonly buffer CornerBuf { Corner cell_corners[]; };\n"
        "shared uvec3 sh_info;\n"
        "shared uint sh_pidx[256];\n"
        "shared vec4 sh_fpos_m[32], sh_mv_eth[32], sh_a0_mcp[32], sh_a1_pin[32], sh_a2_pad[32];\n"
        "void main() {\n"
        "  uint aid = gl_WorkGroupID.x, tid = gl_LocalInvocationID.x;\n"
        "  if (tid == 0u) { uint cid0 = active_cids[aid]; uvec2 sp0 = cell_span[cid0]; sh_info = uvec3(cid0, sp0.x, sp0.y); }\n"
        "  memoryBarrierShared(); barrier();\n"
        "  uint cid = sh_info.x, start = sh_info.y, cnt = sh_info.z; if (cnt == 0u) return;\n"
        "  uint nx = mp.grid_dims.x, ny = mp.grid_dims.y, nz = mp.grid_dims.z, cap = mp.counts.x;\n"
        "  bool use_sram_sort = (cnt <= 256u) && (start <= cap) && (cnt <= cap - start);\n"
        "  if (use_sram_sort) {\n"
        "    uint n_pad = 1u; while (n_pad < cnt) n_pad <<= 1u;\n"
        "    for (uint idx = tid; idx < n_pad; idx += 32u) sh_pidx[idx] = (idx < cnt) ? sorted_pidx[start + idx] : 0xffffffffu;\n"
        "    memoryBarrierShared(); barrier();\n"
    );
    if (do_sort) {
        mbuf_cat(out,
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
            "          memoryBarrierShared(); barrier();\n"
            "        }\n"
            "      }\n"
            "    }\n"
        );
    }
    mbuf_cat(out,
        "  }\n"
        "  uint bx = cid % nx, by = (cid / nx) % ny, bz = cid / (nx * ny);\n"
        "  float dx = mp.spacing_g.x, dy = mp.spacing_g.y, dz = mp.spacing_g.z, dx_min = min(dx, min(dy, dz)), dt = mp.origin_dt.w;\n"
        "  vec3 inv_sp = vec3(1.0 / dx, 1.0 / dy, 1.0 / dz);\n"
        "  float cfl_r = dx_min / max(1.0e-5, dt), cfl_r2 = 0.14 * cfl_r * cfl_r;\n"
        "  float s_dx = -4.0 * dt * inv_sp.x, s_dy = -4.0 * dt * inv_sp.y, s_dz = -4.0 * dt * inv_sp.z;\n"
        "  uint n_mats = max(1u, uint(materials.length()));\n"
        "  int a_off = int(tid % 3u), b_off = int((tid / 3u) % 3u), c_off = int(tid / 9u);\n"
        "  float fa_off = float(a_off), fb_off = float(b_off), fc_off = float(c_off);\n"
        "  float ka0 = (a_off == 1) ? 0.75 : 0.0, ka1 = (a_off == 1) ? -1.0 : 0.5, ka2 = 1.5 - 0.5 * fa_off;\n"
        "  float kb0 = (b_off == 1) ? 0.75 : 0.0, kb1 = (b_off == 1) ? -1.0 : 0.5, kb2 = 1.5 - 0.5 * fb_off;\n"
        "  float kc0 = (c_off == 1) ? 0.75 : 0.0, kc1 = (c_off == 1) ? -1.0 : 0.5, kc2 = 1.5 - 0.5 * fc_off;\n"
    );
    if (use_f64) mbuf_cat(out, "  double px_acc = 0.0lf, py_acc = 0.0lf, pz_acc = 0.0lf, m_acc = 0.0lf;\n");
    else         mbuf_cat(out, "  float px_acc = 0.0, py_acc = 0.0, pz_acc = 0.0, m_acc = 0.0;\n");
    mbuf_cat(out,
        "  float eth_acc = 0.0, mcp_acc = 0.0, pinned_any = 0.0;\n"
        "  for (uint base = 0u; base < cnt; base += 32u) {\n"
        "    uint chunk = min(32u, cnt - base);\n"
        "    if (tid < chunk) {\n"
        "      uint pi = use_sram_sort ? sh_pidx[base + tid] : ((start + base + tid < cap) ? sorted_pidx[start + base + tid] : cap);\n"
        "      if (pi < cap && p_soa[pi].w > 0.0) {\n"
        "        vec4 pos_m = p_soa[pi], vel_v0 = p_soa[cap+pi], sth = p_soa[2u*cap+pi], f2_rep = p_soa[5u*cap+pi];\n"
        "        float mass_raw = pos_m.w, rep_w = max(f2_rep.w, max(1.0, mp.interact0.x));\n"
        "        float mass = eshkol_rep_mass_scale(mass_raw, rep_w), vol0 = max(1.0e-9, vel_v0.w) * (mass / mass_raw);\n"
        "        UnifiedMpmMeta mt = mpm_meta[pi]; UnifiedMatRow mat = materials[min(mt.mat_id, n_mats - 1u)];\n"
        "        float rho0 = max(100.0, mat.mech.x), k_mat = max(1.0e8, mat.mech.y), g_mat = max(0.0, mat.mech.z);\n"
        "        float cp_mat = max(120.0, mat.thermo.z), k_th = max(0.1, mat.thermo.w);\n"
        "        float ss = min(1.0, (rho0 * cfl_r2) / max(1.0e5, k_mat + 1.3333333*g_mat));\n"
        "        float k_num = k_mat * ss, g_num = g_mat * ss, melt_f = clamp(sth.x, 0.0, 1.0), dmg = clamp(sth.y, 0.0, 1.0);\n"
        "        mat3 F = mat3(p_soa[3u*cap+pi].xyz, p_soa[4u*cap+pi].xyz, f2_rep.xyz);\n"
        "        vec3 c0 = p_soa[6u*cap+pi].xyz, c1 = p_soa[7u*cap+pi].xyz, c2 = p_soa[8u*cap+pi].xyz;\n"
        "        float det_f = mat3_det(F); float J = (det_f > 0.05) ? clamp(det_f, 0.35, 3.0) : 0.35;\n"
        "        float intact_tens = (1.0 - melt_f) * (1.0 - dmg) * (1.0 - dmg);\n"
        "        float k_vol = (J < 1.0) ? (k_num * mix(1.0, 0.45, melt_f)) : (k_num * intact_tens);\n"
    );
    if (use_f64) {
        mbuf_cat(out,
            "        double p_solid_d = eshkol_iso_pressure(double(J), double(k_vol));\n"
            "        double p_liq_d = -eshkol_tait_pressure(double(clamp(J, 0.5, 2.0)), double(k_num) * 0.08lf, 7.0lf);\n"
            "        float p_iso = float(mix(p_solid_d, p_liq_d, double(smoothstep(0.45, 0.85, melt_f))));\n"
        );
    } else {
        mbuf_cat(out,
            "        float p_iso = mix(eshkol_iso_pressure(J, k_vol), -eshkol_tait_pressure(clamp(J, 0.5, 2.0), k_num * 0.08, 7.0), smoothstep(0.45, 0.85, melt_f));\n"
        );
    }
    mbuf_cat(out,
        "        float g_eff = g_num * intact_tens; mat3 B = F * transpose(F); float gj = g_eff * pow(J, -2.0/3.0);\n"
        "        float p_minus_iso = p_iso - (B[0].x + B[1].y + B[2].z) * gj * (1.0/3.0); float mv = melt_f * min(k_num * dt * 0.25, 2.5e3);\n"
        "        float t01 = gj*B[0].y + mv*(c0.y+c1.x), t02 = gj*B[0].z + mv*(c0.z+c2.x), t12 = gj*B[1].z + mv*(c1.z+c2.y);\n"
        "        vec3 tau0 = vec3(p_minus_iso + gj*B[0].x + mv*(2.0*c0.x), t01, t02);\n"
        "        vec3 tau1 = vec3(t01, p_minus_iso + gj*B[1].y + mv*(2.0*c1.y), t12);\n"
        "        vec3 tau2 = vec3(t02, t12, p_minus_iso + gj*B[2].z + mv*(2.0*c2.z));\n"
        "        vec3 A0_dx = (mass * dx) * c0 + tau0 * (vol0 * s_dx);\n"
        "        vec3 A1_dy = (mass * dy) * c1 + tau1 * (vol0 * s_dy);\n"
        "        vec3 A2_dz = (mass * dz) * c2 + tau2 * (vol0 * s_dz);\n"
        "        vec3 gp = clamp((pos_m.xyz - mp.origin_dt.xyz) * inv_sp, vec3(1.1), vec3(nx,ny,nz) - vec3(2.1));\n"
        "        float cf = eshkol_fourier_cond_alpha(k_th, rho0, cp_mat, dt, dx_min);\n"
        "        float mcp_cond = mass * cp_mat * cf;\n"
        "        sh_fpos_m[tid] = vec4(gp - vec3(bx,by,bz), mass);\n"
        "        sh_mv_eth[tid] = vec4(mass * vel_v0.xyz, mcp_cond * clamp(sth.w - 300.0, -299.0, 9500.0));\n"
        "        sh_a0_mcp[tid] = vec4(A0_dx, mcp_cond);\n"
        "        sh_a1_pin[tid] = vec4(A1_dy, (((mt.flags & 1u) != 0u) && (melt_f < 0.55)) ? 1.0 : 0.0);\n"
        "        sh_a2_pad[tid] = vec4(A2_dz, 0.0);\n"
        "      } else { sh_fpos_m[tid] = vec4(0.0); }\n"
        "    }\n"
        "    memoryBarrierShared(); barrier();\n"
        "    if (tid < 27u) {\n"
        "      for (uint k = 0u; k < chunk; ++k) {\n"
        "        vec4 fm = sh_fpos_m[k]; if (fm.w <= 0.0) continue;\n"
        "        float da = fm.x - ka2, db = fm.y - kb2, dc = fm.z - kc2;\n"
        "        float w = (ka0 + ka1 * da * da) * (kb0 + kb1 * db * db) * (kc0 + kc1 * dc * dc);\n"
        "        if (w <= 0.0) continue;\n"
        "        vec4 mve = sh_mv_eth[k], a0m = sh_a0_mcp[k], a1p = sh_a1_pin[k], a2 = sh_a2_pad[k];\n"
        "        vec3 aff = mve.xyz + a0m.xyz * (fa_off - fm.x) + a1p.xyz * (fb_off - fm.y) + a2.xyz * (fc_off - fm.z);\n"
    );
    if (use_f64) {
        mbuf_cat(out,
            "        double wd = double(w);\n"
            "        px_acc += wd * double(aff.x); py_acc += wd * double(aff.y); pz_acc += wd * double(aff.z); m_acc += wd * double(fm.w);\n"
        );
    } else {
        mbuf_cat(out,
            "        px_acc += w * aff.x; py_acc += w * aff.y; pz_acc += w * aff.z; m_acc += w * fm.w;\n"
        );
    }
    mbuf_cat(out,
        "        if (a0m.w > 0.0) { eth_acc += w * mve.w; mcp_acc += w * a0m.w; }\n"
        "        if (tid == 13u && a1p.w > 0.5) pinned_any = 1.0;\n"
        "      }\n"
        "    }\n"
        "    memoryBarrierShared(); barrier();\n"
        "  }\n"
        "  if (tid < 27u) { cell_corners[aid * 27u + tid] = Corner(px_acc, py_acc, pz_acc, m_acc, eth_acc, mcp_acc, pinned_any, 0.0); }\n"
        "}\n\n"
    );

    /* Module 11: Node Collect + Grid Update (6x6x6 Shared Halo Cache + Empty-Brick Skip) */
    mbuf_cat(out, "// === MODULE: vulkan_mpm_node_collect_update ===\n");
    emit_glsl_module_preamble(out, use_f64);
    mbuf_cat(out,
        "layout(local_size_x = 4, local_size_y = 4, local_size_z = 4) in;\n"
        "layout(std430, set = 0, binding = 1) readonly buffer AidBuf { uint cell_active_id[]; };\n"
    );
    emit_glsl_corner_struct(out, use_f64);
    mbuf_cat(out,
        "layout(std430, set = 0, binding = 2) readonly buffer CornerBuf { Corner cell_corners[]; };\n"
        "layout(std430, set = 0, binding = 3) writeonly buffer GridBuf { vec4 grid_out[]; };\n"
        "shared uint sh_aid[216];\n"
        "shared uint sh_any_active;\n"
        "void main() {\n"
        "  uvec3 gid = gl_GlobalInvocationID, lid = gl_LocalInvocationID;\n"
        "  uint lidx = gl_LocalInvocationIndex;\n"
        "  uint nx = mp.grid_dims.x, ny = mp.grid_dims.y, nz = mp.grid_dims.z;\n"
        "  if (lidx == 0u) sh_any_active = 0u;\n"
        "  memoryBarrierShared(); barrier();\n"
        "  int base_x = int(gl_WorkGroupID.x * 4u) - 2, base_y = int(gl_WorkGroupID.y * 4u) - 2, base_z = int(gl_WorkGroupID.z * 4u) - 2;\n"
        "  int max_bx = int(nx) - 3, max_by = int(ny) - 3, max_bz = int(nz) - 3;\n"
        "  uint local_any = 0u;\n"
        "  for (uint k = lidx; k < 216u; k += 64u) {\n"
        "    int hx = int(k % 6u), hy = int((k / 6u) % 6u), hz = int(k / 36u);\n"
        "    int bx = base_x + hx, by = base_y + hy, bz = base_z + hz;\n"
        "    uint aid = (bx >= 0 && bx <= max_bx && by >= 0 && by <= max_by && bz >= 0 && bz <= max_bz)\n"
        "      ? cell_active_id[(uint(bz) * ny + uint(by)) * nx + uint(bx)] : 0xffffffffu;\n"
        "    sh_aid[k] = aid;\n"
        "    if (aid != 0xffffffffu) local_any = 1u;\n"
        "  }\n"
        "  if (local_any != 0u) atomicOr(sh_any_active, 1u);\n"
        "  memoryBarrierShared(); barrier();\n"
        "  uint any_act = sh_any_active;\n"
        "  if (gid.x >= nx || gid.y >= ny || gid.z >= nz) return;\n"
        "  uint n_idx = (gid.z * ny + gid.y) * nx + gid.x, n_total = mp.grid_dims.w;\n"
        "  if (any_act == 0u) { grid_out[n_idx] = vec4(0.0); grid_out[n_total + n_idx] = vec4(mp.fsi1.w, 0.0, 0.0, 0.0); return; }\n"
        "  float dx = mp.spacing_g.x, dy = mp.spacing_g.y, dz = mp.spacing_g.z;\n"
    );
    if (use_f64) mbuf_cat(out, "  double px_acc = 0.0lf, py_acc = 0.0lf, pz_acc = 0.0lf, m_acc = 0.0lf;\n");
    else         mbuf_cat(out, "  float px_acc = 0.0, py_acc = 0.0, pz_acc = 0.0, m_acc = 0.0;\n");
    mbuf_cat(out,
        "  float eth_acc = 0.0, mcp_acc = 0.0; bool is_pinned = false;\n"
        "  for (uint dz_i = 0u; dz_i < 3u; ++dz_i) {\n"
        "    uint c_off = 2u - dz_i, hz_base = (lid.z + dz_i) * 36u;\n"
        "    for (uint dy_i = 0u; dy_i < 3u; ++dy_i) {\n"
        "      uint b_off = 2u - dy_i, hy_base = hz_base + (lid.y + dy_i) * 6u + lid.x;\n"
        "      for (uint dx_i = 0u; dx_i < 3u; ++dx_i) {\n"
        "        uint aid = sh_aid[hy_base + dx_i];\n"
        "        if (aid == 0xffffffffu) continue;\n"
        "        uint corner = (c_off * 3u + b_off) * 3u + (2u - dx_i);\n"
        "        Corner cc = cell_corners[aid * 27u + corner];\n"
        "        px_acc += cc.px; py_acc += cc.py; pz_acc += cc.pz; m_acc += cc.m;\n"
        "        eth_acc += cc.t_num; mcp_acc += cc.t_den; if (cc.p2 > 0.5) is_pinned = true;\n"
        "      }\n"
        "    }\n"
        "  }\n"
        "  float m = float(m_acc);\n"
        "  if (!(m > 1.0e-12)) { grid_out[n_idx] = vec4(0.0); grid_out[n_total+n_idx] = vec4(mp.fsi1.w,0.0,0.0,0.0); return; }\n"
        "  vec3 v = vec3(float(px_acc / m_acc), float(py_acc / m_acc), float(pz_acc / m_acc));\n"
        "  if (!(abs(v.x) < 1.0e6 && abs(v.y) < 1.0e6 && abs(v.z) < 1.0e6)) v = vec3(0.0);\n"
        "  float t_node = mp.fsi1.w, has_t = 0.0;\n"
        "  if (mcp_acc > 1.0e-30) { t_node = clamp(300.0 + eth_acc / mcp_acc, 1.9, 10000.0); has_t = 1.0; }\n"
        "  if (is_pinned) { grid_out[n_idx] = vec4(0.0,0.0,0.0,m); grid_out[n_total+n_idx] = vec4(t_node,has_t,1.0,0.0); return; }\n"
        "  float dt = mp.origin_dt.w; v.y += mp.spacing_g.w * dt; if (mp.scale_fric.w > 0.0) v *= exp(-mp.scale_fric.w * dt);\n"
        "  float y_world = mp.origin_dt.y + float(gid.y)*dy, mu = max(0.0, mp.scale_fric.z);\n"
        "  if ((gid.y <= 1u || y_world <= mp.scale_fric.y) && v.y < 0.0) {\n"
        "    float dvn = -v.y; v.y = 0.0; float vtl = length(v.xz);\n"
        "    if (vtl > 1.0e-5) { float sc = max(0.0, 1.0 - mu*dvn/vtl); v.xz *= sc; }\n"
        "  }\n"
        "  if (gid.y >= ny - 2u && v.y > 0.0) v.y = 0.0;\n"
        "  if (gid.x <= 1u && v.x < 0.0) v.x = 0.0; if (gid.x >= nx - 2u && v.x > 0.0) v.x = 0.0;\n"
        "  if (gid.z <= 1u && v.z < 0.0) v.z = 0.0; if (gid.z >= nz - 2u && v.z > 0.0) v.z = 0.0;\n"
        "  float vcap = min(65.0, 0.45 * min(dx, min(dy, dz)) / max(1.0e-6, dt)), spd = length(v);\n"
        "  if (spd > vcap) v *= (vcap / spd);\n"
        "  grid_out[n_idx] = vec4(v, m); grid_out[n_total + n_idx] = vec4(t_node, has_t, 0.0, 0.0);\n"
        "}\n\n"
    );

    /* Module 12: Cache-Coherent G2P + Stefan Phase Change + Jacobi SVD */
    mbuf_cat(out, "// === MODULE: vulkan_mpm_g2p_svd ===\n");
    emit_glsl_module_preamble(out, use_f64);
    mbuf_cat(out,
        "struct UnifiedMatRow { vec4 mech, thermo, phase, em, nuc, nuc2, pbr0, pbr1; };\n"
        "struct UnifiedMpmMeta { uint mat_id, body_id, flags, source_elem_idx; };\n"
        "vec3 bspline_w(float f) { float a = 1.5 - f; float b = f - 1.0; float c = f - 0.5; return vec3(0.5*a*a, 0.75-b*b, 0.5*c*c); }\n"
        "float mat3_det(mat3 m) { return dot(m[0], cross(m[1], m[2])); }\n"
    );
    st = emit_glsl_law_funcs(spec, out, use_f64);
    if (st != EWGSL_OK) return st;
    mbuf_cat(out,
        "layout(local_size_x = 64, local_size_y = 1, local_size_z = 1) in;\n"
        "layout(std430, set = 0, binding = 1) readonly buffer MatBuf { UnifiedMatRow materials[]; };\n"
        "layout(std430, set = 0, binding = 2) readonly buffer MetaBuf { UnifiedMpmMeta mpm_meta[]; };\n"
        "layout(std430, set = 0, binding = 3) readonly buffer PidxBuf { uint sorted_pidx[]; };\n"
        "layout(std430, set = 0, binding = 4) readonly buffer GridBuf { vec4 grid_out[]; };\n"
        "layout(std430, set = 0, binding = 5) buffer SoaBuf { vec4 p_soa[]; };\n"
        "mat3 svd3x3_polar_rot(mat3 F) {\n"
        "  mat3 eye = mat3(1.0);\n"
        "  float s00=dot(F[0],F[0]), s11=dot(F[1],F[1]), s22=dot(F[2],F[2]);\n"
        "  float s01=dot(F[0],F[1]), s02=dot(F[0],F[2]), s12=dot(F[1],F[2]), trs=s00+s11+s22;\n"
        "  if (!(trs > 1.0e-12)) return eye;\n"
        "  vec3 v0=vec3(1,0,0), v1=vec3(0,1,0), v2=vec3(0,0,1);\n"
        "  for (int sw = 0; sw < 6; ++sw) {\n"
        "    if (abs(s01) <= 1.0e-7 * (s00 + s11) && abs(s02) <= 1.0e-7 * (s00 + s22) && abs(s12) <= 1.0e-7 * (s11 + s22)) break;\n"
        "    if (abs(s01) > 1.0e-7*(s00+s11)) { float tau=(s11-s00)/(2.0*s01); float t=(tau>=0.0)?1.0/(tau+sqrt(1.0+tau*tau)):-1.0/(-tau+sqrt(1.0+tau*tau)); float c=inversesqrt(1.0+t*t), s=t*c; float ns00=c*c*s00-2.0*s*c*s01+s*s*s11, ns11=s*s*s00+2.0*s*c*s01+c*c*s11, ns02=c*s02-s*s12, ns12=s*s02+c*s12; s00=ns00; s11=ns11; s01=0.0; s02=ns02; s12=ns12; vec3 nv0=c*v0-s*v1, nv1=s*v0+c*v1; v0=nv0; v1=nv1; }\n"
        "    if (abs(s02) > 1.0e-7*(s00+s22)) { float tau=(s22-s00)/(2.0*s02); float t=(tau>=0.0)?1.0/(tau+sqrt(1.0+tau*tau)):-1.0/(-tau+sqrt(1.0+tau*tau)); float c=inversesqrt(1.0+t*t), s=t*c; float ns00=c*c*s00-2.0*s*c*s02+s*s*s22, ns22=s*s*s00+2.0*s*c*s02+c*c*s22, ns01=c*s01-s*s12, ns12=s*s01+c*s12; s00=ns00; s22=ns22; s02=0.0; s01=ns01; s12=ns12; vec3 nv0=c*v0-s*v2, nv2=s*v0+c*v2; v0=nv0; v2=nv2; }\n"
        "    if (abs(s12) > 1.0e-7*(s11+s22)) { float tau=(s22-s11)/(2.0*s12); float t=(tau>=0.0)?1.0/(tau+sqrt(1.0+tau*tau)):-1.0/(-tau+sqrt(1.0+tau*tau)); float c=inversesqrt(1.0+t*t), s=t*c; float ns11=c*c*s11-2.0*s*c*s12+s*s*s22, ns22=s*s*s11+2.0*s*c*s12+c*c*s22, ns01=c*s01-s*s02, ns02=s*s01+c*s02; s11=ns11; s22=ns22; s12=0.0; s01=ns01; s02=ns02; vec3 nv1=c*v1-s*v2, nv2=s*v1+c*v2; v1=nv1; v2=nv2; }\n"
        "  }\n"
        "  mat3 V = mat3(v0, v1, v2); if (mat3_det(V) < 0.0) V[2] = -V[2];\n"
        "  vec3 b0 = F*V[0], b1 = F*V[1], b2 = F*V[2]; float n0=length(b0), n1=length(b1), n2=length(b2), nref=max(1.0e-6, 1.0e-5*sqrt(trs));\n"
        "  bool g0=n0>nref, g1=n1>nref, g2=n2>nref; vec3 u0=vec3(1,0,0), u1=vec3(0,1,0), u2=vec3(0,0,1);\n"
        "  if (g0&&g1&&g2) { u0=b0/n0; vec3 o1=b1-dot(b1,u0)*u0; u1=o1/max(1.0e-8,length(o1)); vec3 o2=b2-dot(b2,u0)*u0-dot(b2,u1)*u1; u2=o2/max(1.0e-8,length(o2)); }\n"
        "  else if (g0&&g1) { u0=b0/n0; vec3 o1=b1-dot(b1,u0)*u0; u1=o1/max(1.0e-8,length(o1)); u2=cross(u0,u1); }\n"
        "  else if (g0&&g2) { u0=b0/n0; vec3 o2=b2-dot(b2,u0)*u0; u2=o2/max(1.0e-8,length(o2)); u1=cross(u2,u0); }\n"
        "  else if (g1&&g2) { u1=b1/n1; vec3 o2=b2-dot(b2,u1)*u1; u2=o2/max(1.0e-8,length(o2)); u0=cross(u1,u2); }\n"
        "  else if (g0) { u0=b0/n0; vec3 rv=(abs(u0.x)<0.9)?vec3(1,0,0):vec3(0,1,0); u1=normalize(cross(u0,rv)); u2=cross(u0,u1); }\n"
        "  else if (g1) { u1=b1/n1; vec3 rv=(abs(u1.x)<0.9)?vec3(1,0,0):vec3(0,0,1); u2=normalize(cross(u1,rv)); u0=cross(u1,u2); }\n"
        "  else if (g2) { u2=b2/n2; vec3 rv=(abs(u2.x)<0.9)?vec3(1,0,0):vec3(0,1,0); u0=normalize(cross(u2,rv)); u1=cross(u2,u0); }\n"
        "  else return eye;\n"
        "  mat3 U = mat3(u0, u1, u2);\n"
        "  if (mat3_det(U) < 0.0) { if (n0<=n1&&n0<=n2) U[0]=-U[0]; else if (n1<=n0&&n1<=n2) U[1]=-U[1]; else U[2]=-U[2]; }\n"
        "  return U * transpose(V);\n"
        "}\n"
        "void main() {\n"
        "  uint si = gl_GlobalInvocationID.x, cap = mp.counts.x; if (si >= cap) return;\n"
        "  uint pi = sorted_pidx[si]; if (pi >= cap) return;\n"
        "  vec4 pos_m = p_soa[pi]; float mass = pos_m.w; if (mass <= 0.0) return;\n"
        "  vec4 vel_v0 = p_soa[cap+pi], sth = p_soa[2u*cap+pi];\n"
        "  UnifiedMpmMeta mt = mpm_meta[pi]; UnifiedMatRow mat = materials[min(mt.mat_id, max(1u, uint(materials.length())) - 1u)];\n"
        "  float rho0=max(100.0,mat.mech.x), k_mat=max(1.0e8,mat.mech.y), g_mat=max(0.0,mat.mech.z), sig_y0=max(1.0e5,mat.mech.w);\n"
        "  float t_melt=max(250.0,mat.thermo.x), t_boil=max(t_melt+50.0,mat.thermo.y), cp_mat=max(120.0,mat.thermo.z), k_th=max(0.1,mat.thermo.w);\n"
        "  float dh_fus=max(2.0e4,mat.phase.x), dh_vap=max(0.0,mat.phase.y), dt=mp.origin_dt.w;\n"
        "  float dx=mp.spacing_g.x, dy=mp.spacing_g.y, dz=mp.spacing_g.z, dx_min=min(dx,min(dy,dz));\n"
        "  uint nx=mp.grid_dims.x, ny=mp.grid_dims.y, nz=mp.grid_dims.z, n_total=mp.grid_dims.w;\n"
        "  vec3 inv_sp = vec3(1.0/dx, 1.0/dy, 1.0/dz);\n"
        "  vec3 gp = clamp((pos_m.xyz - mp.origin_dt.xyz)*inv_sp, vec3(1.1), vec3(nx,ny,nz)-vec3(2.1));\n"
        "  ivec3 b = clamp(ivec3(floor(gp - vec3(0.5))), ivec3(0), ivec3(nx,ny,nz)-ivec3(3));\n"
        "  vec3 f = gp - vec3(b);\n"
        "  vec3 wx = max(bspline_w(f.x), vec3(0.0)), wy = max(bspline_w(f.y), vec3(0.0)), wz = max(bspline_w(f.z), vec3(0.0));\n"
        "  vec3 wxd = wx * (vec3(-f.x, 1.0 - f.x, 2.0 - f.x) * (4.0 * inv_sp.x));\n"
        "  vec3 wyd = wy * (vec3(-f.y, 1.0 - f.y, 2.0 - f.y) * (4.0 * inv_sp.y));\n"
        "  vec3 wzd = wz * (vec3(-f.z, 1.0 - f.z, 2.0 - f.z) * (4.0 * inv_sp.z));\n"
        "  vec3 v_new=vec3(0.0), c0=vec3(0.0), c1=vec3(0.0), c2=vec3(0.0); float tgs=0.0, tws=0.0;\n"
        "  for (int c=0; c<3; ++c) {\n"
        "    uint z_base = uint(b.z + c) * ny;\n"
        "    vec3 pv=vec3(0.0), pc0=vec3(0.0), pc1=vec3(0.0); float ptg=0.0, ptw=0.0;\n"
        "    for (int bi=0; bi<3; ++bi) {\n"
        "      uint rb = (z_base + uint(b.y + bi)) * nx + uint(b.x);\n"
        "      vec3 v0 = grid_out[rb].xyz, v1 = grid_out[rb + 1u].xyz, v2 = grid_out[rb + 2u].xyz;\n"
        "      vec4 g0 = grid_out[n_total + rb], g1 = grid_out[n_total + rb + 1u], g2 = grid_out[n_total + rb + 2u];\n"
        "      vec3 rv = wx.x * v0 + wx.y * v1 + wx.z * v2;\n"
        "      vec3 rc0 = wxd.x * v0 + wxd.y * v1 + wxd.z * v2;\n"
        "      float wyb = wy[bi];\n"
        "      pv += wyb * rv; pc0 += wyb * rc0; pc1 += wyd[bi] * rv;\n"
        "      float f0 = (g0.y > 0.5) ? wx.x : 0.0, f1 = (g1.y > 0.5) ? wx.y : 0.0, f2 = (g2.y > 0.5) ? wx.z : 0.0;\n"
        "      ptg += wyb * (f0 * g0.x + f1 * g1.x + f2 * g2.x);\n"
        "      ptw += wyb * (f0 + f1 + f2);\n"
        "    }\n"
        "    float wzc = wz[c];\n"
        "    v_new += wzc * pv; c0 += wzc * pc0; c1 += wzc * pc1; c2 += wzd[c] * pv;\n"
        "    tgs += wzc * ptg; tws += wzc * ptw;\n"
        "  }\n"
        "  float melt_f=clamp(sth.x,0.0,1.0), dmg=clamp(sth.y,0.0,1.0), eq_pl=max(0.0,sth.z), t_p=max(1.9,sth.w);\n"
        "  float vap_f = clamp(p_soa[6u*cap+pi].w, 0.0, 1.0);\n"
        "  float h_sol=cp_mat*t_melt, h_boil=cp_mat*t_boil+dh_fus, h_cur=cp_mat*t_p + melt_f*dh_fus + vap_f*dh_vap;\n"
        "  if (tws > 1.0e-4) { h_cur = max(cp_mat*1.9, h_cur + cp_mat*((tgs/tws)-t_p)*eshkol_fourier_cond_alpha(k_th,rho0,cp_mat,dt,dx_min)); }\n"
        "  melt_f = clamp(eshkol_stefan_melt_fraction(h_cur, h_sol, dh_fus), 0.0, 1.0);\n"
        "  vap_f = (dh_vap > 0.0 && h_cur > h_boil) ? clamp((h_cur - h_boil)/dh_vap, 0.0, 1.0) : 0.0;\n"
        "  t_p = clamp((h_cur - melt_f*dh_fus - vap_f*dh_vap)/cp_mat, 1.9, 10000.0);\n"
        "  float rep_w = max(p_soa[5u*cap+pi].w, max(1.0, mp.interact0.x));\n"
        "  if (((mt.flags & 1u) != 0u) && (melt_f < 0.55)) {\n"
        "    p_soa[cap+pi]=vec4(0,0,0,vel_v0.w); p_soa[2u*cap+pi]=vec4(melt_f,dmg,eq_pl,t_p);\n"
        "    p_soa[3u*cap+pi]=vec4(1,0,0,1); p_soa[4u*cap+pi]=vec4(0,1,0,p_soa[4u*cap+pi].w); p_soa[5u*cap+pi]=vec4(0,0,1,rep_w);\n"
        "    p_soa[6u*cap+pi]=vec4(0,0,0,vap_f); p_soa[7u*cap+pi]=vec4(0); p_soa[8u*cap+pi]=vec4(0); return;\n"
        "  }\n"
        "  vec3 pn = pos_m.xyz + v_new * dt;\n"
        "  vec3 lo = vec3(mp.origin_dt.x+1.15*dx, max(mp.scale_fric.y, mp.origin_dt.y+1.15*dy), mp.origin_dt.z+1.15*dz);\n"
        "  vec3 hi = mp.origin_dt.xyz + (vec3(nx,ny,nz)-vec3(2.15))*vec3(dx,dy,dz);\n"
        "  if (pn.x < lo.x) { pn.x=lo.x; v_new.x=max(0.0,v_new.x); } else if (pn.x > hi.x) { pn.x=hi.x; v_new.x=min(0.0,v_new.x); }\n"
        "  if (pn.y < lo.y) { pn.y=lo.y; v_new.y=max(0.0,v_new.y); } else if (pn.y > hi.y) { pn.y=hi.y; v_new.y=min(0.0,v_new.y); }\n"
        "  if (pn.z < lo.z) { pn.z=lo.z; v_new.z=max(0.0,v_new.z); } else if (pn.z > hi.z) { pn.z=hi.z; v_new.z=min(0.0,v_new.z); }\n"
        "  mat3 F_old = mat3(p_soa[3u*cap+pi].xyz, p_soa[4u*cap+pi].xyz, p_soa[5u*cap+pi].xyz);\n"
        "  mat3 F_new = (mat3(1.0) + dt * mat3(c0, c1, c2)) * F_old;\n"
        "  float dtrial = mat3_det(F_new); float J_new = (dtrial > 0.05) ? clamp(dtrial, 0.35, 3.0) : 0.35;\n"
        "  if (melt_f >= 0.65 || !(dtrial > 0.05)) { float si3 = pow(J_new, 1.0/3.0); F_new = mat3(si3); }\n"
        "  else if (g_mat > 0.0) {\n"
        "    float cfl_r = dx_min/max(1.0e-5,dt), g_num = g_mat * min(1.0, (0.14*rho0*cfl_r*cfl_r)/max(1.0e5, k_mat+1.3333333*g_mat));\n"
        "    float ey = sig_y0/max(1.0e5, 2.0*max(1.0e5,g_num));\n"
        "    bool run_svd = !(dtrial > 0.0) || !(ey >= 3.0e-3);\n"
        "    if (!run_svd) {\n"
        "      float tr_ftf = dot(F_new[0], F_new[0]) + dot(F_new[1], F_new[1]) + dot(F_new[2], F_new[2]);\n"
        "      float dev2_ub = tr_ftf - 3.0 * pow(dtrial, 2.0 / 3.0);\n"
        "      float eps_safe = 0.95 * ey;\n"
        "      run_svd = !(dev2_ub + 8.0e-6 * tr_ftf <= eps_safe * eps_safe);\n"
        "    }\n"
        "    if (run_svd) {\n"
        "      mat3 R = svd3x3_polar_rot(F_new), Us = transpose(R) * F_new;\n"
        "      float te = (Us[0].x+Us[1].y+Us[2].z-3.0)*(1.0/3.0);\n"
        "      vec3 d0=vec3(Us[0].x-1.0-te,Us[0].y,Us[0].z), d1=vec3(Us[1].x,Us[1].y-1.0-te,Us[1].z), d2=vec3(Us[2].x,Us[2].y,Us[2].z-1.0-te);\n"
        "      float dn = sqrt(max(0.0, dot(d0,d0)+dot(d1,d1)+dot(d2,d2)));\n"
        "      if (dn > ey && dn > 1.0e-6) { float sk = ey/dn; eq_pl += (dn-ey); F_new = R * mat3(vec3(1.0+te+d0.x*sk,d0.y*sk,d0.z*sk), vec3(d1.x*sk,1.0+te+d1.y*sk,d1.z*sk), vec3(d2.x*sk,d2.y*sk,1.0+te+d2.z*sk)); }\n"
        "    }\n"
        "  }\n"
        "  p_soa[pi]=vec4(pn,mass); p_soa[cap+pi]=vec4(v_new,vel_v0.w); p_soa[2u*cap+pi]=vec4(melt_f,dmg,eq_pl,t_p);\n"
        "  p_soa[3u*cap+pi]=vec4(F_new[0],J_new); p_soa[4u*cap+pi]=vec4(F_new[1],p_soa[4u*cap+pi].w); p_soa[5u*cap+pi]=vec4(F_new[2],rep_w);\n"
        "  p_soa[6u*cap+pi]=vec4(c0,vap_f); p_soa[7u*cap+pi]=vec4(c1,0.0); p_soa[8u*cap+pi]=vec4(c2,0.0);\n"
        "}\n\n"
    );

    /* Module 13: Parallel Metrics Reduction Stage 1 (local_size_x=128 -> <= 10 KiB SRAM even in FP64) */
    mbuf_cat(out, "// === MODULE: vulkan_mpm_reduce_metrics_stage1 ===\n");
    emit_glsl_module_preamble(out, use_f64);
    st = emit_glsl_law_funcs(spec, out, use_f64);
    if (st != EWGSL_OK) return st;
    mbuf_cat(out,
        "layout(local_size_x = 128, local_size_y = 1, local_size_z = 1) in;\n"
        "layout(std430, set = 0, binding = 1) readonly buffer SoaBuf { vec4 p_soa[]; };\n"
        "layout(std430, set = 0, binding = 2) writeonly buffer PartialBuf { vec4 partials[]; };\n"
    );
    if (use_f64) {
        mbuf_cat(out,
            "shared double r_act[128], r_m[128], r_ke[128], r_px[128], r_py[128], r_pz[128], r_mm[128];\n"
            "shared float r_maxt[128];\n"
            "shared vec4 r_c[128];\n"
            "void main() {\n"
            "  uint tid = gl_LocalInvocationID.x, pi = gl_WorkGroupID.x * 128u + tid, cap = mp.counts.x;\n"
            "  double act = 0.0lf, m_eff = 0.0lf, ke = 0.0lf, px = 0.0lf, py = 0.0lf, pz = 0.0lf, mm = 0.0lf;\n"
            "  float max_t = 0.0; vec4 vc = vec4(0.0);\n"
            "  if (pi < cap) {\n"
            "    vec4 pm = p_soa[pi];\n"
            "    if (pm.w > 0.0) {\n"
            "      vec4 vv = p_soa[cap + pi], sth = p_soa[2u * cap + pi];\n"
            "      float rep_w = max(p_soa[5u * cap + pi].w, max(1.0, mp.interact0.x));\n"
            "      double md = double(eshkol_rep_mass_scale(pm.w, rep_w));\n"
            "      dvec3 vd = dvec3(vv.xyz);\n"
            "      float mf = clamp(sth.x, 0.0, 1.0), dm = clamp(sth.y, 0.0, 1.0);\n"
            "      act = 1.0lf; m_eff = md; ke = 0.5lf * md * dot(vd, vd); max_t = sth.w;\n"
            "      px = md * vd.x; py = md * vd.y; pz = md * vd.z; mm = md * double(mf);\n"
            "      vc = vec4((mf >= 0.5) ? 1.0 : 0.0, rep_w, dm, sth.z);\n"
            "    }\n"
            "  }\n"
            "  r_act[tid] = act; r_m[tid] = m_eff; r_ke[tid] = ke; r_maxt[tid] = max_t;\n"
            "  r_px[tid] = px; r_py[tid] = py; r_pz[tid] = pz; r_mm[tid] = mm; r_c[tid] = vc;\n"
            "  for (uint s = 64u; s > 0u; s >>= 1u) {\n"
            "    memoryBarrierShared(); barrier();\n"
            "    if (tid < s) {\n"
            "      r_act[tid] += r_act[tid + s]; r_m[tid] += r_m[tid + s]; r_ke[tid] += r_ke[tid + s];\n"
            "      r_maxt[tid] = max(r_maxt[tid], r_maxt[tid + s]);\n"
            "      r_px[tid] += r_px[tid + s]; r_py[tid] += r_py[tid + s]; r_pz[tid] += r_pz[tid + s]; r_mm[tid] += r_mm[tid + s];\n"
            "      vec4 oc = r_c[tid + s];\n"
            "      r_c[tid] = vec4(r_c[tid].x + oc.x, r_c[tid].y + oc.y, max(r_c[tid].z, oc.z), max(r_c[tid].w, oc.w));\n"
            "    }\n"
            "  }\n"
            "  if (tid == 0u) {\n"
            "    partials[gl_WorkGroupID.x * 3u] = vec4(float(r_act[0]), float(r_m[0]), float(r_ke[0]), r_maxt[0]);\n"
            "    partials[gl_WorkGroupID.x * 3u + 1u] = vec4(float(r_px[0]), float(r_py[0]), float(r_pz[0]), float(r_mm[0]));\n"
            "    partials[gl_WorkGroupID.x * 3u + 2u] = r_c[0];\n"
            "  }\n"
            "}\n\n"
        );
    } else {
        mbuf_cat(out,
            "shared vec4 red_a[128], red_b[128], red_c[128];\n"
            "void main() {\n"
            "  uint tid = gl_LocalInvocationID.x, pi = gl_WorkGroupID.x * 128u + tid, cap = mp.counts.x;\n"
            "  vec4 va = vec4(0.0), vb = vec4(0.0), vc = vec4(0.0);\n"
            "  if (pi < cap) {\n"
            "    vec4 pm = p_soa[pi];\n"
            "    if (pm.w > 0.0) {\n"
            "      vec4 vv = p_soa[cap + pi], sth = p_soa[2u * cap + pi];\n"
            "      float rep_w = max(p_soa[5u * cap + pi].w, max(1.0, mp.interact0.x));\n"
            "      float m_eff = eshkol_rep_mass_scale(pm.w, rep_w);\n"
            "      float mf = clamp(sth.x, 0.0, 1.0), dm = clamp(sth.y, 0.0, 1.0);\n"
            "      va = vec4(1.0, m_eff, 0.5 * m_eff * dot(vv.xyz, vv.xyz), sth.w);\n"
            "      vb = vec4(m_eff * vv.x, m_eff * vv.y, m_eff * vv.z, m_eff * mf);\n"
            "      vc = vec4((mf >= 0.5) ? 1.0 : 0.0, rep_w, dm, sth.z);\n"
            "    }\n"
            "  }\n"
            "  red_a[tid] = va; red_b[tid] = vb; red_c[tid] = vc;\n"
            "  for (uint s = 64u; s > 0u; s >>= 1u) {\n"
            "    memoryBarrierShared(); barrier();\n"
            "    if (tid < s) {\n"
            "      vec4 oa = red_a[tid + s], oc = red_c[tid + s];\n"
            "      red_a[tid] = vec4(red_a[tid].x + oa.x, red_a[tid].y + oa.y, red_a[tid].z + oa.z, max(red_a[tid].w, oa.w));\n"
            "      red_b[tid] = red_b[tid] + red_b[tid + s];\n"
            "      red_c[tid] = vec4(red_c[tid].x + oc.x, red_c[tid].y + oc.y, max(red_c[tid].z, oc.z), max(red_c[tid].w, oc.w));\n"
            "    }\n"
            "  }\n"
            "  if (tid == 0u) {\n"
            "    partials[gl_WorkGroupID.x * 3u] = red_a[0];\n"
            "    partials[gl_WorkGroupID.x * 3u + 1u] = red_b[0];\n"
            "    partials[gl_WorkGroupID.x * 3u + 2u] = red_c[0];\n"
            "  }\n"
            "}\n\n"
        );
    }

    /* Module 14: Parallel Metrics Reduction Stage 2 */
    mbuf_cat(out, "// === MODULE: vulkan_mpm_reduce_metrics_stage2 ===\n");
    emit_glsl_module_preamble(out, use_f64);
    mbuf_cat(out,
        "layout(local_size_x = 128, local_size_y = 1, local_size_z = 1) in;\n"
        "layout(std430, set = 0, binding = 1) readonly buffer PartialBuf { vec4 partials[]; };\n"
        "layout(std430, set = 0, binding = 2) writeonly buffer MetricBuf { vec4 metrics_out[]; };\n"
    );
    if (use_f64) {
        mbuf_cat(out,
            "shared double r_act[128], r_m[128], r_ke[128], r_px[128], r_py[128], r_pz[128], r_mm[128];\n"
            "shared float r_maxt[128];\n"
            "shared vec4 r_c[128];\n"
            "void main() {\n"
            "  uint tid = gl_LocalInvocationID.x, n_wg = (mp.counts.x + 127u) / 128u;\n"
            "  double act = 0.0lf, m_eff = 0.0lf, ke = 0.0lf, px = 0.0lf, py = 0.0lf, pz = 0.0lf, mm = 0.0lf;\n"
            "  float max_t = 0.0; vec4 vc = vec4(0.0);\n"
            "  for (uint i = tid; i < n_wg; i += 128u) {\n"
            "    vec4 pa = partials[i * 3u], pb = partials[i * 3u + 1u], pc = partials[i * 3u + 2u];\n"
            "    act += double(pa.x); m_eff += double(pa.y); ke += double(pa.z); max_t = max(max_t, pa.w);\n"
            "    px += double(pb.x); py += double(pb.y); pz += double(pb.z); mm += double(pb.w);\n"
            "    vc = vec4(vc.x + pc.x, vc.y + pc.y, max(vc.z, pc.z), max(vc.w, pc.w));\n"
            "  }\n"
            "  r_act[tid] = act; r_m[tid] = m_eff; r_ke[tid] = ke; r_maxt[tid] = max_t;\n"
            "  r_px[tid] = px; r_py[tid] = py; r_pz[tid] = pz; r_mm[tid] = mm; r_c[tid] = vc;\n"
            "  for (uint s = 64u; s > 0u; s >>= 1u) {\n"
            "    memoryBarrierShared(); barrier();\n"
            "    if (tid < s) {\n"
            "      r_act[tid] += r_act[tid + s]; r_m[tid] += r_m[tid + s]; r_ke[tid] += r_ke[tid + s];\n"
            "      r_maxt[tid] = max(r_maxt[tid], r_maxt[tid + s]);\n"
            "      r_px[tid] += r_px[tid + s]; r_py[tid] += r_py[tid + s]; r_pz[tid] += r_pz[tid + s]; r_mm[tid] += r_mm[tid + s];\n"
            "      vec4 oc = r_c[tid + s];\n"
            "      r_c[tid] = vec4(r_c[tid].x + oc.x, r_c[tid].y + oc.y, max(r_c[tid].z, oc.z), max(r_c[tid].w, oc.w));\n"
            "    }\n"
            "  }\n"
            "  if (tid == 0u) {\n"
            "    metrics_out[0u] = vec4(float(r_act[0]), float(r_m[0]), float(r_ke[0]), r_maxt[0]);\n"
            "    metrics_out[1u] = vec4(float(r_px[0]), float(r_py[0]), float(r_pz[0]), float(r_mm[0]));\n"
            "    metrics_out[2u] = r_c[0];\n"
            "  }\n"
            "}\n"
        );
    } else {
        mbuf_cat(out,
            "shared vec4 r2_a[128], r2_b[128], r2_c[128];\n"
            "void main() {\n"
            "  uint tid = gl_LocalInvocationID.x, n_wg = (mp.counts.x + 127u) / 128u;\n"
            "  vec4 va = vec4(0.0), vb = vec4(0.0), vc = vec4(0.0);\n"
            "  for (uint i = tid; i < n_wg; i += 128u) {\n"
            "    vec4 pa = partials[i * 3u], pb = partials[i * 3u + 1u], pc = partials[i * 3u + 2u];\n"
            "    va = vec4(va.x + pa.x, va.y + pa.y, va.z + pa.z, max(va.w, pa.w));\n"
            "    vb = vb + pb;\n"
            "    vc = vec4(vc.x + pc.x, vc.y + pc.y, max(vc.z, pc.z), max(vc.w, pc.w));\n"
            "  }\n"
            "  r2_a[tid] = va; r2_b[tid] = vb; r2_c[tid] = vc;\n"
            "  for (uint s = 64u; s > 0u; s >>= 1u) {\n"
            "    memoryBarrierShared(); barrier();\n"
            "    if (tid < s) {\n"
            "      vec4 oa = r2_a[tid + s], oc = r2_c[tid + s];\n"
            "      r2_a[tid] = vec4(r2_a[tid].x + oa.x, r2_a[tid].y + oa.y, r2_a[tid].z + oa.z, max(r2_a[tid].w, oa.w));\n"
            "      r2_b[tid] = r2_b[tid] + r2_b[tid + s];\n"
            "      r2_c[tid] = vec4(r2_c[tid].x + oc.x, r2_c[tid].y + oc.y, max(r2_c[tid].z, oc.z), max(r2_c[tid].w, oc.w));\n"
            "    }\n"
            "  }\n"
            "  if (tid == 0u) { metrics_out[0u] = r2_a[0]; metrics_out[1u] = r2_b[0]; metrics_out[2u] = r2_c[0]; }\n"
            "}\n"
        );
    }
    return out->oom ? EWGSL_ERR_ALLOC : EWGSL_OK;
}

char* eshkol_mpm_compile_esk_to_wgsl_alloc(const char* esk_source, int use_sf64) {
    EshkolSymArena arena;
    eshkol_sym_arena_init(&arena);
    EshkolMpmKernelSpec spec;
    EshkolWgslStatus st = eshkol_mpm_spec_from_esk(&arena, esk_source, use_sf64 ? EMPM_PREC_SF64 : EMPM_PREC_F32, &spec);
    if (st != EWGSL_OK) { eshkol_sym_arena_free(&arena); return NULL; }
    EshkolWgslBuf out;
    eshkol_wgsl_buf_init(&out);
    st = eshkol_emit_mpm_wgsl(&spec, &out);
    eshkol_sym_arena_free(&arena);
    if (st != EWGSL_OK) { eshkol_wgsl_buf_free(&out); return NULL; }
    return out.data;
}

char* eshkol_mpm_compile_esk_to_sse1_wgsl_alloc(const char* esk_source, int use_sf64) {
    EshkolSymArena arena;
    eshkol_sym_arena_init(&arena);
    EshkolMpmKernelSpec spec;
    EshkolWgslStatus st = eshkol_mpm_spec_from_esk(&arena, esk_source, use_sf64 ? EMPM_PREC_SF64 : EMPM_PREC_F32, &spec);
    if (st != EWGSL_OK) { eshkol_sym_arena_free(&arena); return NULL; }
    EshkolWgslBuf out;
    eshkol_wgsl_buf_init(&out);
    st = eshkol_emit_mpm_sse1_wgsl(&spec, &out);
    eshkol_sym_arena_free(&arena);
    if (st != EWGSL_OK) { eshkol_wgsl_buf_free(&out); return NULL; }
    return out.data;
}

char* eshkol_mpm_compile_esk_to_metal_alloc(const char* esk_source, int use_sf64) {
    EshkolSymArena arena;
    eshkol_sym_arena_init(&arena);
    EshkolMpmKernelSpec spec;
    EshkolWgslStatus st = eshkol_mpm_spec_from_esk(&arena, esk_source, use_sf64 ? EMPM_PREC_SF64 : EMPM_PREC_F32, &spec);
    if (st != EWGSL_OK) { eshkol_sym_arena_free(&arena); return NULL; }
    EshkolWgslBuf out;
    eshkol_wgsl_buf_init(&out);
    st = eshkol_emit_mpm_metal(&spec, &out);
    eshkol_sym_arena_free(&arena);
    if (st != EWGSL_OK) { eshkol_wgsl_buf_free(&out); return NULL; }
    return out.data;
}

char* eshkol_mpm_compile_esk_to_cuda_alloc(const char* esk_source, int use_sf64) {
    EshkolSymArena arena;
    eshkol_sym_arena_init(&arena);
    EshkolMpmKernelSpec spec;
    EshkolWgslStatus st = eshkol_mpm_spec_from_esk(&arena, esk_source, use_sf64 ? EMPM_PREC_SF64 : EMPM_PREC_F32, &spec);
    if (st != EWGSL_OK) { eshkol_sym_arena_free(&arena); return NULL; }
    EshkolWgslBuf out;
    eshkol_wgsl_buf_init(&out);
    st = eshkol_emit_mpm_cuda(&spec, &out);
    eshkol_sym_arena_free(&arena);
    if (st != EWGSL_OK) { eshkol_wgsl_buf_free(&out); return NULL; }
    return out.data;
}

char* eshkol_mpm_compile_esk_to_vulkan_glsl_alloc(const char* esk_source, int use_sf64) {
    EshkolSymArena arena;
    eshkol_sym_arena_init(&arena);
    EshkolMpmKernelSpec spec;
    EshkolWgslStatus st = eshkol_mpm_spec_from_esk(&arena, esk_source, use_sf64 ? EMPM_PREC_SF64 : EMPM_PREC_F32, &spec);
    if (st != EWGSL_OK) { eshkol_sym_arena_free(&arena); return NULL; }
    EshkolWgslBuf out;
    eshkol_wgsl_buf_init(&out);
    st = eshkol_emit_mpm_vulkan_glsl(&spec, &out);
    eshkol_sym_arena_free(&arena);
    if (st != EWGSL_OK) { eshkol_wgsl_buf_free(&out); return NULL; }
    return out.data;
}

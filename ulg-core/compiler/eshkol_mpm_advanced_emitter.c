/**
 * @file eshkol_mpm_advanced_emitter.c
 * @brief ULG 2.0 Step 4 Advanced Continuum WGSL Emitters built on Eshkol's
 *        zero-LLVM C99 `vm_wgsl_emitter.c`.
 *
 * Emits 3 production WebGPU WGSL compute shader suites directly from parsed
 * Eshkol `.esk` constitutive, Stefan enthalpy-phase, unclamped implicit thermal,
 * and conservative adaptive representative sampling laws:
 *   1. `eshkol_emit_mpm_full_sf64_wgsl` (Full-state double-single MPM)
 *   2. `eshkol_emit_implicit_thermal_pcg_wgsl` (Unclamped 3D Jacobi-PCG)
 *   3. `eshkol_emit_adaptive_rep_lod_wgsl` (Conservative GPU Split/Merge LOD)
 */

#include "eshkol_mpm_advanced_emitter.h"

#include <ctype.h>
#include <math.h>
#include <stdarg.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

/* ============================================================================
 * Overflow-Safe Growable Text Buffer Helpers
 * ========================================================================== */

static int abuf_reserve(EshkolWgslBuf* buf, size_t extra) {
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

static void abuf_cat(EshkolWgslBuf* buf, const char* s) {
    if (!s) return;
    size_t n = strlen(s);
    if (!abuf_reserve(buf, n)) return;
    memcpy(buf->data + buf->len, s, n);
    buf->len += n;
    buf->data[buf->len] = '\0';
}

static void abuf_fmt(EshkolWgslBuf* buf, const char* fmt, ...) {
    va_list ap;
    va_start(ap, fmt);
    va_list ap_copy;
    va_copy(ap_copy, ap);
    int needed = vsnprintf(NULL, 0, fmt, ap);
    va_end(ap);
    if (needed < 0) {
        va_end(ap_copy);
        return;
    }
    if (!abuf_reserve(buf, (size_t)needed)) {
        va_end(ap_copy);
        return;
    }
    vsnprintf(buf->data + buf->len, (size_t)needed + 1u, fmt, ap_copy);
    buf->len += (size_t)needed;
    va_end(ap_copy);
}

/* ============================================================================
 * Fail-Closed Pure-Eshkol S-Expression Parser -> EshkolSymArena
 * ========================================================================== */

#define ADV_ESK_MAX_DEPTH 64
#define ADV_ESK_MAX_PARAMS 16
#define ADV_ESK_MAX_BINDINGS 64

typedef struct {
    const char* src;
    size_t pos;
    size_t len;
    int err;
} AdvLexer;

typedef struct {
    char name[64];
    EshkolSymNode* node;
} AdvBinding;

typedef struct {
    EshkolSymArena* arena;
    char sig_params[ADV_ESK_MAX_PARAMS][64];
    size_t sig_param_count;
    const char* const* var_names;
    size_t var_count;
    AdvBinding env[ADV_ESK_MAX_BINDINGS];
    size_t env_count;
    int depth;
    EshkolWgslStatus err;
} AdvParseCtx;

static const char ADV_STR_SLAB_TAG[] = "__adv_str_slab__";

typedef struct {
    EshkolSymSlab slab;
    size_t used;
    char buf[2048];
} AdvStrSlab;

static const char* adv_intern_ident(EshkolSymArena* arena, const char* tok) {
    if (!arena || !tok) return NULL;
    size_t len = strlen(tok);
    if (len + 1u > sizeof(((AdvStrSlab*)0)->buf)) return NULL;

    AdvStrSlab* avail = NULL;
    for (EshkolSymSlab* s = arena->head; s; s = s->next) {
        if (s->len == ESHKOL_SYM_SLAB_CAP && s->nodes[0].name == ADV_STR_SLAB_TAG) {
            AdvStrSlab* ss = (AdvStrSlab*)s;
            size_t pos = 0;
            while (pos < ss->used) {
                const char* entry = ss->buf + pos;
                if (strcmp(entry, tok) == 0) return entry;
                pos += strlen(entry) + 1u;
            }
            if (!avail && ss->used + len + 1u <= sizeof(ss->buf)) {
                avail = ss;
            }
        }
    }
    if (!avail) {
        avail = (AdvStrSlab*)malloc(sizeof(AdvStrSlab));
        if (!avail) return NULL;
        avail->slab.len = ESHKOL_SYM_SLAB_CAP;
        avail->slab.nodes[0].op = ESYM_CONST;
        avail->slab.nodes[0].name = ADV_STR_SLAB_TAG;
        avail->used = 0u;
        if (arena->head) {
            avail->slab.next = arena->head->next;
            arena->head->next = &avail->slab;
        } else {
            avail->slab.next = NULL;
            arena->head = &avail->slab;
        }
    }
    char* dst = avail->buf + avail->used;
    memcpy(dst, tok, len + 1u);
    avail->used += len + 1u;
    return dst;
}

static void adv_skip_ws(AdvLexer* lx) {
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

static int adv_peek(AdvLexer* lx) {
    adv_skip_ws(lx);
    if (lx->pos >= lx->len) return 0;
    return (unsigned char)lx->src[lx->pos];
}

static int adv_next_tok(AdvLexer* lx, char* out, size_t out_cap) {
    if (!out || out_cap < 2u) {
        lx->err = 1;
        return 0;
    }
    adv_skip_ws(lx);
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
            lx->err = 1;
            return 0;
        }
        out[n++] = ch;
        lx->pos++;
    }
    out[n] = '\0';
    return n > 0u ? 1 : 0;
}

static void adv_skip_form(AdvLexer* lx) {
    char tok[128];
    int kind = adv_next_tok(lx, tok, sizeof(tok));
    if (kind != 1 || strcmp(tok, "(") != 0) return;
    int depth = 1;
    while (depth > 0 && (kind = adv_next_tok(lx, tok, sizeof(tok))) != 0) {
        if (kind == 1 && strcmp(tok, "(") == 0) depth++;
        else if (kind == 1 && strcmp(tok, ")") == 0) depth--;
    }
}

static int adv_parse_number(const char* s, double* out) {
    if (!s || !s[0]) return 0;
    char* end = NULL;
    double v = strtod(s, &end);
    if (end == s || *end != '\0') return 0;
    *out = v;
    return 1;
}

static EshkolSymNode* adv_deep_clone(EshkolSymArena* arena, const EshkolSymNode* n, int depth) {
    if (!n || depth > ADV_ESK_MAX_DEPTH) return NULL;
    switch (n->op) {
    case ESYM_CONST: return eshkol_sym_const(arena, n->const_val);
    case ESYM_VAR:   return eshkol_sym_var(arena, n->name);
    case ESYM_PARAM: return eshkol_sym_param(arena, n->name);
    default: break;
    }
    if (n->right) {
        EshkolSymNode* l = adv_deep_clone(arena, n->left, depth + 1);
        EshkolSymNode* r = adv_deep_clone(arena, n->right, depth + 1);
        if (!l || !r) return NULL;
        return eshkol_sym_binop(arena, n->op, l, r);
    }
    EshkolSymNode* l = adv_deep_clone(arena, n->left, depth + 1);
    if (!l) return NULL;
    return eshkol_sym_unop(arena, n->op, l);
}

static EshkolSymNode* adv_parse_expr(AdvParseCtx* ctx, AdvLexer* lx);

static EshkolSymNode* adv_parse_list_expr(AdvParseCtx* ctx, AdvLexer* lx) {
    if (++ctx->depth > ADV_ESK_MAX_DEPTH) {
        ctx->err = EWGSL_ERR_INVALID_ARG;
        return NULL;
    }
    char op[128];
    if (adv_next_tok(lx, op, sizeof(op)) != 1) {
        ctx->err = EWGSL_ERR_INVALID_ARG;
        ctx->depth--;
        return NULL;
    }

    if (strcmp(op, "lambda") == 0 || strcmp(op, "make-vector") == 0 ||
        strcmp(op, "cons") == 0 || strcmp(op, "list") == 0 ||
        strcmp(op, "set!") == 0 || strcmp(op, "define") == 0) {
        ctx->err = EWGSL_ERR_FORBIDDEN_GPU_OP;
        ctx->depth--;
        return NULL;
    }

    if (strcmp(op, "let*") == 0 || strcmp(op, "let") == 0) {
        int is_star = (strcmp(op, "let*") == 0);
        char tok[128];
        if (adv_next_tok(lx, tok, sizeof(tok)) != 1 || strcmp(tok, "(") != 0) {
            ctx->err = EWGSL_ERR_INVALID_ARG;
            ctx->depth--;
            return NULL;
        }
        size_t saved_env = ctx->env_count;
        AdvBinding pending[ADV_ESK_MAX_BINDINGS];
        size_t pending_count = 0;
        while (adv_peek(lx) != ')' && adv_peek(lx) != 0) {
            if (adv_next_tok(lx, tok, sizeof(tok)) != 1 || strcmp(tok, "(") != 0) {
                ctx->err = EWGSL_ERR_INVALID_ARG;
                ctx->env_count = saved_env;
                ctx->depth--;
                return NULL;
            }
            char bname[64];
            if (adv_next_tok(lx, bname, sizeof(bname)) != 1) {
                ctx->err = EWGSL_ERR_INVALID_ARG;
                ctx->env_count = saved_env;
                ctx->depth--;
                return NULL;
            }
            EshkolSymNode* val = adv_parse_expr(ctx, lx);
            if (ctx->err != EWGSL_OK || !val) {
                ctx->env_count = saved_env;
                ctx->depth--;
                return NULL;
            }
            if (adv_next_tok(lx, tok, sizeof(tok)) != 1 || strcmp(tok, ")") != 0) {
                ctx->err = EWGSL_ERR_INVALID_ARG;
                ctx->env_count = saved_env;
                ctx->depth--;
                return NULL;
            }
            if (is_star) {
                if (ctx->env_count >= ADV_ESK_MAX_BINDINGS) {
                    ctx->err = EWGSL_ERR_ALLOC;
                    ctx->env_count = saved_env;
                    ctx->depth--;
                    return NULL;
                }
                snprintf(ctx->env[ctx->env_count].name, sizeof(ctx->env[0].name), "%s", bname);
                ctx->env[ctx->env_count].node = val;
                ctx->env_count++;
            } else {
                if (pending_count >= ADV_ESK_MAX_BINDINGS) {
                    ctx->err = EWGSL_ERR_ALLOC;
                    ctx->env_count = saved_env;
                    ctx->depth--;
                    return NULL;
                }
                snprintf(pending[pending_count].name, sizeof(pending[0].name), "%s", bname);
                pending[pending_count].node = val;
                pending_count++;
            }
        }
        if (adv_next_tok(lx, tok, sizeof(tok)) != 1 || strcmp(tok, ")") != 0) {
            ctx->err = EWGSL_ERR_INVALID_ARG;
            ctx->env_count = saved_env;
            ctx->depth--;
            return NULL;
        }
        if (!is_star) {
            for (size_t i = 0; i < pending_count; ++i) {
                if (ctx->env_count >= ADV_ESK_MAX_BINDINGS) {
                    ctx->err = EWGSL_ERR_ALLOC;
                    ctx->env_count = saved_env;
                    ctx->depth--;
                    return NULL;
                }
                ctx->env[ctx->env_count++] = pending[i];
            }
        }
        EshkolSymNode* body = adv_parse_expr(ctx, lx);
        ctx->env_count = saved_env;
        if (ctx->err != EWGSL_OK || !body) {
            ctx->depth--;
            return NULL;
        }
        if (adv_next_tok(lx, tok, sizeof(tok)) != 1 || strcmp(tok, ")") != 0) {
            ctx->err = EWGSL_ERR_FORBIDDEN_GPU_OP;
            ctx->depth--;
            return NULL;
        }
        ctx->depth--;
        return body;
    }

    EshkolSymNode* args[16];
    size_t argc = 0;
    while (adv_peek(lx) != ')' && adv_peek(lx) != 0) {
        if (argc >= 16u) {
            ctx->err = EWGSL_ERR_INVALID_ARG;
            ctx->depth--;
            return NULL;
        }
        args[argc] = adv_parse_expr(ctx, lx);
        if (ctx->err != EWGSL_OK || !args[argc]) {
            ctx->depth--;
            return NULL;
        }
        argc++;
    }
    char close_tok[8];
    if (adv_next_tok(lx, close_tok, sizeof(close_tok)) != 1 || strcmp(close_tok, ")") != 0) {
        ctx->err = EWGSL_ERR_INVALID_ARG;
        ctx->depth--;
        return NULL;
    }

    EshkolSymNode* res = NULL;
    if (strcmp(op, "+") == 0 && argc >= 2u) {
        res = args[0];
        for (size_t i = 1; i < argc; ++i) res = eshkol_sym_binop(ctx->arena, ESYM_ADD, res, args[i]);
    } else if (strcmp(op, "*") == 0 && argc >= 2u) {
        res = args[0];
        for (size_t i = 1; i < argc; ++i) res = eshkol_sym_binop(ctx->arena, ESYM_MUL, res, args[i]);
    } else if (strcmp(op, "-") == 0 && argc == 1u) {
        res = eshkol_sym_unop(ctx->arena, ESYM_NEG, args[0]);
    } else if (strcmp(op, "-") == 0 && argc >= 2u) {
        res = args[0];
        for (size_t i = 1; i < argc; ++i) res = eshkol_sym_binop(ctx->arena, ESYM_SUB, res, args[i]);
    } else if (strcmp(op, "/") == 0 && argc == 2u) {
        res = eshkol_sym_binop(ctx->arena, ESYM_DIV, args[0], args[1]);
    } else if ((strcmp(op, "expt") == 0 || strcmp(op, "pow") == 0) && argc == 2u) {
        res = eshkol_sym_binop(ctx->arena, ESYM_POW, args[0], args[1]);
    } else if (strcmp(op, "min") == 0 && argc == 2u) {
        res = eshkol_sym_binop(ctx->arena, ESYM_MIN, args[0], args[1]);
    } else if (strcmp(op, "max") == 0 && argc == 2u) {
        res = eshkol_sym_binop(ctx->arena, ESYM_MAX, args[0], args[1]);
    } else if (strcmp(op, "sqrt") == 0 && argc == 1u) {
        res = eshkol_sym_unop(ctx->arena, ESYM_SQRT, args[0]);
    } else if (strcmp(op, "sin") == 0 && argc == 1u) {
        res = eshkol_sym_unop(ctx->arena, ESYM_SIN, args[0]);
    } else if (strcmp(op, "cos") == 0 && argc == 1u) {
        res = eshkol_sym_unop(ctx->arena, ESYM_COS, args[0]);
    } else if (strcmp(op, "exp") == 0 && argc == 1u) {
        res = eshkol_sym_unop(ctx->arena, ESYM_EXP, args[0]);
    } else if (strcmp(op, "log") == 0 && argc == 1u) {
        res = eshkol_sym_unop(ctx->arena, ESYM_LOG, args[0]);
    } else if (strcmp(op, "abs") == 0 && argc == 1u) {
        res = eshkol_sym_unop(ctx->arena, ESYM_ABS, args[0]);
    } else {
        ctx->err = EWGSL_ERR_FORBIDDEN_GPU_OP;
    }

    ctx->depth--;
    return res;
}

static EshkolSymNode* adv_parse_expr(AdvParseCtx* ctx, AdvLexer* lx) {
    int c = adv_peek(lx);
    if (c == 0) {
        ctx->err = EWGSL_ERR_INVALID_ARG;
        return NULL;
    }
    if (c == '(') {
        char paren[4];
        adv_next_tok(lx, paren, sizeof(paren));
        return adv_parse_list_expr(ctx, lx);
    }
    char tok[128];
    if (adv_next_tok(lx, tok, sizeof(tok)) != 1) {
        ctx->err = EWGSL_ERR_INVALID_ARG;
        return NULL;
    }
    double num = 0.0;
    if (adv_parse_number(tok, &num)) {
        if (!isfinite(num)) {
            ctx->err = EWGSL_ERR_NON_FINITE_CONST;
            return NULL;
        }
        return eshkol_sym_const(ctx->arena, num);
    }
    for (size_t i = ctx->env_count; i > 0u; --i) {
        if (strcmp(ctx->env[i - 1u].name, tok) == 0) {
            EshkolSymNode* cloned = adv_deep_clone(ctx->arena, ctx->env[i - 1u].node, 0);
            if (!cloned) ctx->err = EWGSL_ERR_ALLOC;
            return cloned;
        }
    }
    for (size_t i = 0; i < ctx->var_count; ++i) {
        if (strcmp(ctx->var_names[i], tok) == 0) {
            return eshkol_sym_var(ctx->arena, ctx->var_names[i]);
        }
    }
    for (size_t i = 0; i < ctx->sig_param_count; ++i) {
        if (strcmp(ctx->sig_params[i], tok) == 0) {
            const char* interned = adv_intern_ident(ctx->arena, tok);
            if (!interned) { ctx->err = EWGSL_ERR_ALLOC; return NULL; }
            return eshkol_sym_param(ctx->arena, interned);
        }
    }
    ctx->err = EWGSL_ERR_FORBIDDEN_GPU_OP;
    return NULL;
}

static int adv_has_define(const char* esk_source, const char* define_name) {
    if (!esk_source || !define_name) return 0;
    AdvLexer lx = { esk_source, 0, strlen(esk_source), 0 };
    char tok[128];
    while (adv_peek(&lx) != 0 && !lx.err) {
        if (adv_peek(&lx) != '(') {
            adv_next_tok(&lx, tok, sizeof(tok));
            continue;
        }
        size_t form_start = lx.pos;
        adv_next_tok(&lx, tok, sizeof(tok));
        if (adv_next_tok(&lx, tok, sizeof(tok)) != 1) break;
        if (strcmp(tok, "define") == 0 && adv_peek(&lx) == '(') {
            adv_next_tok(&lx, tok, sizeof(tok));
            char fn_name[128];
            if (adv_next_tok(&lx, fn_name, sizeof(fn_name)) == 1 && strcmp(fn_name, define_name) == 0) {
                return 1;
            }
        }
        lx.pos = form_start;
        adv_skip_form(&lx);
    }
    return lx.err ? -1 : 0;
}

static EshkolWgslStatus adv_parse_esk_define(
    EshkolSymArena* arena,
    const char* esk_source,
    const char* define_name,
    const char* const* var_names,
    size_t var_count,
    EshkolSymNode** out_expr
) {
    if (!arena || !esk_source || !define_name || !out_expr) return EWGSL_ERR_INVALID_ARG;
    *out_expr = NULL;
    AdvLexer lx = { esk_source, 0, strlen(esk_source), 0 };
    char tok[128];

    while (adv_peek(&lx) != 0 && !lx.err) {
        if (adv_peek(&lx) != '(') {
            adv_next_tok(&lx, tok, sizeof(tok));
            continue;
        }
        size_t form_start = lx.pos;
        adv_next_tok(&lx, tok, sizeof(tok));
        if (adv_next_tok(&lx, tok, sizeof(tok)) != 1) break;
        if (strcmp(tok, "define") != 0 || adv_peek(&lx) != '(') {
            lx.pos = form_start;
            adv_skip_form(&lx);
            continue;
        }
        adv_next_tok(&lx, tok, sizeof(tok));
        char fn_name[128];
        if (adv_next_tok(&lx, fn_name, sizeof(fn_name)) != 1 || strcmp(fn_name, define_name) != 0) {
            lx.pos = form_start;
            adv_skip_form(&lx);
            continue;
        }

        AdvParseCtx ctx;
        memset(&ctx, 0, sizeof(ctx));
        ctx.arena = arena;
        ctx.var_names = var_names;
        ctx.var_count = var_count;
        ctx.err = EWGSL_OK;

        while (adv_peek(&lx) != ')' && adv_peek(&lx) != 0) {
            if (adv_peek(&lx) == '(') {
                adv_next_tok(&lx, tok, sizeof(tok));
                char pname[64];
                if (adv_next_tok(&lx, pname, sizeof(pname)) != 1) return EWGSL_ERR_INVALID_ARG;
                if (ctx.sig_param_count >= ADV_ESK_MAX_PARAMS) return EWGSL_ERR_INVALID_ARG;
                snprintf(ctx.sig_params[ctx.sig_param_count++], 64u, "%s", pname);
                int d = 1;
                while (d > 0 && adv_next_tok(&lx, tok, sizeof(tok))) {
                    if (strcmp(tok, "(") == 0) d++;
                    else if (strcmp(tok, ")") == 0) d--;
                }
            } else {
                char pname[64];
                if (adv_next_tok(&lx, pname, sizeof(pname)) != 1) return EWGSL_ERR_INVALID_ARG;
                if (ctx.sig_param_count >= ADV_ESK_MAX_PARAMS) return EWGSL_ERR_INVALID_ARG;
                snprintf(ctx.sig_params[ctx.sig_param_count++], 64u, "%s", pname);
            }
        }
        if (adv_next_tok(&lx, tok, sizeof(tok)) != 1 || strcmp(tok, ")") != 0) return EWGSL_ERR_INVALID_ARG;

        if (ctx.sig_param_count != var_count) return EWGSL_ERR_INVALID_ARG;
        for (size_t i = 0; i < var_count; ++i) {
            if (strcmp(ctx.sig_params[i], var_names[i]) != 0) return EWGSL_ERR_INVALID_ARG;
        }

        EshkolSymNode* expr = adv_parse_expr(&ctx, &lx);
        if (ctx.err != EWGSL_OK || !expr) return ctx.err != EWGSL_OK ? ctx.err : EWGSL_ERR_INVALID_ARG;
        if (adv_next_tok(&lx, tok, sizeof(tok)) != 1 || strcmp(tok, ")") != 0) {
            return EWGSL_ERR_FORBIDDEN_GPU_OP;
        }
        EshkolSymNode* simp = eshkol_sym_simplify(arena, expr);
        if (!simp) return EWGSL_ERR_ALLOC;
        *out_expr = simp;
        return EWGSL_OK;
    }
    return EWGSL_ERR_INVALID_ARG;
}

EshkolWgslStatus eshkol_mpm_advanced_spec_from_esk(
    EshkolSymArena* arena,
    const char* esk_source,
    EshkolMpmAdvancedSpec* out_spec
) {
    if (!arena || !out_spec) return EWGSL_ERR_INVALID_ARG;
    memset(out_spec, 0, sizeof(*out_spec));
    out_spec->workgroup_size_1d = 64u;
    out_spec->pcg_workgroup_size = 256u;

    EshkolSymNode* iso_p = NULL;
    EshkolSymNode* tait_p = NULL;
    EshkolSymNode* stefan_mf = NULL;
    EshkolSymNode* stefan_t = NULL;
    EshkolSymNode* face_cond = NULL;
    EshkolSymNode* fo_num = NULL;
    EshkolSymNode* rep_rad = NULL;
    EshkolSymNode* merge_h = NULL;
    EshkolWgslStatus st = EWGSL_OK;

    if (esk_source) {
        const char* iso_vars[2] = { "J", "k_vol" };
        st = adv_parse_esk_define(arena, esk_source, "neohookean-iso-pressure", iso_vars, 2u, &iso_p);
        if (st != EWGSL_OK) return st;

        int h = adv_has_define(esk_source, "tait-eos-pressure");
        if (h < 0) return EWGSL_ERR_INVALID_ARG;
        if (h > 0) {
            const char* vars[3] = { "j_val", "stiffnessPa", "gamma" };
            st = adv_parse_esk_define(arena, esk_source, "tait-eos-pressure", vars, 3u, &tait_p);
            if (st != EWGSL_OK) return st;
        }
        h = adv_has_define(esk_source, "stefan-melt-fraction");
        if (h < 0) return EWGSL_ERR_INVALID_ARG;
        if (h > 0) {
            const char* vars[3] = { "h_spec", "h_sol", "dh_fus" };
            st = adv_parse_esk_define(arena, esk_source, "stefan-melt-fraction", vars, 3u, &stefan_mf);
            if (st != EWGSL_OK) return st;
        }
        h = adv_has_define(esk_source, "stefan-enthalpy-to-temp");
        if (h < 0) return EWGSL_ERR_INVALID_ARG;
        if (h > 0) {
            const char* vars[4] = { "h_spec", "cp_mat", "T_melt", "dh_fus" };
            st = adv_parse_esk_define(arena, esk_source, "stefan-enthalpy-to-temp", vars, 4u, &stefan_t);
            if (st != EWGSL_OK) return st;
        }
        h = adv_has_define(esk_source, "implicit-thermal-face-cond");
        if (h < 0) return EWGSL_ERR_INVALID_ARG;
        if (h > 0) {
            const char* vars[3] = { "k_a", "k_b", "dx" };
            st = adv_parse_esk_define(arena, esk_source, "implicit-thermal-face-cond", vars, 3u, &face_cond);
            if (st != EWGSL_OK) return st;
        }
        h = adv_has_define(esk_source, "implicit-fourier-number");
        if (h < 0) return EWGSL_ERR_INVALID_ARG;
        if (h > 0) {
            const char* vars[5] = { "k_th", "rho0", "cp_mat", "dt", "dx" };
            st = adv_parse_esk_define(arena, esk_source, "implicit-fourier-number", vars, 5u, &fo_num);
            if (st != EWGSL_OK) return st;
        }
        h = adv_has_define(esk_source, "adaptive-rep-radius");
        if (h < 0) return EWGSL_ERR_INVALID_ARG;
        if (h > 0) {
            const char* vars[2] = { "r_phys", "rep_w" };
            st = adv_parse_esk_define(arena, esk_source, "adaptive-rep-radius", vars, 2u, &rep_rad);
            if (st != EWGSL_OK) return st;
        }
        h = adv_has_define(esk_source, "adaptive-merge-enthalpy");
        if (h < 0) return EWGSL_ERR_INVALID_ARG;
        if (h > 0) {
            const char* vars[5] = { "m_a", "m_b", "h_a", "h_b", "dv2" };
            st = adv_parse_esk_define(arena, esk_source, "adaptive-merge-enthalpy", vars, 5u, &merge_h);
            if (st != EWGSL_OK) return st;
        }
    }

    if (!iso_p) {
        EshkolSymNode* j = eshkol_sym_var(arena, "J");
        iso_p = eshkol_sym_binop(arena, ESYM_MUL, eshkol_sym_var(arena, "k_vol"),
            eshkol_sym_binop(arena, ESYM_MUL, eshkol_sym_binop(arena, ESYM_SUB, j, eshkol_sym_const(arena, 1.0)), j));
    }
    if (!tait_p) {
        tait_p = eshkol_sym_binop(arena, ESYM_MUL, eshkol_sym_var(arena, "stiffnessPa"),
            eshkol_sym_binop(arena, ESYM_SUB,
                eshkol_sym_binop(arena, ESYM_POW,
                    eshkol_sym_binop(arena, ESYM_DIV, eshkol_sym_const(arena, 1.0), eshkol_sym_var(arena, "j_val")),
                    eshkol_sym_var(arena, "gamma")),
                eshkol_sym_const(arena, 1.0)));
    }
    if (!stefan_mf) {
        stefan_mf = eshkol_sym_binop(arena, ESYM_MIN, eshkol_sym_const(arena, 1.0),
            eshkol_sym_binop(arena, ESYM_MAX, eshkol_sym_const(arena, 0.0),
                eshkol_sym_binop(arena, ESYM_DIV,
                    eshkol_sym_binop(arena, ESYM_SUB, eshkol_sym_var(arena, "h_spec"), eshkol_sym_var(arena, "h_sol")),
                    eshkol_sym_var(arena, "dh_fus"))));
    }
    if (!stefan_t) {
        EshkolSymNode* h_sol = eshkol_sym_binop(arena, ESYM_MUL, eshkol_sym_var(arena, "cp_mat"), eshkol_sym_var(arena, "T_melt"));
        EshkolSymNode* h_liq = eshkol_sym_binop(arena, ESYM_ADD, h_sol, eshkol_sym_var(arena, "dh_fus"));
        EshkolSymNode* h_sens = eshkol_sym_binop(arena, ESYM_ADD,
            eshkol_sym_binop(arena, ESYM_MIN, eshkol_sym_var(arena, "h_spec"), h_sol),
            eshkol_sym_binop(arena, ESYM_MAX, eshkol_sym_const(arena, 0.0),
                eshkol_sym_binop(arena, ESYM_SUB, eshkol_sym_var(arena, "h_spec"), h_liq)));
        stefan_t = eshkol_sym_binop(arena, ESYM_DIV, h_sens, eshkol_sym_var(arena, "cp_mat"));
    }
    if (!face_cond) {
        face_cond = eshkol_sym_binop(arena, ESYM_DIV,
            eshkol_sym_binop(arena, ESYM_MUL,
                eshkol_sym_binop(arena, ESYM_MUL, eshkol_sym_const(arena, 2.0),
                    eshkol_sym_binop(arena, ESYM_MUL, eshkol_sym_var(arena, "k_a"), eshkol_sym_var(arena, "k_b"))),
                eshkol_sym_var(arena, "dx")),
            eshkol_sym_binop(arena, ESYM_MAX, eshkol_sym_const(arena, 1.0e-12),
                eshkol_sym_binop(arena, ESYM_ADD, eshkol_sym_var(arena, "k_a"), eshkol_sym_var(arena, "k_b"))));
    }
    if (!fo_num) {
        fo_num = eshkol_sym_binop(arena, ESYM_DIV,
            eshkol_sym_binop(arena, ESYM_MUL, eshkol_sym_var(arena, "k_th"), eshkol_sym_var(arena, "dt")),
            eshkol_sym_binop(arena, ESYM_MUL,
                eshkol_sym_binop(arena, ESYM_MUL, eshkol_sym_var(arena, "rho0"), eshkol_sym_var(arena, "cp_mat")),
                eshkol_sym_binop(arena, ESYM_MUL, eshkol_sym_var(arena, "dx"), eshkol_sym_var(arena, "dx"))));
    }
    if (!rep_rad) {
        rep_rad = eshkol_sym_binop(arena, ESYM_MUL, eshkol_sym_var(arena, "r_phys"),
            eshkol_sym_binop(arena, ESYM_POW,
                eshkol_sym_binop(arena, ESYM_MAX, eshkol_sym_const(arena, 1.0), eshkol_sym_var(arena, "rep_w")),
                eshkol_sym_const(arena, 1.0 / 3.0)));
    }
    if (!merge_h) {
        EshkolSymNode* ms = eshkol_sym_binop(arena, ESYM_ADD, eshkol_sym_var(arena, "m_a"), eshkol_sym_var(arena, "m_b"));
        EshkolSymNode* mr = eshkol_sym_binop(arena, ESYM_DIV,
            eshkol_sym_binop(arena, ESYM_MUL, eshkol_sym_var(arena, "m_a"), eshkol_sym_var(arena, "m_b")), ms);
        merge_h = eshkol_sym_binop(arena, ESYM_DIV,
            eshkol_sym_binop(arena, ESYM_ADD,
                eshkol_sym_binop(arena, ESYM_ADD,
                    eshkol_sym_binop(arena, ESYM_MUL, eshkol_sym_var(arena, "m_a"), eshkol_sym_var(arena, "h_a")),
                    eshkol_sym_binop(arena, ESYM_MUL, eshkol_sym_var(arena, "m_b"), eshkol_sym_var(arena, "h_b"))),
                eshkol_sym_binop(arena, ESYM_MUL, eshkol_sym_const(arena, 0.5),
                    eshkol_sym_binop(arena, ESYM_MUL, mr, eshkol_sym_var(arena, "dv2")))),
            ms);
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
    out_spec->stefan_temp_expr = stefan_t;
    out_spec->thermal_face_cond_expr = face_cond;
    out_spec->fourier_number_expr = fo_num;
    out_spec->rep_radius_expr = rep_rad;
    out_spec->merge_enthalpy_expr = merge_h;
    return EWGSL_OK;
}

/* ============================================================================
 * Shared Exact Double-Single (hi + lo, 48-53 bit) WGSL Math Prelude
 * Uses Dekker/Knuth two_sum + Veltkamp split two_prod with runtime uniform
 * bitcast XOR fence so Dawn/Tint/Metal fast-math never collapses error terms.
 * ========================================================================== */

static void emit_ds_math_prelude(EshkolWgslBuf* out) {
    abuf_cat(out,
        "// ---- Exact Double-Single (hi + lo) Arithmetic (Knuth two_sum + Veltkamp two_prod) ----\n"
        "fn ds_fence(x: f32) -> f32 {\n"
        "  return bitcast<f32>(bitcast<u32>(x) ^ params.ds_zero_mask);\n"
        "}\n"
        "fn ds_from_f32(x: f32) -> vec2<f32> {\n"
        "  return vec2<f32>(x, 0.0);\n"
        "}\n"
        "fn ds_neg(a: vec2<f32>) -> vec2<f32> {\n"
        "  return vec2<f32>(-a.x, -a.y);\n"
        "}\n"
        "fn ds_two_sum(a: f32, b: f32) -> vec2<f32> {\n"
        "  let s = ds_fence(a + b);\n"
        "  let v = ds_fence(s - a);\n"
        "  let e1 = ds_fence(a - ds_fence(s - v));\n"
        "  let e2 = ds_fence(b - v);\n"
        "  let e = ds_fence(e1 + e2);\n"
        "  return vec2<f32>(s, e);\n"
        "}\n"
        "fn ds_split(a: f32) -> vec2<f32> {\n"
        "  let huge = abs(a) > 1.0e32;\n"
        "  let x = select(a, a * 5.960464477539063e-8, huge);\n"
        "  let c = ds_fence(4097.0 * x);\n"
        "  let big = ds_fence(c - x);\n"
        "  let hi = ds_fence(c - big);\n"
        "  let lo = ds_fence(x - hi);\n"
        "  return vec2<f32>(select(hi, hi * 16777216.0, huge), select(lo, lo * 16777216.0, huge));\n"
        "}\n"
        "fn ds_two_prod(a: f32, b: f32) -> vec2<f32> {\n"
        "  let p = ds_fence(a * b);\n"
        "  let sa = ds_split(a);\n"
        "  let sb = ds_split(b);\n"
        "  let p00 = ds_fence(sa.x * sb.x);\n"
        "  let p01 = ds_fence(sa.x * sb.y);\n"
        "  let p10 = ds_fence(sa.y * sb.x);\n"
        "  let p11 = ds_fence(sa.y * sb.y);\n"
        "  let e1 = ds_fence(p00 - p);\n"
        "  let e2 = ds_fence(e1 + p01);\n"
        "  let e3 = ds_fence(e2 + p10);\n"
        "  let err = ds_fence(e3 + p11);\n"
        "  return vec2<f32>(p, err);\n"
        "}\n"
    );
    abuf_cat(out,
        "fn ds_add(a: vec2<f32>, b: vec2<f32>) -> vec2<f32> {\n"
        "  let s = ds_two_sum(a.x, b.x);\n"
        "  let t = ds_two_sum(a.y, b.y);\n"
        "  let c = ds_fence(s.y + t.x);\n"
        "  let v = ds_two_sum(s.x, c);\n"
        "  let w = ds_fence(t.y + v.y);\n"
        "  return ds_two_sum(v.x, w);\n"
        "}\n"
        "fn ds_sub(a: vec2<f32>, b: vec2<f32>) -> vec2<f32> {\n"
        "  return ds_add(a, ds_neg(b));\n"
        "}\n"
        "fn ds_mul(a: vec2<f32>, b: vec2<f32>) -> vec2<f32> {\n"
        "  let p = ds_two_prod(a.x, b.x);\n"
        "  let c = ds_fence(ds_fence(a.x * b.y) + ds_fence(a.y * b.x));\n"
        "  return ds_two_sum(p.x, ds_fence(p.y + c));\n"
        "}\n"
        "fn ds_div(a: vec2<f32>, b: vec2<f32>) -> vec2<f32> {\n"
        "  if (b.x == 0.0) { return vec2<f32>(0.0, 0.0); }\n"
        "  let q1 = ds_fence(a.x / b.x);\n"
        "  let r1 = ds_sub(a, ds_mul(vec2<f32>(q1, 0.0), b));\n"
        "  let q2 = ds_fence(r1.x / b.x);\n"
        "  let r2 = ds_sub(r1, ds_mul(vec2<f32>(q2, 0.0), b));\n"
        "  let q3 = ds_fence(r2.x / b.x);\n"
        "  return ds_add(ds_two_sum(q1, q2), vec2<f32>(q3, 0.0));\n"
        "}\n"
        "fn ds_min(a: vec2<f32>, b: vec2<f32>) -> vec2<f32> {\n"
        "  let d = ds_sub(a, b);\n"
        "  return select(b, a, d.x < 0.0 || (d.x == 0.0 && d.y <= 0.0));\n"
        "}\n"
        "fn ds_max(a: vec2<f32>, b: vec2<f32>) -> vec2<f32> {\n"
        "  let d = ds_sub(a, b);\n"
        "  return select(b, a, d.x > 0.0 || (d.x == 0.0 && d.y >= 0.0));\n"
        "}\n"
        "fn ds_bspline_w(f: vec2<f32>) -> array<vec2<f32>, 3> {\n"
        "  let half = vec2<f32>(0.5, 0.0);\n"
        "  let a = ds_sub(vec2<f32>(1.5, 0.0), f);\n"
        "  let b = ds_sub(f, vec2<f32>(1.0, 0.0));\n"
        "  let c = ds_sub(f, half);\n"
        "  return array<vec2<f32>, 3>(\n"
        "    ds_mul(half, ds_mul(a, a)),\n"
        "    ds_sub(vec2<f32>(0.75, 0.0), ds_mul(b, b)),\n"
        "    ds_mul(half, ds_mul(c, c))\n"
        "  );\n"
        "}\n"
    );
}

/* ============================================================================
 * Upgrade A: Full-State Double-Single (`hi + lo`) MPM WGSL Suite
 * ========================================================================== */

EshkolWgslStatus eshkol_emit_mpm_full_sf64_wgsl(
    const EshkolMpmAdvancedSpec* spec,
    EshkolWgslBuf* out
) {
    if (!spec || !out || !spec->iso_pressure_expr || !spec->tait_pressure_expr ||
        !spec->stefan_melt_expr || !spec->stefan_temp_expr) {
        return EWGSL_ERR_INVALID_ARG;
    }

    const uint32_t wg = spec->workgroup_size_1d ? spec->workgroup_size_1d : 64u;

    abuf_cat(out,
        "// ============================================================================\n"
        "// ULG 2.0 Step 4A — Full-State Double-Single (hi + lo, 48-53 bit sf64) MPM\n"
        "// Emitted from pure Eshkol laws via eshkol_emit_mpm_full_sf64_wgsl\n"
        "// ============================================================================\n"
        "struct Sf64Params {\n"
        "  cap: u32,\n"
        "  nx: u32,\n"
        "  ny: u32,\n"
        "  nz: u32,\n"
        "  node_count: u32,\n"
        "  mat_count: u32,\n"
        "  ds_zero_mask: u32,\n"
        "  flags: u32,\n"
        "  dom_min_hi: vec4<f32>,\n"
        "  dom_min_lo: vec4<f32>,\n"
        "  dt_ds: vec4<f32>,\n"
        "  extra: vec4<f32>,\n"
        "};\n"
        "@group(0) @binding(0) var<uniform> params: Sf64Params;\n"
    );

    emit_ds_math_prelude(out);

    /* Emit double-single 3x3 matrix helpers for F_hi[9], F_lo[9] */
    abuf_cat(out,
        "struct DsMat3 {\n"
        "  hi0: vec3<f32>, hi1: vec3<f32>, hi2: vec3<f32>,\n"
        "  lo0: vec3<f32>, lo1: vec3<f32>, lo2: vec3<f32>,\n"
        "};\n"
        "fn ds_m3_get(m: DsMat3, row: u32, col: u32) -> vec2<f32> {\n"
        "  var c_hi: vec3<f32>;\n"
        "  var c_lo: vec3<f32>;\n"
        "  if (col == 0u) { c_hi = m.hi0; c_lo = m.lo0; }\n"
        "  else if (col == 1u) { c_hi = m.hi1; c_lo = m.lo1; }\n"
        "  else { c_hi = m.hi2; c_lo = m.lo2; }\n"
        "  if (row == 0u) { return vec2<f32>(c_hi.x, c_lo.x); }\n"
        "  if (row == 1u) { return vec2<f32>(c_hi.y, c_lo.y); }\n"
        "  return vec2<f32>(c_hi.z, c_lo.z);\n"
        "}\n"
        "fn ds_m3_mul(a: DsMat3, b: DsMat3) -> DsMat3 {\n"
        "  var out_hi: array<vec3<f32>, 3>;\n"
        "  var out_lo: array<vec3<f32>, 3>;\n"
        "  for (var col = 0u; col < 3u; col = col + 1u) {\n"
        "    var rh = vec3<f32>(0.0); var rl = vec3<f32>(0.0);\n"
        "    for (var row = 0u; row < 3u; row = row + 1u) {\n"
        "      var acc = vec2<f32>(0.0, 0.0);\n"
        "      for (var k = 0u; k < 3u; k = k + 1u) {\n"
        "        acc = ds_add(acc, ds_mul(ds_m3_get(a, row, k), ds_m3_get(b, k, col)));\n"
        "      }\n"
        "      if (row == 0u) { rh.x = acc.x; rl.x = acc.y; }\n"
        "      else if (row == 1u) { rh.y = acc.x; rl.y = acc.y; }\n"
        "      else { rh.z = acc.x; rl.z = acc.y; }\n"
        "    }\n"
        "    out_hi[col] = rh; out_lo[col] = rl;\n"
        "  }\n"
        "  return DsMat3(out_hi[0], out_hi[1], out_hi[2], out_lo[0], out_lo[1], out_lo[2]);\n"
        "}\n"
        "fn ds_m3_det(m: DsMat3) -> vec2<f32> {\n"
        "  let a00 = ds_m3_get(m, 0u, 0u); let a01 = ds_m3_get(m, 0u, 1u); let a02 = ds_m3_get(m, 0u, 2u);\n"
        "  let a10 = ds_m3_get(m, 1u, 0u); let a11 = ds_m3_get(m, 1u, 1u); let a12 = ds_m3_get(m, 1u, 2u);\n"
        "  let a20 = ds_m3_get(m, 2u, 0u); let a21 = ds_m3_get(m, 2u, 1u); let a22 = ds_m3_get(m, 2u, 2u);\n"
        "  let c0 = ds_sub(ds_mul(a11, a22), ds_mul(a12, a21));\n"
        "  let c1 = ds_sub(ds_mul(a10, a22), ds_mul(a12, a20));\n"
        "  let c2 = ds_sub(ds_mul(a10, a21), ds_mul(a11, a20));\n"
        "  return ds_add(ds_sub(ds_mul(a00, c0), ds_mul(a01, c1)), ds_mul(a02, c2));\n"
        "}\n"
    );

    /* Emit Eshkol-parsed constitutive & Stefan laws directly from EshkolSymNode AST */
    abuf_cat(out, "fn eshkol_neohookean_iso_pressure(J: f32, k_vol: f32) -> f32 {\n  return ");
    EshkolWgslStatus st = eshkol_wgsl_emit_expr(spec->iso_pressure_expr, NULL, out);
    if (st != EWGSL_OK) return st;
    abuf_cat(out, ";\n}\n");

    abuf_cat(out, "fn eshkol_tait_eos_pressure(j_val: f32, stiffnessPa: f32, gamma: f32) -> f32 {\n  return ");
    st = eshkol_wgsl_emit_expr(spec->tait_pressure_expr, NULL, out);
    if (st != EWGSL_OK) return st;
    abuf_cat(out, ";\n}\n");

    abuf_cat(out, "fn eshkol_stefan_melt_fraction(h_spec: f32, h_sol: f32, dh_fus: f32) -> f32 {\n  return ");
    st = eshkol_wgsl_emit_expr(spec->stefan_melt_expr, NULL, out);
    if (st != EWGSL_OK) return st;
    abuf_cat(out, ";\n}\n");

    abuf_cat(out, "fn eshkol_stefan_enthalpy_to_temp(h_spec: f32, cp_mat: f32, T_melt: f32, dh_fus: f32) -> f32 {\n  return ");
    st = eshkol_wgsl_emit_expr(spec->stefan_temp_expr, NULL, out);
    if (st != EWGSL_OK) return st;
    abuf_cat(out, ";\n}\n");

    /* Exact double-single Stefan enthalpy-to-temperature helper matching Eshkol law */
    abuf_cat(out,
        "fn stefan_temp_ds(h_ds: vec2<f32>, cp: f32, tm: f32, lf: f32) -> vec2<f32> {\n"
        "  let cp_ds = ds_from_f32(max(1.0e-6, cp));\n"
        "  let h_sol = ds_mul(cp_ds, ds_from_f32(tm));\n"
        "  let h_liq = ds_add(h_sol, ds_from_f32(max(0.0, lf)));\n"
        "  let sens_lo = ds_min(h_ds, h_sol);\n"
        "  let sens_hi = ds_max(vec2<f32>(0.0, 0.0), ds_sub(h_ds, h_liq));\n"
        "  return ds_div(ds_add(sens_lo, sens_hi), cp_ds);\n"
        "}\n"
        "fn base_cell_from_pos_ds(pos_hi: vec3<f32>, pos_lo: vec3<f32>) -> vec3<i32> {\n"
        "  if ((params.flags & 1u) != 0u) {\n"
        "    let gx_f = (pos_hi.x - params.dom_min_hi.x) * params.dom_min_lo.w;\n"
        "    let gy_f = (pos_hi.y - params.dom_min_hi.y) * params.dom_min_lo.w;\n"
        "    let gz_f = (pos_hi.z - params.dom_min_hi.z) * params.dom_min_lo.w;\n"
        "    let bx = clamp(i32(floor(gx_f - 0.5)), 0, i32(params.nx) - 3);\n"
        "    let by = clamp(i32(floor(gy_f - 0.5)), 0, i32(params.ny) - 3);\n"
        "    let bz = clamp(i32(floor(gz_f - 0.5)), 0, i32(params.nz) - 3);\n"
        "    return vec3<i32>(bx, by, bz);\n"
        "  }\n"
        "  let inv_dx = vec2<f32>(params.dom_min_lo.w, params.extra.z);\n"
        "  let gx = ds_mul(ds_sub(vec2<f32>(pos_hi.x, pos_lo.x), vec2<f32>(params.dom_min_hi.x, params.dom_min_lo.x)), inv_dx);\n"
        "  let gy = ds_mul(ds_sub(vec2<f32>(pos_hi.y, pos_lo.y), vec2<f32>(params.dom_min_hi.y, params.dom_min_lo.y)), inv_dx);\n"
        "  let gz = ds_mul(ds_sub(vec2<f32>(pos_hi.z, pos_lo.z), vec2<f32>(params.dom_min_hi.z, params.dom_min_lo.z)), inv_dx);\n"
        "  let bx = clamp(i32(floor(gx.x - 0.5)), 0, i32(params.nx) - 3);\n"
        "  let by = clamp(i32(floor(gy.x - 0.5)), 0, i32(params.ny) - 3);\n"
        "  let bz = clamp(i32(floor(gz.x - 0.5)), 0, i32(params.nz) - 3);\n"
        "  return vec3<i32>(bx, by, bz);\n"
        "}\n"
    );

    /* Module 1: sf64_bin_clear */
    abuf_fmt(out,
        "// === MODULE: sf64_bin_clear ===\n"
        "@group(0) @binding(1) var<storage, read_write> cell_counts: array<atomic<u32>>;\n"
        "@compute @workgroup_size(%u)\n"
        "fn sf64_bin_clear(@builtin(global_invocation_id) gid: vec3<u32>) {\n"
        "  let nid = gid.x;\n"
        "  if (nid >= params.node_count) { return; }\n"
        "  atomicStore(&cell_counts[nid], 0u);\n"
        "}\n", wg
    );

    /* Module 2: sf64_bin_count */
    abuf_fmt(out,
        "// === MODULE: sf64_bin_count ===\n"
        "@group(0) @binding(1) var<storage, read> p_soa: array<vec4<f32>>;\n"
        "@group(0) @binding(2) var<storage, read_write> cell_counts: array<atomic<u32>>;\n"
        "@compute @workgroup_size(%u)\n"
        "fn sf64_bin_count(@builtin(global_invocation_id) gid: vec3<u32>) {\n"
        "  let pi = gid.x;\n"
        "  if (pi >= params.cap) { return; }\n"
        "  let m_hi = p_soa[2u * params.cap + pi].w;\n"
        "  if (m_hi <= 0.0) { return; }\n"
        "  let ph = p_soa[pi];\n"
        "  let pl = p_soa[params.cap + pi];\n"
        "  let b = base_cell_from_pos_ds(ph.xyz, pl.xyz);\n"
        "  let cid = u32(b.x) + u32(b.y) * params.nx + u32(b.z) * params.nx * params.ny;\n"
        "  atomicAdd(&cell_counts[cid], 1u);\n"
        "}\n", wg
    );

    /* Module 3: sf64_scan_blocks (2-level exclusive prefix scan, supports up to 65536 nodes) */
    abuf_cat(out,
        "// === MODULE: sf64_scan_blocks ===\n"
        "@group(0) @binding(1) var<storage, read> cell_counts: array<u32>;\n"
        "@group(0) @binding(2) var<storage, read_write> cell_offsets: array<u32>;\n"
        "@group(0) @binding(3) var<storage, read_write> block_sums: array<u32>;\n"
        "var<workgroup> sh_scan: array<u32, 256>;\n"
        "@compute @workgroup_size(256)\n"
        "fn sf64_scan_blocks(@builtin(global_invocation_id) gid: vec3<u32>,\n"
        "                    @builtin(local_invocation_id) lid: vec3<u32>,\n"
        "                    @builtin(workgroup_id) wid: vec3<u32>) {\n"
        "  let idx = gid.x;\n"
        "  let tid = lid.x;\n"
        "  let val = select(0u, cell_counts[idx], idx < params.node_count);\n"
        "  sh_scan[tid] = val;\n"
        "  workgroupBarrier();\n"
        "  var offset = 1u;\n"
        "  for (var d = 128u; d > 0u; d = d >> 1u) {\n"
        "    if (tid < d) {\n"
        "      let ai = offset * (2u * tid + 1u) - 1u;\n"
        "      let bi = offset * (2u * tid + 2u) - 1u;\n"
        "      sh_scan[bi] = sh_scan[bi] + sh_scan[ai];\n"
        "    }\n"
        "    offset = offset << 1u;\n"
        "    workgroupBarrier();\n"
        "  }\n"
        "  if (tid == 0u) {\n"
        "    block_sums[wid.x] = sh_scan[255u];\n"
        "    sh_scan[255u] = 0u;\n"
        "  }\n"
        "  workgroupBarrier();\n"
        "  for (var d = 1u; d < 256u; d = d << 1u) {\n"
        "    offset = offset >> 1u;\n"
        "    if (tid < d) {\n"
        "      let ai = offset * (2u * tid + 1u) - 1u;\n"
        "      let bi = offset * (2u * tid + 2u) - 1u;\n"
        "      let t = sh_scan[ai];\n"
        "      sh_scan[ai] = sh_scan[bi];\n"
        "      sh_scan[bi] = sh_scan[bi] + t;\n"
        "    }\n"
        "    workgroupBarrier();\n"
        "  }\n"
        "  if (idx < params.node_count) {\n"
        "    cell_offsets[idx] = sh_scan[tid];\n"
        "  }\n"
        "}\n"
    );

    /* Module 4: sf64_scan_sums */
    abuf_cat(out,
        "// === MODULE: sf64_scan_sums ===\n"
        "@group(0) @binding(1) var<storage, read_write> block_sums: array<u32>;\n"
        "var<workgroup> sh_bsum: array<u32, 256>;\n"
        "@compute @workgroup_size(256)\n"
        "fn sf64_scan_sums(@builtin(local_invocation_id) lid: vec3<u32>) {\n"
        "  let tid = lid.x;\n"
        "  let nb = (params.node_count + 255u) / 256u;\n"
        "  sh_bsum[tid] = select(0u, block_sums[tid], tid < nb);\n"
        "  workgroupBarrier();\n"
        "  var offset = 1u;\n"
        "  for (var d = 128u; d > 0u; d = d >> 1u) {\n"
        "    if (tid < d) {\n"
        "      let ai = offset * (2u * tid + 1u) - 1u;\n"
        "      let bi = offset * (2u * tid + 2u) - 1u;\n"
        "      sh_bsum[bi] = sh_bsum[bi] + sh_bsum[ai];\n"
        "    }\n"
        "    offset = offset << 1u;\n"
        "    workgroupBarrier();\n"
        "  }\n"
        "  if (tid == 0u) { sh_bsum[255u] = 0u; }\n"
        "  workgroupBarrier();\n"
        "  for (var d = 1u; d < 256u; d = d << 1u) {\n"
        "    offset = offset >> 1u;\n"
        "    if (tid < d) {\n"
        "      let ai = offset * (2u * tid + 1u) - 1u;\n"
        "      let bi = offset * (2u * tid + 2u) - 1u;\n"
        "      let t = sh_bsum[ai];\n"
        "      sh_bsum[ai] = sh_bsum[bi];\n"
        "      sh_bsum[bi] = sh_bsum[bi] + t;\n"
        "    }\n"
        "    workgroupBarrier();\n"
        "  }\n"
        "  if (tid < nb) { block_sums[tid] = sh_bsum[tid]; }\n"
        "}\n"
    );

    /* Module 5: sf64_scan_add */
    abuf_cat(out,
        "// === MODULE: sf64_scan_add ===\n"
        "@group(0) @binding(1) var<storage, read> cell_counts: array<u32>;\n"
        "@group(0) @binding(2) var<storage, read> cell_offsets: array<u32>;\n"
        "@group(0) @binding(3) var<storage, read> block_sums: array<u32>;\n"
        "@group(0) @binding(4) var<storage, read_write> cell_cursors: array<atomic<u32>>;\n"
        "@group(0) @binding(5) var<storage, read_write> cell_span: array<vec2<u32>>;\n"
        "@compute @workgroup_size(256)\n"
        "fn sf64_scan_add(@builtin(global_invocation_id) gid: vec3<u32>,\n"
        "                 @builtin(workgroup_id) wid: vec3<u32>) {\n"
        "  let nid = gid.x;\n"
        "  if (nid >= params.node_count) { return; }\n"
        "  let off = cell_offsets[nid] + block_sums[wid.x];\n"
        "  atomicStore(&cell_cursors[nid], off);\n"
        "  cell_span[nid] = vec2<u32>(off, cell_counts[nid]);\n"
        "}\n"
    );

    /* Module 6: sf64_bin_scatter */
    abuf_fmt(out,
        "// === MODULE: sf64_bin_scatter ===\n"
        "@group(0) @binding(1) var<storage, read> p_soa: array<vec4<f32>>;\n"
        "@group(0) @binding(2) var<storage, read_write> cell_cursors: array<atomic<u32>>;\n"
        "@group(0) @binding(3) var<storage, read_write> sorted_pidx: array<u32>;\n"
        "@compute @workgroup_size(%u)\n"
        "fn sf64_bin_scatter(@builtin(global_invocation_id) gid: vec3<u32>) {\n"
        "  let pi = gid.x;\n"
        "  if (pi >= params.cap) { return; }\n"
        "  let m_hi = p_soa[2u * params.cap + pi].w;\n"
        "  if (m_hi <= 0.0) { return; }\n"
        "  let ph = p_soa[pi];\n"
        "  let pl = p_soa[params.cap + pi];\n"
        "  let b = base_cell_from_pos_ds(ph.xyz, pl.xyz);\n"
        "  let cid = u32(b.x) + u32(b.y) * params.nx + u32(b.z) * params.nx * params.ny;\n"
        "  let slot = atomicAdd(&cell_cursors[cid], 1u);\n"
        "  if (slot < params.cap) {\n"
        "    sorted_pidx[slot] = pi;\n"
        "  }\n"
        "}\n", wg
    );

    /* Module 7: sf64_cell_sort (bitwise deterministic ascending particle index sort) */
    abuf_fmt(out,
        "// === MODULE: sf64_cell_sort ===\n"
        "@group(0) @binding(1) var<storage, read> cell_span: array<vec2<u32>>;\n"
        "@group(0) @binding(2) var<storage, read_write> sorted_pidx: array<u32>;\n"
        "@compute @workgroup_size(%u)\n"
        "fn sf64_cell_sort(@builtin(global_invocation_id) gid: vec3<u32>) {\n"
        "  let cid = gid.x;\n"
        "  if (cid >= params.node_count) { return; }\n"
        "  let sp = cell_span[cid];\n"
        "  let off = sp.x; let cnt = sp.y;\n"
        "  if (cnt <= 1u) { return; }\n"
        "  for (var i = 1u; i < cnt; i = i + 1u) {\n"
        "    let key = sorted_pidx[off + i];\n"
        "    var j = i;\n"
        "    while (j > 0u && sorted_pidx[off + j - 1u] > key) {\n"
        "      sorted_pidx[off + j] = sorted_pidx[off + j - 1u];\n"
        "      j = j - 1u;\n"
        "    }\n"
        "    sorted_pidx[off + j] = key;\n"
        "  }\n"
        "}\n", wg
    );

    /* Module 8: sf64_p2g_gather (zero-CAS exact double-single gather P2G) */
    abuf_fmt(out,
        "// === MODULE: sf64_p2g_gather ===\n"
        "@group(0) @binding(1) var<storage, read> p_soa: array<vec4<f32>>;\n"
        "@group(0) @binding(2) var<storage, read> mat_table: array<vec4<f32>>;\n"
        "@group(0) @binding(3) var<storage, read> cell_span: array<vec2<u32>>;\n"
        "@group(0) @binding(4) var<storage, read> sorted_pidx: array<u32>;\n"
        "@group(0) @binding(5) var<storage, read_write> grid_p2g: array<vec4<f32>>;\n"
        "@compute @workgroup_size(%u)\n"
        "fn sf64_p2g_gather(@builtin(global_invocation_id) gid: vec3<u32>) {\n"
        "  let nid = gid.x;\n"
        "  if (nid >= params.node_count) { return; }\n"
        "  let nx = params.nx; let ny = params.ny; let nz = params.nz;\n"
        "  let gx = i32(nid %% nx);\n"
        "  let gy = i32((nid / nx) %% ny);\n"
        "  let gz = i32(nid / (nx * ny));\n"
        "  let dx = params.dom_min_hi.w;\n"
        "  let inv_dx_ds = vec2<f32>(params.dom_min_lo.w, params.extra.z);\n"
        "  let dt_ds = vec2<f32>(params.dt_ds.x, params.dt_ds.y);\n"
        "  let use_f32_base = (params.flags & 1u) != 0u;\n"
        "  let use_stress = (params.flags & 2u) != 0u;\n"
        "  let cap = params.cap;\n"
        "  var M_ds = vec2<f32>(0.0, 0.0);\n"
        "  var Px_ds = vec2<f32>(0.0, 0.0);\n"
        "  var Py_ds = vec2<f32>(0.0, 0.0);\n"
        "  var Pz_ds = vec2<f32>(0.0, 0.0);\n"
        "  var Fx_ds = vec2<f32>(0.0, 0.0);\n"
        "  var Fy_ds = vec2<f32>(0.0, 0.0);\n"
        "  var Fz_ds = vec2<f32>(0.0, 0.0);\n"
        "  var KE_ds = vec2<f32>(0.0, 0.0);\n"
        "  var G_ds = vec2<f32>(0.0, 0.0);\n"
        "  var GT_ds = vec2<f32>(0.0, 0.0);\n", wg
    );
    abuf_cat(out,
        "  for (var oz = 0; oz <= 2; oz = oz + 1) {\n"
        "    let cz = gz - oz;\n"
        "    if (cz < 0 || cz > i32(nz) - 3) { continue; }\n"
        "    for (var oy = 0; oy <= 2; oy = oy + 1) {\n"
        "      let cy = gy - oy;\n"
        "      if (cy < 0 || cy > i32(ny) - 3) { continue; }\n"
        "      for (var ox = 0; ox <= 2; ox = ox + 1) {\n"
        "        let cx = gx - ox;\n"
        "        if (cx < 0 || cx > i32(nx) - 3) { continue; }\n"
        "        let cid = u32(cx) + u32(cy) * nx + u32(cz) * nx * ny;\n"
        "        let sp = cell_span[cid];\n"
        "        for (var k = 0u; k < sp.y; k = k + 1u) {\n"
        "          let pi = sorted_pidx[sp.x + k];\n"
        "          let ph = p_soa[pi];\n"
        "          let pl = p_soa[cap + pi];\n"
        "          let vh = p_soa[2u * cap + pi];\n"
        "          let vl = p_soa[3u * cap + pi];\n"
        "          let m_ds = vec2<f32>(vh.w, vl.w);\n"
        "          if (m_ds.x <= 0.0) { continue; }\n"
        "          var rx: vec2<f32>; var ry: vec2<f32>; var rz: vec2<f32>;\n"
        "          if (use_f32_base) {\n"
        "            rx = ds_from_f32(clamp((ph.x - params.dom_min_hi.x) * params.dom_min_lo.w - f32(cx), 0.5, 1.5));\n"
        "            ry = ds_from_f32(clamp((ph.y - params.dom_min_hi.y) * params.dom_min_lo.w - f32(cy), 0.5, 1.5));\n"
        "            rz = ds_from_f32(clamp((ph.z - params.dom_min_hi.z) * params.dom_min_lo.w - f32(cz), 0.5, 1.5));\n"
        "          } else {\n"
        "            rx = ds_sub(ds_mul(ds_sub(vec2<f32>(ph.x, pl.x), vec2<f32>(params.dom_min_hi.x, params.dom_min_lo.x)), inv_dx_ds), ds_from_f32(f32(cx)));\n"
        "            ry = ds_sub(ds_mul(ds_sub(vec2<f32>(ph.y, pl.y), vec2<f32>(params.dom_min_hi.y, params.dom_min_lo.y)), inv_dx_ds), ds_from_f32(f32(cy)));\n"
        "            rz = ds_sub(ds_mul(ds_sub(vec2<f32>(ph.z, pl.z), vec2<f32>(params.dom_min_hi.z, params.dom_min_lo.z)), inv_dx_ds), ds_from_f32(f32(cz)));\n"
        "          }\n"
        "          let wx = ds_bspline_w(rx);\n"
        "          let wy = ds_bspline_w(ry);\n"
        "          let wz = ds_bspline_w(rz);\n"
        "          let w = ds_mul(ds_mul(wx[ox], wy[oy]), wz[oz]);\n"
        "          let wm = ds_mul(w, m_ds);\n"
        "          let vx_ds = vec2<f32>(vh.x, select(vl.x, 0.0, use_f32_base));\n"
        "          let vy_ds = vec2<f32>(vh.y, select(vl.y, 0.0, use_f32_base));\n"
        "          let vz_ds = vec2<f32>(vh.z, select(vl.z, 0.0, use_f32_base));\n"
        "          M_ds = ds_add(M_ds, wm);\n"
        "          Px_ds = ds_add(Px_ds, ds_mul(wm, vx_ds));\n"
        "          Py_ds = ds_add(Py_ds, ds_mul(wm, vy_ds));\n"
        "          Pz_ds = ds_add(Pz_ds, ds_mul(wm, vz_ds));\n"
        "          let v2_ds = ds_add(ds_add(ds_mul(vx_ds, vx_ds), ds_mul(vy_ds, vy_ds)), ds_mul(vz_ds, vz_ds));\n"
        "          KE_ds = ds_add(KE_ds, ds_mul(ds_mul(wm, vec2<f32>(0.5, 0.0)), v2_ds));\n"
    );
    abuf_cat(out,
        "          let mat_id = min(params.mat_count - 1u, u32(max(0.0, p_soa[9u * cap + pi].w)));\n"
        "          let m0 = mat_table[mat_id * 4u + 0u];\n"
        "          let m1 = mat_table[mat_id * 4u + 1u];\n"
        "          let vol0 = p_soa[8u * cap + pi].w;\n"
        "          let h_ds = vec2<f32>(ph.w, pl.w);\n"
        "          let T_ds = stefan_temp_ds(h_ds, m0.w, m1.y, m1.z);\n"
        "          let g_raw = params.dt_ds.x * (6.0 * m1.x * vol0 / max(1.0e-12, dx * dx));\n"
        "          let g_cap = 0.45 * m_ds.x * m0.w;\n"
        "          let gamma_ds = ds_from_f32(min(g_raw, g_cap));\n"
        "          let wg_ds = ds_mul(w, gamma_ds);\n"
        "          G_ds = ds_add(G_ds, wg_ds);\n"
        "          GT_ds = ds_add(GT_ds, ds_mul(wg_ds, T_ds));\n"
        "          if (use_stress) {\n"
        "            let J_val = clamp(p_soa[4u * cap + pi].w + p_soa[5u * cap + pi].w, 0.5, 2.0);\n"
        "            let melt_f = p_soa[6u * cap + pi].w;\n"
        "            let cfl_r = dx / max(1.0e-5, params.dt_ds.x);\n"
        "            let stiff_s = min(1.0, (params.extra.x * m0.x * cfl_r * cfl_r) / max(1.0e5, m0.y + 1.3333333 * m0.z));\n"
        "            let k_num = m0.y * stiff_s;\n"
        "            let p_solid = eshkol_neohookean_iso_pressure(J_val, k_num);\n"
        "            let p_liq = -eshkol_tait_eos_pressure(J_val, k_num * 0.08, 7.0);\n"
        "            let p_iso = mix(p_solid, p_liq, melt_f);\n"
        "            // Deviatoric Neo-Hookean Kirchhoff shear stress: tau_dev = g_eff * dev(b_bar)\n"
        "            let f0 = p_soa[4u * cap + pi].xyz + p_soa[7u * cap + pi].xyz;\n"
        "            let f1 = p_soa[5u * cap + pi].xyz + p_soa[8u * cap + pi].xyz;\n"
        "            let f2 = p_soa[6u * cap + pi].xyz + p_soa[9u * cap + pi].xyz;\n"
        "            let j_m23 = pow(J_val, -0.66666667);\n"
        "            let bb00 = j_m23 * (f0.x * f0.x + f1.x * f1.x + f2.x * f2.x);\n"
        "            let bb11 = j_m23 * (f0.y * f0.y + f1.y * f1.y + f2.y * f2.y);\n"
        "            let bb22 = j_m23 * (f0.z * f0.z + f1.z * f1.z + f2.z * f2.z);\n"
        "            let bb01 = j_m23 * (f0.x * f0.y + f1.x * f1.y + f2.x * f2.y);\n"
        "            let bb02 = j_m23 * (f0.x * f0.z + f1.x * f1.z + f2.x * f2.z);\n"
        "            let bb12 = j_m23 * (f0.y * f0.z + f1.y * f1.z + f2.y * f2.z);\n"
        "            let tr3 = (bb00 + bb11 + bb22) * 0.33333334;\n"
        "            let g_eff = m0.z * stiff_s * (1.0 - melt_f);\n"
        "            let t00 = p_iso + g_eff * (bb00 - tr3);\n"
        "            let t11 = p_iso + g_eff * (bb11 - tr3);\n"
        "            let t22 = p_iso + g_eff * (bb22 - tr3);\n"
        "            let t01 = g_eff * bb01;\n"
        "            let t02 = g_eff * bb02;\n"
        "            let t12 = g_eff * bb12;\n"
        "            let coeff = -4.0 * params.dom_min_lo.w * params.dom_min_lo.w * dt_ds.x * vol0;\n"
        "            let dx_i = (f32(gx) - (f32(cx) + rx.x)) * dx;\n"
        "            let dy_i = (f32(gy) - (f32(cy) + ry.x)) * dx;\n"
        "            let dz_i = (f32(gz) - (f32(cz) + rz.x)) * dx;\n"
        "            let fx_p = coeff * (t00 * dx_i + t01 * dy_i + t02 * dz_i);\n"
        "            let fy_p = coeff * (t01 * dx_i + t11 * dy_i + t12 * dz_i);\n"
        "            let fz_p = coeff * (t02 * dx_i + t12 * dy_i + t22 * dz_i);\n"
        "            Fx_ds = ds_add(Fx_ds, ds_mul(w, ds_from_f32(fx_p)));\n"
        "            Fy_ds = ds_add(Fy_ds, ds_mul(w, ds_from_f32(fy_p)));\n"
        "            Fz_ds = ds_add(Fz_ds, ds_mul(w, ds_from_f32(fz_p)));\n"
        "          }\n"
        "        }\n"
        "      }\n"
        "    }\n"
        "  }\n"
        "  let nc = params.node_count;\n"
        "  grid_p2g[nid] = vec4<f32>(M_ds.x, M_ds.y, Px_ds.x, Px_ds.y);\n"
        "  grid_p2g[nc + nid] = vec4<f32>(Py_ds.x, Py_ds.y, Pz_ds.x, Pz_ds.y);\n"
        "  grid_p2g[2u * nc + nid] = vec4<f32>(KE_ds.x, KE_ds.y, G_ds.x, G_ds.y);\n"
        "  grid_p2g[3u * nc + nid] = vec4<f32>(GT_ds.x, GT_ds.y, Fx_ds.x, Fx_ds.y);\n"
        "  grid_p2g[4u * nc + nid] = vec4<f32>(Fy_ds.x, Fy_ds.y, Fz_ds.x, Fz_ds.y);\n"
        "}\n"
    );

    /* Module 9: sf64_grid_update (antisymmetric conservative thermal flux + 1st-law dissipation) */
    abuf_fmt(out,
        "// === MODULE: sf64_grid_update ===\n"
        "@group(0) @binding(1) var<storage, read> grid_p2g: array<vec4<f32>>;\n"
        "@group(0) @binding(2) var<storage, read_write> grid_out: array<vec4<f32>>;\n"
        "fn node_temp_ds(id: u32, nc: u32) -> vec2<f32> {\n"
        "  let g_vec = grid_p2g[2u * nc + id];\n"
        "  let gt_vec = grid_p2g[3u * nc + id];\n"
        "  return ds_div(vec2<f32>(gt_vec.x, gt_vec.y), vec2<f32>(g_vec.z, g_vec.w));\n"
        "}\n"
        "@compute @workgroup_size(%u)\n"
        "fn sf64_grid_update(@builtin(global_invocation_id) gid: vec3<u32>) {\n"
        "  let nid = gid.x;\n"
        "  let nc = params.node_count;\n"
        "  if (nid >= nc) { return; }\n"
        "  let nx = params.nx; let ny = params.ny; let nz = params.nz;\n"
        "  let gx = nid %% nx;\n"
        "  let gy = (nid / nx) %% ny;\n"
        "  let gz = nid / (nx * ny);\n"
        "  let g0 = grid_p2g[nid];\n"
        "  let g1 = grid_p2g[nc + nid];\n"
        "  let g2 = grid_p2g[2u * nc + nid];\n"
        "  let g3 = grid_p2g[3u * nc + nid];\n"
        "  let g4 = grid_p2g[4u * nc + nid];\n"
        "  let M_ds = vec2<f32>(g0.x, g0.y);\n"
        "  if (M_ds.x <= 1.0e-30) {\n"
        "    grid_out[nid] = vec4<f32>(0.0);\n"
        "    grid_out[nc + nid] = vec4<f32>(0.0);\n"
        "    grid_out[2u * nc + nid] = vec4<f32>(0.0);\n"
        "    return;\n"
        "  }\n"
        "  let ds_zero = vec2<f32>(0.0, 0.0);\n"
        "  let vx0 = ds_div(vec2<f32>(g0.z, g0.w), M_ds);\n"
        "  let vy0 = ds_div(vec2<f32>(g1.x, g1.y), M_ds);\n"
        "  let vz0 = ds_div(vec2<f32>(g1.z, g1.w), M_ds);\n"
        "  // Compute inelastic P2G velocity-averaging dissipation BEFORE conservative stress/body forces\n"
        "  let v2_pre_half = ds_mul(vec2<f32>(0.5, 0.0), ds_add(ds_add(ds_mul(vx0, vx0), ds_mul(vy0, vy0)), ds_mul(vz0, vz0)));\n"
        "  let KE_in = vec2<f32>(g2.x, g2.y);\n"
        "  let KE_grid_before_forces = ds_mul(M_ds, v2_pre_half);\n"
        "  let D_p2g = ds_max(ds_sub(KE_in, KE_grid_before_forces), ds_zero);\n"
        "  // Apply conservative elastic stress impulses and conservative body force (gravity)\n"
        "  var vx = ds_add(vx0, ds_div(vec2<f32>(g3.z, g3.w), M_ds));\n"
        "  var vy = ds_add(vy0, ds_div(vec2<f32>(g4.x, g4.y), M_ds));\n"
        "  var vz = ds_add(vz0, ds_div(vec2<f32>(g4.z, g4.w), M_ds));\n"
        "  let grav = params.dt_ds.z;\n"
        "  if (grav != 0.0) {\n"
        "    vy = ds_add(vy, ds_mul(ds_from_f32(grav), vec2<f32>(params.dt_ds.x, params.dt_ds.y)));\n"
        "  }\n"
        "  let v2_before_bc = ds_mul(vec2<f32>(0.5, 0.0), ds_add(ds_add(ds_mul(vx, vx), ds_mul(vy, vy)), ds_mul(vz, vz)));\n"
        "  let pad = u32(max(1.0, params.extra.y));\n"
        "  if ((gx < pad && vx.x < 0.0) || (gx >= nx - pad && vx.x > 0.0)) { vx = ds_zero; }\n"
        "  if ((gy < pad && vy.x < 0.0) || (gy >= ny - pad && vy.x > 0.0)) { vy = ds_zero; }\n"
        "  if ((gz < pad && vz.x < 0.0) || (gz >= nz - pad && vz.x > 0.0)) { vz = ds_zero; }\n"
        "  let v2_half = ds_mul(vec2<f32>(0.5, 0.0), ds_add(ds_add(ds_mul(vx, vx), ds_mul(vy, vy)), ds_mul(vz, vz)));\n"
        "  let D_wall = ds_max(ds_mul(M_ds, ds_sub(v2_before_bc, v2_half)), ds_zero);\n"
        "  let D_node = ds_add(D_p2g, D_wall);\n"
        "  let D_over_M = ds_div(D_node, M_ds);\n"
        "  let G_i = vec2<f32>(g2.z, g2.w);\n"
        "  let GT_i = vec2<f32>(g3.x, g3.y);\n"
        "  var T_eff = vec2<f32>(0.0, 0.0);\n"
        "  if (G_i.x > 1.0e-30) {\n"
        "    let T_i = ds_div(GT_i, G_i);\n"
        "    var Q_net = vec2<f32>(0.0, 0.0);\n"
        "    if ((params.flags & 8u) != 0u) {\n"
        "      let c_diff = ds_from_f32(min(0.08, max(0.0, params.dt_ds.w)));\n"
        "      let dirs = array<vec3<i32>, 6>(\n"
        "        vec3<i32>(-1,0,0), vec3<i32>(1,0,0),\n"
        "        vec3<i32>(0,-1,0), vec3<i32>(0,1,0),\n"
        "        vec3<i32>(0,0,-1), vec3<i32>(0,0,1)\n"
        "      );\n"
        "      for (var d = 0u; d < 6u; d = d + 1u) {\n"
        "        let nx_i = i32(gx) + dirs[d].x;\n"
        "        let ny_i = i32(gy) + dirs[d].y;\n"
        "        let nz_i = i32(gz) + dirs[d].z;\n"
        "        if (nx_i < 0 || nx_i >= i32(nx) || ny_i < 0 || ny_i >= i32(ny) || nz_i < 0 || nz_i >= i32(nz)) { continue; }\n"
        "        let jid = u32(nx_i) + u32(ny_i) * nx + u32(nz_i) * nx * ny;\n"
        "        let G_j = vec2<f32>(grid_p2g[2u * nc + jid].z, grid_p2g[2u * nc + jid].w);\n"
        "        if (G_j.x <= 1.0e-30) { continue; }\n"
        "        let K_ij = ds_mul(ds_min(G_i, G_j), c_diff);\n"
        "        let T_j = node_temp_ds(jid, nc);\n"
        "        Q_net = ds_add(Q_net, ds_mul(K_ij, ds_sub(T_j, T_i)));\n"
        "      }\n"
        "    }\n"
        "    T_eff = ds_div(ds_add(GT_i, Q_net), G_i);\n"
        "  }\n"
        "  grid_out[nid] = vec4<f32>(vx.x, vx.y, vy.x, vy.y);\n"
        "  grid_out[nc + nid] = vec4<f32>(vz.x, vz.y, D_over_M.x, D_over_M.y);\n"
        "  grid_out[2u * nc + nid] = vec4<f32>(T_eff.x, T_eff.y, v2_half.x, v2_half.y);\n"
        "}\n", wg
    );

    /* Module 10: sf64_g2p_advect (full-state pos_hi/lo, vel_hi/lo, h_hi/lo, F_hi/lo[9]) */
    abuf_fmt(out,
        "// === MODULE: sf64_g2p_advect ===\n"
        "@group(0) @binding(1) var<storage, read> mat_table: array<vec4<f32>>;\n"
        "@group(0) @binding(2) var<storage, read> grid_out: array<vec4<f32>>;\n"
        "@group(0) @binding(3) var<storage, read_write> p_soa: array<vec4<f32>>;\n"
        "@compute @workgroup_size(%u)\n"
        "fn sf64_g2p_advect(@builtin(global_invocation_id) gid: vec3<u32>) {\n"
        "  let pi = gid.x;\n"
        "  let cap = params.cap;\n"
        "  if (pi >= cap) { return; }\n"
        "  let ph = p_soa[pi];\n"
        "  let pl = p_soa[cap + pi];\n"
        "  let vh = p_soa[2u * cap + pi];\n"
        "  let vl = p_soa[3u * cap + pi];\n"
        "  let m_ds = vec2<f32>(vh.w, vl.w);\n"
        "  if (m_ds.x <= 0.0) { return; }\n"
        "  let dt_ds = vec2<f32>(params.dt_ds.x, params.dt_ds.y);\n"
        "  let use_f32_base = (params.flags & 1u) != 0u;\n", wg
    );
    abuf_cat(out,
        "  let nx = params.nx; let ny = params.ny; let nz = params.nz; let nc = params.node_count;\n"
        "  let dx = params.dom_min_hi.w;\n"
        "  let dx_ds = vec2<f32>(params.dom_min_hi.w, params.extra.w);\n"
        "  let inv_dx_ds = vec2<f32>(params.dom_min_lo.w, params.extra.z);\n"
        "  let b = base_cell_from_pos_ds(ph.xyz, pl.xyz);\n"
        "  var rx: vec2<f32>; var ry: vec2<f32>; var rz: vec2<f32>;\n"
        "  if (use_f32_base) {\n"
        "    rx = ds_from_f32(clamp((ph.x - params.dom_min_hi.x) * params.dom_min_lo.w - f32(b.x), 0.5, 1.5));\n"
        "    ry = ds_from_f32(clamp((ph.y - params.dom_min_hi.y) * params.dom_min_lo.w - f32(b.y), 0.5, 1.5));\n"
        "    rz = ds_from_f32(clamp((ph.z - params.dom_min_hi.z) * params.dom_min_lo.w - f32(b.z), 0.5, 1.5));\n"
        "  } else {\n"
        "    rx = ds_sub(ds_mul(ds_sub(vec2<f32>(ph.x, pl.x), vec2<f32>(params.dom_min_hi.x, params.dom_min_lo.x)), inv_dx_ds), ds_from_f32(f32(b.x)));\n"
        "    ry = ds_sub(ds_mul(ds_sub(vec2<f32>(ph.y, pl.y), vec2<f32>(params.dom_min_hi.y, params.dom_min_lo.y)), inv_dx_ds), ds_from_f32(f32(b.y)));\n"
        "    rz = ds_sub(ds_mul(ds_sub(vec2<f32>(ph.z, pl.z), vec2<f32>(params.dom_min_hi.z, params.dom_min_lo.z)), inv_dx_ds), ds_from_f32(f32(b.z)));\n"
        "  }\n"
        "  let wx = ds_bspline_w(rx); let wy = ds_bspline_w(ry); let wz = ds_bspline_w(rz);\n"
        "  let mat_id = min(params.mat_count - 1u, u32(max(0.0, p_soa[9u * cap + pi].w)));\n"
        "  let m0 = mat_table[mat_id * 4u + 0u];\n"
        "  let m1 = mat_table[mat_id * 4u + 1u];\n"
        "  let vol0 = p_soa[8u * cap + pi].w;\n"
        "  let h_old = vec2<f32>(ph.w, pl.w);\n"
        "  let T_old = stefan_temp_ds(h_old, m0.w, m1.y, m1.z);\n"
        "  let g_raw = params.dt_ds.x * (6.0 * m1.x * vol0 / max(1.0e-12, dx * dx));\n"
        "  let gamma_ds = ds_from_f32(min(g_raw, 0.45 * m_ds.x * m0.w));\n"
        "  var vx_new = vec2<f32>(0.0, 0.0); var vy_new = vec2<f32>(0.0, 0.0); var vz_new = vec2<f32>(0.0, 0.0);\n"
        "  var dh_node = vec2<f32>(0.0, 0.0); var v2_grid = vec2<f32>(0.0, 0.0); var dT_sum = vec2<f32>(0.0, 0.0);\n"
        "  var c0_hi = vec3<f32>(0.0); var c1_hi = vec3<f32>(0.0); var c2_hi = vec3<f32>(0.0);\n"
        "  var c0_lo = vec3<f32>(0.0); var c1_lo = vec3<f32>(0.0); var c2_lo = vec3<f32>(0.0);\n"
        "  let apic_fac = ds_mul(vec2<f32>(4.0, 0.0), ds_mul(inv_dx_ds, inv_dx_ds));\n"
    );
    abuf_cat(out,
        "  for (var oz = 0; oz <= 2; oz = oz + 1) {\n"
        "    for (var oy = 0; oy <= 2; oy = oy + 1) {\n"
        "      for (var ox = 0; ox <= 2; ox = ox + 1) {\n"
        "        let nid = u32(b.x + ox) + u32(b.y + oy) * nx + u32(b.z + oz) * nx * ny;\n"
        "        let w = ds_mul(ds_mul(wx[ox], wy[oy]), wz[oz]);\n"
        "        let go0 = grid_out[nid];\n"
        "        let go1 = grid_out[nc + nid];\n"
        "        let go2 = grid_out[2u * nc + nid];\n"
        "        let vnx = vec2<f32>(go0.x, go0.y);\n"
        "        let vny = vec2<f32>(go0.z, go0.w);\n"
        "        let vnz = vec2<f32>(go1.x, go1.y);\n"
        "        vx_new = ds_add(vx_new, ds_mul(w, vnx));\n"
        "        vy_new = ds_add(vy_new, ds_mul(w, vny));\n"
        "        vz_new = ds_add(vz_new, ds_mul(w, vnz));\n"
        "        dh_node = ds_add(dh_node, ds_mul(w, vec2<f32>(go1.z, go1.w)));\n"
        "        v2_grid = ds_add(v2_grid, ds_mul(w, vec2<f32>(go2.z, go2.w)));\n"
        "        dT_sum = ds_add(dT_sum, ds_mul(w, ds_sub(vec2<f32>(go2.x, go2.y), T_old)));\n"
        "        let dpx = ds_mul(ds_sub(ds_from_f32(f32(ox)), rx), dx_ds);\n"
        "        let dpy = ds_mul(ds_sub(ds_from_f32(f32(oy)), ry), dx_ds);\n"
        "        let dpz = ds_mul(ds_sub(ds_from_f32(f32(oz)), rz), dx_ds);\n"
        "        let ws = ds_mul(w, apic_fac);\n"
        "        let wx_x = ds_mul(ws, dpx); let wx_y = ds_mul(ws, dpy); let wx_z = ds_mul(ws, dpz);\n"
        "        let t00 = ds_add(vec2<f32>(c0_hi.x, c0_lo.x), ds_mul(vnx, wx_x)); c0_hi.x = t00.x; c0_lo.x = t00.y;\n"
        "        let t10 = ds_add(vec2<f32>(c0_hi.y, c0_lo.y), ds_mul(vny, wx_x)); c0_hi.y = t10.x; c0_lo.y = t10.y;\n"
        "        let t20 = ds_add(vec2<f32>(c0_hi.z, c0_lo.z), ds_mul(vnz, wx_x)); c0_hi.z = t20.x; c0_lo.z = t20.y;\n"
        "        let t01 = ds_add(vec2<f32>(c1_hi.x, c1_lo.x), ds_mul(vnx, wx_y)); c1_hi.x = t01.x; c1_lo.x = t01.y;\n"
        "        let t11 = ds_add(vec2<f32>(c1_hi.y, c1_lo.y), ds_mul(vny, wx_y)); c1_hi.y = t11.x; c1_lo.y = t11.y;\n"
        "        let t21 = ds_add(vec2<f32>(c1_hi.z, c1_lo.z), ds_mul(vnz, wx_y)); c1_hi.z = t21.x; c1_lo.z = t21.y;\n"
        "        let t02 = ds_add(vec2<f32>(c2_hi.x, c2_lo.x), ds_mul(vnx, wx_z)); c2_hi.x = t02.x; c2_lo.x = t02.y;\n"
        "        let t12 = ds_add(vec2<f32>(c2_hi.y, c2_lo.y), ds_mul(vny, wx_z)); c2_hi.y = t12.x; c2_lo.y = t12.y;\n"
        "        let t22 = ds_add(vec2<f32>(c2_hi.z, c2_lo.z), ds_mul(vnz, wx_z)); c2_hi.z = t22.x; c2_lo.z = t22.y;\n"
        "      }\n"
        "    }\n"
        "  }\n"
    );
    abuf_cat(out,
        "  if (use_f32_base) {\n"
        "    // Standard single-precision f32 baseline path after full P2G->Grid->G2P\n"
        "    let p_f32_x = ds_fence(ph.x + ds_fence(vx_new.x * params.dt_ds.x));\n"
        "    let p_f32_y = ds_fence(ph.y + ds_fence(vy_new.x * params.dt_ds.x));\n"
        "    let p_f32_z = ds_fence(ph.z + ds_fence(vz_new.x * params.dt_ds.x));\n"
        "    p_soa[pi] = vec4<f32>(p_f32_x, p_f32_y, p_f32_z, ph.w);\n"
        "    p_soa[cap + pi] = vec4<f32>(0.0, 0.0, 0.0, 0.0);\n"
        "    p_soa[2u * cap + pi] = vec4<f32>(vx_new.x, vy_new.x, vz_new.x, m_ds.x);\n"
        "    p_soa[3u * cap + pi] = vec4<f32>(0.0, 0.0, 0.0, 0.0);\n"
        "    return;\n"
        "  }\n"
        "  var h_new = h_old;\n"
        "  if ((params.flags & 4u) != 0u) {\n"
        "    let dh_cond = ds_div(ds_mul(gamma_ds, dT_sum), m_ds);\n"
        "    let v2_new_half = ds_mul(vec2<f32>(0.5, 0.0), ds_add(ds_add(ds_mul(vx_new, vx_new), ds_mul(vy_new, vy_new)), ds_mul(vz_new, vz_new)));\n"
        "    let dh_g2p = ds_max(ds_sub(v2_grid, v2_new_half), vec2<f32>(0.0, 0.0));\n"
        "    h_new = ds_add(h_old, ds_add(dh_cond, ds_add(dh_node, dh_g2p)));\n"
        "  }\n"
        "  let pad_f = max(1.0, params.extra.y);\n"
        "  let pad_dx = ds_mul(ds_from_f32(pad_f), dx_ds);\n"
        "  let dom_x0 = vec2<f32>(params.dom_min_hi.x, params.dom_min_lo.x);\n"
        "  let dom_y0 = vec2<f32>(params.dom_min_hi.y, params.dom_min_lo.y);\n"
        "  let dom_z0 = vec2<f32>(params.dom_min_hi.z, params.dom_min_lo.z);\n"
        "  let min_x = ds_add(dom_x0, pad_dx);\n"
        "  let max_x = ds_add(dom_x0, ds_mul(ds_from_f32(f32(nx) - pad_f), dx_ds));\n"
        "  let min_y = ds_add(dom_y0, pad_dx);\n"
        "  let max_y = ds_add(dom_y0, ds_mul(ds_from_f32(f32(ny) - pad_f), dx_ds));\n"
        "  let min_z = ds_add(dom_z0, pad_dx);\n"
        "  let max_z = ds_add(dom_z0, ds_mul(ds_from_f32(f32(nz) - pad_f), dx_ds));\n"
        "  let px_new = ds_min(ds_max(ds_add(vec2<f32>(ph.x, pl.x), ds_mul(vx_new, dt_ds)), min_x), max_x);\n"
        "  let py_new = ds_min(ds_max(ds_add(vec2<f32>(ph.y, pl.y), ds_mul(vy_new, dt_ds)), min_y), max_y);\n"
        "  let pz_new = ds_min(ds_max(ds_add(vec2<f32>(ph.z, pl.z), ds_mul(vz_new, dt_ds)), min_z), max_z);\n"
        "  // Update full 3x3 deformation gradient F_hi[9], F_lo[9] in double-single: F_new = (I + dt*C) * F_old\n"
        "  let F_old = DsMat3(\n"
        "    p_soa[4u * cap + pi].xyz, p_soa[5u * cap + pi].xyz, p_soa[6u * cap + pi].xyz,\n"
        "    p_soa[7u * cap + pi].xyz, p_soa[8u * cap + pi].xyz, p_soa[9u * cap + pi].xyz\n"
        "  );\n"
        "  let i00 = ds_add(vec2<f32>(1.0, 0.0), ds_mul(dt_ds, vec2<f32>(c0_hi.x, c0_lo.x)));\n"
        "  let i10 = ds_mul(dt_ds, vec2<f32>(c0_hi.y, c0_lo.y));\n"
        "  let i20 = ds_mul(dt_ds, vec2<f32>(c0_hi.z, c0_lo.z));\n"
        "  let i01 = ds_mul(dt_ds, vec2<f32>(c1_hi.x, c1_lo.x));\n"
        "  let i11 = ds_add(vec2<f32>(1.0, 0.0), ds_mul(dt_ds, vec2<f32>(c1_hi.y, c1_lo.y)));\n"
        "  let i21 = ds_mul(dt_ds, vec2<f32>(c1_hi.z, c1_lo.z));\n"
        "  let i02 = ds_mul(dt_ds, vec2<f32>(c2_hi.x, c2_lo.x));\n"
        "  let i12 = ds_mul(dt_ds, vec2<f32>(c2_hi.y, c2_lo.y));\n"
        "  let i22 = ds_add(vec2<f32>(1.0, 0.0), ds_mul(dt_ds, vec2<f32>(c2_hi.z, c2_lo.z)));\n"
        "  let inc = DsMat3(\n"
        "    vec3<f32>(i00.x, i10.x, i20.x), vec3<f32>(i01.x, i11.x, i21.x), vec3<f32>(i02.x, i12.x, i22.x),\n"
        "    vec3<f32>(i00.y, i10.y, i20.y), vec3<f32>(i01.y, i11.y, i21.y), vec3<f32>(i02.y, i12.y, i22.y)\n"
        "  );\n"
        "  let F_new = ds_m3_mul(inc, F_old);\n"
        "  let J_ds = ds_m3_det(F_new);\n"
        "  let h_sol = m0.w * m1.y;\n"
        "  let melt_f = eshkol_stefan_melt_fraction(h_new.x + h_new.y, h_sol, max(1.0, m1.z));\n"
        "  let T_new = eshkol_stefan_enthalpy_to_temp(h_new.x + h_new.y, m0.w, m1.y, m1.z);\n"
        "  p_soa[pi] = vec4<f32>(px_new.x, py_new.x, pz_new.x, h_new.x);\n"
        "  p_soa[cap + pi] = vec4<f32>(px_new.y, py_new.y, pz_new.y, h_new.y);\n"
        "  p_soa[2u * cap + pi] = vec4<f32>(vx_new.x, vy_new.x, vz_new.x, m_ds.x);\n"
        "  p_soa[3u * cap + pi] = vec4<f32>(vx_new.y, vy_new.y, vz_new.y, m_ds.y);\n"
        "  p_soa[4u * cap + pi] = vec4<f32>(F_new.hi0, J_ds.x);\n"
        "  p_soa[5u * cap + pi] = vec4<f32>(F_new.hi1, J_ds.y);\n"
        "  p_soa[6u * cap + pi] = vec4<f32>(F_new.hi2, melt_f);\n"
        "  p_soa[7u * cap + pi] = vec4<f32>(F_new.lo0, T_new);\n"
        "  p_soa[8u * cap + pi] = vec4<f32>(F_new.lo1, vol0);\n"
        "  p_soa[9u * cap + pi] = vec4<f32>(F_new.lo2, p_soa[9u * cap + pi].w);\n"
        "}\n"
    );

    return out->oom ? EWGSL_ERR_ALLOC : EWGSL_OK;
}

/* ============================================================================
 * Upgrade B: Eshkol-Compiled 1-Pass Coalesced Implicit Thermal PCG WGSL Suite
 * Solves (M_th + dt * L_th) T^{n+1} = M_th T^n + dt * Q_src with zero Fo clamp
 * ========================================================================== */

EshkolWgslStatus eshkol_emit_implicit_thermal_pcg_wgsl(
    const EshkolMpmAdvancedSpec* spec,
    EshkolWgslBuf* out
) {
    if (!spec || !out || !spec->thermal_face_cond_expr || !spec->fourier_number_expr) {
        return EWGSL_ERR_INVALID_ARG;
    }

    abuf_cat(out,
        "// ============================================================================\n"
        "// ULG 2.0 Step 4B — 1-Pass Coalesced Matrix-Free Implicit Thermal PCG\n"
        "// Solves (M_th + dt * L_th) T^{n+1} = M_th T^n + dt * Q_src (NO Fo <= 0.20 clamp)\n"
        "// Emitted from pure Eshkol laws via eshkol_emit_implicit_thermal_pcg_wgsl\n"
        "// ============================================================================\n"
        "struct ThermalPcgParams {\n"
        "  nx: u32,\n"
        "  ny: u32,\n"
        "  nz: u32,\n"
        "  node_count: u32,\n"
        "  num_wg: u32,\n"
        "  ds_zero_mask: u32,\n"
        "  max_iters: u32,\n"
        "  flags: u32,\n"
        "  dx: f32,\n"
        "  dy: f32,\n"
        "  dz: f32,\n"
        "  dt: f32,\n"
        "  tol_sq: f32,\n"
        "  pad0: f32,\n"
        "  pad1: f32,\n"
        "  pad2: f32,\n"
        "};\n"
        "@group(0) @binding(0) var<uniform> params: ThermalPcgParams;\n"
    );

    emit_ds_math_prelude(out);

    abuf_cat(out, "fn eshkol_implicit_thermal_face_cond(k_a: f32, k_b: f32, dx: f32) -> f32 {\n  return ");
    EshkolWgslStatus st = eshkol_wgsl_emit_expr(spec->thermal_face_cond_expr, NULL, out);
    if (st != EWGSL_OK) return st;
    abuf_cat(out, ";\n}\n");

    abuf_cat(out, "fn eshkol_implicit_fourier_number(k_th: f32, rho0: f32, cp_mat: f32, dt: f32, dx: f32) -> f32 {\n  return ");
    st = eshkol_wgsl_emit_expr(spec->fourier_number_expr, NULL, out);
    if (st != EWGSL_OK) return st;
    abuf_cat(out, ";\n}\n");

    abuf_cat(out,
        "fn face_cond_aniso(k_a: f32, k_b: f32, area_over_dist: f32) -> f32 {\n"
        "  if (k_a <= 0.0 || k_b <= 0.0) { return 0.0; }\n"
        "  return eshkol_implicit_thermal_face_cond(k_a, k_b, area_over_dist);\n"
        "}\n"
    );

    /* Module 1: pcg_init */
    abuf_cat(out,
        "// === MODULE: pcg_init ===\n"
        "@group(0) @binding(1) var<storage, read_write> cell_props: array<vec4<f32>>;\n"
        "@group(0) @binding(2) var<storage, read_write> pcg_vecs: array<vec4<f32>>;\n"
        "@group(0) @binding(3) var<storage, read_write> partials: array<vec4<f32>>;\n"
        "var<workgroup> sh_rz: array<vec2<f32>, 256>;\n"
        "var<workgroup> sh_bb: array<vec2<f32>, 256>;\n"
        "var<workgroup> sh_rr: array<vec2<f32>, 256>;\n"
        "@compute @workgroup_size(256)\n"
        "fn pcg_init(@builtin(global_invocation_id) gid: vec3<u32>,\n"
        "            @builtin(local_invocation_id) lid: vec3<u32>,\n"
        "            @builtin(workgroup_id) wid: vec3<u32>) {\n"
        "  let idx = gid.x;\n"
        "  let tid = lid.x;\n"
        "  let nc = params.node_count;\n"
        "  var rz_local = vec2<f32>(0.0, 0.0);\n"
        "  var bb_local = vec2<f32>(0.0, 0.0);\n"
        "  var rr_local = vec2<f32>(0.0, 0.0);\n"
        "  if (idx < nc) {\n"
        "    let nx = params.nx; let ny = params.ny; let nz = params.nz;\n"
        "    let x = idx % nx; let y = (idx / nx) % ny; let z = idx / (nx * ny);\n"
        "    let prop = cell_props[idx];\n"
        "    let M_i = prop.x; let k_i = prop.y; let Q_i = prop.z;\n"
        "    let T0_v = pcg_vecs[idx];\n"
        "    let T_i = vec2<f32>(T0_v.x, T0_v.y);\n"
        "    if (M_i > 1.0e-30) {\n"
        "      let dt_ds = ds_from_f32(params.dt);\n"
        "      let M_ds = ds_from_f32(M_i);\n"
        "      let b_ds = ds_add(ds_mul(M_ds, T_i), ds_mul(dt_ds, ds_from_f32(Q_i)));\n"
        "      var diag_g = vec2<f32>(0.0, 0.0);\n"
        "      var lap_T = vec2<f32>(0.0, 0.0);\n"
        "      let aod_x = (params.dy * params.dz) / max(1.0e-12, params.dx);\n"
        "      let aod_y = (params.dx * params.dz) / max(1.0e-12, params.dy);\n"
        "      let aod_z = (params.dx * params.dy) / max(1.0e-12, params.dz);\n"
        "      if (x > 0u) {\n"
        "        let j = idx - 1u; let pj = cell_props[j];\n"
        "        if (pj.x > 1.0e-30) {\n"
        "          let g = ds_from_f32(face_cond_aniso(k_i, pj.y, aod_x));\n"
        "          let Tj = vec2<f32>(pcg_vecs[j].x, pcg_vecs[j].y);\n"
        "          diag_g = ds_add(diag_g, g); lap_T = ds_add(lap_T, ds_mul(g, ds_sub(T_i, Tj)));\n"
        "        }\n"
        "      }\n"
        "      if (x + 1u < nx) {\n"
        "        let j = idx + 1u; let pj = cell_props[j];\n"
        "        if (pj.x > 1.0e-30) {\n"
        "          let g = ds_from_f32(face_cond_aniso(k_i, pj.y, aod_x));\n"
        "          let Tj = vec2<f32>(pcg_vecs[j].x, pcg_vecs[j].y);\n"
        "          diag_g = ds_add(diag_g, g); lap_T = ds_add(lap_T, ds_mul(g, ds_sub(T_i, Tj)));\n"
        "        }\n"
        "      }\n"
        "      if (y > 0u) {\n"
        "        let j = idx - nx; let pj = cell_props[j];\n"
        "        if (pj.x > 1.0e-30) {\n"
        "          let g = ds_from_f32(face_cond_aniso(k_i, pj.y, aod_y));\n"
        "          let Tj = vec2<f32>(pcg_vecs[j].x, pcg_vecs[j].y);\n"
        "          diag_g = ds_add(diag_g, g); lap_T = ds_add(lap_T, ds_mul(g, ds_sub(T_i, Tj)));\n"
        "        }\n"
        "      }\n"
        "      if (y + 1u < ny) {\n"
        "        let j = idx + nx; let pj = cell_props[j];\n"
        "        if (pj.x > 1.0e-30) {\n"
        "          let g = ds_from_f32(face_cond_aniso(k_i, pj.y, aod_y));\n"
        "          let Tj = vec2<f32>(pcg_vecs[j].x, pcg_vecs[j].y);\n"
        "          diag_g = ds_add(diag_g, g); lap_T = ds_add(lap_T, ds_mul(g, ds_sub(T_i, Tj)));\n"
        "        }\n"
        "      }\n"
        "      if (z > 0u) {\n"
        "        let j = idx - nx * ny; let pj = cell_props[j];\n"
        "        if (pj.x > 1.0e-30) {\n"
        "          let g = ds_from_f32(face_cond_aniso(k_i, pj.y, aod_z));\n"
        "          let Tj = vec2<f32>(pcg_vecs[j].x, pcg_vecs[j].y);\n"
        "          diag_g = ds_add(diag_g, g); lap_T = ds_add(lap_T, ds_mul(g, ds_sub(T_i, Tj)));\n"
        "        }\n"
        "      }\n"
        "      if (z + 1u < nz) {\n"
        "        let j = idx + nx * ny; let pj = cell_props[j];\n"
        "        if (pj.x > 1.0e-30) {\n"
        "          let g = ds_from_f32(face_cond_aniso(k_i, pj.y, aod_z));\n"
        "          let Tj = vec2<f32>(pcg_vecs[j].x, pcg_vecs[j].y);\n"
        "          diag_g = ds_add(diag_g, g); lap_T = ds_add(lap_T, ds_mul(g, ds_sub(T_i, Tj)));\n"
        "        }\n"
        "      }\n"
        "      let D_ds = ds_add(M_ds, ds_mul(dt_ds, diag_g));\n"
        "      let Minv_ds = ds_div(vec2<f32>(1.0, 0.0), D_ds);\n"
        "      cell_props[idx] = vec4<f32>(M_i, k_i, Q_i, Minv_ds.x);\n"
        "      let r_ds = ds_sub(ds_mul(dt_ds, ds_from_f32(Q_i)), ds_mul(dt_ds, lap_T));\n"
        "      let z_ds = ds_mul(Minv_ds, r_ds);\n"
        "      pcg_vecs[idx] = vec4<f32>(T_i.x, T_i.y, r_ds.x, r_ds.y);\n"
        "      pcg_vecs[nc + idx] = vec4<f32>(z_ds.x, z_ds.y, z_ds.x, z_ds.y);\n"
        "      pcg_vecs[2u * nc + idx] = vec4<f32>(0.0, 0.0, b_ds.x, b_ds.y);\n"
        "      rz_local = ds_mul(r_ds, z_ds);\n"
        "      bb_local = ds_mul(b_ds, b_ds);\n"
        "      rr_local = ds_mul(r_ds, r_ds);\n"
        "    } else {\n"
        "      cell_props[idx] = vec4<f32>(0.0, 0.0, 0.0, 1.0);\n"
        "      pcg_vecs[idx] = vec4<f32>(T_i.x, T_i.y, 0.0, 0.0);\n"
        "      pcg_vecs[nc + idx] = vec4<f32>(0.0);\n"
        "      pcg_vecs[2u * nc + idx] = vec4<f32>(0.0);\n"
        "    }\n"
        "  }\n"
        "  sh_rz[tid] = rz_local; sh_bb[tid] = bb_local; sh_rr[tid] = rr_local;\n"
        "  workgroupBarrier();\n"
        "  for (var s = 128u; s > 0u; s = s >> 1u) {\n"
        "    if (tid < s) {\n"
        "      sh_rz[tid] = ds_add(sh_rz[tid], sh_rz[tid + s]);\n"
        "      sh_bb[tid] = ds_add(sh_bb[tid], sh_bb[tid + s]);\n"
        "      sh_rr[tid] = ds_add(sh_rr[tid], sh_rr[tid + s]);\n"
        "    }\n"
        "    workgroupBarrier();\n"
        "  }\n"
        "  if (tid == 0u) {\n"
        "    partials[wid.x] = vec4<f32>(sh_rz[0u].x, sh_rz[0u].y, sh_bb[0u].x, sh_bb[0u].y);\n"
        "    partials[params.num_wg + wid.x] = vec4<f32>(sh_rr[0u].x, sh_rr[0u].y, 0.0, 0.0);\n"
        "  }\n"
        "}\n"
    );

    /* Module 2: pcg_init_finalize */
    abuf_cat(out,
        "// === MODULE: pcg_init_finalize ===\n"
        "@group(0) @binding(1) var<storage, read> partials: array<vec4<f32>>;\n"
        "@group(0) @binding(2) var<storage, read_write> scalars: array<vec4<f32>>;\n"
        "var<workgroup> sh_a: array<vec2<f32>, 256>;\n"
        "var<workgroup> sh_b: array<vec2<f32>, 256>;\n"
        "var<workgroup> sh_c: array<vec2<f32>, 256>;\n"
        "@compute @workgroup_size(256)\n"
        "fn pcg_init_finalize(@builtin(local_invocation_id) lid: vec3<u32>) {\n"
        "  let tid = lid.x;\n"
        "  var rz = vec2<f32>(0.0, 0.0); var bb = vec2<f32>(0.0, 0.0); var rr = vec2<f32>(0.0, 0.0);\n"
        "  for (var i = tid; i < params.num_wg; i = i + 256u) {\n"
        "    let v0 = partials[i];\n"
        "    let v1 = partials[params.num_wg + i];\n"
        "    rz = ds_add(rz, vec2<f32>(v0.x, v0.y));\n"
        "    bb = ds_add(bb, vec2<f32>(v0.z, v0.w));\n"
        "    rr = ds_add(rr, vec2<f32>(v1.x, v1.y));\n"
        "  }\n"
        "  sh_a[tid] = rz; sh_b[tid] = bb; sh_c[tid] = rr;\n"
        "  workgroupBarrier();\n"
        "  for (var s = 128u; s > 0u; s = s >> 1u) {\n"
        "    if (tid < s) {\n"
        "      sh_a[tid] = ds_add(sh_a[tid], sh_a[tid + s]);\n"
        "      sh_b[tid] = ds_add(sh_b[tid], sh_b[tid + s]);\n"
        "      sh_c[tid] = ds_add(sh_c[tid], sh_c[tid + s]);\n"
        "    }\n"
        "    workgroupBarrier();\n"
        "  }\n"
        "  if (tid == 0u) {\n"
        "    let bb_scale = max(sh_b[0u].x, 1.0e-30);\n"
        "    let rz_scale = max(sh_a[0u].x, 1.0e-30);\n"
        "    let conv = select(0.0, 1.0, sh_c[0u].x <= params.tol_sq * bb_scale || sh_a[0u].x <= 1.0e-30 * rz_scale);\n"
        "    scalars[0u] = vec4<f32>(sh_a[0u].x, sh_a[0u].y, 0.0, 0.0);\n"
        "    scalars[1u] = vec4<f32>(0.0, 0.0, sh_b[0u].x, sh_b[0u].y);\n"
        "    scalars[2u] = vec4<f32>(sh_c[0u].x, sh_c[0u].y, sh_c[0u].x, sh_c[0u].y);\n"
        "    scalars[3u] = vec4<f32>(0.0, conv, 0.0, 0.0);\n"
        "    scalars[4u] = vec4<f32>(sh_a[0u].x, sh_a[0u].y, bb_scale, rz_scale);\n"
        "  }\n"
        "}\n"
    );

    /* Module 3: pcg_spmv_dot (1-pass coalesced matrix-free SpMV + fused p.Ap reduction) */
    abuf_cat(out,
        "// === MODULE: pcg_spmv_dot ===\n"
        "@group(0) @binding(1) var<storage, read> cell_props: array<vec4<f32>>;\n"
        "@group(0) @binding(2) var<storage, read_write> pcg_vecs: array<vec4<f32>>;\n"
        "@group(0) @binding(3) var<storage, read_write> partials: array<vec4<f32>>;\n"
        "@group(0) @binding(4) var<storage, read> scalars: array<vec4<f32>>;\n"
        "var<workgroup> sh_pap: array<vec2<f32>, 256>;\n"
        "var<workgroup> sh_spmv_conv: u32;\n"
        "@compute @workgroup_size(256)\n"
        "fn pcg_spmv_dot(@builtin(global_invocation_id) gid: vec3<u32>,\n"
        "                @builtin(local_invocation_id) lid: vec3<u32>,\n"
        "                @builtin(workgroup_id) wid: vec3<u32>) {\n"
        "  if (lid.x == 0u) {\n"
        "    sh_spmv_conv = select(0u, 1u, scalars[3u].y >= 0.5);\n"
        "  }\n"
        "  if (workgroupUniformLoad(&sh_spmv_conv) != 0u) { return; }\n"
        "  let idx = gid.x;\n"
        "  let tid = lid.x;\n"
        "  let nc = params.node_count;\n"
        "  var pap_local = vec2<f32>(0.0, 0.0);\n"
        "  if (idx < nc) {\n"
        "    let prop = cell_props[idx];\n"
        "    let M_i = prop.x; let k_i = prop.y;\n"
        "    let p_vec = pcg_vecs[nc + idx];\n"
        "    let p_i = vec2<f32>(p_vec.x, p_vec.y);\n"
        "    let b_vec = pcg_vecs[2u * nc + idx];\n"
        "    if (M_i > 1.0e-30) {\n"
        "      let nx = params.nx; let ny = params.ny; let nz = params.nz;\n"
        "      let x = idx % nx; let y = (idx / nx) % ny; let z = idx / (nx * ny);\n"
        "      let dt_ds = ds_from_f32(params.dt);\n"
        "      var lap_p = vec2<f32>(0.0, 0.0);\n"
        "      let aod_x = (params.dy * params.dz) / max(1.0e-12, params.dx);\n"
        "      let aod_y = (params.dx * params.dz) / max(1.0e-12, params.dy);\n"
        "      let aod_z = (params.dx * params.dy) / max(1.0e-12, params.dz);\n"
        "      if (x > 0u) {\n"
        "        let j = idx - 1u; let pj = cell_props[j];\n"
        "        if (pj.x > 1.0e-30) {\n"
        "          let g = ds_from_f32(face_cond_aniso(k_i, pj.y, aod_x));\n"
        "          let p_j = vec2<f32>(pcg_vecs[nc + j].x, pcg_vecs[nc + j].y);\n"
        "          lap_p = ds_add(lap_p, ds_mul(g, ds_sub(p_i, p_j)));\n"
        "        }\n"
        "      }\n"
        "      if (x + 1u < nx) {\n"
        "        let j = idx + 1u; let pj = cell_props[j];\n"
        "        if (pj.x > 1.0e-30) {\n"
        "          let g = ds_from_f32(face_cond_aniso(k_i, pj.y, aod_x));\n"
        "          let p_j = vec2<f32>(pcg_vecs[nc + j].x, pcg_vecs[nc + j].y);\n"
        "          lap_p = ds_add(lap_p, ds_mul(g, ds_sub(p_i, p_j)));\n"
        "        }\n"
        "      }\n"
        "      if (y > 0u) {\n"
        "        let j = idx - nx; let pj = cell_props[j];\n"
        "        if (pj.x > 1.0e-30) {\n"
        "          let g = ds_from_f32(face_cond_aniso(k_i, pj.y, aod_y));\n"
        "          let p_j = vec2<f32>(pcg_vecs[nc + j].x, pcg_vecs[nc + j].y);\n"
        "          lap_p = ds_add(lap_p, ds_mul(g, ds_sub(p_i, p_j)));\n"
        "        }\n"
        "      }\n"
        "      if (y + 1u < ny) {\n"
        "        let j = idx + nx; let pj = cell_props[j];\n"
        "        if (pj.x > 1.0e-30) {\n"
        "          let g = ds_from_f32(face_cond_aniso(k_i, pj.y, aod_y));\n"
        "          let p_j = vec2<f32>(pcg_vecs[nc + j].x, pcg_vecs[nc + j].y);\n"
        "          lap_p = ds_add(lap_p, ds_mul(g, ds_sub(p_i, p_j)));\n"
        "        }\n"
        "      }\n"
        "      if (z > 0u) {\n"
        "        let j = idx - nx * ny; let pj = cell_props[j];\n"
        "        if (pj.x > 1.0e-30) {\n"
        "          let g = ds_from_f32(face_cond_aniso(k_i, pj.y, aod_z));\n"
        "          let p_j = vec2<f32>(pcg_vecs[nc + j].x, pcg_vecs[nc + j].y);\n"
        "          lap_p = ds_add(lap_p, ds_mul(g, ds_sub(p_i, p_j)));\n"
        "        }\n"
        "      }\n"
        "      if (z + 1u < nz) {\n"
        "        let j = idx + nx * ny; let pj = cell_props[j];\n"
        "        if (pj.x > 1.0e-30) {\n"
        "          let g = ds_from_f32(face_cond_aniso(k_i, pj.y, aod_z));\n"
        "          let p_j = vec2<f32>(pcg_vecs[nc + j].x, pcg_vecs[nc + j].y);\n"
        "          lap_p = ds_add(lap_p, ds_mul(g, ds_sub(p_i, p_j)));\n"
        "        }\n"
        "      }\n"
        "      let Ap_ds = ds_add(ds_mul(ds_from_f32(M_i), p_i), ds_mul(dt_ds, lap_p));\n"
        "      pcg_vecs[2u * nc + idx] = vec4<f32>(Ap_ds.x, Ap_ds.y, b_vec.z, b_vec.w);\n"
        "      pap_local = ds_mul(p_i, Ap_ds);\n"
        "    } else {\n"
        "      pcg_vecs[2u * nc + idx] = vec4<f32>(0.0, 0.0, b_vec.z, b_vec.w);\n"
        "    }\n"
        "  }\n"
        "  sh_pap[tid] = pap_local;\n"
        "  workgroupBarrier();\n"
        "  for (var s = 128u; s > 0u; s = s >> 1u) {\n"
        "    if (tid < s) { sh_pap[tid] = ds_add(sh_pap[tid], sh_pap[tid + s]); }\n"
        "    workgroupBarrier();\n"
        "  }\n"
        "  if (tid == 0u) {\n"
        "    partials[wid.x] = vec4<f32>(sh_pap[0u].x, sh_pap[0u].y, 0.0, 0.0);\n"
        "  }\n"
        "}\n"
    );

    /* Module 4: pcg_reduce_alpha */
    abuf_cat(out,
        "// === MODULE: pcg_reduce_alpha ===\n"
        "@group(0) @binding(1) var<storage, read> partials: array<vec4<f32>>;\n"
        "@group(0) @binding(2) var<storage, read_write> scalars: array<vec4<f32>>;\n"
        "var<workgroup> sh_red: array<vec2<f32>, 256>;\n"
        "var<workgroup> sh_alpha_conv: u32;\n"
        "@compute @workgroup_size(256)\n"
        "fn pcg_reduce_alpha(@builtin(local_invocation_id) lid: vec3<u32>) {\n"
        "  let tid = lid.x;\n"
        "  if (tid == 0u) {\n"
        "    sh_alpha_conv = select(0u, 1u, scalars[3u].y >= 0.5);\n"
        "  }\n"
        "  if (workgroupUniformLoad(&sh_alpha_conv) != 0u) { return; }\n"
        "  var acc = vec2<f32>(0.0, 0.0);\n"
        "  for (var i = tid; i < params.num_wg; i = i + 256u) {\n"
        "    let v = partials[i];\n"
        "    acc = ds_add(acc, vec2<f32>(v.x, v.y));\n"
        "  }\n"
        "  sh_red[tid] = acc;\n"
        "  workgroupBarrier();\n"
        "  for (var s = 128u; s > 0u; s = s >> 1u) {\n"
        "    if (tid < s) { sh_red[tid] = ds_add(sh_red[tid], sh_red[tid + s]); }\n"
        "    workgroupBarrier();\n"
        "  }\n"
        "  if (tid == 0u) {\n"
        "    let s0 = scalars[0u];\n"
        "    let s1 = scalars[1u];\n"
        "    let s3 = scalars[3u];\n"
        "    let s4 = scalars[4u];\n"
        "    let rz = vec2<f32>(s0.x, s0.y);\n"
        "    let pAp = sh_red[0u];\n"
        "    let bb_scale = max(s1.z, 1.0e-30);\n"
        "    let rz0_scale = max(s4.x, 1.0e-30);\n"
        "    let pap_eps = 1.0e-30 * max(rz0_scale, max(bb_scale, 1.0e-8));\n"
        "    let rz_eps = 1.0e-30 * max(rz0_scale, 1.0e-8);\n"
        "    var alpha = vec2<f32>(0.0, 0.0);\n"
        "    var conv_out = s3.y;\n"
        "    if (s3.y < 0.5) {\n"
        "      if (pAp.x > pap_eps && rz.x > rz_eps) {\n"
        "        alpha = ds_div(rz, pAp);\n"
        "      } else {\n"
        "        alpha = vec2<f32>(0.0, 0.0);\n"
        "        conv_out = 1.0;\n"
        "      }\n"
        "    }\n"
        "    scalars[0u] = vec4<f32>(rz.x, rz.y, alpha.x, alpha.y);\n"
        "    scalars[3u] = vec4<f32>(s3.x, conv_out, pAp.x, pAp.y);\n"
        "  }\n"
        "}\n"
    );

    /* Module 5: pcg_update_precond_dot */
    abuf_cat(out,
        "// === MODULE: pcg_update_precond_dot ===\n"
        "@group(0) @binding(1) var<storage, read> cell_props: array<vec4<f32>>;\n"
        "@group(0) @binding(2) var<storage, read> scalars: array<vec4<f32>>;\n"
        "@group(0) @binding(3) var<storage, read_write> pcg_vecs: array<vec4<f32>>;\n"
        "@group(0) @binding(4) var<storage, read_write> partials: array<vec4<f32>>;\n"
        "var<workgroup> sh_rz2: array<vec2<f32>, 256>;\n"
        "var<workgroup> sh_rr2: array<vec2<f32>, 256>;\n"
        "var<workgroup> sh_upd_conv: u32;\n"
        "@compute @workgroup_size(256)\n"
        "fn pcg_update_precond_dot(@builtin(global_invocation_id) gid: vec3<u32>,\n"
        "                          @builtin(local_invocation_id) lid: vec3<u32>,\n"
        "                          @builtin(workgroup_id) wid: vec3<u32>) {\n"
        "  if (lid.x == 0u) {\n"
        "    sh_upd_conv = select(0u, 1u, scalars[3u].y >= 0.5);\n"
        "  }\n"
        "  if (workgroupUniformLoad(&sh_upd_conv) != 0u) { return; }\n"
        "  let idx = gid.x;\n"
        "  let tid = lid.x;\n"
        "  let nc = params.node_count;\n"
        "  var rz_local = vec2<f32>(0.0, 0.0);\n"
        "  var rr_local = vec2<f32>(0.0, 0.0);\n"
        "  if (idx < nc) {\n"
        "    let prop = cell_props[idx];\n"
        "    if (prop.x > 1.0e-30) {\n"
        "      let alpha = vec2<f32>(scalars[0u].z, scalars[0u].w);\n"
        "      let v0 = pcg_vecs[idx];\n"
        "      let v1 = pcg_vecs[nc + idx];\n"
        "      let v2 = pcg_vecs[2u * nc + idx];\n"
        "      let T_new = ds_add(vec2<f32>(v0.x, v0.y), ds_mul(alpha, vec2<f32>(v1.x, v1.y)));\n"
        "      let r_new = ds_sub(vec2<f32>(v0.z, v0.w), ds_mul(alpha, vec2<f32>(v2.x, v2.y)));\n"
        "      let z_new = ds_mul(ds_from_f32(prop.w), r_new);\n"
        "      pcg_vecs[idx] = vec4<f32>(T_new.x, T_new.y, r_new.x, r_new.y);\n"
        "      pcg_vecs[nc + idx] = vec4<f32>(v1.x, v1.y, z_new.x, z_new.y);\n"
        "      rz_local = ds_mul(r_new, z_new);\n"
        "      rr_local = ds_mul(r_new, r_new);\n"
        "    }\n"
        "  }\n"
        "  sh_rz2[tid] = rz_local; sh_rr2[tid] = rr_local;\n"
        "  workgroupBarrier();\n"
        "  for (var s = 128u; s > 0u; s = s >> 1u) {\n"
        "    if (tid < s) {\n"
        "      sh_rz2[tid] = ds_add(sh_rz2[tid], sh_rz2[tid + s]);\n"
        "      sh_rr2[tid] = ds_add(sh_rr2[tid], sh_rr2[tid + s]);\n"
        "    }\n"
        "    workgroupBarrier();\n"
        "  }\n"
        "  if (tid == 0u) {\n"
        "    partials[wid.x] = vec4<f32>(sh_rz2[0u].x, sh_rz2[0u].y, sh_rr2[0u].x, sh_rr2[0u].y);\n"
        "  }\n"
        "}\n"
    );

    /* Module 6: pcg_reduce_beta */
    abuf_cat(out,
        "// === MODULE: pcg_reduce_beta ===\n"
        "@group(0) @binding(1) var<storage, read> partials: array<vec4<f32>>;\n"
        "@group(0) @binding(2) var<storage, read_write> scalars: array<vec4<f32>>;\n"
        "var<workgroup> sh_rz3: array<vec2<f32>, 256>;\n"
        "var<workgroup> sh_rr3: array<vec2<f32>, 256>;\n"
        "var<workgroup> sh_beta_conv: u32;\n"
        "@compute @workgroup_size(256)\n"
        "fn pcg_reduce_beta(@builtin(local_invocation_id) lid: vec3<u32>) {\n"
        "  let tid = lid.x;\n"
        "  if (tid == 0u) {\n"
        "    sh_beta_conv = select(0u, 1u, scalars[3u].y >= 0.5);\n"
        "  }\n"
        "  if (workgroupUniformLoad(&sh_beta_conv) != 0u) { return; }\n"
        "  var rz_new = vec2<f32>(0.0, 0.0); var rr_new = vec2<f32>(0.0, 0.0);\n"
        "  for (var i = tid; i < params.num_wg; i = i + 256u) {\n"
        "    let v = partials[i];\n"
        "    rz_new = ds_add(rz_new, vec2<f32>(v.x, v.y));\n"
        "    rr_new = ds_add(rr_new, vec2<f32>(v.z, v.w));\n"
        "  }\n"
        "  sh_rz3[tid] = rz_new; sh_rr3[tid] = rr_new;\n"
        "  workgroupBarrier();\n"
        "  for (var s = 128u; s > 0u; s = s >> 1u) {\n"
        "    if (tid < s) {\n"
        "      sh_rz3[tid] = ds_add(sh_rz3[tid], sh_rz3[tid + s]);\n"
        "      sh_rr3[tid] = ds_add(sh_rr3[tid], sh_rr3[tid + s]);\n"
        "    }\n"
        "    workgroupBarrier();\n"
        "  }\n"
        "  if (tid == 0u) {\n"
        "    let s0 = scalars[0u]; let s1 = scalars[1u]; let s2 = scalars[2u]; let s3 = scalars[3u];\n"
        "    let s4 = scalars[4u];\n"
        "    let rz_old = vec2<f32>(s0.x, s0.y);\n"
        "    let bb = vec2<f32>(s1.z, s1.w);\n"
        "    let bb_scale = max(bb.x, 1.0e-30);\n"
        "    let rz0_scale = max(s4.x, 1.0e-30);\n"
        "    let rz_eps = 1.0e-30 * max(rz0_scale, 1.0e-8);\n"
        "    if (s3.y < 0.5) {\n"
        "      let iters = s3.x + 1.0;\n"
        "      let rrn = sh_rr3[0u];\n"
        "      let rzn = sh_rz3[0u];\n"
        "      let is_conv = rrn.x <= params.tol_sq * bb_scale || rzn.x <= rz_eps || rz_old.x <= rz_eps;\n"
        "      var beta = vec2<f32>(0.0, 0.0);\n"
        "      if (!is_conv && rz_old.x > rz_eps) {\n"
        "        beta = ds_div(rzn, rz_old);\n"
        "      }\n"
        "      scalars[0u] = vec4<f32>(rzn.x, rzn.y, s0.z, s0.w);\n"
        "      scalars[1u] = vec4<f32>(beta.x, beta.y, bb.x, bb.y);\n"
        "      scalars[2u] = vec4<f32>(rrn.x, rrn.y, s2.z, s2.w);\n"
        "      scalars[3u] = vec4<f32>(iters, select(0.0, 1.0, is_conv), s3.z, s3.w);\n"
        "    } else {\n"
        "      scalars[1u] = vec4<f32>(0.0, 0.0, bb.x, bb.y);\n"
        "    }\n"
        "  }\n"
        "}\n"
    );

    /* Module 7: pcg_update_p */
    abuf_cat(out,
        "// === MODULE: pcg_update_p ===\n"
        "@group(0) @binding(1) var<storage, read> scalars: array<vec4<f32>>;\n"
        "@group(0) @binding(2) var<storage, read_write> pcg_vecs: array<vec4<f32>>;\n"
        "@compute @workgroup_size(256)\n"
        "fn pcg_update_p(@builtin(global_invocation_id) gid: vec3<u32>) {\n"
        "  let idx = gid.x;\n"
        "  let nc = params.node_count;\n"
        "  if (idx >= nc) { return; }\n"
        "  if (scalars[3u].y >= 0.5) { return; }\n"
        "  let beta = vec2<f32>(scalars[1u].x, scalars[1u].y);\n"
        "  let v1 = pcg_vecs[nc + idx];\n"
        "  let p_new = ds_add(vec2<f32>(v1.z, v1.w), ds_mul(beta, vec2<f32>(v1.x, v1.y)));\n"
        "  pcg_vecs[nc + idx] = vec4<f32>(p_new.x, p_new.y, v1.z, v1.w);\n"
        "}\n"
    );

    /* Module 8: pcg_explicit_fourier (unclamped explicit Euler baseline to prove divergence at Fo > 0.5) */
    abuf_cat(out,
        "// === MODULE: pcg_explicit_fourier ===\n"
        "@group(0) @binding(1) var<storage, read> cell_props: array<vec4<f32>>;\n"
        "@group(0) @binding(2) var<storage, read> T_in: array<vec4<f32>>;\n"
        "@group(0) @binding(3) var<storage, read_write> T_out: array<vec4<f32>>;\n"
        "@compute @workgroup_size(256)\n"
        "fn pcg_explicit_fourier(@builtin(global_invocation_id) gid: vec3<u32>) {\n"
        "  let idx = gid.x;\n"
        "  let nc = params.node_count;\n"
        "  if (idx >= nc) { return; }\n"
        "  let prop = cell_props[idx];\n"
        "  let M_i = prop.x; let k_i = prop.y; let Q_i = prop.z;\n"
        "  let T_i = T_in[idx].x;\n"
        "  if (M_i <= 1.0e-30) { T_out[idx] = T_in[idx]; return; }\n"
        "  let nx = params.nx; let ny = params.ny; let nz = params.nz;\n"
        "  let x = idx % nx; let y = (idx / nx) % ny; let z = idx / (nx * ny);\n"
        "  let aod_x = (params.dy * params.dz) / max(1.0e-12, params.dx);\n"
        "  let aod_y = (params.dx * params.dz) / max(1.0e-12, params.dy);\n"
        "  let aod_z = (params.dx * params.dy) / max(1.0e-12, params.dz);\n"
        "  var flux = 0.0;\n"
        "  if (x > 0u && cell_props[idx - 1u].x > 1.0e-30) { flux += face_cond_aniso(k_i, cell_props[idx - 1u].y, aod_x) * (T_in[idx - 1u].x - T_i); }\n"
        "  if (x + 1u < nx && cell_props[idx + 1u].x > 1.0e-30) { flux += face_cond_aniso(k_i, cell_props[idx + 1u].y, aod_x) * (T_in[idx + 1u].x - T_i); }\n"
        "  if (y > 0u && cell_props[idx - nx].x > 1.0e-30) { flux += face_cond_aniso(k_i, cell_props[idx - nx].y, aod_y) * (T_in[idx - nx].x - T_i); }\n"
        "  if (y + 1u < ny && cell_props[idx + nx].x > 1.0e-30) { flux += face_cond_aniso(k_i, cell_props[idx + nx].y, aod_y) * (T_in[idx + nx].x - T_i); }\n"
        "  if (z > 0u && cell_props[idx - nx * ny].x > 1.0e-30) { flux += face_cond_aniso(k_i, cell_props[idx - nx * ny].y, aod_z) * (T_in[idx - nx * ny].x - T_i); }\n"
        "  if (z + 1u < nz && cell_props[idx + nx * ny].x > 1.0e-30) { flux += face_cond_aniso(k_i, cell_props[idx + nx * ny].y, aod_z) * (T_in[idx + nx * ny].x - T_i); }\n"
        "  let T_next = T_i + (params.dt / M_i) * (Q_i + flux);\n"
        "  T_out[idx] = vec4<f32>(T_next, 0.0, 0.0, 0.0);\n"
        "}\n"
    );

    return out->oom ? EWGSL_ERR_ALLOC : EWGSL_OK;
}

/* ============================================================================
 * Upgrade C: Gradient-Driven Adaptive Spatial Representative Sampling LOD
 * ========================================================================== */

EshkolWgslStatus eshkol_emit_adaptive_rep_lod_wgsl(
    const EshkolMpmAdvancedSpec* spec,
    EshkolWgslBuf* out
) {
    if (!spec || !out || !spec->rep_radius_expr || !spec->merge_enthalpy_expr ||
        !spec->stefan_temp_expr) {
        return EWGSL_ERR_INVALID_ARG;
    }

    const uint32_t wg = spec->workgroup_size_1d ? spec->workgroup_size_1d : 64u;

    abuf_cat(out,
        "// ============================================================================\n"
        "// ULG 2.0 Step 4C — Gradient-Driven Adaptive Spatial Representative Sampling\n"
        "// Conservative GPU-resident Split & Merge LOD (exact M, P, COM, E conservation)\n"
        "// Emitted from pure Eshkol laws via eshkol_emit_adaptive_rep_lod_wgsl\n"
        "// ============================================================================\n"
        "struct LodParams {\n"
        "  cap: u32,\n"
        "  nx: u32,\n"
        "  ny: u32,\n"
        "  nz: u32,\n"
        "  node_count: u32,\n"
        "  mat_count: u32,\n"
        "  ds_zero_mask: u32,\n"
        "  reserved: u32,\n"
        "  dom_min: vec4<f32>,\n"
        "  dom_max: vec4<f32>,\n"
        "  thresh: vec4<f32>,\n"
        "};\n"
        "@group(0) @binding(0) var<uniform> params: LodParams;\n"
    );

    emit_ds_math_prelude(out);

    abuf_cat(out, "fn eshkol_adaptive_rep_radius(r_phys: f32, rep_w: f32) -> f32 {\n  return ");
    EshkolWgslStatus st = eshkol_wgsl_emit_expr(spec->rep_radius_expr, NULL, out);
    if (st != EWGSL_OK) return st;
    abuf_cat(out, ";\n}\n");

    abuf_cat(out, "fn eshkol_adaptive_merge_enthalpy(m_a: f32, m_b: f32, h_a: f32, h_b: f32, dv2: f32) -> f32 {\n  return ");
    st = eshkol_wgsl_emit_expr(spec->merge_enthalpy_expr, NULL, out);
    if (st != EWGSL_OK) return st;
    abuf_cat(out, ";\n}\n");

    abuf_cat(out, "fn eshkol_stefan_enthalpy_to_temp(h_spec: f32, cp_mat: f32, T_melt: f32, dh_fus: f32) -> f32 {\n  return ");
    st = eshkol_wgsl_emit_expr(spec->stefan_temp_expr, NULL, out);
    if (st != EWGSL_OK) return st;
    abuf_cat(out, ";\n}\n");

    abuf_cat(out,
        "fn lod_cell_id(pos: vec3<f32>) -> u32 {\n"
        "  let inv_dx = params.dom_max.w;\n"
        "  let cx = u32(clamp(i32(floor((pos.x - params.dom_min.x) * inv_dx)), 0, i32(params.nx) - 1));\n"
        "  let cy = u32(clamp(i32(floor((pos.y - params.dom_min.y) * inv_dx)), 0, i32(params.ny) - 1));\n"
        "  let cz = u32(clamp(i32(floor((pos.z - params.dom_min.z) * inv_dx)), 0, i32(params.nz) - 1));\n"
        "  return cx + cy * params.nx + cz * params.nx * params.ny;\n"
        "}\n"
    );

    /* Module 1: lod_bin_clear */
    abuf_fmt(out,
        "// === MODULE: lod_bin_clear ===\n"
        "@group(0) @binding(1) var<storage, read_write> cell_counts: array<atomic<u32>>;\n"
        "@compute @workgroup_size(%u)\n"
        "fn lod_bin_clear(@builtin(global_invocation_id) gid: vec3<u32>) {\n"
        "  let nid = gid.x;\n"
        "  if (nid >= params.node_count) { return; }\n"
        "  atomicStore(&cell_counts[nid], 0u);\n"
        "}\n", wg
    );

    /* Module 2: lod_bin_count */
    abuf_fmt(out,
        "// === MODULE: lod_bin_count ===\n"
        "@group(0) @binding(1) var<storage, read> p_lod: array<vec4<f32>>;\n"
        "@group(0) @binding(2) var<storage, read_write> p_meta: array<vec4<u32>>;\n"
        "@group(0) @binding(3) var<storage, read_write> cell_counts: array<atomic<u32>>;\n"
        "@compute @workgroup_size(%u)\n"
        "fn lod_bin_count(@builtin(global_invocation_id) gid: vec3<u32>) {\n"
        "  let i = gid.x;\n"
        "  if (i >= params.cap) { return; }\n"
        "  var pm = p_meta[i];\n"
        "  if (pm.x == 0u) { return; }\n"
        "  let pos = p_lod[i].xyz;\n"
        "  let cid = lod_cell_id(pos);\n"
        "  pm.w = cid;\n"
        "  p_meta[i] = pm;\n"
        "  atomicAdd(&cell_counts[cid], 1u);\n"
        "}\n", wg
    );

    /* Modules 3-5: lod_scan_blocks, lod_scan_sums, lod_scan_add */
    abuf_cat(out,
        "// === MODULE: lod_scan_blocks ===\n"
        "@group(0) @binding(1) var<storage, read> cell_counts: array<u32>;\n"
        "@group(0) @binding(2) var<storage, read_write> cell_offsets: array<u32>;\n"
        "@group(0) @binding(3) var<storage, read_write> block_sums: array<u32>;\n"
        "var<workgroup> sh_lscan: array<u32, 256>;\n"
        "@compute @workgroup_size(256)\n"
        "fn lod_scan_blocks(@builtin(global_invocation_id) gid: vec3<u32>,\n"
        "                   @builtin(local_invocation_id) lid: vec3<u32>,\n"
        "                   @builtin(workgroup_id) wid: vec3<u32>) {\n"
        "  let idx = gid.x; let tid = lid.x;\n"
        "  sh_lscan[tid] = select(0u, cell_counts[idx], idx < params.node_count);\n"
        "  workgroupBarrier();\n"
        "  var offset = 1u;\n"
        "  for (var d = 128u; d > 0u; d = d >> 1u) {\n"
        "    if (tid < d) {\n"
        "      let ai = offset * (2u * tid + 1u) - 1u;\n"
        "      let bi = offset * (2u * tid + 2u) - 1u;\n"
        "      sh_lscan[bi] = sh_lscan[bi] + sh_lscan[ai];\n"
        "    }\n"
        "    offset = offset << 1u; workgroupBarrier();\n"
        "  }\n"
        "  if (tid == 0u) { block_sums[wid.x] = sh_lscan[255u]; sh_lscan[255u] = 0u; }\n"
        "  workgroupBarrier();\n"
        "  for (var d = 1u; d < 256u; d = d << 1u) {\n"
        "    offset = offset >> 1u;\n"
        "    if (tid < d) {\n"
        "      let ai = offset * (2u * tid + 1u) - 1u;\n"
        "      let bi = offset * (2u * tid + 2u) - 1u;\n"
        "      let t = sh_lscan[ai]; sh_lscan[ai] = sh_lscan[bi]; sh_lscan[bi] = sh_lscan[bi] + t;\n"
        "    }\n"
        "    workgroupBarrier();\n"
        "  }\n"
        "  if (idx < params.node_count) { cell_offsets[idx] = sh_lscan[tid]; }\n"
        "}\n"
        "// === MODULE: lod_scan_sums ===\n"
        "@group(0) @binding(1) var<storage, read_write> block_sums: array<u32>;\n"
        "var<workgroup> sh_lbs: array<u32, 256>;\n"
        "@compute @workgroup_size(256)\n"
        "fn lod_scan_sums(@builtin(local_invocation_id) lid: vec3<u32>) {\n"
        "  let tid = lid.x;\n"
        "  let nb = (params.node_count + 255u) / 256u;\n"
        "  sh_lbs[tid] = select(0u, block_sums[tid], tid < nb);\n"
        "  workgroupBarrier();\n"
        "  var offset = 1u;\n"
        "  for (var d = 128u; d > 0u; d = d >> 1u) {\n"
        "    if (tid < d) {\n"
        "      let ai = offset * (2u * tid + 1u) - 1u;\n"
        "      let bi = offset * (2u * tid + 2u) - 1u;\n"
        "      sh_lbs[bi] = sh_lbs[bi] + sh_lbs[ai];\n"
        "    }\n"
        "    offset = offset << 1u; workgroupBarrier();\n"
        "  }\n"
        "  if (tid == 0u) { sh_lbs[255u] = 0u; }\n"
        "  workgroupBarrier();\n"
        "  for (var d = 1u; d < 256u; d = d << 1u) {\n"
        "    offset = offset >> 1u;\n"
        "    if (tid < d) {\n"
        "      let ai = offset * (2u * tid + 1u) - 1u;\n"
        "      let bi = offset * (2u * tid + 2u) - 1u;\n"
        "      let t = sh_lbs[ai]; sh_lbs[ai] = sh_lbs[bi]; sh_lbs[bi] = sh_lbs[bi] + t;\n"
        "    }\n"
        "    workgroupBarrier();\n"
        "  }\n"
        "  if (tid < nb) { block_sums[tid] = sh_lbs[tid]; }\n"
        "}\n"
        "// === MODULE: lod_scan_add ===\n"
        "@group(0) @binding(1) var<storage, read> cell_counts: array<u32>;\n"
        "@group(0) @binding(2) var<storage, read> cell_offsets: array<u32>;\n"
        "@group(0) @binding(3) var<storage, read> block_sums: array<u32>;\n"
        "@group(0) @binding(4) var<storage, read_write> cell_cursors: array<atomic<u32>>;\n"
        "@group(0) @binding(5) var<storage, read_write> cell_span: array<vec2<u32>>;\n"
        "@compute @workgroup_size(256)\n"
        "fn lod_scan_add(@builtin(global_invocation_id) gid: vec3<u32>,\n"
        "                @builtin(workgroup_id) wid: vec3<u32>) {\n"
        "  let nid = gid.x;\n"
        "  if (nid >= params.node_count) { return; }\n"
        "  let off = cell_offsets[nid] + block_sums[wid.x];\n"
        "  atomicStore(&cell_cursors[nid], off);\n"
        "  cell_span[nid] = vec2<u32>(off, cell_counts[nid]);\n"
        "}\n"
    );

    /* Module 6: lod_bin_scatter */
    abuf_fmt(out,
        "// === MODULE: lod_bin_scatter ===\n"
        "@group(0) @binding(1) var<storage, read> p_meta: array<vec4<u32>>;\n"
        "@group(0) @binding(2) var<storage, read_write> cell_cursors: array<atomic<u32>>;\n"
        "@group(0) @binding(3) var<storage, read_write> sorted_pidx: array<u32>;\n"
        "@compute @workgroup_size(%u)\n"
        "fn lod_bin_scatter(@builtin(global_invocation_id) gid: vec3<u32>) {\n"
        "  let i = gid.x;\n"
        "  if (i >= params.cap) { return; }\n"
        "  let pm = p_meta[i];\n"
        "  if (pm.x == 0u) { return; }\n"
        "  let slot = atomicAdd(&cell_cursors[pm.w], 1u);\n"
        "  if (slot < params.cap) { sorted_pidx[slot] = i; }\n"
        "}\n", wg
    );

    /* Module 7: lod_cell_stats */
    abuf_fmt(out,
        "// === MODULE: lod_cell_stats ===\n"
        "@group(0) @binding(1) var<storage, read> p_lod: array<vec4<f32>>;\n"
        "@group(0) @binding(2) var<storage, read> cell_span: array<vec2<u32>>;\n"
        "@group(0) @binding(3) var<storage, read> sorted_pidx: array<u32>;\n"
        "@group(0) @binding(4) var<storage, read_write> cell_fields: array<vec4<f32>>;\n"
        "@compute @workgroup_size(%u)\n"
        "fn lod_cell_stats(@builtin(global_invocation_id) gid: vec3<u32>) {\n"
        "  let cid = gid.x;\n"
        "  if (cid >= params.node_count) { return; }\n"
        "  let sp = cell_span[cid];\n"
        "  let cap = params.cap;\n"
        "  var m_sum = 0.0; var mt_sum = 0.0;\n"
        "  var mv_sum = vec3<f32>(0.0);\n"
        "  for (var k = 0u; k < sp.y; k = k + 1u) {\n"
        "    let i = sorted_pidx[sp.x + k];\n"
        "    let m = p_lod[i].w;\n"
        "    let v = p_lod[cap + i].xyz;\n"
        "    let T = p_lod[2u * cap + i].x;\n"
        "    m_sum += m;\n"
        "    mt_sum += m * T;\n"
        "    mv_sum += m * v;\n"
        "  }\n"
        "  if (m_sum > 1.0e-30) {\n"
        "    let inv_m = 1.0 / m_sum;\n"
        "    cell_fields[2u * cid] = vec4<f32>(m_sum, mt_sum * inv_m, mv_sum.x * inv_m, mv_sum.y * inv_m);\n"
        "    cell_fields[2u * cid + 1u] = vec4<f32>(mv_sum.z * inv_m, f32(sp.y), 0.0, 0.0);\n"
        "  } else {\n"
        "    cell_fields[2u * cid] = vec4<f32>(0.0);\n"
        "    cell_fields[2u * cid + 1u] = vec4<f32>(0.0);\n"
        "  }\n"
        "}\n", wg
    );

    /* Module 8: lod_eval_gradients */
    abuf_fmt(out,
        "// === MODULE: lod_eval_gradients ===\n"
        "@group(0) @binding(1) var<storage, read> cell_fields: array<vec4<f32>>;\n"
        "@group(0) @binding(2) var<storage, read_write> p_lod: array<vec4<f32>>;\n"
        "@group(0) @binding(3) var<storage, read_write> p_meta: array<vec4<u32>>;\n"
        "@compute @workgroup_size(%u)\n"
        "fn lod_eval_gradients(@builtin(global_invocation_id) gid: vec3<u32>) {\n"
        "  let i = gid.x;\n"
        "  let cap = params.cap;\n"
        "  if (i >= cap) { return; }\n"
        "  var pm = p_meta[i];\n"
        "  if (pm.x == 0u) { return; }\n"
        "  let cid = pm.w;\n"
        "  let nx = params.nx; let ny = params.ny; let nz = params.nz;\n"
        "  let cx = cid %% nx; let cy = (cid / nx) %% ny; let cz = cid / (nx * ny);\n"
        "  let f0 = cell_fields[2u * cid];\n"
        "  let f1 = cell_fields[2u * cid + 1u];\n"
        "  let Tc = f0.y; let vc = vec3<f32>(f0.z, f0.w, f1.x);\n"
        "  let dx = params.dom_min.w;\n"
        "  var dT = vec3<f32>(0.0);\n"
        "  var dv_sq = 0.0;\n"
        "  // X gradient\n"
        "  let has_xm = cx > 0u && cell_fields[2u * (cid - 1u)].x > 1.0e-30;\n"
        "  let has_xp = cx + 1u < nx && cell_fields[2u * (cid + 1u)].x > 1.0e-30;\n"
        "  if (has_xm && has_xp) {\n"
        "    let lm = cell_fields[2u * (cid - 1u)]; let lp = cell_fields[2u * (cid + 1u)];\n"
        "    let lm1 = cell_fields[2u * (cid - 1u) + 1u]; let lp1 = cell_fields[2u * (cid + 1u) + 1u];\n"
        "    dT.x = (lp.y - lm.y) / (2.0 * dx);\n"
        "    let dv = (vec3<f32>(lp.z, lp.w, lp1.x) - vec3<f32>(lm.z, lm.w, lm1.x)) / (2.0 * dx);\n"
        "    dv_sq += dot(dv, dv);\n"
        "  } else if (has_xp) {\n"
        "    let lp = cell_fields[2u * (cid + 1u)]; let lp1 = cell_fields[2u * (cid + 1u) + 1u];\n"
        "    dT.x = (lp.y - Tc) / dx;\n"
        "    let dv = (vec3<f32>(lp.z, lp.w, lp1.x) - vc) / dx; dv_sq += dot(dv, dv);\n"
        "  } else if (has_xm) {\n"
        "    let lm = cell_fields[2u * (cid - 1u)]; let lm1 = cell_fields[2u * (cid - 1u) + 1u];\n"
        "    dT.x = (Tc - lm.y) / dx;\n"
        "    let dv = (vc - vec3<f32>(lm.z, lm.w, lm1.x)) / dx; dv_sq += dot(dv, dv);\n"
        "  }\n"
        "  // Y gradient\n"
        "  let has_ym = cy > 0u && cell_fields[2u * (cid - nx)].x > 1.0e-30;\n"
        "  let has_yp = cy + 1u < ny && cell_fields[2u * (cid + nx)].x > 1.0e-30;\n"
        "  if (has_ym && has_yp) {\n"
        "    let lm = cell_fields[2u * (cid - nx)]; let lp = cell_fields[2u * (cid + nx)];\n"
        "    let lm1 = cell_fields[2u * (cid - nx) + 1u]; let lp1 = cell_fields[2u * (cid + nx) + 1u];\n"
        "    dT.y = (lp.y - lm.y) / (2.0 * dx);\n"
        "    let dv = (vec3<f32>(lp.z, lp.w, lp1.x) - vec3<f32>(lm.z, lm.w, lm1.x)) / (2.0 * dx);\n"
        "    dv_sq += dot(dv, dv);\n"
        "  } else if (has_yp) {\n"
        "    let lp = cell_fields[2u * (cid + nx)]; let lp1 = cell_fields[2u * (cid + nx) + 1u];\n"
        "    dT.y = (lp.y - Tc) / dx;\n"
        "    let dv = (vec3<f32>(lp.z, lp.w, lp1.x) - vc) / dx; dv_sq += dot(dv, dv);\n"
        "  } else if (has_ym) {\n"
        "    let lm = cell_fields[2u * (cid - nx)]; let lm1 = cell_fields[2u * (cid - nx) + 1u];\n"
        "    dT.y = (Tc - lm.y) / dx;\n"
        "    let dv = (vc - vec3<f32>(lm.z, lm.w, lm1.x)) / dx; dv_sq += dot(dv, dv);\n"
        "  }\n"
        "  // Z gradient\n"
        "  let stride_z = nx * ny;\n"
        "  let has_zm = cz > 0u && cell_fields[2u * (cid - stride_z)].x > 1.0e-30;\n"
        "  let has_zp = cz + 1u < nz && cell_fields[2u * (cid + stride_z)].x > 1.0e-30;\n"
        "  if (has_zm && has_zp) {\n"
        "    let lm = cell_fields[2u * (cid - stride_z)]; let lp = cell_fields[2u * (cid + stride_z)];\n"
        "    let lm1 = cell_fields[2u * (cid - stride_z) + 1u]; let lp1 = cell_fields[2u * (cid + stride_z) + 1u];\n"
        "    dT.z = (lp.y - lm.y) / (2.0 * dx);\n"
        "    let dv = (vec3<f32>(lp.z, lp.w, lp1.x) - vec3<f32>(lm.z, lm.w, lm1.x)) / (2.0 * dx);\n"
        "    dv_sq += dot(dv, dv);\n"
        "  } else if (has_zp) {\n"
        "    let lp = cell_fields[2u * (cid + stride_z)]; let lp1 = cell_fields[2u * (cid + stride_z) + 1u];\n"
        "    dT.z = (lp.y - Tc) / dx;\n"
        "    let dv = (vec3<f32>(lp.z, lp.w, lp1.x) - vc) / dx; dv_sq += dot(dv, dv);\n"
        "  } else if (has_zm) {\n"
        "    let lm = cell_fields[2u * (cid - stride_z)]; let lm1 = cell_fields[2u * (cid - stride_z) + 1u];\n"
        "    dT.z = (Tc - lm.y) / dx;\n"
        "    let dv = (vc - vec3<f32>(lm.z, lm.w, lm1.x)) / dx; dv_sq += dot(dv, dv);\n"
        "  }\n"
        "  let grad_T = length(dT);\n"
        "  let grad_v = sqrt(max(0.0, dv_sq));\n"
        "  let g_metric = grad_T / max(1.0e-6, params.thresh.x) + grad_v / max(1.0e-6, params.thresh.y);\n"
        "  let p2 = p_lod[2u * cap + i];\n"
        "  let rep_w = p2.y;\n"
        "  let m_phys = p_lod[3u * cap + i].w;\n"
        "  p_lod[3u * cap + i] = vec4<f32>(grad_T, grad_v, g_metric, m_phys);\n"
        "  var flag = 0u;\n"
        "  if (g_metric >= 1.0 && rep_w > 1.0 + 1.0e-4) { flag = 1u; }\n"
        "  else if (g_metric <= params.thresh.z && rep_w < params.thresh.w) { flag = 2u; }\n"
        "  pm.z = flag;\n"
        "  p_meta[i] = pm;\n"
        "}\n", wg
    );

    /* Module 9: lod_prep_split */
    abuf_fmt(out,
        "// === MODULE: lod_prep_split ===\n"
        "@group(0) @binding(1) var<storage, read_write> counters: array<atomic<u32>>;\n"
        "@compute @workgroup_size(%u)\n"
        "fn lod_prep_split(@builtin(global_invocation_id) gid: vec3<u32>) {\n"
        "  if (gid.x == 0u && params.cap > 0u) {\n"
        "    let live = atomicLoad(&counters[0u]);\n"
        "    atomicStore(&counters[1u], live);\n"
        "  }\n"
        "}\n", wg
    );

    /* Module 10: lod_split (race-free conservative split preserving M, P, COM, H, KE) */
    abuf_fmt(out,
        "// === MODULE: lod_split ===\n"
        "@group(0) @binding(1) var<storage, read> cell_fields: array<vec4<f32>>;\n"
        "@group(0) @binding(2) var<storage, read_write> p_lod: array<vec4<f32>>;\n"
        "@group(0) @binding(3) var<storage, read_write> p_meta: array<vec4<u32>>;\n"
        "@group(0) @binding(4) var<storage, read_write> counters: array<atomic<u32>>;\n"
        "@compute @workgroup_size(%u)\n"
        "fn lod_split(@builtin(global_invocation_id) gid: vec3<u32>) {\n"
        "  let i = gid.x;\n"
        "  let live = atomicLoad(&counters[0u]);\n"
        "  let cap = params.cap;\n"
        "  if (i >= live || i >= cap) { return; }\n"
        "  let pm = p_meta[i];\n"
        "  if (pm.x == 0u || pm.z != 1u) { return; }\n"
        "  let p0 = p_lod[i];\n"
        "  let p1 = p_lod[cap + i];\n"
        "  let p2 = p_lod[2u * cap + i];\n"
        "  let p3 = p_lod[3u * cap + i];\n"
        "  let rep_w = p2.y;\n"
        "  if (rep_w <= 1.0 + 1.0e-4) { return; }\n"
        "  let child = atomicAdd(&counters[1u], 1u);\n"
        "  if (child >= cap) { return; }\n"
        "  let w_half = max(1.0, 0.5 * rep_w);\n"
        "  let m_half = 0.5 * p0.w;\n"
        "  let r_phys = p2.z;\n"
        "  let r_child = eshkol_adaptive_rep_radius(r_phys, w_half);\n"
        "  let cid = pm.w;\n"
        "  let nx = params.nx; let ny = params.ny; let nz = params.nz;\n"
        "  let cx = cid %% nx; let cy = (cid / nx) %% ny; let cz = cid / (nx * ny);\n"
        "  let Tc = cell_fields[2u * cid].y;\n"
        "  var grad_dir = vec3<f32>(0.0, 0.0, 0.0);\n"
        "  let has_xm = cx > 0u && cell_fields[2u * (cid - 1u)].x > 1.0e-30;\n"
        "  let has_xp = cx + 1u < nx && cell_fields[2u * (cid + 1u)].x > 1.0e-30;\n"
        "  if (has_xm && has_xp) {\n"
        "    grad_dir.x = 0.5 * (cell_fields[2u * (cid + 1u)].y - cell_fields[2u * (cid - 1u)].y);\n"
        "  } else if (has_xp) {\n"
        "    grad_dir.x = cell_fields[2u * (cid + 1u)].y - Tc;\n"
        "  } else if (has_xm) {\n"
        "    grad_dir.x = Tc - cell_fields[2u * (cid - 1u)].y;\n"
        "  }\n"
        "  let has_ym = cy > 0u && cell_fields[2u * (cid - nx)].x > 1.0e-30;\n"
        "  let has_yp = cy + 1u < ny && cell_fields[2u * (cid + nx)].x > 1.0e-30;\n"
        "  if (has_ym && has_yp) {\n"
        "    grad_dir.y = 0.5 * (cell_fields[2u * (cid + nx)].y - cell_fields[2u * (cid - nx)].y);\n"
        "  } else if (has_yp) {\n"
        "    grad_dir.y = cell_fields[2u * (cid + nx)].y - Tc;\n"
        "  } else if (has_ym) {\n"
        "    grad_dir.y = Tc - cell_fields[2u * (cid - nx)].y;\n"
        "  }\n"
        "  let stride_z = nx * ny;\n"
        "  let has_zm = cz > 0u && cell_fields[2u * (cid - stride_z)].x > 1.0e-30;\n"
        "  let has_zp = cz + 1u < nz && cell_fields[2u * (cid + stride_z)].x > 1.0e-30;\n"
        "  if (has_zm && has_zp) {\n"
        "    grad_dir.z = 0.5 * (cell_fields[2u * (cid + stride_z)].y - cell_fields[2u * (cid - stride_z)].y);\n"
        "  } else if (has_zp) {\n"
        "    grad_dir.z = cell_fields[2u * (cid + stride_z)].y - Tc;\n"
        "  } else if (has_zm) {\n"
        "    grad_dir.z = Tc - cell_fields[2u * (cid - stride_z)].y;\n"
        "  }\n"
        "  var split_dir = vec3<f32>(1.0, 0.0, 0.0);\n"
        "  let glen = length(grad_dir);\n"
        "  if (glen > 1.0e-5) { split_dir = grad_dir / glen; }\n"
        "  let step_len = min(0.25 * p2.w, 0.25 * params.dom_min.w);\n"
        "  let pad = 0.01 * params.dom_min.w;\n"
        "  let max_dx = min(p0.x - (params.dom_min.x + pad), (params.dom_max.x - pad) - p0.x);\n"
        "  let max_dy = min(p0.y - (params.dom_min.y + pad), (params.dom_max.y - pad) - p0.y);\n"
        "  let max_dz = min(p0.z - (params.dom_min.z + pad), (params.dom_max.z - pad) - p0.z);\n"
        "  let safe_s = max(0.0, min(step_len, min(max_dx, min(max_dy, max_dz))));\n"
        "  let delta = split_dir * safe_s;\n"
        "  let pos1 = p0.xyz + delta;\n"
        "  let pos2 = p0.xyz - delta;\n"
        "  p_lod[i] = vec4<f32>(pos1, m_half);\n"
        "  p_lod[cap + i] = p1;\n"
        "  p_lod[2u * cap + i] = vec4<f32>(p2.x, w_half, r_phys, r_child);\n"
        "  p_lod[3u * cap + i] = p3;\n"
        "  p_meta[i] = vec4<u32>(1u, pm.y, 0u, lod_cell_id(pos1));\n"
        "  p_lod[child] = vec4<f32>(pos2, m_half);\n"
        "  p_lod[cap + child] = p1;\n"
        "  p_lod[2u * cap + child] = vec4<f32>(p2.x, w_half, r_phys, r_child);\n"
        "  p_lod[3u * cap + child] = p3;\n"
        "  p_meta[child] = vec4<u32>(1u, pm.y, 0u, lod_cell_id(pos2));\n"
        "  atomicAdd(&counters[2u], 1u);\n"
        "}\n", wg
    );

    /* Module 11: lod_merge (race-free intra-cell + X/Y/Z checkerboard exact conservative merge) */
    abuf_fmt(out,
        "// === MODULE: lod_merge ===\n"
        "@group(0) @binding(1) var<storage, read> mat_table: array<vec4<f32>>;\n"
        "@group(0) @binding(2) var<storage, read> cell_span: array<vec2<u32>>;\n"
        "@group(0) @binding(3) var<storage, read> sorted_pidx: array<u32>;\n"
        "@group(0) @binding(4) var<storage, read_write> p_lod: array<vec4<f32>>;\n"
        "@group(0) @binding(5) var<storage, read_write> p_meta: array<vec4<u32>>;\n"
        "@group(0) @binding(6) var<storage, read_write> counters: array<atomic<u32>>;\n"
        "fn merge_pair(a: u32, b: u32) {\n"
        "  let cap = params.cap;\n"
        "  let pa0 = p_lod[a]; let pb0 = p_lod[b];\n"
        "  let pa1 = p_lod[cap + a]; let pb1 = p_lod[cap + b];\n"
        "  let pa2 = p_lod[2u * cap + a]; let pb2 = p_lod[2u * cap + b];\n"
        "  let ma_ds = ds_from_f32(pa0.w); let mb_ds = ds_from_f32(pb0.w);\n"
        "  let m_ds = ds_add(ma_ds, mb_ds);\n"
        "  let w_new = pa2.y + pb2.y;\n"
        "  let x_new = ds_div(ds_add(ds_mul(ma_ds, ds_from_f32(pa0.x)), ds_mul(mb_ds, ds_from_f32(pb0.x))), m_ds);\n"
        "  let y_new = ds_div(ds_add(ds_mul(ma_ds, ds_from_f32(pa0.y)), ds_mul(mb_ds, ds_from_f32(pb0.y))), m_ds);\n"
        "  let z_new = ds_div(ds_add(ds_mul(ma_ds, ds_from_f32(pa0.z)), ds_mul(mb_ds, ds_from_f32(pb0.z))), m_ds);\n"
        "  let vx_new = ds_div(ds_add(ds_mul(ma_ds, ds_from_f32(pa1.x)), ds_mul(mb_ds, ds_from_f32(pb1.x))), m_ds);\n"
        "  let vy_new = ds_div(ds_add(ds_mul(ma_ds, ds_from_f32(pa1.y)), ds_mul(mb_ds, ds_from_f32(pb1.y))), m_ds);\n"
        "  let vz_new = ds_div(ds_add(ds_mul(ma_ds, ds_from_f32(pa1.z)), ds_mul(mb_ds, ds_from_f32(pb1.z))), m_ds);\n"
        "  let dvx = ds_sub(ds_from_f32(pa1.x), ds_from_f32(pb1.x));\n"
        "  let dvy = ds_sub(ds_from_f32(pa1.y), ds_from_f32(pb1.y));\n"
        "  let dvz = ds_sub(ds_from_f32(pa1.z), ds_from_f32(pb1.z));\n"
        "  let dv2_ds = ds_add(ds_add(ds_mul(dvx, dvx), ds_mul(dvy, dvy)), ds_mul(dvz, dvz));\n"
        "  let h_law = eshkol_adaptive_merge_enthalpy(pa0.w, pb0.w, pa1.w, pb1.w, dv2_ds.x);\n"
        "  let m_red = ds_div(ds_mul(ma_ds, mb_ds), m_ds);\n"
        "  let ke_diss = ds_mul(vec2<f32>(0.5, 0.0), ds_mul(m_red, dv2_ds));\n"
        "  let H_tot = ds_add(ds_add(ds_mul(ma_ds, ds_from_f32(pa1.w)), ds_mul(mb_ds, ds_from_f32(pb1.w))), ke_diss);\n"
        "  let h_ds = ds_div(H_tot, m_ds);\n"
        "  let h_new = select(h_ds.x + h_ds.y, h_law, abs((h_ds.x + h_ds.y) - h_law) < 1.0e-7 * max(1.0, abs(h_law)));\n"
        "  let mat_id = min(params.mat_count - 1u, p_meta[a].y);\n"
        "  let m0 = mat_table[mat_id * 4u + 0u];\n"
        "  let m1 = mat_table[mat_id * 4u + 1u];\n"
        "  let T_new = eshkol_stefan_enthalpy_to_temp(h_new, m0.w, m1.y, m1.z);\n"
        "  let r_rep_new = eshkol_adaptive_rep_radius(pa2.z, w_new);\n"
        "  let pos_new = vec3<f32>(x_new.x, y_new.x, z_new.x);\n"
        "  p_lod[a] = vec4<f32>(pos_new, m_ds.x);\n"
        "  p_lod[cap + a] = vec4<f32>(vx_new.x, vy_new.x, vz_new.x, h_new);\n"
        "  p_lod[2u * cap + a] = vec4<f32>(T_new, w_new, pa2.z, r_rep_new);\n"
        "  let can_more = w_new < params.thresh.w;\n"
        "  p_meta[a] = vec4<u32>(1u, p_meta[a].y, select(0u, 2u, can_more), lod_cell_id(pos_new));\n"
        "  p_meta[b] = vec4<u32>(0u, p_meta[b].y, 0u, p_meta[b].w);\n"
        "  atomicAdd(&counters[3u], 1u);\n"
        "}\n"
        "fn merge_between_cells(cid_a: u32, cid_b: u32) {\n"
        "  let sa = cell_span[cid_a]; let sb = cell_span[cid_b];\n"
        "  let cap = params.cap; let max_w = params.thresh.w;\n"
        "  for (var ia = 0u; ia < sa.y; ia = ia + 1u) {\n"
        "    let a = sorted_pidx[sa.x + ia];\n"
        "    let ma = p_meta[a];\n"
        "    if (ma.x == 0u || ma.z != 2u || ma.w != cid_a) { continue; }\n"
        "    let wa = p_lod[2u * cap + a].y;\n"
        "    if (wa >= max_w - 1.0e-4) { continue; }\n"
        "    for (var ib = 0u; ib < sb.y; ib = ib + 1u) {\n"
        "      let b = sorted_pidx[sb.x + ib];\n"
        "      let mb = p_meta[b];\n"
        "      if (mb.x == 0u || mb.z != 2u || mb.y != ma.y || mb.w != cid_b) { continue; }\n"
        "      let wb = p_lod[2u * cap + b].y;\n"
        "      if (wa + wb <= max_w + 1.0e-4) {\n"
        "        merge_pair(a, b);\n"
        "        break;\n"
        "      }\n"
        "    }\n"
        "  }\n"
        "}\n"
        "@compute @workgroup_size(%u)\n"
        "fn lod_merge_intra(@builtin(global_invocation_id) gid: vec3<u32>) {\n"
        "  let cid = gid.x;\n"
        "  if (cid >= params.node_count) { return; }\n"
        "  let sp = cell_span[cid];\n"
        "  let cap = params.cap; let max_w = params.thresh.w;\n"
        "  for (var ia = 0u; ia < sp.y; ia = ia + 1u) {\n"
        "    let a = sorted_pidx[sp.x + ia];\n"
        "    var ma = p_meta[a];\n"
        "    if (ma.x == 0u || ma.z != 2u || ma.w != cid) { continue; }\n"
        "    for (var ib = ia + 1u; ib < sp.y; ib = ib + 1u) {\n"
        "      ma = p_meta[a];\n"
        "      if (ma.x == 0u || ma.z != 2u || ma.w != cid) { break; }\n"
        "      let wa = p_lod[2u * cap + a].y;\n"
        "      if (wa >= max_w - 1.0e-4) { break; }\n"
        "      let b = sorted_pidx[sp.x + ib];\n"
        "      let mb = p_meta[b];\n"
        "      if (mb.x == 0u || mb.z != 2u || mb.y != ma.y || mb.w != cid) { continue; }\n"
        "      let wb = p_lod[2u * cap + b].y;\n"
        "      if (wa + wb <= max_w + 1.0e-4) {\n"
        "        merge_pair(a, b);\n"
        "        if (wa + wb >= max_w - 1.0e-4) { break; }\n"
        "      }\n"
        "    }\n"
        "  }\n"
        "}\n"
        "@compute @workgroup_size(%u)\n"
        "fn lod_merge_x(@builtin(global_invocation_id) gid: vec3<u32>) {\n"
        "  let cid = gid.x;\n"
        "  if (cid >= params.node_count) { return; }\n"
        "  let cx = cid %% params.nx;\n"
        "  if ((cx & 1u) != 0u || cx + 1u >= params.nx) { return; }\n"
        "  merge_between_cells(cid, cid + 1u);\n"
        "}\n"
        "@compute @workgroup_size(%u)\n"
        "fn lod_merge_y(@builtin(global_invocation_id) gid: vec3<u32>) {\n"
        "  let cid = gid.x;\n"
        "  if (cid >= params.node_count) { return; }\n"
        "  let cy = (cid / params.nx) %% params.ny;\n"
        "  if ((cy & 1u) != 0u || cy + 1u >= params.ny) { return; }\n"
        "  merge_between_cells(cid, cid + params.nx);\n"
        "}\n"
        "@compute @workgroup_size(%u)\n"
        "fn lod_merge_z(@builtin(global_invocation_id) gid: vec3<u32>) {\n"
        "  let cid = gid.x;\n"
        "  if (cid >= params.node_count) { return; }\n"
        "  let cz = cid / (params.nx * params.ny);\n"
        "  if ((cz & 1u) != 0u || cz + 1u >= params.nz) { return; }\n"
        "  merge_between_cells(cid, cid + params.nx * params.ny);\n"
        "}\n"
        "@compute @workgroup_size(%u)\n"
        "fn lod_merge_x_odd(@builtin(global_invocation_id) gid: vec3<u32>) {\n"
        "  let cid = gid.x;\n"
        "  if (cid >= params.node_count) { return; }\n"
        "  let cx = cid %% params.nx;\n"
        "  if ((cx & 1u) == 0u || cx + 1u >= params.nx) { return; }\n"
        "  merge_between_cells(cid, cid + 1u);\n"
        "}\n"
        "@compute @workgroup_size(%u)\n"
        "fn lod_merge_y_odd(@builtin(global_invocation_id) gid: vec3<u32>) {\n"
        "  let cid = gid.x;\n"
        "  if (cid >= params.node_count) { return; }\n"
        "  let cy = (cid / params.nx) %% params.ny;\n"
        "  if ((cy & 1u) == 0u || cy + 1u >= params.ny) { return; }\n"
        "  merge_between_cells(cid, cid + params.nx);\n"
        "}\n"
        "@compute @workgroup_size(%u)\n"
        "fn lod_merge_z_odd(@builtin(global_invocation_id) gid: vec3<u32>) {\n"
        "  let cid = gid.x;\n"
        "  if (cid >= params.node_count) { return; }\n"
        "  let cz = cid / (params.nx * params.ny);\n"
        "  if ((cz & 1u) == 0u || cz + 1u >= params.nz) { return; }\n"
        "  merge_between_cells(cid, cid + params.nx * params.ny);\n"
        "}\n"
        "@compute @workgroup_size(%u)\n"
        "fn lod_merge_x2(@builtin(global_invocation_id) gid: vec3<u32>) {\n"
        "  let cid = gid.x;\n"
        "  if (cid >= params.node_count) { return; }\n"
        "  let cx = cid %% params.nx;\n"
        "  if ((cx & 3u) >= 2u || cx + 2u >= params.nx) { return; }\n"
        "  merge_between_cells(cid, cid + 2u);\n"
        "}\n"
        "@compute @workgroup_size(%u)\n"
        "fn lod_merge_y2(@builtin(global_invocation_id) gid: vec3<u32>) {\n"
        "  let cid = gid.x;\n"
        "  if (cid >= params.node_count) { return; }\n"
        "  let cy = (cid / params.nx) %% params.ny;\n"
        "  if ((cy & 3u) >= 2u || cy + 2u >= params.ny) { return; }\n"
        "  merge_between_cells(cid, cid + 2u * params.nx);\n"
        "}\n"
        "@compute @workgroup_size(%u)\n"
        "fn lod_merge_z2(@builtin(global_invocation_id) gid: vec3<u32>) {\n"
        "  let cid = gid.x;\n"
        "  if (cid >= params.node_count) { return; }\n"
        "  let cz = cid / (params.nx * params.ny);\n"
        "  if ((cz & 3u) >= 2u || cz + 2u >= params.nz) { return; }\n"
        "  merge_between_cells(cid, cid + 2u * params.nx * params.ny);\n"
        "}\n"
        "@compute @workgroup_size(%u)\n"
        "fn lod_merge_x2_odd(@builtin(global_invocation_id) gid: vec3<u32>) {\n"
        "  let cid = gid.x;\n"
        "  if (cid >= params.node_count) { return; }\n"
        "  let cx = cid %% params.nx;\n"
        "  if ((cx & 3u) < 2u || cx + 2u >= params.nx) { return; }\n"
        "  merge_between_cells(cid, cid + 2u);\n"
        "}\n"
        "@compute @workgroup_size(%u)\n"
        "fn lod_merge_y2_odd(@builtin(global_invocation_id) gid: vec3<u32>) {\n"
        "  let cid = gid.x;\n"
        "  if (cid >= params.node_count) { return; }\n"
        "  let cy = (cid / params.nx) %% params.ny;\n"
        "  if ((cy & 3u) < 2u || cy + 2u >= params.ny) { return; }\n"
        "  merge_between_cells(cid, cid + 2u * params.nx);\n"
        "}\n"
        "@compute @workgroup_size(%u)\n"
        "fn lod_merge_z2_odd(@builtin(global_invocation_id) gid: vec3<u32>) {\n"
        "  let cid = gid.x;\n"
        "  if (cid >= params.node_count) { return; }\n"
        "  let cz = cid / (params.nx * params.ny);\n"
        "  if ((cz & 3u) < 2u || cz + 2u >= params.nz) { return; }\n"
        "  merge_between_cells(cid, cid + 2u * params.nx * params.ny);\n"
        "}\n", wg, wg, wg, wg, wg, wg, wg, wg, wg, wg, wg, wg, wg
    );

    /* Modules 12-14: Dense parallel compaction of active particles into [0 .. new_live - 1] */
    abuf_cat(out,
        "// === MODULE: lod_compact_scan_blocks ===\n"
        "@group(0) @binding(1) var<storage, read> p_meta: array<vec4<u32>>;\n"
        "@group(0) @binding(2) var<storage, read_write> p_offsets: array<u32>;\n"
        "@group(0) @binding(3) var<storage, read_write> p_block_sums: array<u32>;\n"
        "var<workgroup> sh_cscan: array<u32, 256>;\n"
        "@compute @workgroup_size(256)\n"
        "fn lod_compact_scan_blocks(@builtin(global_invocation_id) gid: vec3<u32>,\n"
        "                           @builtin(local_invocation_id) lid: vec3<u32>,\n"
        "                           @builtin(workgroup_id) wid: vec3<u32>) {\n"
        "  let idx = gid.x; let tid = lid.x;\n"
        "  var flag = 0u;\n"
        "  if (idx < params.cap) { flag = select(0u, 1u, p_meta[idx].x != 0u); }\n"
        "  sh_cscan[tid] = flag;\n"
        "  workgroupBarrier();\n"
        "  var offset = 1u;\n"
        "  for (var d = 128u; d > 0u; d = d >> 1u) {\n"
        "    if (tid < d) {\n"
        "      let ai = offset * (2u * tid + 1u) - 1u;\n"
        "      let bi = offset * (2u * tid + 2u) - 1u;\n"
        "      sh_cscan[bi] = sh_cscan[bi] + sh_cscan[ai];\n"
        "    }\n"
        "    offset = offset << 1u; workgroupBarrier();\n"
        "  }\n"
        "  if (tid == 0u) { p_block_sums[wid.x] = sh_cscan[255u]; sh_cscan[255u] = 0u; }\n"
        "  workgroupBarrier();\n"
        "  for (var d = 1u; d < 256u; d = d << 1u) {\n"
        "    offset = offset >> 1u;\n"
        "    if (tid < d) {\n"
        "      let ai = offset * (2u * tid + 1u) - 1u;\n"
        "      let bi = offset * (2u * tid + 2u) - 1u;\n"
        "      let t = sh_cscan[ai]; sh_cscan[ai] = sh_cscan[bi]; sh_cscan[bi] = sh_cscan[bi] + t;\n"
        "    }\n"
        "    workgroupBarrier();\n"
        "  }\n"
        "  if (idx < params.cap) { p_offsets[idx] = sh_cscan[tid]; }\n"
        "}\n"
        "// === MODULE: lod_compact_scan_sums ===\n"
        "@group(0) @binding(1) var<storage, read_write> p_block_sums: array<u32>;\n"
        "@group(0) @binding(2) var<storage, read_write> counters: array<atomic<u32>>;\n"
        "var<workgroup> sh_cbs: array<u32, 256>;\n"
        "@compute @workgroup_size(256)\n"
        "fn lod_compact_scan_sums(@builtin(local_invocation_id) lid: vec3<u32>) {\n"
        "  let tid = lid.x;\n"
        "  let nb = (params.cap + 255u) / 256u;\n"
        "  sh_cbs[tid] = select(0u, p_block_sums[tid], tid < nb);\n"
        "  workgroupBarrier();\n"
        "  var offset = 1u;\n"
        "  for (var d = 128u; d > 0u; d = d >> 1u) {\n"
        "    if (tid < d) {\n"
        "      let ai = offset * (2u * tid + 1u) - 1u;\n"
        "      let bi = offset * (2u * tid + 2u) - 1u;\n"
        "      sh_cbs[bi] = sh_cbs[bi] + sh_cbs[ai];\n"
        "    }\n"
        "    offset = offset << 1u; workgroupBarrier();\n"
        "  }\n"
        "  if (tid == 0u) {\n"
        "    let total_live = sh_cbs[255u];\n"
        "    atomicStore(&counters[0u], total_live);\n"
        "    atomicStore(&counters[4u], total_live);\n"
        "    sh_cbs[255u] = 0u;\n"
        "  }\n"
        "  workgroupBarrier();\n"
        "  for (var d = 1u; d < 256u; d = d << 1u) {\n"
        "    offset = offset >> 1u;\n"
        "    if (tid < d) {\n"
        "      let ai = offset * (2u * tid + 1u) - 1u;\n"
        "      let bi = offset * (2u * tid + 2u) - 1u;\n"
        "      let t = sh_cbs[ai]; sh_cbs[ai] = sh_cbs[bi]; sh_cbs[bi] = sh_cbs[bi] + t;\n"
        "    }\n"
        "    workgroupBarrier();\n"
        "  }\n"
        "  if (tid < nb) { p_block_sums[tid] = sh_cbs[tid]; }\n"
        "}\n"
        "// === MODULE: lod_compact_scatter ===\n"
        "@group(0) @binding(1) var<storage, read> p_lod_in: array<vec4<f32>>;\n"
        "@group(0) @binding(2) var<storage, read> p_meta_in: array<vec4<u32>>;\n"
        "@group(0) @binding(3) var<storage, read> p_offsets: array<u32>;\n"
        "@group(0) @binding(4) var<storage, read> p_block_sums: array<u32>;\n"
        "@group(0) @binding(5) var<storage, read_write> p_lod_out: array<vec4<f32>>;\n"
        "@group(0) @binding(6) var<storage, read_write> p_meta_out: array<vec4<u32>>;\n"
        "@compute @workgroup_size(256)\n"
        "fn lod_compact_scatter(@builtin(global_invocation_id) gid: vec3<u32>,\n"
        "                       @builtin(workgroup_id) wid: vec3<u32>) {\n"
        "  let i = gid.x; let cap = params.cap;\n"
        "  if (i >= cap) { return; }\n"
        "  let pm = p_meta_in[i];\n"
        "  if (pm.x == 0u) { return; }\n"
        "  let dst = p_offsets[i] + p_block_sums[wid.x];\n"
        "  if (dst < cap) {\n"
        "    p_lod_out[dst] = p_lod_in[i];\n"
        "    p_lod_out[cap + dst] = p_lod_in[cap + i];\n"
        "    p_lod_out[2u * cap + dst] = p_lod_in[2u * cap + i];\n"
        "    p_lod_out[3u * cap + dst] = p_lod_in[3u * cap + i];\n"
        "    p_meta_out[dst] = pm;\n"
        "  }\n"
        "}\n"
        "// === MODULE: lod_clear_meta_dst ===\n"
        "@group(0) @binding(1) var<storage, read_write> p_meta_dst: array<vec4<u32>>;\n"
        "@compute @workgroup_size(256)\n"
        "fn lod_clear_meta_dst(@builtin(global_invocation_id) gid: vec3<u32>) {\n"
        "  if (gid.x >= params.cap) { return; }\n"
        "  p_meta_dst[gid.x] = vec4<u32>(0u);\n"
        "}\n"
    );

    return out->oom ? EWGSL_ERR_ALLOC : EWGSL_OK;
}

/* ============================================================================
 * Convenience Heap-Allocated Entrypoints
 * ========================================================================== */

char* eshkol_mpm_compile_full_sf64_wgsl_alloc(const char* esk_source) {
    EshkolSymArena arena;
    eshkol_sym_arena_init(&arena);
    EshkolMpmAdvancedSpec spec;
    EshkolWgslStatus st = eshkol_mpm_advanced_spec_from_esk(&arena, esk_source, &spec);
    if (st != EWGSL_OK) { eshkol_sym_arena_free(&arena); return NULL; }
    EshkolWgslBuf out;
    eshkol_wgsl_buf_init(&out);
    st = eshkol_emit_mpm_full_sf64_wgsl(&spec, &out);
    eshkol_sym_arena_free(&arena);
    if (st != EWGSL_OK) { eshkol_wgsl_buf_free(&out); return NULL; }
    return out.data;
}

char* eshkol_mpm_compile_implicit_thermal_pcg_wgsl_alloc(const char* esk_source) {
    EshkolSymArena arena;
    eshkol_sym_arena_init(&arena);
    EshkolMpmAdvancedSpec spec;
    EshkolWgslStatus st = eshkol_mpm_advanced_spec_from_esk(&arena, esk_source, &spec);
    if (st != EWGSL_OK) { eshkol_sym_arena_free(&arena); return NULL; }
    EshkolWgslBuf out;
    eshkol_wgsl_buf_init(&out);
    st = eshkol_emit_implicit_thermal_pcg_wgsl(&spec, &out);
    eshkol_sym_arena_free(&arena);
    if (st != EWGSL_OK) { eshkol_wgsl_buf_free(&out); return NULL; }
    return out.data;
}

char* eshkol_mpm_compile_adaptive_rep_lod_wgsl_alloc(const char* esk_source) {
    EshkolSymArena arena;
    eshkol_sym_arena_init(&arena);
    EshkolMpmAdvancedSpec spec;
    EshkolWgslStatus st = eshkol_mpm_advanced_spec_from_esk(&arena, esk_source, &spec);
    if (st != EWGSL_OK) { eshkol_sym_arena_free(&arena); return NULL; }
    EshkolWgslBuf out;
    eshkol_wgsl_buf_init(&out);
    st = eshkol_emit_adaptive_rep_lod_wgsl(&spec, &out);
    eshkol_sym_arena_free(&arena);
    if (st != EWGSL_OK) { eshkol_wgsl_buf_free(&out); return NULL; }
    return out.data;
}

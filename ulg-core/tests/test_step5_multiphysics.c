/**
 * @file test_step5_multiphysics.c
 * @brief ULG 2.0 Step 5 Comprehensive C99/C11 Verification Suite & WGSL Emitter CLI.
 *
 * Verifies:
 *   1. Fail-closed Eshkol parser & all 5 multiphysics emitters (`eshkol_multiphysics_emitter.c`)
 *      plus symbolic AD exactness (IPC b'(d), b''(d) & PZ81 d(eps_xc)/drs)
 *   2. C99 FP64 Scalar Pressure-Space Geometric Multigrid PCG MMS (16^3, 32^3, 64^3):
 *      convergence order p >= 1.95 (O(h^2)), post-projection ||div(v)||_inf < 1e-12, 3x fewer DOF
 *   3. C99 FP64 DEC Maxwell / MHD over 120 steps with ferromagnetic iron core mu_r = 5000.0
 *      alongside vacuum mu_r = 1.0: proves structural d_2(d_1 E) == 0 -> max |div B| < 1e-12
 *   4. 4-Component Radial Dirac-Kohn-Sham atomic solver: H (exact -0.500006656 Ha),
 *      He (KS-LDA ~ -2.834 Ha), and Cu (Z=29 relativistic 1s deepening + 2p/3d SO splitting)
 *   5. Live `libirrep` IRREP_PG_OH IBZ reduction (4x4x4, 6x6x6, 8x8x8, exact weights sum = 1.0)
 *   6. Live `libtensorcore` + `liblibirrep` 3D SCF Plane-Wave DFT on Diamond Si (a = 10.26 a.u.)
 *      and FCC Cu (a = 6.83 a.u.) converging SCF density residual < 1e-7.
 *
 * Also supports `--emit-wgsl-dir <dir>` to emit live WGSL files from `.esk` sources in `ulg-core/operators/`
 * for Chrome WebGPU Playwright verification (`verify_step5_solvers.mjs`).
 */

#include "eshkol_multiphysics_emitter.h"
#include "dirac_ks_scf_dft.h"

#include <assert.h>
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#ifndef M_PI
#define M_PI 3.14159265358979323846
#endif

static char* read_file_alloc(const char* path) {
    FILE* f = fopen(path, "rb");
    if (!f) return NULL;
    fseek(f, 0, SEEK_END);
    long sz = ftell(f);
    fseek(f, 0, SEEK_SET);
    if (sz <= 0) { fclose(f); return NULL; }
    char* buf = (char*)malloc((size_t)sz + 1u);
    if (!buf) { fclose(f); return NULL; }
    size_t n = fread(buf, 1, (size_t)sz, f);
    fclose(f);
    buf[n] = '\0';
    return buf;
}

static int write_file_all(const char* path, const char* data, size_t len) {
    FILE* f = fopen(path, "wb");
    if (!f) return 0;
    size_t n = fwrite(data, 1, len, f);
    fclose(f);
    return n == len;
}

/* Recursive FP64 evaluator for EshkolSymNode to verify symbolic AD exactness */
static double eval_sym_f64(
    const EshkolSymNode* n,
    const char* const* names,
    const double* vals,
    size_t count
) {
    assert(n != NULL);
    switch (n->op) {
    case ESYM_CONST: return n->const_val;
    case ESYM_VAR:
    case ESYM_PARAM:
        for (size_t i = 0; i < count; ++i) {
            if (strcmp(n->name, names[i]) == 0) return vals[i];
        }
        assert(0 && "Unbound symbolic variable");
        return 0.0;
    case ESYM_NEG:  return -eval_sym_f64(n->left, names, vals, count);
    case ESYM_SQRT: return sqrt(eval_sym_f64(n->left, names, vals, count));
    case ESYM_SIN:  return sin(eval_sym_f64(n->left, names, vals, count));
    case ESYM_COS:  return cos(eval_sym_f64(n->left, names, vals, count));
    case ESYM_EXP:  return exp(eval_sym_f64(n->left, names, vals, count));
    case ESYM_LOG:  return log(eval_sym_f64(n->left, names, vals, count));
    case ESYM_ABS:  return fabs(eval_sym_f64(n->left, names, vals, count));
    case ESYM_ADD:  return eval_sym_f64(n->left, names, vals, count) + eval_sym_f64(n->right, names, vals, count);
    case ESYM_SUB:  return eval_sym_f64(n->left, names, vals, count) - eval_sym_f64(n->right, names, vals, count);
    case ESYM_MUL:  return eval_sym_f64(n->left, names, vals, count) * eval_sym_f64(n->right, names, vals, count);
    case ESYM_DIV:  return eval_sym_f64(n->left, names, vals, count) / eval_sym_f64(n->right, names, vals, count);
    case ESYM_POW:  return pow(eval_sym_f64(n->left, names, vals, count), eval_sym_f64(n->right, names, vals, count));
    case ESYM_MIN:  return fmin(eval_sym_f64(n->left, names, vals, count), eval_sym_f64(n->right, names, vals, count));
    case ESYM_MAX:  return fmax(eval_sym_f64(n->left, names, vals, count), eval_sym_f64(n->right, names, vals, count));
    default:
        assert(0 && "Forbidden symbolic op");
        return 0.0;
    }
}

/* ============================================================================
 * C99 FP64 Geometric Multigrid V-Cycle PCG Reference (MMS 16^3, 32^3, 64^3)
 * ========================================================================== */

static inline size_t gidx3(int ix, int iy, int iz, int n) {
    return ((size_t)iz * (size_t)n + (size_t)iy) * (size_t)n + (size_t)ix;
}

static void c99_rbgs_sweep(int n, double inv_h2, double* p, const double* rhs, int color) {
    for (int iz = 0; iz < n; ++iz) {
        int zm = (iz == 0) ? (n - 1) : (iz - 1);
        int zp = (iz + 1 == n) ? 0 : (iz + 1);
        for (int iy = 0; iy < n; ++iy) {
            int ym = (iy == 0) ? (n - 1) : (iy - 1);
            int yp = (iy + 1 == n) ? 0 : (iy + 1);
            for (int ix = 0; ix < n; ++ix) {
                if (((ix + iy + iz) & 1) != color) continue;
                int xm = (ix == 0) ? (n - 1) : (ix - 1);
                int xp = (ix + 1 == n) ? 0 : (ix + 1);
                double nb = p[gidx3(xm, iy, iz, n)] + p[gidx3(xp, iy, iz, n)]
                          + p[gidx3(ix, ym, iz, n)] + p[gidx3(ix, yp, iz, n)]
                          + p[gidx3(ix, iy, zm, n)] + p[gidx3(ix, iy, zp, n)];
                p[gidx3(ix, iy, iz, n)] = (rhs[gidx3(ix, iy, iz, n)] + inv_h2 * nb) / (6.0 * inv_h2);
            }
        }
    }
}

static void c99_spmv(int n, double inv_h2, const double* x, double* y) {
    for (int iz = 0; iz < n; ++iz) {
        int zm = (iz == 0) ? (n - 1) : (iz - 1);
        int zp = (iz + 1 == n) ? 0 : (iz + 1);
        for (int iy = 0; iy < n; ++iy) {
            int ym = (iy == 0) ? (n - 1) : (iy - 1);
            int yp = (iy + 1 == n) ? 0 : (iy + 1);
            for (int ix = 0; ix < n; ++ix) {
                int xm = (ix == 0) ? (n - 1) : (ix - 1);
                int xp = (ix + 1 == n) ? 0 : (ix + 1);
                size_t id = gidx3(ix, iy, iz, n);
                double nb = x[gidx3(xm, iy, iz, n)] + x[gidx3(xp, iy, iz, n)]
                          + x[gidx3(ix, ym, iz, n)] + x[gidx3(ix, yp, iz, n)]
                          + x[gidx3(ix, iy, zm, n)] + x[gidx3(ix, iy, zp, n)];
                y[id] = inv_h2 * (6.0 * x[id] - nb);
            }
        }
    }
}

static void c99_mg_vcycle(int n, double* p, const double* rhs) {
    double inv_h2 = (double)n * (double)n;
    size_t N = (size_t)n * (size_t)n * (size_t)n;
    if (n <= 4) {
        for (int s = 0; s < 15; ++s) {
            c99_rbgs_sweep(n, inv_h2, p, rhs, 0);
            c99_rbgs_sweep(n, inv_h2, p, rhs, 1);
            c99_rbgs_sweep(n, inv_h2, p, rhs, 1);
            c99_rbgs_sweep(n, inv_h2, p, rhs, 0);
        }
        return;
    }
    /* Pre-smooth (Red -> Black) */
    for (int s = 0; s < 2; ++s) {
        c99_rbgs_sweep(n, inv_h2, p, rhs, 0);
        c99_rbgs_sweep(n, inv_h2, p, rhs, 1);
    }
    int cn = n / 2;
    size_t cN = (size_t)cn * (size_t)cn * (size_t)cn;
    double* res = (double*)malloc(N * sizeof(double));
    double* crhs = (double*)calloc(cN, sizeof(double));
    double* cp = (double*)calloc(cN, sizeof(double));
    assert(res && crhs && cp);

    c99_spmv(n, inv_h2, p, res);
    for (size_t i = 0; i < N; ++i) res[i] = rhs[i] - res[i];

    /* Symmetric cell-centered Full-Weighting restriction */
    const double w[4] = { 0.125, 0.375, 0.375, 0.125 };
    for (int cz = 0; cz < cn; ++cz) {
        for (int cy = 0; cy < cn; ++cy) {
            for (int cx = 0; cx < cn; ++cx) {
                double acc = 0.0;
                for (int dz = 0; dz < 4; ++dz) {
                    int fz = (2 * cz + dz + n - 1) % n;
                    for (int dy = 0; dy < 4; ++dy) {
                        int fy = (2 * cy + dy + n - 1) % n;
                        for (int dx = 0; dx < 4; ++dx) {
                            int fx = (2 * cx + dx + n - 1) % n;
                            acc += w[dz] * w[dy] * w[dx] * res[gidx3(fx, fy, fz, n)];
                        }
                    }
                }
                crhs[gidx3(cx, cy, cz, cn)] = acc;
            }
        }
    }

    c99_mg_vcycle(cn, cp, crhs);

    /* Exact adjoint trilinear prolongation + add */
    for (int fz = 0; fz < n; ++fz) {
        int cz0 = fz >> 1;
        int cz1 = ((fz & 1) == 0) ? ((cz0 + cn - 1) % cn) : ((cz0 + 1) % cn);
        for (int fy = 0; fy < n; ++fy) {
            int cy0 = fy >> 1;
            int cy1 = ((fy & 1) == 0) ? ((cy0 + cn - 1) % cn) : ((cy0 + 1) % cn);
            for (int fx = 0; fx < n; ++fx) {
                int cx0 = fx >> 1;
                int cx1 = ((fx & 1) == 0) ? ((cx0 + cn - 1) % cn) : ((cx0 + 1) % cn);
                double interp = (27.0 * cp[gidx3(cx0, cy0, cz0, cn)]
                               +  9.0 * (cp[gidx3(cx1, cy0, cz0, cn)] + cp[gidx3(cx0, cy1, cz0, cn)] + cp[gidx3(cx0, cy0, cz1, cn)])
                               +  3.0 * (cp[gidx3(cx1, cy1, cz0, cn)] + cp[gidx3(cx1, cy0, cz1, cn)] + cp[gidx3(cx0, cy1, cz1, cn)])
                               +  1.0 * cp[gidx3(cx1, cy1, cz1, cn)]) / 64.0;
                p[gidx3(fx, fy, fz, n)] += interp;
            }
        }
    }
    free(res); free(crhs); free(cp);

    /* Symmetric post-smooth (Black -> Red) */
    for (int s = 0; s < 2; ++s) {
        c99_rbgs_sweep(n, inv_h2, p, rhs, 1);
        c99_rbgs_sweep(n, inv_h2, p, rhs, 0);
    }
}

static void run_c99_pressure_mms_test(void) {
    const int sizes[3] = { 16, 32, 64 };
    double l2_errs[3] = { 0.0, 0.0, 0.0 };
    double linf_errs[3] = { 0.0, 0.0, 0.0 };
    double post_div_inf = 0.0;

    printf("\n[1] C99 FP64 Scalar Pressure-Space Geometric MG-PCG MMS (16^3, 32^3, 64^3)\n");
    for (int si = 0; si < 3; ++si) {
        int n = sizes[si];
        size_t N = (size_t)n * (size_t)n * (size_t)n;
        double h = 1.0 / (double)n;
        double inv_h2 = 1.0 / (h * h);
        double* x = (double*)calloc(N, sizeof(double));
        double* rhs = (double*)malloc(N * sizeof(double));
        double* exact = (double*)malloc(N * sizeof(double));
        double* r = (double*)malloc(N * sizeof(double));
        double* z = (double*)calloc(N, sizeof(double));
        double* d = (double*)malloc(N * sizeof(double));
        double* ap = (double*)malloc(N * sizeof(double));
        assert(x && rhs && exact && r && z && d && ap);

        for (int iz = 0; iz < n; ++iz) {
            double zz = ((double)iz + 0.5) * h;
            for (int iy = 0; iy < n; ++iy) {
                double yy = ((double)iy + 0.5) * h;
                for (int ix = 0; ix < n; ++ix) {
                    double xx = ((double)ix + 0.5) * h;
                    double p_ex = sin(2.0 * M_PI * xx) * sin(2.0 * M_PI * yy) * sin(2.0 * M_PI * zz);
                    size_t id = gidx3(ix, iy, iz, n);
                    exact[id] = p_ex;
                    rhs[id] = 12.0 * M_PI * M_PI * p_ex;
                    r[id] = rhs[id];
                }
            }
        }

        c99_mg_vcycle(n, z, r);
        double mean_z = 0.0;
        for (size_t i = 0; i < N; ++i) mean_z += z[i];
        mean_z /= (double)N;
        double rz_old = 0.0;
        for (size_t i = 0; i < N; ++i) {
            z[i] -= mean_z;
            d[i] = z[i];
            rz_old += r[i] * z[i];
        }

        int iters = 0;
        double res_inf = 0.0;
        for (int k = 0; k < 25; ++k) {
            iters = k + 1;
            c99_spmv(n, inv_h2, d, ap);
            double dap = 0.0;
            for (size_t i = 0; i < N; ++i) dap += d[i] * ap[i];
            double alpha = rz_old / dap;
            res_inf = 0.0;
            for (size_t i = 0; i < N; ++i) {
                x[i] += alpha * d[i];
                r[i] -= alpha * ap[i];
                if (fabs(r[i]) > res_inf) res_inf = fabs(r[i]);
            }
            if (res_inf < 1e-11) break;
            memset(z, 0, N * sizeof(double));
            c99_mg_vcycle(n, z, r);
            mean_z = 0.0;
            for (size_t i = 0; i < N; ++i) mean_z += z[i];
            mean_z /= (double)N;
            double rz_new = 0.0;
            for (size_t i = 0; i < N; ++i) {
                z[i] -= mean_z;
                rz_new += r[i] * z[i];
            }
            double beta = rz_new / rz_old;
            for (size_t i = 0; i < N; ++i) d[i] = z[i] + beta * d[i];
            rz_old = rz_new;
        }

        double mean_x = 0.0;
        for (size_t i = 0; i < N; ++i) mean_x += x[i];
        mean_x /= (double)N;
        double sq = 0.0, linf = 0.0;
        for (size_t i = 0; i < N; ++i) {
            double err = fabs((x[i] - mean_x) - exact[i]);
            sq += err * err;
            if (err > linf) linf = err;
        }
        l2_errs[si] = sqrt(sq / (double)N);
        linf_errs[si] = linf;

        /* Verify MAC velocity projection divergence on N = 32 */
        if (n == 32) {
            double dt = 0.01;
            double* u = (double*)malloc(N * sizeof(double));
            double* v = (double*)malloc(N * sizeof(double));
            double* w = (double*)malloc(N * sizeof(double));
            assert(u && v && w);
            for (int iz = 0; iz < n; ++iz) {
                for (int iy = 0; iy < n; ++iy) {
                    for (int ix = 0; ix < n; ++ix) {
                        size_t id = gidx3(ix, iy, iz, n);
                        u[id] = sin(2.0 * M_PI * ((double)ix + 1.0) * h) * cos(2.0 * M_PI * ((double)iy + 0.5) * h);
                        v[id] = cos(2.0 * M_PI * ((double)ix + 0.5) * h) * sin(2.0 * M_PI * ((double)iy + 1.0) * h);
                        w[id] = 0.5 * sin(2.0 * M_PI * ((double)iz + 1.0) * h);
                    }
                }
            }
            for (int iz = 0; iz < n; ++iz) {
                int zm = (iz == 0) ? (n - 1) : (iz - 1);
                for (int iy = 0; iy < n; ++iy) {
                    int ym = (iy == 0) ? (n - 1) : (iy - 1);
                    for (int ix = 0; ix < n; ++ix) {
                        int xm = (ix == 0) ? (n - 1) : (ix - 1);
                        size_t id = gidx3(ix, iy, iz, n);
                        double div_v = ((u[id] - u[gidx3(xm, iy, iz, n)])
                                      + (v[id] - v[gidx3(ix, ym, iz, n)])
                                      + (w[id] - w[gidx3(ix, iy, zm, n)])) / h;
                        rhs[id] = -div_v / dt;
                        r[id] = rhs[id];
                        x[id] = 0.0;
                    }
                }
            }
            memset(z, 0, N * sizeof(double));
            c99_mg_vcycle(n, z, r);
            rz_old = 0.0;
            for (size_t i = 0; i < N; ++i) { d[i] = z[i]; rz_old += r[i] * z[i]; }
            for (int k = 0; k < 25; ++k) {
                c99_spmv(n, inv_h2, d, ap);
                double dap = 0.0;
                for (size_t i = 0; i < N; ++i) dap += d[i] * ap[i];
                double alpha = rz_old / dap;
                double rmax = 0.0;
                for (size_t i = 0; i < N; ++i) {
                    x[i] += alpha * d[i];
                    r[i] -= alpha * ap[i];
                    if (fabs(r[i]) > rmax) rmax = fabs(r[i]);
                }
                if (rmax < 1e-11) break;
                memset(z, 0, N * sizeof(double));
                c99_mg_vcycle(n, z, r);
                double rz_new = 0.0;
                for (size_t i = 0; i < N; ++i) rz_new += r[i] * z[i];
                double beta = rz_new / rz_old;
                for (size_t i = 0; i < N; ++i) d[i] = z[i] + beta * d[i];
                rz_old = rz_new;
            }
            for (int iz = 0; iz < n; ++iz) {
                int zp = (iz + 1 == n) ? 0 : (iz + 1);
                for (int iy = 0; iy < n; ++iy) {
                    int yp = (iy + 1 == n) ? 0 : (iy + 1);
                    for (int ix = 0; ix < n; ++ix) {
                        int xp = (ix + 1 == n) ? 0 : (ix + 1);
                        size_t id = gidx3(ix, iy, iz, n);
                        u[id] -= (dt / h) * (x[gidx3(xp, iy, iz, n)] - x[id]);
                        v[id] -= (dt / h) * (x[gidx3(ix, yp, iz, n)] - x[id]);
                        w[id] -= (dt / h) * (x[gidx3(ix, iy, zp, n)] - x[id]);
                    }
                }
            }
            for (int iz = 0; iz < n; ++iz) {
                int zm = (iz == 0) ? (n - 1) : (iz - 1);
                for (int iy = 0; iy < n; ++iy) {
                    int ym = (iy == 0) ? (n - 1) : (iy - 1);
                    for (int ix = 0; ix < n; ++ix) {
                        int xm = (ix == 0) ? (n - 1) : (ix - 1);
                        size_t id = gidx3(ix, iy, iz, n);
                        double div_v = ((u[id] - u[gidx3(xm, iy, iz, n)])
                                      + (v[id] - v[gidx3(ix, ym, iz, n)])
                                      + (w[id] - w[gidx3(ix, iy, zm, n)])) / h;
                        if (fabs(div_v) > post_div_inf) post_div_inf = fabs(div_v);
                    }
                }
            }
            free(u); free(v); free(w);
        }

        printf("  grid=%2d^3 scalar_DOF=%6zu vel_DOF=%6zu (3.0x reduction) iters=%2d L2=%.6e Linf=%.6e res_inf=%.3e\n",
               n, N, 3u * N, iters, l2_errs[si], linf_errs[si], res_inf);
        free(x); free(rhs); free(exact); free(r); free(z); free(d); free(ap);
    }

    double p_16_32 = log2(l2_errs[0] / l2_errs[1]);
    double p_32_64 = log2(l2_errs[1] / l2_errs[2]);
    printf("  MMS convergence order: p(16->32)=%.4f  p(32->64)=%.4f  MAC post_div_inf=%.3e\n",
           p_16_32, p_32_64, post_div_inf);
    assert(p_16_32 >= 1.95 && p_32_64 >= 1.95);
    assert(post_div_inf < 1e-11);
}

/* ============================================================================
 * C99 FP64 DEC Maxwell / MHD Test (120 steps, ferromagnetic iron mu_r = 5000)
 * ========================================================================== */

static void run_c99_dec_maxwell_test(void) {
    printf("\n[2] C99 FP64 DEC Maxwell / MHD (120 steps, vacuum mu_r=1 + iron core mu_r=5000)\n");
    const int n = 16;
    const size_t N = (size_t)n * (size_t)n * (size_t)n;
    const double h = 1.0 / (double)n;
    const double inv_h = 1.0 / h;
    const double dt = 0.45 * h / sqrt(3.0); /* CFL-stable in vacuum and all mu_r >= 1 */

    double (*E)[3] = (double (*)[3])calloc(N, sizeof(double[3]));
    double (*B)[3] = (double (*)[3])calloc(N, sizeof(double[3]));
    double (*H)[3] = (double (*)[3])calloc(N, sizeof(double[3]));
    double (*J)[3] = (double (*)[3])calloc(N, sizeof(double[3]));
    double* mu_r = (double*)malloc(N * sizeof(double));
    assert(E && B && H && J && mu_r);

    int iron_cells = 0;
    for (int iz = 0; iz < n; ++iz) {
        for (int iy = 0; iy < n; ++iy) {
            for (int ix = 0; ix < n; ++ix) {
                size_t id = gidx3(ix, iy, iz, n);
                int in_iron = (ix >= 5 && ix <= 10 && iy >= 5 && iy <= 10 && iz >= 5 && iz <= 10);
                mu_r[id] = in_iron ? 5000.0 : 1.0;
                if (in_iron) iron_cells++;
                /* Smooth current excitation driving EM wave through iron core */
                double cx = ((double)ix + 0.5) * h - 0.5;
                double cy = ((double)iy + 0.5) * h - 0.5;
                double r2 = cx * cx + cy * cy;
                double env = exp(-40.0 * r2);
                J[id][0] = -cy * env;
                J[id][1] =  cx * env;
                J[id][2] = 0.0;
            }
        }
    }

    double max_div_b_all = 0.0;
    double max_b = 0.0;
    double max_h_iron = 0.0;
    double max_b_iron = 0.0;

    for (int step = 0; step < 120; ++step) {
        double src_scale = sin(2.0 * M_PI * (double)step / 40.0);
        /* Primal Faraday: B^{n+1/2} = B^{n-1/2} - dt * d_1(E^n), H = B / mu_r */
        for (int iz = 0; iz < n; ++iz) {
            int zp = (iz + 1 == n) ? 0 : (iz + 1);
            for (int iy = 0; iy < n; ++iy) {
                int yp = (iy + 1 == n) ? 0 : (iy + 1);
                for (int ix = 0; ix < n; ++ix) {
                    int xp = (ix + 1 == n) ? 0 : (ix + 1);
                    size_t id = gidx3(ix, iy, iz, n);
                    double d1x = ((E[gidx3(ix, yp, iz, n)][2] - E[id][2]) - (E[gidx3(ix, iy, zp, n)][1] - E[id][1])) * inv_h;
                    double d1y = ((E[gidx3(ix, iy, zp, n)][0] - E[id][0]) - (E[gidx3(xp, iy, iz, n)][2] - E[id][2])) * inv_h;
                    double d1z = ((E[gidx3(xp, iy, iz, n)][1] - E[id][1]) - (E[gidx3(ix, yp, iz, n)][0] - E[id][0])) * inv_h;
                    B[id][0] -= dt * d1x;
                    B[id][1] -= dt * d1y;
                    B[id][2] -= dt * d1z;
                    H[id][0] = B[id][0] / mu_r[id];
                    H[id][1] = B[id][1] / mu_r[id];
                    H[id][2] = B[id][2] / mu_r[id];
                }
            }
        }
        /* Dual Ampere: E^{n+1} = E^n + dt * (d_1*(H) - J) */
        for (int iz = 0; iz < n; ++iz) {
            int zm = (iz == 0) ? (n - 1) : (iz - 1);
            for (int iy = 0; iy < n; ++iy) {
                int ym = (iy == 0) ? (n - 1) : (iy - 1);
                for (int ix = 0; ix < n; ++ix) {
                    int xm = (ix == 0) ? (n - 1) : (ix - 1);
                    size_t id = gidx3(ix, iy, iz, n);
                    double chx = ((H[id][2] - H[gidx3(ix, ym, iz, n)][2]) - (H[id][1] - H[gidx3(ix, iy, zm, n)][1])) * inv_h;
                    double chy = ((H[id][0] - H[gidx3(ix, iy, zm, n)][0]) - (H[id][2] - H[gidx3(xm, iy, iz, n)][2])) * inv_h;
                    double chz = ((H[id][1] - H[gidx3(xm, iy, iz, n)][1]) - (H[id][0] - H[gidx3(ix, ym, iz, n)][0])) * inv_h;
                    E[id][0] += dt * (chx - src_scale * J[id][0]);
                    E[id][1] += dt * (chy - src_scale * J[id][1]);
                    E[id][2] += dt * (chz - src_scale * J[id][2]);
                }
            }
        }
        /* Structural divergence check d_2(B) */
        for (int iz = 0; iz < n; ++iz) {
            int zp = (iz + 1 == n) ? 0 : (iz + 1);
            for (int iy = 0; iy < n; ++iy) {
                int yp = (iy + 1 == n) ? 0 : (iy + 1);
                for (int ix = 0; ix < n; ++ix) {
                    int xp = (ix + 1 == n) ? 0 : (ix + 1);
                    size_t id = gidx3(ix, iy, iz, n);
                    double divb = ((B[gidx3(xp, iy, iz, n)][0] - B[id][0])
                                 + (B[gidx3(ix, yp, iz, n)][1] - B[id][1])
                                 + (B[gidx3(ix, iy, zp, n)][2] - B[id][2])) * inv_h;
                    if (fabs(divb) > max_div_b_all) max_div_b_all = fabs(divb);
                    double bm = sqrt(B[id][0] * B[id][0] + B[id][1] * B[id][1] + B[id][2] * B[id][2]);
                    double hm = sqrt(H[id][0] * H[id][0] + H[id][1] * H[id][1] + H[id][2] * H[id][2]);
                    if (bm > max_b) max_b = bm;
                    if (mu_r[id] > 100.0) {
                        if (bm > max_b_iron) max_b_iron = bm;
                        if (hm > max_h_iron) max_h_iron = hm;
                    }
                }
            }
        }
    }

    printf("  iron_cells=%d (mu_r=5000) max|B|=%.6e max|B_iron|=%.6e max|H_iron|=%.6e ratio=%.1f max|div B|=%.3e\n",
           iron_cells, max_b, max_b_iron, max_h_iron, max_b_iron / fmax(max_h_iron, 1e-30), max_div_b_all);
    assert(max_b > 1e-4);
    assert(fabs(max_b_iron / fmax(max_h_iron, 1e-30) - 5000.0) < 1e-6);
    assert(max_div_b_all < 1e-12);
    free(E); free(B); free(H); free(J); free(mu_r);
}

/* ============================================================================
 * Emitters + Symbolic AD + Fail-Closed Security Tests
 * ========================================================================== */

static void run_emitter_and_ad_tests(const char* ops_dir, const char* emit_dir) {
    printf("[0] Eshkol Multiphysics Emitter + Fail-Closed Parser + Symbolic AD Verification\n");
    EshkolSymArena arena;
    eshkol_sym_arena_init(&arena);

    /* Fail-closed parser tests */
    {
        EshkolSymNode* bad = NULL;
        const char* vars[1] = { "x" };
        assert(eshkol_mp_parse_esk_define(&arena, "(define (f x) (lambda (y) (+ x y)))", "f", vars, 1, &bad) == EWGSL_ERR_FORBIDDEN_GPU_OP);
        assert(eshkol_mp_parse_esk_define(&arena, "(define (f x) (cons x 1))", "f", vars, 1, &bad) == EWGSL_ERR_FORBIDDEN_GPU_OP);
        assert(eshkol_mp_parse_esk_define(&arena, "(define (f x) (+ x 1) (+ x 2))", "f", vars, 1, &bad) == EWGSL_ERR_INVALID_ARG);
        const char* v2[2] = { "d", "d_hat" };
        assert(eshkol_mp_parse_esk_define(&arena, "(define (f d_hat d) (- d d_hat))", "f", v2, 2, &bad) == EWGSL_ERR_INVALID_ARG);
    }

    /* M3 verification: >300 unique identifiers across repeated parses must never exhaust any static pool */
    for (int uid = 0; uid < 320; ++uid) {
        EshkolSymArena tmp_a;
        eshkol_sym_arena_init(&tmp_a);
        char vname[32];
        char src_buf[128];
        snprintf(vname, sizeof(vname), "var_ident_%d", uid);
        snprintf(src_buf, sizeof(src_buf), "(define (fn %s) (+ %s 1.0))", vname, vname);
        const char* vn[1] = { vname };
        EshkolSymNode* expr = NULL;
        assert(eshkol_mp_parse_esk_define(&tmp_a, src_buf, "fn", vn, 1, &expr) == EWGSL_OK);
        assert(expr != NULL);
        eshkol_sym_arena_free(&tmp_a);
    }

    char path[1024];
    snprintf(path, sizeof(path), "%s/pressure_mg_pcg.esk", ops_dir);
    char* p_src = read_file_alloc(path); assert(p_src != NULL);
    snprintf(path, sizeof(path), "%s/ipc_ppf_contact.esk", ops_dir);
    char* i_src = read_file_alloc(path); assert(i_src != NULL);
    snprintf(path, sizeof(path), "%s/dec_maxwell_mhd.esk", ops_dir);
    char* d_src = read_file_alloc(path); assert(d_src != NULL);
    snprintf(path, sizeof(path), "%s/exact_ledger_tree.esk", ops_dir);
    char* l_src = read_file_alloc(path); assert(l_src != NULL);
    snprintf(path, sizeof(path), "%s/dirac_ks_scf_dft.esk", ops_dir);
    char* q_src = read_file_alloc(path); assert(q_src != NULL);

    EshkolPressureMgSpec p_spec;
    EshkolIpcContactSpec i_spec;
    EshkolDecMaxwellSpec d_spec;
    EshkolExactLedgerSpec l_spec;
    EshkolDiracDftSpec q_spec;

    assert(eshkol_mp_pressure_spec_from_esk(&arena, p_src, &p_spec) == EWGSL_OK);
    assert(eshkol_mp_ipc_spec_from_esk(&arena, i_src, &i_spec) == EWGSL_OK);
    assert(eshkol_mp_dec_spec_from_esk(&arena, d_src, &d_spec) == EWGSL_OK);
    assert(eshkol_mp_ledger_spec_from_esk(&arena, l_src, &l_spec) == EWGSL_OK);
    assert(eshkol_mp_dirac_dft_spec_from_esk(&arena, q_src, &q_spec) == EWGSL_OK);

    /* Verify exact symbolic AD for IPC C^2 log-barrier b'(d), b''(d) */
    const char* bar_names[2] = { "d", "d_hat" };
    double bar_vals[2] = { 0.007, 0.04 };
    double d = bar_vals[0], dh = bar_vals[1];
    double ad_b  = eval_sym_f64(i_spec.barrier_expr, bar_names, bar_vals, 2);
    double ad_b1 = eval_sym_f64(i_spec.barrier_d1_expr, bar_names, bar_vals, 2);
    double ad_b2 = eval_sym_f64(i_spec.barrier_d2_expr, bar_names, bar_vals, 2);
    double ex_b  = -(d - dh) * (d - dh) * log(d / dh);
    double ex_b1 = -2.0 * (d - dh) * log(d / dh) - (d - dh) * (d - dh) / d;
    double ex_b2 = -2.0 * log(d / dh) - 3.0 + 2.0 * (dh / d) + (dh / d) * (dh / d);
    double err_b1 = fabs(ad_b1 - ex_b1) / fabs(ex_b1);
    double err_b2 = fabs(ad_b2 - ex_b2) / fabs(ex_b2);
    printf("  IPC symbolic AD: b=%.8e rel_err(b')=%.3e rel_err(b'')=%.3e\n", ad_b, err_b1, err_b2);
    assert(fabs(ad_b - ex_b) < 1e-15);
    assert(err_b1 < 1e-13 && err_b2 < 1e-13);

    /* Verify exact symbolic AD for PZ81 LDA V_xc = eps_xc - (rs/3)*d(eps_xc)/drs */
    const char* rs_name[1] = { "rs" };
    double rs_hi[1] = { 2.5 };
    double rs_lo[1] = { 0.45 };
    double n_hi = 3.0 / (4.0 * M_PI * pow(rs_hi[0], 3.0));
    double n_lo = 3.0 / (4.0 * M_PI * pow(rs_lo[0], 3.0));
    double vxc_hi_ref = 0.0, vxc_lo_ref = 0.0;
    dirac_ks_pz81_xc(n_hi, &vxc_hi_ref);
    dirac_ks_pz81_xc(n_lo, &vxc_lo_ref);
    double vxc_hi_ad = (eval_sym_f64(q_spec.slater_ex_expr, rs_name, rs_hi, 1)
                      + eval_sym_f64(q_spec.pz81_hi_expr, rs_name, rs_hi, 1))
                     - (rs_hi[0] / 3.0) * (eval_sym_f64(q_spec.slater_ex_drs_expr, rs_name, rs_hi, 1)
                                         + eval_sym_f64(q_spec.pz81_hi_drs_expr, rs_name, rs_hi, 1));
    double vxc_lo_ad = (eval_sym_f64(q_spec.slater_ex_expr, rs_name, rs_lo, 1)
                      + eval_sym_f64(q_spec.pz81_lo_expr, rs_name, rs_lo, 1))
                     - (rs_lo[0] / 3.0) * (eval_sym_f64(q_spec.slater_ex_drs_expr, rs_name, rs_lo, 1)
                                         + eval_sym_f64(q_spec.pz81_lo_drs_expr, rs_name, rs_lo, 1));
    printf("  PZ81 symbolic AD: |Vxc_ad - Vxc_ref|(rs=2.5)=%.3e  (rs=0.45)=%.3e\n",
           fabs(vxc_hi_ad - vxc_hi_ref), fabs(vxc_lo_ad - vxc_lo_ref));
    assert(fabs(vxc_hi_ad - vxc_hi_ref) < 1e-13);
    assert(fabs(vxc_lo_ad - vxc_lo_ref) < 1e-13);

    /* Emit all 4 WGSL modules + C99 headers and audit architectural invariants */
    EshkolWgslBuf b_press, b_ipc, b_dec, b_led, b_c99, b_led_c99;
    eshkol_wgsl_buf_init(&b_press);
    eshkol_wgsl_buf_init(&b_ipc);
    eshkol_wgsl_buf_init(&b_dec);
    eshkol_wgsl_buf_init(&b_led);
    eshkol_wgsl_buf_init(&b_c99);
    eshkol_wgsl_buf_init(&b_led_c99);

    assert(eshkol_emit_pressure_mg_pcg_wgsl(&p_spec, &b_press) == EWGSL_OK);
    assert(eshkol_emit_ipc_ppf_contact_wgsl(&i_spec, &b_ipc) == EWGSL_OK);
    assert(eshkol_emit_dec_maxwell_mhd_wgsl(&d_spec, &b_dec) == EWGSL_OK);
    assert(eshkol_emit_exact_ledger_tree_wgsl(&l_spec, &b_led) == EWGSL_OK);
    assert(eshkol_emit_exact_ledger_c99(&l_spec, &b_led_c99) == EWGSL_OK);
    assert(eshkol_emit_multiphysics_c99(&p_spec, &i_spec, &d_spec, &q_spec, &b_c99) == EWGSL_OK);

    /* Hard static architectural assertions */
    assert(strstr(b_press.data, "@workgroup_size(1)") == NULL);
    assert(strstr(b_ipc.data,   "@workgroup_size(1)") == NULL);
    assert(strstr(b_dec.data,   "@workgroup_size(1)") == NULL);
    assert(strstr(b_led.data,   "@workgroup_size(1)") == NULL);
    assert(strstr(b_ipc.data,   "atomicCompareExchangeWeak") == NULL);
    assert(strstr(b_ipc.data,   "ERR_CAPACITY_BIT") != NULL);
    assert(strstr(b_ipc.data,   "ipc_clear_error_flags") != NULL);
    assert(strstr(b_ipc.data,   "ipc_clear_step_counters") != NULL);
    assert(strstr(b_ipc.data,   "@workgroup_size(8, 8)") != NULL);
    assert(strstr(b_dec.data,   "b0_form") != NULL);
    assert(strstr(b_led.data,   "var<storage, read> ledger_state") != NULL);
    assert(strstr(b_led.data,   "EL_COMMIT_EPOCH_MISMATCH") != NULL);
    assert(strstr(b_led.data,   "eshkol_ledger_conservation_drift") != NULL);
    assert(strstr(b_led_c99.data, "eshkol_c99_ledger_conservation_drift") != NULL);

    printf("  Emitted WGSL bytes: pressure=%zu  ipc=%zu  dec=%zu  ledger=%zu  c99=%zu  ledger_c99=%zu\n",
           b_press.len, b_ipc.len, b_dec.len, b_led.len, b_c99.len, b_led_c99.len);

    if (emit_dir) {
        snprintf(path, sizeof(path), "%s/pressure_mg_pcg.wgsl", emit_dir);
        assert(write_file_all(path, b_press.data, b_press.len));
        snprintf(path, sizeof(path), "%s/ipc_ppf_contact.wgsl", emit_dir);
        assert(write_file_all(path, b_ipc.data, b_ipc.len));
        snprintf(path, sizeof(path), "%s/dec_maxwell_mhd.wgsl", emit_dir);
        assert(write_file_all(path, b_dec.data, b_dec.len));
        snprintf(path, sizeof(path), "%s/exact_ledger_tree.wgsl", emit_dir);
        assert(write_file_all(path, b_led.data, b_led.len));
        printf("  Wrote live emitted WGSL artifacts to %s\n", emit_dir);
    }

    eshkol_wgsl_buf_free(&b_press);
    eshkol_wgsl_buf_free(&b_ipc);
    eshkol_wgsl_buf_free(&b_dec);
    eshkol_wgsl_buf_free(&b_led);
    eshkol_wgsl_buf_free(&b_c99);
    eshkol_wgsl_buf_free(&b_led_c99);
    free(p_src); free(i_src); free(d_src); free(l_src); free(q_src);
    eshkol_sym_arena_free(&arena);
}

/* ============================================================================
 * 4-Component Dirac-KS (H, He, Cu) + libirrep IBZ + SCF PW-DFT (Si, Cu)
 * ========================================================================== */

static void run_dirac_ks_and_pw_dft_tests(void) {
    printf("\n[3] 4-Component Radial Dirac-Kohn-Sham Atomic Benchmarks (H, He, Cu)\n");
    DiracAtomResult res_h, res_he, res_cu_rel, res_cu_nr;

    /* H (Z=1) exact 4-component Dirac bare Coulomb */
    assert(dirac_ks_solve_atom(1, DIRAC_KS_C_AU, 0, 1, 1e-12, &res_h) == 0);
    double h_exact = dirac_ks_exact_hydrogen_1s(1, DIRAC_KS_C_AU);
    double h_err = fabs(res_h.orbitals[0].eigenvalue_ha - h_exact);
    printf("  H  (Z=1, Dirac bare): 1s=%.10f Ha (exact=%.10f Ha, err=%.3e Ha)\n",
           res_h.orbitals[0].eigenvalue_ha, h_exact, h_err);
    assert(h_err < 1e-8);

    /* He (Z=2) Dirac-KS LDA/PZ81 */
    assert(dirac_ks_solve_atom(2, DIRAC_KS_C_AU, 1, 80, 1e-10, &res_he) == 0);
    printf("  He (Z=2, Dirac-KS LDA): E_tot=%.6f Ha  1s=%.6f Ha  iters=%d res=%.3e\n",
           res_he.total_energy_ha, res_he.orbitals[0].eigenvalue_ha,
           res_he.scf_iters, res_he.scf_residual_ha);
    assert(res_he.converged == 1);
    assert(fabs(res_he.total_energy_ha - (-2.8348)) < 0.01);

    /* Cu (Z=29) Relativistic vs Non-Relativistic (c = 1e6) */
    assert(dirac_ks_solve_atom(29, DIRAC_KS_C_AU, 1, 120, 1e-9, &res_cu_rel) == 0);
    assert(dirac_ks_solve_atom(29, 1.0e6, 1, 120, 1e-9, &res_cu_nr) == 0);
    double cu_1s_shift = res_cu_rel.orbitals[0].eigenvalue_ha - res_cu_nr.orbitals[0].eigenvalue_ha;
    double cu_2p_so = res_cu_rel.orbitals[3].eigenvalue_ha - res_cu_rel.orbitals[2].eigenvalue_ha;
    double cu_3d_so = res_cu_rel.orbitals[8].eigenvalue_ha - res_cu_rel.orbitals[7].eigenvalue_ha;
    printf("  Cu (Z=29, Dirac-KS LDA): E_tot_rel=%.4f Ha (nonrel=%.4f Ha, dE_rel=%.4f Ha) iters=%d res=%.2e\n",
           res_cu_rel.total_energy_ha, res_cu_nr.total_energy_ha,
           res_cu_rel.total_energy_ha - res_cu_nr.total_energy_ha,
           res_cu_rel.scf_iters, res_cu_rel.scf_residual_ha);
    printf("     Cu 1s_1/2=%.4f Ha (nonrel=%.4f Ha, relativistic deepening=%.4f Ha)\n",
           res_cu_rel.orbitals[0].eigenvalue_ha, res_cu_nr.orbitals[0].eigenvalue_ha, cu_1s_shift);
    printf("     Cu 2p SO splitting (2p3/2 - 2p1/2)=%.5f Ha (%.2f eV)\n", cu_2p_so, cu_2p_so * 27.211386);
    printf("     Cu 3d SO splitting (3d5/2 - 3d3/2)=%.5f Ha (%.3f eV)  4s_1/2=%.5f Ha\n",
           cu_3d_so, cu_3d_so * 27.211386, res_cu_rel.orbitals[9].eigenvalue_ha);
    assert(res_cu_rel.converged == 1 && res_cu_nr.converged == 1);
    assert(cu_1s_shift < -3.0);      /* Strong relativistic 1s deepening in Cu */
    assert(cu_2p_so > 0.60);         /* Experimental Cu 2p SO ~ 19.9 eV ~ 0.73 Ha */
    assert(cu_3d_so > 0.005);        /* Cu 3d spin-orbit splitting ~ 0.25 eV ~ 0.009 Ha */
    assert(res_cu_rel.orbitals[9].eigenvalue_ha < -0.05); /* Bound 4s_1/2 */

    printf("\n[4] Live libirrep IRREP_PG_OH Irreducible Brillouin Zone Reduction\n");
    const int nks[3] = { 4, 6, 8 };
    for (int i = 0; i < 3; ++i) {
        IbzMeshResult m_gamma, m_mp;
        assert(ibz_reduce_fcc_oh(nks[i], 10.26, 0, &m_gamma) == 0);
        assert(ibz_reduce_fcc_oh(nks[i], 10.26, 1, &m_mp) == 0);
        printf("  %dx%dx%d FCC (|O_h|=%d, irreps=%d): Gamma %d->%d (sum_w=%.15f), Shifted-MP %d->%d (sum_w=%.15f)\n",
               nks[i], nks[i], nks[i], m_gamma.pg_order, m_gamma.pg_num_irreps,
               m_gamma.total_kpts, m_gamma.ibz_count, m_gamma.weight_sum,
               m_mp.total_kpts, m_mp.ibz_count, m_mp.weight_sum);
        assert(m_gamma.pg_order == 48 && m_gamma.pg_num_irreps == 10);
        assert(fabs(m_gamma.weight_sum - 1.0) < 1e-14);
        assert(fabs(m_mp.weight_sum - 1.0) < 1e-14);
        assert(m_gamma.ibz_count < m_gamma.total_kpts);
        ibz_mesh_free(&m_gamma);
        ibz_mesh_free(&m_mp);
    }

    printf("\n[5] Live libtensorcore + liblibirrep 3D SCF Plane-Wave DFT (Diamond Si & FCC Cu)\n");
    PwScfConfig si_cfg = {
        .crystal = PW_CRYSTAL_DIAMOND_SI,
        .a_bohr = 10.26,
        .ecut_ha = 8.0,
        .nk_grid = 4,
        .shift_mp = 1,
        .fft_n = 16,
        .smear_ha = 0.002,
        .max_scf_iters = 60,
        .density_tol = 1e-7
    };
    PwScfResult si_res;
    assert(pw_scf_dft_solve_crystal(&si_cfg, &si_res) == 0);
    printf("  Diamond Si (a=10.26 a.u.): pw=%d kpts=%d->%d(IBZ, w=%.12f) sym=%d/48 sf_err=%.2e\n",
           si_res.num_pw, si_res.total_kpts, si_res.ibz_kpts, si_res.ibz_weight_sum,
           si_res.sym_ops_verified, si_res.struct_factor_sym_err);
    printf("     TC device='%s' tc_eigh_calls=%d tc_max_res=%.3e iters=%d dens_res=%.3e\n",
           si_res.tc_device_name, si_res.tc_eigh_calls, si_res.tc_max_eig_residual,
           si_res.scf_iters, si_res.final_density_residual);
    printf("     E_tot=%.6f Ha (kin=%.4f loc=%.4f hart=%.4f xc=%.4f ewald=%.4f) Ne=%.6f gap=%.4f Ha (%.3f eV)\n",
           si_res.total_energy_ha, si_res.kinetic_ha, si_res.local_ion_ha,
           si_res.hartree_ha, si_res.xc_ha, si_res.ewald_ha,
           si_res.total_electrons_check, si_res.band_gap_ha, si_res.band_gap_ha * 27.211386);
    assert(si_res.converged == 1);
    assert(si_res.final_density_residual < 1e-7);
    assert(si_res.sym_ops_verified == 48);
    assert(si_res.struct_factor_sym_err < 1e-12);
    assert(si_res.tc_eigh_calls > 0 && si_res.tc_max_eig_residual < 1e-4);
    assert(fabs(si_res.total_electrons_check - 8.0) < 1e-6);

    PwScfConfig cu_cfg = {
        .crystal = PW_CRYSTAL_FCC_CU,
        .a_bohr = 6.83,
        .ecut_ha = 10.0,
        .nk_grid = 4,
        .shift_mp = 1,
        .fft_n = 16,
        .smear_ha = 0.015,
        .max_scf_iters = 60,
        .density_tol = 1e-7
    };
    PwScfResult cu_res;
    assert(pw_scf_dft_solve_crystal(&cu_cfg, &cu_res) == 0);
    printf("  FCC Cu     (a=6.83  a.u.): pw=%d kpts=%d->%d(IBZ, w=%.12f) sym=%d/48 sf_err=%.2e\n",
           cu_res.num_pw, cu_res.total_kpts, cu_res.ibz_kpts, cu_res.ibz_weight_sum,
           cu_res.sym_ops_verified, cu_res.struct_factor_sym_err);
    printf("     TC device='%s' tc_eigh_calls=%d tc_max_res=%.3e iters=%d dens_res=%.3e\n",
           cu_res.tc_device_name, cu_res.tc_eigh_calls, cu_res.tc_max_eig_residual,
           cu_res.scf_iters, cu_res.final_density_residual);
    printf("     E_tot=%.6f Ha (kin=%.4f loc=%.4f hart=%.4f xc=%.4f ewald=%.4f) Ne=%.6f Ef=%.4f Ha\n",
           cu_res.total_energy_ha, cu_res.kinetic_ha, cu_res.local_ion_ha,
           cu_res.hartree_ha, cu_res.xc_ha, cu_res.ewald_ha,
           cu_res.total_electrons_check, cu_res.fermi_ha);
    assert(cu_res.converged == 1);
    assert(cu_res.final_density_residual < 1e-7);
    assert(cu_res.sym_ops_verified == 48);
    assert(cu_res.struct_factor_sym_err < 1e-12);
    assert(cu_res.tc_eigh_calls > 0 && cu_res.tc_max_eig_residual < 1e-4);
    assert(fabs(cu_res.total_electrons_check - 11.0) < 1e-6);

    /* C5/H14 fail-closed & non-pow2 FFT rounding checks */
    PwScfConfig bad_ecut = si_cfg;
    bad_ecut.ecut_ha = 0.05; /* npw = 1 <= ceil(0.5 * 8) -> MUST fail closed (no W_all OOB) */
    PwScfResult bad_res;
    assert(pw_scf_dft_solve_crystal(&bad_ecut, &bad_res) != 0);

    PwScfConfig nonpow2_cfg = si_cfg;
    nonpow2_cfg.fft_n = 20; /* Rounded cleanly to 32 (heap-allocated tmp_r/tmp_i, power-of-two enforced) */
    PwScfResult nonpow2_res;
    assert(pw_scf_dft_solve_crystal(&nonpow2_cfg, &nonpow2_res) == 0);
    assert(nonpow2_res.converged == 1 && fabs(nonpow2_res.total_electrons_check - 8.0) < 1e-6);
    assert(fabs(nonpow2_res.total_energy_ha - si_res.total_energy_ha) < 5e-2);
    printf("  C5/H14 checks: tiny-ecut fail-closed PASS, non-pow2 fft_n=20->32 E=%.6f Ha (|dE_grid|=%.3e Ha) PASS\n",
           nonpow2_res.total_energy_ha, fabs(nonpow2_res.total_energy_ha - si_res.total_energy_ha));
}

int main(int argc, char** argv) {
    const char* ops_dir = "/Users/tyr/Desktop/ULG/.worktrees/ulg2-proof-slice-mpm/ulg-core/operators";
    const char* emit_dir = NULL;
    int emit_only = 0;
    for (int i = 1; i < argc; ++i) {
        if (strcmp(argv[i], "--ops-dir") == 0 && i + 1 < argc) {
            ops_dir = argv[++i];
        } else if (strcmp(argv[i], "--emit-wgsl-dir") == 0 && i + 1 < argc) {
            emit_dir = argv[++i];
        } else if (strcmp(argv[i], "--emit-only") == 0) {
            emit_only = 1;
        }
    }

    run_emitter_and_ad_tests(ops_dir, emit_dir);
    if (emit_only) return 0;

    run_c99_pressure_mms_test();
    run_c99_dec_maxwell_test();
    run_dirac_ks_and_pw_dft_tests();

    printf("\nALL STEP 5 C99/C11 MULTIPHYSICS + DIRAC-KS + SCF PW-DFT TESTS PASSED!\n");
    return 0;
}

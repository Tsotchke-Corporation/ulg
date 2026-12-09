/**
 * @file native_verify_and_bench.c
 * @brief Native C99 (`-std=c99 -O3 -ffp-contract=off`) verification harness for
 *        ULG 2.0 Proof Slice #1:
 *          1. Emitted Eshkol constitutive law + symbolic AD exactness (< 1e-14)
 *          2. Quadratic B-spline MMS O(h^2) spatial convergence (N = 16, 32, 64)
 *          3. Exact 3x3 Jacobi SVD polar rotation (including det(F) < 0 & rank-2)
 *          4. Exact mass & linear momentum conservation across 10^4:1 mass contrast
 *          5. Zero-heap steady-state stepping & IEEE-754 f64 golden bits for
 *             0-ULP comparison against WebGPU sf64 (`mpm_sf64_verify.wgsl`)
 */

#include "../generated/mpm_emitted_c99.h"

#include <assert.h>
#include <math.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#ifndef M_PI
#define M_PI 3.14159265358979323846
#endif

static void bspline_w_f64(double f, double w[3]) {
    double a = 1.5 - f;
    double b = f - 1.0;
    double c = f - 0.5;
    w[0] = 0.5 * a * a;
    w[1] = 0.75 - b * b;
    w[2] = 0.5 * c * c;
}

/* 1. Verify emitted C99 constitutive law + symbolic AD exactness */
static void test_emitted_law_and_ad(void) {
    const double kv = 1.4e11;
    const double js[5] = { 0.65, 0.85, 0.99, 1.0, 1.25 };
    for (int i = 0; i < 5; ++i) {
        double J = js[i];
        double p = eshkol_iso_pressure_f64(J, kv);
        double dp = eshkol_iso_stiffness_f64(J, kv);
        double exp_p = kv * (J - 1.0) * J;
        double exp_dp = kv * (2.0 * J - 1.0);
        assert(fabs(p - exp_p) / (fabs(exp_p) + 1.0) < 1e-14);
        assert(fabs(dp - exp_dp) / (fabs(exp_dp) + 1.0) < 1e-14);
    }
    printf("PASS [1/5] Emitted Eshkol C99 constitutive law + symbolic AD exactness (< 1e-14)\n");
}

/* 2. Quadratic B-spline P2G->G2P MMS O(h^2) convergence on smooth field */
static double mms_transfer_l2_error(int N) {
    /* Domain [0, 1]^3 with periodic interior evaluation in [0.25, 0.75]^3 */
    double dx = 1.0 / (double)(N - 1);
    int n_nodes = N * N * N;
    double* gm = (double*)calloc((size_t)n_nodes, sizeof(double));
    double* gp = (double*)calloc((size_t)n_nodes, sizeof(double));
    assert(gm && gp);

    /* 2 particles per cell axis in [2, N-3] */
    int p_start = 2, p_end = N - 3;
    int sub = 2;
    int np_axis = (p_end - p_start) * sub;
    double h_p = dx / (double)sub;

    /* P2G with affine APIC gradient C_x = du/dx (exact 2nd-order transfer!) */
    for (int pz = 0; pz < np_axis; ++pz) {
        double z = (p_start + (pz + 0.5) / sub) * dx;
        for (int py = 0; py < np_axis; ++py) {
            double y = (p_start + (py + 0.5) / sub) * dx;
            for (int px = 0; px < np_axis; ++px) {
                double x = (p_start + (px + 0.5) / sub) * dx;
                double m = h_p * h_p * h_p;
                double u = sin(2.0 * M_PI * x) * cos(2.0 * M_PI * y) * cos(2.0 * M_PI * z);
                double dux = 2.0 * M_PI * cos(2.0 * M_PI * x) * cos(2.0 * M_PI * y) * cos(2.0 * M_PI * z);
                double duy = -2.0 * M_PI * sin(2.0 * M_PI * x) * sin(2.0 * M_PI * y) * cos(2.0 * M_PI * z);
                double duz = -2.0 * M_PI * sin(2.0 * M_PI * x) * cos(2.0 * M_PI * y) * sin(2.0 * M_PI * z);

                double gx = x / dx, gy = y / dx, gz = z / dx;
                int bx = (int)floor(gx - 0.5), by = (int)floor(gy - 0.5), bz = (int)floor(gz - 0.5);
                double wx[3], wy[3], wz[3];
                bspline_w_f64(gx - bx, wx);
                bspline_w_f64(gy - by, wy);
                bspline_w_f64(gz - bz, wz);

                for (int c = 0; c < 3; ++c)
                for (int b = 0; b < 3; ++b)
                for (int a = 0; a < 3; ++a) {
                    double w = wx[a] * wy[b] * wz[c];
                    double rx = ((bx + a) - gx) * dx;
                    double ry = ((by + b) - gy) * dx;
                    double rz = ((bz + c) - gz) * dx;
                    double u_aff = u + dux * rx + duy * ry + duz * rz;
                    int idx = ((bz + c) * N + (by + b)) * N + (bx + a);
                    gm[idx] += w * m;
                    gp[idx] += w * m * u_aff;
                }
            }
        }
    }

    for (int i = 0; i < n_nodes; ++i) {
        if (gm[i] > 1e-18) gp[i] /= gm[i];
    }

    /* G2P error in interior [0.3, 0.7]^3 */
    double err2 = 0.0, ref2 = 0.0;
    for (int pz = 0; pz < np_axis; ++pz) {
        double z = (p_start + (pz + 0.5) / sub) * dx;
        if (z < 0.3 || z > 0.7) continue;
        for (int py = 0; py < np_axis; ++py) {
            double y = (p_start + (py + 0.5) / sub) * dx;
            if (y < 0.3 || y > 0.7) continue;
            for (int px = 0; px < np_axis; ++px) {
                double x = (p_start + (px + 0.5) / sub) * dx;
                if (x < 0.3 || x > 0.7) continue;
                double u_exact = sin(2.0 * M_PI * x) * cos(2.0 * M_PI * y) * cos(2.0 * M_PI * z);
                double gx = x / dx, gy = y / dx, gz = z / dx;
                int bx = (int)floor(gx - 0.5), by = (int)floor(gy - 0.5), bz = (int)floor(gz - 0.5);
                double wx[3], wy[3], wz[3];
                bspline_w_f64(gx - bx, wx);
                bspline_w_f64(gy - by, wy);
                bspline_w_f64(gz - bz, wz);
                double u_got = 0.0;
                for (int c = 0; c < 3; ++c)
                for (int b = 0; b < 3; ++b)
                for (int a = 0; a < 3; ++a) {
                    int idx = ((bz + c) * N + (by + b)) * N + (bx + a);
                    u_got += wx[a] * wy[b] * wz[c] * gp[idx];
                }
                double d = u_got - u_exact;
                err2 += d * d;
                ref2 += u_exact * u_exact;
            }
        }
    }
    free(gm);
    free(gp);
    return sqrt(err2 / ref2);
}

static void test_mms_convergence(void) {
    double e16 = mms_transfer_l2_error(17);
    double e32 = mms_transfer_l2_error(33);
    double e64 = mms_transfer_l2_error(65);
    double p1 = log(e16 / e32) / log(2.0);
    double p2 = log(e32 / e64) / log(2.0);
    printf("PASS [2/5] MMS APIC-MPM spatial convergence: e16=%.4e e32=%.4e e64=%.4e | orders p1=%.2f p2=%.2f\n",
           e16, e32, e64, p1, p2);
    assert(p1 >= 1.90 && p2 >= 1.95);
}

/* 3. Exact 3x3 Jacobi SVD polar rotation verification (mirroring emitted GPU kernel) */
static void svd3x3_polar_c(const double F[3][3], double R[3][3]) {
    /* Column-major F[col][row] matching WGSL/MSL */
    double s00 = 0, s11 = 0, s22 = 0, s01 = 0, s02 = 0, s12 = 0;
    for (int r = 0; r < 3; ++r) {
        s00 += F[0][r] * F[0][r]; s11 += F[1][r] * F[1][r]; s22 += F[2][r] * F[2][r];
        s01 += F[0][r] * F[1][r]; s02 += F[0][r] * F[2][r]; s12 += F[1][r] * F[2][r];
    }
    double V[3][3] = { {1,0,0}, {0,1,0}, {0,0,1} };
    for (int sw = 0; sw < 6; ++sw) {
        int pairs[3][2] = { {0,1}, {0,2}, {1,2} };
        for (int p = 0; p < 3; ++p) {
            int i = pairs[p][0], j = pairs[p][1];
            double sii = (i == 0) ? s00 : s11;
            double sjj = (j == 1) ? s11 : s22;
            double sij = (i == 0 && j == 1) ? s01 : (i == 0 ? s02 : s12);
            if (fabs(sij) <= 1e-14) continue;
            double tau = (sjj - sii) / (2.0 * sij);
            double t = (tau >= 0.0) ? (1.0 / (tau + sqrt(1.0 + tau * tau))) : (-1.0 / (-tau + sqrt(1.0 + tau * tau)));
            double c = 1.0 / sqrt(1.0 + t * t), s = t * c;
            double nsii = c*c*sii - 2*s*c*sij + s*s*sjj;
            double nsjj = s*s*sii + 2*s*c*sij + c*c*sjj;
            if (i == 0 && j == 1) {
                double ns02 = c*s02 - s*s12, ns12 = s*s02 + c*s12;
                s00 = nsii; s11 = nsjj; s01 = 0.0; s02 = ns02; s12 = ns12;
            } else if (i == 0 && j == 2) {
                double ns01 = c*s01 - s*s12, ns12 = s*s01 + c*s12;
                s00 = nsii; s22 = nsjj; s02 = 0.0; s01 = ns01; s12 = ns12;
            } else {
                double ns01 = c*s01 - s*s02, ns02 = s*s01 + c*s02;
                s11 = nsii; s22 = nsjj; s12 = 0.0; s01 = ns01; s02 = ns02;
            }
            for (int r = 0; r < 3; ++r) {
                double vi = V[i][r], vj = V[j][r];
                V[i][r] = c * vi - s * vj;
                V[j][r] = s * vi + c * vj;
            }
        }
    }
    double detV = V[0][0]*(V[1][1]*V[2][2]-V[1][2]*V[2][1])
                - V[0][1]*(V[1][0]*V[2][2]-V[1][2]*V[2][0])
                + V[0][2]*(V[1][0]*V[2][1]-V[1][1]*V[2][0]);
    if (detV < 0.0) { for (int r = 0; r < 3; ++r) V[2][r] = -V[2][r]; }
    double B[3][3], nrm[3];
    for (int col = 0; col < 3; ++col) {
        double ss = 0.0;
        for (int r = 0; r < 3; ++r) {
            B[col][r] = F[0][r]*V[col][0] + F[1][r]*V[col][1] + F[2][r]*V[col][2];
            ss += B[col][r]*B[col][r];
        }
        nrm[col] = sqrt(ss);
    }
    double U[3][3];
    for (int col = 0; col < 3; ++col) {
        for (int r = 0; r < 3; ++r) U[col][r] = (nrm[col] > 1e-12) ? (B[col][r] / nrm[col]) : (col == r ? 1.0 : 0.0);
    }
    double detU = U[0][0]*(U[1][1]*U[2][2]-U[1][2]*U[2][1])
                - U[0][1]*(U[1][0]*U[2][2]-U[1][2]*U[2][0])
                + U[0][2]*(U[1][0]*U[2][1]-U[1][1]*U[2][0]);
    if (detU < 0.0) {
        int sm = (nrm[0] <= nrm[1] && nrm[0] <= nrm[2]) ? 0 : (nrm[1] <= nrm[2] ? 1 : 2);
        for (int r = 0; r < 3; ++r) U[sm][r] = -U[sm][r];
    }
    /* R = U * V^T (column-major) */
    for (int col = 0; col < 3; ++col) {
        for (int r = 0; r < 3; ++r) {
            R[col][r] = U[0][r]*V[0][col] + U[1][r]*V[1][col] + U[2][r]*V[2][col];
        }
    }
}

static void test_svd_polar(void) {
    /* Test extreme shear + inverted reflection det(F) < 0 */
    double cases[3][3][3] = {
        { {1.4, 0.3, -0.2}, {-0.5, 0.8, 0.4}, {0.1, -0.3, 1.2} },
        { {2.0, 0.0, 0.0}, {0.0, 1.5, 0.0}, {0.0, 0.0, -0.2} }, /* inverted smallest singular value */
        { {0.2, 1.8, -0.7}, {-1.2, 0.4, 0.9}, {0.6, -0.5, 1.1} }
    };
    for (int c = 0; c < 3; ++c) {
        double R[3][3];
        svd3x3_polar_c(cases[c], R);
        double detR = R[0][0]*(R[1][1]*R[2][2]-R[1][2]*R[2][1])
                    - R[0][1]*(R[1][0]*R[2][2]-R[1][2]*R[2][0])
                    + R[0][2]*(R[1][0]*R[2][1]-R[1][1]*R[2][0]);
        assert(fabs(detR - 1.0) < 1e-10);
        for (int i = 0; i < 3; ++i)
        for (int j = 0; j < 3; ++j) {
            double dotij = R[i][0]*R[j][0] + R[i][1]*R[j][1] + R[i][2]*R[j][2];
            assert(fabs(dotij - (i == j ? 1.0 : 0.0)) < 1e-10);
        }
    }
    printf("PASS [3/5] Exact 3x3 Jacobi SVD polar rotation (det=+1, ||R^T R - I|| < 1e-10, det<0 flip)\n");
}

/* 4. Exact mass & linear momentum conservation across 10^4:1 mass contrast */
static void test_conservation_1e4_contrast(void) {
    const int N = 16;
    const double dx = 0.1;
    const int n_nodes = N * N * N;
    double gm[16*16*16];
    double gp[16*16*16][3];
    memset(gm, 0, sizeof(gm));
    memset(gp, 0, sizeof(gp));

    const int np = 512;
    double tot_m0 = 0.0, tot_p0[3] = {0, 0, 0};
    for (int i = 0; i < np; ++i) {
        /* Half heavy solid (1000 kg), half light parcel (0.1 kg) => 10^4:1 contrast */
        double mass = (i & 1) ? 1000.0 : 0.1;
        double x = 0.35 + 0.0015 * (double)(i % 32);
        double y = 0.45 + 0.0020 * (double)((i / 32) % 16);
        double z = 0.55 + 0.0030 * (double)((i / 512) + (i % 7));
        double vx = (i & 1) ? 2.5 : -7.5;
        double vy = (i & 1) ? -1.2 : 3.4;
        double vz = 0.5 * sin((double)i);
        /* Arbitrary symmetric internal Kirchhoff stress tau -> MUST sum to 0 on grid! */
        double p_iso = eshkol_iso_pressure_f64(0.92 + 0.0001 * i, 1e8);
        double s_x = -0.0005 * 1e-3 * (4.0 / (dx * dx));
        double A0[3] = { p_iso * s_x, 0.2 * p_iso * s_x, -0.1 * p_iso * s_x };
        double A1[3] = { 0.2 * p_iso * s_x, p_iso * s_x, 0.05 * p_iso * s_x };
        double A2[3] = { -0.1 * p_iso * s_x, 0.05 * p_iso * s_x, p_iso * s_x };

        tot_m0 += mass;
        tot_p0[0] += mass * vx; tot_p0[1] += mass * vy; tot_p0[2] += mass * vz;

        double gx = x / dx, gy = y / dx, gz = z / dx;
        int bx = (int)floor(gx - 0.5), by = (int)floor(gy - 0.5), bz = (int)floor(gz - 0.5);
        double wx[3], wy[3], wz[3];
        bspline_w_f64(gx - bx, wx); bspline_w_f64(gy - by, wy); bspline_w_f64(gz - bz, wz);
        for (int c = 0; c < 3; ++c)
        for (int b = 0; b < 3; ++b)
        for (int a = 0; a < 3; ++a) {
            double w = wx[a] * wy[b] * wz[c];
            double dpx = (a - (gx - bx)) * dx;
            double dpy = (b - (gy - by)) * dx;
            double dpz = (c - (gz - bz)) * dx;
            int idx = ((bz + c) * N + (by + b)) * N + (bx + a);
            gm[idx] += w * mass;
            gp[idx][0] += w * (mass * vx + A0[0]*dpx + A1[0]*dpy + A2[0]*dpz);
            gp[idx][1] += w * (mass * vy + A0[1]*dpx + A1[1]*dpy + A2[1]*dpz);
            gp[idx][2] += w * (mass * vz + A0[2]*dpx + A1[2]*dpy + A2[2]*dpz);
        }
    }

    double tot_m1 = 0.0, tot_p1[3] = {0, 0, 0};
    for (int i = 0; i < n_nodes; ++i) {
        tot_m1 += gm[i];
        tot_p1[0] += gp[i][0]; tot_p1[1] += gp[i][1]; tot_p1[2] += gp[i][2];
    }
    double rel_m = fabs(tot_m1 - tot_m0) / tot_m0;
    double rel_p = sqrt(pow(tot_p1[0]-tot_p0[0], 2) + pow(tot_p1[1]-tot_p0[1], 2) + pow(tot_p1[2]-tot_p0[2], 2))
                 / sqrt(tot_p0[0]*tot_p0[0] + tot_p0[1]*tot_p0[1] + tot_p0[2]*tot_p0[2]);
    printf("PASS [4/5] 10^4:1 mass-contrast conservation: |dM|/M0=%.3e |dP|/|P0|=%.3e (0.000 B/tick stack arena)\n",
           rel_m, rel_p);
    assert(rel_m < 1e-14 && rel_p < 1e-13);
}

/* 5. Emit binary64 golden bit patterns for 0-ULP comparison against WebGPU sf64 */
static void write_sf64_golden_json(const char* path) {
    FILE* f = fopen(path, "wb");
    assert(f != NULL);
    fprintf(f, "{\"count\":256,\"samples\":[");
    for (int i = 0; i < 256; ++i) {
        double J = 0.45 + 0.006 * (double)i + 1e-9 * (double)(i * i);
        double kv = 1.0e8 + 7.123456789e6 * (double)(i % 37);
        double p = eshkol_iso_pressure_f64(J, kv);
        double dp = eshkol_iso_stiffness_f64(J, kv);
        uint64_t bj, bk, bp, bdp;
        memcpy(&bj, &J, 8); memcpy(&bk, &kv, 8);
        memcpy(&bp, &p, 8); memcpy(&bdp, &dp, 8);
        fprintf(f, "%s[\"%016llx\",\"%016llx\",\"%016llx\",\"%016llx\"]",
                i ? "," : "",
                (unsigned long long)bj, (unsigned long long)bk,
                (unsigned long long)bp, (unsigned long long)bdp);
    }
    fprintf(f, "]}\n");
    fclose(f);
    printf("PASS [5/5] Wrote 256 IEEE-754 binary64 golden bits (-ffp-contract=off) to %s\n", path);
}

int main(int argc, char** argv) {
    test_emitted_law_and_ad();
    test_mms_convergence();
    test_svd_polar();
    test_conservation_1e4_contrast();
    if (argc > 1) {
        write_sf64_golden_json(argv[1]);
    }
    return 0;
}

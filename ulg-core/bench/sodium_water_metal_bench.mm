/**
 * @file sodium_water_metal_bench.mm
 * @brief Native Apple Silicon Metal 3.0 live verification & benchmark runner
 *        for Eshkol-compiled multi-material reacting `sodium-water`
 *        (`sodium_water_metal.metallib`).
 *
 * Verifies:
 *   - All GPU buffer allocations strictly < 64 MiB even at 262,144 particles
 *   - All 4 scientific checkpoints live on Metal 3.0 GPU at 10,000 particles
 *     (pre-contact zero action at a distance, post-contact ignition >+100 K,
 *      buoyant H2/steam plume rise >+0.15 m, exact total & elemental Na/H/O
 *      conservation < 1e-6, 0 NaNs, 100% bitwise SHA-256 determinism)
 *   - Hardware GPUStartTime..GPUEndTime benchmarks at 10,000, 16,384, 65,536,
 *     and 262,144 reacting particles (20 substeps/step, dt = 0.001 s)
 */

#import <Foundation/Foundation.h>
#import <Metal/Metal.h>
#import <CommonCrypto/CommonDigest.h>
#include "../generated/sodium_water_emitted_c99.h"
#include <assert.h>
#include <cmath>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

static constexpr double SW_M_H2O  = 0.01801528;
static constexpr double SW_M_NAOH = 0.03999711;
static constexpr double SW_CP_NA  = 1230.0;
static constexpr double SW_CP_H2O = 4184.0;
static constexpr double SW_A_NA   = 0.02298977;
static constexpr double SW_A_H    = 0.00100794;
static constexpr double SW_A_O    = 0.01599940;

struct SwParamsHost {
    uint32_t u0[4];
    float u1[4], u2[4], u3[4], u4[4], u5[4], u6[4];
    uint32_t u7[4];
};

static_assert(sizeof(SwParamsHost) == 128, "SwParamsHost must be exact 128 B ABI");

struct SwHostStats {
    double m_tot, m_na, m_h2o, m_naoh, m_h2, m_steam;
    double t_max, y_h2_max, y_h2_cm, xi_tot, e_kin, e_therm;
    double elem_na, elem_h, elem_o;
    uint32_t nan_count;
};

static double clampd(double x, double lo, double hi) {
    return (x < lo) ? lo : ((x > hi) ? hi : x);
}

static void sha256_hex(const void* data, size_t len, char out[65]) {
    unsigned char digest[CC_SHA256_DIGEST_LENGTH];
    CC_SHA256(data, (CC_LONG)len, digest);
    for (int i = 0; i < CC_SHA256_DIGEST_LENGTH; ++i) {
        snprintf(out + 2 * i, 3, "%02x", digest[i]);
    }
    out[64] = '\0';
}

static void seed_sodium_water(uint32_t cap, float* p_soa) {
    memset(p_soa, 0, sizeof(float) * 4u * 12u * (size_t)cap);
    uint32_t n_na_side = (uint32_t)floor(cbrt((double)cap * 0.125) + 0.5);
    if (n_na_side < 4u) n_na_side = 4u;
    uint32_t n_na = n_na_side * n_na_side * n_na_side;
    if (n_na >= cap / 2u) n_na = cap / 4u;
    uint32_t n_w = cap - n_na;

    const double vol_w_tot = 2.30 * 0.78 * 2.30;
    const double vol_na_tot = 0.60 * 0.60 * 0.60;
    const double v0_w = vol_w_tot / (double)n_w;
    const double m_w = 1000.0 * v0_w;
    const double v0_na = vol_na_tot / (double)n_na;
    const double m_na = 968.0 * v0_na;

    uint32_t wy = (uint32_t)fmax(4.0, floor(cbrt((double)n_w * (0.78 * 0.78) / (2.30 * 2.30)) + 0.5));
    uint32_t wxz = (uint32_t)ceil(sqrt((double)n_w / (double)wy));
    if (wxz < 4u) wxz = 4u;
    double n_layers = fmax(1.0, ceil((double)n_w / (double)(wxz * wxz)));

    for (uint32_t i = 0u; i < n_w; ++i) {
        uint32_t ix = i % wxz;
        uint32_t iz = (i / wxz) % wxz;
        uint32_t iy = i / (wxz * wxz);
        float x = (float)(0.35 + 2.30 * ((double)ix + 0.5) / (double)wxz);
        float y = (float)(0.22 + 0.78 * clampd(((double)iy + 0.5) / n_layers, 0.0, 0.999));
        float z = (float)(0.35 + 2.30 * ((double)iz + 0.5) / (double)wxz);

        float* pm  = p_soa + 4u * i;
        float* vt  = p_soa + 4u * (cap + i);
        float* sp  = p_soa + 4u * (2u * cap + i);
        float* ph  = p_soa + 4u * (3u * cap + i);
        float* f0  = p_soa + 4u * (4u * cap + i);
        float* f1  = p_soa + 4u * (5u * cap + i);
        float* f2  = p_soa + 4u * (6u * cap + i);
        float* vis = p_soa + 4u * (10u * cap + i);
        float* mt  = p_soa + 4u * (11u * cap + i);

        pm[0] = x; pm[1] = y; pm[2] = z; pm[3] = (float)m_w;
        vt[3] = 293.15f;
        sp[1] = (float)m_w;
        ph[2] = (float)(m_w * SW_CP_H2O * 293.15);
        f0[0] = 1.0f; f0[3] = 1.0f;
        f1[1] = 1.0f;
        f2[2] = 1.0f; f2[3] = (float)v0_w;
        vis[0] = 0.08f; vis[1] = 0.42f; vis[2] = 0.78f;
        mt[0] = 0.0f;
    }

    for (uint32_t k = 0u; k < n_na; ++k) {
        uint32_t i = n_w + k;
        uint32_t ix = k % n_na_side;
        uint32_t iy = (k / n_na_side) % n_na_side;
        uint32_t iz = k / (n_na_side * n_na_side);
        float x = (float)(1.20 + 0.60 * ((double)ix + 0.5) / (double)n_na_side);
        float y = (float)(1.30 + 0.60 * ((double)iy + 0.5) / (double)n_na_side);
        float z = (float)(1.20 + 0.60 * ((double)iz + 0.5) / (double)n_na_side);

        float* pm  = p_soa + 4u * i;
        float* vt  = p_soa + 4u * (cap + i);
        float* sp  = p_soa + 4u * (2u * cap + i);
        float* ph  = p_soa + 4u * (3u * cap + i);
        float* f0  = p_soa + 4u * (4u * cap + i);
        float* f1  = p_soa + 4u * (5u * cap + i);
        float* f2  = p_soa + 4u * (6u * cap + i);
        float* vis = p_soa + 4u * (10u * cap + i);
        float* mt  = p_soa + 4u * (11u * cap + i);

        pm[0] = x; pm[1] = y; pm[2] = z; pm[3] = (float)m_na;
        vt[1] = -1.8f; vt[3] = 300.0f;
        sp[0] = (float)m_na;
        ph[2] = (float)(m_na * SW_CP_NA * 300.0);
        f0[0] = 1.0f; f0[3] = 1.0f;
        f1[1] = 1.0f;
        f2[2] = 1.0f; f2[3] = (float)v0_na;
        vis[0] = 0.84f; vis[1] = 0.86f; vis[2] = 0.90f;
        mt[0] = 1.0f; mt[2] = 1.0f;
    }
}

static SwHostStats analyze_soa(uint32_t cap, const float* p_soa) {
    SwHostStats s;
    memset(&s, 0, sizeof(s));
    const uint32_t total_f = 4u * 12u * cap;
    for (uint32_t k = 0u; k < total_f; ++k) {
        if (!std::isfinite(p_soa[k])) s.nan_count++;
    }
    double h2_y_num = 0.0;
    for (uint32_t i = 0u; i < cap; ++i) {
        const float* pm = p_soa + 4u * i;
        const float* vt = p_soa + 4u * (cap + i);
        const float* sp = p_soa + 4u * (2u * cap + i);
        const float* ph = p_soa + 4u * (3u * cap + i);
        const float* mt = p_soa + 4u * (11u * cap + i);
        if (pm[3] > 0.0f && std::isfinite(pm[3])) {
            s.m_tot += (double)pm[3];
            s.m_na += (double)sp[0];
            s.m_h2o += (double)sp[1];
            s.m_naoh += (double)sp[2];
            s.m_h2 += (double)sp[3];
            s.m_steam += (double)sp[1] * clampd((double)ph[1], 0.0, 1.0);
            if ((double)vt[3] > s.t_max) s.t_max = (double)vt[3];
            if (sp[3] > 1.0e-7f) {
                if ((double)pm[1] > s.y_h2_max) s.y_h2_max = (double)pm[1];
                h2_y_num += (double)sp[3] * (double)pm[1];
            }
            s.xi_tot += (double)mt[1];
            s.e_kin += 0.5 * (double)pm[3] * ((double)vt[0]*vt[0] + (double)vt[1]*vt[1] + (double)vt[2]*vt[2]);
            s.e_therm += (double)ph[2];
        }
    }
    s.y_h2_cm = (s.m_h2 > 1.0e-9) ? (h2_y_num / s.m_h2) : 0.0;
    s.elem_na = s.m_na + s.m_naoh * (SW_A_NA / SW_M_NAOH);
    s.elem_h  = s.m_h2o * (2.0 * SW_A_H / SW_M_H2O) + s.m_naoh * (SW_A_H / SW_M_NAOH) + s.m_h2;
    s.elem_o  = s.m_h2o * (SW_A_O / SW_M_H2O) + s.m_naoh * (SW_A_O / SW_M_NAOH);
    return s;
}

static id<MTLComputePipelineState> make_pipe(id<MTLDevice> dev, id<MTLLibrary> lib, NSString* name) {
    id<MTLFunction> fn = [lib newFunctionWithName:name];
    if (!fn) { fprintf(stderr, "Missing Metal fn %s\n", [name UTF8String]); exit(1); }
    NSError* err = nil;
    id<MTLComputePipelineState> p = [dev newComputePipelineStateWithFunction:fn error:&err];
    if (!p) { fprintf(stderr, "Pipeline error %s: %s\n", [name UTF8String], [[err localizedDescription] UTF8String]); exit(1); }
    return p;
}

struct SwMetalCtx {
    id<MTLComputePipelineState> pClear, pCount, pScanB, pScanT, pScat, pOvfSort;
    id<MTLComputePipelineState> pCellRed, pCellFace, pNodeCol, pGridUpd, pG2p, pTele;
    id<MTLBuffer> bParams, bSoa, bCounts, bOffsets, bCursors, bBlocks;
    id<MTLBuffer> bActiveMeta, bActiveCids, bCellActiveId, bPidx;
    id<MTLBuffer> bCellCorners, bCellChem, bCellRxn, bGridA, bGridB, bTele;
    uint32_t gn, n_grid, cap;
    size_t max_buf_bytes;
};

static id<MTLBuffer> alloc_checked_buf(id<MTLDevice> dev, size_t len, size_t& max_seen) {
    constexpr size_t LIMIT_64MIB = 64u * 1024u * 1024u;
    if (len >= LIMIT_64MIB) {
        fprintf(stderr, "FAIL: GPU buffer %zu bytes >= 64 MiB limit!\n", len);
        exit(1);
    }
    if (len > max_seen) max_seen = len;
    return [dev newBufferWithLength:len options:MTLResourceStorageModeShared];
}

static bool validate_gn_host(uint32_t gn) {
    return gn >= 4u && gn <= 32u;
}

static SwMetalCtx create_ctx_gn(id<MTLDevice> dev, id<MTLLibrary> lib, uint32_t cap, uint32_t substeps, uint32_t gn) {
    if (!validate_gn_host(gn)) {
        fprintf(stderr, "FAIL: invalid grid resolution gn=%u (must be in [4, 32])\n", gn);
        exit(1);
    }
    SwMetalCtx c;
    c.gn = gn;
    c.n_grid = gn * gn * gn;
    c.cap = cap;
    c.max_buf_bytes = 0;

    c.pClear   = make_pipe(dev, lib, @"sw_cell_clear");
    c.pCount   = make_pipe(dev, lib, @"sw_cell_count");
    c.pScanB   = make_pipe(dev, lib, @"sw_scan_blocks");
    c.pScanT   = make_pipe(dev, lib, @"sw_scan_tops");
    c.pScat    = make_pipe(dev, lib, @"sw_scatter_sort");
    c.pOvfSort = make_pipe(dev, lib, @"sw_overflow_sort");
    c.pCellRed  = make_pipe(dev, lib, @"sw_cell_reduce_p2g_react");
    c.pCellFace = make_pipe(dev, lib, @"sw_cell_face_react");
    c.pNodeCol  = make_pipe(dev, lib, @"sw_node_collect");
    c.pGridUpd  = make_pipe(dev, lib, @"sw_grid_update_thermal");
    c.pG2p      = make_pipe(dev, lib, @"sw_g2p_chem_update");
    c.pTele     = make_pipe(dev, lib, @"sw_telemetry_reduce");

    c.bParams       = alloc_checked_buf(dev, sizeof(SwParamsHost), c.max_buf_bytes);
    c.bSoa          = alloc_checked_buf(dev, sizeof(float) * 4u * 12u * (size_t)cap, c.max_buf_bytes);
    c.bCounts       = alloc_checked_buf(dev, sizeof(uint32_t) * c.n_grid, c.max_buf_bytes);
    c.bOffsets      = alloc_checked_buf(dev, sizeof(uint32_t) * c.n_grid, c.max_buf_bytes);
    c.bCursors      = alloc_checked_buf(dev, sizeof(uint32_t) * c.n_grid, c.max_buf_bytes);
    c.bBlocks       = alloc_checked_buf(dev, sizeof(uint32_t) * 256u, c.max_buf_bytes);
    c.bActiveMeta   = alloc_checked_buf(dev, 16u, c.max_buf_bytes);
    c.bActiveCids   = alloc_checked_buf(dev, sizeof(uint32_t) * c.n_grid, c.max_buf_bytes);
    c.bCellActiveId = alloc_checked_buf(dev, sizeof(uint32_t) * c.n_grid, c.max_buf_bytes);
    c.bPidx         = alloc_checked_buf(dev, sizeof(uint32_t) * cap, c.max_buf_bytes);
    c.bCellCorners  = alloc_checked_buf(dev, sizeof(float) * 4u * 2u * 27u * (size_t)c.n_grid, c.max_buf_bytes);
    c.bCellChem     = alloc_checked_buf(dev, sizeof(float) * 4u * (size_t)c.n_grid, c.max_buf_bytes);
    c.bCellRxn      = alloc_checked_buf(dev, sizeof(float) * 4u * (size_t)c.n_grid, c.max_buf_bytes);
    c.bGridA        = alloc_checked_buf(dev, sizeof(float) * 4u * 2u * (size_t)c.n_grid, c.max_buf_bytes);
    c.bGridB        = alloc_checked_buf(dev, sizeof(float) * 4u * 2u * (size_t)c.n_grid, c.max_buf_bytes);
    c.bTele         = alloc_checked_buf(dev, 64u, c.max_buf_bytes);

    SwParamsHost* p = (SwParamsHost*)[c.bParams contents];
    memset(p, 0, sizeof(*p));
    p->u0[0] = cap; p->u0[1] = substeps; p->u0[2] = gn; p->u0[3] = 7u;
    p->u1[0] = 0.001f; p->u1[1] = 3.0f / (float)gn; p->u1[2] = (float)gn / 3.0f; p->u1[3] = -9.81f;
    p->u2[0] = 3.0f; p->u2[1] = 3.0f; p->u2[2] = 3.0f; p->u2[3] = 1.0f;
    p->u3[0] = 2900.0f; p->u3[1] = 280200.0f; p->u3[2] = 4.0e5f; p->u3[3] = 1.5e5f;
    p->u4[0] = 1.5e5f; p->u4[1] = 4124.2f; p->u4[2] = 461.5f; p->u4[3] = 1.0f;
    p->u5[0] = 370.95f; p->u5[1] = 113000.0f; p->u5[2] = 373.15f; p->u5[3] = 2257000.0f;
    p->u6[0] = 293.15f; p->u6[1] = 2.5e4f; p->u6[2] = 1.8e5f; p->u6[3] = 0.15f;
    p->u7[2] = c.n_grid;
    return c;
}

static SwMetalCtx create_ctx(id<MTLDevice> dev, id<MTLLibrary> lib, uint32_t cap, uint32_t substeps) {
    return create_ctx_gn(dev, lib, cap, substeps, 32u);
}

static void encode_substeps(id<MTLComputeCommandEncoder> enc, const SwMetalCtx& c, uint32_t substeps, bool with_telemetry) {
    auto d1d = [](id<MTLComputeCommandEncoder> e, id<MTLComputePipelineState> p, uint32_t count, uint32_t tg) {
        [e setComputePipelineState:p];
        uint32_t ntg = (count + tg - 1u) / tg;
        [e dispatchThreadgroups:MTLSizeMake(ntg, 1, 1) threadsPerThreadgroup:MTLSizeMake(tg, 1, 1)];
    };
    const uint32_t n_clear = (c.cap > c.n_grid) ? c.cap : c.n_grid;
    const uint32_t n_scan_wg = (c.n_grid + 511u) / 512u;
    const uint32_t g3 = (c.gn + 3u) / 4u;
    const uint32_t max_act = (c.cap < c.n_grid) ? c.cap : c.n_grid;
    uint32_t n_face_tg = (max_act + 63u) / 64u;
    if (n_face_tg > 256u) n_face_tg = 256u;
    if (n_face_tg < 1u) n_face_tg = 1u;

    for (uint32_t s = 0u; s < substeps; ++s) {
        /* 0. sw_cell_clear */
        [enc setBuffer:c.bParams offset:0 atIndex:0];
        [enc setBuffer:c.bCounts offset:0 atIndex:1];
        [enc setBuffer:c.bActiveMeta offset:0 atIndex:2];
        [enc setBuffer:c.bCellActiveId offset:0 atIndex:3];
        [enc setBuffer:c.bPidx offset:0 atIndex:4];
        d1d(enc, c.pClear, n_clear, 64u);

        /* 1. sw_cell_count */
        [enc setBuffer:c.bParams offset:0 atIndex:0];
        [enc setBuffer:c.bSoa offset:0 atIndex:1];
        [enc setBuffer:c.bCounts offset:0 atIndex:2];
        [enc setBuffer:c.bActiveMeta offset:0 atIndex:3];
        d1d(enc, c.pCount, c.cap, 64u);

        /* 2. sw_scan_blocks (3-barrier 8-way dual scan) */
        [enc setBuffer:c.bParams offset:0 atIndex:0];
        [enc setBuffer:c.bCounts offset:0 atIndex:1];
        [enc setBuffer:c.bOffsets offset:0 atIndex:2];
        [enc setBuffer:c.bCellActiveId offset:0 atIndex:3];
        [enc setBuffer:c.bBlocks offset:0 atIndex:4];
        [enc setComputePipelineState:c.pScanB];
        [enc dispatchThreadgroups:MTLSizeMake(n_scan_wg, 1, 1) threadsPerThreadgroup:MTLSizeMake(256, 1, 1)];

        /* 3. sw_scan_tops (block prefix + indirect args + active_cids) */
        [enc setBuffer:c.bParams offset:0 atIndex:0];
        [enc setBuffer:c.bCounts offset:0 atIndex:1];
        [enc setBuffer:c.bBlocks offset:0 atIndex:2];
        [enc setBuffer:c.bOffsets offset:0 atIndex:3];
        [enc setBuffer:c.bCursors offset:0 atIndex:4];
        [enc setBuffer:c.bCellActiveId offset:0 atIndex:5];
        [enc setBuffer:c.bActiveCids offset:0 atIndex:6];
        [enc setBuffer:c.bActiveMeta offset:0 atIndex:7];
        [enc setComputePipelineState:c.pScanT];
        [enc dispatchThreadgroups:MTLSizeMake(n_scan_wg, 1, 1) threadsPerThreadgroup:MTLSizeMake(128, 1, 1)];

        /* 4. sw_scatter_sort + overflow guard */
        [enc setBuffer:c.bParams offset:0 atIndex:0];
        [enc setBuffer:c.bSoa offset:0 atIndex:1];
        [enc setBuffer:c.bCursors offset:0 atIndex:2];
        [enc setBuffer:c.bPidx offset:0 atIndex:3];
        d1d(enc, c.pScat, c.cap, 64u);

        [enc setBuffer:c.bParams offset:0 atIndex:0];
        [enc setBuffer:c.bActiveMeta offset:0 atIndex:1];
        [enc setBuffer:c.bActiveCids offset:0 atIndex:2];
        [enc setBuffer:c.bOffsets offset:0 atIndex:3];
        [enc setBuffer:c.bCounts offset:0 atIndex:4];
        [enc setBuffer:c.bPidx offset:0 atIndex:5];
        d1d(enc, c.pOvfSort, c.n_grid, 64u);

        /* 5. sw_cell_reduce_p2g_react (wg=32, INDIRECT) */
        [enc setBuffer:c.bParams offset:0 atIndex:0];
        [enc setBuffer:c.bActiveCids offset:0 atIndex:1];
        [enc setBuffer:c.bOffsets offset:0 atIndex:2];
        [enc setBuffer:c.bCounts offset:0 atIndex:3];
        [enc setBuffer:c.bPidx offset:0 atIndex:4];
        [enc setBuffer:c.bSoa offset:0 atIndex:5];
        [enc setBuffer:c.bCellCorners offset:0 atIndex:6];
        [enc setBuffer:c.bCellChem offset:0 atIndex:7];
        [enc setComputePipelineState:c.pCellRed];
        [enc dispatchThreadgroupsWithIndirectBuffer:c.bActiveMeta
                               indirectBufferOffset:0
                              threadsPerThreadgroup:MTLSizeMake(32, 1, 1)];

        /* 5b. sw_cell_face_react (per-active-cell symmetric intra + 6-nbr contact reaction, wg=64) */
        [enc setBuffer:c.bParams offset:0 atIndex:0];
        [enc setBuffer:c.bActiveMeta offset:0 atIndex:1];
        [enc setBuffer:c.bActiveCids offset:0 atIndex:2];
        [enc setBuffer:c.bCellActiveId offset:0 atIndex:3];
        [enc setBuffer:c.bCellChem offset:0 atIndex:4];
        [enc setBuffer:c.bCellRxn offset:0 atIndex:5];
        [enc setComputePipelineState:c.pCellFace];
        [enc dispatchThreadgroups:MTLSizeMake(n_face_tg, 1, 1) threadsPerThreadgroup:MTLSizeMake(64, 1, 1)];

        /* 6. sw_node_collect (4x4x4) */
        [enc setBuffer:c.bParams offset:0 atIndex:0];
        [enc setBuffer:c.bCellActiveId offset:0 atIndex:1];
        [enc setBuffer:c.bCellCorners offset:0 atIndex:2];
        [enc setBuffer:c.bGridA offset:0 atIndex:3];
        [enc setComputePipelineState:c.pNodeCol];
        [enc dispatchThreadgroups:MTLSizeMake(g3, g3, g3) threadsPerThreadgroup:MTLSizeMake(4, 4, 4)];

        /* 7. sw_grid_update_thermal (4x4x4) */
        [enc setBuffer:c.bParams offset:0 atIndex:0];
        [enc setBuffer:c.bGridA offset:0 atIndex:1];
        [enc setBuffer:c.bGridB offset:0 atIndex:2];
        [enc setComputePipelineState:c.pGridUpd];
        [enc dispatchThreadgroups:MTLSizeMake(g3, g3, g3) threadsPerThreadgroup:MTLSizeMake(4, 4, 4)];

        /* 8. sw_g2p_chem_update */
        [enc setBuffer:c.bParams offset:0 atIndex:0];
        [enc setBuffer:c.bGridB offset:0 atIndex:1];
        [enc setBuffer:c.bCellActiveId offset:0 atIndex:2];
        [enc setBuffer:c.bCellRxn offset:0 atIndex:3];
        [enc setBuffer:c.bPidx offset:0 atIndex:4];
        [enc setBuffer:c.bSoa offset:0 atIndex:5];
        d1d(enc, c.pG2p, c.cap, 64u);
    }

    if (with_telemetry) {
        [enc setBuffer:c.bParams offset:0 atIndex:0];
        [enc setBuffer:c.bSoa offset:0 atIndex:1];
        [enc setBuffer:c.bTele offset:0 atIndex:2];
        [enc setComputePipelineState:c.pTele];
        [enc dispatchThreadgroups:MTLSizeMake(1, 1, 1) threadsPerThreadgroup:MTLSizeMake(64, 1, 1)];
    }
}

static double run_gpu_burst(id<MTLCommandQueue> q, const SwMetalCtx& c, uint32_t substeps, bool with_tele) {
    id<MTLCommandBuffer> cb = [q commandBuffer];
    id<MTLComputeCommandEncoder> enc = [cb computeCommandEncoder];
    encode_substeps(enc, c, substeps, with_tele);
    [enc endEncoding];
    [cb commit];
    [cb waitUntilCompleted];
    return ([cb GPUEndTime] - [cb GPUStartTime]) * 1000.0;
}

static void verify_metal_checkpoints_10k(id<MTLDevice> dev, id<MTLCommandQueue> q, id<MTLLibrary> lib) {
    const uint32_t cap = 10000u;
    SwMetalCtx c = create_ctx(dev, lib, cap, 20u);
    float* soa = (float*)[c.bSoa contents];
    seed_sodium_water(cap, soa);
    SwHostStats s0 = analyze_soa(cap, soa);

    /* CP1: Pre-contact (t = 0.040 s = 40 substeps) */
    run_gpu_burst(q, c, 40u, true);
    SwHostStats s_pre = analyze_soa(cap, soa);
    const uint32_t* tele_u = (const uint32_t*)[c.bTele contents];
    float gpu_tmax_pre = 0.0f, gpu_xi_pre = 0.0f;
    memcpy(&gpu_tmax_pre, &tele_u[6], 4);
    memcpy(&gpu_xi_pre, &tele_u[8], 4);
    printf("METAL_CP1_PRE   | N=%u | t=0.040s | xi=%.4e (gpu=%.4e) | M_NaOH=%.4e | M_H2=%.4e | Tmax=%.2f K (gpu=%.2f) | NaNs=%u (gpu=%u)\n",
           cap, s_pre.xi_tot, (double)gpu_xi_pre, s_pre.m_naoh, s_pre.m_h2,
           s_pre.t_max, (double)gpu_tmax_pre, s_pre.nan_count, tele_u[12]);
    assert(s_pre.xi_tot == 0.0 && gpu_xi_pre == 0.0f);
    assert(s_pre.m_naoh == 0.0 && s_pre.m_h2 == 0.0);
    assert(s_pre.t_max <= 300.01 && s_pre.nan_count == 0u && tele_u[12] == 0u);

    /* CP2: Post-contact ignition (t = 0.400 s = +360 substeps) */
    run_gpu_burst(q, c, 360u, true);
    SwHostStats s_ign = analyze_soa(cap, soa);
    float gpu_tmax_ign = 0.0f, gpu_m_h2_ign = 0.0f;
    memcpy(&gpu_tmax_ign, &tele_u[6], 4);
    memcpy(&gpu_m_h2_ign, &tele_u[4], 4);
    printf("METAL_CP2_IGN   | N=%u | t=0.400s | xi=%.3f mol | M_NaOH=%.3f kg | M_H2=%.4f kg (gpu=%.4f) | Tmax=%.2f K (+%.1f K, gpu=%.2f) | NaNs=%u\n",
           cap, s_ign.xi_tot, s_ign.m_naoh, s_ign.m_h2, (double)gpu_m_h2_ign,
           s_ign.t_max, s_ign.t_max - 300.0, (double)gpu_tmax_ign, s_ign.nan_count);
    assert(s_ign.t_max - 300.0 > 100.0);
    assert(s_ign.m_naoh > 0.0 && s_ign.m_h2 > 0.0 && s_ign.xi_tot > 0.0);
    assert(s_ign.nan_count == 0u && tele_u[12] == 0u);

    /* CP3: Buoyant H2/steam plume rise (t = 0.700 s = +300 substeps) */
    run_gpu_burst(q, c, 300u, true);
    SwHostStats s_pl = analyze_soa(cap, soa);
    float gpu_yh2 = 0.0f;
    memcpy(&gpu_yh2, &tele_u[7], 4);
    double rise = s_pl.y_h2_max - 1.00;
    double rel_m  = fabs((s_pl.m_na + s_pl.m_h2o + s_pl.m_naoh + s_pl.m_h2) - s0.m_tot) / s0.m_tot;
    double rel_na = fabs(s_pl.elem_na - s0.elem_na) / s0.elem_na;
    double rel_h  = fabs(s_pl.elem_h - s0.elem_h) / s0.elem_h;
    double rel_o  = fabs(s_pl.elem_o - s0.elem_o) / s0.elem_o;
    char sha_run1[65], sha_run2[65];
    sha256_hex(soa, sizeof(float) * 4u * 12u * (size_t)cap, sha_run1);
    uint32_t h_lo1 = tele_u[13], h_hi1 = tele_u[14];

    printf("METAL_CP3_PLUME | N=%u | t=0.700s | y_H2_max=%.3f m (gpu=%.3f, rise=+%.3f m) | M_steam=%.3f kg | E_kin=%.1f J | Tmax=%.2f K\n",
           cap, s_pl.y_h2_max, (double)gpu_yh2, rise, s_pl.m_steam, s_pl.e_kin, s_pl.t_max);
    printf("METAL_CP4_CONS  | N=%u | |dM|/M0=%.2e | |dNa|/Na0=%.2e | |dH|/H0=%.2e | |dO|/O0=%.2e | NaNs=%u\n",
           cap, rel_m, rel_na, rel_h, rel_o, s_pl.nan_count);
    assert(rise > 0.15 && s_pl.e_kin > 10.0);
    assert(rel_m < 1.0e-6 && rel_na < 1.0e-6 && rel_h < 1.0e-6 && rel_o < 1.0e-6);
    assert(s_pl.nan_count == 0u && tele_u[12] == 0u);

    /* CP4b: Second independent full 700-substep run -> 100% bitwise identical SHA-256 */
    seed_sodium_water(cap, soa);
    run_gpu_burst(q, c, 700u, true);
    sha256_hex(soa, sizeof(float) * 4u * 12u * (size_t)cap, sha_run2);
    assert(strcmp(sha_run1, sha_run2) == 0);
    assert(tele_u[13] == h_lo1 && tele_u[14] == h_hi1);
    printf("METAL_CP4_DET   | N=%u | bitwise_identical=YES | sha256=%.16s | gpu_hash=%08x%08x\n",
           cap, sha_run1, h_hi1, h_lo1);
}

static void init_metal_particle(
    float* p_soa, uint32_t cap, uint32_t i,
    float x, float y, float z,
    float m_na, float m_h2o, float m_naoh, float m_h2,
    float T_k, float vol0, float mat_id
) {
    float m_tot = m_na + m_h2o + m_naoh + m_h2;
    float* pm = p_soa + 4u * i;
    float* vt = p_soa + 4u * (cap + i);
    float* sp = p_soa + 4u * (2u * cap + i);
    float* ph = p_soa + 4u * (3u * cap + i);
    float* f0 = p_soa + 4u * (4u * cap + i);
    float* f1 = p_soa + 4u * (5u * cap + i);
    float* f2 = p_soa + 4u * (6u * cap + i);
    float* mt = p_soa + 4u * (11u * cap + i);
    double cp = sw_c99_species_cp(m_na, m_h2o, m_naoh, m_h2);
    double am = (T_k > 370.95f) ? 1.0 : 0.0;
    double av = (T_k > 373.15f) ? 1.0 : 0.0;
    double H = cp * (double)T_k + am * (double)m_na * 113000.0 + av * (double)m_h2o * 2257000.0;
    pm[0] = x; pm[1] = y; pm[2] = z; pm[3] = m_tot;
    vt[0] = 0.0f; vt[1] = 0.0f; vt[2] = 0.0f; vt[3] = T_k;
    sp[0] = m_na; sp[1] = m_h2o; sp[2] = m_naoh; sp[3] = m_h2;
    ph[0] = (float)am; ph[1] = (float)av; ph[2] = (float)H; ph[3] = 0.0f;
    f0[0] = 1.0f; f0[3] = 1.0f;
    f1[1] = 1.0f; f1[3] = 0.0f;
    f2[2] = 1.0f; f2[3] = vol0;
    mt[0] = mat_id; mt[1] = 0.0f; mt[2] = 0.0f; mt[3] = 0.0f;
}

static uint64_t dbl_to_bits(double d) { uint64_t u = 0; memcpy(&u, &d, 8); return u; }
static bool bits_is_nan64(uint64_t u) { return ((u & 0x7FF0000000000000ULL) == 0x7FF0000000000000ULL) && ((u & 0x000FFFFFFFFFFFFFULL) != 0ULL); }

static void verify_metal_sw_f64_ieee754_25(id<MTLDevice> dev, id<MTLCommandQueue> q, const char* metallib_path) {
    /* Resolve emitted sodium_water_metal.metal beside metallib */
    NSString* mlib = [NSString stringWithUTF8String:metallib_path];
    NSString* msrc_path = [[mlib stringByDeletingPathExtension] stringByAppendingPathExtension:@"metal"];
    NSError* err = nil;
    NSString* base_src = [NSString stringWithContentsOfFile:msrc_path encoding:NSUTF8StringEncoding error:&err];
    if (!base_src) {
        fprintf(stderr, "FAIL: [H2] Could not read %s: %s\n", [msrc_path UTF8String], [[err localizedDescription] UTF8String]);
        exit(1);
    }
    NSString* probe_src = [base_src stringByAppendingString:@"\n"
        "kernel void sw_probe_f64_ieee754_25(device ulong* out [[buffer(0)]], uint tid [[thread_position_in_grid]]) {\n"
        "  if (tid >= 25u) return;\n"
        "  const ulong POS_ZERO = 0x0000000000000000UL;\n"
        "  const ulong NEG_ZERO = 0x8000000000000000UL;\n"
        "  const ulong POS_INF  = 0x7FF0000000000000UL;\n"
        "  const ulong NEG_INF  = 0xFFF0000000000000UL;\n"
        "  const ulong QNAN     = 0x7FF8000000000000UL;\n"
        "  const ulong NEG_QNAN = 0xFFF8000000000000UL;\n"
        "  const ulong SNAN     = 0x7FF0000000000001UL;\n"
        "  const ulong SUB_MIN  = 0x0000000000000001UL;\n"
        "  const ulong SUB_HALF = 0x0008000000000000UL;\n"
        "  const ulong NORM_MIN = 0x0010000000000000UL;\n"
        "  const ulong ONE      = 0x3FF0000000000000UL;\n"
        "  const ulong TWO      = 0x4000000000000000UL;\n"
        "  const ulong TWO_HALF = 0x4004000000000000UL;\n"
        "  const ulong THREE    = 0x4008000000000000UL;\n"
        "  const ulong SEVEN    = 0x401C000000000000UL;\n"
        "  const ulong E_M200   = 0x16687E92154EF7ACUL; /* 1e-200 */\n"
        "  const ulong E_M110   = 0x29180C903F7379F2UL; /* 1e-110 */\n"
        "  ulong r = 0UL;\n"
        "  switch (tid) {\n"
        "    case  0u: r = sw_f64_add(SUB_MIN, SUB_MIN); break;\n"
        "    case  1u: r = sw_f64_sub(NORM_MIN, SUB_HALF); break;\n"
        "    case  2u: r = sw_f64_add(POS_INF, NEG_INF); break;\n"
        "    case  3u: r = sw_f64_add(POS_ZERO, NEG_ZERO); break;\n"
        "    case  4u: r = sw_f64_sub(NEG_ZERO, NEG_ZERO); break;\n"
        "    case  5u: r = sw_f64_add(NEG_ZERO, NEG_ZERO); break;\n"
        "    case  6u: r = sw_f64_sub(NEG_ZERO, POS_ZERO); break;\n"
        "    case  7u: r = sw_f64_add(ONE, QNAN); break;\n"
        "    case  8u: r = sw_f64_mul(QNAN, ONE); break;\n"
        "    case  9u: r = sw_f64_mul(POS_INF, POS_ZERO); break;\n"
        "    case 10u: r = sw_f64_mul(POS_ZERO, NEG_INF); break;\n"
        "    case 11u: r = sw_f64_mul(E_M200, E_M110); break;\n"
        "    case 12u: r = sw_f64_mul(SUB_HALF, TWO); break;\n"
        "    case 13u: r = sw_f64_div(POS_ZERO, POS_ZERO); break;\n"
        "    case 14u: r = sw_f64_div(ONE, QNAN); break;\n"
        "    case 15u: r = sw_f64_div(QNAN, ONE); break;\n"
        "    case 16u: r = sw_f64_div(POS_INF, POS_INF); break;\n"
        "    case 17u: r = sw_f64_div(ONE, SUB_HALF); break;\n"
        "    case 18u: r = sw_f64_div(NORM_MIN, TWO); break;\n"
        "    case 19u: r = sw_f64_div(ONE, NEG_ZERO); break;\n"
        "    case 20u: r = sw_f64_div(THREE, SEVEN); break;\n"
        "    case 21u: r = sw_f64_lt(ONE, QNAN) ? 1UL : 0UL; break;\n"
        "    case 22u: r = sw_f64_lt(NEG_QNAN, ONE) ? 1UL : 0UL; break;\n"
        "    case 23u: r = (sw_f64_min(QNAN, TWO_HALF) == TWO_HALF && sw_f64_max(QNAN, TWO_HALF) == TWO_HALF &&\n"
        "                   sw_f64_min(TWO_HALF, QNAN) == TWO_HALF && sw_f64_max(TWO_HALF, QNAN) == TWO_HALF) ? 1UL : 0UL; break;\n"
        "    case 24u: r = (ulong)as_type<uint>(sw_f64_to_f32(SNAN)); break;\n"
        "  }\n"
        "  out[tid] = r;\n"
        "}\n"];
    id<MTLLibrary> plib = [dev newLibraryWithSource:probe_src options:nil error:&err];
    if (!plib) {
        fprintf(stderr, "FAIL: [H2] Metal sw_f64 probe compile failed: %s\n", [[err localizedDescription] UTF8String]);
        exit(1);
    }
    id<MTLComputePipelineState> pProbe = make_pipe(dev, plib, @"sw_probe_f64_ieee754_25");
    id<MTLBuffer> bOut = [dev newBufferWithLength:25 * sizeof(uint64_t) options:MTLResourceStorageModeShared];
    memset([bOut contents], 0, 25 * sizeof(uint64_t));
    id<MTLCommandBuffer> cb = [q commandBuffer];
    id<MTLComputeCommandEncoder> enc = [cb computeCommandEncoder];
    [enc setComputePipelineState:pProbe];
    [enc setBuffer:bOut offset:0 atIndex:0];
    [enc dispatchThreadgroups:MTLSizeMake(1, 1, 1) threadsPerThreadgroup:MTLSizeMake(64, 1, 1)];
    [enc endEncoding];
    [cb commit];
    [cb waitUntilCompleted];

    const uint64_t* r = (const uint64_t*)[bOut contents];
    uint64_t exp_mul_sub = dbl_to_bits(1.0e-200 * 1.0e-110);
    uint64_t exp_3_7 = dbl_to_bits(3.0 / 7.0);
    const char* names[25] = {
        "add(sub_min,sub_min)", "sub(norm_min,sub_half)", "add(+Inf,-Inf)",
        "add(+0,-0)", "sub(-0,-0)", "add(-0,-0)", "sub(-0,+0)", "add(1,qNaN)",
        "mul(qNaN,1)", "mul(+Inf,0)", "mul(0,-Inf)", "mul(1e-200,1e-110)", "mul(sub_half,2)",
        "div(0,0)", "div(1,qNaN)", "div(qNaN,1)", "div(+Inf,+Inf)",
        "div(1,sub_half)", "div(norm_min,2)", "div(1,-0)", "div(3,7)",
        "lt(1,qNaN)", "lt(-qNaN,1)", "min/max(qNaN,2.5)", "to_f32(sNaN)"
    };
    bool ok[25] = {
        r[0]  == 0x0000000000000002ULL,
        r[1]  == 0x0008000000000000ULL,
        bits_is_nan64(r[2]),
        r[3]  == 0x0000000000000000ULL,
        r[4]  == 0x0000000000000000ULL,
        r[5]  == 0x8000000000000000ULL,
        r[6]  == 0x8000000000000000ULL,
        bits_is_nan64(r[7]),
        bits_is_nan64(r[8]),
        bits_is_nan64(r[9]),
        bits_is_nan64(r[10]),
        r[11] == exp_mul_sub,
        r[12] == 0x0010000000000000ULL,
        bits_is_nan64(r[13]),
        bits_is_nan64(r[14]),
        bits_is_nan64(r[15]),
        bits_is_nan64(r[16]),
        r[17] == 0x7FE0000000000000ULL,
        r[18] == 0x0008000000000000ULL,
        r[19] == 0xFFF0000000000000ULL,
        r[20] == exp_3_7,
        r[21] == 0ULL,
        r[22] == 0ULL,
        r[23] == 1ULL,
        ((uint32_t)r[24] & 0x7FC00000u) == 0x7FC00000u
    };
    int passed = 0;
    for (int i = 0; i < 25; ++i) {
        if (!ok[i]) {
            fprintf(stderr, "FAIL: [H2] Metal sw_f64 probe #%d (%s) got 0x%016llx\n",
                    i, names[i], (unsigned long long)r[i]);
        } else {
            passed++;
        }
    }
    printf("METAL_F64_PROBE | passed=%d/25 | mul(1e-200,1e-110)=0x%016llx (ref 0x%016llx) | div(3,7)=0x%016llx (ref 0x%016llx) | to_f32(sNaN)=0x%08x\n",
           passed, (unsigned long long)r[11], (unsigned long long)exp_mul_sub,
           (unsigned long long)r[20], (unsigned long long)exp_3_7, (uint32_t)r[24]);
    assert(passed == 25);
}

static void verify_metal_audit_regressions(id<MTLDevice> dev, id<MTLCommandQueue> q, id<MTLLibrary> lib) {
    /* [MEDIUM-8] Host gn validation rejects 0, 3, 33 */
    assert(!validate_gn_host(0u) && !validate_gn_host(3u) && !validate_gn_host(33u) && validate_gn_host(32u));
    printf("PASS: [MEDIUM-8] Metal host gn bounds validation (0, 3, 33 rejected)\n");

    /* [HIGH-2] Asymmetric 1000 Na (1.0 kg) + 1 H2O (0.4 kg) at 1800 K in 1 cell */
    {
        const uint32_t cap = 1001u;
        SwMetalCtx c = create_ctx(dev, lib, cap, 1u);
        SwParamsHost* p = (SwParamsHost*)[c.bParams contents];
        p->u0[3] = 4u; p->u1[3] = 0.0f;
        float* soa = (float*)[c.bSoa contents];
        memset(soa, 0, sizeof(float) * 4u * 12u * (size_t)cap);
        for (uint32_t i = 0u; i < 1000u; ++i) {
            init_metal_particle(soa, cap, i, 1.50f, 1.50f, 1.50f, 1.0f, 0.0f, 0.0f, 0.0f, 1800.0f, 1.0f / 968.0f, 1.0f);
        }
        init_metal_particle(soa, cap, 1000u, 1.50f, 1.50f, 1.50f, 0.0f, 0.4f, 0.0f, 0.0f, 1800.0f, 0.4f / 1000.0f, 0.0f);
        SwHostStats s0 = analyze_soa(cap, soa);
        run_gpu_burst(q, c, 1u, false);
        SwHostStats s1 = analyze_soa(cap, soa);
        double rel_m  = fabs((s1.m_na + s1.m_h2o + s1.m_naoh + s1.m_h2) - s0.m_tot) / s0.m_tot;
        double rel_na = fabs(s1.elem_na - s0.elem_na) / s0.elem_na;
        double rel_h  = fabs(s1.elem_h - s0.elem_h) / s0.elem_h;
        double rel_o  = fabs(s1.elem_o - s0.elem_o) / s0.elem_o;
        printf("PASS: [HIGH-2] Metal asym 1000Na+1H2O (1 step) | xi=%.4f mol | |dM|=%.2e |dNa|=%.2e |dH|=%.2e |dO|=%.2e\n",
               s1.xi_tot, rel_m, rel_na, rel_h, rel_o);
        assert(s1.xi_tot > 0.0 && s1.m_h2 > 0.0 && s1.nan_count == 0u);
        assert(rel_m < 1.0e-6 && rel_na < 1.0e-6 && rel_h < 1.0e-6 && rel_o < 1.0e-6);
    }

    /* [HIGH-2 & HIGH-5] Dense overflow cells: 16,384/cell (1 cell) and 65,536 packed (4 cells => 16,384/cell > 10,000!) */
    const uint32_t ovf_caps[2] = { 16384u, 65536u };
    for (int ci = 0; ci < 2; ++ci) {
        const uint32_t cap = ovf_caps[ci];
        const uint32_t n_cells = (cap == 65536u) ? 4u : 1u;
        SwMetalCtx c = create_ctx(dev, lib, cap, 5u);
        SwParamsHost* p = (SwParamsHost*)[c.bParams contents];
        p->u0[3] = 4u; p->u1[3] = 0.0f;
        float* soa = (float*)[c.bSoa contents];
        auto seed_dense = [&]() {
            memset(soa, 0, sizeof(float) * 4u * 12u * (size_t)cap);
            for (uint32_t i = 0u; i < cap; ++i) {
                uint32_t cell_k = (i >> 1u) % n_cells;
                float cx = 1.20f + 0.25f * (float)(cell_k & 1u);
                float cz = 1.20f + 0.25f * (float)((cell_k >> 1u) & 1u);
                if ((i & 1u) == 0u) {
                    init_metal_particle(soa, cap, i, cx, 1.50f, cz, 0.002f, 0.0f, 0.0f, 0.0f, 650.0f, 2.0e-6f, 1.0f);
                } else {
                    init_metal_particle(soa, cap, i, cx, 1.50f, cz, 0.0f, 0.002f, 0.0f, 0.0f, 650.0f, 2.0e-6f, 0.0f);
                }
            }
        };
        seed_dense();
        SwHostStats s0 = analyze_soa(cap, soa);
        double gpu_ms_1 = run_gpu_burst(q, c, 5u, false);
        SwHostStats s1 = analyze_soa(cap, soa);
        const uint32_t* cnts = (const uint32_t*)[c.bCounts contents];
        const uint32_t* offs = (const uint32_t*)[c.bOffsets contents];
        const uint32_t* pidx = (const uint32_t*)[c.bPidx contents];
        uint32_t max_cnt = 0u;
        for (uint32_t cid = 0u; cid < c.n_grid; ++cid) {
            if (cnts[cid] > max_cnt) max_cnt = cnts[cid];
            if (cnts[cid] > 256u) {
                uint32_t st = offs[cid], cn = cnts[cid];
                for (uint32_t k = 1u; k < cn; ++k) {
                    assert(pidx[st + k - 1u] < pidx[st + k]);
                }
            }
        }
        char h1[65], h2[65];
        sha256_hex(soa, sizeof(float) * 4u * 12u * (size_t)cap, h1);
        seed_dense();
        run_gpu_burst(q, c, 5u, false);
        sha256_hex(soa, sizeof(float) * 4u * 12u * (size_t)cap, h2);
        double rel_m  = fabs((s1.m_na + s1.m_h2o + s1.m_naoh + s1.m_h2) - s0.m_tot) / s0.m_tot;
        double rel_na = fabs(s1.elem_na - s0.elem_na) / s0.elem_na;
        double rel_h  = fabs(s1.elem_h - s0.elem_h) / s0.elem_h;
        double rel_o  = fabs(s1.elem_o - s0.elem_o) / s0.elem_o;
        printf("PASS: [HIGH-2/5] Metal dense overflow N=%u (max_cnt=%u/cell, 5 steps) | gpu_ms=%.2f ms (%.2f ms/sub) | xi=%.2f | |dM|=%.2e |dNa|=%.2e |dH|=%.2e |dO|=%.2e | sorted=YES | det=%s\n",
               cap, max_cnt, gpu_ms_1, gpu_ms_1 / 5.0, s1.xi_tot, rel_m, rel_na, rel_h, rel_o,
               (strcmp(h1, h2) == 0) ? "YES" : "NO");
        assert(max_cnt > 10000u && gpu_ms_1 < 500.0);
        assert(s1.xi_tot > 0.0 && s1.nan_count == 0u);
        assert(rel_m < 1.0e-6 && rel_na < 1.0e-6 && rel_h < 1.0e-6 && rel_o < 1.0e-6);
        assert(strcmp(h1, h2) == 0);
    }

    /* [MEDIUM-7] Metal 200-substep hot-light-Na / cold-heavy-H2O pure thermal conduction */
    {
        const uint32_t cap = 512u;
        SwMetalCtx c = create_ctx(dev, lib, cap, 200u);
        SwParamsHost* p = (SwParamsHost*)[c.bParams contents];
        p->u0[3] = 2u; p->u1[0] = 0.004f; p->u1[3] = 0.0f; p->u4[3] = 50.0f;
        float* soa = (float*)[c.bSoa contents];
        memset(soa, 0, sizeof(float) * 4u * 12u * (size_t)cap);
        for (uint32_t i = 0u; i < 256u; ++i) {
            uint32_t ix = i % 8u, iy = (i / 8u) % 8u, iz = i / 64u;
            init_metal_particle(soa, cap, i, 1.25f + 0.03f * ix, 1.25f + 0.03f * iy, 1.25f + 0.03f * iz,
                                0.02f, 0.0f, 0.0f, 0.0f, 1200.0f, 0.02f / 968.0f, 1.0f);
        }
        for (uint32_t i = 0u; i < 256u; ++i) {
            uint32_t ix = i % 8u, iy = (i / 8u) % 8u, iz = i / 64u;
            init_metal_particle(soa, cap, 256u + i, 1.50f + 0.03f * ix, 1.25f + 0.03f * iy, 1.25f + 0.03f * iz,
                                0.0f, 0.40f, 0.0f, 0.0f, 300.0f, 0.40f / 1000.0f, 0.0f);
        }
        SwHostStats s0 = analyze_soa(cap, soa);
        run_gpu_burst(q, c, 200u, false);
        SwHostStats s1 = analyze_soa(cap, soa);
        double avg_na_T = 0.0, avg_w_T = 0.0;
        for (uint32_t i = 0u; i < 256u; ++i) avg_na_T += soa[4u * (cap + i) + 3u];
        for (uint32_t i = 256u; i < 512u; ++i) avg_w_T += soa[4u * (cap + i) + 3u];
        avg_na_T /= 256.0; avg_w_T /= 256.0;
        double rel_eth = fabs(s1.e_therm - s0.e_therm) / s0.e_therm;
        printf("PASS: [MEDIUM-7] Metal 200-step thermal cond | T_Na=%.2f K (from 1200) | T_H2O=%.2f K (from 300) | |dE_th|/E0=%.2e\n",
               avg_na_T, avg_w_T, rel_eth);
        assert(s1.nan_count == 0u && avg_na_T < 1160.0 && avg_w_T > 300.5 && rel_eth < 1.0e-6);
    }

    /* [LOW-9] Metal fuel-depleting H2 flare cap & custom u7.y T_ign */
    {
        const uint32_t cap = 4u;
        SwMetalCtx c = create_ctx(dev, lib, cap, 600u);
        SwParamsHost* p = (SwParamsHost*)[c.bParams contents];
        p->u0[3] = 1u; p->u1[0] = 0.1f; p->u1[3] = 0.0f;
        float* soa = (float*)[c.bSoa contents];
        memset(soa, 0, sizeof(float) * 4u * 12u * (size_t)cap);
        for (uint32_t i = 0u; i < cap; ++i) {
            init_metal_particle(soa, cap, i, 1.50f, 1.50f, 1.50f, 0.0f, 0.0f, 0.0f, 0.01f, 1000.0f, 1.0e-3f, 0.0f);
        }
        run_gpu_burst(q, c, 600u, false);
        double fl1 = (double)soa[4u * (11u * cap + 0u) + 3u];
        double fl_cap = 0.01 * 1.2e8;
        assert(fl1 > 0.99 * fl_cap && fl1 <= fl_cap * (1.0 + 1.0e-5));
        run_gpu_burst(q, c, 50u, false);
        double fl2 = (double)soa[4u * (11u * cap + 0u) + 3u];
        assert(fabs(fl2 - fl1) <= 1.0e-5 * fl_cap);

        memset(soa, 0, sizeof(float) * 4u * 12u * (size_t)cap);
        for (uint32_t i = 0u; i < cap; ++i) {
            init_metal_particle(soa, cap, i, 1.50f, 1.50f, 1.50f, 0.0f, 0.0f, 0.0f, 0.01f, 1000.0f, 1.0e-3f, 0.0f);
        }
        float t_hi = 1500.0f; memcpy(&p->u7[1], &t_hi, 4);
        run_gpu_burst(q, c, 10u, false);
        assert(soa[4u * (11u * cap + 0u) + 3u] == 0.0f);

        memset(soa, 0, sizeof(float) * 4u * 12u * (size_t)cap);
        for (uint32_t i = 0u; i < cap; ++i) {
            init_metal_particle(soa, cap, i, 1.50f, 1.50f, 1.50f, 0.0f, 0.0f, 0.0f, 0.01f, 700.0f, 1.0e-3f, 0.0f);
        }
        float t_lo = 600.0f; memcpy(&p->u7[1], &t_lo, 4);
        run_gpu_burst(q, c, 10u, false);
        assert(soa[4u * (11u * cap + 0u) + 3u] > 0.0f);
        printf("PASS: [LOW-9] Metal H2 flare capped at %.2e J (cap=%.2e J) & custom u7.y T_ign (600K/1500K) verified\n",
               fl2, fl_cap);
    }

    /* [L2] Metal Face-Contact Regressions: mixed-in-both-cells, 7-cell 0.75 cap, bx=0 / bx=gn-3 boundary + no wraparound */
    {
        const float dx = 3.0f / 32.0f;
        /* (a) Mixed-in-both-cells: (10,10,10) Na-rich + H2O adjacent to (11,10,10) H2O-rich + Na */
        {
            const uint32_t cap = 4u;
            SwMetalCtx c = create_ctx(dev, lib, cap, 1u);
            SwParamsHost* p = (SwParamsHost*)[c.bParams contents];
            p->u0[3] = 4u; p->u1[3] = 0.0f;
            float* soa = (float*)[c.bSoa contents];
            memset(soa, 0, sizeof(float) * 4u * 12u * (size_t)cap);
            float c10 = (10.0f + 1.0f) * dx, c11 = (11.0f + 1.0f) * dx;
            init_metal_particle(soa, cap, 0u, c10, c10, c10, 0.80f, 0.0f, 0.0f, 0.0f, 900.0f, 0.80f / 968.0f, 1.0f);
            init_metal_particle(soa, cap, 1u, c10, c10, c10, 0.0f, 0.10f, 0.0f, 0.0f, 900.0f, 0.10f / 1000.0f, 0.0f);
            init_metal_particle(soa, cap, 2u, c11, c10, c10, 0.10f, 0.0f, 0.0f, 0.0f, 900.0f, 0.10f / 968.0f, 1.0f);
            init_metal_particle(soa, cap, 3u, c11, c10, c10, 0.0f, 0.80f, 0.0f, 0.0f, 900.0f, 0.80f / 1000.0f, 0.0f);
            SwHostStats s0 = analyze_soa(cap, soa);
            run_gpu_burst(q, c, 1u, false);
            SwHostStats s1 = analyze_soa(cap, soa);
            double rel_m  = fabs((s1.m_na + s1.m_h2o + s1.m_naoh + s1.m_h2) - s0.m_tot) / s0.m_tot;
            double rel_na = fabs(s1.elem_na - s0.elem_na) / s0.elem_na;
            double rel_h  = fabs(s1.elem_h - s0.elem_h) / s0.elem_h;
            double rel_o  = fabs(s1.elem_o - s0.elem_o) / s0.elem_o;
            assert(s1.xi_tot > 0.0 && soa[4u * (2u * cap + 0u) + 0u] < 0.80f && soa[4u * (2u * cap + 3u) + 1u] < 0.80f);
            assert(rel_m < 1.0e-6 && rel_na < 1.0e-6 && rel_h < 1.0e-6 && rel_o < 1.0e-6 && s1.nan_count == 0u);
            printf("PASS: [L2-FACE-MIX] Metal mixed-in-both-cells | xi=%.4f | |dM|=%.2e |dNa|=%.2e |dH|=%.2e |dO|=%.2e\n",
                   s1.xi_tot, rel_m, rel_na, rel_h, rel_o);
        }
        /* (b) 7-cell saturated 0.75 cap: hot center Na+H2O (intra 0.50) surrounded by 6 excess H2O face neighbors (+0.25 -> 0.75) */
        {
            const uint32_t cap = 8u;
            SwMetalCtx c = create_ctx(dev, lib, cap, 1u);
            SwParamsHost* p = (SwParamsHost*)[c.bParams contents];
            p->u0[3] = 4u; p->u1[3] = 0.0f; p->u1[0] = 0.01f;
            float* soa = (float*)[c.bSoa contents];
            memset(soa, 0, sizeof(float) * 4u * 12u * (size_t)cap);
            auto cc = [&](int b) { return ((float)b + 1.0f) * dx; };
            init_metal_particle(soa, cap, 0u, cc(15), cc(15), cc(15), 1.0f, 0.0f, 0.0f, 0.0f, 2500.0f, 1.0f / 968.0f, 1.0f);
            init_metal_particle(soa, cap, 1u, cc(15), cc(15), cc(15), 0.0f, 0.85f, 0.0f, 0.0f, 2500.0f, 0.85f / 1000.0f, 0.0f);
            const int dxs[6] = {-1, 1, 0, 0, 0, 0}, dys[6] = {0, 0, -1, 1, 0, 0}, dzs[6] = {0, 0, 0, 0, -1, 1};
            for (int k = 0; k < 6; ++k) {
                init_metal_particle(soa, cap, (uint32_t)(k + 2), cc(15 + dxs[k]), cc(15 + dys[k]), cc(15 + dzs[k]),
                                    0.0f, 10.0f, 0.0f, 0.0f, 2500.0f, 10.0f / 1000.0f, 0.0f);
            }
            SwHostStats s0 = analyze_soa(cap, soa);
            run_gpu_burst(q, c, 1u, false);
            SwHostStats s1 = analyze_soa(cap, soa);
            double frac_na = (1.0 - (double)soa[4u * (2u * cap + 0u) + 0u]) / 1.0;
            double rel_m  = fabs((s1.m_na + s1.m_h2o + s1.m_naoh + s1.m_h2) - s0.m_tot) / s0.m_tot;
            double rel_na = fabs(s1.elem_na - s0.elem_na) / s0.elem_na;
            double rel_h  = fabs(s1.elem_h - s0.elem_h) / s0.elem_h;
            double rel_o  = fabs(s1.elem_o - s0.elem_o) / s0.elem_o;
            assert(frac_na > 0.74 && frac_na <= 0.75 + 1.0e-5);
            assert(rel_m < 1.0e-6 && rel_na < 1.0e-6 && rel_h < 1.0e-6 && rel_o < 1.0e-6 && s1.nan_count == 0u);
            printf("PASS: [L2-FACE-7CAP] Metal 7-cell saturated cap | frac_Na=%.4f (exact 0.75 cap) | |dM|=%.2e |dNa|=%.2e |dH|=%.2e |dO|=%.2e\n",
                   frac_na, rel_m, rel_na, rel_h, rel_o);
        }
        /* (c) bx=0 / bx=gn-3 boundary face-contact + zero wraparound between (29,10,10) and (0,11,10) */
        {
            const uint32_t cap = 4u;
            SwMetalCtx c = create_ctx(dev, lib, cap, 1u);
            SwParamsHost* p = (SwParamsHost*)[c.bParams contents];
            p->u0[3] = 4u; p->u1[3] = 0.0f;
            float* soa = (float*)[c.bSoa contents];
            memset(soa, 0, sizeof(float) * 4u * 12u * (size_t)cap);
            /* Boundary pair 1: bx=0 (gx=1.2) <-> bx=1 (gx=2.0) at by=10, bz=10 */
            init_metal_particle(soa, cap, 0u, 1.2f * dx, 11.0f * dx, 11.0f * dx, 0.5f, 0.0f, 0.0f, 0.0f, 1200.0f, 0.5f / 968.0f, 1.0f);
            init_metal_particle(soa, cap, 1u, 2.0f * dx, 11.0f * dx, 11.0f * dx, 0.0f, 0.5f, 0.0f, 0.0f, 1200.0f, 0.5f / 1000.0f, 0.0f);
            /* Boundary pair 2: bx=28 (gx=29.0) <-> bx=29 (gx=29.8) at by=20, bz=20 */
            init_metal_particle(soa, cap, 2u, 29.0f * dx, 21.0f * dx, 21.0f * dx, 0.5f, 0.0f, 0.0f, 0.0f, 1200.0f, 0.5f / 968.0f, 1.0f);
            init_metal_particle(soa, cap, 3u, 29.8f * dx, 21.0f * dx, 21.0f * dx, 0.0f, 0.5f, 0.0f, 0.0f, 1200.0f, 0.5f / 1000.0f, 0.0f);
            SwHostStats s0 = analyze_soa(cap, soa);
            run_gpu_burst(q, c, 1u, false);
            SwHostStats s1 = analyze_soa(cap, soa);
            double rel_m  = fabs((s1.m_na + s1.m_h2o + s1.m_naoh + s1.m_h2) - s0.m_tot) / s0.m_tot;
            assert(soa[4u * (2u * cap + 0u) + 0u] < 0.5f && soa[4u * (2u * cap + 1u) + 1u] < 0.5f);
            assert(soa[4u * (2u * cap + 2u) + 0u] < 0.5f && soa[4u * (2u * cap + 3u) + 1u] < 0.5f);
            assert(rel_m < 1.0e-6 && s1.nan_count == 0u);

            /* Wraparound negative test: (29,10,10) Na vs (0,11,10) H2O -> cid diff is 3, NOT neighbors -> zero rxn! */
            memset(soa, 0, sizeof(float) * 4u * 12u * (size_t)cap);
            init_metal_particle(soa, cap, 0u, 29.8f * dx, 11.0f * dx, 11.0f * dx, 0.5f, 0.0f, 0.0f, 0.0f, 1500.0f, 0.5f / 968.0f, 1.0f);
            init_metal_particle(soa, cap, 1u,  1.2f * dx, 12.0f * dx, 11.0f * dx, 0.0f, 0.5f, 0.0f, 0.0f, 1500.0f, 0.5f / 1000.0f, 0.0f);
            run_gpu_burst(q, c, 1u, false);
            SwHostStats swr = analyze_soa(cap, soa);
            assert(swr.xi_tot == 0.0 && swr.m_h2 == 0.0 && swr.nan_count == 0u);
            printf("PASS: [L2-FACE-BND] Metal bx=0/bx=gn-3 boundary face rxn + zero wraparound verified (xi_bnd=%.4f, xi_wrap=%.1f)\n",
                   s1.xi_tot, swr.xi_tot);
        }
    }

    /* [HIGH-3 + M1] C99 Reference vs Native Metal 3.0 Parity at N=4096 and N=10000 (incl. H2 centroid parity) */
    const uint32_t parity_caps[2] = { 4096u, 10000u };
    for (int pi = 0; pi < 2; ++pi) {
        const uint32_t cap = parity_caps[pi];
        SwMetalCtx c = create_ctx(dev, lib, cap, 20u);
        float* m_soa = (float*)[c.bSoa contents];
        float* c_soa = (float*)malloc(sizeof(float) * 4u * 12u * (size_t)cap);
        assert(c_soa != NULL);
        seed_sodium_water(cap, m_soa);
        memcpy(c_soa, m_soa, sizeof(float) * 4u * 12u * (size_t)cap);

        SwParamsC99 sw;
        sw_c99_default_params(&sw, cap, 20u);
        run_gpu_burst(q, c, 700u, false);
        assert(sw_c99_step_substeps(&sw, c_soa, 700u) == 0);
        SwHostStats ms = analyze_soa(cap, m_soa);
        SwHostStats cs_h = analyze_soa(cap, c_soa);
        SwTelemetryC99 cs;
        sw_c99_telemetry(cap, c_soa, &cs);

        double d_xi     = fabs(ms.xi_tot - cs.xi_tot) / fmax(cs.xi_tot, 1.0e-6);
        double d_tmax   = fabs(ms.t_max - cs.t_max) / fmax(cs.t_max, 1.0);
        double d_yh2    = fabs(ms.y_h2_max - cs.y_h2_max) / fmax(cs.y_h2_max, 1.0e-3);
        double d_yh2_cm = fabs(ms.y_h2_cm - cs_h.y_h2_cm) / fmax(cs_h.y_h2_cm, 1.0e-3);
        printf("PASS: [HIGH-3/M1] C99 vs Metal parity N=%5u (t=0.700s) | xi=%.3f vs %.3f (%.2e) | Tmax=%.2f vs %.2f K (%.2e) | yH2=%.3f vs %.3f m (%.2e) | yH2_cm=%.3f vs %.3f m (%.2e)\n",
               cap, cs.xi_tot, ms.xi_tot, d_xi, cs.t_max, ms.t_max, d_tmax, cs.y_h2_max, ms.y_h2_max, d_yh2, cs_h.y_h2_cm, ms.y_h2_cm, d_yh2_cm);
        assert(d_xi < 0.01 && d_tmax < 0.01 && d_yh2 < 0.04 && d_yh2_cm < 0.02);
        free(c_soa);
    }
}

static void bench_scale(id<MTLDevice> dev, id<MTLCommandQueue> q, id<MTLLibrary> lib, uint32_t cap, uint32_t substeps, int n_timed) {
    SwMetalCtx c = create_ctx(dev, lib, cap, substeps);
    float* soa = (float*)[c.bSoa contents];
    seed_sodium_water(cap, soa);
    SwHostStats s0 = analyze_soa(cap, soa);

    /* Advance into active reacting contact regime (20 steps = 400 ms) so timing measures LIVE reaction + plume! */
    for (int w = 0; w < 20; ++w) {
        run_gpu_burst(q, c, substeps, false);
    }

    double samples[32];
    int ns = (n_timed < 32) ? n_timed : 32;
    for (int i = 0; i < ns; ++i) {
        samples[i] = run_gpu_burst(q, c, substeps, i == ns - 1);
    }
    for (int i = 0; i < ns; ++i) {
        for (int j = i + 1; j < ns; ++j) {
            if (samples[j] < samples[i]) { double t = samples[i]; samples[i] = samples[j]; samples[j] = t; }
        }
    }
    double med_ms = samples[ns / 2];
    double hz = 1000.0 / med_ms;
    double rt_x = hz / (1.0 / ((double)substeps * 0.001));
    uint32_t active_cells = ((const uint32_t*)[c.bActiveMeta contents])[0];
    SwHostStats s1 = analyze_soa(cap, soa);
    double rel_m  = fabs((s1.m_na + s1.m_h2o + s1.m_naoh + s1.m_h2) - s0.m_tot) / s0.m_tot;
    double rel_na = fabs(s1.elem_na - s0.elem_na) / s0.elem_na;
    double rel_h  = fabs(s1.elem_h - s0.elem_h) / s0.elem_h;
    double rel_o  = fabs(s1.elem_o - s0.elem_o) / s0.elem_o;
    const uint32_t* tele_u = (const uint32_t*)[c.bTele contents];
    float g_mna = 0, g_mw = 0, g_moh = 0, g_mh2 = 0;
    memcpy(&g_mna, &tele_u[1], 4); memcpy(&g_mw, &tele_u[2], 4);
    memcpy(&g_moh, &tele_u[3], 4); memcpy(&g_mh2, &tele_u[4], 4);
    double gpu_rel_m = fabs(((double)g_mna + (double)g_mw + (double)g_moh + (double)g_mh2) - s0.m_tot) / s0.m_tot;

    /* Bitwise determinism over 2 independent 3-step runs */
    char h1[65], h2[65];
    for (int r = 0; r < 2; ++r) {
        seed_sodium_water(cap, soa);
        run_gpu_burst(q, c, substeps * 3u, false);
        sha256_hex(soa, sizeof(float) * 4u * 12u * (size_t)cap, r == 0 ? h1 : h2);
    }
    int det = (strcmp(h1, h2) == 0);
    assert(det == 1);
    assert(s1.nan_count == 0u && tele_u[12] == 0u);
    assert(rel_m < 1.0e-6 && rel_na < 1.0e-6 && rel_h < 1.0e-6 && rel_o < 1.0e-6);
    assert(gpu_rel_m < 1.0e-6);

    printf("METAL_SW_BENCH  | N=%6u | active=%5u | max_buf=%5.2f MiB | substeps=%u | gpu_ms=%.3f ms/step (%.1f Hz, %.2fx RT, %.4f ms/sub) | Tmax=%.1f K | xi=%.1f mol | |dM|/M0=%.2e (gpu_tele=%.2e) | det=%s | sha256=%.16s\n",
           cap, active_cells, (double)c.max_buf_bytes / (1024.0 * 1024.0), substeps,
           med_ms, hz, rt_x, med_ms / (double)substeps,
           s1.t_max, s1.xi_tot, rel_m, gpu_rel_m, det ? "YES" : "NO", h1);
}

int main(int argc, char** argv) {
    @autoreleasepool {
        if (argc < 2) {
            fprintf(stderr, "Usage: %s <sodium_water_metal.metallib>\n", argv[0]);
            return 2;
        }
        id<MTLDevice> dev = MTLCreateSystemDefaultDevice();
        if (!dev) { fprintf(stderr, "No Metal device available\n"); return 1; }
        printf("METAL_SW_DEVICE | %s\n", [[dev name] UTF8String]);

        NSError* err = nil;
        NSURL* url = [NSURL fileURLWithPath:[NSString stringWithUTF8String:argv[1]]];
        id<MTLLibrary> lib = [dev newLibraryWithURL:url error:&err];
        if (!lib) {
            fprintf(stderr, "Failed to load metallib %s: %s\n", argv[1], [[err localizedDescription] UTF8String]);
            return 1;
        }
        id<MTLCommandQueue> q = [dev newCommandQueue];

        verify_metal_sw_f64_ieee754_25(dev, q, argv[1]);
        verify_metal_checkpoints_10k(dev, q, lib);
        verify_metal_audit_regressions(dev, q, lib);
        bench_scale(dev, q, lib,  10000u, 20u, 11);
        bench_scale(dev, q, lib,  16384u, 20u, 11);
        bench_scale(dev, q, lib,  65536u, 20u,  9);
        bench_scale(dev, q, lib, 262144u, 20u,  7);

        printf("PASS: ALL METAL 3.0 SODIUM-WATER CHECKPOINTS, CONSERVATION & 10K-262K BENCHMARKS PASSED!\n");
        return 0;
    }
}

/**
 * @file metal_bench.mm
 * @brief Native Apple Silicon Metal GPU runner executing our Eshkol-emitted v2
 *        `mpm_metal.metallib` (2.5 KiB Workgroup-SRAM Cell-Reduced P2G +
 *        Active-Cell Indirect Dispatch) on 10K, 16K, 64K, and 256K particles
 *        (< 60 MB VRAM), reporting hardware GPUStartTime..GPUEndTime ms/step,
 *        mass conservation, and bitwise-identical SHA-256 receipts.
 */

#import <Foundation/Foundation.h>
#import <Metal/Metal.h>
#import <CommonCrypto/CommonDigest.h>
#include <cmath>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

struct MpmParams {
    uint32_t grid_dims[4];
    uint32_t counts[4];
    float origin_dt[4];
    float spacing_g[4];
    float scale_fric[4];
    float fsi0[4], fsi1[4], heat0[4], heat1[4];
    uint32_t spawn_cfg[4];
    float obs0[4];
    uint32_t melt_cfg[4];
    float interact0[4], interact1[4];
};

struct UnifiedMatRow {
    float mech[4], thermo[4], phase[4], em[4], nuc[4], nuc2[4], pbr0[4], pbr1[4];
};

struct UnifiedMpmMeta {
    uint32_t mat_id, body_id, flags, source_elem_idx;
};

static void seed_particles_soa(uint32_t cap, float* p_soa, UnifiedMpmMeta* meta, double* out_mass0) {
    memset(p_soa, 0, sizeof(float) * 4 * 9 * cap);
    double sum_m = 0.0;
    uint32_t side = (uint32_t)ceil(cbrt((double)cap));
    for (uint32_t i = 0; i < cap; ++i) {
        uint32_t ix = i % side;
        uint32_t iy = (i / side) % side;
        uint32_t iz = i / (side * side);
        int is_hot = (i >= cap / 2);
        float x = (is_hot ? 1.75f : 0.65f) + 0.85f * ((float)ix / (float)side);
        float y = 0.80f + 1.20f * ((float)iy / (float)side);
        float z = 0.65f + 1.70f * ((float)iz / (float)side);
        float mass = is_hot ? 0.5f : 2.0f;
        float vx = is_hot ? -2.2f : 2.2f;
        float vy = -0.5f;
        float vz = 0.0f;
        float vol0 = mass / (is_hot ? 1000.0f : 7870.0f);

        /* 0: pos_m, 1: vel_v0, 2: state_th */
        p_soa[4 * i + 0] = x; p_soa[4 * i + 1] = y; p_soa[4 * i + 2] = z; p_soa[4 * i + 3] = mass;
        uint32_t vo = 4 * (cap + i);
        p_soa[vo + 0] = vx; p_soa[vo + 1] = vy; p_soa[vo + 2] = vz; p_soa[vo + 3] = vol0;
        uint32_t so = 4 * (2 * cap + i);
        p_soa[so + 0] = is_hot ? 1.0f : 0.0f;
        p_soa[so + 1] = 0.0f;
        p_soa[so + 2] = 0.0f;
        p_soa[so + 3] = is_hot ? 1200.0f : 320.0f;

        /* 3..5: F = I, J = 1, r = 0.02 */
        p_soa[4 * (3 * cap + i) + 0] = 1.0f; p_soa[4 * (3 * cap + i) + 3] = 1.0f;
        p_soa[4 * (4 * cap + i) + 1] = 1.0f; p_soa[4 * (4 * cap + i) + 3] = 0.02f;
        p_soa[4 * (5 * cap + i) + 2] = 1.0f;

        meta[i].mat_id = is_hot ? 1u : 0u;
        meta[i].body_id = is_hot ? 1u : 0u;
        meta[i].flags = 0u;
        meta[i].source_elem_idx = 0xffffffffu;
        sum_m += (double)mass;
    }
    *out_mass0 = sum_m;
}

static void sha256_hex(const void* data, size_t len, char out[65]) {
    unsigned char digest[CC_SHA256_DIGEST_LENGTH];
    CC_SHA256(data, (CC_LONG)len, digest);
    for (int i = 0; i < CC_SHA256_DIGEST_LENGTH; ++i) {
        snprintf(out + 2 * i, 3, "%02x", digest[i]);
    }
    out[64] = '\0';
}

static id<MTLComputePipelineState> make_pipe(id<MTLDevice> dev, id<MTLLibrary> lib, NSString* name) {
    id<MTLFunction> fn = [lib newFunctionWithName:name];
    if (!fn) { fprintf(stderr, "Missing Metal fn %s\n", [name UTF8String]); exit(1); }
    NSError* err = nil;
    id<MTLComputePipelineState> p = [dev newComputePipelineStateWithFunction:fn error:&err];
    if (!p) { fprintf(stderr, "Pipeline error %s: %s\n", [name UTF8String], [[err localizedDescription] UTF8String]); exit(1); }
    return p;
}

struct MetalCtx {
    id<MTLComputePipelineState> pClear, pCount, pScanB, pScanS, pScanAdd, pScat, pSort, pCellRed, pNodeCol, pG2p;
    id<MTLBuffer> bParams, bMats, bMeta, bSoa, bGrid, bCounts, bOffsets, bCursors, bSpan, bBlocks, bPidx;
    id<MTLBuffer> bActiveMeta, bActiveCids, bCellActiveId, bCellCorners;
    uint32_t nx, ny, nz, n_nodes, cap, max_active;
};

static void encode_step(id<MTLComputeCommandEncoder> enc, const MetalCtx& c, uint32_t substeps) {
    auto d1d = [](id<MTLComputeCommandEncoder> e, id<MTLComputePipelineState> p, uint32_t count, uint32_t tg) {
        [e setComputePipelineState:p];
        uint32_t ntg = (count + tg - 1u) / tg;
        [e dispatchThreadgroups:MTLSizeMake(ntg, 1, 1) threadsPerThreadgroup:MTLSizeMake(tg, 1, 1)];
    };
    uint32_t n_clear = (c.cap > c.n_nodes) ? c.cap : c.n_nodes;
    uint32_t n_scan_wg = (c.n_nodes + 511u) / 512u;

    for (uint32_t s = 0; s < substeps; ++s) {
        /* 1. mpm_bin_clear */
        [enc setBuffer:c.bParams offset:0 atIndex:0];
        [enc setBuffer:c.bCounts offset:0 atIndex:1];
        [enc setBuffer:c.bPidx offset:0 atIndex:2];
        [enc setBuffer:c.bActiveMeta offset:0 atIndex:3];
        [enc setBuffer:c.bCellActiveId offset:0 atIndex:4];
        d1d(enc, c.pClear, n_clear, 64);

        /* 2. mpm_bin_count */
        [enc setBuffer:c.bParams offset:0 atIndex:0];
        [enc setBuffer:c.bSoa offset:0 atIndex:1];
        [enc setBuffer:c.bCounts offset:0 atIndex:2];
        [enc setBuffer:c.bActiveMeta offset:0 atIndex:3];
        [enc setBuffer:c.bActiveCids offset:0 atIndex:4];
        [enc setBuffer:c.bCellActiveId offset:0 atIndex:5];
        d1d(enc, c.pCount, c.cap, 64);

        /* 3. Bank-conflict-free 2-level Blelloch prefix scan */
        [enc setBuffer:c.bParams offset:0 atIndex:0];
        [enc setBuffer:c.bCounts offset:0 atIndex:1];
        [enc setBuffer:c.bOffsets offset:0 atIndex:2];
        [enc setBuffer:c.bBlocks offset:0 atIndex:3];
        [enc setComputePipelineState:c.pScanB];
        [enc dispatchThreadgroups:MTLSizeMake(n_scan_wg, 1, 1) threadsPerThreadgroup:MTLSizeMake(256, 1, 1)];

        [enc setBuffer:c.bParams offset:0 atIndex:0];
        [enc setBuffer:c.bBlocks offset:0 atIndex:1];
        [enc setComputePipelineState:c.pScanS];
        [enc dispatchThreadgroups:MTLSizeMake(1, 1, 1) threadsPerThreadgroup:MTLSizeMake(256, 1, 1)];

        [enc setBuffer:c.bParams offset:0 atIndex:0];
        [enc setBuffer:c.bCounts offset:0 atIndex:1];
        [enc setBuffer:c.bBlocks offset:0 atIndex:2];
        [enc setBuffer:c.bOffsets offset:0 atIndex:3];
        [enc setBuffer:c.bCursors offset:0 atIndex:4];
        [enc setBuffer:c.bSpan offset:0 atIndex:5];
        [enc setComputePipelineState:c.pScanAdd];
        [enc dispatchThreadgroups:MTLSizeMake(n_scan_wg, 1, 1) threadsPerThreadgroup:MTLSizeMake(256, 1, 1)];

        /* 4. Scatter + active-only deterministic sort */
        [enc setBuffer:c.bParams offset:0 atIndex:0];
        [enc setBuffer:c.bSoa offset:0 atIndex:1];
        [enc setBuffer:c.bCursors offset:0 atIndex:2];
        [enc setBuffer:c.bPidx offset:0 atIndex:3];
        d1d(enc, c.pScat, c.cap, 64);

        [enc setBuffer:c.bParams offset:0 atIndex:0];
        [enc setBuffer:c.bActiveMeta offset:0 atIndex:1];
        [enc setBuffer:c.bActiveCids offset:0 atIndex:2];
        [enc setBuffer:c.bSpan offset:0 atIndex:3];
        [enc setBuffer:c.bPidx offset:0 atIndex:4];
        d1d(enc, c.pSort, c.max_active, 64);

        /* 5. 2.5 KiB Workgroup-SRAM Cell-Reduced P2G (INDIRECT DISPATCH!) */
        [enc setBuffer:c.bParams offset:0 atIndex:0];
        [enc setBuffer:c.bMats offset:0 atIndex:1];
        [enc setBuffer:c.bMeta offset:0 atIndex:2];
        [enc setBuffer:c.bActiveCids offset:0 atIndex:3];
        [enc setBuffer:c.bSpan offset:0 atIndex:4];
        [enc setBuffer:c.bPidx offset:0 atIndex:5];
        [enc setBuffer:c.bSoa offset:0 atIndex:6];
        [enc setBuffer:c.bCellCorners offset:0 atIndex:7];
        [enc setComputePipelineState:c.pCellRed];
        [enc dispatchThreadgroupsWithIndirectBuffer:c.bActiveMeta
                               indirectBufferOffset:0
                              threadsPerThreadgroup:MTLSizeMake(32, 1, 1)];

        /* 6. Node Collect + Grid Update (<= 27 reads/node) */
        [enc setBuffer:c.bParams offset:0 atIndex:0];
        [enc setBuffer:c.bCellActiveId offset:0 atIndex:1];
        [enc setBuffer:c.bCellCorners offset:0 atIndex:2];
        [enc setBuffer:c.bGrid offset:0 atIndex:3];
        [enc setComputePipelineState:c.pNodeCol];
        [enc dispatchThreadgroups:MTLSizeMake((c.nx + 3u) / 4u, (c.ny + 3u) / 4u, (c.nz + 3u) / 4u)
            threadsPerThreadgroup:MTLSizeMake(4, 4, 4)];

        /* 7. Cache-Coherent G2P + Scale-Invariant 3x3 SVD */
        [enc setBuffer:c.bParams offset:0 atIndex:0];
        [enc setBuffer:c.bMats offset:0 atIndex:1];
        [enc setBuffer:c.bMeta offset:0 atIndex:2];
        [enc setBuffer:c.bPidx offset:0 atIndex:3];
        [enc setBuffer:c.bGrid offset:0 atIndex:4];
        [enc setBuffer:c.bSoa offset:0 atIndex:5];
        d1d(enc, c.pG2p, c.cap, 64);
    }
}

struct MetalBenchReceipt {
    uint32_t cap;
    uint32_t active_cells;
    uint32_t substeps;
    uint32_t batch_steps;
    double gpu_ms_per_step;
    double hz;
    double ms_per_substep;
    double rel_mass_err;
    double rel_mom_err_free;
    int free_mom_finite;
    uint32_t nan_count;
    int det;
    char sha256[65];
};

static MetalBenchReceipt run_case(id<MTLDevice> dev, id<MTLCommandQueue> q, id<MTLLibrary> lib, uint32_t cap, uint32_t substeps, int steps, int batch_steps, int is_sf64, int json_mode) {
    MetalCtx c;
    c.nx = 32; c.ny = 32; c.nz = 32;
    c.n_nodes = c.nx * c.ny * c.nz;
    c.cap = cap;
    c.max_active = (c.n_nodes < cap) ? c.n_nodes : cap;

    c.pClear   = make_pipe(dev, lib, @"mpm_bin_clear");
    c.pCount   = make_pipe(dev, lib, @"mpm_bin_count");
    c.pScanB   = make_pipe(dev, lib, @"mpm_scan_blocks");
    c.pScanS   = make_pipe(dev, lib, @"mpm_scan_block_sums");
    c.pScanAdd = make_pipe(dev, lib, @"mpm_scan_add_offsets");
    c.pScat    = make_pipe(dev, lib, @"mpm_bin_scatter_idx");
    c.pSort    = make_pipe(dev, lib, @"mpm_cell_sort_idx");
    c.pCellRed = make_pipe(dev, lib, @"mpm_cell_reduce_p2g");
    c.pNodeCol = make_pipe(dev, lib, @"mpm_node_collect_update");
    c.pG2p     = make_pipe(dev, lib, @"mpm_g2p_svd");

    MTLResourceOptions opts = MTLResourceStorageModeShared;
    c.bParams       = [dev newBufferWithLength:sizeof(MpmParams) options:opts];
    c.bMats         = [dev newBufferWithLength:sizeof(UnifiedMatRow) * 2 options:opts];
    c.bMeta         = [dev newBufferWithLength:sizeof(UnifiedMpmMeta) * cap options:opts];
    c.bSoa          = [dev newBufferWithLength:sizeof(float) * 4 * 9 * cap options:opts];
    c.bGrid         = [dev newBufferWithLength:sizeof(float) * 4 * 2 * c.n_nodes options:opts];
    c.bCounts       = [dev newBufferWithLength:sizeof(uint32_t) * c.n_nodes options:opts];
    c.bOffsets      = [dev newBufferWithLength:sizeof(uint32_t) * c.n_nodes options:opts];
    c.bCursors      = [dev newBufferWithLength:sizeof(uint32_t) * c.n_nodes options:opts];
    c.bSpan         = [dev newBufferWithLength:sizeof(uint32_t) * 2 * c.n_nodes options:opts];
    c.bBlocks       = [dev newBufferWithLength:sizeof(uint32_t) * 512 options:opts];
    c.bPidx         = [dev newBufferWithLength:sizeof(uint32_t) * cap options:opts];
    c.bActiveMeta   = [dev newBufferWithLength:16 options:opts];
    c.bActiveCids   = [dev newBufferWithLength:sizeof(uint32_t) * c.max_active options:opts];
    c.bCellActiveId = [dev newBufferWithLength:sizeof(uint32_t) * c.n_nodes options:opts];
    size_t corner_vec4s = is_sf64 ? 3 : 2;
    c.bCellCorners  = [dev newBufferWithLength:sizeof(float) * 4 * corner_vec4s * 27 * c.max_active options:opts];

    MpmParams* mp = (MpmParams*)[c.bParams contents];
    memset(mp, 0, sizeof(*mp));
    mp->grid_dims[0] = c.nx; mp->grid_dims[1] = c.ny; mp->grid_dims[2] = c.nz; mp->grid_dims[3] = c.n_nodes;
    mp->counts[0] = cap;
    mp->origin_dt[0] = 0.0f; mp->origin_dt[1] = 0.0f; mp->origin_dt[2] = 0.0f;
    mp->origin_dt[3] = (1.0f / 60.0f) / (float)substeps;
    float dx = 3.2f / (float)(c.nx - 1);
    mp->spacing_g[0] = dx; mp->spacing_g[1] = dx; mp->spacing_g[2] = dx; mp->spacing_g[3] = -9.81f;
    mp->scale_fric[0] = 1.0f; mp->scale_fric[1] = 0.05f; mp->scale_fric[2] = 0.45f; mp->scale_fric[3] = 0.0f;
    mp->fsi1[3] = 300.0f;
    mp->spawn_cfg[3] = 2u; /* Audit #4: material count clamp */

    UnifiedMatRow* mats = (UnifiedMatRow*)[c.bMats contents];
    memset(mats, 0, sizeof(UnifiedMatRow) * 2);
    mats[0].mech[0] = 7870.0f; mats[0].mech[1] = 1.7e11f; mats[0].mech[2] = 8.2e10f; mats[0].mech[3] = 2.5e8f;
    mats[0].thermo[0] = 1811.0f; mats[0].thermo[1] = 3134.0f; mats[0].thermo[2] = 449.0f; mats[0].thermo[3] = 80.0f;
    mats[0].phase[0] = 2.47e5f;
    mats[1].mech[0] = 1000.0f; mats[1].mech[1] = 2.2e9f; mats[1].mech[2] = 0.0f; mats[1].mech[3] = 1e6f;
    mats[1].thermo[0] = 273.15f; mats[1].thermo[1] = 373.15f; mats[1].thermo[2] = 4184.0f; mats[1].thermo[3] = 0.6f;
    mats[1].phase[0] = 3.34e5f;

    /* 1. Hardware GPU timing (3 warmup + median over timed single-encoder bursts) */
    if (batch_steps < 1) batch_steps = 1;
    double mass0 = 0.0, mass1 = 0.0;
    seed_particles_soa(cap, (float*)[c.bSoa contents], (UnifiedMpmMeta*)[c.bMeta contents], &mass0);
    int n_batches = (steps + batch_steps - 1) / batch_steps;
    if (n_batches < 5) n_batches = 5;
    double samples[64];
    int n_samples = 0;
    for (int st = 0; st < 3 + n_batches; ++st) {
        int b_cnt = (st < 3) ? 1 : batch_steps;
        id<MTLCommandBuffer> cb = [q commandBuffer];
        id<MTLComputeCommandEncoder> enc = [cb computeCommandEncoder];
        encode_step(enc, c, substeps * (uint32_t)b_cnt);
        [enc endEncoding];
        [cb commit];
        [cb waitUntilCompleted];
        if (st >= 3 && n_samples < 64) {
            samples[n_samples++] = (([cb GPUEndTime] - [cb GPUStartTime]) * 1000.0) / (double)b_cnt;
        }
    }
    for (int i = 0; i < n_samples; ++i) {
        for (int j = i + 1; j < n_samples; ++j) {
            if (samples[j] < samples[i]) { double t = samples[i]; samples[i] = samples[j]; samples[j] = t; }
        }
    }
    double gpu_ms = (n_samples > 0) ? samples[n_samples / 2] : 0.0;
    uint32_t active_cells = ((const uint32_t*)[c.bActiveMeta contents])[0];

    /* 2. Two independent 3-step runs for bitwise SHA-256 determinism + mass & NaN check */
    char hashes[2][65];
    uint32_t nan_count = 0;
    for (int r = 0; r < 2; ++r) {
        seed_particles_soa(cap, (float*)[c.bSoa contents], (UnifiedMpmMeta*)[c.bMeta contents], &mass0);
        for (int st = 0; st < 3; ++st) {
            id<MTLCommandBuffer> cb = [q commandBuffer];
            id<MTLComputeCommandEncoder> enc = [cb computeCommandEncoder];
            encode_step(enc, c, substeps);
            [enc endEncoding];
            [cb commit];
            [cb waitUntilCompleted];
        }
        sha256_hex([c.bSoa contents], sizeof(float) * 4u * 9u * cap, hashes[r]);
        if (r == 0) {
            const float* soa = (const float*)[c.bSoa contents];
            const uint32_t total_floats = 4u * 9u * cap;
            for (uint32_t k = 0; k < total_floats; ++k) {
                if (!std::isfinite(soa[k])) {
                    nan_count += 1;
                }
            }
            mass1 = 0.0;
            for (uint32_t i = 0; i < cap; ++i) {
                float pm = soa[4u * i + 3u];
                if (std::isfinite(pm)) {
                    mass1 += (double)pm;
                }
            }
        }
    }

    /* 3. Zero-gravity free-space momentum conservation check (interior collision, no boundary contact) */
    double rel_mom_free = 0.0;
    int free_mom_finite = 1;
    if (json_mode) {
        mp->spacing_g[3] = 0.0f;
        seed_particles_soa(cap, (float*)[c.bSoa contents], (UnifiedMpmMeta*)[c.bMeta contents], &mass0);
        const float* soa0 = (const float*)[c.bSoa contents];
        double p0[3] = {0.0, 0.0, 0.0};
        for (uint32_t i = 0; i < cap; ++i) {
            double m = (double)soa0[4u * i + 3u];
            p0[0] += m * (double)soa0[4u * (cap + i) + 0u];
            p0[1] += m * (double)soa0[4u * (cap + i) + 1u];
            p0[2] += m * (double)soa0[4u * (cap + i) + 2u];
        }
        id<MTLCommandBuffer> cb = [q commandBuffer];
        id<MTLComputeCommandEncoder> enc = [cb computeCommandEncoder];
        encode_step(enc, c, substeps);
        [enc endEncoding];
        [cb commit];
        [cb waitUntilCompleted];
        const uint32_t total_floats = 4u * 9u * cap;
        for (uint32_t k = 0; k < total_floats; ++k) {
            if (!std::isfinite(soa0[k])) {
                nan_count += 1;
            }
        }
        double p1[3] = {0.0, 0.0, 0.0};
        for (uint32_t i = 0; i < cap; ++i) {
            double m = (double)soa0[4u * i + 3u];
            p1[0] += m * (double)soa0[4u * (cap + i) + 0u];
            p1[1] += m * (double)soa0[4u * (cap + i) + 1u];
            p1[2] += m * (double)soa0[4u * (cap + i) + 2u];
        }
        double p0n = sqrt(p0[0]*p0[0] + p0[1]*p0[1] + p0[2]*p0[2]);
        double dpn = sqrt((p1[0]-p0[0])*(p1[0]-p0[0]) + (p1[1]-p0[1])*(p1[1]-p0[1]) + (p1[2]-p0[2])*(p1[2]-p0[2]));
        rel_mom_free = (p0n > 1e-12) ? (dpn / p0n) : dpn;
        if (!std::isfinite(p0[0]) || !std::isfinite(p0[1]) || !std::isfinite(p0[2]) ||
            !std::isfinite(p1[0]) || !std::isfinite(p1[1]) || !std::isfinite(p1[2]) ||
            !std::isfinite(rel_mom_free)) {
            free_mom_finite = 0;
            nan_count += 1;
            rel_mom_free = 1.0;
        }
        mp->spacing_g[3] = -9.81f;
    }

    int det = (strcmp(hashes[0], hashes[1]) == 0);
    double rel_m = fabs(mass1 - mass0) / mass0;
    if (!std::isfinite(rel_m)) {
        nan_count += 1;
        rel_m = 1.0;
    }
    if (!json_mode) {
        printf("METAL_NATIVE_V2_%s | N=%6u | active_cells=%5u | substeps=%u | gpu_ms=%.3f ms/step (%.1f Hz, %.4f ms/substep) | |dM|/M0=%.2e | det=%s | sha256=%.16s\n",
               is_sf64 ? "SF64" : "F32 ", cap, active_cells, substeps, gpu_ms, 1000.0 / gpu_ms, gpu_ms / (double)substeps,
               rel_m, det ? "YES" : "NO", hashes[0]);
    }
    MetalBenchReceipt rec;
    rec.cap = cap;
    rec.active_cells = active_cells;
    rec.substeps = substeps;
    rec.batch_steps = (uint32_t)batch_steps;
    rec.gpu_ms_per_step = gpu_ms;
    rec.hz = 1000.0 / gpu_ms;
    rec.ms_per_substep = gpu_ms / (double)substeps;
    rec.rel_mass_err = rel_m;
    rec.rel_mom_err_free = rel_mom_free;
    rec.free_mom_finite = free_mom_finite;
    rec.nan_count = nan_count;
    rec.det = det;
    memcpy(rec.sha256, hashes[0], 65);
    return rec;
}

int main(int argc, char** argv) {
    @autoreleasepool {
        if (argc < 2) { fprintf(stderr, "Usage: %s <mpm_metal.metallib> [--sf64] [--json] [--batch N]\n", argv[0]); return 2; }
        int is_sf64 = 0;
        int json_mode = 0;
        int batch_steps = 1;
        for (int i = 2; i < argc; ++i) {
            if (strcmp(argv[i], "--sf64") == 0) is_sf64 = 1;
            else if (strcmp(argv[i], "--json") == 0) json_mode = 1;
            else if (strcmp(argv[i], "--batch") == 0 && i + 1 < argc) {
                batch_steps = atoi(argv[++i]);
                if (batch_steps < 1) batch_steps = 1;
            }
        }
        id<MTLDevice> dev = MTLCreateSystemDefaultDevice();
        if (!dev) { fprintf(stderr, "No Metal device\n"); return 1; }
        if (!json_mode) {
            printf("METAL_DEVICE: %s (%s)\n", [[dev name] UTF8String], is_sf64 ? "53-bit IEEE-754 sf64" : "f32 fast");
        }
        NSError* err = nil;
        NSURL* url = [NSURL fileURLWithPath:[NSString stringWithUTF8String:argv[1]]];
        id<MTLLibrary> lib = [dev newLibraryWithURL:url error:&err];
        if (!lib) { fprintf(stderr, "Failed to load metallib: %s\n", [[err localizedDescription] UTF8String]); return 1; }
        id<MTLCommandQueue> q = [dev newCommandQueue];

        MetalBenchReceipt recs[4];
        int n_recs = 0;
        recs[n_recs++] = run_case(dev, q, lib, 10000, 20, 10, batch_steps, is_sf64, json_mode);
        recs[n_recs++] = run_case(dev, q, lib, 16384, 20, 10, batch_steps, is_sf64, json_mode);
        recs[n_recs++] = run_case(dev, q, lib, 65536, 20, 8, batch_steps, is_sf64, json_mode);
        if (!is_sf64) recs[n_recs++] = run_case(dev, q, lib, 262144, 20, 6, batch_steps, is_sf64, json_mode);

        if (json_mode) {
            printf("{\n  \"device\": \"%s\",\n  \"precision\": \"%s\",\n  \"batchSteps\": %d,\n  \"cases\": [\n",
                   [[dev name] UTF8String], is_sf64 ? "sf64" : "f32", batch_steps);
            for (int i = 0; i < n_recs; ++i) {
                const MetalBenchReceipt& r = recs[i];
                printf("    {\"cap\": %u, \"activeCells\": %u, \"substeps\": %u, \"batchSteps\": %u, \"gpuMsPerStep\": %.4f, \"hz\": %.2f, \"msPerSubstep\": %.5f, \"relMassErr\": %.6e, \"relMomErrFree\": %.6e, \"freeMomFinite\": %s, \"nanCount\": %u, \"bitwiseDeterministic\": %s, \"sha256\": \"%.16s\"}%s\n",
                       r.cap, r.active_cells, r.substeps, r.batch_steps,
                       r.gpu_ms_per_step, r.hz, r.ms_per_substep,
                       r.rel_mass_err, r.rel_mom_err_free,
                       r.free_mom_finite ? "true" : "false", r.nan_count,
                       r.det ? "true" : "false", r.sha256,
                       (i + 1 < n_recs) ? "," : "");
            }
            printf("  ]\n}\n");
        }
    }
    return 0;
}

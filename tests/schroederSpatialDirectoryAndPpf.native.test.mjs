import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SCHROEDER_SPATIAL_EPOCH_HEADER_WORDS,
  SCHROEDER_SPATIAL_EPOCH_MAGIC
} from '../ulg-gpu-abi/src/schroederSpatialEpoch.js';
import {
  SCHROEDER_TILE_AUX_MAGIC
} from '../src/runtime/sph/schroederSpatialDirectoryGpu.js';

const RUN_NATIVE = process.env.ULG_RUN_NATIVE_WEBGPU === '1';
const BASE_URL = process.env.ULG_WORKSHOP_BASE_URL || process.env.ULG_THERMAL_BASE_URL || 'https://127.0.0.1:5173/';
const CHROME = process.env.ULG_THERMAL_CHROME || '/usr/bin/google-chrome';

async function withVulkanPage(fn) {
  const { chromium } = await import('@playwright/test');
  const browser = await chromium.launch({
    executablePath: CHROME,
    headless: true,
    args: [
      '--use-angle=vulkan',
      '--enable-features=Vulkan,UseSkiaRenderer',
      '--enable-unsafe-webgpu',
      '--ignore-gpu-blocklist'
    ]
  });
  try {
    const ctx = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();
    const pageErrors = [];
    page.on('pageerror', (e) => pageErrors.push(String(e).slice(0, 400)));
    await page.goto(BASE_URL, { waitUntil: 'load', timeout: 60_000 });
    const result = await fn(page);
    assert.equal(pageErrors.length, 0, `Unexpected page errors: ${pageErrors.join('; ')}`);
    await ctx.close();
    return result;
  } finally {
    await browser.close();
  }
}

test(
  'Native Vulkan: SchroederSpatialDirectoryGpu SSE1 ABI parity, +250m translation invariance, AABB mode, & shared PPF SO(3) Jacobi core',
  { skip: !RUN_NATIVE, timeout: 120000 },
  async () => {
    const result = await withVulkanPage(async (page) => page.evaluate(async () => {
        const {
          SCHROEDER_SPATIAL_EPOCH_MAGIC: MAGIC,
          SCHROEDER_SPATIAL_EPOCH_HEADER_WORDS: HDR_WORDS
        } = await import('/ulg-gpu-abi/src/schroederSpatialEpoch.js');
        const {
          SCHROEDER_TILE_AUX_MAGIC: AUX_MAGIC,
          SS_ACTIVE_FILTER: FILTER,
          SS_INGESTION_MODES: MODE,
          buildSchroederDirectoryLookupWgsl: buildLookup,
          createSchroederSpatialDirectoryBuilderGpu: createDir
        } = await import('/src/runtime/sph/schroederSpatialDirectoryGpu.js');
        const {
          PPF_CUBIC_BARRIER_CORE_WGSL: PPF_WGSL
        } = await import('/src/runtime/sph/ppfCoreWgsl.js');

        let adapter = null;
        for (let i = 0; i < 8 && !adapter; i += 1) {
          adapter = await navigator.gpu?.requestAdapter({ powerPreference: 'high-performance' });
          if (!adapter) await new Promise((r) => setTimeout(r, 200));
        }
        if (!adapter) throw new Error('No WebGPU adapter');
        const device = await adapter.requestDevice();

        const readU32 = async (buf, bytes) => {
          const rb = device.createBuffer({ size: bytes, usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST });
          const enc = device.createCommandEncoder();
          enc.copyBufferToBuffer(buf, 0, rb, 0, bytes);
          device.queue.submit([enc.finish()]);
          await rb.mapAsync(GPUMapMode.READ);
          const out = new Uint32Array(rb.getMappedRange().slice(0));
          rb.unmap();
          rb.destroy();
          return out;
        };
        const readF32 = async (buf, bytes) => {
          const rb = device.createBuffer({ size: bytes, usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST });
          const enc = device.createCommandEncoder();
          enc.copyBufferToBuffer(buf, 0, rb, 0, bytes);
          device.queue.submit([enc.finish()]);
          await rb.mapAsync(GPUMapMode.READ);
          const out = new Float32Array(rb.getMappedRange().slice(0));
          rb.unmap();
          rb.destroy();
          return out;
        };

        // ---- Test 1: Point-entity mode + exact SSE1 ABI parity + +250m translation invariance ----
        const N = 256;
        const buildPointCase = async (shift) => {
          const data = new Float32Array(N * 12);
          for (let i = 0; i < N; i += 1) {
            const x = ((i * 73) % 100) * 0.03 - 1.5 + shift[0];
            const y = ((i * 41) % 100) * 0.03 + 0.1 + shift[1];
            const z = ((i * 29) % 100) * 0.03 - 1.5 + shift[2];
            data[i * 12 + 0] = x;
            data[i * 12 + 1] = y;
            data[i * 12 + 2] = z;
            data[i * 12 + 3] = 0.08;
          }
          const entBuf = device.createBuffer({
            size: data.byteLength,
            usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST
          });
          device.queue.writeBuffer(entBuf, 0, data);

          const dir = createDir(device, {
            label: 'test-pts',
            chartId: 3,
            level: -2,
            domainMinM: [-2.0 + shift[0], 0.0 + shift[1], -2.0 + shift[2]],
            domainMaxM: [2.0 + shift[0], 4.0 + shift[1], 2.0 + shift[2]],
            cellSizeM: 0.25,
            entityBuf: entBuf,
            entityCount: N,
            entityStrideFloats: 12,
            posFloatOffset: 0,
            ingestionMode: MODE.POINTS,
            activeFilter: FILTER.POS_W_GT_ZERO
          });

          const enc = device.createCommandEncoder();
          dir.encodeBuild(enc);
          device.queue.submit([enc.finish()]);

          const words = await readU32(dir.directoryBuf, dir.layout.totalDirBytes);

          // Verify exact Studio binary-search vs O(1) tile LUT parity on GPU!
          const checkOut = device.createBuffer({ size: N * 8, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC });
          const checkCode = /* wgsl */ `
            @group(0) @binding(0) var<storage, read> ents: array<vec4<f32>>;
            @group(0) @binding(1) var<storage, read> ss_dir: array<u32>;
            @group(0) @binding(2) var<storage, read_write> out_pair: array<vec2<u32>>;
            ${buildLookup({ bufferName: 'ss_dir' })}
            @compute @workgroup_size(64)
            fn check_lookup(@builtin(global_invocation_id) gid: vec3<u32>) {
              let i = gid.x;
              if (i >= ${N}u) { return; }
              let p = ents[i * 3u].xyz;
              let c = ss_dir_pos_to_cell_clamped(p);
              let lut_cell = ss_dir_lookup_cell(c);
              let aux = ss_dir_aux_offset();
              let bin_cell = ss_dir_find_cell_exact(ss_dir[aux + 8u], bitcast<i32>(ss_dir[aux + 9u]), c);
              out_pair[i] = vec2<u32>(lut_cell, bin_cell);
            }
          `;
          const mod = device.createShaderModule({ code: checkCode });
          const pipe = device.createComputePipeline({ layout: 'auto', compute: { module: mod, entryPoint: 'check_lookup' } });
          const bg = device.createBindGroup({
            layout: pipe.getBindGroupLayout(0),
            entries: [
              { binding: 0, resource: { buffer: entBuf } },
              { binding: 1, resource: { buffer: dir.directoryBuf } },
              { binding: 2, resource: { buffer: checkOut } }
            ]
          });
          const enc2 = device.createCommandEncoder();
          const pass2 = enc2.beginComputePass();
          pass2.setPipeline(pipe);
          pass2.setBindGroup(0, bg);
          pass2.dispatchWorkgroups(Math.ceil(N / 64));
          pass2.end();
          device.queue.submit([enc2.finish()]);
          const pairs = await readU32(checkOut, N * 8);

          let mismatches = 0;
          for (let i = 0; i < N; i += 1) {
            if (pairs[i * 2] !== pairs[i * 2 + 1] || pairs[i * 2] === 0xffffffff) mismatches += 1;
          }

          // Check strictly ascending lexicographic u32x5 keys
          const cellCount = words[18];
          const keysOff = words[29];
          const offsOff = words[30];
          const memsOff = words[31];
          let sortedOk = true;
          for (let c = 1; c < cellCount; c += 1) {
            let cmp = 0;
            for (let w = 0; w < 5; w += 1) {
              const a = words[keysOff + (c - 1) * 5 + w];
              const b = words[keysOff + c * 5 + w];
              if (a < b) { cmp = -1; break; }
              if (a > b) { cmp = 1; break; }
            }
            if (cmp >= 0) { sortedOk = false; break; }
          }
          const totalMembers = words[offsOff + cellCount];
          const seen = new Set();
          for (let m = 0; m < totalMembers; m += 1) seen.add(words[memsOff + m]);

          const auxOff = words[32] + words[17];
          const summary = {
            magic: words[0],
            version: words[1],
            status: words[2],
            headerWords: words[28],
            cellCount,
            totalMembers,
            uniqueMembersSeen: seen.size,
            sortedOk,
            mismatches,
            auxMagic: words[auxOff]
          };
          checkOut.destroy();
          dir.dispose();
          entBuf.destroy();
          return summary;
        };

        const ptsOrigin = await buildPointCase([0, 0, 0]);
        const ptsShifted = await buildPointCase([250.0, -137.0, 419.0]);

        // ---- Test 2: AABB multi-cell body mode (overlapping pair MUST share at least one SSE1 cell!) ----
        const B = 2;
        const bodies = new Float32Array(B * 32);
        // Body 0 at (0.95, 1.0, 1.0) radius 0.30, Body 1 at (1.05, 1.0, 1.0) radius 0.30 (straddles cell boundary x = 1.0!)
        bodies[0] = 0.95; bodies[1] = 1.0; bodies[2] = 1.0; bodies[3] = 10.0;
        bodies[19] = 0.30; bodies[21] = 2.0; bodies[25] = 1.0; bodies[26] = 0.30;
        bodies[32 + 0] = 1.05; bodies[32 + 1] = 1.0; bodies[32 + 2] = 1.0; bodies[32 + 3] = 10.0;
        bodies[32 + 19] = 0.30; bodies[32 + 21] = 2.0; bodies[32 + 25] = 1.0; bodies[32 + 26] = 0.30;

        const bodyBuf = device.createBuffer({
          size: bodies.byteLength,
          usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST
        });
        device.queue.writeBuffer(bodyBuf, 0, bodies);
        const bodyDir = createDir(device, {
          label: 'test-aabb',
          chartId: 0,
          level: 0,
          domainMinM: [0, 0, 0],
          domainMaxM: [4, 4, 4],
          cellSizeM: 1.0,
          entityBuf: bodyBuf,
          entityCount: B,
          entityStrideFloats: 32,
          ingestionMode: MODE.AABB_BODIES,
          activeFilter: FILTER.HYBRID_BODY_INTACT,
          aabbPadM: 0.04
        });
        const encB = device.createCommandEncoder();
        bodyDir.encodeBuild(encB);
        device.queue.submit([encB.finish()]);
        const bWords = await readU32(bodyDir.directoryBuf, bodyDir.layout.totalDirBytes);
        const bCells = bWords[18];
        const bOffs = bWords[30];
        const bMems = bWords[31];
        let sharedCellFound = false;
        for (let c = 0; c < bCells; c += 1) {
          const s0 = bWords[bOffs + c];
          const s1 = bWords[bOffs + c + 1];
          let has0 = false; let has1 = false;
          for (let k = s0; k < s1; k += 1) {
            if (bWords[bMems + k] === 0) has0 = true;
            if (bWords[bMems + k] === 1) has1 = true;
          }
          if (has0 && has1) sharedCellFound = true;
        }
        const aabbResult = {
          magic: bWords[0],
          cellCount: bCells,
          totalMembers: bWords[bOffs + bCells],
          sharedCellFound
        };
        bodyDir.dispose();
        bodyBuf.destroy();

        // ---- Test 3: Shared PPF SO(3)-invariant 3x3 symmetric Contact Gram Jacobi core on GPU ----
        const ppfOut = device.createBuffer({ size: 48, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC });
        const ppfCode = /* wgsl */ `
          ${PPF_WGSL}
          @group(0) @binding(0) var<storage, read_write> out_v: array<vec4<f32>>;
          fn rot_q(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {
            let t = 2.0 * cross(q.xyz, v);
            return v + q.w * t + cross(q.xyz, t);
          }
          @compute @workgroup_size(64)
          fn test_ppf_core(@builtin(global_invocation_id) gid: vec3<u32>) {
            if (gid.x > 0u) { return; }
            // Construct SPD matrix M = I + 3*n1*n1^T + 5*n2*n2^T and rotate by arbitrary unit quaternion q!
            let n1 = normalize(vec3<f32>(0.6, 0.8, 0.0));
            let n2 = normalize(vec3<f32>(-0.2, 0.4, 0.8944272));
            let rhs = vec3<f32>(2.5, -1.3, 0.9);
            let m00 = 1.0 + 3.0 * n1.x * n1.x + 5.0 * n2.x * n2.x;
            let m11 = 1.0 + 3.0 * n1.y * n1.y + 5.0 * n2.y * n2.y;
            let m22 = 1.0 + 3.0 * n1.z * n1.z + 5.0 * n2.z * n2.z;
            let m01 = 3.0 * n1.x * n1.y + 5.0 * n2.x * n2.y;
            let m02 = 3.0 * n1.x * n1.z + 5.0 * n2.x * n2.z;
            let m12 = 3.0 * n1.y * n1.z + 5.0 * n2.y * n2.z;
            let x0 = ppf_solve_sym3_gram_jacobi(rhs, m00, m11, m22, m01, m02, m12, 1.0);

            // Rotate by q = normalize(0.3, -0.5, 0.2, 0.78)
            let q = normalize(vec4<f32>(0.3, -0.5, 0.2, 0.78));
            let rn1 = rot_q(q, n1);
            let rn2 = rot_q(q, n2);
            let rrhs = rot_q(q, rhs);
            let r00 = 1.0 + 3.0 * rn1.x * rn1.x + 5.0 * rn2.x * rn2.x;
            let r11 = 1.0 + 3.0 * rn1.y * rn1.y + 5.0 * rn2.y * rn2.y;
            let r22 = 1.0 + 3.0 * rn1.z * rn1.z + 5.0 * rn2.z * rn2.z;
            let r01 = 3.0 * rn1.x * rn1.y + 5.0 * rn2.x * rn2.y;
            let r02 = 3.0 * rn1.x * rn1.z + 5.0 * rn2.x * rn2.z;
            let r12 = 3.0 * rn1.y * rn1.z + 5.0 * rn2.y * rn2.z;
            let x1 = ppf_solve_sym3_gram_jacobi(rrhs, r00, r11, r22, r01, r02, r12, 1.0);
            let rx0 = rot_q(q, x0);

            // Check M * x0 == rhs and SO(3) equivariance |x1 - R*x0| == 0
            let mx0 = vec3<f32>(
              m00 * x0.x + m01 * x0.y + m02 * x0.z,
              m01 * x0.x + m11 * x0.y + m12 * x0.z,
              m02 * x0.x + m12 * x0.y + m22 * x0.z
            );
            out_v[0] = vec4<f32>(length(mx0 - rhs), length(x1 - rx0), ppf_cubic_barrier_weight(0.005, 0.01), ppf_cubic_barrier_weight(0.02, 0.01));
            out_v[1] = vec4<f32>(ppf_coulomb_slip_fraction(0.2, 0.1, 1e-4), ppf_coulomb_slip_fraction(0.05, 0.1, 1e-4), 0.0, 0.0);
          }
        `;
        const pMod = device.createShaderModule({ code: ppfCode });
        const pPipe = device.createComputePipeline({ layout: 'auto', compute: { module: pMod, entryPoint: 'test_ppf_core' } });
        const pBg = device.createBindGroup({ layout: pPipe.getBindGroupLayout(0), entries: [{ binding: 0, resource: { buffer: ppfOut } }] });
        const encP = device.createCommandEncoder();
        const passP = encP.beginComputePass();
        passP.setPipeline(pPipe);
        passP.setBindGroup(0, pBg);
        passP.dispatchWorkgroups(1);
        passP.end();
        device.queue.submit([encP.finish()]);
        const ppfRes = Array.from(await readF32(ppfOut, 48));
        ppfOut.destroy();

        return { MAGIC, HDR_WORDS, AUX_MAGIC, ptsOrigin, ptsShifted, aabbResult, ppfRes };
      }));

      assert.equal(result.ptsOrigin.magic, SCHROEDER_SPATIAL_EPOCH_MAGIC);
      assert.equal(result.ptsOrigin.version, 1);
      assert.equal(result.ptsOrigin.status, 3);
      assert.equal(result.ptsOrigin.headerWords, SCHROEDER_SPATIAL_EPOCH_HEADER_WORDS);
      assert.equal(result.ptsOrigin.totalMembers, 256);
      assert.equal(result.ptsOrigin.uniqueMembersSeen, 256);
      assert.equal(result.ptsOrigin.sortedOk, true);
      assert.equal(result.ptsOrigin.mismatches, 0);
      assert.equal(result.ptsOrigin.auxMagic, SCHROEDER_TILE_AUX_MAGIC);

      // Exact +250m translation invariance!
      assert.equal(result.ptsShifted.cellCount, result.ptsOrigin.cellCount);
      assert.equal(result.ptsShifted.totalMembers, result.ptsOrigin.totalMembers);
      assert.equal(result.ptsShifted.sortedOk, true);
      assert.equal(result.ptsShifted.mismatches, 0);

      // Exact AABB multi-cell overlap discovery across cell boundary!
      assert.equal(result.aabbResult.magic, SCHROEDER_SPATIAL_EPOCH_MAGIC);
      assert.equal(result.aabbResult.sharedCellFound, true);
      assert.ok(result.aabbResult.totalMembers >= 2);

      // Shared PPF SO(3)-invariant 3x3 Jacobi eigensolve & cubic barrier!
      assert.ok(result.ppfRes[0] < 1e-4, `M*x0 residual too high: ${result.ppfRes[0]}`);
      assert.ok(result.ppfRes[1] < 1e-4, `SO(3) equivariance error too high: ${result.ppfRes[1]}`);
      assert.ok(Math.abs(result.ppfRes[2] - 0.25) < 1e-5, `cubic barrier at g=ghat/2 must be 0.25, got ${result.ppfRes[2]}`);
      assert.equal(result.ppfRes[3], 0.0, 'cubic barrier outside ghat must be 0');
      assert.ok(Math.abs(result.ppfRes[4] - 0.5) < 1e-4, `Coulomb slip fraction expected 0.5, got ${result.ppfRes[4]}`);
      assert.equal(result.ppfRes[5], 1.0, 'Coulomb sticking regime expected 1.0');
  }
);

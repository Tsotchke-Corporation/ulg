import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { test } from 'node:test';
import { createRequire } from 'node:module';
import {
  encodeSphLiquidIsosurfaceSmoothWebGpu,
  sphLiquidSurfaceGaussian1dWgsl,
  sphLiquidSurfaceMorphWgsl,
  sphLiquidSurfaceSdfRemapWgsl,
  sphLiquidSurfaceWritebackWgsl
} from '../src/runtime/sph/sphLiquidSurfaceSmoothGpu.js';

const require = createRequire(import.meta.url);
const RUN_NATIVE = process.env.ULG_RUN_NATIVE_WEBGPU === '1';
const BASE_URL =
  process.env.ULG_STUDIO_BASE_URL
  || 'https://fastbox.tail5c077c.ts.net:5173/';
const CHROME = process.env.ULG_THERMAL_CHROME || '/usr/bin/google-chrome';

function createFakeComputeDevice() {
  const createdBuffers = [];
  const dispatches = [];
  const writes = [];
  const device = {
    limits: {
      maxStorageBufferBindingSize: 128 * 1024 * 1024
    },
    createBuffer(desc) {
      const buf = {
        label: desc.label || '',
        size: desc.size,
        usage: desc.usage,
        destroyed: false,
        destroy() { this.destroyed = true; }
      };
      createdBuffers.push(buf);
      return buf;
    },
    createShaderModule(desc) {
      return { label: desc.label || '', code: desc.code };
    },
    createBindGroupLayout(desc) {
      return { label: desc.label || '', entries: desc.entries };
    },
    createPipelineLayout(desc) {
      return { label: desc.label || '', bindGroupLayouts: desc.bindGroupLayouts };
    },
    createComputePipeline(desc) {
      return {
        label: desc.label || '',
        getBindGroupLayout() { return { label: 'auto' }; }
      };
    },
    createBindGroup(desc) {
      return { label: desc.label || '', entries: desc.entries };
    },
    queue: {
      writeBuffer(buffer, offset, data) {
        writes.push({ label: buffer.label, offset, byteLength: data.byteLength });
      },
      onSubmittedWorkDone() {
        return Promise.resolve();
      }
    }
  };
  const encoder = {
    beginComputePass(desc) {
      return {
        setPipeline() {},
        setBindGroup() {},
        dispatchWorkgroups(x, y = 1, z = 1) {
          dispatches.push({ label: desc?.label || '', x, y, z });
        },
        end() {}
      };
    }
  };
  return { device, encoder, createdBuffers, dispatches, writes };
}

test('liquid surface smooth WGSL stays generic, parallel (@workgroup_size(64)), and <=3 bindings/stage', () => {
  const source = readFileSync(
    resolve('src/runtime/sph/sphLiquidSurfaceSmoothGpu.js'),
    'utf8'
  );
  assert.doesNotMatch(
    source,
    /\b(?:h2o|water|steam|naoh|sodium|iron|mercury|preset|scenario)\b/i,
    'liquid surface smooth GPU pass must remain 100% material- and preset-agnostic'
  );
  for (const [label, wgsl] of [
    ['remap', sphLiquidSurfaceSdfRemapWgsl],
    ['morph', sphLiquidSurfaceMorphWgsl],
    ['gauss1d', sphLiquidSurfaceGaussian1dWgsl],
    ['writeback', sphLiquidSurfaceWritebackWgsl]
  ]) {
    assert.match(wgsl, /@workgroup_size\(64\)/, `${label} must use @workgroup_size(64)`);
    assert.doesNotMatch(wgsl, /@workgroup_size\(1\b/, `${label} must not use serial workgroups`);
    const bindings = [...wgsl.matchAll(/@binding\((\d+)\)/g)].map((m) => Number(m[1]));
    assert.ok(bindings.length <= 3, `${label} must stay within <= 3 bindings`);
  }
});

test('encodeSphLiquidIsosurfaceSmoothWebGpu skips incomplete mock devices, non-liquids, and collective routes, and caches buffers', () => {
  assert.equal(
    encodeSphLiquidIsosurfaceSmoothWebGpu({
      device: { createBuffer() { return {}; } },
      encoder: {},
      renderField: {
        fieldRowsBuffer: { size: 4096 },
        surfaceTable: {
          metadata: [{ phaseId: 2, opticalStateId: 0, resolution: 8, fieldOffset: 0, isolation: 80, subtract: 24 }]
        }
      }
    }),
    null
  );

  const { device, encoder, createdBuffers, dispatches } = createFakeComputeDevice();
  const fieldRowsBuffer = device.createBuffer({ label: 'field', size: 65536, usage: 0x80 });
  const renderField = {
    fieldRowsBuffer,
    surfaceTable: {
      metadata: [
        { phaseId: 1, opticalStateId: 0, resolution: 8, fieldOffset: 0, isolation: 80, subtract: 24 },
        { phaseId: 2, opticalStateId: 0, resolution: 8, fieldOffset: 512, isolation: 80, subtract: 24 },
        { phaseId: 2, opticalStateId: 7, resolution: 8, fieldOffset: 1024, isolation: 1, subtract: 1 },
        { phaseId: 3, opticalStateId: 0, resolution: 8, fieldOffset: 1536, isolation: 80, subtract: 24 }
      ]
    }
  };

  const first = encodeSphLiquidIsosurfaceSmoothWebGpu({ device, encoder, renderField });
  assert.equal(first?.surfaceCount, 1);
  assert.equal(dispatches.length, 9);
  const buffersAfterFirst = createdBuffers.length;

  const second = encodeSphLiquidIsosurfaceSmoothWebGpu({ device, encoder, renderField });
  assert.equal(second?.surfaceCount, 1);
  assert.equal(dispatches.length, 18);
  assert.equal(createdBuffers.length, buffersAfterFirst);
});

test(
  'Native Vulkan: liquid SDF closing eliminates 1/r^2 spikes, bridges gnocchi saddles, preserves flat height & temp, and is translation/SO(3) invariant',
  { skip: !RUN_NATIVE, timeout: 120_000 },
  async () => {
    const { chromium } = require('@playwright/test');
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
      const ctx = await browser.newContext({ ignoreHTTPSErrors: true });
      const page = await ctx.newPage();
      await page.goto(BASE_URL, { waitUntil: 'domcontentloaded', timeout: 60_000 });
      await page.waitForFunction(
        async () => Boolean(await navigator.gpu?.requestAdapter()),
        null,
        { timeout: 10_000, polling: 250 }
      );
      const report = await page.evaluate(async () => {
        const adapter = await navigator.gpu?.requestAdapter();
        if (!adapter) return { ok: false, reason: 'no-adapter' };
        const device = await adapter.requestDevice();
        const mod = await import('/src/runtime/sph/sphLiquidSurfaceSmoothGpu.js');

        const compileErrors = [];
        for (const [name, code] of [
          ['remap', mod.sphLiquidSurfaceSdfRemapWgsl],
          ['morph', mod.sphLiquidSurfaceMorphWgsl],
          ['gauss1d', mod.sphLiquidSurfaceGaussian1dWgsl],
          ['writeback', mod.sphLiquidSurfaceWritebackWgsl]
        ]) {
          const sm = device.createShaderModule({ label: name, code });
          const info = await sm.getCompilationInfo();
          for (const m of info.messages) {
            if (m.type === 'error') compileErrors.push(`${name}:${m.lineNum}:${m.message}`);
          }
        }
        if (compileErrors.length > 0) return { ok: false, compileErrors };

        const runSmooth = async (res, fieldData, iso = 80, sub = 24) => {
          const byteLength = fieldData.byteLength;
          const fieldBuf = device.createBuffer({
            size: byteLength,
            usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC | GPUBufferUsage.COPY_DST
          });
          const rb = device.createBuffer({
            size: byteLength,
            usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ
          });
          device.queue.writeBuffer(fieldBuf, 0, fieldData);
          const enc = device.createCommandEncoder();
          const handle = mod.encodeSphLiquidIsosurfaceSmoothWebGpu({
            device,
            encoder: enc,
            renderField: {
              fieldRowsBuffer: fieldBuf,
              surfaceTable: {
                metadata: [{ phaseId: 2, opticalStateId: 0, resolution: res, fieldOffset: 0, isolation: iso, subtract: sub }]
              }
            }
          });
          enc.copyBufferToBuffer(fieldBuf, 0, rb, 0, byteLength);
          device.queue.submit([enc.finish()]);
          await rb.mapAsync(GPUMapMode.READ);
          const out = new Float32Array(rb.getMappedRange().slice(0));
          rb.unmap();
          rb.destroy();
          fieldBuf.destroy();
          return { handleCount: handle?.surfaceCount ?? 0, out };
        };

        const res = 24;
        const iso = 80;
        const sub = 24;
        const idxOf = (x, y, z) => (z * res * res + y * res + x) * 8;
        const splatParticles = (particles, radiusVox = 1.6, tempK = 1850) => {
          const data = new Float32Array(res * res * res * 8);
          const strength = (iso + sub) * radiusVox * radiusVox;
          for (let z = 0; z < res; z += 1) {
            for (let y = 0; y < res; y += 1) {
              for (let x = 0; x < res; x += 1) {
                let d = 0;
                for (const [px, py, pz] of particles) {
                  const dx = x - px;
                  const dy = y - py;
                  const dz = z - pz;
                  const v = strength / (1e-6 + dx * dx + dy * dy + dz * dz) - sub;
                  if (v > 0) d += v;
                }
                const base = idxOf(x, y, z);
                data[base] = d;
                if (d > 0) data[base + 4] = tempK;
              }
            }
          }
          return data;
        };

        const pairGap = [[8, 10, 10], [12.3, 10, 10]];
        const rawGap = splatParticles(pairGap, 1.6, 1850);
        const rawMidBefore = rawGap[idxOf(10, 10, 10)];
        const rawPeakBefore = rawGap[idxOf(8, 10, 10)];
        const resGap = await runSmooth(res, rawGap, iso, sub);
        const smoothMidAfter = resGap.out[idxOf(10, 10, 10)];
        const smoothPeakAfter = resGap.out[idxOf(8, 10, 10)];
        const smoothMidTemp = resGap.out[idxOf(10, 10, 10) + 4];
        const farEmptyTemp = resGap.out[idxOf(2, 2, 2) + 4];
        let maxOut = 0;
        for (let i = 0; i < resGap.out.length; i += 8) {
          if (resGap.out[i] > maxOut) maxOut = resGap.out[i];
        }

        const slabData = new Float32Array(res * res * res * 8);
        const surfaceY = 12;
        for (let z = 0; z < res; z += 1) {
          for (let y = 0; y < res; y += 1) {
            const distVox = y - surfaceY;
            let d = 0;
            if (distVox <= 0) {
              d = (iso + sub) / Math.max(0.01, (1 + distVox * 0.5) ** 2) - sub;
              if (distVox < -2) d = 200000;
            } else if (distVox < 2) {
              d = Math.max(0, (iso + sub) / ((1 + distVox * 0.5) ** 2) - sub);
            }
            for (let x = 0; x < res; x += 1) {
              slabData[idxOf(x, y, z)] = Math.max(0, d);
            }
          }
        }
        const resSlab = await runSmooth(res, slabData, iso, sub);
        const slabAtSurface = resSlab.out[idxOf(12, surfaceY, 12)];
        const slabBelow = resSlab.out[idxOf(12, surfaceY - 1, 12)];
        const slabAbove = resSlab.out[idxOf(12, surfaceY + 1, 12)];

        const pOrig = [[8, 9, 10], [11, 9, 10]];
        const pShift = [[11, 11, 13], [14, 11, 13]];
        const pPerm = [[10, 8, 9], [10, 11, 9]];
        const outOrig = (await runSmooth(res, splatParticles(pOrig, 1.6, 300), iso, sub)).out;
        const outShift = (await runSmooth(res, splatParticles(pShift, 1.6, 300), iso, sub)).out;
        const outPerm = (await runSmooth(res, splatParticles(pPerm, 1.6, 300), iso, sub)).out;
        let maxShiftDiff = 0;
        let maxPermDiff = 0;
        for (let z = 4; z < 16; z += 1) {
          for (let y = 4; y < 16; y += 1) {
            for (let x = 4; x < 16; x += 1) {
              const v0 = outOrig[idxOf(x, y, z)];
              const vs = outShift[idxOf(x + 3, y + 2, z + 3)];
              const vp = outPerm[idxOf(z, x, y)];
              maxShiftDiff = Math.max(maxShiftDiff, Math.abs(v0 - vs));
              maxPermDiff = Math.max(maxPermDiff, Math.abs(v0 - vp));
            }
          }
        }

        return {
          ok: true,
          rawPeakBefore,
          rawMidBefore,
          smoothPeakAfter,
          smoothMidAfter,
          smoothMidTemp,
          farEmptyTemp,
          maxOut,
          slabAtSurface,
          slabBelow,
          slabAbove,
          maxShiftDiff,
          maxPermDiff
        };
      });

      assert.equal(report.ok, true, JSON.stringify(report));
      assert.ok(report.rawPeakBefore > 1e5, `expected raw 1/r^2 singularity > 1e5, got ${report.rawPeakBefore}`);
      assert.ok(report.maxOut <= 160.01, `expected smoothed SDF strictly bounded <= 2*iso (160), got ${report.maxOut}`);
      assert.ok(report.rawMidBefore < 80, `expected raw midpoint below iso (80), got ${report.rawMidBefore}`);
      assert.ok(report.smoothMidAfter > 80, `expected closing to bridge gnocchi saddle above iso (80), got ${report.smoothMidAfter}`);
      assert.ok(report.smoothMidTemp > 1800, `expected bridged cell to retain ~1850 K temperature, got ${report.smoothMidTemp}`);
      assert.equal(report.farEmptyTemp, 0, `expected empty air to remain 0 K, got ${report.farEmptyTemp}`);
      assert.ok(
        Math.abs(report.slabAtSurface - 80) < 6 && report.slabBelow > 80 && report.slabAbove < 80,
        `expected flat pool surface height preserved at iso=80, got below=${report.slabBelow}, surf=${report.slabAtSurface}, above=${report.slabAbove}`
      );
      assert.ok(report.maxShiftDiff < 1e-4, `expected translation invariance < 1e-4, got ${report.maxShiftDiff}`);
      assert.ok(report.maxPermDiff < 1e-4, `expected SO(3) axis permutation invariance < 1e-4, got ${report.maxPermDiff}`);
    } finally {
      await browser.close();
    }
  }
);

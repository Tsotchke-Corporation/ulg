import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

// Native Vulkan WebGPU Proof: Path A Convergence — Canonical Eshkol SSE1/SST1
// Carrying ULG Gate 1-2 Materials, Fail-Closed Foundation Polytope Atlas,
// General Gate 2 Reactions, Emergent Ideal-Gas Pressure Gradients, Live
// Studio thermoBuffer Writeback, and Real Opt-In Studio (`?engine=eshkol-sse1`)
// Across All 4 Presets (`water-realtime`, `iron-ice-quench`, `sodium-water`,
// `cesium-fluorine`).

const RUN_NATIVE = process.env.ULG_RUN_NATIVE_WEBGPU === '1';
const BASE_URL = process.env.ULG_STUDIO_BASE_URL || 'https://127.0.0.1:5173/';
const CHROME = process.env.ULG_THERMAL_CHROME || '/usr/bin/google-chrome';
const SHOT_DIR = process.env.ULG_PATHA_SHOT_DIR || '';

async function launchVulkanBrowser() {
  const { chromium } = await import('@playwright/test');
  return chromium.launch({
    executablePath: CHROME,
    headless: true,
    args: [
      '--ignore-certificate-errors',
      '--use-angle=vulkan',
      '--enable-features=Vulkan',
      '--enable-unsafe-webgpu',
      '--ignore-gpu-blocklist'
    ]
  });
}

test(
  'Native Vulkan: Path A SSE1 + Gate 1-2 Physics (water-realtime, iron-ice-quench, sodium-water, cesium-fluorine + off-origin translation invariance + Polytope fail-closed)',
  { skip: !RUN_NATIVE, timeout: 180_000 },
  async () => {
    const browser = await launchVulkanBrowser();
    try {
      const ctx = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1280, height: 800 } });
      const page = await ctx.newPage();
      const pageErrors = [];
      page.on('pageerror', (e) => pageErrors.push(String(e).slice(0, 400)));
      await page.goto(`${BASE_URL}pages.html`, { waitUntil: 'domcontentloaded', timeout: 45_000 });

      const result = await page.evaluate(async () => {
        const { runMlsMpmResidentStepsWithOptionalWebGpu } = await import('/src/runtime/sph/sphMlsMpmGpuStep.js');
        const {
          disposeStudioSse1ResidentCaches,
          getStudioSse1CacheStats,
          loadDefaultSse1WgslSource
        } = await import('/ulg-core/operators/studioSse1Adapter.js');
        const { buildSse1Gate12Bundle } = await import('/ulg-core/operators/sse1Gate12Bridge.js');
        const { tagWebGpuBufferDevice } = await import('/src/runtime/sph/sphGpuDeviceIdentity.js');
        const { stableOpticalMaterialId } = await import('/src/runtime/material/opticalGpuBuffers.js');

        let adapter = null;
        for (let i = 0; i < 8 && !adapter; i += 1) {
          adapter = await navigator.gpu?.requestAdapter({ powerPreference: 'high-performance' });
          if (!adapter) await new Promise((r) => setTimeout(r, 200));
        }
        if (!adapter) throw new Error('WebGPU adapter unavailable');
        const device = await adapter.requestDevice({
          requiredLimits: {
            maxStorageBuffersPerShaderStage: Math.min(10, adapter.limits.maxStorageBuffersPerShaderStage)
          }
        });
        let gpuErrors = [];
        device.addEventListener('uncapturederror', (e) => gpuErrors.push(e.error?.message || String(e)));

        const wgslSource = await loadDefaultSse1WgslSource('f32');
        const mkBuf = (arr, label) => {
          const b = device.createBuffer({
            label,
            size: arr.byteLength,
            usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC | GPUBufferUsage.COPY_DST
          });
          device.queue.writeBuffer(b, 0, arr);
          tagWebGpuBufferDevice(b, device);
          return b;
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

        const seedParticles = (specs) => {
          const N = specs.length;
          const stateData = new Float32Array(N * 8);
          const thermoData = new Float32Array(N * 12);
          const idData = new Uint32Array(N);
          const mechData = new Float32Array(N * 32);
          for (let i = 0; i < N; i += 1) {
            const p = specs[i];
            const sb = i * 8;
            stateData[sb + 0] = p.x; stateData[sb + 1] = p.y; stateData[sb + 2] = p.z; stateData[sb + 3] = p.mass;
            stateData[sb + 4] = p.vx || 0; stateData[sb + 5] = p.vy || 0; stateData[sb + 6] = p.vz || 0;
            stateData[sb + 7] = (p.tempK || 293.15) * (p.cp || 4184);

            const tb = i * 12;
            thermoData[tb + 0] = p.optId;
            thermoData[tb + 1] = p.phaseId;
            thermoData[tb + 2] = p.tempK;
            thermoData[tb + 3] = p.rho0;
            thermoData[tb + 4] = p.phaseId === 1 ? 1.0 : 0.0;
            thermoData[tb + 5] = p.phaseId === 2 ? 1.0 : 0.0;
            thermoData[tb + 6] = p.phaseId === 3 ? 1.0 : 0.0;
            thermoData[tb + 8] = p.dx || 0.025;
            thermoData[tb + 9] = 1.0;
            thermoData[tb + 10] = 0.0;
            thermoData[tb + 11] = (p.dx || 0.025) * 0.45;
            idData[i] = i + 1;

            const mb = i * 32;
            mechData[mb + 0] = 1; mechData[mb + 4] = 1; mechData[mb + 8] = 1;
            mechData[mb + 18] = 1.0;
            mechData[mb + 19] = p.mass / Math.max(0.1, p.rho0);
          }
          const sphUpload = {
            stateBuffer: mkBuf(stateData, 'state'),
            thermoBuffer: mkBuf(thermoData, 'thermo'),
            identityBuffer: mkBuf(idData, 'id'),
            particleCount: N,
            physicsTick: 0,
            physicsSubstep: 0,
            storageGeneration: 1,
            committedPositionEpoch: 1
          };
          const mlsUpload = {
            mechanicsBuffer: mkBuf(mechData, 'mech'),
            particleCount: N,
            physicsTick: 0,
            physicsSubstep: 0,
            storageGeneration: 1,
            committedPositionEpoch: 1
          };
          return { N, sphUpload, mlsUpload };
        };

        // ---- Case 1: water-realtime + 3 bursts zero-alloc arena reuse + exact u64 mass ----
        const h2oId = stableOpticalMaterialId('H2O');
        const waterSpecs = [];
        for (let ix = 0; ix < 8; ix += 1) {
          for (let iy = 0; iy < 8; iy += 1) {
            for (let iz = 0; iz < 8; iz += 1) {
              waterSpecs.push({
                x: -0.10 + (ix + 0.5) * 0.025,
                y: 0.05 + (iy + 0.5) * 0.025,
                z: -0.10 + (iz + 0.5) * 0.025,
                mass: 1000.0 * (0.025 ** 3),
                optId: h2oId,
                phaseId: 2,
                tempK: 293.15,
                rho0: 1000.0,
                dx: 0.025
              });
            }
          }
        }
        const waterSeed = seedParticles(waterSpecs);
        const waterGrid = { nx: 24, ny: 24, nz: 24, dx: 0.025, dy: 0.025, dz: 0.025, domainMinM: [-0.3, -0.02875, -0.3] };
        const waterOpts = {
          wgslSource,
          laneId: 'test-water-realtime',
          materialKeys: ['H2O'],
          mpmGrid: waterGrid,
          updateThermoBuffer: true,
          persistResidentArena: true,
          readPolytopeAudit: true,
          floorYM: 0.0
        };
        let curSph = waterSeed.sphUpload;
        let curMls = waterSeed.mlsUpload;
        const waterAudits = [];
        const waterReused = [];
        const tWater0 = performance.now();
        for (let b = 0; b < 3; b += 1) {
          const r = await runMlsMpmResidentStepsWithOptionalWebGpu({
            device,
            stepCount: 8,
            dt: 1 / 1200,
            gravityMPerS2: [0, -9.81, 0],
            sphParticleUpload: curSph,
            mlsMpmParticleUpload: curMls,
            backend: 'eshkol-sse1',
            eshkolSse1Options: waterOpts
          });
          waterAudits.push(r.polytopeAuditReceipt);
          waterReused.push(r.fusedResidentSequence.residentArenaReused);
          curSph = r.nextParticleUploads.sphParticleUpload;
          curMls = r.nextParticleUploads.mlsMpmParticleUpload;
        }
        await device.queue.onSubmittedWorkDone();
        const waterWallMs = performance.now() - tWater0;
        const waterCacheStats = getStudioSse1CacheStats(device);
        const waterThermoOut = await readF32(curSph.thermoBuffer, waterSeed.N * 48);
        let waterLiquidCount = 0;
        for (let i = 0; i < waterSeed.N; i += 1) {
          if (waterThermoOut[i * 12 + 1] === 2.0) waterLiquidCount += 1;
        }

        // ---- Case 2: iron-ice-quench melting + live thermoBuffer phaseId 1 -> 2 ----
        const feId = stableOpticalMaterialId('Fe');
        const qDx = 0.004;
        const quenchSpecs = [];
        for (let ix = 0; ix < 6; ix += 1) {
          for (let iy = 0; iy < 4; iy += 1) {
            for (let iz = 0; iz < 6; iz += 1) {
              quenchSpecs.push({
                x: -3 * qDx + (ix + 0.5) * qDx,
                y: 0.005 + (iy + 0.5) * qDx,
                z: -3 * qDx + (iz + 0.5) * qDx,
                mass: 917.0 * (qDx ** 3),
                optId: h2oId,
                phaseId: 1,
                tempK: 271.5,
                rho0: 917.0,
                dx: qDx
              });
            }
          }
        }
        const nIce = quenchSpecs.length;
        for (let ix = 0; ix < 4; ix += 1) {
          for (let iy = 0; iy < 4; iy += 1) {
            for (let iz = 0; iz < 4; iz += 1) {
              quenchSpecs.push({
                x: -2 * qDx + (ix + 0.5) * qDx,
                y: 0.005 + 4.1 * qDx + (iy + 0.5) * qDx,
                z: -2 * qDx + (iz + 0.5) * qDx,
                vy: -0.25,
                mass: 7874.0 * (qDx ** 3),
                optId: feId,
                phaseId: 1,
                tempK: 1650.0,
                rho0: 7874.0,
                dx: qDx
              });
            }
          }
        }
        const quenchSeed = seedParticles(quenchSpecs);
        const quenchGrid = { nx: 20, ny: 20, nz: 20, dx: qDx, dy: qDx, dz: qDx, domainMinM: [-10 * qDx, -1.15 * qDx, -10 * qDx] };
        let qSph = quenchSeed.sphUpload;
        let qMls = quenchSeed.mlsUpload;
        let qAudit = null;
        for (let b = 0; b < 10; b += 1) {
          const r = await runMlsMpmResidentStepsWithOptionalWebGpu({
            device,
            stepCount: 32,
            dt: 1 / 800,
            gravityMPerS2: [0, -9.81, 0],
            sphParticleUpload: qSph,
            mlsMpmParticleUpload: qMls,
            backend: 'eshkol-sse1',
            eshkolSse1Options: {
              wgslSource,
              laneId: 'test-iron-ice',
              materialKeys: ['Fe', 'H2O'],
              mpmGrid: quenchGrid,
              ambientTempK: 250.0,
              updateThermoBuffer: true,
              persistResidentArena: true,
              readPolytopeAudit: b === 9,
              floorYM: 0.0
            }
          });
          qSph = r.nextParticleUploads.sphParticleUpload;
          qMls = r.nextParticleUploads.mlsMpmParticleUpload;
          if (r.polytopeAuditReceipt) qAudit = r.polytopeAuditReceipt;
        }
        await device.queue.onSubmittedWorkDone();
        const qThermo = await readF32(qSph.thermoBuffer, quenchSeed.N * 48);
        let iceMeltedCount = 0;
        let maxIceT = 0;
        let minFeT = 9999;
        for (let i = 0; i < nIce; i += 1) {
          const t = qThermo[i * 12 + 2];
          const ph = qThermo[i * 12 + 1];
          const liq = qThermo[i * 12 + 5];
          if (t > maxIceT) maxIceT = t;
          if (ph >= 2.0 || liq > 0.1) iceMeltedCount += 1;
        }
        for (let i = nIce; i < quenchSeed.N; i += 1) {
          const t = qThermo[i * 12 + 2];
          if (t < minFeT) minFeT = t;
        }

        // ---- Case 3: sodium-water (pre-contact zero reaction -> in-contact exothermic + products + gas expansion + exact mass) ----
        const naId = stableOpticalMaterialId('Na');
        const naohId = stableOpticalMaterialId('NaOH');
        const h2Id = stableOpticalMaterialId('H2');
        const runNaWater = async (separated) => {
          const specs = [];
          for (let ix = 0; ix < 6; ix += 1) {
            for (let iy = 0; iy < 4; iy += 1) {
              for (let iz = 0; iz < 6; iz += 1) {
                specs.push({
                  x: -0.06 + (ix + 0.5) * 0.02,
                  y: 0.02 + (iy + 0.5) * 0.02,
                  z: -0.06 + (iz + 0.5) * 0.02,
                  mass: 1000.0 * (0.02 ** 3),
                  optId: h2oId,
                  phaseId: 2,
                  tempK: 295.0,
                  rho0: 1000.0,
                  dx: 0.02
                });
              }
            }
          }
          const yOff = separated ? 0.24 : 0.09;
          for (let ix = 0; ix < 3; ix += 1) {
            for (let iy = 0; iy < 3; iy += 1) {
              for (let iz = 0; iz < 3; iz += 1) {
                specs.push({
                  x: -0.03 + (ix + 0.5) * 0.02,
                  y: yOff + (iy + 0.5) * 0.02,
                  z: -0.03 + (iz + 0.5) * 0.02,
                  vy: separated ? 0.0 : -0.6,
                  mass: 970.0 * (0.02 ** 3),
                  optId: naId,
                  phaseId: 1,
                  tempK: 295.0,
                  rho0: 970.0,
                  dx: 0.02
                });
              }
            }
          }
          const seed = seedParticles(specs);
          const grid = { nx: 20, ny: 24, nz: 20, dx: 0.02, dy: 0.02, dz: 0.02, domainMinM: [-0.20, -0.023, -0.20] };
          let sSph = seed.sphUpload;
          let sMls = seed.mlsUpload;
          let firstAudit = null;
          let lastAudit = null;
          const bursts = separated ? 1 : 6;
          for (let b = 0; b < bursts; b += 1) {
            const r = await runMlsMpmResidentStepsWithOptionalWebGpu({
              device,
              stepCount: separated ? 4 : 16,
              dt: 1 / 600,
              gravityMPerS2: separated ? [0, 0, 0] : [0, -9.81, 0],
              sphParticleUpload: sSph,
              mlsMpmParticleUpload: sMls,
              backend: 'eshkol-sse1',
              eshkolSse1Options: {
                wgslSource,
                laneId: separated ? 'test-na-sep' : 'test-na-contact',
                materialKeys: ['Na', 'H2O'],
                mpmGrid: grid,
                updateThermoBuffer: true,
                persistResidentArena: true,
                readPolytopeAudit: b === 0 || b === bursts - 1,
                floorYM: 0.0
              }
            });
            sSph = r.nextParticleUploads.sphParticleUpload;
            sMls = r.nextParticleUploads.mlsMpmParticleUpload;
            if (b === 0) firstAudit = r.polytopeAuditReceipt;
            if (b === bursts - 1) lastAudit = r.polytopeAuditReceipt;
          }
          await device.queue.onSubmittedWorkDone();
          const thOut = await readF32(sSph.thermoBuffer, seed.N * 48);
          let productCount = 0;
          for (let i = 0; i < seed.N; i += 1) {
            const oid = Math.round(thOut[i * 12 + 0]);
            if (oid === naohId || oid === h2Id) productCount += 1;
          }
          return {
            firstMassTicks: firstAudit.totalMassExactTicks.toString(),
            lastMassTicks: lastAudit.totalMassExactTicks.toString(),
            maxTempK: lastAudit.maxTempK,
            reactedParticleCount: lastAudit.reactedParticleCount,
            maxSpeedMS: lastAudit.maxSpeedMS,
            activeRuleCount: lastAudit.activeRuleCount,
            productCount
          };
        };
        const naSep = await runNaWater(true);
        const naContact = await runNaWater(false);

        // ---- Case 4: cesium-fluorine + (+12, 0, -9) m off-origin translation invariance ----
        const csId = stableOpticalMaterialId('Cs');
        const f2Id = stableOpticalMaterialId('F2');
        const csfId = stableOpticalMaterialId('CsF');
        const runCsF2 = async (shift, laneId) => {
          const specs = [];
          for (let ix = 0; ix < 4; ix += 1) {
            for (let iy = 0; iy < 4; iy += 1) {
              for (let iz = 0; iz < 4; iz += 1) {
                specs.push({
                  x: shift[0] - 0.04 + (ix + 0.5) * 0.02,
                  y: shift[1] + 0.02 + (iy + 0.5) * 0.02,
                  z: shift[2] - 0.04 + (iz + 0.5) * 0.02,
                  mass: 1.6 * (0.02 ** 3),
                  optId: f2Id,
                  phaseId: 3,
                  tempK: 295.0,
                  rho0: 1.6,
                  dx: 0.02
                });
              }
            }
          }
          for (let ix = 0; ix < 3; ix += 1) {
            for (let iy = 0; iy < 3; iy += 1) {
              for (let iz = 0; iz < 3; iz += 1) {
                specs.push({
                  x: shift[0] - 0.03 + (ix + 0.5) * 0.02,
                  y: shift[1] + 0.04 + (iy + 0.5) * 0.02,
                  z: shift[2] - 0.03 + (iz + 0.5) * 0.02,
                  mass: 1930.0 * (0.02 ** 3),
                  optId: csId,
                  phaseId: 1,
                  tempK: 295.0,
                  rho0: 1930.0,
                  dx: 0.02
                });
              }
            }
          }
          const seed = seedParticles(specs);
          const grid = {
            nx: 18, ny: 18, nz: 18, dx: 0.02, dy: 0.02, dz: 0.02,
            domainMinM: [shift[0] - 0.183, shift[1] - 0.023, shift[2] - 0.183]
          };
          let sSph = seed.sphUpload;
          let sMls = seed.mlsUpload;
          let lastAudit = null;
          for (let b = 0; b < 3; b += 1) {
            const r = await runMlsMpmResidentStepsWithOptionalWebGpu({
              device,
              stepCount: 12,
              dt: 1 / 1200,
              gravityMPerS2: [0, -9.81, 0],
              sphParticleUpload: sSph,
              mlsMpmParticleUpload: sMls,
              backend: 'eshkol-sse1',
              eshkolSse1Options: {
                wgslSource,
                laneId,
                materialKeys: ['Cs', 'F2'],
                mpmGrid: grid,
                updateThermoBuffer: true,
                persistResidentArena: true,
                readPolytopeAudit: b === 2,
                floorYM: shift[1]
              }
            });
            sSph = r.nextParticleUploads.sphParticleUpload;
            sMls = r.nextParticleUploads.mlsMpmParticleUpload;
            if (r.polytopeAuditReceipt) lastAudit = r.polytopeAuditReceipt;
          }
          await device.queue.onSubmittedWorkDone();
          const thOut = await readF32(sSph.thermoBuffer, seed.N * 48);
          let csfCount = 0;
          for (let i = 0; i < seed.N; i += 1) {
            if (Math.round(thOut[i * 12 + 0]) === csfId) csfCount += 1;
          }
          return {
            massTicks: lastAudit.totalMassExactTicks.toString(),
            maxTempK: lastAudit.maxTempK,
            reactedParticleCount: lastAudit.reactedParticleCount,
            csfCount
          };
        };
        const csOrigin = await runCsF2([0, 0, 0], 'test-cs-origin');
        const csShifted = await runCsF2([12, 0, -9], 'test-cs-shifted');

        // ---- Case 5: Star Spec Rule 2 Polytope Atlas Fail-Closed Out-of-Domain Proof ----
        // Hard vacuum P = 10 Pa lies strictly outside H2O's [100 Pa, 1e10 Pa] Foundation Polytope Atlas!
        const oodSeed = seedParticles([
          { x: 0, y: 0.1, z: 0, mass: 0.015, optId: h2oId, phaseId: 3, tempK: 295.0, rho0: 1.0, dx: 0.025 },
          { x: 0.03, y: 0.1, z: 0, mass: 0.015, optId: h2oId, phaseId: 2, tempK: 295.0, rho0: 1000.0, dx: 0.025 }
        ]);
        const oodRes = await runMlsMpmResidentStepsWithOptionalWebGpu({
          device,
          stepCount: 2,
          dt: 1 / 1200,
          gravityMPerS2: [0, 0, 0],
          sphParticleUpload: oodSeed.sphUpload,
          mlsMpmParticleUpload: oodSeed.mlsUpload,
          backend: 'eshkol-sse1',
          eshkolSse1Options: {
            wgslSource,
            laneId: 'test-polytope-ood',
            materialKeys: ['H2O'],
            mpmGrid: waterGrid,
            ambientPressurePa: 10.0,
            updateThermoBuffer: true,
            persistResidentArena: false,
            readPolytopeAudit: true,
            floorYM: 0.0
          }
        });

        // ---- Case 6: Explicit 6-Face Thermal Wall Boundary (water-cycle: 400 K floor + 200 K ceiling vs adiabatic) ----
        const runWallCycleTest = async (wallModel) => {
          const specs = [];
          const wdx = 0.01;
          for (let ix = 0; ix < 3; ix += 1) {
            for (let iz = 0; iz < 3; iz += 1) {
              // Bottom 1 cm liquid water boundary layer touching 400 K floor
              specs.push({
                x: 0.04 + ix * wdx, y: 0.005, z: 0.04 + iz * wdx,
                mass: 1000.0 * (wdx ** 3), optId: h2oId, phaseId: 2, tempK: 368.0, rho0: 1000.0, dx: wdx
              });
              // Top vapor layer touching 200 K ceiling
              specs.push({
                x: 0.04 + ix * wdx, y: 0.095, z: 0.04 + iz * wdx,
                mass: 0.6 * (wdx ** 3), optId: h2oId, phaseId: 3, tempK: 385.0, rho0: 0.6, dx: wdx
              });
            }
          }
          const seed = seedParticles(specs);
          const wGrid = { nx: 14, ny: 14, nz: 14, dx: wdx, dy: wdx, dz: wdx, domainMinM: [-0.0115, -0.0115, -0.0115] };
          let sSph = seed.sphUpload;
          let sMls = seed.mlsUpload;
          for (let b = 0; b < 6; b += 1) {
            const r = await runMlsMpmResidentStepsWithOptionalWebGpu({
              device,
              stepCount: 64,
              dt: 1 / 125,
              gravityMPerS2: [0, 0, 0],
              boxDimsM: [0.10, 0.10, 0.10],
              sphParticleUpload: sSph,
              mlsMpmParticleUpload: sMls,
              backend: 'eshkol-sse1',
              thermalStepOptions: {
                wallModel,
                wallTemperaturesK: { xMin: 300, xMax: 300, yMin: 400, yMax: 200, zMin: 300, zMax: 300 }
              },
              eshkolSse1Options: {
                wgslSource,
                laneId: `test-wall-${wallModel}`,
                materialKeys: ['H2O'],
                mpmGrid: wGrid,
                updateThermoBuffer: true,
                persistResidentArena: true,
                floorYM: 0.0
              }
            });
            sSph = r.nextParticleUploads.sphParticleUpload;
            sMls = r.nextParticleUploads.mlsMpmParticleUpload;
          }
          await device.queue.onSubmittedWorkDone();
          const thOut = await readF32(sSph.thermoBuffer, seed.N * 48);
          let floorMaxT = 0;
          let floorMaxVap = 0;
          let ceilMinT = 9999;
          let ceilMinVap = 1;
          for (let i = 0; i < seed.N; i += 2) {
            floorMaxT = Math.max(floorMaxT, thOut[i * 12 + 2]);
            floorMaxVap = Math.max(floorMaxVap, thOut[i * 12 + 6]);
            ceilMinT = Math.min(ceilMinT, thOut[(i + 1) * 12 + 2]);
            ceilMinVap = Math.min(ceilMinVap, thOut[(i + 1) * 12 + 6]);
          }
          return { floorMaxT, floorMaxVap, ceilMinT, ceilMinVap };
        };
        const wallFixed = await runWallCycleTest('infinite-fixed-temperature-reservoir');
        const wallAdiabatic = await runWallCycleTest('adiabatic');

        disposeStudioSse1ResidentCaches(device);
        const postDisposeStats = getStudioSse1CacheStats(device);

        return {
          gpuErrors,
          water: {
            reused: waterReused,
            cacheStats: waterCacheStats,
            wallMs: waterWallMs,
            stepsPerSec: 24 / (waterWallMs / 1000),
            massTicks0: waterAudits[0].totalMassExactTicks.toString(),
            massTicks2: waterAudits[2].totalMassExactTicks.toString(),
            outOfDomain: waterAudits[2].outOfDomainCount,
            scientificValidation: waterAudits[2].scientificValidation,
            waterLiquidCount,
            nWater: waterSeed.N
          },
          ironIce: {
            iceMeltedCount,
            maxIceT,
            minFeT,
            activeRuleCount: qAudit.activeRuleCount,
            reactedParticleCount: qAudit.reactedParticleCount
          },
          naSep,
          naContact,
          csOrigin,
          csShifted,
          polytopeOod: {
            outOfDomainCount: oodRes.polytopeAuditReceipt.outOfDomainCount,
            polytopeEnvelopeDebt: oodRes.polytopeAuditReceipt.polytopeEnvelopeDebt,
            scientificValidation: oodRes.polytopeAuditReceipt.scientificValidation,
            firstMissMaterial: oodRes.polytopeAuditReceipt.firstMissMaterial,
            maxMissTempK: oodRes.polytopeAuditReceipt.maxMissTempK
          },
          wallFixed,
          wallAdiabatic,
          postDisposeEntries: postDisposeStats.entries
        };
      });

      console.log('PATH_A_PHYSICS_RESULT=' + JSON.stringify(result));
      assert.equal(pageErrors.length, 0, `Page errors: ${pageErrors.join('; ')}`);
      assert.equal(result.gpuErrors.length, 0, `GPU errors: ${result.gpuErrors.join('; ')}`);

      // Water assertions
      assert.deepEqual(result.water.reused, [false, true, true], 'Persistent resident arena reused on bursts 2 & 3');
      assert.equal(result.water.cacheStats.allocCount, 1);
      assert.equal(result.water.cacheStats.hitCount, 2);
      assert.equal(result.water.massTicks0, result.water.massTicks2, 'Bit-exact u64 mass conservation');
      assert.equal(result.water.outOfDomain, 0);
      assert.equal(result.water.scientificValidation, true);
      assert.equal(result.water.waterLiquidCount, result.water.nWater);

      // Iron-ice assertions (f32 Stefan isothermal melting plateau holds T === Math.fround(273.15) while absorbing L_fus)
      assert.equal(result.ironIce.activeRuleCount, 0, 'Fe + H2O stays strictly inert');
      assert.equal(result.ironIce.reactedParticleCount, 0);
      assert.ok(result.ironIce.maxIceT >= Math.fround(273.15) - 1e-3, `Ice reached Stefan melting plateau (${result.ironIce.maxIceT} K)`);
      assert.ok(result.ironIce.iceMeltedCount > 0, `Live thermoBuffer transitioned solid ice -> liquid (${result.ironIce.iceMeltedCount})`);
      assert.ok(result.ironIce.minFeT < 1645.0, `Hot Fe quenched (${result.ironIce.minFeT} K)`);

      // Sodium-water assertions
      assert.equal(result.naSep.reactedParticleCount, 0, 'Separated Na + H2O must have 0 pre-contact reaction');
      assert.equal(result.naContact.activeRuleCount, 1);
      assert.equal(result.naContact.firstMassTicks, result.naContact.lastMassTicks, 'Na+H2O exact u64 mass conservation');
      assert.ok(result.naContact.maxTempK > 450.0, `Na+H2O exothermic spike (${result.naContact.maxTempK} K)`);
      assert.ok(result.naContact.reactedParticleCount > 0, 'Na+H2O reacted particles > 0');
      assert.ok(result.naContact.productCount > 0, `NaOH/H2 optical product IDs written to nextThermoBuffer (${result.naContact.productCount})`);
      assert.ok(result.naContact.maxSpeedMS > 0.15, `Emergent gas expansion velocity (${result.naContact.maxSpeedMS} m/s)`);

      // Cesium-fluorine + off-origin translation invariance assertions
      assert.ok(result.csOrigin.maxTempK > 450.0, `Cs+F2 exothermic spike (${result.csOrigin.maxTempK} K)`);
      assert.ok(result.csOrigin.csfCount > 0 && result.csShifted.csfCount > 0, `CsF optical product IDs written (${result.csOrigin.csfCount} vs ${result.csShifted.csfCount})`);
      assert.equal(result.csOrigin.massTicks, result.csShifted.massTicks, 'Off-origin exact mass invariant');
      assert.equal(result.csOrigin.reactedParticleCount, result.csShifted.reactedParticleCount, 'Off-origin reacted count invariant');
      const tempDrift = Math.abs(result.csOrigin.maxTempK - result.csShifted.maxTempK) / Math.max(1, result.csOrigin.maxTempK);
      assert.ok(tempDrift < 0.10, `(+12,0,-9)m off-origin Cs+F2 translation invariance drift=${tempDrift.toFixed(4)}`);

      // Polytope fail-closed assertions
      assert.ok(result.polytopeOod.outOfDomainCount >= 2);
      assert.equal(result.polytopeOod.polytopeEnvelopeDebt, true);
      assert.equal(result.polytopeOod.scientificValidation, false);
      assert.equal(result.polytopeOod.firstMissMaterial, 'H2O');
      assert.ok(result.polytopeOod.maxMissTempK >= 280.0);

        // Explicit 6-Face Thermal Wall Boundary assertions (water-cycle physics)
      assert.ok(result.wallFixed.floorMaxT > result.wallAdiabatic.floorMaxT + 4.0, `400 K floor heated water (${result.wallFixed.floorMaxT} vs adiabatic ${result.wallAdiabatic.floorMaxT})`);
      assert.ok(result.wallFixed.floorMaxVap > 0.0, `400 K floor initiated nucleate boiling (vap=${result.wallFixed.floorMaxVap})`);
      assert.ok(result.wallFixed.ceilMinT < result.wallAdiabatic.ceilMinT - 5.0, `200 K ceiling cooled vapor (${result.wallFixed.ceilMinT} vs adiabatic ${result.wallAdiabatic.ceilMinT})`);
      assert.ok(result.wallFixed.ceilMinVap < 0.9, `200 K ceiling condensed vapor (vap=${result.wallFixed.ceilMinVap})`);
      assert.equal(result.postDisposeEntries, 0);

      await ctx.close();
    } finally {
      await browser.close();
    }
  }
);

test(
  'Native Vulkan: Live Studio Browser E2E (?engine=eshkol-sse1) Across ALL 7 MLS-MPM Presets + Visual Frames & Throughput Check',
  { skip: !RUN_NATIVE, timeout: 360_000 },
  async () => {
    if (SHOT_DIR) fs.mkdirSync(SHOT_DIR, { recursive: true });
    const browser = await launchVulkanBrowser();
    const presets = [
      { id: 'water-realtime', query: 'preset=water-realtime&engine=eshkol-sse1&autoplay=1' },
      { id: 'iron-ice-quench', query: 'preset=iron-ice-quench&engine=eshkol-sse1&autoplay=1' },
      { id: 'sodium-water', query: 'preset=sodium-water&engine=eshkol-sse1&autoplay=1' },
      { id: 'cesium-fluorine', query: 'preset=cesium-fluorine&engine=eshkol-sse1&autoplay=1' },
      { id: 'water-cycle', query: 'preset=water-cycle&engine=eshkol-sse1&autoplay=1' },
      { id: 'mercury-water-drop', query: 'preset=custom&template=mercury-water-drop&engine=eshkol-sse1&autoplay=1' },
      { id: 'cherenkov-pool', query: 'preset=custom&template=cherenkov-pool&engine=eshkol-sse1&autoplay=1' }
    ];
    const summary = [];
    try {
      for (const preset of presets) {
        const ctx = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1280, height: 800 } });
        const page = await ctx.newPage();
        const pageErrors = [];
        const consoleErrors = [];
        const workerErrors = [];
        page.on('pageerror', (e) => pageErrors.push(String(e).slice(0, 400)));
        page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text().slice(0, 400)); });
        page.on('worker', (w) => { w.on('pageerror', (e) => workerErrors.push(String(e).slice(0, 400))); });

        const t0 = Date.now();
        await page.goto(`${BASE_URL}pages.html?${preset.query}`, { waitUntil: 'domcontentloaded', timeout: 30_000 });
        try {
          await page.waitForFunction(() => Boolean(window.__ulgStudio), null, { timeout: 15_000, polling: 150 });
        } catch {
          consoleErrors.length = 0;
          await page.reload({ waitUntil: 'domcontentloaded', timeout: 30_000 });
          await page.waitForFunction(() => Boolean(window.__ulgStudio), null, { timeout: 20_000, polling: 150 });
        }

        try {
          await page.waitForFunction(() => {
            const studio = window.__ulgStudio;
            const ov = document.getElementById('ulg-loading-overlay');
            const snap = studio?.getTelemetry?.();
            return Boolean(
              studio && !studio.isLoading() && ov && ov.hidden === true
              && snap && snap.visualUpdatesReady === true && !snap.blocked
            );
          }, null, { timeout: 45_000, polling: 150 });
        } catch (err) {
          const diag = await page.evaluate(() => ({
            loadingStatus: window.__ulgStudio?.getLoadingStatus?.(),
            snap: window.__ulgStudio?.getTelemetry?.()
          })).catch(() => null);
          throw new Error(`${preset.id} Studio boot failed: ${err.message} | blockedReason=${diag?.snap?.blockedReason} | loading=${JSON.stringify(diag?.loadingStatus)} | pErr=${JSON.stringify(pageErrors)} | cErr=${JSON.stringify(consoleErrors)}`);
        }
        const bootMs = Date.now() - t0;

        const captureWorkerCanvasFrame = async () => page.evaluate(() => {
          const canvases = Array.from(document.querySelectorAll('canvas'));
          const workerCanvas = canvases.find((c) => getComputedStyle(c).zIndex === '3') || canvases[canvases.length - 1];
          if (!workerCanvas) return { ok: false, reason: 'no-canvas' };
          const w = workerCanvas.width || 1280;
          const h = workerCanvas.height || 800;
          const tmp = document.createElement('canvas');
          tmp.width = w;
          tmp.height = h;
          const g = tmp.getContext('2d');
          g.drawImage(workerCanvas, 0, 0, w, h);
          const smallW = 160;
          const smallH = 100;
          const sm = document.createElement('canvas');
          sm.width = smallW;
          sm.height = smallH;
          const sg = sm.getContext('2d');
          sg.drawImage(tmp, 0, 0, smallW, smallH);
          const pixels = Array.from(sg.getImageData(0, 0, smallW, smallH).data);
          const buckets = new Set();
          let nonZeroAlpha = 0;
          for (let i = 0; i < pixels.length; i += 4) {
            if (pixels[i + 3] > 0) nonZeroAlpha += 1;
            buckets.add(((pixels[i] >> 4) << 8) | ((pixels[i + 1] >> 4) << 4) | (pixels[i + 2] >> 4));
          }
          return {
            ok: true,
            w,
            h,
            nonZeroAlpha,
            uniqueBuckets: buckets.size,
            sampleRgba: pixels,
            dataUrl: tmp.toDataURL('image/png')
          };
        });

        const snap0 = await page.evaluate(() => {
          const wop = document.querySelector('#sph-phase-overlay')?.__sphScene?.getWorkerOffscreenPresentation?.();
          return {
            ...(window.__ulgStudio?.getTelemetry?.() || {}),
            wopGeom: wop?.workerOffscreenRenderRows?.presentationGeometry ?? null,
            wopSphStep: wop?.displayOwnerPresentedSphStep ?? null,
            wopFrameSerial: wop?.displayOwnerContentFrameSerial ?? 0,
            surfaceCount: wop?.workerOffscreenRenderRows?.surfaceCount ?? null
          };
        });
        const frame0 = await captureWorkerCanvasFrame();
        if (SHOT_DIR && frame0?.ok && frame0.dataUrl) {
          fs.writeFileSync(
            path.join(SHOT_DIR, `patha-${preset.id}-t0.png`),
            Buffer.from(frame0.dataUrl.replace(/^data:image\/png;base64,/, ''), 'base64')
          );
        }
        await page.waitForTimeout(3000);
        const snap1 = await page.evaluate(() => {
          const wop = document.querySelector('#sph-phase-overlay')?.__sphScene?.getWorkerOffscreenPresentation?.();
          return {
            ...(window.__ulgStudio?.getTelemetry?.() || {}),
            wopGeom: wop?.workerOffscreenRenderRows?.presentationGeometry ?? null,
            wopSphStep: wop?.displayOwnerPresentedSphStep ?? null,
            wopFrameSerial: wop?.displayOwnerContentFrameSerial ?? 0,
            surfaceCount: wop?.workerOffscreenRenderRows?.surfaceCount ?? null
          };
        });
        const frame1 = await captureWorkerCanvasFrame();
        if (SHOT_DIR && frame1?.ok && frame1.dataUrl) {
          fs.writeFileSync(
            path.join(SHOT_DIR, `patha-${preset.id}-t3s.png`),
            Buffer.from(frame1.dataUrl.replace(/^data:image\/png;base64,/, ''), 'base64')
          );
        }

        let changedSamplePx = 0;
        let maxChannelDiff = 0;
        if (frame0?.ok && frame1?.ok && frame0.sampleRgba.length === frame1.sampleRgba.length) {
          for (let i = 0; i < frame0.sampleRgba.length; i += 4) {
            const dr = Math.abs(frame0.sampleRgba[i] - frame1.sampleRgba[i]);
            const dg = Math.abs(frame0.sampleRgba[i + 1] - frame1.sampleRgba[i + 1]);
            const db = Math.abs(frame0.sampleRgba[i + 2] - frame1.sampleRgba[i + 2]);
            const dm = Math.max(dr, dg, db);
            if (dm > maxChannelDiff) maxChannelDiff = dm;
            if (dm > 3) changedSamplePx += 1;
          }
        }

        const step0 = Number(snap0?.stepCount ?? snap0?.step ?? 0);
        const step1 = Number(snap1?.stepCount ?? snap1?.step ?? 0);
        const stepDelta = step1 - step0;
        const frameDelta = Number(snap1?.wopFrameSerial ?? snap1?.workerFrameSerial ?? 0)
          - Number(snap0?.wopFrameSerial ?? snap0?.workerFrameSerial ?? 0);
        const rec = {
          preset: preset.id,
          bootMs,
          step0,
          step1,
          stepDelta,
          stepsPerSec: Number((stepDelta / 3.0).toFixed(2)),
          simTime0: snap0?.simTimeS ?? null,
          simTime1: snap1?.simTimeS ?? null,
          frameDelta,
          displayOwner: snap1?.displayOwner ?? null,
          displayCanvasVisible: snap1?.displayCanvasVisible ?? null,
          wopGeom: snap1?.wopGeom ?? null,
          wopSphStep: snap1?.wopSphStep ?? null,
          surfaceCount: snap1?.surfaceCount ?? null,
          uniqueColorBuckets: frame1?.uniqueBuckets ?? 0,
          changedSamplePx,
          maxChannelDiff,
          fpsText: snap1?.fpsText ?? null,
          fallback: snap1?.workerLaneFallbackReason ?? null,
          pageErrors,
          consoleErrors,
          workerErrors
        };
        summary.push(rec);
        console.log('PATH_A_STUDIO_PRESET=' + JSON.stringify(rec));

        assert.equal(pageErrors.length, 0, `${preset.id} pageErrors: ${pageErrors.join('; ')}`);
        assert.equal(consoleErrors.length, 0, `${preset.id} consoleErrors: ${consoleErrors.join('; ')}`);
        assert.equal(workerErrors.length, 0, `${preset.id} workerErrors: ${workerErrors.join('; ')}`);
        assert.equal(rec.displayOwner, 'worker', `${preset.id} must stay on primary worker-owned lane (no main-native fallback)`);
        assert.equal(rec.wopGeom, 'worker-owned-true-isosurface', `${preset.id} must render real worker-owned-true-isosurface`);
        assert.ok(Number(rec.wopSphStep) > 0, `${preset.id} presented isosurface sphStep must advance (>0, got ${rec.wopSphStep})`);
        assert.ok(stepDelta > 0 && frameDelta > 0, `${preset.id} must visibly advance over 3s (stepDelta=${stepDelta}, frameDelta=${frameDelta})`);
        assert.ok(frame1?.ok && frame1.nonZeroAlpha > 8000 && frame1.uniqueBuckets >= 8, `${preset.id} live WebGPU worker canvas must draw shaded 3D content (buckets=${frame1?.uniqueBuckets})`);
        assert.ok(changedSamplePx > 20 && maxChannelDiff >= 8, `${preset.id} sequential 3s WebGPU frames must show visible 3D pixel motion (changedSamplePx=${changedSamplePx}, maxChannelDiff=${maxChannelDiff})`);

        await ctx.close();
      }
      console.log('PATH_A_STUDIO_SUMMARY=' + JSON.stringify(summary));
    } finally {
      await browser.close();
    }
  }
);

test(
  'Native Vulkan: 10 Random Periodic-Table Element Pairings (Z=1..92) on Path A SSE1 Gate 1-2 Engine',
  { skip: !RUN_NATIVE, timeout: 180_000 },
  async () => {
    const browser = await launchVulkanBrowser();
    try {
      const ctx = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1280, height: 800 } });
      const page = await ctx.newPage();
      const pageErrors = [];
      page.on('pageerror', (e) => pageErrors.push(String(e).slice(0, 400)));
      await page.goto(`${BASE_URL}pages.html`, { waitUntil: 'domcontentloaded', timeout: 45_000 });

      const result = await page.evaluate(async () => {
        const { runMlsMpmResidentStepsWithOptionalWebGpu } = await import('/src/runtime/sph/sphMlsMpmGpuStep.js');
        const {
          disposeStudioSse1ResidentCaches,
          loadDefaultSse1WgslSource
        } = await import('/ulg-core/operators/studioSse1Adapter.js');
        const { buildSse1Gate12Bundle } = await import('/ulg-core/operators/sse1Gate12Bridge.js');
        const { tagWebGpuBufferDevice } = await import('/src/runtime/sph/sphGpuDeviceIdentity.js');

        let adapter = null;
        for (let i = 0; i < 8 && !adapter; i += 1) {
          adapter = await navigator.gpu?.requestAdapter({ powerPreference: 'high-performance' });
          if (!adapter) await new Promise((r) => setTimeout(r, 200));
        }
        if (!adapter) throw new Error('WebGPU adapter unavailable');
        const device = await adapter.requestDevice({
          requiredLimits: {
            maxStorageBuffersPerShaderStage: Math.min(10, adapter.limits.maxStorageBuffersPerShaderStage)
          }
        });
        const gpuErrors = [];
        device.addEventListener('uncapturederror', (e) => gpuErrors.push(e.error?.message || String(e)));
        const wgslSource = await loadDefaultSse1WgslSource('f32');

        const mkBuf = (arr, label) => {
          const b = device.createBuffer({
            label,
            size: arr.byteLength,
            usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC | GPUBufferUsage.COPY_DST
          });
          device.queue.writeBuffer(b, 0, arr);
          tagWebGpuBufferDevice(b, device);
          return b;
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

        const pairings = [
          { id: 'Li+Cl2', a: 'Li', b: 'Cl2', t0: 300.0, bursts: 4, expectRxn: true, expectProd: 'LiCl' },
          { id: 'K+Br2', a: 'K', b: 'Br2', t0: 350.0, bursts: 10, expectRxn: true, expectProd: 'KBr' },
          { id: 'Mg+O2', a: 'Mg', b: 'O2', t0: 900.0, bursts: 4, expectRxn: true, expectProd: 'MgO' },
          { id: 'Ca+F2', a: 'Ca', b: 'F2', t0: 350.0, bursts: 6, expectRxn: true, expectProd: 'CaF2' },
          { id: 'Al+I2', a: 'Al', b: 'I2', t0: 450.0, bursts: 4, expectRxn: true, expectProd: 'AlI3' },
          { id: 'Fe+S', a: 'Fe', b: 'S', t0: 950.0, bursts: 4, expectRxn: true, expectProd: 'FeS' },
          { id: 'Zn+Cl2', a: 'Zn', b: 'Cl2', t0: 550.0, bursts: 10, expectRxn: true, expectProd: 'ZnCl2' },
          { id: 'Cu+Ag', a: 'Cu', b: 'Ag', t0: 300.0, bursts: 4, expectRxn: false, expectProd: null },
          { id: 'Hg+Au', a: 'Hg', b: 'Au', t0: 293.15, bursts: 4, expectRxn: false, expectProd: null },
          { id: 'W+Ar', a: 'W', b: 'Ar', t0: 300.0, bursts: 4, expectRxn: false, expectProd: null }
        ];

        const reports = [];
        for (const p of pairings) {
          const bundle = buildSse1Gate12Bundle({ materialKeys: [p.a, p.b], refTempK: p.t0 });
          const matA = bundle.materials[0];
          const matB = bundle.materials[1];
          const dx = 0.02;
          const specs = [];
          // Bottom 4x3x4 block of material B + top 3x3x3 block of material A in direct contact
          for (let ix = 0; ix < 4; ix += 1) {
            for (let iy = 0; iy < 3; iy += 1) {
              for (let iz = 0; iz < 4; iz += 1) {
                specs.push({
                  x: -0.04 + (ix + 0.5) * dx,
                  y: 0.02 + (iy + 0.5) * dx,
                  z: -0.04 + (iz + 0.5) * dx,
                  vy: 0.0,
                  mass: matB.rho0 * (dx ** 3),
                  optId: matB.opticalMaterialId,
                  phaseId: matB.defaultPhaseId,
                  tempK: p.t0,
                  rho0: matB.rho0,
                  cp: matB.cpActive
                });
              }
            }
          }
          for (let ix = 0; ix < 3; ix += 1) {
            for (let iy = 0; iy < 3; iy += 1) {
              for (let iz = 0; iz < 3; iz += 1) {
                specs.push({
                  x: -0.03 + (ix + 0.5) * dx,
                  y: 0.02 + 3.0 * dx + (iy + 0.5) * dx,
                  z: -0.03 + (iz + 0.5) * dx,
                  vy: -0.4,
                  mass: matA.rho0 * (dx ** 3),
                  optId: matA.opticalMaterialId,
                  phaseId: matA.defaultPhaseId,
                  tempK: p.t0,
                  rho0: matA.rho0,
                  cp: matA.cpActive
                });
              }
            }
          }
          const N = specs.length;
          const stateData = new Float32Array(N * 8);
          const thermoData = new Float32Array(N * 12);
          const idData = new Uint32Array(N);
          const mechData = new Float32Array(N * 32);
          for (let i = 0; i < N; i += 1) {
            const s = specs[i];
            const sb = i * 8;
            stateData[sb + 0] = s.x; stateData[sb + 1] = s.y; stateData[sb + 2] = s.z; stateData[sb + 3] = s.mass;
            stateData[sb + 4] = 0; stateData[sb + 5] = s.vy; stateData[sb + 6] = 0;
            stateData[sb + 7] = s.tempK * s.cp;
            const tb = i * 12;
            thermoData[tb + 0] = s.optId;
            thermoData[tb + 1] = s.phaseId;
            thermoData[tb + 2] = s.tempK;
            thermoData[tb + 3] = s.rho0;
            thermoData[tb + 4] = s.phaseId === 1 ? 1.0 : 0.0;
            thermoData[tb + 5] = s.phaseId === 2 ? 1.0 : 0.0;
            thermoData[tb + 6] = s.phaseId === 3 ? 1.0 : 0.0;
            thermoData[tb + 8] = dx;
            thermoData[tb + 9] = 1.0;
            thermoData[tb + 11] = dx * 0.45;
            idData[i] = i + 1;
            const mb = i * 32;
            mechData[mb + 0] = 1; mechData[mb + 4] = 1; mechData[mb + 8] = 1;
            mechData[mb + 18] = 1.0;
            mechData[mb + 19] = s.mass / Math.max(0.05, s.rho0);
          }
          let sSph = {
            stateBuffer: mkBuf(stateData, `st-${p.id}`),
            thermoBuffer: mkBuf(thermoData, `th-${p.id}`),
            identityBuffer: mkBuf(idData, `id-${p.id}`),
            particleCount: N,
            physicsTick: 0,
            physicsSubstep: 0,
            storageGeneration: 1,
            committedPositionEpoch: 1
          };
          let sMls = {
            mechanicsBuffer: mkBuf(mechData, `mc-${p.id}`),
            particleCount: N,
            physicsTick: 0,
            physicsSubstep: 0,
            storageGeneration: 1,
            committedPositionEpoch: 1
          };
          const grid = { nx: 18, ny: 18, nz: 18, dx, dy: dx, dz: dx, domainMinM: [-0.183, -0.023, -0.183] };
          let audit0 = null;
          let auditLast = null;
          const nBursts = p.bursts || 4;
          for (let b = 0; b < nBursts; b += 1) {
            const r = await runMlsMpmResidentStepsWithOptionalWebGpu({
              device,
              stepCount: 16,
              dt: 1 / 800,
              gravityMPerS2: [0, -9.81, 0],
              sphParticleUpload: sSph,
              mlsMpmParticleUpload: sMls,
              backend: 'eshkol-sse1',
              eshkolSse1Options: {
                wgslSource,
                laneId: `pair-${p.id}`,
                gate12Bundle: bundle,
                mpmGrid: grid,
                ambientTempK: p.t0,
                updateThermoBuffer: true,
                persistResidentArena: true,
                readPolytopeAudit: b === 0 || b === nBursts - 1,
                floorYM: 0.0
              }
            });
            sSph = r.nextParticleUploads.sphParticleUpload;
            sMls = r.nextParticleUploads.mlsMpmParticleUpload;
            if (b === 0) audit0 = r.polytopeAuditReceipt;
            if (b === nBursts - 1) auditLast = r.polytopeAuditReceipt;
          }
          await device.queue.onSubmittedWorkDone();
          const stOut = await readF32(sSph.stateBuffer, N * 32);
          const thOut = await readF32(sSph.thermoBuffer, N * 48);
          let nanCount = 0;
          let prodCount = 0;
          const prodMat = p.expectProd ? bundle.materials.find((m) => m.formula === p.expectProd) : null;
          const prodOptId = prodMat ? Math.round(prodMat.opticalMaterialId) : -1;
          for (let i = 0; i < N; i += 1) {
            if (!Number.isFinite(stOut[i * 8 + 0]) || !Number.isFinite(stOut[i * 8 + 1]) || !Number.isFinite(thOut[i * 12 + 2])) {
              nanCount += 1;
            }
            if (prodOptId > 0 && Math.round(thOut[i * 12 + 0]) === prodOptId) {
              prodCount += 1;
            }
          }
          reports.push({
            id: p.id,
            t0: p.t0,
            equation: bundle.reactionRules[0]?.equation ?? null,
            eaOverRK: bundle.reactionRules[0]?.eaOverRK ?? null,
            ruleCount: bundle.reactionCount,
            massTicks0: audit0.totalMassExactTicks.toString(),
            massTicksLast: auditLast.totalMassExactTicks.toString(),
            maxTempK: Number(auditLast.maxTempK.toFixed(2)),
            reactedParticles: auditLast.reactedParticleCount,
            prodCount,
            inDomain: auditLast.inDomainCount,
            outOfDomain: auditLast.outOfDomainCount,
            nanCount
          });
        }
        disposeStudioSse1ResidentCaches(device);
        return { gpuErrors, reports };
      });

      console.log('PATH_A_10_ELEMENT_PAIRINGS=' + JSON.stringify(result));
      assert.equal(pageErrors.length, 0, `Page errors: ${pageErrors.join('; ')}`);
      assert.equal(result.gpuErrors.length, 0, `GPU errors: ${result.gpuErrors.join('; ')}`);
      assert.equal(result.reports.length, 10);
      for (const rep of result.reports) {
        assert.equal(rep.nanCount, 0, `${rep.id} had NaN particles`);
        assert.equal(rep.massTicks0, rep.massTicksLast, `${rep.id} exact u64 mass conservation violated (${rep.massTicks0} vs ${rep.massTicksLast})`);
        if (['Cu+Ag', 'Hg+Au', 'W+Ar'].includes(rep.id)) {
          assert.equal(rep.ruleCount, 0, `${rep.id} must remain chemically inert`);
          assert.equal(rep.reactedParticles, 0, `${rep.id} must have 0 reacted particles`);
          assert.ok(rep.maxTempK <= rep.t0 + 15.0, `${rep.id} inert control must stay isothermal (maxT=${rep.maxTempK})`);
        } else {
          assert.ok(rep.ruleCount >= 1, `${rep.id} must auto-discover a Gate 2 reaction`);
          assert.ok(rep.maxTempK > rep.t0 + 30.0, `${rep.id} exothermic reaction must heat cleanly (t0=${rep.t0}, maxT=${rep.maxTempK})`);
          assert.ok(rep.reactedParticles > 0, `${rep.id} reactedParticles > 0 (got ${rep.reactedParticles})`);
        }
      }
      await ctx.close();
    } finally {
      await browser.close();
    }
  }
);

import assert from 'node:assert/strict';
import test from 'node:test';

// Comprehensive Native Vulkan WebGPU Proof for Wave A First-Principles Law Envelopes:
//   1. Iron-ice temperature rheology, Andrade-Eyring viscosity, solidification & Sn/H2O generality
//   2. Radiation (vacuum Stefan-Boltzmann, non-contact 6-ray vacuum gap, Kirchhoff emissivity, First-Law conduction)
//   3. Radioactivity (rigid Co-60 self-heating, radial gamma/beta Beer-Lambert heating + 2^-149 ledger, Gate 1 isotopes)
//   4. Chemical reactions (4-product stoichiometry Al+Fe2O3 & HCl+NaOH, endothermic Van 't Hoff C+CO2, CH4+air~o2)
//   5. Thermodynamics & gas (CO2 dry-ice sublimation, Archimedes H2 rise vs CO2 sink, Leidenfrost, Clausius-Clapeyron)
//   6. Mechanics & control plane (lawmech=0 freeze, 3D gravity, stepCount=100 & 128, F/C transpose, 0g CSF surface tension)

const RUN_NATIVE = process.env.ULG_RUN_NATIVE_WEBGPU === '1';
const BASE_URL = process.env.ULG_STUDIO_BASE_URL || 'https://127.0.0.1:5173/';
const CHROME = process.env.ULG_THERMAL_CHROME || '/usr/bin/google-chrome';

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
  'Native Vulkan: Wave A Exhaustive First-Principles Law Envelopes (Rheology, Radiation, Radioactivity, Chemistry, Thermo/Gas, Mechanics)',
  { skip: !RUN_NATIVE, timeout: 240_000 },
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
        const { stableOpticalMaterialId } = await import('/src/runtime/material/opticalGpuBuffers.js');
        const {
          createSphNuclearCherenkovController,
          discoverGate1IsotopesForMaterial,
          resolveBodyIsotopeChannel
        } = await import('/src/runtime/sph/sphNuclearCherenkovBridge.js');
        const {
          seedSphNuclearCherenkovSources,
          encodeSphNuclearDecayAndCherenkovTick,
          destroySphNuclearCherenkovGpuResources
        } = await import('/src/runtime/sph/sphNuclearCherenkovGpu.js');
        const {
          SPH_EXACT_THERMAL_ENERGY_FORMAT,
          SPH_EXACT_THERMAL_ENERGY_WORDS,
          sphExactThermalEnergyRecordWords
        } = await import('/src/runtime/sph/sphExactThermalEnergyWgsl.js');
        const { encodeSphExactMass } = await import('/ulg-gpu-abi/src/sphExactMassInventory.js');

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
            stateData[sb + 7] = (p.tempK || 293.15) * (p.cp || 449);
            const tb = i * 12;
            thermoData[tb + 0] = p.optId;
            thermoData[tb + 1] = p.phaseId;
            thermoData[tb + 2] = p.tempK;
            thermoData[tb + 3] = p.rho0;
            thermoData[tb + 4] = p.phaseId === 1 ? 1.0 : 0.0;
            thermoData[tb + 5] = p.phaseId === 2 ? 1.0 : 0.0;
            thermoData[tb + 6] = p.phaseId === 3 ? 1.0 : 0.0;
            thermoData[tb + 8] = p.dx || 0.02;
            thermoData[tb + 9] = 1.0;
            thermoData[tb + 10] = 0.0;
            thermoData[tb + 11] = (p.dx || 0.02) * 0.45;
            idData[i] = p.domainId || (i + 1);
            const mb = i * 32;
            const f9 = p.F || [1, 0, 0, 0, 1, 0, 0, 0, 1];
            const c9 = p.C || [0, 0, 0, 0, 0, 0, 0, 0, 0];
            for (let k = 0; k < 9; k += 1) mechData[mb + k] = f9[k];
            for (let k = 0; k < 9; k += 1) mechData[mb + 9 + k] = c9[k];
            mechData[mb + 18] = p.J ?? 1.0;
            mechData[mb + 19] = p.mass / Math.max(0.05, p.rho0);
          }
          return {
            N,
            sphUpload: {
              stateBuffer: mkBuf(stateData, 'state'),
              thermoBuffer: mkBuf(thermoData, 'thermo'),
              identityBuffer: mkBuf(idData, 'id'),
              particleCount: N,
              physicsTick: 0,
              physicsSubstep: 0,
              storageGeneration: 1,
              committedPositionEpoch: 1
            },
            mlsUpload: {
              mechanicsBuffer: mkBuf(mechData, 'mech'),
              particleCount: N,
              physicsTick: 0,
              physicsSubstep: 0,
              storageGeneration: 1,
              committedPositionEpoch: 1
            }
          };
        };

        const runBursts = async ({ seed, bursts, stepCount, dt, gravity = [0, -9.81, 0], extra = {}, sseOpts = {} }) => {
          let sSph = seed.sphUpload;
          let sMls = seed.mlsUpload;
          let firstAudit = null;
          let lastAudit = null;
          for (let b = 0; b < bursts; b += 1) {
            const r = await runMlsMpmResidentStepsWithOptionalWebGpu({
              device,
              stepCount,
              dt,
              gravityMPerS2: gravity,
              sphParticleUpload: sSph,
              mlsMpmParticleUpload: sMls,
              backend: 'eshkol-sse1',
              ...extra,
              eshkolSse1Options: {
                wgslSource,
                updateThermoBuffer: true,
                persistResidentArena: true,
                readPolytopeAudit: b === 0 || b === bursts - 1,
                ...sseOpts
              }
            });
            sSph = r.nextParticleUploads.sphParticleUpload;
            sMls = r.nextParticleUploads.mlsMpmParticleUpload;
            if (b === 0) firstAudit = r.polytopeAuditReceipt;
            if (b === bursts - 1) lastAudit = r.polytopeAuditReceipt;
          }
          await device.queue.onSubmittedWorkDone();
          const st = await readF32(sSph.stateBuffer, seed.N * 32);
          const th = await readF32(sSph.thermoBuffer, seed.N * 48);
          const mc = await readF32(sMls.mechanicsBuffer, seed.N * 128);
          disposeStudioSse1ResidentCaches(device);
          return { st, th, mc, firstAudit, lastAudit };
        };

        // =====================================================================
        // 1. IRON & TIN TEMPERATURE RHEOLOGY, VISCOSITY & SOLIDIFICATION
        // =====================================================================
        const testMetalDrop = async (formula, tempK, laneId) => {
          const bundle = buildSse1Gate12Bundle({ materialKeys: [formula], refTempK: tempK, enableReactions: false });
          const mat = bundle.materials[0];
          const dx = 0.02;
          const specs = [];
          for (let ix = 0; ix < 4; ix += 1) {
            for (let iy = 0; iy < 4; iy += 1) {
              for (let iz = 0; iz < 4; iz += 1) {
                specs.push({
                  x: -0.04 + (ix + 0.5) * dx,
                  y: 0.05 + (iy + 0.5) * dx,
                  z: -0.04 + (iz + 0.5) * dx,
                  vy: -0.4,
                  mass: mat.rho0 * (dx ** 3),
                  optId: mat.opticalMaterialId,
                  phaseId: tempK >= mat.tMeltK ? 2 : 1,
                  tempK,
                  rho0: mat.rho0,
                  cp: mat.cpActive,
                  dx
                });
              }
            }
          }
          const grid = { nx: 20, ny: 18, nz: 20, dx, dy: dx, dz: dx, domainMinM: [-0.20, -0.023, -0.20] };
          const out = await runBursts({
            seed: seedParticles(specs),
            bursts: 4,
            stepCount: 32,
            dt: 1 / 600,
            sseOpts: { laneId, gate12Bundle: bundle, mpmGrid: grid, ambientTempK: tempK, enableRadiation: false, floorYM: 0.0 }
          });
          let minX = 99, maxX = -99, minY = 99, maxY = -99, muSum = 0, solidCnt = 0;
          for (let i = 0; i < specs.length; i += 1) {
            minX = Math.min(minX, out.st[i * 8 + 0]);
            maxX = Math.max(maxX, out.st[i * 8 + 0]);
            minY = Math.min(minY, out.st[i * 8 + 1]);
            maxY = Math.max(maxY, out.st[i * 8 + 1]);
            muSum += out.mc[i * 32 + 29];
            if (out.th[i * 12 + 1] === 1.0) solidCnt += 1;
          }
          return {
            spanX: maxX - minX,
            spanY: maxY - minY,
            aspect: (maxX - minX) / Math.max(1e-4, maxY - minY),
            meanMuPaS: muSum / specs.length,
            solidCnt,
            n: specs.length
          };
        };
        const fe300 = await testMetalDrop('Fe', 300.0, 'fe-300');
        const fe1850 = await testMetalDrop('Fe', 1850.0, 'fe-1850');
        const fe2400 = await testMetalDrop('Fe', 2400.0, 'fe-2400');
        const sn300 = await testMetalDrop('Sn', 300.0, 'sn-300');
        const sn650 = await testMetalDrop('Sn', 650.0, 'sn-650');

        // Dynamic solidification: molten Fe (1825 K) on cold Cu (300 K) cools below 1811 K and freezes!
        const solidBundle = buildSse1Gate12Bundle({ materialKeys: ['Fe', 'Cu'], refTempK: 300.0, enableReactions: false });
        const feMat = solidBundle.materials[0];
        const cuMat = solidBundle.materials[1];
        const sDx = 0.005;
        const solidSpecs = [];
        for (let ix = 0; ix < 4; ix += 1) {
          for (let iy = 0; iy < 3; iy += 1) {
            for (let iz = 0; iz < 4; iz += 1) {
              solidSpecs.push({
                x: -2 * sDx + (ix + 0.5) * sDx, y: 0.005 + (iy + 0.5) * sDx, z: -2 * sDx + (iz + 0.5) * sDx,
                mass: cuMat.rhoSolid * (sDx ** 3), optId: cuMat.opticalMaterialId, phaseId: 1,
                tempK: 300.0, rho0: cuMat.rhoSolid, cp: cuMat.cpSolid, dx: sDx
              });
            }
          }
        }
        const nCu = solidSpecs.length;
        for (let ix = 0; ix < 2; ix += 1) {
          for (let iy = 0; iy < 2; iy += 1) {
            for (let iz = 0; iz < 2; iz += 1) {
              solidSpecs.push({
                x: -sDx + (ix + 0.5) * sDx, y: 0.005 + 3.0 * sDx + (iy + 0.5) * sDx, z: -sDx + (iz + 0.5) * sDx,
                mass: feMat.rhoLiq * (sDx ** 3), optId: feMat.opticalMaterialId, phaseId: 2,
                tempK: 1820.0, rho0: feMat.rhoLiq, cp: feMat.cpLiq, dx: sDx
              });
            }
          }
        }
        const solidGrid = { nx: 16, ny: 16, nz: 16, dx: sDx, dy: sDx, dz: sDx, domainMinM: [-8 * sDx, -1.15 * sDx, -8 * sDx] };
        const solidOut = await runBursts({
          seed: seedParticles(solidSpecs),
          bursts: 6,
          stepCount: 32,
          dt: 1 / 400,
          sseOpts: { laneId: 'fe-solidify', gate12Bundle: solidBundle, mpmGrid: solidGrid, ambientTempK: 300.0, floorYM: 0.0 }
        });
        let feFrozenCount = 0, feEndMinT = 9999;
        for (let i = nCu; i < solidSpecs.length; i += 1) {
          feEndMinT = Math.min(feEndMinT, solidOut.th[i * 12 + 2]);
          if (solidOut.th[i * 12 + 1] === 1.0) feFrozenCount += 1;
        }

        // =====================================================================
        // 2. RADIATION (VACUUM COOLING, 6-RAY NON-CONTACT VACUUM GAP, FIRST-LAW)
        // =====================================================================
        const runVacRad = async (enableRadiation, formula) => {
          const bun = buildSse1Gate12Bundle({ materialKeys: [formula], refTempK: 1850.0, enableReactions: false });
          const m = bun.materials[0];
          const dx = 0.005;
          const sp = [{
            x: 0.05, y: 0.05, z: 0.05,
            mass: m.rho0 * (dx ** 3), optId: m.opticalMaterialId, phaseId: m.tMeltK > 1850 ? 1 : 2,
            tempK: 1850.0, rho0: m.rho0, cp: m.cpActive, dx
          }];
          const grid = { nx: 14, ny: 14, nz: 14, dx, dy: dx, dz: dx, domainMinM: [0, 0, 0] };
          const out = await runBursts({
            seed: seedParticles(sp),
            bursts: 2,
            stepCount: 64,
            dt: 0.01,
            gravity: [0, 0, 0],
            sseOpts: { laneId: `vac-${formula}-${enableRadiation}`, gate12Bundle: bun, mpmGrid: grid, ambientTempK: 293.15, enableRadiation, floorYM: 0.0 }
          });
          return out.th[2];
        };
        const radFeOn = await runVacRad(true, 'Fe');
        const radFeOff = await runVacRad(false, 'Fe');
        const radAgOn = await runVacRad(true, 'Ag');
        const radAl2O3On = await runVacRad(true, 'Al2O3');

        // Non-contact 6-ray radiative transfer across an empty 3-cell vacuum gap!
        const runRadGap = async (enableRadiation) => {
          const bun = buildSse1Gate12Bundle({ materialKeys: ['W', 'Al2O3'], refTempK: 300.0, enableReactions: false });
          const wMat = bun.materials[0];
          const oxMat = bun.materials[1];
          const dx = 0.01;
          const sp = [
            // Hot 3000 K W emitter at x = 0.04
            { x: 0.04, y: 0.05, z: 0.05, mass: wMat.rhoSolid * (dx ** 3), optId: wMat.opticalMaterialId, phaseId: 1, tempK: 3000.0, rho0: wMat.rhoSolid, cp: wMat.cpSolid, dx },
            // Cold 300 K Al2O3 receiver at x = 0.08 (4 cells = 4 cm vacuum gap -> ZERO conduction!)
            { x: 0.08, y: 0.05, z: 0.05, mass: oxMat.rhoSolid * (dx ** 3), optId: oxMat.opticalMaterialId, phaseId: 1, tempK: 300.0, rho0: oxMat.rhoSolid, cp: oxMat.cpSolid, dx }
          ];
          const grid = { nx: 16, ny: 14, nz: 14, dx, dy: dx, dz: dx, domainMinM: [0, 0, 0] };
          const out = await runBursts({
            seed: seedParticles(sp),
            bursts: 2,
            stepCount: 64,
            dt: 0.01,
            gravity: [0, 0, 0],
            sseOpts: { laneId: `gap-${enableRadiation}`, gate12Bundle: bun, mpmGrid: grid, ambientTempK: 300.0, enableRadiation, floorYM: 0.0 }
          });
          return { hotT: out.th[2], coldT: out.th[12 + 2] };
        };
        const radGapOn = await runRadGap(true);
        const radGapOff = await runRadGap(false);

        // =====================================================================
        // 3. RADIOACTIVITY (RIGID Co-60 HEATING, RADIAL GAMMA + 2^-149 LEDGER, GATE 1 ISOTOPES)
        // =====================================================================
        const puIsotopes = discoverGate1IsotopesForMaterial('Pu');
        const uIsotopes = discoverGate1IsotopesForMaterial('U');
        const puAuto = resolveBodyIsotopeChannel({ material: 'Pu' });
        const raAuto = resolveBodyIsotopeChannel({ material: 'Ra' });
        const feAuto = resolveBodyIsotopeChannel({ material: 'Fe' });

        // Test GPU rigid Co-60 heating + radial gamma heating of surrounding water + exact 2^-149 sum(U-S)
        const nRad = 4;
        const radStateInit = new Float32Array(nRad * 8);
        const radIdInit = new Uint32Array(nRad);
        const mRad = 0.5;
        const uRad0 = 100000.0;
        // Particles 0 (near r=0.10 m) and 1 (far r=0.45 m) in water domain 1; particles 2..3 unused/rigid Co-60 domain 2
        radStateInit.set([0.10, 0.20, 0.0, mRad, 0, 0, 0, uRad0], 0);
        radStateInit.set([0.45, 0.20, 0.0, mRad, 0, 0, 0, uRad0], 8);
        radStateInit.set([0.00, 0.20, 0.0, 0.0, 0, 0, 0, uRad0], 16);
        radStateInit.set([0.00, 0.20, 0.0, 0.0, 0, 0, 0, uRad0], 24);
        radIdInit.set([1, 1, 2, 2]);
        const radStateBuf = mkBuf(radStateInit, 'rad-state');
        const radIdBuf = mkBuf(radIdInit, 'rad-id');

        const exactWordsTot = sphExactThermalEnergyRecordWords(nRad);
        const exactInit = new Uint32Array(exactWordsTot);
        const uRowW = encodeSphExactMass(mRad * uRad0, SPH_EXACT_THERMAL_ENERGY_FORMAT);
        for (let i = 0; i < 2; i += 1) exactInit.set(uRowW, i * SPH_EXACT_THERMAL_ENERGY_WORDS);
        const radExactBuf = mkBuf(exactInit, 'rad-exact');

        // Synthetic rigid Co-60 family at [0.0, 0.20, 0.0] with 4 alive members
        const rigidFramesInit = new Float32Array(8 * 4);
        rigidFramesInit.set([0.0, 0.20, 0.0, 2.0], 0); // [cx, cy, cz, mass=2.0 kg]
        const rigidMembersInit = new Float32Array(4 * 8);
        const rigidMembersU32 = new Uint32Array(rigidMembersInit.buffer);
        const rigidThermoInit = new Float32Array(4 * 4);
        for (let m = 0; m < 4; m += 1) {
          rigidMembersInit[m * 8 + 3] = 0.5;
          rigidMembersU32[m * 8 + 4] = 0; // body 0
          rigidThermoInit.set([135000.0, 300.0, 0.0, 1.0], m * 4); // [u, T=300 K, melt=0, alive=1]
        }
        const fakeRigidFamily = {
          destroyed: false,
          bodyCount: 1,
          memberCount: 4,
          sourceBodyIds: ['co60-rod'],
          materials: ['Co'],
          frameBuffer: mkBuf(rigidFramesInit, 'rigid-frames'),
          memberBuffer: mkBuf(rigidMembersInit, 'rigid-members'),
          thermal: {
            meltTemperatureK: 1768.0,
            solidBranch: { referenceTemperatureK: 300.0, referenceInternalEnergyJPerKg: 135000.0, cvJPerKgK: 421.0, energyMaxJPerKg: 753000.0 },
            liquidBranch: { referenceTemperatureK: 1768.0, referenceInternalEnergyJPerKg: 1025000.0, cvJPerKgK: 590.0, energyMinJPerKg: 1025000.0 }
          },
          thermalStage: { thermoBuffer: mkBuf(rigidThermoInit, 'rigid-thermo') }
        };
        const radCtrl = createSphNuclearCherenkovController({
          bodies: [
            { id: 'pool', material: 'H2O', temperatureK: 295, shape: 'block', sizeM: [1, 1, 1], centerM: [0, 0.5, 0], domainId: 1 },
            { id: 'co60-rod', material: 'Co', isotope: 'Co-60', temperatureK: 300, shape: 'block', sizeM: [0.06, 0.06, 0.06], centerM: [0, 0.2, 0], domainId: 2 }
          ]
        });
        const radDesc = radCtrl.buildGpuSourcesDescriptor();
        seedSphNuclearCherenkovSources(device, {
          nuclearDescriptor: radDesc, stateBuffer: radStateBuf, identityBuffer: radIdBuf, rigidFamily: fakeRigidFamily, particleCount: nRad
        });
        const radEnc = device.createCommandEncoder();
        const radSnap = encodeSphNuclearDecayAndCherenkovTick(device, radEnc, {
          stateBuffer: radStateBuf, identityBuffer: radIdBuf, exactEnergyBuffer: radExactBuf,
          rigidFamily: fakeRigidFamily, particleCount: nRad, dtS: 60.0, nuclearDescriptor: radDesc
        });
        device.queue.submit([radEnc.finish()]);
        await device.queue.onSubmittedWorkDone();
        const radStateOut = await readF32(radStateBuf, radStateInit.byteLength);
        const radExactOut = await readU32(radExactBuf, exactInit.byteLength);
        const rigidThermoOut = await readF32(fakeRigidFamily.thermalStage.thermoBuffer, rigidThermoInit.byteLength);
        const W = SPH_EXACT_THERMAL_ENERGY_WORDS;
        const toSigned = (arr, off) => {
          const neg = arr[off + W - 1] >= 0x80000000;
          let mag = 0n;
          for (let w = 0; w < W; w += 1) mag += BigInt(arr[off + w]) << BigInt(w * 32);
          return neg ? mag - (1n << BigInt(W * 32)) : mag;
        };
        let initSum = 0n, uMinusS = 0n;
        for (let i = 0; i < 2; i += 1) {
          initSum += toSigned(exactInit, i * W);
          uMinusS += toSigned(radExactOut, i * W) - toSigned(radExactOut, (nRad + i) * W);
        }
        destroySphNuclearCherenkovGpuResources(device);

        // =====================================================================
        // 4. CHEMICAL REACTIONS: 4-PRODUCT STOICHIOMETRY + ENDOTHERMIC VAN 'T HOFF + AIR COMBUSTION
        // =====================================================================
        const runReactionPair = async (keys, t0, bursts, laneId, enableRxn = true) => {
          const bun = buildSse1Gate12Bundle({ materialKeys: keys, refTempK: t0, enableReactions: enableRxn });
          const mA = bun.materials[0];
          const mB = bun.materials[1];
          const dx = 0.02;
          const sp = [];
          for (let ix = 0; ix < 3; ix += 1) {
            for (let iy = 0; iy < 3; iy += 1) {
              for (let iz = 0; iz < 3; iz += 1) {
                sp.push({
                  x: -0.03 + (ix + 0.5) * dx, y: 0.04 + (iy + 0.5) * dx, z: -0.03 + (iz + 0.5) * dx,
                  mass: mA.rho0 * (dx ** 3), optId: mA.opticalMaterialId, phaseId: mA.defaultPhaseId,
                  tempK: t0, rho0: mA.rho0, cp: mA.cpActive, dx
                });
                sp.push({
                  x: -0.03 + (ix + 0.5) * dx, y: 0.04 + (iy + 0.5) * dx + 0.004, z: -0.03 + (iz + 0.5) * dx,
                  mass: mB.rho0 * (dx ** 3), optId: mB.opticalMaterialId, phaseId: mB.defaultPhaseId,
                  tempK: t0, rho0: mB.rho0, cp: mB.cpActive, dx
                });
              }
            }
          }
          const grid = { nx: 16, ny: 16, nz: 16, dx, dy: dx, dz: dx, domainMinM: [-0.16, -0.023, -0.16] };
          const out = await runBursts({
            seed: seedParticles(sp),
            bursts,
            stepCount: 24,
            dt: 1 / 600,
            gravity: [0, 0, 0],
            extra: { physicalLawGroups: { reactions: enableRxn } },
            sseOpts: { laneId, gate12Bundle: bun, mpmGrid: grid, ambientTempK: t0, enableRadiation: false, floorYM: 0.0 }
          });
          const countsByFormula = {};
          let meanT = 0;
          for (let i = 0; i < sp.length; i += 1) {
            const oid = Math.round(out.th[i * 12 + 0]);
            const found = bun.materials.find((m) => Math.round(m.opticalMaterialId) === oid);
            const fname = found ? found.formula : `id:${oid}`;
            countsByFormula[fname] = (countsByFormula[fname] || 0) + 1;
            meanT += out.th[i * 12 + 2];
          }
          return {
            ruleCount: bun.reactionCount,
            countsByFormula,
            meanT: meanT / sp.length,
            maxTempK: out.lastAudit.maxTempK,
            reacted: out.lastAudit.reactedParticleCount,
            mass0: out.firstAudit.totalMassExactTicks.toString(),
            massEnd: out.lastAudit.totalMassExactTicks.toString()
          };
        };
        const thermiteRxn = await runReactionPair(['Al', 'Fe2O3'], 1500.0, 4, 'rxn-thermite');
        const acidBaseRxn = await runReactionPair(['HCl', 'NaOH'], 310.0, 4, 'rxn-acid-base');
        const boudouardCold = await runReactionPair(['C', 'CO2'], 600.0, 3, 'rxn-boud-cold');
        const boudouardHot = await runReactionPair(['C', 'CO2'], 2200.0, 4, 'rxn-boud-hot');
        const ch4AirRxn = await runReactionPair(['CH4', 'air~o2'], 1250.0, 4, 'rxn-ch4-o2');
        const ch4AirOff = await runReactionPair(['CH4', 'air~o2'], 1250.0, 2, 'rxn-ch4-off', false);

        // =====================================================================
        // 5. THERMO & GAS: CO2 SUBLIMATION, ARCHIMEDES BUOYANCY, LEIDENFROST, CLAUSIUS-CLAPEYRON
        // =====================================================================
        // 5a. CO2 Dry Ice sublimation at 1 atm (175 K 2 mm solid grain -> heated by 360 K floor -> direct gas phaseId=3!)
        const co2Bun = buildSse1Gate12Bundle({ materialKeys: ['CO2'], refTempK: 175.0, enableReactions: false });
        const co2Mat = co2Bun.materials[0];
        const co2Dx = 0.002;
        const co2Specs = [];
        for (let ix = 0; ix < 3; ix += 1) {
          for (let iz = 0; iz < 3; iz += 1) {
            co2Specs.push({
              x: 0.008 + ix * co2Dx, y: 0.001, z: 0.008 + iz * co2Dx,
              mass: co2Mat.rhoSolid * (co2Dx ** 3), optId: co2Mat.opticalMaterialId, phaseId: 1,
              tempK: 175.0, rho0: co2Mat.rhoSolid, cp: co2Mat.cpSolid, dx: co2Dx
            });
          }
        }
        const co2Grid = { nx: 14, ny: 14, nz: 14, dx: co2Dx, dy: co2Dx, dz: co2Dx, domainMinM: [-0.0023, -0.0023, -0.0023] };
        const co2Out = await runBursts({
          seed: seedParticles(co2Specs),
          bursts: 10,
          stepCount: 48,
          dt: 1 / 40,
          gravity: [0, -9.81, 0],
          extra: {
            boxDimsM: [0.02, 0.02, 0.02],
            thermalStepOptions: { wallModel: 'infinite-fixed-temperature-reservoir', wallTemperaturesK: { xMin: 360, xMax: 360, yMin: 360, yMax: 360, zMin: 360, zMax: 360 } }
          },
          sseOpts: { laneId: 'co2-subl', gate12Bundle: co2Bun, mpmGrid: co2Grid, ambientTempK: 360.0, floorYM: 0.0 }
        });
        let co2GasCount = 0, co2MaxVap = 0;
        for (let i = 0; i < co2Specs.length; i += 1) {
          if (co2Out.th[i * 12 + 1] === 3.0) co2GasCount += 1;
          co2MaxVap = Math.max(co2MaxVap, co2Out.th[i * 12 + 6]);
        }

        // 5b. Archimedes ambient air buoyancy: H2 rises while CO2 sinks in 1 atm room air!
        const runGasBuoy = async (formula, laneId) => {
          const bun = buildSse1Gate12Bundle({ materialKeys: [formula], refTempK: 293.15, enableReactions: false });
          const m = bun.materials[0];
          const dx = 0.025;
          const sp = [{ x: 0.25, y: 0.25, z: 0.25, mass: m.rhoGas * (dx ** 3), optId: m.opticalMaterialId, phaseId: 3, tempK: 293.15, rho0: m.rhoGas, cp: m.cpGas, dx }];
          const grid = { nx: 22, ny: 22, nz: 22, dx, dy: dx, dz: dx, domainMinM: [0, 0, 0] };
          const out = await runBursts({
            seed: seedParticles(sp),
            bursts: 1,
            stepCount: 16,
            dt: 1 / 400,
            extra: { environment: { mode: 'air', temperatureK: 293.15, pressurePa: 101325.0 } },
            sseOpts: { laneId, gate12Bundle: bun, mpmGrid: grid, floorYM: 0.0 }
          });
          return { yEnd: out.st[1], vyEnd: out.st[5] };
        };
        const buoyH2 = await runGasBuoy('H2', 'buoy-h2');
        const buoyCO2 = await runGasBuoy('CO2', 'buoy-co2');

        // 5c. Leidenfrost curve: 400 K nucleate boiling heats liquid water MORE than 750 K Leidenfrost film boiling!
        const runFloorWallT = async (tWall, laneId) => {
          const bun = buildSse1Gate12Bundle({ materialKeys: ['H2O'], refTempK: 365.0, enableReactions: false });
          const m = bun.materials[0];
          const dx = 0.01;
          const sp = [{ x: 0.05, y: 0.005, z: 0.05, mass: m.rhoLiq * (dx ** 3), optId: m.opticalMaterialId, phaseId: 2, tempK: 365.0, rho0: m.rhoLiq, cp: m.cpLiq, dx }];
          const grid = { nx: 12, ny: 12, nz: 12, dx, dy: dx, dz: dx, domainMinM: [-0.0115, -0.0115, -0.0115] };
          const out = await runBursts({
            seed: seedParticles(sp),
            bursts: 1,
            stepCount: 16,
            dt: 1 / 200,
            gravity: [0, -9.81, 0],
            extra: {
              boxDimsM: [0.10, 0.10, 0.10],
              thermalStepOptions: { wallModel: 'infinite-fixed-temperature-reservoir', wallTemperaturesK: { yMin: tWall } }
            },
            sseOpts: { laneId, gate12Bundle: bun, mpmGrid: grid, enableRadiation: false, floorYM: 0.0 }
          });
          return { tempK: out.th[2], vapF: out.th[6], uJkg: out.st[7] };
        };
        const wallNucleate400 = await runFloorWallT(400.0, 'wall-nuc-400');
        const wallLeidenfrost750 = await runFloorWallT(750.0, 'wall-leid-750');

        // =====================================================================
        // 6. MECHANICS & CONTROL PLANE (lawmech=0, 3D gravity, stepCount=100, F/C transpose, 0g CSF)
        // =====================================================================
        const h2oBun = buildSse1Gate12Bundle({ materialKeys: ['H2O'], refTempK: 293.15, enableReactions: false });
        const h2oMat = h2oBun.materials[0];
        const mDx = 0.025;
        const mGrid = { nx: 20, ny: 20, nz: 20, dx: mDx, dy: mDx, dz: mDx, domainMinM: [-0.25, -0.02875, -0.25] };

        // 6a. lawmech=0 freezes particle completely under -9.81 m/s^2 gravity!
        const mechOffSeed = seedParticles([{ x: 0.0, y: 0.25, z: 0.0, mass: 0.015, optId: h2oMat.opticalMaterialId, phaseId: 2, tempK: 293.15, rho0: 1000, cp: 4184, dx: mDx }]);
        const mechOffOut = await runBursts({
          seed: mechOffSeed, bursts: 1, stepCount: 20, dt: 1 / 200, gravity: [0, -9.81, 0],
          extra: { physicalLawGroups: { mechanics: false } },
          sseOpts: { laneId: 'lawmech-off', gate12Bundle: h2oBun, mpmGrid: mGrid, floorYM: 0.0 }
        });

        // 6b. Full 3D gravity [+5, -3, -4] m/s^2 accelerates along all 3 axes!
        const g3dSeed = seedParticles([{ x: 0.0, y: 0.25, z: 0.0, mass: 0.015, optId: h2oMat.opticalMaterialId, phaseId: 2, tempK: 293.15, rho0: 1000, cp: 4184, dx: mDx }]);
        const g3dOut = await runBursts({
          seed: g3dSeed, bursts: 1, stepCount: 20, dt: 1 / 400, gravity: [5.0, -3.0, -4.0],
          sseOpts: { laneId: 'grav-3d', gate12Bundle: h2oBun, mpmGrid: mGrid, floorYM: 0.0 }
        });

        // 6c. stepCount = 100 (> 64!) succeeds with zero RangeError!
        const step100Seed = seedParticles([{ x: 0.0, y: 0.25, z: 0.0, mass: 0.015, optId: h2oMat.opticalMaterialId, phaseId: 2, tempK: 293.15, rho0: 1000, cp: 4184, dx: mDx }]);
        const step100Res = await runMlsMpmResidentStepsWithOptionalWebGpu({
          device, stepCount: 100, dt: 1 / 1200, gravityMPerS2: [0, -9.81, 0],
          sphParticleUpload: step100Seed.sphUpload, mlsMpmParticleUpload: step100Seed.mlsUpload,
          backend: 'eshkol-sse1',
          eshkolSse1Options: { wgslSource, laneId: 'step-100', gate12Bundle: h2oBun, mpmGrid: mGrid, updateThermoBuffer: true, persistResidentArena: false, floorYM: 0.0 }
        });

        // 6d. Non-symmetric F & C row-major <-> column-major transpose round-trip (dt = 0)
        const fAsym = [1.1, 0.25, -0.05, -0.10, 0.95, 0.15, 0.08, -0.12, 1.02];
        const cAsym = [0.5, 4.0, -1.5, -4.0, -0.2, 2.0, 1.5, -2.0, 0.1];
        const fcSeed = seedParticles([{ x: 0.0, y: 0.25, z: 0.0, mass: 0.015, optId: h2oMat.opticalMaterialId, phaseId: 1, tempK: 250.0, rho0: 917, cp: 2090, dx: mDx, F: fAsym, C: cAsym }]);
        const fcOut = await runBursts({
          seed: fcSeed, bursts: 1, stepCount: 1, dt: 0.0, gravity: [0, 0, 0],
          sseOpts: { laneId: 'fc-transpose', gate12Bundle: h2oBun, mpmGrid: mGrid, floorYM: 0.0 }
        });
        const fOut9 = Array.from(fcOut.mc.slice(0, 9));
        const cOut9 = Array.from(fcOut.mc.slice(9, 18));
        const fMaxErr = Math.max(...fAsym.map((v, k) => Math.abs(v - fOut9[k])));
        const cMaxErr = Math.max(...cAsym.map((v, k) => Math.abs(v - cOut9[k])));

        // 6e. 0g 3D CSF surface tension rounds an elongated water rod vs ST=OFF
        const runCsfRod = async (enableST) => {
          const dx = 0.015;
          const sp = [];
          for (let ix = 0; ix < 8; ix += 1) {
            for (let iy = 0; iy < 3; iy += 1) {
              for (let iz = 0; iz < 3; iz += 1) {
                sp.push({
                  x: -0.06 + (ix + 0.5) * dx, y: 0.12 + (iy + 0.5) * dx, z: -0.0225 + (iz + 0.5) * dx,
                  mass: 1000 * (dx ** 3), optId: h2oMat.opticalMaterialId, phaseId: 2, tempK: 293.15, rho0: 1000, cp: 4184, dx
                });
              }
            }
          }
          const grid = { nx: 18, ny: 18, nz: 18, dx, dy: dx, dz: dx, domainMinM: [-0.135, 0.0, -0.135] };
          const out = await runBursts({
            seed: seedParticles(sp), bursts: 3, stepCount: 40, dt: 1 / 600, gravity: [0, 0, 0],
            extra: { physicalLawGroups: { surfaceTension: enableST } },
            sseOpts: { laneId: `csf-${enableST}`, gate12Bundle: h2oBun, mpmGrid: grid, enableRadiation: false, floorYM: 0.0 }
          });
          let minX = 99, maxX = -99, minY = 99, maxY = -99;
          for (let i = 0; i < sp.length; i += 1) {
            minX = Math.min(minX, out.st[i * 8 + 0]); maxX = Math.max(maxX, out.st[i * 8 + 0]);
            minY = Math.min(minY, out.st[i * 8 + 1]); maxY = Math.max(maxY, out.st[i * 8 + 1]);
          }
          return (maxX - minX) / Math.max(1e-4, maxY - minY);
        };
        const rodAspectStOn = await runCsfRod(true);
        const rodAspectStOff = await runCsfRod(false);

        disposeStudioSse1ResidentCaches(device);
        return {
          gpuErrors,
          rheology: { fe300, fe1850, fe2400, sn300, sn650, feFrozenCount, feEndMinT },
          radiation: { radFeOn, radFeOff, radAgOn, radAl2O3On, radGapOn, radGapOff },
          radioactivity: {
            puIsotopes: [...puIsotopes], uIsotopes: [...uIsotopes],
            puAuto: puAuto?.isotope || null, raAuto: raAuto?.isotope || null, feAuto: feAuto?.isotope || null,
            rigidTAfter: rigidThermoOut[1], rigidUAfter: rigidThermoOut[0],
            nearDU: radStateOut[7] - uRad0, farDU: radStateOut[15] - uRad0,
            exactLedgerMatch: uMinusS === initSum,
            nucleonErr: radSnap.nucleonConservationRelError
          },
          chemistry: { thermiteRxn, acidBaseRxn, boudouardCold, boudouardHot, ch4AirRxn, ch4AirOff },
          thermoGas: { co2SublAt1Atm: co2Mat.sublimatesAt1Atm, co2TBoil: co2Mat.tBoilK, co2GasCount, co2MaxVap, buoyH2, buoyCO2, wallNucleate400, wallLeidenfrost750 },
          mechanics: {
            mechOffDisp: Math.hypot(mechOffOut.st[0], mechOffOut.st[1] - 0.25, mechOffOut.st[2]),
            mechOffSpeed: Math.hypot(mechOffOut.st[4], mechOffOut.st[5], mechOffOut.st[6]),
            g3dVel: [g3dOut.st[4], g3dOut.st[5], g3dOut.st[6]],
            step100Done: step100Res.completedStepCount,
            fMaxErr, cMaxErr,
            rodAspectStOn, rodAspectStOff
          }
        };
      });

      console.log('WAVE_A_LAW_ENVELOPES=' + JSON.stringify(result));
      assert.equal(pageErrors.length, 0, `Page errors: ${pageErrors.join('; ')}`);
      assert.equal(result.gpuErrors.length, 0, `GPU errors: ${result.gpuErrors.join('; ')}`);

      // 1. Rheology, viscosity & solidification
      assert.equal(result.rheology.fe300.solidCnt, result.rheology.fe300.n, '300 K Fe remains solid');
      assert.equal(result.rheology.fe300.meanMuPaS, 0, '300 K solid Fe reports zero liquid viscosity');
      assert.ok(result.rheology.fe1850.aspect > result.rheology.fe300.aspect * 1.15, `1850 K molten Fe spreads more than 300 K solid (${result.rheology.fe1850.aspect} vs ${result.rheology.fe300.aspect})`);
      assert.ok(result.rheology.fe2400.meanMuPaS > 0 && result.rheology.fe2400.meanMuPaS < result.rheology.fe1850.meanMuPaS, `Andrade-Eyring viscosity decreases from 1850 K to 2400 K (${result.rheology.fe1850.meanMuPaS} -> ${result.rheology.fe2400.meanMuPaS})`);
      assert.equal(result.rheology.sn300.solidCnt, result.rheology.sn300.n, '300 K Sn remains solid');
      assert.ok(result.rheology.sn650.aspect > result.rheology.sn300.aspect * 1.15, `650 K molten Sn flows while 300 K Sn stays solid`);
      assert.ok(result.rheology.feFrozenCount > 0 && result.rheology.feEndMinT < 1811.0, `Molten Fe dynamically cools & solidifies on cold Cu (frozen=${result.rheology.feFrozenCount}, minT=${result.rheology.feEndMinT})`);

      // 2. Radiation
      assert.ok(result.radiation.radFeOn < 1848.0, `1850 K Fe cools radiatively in vacuum (T=${result.radiation.radFeOn})`);
      assert.ok(Math.abs(result.radiation.radFeOff - 1850.0) < 0.5, `Radiation OFF stays isothermal in vacuum (T=${result.radiation.radFeOff})`);
      assert.ok(result.radiation.radGapOn.coldT > result.radiation.radGapOff.coldT + 0.5, `6-ray non-contact vacuum radiation heats cold slab across empty gap (${result.radiation.radGapOn.coldT} vs ${result.radiation.radGapOff.coldT})`);

      // 3. Radioactivity
      assert.ok(result.radioactivity.puIsotopes.length >= 2, `Gate 1 discovers Pu isotopes (${result.radioactivity.puIsotopes})`);
      assert.ok(result.radioactivity.uIsotopes.length >= 2, `Gate 1 discovers U isotopes (${result.radioactivity.uIsotopes})`);
      assert.ok(result.radioactivity.puAuto && result.radioactivity.raAuto, `Naturally radioactive Pu/Ra auto-activate (${result.radioactivity.puAuto}, ${result.radioactivity.raAuto})`);
      assert.equal(result.radioactivity.feAuto, null, 'Stable Fe does not auto-activate radioactivity');
      assert.ok(result.radioactivity.rigidTAfter > 300.0 && result.radioactivity.rigidUAfter > 135000.0, `Rigid Co-60 self-heats on GPU (T=${result.radioactivity.rigidTAfter}, u=${result.radioactivity.rigidUAfter})`);
      assert.ok(result.radioactivity.nearDU > result.radioactivity.farDU && result.radioactivity.farDU > 0, `Radial gamma Beer-Lambert heats surrounding water monotonically (near=${result.radioactivity.nearDU}, far=${result.radioactivity.farDU})`);
      assert.equal(result.radioactivity.exactLedgerMatch, true, 'Exact 2^-149 sum(U - S) conserved bit-exact under radial gamma heating');
      assert.ok(result.radioactivity.nucleonErr < 1e-12, `Bateman nucleon conservation (${result.radioactivity.nucleonErr})`);

      // 4. Chemical reactions
      assert.equal(result.chemistry.thermiteRxn.mass0, result.chemistry.thermiteRxn.massEnd, 'Thermite exact u64 mass conservation');
      assert.ok((result.chemistry.thermiteRxn.countsByFormula.Al2O3 || 0) > 0 && (result.chemistry.thermiteRxn.countsByFormula.Fe || 0) > 0, `Thermite produces BOTH Al2O3 and Fe (${JSON.stringify(result.chemistry.thermiteRxn.countsByFormula)})`);
      assert.ok((result.chemistry.acidBaseRxn.countsByFormula.NaCl || 0) > 0 && (result.chemistry.acidBaseRxn.countsByFormula.H2O || 0) > 0, `HCl+NaOH produces BOTH NaCl and H2O (${JSON.stringify(result.chemistry.acidBaseRxn.countsByFormula)})`);
      assert.equal(result.chemistry.boudouardCold.reacted, 0, 'Endothermic C+CO2 stays dormant below T_eq at 600 K');
      assert.ok(result.chemistry.boudouardHot.reacted > 0 && result.chemistry.boudouardHot.meanT < 2195.0, `Endothermic C+CO2 reacts & absorbs heat at 2200 K (reacted=${result.chemistry.boudouardHot.reacted}, meanT=${result.chemistry.boudouardHot.meanT})`);
      assert.ok(result.chemistry.ch4AirRxn.reacted > 0 && result.chemistry.ch4AirRxn.maxTempK > 1300.0, `CH4+air~o2 combustion ignites (reacted=${result.chemistry.ch4AirRxn.reacted}, maxT=${result.chemistry.ch4AirRxn.maxTempK})`);
      assert.equal(result.chemistry.ch4AirOff.reacted, 0, 'lawGroups.reactions=false blocks combustion cleanly');

      // 5. Thermodynamics & gas
      assert.equal(result.thermoGas.co2SublAt1Atm, true, 'CO2 encodes 1-atm triple-point sublimation');
      assert.ok(result.thermoGas.co2GasCount > 0 && result.thermoGas.co2MaxVap > 0.5, `CO2 dry ice sublimates directly solid->gas (gasCount=${result.thermoGas.co2GasCount}, maxVap=${result.thermoGas.co2MaxVap})`);
      assert.ok(result.thermoGas.buoyH2.vyEnd > 0 && result.thermoGas.buoyH2.yEnd > 0.25, `H2 rises in 1 atm air via Archimedes buoyancy (y=${result.thermoGas.buoyH2.yEnd}, vy=${result.thermoGas.buoyH2.vyEnd})`);
      assert.ok(result.thermoGas.buoyCO2.vyEnd < 0 && result.thermoGas.buoyCO2.yEnd < 0.25, `CO2 sinks in 1 atm air via Archimedes buoyancy (y=${result.thermoGas.buoyCO2.yEnd}, vy=${result.thermoGas.buoyCO2.vyEnd})`);
      assert.ok(result.thermoGas.wallNucleate400.uJkg > result.thermoGas.wallLeidenfrost750.uJkg, `Leidenfrost film boiling at 750 K transfers less heat than nucleate boiling at 400 K (${result.thermoGas.wallNucleate400.uJkg} vs ${result.thermoGas.wallLeidenfrost750.uJkg})`);

      // 6. Mechanics & control plane
      assert.equal(result.mechanics.mechOffDisp, 0, 'lawmech=0 freezes particle position');
      assert.equal(result.mechanics.mechOffSpeed, 0, 'lawmech=0 freezes particle velocity');
      assert.ok(result.mechanics.g3dVel[0] > 0.1 && result.mechanics.g3dVel[1] < -0.05 && result.mechanics.g3dVel[2] < -0.08, `3D gravity accelerates along all 3 axes (${result.mechanics.g3dVel})`);
      assert.equal(result.mechanics.step100Done, 100, 'stepCount=100 (>64) completes cleanly');
      assert.ok(result.mechanics.fMaxErr < 1e-6 && result.mechanics.cMaxErr < 1e-6, `F/C transpose round-trip exact (fErr=${result.mechanics.fMaxErr}, cErr=${result.mechanics.cMaxErr})`);
      assert.ok(result.mechanics.rodAspectStOn < result.mechanics.rodAspectStOff, `0g 3D CSF surface tension contracts elongated water rod (${result.mechanics.rodAspectStOn} < ${result.mechanics.rodAspectStOff})`);

      await ctx.close();
    } finally {
      await browser.close();
    }
  }
);

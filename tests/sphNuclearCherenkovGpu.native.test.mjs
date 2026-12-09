import assert from 'node:assert/strict';
import test from 'node:test';

const RUN_NATIVE = process.env.ULG_RUN_NATIVE_CHERENKOV === '1'
  || process.env.ULG_RUN_NATIVE_WEBGPU === '1';

test('GPU-native Cherenkov & Nuclear Decay: exact 2^-149 energy ledger sum(U-S), live off-center & multi-source centroid tracking, and 3D world-space dielectric volumetric rendering on real Vulkan GPU', {
  skip: !RUN_NATIVE && 'set ULG_RUN_NATIVE_CHERENKOV=1 or ULG_RUN_NATIVE_WEBGPU=1',
  timeout: 120000
}, async () => {
  const { chromium } = await import('@playwright/test');
  const browser = await chromium.launch({
    executablePath: '/usr/bin/google-chrome',
    headless: true,
    args: [
      '--ignore-certificate-errors',
      '--use-angle=vulkan',
      '--enable-features=Vulkan,UseSkiaRenderer',
      '--enable-unsafe-webgpu',
      '--ignore-gpu-blocklist',
      '--enable-webgpu-developer-features'
    ]
  });
  try {
    const page = await browser.newPage();
    const url = 'https://127.0.0.1:5173/__sph_nuclear_cherenkov_gpu_proof__';
    await page.route(url, (route) => route.fulfill({
      contentType: 'text/html',
      body: '<title>GPU-Native Nuclear & Volumetric Cherenkov Proof</title>'
    }));
    await page.goto(url);
    await page.waitForFunction(
      async () => Boolean(await navigator.gpu?.requestAdapter({ powerPreference: 'high-performance' })),
      null,
      { timeout: 10000, polling: 250 }
    );

    const result = await page.evaluate(async () => {
      const adapter = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' });
      const device = await adapter.requestDevice();
      const gpuErrors = [];
      device.addEventListener('uncapturederror', (e) => gpuErrors.push(String(e.error?.message || e.error)));

      const {
        seedSphNuclearCherenkovSources,
        encodeSphNuclearDecayAndCherenkovTick,
        latestSphNuclearCherenkovState,
        clearSphNuclearCherenkovState,
        nuclearCherenkovDescriptorSignature,
        createSphCherenkovVolumetricRenderer,
        destroySphNuclearCherenkovGpuResources
      } = await import('/src/runtime/sph/sphNuclearCherenkovGpu.js');
      const {
        SPH_EXACT_THERMAL_ENERGY_FORMAT,
        SPH_EXACT_THERMAL_ENERGY_WORDS,
        sphExactThermalEnergyRecordWords
      } = await import('/src/runtime/sph/sphExactThermalEnergyWgsl.js');
      const {
        encodeSphExactMass
      } = await import('/ulg-gpu-abi/src/sphExactMassInventory.js');
      const {
        WORKER_NATIVE_SURFACE_UNIFORM_BYTES
      } = await import('/src/services/workerOwnedNativeSurfaceMaterial.js');

      const readBuffer = async (srcBuf, byteLength) => {
        const staging = device.createBuffer({
          size: byteLength,
          usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ
        });
        const enc = device.createCommandEncoder();
        enc.copyBufferToBuffer(srcBuf, 0, staging, 0, byteLength);
        device.queue.submit([enc.finish()]);
        await staging.mapAsync(GPUMapMode.READ);
        const copy = new Uint8Array(staging.getMappedRange()).slice();
        staging.unmap();
        staging.destroy();
        return copy.buffer;
      };

      // --- Part 1: GPU decay heating + exact 2^-149 energy ledger + multi-source off-center centroid ---
      const N = 12;
      // Domain 1: dielectric particles (indices 0..3)
      // Domain 2: off-center Co-60 source A around (+0.45, +0.35, -0.25) (indices 4..7)
      // Domain 3: second Co-60 source B around (-0.42, +0.28, +0.30) (indices 8..11)
      const stateInit = new Float32Array(N * 8);
      const idInit = new Uint32Array(N);
      const pA = [
        [0.40, 0.30, -0.20], [0.50, 0.30, -0.20],
        [0.40, 0.40, -0.30], [0.50, 0.40, -0.30]
      ];
      const pB = [
        [-0.47, 0.23, 0.25], [-0.37, 0.23, 0.25],
        [-0.47, 0.33, 0.35], [-0.37, 0.33, 0.35]
      ];
      const massKg = 0.5;
      const u0 = 100000.0;
      for (let i = 0; i < N; i += 1) {
        const pos = i < 4 ? [0, 0.2, 0] : (i < 8 ? pA[i - 4] : pB[i - 8]);
        stateInit.set([pos[0], pos[1], pos[2], massKg, 0, 0, 0, u0], i * 8);
        idInit[i] = i < 4 ? 1 : (i < 8 ? 2 : 3);
      }
      const stateBuffer = device.createBuffer({
        size: stateInit.byteLength,
        usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST | GPUBufferUsage.COPY_SRC
      });
      device.queue.writeBuffer(stateBuffer, 0, stateInit);
      const identityBuffer = device.createBuffer({
        size: idInit.byteLength,
        usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST
      });
      device.queue.writeBuffer(identityBuffer, 0, idInit);

      const exactWordsTotal = sphExactThermalEnergyRecordWords(N);
      const exactInit = new Uint32Array(exactWordsTotal);
      const uRowWords = encodeSphExactMass(massKg * u0, SPH_EXACT_THERMAL_ENERGY_FORMAT);
      for (let i = 0; i < N; i += 1) {
        exactInit.set(uRowWords, i * SPH_EXACT_THERMAL_ENERGY_WORDS);
      }
      const exactEnergyBuffer = device.createBuffer({
        size: exactInit.byteLength,
        usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST | GPUBufferUsage.COPY_SRC
      });
      device.queue.writeBuffer(exactEnergyBuffer, 0, exactInit);

      const nuclearDescriptor = {
        medium: 'sio2-solid',
        refractiveIndex: 1.48,
        sources: [
          {
            bodyId: 'coA', domainId: 2, material: 'Co', materialId: 27,
            isotope: 'Co-60', daughterIsotope: 'Ni-60', mode: 'beta-minus',
            centerM: [0, 0, 0], radiusM: 0.08, massKg: 2.0,
            initialAtomCount: 2e22, lambdaPerS: 4.167e-9, qValueMeV: 2.823,
            localDepositionFraction: 0.55, secondaryElectronMeV: 0.96,
            beta: 0.937, attenuationRangeM: 0.22
          },
          {
            bodyId: 'coB', domainId: 3, material: 'Co', materialId: 27,
            isotope: 'Co-60', daughterIsotope: 'Ni-60', mode: 'beta-minus',
            centerM: [0, 0, 0], radiusM: 0.08, massKg: 2.0,
            initialAtomCount: 2e22, lambdaPerS: 4.167e-9, qValueMeV: 2.823,
            localDepositionFraction: 0.55, secondaryElectronMeV: 0.96,
            beta: 0.937, attenuationRangeM: 0.22
          }
        ]
      };

      // Dormant check first
      assertDormant: {
        const dormantEnc = device.createCommandEncoder();
        const dormantRes = encodeSphNuclearDecayAndCherenkovTick(device, dormantEnc, {
          stateBuffer, identityBuffer, exactEnergyBuffer, particleCount: N, dtS: 1.0,
          nuclearDescriptor: { sources: [] }
        });
        device.queue.submit([dormantEnc.finish()]);
        if (dormantRes !== null) throw new Error('Dormant nuclear tick must return null');
      }

      seedSphNuclearCherenkovSources(device, {
        nuclearDescriptor, stateBuffer, identityBuffer, particleCount: N
      });
      const enc = device.createCommandEncoder();
      const tickSnap = encodeSphNuclearDecayAndCherenkovTick(device, enc, {
        stateBuffer, identityBuffer, exactEnergyBuffer, particleCount: N,
        dtS: 3600.0, nuclearDescriptor
      });
      device.queue.submit([enc.finish()]);
      await device.queue.onSubmittedWorkDone();

      const stateAfter = new Float32Array(await readBuffer(stateBuffer, stateInit.byteLength));
      const exactAfter = new Uint32Array(await readBuffer(exactEnergyBuffer, exactInit.byteLength));
      const gpuState = latestSphNuclearCherenkovState(device);
      const sourcesBuf = new Float32Array(await readBuffer(gpuState.cherenkovSourcesBuffer, (1 + 16 * 2) * 16));

      // Check bit-exact sum(U - S) invariant on exact 2^-149 ledger!
      const W = SPH_EXACT_THERMAL_ENERGY_WORDS;
      const toBigIntSigned = (arr, off) => {
        const sign = arr[off + W - 1] >= 0x80000000;
        let mag = 0n;
        if (!sign) {
          for (let w = 0; w < W; w += 1) mag += BigInt(arr[off + w]) << BigInt(w * 32);
          return mag;
        }
        // two's complement
        const mod = 1n << BigInt(W * 32);
        for (let w = 0; w < W; w += 1) mag += BigInt(arr[off + w]) << BigInt(w * 32);
        return mag - mod;
      };
      let sumInitial = 0n;
      let sumUminusS = 0n;
      let sumS = 0n;
      for (let i = 0; i < N; i += 1) {
        sumInitial += toBigIntSigned(exactInit, i * W);
        const uVal = toBigIntSigned(exactAfter, i * W);
        const sVal = toBigIntSigned(exactAfter, (N + i) * W);
        sumUminusS += (uVal - sVal);
        sumS += sVal;
      }

      const centroidA = [sourcesBuf[4], sourcesBuf[5], sourcesBuf[6]];
      const centroidB = [sourcesBuf[12], sourcesBuf[13], sourcesBuf[14]];
      const dielectricUUnchanged = stateAfter[0 * 8 + 7] === u0;
      const coAHeated = stateAfter[4 * 8 + 7] > u0;
      const coBHeated = stateAfter[8 * 8 + 7] > u0;

      // --- Part 2: Real 3D Volumetric Cherenkov Shader Test (off-center dielectric vs opaque metal vs vacuum vs sub-threshold) ---
      // Render a dielectric slab spanning [-1, 1] x [-1, 1] x [-0.5, +0.5] in orthographic-like view
      // with ONE off-center source at (+0.55, 0.0, 0.0) in NDC-mapped right half of the frame!
      const Wpx = 64;
      const Hpx = 64;
      const colorTex = device.createTexture({
        size: [Wpx, Hpx],
        format: 'rgba8unorm',
        usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC
      });
      const depthTex = device.createTexture({
        size: [Wpx, Hpx],
        format: 'depth24plus',
        usage: GPUTextureUsage.RENDER_ATTACHMENT
      });
      const backDepthTex = device.createTexture({
        size: [Wpx, Hpx],
        format: 'depth32float',
        usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING
      });

      // Front face at z = +0.4, back face at z = -0.4 (camera at z = +2 looking toward -z)
      // Identity VP maps world x,y in [-1, 1] -> NDC x,y in [-1, 1], world z = +0.4 -> clip z = -0.4 (depth 0.3), z = -0.4 -> depth 0.7
      // Use diagonal VP = diag(1, 1, -1, 1) so +z is nearer (smaller depth)!
      const vp = new Float32Array([
        1, 0, 0, 0,
        0, 1, 0, 0,
        0, 0, -1, 0,
        0, 0, 0, 1
      ]);
      const invVp = new Float32Array(vp);

      // Front quad (2 CCW triangles at z = +0.4, facing +z)
      const frontVerts = new Float32Array([
        -0.9, -0.9, 0.4, 0,
         0.9, -0.9, 0.4, 0,
         0.9,  0.9, 0.4, 0,
        -0.9, -0.9, 0.4, 0,
         0.9,  0.9, 0.4, 0,
        -0.9,  0.9, 0.4, 0
      ]);
      const backVerts = new Float32Array([
        -0.9, -0.9, -0.4, 0,
         0.9,  0.9, -0.4, 0,
         0.9, -0.9, -0.4, 0,
        -0.9, -0.9, -0.4, 0,
        -0.9,  0.9, -0.4, 0,
         0.9,  0.9, -0.4, 0
      ]);
      const posBuf = device.createBuffer({ size: frontVerts.byteLength, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST });
      device.queue.writeBuffer(posBuf, 0, frontVerts);
      const backPosBuf = device.createBuffer({ size: backVerts.byteLength, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST });
      device.queue.writeBuffer(backPosBuf, 0, backVerts);
      const normBuf = device.createBuffer({ size: 6 * 4, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST });
      device.queue.writeBuffer(normBuf, 0, new Uint32Array(6).fill(0x80008000));
      const indirectBuf = device.createBuffer({ size: 16, usage: GPUBufferUsage.INDIRECT | GPUBufferUsage.COPY_DST });
      device.queue.writeBuffer(indirectBuf, 0, new Uint32Array([6, 1, 0, 0]));

      // Populate backDepthTex at z = -0.4 -> ndc z = +0.4 -> clip.z*0.5 + 0.5 = 0.7
      const backShader = device.createShaderModule({
        code: `
          @group(0) @binding(0) var<storage, read> verts: array<vec4<f32>>;
          @vertex fn vs(@builtin(vertex_index) i: u32) -> @builtin(position) vec4<f32> {
            let p = verts[i].xyz;
            return vec4<f32>(p.x, p.y, (-p.z) * 0.5 + 0.5, 1.0);
          }
        `
      });
      const backPipe = device.createRenderPipeline({
        layout: 'auto',
        vertex: { module: backShader, entryPoint: 'vs' },
        primitive: { topology: 'triangle-list', cullMode: 'none' },
        depthStencil: { format: 'depth32float', depthWriteEnabled: true, depthCompare: 'less' }
      });
      const backBg = device.createBindGroup({
        layout: backPipe.getBindGroupLayout(0),
        entries: [{ binding: 0, resource: { buffer: backPosBuf } }]
      });

      const cameraUniformBuffer = device.createBuffer({
        size: WORKER_NATIVE_SURFACE_UNIFORM_BYTES,
        usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST
      });
      const makeCameraUniform = (materialId) => {
        const buf = new ArrayBuffer(WORKER_NATIVE_SURFACE_UNIFORM_BYTES);
        const f = new Float32Array(buf);
        const u = new Uint32Array(buf);
        f.set(vp, 0);
        u[16] = 6; // vertex_count
        u[17] = 4; // source_stride_floats
        u[18] = 0; // surface_index
        u[19] = 2; // triangle_count
        f[20] = materialId; // material_id
        f[21] = 2; // phase_id
        f[22] = 0; // optical_state_id
        f[51] = 1.5; // bounds_radius_m
        f[60] = 0.0; // cam x
        f[61] = 0.0; // cam y
        f[62] = 2.0; // cam z
        f.set(invVp, 64);
        return buf;
      };

      // Optical records:
      //   mat 10: fused silica glass dielectric (ior=1.48, transmission=0.95, metalness=0.0)
      //   mat 20: opaque metallic Co (ior=1.0, transmission=0.0, metalness=1.0)
      //   mat 30: vacuum / gas (ior=1.0, transmission=1.0, metalness=0.0)
      //   mat 40: dilute air dielectric (ior=1.0003, transmission=0.99, metalness=0.0) for Cauchy leakage check
      //   mat 50: corrupt NaN-IOR optical record for NaN fail-closed check
      const optRecs = new Float32Array(5 * 6 * 4);
      const writeOpt = (slot, matId, ior, transmission, metalness) => {
        const b = slot * 24;
        optRecs.set([matId, 2, 0, 0], b + 0); // row0: material_id, phase_id
        optRecs.set([0.9, 0.95, 1.0, metalness], b + 4); // row1: rgb, metalness
        optRecs.set([0.05, transmission, 0.04, ior], b + 8); // row2: roughness, transmission, f0, ior
        optRecs.set([0.92, 0.96, 0.99, 2.0], b + 12); // row3: attenuation_linear, attenuation_distance_m
        optRecs.set([0, 0, 0, 0], b + 16); // row4
        optRecs.set([0, 0, 0, 0], b + 20); // row5: blocked=0, state=0
      };
      writeOpt(0, 10, 1.48, 0.95, 0.0);
      writeOpt(1, 20, 1.0, 0.0, 1.0);
      writeOpt(2, 30, 1.0, 1.0, 0.0);
      writeOpt(3, 40, 1.0003, 0.99, 0.0);
      writeOpt(4, 50, Number.NaN, 0.95, 0.0);
      const opticalRecordsBuffer = device.createBuffer({
        size: optRecs.byteLength,
        usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST
      });
      device.queue.writeBuffer(opticalRecordsBuffer, 0, optRecs);

      // Indirect buffer with 2 rows: row 0 (offset 0) and row 1 (offset 16) to test drawIndirectOffsetBytes!
      const indirectMultiBuf = device.createBuffer({ size: 32, usage: GPUBufferUsage.INDIRECT | GPUBufferUsage.COPY_DST });
      device.queue.writeBuffer(indirectMultiBuf, 0, new Uint32Array([0, 0, 0, 0, 6, 1, 0, 0]));

      const renderer = createSphCherenkovVolumetricRenderer(device, {
        colorFormat: 'rgba8unorm',
        depthFormat: 'depth24plus'
      });

      const renderCase = async (materialId, betaVal, {
        bgClear = { r: 0, g: 0, b: 0, a: 1 },
        headerDisp = [0, 0, 0],
        srcPos = [0.55, 0.0, 0.0],
        nullNormals = false,
        useOffsetIndirect = false
      } = {}) => {
        const srcBuf = new Float32Array((1 + 16 * 2) * 4);
        srcBuf[0] = 1.0;
        srcBuf[1] = headerDisp[0];
        srcBuf[2] = headerDisp[1];
        srcBuf[3] = headerDisp[2];
        srcBuf.set([srcPos[0], srcPos[1], srcPos[2], 0.08], 4);
        srcBuf.set([betaVal, 0.25, 12.0, 1.0], 8);
        const testSourcesBuf = device.createBuffer({
          size: srcBuf.byteLength,
          usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST
        });
        device.queue.writeBuffer(testSourcesBuf, 0, srcBuf);
        device.queue.writeBuffer(cameraUniformBuffer, 0, makeCameraUniform(materialId));

        const rEnc = device.createCommandEncoder();
        const bp = rEnc.beginRenderPass({
          colorAttachments: [],
          depthStencilAttachment: {
            view: backDepthTex.createView(),
            depthClearValue: 1.0, depthLoadOp: 'clear', depthStoreOp: 'store'
          }
        });
        bp.setPipeline(backPipe);
        bp.setBindGroup(0, backBg);
        bp.draw(6);
        bp.end();

        const fp = rEnc.beginRenderPass({
          colorAttachments: [{
            view: colorTex.createView(),
            clearValue: bgClear, loadOp: 'clear', storeOp: 'store'
          }],
          depthStencilAttachment: {
            view: depthTex.createView(),
            depthClearValue: 1.0, depthLoadOp: 'clear', depthStoreOp: 'store'
          }
        });
        const drewOk = renderer.draw(fp, {
          compactPositionRowsBuffer: posBuf,
          compactNormalRowsBuffer: nullNormals ? null : normBuf,
          drawIndirectRowsBuffer: useOffsetIndirect ? indirectMultiBuf : indirectBuf,
          drawIndirectOffsetBytes: useOffsetIndirect ? 16 : 0,
          cameraUniformBuffer,
          opticalRecordsBuffer,
          backDepthView: backDepthTex.createView(),
          cherenkovSourcesBuffer: testSourcesBuf
        });
        fp.end();

        const readTex = device.createBuffer({
          size: Wpx * Hpx * 4,
          usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ
        });
        rEnc.copyTextureToBuffer({ texture: colorTex }, { buffer: readTex, bytesPerRow: Wpx * 4 }, [Wpx, Hpx]);
        device.queue.submit([rEnc.finish()]);
        await readTex.mapAsync(GPUMapMode.READ);
        const px = new Uint8Array(readTex.getMappedRange()).slice();
        readTex.unmap();
        readTex.destroy();
        testSourcesBuf.destroy();

        const sample = (x, y) => {
          const i = (y * Wpx + x) * 4;
          return [px[i], px[i + 1], px[i + 2]];
        };
        let nonZero = 0;
        let maxB = 0;
        for (let i = 0; i < px.length; i += 4) {
          if (px[i] > 0 || px[i + 1] > 0 || px[i + 2] > 0) nonZero += 1;
          if (px[i + 2] > maxB) maxB = px[i + 2];
        }
        return {
          drewOk,
          nonZero,
          maxB,
          atOffCenterSource: sample(50, 32),
          atScreenCenter: sample(32, 32),
          atOppositeSide: sample(14, 32)
        };
      };

      const silicaCo60 = await renderCase(10, 0.937); // SiO2 n=1.48, beta=0.937 > 1/1.48 -> active!
      const silicaCo60NullNormOffset = await renderCase(10, 0.937, { nullNormals: true, useOffsetIndirect: true });
      const silicaCo60Daylight = await renderCase(10, 0.937, { bgClear: { r: 0.82, g: 0.86, b: 0.91, a: 1 } });
      const silicaTritium = await renderCase(10, 0.14); // H-3 beta=0.14 < 1/1.48 -> 0 pixels!
      const metalCo60 = await renderCase(20, 0.937); // Opaque Co metal -> 0 pixels!
      const vacuumCo60 = await renderCase(30, 0.937); // Vacuum n=1.0 -> 0 pixels!
      const airCauchyLeak = await renderCase(40, 0.98, { headerDisp: [1.60, 1.62, 1.66] }); // Sub-threshold air with flint-glass header_disp -> 0 pixels!
      const nanOptCo60 = await renderCase(50, 0.937); // Corrupt NaN IOR -> 0 pixels!
      const nanPosCo60 = await renderCase(10, 0.937, { srcPos: [Number.NaN, 0.0, 0.0] }); // NaN source centroid -> 0 pixels!
      const negBetaCo60 = await renderCase(10, -0.937); // Negative beta -> 0 pixels!

      // Misaligned drawIndirectOffsetBytes must fail closed (return false without encoding an invalid GPU draw!)
      const dummyPass = { setPipeline() {}, setBindGroup() {}, drawIndirect() { throw new Error('must not draw misaligned offset'); } };
      const misalignedOk = renderer.draw(dummyPass, {
        compactPositionRowsBuffer: posBuf,
        compactNormalRowsBuffer: normBuf,
        drawIndirectRowsBuffer: indirectMultiBuf,
        drawIndirectOffsetBytes: 2,
        cameraUniformBuffer,
        opticalRecordsBuffer,
        backDepthView: backDepthTex.createView(),
        cherenkovSourcesBuffer: latestSphNuclearCherenkovState(device).cherenkovSourcesBuffer
      });

      // --- Part 3: Render-only seed (no stateBuffer) descriptorSignature persistence + same-length switch reset ---
      const renderOnlyDescA = {
        medium: 'h2o-liquid',
        refractiveIndex: 1.333,
        sources: [{
          bodyId: 'co-render-only', domainId: 2, material: 'Co', materialId: 27,
          isotope: 'Co-60', daughterIsotope: 'Ni-60', mode: 'beta-minus',
          centerM: [0.1, 0.5, -0.2], radiusM: 0.12, massKg: 10.0,
          initialAtomCount: 1e23, lambdaPerS: 4.167e-9, qValueMeV: 2.823,
          localDepositionFraction: 0.45, secondaryElectronMeV: 0.96,
          beta: 0.944, attenuationRangeM: 0.22
        }]
      };
      const renderOnlyDescB = {
        medium: 'ethanol-liquid',
        refractiveIndex: 1.361,
        sources: [{
          bodyId: 'cs-render-only', domainId: 2, material: 'Cs', materialId: 55,
          isotope: 'Cs-137', daughterIsotope: 'Ba-137', mode: 'beta-minus',
          centerM: [-0.3, 0.4, 0.2], radiusM: 0.10, massKg: 5.0,
          initialAtomCount: 2e22, lambdaPerS: 7.3e-10, qValueMeV: 1.175,
          localDepositionFraction: 0.0, secondaryElectronMeV: 0.51,
          beta: 0.86, attenuationRangeM: 0.14
        }]
      };
      seedSphNuclearCherenkovSources(device, { nuclearDescriptor: renderOnlyDescA });
      const sigAfterRenderOnlySeed = latestSphNuclearCherenkovState(device).descriptorSignature;
      const expectedSigA = nuclearCherenkovDescriptorSignature(renderOnlyDescA);
      // Same-length switch via tick must reset sources & medium cleanly and honor localDepositionFraction === 0
      const swEnc = device.createCommandEncoder();
      const swSnap = encodeSphNuclearDecayAndCherenkovTick(device, swEnc, {
        stateBuffer, identityBuffer, particleCount: N, dtS: 5.0, nuclearDescriptor: renderOnlyDescB
      });
      device.queue.submit([swEnc.finish()]);
      await device.queue.onSubmittedWorkDone();

      // --- Part 4: 100K-particle workgroup f32 centroid reduction + extreme translation (5000 m) + huge mass (3e12 kg) + micro-gram (1e-4 kg) ---
      const N100k = 100_000;
      const bigCount = N100k + 32;
      const bigState = new Float32Array(bigCount * 8);
      const bigId = new Uint32Array(bigCount);
      for (let i = 0; i < N100k; i += 1) {
        bigState.set([0.11, 1.07, 0.05, 0.0024, 0, 0, 0, 1e5], i * 8);
        bigId[i] = 4;
      }
      // 30 huge-mass particles (1e11 kg each = 3e12 kg) translated to x = +5000 m
      for (let i = 0; i < 30; i += 1) {
        bigState.set([5000.0, -2500.0, 1250.0, 1e11, 0, 0, 0, 1e5], (N100k + i) * 8);
        bigId[N100k + i] = 5;
      }
      // 1 micro-gram particle (1e-4 kg) in same tick
      bigState.set([0.33, 0.27, -0.19, 1e-4, 0, 0, 0, 1e5], (N100k + 30) * 8);
      bigId[N100k + 30] = 6;
      // 1 NaN-position particle on domain 4 (must be ignored safely without poisoning finite centroid!)
      bigState.set([Number.NaN, 0.0, 0.0, 0.0024, 0, 0, 0, 1e5], (N100k + 31) * 8);
      bigId[N100k + 31] = 4;

      const bigStateBuf = device.createBuffer({ size: bigState.byteLength, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST });
      device.queue.writeBuffer(bigStateBuf, 0, bigState);
      const bigIdBuf = device.createBuffer({ size: bigId.byteLength, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST });
      device.queue.writeBuffer(bigIdBuf, 0, bigId);
      const multiScaleDesc = {
        medium: 'sio2-solid',
        refractiveIndex: 1.48,
        sources: [
          {
            bodyId: 'hundred-k', domainId: 4, material: 'Co', materialId: 27,
            isotope: 'Co-60', daughterIsotope: 'Ni-60', mode: 'beta-minus',
            centerM: [0, 1.07, 0], radiusM: 0.15, massKg: 240.0,
            initialAtomCount: 2.4e26, lambdaPerS: 4.167e-9, qValueMeV: 2.823,
            localDepositionFraction: 0.45, secondaryElectronMeV: 0.96,
            beta: 0.944, attenuationRangeM: 0.22
          },
          {
            bodyId: 'giant-translated', domainId: 5, material: 'Co', materialId: 27,
            isotope: 'Co-60', daughterIsotope: 'Ni-60', mode: 'beta-minus',
            centerM: [0, 0, 0], radiusM: 1.0, massKg: 3e12,
            initialAtomCount: 3e37, lambdaPerS: 4.167e-9, qValueMeV: 2.823,
            localDepositionFraction: 0.45, secondaryElectronMeV: 0.96,
            beta: 0.944, attenuationRangeM: 0.22
          },
          {
            bodyId: 'micro-cs', domainId: 6, material: 'Cs', materialId: 55,
            isotope: 'Cs-137', daughterIsotope: 'Ba-137', mode: 'beta-minus',
            centerM: [0, 0, 0], radiusM: 0.02, massKg: 1e-4,
            initialAtomCount: 4e17, lambdaPerS: 7.3e-10, qValueMeV: 1.175,
            localDepositionFraction: 0.55, secondaryElectronMeV: 0.51,
            beta: 0.86, attenuationRangeM: 0.14
          }
        ]
      };
      const msEnc = device.createCommandEncoder();
      const msSnap = encodeSphNuclearDecayAndCherenkovTick(device, msEnc, {
        stateBuffer: bigStateBuf,
        identityBuffer: bigIdBuf,
        particleCount: bigCount,
        dtS: 10.0,
        nuclearDescriptor: multiScaleDesc
      });
      device.queue.submit([msEnc.finish()]);
      await device.queue.onSubmittedWorkDone();
      const msSourcesBuf = new Float32Array(
        await readBuffer(latestSphNuclearCherenkovState(device).cherenkovSourcesBuffer, (1 + 16 * 2) * 16)
      );
      const hundredKCentroid = [msSourcesBuf[4], msSourcesBuf[5], msSourcesBuf[6]];
      const giantCentroid = [msSourcesBuf[12], msSourcesBuf[13], msSourcesBuf[14]];
      const microCentroid = [msSourcesBuf[20], msSourcesBuf[21], msSourcesBuf[22]];
      bigStateBuf.destroy();
      bigIdBuf.destroy();

      // --- Part 4b: f32 atomic centroid overflow (both cross-WG and single-particle pos*m) MUST fail closed (active_flag == 0.0) ---
      const ovfCount = 128; // 2 workgroups of 64 threads
      const ovfState = new Float32Array(ovfCount * 8);
      const ovfId = new Uint32Array(ovfCount);
      // Source 0 (domainId 8): 1 particle in WG 0 and 1 particle in WG 1 each with m=1e25 kg at x=2e13 m -> sum_mom.x = 4e38 (cross-WG f32 overflow!)
      ovfState.set([2e13, 0, 0, 1e25, 0, 0, 0, 1e5], 0 * 8);
      ovfId[0] = 8;
      ovfState.set([2e13, 0, 0, 1e25, 0, 0, 0, 1e5], 64 * 8);
      ovfId[64] = 8;
      // Source 1 (domainId 9): 1 normal particle at (0,0,0, m=1) + 1 finite particle at (4e13,0,0, m=1e25) whose pos*m overflows f32!
      ovfState.set([0, 0, 0, 1.0, 0, 0, 0, 1e5], 1 * 8);
      ovfId[1] = 9;
      ovfState.set([4e13, 0, 0, 1e25, 0, 0, 0, 1e5], 2 * 8);
      ovfId[2] = 9;
      const ovfStateBuf = device.createBuffer({ size: ovfState.byteLength, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST });
      device.queue.writeBuffer(ovfStateBuf, 0, ovfState);
      const ovfIdBuf = device.createBuffer({ size: ovfId.byteLength, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST });
      device.queue.writeBuffer(ovfIdBuf, 0, ovfId);
      const ovfDesc = {
        medium: 'sio2-solid',
        refractiveIndex: 1.48,
        sources: [
          {
            bodyId: 'ovf-co', domainId: 8, material: 'Co', materialId: 27,
            isotope: 'Co-60', daughterIsotope: 'Ni-60', mode: 'beta-minus',
            centerM: [0, 0, 0], radiusM: 1.0, massKg: 2e25,
            initialAtomCount: 1e22, lambdaPerS: 4.167e-9, qValueMeV: 2.823,
            localDepositionFraction: null, // null must default to 0.5 (not 0!)
            secondaryElectronMeV: 0.96, beta: 0.944, attenuationRangeM: 0.22
          },
          {
            bodyId: 'single-ovf-co', domainId: 9, material: 'Co', materialId: 27,
            isotope: 'Co-60', daughterIsotope: 'Ni-60', mode: 'beta-minus',
            centerM: [0, 0, 0], radiusM: 1.0, massKg: 1e25,
            initialAtomCount: 1e22, lambdaPerS: 4.167e-9, qValueMeV: 2.823,
            localDepositionFraction: '   ', // whitespace must default to 0.5 (not 0!)
            secondaryElectronMeV: 0.96, beta: 0.944, attenuationRangeM: 0.22
          }
        ]
      };
      const ovfEnc = device.createCommandEncoder();
      const ovfSnap = encodeSphNuclearDecayAndCherenkovTick(device, ovfEnc, {
        stateBuffer: ovfStateBuf, identityBuffer: ovfIdBuf, particleCount: ovfCount,
        dtS: 10.0, nuclearDescriptor: ovfDesc
      });
      device.queue.submit([ovfEnc.finish()]);
      await device.queue.onSubmittedWorkDone();
      const ovfSourcesBuf = new Float32Array(
        await readBuffer(latestSphNuclearCherenkovState(device).cherenkovSourcesBuffer, (1 + 16 * 2) * 16)
      );
      const ovfActiveFlag = ovfSourcesBuf[11]; // phys.w of source 0
      const singleOvfActiveFlag = ovfSourcesBuf[19]; // phys.w of source 1
      const ovfDepositedJ = ovfSnap.totalDepositedThermalEnergyJ;
      ovfStateBuf.destroy();
      ovfIdBuf.destroy();

      // --- Part 5: Exact 2^-149 mechanics_heat_packet preservation (unbooked vel_u.w heat must NOT be erased!) ---
      const mhState = new Float32Array(8);
      const mhU0 = 100000.0;
      const mhUWithMechHeat = 105000.0; // +5000 J/kg unbooked G2P/contact heat in state_rows before nuclear tick
      mhState.set([0.2, 0.3, 0.4, 1.0, 0, 0, 0, mhUWithMechHeat], 0);
      const mhId = new Uint32Array([7]);
      const mhExact = new Uint32Array(sphExactThermalEnergyRecordWords(1));
      mhExact.set(encodeSphExactMass(1.0 * mhU0, SPH_EXACT_THERMAL_ENERGY_FORMAT), 0);
      const mhStateBuf = device.createBuffer({ size: mhState.byteLength, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST | GPUBufferUsage.COPY_SRC });
      device.queue.writeBuffer(mhStateBuf, 0, mhState);
      const mhIdBuf = device.createBuffer({ size: mhId.byteLength, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST });
      device.queue.writeBuffer(mhIdBuf, 0, mhId);
      const mhExactBuf = device.createBuffer({ size: mhExact.byteLength, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST | GPUBufferUsage.COPY_SRC });
      device.queue.writeBuffer(mhExactBuf, 0, mhExact);
      const mhDesc = {
        medium: 'sio2-solid',
        refractiveIndex: 1.48,
        sources: [{
          bodyId: 'mh-co', domainId: 7, material: 'Co', materialId: 27,
          isotope: 'Co-60', daughterIsotope: 'Ni-60', mode: 'beta-minus',
          centerM: [0.2, 0.3, 0.4], radiusM: 0.05, massKg: 1.0,
          initialAtomCount: 1e22, lambdaPerS: 4.167e-9, qValueMeV: 2.823,
          localDepositionFraction: 0.5, secondaryElectronMeV: 0.96,
          beta: 0.944, attenuationRangeM: 0.22
        }]
      };
      const mhEnc = device.createCommandEncoder();
      encodeSphNuclearDecayAndCherenkovTick(device, mhEnc, {
        stateBuffer: mhStateBuf, identityBuffer: mhIdBuf, exactEnergyBuffer: mhExactBuf,
        particleCount: 1, dtS: 60.0, nuclearDescriptor: mhDesc
      });
      device.queue.submit([mhEnc.finish()]);
      await device.queue.onSubmittedWorkDone();
      const mhStateAfter = new Float32Array(await readBuffer(mhStateBuf, mhState.byteLength));
      const mhExactAfter = new Uint32Array(await readBuffer(mhExactBuf, mhExact.byteLength));
      const mhUAfter = mhStateAfter[7];
      const mhExactConserved = (toBigIntSigned(mhExactAfter, 0) - toBigIntSigned(mhExactAfter, W)) === toBigIntSigned(mhExact, 0);
      const mhCtrlErr = mhExactAfter[2 * W];
      mhStateBuf.destroy();
      mhIdBuf.destroy();
      mhExactBuf.destroy();

      // --- Part 6: Non-tautological Polytope Atlas refresh proof (H2O ice 260 K floats + liquid 293.15 K anchors + 350 K expands + N2 gas 543.2/543.4 K multi-subcell seam continuity) ---
      const {
        seedStudioFoundationTriadOnDevice,
        consumeAndEscalatePolytopeReceiptOnDevice
      } = await import('/src/runtime/material/foundationPolytopeAtlasGpuBridge.js');
      const { stableOpticalMaterialId, GPU_PHASE_IDS } = await import('/src/runtime/material/opticalGpuBuffers.js');
      const { buildMlsMpmMechanicsMaterialTable } = await import('/src/runtime/sph/sphMechanicsMaterialTable.js');
      const { runMlsMpmMechanicsRefreshWebGpu } = await import('/src/runtime/sph/sphMechanicsRefreshGpuKernel.js');
      const { ULG_SPH_GPU_PARTICLE_BUFFER_SCHEMA, ULG_MLS_MPM_GPU_PARTICLE_BUFFER_SCHEMA, MLS_MPM_GPU_PARTICLE_MECHANICS_ROW_LAYOUT } = await import('/ulg-gpu-abi/src/index.js');
      const h2oId = stableOpticalMaterialId('h2o');
      const n2Id = stableOpticalMaterialId('n2');
      await seedStudioFoundationTriadOnDevice(device, ['h2o', 'n2'], { materialIdByKey: { h2o: h2oId, n2: n2Id } });
      const iceTable = buildMlsMpmMechanicsMaterialTable({
        h2o: {
          molarMassKgPerMol: 0.018015,
          phases: [
            { name: 'solid', densityKgPerM3: 917, bulkModulusPa: 8.9e9, shearModulusPa: 3.5e9, cpJPerKgK: 2050, temperatureRange: [0, 273.15] },
            { name: 'liquid', densityKgPerM3: 997, bulkModulusPa: 2.2e9, shearModulusPa: 0, cpJPerKgK: 4184, temperatureRange: [273.15, 373.15] }
          ]
        },
        n2: {
          molarMassKgPerMol: 0.028014,
          phases: [
            { name: 'gas', densityKgPerM3: 1.165, bulkModulusPa: 1.4e5, shearModulusPa: 0, cpJPerKgK: 1040, temperatureRange: [77.36, 4000] }
          ]
        }
      }, { soundSpeedScale: 0.5 });
      const pCount = 5;
      const iceState = new Float32Array([
        0.1, 0.1, 0.1, 0.917, 0, 0, 0, 5e4,
        0.2, 0.1, 0.1, 0.997, 0, 0, 0, 1.2e5,
        0.3, 0.1, 0.1, 0.997, 0, 0, 0, 3.6e5,
        0.4, 0.1, 0.1, 0.001165, 0, 0, 0, 4.0e5,
        0.5, 0.1, 0.1, 0.001165, 0, 0, 0, 4.0e5
      ]);
      const iceThermo = new Float32Array(pCount * 12);
      iceThermo.set([h2oId, GPU_PHASE_IDS.solid, 260.0, 917.0, 1, 0, 0, 0, 0.05, 1, 0, 0.05], 0);
      iceThermo.set([h2oId, GPU_PHASE_IDS.liquid, 293.15, 997.0, 0, 1, 0, 0, 0.05, 1, 0, 0.05], 12);
      iceThermo.set([h2oId, GPU_PHASE_IDS.liquid, 350.0, 997.0, 0, 1, 0, 0, 0.05, 1, 0, 0.05], 24);
      iceThermo.set([n2Id, GPU_PHASE_IDS.gas, 543.2, 1.165, 0, 0, 1, 0, 0.05, 1, 0, 0.05], 36);
      iceThermo.set([n2Id, GPU_PHASE_IDS.gas, 543.4, 1.165, 0, 0, 1, 0, 0.05, 1, 0, 0.05], 48);
      const mStride = MLS_MPM_GPU_PARTICLE_MECHANICS_ROW_LAYOUT.length;
      const iceMech = new Float32Array(pCount * mStride);
      for (let i = 0; i < pCount; i += 1) {
        iceMech[i * mStride + 0] = 1; iceMech[i * mStride + 4] = 1; iceMech[i * mStride + 8] = 1;
        // Seed deliberate off-value rest volume (0.002 != m/rho) so rollback/no-op can NEVER pass tautologically!
        iceMech[i * mStride + 18] = 1; iceMech[i * mStride + 19] = 0.002;
        iceMech[i * mStride + 21] = 1; iceMech[i * mStride + 27] = 1;
      }
      const mkBuf = (arr) => {
        const b = device.createBuffer({ size: arr.byteLength, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC | GPUBufferUsage.COPY_DST });
        device.queue.writeBuffer(b, 0, arr);
        return b;
      };
      const iStBuf = mkBuf(iceState), iThBuf = mkBuf(iceThermo), iMcBuf = mkBuf(iceMech);
      const iceRefresh = await runMlsMpmMechanicsRefreshWebGpu({
        device,
        sphParticleState: { schema: ULG_SPH_GPU_PARTICLE_BUFFER_SCHEMA, particleCount: pCount, state: iceState, thermo: iceThermo },
        mlsMpmParticleState: { schema: ULG_MLS_MPM_GPU_PARTICLE_BUFFER_SCHEMA, particleCount: pCount, mechanics: iceMech },
        mechanicsMaterialTable: iceTable,
        sphParticleUpload: { stateBuffer: iStBuf, thermoBuffer: iThBuf },
        mlsMpmParticleUpload: { mechanicsBuffer: iMcBuf },
        retainOutputParticleBuffers: true,
        readbackMode: 'full-parity-readback',
        capturePolytopeReceipt: true
      });
      await device.queue.onSubmittedWorkDone();
      const icePolyReceipt = await consumeAndEscalatePolytopeReceiptOnDevice(device);
      const iceMechAfter = iceRefresh.mechanics instanceof Float32Array
        ? iceRefresh.mechanics
        : new Float32Array(await readBuffer(iceRefresh.mechanicsBuffer, iceMech.byteLength));
      const iceRestDensity260K = 0.917 / iceMechAfter[0 * mStride + 19];
      const waterRestDensity293K = 0.997 / iceMechAfter[1 * mStride + 19];
      const waterRestDensity350K = 0.997 / iceMechAfter[2 * mStride + 19];
      const n2GasDensity5432 = 0.001165 / iceMechAfter[3 * mStride + 19];
      const n2GasDensity5434 = 0.001165 / iceMechAfter[4 * mStride + 19];
      iStBuf.destroy(); iThBuf.destroy(); iMcBuf.destroy();
      iceRefresh.destroyOutputParticleBuffers?.();

      renderer.dispose();
      clearSphNuclearCherenkovState(device);
      destroySphNuclearCherenkovGpuResources(device);
      colorTex.destroy(); depthTex.destroy(); backDepthTex.destroy();
      posBuf.destroy(); backPosBuf.destroy(); normBuf.destroy(); indirectBuf.destroy(); indirectMultiBuf.destroy();
      cameraUniformBuffer.destroy(); opticalRecordsBuffer.destroy();
      stateBuffer.destroy(); identityBuffer.destroy(); exactEnergyBuffer.destroy();
      device.destroy();

      return {
        gpuErrors,
        exactEnergySumConservedBitExact: sumUminusS === sumInitial,
        exactSourceEnergyPositive: sumS > 0n,
        dielectricUUnchanged,
        coAHeated,
        coBHeated,
        centroidA,
        centroidB,
        tickDecays: tickSnap.totalDecays,
        tickThermalJ: tickSnap.totalDepositedThermalEnergyJ,
        silicaCo60,
        silicaCo60NullNormOffset,
        silicaCo60Daylight,
        silicaTritium,
        metalCo60,
        vacuumCo60,
        airCauchyLeak,
        nanOptCo60,
        nanPosCo60,
        negBetaCo60,
        misalignedOk,
        sigAfterRenderOnlySeed,
        expectedSigA,
        swIsotopes: swSnap.isotopes,
        swMedium: swSnap.medium,
        swDepositedJ: swSnap.totalDepositedThermalEnergyJ,
        hundredKCentroid,
        giantCentroid,
        microCentroid,
        msElapsedS: msSnap.elapsedS,
        ovfActiveFlag,
        singleOvfActiveFlag,
        ovfDepositedJ,
        mhUAfter,
        mhUWithMechHeat,
        mhExactConserved,
        mhCtrlErr,
        icePolytopeBound: iceRefresh.polytopeAtlasBound,
        iceAuthorityFailures: iceRefresh.authorityValidationFailureCount,
        icePolyReceipt,
        iceRestDensity260K,
        waterRestDensity293K,
        waterRestDensity350K,
        n2GasDensity5432,
        n2GasDensity5434
      };
    });

    assert.deepEqual(result.gpuErrors, [], `WebGPU errors: ${result.gpuErrors.join('; ')}`);
    assert.equal(result.exactEnergySumConservedBitExact, true, 'Exact 2^-149 ledger sum(U - S) must be bit-invariant across GPU nuclear decay heat deposition');
    assert.equal(result.exactSourceEnergyPositive, true, 'Cumulative exact nuclear source ledger S must increase');
    assert.equal(result.dielectricUUnchanged, true, 'Non-radioactive dielectric particles must not receive direct decay heat');
    assert.equal(result.coAHeated, true, 'Co-60 source A must heat on GPU');
    assert.equal(result.coBHeated, true, 'Co-60 source B must heat on GPU');
    assert.ok(result.tickDecays > 0 && result.tickThermalJ > 0);

    // Off-center multi-source centroid accuracy (< 2 mm)
    assert.ok(Math.abs(result.centroidA[0] - 0.45) < 0.002 && Math.abs(result.centroidA[1] - 0.35) < 0.002 && Math.abs(result.centroidA[2] - (-0.25)) < 0.002,
      `Source A GPU centroid drifted: ${JSON.stringify(result.centroidA)}`);
    assert.ok(Math.abs(result.centroidB[0] - (-0.42)) < 0.002 && Math.abs(result.centroidB[1] - 0.28) < 0.002 && Math.abs(result.centroidB[2] - 0.30) < 0.002,
      `Source B GPU centroid drifted: ${JSON.stringify(result.centroidB)}`);

    // 3D world-space volumetric shader invariants:
    assert.ok(result.silicaCo60.nonZero > 20, `Expected volumetric Cherenkov pixels in fused silica, got ${result.silicaCo60.nonZero}`);
    assert.ok(result.silicaCo60.atOffCenterSource[2] > result.silicaCo60.atOffCenterSource[0],
      `Expected blue-dominant Frank-Tamm color at off-center source, got ${JSON.stringify(result.silicaCo60.atOffCenterSource)}`);
    assert.ok(result.silicaCo60.atOffCenterSource[2] > result.silicaCo60.atScreenCenter[2] + 30,
      `3D Cherenkov glow must peak at off-center 3D source (${JSON.stringify(result.silicaCo60.atOffCenterSource)}), NOT screen center (${JSON.stringify(result.silicaCo60.atScreenCenter)})!`);
    assert.ok(result.silicaCo60.atOffCenterSource[2] > result.silicaCo60.atOppositeSide[2] + 60,
      `Opposite side of slab must attenuate cleanly (${JSON.stringify(result.silicaCo60.atOppositeSide)})`);

    // Strict fail-closed proofs:
    assert.equal(result.silicaTritium.nonZero, 0, 'Sub-threshold H-3 (beta=0.14 < 1/n) must emit 0 Cherenkov pixels');
    assert.equal(result.metalCo60.nonZero, 0, 'Opaque metallic Co surface must emit 0 Cherenkov pixels');
    assert.equal(result.vacuumCo60.nonZero, 0, 'Vacuum (n=1.0) must emit 0 Cherenkov pixels');
    assert.equal(result.airCauchyLeak.nonZero, 0, 'Sub-threshold air must NOT leak flint-glass Cauchy dispersion');
    assert.equal(result.nanOptCo60.nonZero, 0, 'NaN optical record IOR must fail closed with 0 pixels');
    assert.equal(result.nanPosCo60.nonZero, 0, 'NaN source centroid must fail closed with 0 pixels');
    assert.equal(result.negBetaCo60.nonZero, 0, 'Negative beta must fail closed with 0 pixels');
    assert.equal(result.misalignedOk, false, 'Misaligned drawIndirectOffsetBytes must fail closed');
    assert.equal(result.silicaCo60NullNormOffset.drewOk, true);
    assert.deepEqual(
      result.silicaCo60NullNormOffset.atOffCenterSource,
      result.silicaCo60.atOffCenterSource,
      'null compactNormalRowsBuffer + non-zero drawIndirectOffsetBytes must match baseline Cherenkov pixels bit-exact'
    );
    assert.ok(result.silicaCo60NullNormOffset.atOffCenterSource[2] > 150, `Expected bright blue Cherenkov peak (> 150), got ${JSON.stringify(result.silicaCo60NullNormOffset.atOffCenterSource)}`);

    // Energy-conserving screen-additive daylight monotonicity (NEVER darkens background!) + blue enrichment:
    const bgDay = [Math.round(0.82 * 255), Math.round(0.86 * 255), Math.round(0.91 * 255)];
    const pxDay = result.silicaCo60Daylight.atOffCenterSource;
    assert.ok(pxDay[0] >= bgDay[0] && pxDay[1] >= bgDay[1] && pxDay[2] >= bgDay[2],
      `Emitted Cherenkov radiance must never darken bright daylight channels: bg=${JSON.stringify(bgDay)} out=${JSON.stringify(pxDay)}`);
    assert.ok((pxDay[2] - pxDay[0]) > (bgDay[2] - bgDay[0]) + 4,
      `Daylight Cherenkov emission must shift chroma cleanly toward blue-cyan: bg=${JSON.stringify(bgDay)} out=${JSON.stringify(pxDay)}`);

    // Render-only seed (no stateBuffer) descriptorSignature persistence & same-length switch reset:
    assert.equal(result.sigAfterRenderOnlySeed, result.expectedSigA, 'Render-only seedSphNuclearCherenkovSources must persist descriptorSignature');
    assert.deepEqual(result.swIsotopes, ['Cs-137'], 'Same-length descriptor switch must replace stale sources');
    assert.equal(result.swMedium, 'ethanol-liquid');
    assert.equal(result.swDepositedJ, 0, 'Explicit localDepositionFraction=0 must deposit 0 J');

    // 100K-particle workgroup f32 centroid + 5000m translated 3e12 kg source + 1e-4 kg speck in SAME tick:
    assert.ok(
      Math.abs(result.hundredKCentroid[0] - 0.11) < 0.002
      && Math.abs(result.hundredKCentroid[1] - 1.07) < 0.002
      && Math.abs(result.hundredKCentroid[2] - 0.05) < 0.002,
      `100K-particle centroid drifted (ignoring NaN outlier): ${JSON.stringify(result.hundredKCentroid)}`
    );
    assert.ok(
      Math.abs(result.giantCentroid[0] - 5000.0) < 0.5
      && Math.abs(result.giantCentroid[1] - (-2500.0)) < 0.5
      && Math.abs(result.giantCentroid[2] - 1250.0) < 0.5,
      `3e12 kg / 5000 m translated centroid overflowed/wrapped: ${JSON.stringify(result.giantCentroid)}`
    );
    assert.ok(
      Math.abs(result.microCentroid[0] - 0.33) < 0.002
      && Math.abs(result.microCentroid[1] - 0.27) < 0.002
      && Math.abs(result.microCentroid[2] - (-0.19)) < 0.002,
      `1e-4 kg micro-source centroid drifted: ${JSON.stringify(result.microCentroid)}`
    );
    assert.ok(
      Math.abs(result.msElapsedS - 10.0) < 1e-6,
      `Descriptor signature switch must reset elapsedS cleanly to 10.0 s, got ${result.msElapsedS}`
    );

    // Cross-WG AND single-particle pos*m f32 centroid overflow MUST fail closed (active_flag == 0.0) AND null/whitespace depFrac default to 0.5 (> 0 J!):
    assert.equal(result.ovfActiveFlag, 0, 'Overflowing f32 atomic centroid sum across workgroups must fail closed (active_flag == 0.0)');
    assert.equal(result.singleOvfActiveFlag, 0, 'Single-particle finite pos*m f32 overflow must fail closed (active_flag == 0.0) instead of publishing biased COM');
    assert.ok(result.ovfDepositedJ > 0, `localDepositionFraction: null/whitespace must default to 0.5 and deposit > 0 J, got ${result.ovfDepositedJ}`);

    // Exact 2^-149 mechanics_heat_packet reconciliation (never erases pre-existing vel_u.w heat!):
    assert.equal(result.mhCtrlErr, 0, 'Exact energy ledger must record 0 error bits');
    assert.equal(result.mhExactConserved, true, 'sum(U - S) must stay bit-exact after mechanics_heat_packet + nuclear heat');
    assert.ok(result.mhUAfter > result.mhUWithMechHeat, `Unbooked mechanics heat must be preserved + nuclear heat added: got ${result.mhUAfter} <= ${result.mhUWithMechHeat}`);

    // Non-tautological Polytope Atlas refresh proof (real GPU hits/applied + floating ice + 350 K expansion + 0% N2 gas seam jump):
    assert.equal(result.icePolytopeBound, true, 'Polytope Atlas must be bound on device');
    assert.equal(result.iceAuthorityFailures, 0, 'Mechanics refresh authority validation must pass (non-null real GPU readback == 0)');
    assert.equal(result.icePolyReceipt?.hits, 5, `Expected 5/5 Polytope Atlas hits, got ${JSON.stringify(result.icePolyReceipt)}`);
    assert.equal(result.icePolyReceipt?.applied, 5, `Expected 5/5 Polytope Atlas applied, got ${JSON.stringify(result.icePolyReceipt)}`);
    assert.equal(result.icePolyReceipt?.phaseMismatches, 0);
    assert.ok(result.iceRestDensity260K > 880 && result.iceRestDensity260K < 950,
      `H2O ice at 260 K must float on liquid water (< 950 kg/m^3), got ${result.iceRestDensity260K}`);
    assert.ok(Math.abs(result.waterRestDensity293K - 997.0) < 0.5,
      `H2O liquid at 293.15 K must anchor cleanly to 997 kg/m^3 with zero step-1 shock, got ${result.waterRestDensity293K}`);
    assert.ok(result.waterRestDensity350K < result.waterRestDensity293K - 1.0 && result.waterRestDensity350K > 930.0,
      `H2O liquid at 350 K must show real Polytope Atlas thermal expansion below 293.15 K, got ${result.waterRestDensity350K}`);
    const n2Ideal5432 = (101325 * 0.028014) / (8.314462618 * 543.2);
    const n2Ideal5434 = (101325 * 0.028014) / (8.314462618 * 543.4);
    assert.ok(Math.abs(result.n2GasDensity5432 - n2Ideal5432) / n2Ideal5432 < 0.04,
      `N2 gas at 543.2 K must follow unclamped ideal-gas Polytope expansion (~${n2Ideal5432.toFixed(4)} kg/m^3, NOT clamped to 0.85*base=0.99), got ${result.n2GasDensity5432}`);
    assert.ok(Math.abs(result.n2GasDensity5434 - n2Ideal5434) / n2Ideal5434 < 0.04,
      `N2 gas at 543.4 K must follow unclamped ideal-gas Polytope expansion (~${n2Ideal5434.toFixed(4)} kg/m^3, NOT re-anchored to 1.165), got ${result.n2GasDensity5434}`);
    const n2SeamRelJump = Math.abs(result.n2GasDensity5434 - result.n2GasDensity5432) / Math.max(1e-6, result.n2GasDensity5432);
    assert.ok(n2SeamRelJump < 0.04,
      `N2 gas across 543.2 K / 543.4 K internal subcell seam must stay bounded by 2x atlas tolerance (< 4%), got ${result.n2GasDensity5432} -> ${result.n2GasDensity5434} (${(n2SeamRelJump * 100).toFixed(2)}%)`);
  } finally {
    await browser.close();
  }
});

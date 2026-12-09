/**
 * @file test_phase4a_view_and_apps.mjs
 * @brief Comprehensive Node ESM architectural boundary & functional verification
 *        for Step 6 (Phase 4A):
 *          1. Static Boundary Audit (`ulg-core/` zero DOM/Three/view imports;
 *             `ulg-apps/` zero `src/runtime/sph/` / `src/visualization/` / `three` imports)
 *          2. Read-only `ulg-view` View Contract immutability, optical `n + ik`
 *             dispersion, `sphPhaseSceneAdapter`, & all 6 multi-pass layers
 *          3. Opt-in `?engine=eshkol-sse1` Studio engine switcher (strict default-OFF)
 *          4. Native C11 offscreen + macOS Cocoa/Metal shared library execution
 *          5. Quantum Chip Lab (4 stages + closed-loop feedback + all 6 QEC codes)
 *             and all 5 `ulg-apps/` vertical application manifests & builders
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import {
  ULG_VIEW_FRAME_SCHEMA,
  ULG_VIEW_PASS_NAMES,
  evaluateOpticalRefractiveIndex,
  createStandardOpticalDescriptors,
  createViewFrameDescriptor,
  validateViewFrameDescriptor,
  ULG_STUDIO_ENGINE_MODES,
  renderMultiPassFrame,
  summarizeMultiPassStats,
  encodePassToRgba,
  createBrowserWebGpuView,
  createStudioEngineToggle,
  createSphPhaseSceneAdapter,
} from './index.js';

import {
  ULG_APP_REGISTRY,
  listAppManifests,
  getAppDescriptor,
  createAppById,
  verifyRegistryManifestInvariants,
} from '../ulg-apps/index.js';

import {
  runWannierAndBdgStage,
  runQgtlTopologicalStage,
  runLindbladAndQecStage,
  runRtlPhysicsCosimStage,
  defaultWorkbenchConfig,
  runQuantumChipCoDesignPipeline,
} from '../ulg-apps/quantum-chip-lab/quantumChipWorkbench.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const WORKTREE_ROOT = path.resolve(__dirname, '..');

function walkFiles(dir, skipDirs = new Set()) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const ent of entries) {
    if (ent.name.startsWith('.')) continue;
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) {
      if (skipDirs.has(ent.name)) continue;
      out.push(...walkFiles(full, skipDirs));
    } else if (ent.isFile()) {
      out.push(full);
    }
  }
  return out;
}

function stripCommentsForJs(src) {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:])\/\/.*$/gm, '$1');
}

function stripStringsForDomCheck(src) {
  return src
    .replace(/'(?:\\.|[^'\\])*'/g, "''")
    .replace(/"(?:\\.|[^"\\])*"/g, '""')
    .replace(/`(?:\\.|[^`\\])*`/g, '``');
}

function runAllTests() {
  const receipts = {};

  /* =========================================================================
   * 1. STATIC BOUNDARY AUDIT (`ulg-core/` and `ulg-apps/`)
   * ========================================================================= */
  const ulgCoreDir = path.join(WORKTREE_ROOT, 'ulg-core');
  const coreFiles = walkFiles(
    ulgCoreDir,
    new Set(['build', 'generated', 'tests', 'bench', 'verify', 'receipts', 'node_modules'])
  ).filter((f) => /\.(js|mjs|cjs|ts|c|h|py)$/.test(f));

  const coreImportPatterns = [
    { name: 'three-import', re: /\b(?:import|from|require)\b[^\n;]*['"]three(?:\/[^'"]*)?['"]/ },
    { name: 'src-visualization', re: /src\/visualization\// },
    { name: 'ulg-view', re: /ulg-view\// },
  ];
  const coreDomPatterns = [
    { name: 'document-dom', re: /\bdocument\s*\./ },
    { name: 'window-dom', re: /\bwindow\s*\./ },
    { name: 'HTMLElement', re: /\bHTMLElement\b/ },
  ];

  /* Explicit narrow exceptions for Phase 4B optional packaging/integration adapters:
   * - ulg-core/pkg/ulg-sim-element.js: SSR-guarded <ulg-sim> Web Component subpath
   * - ulg-core/integrations/infiniteJestMultipassAdapter.py: Python ctypes bridge to libulg_view_native */
  const allowedCoreAdapterPatterns = new Map([
    ['ulg-core/pkg/ulg-sim-element.js', new Set(['HTMLElement'])],
    ['ulg-core/integrations/infiniteJestMultipassAdapter.py', new Set(['ulg-view'])],
  ]);

  const coreViolations = [];
  for (const file of coreFiles) {
    const rel = path.relative(WORKTREE_ROOT, file);
    const allowedSet = allowedCoreAdapterPatterns.get(rel);
    const raw = fs.readFileSync(file, 'utf8');
    const code = /\.(js|mjs|cjs|ts|c|h)$/.test(file) ? stripCommentsForJs(raw) : raw;
    const codeNoStrings = stripStringsForDomCheck(code);
    for (const pat of coreImportPatterns) {
      if (pat.re.test(code) && !(allowedSet && allowedSet.has(pat.name))) {
        coreViolations.push(`${rel}: matched ${pat.name}`);
      }
    }
    for (const pat of coreDomPatterns) {
      if (pat.re.test(codeNoStrings) && !(allowedSet && allowedSet.has(pat.name))) {
        coreViolations.push(`${rel}: matched ${pat.name}`);
      }
    }
  }
  assert.equal(
    coreViolations.length,
    0,
    `ulg-core static boundary audit failed:\n${coreViolations.join('\n')}`
  );

  const ulgAppsDir = path.join(WORKTREE_ROOT, 'ulg-apps');
  const appJsFiles = walkFiles(ulgAppsDir, new Set(['node_modules']))
    .filter((f) => /\.(js|mjs)$/.test(f));
  const appForbiddenPatterns = [
    { name: 'src-runtime-sph', re: /src\/runtime\/sph\// },
    { name: 'src-visualization', re: /src\/visualization\// },
    { name: 'three-import', re: /\b(?:import|from|require)\b[^\n;]*['"]three(?:\/[^'"]*)?['"]/ },
  ];
  const appViolations = [];
  for (const file of appJsFiles) {
    const code = stripCommentsForJs(fs.readFileSync(file, 'utf8'));
    for (const pat of appForbiddenPatterns) {
      if (pat.re.test(code)) {
        appViolations.push(`${path.relative(WORKTREE_ROOT, file)}: matched ${pat.name}`);
      }
    }
  }
  assert.equal(
    appViolations.length,
    0,
    `ulg-apps static separation audit failed:\n${appViolations.join('\n')}`
  );
  receipts.staticBoundaryAudit = {
    ulgCoreFilesScanned: coreFiles.length,
    ulgCoreViolations: coreViolations.length,
    ulgAppsJsFilesScanned: appJsFiles.length,
    ulgAppsViolations: appViolations.length,
  };

  /* =========================================================================
   * 2. VIEW CONTRACT IMMUTABILITY, OPTICAL n + ik, & ALL 6 MULTI-PASS LAYERS
   * ========================================================================= */
  /* 2a. Optical dispersion physics (Cauchy water & Drude-Lorentz copper) */
  const optBank = createStandardOpticalDescriptors();
  const waterBlue = evaluateOpticalRefractiveIndex(optBank[0], 450);
  const waterRed = evaluateOpticalRefractiveIndex(optBank[0], 650);
  assert.ok(waterBlue.n > waterRed.n, 'Cauchy normal dispersion: n(450nm) > n(650nm)');
  assert.ok(waterBlue.reflectanceF0 > 0.01 && waterBlue.reflectanceF0 < 0.05);

  const cuOpt = evaluateOpticalRefractiveIndex(optBank[4], 550);
  assert.ok(cuOpt.n > 0 && cuOpt.k > 1.0, 'Drude-Lorentz metal has strong extinction k > 1');
  assert.ok(cuOpt.reflectanceF0 > 0.4 && cuOpt.reflectanceF0 < 1.0);
  assert.ok(cuOpt.absorptionCoeffM1 > 1e7);
  /* Verify n < 1.0 noble metal (Cu/Au) Fresnel preserved without n >= 1.0 clamp & cancellation-free epsRe < 0 */
  const cuRed = evaluateOpticalRefractiveIndex(optBank[4], 650);
  assert.ok(cuRed.n > 0 && cuRed.n < 1.0, `Expected Cu n(650nm) < 1.0 without n>=1 clamp, got ${cuRed.n}`);
  assert.ok((cuRed.n * cuRed.n - cuRed.k * cuRed.k) < 0, 'Cu red epsRe = n^2 - k^2 must be negative');
  /* Pure Drude with extreme negative epsRe and tiny damping verifies cancellation-free n = epsIm / (2k) */
  const pureDrude = evaluateOpticalRefractiveIndex(
    { id: 'drude-test', model: 'drude-lorentz', n: 0.1, k: 5.0, epsInf: 1.0, plasmaEnergyEv: 9.0, dampingEv: 1e-3, lorentzOscillators: [] },
    650
  );
  const E650 = 1239.8419843320026 / 650.0;
  const expEpsRe = 1.0 - (81.0 / (E650 * E650 + 1e-6));
  const expEpsIm = (81.0 * 1e-3) / (E650 * (E650 * E650 + 1e-6));
  assert.ok(Math.abs((pureDrude.n * pureDrude.n - pureDrude.k * pureDrude.k) - expEpsRe) < 1e-9, 'Cancellation-free n^2-k^2 == epsRe');
  assert.ok(Math.abs((2.0 * pureDrude.n * pureDrude.k) - expEpsIm) < 1e-12, 'Cancellation-free 2nk == epsIm');
  const auRed = evaluateOpticalRefractiveIndex(
    { id: 'au', model: 'drude-lorentz', n: 0.18, k: 3.5, epsInf: 1.0, plasmaEnergyEv: 9.03, dampingEv: 0.07, lorentzOscillators: [{ f: 1.85, omega0Ev: 2.65, gammaEv: 0.62 }] },
    650
  );
  assert.ok(auRed.n > 0 && auRed.n < 1.0 && auRed.reflectanceF0 > 0.9, `Expected Au n(650nm) < 1.0 and high R0, got n=${auRed.n}, R0=${auRed.reflectanceF0}`);

  /* 2b. Reject malformed, unfrozen/mutable, or mutation-bearing descriptors */
  assert.equal(validateViewFrameDescriptor(null).valid, false);
  assert.equal(validateViewFrameDescriptor({ schema: ULG_VIEW_FRAME_SCHEMA, readOnly: true }).valid, false);

  const mutableBad = {
    schema: ULG_VIEW_FRAME_SCHEMA,
    readOnly: true,
    mutationAuthority: 'none',
    particleCount: 1,
    timeS: 0,
    dtS: 1 / 60,
    camera: Object.freeze({ position: [0, 0, 2], target: [0, 0, 0], up: [0, 1, 0], fovYDeg: 45, near: 0.1, far: 10 }),
    gpuHandles: null,
    snapshots: Object.freeze({
      positions: new Float32Array([0, 0, 0]),
      velocities: new Float32Array([0, 0, 0]),
      temperatures: new Float32Array([300]),
      phases: new Uint8Array([0]),
    }),
    opticalDescriptors: Object.freeze([Object.freeze({ n: 1.5, k: 0 })]),
  };
  const mutCheck = validateViewFrameDescriptor(mutableBad);
  assert.equal(mutCheck.valid, false, 'Unfrozen/mutable descriptor must be rejected');
  assert.ok(mutCheck.errors.some((e) => e.includes('frozen')));

  assert.throws(
    () => createViewFrameDescriptor({
      positions: new Float32Array([0, 0, 0]),
      step() {},
    }),
    /mutation key/i,
    'Descriptor carrying physics step() mutation key must be rejected'
  );
  assert.throws(
    () => createViewFrameDescriptor({
      positions: new Float32Array([NaN, 0, 0]),
    }),
    /non-finite/i,
    'Descriptor carrying NaN coordinates must be rejected'
  );

  /* 2c. Snapshot isolation (caller buffer mutation cannot mutate view descriptor) */
  const callerPositions = new Float32Array([
    0.0, 0.0, 0.45,
    0.02, 0.0, -0.35,
    -0.55, 0.18, 0.10,
    0.52, -0.14, 0.05,
  ]);
  const callerVelocities = new Float32Array([
    0.65, 0.25, 0.0,
    -0.20, 0.10, 0.05,
    0.85, -0.40, 0.10,
    -0.50, 0.65, -0.15,
  ]);
  const frameDesc = createViewFrameDescriptor({
    positions: callerPositions,
    velocities: callerVelocities,
    temperatures: new Float32Array([320, 300, 1650, 4.2]),
    phases: new Uint8Array([1, 0, 0, 4]),
    radii: new Float32Array([0.24, 0.28, 0.22, 0.22]),
    pressures: new Float32Array([185000, 101325, 240000, 101325]),
    densities: new Float32Array([1000, 7870, 7870, 8570]),
    materialIds: new Uint16Array([0, 1, 1, 3]),
    camera: { position: [0, 0, 2.2], target: [0, 0, 0], up: [0, 1, 0], fovYDeg: 45, near: 0.05, far: 50 },
    dtS: 1 / 60,
  });
  callerPositions[0] = 9999.0;
  assert.equal(frameDesc.positions[0], 0.0, 'Detached read-only snapshot unaffected by caller mutation');
  assert.equal(validateViewFrameDescriptor(frameDesc).valid, true);
  /* Consumer mutation of returned TypedArray view must NOT mutate internal snapshot */
  const consumerPos = frameDesc.positions;
  consumerPos[0] = -1234.0;
  assert.equal(frameDesc.positions[0], 0.0, 'Consumer TypedArray mutation must not corrupt frame descriptor');
  /* Even cloneSnapshots: false must protect descriptor from caller mutation */
  const noCloneSrc = new Float32Array([0.1, 0.2, 0.3]);
  const noCloneFrame = createViewFrameDescriptor({ positions: noCloneSrc, cloneSnapshots: false });
  noCloneSrc[0] = 777.0;
  assert.ok(Math.abs(noCloneFrame.positions[0] - 0.1) < 1e-6, 'cloneSnapshots:false must still isolate internal snapshot');
  /* Deep forbidden mutation key inside nested object must fail closed */
  assert.throws(
    () => createViewFrameDescriptor({
      positions: new Float32Array([0, 0, 0]),
      metadata: { nested: { mutate: () => {} } },
    }),
    /mutation key/i
  );
  /* All-null gpuHandles without snapshots must fail validation */
  const badGpuOnly = Object.freeze({
    schema: ULG_VIEW_FRAME_SCHEMA,
    readOnly: true,
    mutationAuthority: 'none',
    particleCount: 1,
    timeS: 0,
    dtS: 1 / 60,
    ambientPressurePa: 101325,
    soundSpeedMS: 1480,
    camera: Object.freeze({
      position: Object.freeze([0, 0, 2]),
      target: Object.freeze([0, 0, 0]),
      up: Object.freeze([0, 1, 0]),
      fovYDeg: 45,
      near: 0.1,
      far: 10,
    }),
    bounds: Object.freeze({ min: Object.freeze([-1, -1, -1]), max: Object.freeze([1, 1, 1]) }),
    gpuHandles: Object.freeze({ positionsBuffer: null, velocitiesBuffer: null }),
    snapshots: null,
    opticalDescriptors: Object.freeze([Object.freeze({ n: 1.5, k: 0 })]),
    metadata: Object.freeze({}),
  });
  assert.equal(validateViewFrameDescriptor(badGpuOnly).valid, false, 'All-null gpuHandles without snapshots must fail');

  /* 2d. Generate all 6 multi-pass layers & verify finite non-zero stats */
  const view = createBrowserWebGpuView({ width: 128, height: 96 });
  const multiPass = view.render(frameDesc);
  const stats = summarizeMultiPassStats(multiPass);
  assert.equal(stats.allFinite, true);
  assert.ok(stats.hitPixels > 400);
  assert.ok(stats.beautyEnergy > 50);
  assert.ok(stats.maxNormalLenErr < 1e-5, `Expected unit normals, got err=${stats.maxNormalLenErr}`);
  assert.ok(stats.maxFlowMag > 0.2, `Expected non-zero optical flow, got ${stats.maxFlowMag}`);
  assert.ok(stats.totalDensity > 1e4);
  assert.ok(stats.maxAcoustic > 1e5);
  /* Axial-Z camera (forward parallel to up=[0,0,1]) must use orthogonal fallback cleanly */
  const axialZFrame = createViewFrameDescriptor({
    positions: new Float32Array([0.0, 0.0, 0.2]),
    velocities: new Float32Array([0.2, 0.1, 0.0]),
    temperatures: new Float32Array([320]),
    phases: new Uint8Array([1]),
    radii: new Float32Array([0.35]),
    pressures: new Float32Array([120000]),
    densities: new Float32Array([1000]),
    materialIds: new Uint16Array([0]),
    camera: { position: [0, 0, 2.2], target: [0, 0, 0], up: [0, 0, 1], fovYDeg: 45, near: 0.05, far: 50 },
    dtS: 1 / 60,
  });
  const axialZStats = summarizeMultiPassStats(renderMultiPassFrame(axialZFrame, { width: 64, height: 48 }));
  assert.equal(axialZStats.allFinite, true, 'Axial-Z camera must produce finite multi-pass output');
  assert.ok(axialZStats.hitPixels > 80, `Axial-Z camera expected sphere hits, got ${axialZStats.hitPixels}`);
  assert.ok(axialZStats.maxNormalLenErr < 1e-5, `Axial-Z camera normal error: ${axialZStats.maxNormalLenErr}`);
  /* Center pixel depth hits front sphere (~1.51 m), NOT back sphere (~2.27 m) */
  const centerDepth = multiPass.passes.depth[(96 / 2) * 128 + (128 / 2)];
  assert.ok(centerDepth > 1.45 && centerDepth < 1.58, `Center depth ordering failed: ${centerDepth}`);
  for (const passName of ULG_VIEW_PASS_NAMES) {
    const rgba = encodePassToRgba(multiPass, passName);
    assert.equal(rgba.length, 128 * 96 * 4);
  }

  /* 2e. sphPhaseSceneAdapter read-only bridge */
  const mockLegacyScene = {
    camera: { position: { x: 0, y: 0.2, z: 2.0 }, target: { x: 0, y: 0, z: 0 }, up: { x: 0, y: 1, z: 0 }, fov: 45, near: 0.05, far: 100 },
    getBoxDimensionsM: () => [2, 2, 2],
    getSphGpuParticleState: () => ({
      stateFloat32: new Float32Array([
        0, 0, 0, 1.0, 0.4, 0.1, 0, 1000,
        0.3, 0.1, 0, 1.0, -0.3, 0.2, 0, 7870,
      ]),
      thermoFloat32: new Float32Array([
        0, 1, 300, 101325, 0, 0, 0, 0, 0, 0, 0, 0.08,
        1, 0, 1200, 150000, 0, 0, 0, 0, 0, 0, 0, 0.09,
      ]),
    }),
    getSphGpuParticleUpload: () => ({ particleCount: 2, stateBufferHandle: 1, thermoBufferHandle: 2 }),
    getOpticalGpuTable: () => ({ rows: [{ id: 'water', n: 1.333, k: 0, cauchyA: 1.324, cauchyB: 0.003 }] }),
  };
  const sceneAdapter = createSphPhaseSceneAdapter(mockLegacyScene);
  const adaptedFrame = sceneAdapter.captureViewFrame({ timeS: 0.1, dtS: 1 / 60 });
  assert.equal(validateViewFrameDescriptor(adaptedFrame).valid, true);
  assert.equal(adaptedFrame.particleCount, 2);
  assert.equal(adaptedFrame.mutationAuthority, 'none');

  receipts.viewContract = {
    passes: ULG_VIEW_PASS_NAMES,
    hitPixels: stats.hitPixels,
    centerDepthM: Number(centerDepth.toFixed(4)),
    maxNormalLenErr: Number(stats.maxNormalLenErr.toExponential(2)),
    maxFlowPx: Number(stats.maxFlowMag.toFixed(3)),
    maxAcousticPa: Number(stats.maxAcoustic.toFixed(1)),
  };

  /* =========================================================================
   * 3. ?engine=eshkol-sse1 ENGINE TOGGLE (STRICT DEFAULT-OFF + CLEAN FALLBACK)
   * ========================================================================= */
  const toggleDefault = createStudioEngineToggle({ search: '' });
  assert.equal(toggleDefault.resolveEffectiveEngine(), ULG_STUDIO_ENGINE_MODES.LEGACY);
  assert.equal(toggleDefault.isEshkolSse1Active(), false);
  assert.equal(toggleDefault.getState().defaultOff, true);

  const toggleOptIn = createStudioEngineToggle({ search: '?foo=1&engine=eshkol-sse1' });
  assert.equal(toggleOptIn.resolveEffectiveEngine(), ULG_STUDIO_ENGINE_MODES.ESHKOL_SSE1);
  assert.equal(toggleOptIn.isEshkolSse1Active(), true);
  assert.equal(toggleOptIn.toQueryParam(), '?engine=eshkol-sse1');

  const toggleFallback = createStudioEngineToggle({
    search: '?engine=eshkol-sse1',
    supportsWebGpu: false,
    requireWebGpu: true,
  });
  assert.equal(toggleFallback.resolveEffectiveEngine(), ULG_STUDIO_ENGINE_MODES.LEGACY);
  assert.equal(toggleFallback.getState().fallbackReason, 'webgpu-unavailable');

  toggleDefault.setEngine('eshkol-sse1');
  assert.equal(toggleDefault.isEshkolSse1Active(), true);
  toggleDefault.setEngine('legacy-studio');
  assert.equal(toggleDefault.isEshkolSse1Active(), false);

  receipts.engineToggle = {
    defaultOffVerified: true,
    urlOptInVerified: true,
    webGpuFallbackVerified: true,
  };

  /* =========================================================================
   * 4. NATIVE HEADLESS OFFSCREEN + PLATFORM SHARED LIBRARY VERIFICATION
   * ========================================================================= */
  const nativeDir = path.join(__dirname, 'native');
  const nativeLibName = process.platform === 'darwin' ? 'libulg_view_native.dylib' : 'libulg_view_native.so';
  const nativeLib = path.join(nativeDir, nativeLibName);
  const nativeBin = path.join(nativeDir, 'test_headless_offscreen');
  assert.ok(fs.existsSync(nativeLib), `Missing compiled native library: ${nativeLib}`);
  assert.ok(fs.existsSync(nativeBin), `Missing compiled native test binary: ${nativeBin}`);
  const nativeStdout = execFileSync(nativeBin, [], { encoding: 'utf8' }).trim();
  assert.ok(nativeStdout.includes('PASS test_headless_offscreen'), nativeStdout);
  receipts.nativeOffscreen = nativeStdout;

  /* =========================================================================
   * 5. QUANTUM CHIP LAB + ALL 5 `ulg-apps/` VERTICAL APPLICATIONS
   * ========================================================================= */
  const regCheck = verifyRegistryManifestInvariants();
  assert.equal(regCheck.valid, true, `Registry invalid: ${regCheck.errors.join('; ')}`);
  assert.equal(regCheck.appCount, 5);
  assert.equal(listAppManifests().length, 5);
  /* Prototype keys must be rejected via Object.hasOwn */
  assert.throws(() => getAppDescriptor('toString'), RangeError);
  assert.throws(() => getAppDescriptor('constructor'), RangeError);

  /* 5a. Quantum Chip Lab end-to-end closed-loop pipeline */
  const qclResult = runQuantumChipCoDesignPipeline({
    qecCode: 'BB72',
    feedbackRounds: 2,
    qecTrials: 64,
  }, { renderView: true, viewWidth: 128, height: 96 });
  const { wannierBdg, qgtlTopology, lindbladQec, rtlCosim } = qclResult.stages;

  assert.ok(wannierBdg.hrDatText.includes('Wannier') || wannierBdg.numTerms >= 28);
  assert.ok(wannierBdg.maxBlochHermiticityErr < 1e-12, `Hermiticity err: ${wannierBdg.maxBlochHermiticityErr}`);
  assert.ok(wannierBdg.bdg.particleHoleSymErr < 1e-10, `PH sym err: ${wannierBdg.bdg.particleHoleSymErr}`);
  assert.ok(wannierBdg.bdg.maxEvalShiftEv > 1e-4, 'Disorder must shift BdG spectrum');

  assert.equal(qgtlTopology.chernInt, -1, `Expected Chern=-1 at m=-1.0, got ${qgtlTopology.chernInt}`);
  assert.ok(qgtlTopology.maxComposeErr < 1e-12);
  assert.ok(qgtlTopology.maxMetricSymErr < 1e-12);
  assert.ok(qgtlTopology.maxCurvAntisymErr < 1e-12);
  assert.equal(qgtlTopology.matRowFloat32.byteLength, 128);
  assert.ok(qgtlTopology.eskLawSource.includes('define'));

  /* Verify QWZ topological Chern phase transitions: m=-1 -> -1, m=+1 -> +1, m=+3 -> 0 */
  const qwzPos = runQgtlTopologicalStage(defaultWorkbenchConfig({ qwzMassM: 1.0, strainXX: 0, strainYY: 0 }));
  const qwzTriv = runQgtlTopologicalStage(defaultWorkbenchConfig({ qwzMassM: 3.0, strainXX: 0, strainYY: 0 }));
  assert.equal(qwzPos.chernInt, 1, `Expected Chern=+1 at m=+1.0, got ${qwzPos.chernInt}`);
  assert.equal(qwzTriv.chernInt, 0, `Expected Chern=0 at m=+3.0, got ${qwzTriv.chernInt}`);

  /* Verify Lindblad CPTP + ALL 6 QEC codes (`BB72`, `BB144`, `BB288`, `Surface`, `Color`, `HGP`) */
  assert.ok(lindbladQec.noise.lindbladTraceErr < 1e-10);
  assert.equal(lindbladQec.noise.t2Leq2T1, true);
  const qecCodeNames = ['BB72', 'BB144', 'BB288', 'Surface', 'Color', 'HGP'];
  const qecMatrixReceipts = {};
  for (const codeName of qecCodeNames) {
    const res = runLindbladAndQecStage(defaultWorkbenchConfig({
      qecCode: codeName,
      qecTrials: 24,
      qecMaxBpIters: 12,
    }));
    assert.equal(res.qec.cssOrthogonalityOk, true, `${codeName} failed CSS H_X H_Z^T == 0 mod 2`);
    assert.equal(res.qec.syndromeMatchRate, 1.0, `${codeName} failed 100% syndrome match`);
    qecMatrixReceipts[codeName] = `[[${res.qec.n},${res.qec.k},${res.qec.d}]]`;
  }

  /* Verify RTL-Physics 3D co-sim & closed-loop feedback */
  assert.ok(rtlCosim.deltaTempK > 0, 'RTL hotspot must heat above ambient');
  assert.ok(rtlCosim.peakStrain > 0 && rtlCosim.peakStressPa > 0);
  assert.ok(rtlCosim.maxStrayBTesla > 0);
  assert.ok(rtlCosim.totalPbitToggles > 0 && rtlCosim.totalBellsCommitted > 0);
  assert.equal(qclResult.feedbackTrace.length, 2);
  assert.ok(
    qclResult.feedbackTrace[1].effectiveStrainXX > qclResult.feedbackTrace[0].effectiveStrainXX,
    'Closed-loop thermoelastic strain must feed back from Stage 4 into round 2'
  );
  assert.equal(qclResult.viewValidation.valid, true);
  assert.ok(qclResult.multiPassStats.hitPixels > 200);

  /* Audit regressions for Quantum Chip Lab:
   * - nw > 2 (numWann=4) uses true complex Hermitian 2n x 2n lift (sensitive to imaginary SOC)
   * - BdG exact 0.0 zero mode yields cleanGapEv == 0.0
   * - Pure photonic architecture has zero stray magnetic dipole field (strayB === 0)
   * - Thermal CFL substepping preserves diffusivity at fine dx=1e-6 without capping */
  const nw4WithSoc = runWannierAndBdgStage(defaultWorkbenchConfig({ numWann: 4, socLambdaEv: 0.45 }));
  const nw4NoSoc = runWannierAndBdgStage(defaultWorkbenchConfig({ numWann: 4, socLambdaEv: 0.0 }));
  assert.ok(nw4WithSoc.maxBlochHermiticityErr < 1e-12, `nw=4 Hermiticity err: ${nw4WithSoc.maxBlochHermiticityErr}`);
  const nw4Diff = nw4WithSoc.bandPath.reduce((m, pt, idx) => Math.max(m, Math.abs(pt.eUpper - nw4NoSoc.bandPath[idx].eUpper)), 0);
  assert.ok(nw4Diff > 0.1, `nw=4 Hermitian lift must capture imaginary SOC splitting (diff=${nw4Diff})`);
  const bdgZeroMode = runWannierAndBdgStage(defaultWorkbenchConfig({
    bdgPairingDeltaEv: 0.0,
    bdgMuEv: 0.0,
    bdgDisorderAmpEv: 0.0,
    strainXX: 0.0,
    strainYY: 0.0,
    strainZZ: 0.0,
    latticeTempK: 300.0,
    bdgLx: 2,
    bdgLy: 2,
  }));
  assert.ok(bdgZeroMode.bdg.cleanGapEv < 1e-12, `Exact BdG zero-mode gap must be 0, got ${bdgZeroMode.bdg.cleanGapEv}`);
  const photonicRtl = runRtlPhysicsCosimStage(defaultWorkbenchConfig({ rtlArchitecture: 'photonic' }));
  assert.equal(photonicRtl.maxStrayBTesla, 0.0, `Photonic-only architecture must have strayB === 0, got ${photonicRtl.maxStrayBTesla}`);
  assert.equal(photonicRtl.totalPbitToggles, 0);
  const fineCflRtl = runRtlPhysicsCosimStage(defaultWorkbenchConfig({ rtlDxM: 1.0e-6, rtlDtCycleS: 1.0e-8, rtlCycles: 12 }));
  assert.ok(Number.isFinite(fineCflRtl.peakHotspotTempK) && fineCflRtl.peakHotspotTempK >= fineCflRtl.ambientTempK);

  /* 5b. Workshop app (forging, quenching, casting, machining + gridResolution=8 separation) */
  const workshopApp = createAppById('workshop');
  for (const proc of ['forging', 'quenching', 'casting', 'machining']) {
    const scene = workshopApp.buildScene(proc, { renderPreview: proc === 'quenching' });
    assert.equal(scene.viewValidation.valid, true);
    assert.ok(scene.rigidInvariants.ke > 0 && scene.rigidInvariants.dMin > 0);
    if (proc === 'quenching') assert.ok(scene.preview.hitPixels > 100);
  }
  const quenchHiRes = workshopApp.buildScene('quenching', { gridResolution: 8 });
  const qPos = quenchHiRes.viewFrame.positions;
  const qMat = quenchHiRes.viewFrame.materialIds;
  let minBilletY = Infinity;
  let maxBathY = -Infinity;
  for (let i = 0; i < quenchHiRes.viewFrame.particleCount; i += 1) {
    const y = qPos[i * 3 + 1];
    if (qMat[i] === 0) maxBathY = Math.max(maxBathY, y);
    else minBilletY = Math.min(minBilletY, y);
  }
  assert.ok(
    (minBilletY - 0.068) > (maxBathY + 0.074),
    `Workshop g=8 billet bottom (${minBilletY - 0.068}) must stay above bath top (${maxBathY + 0.074})`
  );

  /* 5c. Elements Lab (Dirac-KS + Helmholtz EOS + cryogenic entropy >= 0 + T=1 K smoothness) */
  const elementsApp = createAppById('elements-lab');
  const cuReport = elementsApp.buildReport('Cu', { tempK: 300 });
  const auReport = elementsApp.buildReport('Au', { tempK: 300 });
  const cuMelt = elementsApp.evaluateEos('Cu', 8960, 1500);
  const cuCryo = elementsApp.evaluateEos('Cu', 8960, 0.01);
  const hCryo = elementsApp.evaluateEos('H', 70.85, 0.01);
  assert.ok(cuCryo.entropyJKgK >= 0 && Number.isFinite(cuCryo.entropyJKgK), `Cu cryogenic entropy must be >= 0 (got ${cuCryo.entropyJKgK})`);
  assert.ok(hCryo.entropyJKgK >= 0 && Number.isFinite(hCryo.entropyJKgK), `H cryogenic entropy must be >= 0 (got ${hCryo.entropyJKgK})`);
  const sBelow1 = elementsApp.evaluateEos('Cu', 8960, 0.99).entropyJKgK;
  const sAt1 = elementsApp.evaluateEos('Cu', 8960, 1.0).entropyJKgK;
  const sAbove1 = elementsApp.evaluateEos('Cu', 8960, 1.01).entropyJKgK;
  assert.ok(sBelow1 < sAt1 && sAt1 < sAbove1, 'Entropy must be strictly smooth and monotonic across T = 1.0 K');
  assert.equal(cuReport.viewValidation.valid, true);
  assert.equal(cuReport.matRowFloat32.byteLength, 128);
  assert.equal(cuReport.eos.phase, 'solid');
  assert.equal(cuMelt.phase, 'liquid');
  assert.ok(
    Math.abs(auReport.dirac.relativisticShiftHa) > 40 * Math.abs(cuReport.dirac.relativisticShiftHa),
    'Gold (Z=79) relativistic Dirac 1s shift must strongly exceed Copper (Z=29)'
  );

  /* 5d. Nuclear Tokamak (DEC-MHD + 4-group D-T neutronics) */
  const tokamakApp = createAppById('nuclear-tokamak');
  const tokScene = tokamakApp.buildScene({ renderPreview: true });
  assert.equal(tokScene.viewValidation.valid, true);
  assert.ok(tokScene.equilibrium.safetyFactorQ95 > 1.0);
  assert.ok(tokScene.neutronics.tritiumBreedingRatio > 0.5 && tokScene.neutronics.tritiumBreedingRatio < 2.0);
  assert.ok(tokScene.neutronics.firstWallPeakTempK > 573.15);
  assert.ok(tokScene.preview.hitPixels > 50);

  /* 5e. Universes Astro (1 AU + 1 mm sf64 precision preservation!) */
  const astroApp = createAppById('universes-astro');
  const astroScene = astroApp.buildScene({ renderPreview: true });
  assert.equal(astroScene.viewValidation.valid, true);
  assert.equal(astroScene.orbitalMetrics.f32CollapsedDeltaM, 0.0, 'Single-precision float32 collapses 1 mm at 1 AU to 0');
  assert.ok(
    astroScene.orbitalMetrics.sf64PrecisionErrorM < 5e-4 &&
    (astroScene.orbitalMetrics.sf64PrecisionErrorM / astroScene.orbitalMetrics.orbitalRadiusM) < 1e-14,
    `sf64 failed 1 mm at 1 AU preservation: err=${astroScene.orbitalMetrics.sf64PrecisionErrorM}`
  );
  assert.ok(astroScene.preview.hitPixels > 20);

  receipts.apps = {
    registryAppIds: Object.keys(ULG_APP_REGISTRY),
    qecCodesVerified: qecMatrixReceipts,
    chernTransitions: { 'm=-1': qgtlTopology.chernInt, 'm=+1': qwzPos.chernInt, 'm=+3': qwzTriv.chernInt },
    quantumChipFeedbackDeltaTK: Number(rtlCosim.deltaTempK.toFixed(4)),
    tokamakTbr: Number(tokScene.neutronics.tritiumBreedingRatio.toFixed(3)),
    astro1Au1MmSf64ErrM: Number(astroScene.orbitalMetrics.sf64PrecisionErrorM.toExponential(2)),
  };

  console.log('PASS test_phase4a_view_and_apps');
  console.log(JSON.stringify(receipts, null, 2));
}

runAllTests();

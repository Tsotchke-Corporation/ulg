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
import { registerHooks } from 'node:module';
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

import {
  ESHKOL_LIVE_LAW_PANEL_SCHEMA,
  DEFAULT_LIVE_ESK_PRESETS,
  DEFAULT_VM_MATH_PRESETS,
  stripEshkolComments,
  extractEskLawCoupling,
  resolveSameOriginUrl,
  mountEshkolLiveLawPanel,
} from './eshkolLiveLawPanel.js';

import {
  validateEshkolLawSource,
  createEshkolBrowserCompiler,
} from '../ulg-core/runtime/eshkolBrowserVmBridge.js';

import createEmitterModule from '../ulg-core/generated/ulg_mpm_emitter.mjs';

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

async function runAllTests() {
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

  const toggleDefaultOn = createStudioEngineToggle({
    search: '',
    defaultEngine: ULG_STUDIO_ENGINE_MODES.ESHKOL_SSE1,
  });
  assert.equal(toggleDefaultOn.resolveEffectiveEngine(), ULG_STUDIO_ENGINE_MODES.ESHKOL_SSE1);
  assert.equal(toggleDefaultOn.isEshkolSse1Active(), true);
  assert.equal(toggleDefaultOn.getState().defaultOff, false);
  assert.equal(toggleDefaultOn.toQueryParam(), '');

  const toggleOptOut = createStudioEngineToggle({
    search: '?preset=water-realtime&engine=legacy-studio',
    defaultEngine: ULG_STUDIO_ENGINE_MODES.ESHKOL_SSE1,
  });
  assert.equal(toggleOptOut.resolveEffectiveEngine(), ULG_STUDIO_ENGINE_MODES.LEGACY);
  assert.equal(toggleOptOut.isEshkolSse1Active(), false);
  assert.equal(toggleOptOut.toQueryParam(), '?engine=legacy-studio');

  const toggleDefaultOnFallback = createStudioEngineToggle({
    search: '',
    defaultEngine: ULG_STUDIO_ENGINE_MODES.ESHKOL_SSE1,
    supportsWebGpu: false,
    requireWebGpu: true,
  });
  assert.equal(toggleDefaultOnFallback.resolveEffectiveEngine(), ULG_STUDIO_ENGINE_MODES.LEGACY);
  assert.equal(toggleDefaultOnFallback.getState().fallbackReason, 'webgpu-unavailable');

  receipts.engineToggle = {
    defaultOffVerified: true,
    defaultOnWithOptOutVerified: true,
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
   * 5. QUANTUM CHIP LAB + ALL 6 `ulg-apps/` VERTICAL APPLICATIONS
   * ========================================================================= */
  const regCheck = verifyRegistryManifestInvariants();
  assert.equal(regCheck.valid, true, `Registry invalid: ${regCheck.errors.join('; ')}`);
  assert.equal(regCheck.appCount, 6);
  assert.equal(listAppManifests().length, 6);
  const swDesc = getAppDescriptor('sodium-water-lab');
  assert.equal(swDesc.manifest.id, 'sodium-water-lab');
  assert.equal(swDesc.manifest.htmlEntry, './sodium-water-lab/sodium-water-lab.html');
  assert.equal(swDesc.manifest.zeroLegacySphImports, true);
  const swAppInstance = createAppById('sodium-water-lab', { cap: 10000 });
  assert.equal(swAppInstance.manifest.id, 'sodium-water-lab');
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

  /* =========================================================================
   * 6. ESHKOL LIVE LAW PANEL BOUNDARY, XSS-SAFETY & PRESET COMPILATION AUDIT
   * ========================================================================= */
  const panelPath = path.join(__dirname, 'eshkolLiveLawPanel.js');
  const panelCode = stripCommentsForJs(fs.readFileSync(panelPath, 'utf8'));
  const panelForbidden = [
    { name: 'src-import', re: /\b(?:import|from|require)\b[^\n;]*src\// },
    { name: 'ulg-apps-import', re: /\b(?:import|from|require)\b[^\n;]*ulg-apps\// },
    { name: 'three-import', re: /\b(?:import|from|require)\b[^\n;]*['"]three(?:\/[^'"]*)?['"]/ },
    { name: 'innerHTML', re: /\.innerHTML\b/ },
    { name: 'outerHTML', re: /\.outerHTML\b/ },
    { name: 'insertAdjacentHTML', re: /\.insertAdjacentHTML\b/ },
    { name: 'inline-onclick', re: /\bonclick\s*=/i },
  ];
  const panelViolations = [];
  for (const pat of panelForbidden) {
    if (pat.re.test(panelCode)) panelViolations.push(pat.name);
  }
  assert.equal(
    panelViolations.length,
    0,
    `eshkolLiveLawPanel.js boundary/XSS audit failed: ${panelViolations.join(', ')}`
  );

  assert.equal(ESHKOL_LIVE_LAW_PANEL_SCHEMA, 'ulg2.view.eshkol-live-law-panel.v1');
  assert.ok(DEFAULT_LIVE_ESK_PRESETS.length >= 3, 'Expected at least 3 live .esk presets');
  assert.ok(DEFAULT_VM_MATH_PRESETS.length >= 3, 'Expected at least 3 VM pure-math presets');
  assert.throws(() => mountEshkolLiveLawPanel(null), TypeError);

  const emitterMod = await createEmitterModule();
  const compiler = createEshkolBrowserCompiler({ emitterMod });
  const presetWgslHashes = new Set();
  const compiledPresets = {};
  for (const preset of DEFAULT_LIVE_ESK_PRESETS) {
    const srcVal = validateEshkolLawSource(preset.source);
    assert.equal(srcVal.ok, true, `Preset '${preset.id}' failed sandbox validation: ${srcVal.error}`);
    const vmVal = validateEshkolLawSource(preset.vmExpression);
    assert.equal(vmVal.ok, true, `Preset '${preset.id}' vmExpression failed validation: ${vmVal.error}`);
    const compiled = await compiler.compileLawToWgsl(preset.source, { precision: 'f32', sse1: true });
    assert.ok(compiled.wgslBytes > 1000, `Preset '${preset.id}' emitted unexpectedly small WGSL`);
    presetWgslHashes.add(compiled.wgslHashSha256);
    const coupling = extractEskLawCoupling(preset.source, preset);
    assert.ok(
      Math.abs(coupling.bulkModulusFactor - preset.defaultBulkModulusFactor) < 1e-6,
      `Preset '${preset.id}' bulkModulusFactor mismatch: ${coupling.bulkModulusFactor}`
    );
    compiledPresets[preset.id] = {
      lawHash: compiled.lawHashSha256.slice(0, 12),
      wgslHash: compiled.wgslHashSha256.slice(0, 12),
      wgslBytes: compiled.wgslBytes,
      bulkModulusFactor: coupling.bulkModulusFactor,
      thermalAlphaFactor: coupling.thermalAlphaFactor,
    };
  }
  assert.equal(
    presetWgslHashes.size,
    DEFAULT_LIVE_ESK_PRESETS.length,
    'Every live .esk preset must compile to a distinct WGSL SHA-256 digest'
  );
  for (const vp of DEFAULT_VM_MATH_PRESETS) {
    const v = validateEshkolLawSource(vp.expression);
    assert.equal(v.ok, true, `VM math preset '${vp.id}' failed validation: ${v.error}`);
  }

  /* Verify Quantum Chip Lab live stiffness coupling changes RTL thermoelastic stress */
  const rtlBase = runRtlPhysicsCosimStage(defaultWorkbenchConfig({ compiledStiffnessScale: 1.0 }));
  const rtlStiff = runRtlPhysicsCosimStage(defaultWorkbenchConfig({ compiledStiffnessScale: 1.65 }));
  assert.ok(
    rtlStiff.peakStressPa > rtlBase.peakStressPa * 1.5,
    `Expected stiffened .esk coupling to raise RTL peakStressPa (${rtlBase.peakStressPa} -> ${rtlStiff.peakStressPa})`
  );

  /* =========================================================================
   * 6b. PRO AUDITOR 7B REMEDIATION UNIT TESTS (Comments, N-Ary, Origin, Reset, GPU Fail-Closed)
   * ========================================================================= */
  /* 1. stripEshkolComments preserves string literals with ';' and escaped '\"' / '\\\\' + newlines */
  const strippedSample = stripEshkolComments(
    ';; commented header\n(define x "semi;inside \\"quote\\" \\\\") ; trailing comment\n(+ 1 2)\n'
  );
  assert.ok(!strippedSample.includes('commented header'));
  assert.ok(!strippedSample.includes('trailing comment'));
  assert.ok(strippedSample.includes('"semi;inside \\"quote\\" \\\\"'));
  assert.equal(strippedSample.split('\n').length, 4, 'stripEshkolComments must preserve newline count');

  /* 2. Commented-out (define (neohookean-iso-pressure ...)) above real definition */
  const tiPreset = DEFAULT_LIVE_ESK_PRESETS.find((p) => p.id === 'high-stiffness-titanium-quench');
  assert.ok(tiPreset && Math.abs(tiPreset.defaultBulkModulusFactor - 1.65) < 1e-6);
  const commentedAboveReal = [
    ';; (define (neohookean-iso-pressure J k_vol)',
    ';;   (* (* 9.5 k_vol) (- J 1.0) J))',
    '(define (neohookean-iso-pressure J k_vol)',
    '  (* (* 1.55 k_vol) (- J 1.0) J))',
  ].join('\n');
  const commentedCoupling = extractEskLawCoupling(commentedAboveReal, tiPreset);
  assert.ok(
    Math.abs(commentedCoupling.bulkModulusFactor - 1.55) < 1e-6,
    `Expected 1.55 from real define (ignoring commented 9.5), got ${commentedCoupling.bulkModulusFactor}`
  );

  /* 3. Flat n-ary multiplication & reversed order for k_vol and alpha_th / fourier-cond-alpha */
  const flatNarySrc = [
    '(define (neohookean-iso-pressure J k_vol)',
    '  (* 1.55 k_vol (- J 1.0) J))',
    '(define (fourier-cond-alpha alpha_th dt dx_min)',
    '  (min 0.20 (max 0.0 (* 1.45 alpha_th (/ dt (* dx_min dx_min))))))',
  ].join('\n');
  const flatNaryCoupling = extractEskLawCoupling(flatNarySrc, tiPreset);
  assert.ok(
    Math.abs(flatNaryCoupling.bulkModulusFactor - 1.55) < 1e-6,
    `Expected flat n-ary bulkModulusFactor=1.55 (NOT fallback 1.65), got ${flatNaryCoupling.bulkModulusFactor}`
  );
  assert.ok(
    Math.abs(flatNaryCoupling.thermalAlphaFactor - 1.45) < 1e-6,
    `Expected flat n-ary alpha_th thermalAlphaFactor=1.45, got ${flatNaryCoupling.thermalAlphaFactor}`
  );

  const reversedFlatAndNested = [
    '(define (neohookean-iso-pressure J k_vol)',
    '  (* k_vol 1.55 (- J 1.0) J))',
    '(define (fourier-cond-alpha k_th rho0 cp_mat dt dx_min)',
    '  (min 0.20 (max 0.0 (* 1.45 2.0 (/ (* (/ k_th (* rho0 cp_mat)) dt) (* dx_min dx_min))))))',
  ].join('\n');
  const revCoupling = extractEskLawCoupling(reversedFlatAndNested, tiPreset);
  assert.ok(Math.abs(revCoupling.bulkModulusFactor - 1.55) < 1e-6);
  assert.ok(Math.abs(revCoupling.thermalAlphaFactor - 1.45) < 1e-6);

  const nestedAlphaRev = [
    '(define (neohookean-iso-pressure J k_vol) (* (* k_vol 50.0) (- J 1.0) J))',
    '(define (fourier-cond-alpha alpha_th dt dx_min) (* (* alpha_th 0.02) dt))',
  ].join('\n');
  const clampedCoupling = extractEskLawCoupling(nestedAlphaRev, tiPreset);
  assert.equal(clampedCoupling.bulkModulusFactor, 10.0, 'Upper clamp to 10.0');
  assert.equal(clampedCoupling.thermalAlphaFactor, 0.1, 'Lower clamp to 0.1');

  const nonPositiveFallback = extractEskLawCoupling(
    '(define (neohookean-iso-pressure J k_vol) (* 0.0 k_vol (- J 1.0) J))',
    tiPreset
  );
  assert.ok(
    Math.abs(nonPositiveFallback.bulkModulusFactor - 1.65) < 1e-6,
    'Non-positive numeric multiplier must fall back cleanly to preset default'
  );

  /* 4. resolveSameOriginUrl rejects javascript:/data:/vbscript:/cross-origin EVEN under opaque 'null' origin */
  const prevWindowDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'window');
  try {
    Object.defineProperty(globalThis, 'window', {
      configurable: true,
      writable: true,
      value: { location: { origin: 'null', href: 'about:srcdoc' } },
    });
    assert.throws(() => resolveSameOriginUrl('javascript:alert(1)', './fallback.js'), /disallowed|scheme|protocol/i);
    assert.throws(() => resolveSameOriginUrl('data:text/javascript,alert(1)', './fallback.js'), /disallowed|scheme|protocol/i);
    assert.throws(() => resolveSameOriginUrl('vbscript:msgbox(1)', './fallback.js'), /disallowed|scheme|protocol/i);
    assert.throws(() => resolveSameOriginUrl('https://evil.example/x.wasm', './fallback.js'), /scheme|protocol|cross-origin|mismatch/i);
    assert.throws(() => resolveSameOriginUrl('//evil.example/x.wasm', './fallback.js'), /host|cross-origin|mismatch/i);
    assert.throws(() => resolveSameOriginUrl('file:///etc/passwd', './fallback.js'), /outside trusted base/i);
    const localFileHref = resolveSameOriginUrl('./eshkolLiveLawPanel.js', './eshkolLiveLawPanel.js');
    assert.ok(localFileHref.endsWith('/ulg-view/eshkolLiveLawPanel.js'));

    Object.defineProperty(globalThis, 'window', {
      configurable: true,
      writable: true,
      value: { location: { origin: 'http://127.0.0.1:8080', href: 'http://127.0.0.1:8080/index.html' } },
    });
    assert.throws(() => resolveSameOriginUrl('javascript:alert(1)', '/eshkol-vm/'), /disallowed|scheme|protocol/i);
    assert.throws(() => resolveSameOriginUrl('https://evil.example/x.wasm', '/eshkol-vm/'), /cross-origin/i);
    assert.equal(
      resolveSameOriginUrl('/eshkol-vm/eshkol-vm.js', '/eshkol-vm/eshkol-vm.js'),
      'http://127.0.0.1:8080/eshkol-vm/eshkol-vm.js'
    );
  } finally {
    if (prevWindowDescriptor) {
      Object.defineProperty(globalThis, 'window', prevWindowDescriptor);
    } else {
      delete globalThis.window;
    }
  }

  /* 5. Minimal DOM harness: selectPreset clears lastReceipt, shared getGpuDevice not destroyed on dispose, GPU error fail-closed */
  function createMockDom() {
    const byId = new Map();
    function makeEl(tagName) {
      const attrs = new Map();
      const listeners = new Map();
      const children = [];
      let _id = '';
      const el = {
        tagName: String(tagName).toUpperCase(),
        ownerDocument: null,
        parentNode: null,
        className: '',
        textContent: '',
        title: '',
        value: '',
        checked: false,
        type: '',
        spellcheck: false,
        rows: 0,
        selected: false,
        children,
        get id() { return _id; },
        set id(v) {
          if (_id) byId.delete(_id);
          _id = String(v);
          if (_id) byId.set(_id, el);
        },
        setAttribute(k, v) { attrs.set(k, String(v)); },
        getAttribute(k) { return attrs.has(k) ? attrs.get(k) : null; },
        appendChild(child) {
          child.parentNode = el;
          children.push(child);
          return child;
        },
        append(...nodes) {
          for (const n of nodes) el.appendChild(n);
        },
        remove() {
          if (el.parentNode) {
            const idx = el.parentNode.children.indexOf(el);
            if (idx >= 0) el.parentNode.children.splice(idx, 1);
            el.parentNode = null;
          }
        },
        addEventListener(ev, fn) {
          if (!listeners.has(ev)) listeners.set(ev, new Set());
          listeners.get(ev).add(fn);
        },
        removeEventListener(ev, fn) {
          listeners.get(ev)?.delete(fn);
        },
        findByAttr(attrName) {
          if (attrs.has(attrName)) return el;
          for (const c of children) {
            const hit = c.findByAttr(attrName);
            if (hit) return hit;
          }
          return null;
        },
      };
      return el;
    }
    const doc = {
      head: null,
      documentElement: null,
      createElement(tag) {
        const el = makeEl(tag);
        el.ownerDocument = doc;
        return el;
      },
      getElementById(id) {
        return byId.get(id) || null;
      },
    };
    doc.head = doc.createElement('head');
    doc.documentElement = doc.createElement('html');
    const host = doc.createElement('div');
    return { doc, host };
  }

  let sharedDevDestroyCalls = 0;
  let sharedDevListeners = new Set();
  let triggerUncapturedGpuError = false;
  const mockSharedGpuDevice = {
    addEventListener(ev, fn) {
      if (ev === 'uncapturederror') sharedDevListeners.add(fn);
    },
    removeEventListener(ev, fn) {
      if (ev === 'uncapturederror') sharedDevListeners.delete(fn);
    },
    pushErrorScope() {},
    async popErrorScope() { return null; },
    createShaderModule() {
      return {
        async getCompilationInfo() { return { messages: [] }; },
      };
    },
    async createComputePipelineAsync() {
      if (triggerUncapturedGpuError) {
        for (const fn of sharedDevListeners) {
          fn({ error: { message: 'simulated uncaptured pipeline error' } });
        }
      }
      return { label: 'mock-pipeline' };
    },
    destroy() {
      sharedDevDestroyCalls += 1;
    },
  };

  const { host: mockHost } = createMockDom();
  let onCompiledCount = 0;
  let getGpuDeviceCalls = 0;
  const panelHandle = mountEshkolLiveLawPanel(mockHost, {
    emitterMod,
    getGpuDevice: async () => {
      getGpuDeviceCalls += 1;
      return mockSharedGpuDevice;
    },
    onCompiled() {
      onCompiledCount += 1;
    },
  });

  const firstCompile = await panelHandle.compileCurrent();
  assert.equal(firstCompile.ok, true);
  assert.equal(firstCompile.status, 'COMPILED');
  assert.equal(onCompiledCount, 1);
  assert.ok(panelHandle.getLastReceipt() !== null);

  panelHandle.selectPreset('high-stiffness-titanium-quench');
  assert.equal(panelHandle.getLastReceipt(), null, 'selectPreset must clear stale lastReceipt');
  const badgeNode = panelHandle.root.findByAttr('data-ulg-esk-status');
  const lawHashNode = panelHandle.root.findByAttr('data-ulg-esk-law-hash');
  assert.equal(badgeNode.textContent, 'PRESET LOADED (UNCOMPILED)');
  assert.equal(lawHashNode.textContent, '—');

  /* GPU uncaptured error during compileAndCreatePipeline must fail closed (ok:false, status:'GPU_ERROR', no onCompiled) */
  triggerUncapturedGpuError = true;
  const gpuErrReceipt = await panelHandle.compileCurrent();
  assert.equal(gpuErrReceipt.ok, false, 'GPU uncaptured error must mark receipt ok=false');
  assert.equal(gpuErrReceipt.status, 'GPU_ERROR', 'GPU uncaptured error must set status=GPU_ERROR');
  assert.equal(gpuErrReceipt.wgsl, null, 'GPU_ERROR receipt must not expose wgsl');
  assert.equal(onCompiledCount, 1, 'onCompiled must NOT be invoked on GPU_ERROR');

  /* Disposing panel must NOT destroy externally shared GPUDevice from getGpuDevice */
  panelHandle.dispose();
  assert.equal(sharedDevDestroyCalls, 0, 'Panel must NEVER destroy externally owned GPUDevice');
  assert.equal(sharedDevListeners.size, 0, 'Panel dispose must detach uncapturederror listener');
  assert.ok(getGpuDeviceCalls >= 2);

  receipts.eshkolLiveLawPanel = {
    schema: ESHKOL_LIVE_LAW_PANEL_SCHEMA,
    boundaryAndXssViolations: panelViolations.length,
    presetsVerified: compiledPresets,
    vmMathPresetsVerified: DEFAULT_VM_MATH_PRESETS.length,
    qclCoupledStressRatio: Number((rtlStiff.peakStressPa / rtlBase.peakStressPa).toFixed(3)),
    proAudit7bRemediationTests: {
      commentStrippedRealFactor: commentedCoupling.bulkModulusFactor,
      flatNaryBulkFactor: flatNaryCoupling.bulkModulusFactor,
      flatNaryThermalFactor: flatNaryCoupling.thermalAlphaFactor,
      opaqueOriginValidationPassed: true,
      selectPresetClearedLastReceipt: true,
      gpuErrorFailClosedPassed: true,
      sharedGpuDeviceNotDestroyedOnDispose: sharedDevDestroyCalls === 0,
    },
  };

  /* =========================================================================
   * 7. PHASE 9B WORKSHOP LIVE ESHKOL LAW LAB & STUDIO launchParams.eshkolLaw
   * ========================================================================= */
  const workshopHtmlPath = path.join(WORKTREE_ROOT, 'workshop.html');
  const workshopHtml = fs.readFileSync(workshopHtmlPath, 'utf8');
  assert.ok(workshopHtml.includes('id="card-eshkol-live-law"'), 'workshop.html must include #card-eshkol-live-law');
  assert.ok(workshopHtml.includes('id="workshop-eshkol-live-law-mount"'), 'workshop.html must include #workshop-eshkol-live-law-mount');
  assert.ok(workshopHtml.includes('id="workshop-eshkol-law-readout"'), 'workshop.html must include #workshop-eshkol-law-readout');
  assert.ok(
    !/<details\b[^>]*id="card-eshkol-live-law"[^>]*\bopen\b/i.test(workshopHtml),
    '#card-eshkol-live-law must be collapsed by default'
  );

  const workshopDemoPath = path.join(WORKTREE_ROOT, 'src', 'demos', 'ulgWorkshopDemo.js');
  const workshopDemoCode = stripCommentsForJs(fs.readFileSync(workshopDemoPath, 'utf8'));
  assert.ok(workshopDemoCode.includes('mountEshkolLiveLawPanel'), 'ulgWorkshopDemo.js must wire mountEshkolLiveLawPanel');
  assert.ok(workshopDemoCode.includes('getCompiledEshkolLaw'), 'ulgWorkshopDemo.js must expose getCompiledEshkolLaw');

  const phase9bForbidden = [
    { name: 'innerHTML', re: /\binnerHTML\b/ },
    { name: 'outerHTML', re: /\bouterHTML\b/ },
    { name: 'insertAdjacentHTML', re: /\binsertAdjacentHTML\b/ },
    { name: 'eval-call', re: /\beval\s*\(/ },
    { name: 'Function-ctor', re: /\bnew\s+Function\s*\(/ },
    { name: 'external-cdn', re: /https?:\/\/(?:cdn\.|unpkg\.com|esm\.sh|jsdelivr\.net|cdnjs\.|fonts\.googleapis\.com)/i },
  ];
  const workshopHygieneViolations = [];
  for (const [label, text] of [['workshop.html', workshopHtml], ['src/demos/ulgWorkshopDemo.js', workshopDemoCode]]) {
    for (const pat of phase9bForbidden) {
      if (pat.re.test(text)) workshopHygieneViolations.push(`${label}: matched ${pat.name}`);
    }
  }
  assert.equal(
    workshopHygieneViolations.length,
    0,
    `Phase 9B Workshop hygiene/XSS/CDN audit failed: ${workshopHygieneViolations.join(', ')}`
  );

  /* Stub bare three/peercompute imports so sphPhaseDemoMount.js pure helpers can be verified directly in pure Node */
  if (typeof registerHooks === 'function') {
    const threeStubUrl =
      'data:text/javascript,' +
      encodeURIComponent(
        'export default {};' +
        [
          'Vector3', 'Vector2', 'Matrix4', 'Color', 'FogExp2', 'Scene', 'PerspectiveCamera',
          'WebGLRenderer', 'Group', 'Mesh', 'Points', 'BufferGeometry', 'BufferAttribute',
          'InstancedMesh', 'BoxGeometry', 'SphereGeometry', 'PlaneGeometry', 'MeshStandardMaterial',
          'MeshPhysicalMaterial', 'MeshBasicMaterial', 'ShaderMaterial', 'PointsMaterial',
          'AmbientLight', 'DirectionalLight', 'HemisphereLight', 'PointLight', 'PMREMGenerator',
          'DataTexture', 'CanvasTexture', 'TextureLoader', 'EquirectangularReflectionMapping',
          'SRGBColorSpace', 'ACESFilmicToneMapping', 'DoubleSide', 'BackSide', 'FrontSide',
          'AdditiveBlending', 'NormalBlending', 'FloatType', 'HalfFloatType', 'RGBAFormat',
          'RedFormat', 'LinearFilter', 'NearestFilter', 'ClampToEdgeWrapping', 'RepeatWrapping',
          'Raycaster', 'Box3', 'Quaternion', 'Euler', 'InstancedBufferGeometry',
          'InstancedBufferAttribute', 'RawShaderMaterial', 'DynamicDrawUsage', 'OrbitControls',
          'MarchingCubes', 'RoomEnvironment', 'WebGPURenderer', 'MeshPhysicalNodeMaterial',
          'MeshStandardNodeMaterial', 'PointsNodeMaterial', 'SpriteNodeMaterial',
          'StorageBufferAttribute', 'StorageInstancedBufferAttribute',
        ].map((c) => `export class ${c}{}`).join('') +
        'export function createBufferVolumeDescriptor(){return null;}' +
        'export function createMarchingCubesSurfaceAdapter(){return null;}'
      );
    const peercomputeStubUrl =
      'data:text/javascript,' +
      encodeURIComponent(
        [
          'NodeKernel', 'ComputeManager', 'StateManager', 'ReservationLedger',
          'SpatialTileLeaseBroker', 'DataState', 'LocalArtifactCache', 'NetworkManager',
          'GPUHubManager', 'ResidentStageWorkerBackend', 'GpuResidentLaneManager',
          'RuntimeBudgetGovernor',
        ].map((c) => `export class ${c}{}`).join('') +
        [
          'CAPABILITIES_SCHEMA', 'CAPABILITY_BENCHMARK_SCHEMA', 'MANAGED_GPU_DEVICE_SCHEMA',
          'WORKLOAD_SIZING_SCHEMA', 'REMOTE_COMPUTE_REQUEST_SCHEMA', 'REMOTE_COMPUTE_RESULT_SCHEMA',
          'REMOTE_TASK_GRAPH_REQUEST_SCHEMA', 'REMOTE_TASK_GRAPH_RESULT_SCHEMA',
          'RESERVATION_LEDGER_SCHEMA', 'SPATIAL_TILE_LEASE_SCHEMA', 'SPATIAL_TILE_BOUNDARY_SCHEMA',
          'SPATIAL_TILE_EVENT_SCHEMA', 'LOCAL_ARTIFACT_CACHE_SCHEMA', 'DIRECT_UNICAST_PROTOCOL',
        ].map((k) => `export const ${k}="";`).join('') +
        'export const SPATIAL_TILE_STATES={};export const CONNECTION_PATHS={};export const ICE_TRANSPORT_POLICIES={};' +
        [
          'classifyConnectionPath', 'normalizeIceTransportPolicy', 'createResidentStageWorkerBackend',
          'createRemoteResultQuorumValidator', 'evaluateRemoteResultQuorum', 'createPlacementAdmissionPolicy',
          'evaluatePlacementAdmission', 'registerDefaultWorkerBootstrapURL', 'getDefaultWorkerBootstrapURL',
          'detectBrowserEnvironment', 'probeCapabilities', 'readCapabilityOverrides', 'inferHardwareTier',
          'defaultTierBudgets', 'computeHardwareFingerprint', 'buildPromotedRequiredLimits',
          'requestManagedGpuDevice', 'createCapabilityBenchmarkCache', 'classifyPerformance',
          'benchmarkCapabilities', 'recommendPixelRatio', 'sizeCountWorkload', 'sizeGrid3dWorkload',
          'sizeGrid2dWorkload', 'selectQualityPreset', 'sizeWorkload', 'createRuntimeBudgetGovernor',
        ].map((fn) => `export function ${fn}(){return {};}`).join('')
      );
    registerHooks({
      resolve(spec, ctx, next) {
        if (spec === 'three' || spec.startsWith('three/') || spec === 'three-webgpu-marching-cubes') {
          return { url: threeStubUrl, shortCircuit: true };
        }
        if (spec.endsWith('peercompute/core.js')) {
          return { url: peercomputeStubUrl, shortCircuit: true };
        }
        return next(spec, ctx);
      },
    });
  }

  const {
    hasScalarOrUnverifiedWorkgroupSize,
    normalizeOverlayEshkolLaw,
    stripNonScalarLaunchParams,
    bindOverlayEshkolLaw,
  } = await import('../src/visualization/sphPhaseDemoMount.js');

  const validHash = 'a1b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f60718293a4b5c6d7e8f90';
  const validWgslHash = 'f0e1d2c3b4a5968778695a4b3c2d1e0ff0e1d2c3b4a5968778695a4b3c2d1e0f';
  const validWgsl = '@compute @workgroup_size(64) fn p2g_scatter() {}';
  const normalizedLaw = normalizeOverlayEshkolLaw({
    lawHashSha256: validHash.toUpperCase(),
    wgslHashSha256: validWgslHash.toUpperCase(),
    wgsl: validWgsl,
    coupling: { bulkModulusFactor: 1.45, thermalAlphaFactor: 1.2 },
    schemaVersion: ESHKOL_LIVE_LAW_PANEL_SCHEMA,
  });
  assert.ok(normalizedLaw && Object.isFrozen(normalizedLaw) && Object.isFrozen(normalizedLaw.coupling));
  assert.equal(normalizedLaw.lawHashSha256, validHash);
  assert.equal(normalizedLaw.wgslHashSha256, validWgslHash);
  assert.equal(normalizedLaw.coupling.bulkModulusFactor, 1.45);
  assert.equal(normalizedLaw.coupling.thermalAlphaFactor, 1.2);

  /* Valid non-scalar WGSL variants (hex, trailing comma, comment containing scalar text) still pass */
  assert.equal(hasScalarOrUnverifiedWorkgroupSize('@compute @workgroup_size(0x40u) fn ok() {}'), false);
  assert.equal(hasScalarOrUnverifiedWorkgroupSize('@compute @workgroup_size(4, 4, 4,) fn ok() {}'), false);
  assert.equal(hasScalarOrUnverifiedWorkgroupSize('// @workgroup_size(1)\n@compute @workgroup_size(64) fn ok() {}'), false);
  assert.equal(hasScalarOrUnverifiedWorkgroupSize('/* @workgroup_size(1) */\n@compute @workgroup_size(8, 8) fn ok() {}'), false);
  assert.ok(
    normalizeOverlayEshkolLaw({
      lawHashSha256: validHash,
      wgsl: '@compute @workgroup_size(0x40u,) fn ok() {}',
      coupling: { bulkModulusFactor: 1, thermalAlphaFactor: 1 },
    }) !== null
  );

  /* Clamping positive finite coupling factors to [0.1, 10.0] */
  const clampedOverlayLaw = normalizeOverlayEshkolLaw({
    lawHashSha256: validHash,
    wgsl: validWgsl,
    coupling: { bulkModulusFactor: 50.0, thermalAlphaFactor: 0.001 },
  });
  assert.equal(clampedOverlayLaw.coupling.bulkModulusFactor, 10.0);
  assert.equal(clampedOverlayLaw.coupling.thermalAlphaFactor, 0.1);
  assert.equal(clampedOverlayLaw.wgslHashSha256, null);

  /* Fail-closed rejection of invalid / adversarial / oversized / scalar-workgroup bypass / wgslHash / NaN payloads */
  const failClosedPayloads = [
    null,
    [],
    { lawHashSha256: 'short', wgsl: validWgsl, coupling: { bulkModulusFactor: 1, thermalAlphaFactor: 1 } },
    { lawHashSha256: '<img src=x>', wgsl: validWgsl, coupling: { bulkModulusFactor: 1, thermalAlphaFactor: 1 } },
    { lawHashSha256: validHash, wgslHashSha256: '', wgsl: validWgsl, coupling: { bulkModulusFactor: 1, thermalAlphaFactor: 1 } },
    { lawHashSha256: validHash, wgslHashSha256: 'not-hex-hash', wgsl: validWgsl, coupling: { bulkModulusFactor: 1, thermalAlphaFactor: 1 } },
    { lawHashSha256: validHash, wgslHashSha256: 12345, wgsl: validWgsl, coupling: { bulkModulusFactor: 1, thermalAlphaFactor: 1 } },
    { lawHashSha256: validHash, wgsl: '   ', coupling: { bulkModulusFactor: 1, thermalAlphaFactor: 1 } },
    { lawHashSha256: validHash, wgsl: 'a'.repeat(260 * 1024), coupling: { bulkModulusFactor: 1, thermalAlphaFactor: 1 } },
    { lawHashSha256: validHash, wgsl: '@compute @workgroup_size(1) fn bad() {}', coupling: { bulkModulusFactor: 1, thermalAlphaFactor: 1 } },
    { lawHashSha256: validHash, wgsl: '@compute @workgroup_size(1, 1, 1) fn bad() {}', coupling: { bulkModulusFactor: 1, thermalAlphaFactor: 1 } },
    { lawHashSha256: validHash, wgsl: '@compute @workgroup_size(/*x*/ 1) fn bad() {}', coupling: { bulkModulusFactor: 1, thermalAlphaFactor: 1 } },
    { lawHashSha256: validHash, wgsl: '@compute @workgroup_size(/* outer /* inner */ outer */ 1) fn bad() {}', coupling: { bulkModulusFactor: 1, thermalAlphaFactor: 1 } },
    { lawHashSha256: validHash, wgsl: '@compute @workgroup_size(\n// comment\n1\n) fn bad() {}', coupling: { bulkModulusFactor: 1, thermalAlphaFactor: 1 } },
    { lawHashSha256: validHash, wgsl: '@compute @workgroup_size(1,) fn bad() {}', coupling: { bulkModulusFactor: 1, thermalAlphaFactor: 1 } },
    { lawHashSha256: validHash, wgsl: '@compute @workgroup_size(1, 1, 1,) fn bad() {}', coupling: { bulkModulusFactor: 1, thermalAlphaFactor: 1 } },
    { lawHashSha256: validHash, wgsl: '@compute @workgroup_size(0x1) fn bad() {}', coupling: { bulkModulusFactor: 1, thermalAlphaFactor: 1 } },
    { lawHashSha256: validHash, wgsl: '@compute @workgroup_size(0x1u, 0x1i) fn bad() {}', coupling: { bulkModulusFactor: 1, thermalAlphaFactor: 1 } },
    { lawHashSha256: validHash, wgsl: '@compute @ workgroup_size(1) fn bad() {}', coupling: { bulkModulusFactor: 1, thermalAlphaFactor: 1 } },
    { lawHashSha256: validHash, wgsl: '@compute @/*c*/workgroup_size(1) fn bad() {}', coupling: { bulkModulusFactor: 1, thermalAlphaFactor: 1 } },
    { lawHashSha256: validHash, wgsl: 'const W = 1u; @compute @workgroup_size(W) fn bad() {}', coupling: { bulkModulusFactor: 1, thermalAlphaFactor: 1 } },
    { lawHashSha256: validHash, wgsl: '@compute @workgroup_size(1 + 63) fn bad() {}', coupling: { bulkModulusFactor: 1, thermalAlphaFactor: 1 } },
    { lawHashSha256: validHash, wgsl: '@compute @workgroup_size(0, 64) fn bad() {}', coupling: { bulkModulusFactor: 1, thermalAlphaFactor: 1 } },
    { lawHashSha256: validHash, wgsl: '/* unterminated comment @workgroup_size(64)', coupling: { bulkModulusFactor: 1, thermalAlphaFactor: 1 } },
    { lawHashSha256: validHash, wgsl: validWgsl, coupling: { bulkModulusFactor: NaN, thermalAlphaFactor: 1 } },
    { lawHashSha256: validHash, wgsl: validWgsl, coupling: { bulkModulusFactor: 1, thermalAlphaFactor: 0 } },
    { lawHashSha256: validHash, wgsl: validWgsl, coupling: { bulkModulusFactor: -1, thermalAlphaFactor: 1 } },
    { lawHashSha256: validHash, wgsl: validWgsl, coupling: null },
  ];
  for (let i = 0; i < failClosedPayloads.length; i += 1) {
    assert.equal(
      normalizeOverlayEshkolLaw(failClosedPayloads[i]),
      null,
      `Fail-closed payload #${i} must return null`
    );
  }

  /* stripNonScalarLaunchParams uses Object.create(null), handles `toString` key safely, and never leaks [object Object] */
  const strippedLaunch = stripNonScalarLaunchParams({
    scenario: 'iron-ice-quench',
    engine: 'eshkol-sse1',
    adaptiveSync: true,
    residentStepsPerSchedule: 4,
    eshkolLawHash: validHash,
    eshkolLaw: {
      lawHashSha256: validHash,
      wgsl: validWgsl,
      coupling: { bulkModulusFactor: 1.45, thermalAlphaFactor: 1.2 },
    },
    nestedObject: { shouldNotLeak: true },
    nanValue: Number.NaN,
    nullValue: null,
  });
  assert.equal(Object.getPrototypeOf(strippedLaunch.scalarParams), null, 'scalarParams must be a null-prototype object');
  assert.equal('toString' in strippedLaunch.scalarParams, false, 'null-prototype scalarParams must not inherit toString');
  const encodedSearch = new URLSearchParams(Object.entries(strippedLaunch.scalarParams)).toString();
  assert.ok(!encodedSearch.includes('[object') && !encodedSearch.includes('%5Bobject') && !encodedSearch.includes('eshkolLaw='));
  assert.ok(encodedSearch.includes('scenario=iron-ice-quench'));
  assert.ok(encodedSearch.includes('engine=eshkol-sse1'));
  assert.ok(encodedSearch.includes('adaptiveSync=true'));
  assert.ok(encodedSearch.includes('residentStepsPerSchedule=4'));
  assert.equal(strippedLaunch.eshkolLaw?.lawHashSha256, validHash);

  const toStringKeyLaunch = stripNonScalarLaunchParams({
    scenario: 'iron-ice-quench',
    toString: 'safe-value',
    valueOf: '42',
  });
  assert.equal(Object.getPrototypeOf(toStringKeyLaunch.scalarParams), null);
  assert.equal(toStringKeyLaunch.scalarParams.toString, 'safe-value');
  const toStringEncoded = new URLSearchParams(Object.entries(toStringKeyLaunch.scalarParams)).toString();
  assert.ok(toStringEncoded.includes('toString=safe-value') && toStringEncoded.includes('valueOf=42'));

  /* bindOverlayEshkolLaw default-OFF vs valid active lifecycle & out-of-order concurrent save/restore stack */
  const mockGlobal = {};
  const { host: mockOverlayHost } = createMockDom();
  const offBinding = bindOverlayEshkolLaw(mockOverlayHost, { scenario: 'iron-ice-quench' }, mockGlobal);
  assert.equal(offBinding.eshkolLaw, null);
  assert.equal(typeof mockGlobal.__ULG_ACTIVE_ESHKOL_LAW__, 'undefined', 'Default-OFF must leave __ULG_ACTIVE_ESHKOL_LAW__ untouched');
  assert.equal(mockOverlayHost.children.length, 0, 'Default-OFF must create zero extra overlay DOM');

  const onBinding = bindOverlayEshkolLaw(
    mockOverlayHost,
    {
      scenario: 'iron-ice-quench',
      eshkolLaw: {
        lawHashSha256: validHash,
        wgsl: validWgsl,
        coupling: { bulkModulusFactor: 1.45, thermalAlphaFactor: 1.2 },
      },
    },
    mockGlobal
  );
  assert.ok(mockGlobal.__ULG_ACTIVE_ESHKOL_LAW__ && Object.isFrozen(mockGlobal.__ULG_ACTIVE_ESHKOL_LAW__));
  assert.equal(mockOverlayHost.children.length, 1);
  assert.equal(mockOverlayHost.children[0].id, 'sph-eshkol-law-badge');
  assert.equal(mockOverlayHost.children[0].textContent, `Eshkol Law: ${validHash.slice(0, 10)} (k=1.45x, a=1.20x)`);
  onBinding.release();
  assert.equal(mockGlobal.__ULG_ACTIVE_ESHKOL_LAW__, null, 'release() must clear __ULG_ACTIVE_ESHKOL_LAW__ to null');
  assert.equal(mockOverlayHost.children.length, 0, 'release() must remove badge DOM');

  /* Out-of-order concurrent stack (FIFO: A binds -> B binds -> A releases -> B remains -> B releases -> base/null) */
  const stackGlobal = {};
  const preExistingLaw = Object.freeze({ lawHashSha256: '0'.repeat(64), sentinel: true });
  stackGlobal.__ULG_ACTIVE_ESHKOL_LAW__ = preExistingLaw;
  const hashB = 'b'.repeat(64);
  const hashC = 'c'.repeat(64);
  const { host: hostA } = createMockDom();
  const { host: hostB } = createMockDom();
  const { host: hostC } = createMockDom();
  const bindA = bindOverlayEshkolLaw(hostA, {
    eshkolLaw: { lawHashSha256: validHash, wgsl: validWgsl, coupling: { bulkModulusFactor: 1.2, thermalAlphaFactor: 1.0 } },
  }, stackGlobal);
  const bindB = bindOverlayEshkolLaw(hostB, {
    eshkolLaw: { lawHashSha256: hashB, wgsl: validWgsl, coupling: { bulkModulusFactor: 1.8, thermalAlphaFactor: 1.1 } },
  }, stackGlobal);
  assert.equal(stackGlobal.__ULG_ACTIVE_ESHKOL_LAW__, bindB.eshkolLaw);
  bindA.release();
  assert.equal(stackGlobal.__ULG_ACTIVE_ESHKOL_LAW__, bindB.eshkolLaw, 'Releasing earlier overlay must not clobber newer active overlay');
  bindA.release(); /* idempotent double release */
  assert.equal(stackGlobal.__ULG_ACTIVE_ESHKOL_LAW__, bindB.eshkolLaw);
  bindB.release();
  assert.equal(stackGlobal.__ULG_ACTIVE_ESHKOL_LAW__, preExistingLaw, 'Emptying stack must restore pre-existing base value');

  /* Middle-out & LIFO restore order on fresh global (empty -> null) */
  const stackGlobal2 = {};
  const mA = bindOverlayEshkolLaw(hostA, {
    eshkolLaw: { lawHashSha256: validHash, wgsl: validWgsl, coupling: { bulkModulusFactor: 1.1, thermalAlphaFactor: 1.0 } },
  }, stackGlobal2);
  const mB = bindOverlayEshkolLaw(hostB, {
    eshkolLaw: { lawHashSha256: hashB, wgsl: validWgsl, coupling: { bulkModulusFactor: 1.5, thermalAlphaFactor: 1.0 } },
  }, stackGlobal2);
  const mC = bindOverlayEshkolLaw(hostC, {
    eshkolLaw: { lawHashSha256: hashC, wgsl: validWgsl, coupling: { bulkModulusFactor: 2.0, thermalAlphaFactor: 1.0 } },
  }, stackGlobal2);
  assert.equal(stackGlobal2.__ULG_ACTIVE_ESHKOL_LAW__, mC.eshkolLaw);
  mB.release();
  assert.equal(stackGlobal2.__ULG_ACTIVE_ESHKOL_LAW__, mC.eshkolLaw, 'Releasing middle overlay must keep top active');
  mC.release();
  assert.equal(stackGlobal2.__ULG_ACTIVE_ESHKOL_LAW__, mA.eshkolLaw, 'Releasing top must skip already-released middle and restore A');
  mA.release();
  assert.equal(stackGlobal2.__ULG_ACTIVE_ESHKOL_LAW__, null, 'Releasing final overlay on fresh global must restore null');

  receipts.phase9bWorkshopAndStudioLaw = {
    workshopHygieneViolations: workshopHygieneViolations.length,
    drawerCollapsedByDefault: true,
    normalizeFailClosedCasesVerified: failClosedPayloads.length,
    nullPrototypeScalarParamsVerified: true,
    urlSearchParamsNoObjectLeak: true,
    defaultOffGlobalUntouched: true,
    activeBadgeAndReleaseVerified: true,
    concurrentSaveRestoreStackVerified: true,
  };

  /* =========================================================================
   * 8. PHASE 10C GITHUB PAGES SUBPATH RESOLUTION AUDIT (STUDIO, QCL, WORKSHOP)
   * ========================================================================= */
  const studioAppPath = path.join(WORKTREE_ROOT, 'src', 'visualization', 'ulgSimStudioApp.js');
  const qclHtmlPath = path.join(WORKTREE_ROOT, 'ulg-apps', 'quantum-chip-lab', 'quantum-chip-lab.html');
  const studioAppCode = stripCommentsForJs(fs.readFileSync(studioAppPath, 'utf8'));
  const qclHtmlCode = fs.readFileSync(qclHtmlPath, 'utf8');

  const pagesSubpathChecks = [
    {
      label: 'src/visualization/ulgSimStudioApp.js',
      text: studioAppCode,
      emitterProd: "new URL('./service-assets/eshkol/ulg_mpm_emitter.mjs', document.baseURI).href",
      vmProd: "new URL('./service-assets/eshkol/vm', document.baseURI).href",
      emitterDev: "new URL('../../ulg-core/generated/ulg_mpm_emitter.mjs', import.meta.url).href",
    },
    {
      label: 'ulg-apps/quantum-chip-lab/quantum-chip-lab.html',
      text: qclHtmlCode,
      emitterProd: "new URL('../../service-assets/eshkol/ulg_mpm_emitter.mjs', document.baseURI).href",
      vmProd: "new URL('../../service-assets/eshkol/vm', document.baseURI).href",
      emitterDev: "'../../ulg-core/generated/ulg_mpm_emitter.mjs'",
    },
    {
      label: 'src/demos/ulgWorkshopDemo.js',
      text: workshopDemoCode,
      emitterProd: "new URL('./service-assets/eshkol/ulg_mpm_emitter.mjs', document.baseURI).href",
      vmProd: "new URL('./service-assets/eshkol/vm', document.baseURI).href",
      emitterDev: "new URL('../../ulg-core/generated/ulg_mpm_emitter.mjs', import.meta.url).href",
    },
  ];
  for (const spec of pagesSubpathChecks) {
    assert.ok(
      /\bconst\s+isViteProd\s*=\s*Boolean\(\s*import\.meta\.env\s*&&\s*import\.meta\.env\.PROD\s*\)/.test(spec.text),
      `${spec.label} must declare isViteProd = Boolean(import.meta.env && import.meta.env.PROD)`
    );
    assert.ok(spec.text.includes(spec.emitterProd), `${spec.label} must resolve prod emitter via document.baseURI`);
    assert.ok(spec.text.includes(spec.vmProd), `${spec.label} must resolve prod Eshkol VM via document.baseURI`);
    assert.ok(spec.text.includes(spec.emitterDev), `${spec.label} must preserve dev emitter fallback`);
    assert.ok(spec.text.includes("'/eshkol-vm'"), `${spec.label} must preserve dev '/eshkol-vm' fallback`);
  }
  assert.ok(studioAppCode.includes("'bottom:72px', 'z-index:9500', 'pointer-events:auto'"), 'Studio toggleBtn must preserve 37a00e02 layout/pointer-events');
  assert.ok(studioAppCode.includes("'bottom:114px', 'z-index:9500', 'pointer-events:auto', 'user-select:text'"), 'Studio drawer must preserve 37a00e02 layout/pointer-events/user-select');
  assert.ok(studioAppCode.includes("'max-height:calc(100vh - 140px)'"), 'Studio drawer must preserve 37a00e02 max-height');

  receipts.phase10cPagesSubpathResolution = {
    filesVerified: pagesSubpathChecks.map((s) => s.label),
    isViteProdResolvedAll: true,
    studioDrawerPointerEventsVerified: true,
  };

  /* =========================================================================
   * 9. PHASE 10B SODIUM-WATER LAB STATIC / XSS / ADR-0006 & ENGINE UNIT AUDIT
   * ========================================================================= */
  const swHtmlPath = path.join(WORKTREE_ROOT, 'ulg-apps', 'sodium-water-lab', 'sodium-water-lab.html');
  const swAppPath = path.join(WORKTREE_ROOT, 'ulg-apps', 'sodium-water-lab', 'sodiumWaterLabApp.js');
  const swEnginePath = path.join(WORKTREE_ROOT, 'ulg-core', 'runtime', 'sodiumWaterGpuEngine.js');
  assert.ok(fs.existsSync(swHtmlPath), 'Missing ulg-apps/sodium-water-lab/sodium-water-lab.html');
  assert.ok(fs.existsSync(swAppPath), 'Missing ulg-apps/sodium-water-lab/sodiumWaterLabApp.js');
  assert.ok(fs.existsSync(swEnginePath), 'Missing ulg-core/runtime/sodiumWaterGpuEngine.js');

  const swHtmlText = fs.readFileSync(swHtmlPath, 'utf8');
  const swAppText = fs.readFileSync(swAppPath, 'utf8');
  const swEngineText = fs.readFileSync(swEnginePath, 'utf8');
  const swAppCode = stripCommentsForJs(swAppText);
  const swEngineCode = stripCommentsForJs(swEngineText);

  const swForbidden = [
    { name: 'innerHTML', re: /\binnerHTML\b/ },
    { name: 'outerHTML', re: /\bouterHTML\b/ },
    { name: 'insertAdjacentHTML', re: /\binsertAdjacentHTML\b/ },
    { name: 'eval-call', re: /\beval\s*\(/ },
    { name: 'Function-ctor', re: /\bnew\s+Function\s*\(/ },
    { name: 'inline-onclick', re: /\bonclick\s*=/i },
    { name: 'external-cdn', re: /https?:\/\/(?:cdn\.|unpkg\.com|esm\.sh|jsdelivr\.net|cdnjs\.|fonts\.googleapis\.com)/i },
    { name: 'three-import', re: /\b(?:import|from|require)\b[^\n;]*['"]three(?:\/[^'"]*)?['"]/ },
    { name: 'src-visualization', re: /src\/visualization\// },
    { name: 'src-runtime-sph', re: /src\/runtime\/sph\// },
  ];
  const swViolations = [];
  for (const [label, text] of [
    ['ulg-apps/sodium-water-lab/sodium-water-lab.html', swHtmlText],
    ['ulg-apps/sodium-water-lab/sodiumWaterLabApp.js', swAppCode],
    ['ulg-core/runtime/sodiumWaterGpuEngine.js', swEngineCode],
  ]) {
    for (const pat of swForbidden) {
      if (pat.re.test(text)) swViolations.push(`${label}: matched ${pat.name}`);
    }
  }
  assert.equal(
    swViolations.length,
    0,
    `Phase 10B sodium-water-lab XSS/CDN/ADR-0006 audit failed: ${swViolations.join(', ')}`
  );
  assert.ok(
    !/<details\b[^>]*id="sw-esk-editor-drawer"[^>]*\bopen\b/i.test(swHtmlText),
    '#sw-esk-editor-drawer must be collapsed by default'
  );
  assert.ok(
    /\bconst\s+isViteProd\s*=\s*Boolean\(\s*import\.meta\.env\s*&&\s*import\.meta\.env\.PROD\s*\)/.test(swAppCode),
    'sodiumWaterLabApp.js must declare isViteProd for GitHub Pages subpath safety'
  );
  assert.ok(
    swAppCode.includes("new URL('../../service-assets/eshkol/ulg_sodium_water_emitter.mjs', document.baseURI).href"),
    'sodiumWaterLabApp.js must resolve prod sodium-water emitter via document.baseURI'
  );
  assert.ok(
    swAppCode.includes('window.__ULG_SODIUM_WATER_LAB__'),
    'sodiumWaterLabApp.js must expose read-only window.__ULG_SODIUM_WATER_LAB__ hook'
  );

  /* Verify vite.pages.config.mjs registers sodiumWaterLab entry cleanly */
  const vitePagesText = fs.readFileSync(path.join(WORKTREE_ROOT, 'vite.pages.config.mjs'), 'utf8');
  assert.ok(
    vitePagesText.includes('./ulg-apps/sodium-water-lab/sodium-water-lab.html'),
    'vite.pages.config.mjs must include sodium-water-lab.html entry point'
  );

  /* Verify pure Node ESM engine helpers, flat-water geometry, pre-WASM guards, mock-GPUDevice concurrency & staging */
  const {
    SODIUM_WATER_GPU_ENGINE_SCHEMA,
    SW_CONSTANTS,
    SW_REQUIRED_MODULES,
    buildSodiumWaterInitialState,
    splitSodiumWaterWgslModules,
    validateEskSourcePreWasm,
    compileEskWithWasm,
    createSodiumWaterGpuEngine,
  } = await import('../ulg-core/runtime/sodiumWaterGpuEngine.js');

  /* 9a. Flat top water layer & exact cap verification across 10K, 16K, 65K, 262K, and prime cap */
  const flatWaterReceipts = {};
  for (const testCap of [10000, 16384, 65536, 262144, 10007]) {
    const init = buildSodiumWaterInitialState(testCap);
    assert.equal(init.cap, testCap);
    assert.equal(init.nWater + init.nSodium, testCap, `Exact active cap mismatch for ${testCap}`);
    assert.equal(init.initialStats.nanCount, 0);
    assert.ok(init.initialStats.mNa > 0 && init.initialStats.mH2o > 0);
    assert.equal(init.initialStats.mNaoh, 0);
    assert.equal(init.initialStats.mH2, 0);

    let maxWaterY = -Infinity;
    let minWaterY = Infinity;
    for (let i = 0; i < init.nWater; i += 1) {
      const x = init.soa[4 * i + 0];
      const y = init.soa[4 * i + 1];
      const z = init.soa[4 * i + 2];
      assert.ok(x >= 0.20 - 1e-5 && x <= 2.80 + 1e-5, `Water x out of slab bounds: ${x}`);
      assert.ok(z >= 0.20 - 1e-5 && z <= 2.80 + 1e-5, `Water z out of slab bounds: ${z}`);
      assert.ok(y > 0.18 && y <= 1.00 + 1e-6, `Water y must satisfy (0.18, 1.00], got ${y}`);
      if (y > maxWaterY) maxWaterY = y;
      if (y < minWaterY) minWaterY = y;
    }

    let topLayerCount = 0;
    let topMinX = Infinity;
    let topMaxX = -Infinity;
    let topMinZ = Infinity;
    let topMaxZ = -Infinity;
    for (let i = 0; i < init.nWater; i += 1) {
      const y = init.soa[4 * i + 1];
      if (Math.abs(y - maxWaterY) < 1e-4) {
        topLayerCount += 1;
        const x = init.soa[4 * i + 0];
        const z = init.soa[4 * i + 2];
        if (x < topMinX) topMinX = x;
        if (x > topMaxX) topMaxX = x;
        if (z < topMinZ) topMinZ = z;
        if (z > topMaxZ) topMaxZ = z;
      }
    }
    const expectedTopCount = init.waterDims.nx * init.waterDims.nz;
    assert.equal(
      topLayerCount,
      expectedTopCount,
      `Cap ${testCap}: top water layer must be 100% full (${expectedTopCount}), got ${topLayerCount}`
    );
    assert.ok(topMinX < 0.35 && topMaxX > 2.65, `Cap ${testCap}: top water layer must span X basin`);
    assert.ok(topMinZ < 0.35 && topMaxZ > 2.65, `Cap ${testCap}: top water layer must span Z basin`);

    let minNaY = Infinity;
    let maxNaY = -Infinity;
    for (let k = 0; k < init.nSodium; k += 1) {
      const i = init.nWater + k;
      const y = init.soa[4 * i + 1];
      assert.ok(y >= 1.22 - 1e-5 && y <= 1.82 + 1e-5, `Cap ${testCap}: Na y out of [1.22, 1.82]: ${y}`);
      if (y < minNaY) minNaY = y;
      if (y > maxNaY) maxNaY = y;
    }
    assert.ok(minNaY - maxWaterY >= 0.22, `Cap ${testCap}: air gap must be >= 0.22 m`);
    flatWaterReceipts[testCap] = {
      nWater: init.nWater,
      nSodium: init.nSodium,
      waterDims: init.waterDims,
      topLayerCount,
      maxWaterY: Number(maxWaterY.toFixed(4)),
      minNaY: Number(minNaY.toFixed(4)),
    };
  }
  const swInit10k = buildSodiumWaterInitialState(10000);
  assert.ok(swInit10k.nWater > 8000 && swInit10k.nSodium >= 1000);

  /* 9b. Strict pre-WASM input guard rejects adversarial payloads BEFORE invoking WASM ccall */
  let mockWasmCcallCount = 0;
  const mockStrictEmitterMod = {
    ccall() {
      mockWasmCcallCount += 1;
      throw new Error('WASM ccall must NEVER be invoked for rejected input');
    },
    UTF8ToString() { return ''; },
    _free() {},
  };
  const adversarialEskInputs = [
    ';'.repeat(SW_CONSTANTS.MAX_ESK_SOURCE_BYTES + 1) + '\n(+ 1 2)',
    'é'.repeat(32769), // 32769 chars, 65538 UTF-8 bytes > 65536
    '(define (f x) (+ x 1))\0',
    '(define (f x) (+ x\x07 1))',
    '(define (f x) (+ x 1)',
    '(define (f x) (+ x 1)))',
    '('.repeat(65) + '1' + ')'.repeat(65),
    `(define (f x) (let* (${Array.from({ length: 65 }, (_, idx) => `(v${idx} ${idx})`).join(' ')}) v0))`,
    '(define (f x) "unterminated)',
  ];
  for (let i = 0; i < adversarialEskInputs.length; i += 1) {
    assert.throws(
      () => compileEskWithWasm(mockStrictEmitterMod, adversarialEskInputs[i], 'f32'),
      `Adversarial .esk case #${i} must be rejected before WASM ccall`
    );
  }
  assert.equal(mockWasmCcallCount, 0, 'Pre-WASM guard must block all adversarial inputs with 0 ccall invocations');

  /* 9c. Pure-Node mock GPUDevice verification: maxStorageBufferBindingSize, serialized pipelineOpQueue,
   *     telemetryEpoch across reset(), waitIfInFlight, and safe mapAsync after dispose() */
  const syntheticValidWgsl = SW_REQUIRED_MODULES.map(
    (modName) => `// === MODULE: ${modName} ===\n@compute @workgroup_size(64) fn ${modName}() {}\n`
  ).join('\n');

  function createMockSwGpuDevice({ maxStorageBufferBindingSize = 128 * 1024 * 1024 } = {}) {
    let activeErrorScopes = 0;
    let maxConcurrentErrorScopes = 0;
    let createdBuffers = [];
    let destroyedBufferCount = 0;
    let pendingTelemetryMaps = [];
    let getMappedRangeAfterDestroyCount = 0;

    const dev = {
      limits: { maxStorageBufferBindingSize, maxTextureDimension2D: 8192 },
      queue: {
        writeBuffer() {},
        submit() {},
        async onSubmittedWorkDone() {},
      },
      pushErrorScope() {
        activeErrorScopes += 1;
        if (activeErrorScopes > maxConcurrentErrorScopes) {
          maxConcurrentErrorScopes = activeErrorScopes;
        }
      },
      async popErrorScope() {
        await Promise.resolve();
        activeErrorScopes -= 1;
        return null;
      },
      createShaderModule() {
        return {
          async getCompilationInfo() { return { messages: [] }; },
        };
      },
      createComputePipeline({ label }) {
        return {
          label,
          getBindGroupLayout() { return {}; },
        };
      },
      async createComputePipelineAsync({ label }) {
        await Promise.resolve();
        return {
          label,
          getBindGroupLayout() { return {}; },
        };
      },
      createBindGroup() { return {}; },
      createCommandEncoder() {
        return {
          beginComputePass() {
            return {
              setPipeline() {},
              setBindGroup() {},
              dispatchWorkgroups() {},
              dispatchWorkgroupsIndirect() {},
              end() {},
            };
          },
          copyBufferToBuffer() {},
          finish() { return {}; },
        };
      },
      createBuffer({ size, usage, label }) {
        let destroyed = false;
        let mapped = false;
        let mappedData = new ArrayBuffer(size);
        const buf = {
          size,
          usage,
          label,
          get destroyed() { return destroyed; },
          mapAsync() {
            if (label === 'sw-telemetry-read') {
              return new Promise((resolve) => {
                pendingTelemetryMaps.push({
                  resolveWithTelemetry(tMaxK) {
                    const f32 = new Float32Array(mappedData);
                    const u32 = new Uint32Array(mappedData);
                    f32.fill(0);
                    f32[0] = 5700.0;
                    f32[2] = 5500.0;
                    f32[6] = tMaxK;
                    u32[12] = 0;
                    u32[15] = 64;
                    mapped = !destroyed;
                    resolve();
                  },
                });
              });
            }
            mapped = !destroyed;
            return Promise.resolve();
          },
          getMappedRange() {
            if (destroyed) {
              getMappedRangeAfterDestroyCount += 1;
              throw new Error('getMappedRange called on destroyed GPUBuffer');
            }
            if (!mapped) {
              throw new Error('getMappedRange called on unmapped GPUBuffer');
            }
            return mappedData;
          },
          unmap() {
            mapped = false;
          },
          destroy() {
            if (!destroyed) {
              destroyed = true;
              mapped = false;
              destroyedBufferCount += 1;
            }
          },
        };
        createdBuffers.push(buf);
        return buf;
      },
      inspect() {
        return {
          activeErrorScopes,
          maxConcurrentErrorScopes,
          createdBuffers: createdBuffers.length,
          destroyedBufferCount,
          pendingTelemetryMaps,
          getMappedRangeAfterDestroyCount,
        };
      },
    };
    return dev;
  }

  // L3: maxStorageBufferBindingSize enforcement & zero buffer leaks on failed boot
  const tinyLimitDev = createMockSwGpuDevice({ maxStorageBufferBindingSize: 1024 });
  await assert.rejects(
    () => createSodiumWaterGpuEngine(tinyLimitDev, { cap: 64, wgslSource: syntheticValidWgsl }),
    /maxStorageBufferBindingSize/i
  );
  assert.equal(
    tinyLimitDev.inspect().createdBuffers,
    tinyLimitDev.inspect().destroyedBufferCount,
    'Failed engine creation must destroy all partially allocated buffers'
  );

  // H1 + M1: serialized error scopes, telemetryEpoch across reset(), waitIfInFlight, safe dispose()
  const mockDev = createMockSwGpuDevice();
  const mockEng = await createSodiumWaterGpuEngine(mockDev, {
    cap: 64,
    wgslSource: syntheticValidWgsl,
  });
  // Concurrent swapWgslSource calls must never interleave pushErrorScope/popErrorScope
  const [swapA, swapB] = await Promise.all([
    mockEng.swapWgslSource(syntheticValidWgsl, 'sf64'),
    mockEng.swapWgslSource(syntheticValidWgsl, 'f32'),
  ]);
  assert.equal(swapA.ok, true);
  assert.equal(swapB.ok, true);
  assert.equal(mockDev.inspect().maxConcurrentErrorScopes, 1, 'pushErrorScope/popErrorScope must never interleave');
  assert.equal(mockDev.inspect().activeErrorScopes, 0);

  // M1a: telemetryEpoch ignores stale pre-reset readTelemetry()
  const staleTelePromise = mockEng.readTelemetry();
  assert.equal(mockDev.inspect().pendingTelemetryMaps.length, 1);
  mockEng.reset(); // bumps telemetryEpoch and resets lastTelemetry to t=0 (T_max = 300 K)
  mockDev.inspect().pendingTelemetryMaps.shift().resolveWithTelemetry(999.5);
  const staleTeleRes = await staleTelePromise;
  assert.ok(Math.abs(staleTeleRes.tMax - 300.0) < 1e-2, `Stale pre-reset telemetry must not clobber reset state (got ${staleTeleRes.tMax})`);
  assert.equal(mockEng.getStats().telemetryReadbacks, 0, 'Discarded pre-reset telemetry must not increment readback count');

  // M1b: waitIfInFlight queues behind in-flight mapAsync and reads fresh post-step telemetry
  const firstTelePromise = mockEng.readTelemetry();
  const waitedTelePromise = mockEng.readTelemetry({ waitIfInFlight: true });
  assert.equal(mockDev.inspect().pendingTelemetryMaps.length, 1);
  mockDev.inspect().pendingTelemetryMaps.shift().resolveWithTelemetry(512.0);
  await firstTelePromise;
  await Promise.resolve();
  assert.equal(mockDev.inspect().pendingTelemetryMaps.length, 1, 'waitIfInFlight must launch fresh read after prior completes');
  mockDev.inspect().pendingTelemetryMaps.shift().resolveWithTelemetry(777.25);
  const waitedTele = await waitedTelePromise;
  assert.ok(Math.abs(waitedTele.tMax - 777.25) < 1e-2, `waitIfInFlight must return fresh telemetry (got ${waitedTele.tMax})`);

  // M1c: dispose() while mapAsync is pending must NEVER call getMappedRange on destroyed buffer
  const disposeRacePromise = mockEng.readTelemetry();
  assert.equal(mockDev.inspect().pendingTelemetryMaps.length, 1);
  mockEng.dispose();
  mockDev.inspect().pendingTelemetryMaps.shift().resolveWithTelemetry(888.0);
  await disposeRacePromise;
  assert.equal(mockDev.inspect().getMappedRangeAfterDestroyCount, 0, 'readTelemetry must check disposed BEFORE getMappedRange');

  /* 9d. Asset staging, verify-pages-build.mjs, app registry & Hub link checks */
  const stageDryOut = execFileSync(
    process.execPath,
    [path.join(WORKTREE_ROOT, 'scripts', 'stage-service-assets.mjs'), '--dry-run', '--json'],
    { cwd: WORKTREE_ROOT, encoding: 'utf8' }
  );
  const stageSummary = JSON.parse(stageDryOut);
  const expectedSwStagedFiles = [
    'ulg_sodium_water_emitter.mjs',
    'ulg_sodium_water_emitter.wasm',
    'sodium_water_f32.wgsl',
    'sodium_water_sf64.wgsl',
    'sodium_water_multimat.esk',
  ];
  for (const fileName of expectedSwStagedFiles) {
    const match = stageSummary.staged.find(
      (item) =>
        String(item.target || '').endsWith(path.join('public', 'service-assets', 'eshkol', fileName)) &&
        (item.action === 'would-stage' || item.action === 'would-copy')
    );
    assert.ok(match, `stage-service-assets.mjs --dry-run must stage ${fileName} into public/service-assets/eshkol/`);
  }

  const { REQUIRED_SERVICE_ASSETS } = await import('../scripts/verify-pages-build.mjs');
  for (const reqAsset of [
    'ulg-apps/sodium-water-lab/sodium-water-lab.html',
    'service-assets/eshkol/ulg_sodium_water_emitter.mjs',
    'service-assets/eshkol/ulg_sodium_water_emitter.wasm',
    'service-assets/eshkol/sodium_water_f32.wgsl',
    'service-assets/eshkol/sodium_water_sf64.wgsl',
    'service-assets/eshkol/sodium_water_multimat.esk',
    'service-assets/eshkol/ulg_mpm_emitter.mjs',
    'service-assets/eshkol/ulg_mpm_emitter.wasm',
    'service-assets/eshkol/vm/eshkol-vm.js',
    'service-assets/eshkol/vm/eshkol-vm.wasm',
  ]) {
    assert.ok(
      REQUIRED_SERVICE_ASSETS.includes(reqAsset),
      `verify-pages-build.mjs REQUIRED_SERVICE_ASSETS must include ${reqAsset}`
    );
  }
  const verifyPagesCode = fs.readFileSync(path.join(WORKTREE_ROOT, 'scripts', 'verify-pages-build.mjs'), 'utf8');
  assert.ok(verifyPagesCode.includes(".endsWith('.mjs')"), 'verify-pages-build.mjs must scan .mjs files alongside .js');
  assert.ok(
    studioAppCode.includes('./ulg-apps/sodium-water-lab/sodium-water-lab.html'),
    'src/visualization/ulgSimStudioApp.js must expose Hub discovery link to sodium-water-lab.html'
  );

  const swEskSrc = fs.readFileSync(
    path.join(WORKTREE_ROOT, 'ulg-core', 'operators', 'sodium_water_multimat.esk'),
    'utf8'
  );
  const preWasmStats = validateEskSourcePreWasm(swEskSrc);
  assert.ok(preWasmStats.byteLen > 100 && preWasmStats.byteLen <= SW_CONSTANTS.MAX_ESK_SOURCE_BYTES);

  const { default: createSwEmitterModule } = await import('../ulg-core/generated/ulg_sodium_water_emitter.mjs');
  const swEmitterMod = await createSwEmitterModule();
  const swCompiledF32 = compileEskWithWasm(swEmitterMod, swEskSrc, 'f32');
  const swCompiledSf64 = compileEskWithWasm(swEmitterMod, swEskSrc, 'sf64');
  const swModsF32 = splitSodiumWaterWgslModules(swCompiledF32.wgsl);
  const swModsSf64 = splitSodiumWaterWgslModules(swCompiledSf64.wgsl);
  assert.equal(Object.keys(swModsF32).length, SW_REQUIRED_MODULES.length);
  assert.equal(Object.keys(swModsSf64).length, SW_REQUIRED_MODULES.length);

  receipts.phase10bSodiumWaterLab = {
    schema: SODIUM_WATER_GPU_ENGINE_SCHEMA,
    hygieneAndAdr0006Violations: swViolations.length,
    flatWaterTiersVerified: flatWaterReceipts,
    preWasmGuardBlockedCases: adversarialEskInputs.length,
    preWasmGuardCcallInvocations: mockWasmCcallCount,
    mockGpuDeviceAudit: {
      maxStorageLimitRejectedAndCleanedUp: true,
      maxConcurrentErrorScopes: mockDev.inspect().maxConcurrentErrorScopes,
      telemetryEpochResetGuarded: true,
      waitIfInFlightFreshReadVerified: true,
      getMappedRangeAfterDisposeCalls: mockDev.inspect().getMappedRangeAfterDestroyCount,
    },
    stagedSodiumWaterAssetsVerified: expectedSwStagedFiles.length,
    canonicalEskPreWasmStats: preWasmStats,
    wasmF32Modules: Object.keys(swModsF32).length,
    wasmSf64Modules: Object.keys(swModsSf64).length,
    wasmF32Bytes: swCompiledF32.wgslBytes,
    wasmSf64Bytes: swCompiledSf64.wgslBytes,
  };

  console.log('PASS test_phase4a_view_and_apps');
  console.log(JSON.stringify(receipts, null, 2));
}

await runAllTests();

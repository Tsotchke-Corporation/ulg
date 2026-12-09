import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  SPH_NATIVE_SURFACE_BOX_WIREFRAME_UNIFORM_BYTE_LENGTH,
  SPH_NATIVE_SURFACE_BOX_WIREFRAME_VERTEX_COUNT,
  SPH_NATIVE_SURFACE_BOX_WIREFRAME_WGSL,
  SPH_STAGED_CANDIDATE_PRESENTATION_DIFF_WGSL,
  buildNativeSurfaceCameraInteractionState,
  clampSurfaceMeshToWorldBounds,
  compactPositionCameraUniformPayload,
  createSphSurfaceDrawExecutionFromSurfaceVertices,
  finiteSurfaceBounds,
  finiteVector3,
  normalizeVector3ForUniform,
  packNativeSurfaceBoxWireframeUniforms,
  resolveCompactPositionSurfaceDrawState,
  resolveNativeSurfaceDrawInput,
  retainedSurfaceMeshBoundsStatus,
  settleNativeSurfaceCameraDampingForPresentationState,
  summarizeThreeCompactSurfaceVertexRows,
  surfaceBoundsPaddingMFromRadius,
  surfaceMeshWorldBounds
} from '../src/visualization/sphSceneWgslAndCameraMath.js';

import {
  averageBatchColor,
  computeClosureDerivedEmissiveTemperatureK,
  diagnosticRenderFieldResolutionForBudget,
  hasCpuSurfaceGeometryBatches,
  materialKeysFromReactionTable,
  nativeMarchingCubesDescriptorSignature,
  opticalTableMatchesMaterialBankWarmInputs,
  productMaterialKeysFromReactionTable,
  renderFieldRowsBufferByteLengthForSurfaceTable,
  resolveWorkerBackgroundImageUrl,
  summarizeDecodedRenderRows,
  summarizeNativeMarchingCubesAdapterCache,
  summarizeRenderFieldBufferVolumeDescriptors,
  summarizeResidentRenderFieldRowsBufferPool
} from '../src/visualization/sphSceneOpticalAndSurfaceHelpers.js';

import {
  addWorkerLaneSpatialKeyChurnCounter,
  buildCompactWorkerOffscreenResidentStageStatus,
  buildMlsMpmResidentStepSignature,
  buildMlsMpmResidentStepsSignature,
  buildPeerComputeRenderOwnershipPolicyRenderStateFields,
  buildResidentSurfaceDrawUnavailableRecord,
  buildWorkerOffscreenPresentationRenderStateFields,
  commitWorkerLaneSpatialKeyChurnCumulativeTotals,
  compactWorkerOffscreenRetainedCompactSnapshotStatus,
  createWorkerLaneSpatialKeyChurnCumulativeTotals,
  mlsMpmGpuParticleSignature,
  normalizeResidentStepCount,
  recordOptInSphCadenceTimelineEvent,
  resolveWorkerLaneRouteAdmission,
  resolveWorkerOffscreenResidentStageChainAutoSource,
  schroederRenderProxyNativeExecutorSignature,
  sphGpuParticleSignature,
  sphReactionTableSignature,
  workerLaneFailClosedReasonFromStatus,
  workerLaneFallbackError,
  workerLaneSeedLineageFromUpload,
  workerLaneSpatialKeyChurnCumulativeSnapshot
} from '../src/visualization/sphSceneHudAndWorkerTelemetry.js';

import {
  applySphNativeWebGpuSurfaceConsumerCandidateForegroundProof,
  applySphNativeWebGpuSurfaceConsumerOffscreenValidation,
  buildSphNativeSurfaceCandidateValidationSchedulerPublicState,
  buildStagedSphNativeSurfaceCandidateValidationResult,
  evaluateSphNativeSurfaceCandidatePublicationAdmission,
  lookupSphNativeSurfaceCandidateValidationCompletion,
  nativeSurfaceCompletionHandoffExactInteger,
  nativeSurfaceTemperatureAttachmentFingerprint,
  nativeSurfaceTemperatureAttachmentState,
  nativeSurfaceTemperatureLineageState,
  resolveSphNativeWebGpuSurfaceVisibleConsumerCapability,
  sphNativeSurfaceCandidateCommandFamilyKey,
  sphResidentSurfaceRefractionBackfaceCacheHit,
  stagedSphNativeSurfaceCandidateDrawPlan,
  validateSchroederNativeSurfaceTemperatureAttachmentRecord,
  validateSchroederNativeSurfaceTemperatureRecord
} from '../src/visualization/sphSceneCandidateValidationHelpers.js';

import {
  SPH_GPU_RENDER_FIELD_CELL_FLOATS,
  SPH_GPU_RENDER_SURFACE_VERTEX_FLOATS,
  SPH_RENDER_ROW_MAX_VOLUME_RATIO_J
} from '../src/runtime/sph/sphRenderGpuKernel.js';
import {
  SPH_RESIDENT_SURFACE_DRAW_COMPACT_POSITION_CAMERA_UNIFORM_BYTE_LENGTH
} from '../src/visualization/nativeSurfaceMaterialWgsl.js';
import {
  ULG_NATIVE_SURFACE_TEMPERATURE_LAYOUT_NAME,
  ULG_NATIVE_SURFACE_TEMPERATURE_ROWS_SCHEMA
} from '../src/visualization/nativeSurfaceTemperatureWgsl.js';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const EXTRACTED_LEAF_MODULES = Object.freeze([
  'src/visualization/sphSceneWgslAndCameraMath.js',
  'src/visualization/sphSceneOpticalAndSurfaceHelpers.js',
  'src/visualization/sphSceneHudAndWorkerTelemetry.js',
  'src/visualization/sphSceneCandidateValidationHelpers.js'
]);

function walkJsFiles(dirPath) {
  const results = [];
  for (const entry of readdirSync(dirPath, { withFileTypes: true })) {
    const full = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkJsFiles(full));
    } else if (entry.isFile() && entry.name.endsWith('.js')) {
      results.push(full);
    }
  }
  return results.sort();
}

function extractRelativeImportSpecifiers(source) {
  const specifiers = [];
  const regex = /(?:import|export)\s+(?:[^'"]*?\s+from\s+)?['"]([^'"]+)['"]/g;
  let match;
  while ((match = regex.exec(source)) !== null) {
    specifiers.push(match[1]);
  }
  return specifiers;
}

function findCircularSccs(filePaths) {
  const normalized = filePaths.map((file) => path.normalize(file));
  const nodeSet = new Set(normalized);
  const adj = new Map(normalized.map((file) => [file, []]));
  for (const file of normalized) {
    const source = readFileSync(file, 'utf8');
    for (const spec of extractRelativeImportSpecifiers(source)) {
      if (!spec.startsWith('.')) continue;
      const target = path.normalize(path.resolve(path.dirname(file), spec));
      if (nodeSet.has(target)) {
        adj.get(file).push(target);
      }
    }
  }

  let index = 0;
  const stack = [];
  const onStack = new Set();
  const indices = new Map();
  const lowlink = new Map();
  const circularSccs = [];

  function strongConnect(v) {
    indices.set(v, index);
    lowlink.set(v, index);
    index += 1;
    stack.push(v);
    onStack.add(v);

    for (const w of adj.get(v) || []) {
      if (!indices.has(w)) {
        strongConnect(w);
        lowlink.set(v, Math.min(lowlink.get(v), lowlink.get(w)));
      } else if (onStack.has(w)) {
        lowlink.set(v, Math.min(lowlink.get(v), indices.get(w)));
      }
    }

    if (lowlink.get(v) === indices.get(v)) {
      const component = [];
      while (true) {
        const w = stack.pop();
        onStack.delete(w);
        component.push(w);
        if (w === v) break;
      }
      if (component.length > 1 || (adj.get(v) || []).includes(v)) {
        circularSccs.push(component.map((item) => path.relative(REPO_ROOT, item)));
      }
    }
  }

  for (const file of normalized) {
    if (!indices.has(file)) strongConnect(file);
  }
  return circularSccs;
}

test('sphPhaseScene.js and all 4 extracted leaf modules pass node --check and stay under 2000 LOC', () => {
  for (const relPath of ['src/visualization/sphPhaseScene.js', ...EXTRACTED_LEAF_MODULES]) {
    const fullPath = path.join(REPO_ROOT, relPath);
    execFileSync(process.execPath, ['--check', fullPath], { stdio: 'pipe' });
  }
  for (const relPath of EXTRACTED_LEAF_MODULES) {
    const lineCount = readFileSync(path.join(REPO_ROOT, relPath), 'utf8').split('\n').length;
    assert.ok(
      lineCount <= 2000,
      `${relPath} must remain a compact leaf module <= 2000 lines (observed ${lineCount})`
    );
  }
});

test('extracted leaf modules have zero Three.js, DOM, or sphPhaseScene back-edge dependencies', () => {
  for (const relPath of EXTRACTED_LEAF_MODULES) {
    const startPath = path.normalize(path.join(REPO_ROOT, relPath));
    const visited = new Set();
    const queue = [startPath];
    while (queue.length > 0) {
      const current = queue.pop();
      if (visited.has(current)) continue;
      visited.add(current);
      const source = readFileSync(current, 'utf8');
      if (current === startPath) {
        assert.doesNotMatch(
          source,
          /\bdocument\.|\bwindow\./,
          `${relPath} must remain DOM-free for pure-Node execution`
        );
      }
      for (const spec of extractRelativeImportSpecifiers(source)) {
        assert.equal(
          spec === 'three' || spec.startsWith('three/') || spec === 'three-webgpu-marching-cubes',
          false,
          `${relPath} transitively imports Three.js specifier "${spec}" via ${path.relative(REPO_ROOT, current)}`
        );
        if (spec.startsWith('.')) {
          const target = path.normalize(path.resolve(path.dirname(current), spec));
          const targetRel = path.relative(REPO_ROOT, target);
          assert.notEqual(
            targetRel,
            'src/visualization/sphPhaseScene.js',
            `${relPath} must never import sphPhaseScene.js`
          );
          assert.notEqual(
            targetRel,
            'src/visualization/sphPhaseSceneContracts.js',
            `${relPath} must never import Three-coupled sphPhaseSceneContracts.js`
          );
          queue.push(target);
        }
      }
    }
  }
});

test('static import graph confirms 0 circular SCCs across all of src/visualization/ and src/runtime/', () => {
  const vizFiles = walkJsFiles(path.join(REPO_ROOT, 'src', 'visualization'));
  const runtimeFiles = walkJsFiles(path.join(REPO_ROOT, 'src', 'runtime'));
  const allFiles = [...vizFiles, ...runtimeFiles];
  assert.ok(allFiles.length >= 500, `expected >= 500 JS modules, got ${allFiles.length}`);
  const circularSccs = findCircularSccs(allFiles);
  assert.deepEqual(
    circularSccs,
    [],
    `expected 0 circular SCCs across src/visualization/ and src/runtime/, found: ${JSON.stringify(circularSccs)}`
  );
});

test('sphSceneWgslAndCameraMath WGSL syntax templates, camera uniforms, bounds math, and damping settle', () => {
  // WGSL templates: entry points, bindings, and balanced braces
  for (const [name, wgsl] of [
    ['SPH_NATIVE_SURFACE_BOX_WIREFRAME_WGSL', SPH_NATIVE_SURFACE_BOX_WIREFRAME_WGSL],
    ['SPH_STAGED_CANDIDATE_PRESENTATION_DIFF_WGSL', SPH_STAGED_CANDIDATE_PRESENTATION_DIFF_WGSL]
  ]) {
    assert.ok(wgsl.length > 200, `${name} must be non-empty`);
    const opens = (wgsl.match(/\{/g) || []).length;
    const closes = (wgsl.match(/\}/g) || []).length;
    assert.equal(opens, closes, `${name} must have balanced braces`);
  }
  assert.match(SPH_NATIVE_SURFACE_BOX_WIREFRAME_WGSL, /struct BoxParams/);
  assert.match(SPH_NATIVE_SURFACE_BOX_WIREFRAME_WGSL, /@vertex[\s\S]*fn vs_main/);
  assert.match(SPH_NATIVE_SURFACE_BOX_WIREFRAME_WGSL, /@fragment[\s\S]*fn fs_main/);
  assert.equal(SPH_NATIVE_SURFACE_BOX_WIREFRAME_VERTEX_COUNT, 24);
  assert.equal(SPH_NATIVE_SURFACE_BOX_WIREFRAME_UNIFORM_BYTE_LENGTH, 96);
  assert.match(SPH_STAGED_CANDIDATE_PRESENTATION_DIFF_WGSL, /@compute @workgroup_size\(8, 8, 1\)/);
  assert.match(SPH_STAGED_CANDIDATE_PRESENTATION_DIFF_WGSL, /workgroupBarrier\(\)/);
  assert.match(SPH_STAGED_CANDIDATE_PRESENTATION_DIFF_WGSL, /atomicAdd\(&changed_pixels\.value/);

  // Vector & uniform packing math
  assert.deepEqual(finiteVector3([1, Number.NaN, 3], [0, 2, 0]), [1, 2, 3]);
  const unit = normalizeVector3ForUniform([3, 4, 0]);
  assert.ok(Math.abs(unit[0] - 0.6) < 1e-12 && Math.abs(unit[1] - 0.8) < 1e-12 && unit[2] === 0);
  assert.deepEqual(normalizeVector3ForUniform([0, 0, 0], [0, 1, 0]), [0, 1, 0]);

  const identityMat4 = [
    1, 0, 0, 0,
    0, 1, 0, 0,
    0, 0, 1, 0,
    0, 0, 0, 1
  ];
  const boxUniforms = packNativeSurfaceBoxWireframeUniforms({
    viewProjection: { elements: identityMat4 },
    dims: [0.4, 0.5, 0.6],
    colorRgb: [0.2, 0.7, 0.9],
    opacity: 0.55
  });
  assert.equal(boxUniforms.byteLength, 96);
  assert.ok(Math.abs(boxUniforms[0] - 1) < 1e-6);
  assert.ok(Math.abs(boxUniforms[16] - 0.4) < 1e-6);
  assert.ok(Math.abs(boxUniforms[17] - 0.5) < 1e-6);
  assert.ok(Math.abs(boxUniforms[18] - 0.6) < 1e-6);
  assert.ok(Math.abs(boxUniforms[23] - 0.55) < 1e-6);

  // Compact-position draw state & 320-byte uniform payload packing
  const drawState = resolveCompactPositionSurfaceDrawState({
    sourceVertexRowCount: 90,
    compactPositionRowsStrideFloats: 4,
    surfaces: [{
      surfaceIndex: 2,
      triangleCount: 30,
      materialId: 7,
      phaseId: 1,
      boundsCenterM: [0.1, 0.2, 0.3],
      boundsRadiusM: 0.15,
      emissiveTemperatureK: 1850
    }],
    positionTransform: { enabled: true, scaleM: 0.5, originM: [0.01, 0.02, 0.03], gridBias: 0.25 },
    positionClamp: { enabled: true, minM: [0, 0, 0], maxM: [0.5, 0.5, 0.5] }
  });
  assert.equal(drawState.vertexCount, 90);
  assert.equal(drawState.surfaceIndex, 2);
  assert.equal(drawState.positionTransformEnabled, 1);
  assert.equal(drawState.emissiveTemperatureK, 1850);

  const payload = compactPositionCameraUniformPayload({
    viewProjection: identityMat4,
    inverseViewProjection: identityMat4,
    compactPositionDrawState: drawState,
    cameraPosition: [1.5, 2.5, 3.5],
    lightingProfile: {
      nativeAmbientSuppression: 0.25,
      nativeDirectSuppression: 0.5,
      nativeEnvironmentSuppression: 0.75
    }
  });
  assert.equal(payload.byteLength, SPH_RESIDENT_SURFACE_DRAW_COMPACT_POSITION_CAMERA_UNIFORM_BYTE_LENGTH);
  const view = new DataView(payload);
  assert.equal(view.getUint32(64 + 0, true), 90);
  assert.equal(view.getUint32(64 + 8, true), 2);
  assert.ok(Math.abs(view.getFloat32(64 + 88, true) - 0.25) < 1e-6);
  assert.ok(Math.abs(view.getFloat32(64 + 176, true) - 1.5) < 1e-6);
  assert.ok(Math.abs(view.getFloat32(64 + 188, true) - 1850) < 1e-3);
  assert.ok(Math.abs(view.getFloat32(256 + 0, true) - 1) < 1e-6);

  // Native surface draw input resolution (invalid lineage vs compact-position + temperature)
  const rejected = resolveNativeSurfaceDrawInput({}, { successorSurfaceLineageReady: false });
  assert.equal(rejected.layout, 'successor-surface-lineage-invalid');
  const fakeBuf = { label: 'pos' };
  const fakeNorm = { label: 'norm' };
  const fakeTemp = { label: 'temp' };
  const resolved = resolveNativeSurfaceDrawInput({
    directCompactPositionDraw: true,
    sourceVertexRowCount: 7,
    compactPositionRowsBuffer: fakeBuf,
    compactPositionRowsBufferByteLength: 7 * 16,
    compactPositionRowsSurfaceGenerationId: 12,
    compactPositionRowsVolumeGenerationId: 4,
    compactNormalRowsBuffer: fakeNorm,
    compactNormalRowsBufferByteLength: 7 * 4,
    compactNormalRowsBufferRowCount: 7,
    compactNormalRowsSchema: 'peercompute.webgpu-marching-cubes.packed-normal-rows.v0',
    compactNormalRowsLayoutName: 'peercompute.webgpu-marching-cubes.layout.normal-octahedral-snorm16x2.v0',
    compactNormalRowsEncoding: 'octahedral-snorm16x2',
    compactNormalRowsSemantic: 'oriented-scalar-gradient',
    compactNormalRowsSourceSemantic: 'scalar-gradient',
    compactNormalRowsNormalSign: -1,
    compactNormalRowsAdditionalSubmitCount: 0,
    compactNormalRowsSurfaceGenerationId: 12,
    compactNormalRowsVolumeGenerationId: 4,
    compactTemperatureRowsBuffer: fakeTemp,
    compactTemperatureRowsBufferByteLength: 7 * 4,
    compactTemperatureRowsBufferRowCount: 7,
    compactTemperatureRowsSchema: ULG_NATIVE_SURFACE_TEMPERATURE_ROWS_SCHEMA,
    compactTemperatureRowsLayoutName: ULG_NATIVE_SURFACE_TEMPERATURE_LAYOUT_NAME,
    compactTemperatureRowsEncoding: 'f32-kelvin',
    compactTemperatureRowsSemantic: 'density-weighted-render-field-temperature-k',
    compactTemperatureRowsCoverageComplete: true,
    compactTemperatureRowsAdditionalSubmitCount: 1,
    compactTemperatureRowsSurfaceGenerationId: 12,
    compactTemperatureRowsVolumeGenerationId: 4
  });
  assert.equal(resolved.layout, 'webgpu-marching-cubes-compact-position-rows');
  assert.equal(resolved.sourceVertexRowCount, 6);
  assert.equal(resolved.normalAttribute, true);
  assert.equal(resolved.temperatureAttribute, true);

  // Compact vertex row summarization
  const vertexRows = new Float32Array(SPH_GPU_RENDER_SURFACE_VERTEX_FLOATS * 3);
  for (let i = 0; i < 3; i += 1) {
    vertexRows[i * SPH_GPU_RENDER_SURFACE_VERTEX_FLOATS + 0] = 1;
    vertexRows[i * SPH_GPU_RENDER_SURFACE_VERTEX_FLOATS + 15] = 1;
  }
  const rowSummary = summarizeThreeCompactSurfaceVertexRows(vertexRows);
  assert.equal(rowSummary.vertexCount, 3);
  assert.equal(rowSummary.triangleCount, 1);
  assert.equal(rowSummary.activeSurfaceCount, 1);
  const execSummary = createSphSurfaceDrawExecutionFromSurfaceVertices({ vertexRows });
  assert.equal(execSummary.status, 'surface-draw-metadata-ready');

  // Mesh world bounds & clamping
  const mesh = {
    geometry: {
      attributes: {
        position: {
          array: new Float32Array([-2, 0, 0, 2, 0, 0]),
          count: 2,
          itemSize: 3,
          needsUpdate: false
        }
      },
      drawRange: { start: 0, count: 2 }
    }
  };
  assert.equal(finiteSurfaceBounds({ min: [0, 0, 0], max: [1, 1, 1] }).max[0], 1);
  assert.equal(finiteSurfaceBounds({ min: [Number.NaN, 0, 0], max: [1, 1, 1] }), null);
  const beforeBounds = surfaceMeshWorldBounds(mesh, { refEdgeM: 1, fieldPadding: 0.22 });
  assert.ok(beforeBounds.max[0] > 1.0);
  const clipStatusBefore = retainedSurfaceMeshBoundsStatus(
    mesh,
    { bounds: { min: [0, 0, 0], max: [1, 1, 1] }, paddingM: 0.05 },
    { refEdgeM: 1, fieldPadding: 0.22 }
  );
  assert.equal(clipStatusBefore.within, false);
  const clamped = clampSurfaceMeshToWorldBounds(mesh, {
    minWorld: [0, 0, 0],
    maxWorld: [1, 1, 1],
    refEdgeM: 1,
    fieldPadding: 0.22
  });
  assert.equal(clamped.clampedVertexCount, 2);
  assert.equal(mesh.geometry.attributes.position.needsUpdate, true);
  assert.equal(surfaceBoundsPaddingMFromRadius(0.02), 0.06);
  assert.equal(surfaceBoundsPaddingMFromRadius(0.2), 0.15);

  // Camera damping settlement state machine
  const interaction = buildNativeSurfaceCameraInteractionState({
    active: false,
    sequence: 4,
    startSequence: 2,
    endSequence: 2,
    dampingSettledEndSequence: 1,
    lastEvent: 'end',
    lastEventAtMs: 100
  });
  let settledSeq = null;
  const mockControls = { enableDamping: true, update() { return true; } };
  const settleResult = settleNativeSurfaceCameraDampingForPresentationState({
    interaction,
    expectedInteractionEndSequence: 2,
    dampingSettledEndSequence: 1,
    controls: mockControls,
    onSettled: (seq) => { settledSeq = seq; },
    nowMsFn: () => 250
  });
  assert.equal(settleResult.status, 'native-surface-camera-damping-settled');
  assert.equal(settleResult.settled, true);
  assert.equal(settleResult.controlsChanged, true);
  assert.equal(settledSeq, 2);
  assert.equal(mockControls.enableDamping, true);
});

test('sphSceneOpticalAndSurfaceHelpers color, thermal emission, row summary, and descriptor helpers', () => {
  // Batch color averaging & clamping
  assert.deepEqual(averageBatchColor({ averageColorRgb: [1.5, -0.2, 0.5] }), [1, 0, 0.5]);
  const avg = averageBatchColor({
    count: 2,
    colorsRgb: new Float32Array([0.2, 0.4, 0.6, 0.8, 0.6, 0.4])
  });
  assert.ok(Math.abs(avg[0] - 0.5) < 1e-6 && Math.abs(avg[1] - 0.5) < 1e-6 && Math.abs(avg[2] - 0.5) < 1e-6);
  assert.equal(hasCpuSurfaceGeometryBatches([{ count: 1, normalizedPositions: [0, 0, 0], colorsRgb: [1, 1, 1] }]), true);

  // Closure-derived thermal emission temperature (blackbody band matching)
  const ironProps = {
    transitions: [
      { from: 'solid', to: 'liquid', temperatureK: 1811 },
      { from: 'liquid', to: 'gas', temperatureK: 3134 }
    ]
  };
  const waterProps = {
    transitions: [
      { from: 'solid', to: 'liquid', temperatureK: 273.15 },
      { from: 'liquid', to: 'gas', temperatureK: 373.15 }
    ]
  };
  assert.equal(
    computeClosureDerivedEmissiveTemperatureK({ phase: 'liquid', properties: ironProps, liveMaxTemperatureK: 2050 }),
    2050
  );
  assert.equal(
    computeClosureDerivedEmissiveTemperatureK({ phase: 'liquid', properties: ironProps, liveMaxTemperatureK: 300 }),
    1811
  );
  assert.equal(
    computeClosureDerivedEmissiveTemperatureK({ phase: 'gas', properties: ironProps, liveMaxTemperatureK: 3400 }),
    3400
  );
  // Water solid must NOT glow when molten iron raises global liveMaxTemperatureK to 2000K
  assert.equal(
    computeClosureDerivedEmissiveTemperatureK({ phase: 'solid', properties: waterProps, liveMaxTemperatureK: 2000 }),
    0
  );

  // Render-field resolution budget & byte length
  assert.equal(diagnosticRenderFieldResolutionForBudget(4, { maxFieldCells: 8_000, maxResolution: 64 }), 12);
  assert.equal(
    renderFieldRowsBufferByteLengthForSurfaceTable({ totalFieldCells: 100 }),
    100 * SPH_GPU_RENDER_FIELD_CELL_FLOATS * Float32Array.BYTES_PER_ELEMENT
  );

  // Decoded render row summarization (mass-weighted COM + volume-ratio cap detection)
  const decodedSummary = summarizeDecodedRenderRows({
    rows: [
      {
        index: 0,
        materialId: 1,
        material: 'h2o',
        phaseId: 1,
        phase: 'liquid',
        renderDomainId: 0,
        positionM: [0, 0, 0],
        massKg: 1,
        particleRadiusM: 0.01,
        volumeRatioJ: 1.0,
        temperatureK: 300,
        pressurePa: 101325,
        status: 1
      },
      {
        index: 1,
        materialId: 1,
        material: 'h2o',
        phaseId: 1,
        phase: 'liquid',
        renderDomainId: 0,
        positionM: [3, 0, 0],
        massKg: 2,
        particleRadiusM: 0.02,
        volumeRatioJ: SPH_RENDER_ROW_MAX_VOLUME_RATIO_J,
        temperatureK: 310,
        pressurePa: 101325,
        status: 1
      }
    ]
  });
  assert.equal(decodedSummary.particleCount, 2);
  assert.ok(Math.abs(decodedSummary.centerOfMassM[0] - 2.0) < 1e-12);
  assert.equal(decodedSummary.volumeRatioCapBoundary, true);
  assert.equal(decodedSummary.volumeRatioCapBoundaryCount, 1);

  // Descriptor / reaction key / URL / cache summary helpers
  assert.equal(
    resolveWorkerBackgroundImageUrl('assets/sky.jpg', 'https://example.test/app/index.html'),
    'https://example.test/app/assets/sky.jpg'
  );
  assert.equal(resolveWorkerBackgroundImageUrl('data:image/png;base64,AAAA'), 'data:image/png;base64,AAAA');
  assert.deepEqual(
    [...materialKeysFromReactionTable({ metadata: [{ a: 'fe', b: 'o2', product: 'fe2o3' }] })].sort(),
    ['fe', 'fe2o3', 'o2']
  );
  assert.deepEqual(
    [...productMaterialKeysFromReactionTable({ metadata: [{ a: 'fe', b: 'o2', product: 'fe2o3' }] })],
    ['fe2o3']
  );
  const descSummary = summarizeRenderFieldBufferVolumeDescriptors([{ ok: true, surfaceKey: 'h2o|liquid' }, { ok: false, surfaceKey: 'fe|solid' }]);
  assert.equal(descSummary.status, 'render-field-buffer-volume-descriptors-partial');
  assert.equal(descSummary.readyCount, 1);
  assert.equal(descSummary.blockedCount, 1);
  assert.match(nativeMarchingCubesDescriptorSignature({ surfaceIndex: 3, surfaceKey: 'fe|liquid', dims: [32, 32, 32] }), /dims=32x32x32/);
  assert.equal(opticalTableMatchesMaterialBankWarmInputs({ materialPropertyBankPbrWarmInputRowCount: 0 }, null), true);
  assert.equal(summarizeResidentRenderFieldRowsBufferPool(null).status, 'render-field-rows-buffer-pool-empty');
  assert.equal(summarizeNativeMarchingCubesAdapterCache(null).status, 'native-marching-cubes-adapter-cache-unavailable');
});

test('sphSceneHudAndWorkerTelemetry signatures, snapshot compaction, spatial-key churn, and cadence events', () => {
  // Compact snapshot stripping
  const compacted = compactWorkerOffscreenRetainedCompactSnapshotStatus({
    status: 'snapshot-ready',
    compactBufferSnapshot: {
      schema: 'peercompute.ulg.remote-task-graph-compact-buffer-snapshot.v0',
      status: 'captured',
      step: 42,
      time: 0.42,
      topologyEpoch: 7,
      sharedSlotIdentityVerified: true,
      payloadBytes: new Uint8Array(64)
    }
  });
  assert.equal(compacted.compactBufferSnapshot, null);
  assert.equal(compacted.compactBufferSnapshotStep, 42);
  assert.equal(compacted.compactBufferSnapshotSharedSlotIdentityVerified, true);

  // Signatures & HUD fields
  const sphSig = sphGpuParticleSignature({ particleCount: 512, step: 10, time: 0.1, state: { byteLength: 8192 }, thermo: { byteLength: 4096 } });
  const mlsSig = mlsMpmGpuParticleSignature({ particleCount: 512, step: 10, time: 0.1, mechanics: { byteLength: 16384 }, mechanicsDtS: 0.001 });
  assert.match(sphSig, /^512\|10\|0\.1\|8192\|4096/);
  assert.match(mlsSig, /^512\|10\|0\.1\|16384/);
  const stepSig = buildMlsMpmResidentStepSignature({
    sphParticleState: { particleCount: 512, step: 10, time: 0.1, smoothingLengthM: 0.02 },
    mlsMpmParticleState: { particleCount: 512, step: 10, time: 0.1, mechanicsDtS: 0.001 },
    dims: [0.4, 0.4, 0.4]
  });
  const stepsSig = buildMlsMpmResidentStepsSignature({ stepSignature: stepSig, stepCount: 4, schroederSimulation: true });
  assert.ok(stepsSig.includes('|4|') && stepsSig.includes('|ss=1|'));
  assert.equal(normalizeResidentStepCount(0), 1);
  assert.equal(sphReactionTableSignature(null), 'no-reaction-table');
  assert.ok(schroederRenderProxyNativeExecutorSignature({ residentExecutionGeneration: 5 }).includes('||5||'));
  assert.equal(buildPeerComputeRenderOwnershipPolicyRenderStateFields({ effectiveMode: 'worker' }).peerComputeRenderOwnershipPolicyEffectiveMode, 'worker');
  assert.equal(buildWorkerOffscreenPresentationRenderStateFields({ displayOwner: 'worker' }).workerOffscreenPresentationDisplayOwner, 'worker');
  assert.equal(buildResidentSurfaceDrawUnavailableRecord('test-reason').status, 'resident-surface-draw-unavailable');
  assert.equal(buildCompactWorkerOffscreenResidentStageStatus({ status: 'ok', stageId: 'g2p' }).stageId, 'g2p');
  assert.equal(resolveWorkerOffscreenResidentStageChainAutoSource({ baseSphState: { step: 3 }, baseMlsState: { step: 3 } }).sourceStep, 3);

  // Worker-lane errors, admission, seed lineage
  const err = workerLaneFallbackError('lane-timeout', '500ms');
  assert.equal(err.workerLaneFallbackReason, 'lane-timeout');
  assert.equal(workerLaneFailClosedReasonFromStatus({ errorMessage: 'worker failed closed: stale-epoch' }), 'stale-epoch');
  assert.deepEqual(
    workerLaneSeedLineageFromUpload({
      storageGeneration: 1, physicsTick: 2, physicsSubstep: 0,
      positionEpoch: 3, topologyEpoch: 4, chartEpoch: 5, levelEpoch: 6, supportEpoch: 7
    }).missing,
    []
  );
  assert.equal(
    resolveWorkerLaneRouteAdmission({
      policyAdmission: { requested: true, eligible: true },
      bridge: null
    }).reason,
    'worker-lane-bridge-unavailable'
  );

  // Spatial-key churn cumulative accumulator + saturation guard
  const totals = createWorkerLaneSpatialKeyChurnCumulativeTotals();
  commitWorkerLaneSpatialKeyChurnCumulativeTotals({
    totals,
    requested: true,
    scheduleId: 'sched-1',
    laneId: 'lane-1',
    stateKey: 'state-1',
    authorityStatus: 'state-manager-committed-worker-schedule',
    terminalFenceSatisfied: true,
    terminalFenceAuthorityAdmissionReady: true,
    observation: {
      scheduleId: 'sched-1',
      laneId: 'lane-1',
      stateKey: 'state-1',
      requested: true,
      applicable: true,
      ready: true,
      status: 'spatial-key-churn-observation-ready',
      expectedRecordCount: 4,
      decodedRecordCount: 4,
      observedRecordCount: 4,
      scheduleTotals: {
        comparedActiveParticleCount: 100,
        spatialKeyChangedParticleCount: 25,
        zeroSpatialKeyChangeRecordCount: 1,
        maxAbsCellDelta: [2, 1, 0]
      }
    }
  });
  const snap = workerLaneSpatialKeyChurnCumulativeSnapshot(totals);
  assert.equal(snap.coverageComplete, true);
  assert.equal(snap.sampleCoverageComplete, true);
  assert.equal(snap.derived.spatialKeyChangeRatio, 0.25);
  assert.equal(snap.derived.zeroSpatialKeyChangeRecordRatio, 0.25);
  assert.deepEqual(snap.maxAbsCellDelta, [2, 1, 0]);
  addWorkerLaneSpatialKeyChurnCounter(totals, 'visitedParticleCount', Number.MAX_SAFE_INTEGER);
  addWorkerLaneSpatialKeyChurnCounter(totals, 'visitedParticleCount', 1);
  assert.equal(totals.counterSaturated, true);
  assert.equal(totals.sampleTotalsValid, false);

  // Cadence timeline bounded event capture
  const events = [];
  recordOptInSphCadenceTimelineEvent(events, 'resident-render', 'started', 1234, { stage: 'g2p', nested: { ignored: true } });
  assert.equal(events.length, 1);
  assert.equal(events[0].stage, 'g2p');
  assert.equal('nested' in events[0], false);
});

test('sphSceneCandidateValidationHelpers lineage checks, backface cache, and publication admission', () => {
  // Temperature record + attachment lineage verification
  const tempBuffer = { label: 'temp-rows' };
  const destroyFn = () => {};
  const coverage = { schema: 'cov.v0', complete: true, rowCount: 30 };
  const tempRows = {
    temperatureRowsBuffer: tempBuffer,
    temperatureRowsBufferByteLength: 120,
    temperatureRowsBufferRowCount: 30,
    temperatureRowsStrideFloats: 1,
    temperatureRowsSchema: ULG_NATIVE_SURFACE_TEMPERATURE_ROWS_SCHEMA,
    temperatureRowsLayoutName: ULG_NATIVE_SURFACE_TEMPERATURE_LAYOUT_NAME,
    encoding: 'f32-kelvin',
    semantic: 'density-weighted-render-field-temperature-k',
    surfaceGenerationId: 7,
    volumeGenerationId: 3,
    temperatureRowsOwnership: 'scene-owned',
    coverage,
    destroy: destroyFn
  };
  const lineage = nativeSurfaceTemperatureLineageState(tempRows);
  const descriptor = { id: 'desc' };
  const rawExecution = { id: 'raw' };
  const sourceFamily = { id: 'fam' };
  const translation = { nativeSurfaceTemperatureRows: tempRows };
  const tempRecord = {
    active: true,
    temperatureRows: tempRows,
    destroyMethod: destroyFn,
    descriptor,
    rawExecution,
    sourceFamily,
    translation,
    ...lineage
  };
  const publications = new Map([[tempBuffer, tempRecord]]);
  assert.equal(validateSchroederNativeSurfaceTemperatureRecord(tempRecord, { bufferPublications: publications }), true);

  const surfaceDraw = {
    compactTemperatureRowsBuffer: tempBuffer,
    compactTemperatureRowsBufferRetained: true,
    compactTemperatureRowsBufferByteLength: 120,
    compactTemperatureRowsBufferRowCount: 30,
    compactTemperatureRowsStrideFloats: 1,
    compactTemperatureRowsSchema: ULG_NATIVE_SURFACE_TEMPERATURE_ROWS_SCHEMA,
    compactTemperatureRowsLayoutName: ULG_NATIVE_SURFACE_TEMPERATURE_LAYOUT_NAME,
    compactTemperatureRowsEncoding: 'f32-kelvin',
    compactTemperatureRowsSemantic: 'density-weighted-render-field-temperature-k',
    compactTemperatureRowsSurfaceGenerationId: 7,
    compactTemperatureRowsVolumeGenerationId: 3,
    compactTemperatureRowsCoverageSchema: 'cov.v0',
    compactTemperatureRowsCoverageComplete: true,
    compactTemperatureRowsCoverageRowCount: 30,
    compactTemperatureRowsOwnership: 'scene-owned',
    compactTemperatureRowsAdditionalSubmitCount: 1
  };
  const attachState = nativeSurfaceTemperatureAttachmentState(surfaceDraw);
  const surfaceAdmission = { descriptor, rawExecution, sourceFamily, translation };
  const attachment = {
    surfaceDraw,
    surfaceAdmission,
    temperatureRecord: tempRecord,
    additionalSubmitCount: 1,
    stateFingerprint: nativeSurfaceTemperatureAttachmentFingerprint(attachState)
  };
  assert.equal(
    validateSchroederNativeSurfaceTemperatureAttachmentRecord(surfaceDraw, {
      attachment,
      activeSurfaceAdmission: surfaceAdmission,
      validateTemperatureRecordFn: (rec) => validateSchroederNativeSurfaceTemperatureRecord(rec, { bufferPublications: publications })
    }),
    true
  );

  // Refraction backface cache hit vs camera drift invalidation
  const inputBuf = {};
  const indirectBuf = {};
  const vp = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  const cacheBridge = {
    refractionBackfaceCacheValid: true,
    refractionBackfaceCacheSurfaceInputBuffer: inputBuf,
    refractionBackfaceCacheDrawIndirectRowsBuffer: indirectBuf,
    refractionBackfaceCacheSurfaceGenerationId: 9,
    refractionBackfaceCachePrimaryIndirectOffsets: [0],
    refractionBackfaceCacheAdditionalDraws: [],
    refractionBackfaceCacheViewProjection: vp
  };
  const drawStateArg = {
    surfaceInputBuffer: inputBuf,
    drawIndirectRowsBuffer: indirectBuf,
    surfaceDrawExecution: { compactPositionRowsSurfaceGenerationId: 9 }
  };
  const vpTinyDelta = new Float32Array(vp);
  vpTinyDelta[0] += 5e-7;
  assert.equal(
    sphResidentSurfaceRefractionBackfaceCacheHit(cacheBridge, {
      drawState: drawStateArg,
      refractiveDraws: [{ indirectOffsetBytes: 0 }],
      additionalRefractiveDraws: [],
      viewProjection: { elements: vpTinyDelta }
    }),
    true
  );
  const vpLargeDelta = new Float32Array(vp);
  vpLargeDelta[0] += 1e-3;
  assert.equal(
    sphResidentSurfaceRefractionBackfaceCacheHit(cacheBridge, {
      drawState: drawStateArg,
      refractiveDraws: [{ indirectOffsetBytes: 0 }],
      additionalRefractiveDraws: [],
      viewProjection: { elements: vpLargeDelta }
    }),
    false
  );

  // Foreground proof, offscreen validation, capability projection, draw plan, command key, and scheduler state
  const bridge = { rendererBridge: 'native-webgpu-surface-consumer', format: 'bgra8unorm' };
  const proof = applySphNativeWebGpuSurfaceConsumerCandidateForegroundProof(bridge, {
    status: 'passed',
    foregroundProofKind: 'same-queue-fence',
    gpuFenceSatisfied: true,
    submittedDrawCount: 4,
    resourceGeneration: 3
  });
  assert.equal(proof.status, 'passed');
  assert.equal(applySphNativeWebGpuSurfaceConsumerOffscreenValidation(bridge, { status: 'passed', nonzeroPixelCount: 12 }), true);
  assert.equal(resolveSphNativeWebGpuSurfaceVisibleConsumerCapability({ bridge }).nativeSurfaceConsumerOffscreenValidationNonzeroPixelCount, 12);
  const plan = stagedSphNativeSurfaceCandidateDrawPlan({
    drawState: { drawOrder: [{ pipelineKey: 'opaque-depth-write' }, { pipelineKey: 'refractive-depth-write' }] }
  });
  assert.equal(plan.opaqueDraws.length, 1);
  assert.equal(plan.refractiveDraws.length, 1);
  assert.match(sphNativeSurfaceCandidateCommandFamilyKey({ bridge, plan }), /native-webgpu-surface-consumer/);
  assert.equal(buildStagedSphNativeSurfaceCandidateValidationResult({ status: 'passed', candidateGeneration: 3, serial: 1, startedAtMs: 100, nowMsFn: () => 125 }).elapsedMs, 25);

  // Exact integer handoff guards & lookup
  assert.equal(nativeSurfaceCompletionHandoffExactInteger(0), 0);
  assert.equal(nativeSurfaceCompletionHandoffExactInteger('0'), null);
  assert.equal(nativeSurfaceCompletionHandoffExactInteger(-1), null);
  const handoffs = new Map([[11, {
    settled: true,
    completion: Promise.resolve({ status: 'published' }),
    receipt: { requestToken: 11, lifecycleGeneration: 2, candidateGeneration: 5, sceneLifecycleGeneration: 1 }
  }]]);
  assert.equal(
    buildSphNativeSurfaceCandidateValidationSchedulerPublicState(
      { latestToken: 11, lifecycleGeneration: 2 },
      { completionHandoffs: handoffs, nowMsFn: () => 500 }
    ).latestCandidateGeneration,
    5
  );
  assert.equal(
    lookupSphNativeSurfaceCandidateValidationCompletion({
      completionHandoffs: handoffs,
      sceneLifecycleGeneration: 1,
      requestToken: 11,
      lifecycleGeneration: 2,
      candidateGeneration: 5
    }).status,
    'native-surface-candidate-completion-handoff-settled'
  );

  // Publication admission: clean admit vs multi-blocker fail-closed rejection
  const device = { id: 'gpu-1' };
  const context = { id: 'ctx-1' };
  const renderBridgeRecord = { id: 'rb-rec' };
  const renderBridgeCandidate = { device, format: 'bgra8unorm', context, deviceLost: false, released: false };
  const record = { device, commitPreparation: null };
  const preparation = {
    record,
    renderBridgeCandidate,
    renderBridgeRecord,
    candidateGeneration: 8,
    device,
    previousResidentSurfaceDraw: null,
    previousResidentRenderBridge: null,
    previousSurfaceResourceOwner: null
  };
  record.commitPreparation = preparation;
  const item = {
    preparation,
    sceneLifecycleGeneration: 1,
    bridgeFormat: 'bgra8unorm',
    bridgeContext: context,
    workerPresentationBridge: null
  };
  const admitted = evaluateSphNativeSurfaceCandidatePublicationAdmission(
    item,
    { token: 4, isLatest: () => true },
    {
      running: true,
      originatingRenderTransactionCurrent: true,
      sceneLifecycleGeneration: 1,
      residentNativeSurfaceResourceGeneration: 8,
      stagedResidentDrawRecord: record,
      stagedRenderBridgeRecord: renderBridgeRecord
    }
  );
  assert.equal(admitted.admitted, true);
  assert.deepEqual(admitted.blockers, []);

  const blocked = evaluateSphNativeSurfaceCandidatePublicationAdmission(
    item,
    { token: 4, isLatest: () => false },
    {
      running: false,
      originatingRenderTransactionCurrent: false,
      sceneLifecycleGeneration: 2,
      residentNativeSurfaceResourceGeneration: 9,
      stagedResidentDrawRecord: null,
      stagedRenderBridgeRecord: null,
      deviceKnownLost: true
    }
  );
  assert.equal(blocked.admitted, false);
  assert.ok(blocked.blockers.includes('scene is disposed or stopped'));
  assert.ok(blocked.blockers.includes('originating resident render transaction was superseded'));
  assert.ok(blocked.blockers.includes('candidate device is known lost'));
});

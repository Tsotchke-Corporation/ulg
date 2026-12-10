import {
  SPH_GPU_RENDER_FIELD_CELL_FLOATS,
  SPH_RENDER_ROW_MAX_VOLUME_RATIO_J,
  buildSphRenderFieldSurfaceTable
} from '../runtime/sph/sphRenderGpuKernel.js';
import {
  COLLECTIVE_DISPERSED_MEDIUM_OPTICAL_ROUTE_SCHEMA
} from '../runtime/sph/sphOpticalRouteIdentity.js';
import {
  createUlgRenderFieldBufferVolumeDescriptor
} from '../runtime/sph/sphMarchingCubesSurfaceAdapter.js';
import { opticalRenderParams } from '../runtime/material/opticalClosure.js';

const DEFAULT_FIELD_PADDING = 0.22;
const DEFAULT_RESIDENT_RENDER_FIELD_MAX_RESOLUTION = 96;
const DEFAULT_SPARSE_RENDER_FIELD_RESOLUTION_MIN = 64;
const DEFAULT_RENDER_FIELD_RADIUS_FLOOR_CELLS = 1.0;
const DEFAULT_RENDER_FIELD_RADIUS_FLOOR_MAX_PARTICLES = 64;
const DEFAULT_SURFACE_DRAW_DIAGNOSTIC_MAX_FIELD_CELLS = 100_000;
const DEFAULT_SURFACE_DRAW_DIAGNOSTIC_MAX_RESOLUTION = 8;

function clampScalar(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function resolveWorkerBackgroundImageUrl(url, pageHref = globalThis.location?.href) {
  if (typeof url !== 'string' || !url.trim()) return null;
  const trimmed = url.trim();
  if (/^(?:https?:|blob:|data:)/i.test(trimmed)) return trimmed;
  if (typeof pageHref === 'string' && /^https?:/i.test(pageHref)) {
    try {
      return new URL(trimmed, pageHref).href;
    } catch {
      return trimmed;
    }
  }
  return trimmed;
}

export function opticalTableCoversSurfaceBatches(table, batches = [], {
  opticalCoverageKeyFn,
  opticalPathLengthMForSurfaceBatchFn
} = {}) {
  if (!table?.schema || !Array.isArray(table.recordMetadata)) return false;
  const keyFn = opticalCoverageKeyFn || ((record) => (
    `${record?.material ?? ''}|${record?.phase ?? ''}|${record?.opticalStateKey ?? 'default'}|${record?.opticalStateId ?? 0}`
  ));
  const pathFn = opticalPathLengthMForSurfaceBatchFn || ((batch) => Number(batch?.pathLengthM) || 0.1);
  const available = new Map(table.recordMetadata.map((record) => [
    keyFn(record),
    record
  ]));
  return batches.every((batch) => {
    const record = available.get(keyFn({
      material: batch.material,
      phase: batch.phase,
      opticalStateKey: batch.descriptor?.opticalStateKey,
      opticalState: batch.descriptor?.opticalState,
      opticalStateId: batch.descriptor?.opticalStateId ?? batch.opticalStateId ?? 0
    }));
    if (!record) return false;
    const expectedPathLengthM = pathFn(batch);
    const cachedPathLengthM = Number(record.pathLengthM);
    return Number.isFinite(cachedPathLengthM)
      && Math.abs(cachedPathLengthM - expectedPathLengthM)
        <= Math.max(1e-12, expectedPathLengthM * 1e-9);
  });
}

export function opticalTableMatchesMaterialBankWarmInputs(
  table,
  materialPropertyBankGpuWarmInputTable = null
) {
  const sourceRowCount = Math.max(0, Math.round(Number(
    materialPropertyBankGpuWarmInputTable?.rowCount ?? 0
  ) || 0));
  const tableSourceRowCount = Math.max(0, Math.round(Number(
    table?.materialPropertyBankPbrWarmInputRowCount ?? 0
  ) || 0));
  const tableWarmRowsAvailable = sourceRowCount <= 0
    || ((table?.materialPropertyBankPbrWarmInputRows?.byteLength ?? 0) > 0);
  return tableSourceRowCount === sourceRowCount && tableWarmRowsAvailable;
}

export function hasCpuSurfaceGeometryBatches(batches = []) {
  return Array.isArray(batches) && batches.some((batch) => {
    const count = Math.max(0, Math.round(Number(batch?.count) || 0));
    return count > 0
      && Math.floor((batch?.normalizedPositions?.length || 0) / 3) >= count
      && Math.floor((batch?.colorsRgb?.length || 0) / 3) >= count;
  });
}

export function averageBatchColor(batch) {
  if (Array.isArray(batch?.averageColorRgb) || ArrayBuffer.isView(batch?.averageColorRgb)) {
    const color = [
      Number(batch.averageColorRgb[0]),
      Number(batch.averageColorRgb[1]),
      Number(batch.averageColorRgb[2])
    ];
    return [
      clampScalar(Number.isFinite(color[0]) ? color[0] : 1, 0, 1),
      clampScalar(Number.isFinite(color[1]) ? color[1] : 1, 0, 1),
      clampScalar(Number.isFinite(color[2]) ? color[2] : 1, 0, 1)
    ];
  }
  if (!batch?.colorsRgb?.length || !batch.count) return [1, 1, 1];
  const sampleCount = Math.min(batch.count, Math.floor(batch.colorsRgb.length / 3));
  if (sampleCount <= 0) return [1, 1, 1];
  let r = 0;
  let g = 0;
  let b = 0;
  for (let i = 0; i < sampleCount; i += 1) {
    r += batch.colorsRgb[i * 3];
    g += batch.colorsRgb[i * 3 + 1];
    b += batch.colorsRgb[i * 3 + 2];
  }
  return [r / sampleCount, g / sampleCount, b / sampleCount].map((value) => clampScalar(value, 0, 1));
}

export function computeClosureDerivedEmissiveTemperatureK({
  phase,
  properties = null,
  liveMaxTemperatureK = 0
} = {}) {
  // Closure-derived emission temperature: a liquid glows at (at least)
  // its melting point, a gas at its boiling point. Water/steam transition
  // temps sit below the shader's visible-glow threshold (~800K), so only
  // hot materials (molten/vaporized metals) actually emit.
  const meltTransitionK = properties?.transitions
    ?.find((transition) => transition.from === 'solid' && transition.to === 'liquid')
    ?.temperatureK ?? 0;
  const boilTransitionK = properties?.transitions
    ?.find((transition) => transition.from === 'liquid' && transition.to === 'gas')
    ?.temperatureK ?? 0;
  // Live refinement: when the sim's hottest temperature plausibly belongs
  // to this material (within its solid-glow..vapor band), the emission
  // tracks it - so freshly solidified iron still glows near its melt
  // point and dims as it conducts heat away. Water/ice can never match a
  // metal-hot band, so they stay dark regardless of the global maximum.
  const liveMaxK = Math.max(0, Number(liveMaxTemperatureK) || 0);
  const materialBandFloorK = meltTransitionK > 0 ? 0.6 * meltTransitionK : Infinity;
  const materialBandCeilK = (boilTransitionK > 0 ? boilTransitionK : meltTransitionK) + 450;
  const liveBandMatchK = liveMaxK >= materialBandFloorK && liveMaxK <= materialBandCeilK
    ? liveMaxK
    : 0;
  if (phase === 'liquid') {
    return Math.max(meltTransitionK, Math.min(
      liveBandMatchK,
      boilTransitionK > 0 ? boilTransitionK + 100 : liveBandMatchK
    ));
  }
  if (phase === 'gas') {
    return Math.max(boilTransitionK, liveBandMatchK);
  }
  return Math.min(liveBandMatchK, meltTransitionK > 0 ? meltTransitionK + 50 : 0);
}

export function surfaceRadiusMForBatch(batch, {
  surfaceRadiusM = Number.NaN,
  radiusScale = 1,
  surfaceRadiusScaleForRenderBatchFn
} = {}) {
  const explicitSurfaceRadius = Number.isFinite(surfaceRadiusM);
  const baseRadiusM = explicitSurfaceRadius ? surfaceRadiusM : batch.surfaceRadiusM;
  const scale = typeof surfaceRadiusScaleForRenderBatchFn === 'function'
    ? surfaceRadiusScaleForRenderBatchFn(batch, radiusScale, { explicitSurfaceRadius })
    : radiusScale;
  return baseRadiusM * scale;
}

export function cpuSurfaceRadiusForBatch(batch, config, {
  refEdgeM = 1,
  surfaceRadiusM = Number.NaN,
  radiusScale = 1,
  defaultResolution = 32,
  surfaceRadiusScaleForRenderBatchFn,
  cpuMarchingCubesRadiusFloorMFn,
  cpuMarchingCubesCellSizeMFn
} = {}) {
  const requestedRadiusM = surfaceRadiusMForBatch(batch, {
    surfaceRadiusM,
    radiusScale,
    surfaceRadiusScaleForRenderBatchFn
  });
  const resolution = config?.resolution ?? defaultResolution;
  const floorRadiusM = typeof cpuMarchingCubesRadiusFloorMFn === 'function'
    ? cpuMarchingCubesRadiusFloorMFn(refEdgeM, resolution)
    : refEdgeM / Math.max(resolution, 2);
  const cellSizeM = typeof cpuMarchingCubesCellSizeMFn === 'function'
    ? cpuMarchingCubesCellSizeMFn(refEdgeM, resolution)
    : refEdgeM / Math.max(resolution, 2);
  const radiusM = Math.max(requestedRadiusM, floorRadiusM);
  return {
    requestedRadiusM,
    floorRadiusM,
    cellSizeM,
    radiusM,
    floorApplied: radiusM > requestedRadiusM + 1e-12
  };
}

export function diagnosticRenderFieldResolutionForBudget(surfaceCount, {
  maxFieldCells = DEFAULT_SURFACE_DRAW_DIAGNOSTIC_MAX_FIELD_CELLS,
  maxResolution = DEFAULT_SURFACE_DRAW_DIAGNOSTIC_MAX_RESOLUTION,
  residentRenderFieldMaxResolution = DEFAULT_RESIDENT_RENDER_FIELD_MAX_RESOLUTION
} = {}) {
  const count = Math.max(1, Math.round(Number(surfaceCount) || 1));
  const budget = Math.max(1, Math.round(Number(maxFieldCells) || DEFAULT_SURFACE_DRAW_DIAGNOSTIC_MAX_FIELD_CELLS));
  const budgetResolution = Math.max(2, Math.floor(Math.cbrt(Math.max(1, budget / count))));
  const requestedMax = Math.max(2, Math.round(Number(maxResolution) || DEFAULT_SURFACE_DRAW_DIAGNOSTIC_MAX_RESOLUTION));
  return Math.max(2, Math.min(requestedMax, budgetResolution, residentRenderFieldMaxResolution));
}

export function createRenderFieldSurfaceTableForBatches(batches, {
  maxResolution = DEFAULT_RESIDENT_RENDER_FIELD_MAX_RESOLUTION,
  minResolution = null,
  maxStorageBufferBindingSize = null,
  maxTotalFieldCells = null,
  nativeRenderFieldMaxTotalCells = null,
  residentRenderFieldMaxResolution = DEFAULT_RESIDENT_RENDER_FIELD_MAX_RESOLUTION,
  sparseRenderFieldResolutionMin = DEFAULT_SPARSE_RENDER_FIELD_RESOLUTION_MIN,
  renderFieldRadiusFloorCells = DEFAULT_RENDER_FIELD_RADIUS_FLOOR_CELLS,
  renderFieldRadiusFloorMaxParticles = DEFAULT_RENDER_FIELD_RADIUS_FLOOR_MAX_PARTICLES,
  fieldPadding = DEFAULT_FIELD_PADDING,
  surfaceRadiusM = Number.NaN,
  radiusScale = 1,
  refEdgeM = 1,
  currentMaterialProperties = null,
  liveMaxTemperatureK = 0,
  opticalGpuTable = null,
  sphDispersedMediumOpticalClosureTable = null,
  helpers = {}
} = {}) {
  const activeStorageLimit = Number(
    maxStorageBufferBindingSize
    ?? globalThis.__ulgActiveWebGpuLimits?.maxStorageBufferBindingSize
    ?? globalThis.__ulgPeerComputeCapabilities?.webgpu?.maxStorageBufferBindingSizeBytes
    ?? 0
  );
  const capabilityMaxTotalFieldCells = Number(
    maxTotalFieldCells
    ?? nativeRenderFieldMaxTotalCells
    ?? globalThis.__ulgPeerComputeCapabilities?.recommendedRenderFieldMaxTotalCells
    ?? 0
  );
  const batchCount = Math.max(1, Array.isArray(batches) ? batches.length : 1);
  const accumBytesPerCell = 15 * Uint32Array.BYTES_PER_ELEMENT;
  const storageLimitMaxResolution = Number.isFinite(activeStorageLimit) && activeStorageLimit >= accumBytesPerCell * 8
    ? Math.max(2, Math.floor(Math.cbrt(Math.max(8, Math.floor((activeStorageLimit * 0.85) / accumBytesPerCell / batchCount)))))
    : residentRenderFieldMaxResolution;
  const totalCellBudgetMaxResolution = Number.isFinite(capabilityMaxTotalFieldCells) && capabilityMaxTotalFieldCells >= 8
    ? Math.max(2, Math.floor(Math.cbrt(Math.max(8, Math.floor(capabilityMaxTotalFieldCells / batchCount)))))
    : residentRenderFieldMaxResolution;
  const resolvedMaxResolution = Math.max(
    2,
    Math.min(
      Math.round(Number(maxResolution) || residentRenderFieldMaxResolution),
      storageLimitMaxResolution,
      totalCellBudgetMaxResolution
    )
  );
  // GPU-resident marching cubes can afford far denser fields than the
  // legacy CPU-tuned SURFACE_CONFIG resolutions; callers with a memory
  // budget pass it as a floor so the field actually uses the budget.
  const resolvedMinResolution = Math.max(0, Math.min(Math.round(Number(minResolution) || 0), resolvedMaxResolution));
  const descriptors = batches.map((batch) => {
    const baseConfig = helpers.surfaceConfigForDescriptor(batch.renderKey, batch.phase);
    const config = helpers.adaptiveCpuSurfaceConfig(baseConfig, batch.count);
    const needsAliasSafeRenderField = helpers.renderFieldBatchNeedsAliasSafeResolution(batch);
    const renderFieldResolution = Math.max(
      needsAliasSafeRenderField
        ? Math.max(baseConfig.resolution, sparseRenderFieldResolutionMin)
        : baseConfig.resolution,
      resolvedMinResolution
    );
    const effectiveResolution = Math.min(
      renderFieldResolution,
      residentRenderFieldMaxResolution,
      resolvedMaxResolution
    );
    const explicitSurfaceRadius = Number.isFinite(surfaceRadiusM);
    const particleRadiusPolicy = helpers.resolveRenderFieldParticleRadiusPolicy({
      batch,
      requestedScale: radiusScale,
      explicitSurfaceRadius,
      isolation: config.isolation,
      subtract: config.subtract,
      resolution: effectiveResolution,
      fieldPadding,
      refEdgeM
    });
    const particleRadiusScale = particleRadiusPolicy.resolvedScale;
    const radiusM = Number.isFinite(particleRadiusPolicy.surfaceSupportRadiusM)
      ? particleRadiusPolicy.surfaceSupportRadiusM
      : surfaceRadiusMForBatch(batch, {
        surfaceRadiusM,
        radiusScale,
        surfaceRadiusScaleForRenderBatchFn: helpers.surfaceRadiusScaleForRenderBatch
      });
    const sparseRadiusFloorApplies = batch.count > 0
      && batch.count <= renderFieldRadiusFloorMaxParticles;
    const radiusNorm = Math.max(
      helpers.normalizeSurfaceRadiusForRenderField(radiusM, refEdgeM),
      sparseRadiusFloorApplies
        ? renderFieldRadiusFloorCells / Math.max(effectiveResolution, 2)
        : 0
    );
    const properties = helpers.materialPropertiesForSurfaceDescriptor(batch.descriptor, currentMaterialProperties);
    const emissiveTemperatureK = computeClosureDerivedEmissiveTemperatureK({
      phase: batch.phase,
      properties,
      liveMaxTemperatureK
    });
    const optics = helpers.opticalParamsFromGpuTableRecord(opticalGpuTable, batch.descriptor)
      || opticalRenderParams(helpers.opticalQueryForDescriptor(batch.descriptor, properties));
    const collectiveOpticalRoute = Boolean(
      batch.collectiveOpticalRoute === true
      || batch.descriptor?.collectiveOpticalRoute === true
    );
    const opticalPresentation = collectiveOpticalRoute
      ? helpers.collectiveOpticalDepthIsosurfacePresentation({
          optics,
          descriptorOrRow: batch.descriptor,
          closureTable: sphDispersedMediumOpticalClosureTable
        })
      : helpers.closureDerivedSurfaceOpticalPresentation({
          optics,
          descriptorOrRow: batch.descriptor
        });
    const renderLayer = helpers.renderLayerFromOpticalResponse(optics, batch.descriptor);
    const renderOrder = helpers.renderOrderFromOpticalResponse(optics, batch.descriptor);
    const depthWriteFlag = helpers.renderDepthWriteFromOpticalResponse(optics, batch.descriptor) ? 1 : 0;
    const transparencyClassId = renderLayer === 'vapor-surface'
      ? 1
      : (renderLayer === 'refractive-surface' ? 2 : 0);
    return {
      surfaceKey: batch.surfaceKey,
      surfaceIdentityKey:
        batch.descriptor?.surfaceIdentityKey
        ?? (collectiveOpticalRoute ? batch.surfaceKey : null),
      collectiveOpticalRoute,
      collectiveOpticalRouteSchema: collectiveOpticalRoute
        ? (batch.descriptor?.collectiveOpticalRouteSchema
            ?? COLLECTIVE_DISPERSED_MEDIUM_OPTICAL_ROUTE_SCHEMA)
        : null,
      collectiveOpticalRouteKey: collectiveOpticalRoute
        ? (batch.descriptor?.collectiveOpticalRouteKey
            ?? batch.collectiveOpticalRouteKey
            ?? batch.surfaceKey)
        : null,
      collectiveOpticalRouteId: collectiveOpticalRoute
        ? (batch.descriptor?.opticalStateId
            ?? batch.collectiveOpticalRouteId
            ?? batch.opticalStateId)
        : null,
      material: batch.material,
      phase: batch.phase,
      emissiveTemperatureK,
      opticalState: batch.descriptor?.opticalState || null,
      opticalStateKey: batch.descriptor?.opticalStateKey || 'default',
      opticalStateId: batch.descriptor?.opticalStateId ?? batch.opticalStateId ?? 0,
      renderDomainId: helpers.normalizeRenderDomainId(batch.descriptor?.renderDomainId ?? batch.renderDomainId),
      renderDomainKey: batch.descriptor?.renderDomainKey ?? batch.renderDomainKey ?? null,
      renderLayer,
      renderOrder,
      depthWriteFlag,
      transparencyClassId,
      ...opticalPresentation,
      renderKey: batch.renderKey,
      resolution: effectiveResolution,
      isolation: config.isolation,
      subtract: config.subtract,
      radiusNorm,
      // Resident render rows already carry the current, J-adjusted physical
      // particle radius. Use it for particle metaballs so smoothing length
      // remains a physics-neighborhood support rather than inflating the
      // visible liquid. A caller-supplied absolute surface radius keeps the
      // legacy constant-strength path; unplaced product events do too.
      particleRadiusScale,
      particleRadiusPolicyStatus: particleRadiusPolicy.status,
      particleRadiusPolicyMode: particleRadiusPolicy.mode,
      particleRadiusContinuityFloorEligible: particleRadiusPolicy.eligible,
      particleRadiusContinuityFloorApplied: particleRadiusPolicy.floorApplied,
      particleRadiusScaleRequested: particleRadiusPolicy.requestedScale,
      particleRadiusContinuityFloorScale: particleRadiusPolicy.continuityFloorScale,
      particleRadiusContinuityFloorScaleUnbounded:
        particleRadiusPolicy.continuityFloorScaleUnbounded,
      particleRadiusContinuityRepresentativeRadiusM:
        particleRadiusPolicy.representativeParticleRadiusM,
      particleRadiusContinuitySmoothingLengthM: particleRadiusPolicy.smoothingLengthM,
      particleRadiusContinuitySupportMultiplier: particleRadiusPolicy.supportMultiplier,
      particleRadiusContinuitySupportTargetIsoradiusM:
        particleRadiusPolicy.supportTargetIsoradiusM,
      particleRadiusContinuitySamplingCellSizeM: particleRadiusPolicy.samplingCellSizeM ?? null,
      particleRadiusContinuitySamplingMarginM: particleRadiusPolicy.samplingMarginM,
      particleRadiusContinuityTargetIsoradiusM: particleRadiusPolicy.targetIsoradiusM,
      particleRadiusContinuitySurfaceSupportRadiusM:
        particleRadiusPolicy.surfaceSupportRadiusM ?? null,
      strength: (config.isolation + config.subtract) * radiusNorm * radiusNorm,
      colorLinear: (
        (Array.isArray(optics?.baseColorLinear) || ArrayBuffer.isView(optics?.baseColorLinear))
        && optics.baseColorLinear.length >= 3
      )
        ? Array.from(optics.baseColorLinear).slice(0, 3)
        : averageBatchColor(batch),
      status: 1
    };
  });
  return buildSphRenderFieldSurfaceTable(descriptors);
}

export function materialKeysFromReactionTable(
  reactionTable = null,
  materialProperties = null,
  { canonicalMaterialKeyByStableIdFn } = {}
) {
  const keys = new Set();
  const resolveKey = canonicalMaterialKeyByStableIdFn
    || ((key) => (typeof key === 'string' && key.trim() ? key.trim() : null));
  const addKey = (key) => {
    const canonical = resolveKey(key, materialProperties, reactionTable);
    if (canonical) keys.add(canonical);
  };
  for (const record of reactionTable?.metadata || []) {
    for (const key of [record.a, record.b, record.product]) {
      addKey(key);
    }
    for (const term of record.productTerms || []) {
      addKey(term.material);
    }
    for (const term of record.reactantTerms || []) {
      addKey(term.material);
    }
  }
  for (const term of reactionTable?.productTermMetadata || []) {
    addKey(term.material);
  }
  for (const term of reactionTable?.reactantTermMetadata || []) {
    addKey(term.material);
  }
  return keys;
}

export function productMaterialKeysFromReactionTable(
  reactionTable = null,
  materialProperties = null,
  { canonicalMaterialKeyByStableIdFn } = {}
) {
  const keys = new Set();
  const resolveKey = canonicalMaterialKeyByStableIdFn
    || ((key) => (typeof key === 'string' && key.trim() ? key.trim() : null));
  const addKey = (key) => {
    const canonical = resolveKey(key, materialProperties, reactionTable);
    if (canonical) keys.add(canonical);
  };
  for (const record of reactionTable?.metadata || []) {
    addKey(record.product);
    for (const term of record.productTerms || []) addKey(term.material);
  }
  for (const term of reactionTable?.productTermMetadata || []) {
    addKey(term.material);
  }
  return keys;
}

export function summarizeDecodedRenderRows(decoded = null) {
  if (!Array.isArray(decoded?.rows) || decoded.rows.length === 0) return null;
  const materialPhaseCounts = {};
  const materialPhaseDomainCounts = {};
  const materialPhaseDomainBounds = {};
  const positionBoundsM = {
    status: 'position-bounds-ready',
    count: 0,
    min: [Infinity, Infinity, Infinity],
    max: [-Infinity, -Infinity, -Infinity]
  };
  const positionSumM = [0, 0, 0];
  const massWeightedPositionSumM = [0, 0, 0];
  let positionCount = 0;
  let totalMassKg = 0;
  let minParticleRadiusM = Number.POSITIVE_INFINITY;
  let maxParticleRadiusM = Number.NEGATIVE_INFINITY;
  let maxVolumeRatioJ = Number.NEGATIVE_INFINITY;
  let volumeRatioCapBoundaryCount = 0;
  const volumeRatioCapBoundaryMaterialPhaseCounts = {};
  const volumeRatioCapBoundaryRows = [];
  const capBoundaryEpsilon = Math.max(1e-6, SPH_RENDER_ROW_MAX_VOLUME_RATIO_J * 1e-6);
  for (const row of decoded.rows) {
    const key = `${row.material ?? 'unknown'}|${row.phase ?? 'unknown'}`;
    materialPhaseCounts[key] = (materialPhaseCounts[key] || 0) + 1;
    const domainKey = `${key}|domain:${row.renderDomainKey ?? row.renderDomainId ?? 0}`;
    materialPhaseDomainCounts[domainKey] = (materialPhaseDomainCounts[domainKey] || 0) + 1;
    const position = row.positionM;
    if (Array.isArray(position) && position.length >= 3) {
      const finitePositionM = [
        Number(position[0]),
        Number(position[1]),
        Number(position[2])
      ];
      const hasFinitePosition = finitePositionM.every(Number.isFinite);
      const bounds = materialPhaseDomainBounds[domainKey] || (materialPhaseDomainBounds[domainKey] = {
        status: 'position-bounds-ready',
        count: 0,
        min: [Infinity, Infinity, Infinity],
        max: [-Infinity, -Infinity, -Infinity]
      });
      bounds.count += 1;
      for (let axis = 0; axis < 3; axis += 1) {
        const value = Number(position[axis]);
        if (!Number.isFinite(value)) continue;
        bounds.min[axis] = Math.min(bounds.min[axis], value);
        bounds.max[axis] = Math.max(bounds.max[axis], value);
      }
      if (hasFinitePosition) {
        positionCount += 1;
        positionBoundsM.count += 1;
        for (let axis = 0; axis < 3; axis += 1) {
          const value = finitePositionM[axis];
          positionSumM[axis] += value;
          positionBoundsM.min[axis] = Math.min(positionBoundsM.min[axis], value);
          positionBoundsM.max[axis] = Math.max(positionBoundsM.max[axis], value);
        }
        const massKg = Number(row.massKg);
        if (Number.isFinite(massKg) && massKg > 0) {
          totalMassKg += massKg;
          for (let axis = 0; axis < 3; axis += 1) {
            massWeightedPositionSumM[axis] += finitePositionM[axis] * massKg;
          }
        }
      }
    }
    const particleRadiusM = Number(row.particleRadiusM);
    if (Number.isFinite(particleRadiusM) && particleRadiusM > 0) {
      minParticleRadiusM = Math.min(minParticleRadiusM, particleRadiusM);
      maxParticleRadiusM = Math.max(maxParticleRadiusM, particleRadiusM);
    }
    const volumeRatioJ = Number(row.volumeRatioJ);
    if (Number.isFinite(volumeRatioJ)) {
      maxVolumeRatioJ = Math.max(maxVolumeRatioJ, volumeRatioJ);
      if (volumeRatioJ >= SPH_RENDER_ROW_MAX_VOLUME_RATIO_J - capBoundaryEpsilon) {
        volumeRatioCapBoundaryCount += 1;
        volumeRatioCapBoundaryMaterialPhaseCounts[key] =
          (volumeRatioCapBoundaryMaterialPhaseCounts[key] || 0) + 1;
        if (volumeRatioCapBoundaryRows.length < 8) {
          volumeRatioCapBoundaryRows.push({
            index: row.index,
            materialId: row.materialId,
            material: row.material,
            phaseId: row.phaseId,
            phase: row.phase,
            renderDomainId: row.renderDomainId,
            renderDomainKey: row.renderDomainKey,
            particleRadiusM: row.particleRadiusM,
            volumeRatioJ: row.volumeRatioJ
          });
        }
      }
    }
  }
  for (const bounds of Object.values(materialPhaseDomainBounds)) {
    bounds.size = bounds.max.map((value, axis) => value - bounds.min[axis]);
  }
  if (positionBoundsM.count > 0) {
    positionBoundsM.size = positionBoundsM.max.map((value, axis) => value - positionBoundsM.min[axis]);
  }
  const centerOfMassM = totalMassKg > 0
    ? massWeightedPositionSumM.map((value) => value / totalMassKg)
    : (positionCount > 0 ? positionSumM.map((value) => value / positionCount) : null);
  const sampleRows = decoded.rows.length <= 12
    ? decoded.rows
    : [...decoded.rows.slice(0, 6), ...decoded.rows.slice(-6)];
  return {
    schema: 'peercompute.ulg.sph-render-row-decoded-summary.v0',
    particleCount: decoded.rows.length,
    positionCount,
    totalMassKg: totalMassKg > 0 ? totalMassKg : null,
    centerOfMassM,
    positionBoundsM: positionBoundsM.count > 0 ? positionBoundsM : null,
    materialPhaseCounts,
    materialPhaseDomainCounts,
    materialPhaseDomainBounds,
    minParticleRadiusM: Number.isFinite(minParticleRadiusM) ? minParticleRadiusM : null,
    maxParticleRadiusM: Number.isFinite(maxParticleRadiusM) ? maxParticleRadiusM : null,
    maxVolumeRatioJ: Number.isFinite(maxVolumeRatioJ) ? maxVolumeRatioJ : null,
    volumeRatioCapBoundary: volumeRatioCapBoundaryCount > 0,
    volumeRatioCapBoundaryCount,
    volumeRatioCapBoundaryJ: SPH_RENDER_ROW_MAX_VOLUME_RATIO_J,
    volumeRatioCapBoundaryMaterialPhaseCounts,
    volumeRatioCapBoundaryRows,
    sampleRows: sampleRows.map((row) => ({
      index: row.index,
      materialId: row.materialId,
      material: row.material,
      phaseId: row.phaseId,
      phase: row.phase,
      renderDomainId: row.renderDomainId,
      renderDomainKey: row.renderDomainKey,
      temperatureK: row.temperatureK,
      particleRadiusM: row.particleRadiusM,
      volumeRatioJ: row.volumeRatioJ,
      pressurePa: row.pressurePa,
      status: row.status,
      positionM: row.positionM
    }))
  };
}

export function summarizeRenderFieldCpuParity({
  renderRowsExecution,
  renderFieldExecution,
  surfaceTable
} = {}) {
  if (
    !(renderRowsExecution?.renderRows instanceof Float32Array)
    || !(renderFieldExecution?.fieldRows instanceof Float32Array)
    || renderRowsExecution.renderRows.length === 0
    || renderFieldExecution.fieldRows.length === 0
    || !surfaceTable?.schema
  ) {
    return null;
  }
  return {
    schema: 'peercompute.ulg.sph-render-field-cpu-parity-summary.v0',
    status: 'retired-gpu-native-only',
    reason: 'CPU render-field parity mirror retired under ULG GPU-native validation policy',
    surfaceCount: surfaceTable.surfaceCount,
    maxDensityDelta: null,
    surfaces: [],
    scientificValidation: false,
    sphValidation: false,
    fullPhysicsValidation: false
  };
}

export function colorForResidentSurfaceDescriptor(descriptor, materialProperties, {
  materialPropertiesForSurfaceDescriptorFn,
  opticalQueryForDescriptorFn
} = {}) {
  const properties = typeof materialPropertiesForSurfaceDescriptorFn === 'function'
    ? materialPropertiesForSurfaceDescriptorFn(descriptor, materialProperties)
    : materialProperties;
  const query = typeof opticalQueryForDescriptorFn === 'function'
    ? opticalQueryForDescriptorFn(descriptor, properties)
    : { material: descriptor?.material, phase: descriptor?.phase, properties };
  const optics = opticalRenderParams(query);
  return optics.baseColorSrgb ?? optics.pbr?.baseColorSrgb ?? [1, 1, 1];
}

export function createResidentRenderSurfaceBatches({
  particleBatches = [],
  productEventSurfaceBatches = [],
  materialProperties = null,
  reactionTable = null,
  smoothingLengthM = null,
  collectiveRoutes = [],
  sphDispersedMediumOpticalClosureTable = null,
  helpers = {}
} = {}) {
  const batchesByKey = new Map();
  const countByMaterial = new Map();
  const radiusByMaterial = new Map();
  const representativeRadiusByMaterial = new Map();
  const smoothingLengthByMaterial = new Map();
  const presentMaterialPhaseKeys = new Set();
  const materials = materialKeysFromReactionTable(
    reactionTable,
    materialProperties,
    { canonicalMaterialKeyByStableIdFn: helpers.canonicalMaterialKeyByStableId }
  );
  const productMaterials = productMaterialKeysFromReactionTable(
    reactionTable,
    materialProperties,
    { canonicalMaterialKeyByStableIdFn: helpers.canonicalMaterialKeyByStableId }
  );
  const canonicalBatches = helpers.canonicalizeResidentRenderSurfaceBatchMaterials(
    [
      ...particleBatches,
      ...productEventSurfaceBatches
    ],
    { materialProperties, reactionTable }
  );
  const renderBatches = helpers.mergeSameMaterialPhaseSurfaceBatchesForRenderField(
    canonicalBatches
  ).map((batch) => ({
    ...batch,
    reactionProductMaterial: productMaterials.has(batch.material)
  }));
  for (const batch of renderBatches) {
    if (!batch?.surfaceKey) continue;
    batchesByKey.set(batch.surfaceKey, batch);
    if (batch.material) {
      materials.add(batch.material);
      if (batch.phase) presentMaterialPhaseKeys.add(`${batch.material}|${batch.phase}`);
      countByMaterial.set(batch.material, Math.max(
        countByMaterial.get(batch.material) || 0,
        Math.max(0, Math.round(Number(batch.count) || 0))
      ));
      if (Number.isFinite(batch.surfaceRadiusM) && batch.surfaceRadiusM > 0) {
        radiusByMaterial.set(batch.material, batch.surfaceRadiusM);
      }
      if (
        Number.isFinite(batch.representativeParticleRadiusM)
        && batch.representativeParticleRadiusM > 0
      ) {
        representativeRadiusByMaterial.set(batch.material, batch.representativeParticleRadiusM);
      }
      if (Number.isFinite(batch.smoothingLengthM) && batch.smoothingLengthM > 0) {
        smoothingLengthByMaterial.set(batch.material, batch.smoothingLengthM);
      }
    }
  }
  for (const material of materials) {
    const properties = helpers.materialPropertiesLookup(material, materialProperties);
    const phases = Array.isArray(properties?.phases) ? properties.phases : [];
    for (const phaseRecord of phases) {
      const phase = phaseRecord?.name;
      if (!phase) continue;
      if (presentMaterialPhaseKeys.has(`${material}|${phase}`)) continue;
      const renderKey = helpers.renderKeyForMaterialPhase(material, phase);
      const descriptor = helpers.renderDescriptorOf({ material, phase, renderKey });
      if (batchesByKey.has(descriptor.surfaceKey)) continue;
      const count = Math.max(1, countByMaterial.get(material) || 0);
      const color = colorForResidentSurfaceDescriptor(descriptor, materialProperties, {
        materialPropertiesForSurfaceDescriptorFn: helpers.materialPropertiesForSurfaceDescriptor,
        opticalQueryForDescriptorFn: helpers.opticalQueryForDescriptor
      });
      const colorsRgb = [];
      for (let i = 0; i < count; i += 1) {
        colorsRgb.push(
          clampScalar(color[0] ?? 1, 0, 1),
          clampScalar(color[1] ?? 1, 0, 1),
          clampScalar(color[2] ?? 1, 0, 1)
        );
      }
      batchesByKey.set(descriptor.surfaceKey, {
        surfaceKey: descriptor.surfaceKey,
        renderKey,
        material,
        phase,
        opticalState: descriptor.opticalState,
        opticalStateKey: descriptor.opticalStateKey,
        renderDomainId: descriptor.renderDomainId,
        renderDomainKey: descriptor.renderDomainKey,
        descriptor,
        positionsM: [],
        normalizedPositions: [],
        colorsRgb,
        bounds: helpers.emptyBounds(),
        count,
        surfaceRadiusM: radiusByMaterial.get(material)
          ?? ((Number.isFinite(smoothingLengthM) && smoothingLengthM > 0) ? smoothingLengthM : 0.25),
        representativeParticleRadiusM: representativeRadiusByMaterial.get(material) ?? null,
        smoothingLengthM: smoothingLengthByMaterial.get(material)
          ?? ((Number.isFinite(smoothingLengthM) && smoothingLengthM > 0) ? smoothingLengthM : null),
        reactionProductMaterial: productMaterials.has(material),
        source: 'resident-known-phase-surface'
      });
    }
  }
  const descriptorSet = helpers.buildResidentCollectiveOpticalRouteDescriptorSet({
    ordinaryDescriptors: [...batchesByKey.values()].map(
      (batch) => batch?.descriptor ?? batch
    ),
    collectiveRoutes: collectiveRoutes || []
  });
  const presentableCollectiveEntries = descriptorSet.collective.filter(
    ({ descriptor }) => {
      const material = helpers.canonicalMaterialKeyByStableId(
        descriptor.material,
        materialProperties,
        reactionTable
      );
      if (!material || !materials.has(material)) return false;
      return helpers.collectiveOpticalDepthIsosurfacePresentation({
        descriptorOrRow: descriptor,
        closureTable: sphDispersedMediumOpticalClosureTable
      }).opticalResponseReady === true;
    }
  );
  const collectiveRouteIds = new Set(
    presentableCollectiveEntries.map(({ route }) => route.opticalStateId)
  );
  for (const { route, descriptor } of presentableCollectiveEntries) {
    if (batchesByKey.has(route.routeKey)) {
      throw new RangeError(
        `resident collective optical route collides with surface ${route.routeKey}`
      );
    }
    const color = colorForResidentSurfaceDescriptor(
      descriptor,
      materialProperties,
      {
        materialPropertiesForSurfaceDescriptorFn: helpers.materialPropertiesForSurfaceDescriptor,
        opticalQueryForDescriptorFn: helpers.opticalQueryForDescriptor
      }
    );
    batchesByKey.set(route.routeKey, {
      surfaceKey: route.routeKey,
      renderKey: descriptor.renderKey,
      material: descriptor.material,
      phase: descriptor.phase,
      opticalState: descriptor.opticalState,
      opticalStateKey: descriptor.opticalStateKey,
      opticalStateId: descriptor.opticalStateId,
      renderDomainId: 0,
      renderDomainKey: null,
      descriptor,
      positionsM: [],
      normalizedPositions: [],
      colorsRgb: [
        clampScalar(color[0] ?? 1, 0, 1),
        clampScalar(color[1] ?? 1, 0, 1),
        clampScalar(color[2] ?? 1, 0, 1)
      ],
      bounds: helpers.emptyBounds(),
      count: 1,
      surfaceRadiusM: radiusByMaterial.get(descriptor.material)
        ?? ((Number.isFinite(smoothingLengthM) && smoothingLengthM > 0)
            ? smoothingLengthM
            : 0.25),
      representativeParticleRadiusM:
        representativeRadiusByMaterial.get(descriptor.material) ?? null,
      smoothingLengthM: smoothingLengthByMaterial.get(descriptor.material)
        ?? ((Number.isFinite(smoothingLengthM) && smoothingLengthM > 0)
            ? smoothingLengthM
            : null),
      reactionProductMaterial: false,
      collectiveOpticalRoute: true,
      collectiveOpticalRouteKey: route.routeKey,
      collectiveOpticalRouteId: route.routeId,
      source: 'resident-canonical-collective-optical-route'
    });
  }
  for (const batch of batchesByKey.values()) {
    const opticalStateId = Number(
      batch.descriptor?.opticalStateId ?? batch.opticalStateId ?? 0
    );
    if (batch.collectiveOpticalRoute === true) {
      if (!collectiveRouteIds.has(opticalStateId)) {
        throw new RangeError(
          'resident collective optical surface lost its canonical route identity'
        );
      }
    } else if (opticalStateId !== 0) {
      throw new RangeError(
        'ordinary resident surfaces must use optical state id zero'
      );
    }
  }
  return [...batchesByKey.values()];
}

export function summarizeRenderFieldBufferVolumeDescriptor(descriptor = {}) {
  return {
    schema: descriptor.schema ?? null,
    ok: Boolean(descriptor.ok),
    status: descriptor.status ?? null,
    reason: descriptor.reason ?? null,
    extensionDescriptorFactory: descriptor.extensionDescriptorFactory ?? null,
    sourceType: descriptor.sourceType ?? null,
    scalarLayoutName: descriptor.scalarLayoutName ?? null,
    scalarType: descriptor.scalarType ?? null,
    scalarLane: descriptor.scalarLane ?? null,
    scalarLaneIndex: descriptor.scalarLaneIndex ?? null,
    schroederSpatialSourceFamilyStatus:
      descriptor.schroederSpatialSourceFamilyStatus ?? null,
    schroederSpatialSourceFamilyRole:
      descriptor.schroederSpatialSourceFamilyRole ?? null,
    schroederSpatialSourceGenerationId:
      descriptor.schroederSpatialSourceGenerationId ?? null,
    schroederSpatialSuccessorEpochIdentity:
      descriptor.schroederSpatialSuccessorEpochIdentity ?? null,
    scalarBufferByteLength: descriptor.scalarBufferByteLength ?? 0,
    scalarRequiredByteLength: descriptor.scalarRequiredByteLength ?? 0,
    scalarOffset: descriptor.scalarOffset ?? null,
    scalarOffsetBytes: descriptor.scalarOffsetBytes ?? null,
    scalarStrides: Array.isArray(descriptor.scalarStrides) ? [...descriptor.scalarStrides] : null,
    dims: Array.isArray(descriptor.dims) ? [...descriptor.dims] : null,
    surfaceIndex: descriptor.surfaceIndex ?? null,
    surfaceKey: descriptor.surfaceKey ?? null,
    material: descriptor.material ?? null,
    phase: descriptor.phase ?? null,
    renderKey: descriptor.renderKey ?? null,
    fieldOffset: descriptor.fieldOffset ?? null,
    fieldCellCount: descriptor.fieldCellCount ?? null,
    isovalue: descriptor.isovalue ?? null,
    surfaceExtractionIsovalueSource: descriptor.surfaceExtractionIsovalueSource ?? null,
    surfaceExtractionPolicyStatus: descriptor.surfaceExtractionPolicyStatus ?? null,
    surfaceExtractionPolicyApplied: descriptor.surfaceExtractionPolicyApplied ?? null,
    surfaceExtractionPolicyApplicationStatus:
      descriptor.surfaceExtractionPolicyApplicationStatus ?? null,
    surfaceExtractionPolicyApplicationReason:
      descriptor.surfaceExtractionPolicyApplicationReason ?? null,
    surfaceExtractionPolicyRequestedIsovalue:
      descriptor.surfaceExtractionPolicyRequestedIsovalue ?? null,
    surfaceExtractionPolicyRendererAuthority:
      descriptor.surfaceExtractionPolicyRendererAuthority ?? null,
    surfaceExtractionPolicyStrictSourceOfTruth:
      descriptor.surfaceExtractionPolicyStrictSourceOfTruth ?? null,
    surfaceExtractionPolicyRowsSchema: descriptor.surfaceExtractionPolicyRowsSchema ?? null,
    surfaceExtractionPolicyRowSchema: descriptor.surfaceExtractionPolicyRowSchema ?? null,
    surfaceExtractionPolicyRole: descriptor.surfaceExtractionPolicyRole ?? null,
    surfaceExtractionPolicyMaterial: descriptor.surfaceExtractionPolicyMaterial ?? null,
    surfaceExtractionPolicyPhase: descriptor.surfaceExtractionPolicyPhase ?? null,
    surfaceExtractionPolicyIsovaluePolicy: descriptor.surfaceExtractionPolicyIsovaluePolicy ?? null,
    surfaceExtractionPolicySmoothingRadiusM: descriptor.surfaceExtractionPolicySmoothingRadiusM ?? null,
    surfaceExtractionPolicyVoxelSizeM: descriptor.surfaceExtractionPolicyVoxelSizeM ?? null,
    surfaceExtractionPolicyNormalScaleM: descriptor.surfaceExtractionPolicyNormalScaleM ?? null,
    fieldPadding: descriptor.fieldPadding ?? null,
    refEdgeM: descriptor.refEdgeM ?? null,
    positionTransformStatus: descriptor.positionTransformStatus ?? descriptor.positionTransform?.status ?? null,
    positionTransformGridBias: descriptor.positionTransformGridBias ?? descriptor.positionTransform?.gridBias ?? null,
    positionTransformScaleM: descriptor.positionTransformScaleM ?? descriptor.positionTransform?.scaleM ?? null,
    positionTransformOriginM: Array.isArray(descriptor.positionTransformOriginM)
      ? [...descriptor.positionTransformOriginM]
      : (Array.isArray(descriptor.positionTransform?.originM) ? [...descriptor.positionTransform.originM] : null),
    sameDeviceStatus: descriptor.sameDeviceStatus ?? null,
    nativeConsumerKind: descriptor.nativeConsumerKind ?? null,
    nativeRequiredAdapter: descriptor.nativeRequiredAdapter ?? null
  };
}

export function createRenderFieldBufferVolumeDescriptors({
  device,
  renderFieldExecution,
  algorithmMaterialSurfaceExtractionRows = null
} = {}) {
  const surfaces = Array.isArray(renderFieldExecution?.surfaceTable?.metadata)
    ? renderFieldExecution.surfaceTable.metadata
    : [];
  return surfaces.map((surface, surfaceIndex) => createUlgRenderFieldBufferVolumeDescriptor({
    device,
    renderField: renderFieldExecution,
    surface,
    surfaceIndex,
    algorithmMaterialSurfaceExtractionRows
  }));
}

export function summarizeRenderFieldBufferVolumeDescriptors(descriptors = []) {
  const summarizedDescriptors = descriptors.map((descriptor) =>
    summarizeRenderFieldBufferVolumeDescriptor(descriptor));
  const readyCount = summarizedDescriptors.filter((descriptor) => descriptor.ok).length;
  const blockedCount = summarizedDescriptors.length - readyCount;
  return {
    schema: 'peercompute.ulg.sph-render-field-buffer-volume-descriptors.v0',
    status: summarizedDescriptors.length === 0
      ? 'render-field-buffer-volume-descriptors-empty'
      : (blockedCount > 0
        ? 'render-field-buffer-volume-descriptors-partial'
        : 'render-field-buffer-volume-descriptors-ready'),
    descriptorSchema: summarizedDescriptors[0]?.schema ?? null,
    descriptorCount: summarizedDescriptors.length,
    readyCount,
    blockedCount,
    extensionDescriptorFactory: 'createBufferVolumeDescriptor',
    nativeConsumerKind: 'native-webgpu-marching-cubes-buffer-volume',
    nativeRequiredAdapter: 'webgpu-marching-cubes.buffer-volume.v0',
    descriptors: summarizedDescriptors
  };
}

export function createRenderFieldBufferVolumeDescriptorSummary({
  device,
  renderFieldExecution,
  algorithmMaterialSurfaceExtractionRows = null
} = {}) {
  return summarizeRenderFieldBufferVolumeDescriptors(
    createRenderFieldBufferVolumeDescriptors({
      device,
      renderFieldExecution,
      algorithmMaterialSurfaceExtractionRows
    })
  );
}

export function renderFieldRowsBufferByteLengthForSurfaceTable(surfaceTable = {}) {
  return Math.max(0, Math.round(Number(surfaceTable.totalFieldCells) || 0))
    * SPH_GPU_RENDER_FIELD_CELL_FLOATS
    * Float32Array.BYTES_PER_ELEMENT;
}

export function summarizeResidentRenderFieldRowsBufferPool(pool = null, extra = {}) {
  return {
    schema: 'peercompute.ulg.sph-resident-render-field-rows-buffer-pool.v0',
    status: pool?.status ?? 'render-field-rows-buffer-pool-empty',
    byteLength: pool?.byteLength ?? 0,
    surfaceCount: pool?.surfaceCount ?? 0,
    totalFieldCells: pool?.totalFieldCells ?? 0,
    deviceMatched: pool ? pool.device === extra.device : null,
    reuseCount: pool?.reuseCount ?? 0,
    createCount: pool?.createCount ?? 0,
    replaceCount: pool?.replaceCount ?? 0,
    lastReason: pool?.lastReason ?? null,
    ...extra
  };
}

export function summarizeResidentMaterialInterfaceSourceFieldRowsBufferPool(
  pool = null,
  extra = {}
) {
  return {
    schema: 'peercompute.ulg.sph-resident-material-interface-source-field-rows-buffer-pool.v0',
    status: pool?.status ?? 'material-interface-source-field-rows-buffer-pool-empty',
    byteLength: pool?.byteLength ?? 0,
    surfaceCount: pool?.surfaceCount ?? 0,
    totalFieldCells: pool?.totalFieldCells ?? 0,
    deviceMatched: pool ? pool.device === extra.device : null,
    reuseCount: pool?.reuseCount ?? 0,
    createCount: pool?.createCount ?? 0,
    replaceCount: pool?.replaceCount ?? 0,
    lastReason: pool?.lastReason ?? null,
    ...extra
  };
}

export function nativeMarchingCubesDescriptorSignature(descriptor = {}) {
  const dims = Array.isArray(descriptor.dims) ? descriptor.dims : [];
  const strides = Array.isArray(descriptor.scalarStrides) ? descriptor.scalarStrides : [];
  return [
    `surface=${descriptor.surfaceIndex ?? 0}`,
    `key=${descriptor.surfaceKey ?? ''}`,
    `dims=${dims.join('x')}`,
    `strides=${strides.join('x')}`,
    `offset=${descriptor.scalarOffset ?? 0}`,
    `bytes=${descriptor.scalarBufferByteLength ?? 0}`,
    `normalSign=${descriptor.normalSign ?? 1}`,
    `type=${descriptor.scalarType || 'f32'}`,
    `source=${descriptor.source || 'ulg-render-field-density-storage-buffer'}`
  ].join('|');
}

export function summarizeNativeMarchingCubesAdapterCache(cache, extra = {}) {
  if (!cache) {
    return {
      schema: 'peercompute.ulg.sph-native-marching-cubes-adapter-cache.v0',
      status: 'native-marching-cubes-adapter-cache-unavailable',
      entryCount: 0,
      hitCount: 0,
      missCount: 0,
      releaseCount: 0,
      ...extra
    };
  }
  return {
    schema: 'peercompute.ulg.sph-native-marching-cubes-adapter-cache.v0',
    status: 'native-marching-cubes-adapter-cache-ready',
    entryCount: cache.entries.size,
    hitCount: cache.hitCount,
    missCount: cache.missCount,
    releaseCount: cache.releaseCount,
    lastStatus: cache.lastStatus ?? null,
    lastReason: cache.lastReason ?? null,
    ...extra
  };
}

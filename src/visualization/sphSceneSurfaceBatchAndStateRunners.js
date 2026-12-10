import {
  resolveNativeSurfaceAnimationFramePolicy
} from './nativeSurfaceResourceLifecycle.js';
import {
  buildSphRendererInitStatusRecord
} from './sphSceneWorkerOffscreenHelpers.js';

export function rebuildOpticalStateForSurfaceBatchesWithCacheRecord(ctx, batches, {
  materialProperties = ctx.currentMaterialProperties,
  cachedOpticalGpuTable = null,
  materialPropertyBankGpuWarmInputTable = null
} = {}) {
  if (
    ctx.opticalTableCoversSurfaceBatches(cachedOpticalGpuTable, batches)
    && ctx.opticalTableMatchesMaterialBankWarmInputs(cachedOpticalGpuTable, materialPropertyBankGpuWarmInputTable)
  ) {
    ctx.opticalGpuTable = ctx.applyCollectiveOpticalDepthPresentationToGpuTable(
      {
        ...cachedOpticalGpuTable,
        status: 'static-table-cache-hit'
      },
      batches,
      { closureTable: ctx.sphDispersedMediumOpticalClosureTable }
    );
  } else {
    ctx.opticalGpuTable = ctx.createOpticalGpuTableForSurfaceBatches(batches, {
      materialProperties,
      materialPropertyBankGpuWarmInputTable,
      dispersedMediumOpticalClosureTable:
        ctx.sphDispersedMediumOpticalClosureTable
    });
  }
  ctx.opticalGpuLookup = ctx.createOpticalGpuLookupForSurfaceBatches(ctx.opticalGpuTable, batches);
  ctx.opticalGpuLookupGeneration += 1;
  ctx.scene.userData.opticalGpuTable = ctx.opticalGpuTable;
  ctx.scene.userData.opticalGpuLookup = ctx.opticalGpuLookup;
  ctx.scene.userData.opticalGpuLookupExecution = null;
  ctx.scene.userData.opticalGpuLookupDrawState = null;
}

export function applySurfaceBatchesRecord(ctx, batches, {
  emissiveByMaterial = null,
  emissiveTemperatureByMaterial = null,
  materialProperties = null,
  renderSource = 'cpu-particles',
  renderRowsExecution = null
} = {}) {
  ctx.releaseThreeSurfaceSuppression(renderSource);
  const applyStartMs = ctx.nowMs();
  const details = [];
  const totals = {
    ensureSurfaceMs: 0,
    materialMs: 0,
    resetMs: 0,
    addBallMs: 0,
    updateMs: 0,
    hideInactiveMs: 0
  };
  const addTiming = (field, startMs) => {
    const elapsed = Math.max(0, ctx.nowMs() - startMs);
    totals[field] += elapsed;
    return elapsed;
  };
  const activeKeys = new Set();
  const gpuRecordsBySurface = new Map(ctx.opticalGpuTable.recordMetadata.map((record) => [
    ctx.opticalCoverageKey(record),
    record
  ]));
  for (const batch of batches) {
    ctx.scheduleEnvironmentMap();
    const properties = ctx.materialPropertiesForSurfaceDescriptor(batch.descriptor, materialProperties);
    const cachedOptics = ctx.opticalParamsFromGpuTableRecord(ctx.opticalGpuTable, batch.descriptor);
    const surfaceConfig = ctx.adaptiveCpuSurfaceConfig(
      ctx.surfaceConfigForDescriptor(batch.renderKey, batch.phase),
      batch.count
    );
    const ensureStartMs = ctx.nowMs();
    const surface = ctx.ensureSurface(batch.descriptor, properties, surfaceConfig, cachedOptics);
    const ensureSurfaceMs = addTiming('ensureSurfaceMs', ensureStartMs);
    const { mesh, config } = surface;
    const materialStartMs = ctx.nowMs();
    mesh.userData.optical = mesh.material.userData.optical;
    mesh.userData.materialKey = batch.material;
    mesh.userData.renderKey = batch.renderKey;
    mesh.userData.phase = batch.phase;
    mesh.userData.renderSource = renderSource;
    mesh.userData.renderRowsExecutionSchema = renderRowsExecution?.schema || null;
    mesh.userData.renderRowsBackend = renderRowsExecution?.backend || null;
    mesh.userData.cpuSurfaceRetainedByGrace = false;
    mesh.userData.cpuSurfaceRetainRejectedReason = null;
    mesh.userData.opticalState = batch.descriptor?.opticalState || null;
    mesh.userData.opticalStateKey = batch.descriptor?.opticalStateKey || 'default';
    mesh.userData.renderDomainId = ctx.normalizeRenderDomainId(batch.descriptor?.renderDomainId ?? batch.renderDomainId);
    mesh.userData.renderDomainKey = batch.descriptor?.renderDomainKey ?? batch.renderDomainKey ?? null;
    mesh.userData.opticalGpuRecord = gpuRecordsBySurface.get(ctx.opticalCoverageKey({
      material: batch.material,
      phase: batch.phase,
      opticalStateKey: batch.descriptor?.opticalStateKey,
      opticalState: batch.descriptor?.opticalState,
      opticalStateId: batch.descriptor?.opticalStateId ?? batch.opticalStateId ?? 0
    })) || null;
    const opticalVisibility = ctx.resolveOpticalSurfaceVisibility({
      optics: mesh.material.userData.optical,
      descriptorOrRow: batch.descriptor,
      wasVisible: Boolean(mesh.visible)
    });
    mesh.userData.opticalSurfaceVisibility = opticalVisibility;
    const emissive = ctx.emissiveAuthorityValueForSurface(emissiveByMaterial, {
      ...batch.descriptor,
      material: batch.material,
      phase: batch.phase,
      renderKey: batch.renderKey,
      renderDomainId: batch.descriptor?.renderDomainId ?? batch.renderDomainId
    });
    if (emissive) {
      mesh.material.emissive.setRGB(emissive[0], emissive[1], emissive[2], ctx.Three.SRGBColorSpace);
      mesh.material.emissiveIntensity = ctx.sphereEmissiveIntensityForTemperature(
        ctx.emissiveAuthorityValueForSurface(emissiveTemperatureByMaterial, {
          ...batch.descriptor,
          material: batch.material,
          phase: batch.phase,
          renderKey: batch.renderKey,
          renderDomainId: batch.descriptor?.renderDomainId ?? batch.renderDomainId
        })
      );
    } else {
      mesh.material.emissive.setRGB(0, 0, 0);
      mesh.material.emissiveIntensity = 0;
    }
    const materialMs = addTiming('materialMs', materialStartMs);
    if (!opticalVisibility.visible) {
      const hideStartMs = ctx.nowMs();
      const hidden = ctx.hideSurfaceAfterGrace(surface, renderSource);
      addTiming('hideInactiveMs', hideStartMs);
      mesh.userData.opticalSurfaceHiddenReason = opticalVisibility.reason;
      mesh.userData.opticalSurfaceRetainedByGrace = !hidden && opticalVisibility.retainPreviousSurface;
      mesh.userData.particleCount = batch.count;
      mesh.userData.surfaceRadiusM = 0;
      mesh.userData.cpuMarchingCubesCellSizeM = null;
      mesh.userData.surfaceResolution = mesh.resolution || config.resolution;
      mesh.userData.surfaceMaxPolyCount = config.maxPolyCount;
      activeKeys.add(batch.surfaceKey);
      details.push({
        surfaceKey: batch.surfaceKey,
        material: batch.material,
        renderKey: batch.renderKey,
        phase: batch.phase,
        particleCount: batch.count,
        resolution: mesh.resolution || config.resolution,
        maxPolyCount: config.maxPolyCount,
        opticalSource: cachedOptics?.source || 'cpu-optical-render-params',
        opticalSurfaceVisibility: opticalVisibility.reason,
        ensureSurfaceMs,
        materialMs,
        resetMs: 0,
        addBallMs: 0,
        updateMs: 0
      });
      continue;
    }
    mesh.userData.opticalSurfaceHiddenReason = null;
    mesh.userData.opticalSurfaceRetainedByGrace = false;
    const resetStartMs = ctx.nowMs();
    mesh.isolation = config.isolation;
    mesh.reset();
    const resetMs = addTiming('resetMs', resetStartMs);
    // Isosurface (blob) size is decoupled from the container: the auto estimate (from particle
    // spacing) or an explicit override is multiplied by a user-set scale, independent of box size.
    const radiusInfo = ctx.cpuSurfaceRadiusForBatch(batch, config);
    const radiusM = radiusInfo.radiusM;
    const radiusNorm = ctx.normalizeSurfaceRadiusForRenderField(radiusM, ctx.refEdgeM);
    const strength = (mesh.isolation + config.subtract) * radiusNorm * radiusNorm;
    const addBallStartMs = ctx.nowMs();
    for (let i = 0; i < batch.count; i += 1) {
      mesh.addBall(
        batch.normalizedPositions[i * 3],
        batch.normalizedPositions[i * 3 + 1],
        batch.normalizedPositions[i * 3 + 2],
        strength,
        config.subtract,
        [
          batch.colorsRgb[i * 3],
          batch.colorsRgb[i * 3 + 1],
          batch.colorsRgb[i * 3 + 2]
        ]
      );
    }
    const addBallMs = addTiming('addBallMs', addBallStartMs);
    const updateStartMs = ctx.nowMs();
    mesh.update();
    const surfaceClip = ctx.clampSurfaceMeshToContainer(mesh);
    const updateMs = addTiming('updateMs', updateStartMs);
    mesh.visible = batch.count > 0;
    mesh.userData.particleCount = batch.count;
    mesh.userData.surfaceRadiusM = radiusM;
    mesh.userData.requestedSurfaceRadiusM = radiusInfo.requestedRadiusM;
    mesh.userData.cpuMarchingCubesRadiusFloorM = radiusInfo.floorRadiusM;
    mesh.userData.cpuMarchingCubesCellSizeM = radiusInfo.cellSizeM;
    mesh.userData.cpuMarchingCubesRadiusFloorApplied = radiusInfo.floorApplied;
    mesh.userData.surfaceResolution = mesh.resolution || config.resolution;
    mesh.userData.surfaceMaxPolyCount = config.maxPolyCount;
    ctx.markSurfaceActive(surface);
    activeKeys.add(batch.surfaceKey);
    details.push({
      surfaceKey: batch.surfaceKey,
      material: batch.material,
      renderKey: batch.renderKey,
      phase: batch.phase,
      particleCount: batch.count,
      resolution: mesh.resolution || config.resolution,
      maxPolyCount: config.maxPolyCount,
      opticalSource: cachedOptics?.source || 'cpu-optical-render-params',
      opticalSurfaceVisibility: opticalVisibility.reason,
      ensureSurfaceMs,
      materialMs,
      resetMs,
      addBallMs,
      updateMs,
      requestedSurfaceRadiusM: radiusInfo.requestedRadiusM,
      cpuMarchingCubesRadiusFloorM: radiusInfo.floorRadiusM,
      cpuMarchingCubesCellSizeM: radiusInfo.cellSizeM,
      cpuMarchingCubesRadiusFloorApplied: radiusInfo.floorApplied,
      surfaceBoxClipStatus: surfaceClip.status,
      surfaceBoxClipVertexCount: surfaceClip.clampedVertexCount
    });
  }
  for (const [key, surface] of ctx.surfaces) {
    if (!activeKeys.has(key)) {
      if (batches.length === 0 && renderSource === 'cpu-particles') {
        surface.mesh.userData.renderSource = renderSource;
        surface.mesh.userData.cpuSurfaceRetainedByGrace = surface.mesh.visible === true;
        surface.mesh.userData.cpuSurfaceRetainRejectedReason = 'cpu-surface-batches-empty-retained';
        continue;
      }
      const hideStartMs = ctx.nowMs();
      const immediateHide = renderSource === 'cpu-particles';
      const hidden = ctx.hideSurfaceAfterGrace(surface, renderSource, { immediate: immediateHide });
      if (renderSource === 'cpu-particles') {
        surface.mesh.userData.cpuSurfaceRetainedByGrace = !hidden;
        surface.mesh.userData.cpuSurfaceRetainRejectedReason = hidden
          ? 'cpu-surface-batch-absent'
          : null;
      }
      addTiming('hideInactiveMs', hideStartMs);
    }
  }
  ctx.scene.userData.sphSurfaceApplyTiming = {
    schema: 'peercompute.ulg.sph-surface-apply-timing.v0',
    totalMs: Math.max(0, ctx.nowMs() - applyStartMs),
    totals,
    details,
    surfaceCount: details.length,
    renderSource,
    scientificValidation: false,
    sphValidation: false,
    fullPhysicsValidation: false
  };
}

export function createRenderFieldSurfaceTableForBatchesRecord(ctx, batches, {
  maxResolution = ctx.RESIDENT_RENDER_FIELD_MAX_RESOLUTION,
  minResolution = null,
  maxStorageBufferBindingSize = null,
  maxTotalFieldCells = null
} = {}) {
  return ctx.createRenderFieldSurfaceTableForBatchesHelper(batches, {
    maxResolution,
    minResolution,
    maxStorageBufferBindingSize,
    maxTotalFieldCells,
    nativeRenderFieldMaxTotalCells: ctx.nativeRenderFieldMaxTotalCells,
    residentRenderFieldMaxResolution: ctx.RESIDENT_RENDER_FIELD_MAX_RESOLUTION,
    sparseRenderFieldResolutionMin: ctx.SPH_SPARSE_RENDER_FIELD_RESOLUTION_MIN,
    renderFieldRadiusFloorCells: ctx.SPH_RENDER_FIELD_RADIUS_FLOOR_CELLS,
    renderFieldRadiusFloorMaxParticles: ctx.SPH_RENDER_FIELD_RADIUS_FLOOR_MAX_PARTICLES,
    fieldPadding: ctx.FIELD_PADDING,
    surfaceRadiusM: ctx.surfaceRadiusM,
    radiusScale: ctx.radiusScale,
    refEdgeM: ctx.refEdgeM,
    currentMaterialProperties: ctx.currentMaterialProperties,
    liveMaxTemperatureK: ctx.scene.userData.sphLiveThermalSummary?.maxTemperatureK ?? 0,
    opticalGpuTable: ctx.opticalGpuTable,
    sphDispersedMediumOpticalClosureTable: ctx.sphDispersedMediumOpticalClosureTable,
    helpers: {
      surfaceConfigForDescriptor: ctx.surfaceConfigForDescriptor,
      adaptiveCpuSurfaceConfig: ctx.adaptiveCpuSurfaceConfig,
      renderFieldBatchNeedsAliasSafeResolution: ctx.renderFieldBatchNeedsAliasSafeResolution,
      resolveRenderFieldParticleRadiusPolicy: ctx.resolveRenderFieldParticleRadiusPolicy,
      surfaceRadiusScaleForRenderBatch: ctx.surfaceRadiusScaleForRenderBatch,
      normalizeSurfaceRadiusForRenderField: ctx.normalizeSurfaceRadiusForRenderField,
      materialPropertiesForSurfaceDescriptor: ctx.materialPropertiesForSurfaceDescriptor,
      opticalParamsFromGpuTableRecord: ctx.opticalParamsFromGpuTableRecord,
      opticalQueryForDescriptor: ctx.opticalQueryForDescriptor,
      collectiveOpticalDepthIsosurfacePresentation: ctx.collectiveOpticalDepthIsosurfacePresentation,
      closureDerivedSurfaceOpticalPresentation: ctx.closureDerivedSurfaceOpticalPresentation,
      renderLayerFromOpticalResponse: ctx.renderLayerFromOpticalResponse,
      renderOrderFromOpticalResponse: ctx.renderOrderFromOpticalResponse,
      renderDepthWriteFromOpticalResponse: ctx.renderDepthWriteFromOpticalResponse,
      normalizeRenderDomainId: ctx.normalizeRenderDomainId
    }
  });
}

export function createMaterialInterfaceSurfaceTableForResidentStateRecord(ctx, surfaceState = ctx.sphResidentRenderSurfaceState) {
  const fieldBatches = Array.isArray(surfaceState?.fieldBatches) ? surfaceState.fieldBatches : [];
  if (fieldBatches.length === 0) return surfaceState?.surfaceTable || null;
  // Collective optical routes are render-only condensed-in-vapor fields.
  // They never acquire mechanical material-interface authority.
  const materialInterfaceFieldBatches = fieldBatches.filter((batch) => (
    batch?.collectiveOpticalRoute !== true
    && batch?.descriptor?.collectiveOpticalRoute !== true
  ));
  const policy = ctx.scene.userData.sphMaterialInterfaceSurfaceTablePolicy || ctx.resolvedMaterialInterfaceSurfaceTablePolicy;
  const maxResolution = ctx.diagnosticRenderFieldResolutionForBudget(materialInterfaceFieldBatches.length, {
    maxFieldCells: policy.maxFieldCells,
    maxResolution: policy.maxResolution
  });
  const table = ctx.createRenderFieldSurfaceTableForBatches(
    materialInterfaceFieldBatches,
    { maxResolution }
  );
  return {
    ...table,
    status: 'material-interface-coarse-surface-table-ready',
    sourceSurfaceTableStatus: surfaceState?.status ?? surfaceState?.surfaceTable?.status ?? null,
    sourceSurfaceTableSurfaceCount:
      surfaceState?.surfaceTableSurfaceCount ?? surfaceState?.surfaceTable?.surfaceCount ?? null,
    sourceSurfaceTableTotalFieldCells:
      surfaceState?.surfaceTableTotalFieldCells ?? surfaceState?.surfaceTable?.totalFieldCells ?? null,
    materialInterfaceSurfaceTablePolicy: policy,
    materialInterfaceMaxFieldCells: policy.maxFieldCells,
    materialInterfaceMaxResolution: maxResolution,
    materialInterfaceConfiguredMaxResolution: policy.maxResolution,
    materialInterfaceCoarseTable: true,
    collectiveOpticalRouteSurfaceCountExcluded:
      fieldBatches.length - materialInterfaceFieldBatches.length
  };
}

export function createResidentRenderSurfaceBatchesRecord(ctx, {
  particleBatches = [],
  productEventSurfaceBatches = [],
  materialProperties = null,
  reactionTable = null,
  smoothingLengthM = null,
  collectiveRoutes = ctx.collectiveOpticalRouteDescriptors
} = {}) {
  return ctx.createResidentRenderSurfaceBatchesHelper({
    particleBatches,
    productEventSurfaceBatches,
    materialProperties,
    reactionTable,
    smoothingLengthM,
    collectiveRoutes,
    sphDispersedMediumOpticalClosureTable: ctx.sphDispersedMediumOpticalClosureTable,
    helpers: {
      canonicalMaterialKeyByStableId: ctx.canonicalMaterialKeyByStableId,
      canonicalizeResidentRenderSurfaceBatchMaterials: ctx.canonicalizeResidentRenderSurfaceBatchMaterials,
      mergeSameMaterialPhaseSurfaceBatchesForRenderField: ctx.mergeSameMaterialPhaseSurfaceBatchesForRenderField,
      materialPropertiesLookup: ctx.materialPropertiesLookup,
      renderKeyForMaterialPhase: ctx.renderKeyForMaterialPhase,
      renderDescriptorOf: ctx.renderDescriptorOf,
      materialPropertiesForSurfaceDescriptor: ctx.materialPropertiesForSurfaceDescriptor,
      opticalQueryForDescriptor: ctx.opticalQueryForDescriptor,
      emptyBounds: ctx.emptyBounds,
      buildResidentCollectiveOpticalRouteDescriptorSet: ctx.buildResidentCollectiveOpticalRouteDescriptorSet,
      collectiveOpticalDepthIsosurfacePresentation: ctx.collectiveOpticalDepthIsosurfacePresentation
    }
  });
}

export function materialInterfaceSeedSourcesFromResidentParticleStateRecord(ctx, 
  sphParticleState = null,
  materialProperties = null,
  reactionTable = null
) {
  const materialMap = ctx.buildSphRenderMaterialMap(materialProperties || {}, reactionTable);
  const metadata = Array.isArray(sphParticleState?.metadata) ? sphParticleState.metadata : [];
  const seedSources = [];
  for (let index = 0; index < metadata.length; index += 1) {
    const meta = metadata[index];
    if (!meta) continue;
    const material = meta.material
      ?? ctx.materialKeyForSurfaceMaterialId(meta.materialId, materialProperties, reactionTable, materialMap);
    if (!material) continue;
    const phase = meta.phase
      ?? ctx.phaseFromGpuPhaseId(meta.phaseId)
      ?? ctx.materialPropertiesLookup(material, materialProperties)?.phases?.[0]?.name
      ?? null;
    seedSources.push({
      material,
      phase,
      renderKey: ctx.renderKeyForMaterialPhase(material, phase),
      renderDomainId: meta.renderDomainId,
      renderDomainKey: meta.renderDomainKey
    });
  }
  if (seedSources.length > 0) return seedSources;
  for (const [material, properties] of Object.entries(materialProperties || {})) {
    const phases = Array.isArray(properties?.phases) && properties.phases.length > 0
      ? properties.phases
      : [{ name: null }];
    for (const phaseRecord of phases) {
      const phase = phaseRecord?.name ?? null;
      seedSources.push({
        material,
        phase,
        renderKey: ctx.renderKeyForMaterialPhase(material, phase)
      });
    }
  }
  return seedSources;
}

export function seedResidentMaterialInterfaceSurfaceTableRecord(ctx, {
  sphParticleState = null,
  materialProperties = null,
  reactionTable = null,
  reactionSummary = null,
  smoothingLengthM = null,
  publishState = true
} = {}) {
  const seedSources = ctx.materialInterfaceSeedSourcesFromResidentParticleState(
    sphParticleState,
    materialProperties,
    reactionTable
  );
  if (seedSources.length === 0) return null;
  const particleBatches = ctx.createResidentMaterialSeedSurfaceBatches({
    materials: seedSources,
    renderDomainCounts: ctx.currentRenderDomainCounts,
    smoothingLengthM
  });
  const productEventSurfaceBatches = ctx.createProductEventSurfaceBatches({
    baseBatches: particleBatches,
    reactionSummary,
    reactionTable,
    materialProperties,
    smoothingLengthM
  });
  const fieldBatches = ctx.createResidentRenderSurfaceBatches({
    particleBatches,
    productEventSurfaceBatches,
    materialProperties,
    reactionTable,
    smoothingLengthM
  });
  if (fieldBatches.length === 0) return null;
  if (publishState !== false) {
    ctx.rebuildOpticalStateForSurfaceBatches(fieldBatches, {
      materialProperties,
      materialPropertyBankGpuWarmInputTable:
        sphParticleState?.materialPropertyBankWarmInputTable ?? null
    });
  }
  const state = publishState === false
    ? ctx.createResidentRenderSurfaceState({
      particleBatches,
      fieldBatches,
      emissiveByMaterial: ctx.sphResidentRenderSurfaceState?.emissiveByMaterial || {},
      materialProperties
    })
    : ctx.captureResidentRenderSurfaceState({
      particleBatches,
      fieldBatches,
      emissiveByMaterial: ctx.sphResidentRenderSurfaceState?.emissiveByMaterial || {},
      materialProperties
    });
  state.status = 'resident-render-surface-table-seeded-gpu-resident-material-interface';
  state.materialInterfaceSurfaceTableSeedStatus = 'resident-material-interface-surface-table-seeded-gpu-resident';
  state.materialInterfaceSurfaceTableSeedSource = Array.isArray(sphParticleState?.metadata)
    && sphParticleState.metadata.length > 0
    ? 'resident-particle-metadata'
    : 'scenario-material-properties';
  state.materialInterfaceSurfaceTableSeedMaterialCount = new Set(
    seedSources.map((source) => source.material).filter(Boolean)
  ).size;
  state.materialInterfaceSurfaceTableSeedSourceCount = seedSources.length;
  state.materialInterfaceSurfaceTableSeedParticleBatchCount = particleBatches.length;
  state.materialInterfaceSurfaceTableSeedProductEventSurfaceCount = productEventSurfaceBatches.length;
  if (publishState !== false) {
    ctx.scene.userData.sphResidentRenderSurfaceState = ctx.sphResidentRenderSurfaceState;
  }
  return state;
}

export function createResidentRenderSurfaceStateRecord(ctx, {
  particleBatches = [],
  fieldBatches = [],
  emissiveByMaterial = null,
  emissiveTemperatureByMaterial = null,
  materialProperties = null
} = {}) {
  const surfaceTable = ctx.createRenderFieldSurfaceTableForBatches(fieldBatches);
  return {
    schema: 'peercompute.ulg.sph-resident-render-surface-state.v0',
    status: 'resident-render-surface-table-ready',
    particleBatches,
    fieldBatches,
    surfaceTable,
    emissiveByMaterial,
    emissiveTemperatureByMaterial,
    materialCount: materialProperties ? Object.keys(materialProperties).length : 0,
    surfaceCount: fieldBatches.length,
    surfaceTableSurfaceCount: surfaceTable.surfaceCount,
    surfaceTableTotalFieldCells: surfaceTable.totalFieldCells,
    materialKeys: [...new Set(fieldBatches.map((batch) => batch.material))],
    phaseKeys: [...new Set(fieldBatches.map((batch) => batch.phase))],
    signature: ctx.residentSurfaceBatchIdentitySignature(fieldBatches),
    opticalSignature: ctx.residentSurfaceBatchOpticalSignature(fieldBatches),
    readbackMode: ctx.SPH_PHASE_RESIDENT_READBACK_MODE_DEFAULT,
    scientificValidation: false,
    sphValidation: false,
    phaseChangeValidation: false,
    fullPhysicsValidation: false
  };
}

export function captureSkippedResidentRenderSurfaceStateRecord(ctx, {
  status = 'resident-render-surface-table-skipped',
  reason = null,
  emissiveByMaterial = null,
  emissiveTemperatureByMaterial = null,
  materialProperties = null
} = {}) {
  const surfaceTable = {
    schema: 'peercompute.ulg.sph-render-surface-table.v0',
    status,
    reason,
    surfaceCount: 0,
    totalFieldCells: 0,
    maxFieldCellCount: 0,
    metadata: [],
    records: new Float32Array()
  };
  ctx.sphResidentRenderSurfaceState = {
    schema: 'peercompute.ulg.sph-resident-render-surface-state.v0',
    status,
    reason,
    particleBatches: [],
    fieldBatches: [],
    surfaceTable,
    emissiveByMaterial,
    emissiveTemperatureByMaterial,
    materialCount: materialProperties ? Object.keys(materialProperties).length : 0,
    surfaceCount: 0,
    surfaceTableSurfaceCount: 0,
    surfaceTableTotalFieldCells: 0,
    materialKeys: [],
    phaseKeys: [],
    signature: 'empty',
    opticalSignature: 'empty',
    readbackMode: ctx.SPH_PHASE_RESIDENT_READBACK_MODE_DEFAULT,
    scientificValidation: false,
    sphValidation: false,
    phaseChangeValidation: false,
    fullPhysicsValidation: false
  };
  ctx.scene.userData.sphResidentRenderSurfaceState = ctx.sphResidentRenderSurfaceState;
  return ctx.sphResidentRenderSurfaceState;
}

export function applySurfaceFieldsRecord(ctx, surfaceFields, {
  emissiveByMaterial = null,
  emissiveTemperatureByMaterial = null,
  materialProperties = null,
  renderSource = 'resident-gpu-render-field',
  renderRowsExecution = null,
  renderFieldExecution = null,
  surfaceBoundsByKey = null
} = {}) {
  ctx.releaseThreeSurfaceSuppression(renderSource);
  const activeKeys = new Set();
  const gpuRecordsBySurface = new Map(ctx.opticalGpuTable.recordMetadata.map((record) => [
    ctx.opticalCoverageKey(record),
    record
  ]));
  const authoritativeSurfaceFieldRows = surfaceFields.length > 0
    || renderSource !== 'resident-gpu-render-field'
    || Boolean(renderFieldExecution?.renderFieldReadback);
  for (const fieldSurface of surfaceFields) {
    ctx.scheduleEnvironmentMap();
    const descriptor = ctx.renderDescriptorForSurfaceRecord(
      fieldSurface,
      fieldSurface.index ?? 0,
      { materialProperties, reactionTable: ctx.sphReactionTable }
    );
    const properties = ctx.materialPropertiesForSurfaceDescriptor(descriptor, materialProperties);
    const baseConfig = ctx.surfaceConfigForDescriptor(descriptor.renderKey, descriptor.phase);
    const cachedOptics = ctx.opticalParamsFromGpuTableRecord(ctx.opticalGpuTable, descriptor);
    const surface = ctx.ensureSurface(descriptor, properties, {
      ...baseConfig,
      resolution: fieldSurface.resolution
    }, cachedOptics);
    const { mesh } = surface;
    if (mesh.field.length !== fieldSurface.field.length || mesh.palette.length !== fieldSurface.palette.length) {
      throw new Error(`Render field size mismatch for ${descriptor.surfaceKey}`);
    }
    let maxDensity = 0;
    for (let i = 0; i < fieldSurface.field.length; i += 1) {
      if (fieldSurface.field[i] > maxDensity) maxDensity = fieldSurface.field[i];
    }
    const visibility = ctx.resolveRenderFieldSurfaceVisibility({
      maxDensity,
      isolation: fieldSurface.isolation,
      wasVisible: Boolean(mesh.visible)
    });
    const opticalVisibility = ctx.resolveOpticalSurfaceVisibility({
      optics: mesh.material.userData.optical,
      descriptorOrRow: descriptor,
      wasVisible: Boolean(mesh.visible)
    });
    mesh.userData.optical = mesh.material.userData.optical;
    mesh.userData.surfaceKey = descriptor.surfaceKey;
    mesh.userData.materialKey = descriptor.material;
    mesh.userData.renderKey = descriptor.renderKey;
    mesh.userData.phase = descriptor.phase;
    mesh.userData.renderSource = renderSource;
    mesh.userData.renderRowsExecutionSchema = renderRowsExecution?.schema || null;
    mesh.userData.renderRowsBackend = renderRowsExecution?.backend || null;
    mesh.userData.renderFieldExecutionSchema = renderFieldExecution?.schema || null;
    mesh.userData.renderFieldBackend = renderFieldExecution?.backend || null;
    mesh.userData.renderFieldInputSource = renderFieldExecution?.renderFieldInputSource || null;
    mesh.userData.opticalState = descriptor.opticalState || null;
    mesh.userData.opticalStateKey = descriptor.opticalStateKey || 'default';
    mesh.userData.renderDomainId = descriptor.renderDomainId;
    mesh.userData.renderDomainKey = descriptor.renderDomainKey;
    mesh.userData.opticalGpuRecord = gpuRecordsBySurface.get(ctx.opticalCoverageKey(descriptor)) || null;
    const emissive = ctx.emissiveAuthorityValueForSurface(emissiveByMaterial, descriptor);
    if (emissive) {
      mesh.material.emissive.setRGB(emissive[0], emissive[1], emissive[2], ctx.Three.SRGBColorSpace);
      mesh.material.emissiveIntensity = ctx.sphereEmissiveIntensityForTemperature(
        ctx.emissiveAuthorityValueForSurface(emissiveTemperatureByMaterial, descriptor)
      );
    } else {
      mesh.material.emissive.setRGB(0, 0, 0);
      mesh.material.emissiveIntensity = 0;
    }
    mesh.userData.particleCount = null;
    mesh.userData.surfaceRadiusM = ctx.surfaceRadiusMetersFromRenderFieldRadius(fieldSurface.radiusNorm, ctx.refEdgeM);
    mesh.userData.renderFieldResolution = fieldSurface.resolution;
    mesh.userData.renderFieldCells = fieldSurface.fieldCellCount;
    mesh.userData.renderFieldCellSizeM = ctx.cpuMarchingCubesCellSizeM(ctx.refEdgeM, fieldSurface.resolution);
    mesh.userData.renderFieldMaxDensity = maxDensity;
    mesh.userData.renderFieldIsolation = fieldSurface.isolation;
    mesh.userData.renderFieldShowIsolation = visibility.showIsolation;
    mesh.userData.renderFieldHideIsolation = visibility.hideIsolation;
    mesh.userData.renderFieldAppliedIsolation = visibility.renderIsolation;
    mesh.userData.renderFieldRetainPreviousSurface = visibility.retainPreviousSurface;
    mesh.userData.opticalSurfaceVisibility = opticalVisibility;
    if (!opticalVisibility.visible) {
      const hidden = ctx.hideSurfaceAfterGrace(surface, renderSource);
      mesh.userData.opticalSurfaceHiddenReason = opticalVisibility.reason;
      mesh.userData.opticalSurfaceRetainedByGrace = !hidden && opticalVisibility.retainPreviousSurface;
      mesh.userData.renderFieldRetainedByGrace = !hidden && opticalVisibility.retainPreviousSurface;
      activeKeys.add(descriptor.surfaceKey);
      continue;
    }
    mesh.userData.opticalSurfaceHiddenReason = null;
    mesh.userData.opticalSurfaceRetainedByGrace = false;
    if (!visibility.visible) {
      const retentionBounds = ctx.retainedSurfaceMeshBoundsStatus(
        mesh,
        surfaceBoundsByKey?.get(descriptor.surfaceKey) ?? null
      );
      const immediateHide = !(maxDensity > 0) || !retentionBounds.within;
      const hidden = ctx.hideSurfaceAfterGrace(surface, renderSource, { immediate: immediateHide });
      mesh.userData.renderFieldRetainedByGrace = !hidden && visibility.retainPreviousSurface && retentionBounds.within;
      mesh.userData.renderFieldRetainBoundsStatus = retentionBounds.status;
      mesh.userData.renderFieldRetainBoundsMaxOutsideM = Number.isFinite(retentionBounds.maxOutsideM)
        ? retentionBounds.maxOutsideM
        : null;
      mesh.userData.renderFieldRetainBoundsMeshBounds = retentionBounds.meshBounds;
      mesh.userData.renderFieldRetainRejectedReason = retentionBounds.within
        ? null
        : retentionBounds.status;
      activeKeys.add(descriptor.surfaceKey);
      continue;
    }
    mesh.reset();
    mesh.field.set(fieldSurface.field);
    mesh.palette.set(fieldSurface.palette);
    mesh.isolation = visibility.renderIsolation;
    mesh.update();
    ctx.markCurrentRenderFieldSurfaceBoundsDiagnostic(mesh, surfaceBoundsByKey?.get(descriptor.surfaceKey) ?? null);
    ctx.clampSurfaceMeshToContainer(mesh);
    mesh.visible = true;
    mesh.userData.renderFieldRetainedByGrace = false;
    mesh.userData.renderFieldRetainBoundsStatus = 'visible-surface-current';
    mesh.userData.renderFieldRetainBoundsMaxOutsideM = 0;
    mesh.userData.renderFieldRetainBoundsMeshBounds = null;
    mesh.userData.renderFieldRetainRejectedReason = null;
    ctx.markSurfaceActive(surface);
    activeKeys.add(descriptor.surfaceKey);
  }
  for (const [key, surface] of ctx.surfaces) {
    if (!activeKeys.has(key)) {
      if (!authoritativeSurfaceFieldRows) {
        surface.mesh.userData.renderSource = renderSource;
        surface.mesh.userData.renderFieldRetainedByGrace = surface.mesh.visible === true;
        surface.mesh.userData.renderFieldRetainRejectedReason = 'resident-render-field-no-readback-retained';
        continue;
      }
      ctx.hideSurfaceAfterGrace(surface, renderSource, {
        immediate: renderSource === 'resident-gpu-render-field'
      });
    }
  }
}

export function startSphResidentRenderRefreshRequestRecord(ctx, request) {
  ctx.sphResidentRenderRefreshActive = request;
  request.status = 'active';
  if (request.publicationGuard?.() === true) {
    ctx.publishSphResidentRenderRefreshSchedulerState(
      'resident-render-refresh-active',
      request
    );
  }
  void Promise.resolve().then(async () => {
    try {
      const value = await ctx.refreshSphResidentRenderStateUnserialized(
        request.options
      );
      ctx.settleSphResidentRenderRefreshWaiters(request, 'resolve', value);
    } catch (error) {
      ctx.settleSphResidentRenderRefreshWaiters(request, 'reject', error);
    } finally {
      request.options = null;
      request.releaseQueuedResidentArtifactLease?.();
      request.releaseQueuedResidentArtifactLease = null;
      if (ctx.sphResidentRenderRefreshActive === request) {
        ctx.sphResidentRenderRefreshActive = null;
      }
      if (ctx.sphResidentRenderRefreshQueuedLatest) {
        const next = ctx.sphResidentRenderRefreshQueuedLatest;
        ctx.sphResidentRenderRefreshQueuedLatest = null;
        ctx.startSphResidentRenderRefreshRequest(next);
      } else if (request.publicationGuard?.() === true) {
        ctx.publishSphResidentRenderRefreshSchedulerState(
          'resident-render-refresh-idle',
          request
        );
      }
    }
  });
}

export async function refreshSphResidentRenderStateRecord(ctx, options = {}) {
  const residentExecutionGeneration = ctx.mlsMpmResidentExecutionGeneration;
  const callerPublicationGuard = typeof options?.publicationGuard === 'function'
    ? options.publicationGuard
    : null;
  let callerPublicationCurrent = true;
  if (callerPublicationGuard) {
    try {
      callerPublicationCurrent = callerPublicationGuard() === true;
    } catch {
      callerPublicationCurrent = false;
    }
  }
  if (!ctx.sphResidentRenderRefreshPublicationIsCurrent({
    running: ctx.running,
    residentExecutionGeneration,
    currentResidentExecutionGeneration: ctx.mlsMpmResidentExecutionGeneration,
    callerPublicationCurrent
  })) {
    return {
      schema: 'peercompute.ulg.sph-resident-render-state.v0',
      status: 'resident-render-refresh-stale',
      source: 'resident-render-refresh-scheduler',
      reason: 'resident render request was stale before scheduler admission',
      stale: true,
      gpuAuthoritativeState: false,
      scientificValidation: false,
      sphValidation: false,
      phaseChangeValidation: false,
      fullPhysicsValidation: false
    };
  }
  const releaseQueuedResidentArtifactLease = ctx.residentGpuArtifactRetirementBarrier.acquire();
  const serial = ctx.sphResidentRenderRefreshSerial + 1;
  ctx.sphResidentRenderRefreshSerial = serial;
  const publicationGuard = () => {
    let currentCallerPublication = true;
    if (callerPublicationGuard) {
      try {
        currentCallerPublication = callerPublicationGuard() === true;
      } catch {
        currentCallerPublication = false;
      }
    }
    return ctx.sphResidentRenderRefreshPublicationIsCurrent({
      running: ctx.running,
      residentExecutionGeneration,
      currentResidentExecutionGeneration: ctx.mlsMpmResidentExecutionGeneration,
      requestSerial: serial,
      currentRequestSerial: ctx.sphResidentRenderRefreshSerial,
      callerPublicationCurrent: currentCallerPublication
    });
  };
  let resolve = null;
  let reject = null;
  const completion = new Promise((settle, fail) => {
    resolve = settle;
    reject = fail;
  });
  const request = {
    serial,
    status: 'queued-latest',
    options: {
      ...options,
      publicationGuard
    },
    publicationGuard,
    residentExecutionGeneration,
    releaseQueuedResidentArtifactLease,
    waiters: [{ resolve, reject }]
  };
  if (!ctx.sphResidentRenderRefreshActive) {
    ctx.startSphResidentRenderRefreshRequest(request);
    return completion;
  }
  if (ctx.sphResidentRenderRefreshQueuedLatest) {
    const replaced = ctx.sphResidentRenderRefreshQueuedLatest;
    ctx.sphResidentRenderRefreshQueuedLatest = null;
    ctx.sphResidentRenderRefreshReplacedCount += 1;
    request.waiters.unshift(...replaced.waiters);
    replaced.waiters.length = 0;
    replaced.options = null;
    replaced.releaseQueuedResidentArtifactLease?.();
    replaced.releaseQueuedResidentArtifactLease = null;
  }
  ctx.sphResidentRenderRefreshQueuedLatest = request;
  if (request.publicationGuard?.() === true) {
    ctx.publishSphResidentRenderRefreshSchedulerState(
      'resident-render-refresh-active-with-latest-queued',
      request,
      'latest render refresh replaced any stale queued request'
    );
  }
  return completion;
}

export async function debugSphResidentParticleUploadRecord(ctx, {
  preferWebGpu = true,
  navigatorRef: overrideNavigatorRef = ctx.navigatorRef,
  device = null,
  deviceResult = null,
  residentSteps = ctx.mlsMpmResidentSteps,
  includeRenderRows = true
} = {}) {
  const finalStep = residentSteps?.finalStep || ctx.mlsMpmResidentStep || null;
  const nextSphParticleState = residentSteps?.nextSphParticleState || ctx.sphGpuParticleState;
  const nextSphUpload = residentSteps?.nextParticleUploads?.sphParticleUpload
    || finalStep?.nextParticleUploads?.sphParticleUpload
    || null;
  if (!nextSphParticleState?.schema || nextSphUpload?.status !== 'webgpu-uploaded') {
    return {
      schema: 'peercompute.ulg.sph-resident-particle-upload-debug.v0',
      status: 'resident-particle-upload-debug-source-unavailable',
      reason: 'retained resident SPH buffers are not available',
      particleCount: nextSphParticleState?.particleCount ?? 0,
      uploadStatus: nextSphUpload?.status ?? null,
      scientificValidation: false,
      sphValidation: false,
      phaseChangeValidation: false,
      fullPhysicsValidation: false
    };
  }
  const resolvedDeviceResult = device
    ? { status: 'webgpu-device-ready', reason: 'provided device', device }
    : (deviceResult || (preferWebGpu ? await ctx.requestCachedOpticalGpuDevice(overrideNavigatorRef) : null));
  if (!resolvedDeviceResult?.device) {
    return {
      schema: 'peercompute.ulg.sph-resident-particle-upload-debug.v0',
      status: 'resident-particle-upload-debug-webgpu-unavailable',
      reason: resolvedDeviceResult?.reason || 'WebGPU debug readback not available',
      particleCount: nextSphParticleState.particleCount,
      uploadStatus: nextSphUpload.status,
      scientificValidation: false,
      sphValidation: false,
      phaseChangeValidation: false,
      fullPhysicsValidation: false
    };
  }
  return ctx.summarizeSphResidentParticleUploadWebGpu({
    device: resolvedDeviceResult.device,
    sphParticleState: nextSphParticleState,
    sphParticleUpload: nextSphUpload,
    sourceStateBuffer: nextSphUpload.stateBuffer,
    sourceThermoBuffer: nextSphUpload.thermoBuffer,
    includeRenderRows,
    ...ctx.renderDomainExtractionOptions(ctx.currentRenderDomainCounts)
  });
}

export function beginResidentGpuWorkRecord(ctx, {
  reason = 'resident-gpu-work',
  stage = 'resident-compute'
} = {}) {
  ctx.residentGpuWorkInFlightCount += 1;
  const releaseResidentArtifactLease = ctx.residentGpuArtifactRetirementBarrier.acquire();
  let released = false;
  ctx.publishResidentGpuWorkInFlight('resident-gpu-work-in-flight', {
    reason,
    stage
  });
  return () => {
    if (released) return;
    released = true;
    ctx.residentGpuWorkInFlightCount = Math.max(0, ctx.residentGpuWorkInFlightCount - 1);
    releaseResidentArtifactLease();
    ctx.publishResidentGpuWorkInFlight(
      ctx.residentGpuWorkInFlightCount > 0
        ? 'resident-gpu-work-in-flight'
        : 'resident-gpu-work-idle',
      {
        reason: null,
        stage
      }
    );
  };
}

export function setBackgroundImageRecord(ctx, nextUrl, { reason = 'background-image-control', refresh = true } = {}) {
  const rawUrl = typeof nextUrl === 'string' && nextUrl.trim() ? nextUrl.trim() : null;
  const url = rawUrl ? ctx.resolveWorkerBackgroundImageUrl(rawUrl) : null;
  const previousUrl = ctx.sceneBackgroundImageUrl;
  ctx.sceneBackgroundImageUrl = url;
  ctx.applySceneEnvironmentFromBackgroundImage(url);
  if (url) {
    ctx.container.style.backgroundImage = `url(${JSON.stringify(url)})`;
    ctx.container.style.backgroundSize = 'cover';
    ctx.container.style.backgroundPosition = 'center';
    ctx.container.style.backgroundRepeat = 'no-repeat';
    // Canvases go fully transparent so the CSS image shows through.
    ctx.scene.background = null;
    ctx.renderer.setClearColor?.(new ctx.Three.Color('#000000'), 0);
    ctx.renderer.domElement.style.backgroundColor = 'transparent';
  } else {
    ctx.container.style.backgroundImage = '';
    ctx.container.style.backgroundSize = '';
    ctx.container.style.backgroundPosition = '';
    ctx.container.style.backgroundRepeat = '';
    ctx.setBackgroundColor(ctx.sceneBackgroundColorHex, { reason: `${reason}:cleared`, refresh: false });
  }
  ctx.scene.userData.sphSceneBackgroundImage = {
    schema: 'peercompute.ulg.sph-scene-background-image.v0',
    status: url ? 'scene-background-image-applied' : 'scene-background-image-cleared',
    reason,
    url,
    updatedAtMs: ctx.nowMs(),
    scientificValidation: false,
    sphValidation: false,
    fullPhysicsValidation: false
  };
  const nativeBridge = ctx.scene.userData.sphResidentSurfaceDrawRenderBridge || null;
  if (nativeBridge) {
    if (previousUrl !== url) {
      // A new explicit selection owns the load generation. Do not let a
      // prior URL's terminal cache or pending callback suppress this load.
      nativeBridge.envMapPendingUrl = null;
      nativeBridge.envMapFailedUrl = null;
      nativeBridge.backgroundImageFailedUrl = null;
    }
    nativeBridge.backgroundClearValue = ctx.residentSurfaceDrawBackgroundClearValue();
    ctx.invalidateSphNativeWebGpuSurfaceFrame(nativeBridge, `background-image:${reason}`);
  }
  if (refresh) {
    ctx.forceViewportRefreshBurst({ reason: `background-image:${reason}`, frameCount: 2 });
  }
  return ctx.scene.userData.sphSceneBackgroundImage;
}

export function setBackgroundColorRecord(ctx, nextColor, { reason = 'background-color-control', refresh = true } = {}) {
  ctx.sceneBackgroundColorHex = ctx.normalizeSphSceneBackgroundColorHex(nextColor, ctx.sceneBackgroundColorHex);
  const color = new ctx.Three.Color(ctx.sceneBackgroundColorHex);
  ctx.container.style.backgroundColor = ctx.sceneBackgroundColorHex;
  if (ctx.sceneBackgroundImageUrl) {
    // An active background image owns canvas transparency; only the
    // container fallback color updates until the image is cleared.
    ctx.scene.userData.sphSceneBackgroundColor = {
      schema: 'peercompute.ulg.sph-scene-background-color.v0',
      status: 'scene-background-color-deferred-behind-image',
      reason,
      color: ctx.sceneBackgroundColorHex,
      updatedAtMs: ctx.nowMs(),
      scientificValidation: false,
      sphValidation: false,
      fullPhysicsValidation: false
    };
    return ctx.scene.userData.sphSceneBackgroundColor;
  }
  ctx.container.style.backgroundImage = '';
  ctx.container.style.backgroundSize = '';
  ctx.container.style.backgroundPosition = '';
  ctx.container.style.backgroundRepeat = '';
  ctx.scene.background = color;
  ctx.renderer.setClearColor?.(color, 1);
  ctx.renderer.domElement.style.backgroundColor = ctx.sceneBackgroundColorHex;
  ctx.scene.userData.sphSceneBackgroundColor = {
    schema: 'peercompute.ulg.sph-scene-background-color.v0',
    status: 'scene-background-color-applied',
    reason,
    color: ctx.sceneBackgroundColorHex,
    updatedAtMs: ctx.nowMs(),
    scientificValidation: false,
    sphValidation: false,
    fullPhysicsValidation: false
  };
  ctx.workerOffscreenPresentationBridge?.setBackgroundColor?.(ctx.sceneBackgroundColorHex, {
    reason,
    nativeSurfaceAppearance: ctx.workerOffscreenNativeSurfaceAppearance()
  });
  const nativeBridge = ctx.scene.userData.sphResidentSurfaceDrawRenderBridge || null;
  if (nativeBridge) {
    nativeBridge.backgroundClearValue = ctx.residentSurfaceDrawBackgroundClearValue();
    ctx.invalidateSphNativeWebGpuSurfaceFrame(nativeBridge, `background-color:${reason}`);
  }
  if (refresh) {
    ctx.forceViewportRefreshBurst({ reason: `background-color:${reason}`, frameCount: 2 });
  }
  return ctx.scene.userData.sphSceneBackgroundColor;
}

export function setLightingModeRecord(ctx, nextMode, {
  reason = 'scene-lighting-control',
  refresh = true
} = {}) {
  ctx.sceneLightingMode = ctx.normalizeSphSceneLightingMode(nextMode, ctx.sceneLightingMode);
  ctx.sceneLightingProfile = ctx.resolveSphSceneLightingProfile(ctx.sceneLightingMode);
  ctx.ambientLight.intensity = ctx.sceneLightingProfile.ambientIntensity;
  ctx.hemisphereLight.intensity = ctx.sceneLightingProfile.hemisphereIntensity;
  ctx.key.intensity = ctx.sceneLightingProfile.keyIntensity;
  ctx.fill.intensity = ctx.sceneLightingProfile.fillIntensity;
  ctx.scene.environmentIntensity = ctx.sceneLightingProfile.environmentIntensity;
  ctx.box.material.opacity = ctx.sceneLightingProfile.containerWireOpacity;
  for (const material of ctx.gridMaterials) {
    if (material) material.opacity = ctx.sceneLightingProfile.containerGridOpacity;
  }
  ctx.nativeSurfaceStateDirty = true;
  ctx.invalidateSphNativeWebGpuSurfaceFrame(
    ctx.sphResidentSurfaceDrawRenderBridge,
    `scene-lighting:${reason}`
  );
  ctx.scene.userData.sphSceneLighting = {
    schema: 'peercompute.ulg.sph-scene-lighting.v0',
    status: 'scene-lighting-mode-applied',
    reason,
    mode: ctx.sceneLightingMode,
    ambientIntensity: ctx.sceneLightingProfile.ambientIntensity,
    hemisphereIntensity: ctx.sceneLightingProfile.hemisphereIntensity,
    keyIntensity: ctx.sceneLightingProfile.keyIntensity,
    fillIntensity: ctx.sceneLightingProfile.fillIntensity,
    environmentIntensity: ctx.sceneLightingProfile.environmentIntensity,
    nativeAmbientSuppression: ctx.sceneLightingProfile.nativeAmbientSuppression,
    nativeDirectSuppression: ctx.sceneLightingProfile.nativeDirectSuppression,
    nativeEnvironmentSuppression: ctx.sceneLightingProfile.nativeEnvironmentSuppression,
    containerWireOpacity: ctx.sceneLightingProfile.containerWireOpacity,
    containerGridOpacity: ctx.sceneLightingProfile.containerGridOpacity,
    nativeContainerWireOpacity: ctx.sceneLightingProfile.nativeContainerWireOpacity,
    physicallyDerivedEmissionPreserved: true,
    updatedAtMs: ctx.nowMs(),
    scientificValidation: false,
    sphValidation: false,
    fullPhysicsValidation: false
  };
  if (refresh) {
    ctx.forceViewportRefreshBurst({ reason: `scene-lighting:${reason}`, frameCount: 2 });
  }
  return ctx.scene.userData.sphSceneLighting;
}

export function publishRendererInitStatusRecord(ctx, status = ctx.rendererInitStatus, reason = null) {
  ctx.rendererInitStatus = status;
  const rendererOwnedResidentDevicePolicy = ctx.resolveThreeWebGpuRendererOwnedResidentDevicePolicy({
    renderer: ctx.renderer,
    requested: ctx.enableThreeWebGpuResidentDevice,
    unsafeDiagnosticOverride: ctx.renderer.userData?.sphWebGpuPresentationUnsafeDiagnosticOverride
  });
  ctx.scene.userData.sphThreeWebGpuRendererOwnedResidentDevicePolicy = rendererOwnedResidentDevicePolicy;
  ctx.scene.userData.sphRendererBackend = ctx.rendererBackendName();
  ctx.scene.userData.sphRendererInit = buildSphRendererInitStatusRecord({
    status,
    reason,
    requestedRendererBackend: ctx.requestedRendererBackend,
    rendererBackend: ctx.scene.userData.sphRendererBackend,
    rendererReady: ctx.rendererReady,
    renderer: ctx.renderer,
    peerComputeRenderOwnershipPolicy: ctx.scene.userData.sphPeerComputeRenderOwnershipPolicy || null,
    configuredWorkerOffscreenPresentation: ctx.configuredWorkerOffscreenPresentation,
    configuredRetainedGpuBufferHandoff: ctx.configuredRetainedGpuBufferHandoff,
    workerOffscreenPresentation: ctx.currentWorkerOffscreenPresentationStatus(),
    workerOffscreenRenderRows: ctx.currentWorkerOffscreenRenderRowsStatus(),
    workerOffscreenRetainedGpuBufferHandoff: ctx.currentWorkerOffscreenRetainedGpuBufferHandoffStatus(),
    workerOffscreenResidentStage: ctx.currentWorkerOffscreenResidentStageStatus(),
    rendererOwnedResidentDevicePolicy,
    threeWebGpuRendererRequiredLimits: ctx.threeWebGpuRendererRequiredLimits,
    deviceLimits: ctx.renderer.isWebGPURenderer
      ? ctx.summarizeThreeWebGpuDeviceLimits(ctx.renderer.backend?.device)
      : null,
    rendererInitError: ctx.rendererInitError
  });
  ctx.scene.userData.sphResidentExtensionSurfaceRendererCapability = ctx.resolveResidentExtensionSurfaceRendererCapability({
    renderer: ctx.renderer
  });
  ctx.resolveSceneSurfaceMaterialRenderPolicy();
  return ctx.scene.userData.sphRendererInit;
}

export function renderSceneFrameRecord(ctx, { reason = 'animation-frame' } = {}) {
  if (!ctx.rendererReady) {
    const presentationDisabled = ctx.renderer.isWebGPURenderer
      && ctx.renderer.userData?.sphWebGpuPresentationEnabled === false;
    ctx.scene.userData.sphRendererFrame = {
      schema: 'peercompute.ulg.sph-three-renderer-frame.v0',
      status: presentationDisabled
        ? 'renderer-frame-skipped-presentation-disabled'
        : 'renderer-frame-skipped-not-ready',
      reason,
      rendererInitStatus: ctx.rendererInitStatus,
      rendererBackend: ctx.scene.userData.sphRendererBackend ?? ctx.rendererBackendName(),
      error: ctx.rendererInitError,
      updatedAtMs: ctx.nowMs(),
      scientificValidation: false,
      sphValidation: false,
      fullPhysicsValidation: false
    };
    return false;
  }
  if (
    ctx.sphResidentSurfaceDrawRenderBridge?.rendererBridge
      === ctx.SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE
  ) {
    ctx.scene.userData.sphRendererFrame = {
      schema: 'peercompute.ulg.sph-three-renderer-frame.v0',
      status: 'renderer-frame-delegated-native-webgpu-surface-consumer',
      reason,
      rendererInitStatus: ctx.rendererInitStatus,
      rendererBackend: ctx.scene.userData.sphRendererBackend ?? ctx.rendererBackendName(),
      nativeSurfaceResourceGeneration:
        ctx.sphResidentSurfaceDrawRenderBridge.activeSurfaceResourceOwner?.generation ?? null,
      nativeSubmitFencePending: Boolean(
        ctx.sphResidentSurfaceDrawRenderBridge.nativeSurfaceConsumerSubmitFencePending
      ),
      updatedAtMs: ctx.nowMs(),
      scientificValidation: false,
      sphValidation: false,
      fullPhysicsValidation: false
    };
    return true;
  }
  if (ctx.renderer.isWebGPURenderer && ctx.residentGpuSubmissionPaused()) {
    ctx.scene.userData.sphRendererFrame = {
      schema: 'peercompute.ulg.sph-three-renderer-frame.v0',
      status: 'renderer-frame-skipped-resident-gpu-work-in-flight',
      reason,
      rendererInitStatus: ctx.rendererInitStatus,
      rendererBackend: ctx.scene.userData.sphRendererBackend ?? ctx.rendererBackendName(),
      residentGpuRefreshInFlightCount: ctx.residentGpuRefreshInFlightCount,
      residentGpuWorkInFlightCount: ctx.residentGpuWorkInFlightCount,
      updatedAtMs: ctx.nowMs(),
      scientificValidation: false,
      sphValidation: false,
      fullPhysicsValidation: false
    };
    return false;
  }
  try {
    ctx.renderer.render(ctx.scene, ctx.camera);
    ctx.scene.userData.sphRendererFrame = {
      schema: 'peercompute.ulg.sph-three-renderer-frame.v0',
      status: 'renderer-frame-rendered',
      reason,
      rendererInitStatus: ctx.rendererInitStatus,
      rendererBackend: ctx.scene.userData.sphRendererBackend ?? ctx.rendererBackendName(),
      updatedAtMs: ctx.nowMs(),
      scientificValidation: false,
      sphValidation: false,
      fullPhysicsValidation: false
    };
    return true;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    ctx.scene.userData.sphRendererFrame = {
      schema: 'peercompute.ulg.sph-three-renderer-frame.v0',
      status: 'renderer-frame-error',
      reason,
      rendererInitStatus: ctx.rendererInitStatus,
      rendererBackend: ctx.scene.userData.sphRendererBackend ?? ctx.rendererBackendName(),
      error: message,
      updatedAtMs: ctx.nowMs(),
      scientificValidation: false,
      sphValidation: false,
      fullPhysicsValidation: false
    };
    if (ctx.renderer.isWebGPURenderer) {
      ctx.rendererReady = false;
      ctx.rendererInitError = message;
      ctx.publishRendererInitStatus('three-webgpu-renderer-render-error', message);
    }
    return false;
  }
}

export function streamPreviewCameraIfLivePreviewOwnsDisplayRecord(ctx) {
  const bridge = ctx.workerOffscreenPresentationBridge;
  if (
    ctx.workerSchroederLaneState?.seeded !== true
    || bridge?.displayOwner !== 'worker'
    || typeof bridge.updatePreviewViewProjection !== 'function'
  ) {
    return;
  }
  const matrix = ctx.workerOffscreenViewProjectionMatrix();
  // Lighting profiles are immutable and selected by mode. Compare their
  // input keys so stationary geometry still receives appearance controls,
  // without cloning optical records or rebuilding an appearance every RAF.
  const appearanceSignature = JSON.stringify([
    ctx.sceneLightingMode, ctx.sceneBackgroundImageUrl, ctx.sceneBackgroundColorHex
  ]);
  if (
    ctx.lastPostedPreviewViewProjection
    && appearanceSignature === ctx.lastPostedPreviewAppearanceSignature
  ) {
    let changed = false;
    for (let i = 0; i < 16; i += 1) {
      if (matrix[i] !== ctx.lastPostedPreviewViewProjection[i]) {
        changed = true;
        break;
      }
    }
    if (!changed) return;
  }
  ctx.lastPostedPreviewViewProjection = matrix;
  ctx.lastPostedPreviewAppearanceSignature = appearanceSignature;
  bridge.updatePreviewViewProjection(matrix, {
    reason: 'worker-owned-presentation-camera-update',
    cameraPositionM: ctx.camera.position.toArray(),
    nativeSurfaceAppearance: ctx.workerOffscreenNativeSurfaceAppearance()
  });
}

export function animateRecord(ctx) {
  if (!ctx.running) return;
  const controlsChanged = ctx.controls.update() === true;
  // Worker-owned geometry draws with the schedule-time matrix otherwise;
  // without this stream a camera drag lags presentation by up to a schedule.
  ctx.streamPreviewCameraIfLivePreviewOwnsDisplay();
  const nativeBridge = ctx.sphResidentSurfaceDrawRenderBridge?.rendererBridge
    === ctx.SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE;
  const nativeContinuousRedraw = Boolean(
    nativeBridge
    && ctx.sphResidentSurfaceDrawRenderBridge?.nativeSurfaceConsumerContinuousRaf === true
  );
  const nativeAnimationFramePolicy = resolveNativeSurfaceAnimationFramePolicy({
    nativeBridge,
    cameraDirty: ctx.nativeSurfaceCameraDirty,
    stateDirty: ctx.nativeSurfaceStateDirty,
    controlsChanged,
    continuousRedraw: nativeContinuousRedraw
  });
  const nativeAnimationFrameDrawRequired = nativeAnimationFramePolicy.drawRequired;
  const rendered = ctx.renderSceneFrame({ reason: 'animation-frame' });
  if (rendered && nativeAnimationFrameDrawRequired) {
    const overlayRendered = ctx.renderSphResidentSurfaceDrawOverlay({
      reason: 'animation-frame'
    });
    if (nativeBridge && overlayRendered) {
      ctx.nativeSurfaceCameraDirty = false;
      ctx.nativeSurfaceStateDirty = false;
      ctx.sphResidentSurfaceDrawRenderBridge.nativeSurfaceAnimationFrameRedrawPolicy =
        nativeAnimationFramePolicy.mode;
    } else if (nativeBridge) {
      ctx.sphResidentSurfaceDrawRenderBridge.nativeSurfaceAnimationFrameRedrawPolicy =
        `${nativeAnimationFramePolicy.mode}-retry-pending`;
    }
  } else if (rendered && nativeBridge) {
    ctx.sphResidentSurfaceDrawRenderBridge.nativeSurfaceAnimationFrameRenderSkippedCount =
      Math.max(
        0,
        Math.round(Number(
          ctx.sphResidentSurfaceDrawRenderBridge.nativeSurfaceAnimationFrameRenderSkippedCount
        ) || 0)
      ) + 1;
    ctx.sphResidentSurfaceDrawRenderBridge.nativeSurfaceAnimationFrameRedrawPolicy =
      nativeAnimationFramePolicy.mode;
  }
  requestAnimationFrame(ctx.animate);
}

export function forceViewportRefreshBurstRecord(ctx, { reason = 'manual-refresh-burst', frameCount = 2 } = {}) {
  const requestedFrames = Math.max(0, Math.round(Number(frameCount) || 0));
  const baseStatus = {
    schema: 'peercompute.ulg.sph-scene-viewport-refresh-burst.v0',
    status: 'viewport-refresh-burst-scheduled',
    reason,
    requestedFrameCount: requestedFrames,
    completedFrameCount: 0,
    immediateRefresh: null,
    lastRefresh: null,
    updatedAtMs: ctx.nowMs(),
    scientificValidation: false,
    sphValidation: false,
    fullPhysicsValidation: false
  };
  ctx.scene.userData.sphViewportRefreshBurst = baseStatus;
  if (!ctx.running) {
    ctx.scene.userData.sphViewportRefreshBurst = {
      ...baseStatus,
      status: 'viewport-refresh-burst-skipped-not-running',
      updatedAtMs: ctx.nowMs()
    };
    return ctx.scene.userData.sphViewportRefreshBurst;
  }
  const immediateRefresh = ctx.refreshViewportAndOverlay({ reason: `${reason}:immediate` });
  ctx.scene.userData.sphViewportRefreshBurst = {
    ...baseStatus,
    status: requestedFrames > 0 ? 'viewport-refresh-burst-running' : 'viewport-refresh-burst-complete',
    immediateRefresh,
    lastRefresh: immediateRefresh,
    updatedAtMs: ctx.nowMs()
  };
  const runFrame = (index) => {
    if (index > requestedFrames) return;
    requestAnimationFrame(() => {
      if (!ctx.running) return;
      const refresh = ctx.refreshViewportAndOverlay({ reason: `${reason}:raf-${index}` });
      ctx.scene.userData.sphViewportRefreshBurst = {
        ...baseStatus,
        status: index >= requestedFrames ? 'viewport-refresh-burst-complete' : 'viewport-refresh-burst-running',
        immediateRefresh,
        lastRefresh: refresh,
        completedFrameCount: index,
        updatedAtMs: ctx.nowMs()
      };
      runFrame(index + 1);
    });
  };
  runFrame(1);
  return ctx.scene.userData.sphViewportRefreshBurst;
}

import {
  ULG_SPH_GPU_RENDER_FIELD_SCHEMA
} from '../../ulg-gpu-abi/src/index.js';
import {
  resolveNativeSurfaceBridgeDeviceAdmission
} from './nativeSurfaceResourceLifecycle.js';

export const SPH_PHASE_RESIDENT_READBACK_MODE_DEFAULT = 'no-full-readback';
export const SPH_RESIDENT_SURFACE_DRAW_TEMPORAL_SWAP_POLICY =
  'retain-last-overlay-until-replacement-ready';
export const RESIDENT_FULL_READBACK_MODE = 'full-parity-readback';
export const RESIDENT_NO_FULL_READBACK_MODE = 'no-full-readback';
export const SPH_THREE_WEBGPU_BINDING_REASON =
  'raw WebGPU canvas overlay disabled until it can share Three scene depth; using Three/MarchingCubes render-field readback';
export const SPH_THREE_COMPACT_VERTEX_BRIDGE_MODE = 'three-compact-vertices';
export const SPH_THREE_COMPACT_VERTEX_BRIDGE_STATUS =
  'three-compact-surface-geometry-ready';
export const SPH_THREE_WEBGPU_SURFACE_BUFFER_BRIDGE_MODE =
  'three-webgpu-surface-buffers';
export const SPH_THREE_WEBGPU_SURFACE_BUFFER_BRIDGE_STATUS =
  'three-webgpu-surface-buffers-ready';
export const SPH_RESIDENT_SURFACE_BUFFER_HANDOFF_MODE =
  'resident-surface-buffers-no-overlay';
export const SPH_EXTENSION_RESIDENT_SURFACE_BUFFER_HANDOFF_MODE =
  'extension-resident-surface-buffers-no-overlay';
export const SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE =
  'native-webgpu-surface-consumer';
export const SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_STATUS =
  'native-webgpu-surface-consumer-ready';

function defaultNowMs() {
  return typeof globalThis.performance?.now === 'function'
    ? globalThis.performance.now()
    : Date.now();
}

export async function getNativeMarchingCubesAdapterForDescriptorRecord(
  { device, descriptor } = {},
  ctx = {}
) {
  const nowMs = ctx.nowMsFn ?? defaultNowMs;
  const signature = ctx.nativeMarchingCubesDescriptorSignatureFn(descriptor);
  const canCache = Boolean(
    device
    && descriptor?.scalarBuffer
    && typeof device === 'object'
    && typeof descriptor.scalarBuffer === 'object'
  );
  const createWrapper = (volume) => ctx.createUlgWebGpuMarchingCubesExtensionAdapterFn({
    device,
    volume,
    adapterId: 'webgpu-marching-cubes.buffer-volume.v0',
    adapterFactory({ device: adapterDevice, volume: adapterVolume }) {
      return ctx.createMarchingCubesSurfaceAdapterFn({
        device: adapterDevice,
        volume: adapterVolume,
        adapterId: 'webgpu-marching-cubes.buffer-volume.v0'
      });
    }
  });
  if (!canCache) {
    const volume = ctx.createWebGpuMarchingCubesExtensionVolumeFromUlgDescriptorFn(descriptor);
    const wrapper = createWrapper(volume);
    return {
      wrapper,
      volume,
      cacheStatus: 'native-marching-cubes-adapter-cache-skipped',
      cacheReason: 'descriptor does not expose object identities required for safe reuse',
      cacheHit: false,
      cacheSummary: ctx.summarizeNativeMarchingCubesAdapterCacheFn(null, {
        lastStatus: 'native-marching-cubes-adapter-cache-skipped',
        lastReason: 'descriptor does not expose object identities required for safe reuse'
      })
    };
  }
  let cache = ctx.sphNativeMarchingCubesAdapterCacheByDevice.get(device);
  if (!cache) {
    cache = {
      entries: new Map(),
      hitCount: 0,
      missCount: 0,
      releaseCount: 0,
      lastStatus: null,
      lastReason: null
    };
    ctx.sphNativeMarchingCubesAdapterCacheByDevice.set(device, cache);
    ctx.sphNativeMarchingCubesAdapterCaches.add(cache);
  }
  const cached = cache.entries.get(signature);
  if (
    cached
    && cached.scalarBuffer === descriptor.scalarBuffer
    && cached.signature === signature
    && !cached.released
  ) {
    cache.hitCount += 1;
    cache.lastStatus = 'native-marching-cubes-adapter-cache-hit';
    cache.lastReason = null;
    cached.hitCount = (cached.hitCount || 0) + 1;
    ctx.scene.userData.sphNativeMarchingCubesAdapterCache =
      ctx.summarizeNativeMarchingCubesAdapterCacheFn(cache);
    return {
      wrapper: cached.wrapper,
      volume: cached.volume,
      cacheStatus: cache.lastStatus,
      cacheReason: null,
      cacheHit: true,
      cacheSummary: ctx.summarizeNativeMarchingCubesAdapterCacheFn(cache, {
        cacheKey: signature,
        entryHitCount: cached.hitCount
      })
    };
  }
  if (cached) {
    cache.releaseCount += 1;
    await ctx.releaseNativeMarchingCubesAdapterCacheEntryFn(
      cached,
      'native-marching-cubes-adapter-cache-replaced-by-new-buffer-or-layout'
    );
    cache.entries.delete(signature);
  }
  const volume = ctx.createWebGpuMarchingCubesExtensionVolumeFromUlgDescriptorFn(descriptor);
  const wrapper = createWrapper(volume);
  const entry = {
    signature,
    scalarBuffer: descriptor.scalarBuffer,
    volume,
    wrapper,
    hitCount: 0,
    createdAtMs: nowMs(),
    released: false
  };
  cache.entries.set(signature, entry);
  cache.missCount += 1;
  cache.lastStatus = cached
    ? 'native-marching-cubes-adapter-cache-miss-replaced'
    : 'native-marching-cubes-adapter-cache-miss-created';
  cache.lastReason = cached
    ? 'cached descriptor layout matched but the source buffer identity changed'
    : 'no cached native marching-cubes adapter for this descriptor';
  ctx.scene.userData.sphNativeMarchingCubesAdapterCache =
    ctx.summarizeNativeMarchingCubesAdapterCacheFn(cache);
  return {
    wrapper,
    volume,
    cacheStatus: cache.lastStatus,
    cacheReason: cache.lastReason,
    cacheHit: false,
    cacheSummary: ctx.summarizeNativeMarchingCubesAdapterCacheFn(cache, {
      cacheKey: signature,
      entryHitCount: 0
    })
  };
}

export async function extractNativeMarchingCubesSurfaceForRenderFieldDescriptorRecord(
  {
    device,
    descriptor,
    commandEncoder = null,
    isovalue = null,
    materialPayload = null,
    pbrPayload = null,
    readbackMode = 'gpu-conservative-no-readback',
    vertexRowsBudget = 0
  } = {},
  ctx = {}
) {
  const nowMs = ctx.nowMsFn ?? defaultNowMs;
  if (!descriptor?.ok) {
    return {
      schema: 'peercompute.ulg.sph-native-marching-cubes-extraction.v0',
      ok: false,
      status: 'native-marching-cubes-render-field-descriptor-blocked',
      reason: descriptor?.reason || descriptor?.status || 'render-field buffer-volume descriptor is not ready',
      descriptorStatus: descriptor?.status ?? null,
      extensionExecution: null
    };
  }
  const {
    wrapper,
    volume,
    cacheStatus,
    cacheReason,
    cacheHit,
    cacheSummary
  } = await getNativeMarchingCubesAdapterForDescriptorRecord({
    device,
    descriptor
  }, ctx);
  ctx.bindUlgWebGpuMarchingCubesVolumeSuccessorLineageFn({
    device,
    descriptor,
    volume
  });
  const extractionStartedMs = nowMs();
  const extensionExecution = await wrapper.extractSurface({
    volume,
    isovalue: isovalue ?? descriptor.isovalue ?? 0,
    materialPayload,
    pbrPayload,
    ownsBuffer: true,
    readbackMode,
    vertexRowsBudget: vertexRowsBudget > 0 ? vertexRowsBudget : undefined,
    ...(commandEncoder ? { commandEncoder } : {})
  });
  const schroederSpatialSourceFamily =
    descriptor.schroederSpatialSourceFamily ?? null;
  const extractionElapsedMs = Math.max(0, nowMs() - extractionStartedMs);
  const extensionError = extensionExecution?.errors?.[0]
    || extensionExecution?.webgpuStatus?.error
    || null;
  return {
    schema: 'peercompute.ulg.sph-native-marching-cubes-extraction.v0',
    ok: extensionExecution?.extensionExecution?.ok === true,
    status: extensionExecution?.status ?? 'native-marching-cubes-extraction-complete',
    reason: extensionExecution?.reason ?? extensionExecution?.summary?.reason ?? null,
    fieldVolume: {
      scalarBuffer: descriptor.scalarBuffer ?? null,
      scalarOffsetFloats: descriptor.scalarOffset ?? 0,
      rowStrideFloats: descriptor.cellRowStrideFloats ?? descriptor.scalarStrides?.[0] ?? 1,
      resolution: descriptor.resolution
        ?? (Array.isArray(descriptor.dims) ? descriptor.dims[0] : null),
      schroederSpatialSourceFamily
    },
    schroederSpatialSourceFamily,
    descriptorStatus: descriptor.status,
    volumeSchema: volume.schema,
    volumeSourceType: volume.sourceType,
    volumeScalarLayoutName: volume.scalarLayoutName,
    isovalue: isovalue ?? descriptor.isovalue ?? 0,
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
    surfaceExtractionPolicyRole: descriptor.surfaceExtractionPolicyRole ?? null,
    surfaceExtractionPolicyMaterial: descriptor.surfaceExtractionPolicyMaterial ?? null,
    surfaceExtractionPolicyPhase: descriptor.surfaceExtractionPolicyPhase ?? null,
    surfaceExtractionPolicyIsovaluePolicy: descriptor.surfaceExtractionPolicyIsovaluePolicy ?? null,
    surfaceExtractionPolicySmoothingRadiusM: descriptor.surfaceExtractionPolicySmoothingRadiusM ?? null,
    surfaceExtractionPolicyVoxelSizeM: descriptor.surfaceExtractionPolicyVoxelSizeM ?? null,
    surfaceExtractionPolicyNormalScaleM: descriptor.surfaceExtractionPolicyNormalScaleM ?? null,
    elapsedMs: extractionElapsedMs,
    extensionExecutionElapsedMs: extractionElapsedMs,
    adapterCacheStatus: cacheStatus,
    adapterCacheReason: cacheReason,
    adapterCacheHit: Boolean(cacheHit),
    adapterCacheEntryCount: cacheSummary?.entryCount ?? null,
    adapterCacheHitCount: cacheSummary?.hitCount ?? null,
    adapterCacheMissCount: cacheSummary?.missCount ?? null,
    adapterCacheReleaseCount: cacheSummary?.releaseCount ?? null,
    adapterCacheSummary: cacheSummary ?? null,
    errorName: extensionError?.name ?? null,
    errorStatus: extensionError?.status ?? null,
    errorStage: extensionError?.stage ?? null,
    errorStack: extensionError?.stack ?? null,
    extensionExecution
  };
}

export async function buildSphResidentSurfaceDrawBridgeRecord(
  {
    device,
    renderFieldExecution,
    buildDrawMetadata = true,
    renderBridgeMode = null,
    materialProperties: rawMaterialProperties = undefined,
    rendererOwnedDevice = false,
    publicationGuard = null
  } = {},
  ctx = {}
) {
  const materialProperties =
    rawMaterialProperties === undefined
      ? ctx.getCurrentMaterialPropertiesFn?.()
      : rawMaterialProperties;
  let surfaceVerticesExecution = null;
  let surfaceDrawExecution = null;
  let retainSurfaceVerticesExecution = false;
  let renderBridgeCandidate = null;
  const surfaceDrawBridgePublicationIsCurrent = () => {
    if (typeof publicationGuard !== 'function') return true;
    try {
      return publicationGuard() === true;
    } catch {
      return false;
    }
  };
  const throwIfSurfaceDrawBridgeStale = () => {
    if (surfaceDrawBridgePublicationIsCurrent()) return;
    const error = new Error('resident surface-draw bridge publication guard rejected stale work');
    error.code = 'ERR_RESIDENT_RENDER_REFRESH_STALE';
    throw error;
  };
  try {
    throwIfSurfaceDrawBridgeStale();
    const useThreeCompactVertexBridge = renderBridgeMode === SPH_THREE_COMPACT_VERTEX_BRIDGE_MODE;
    const useThreeWebGpuSurfaceBufferBridge =
      renderBridgeMode === SPH_THREE_WEBGPU_SURFACE_BUFFER_BRIDGE_MODE;
    const useNativeWebGpuSurfaceConsumerBridge =
      renderBridgeMode === SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE;
    const useResidentSurfaceBufferHandoffBridge =
      renderBridgeMode === SPH_RESIDENT_SURFACE_BUFFER_HANDOFF_MODE;
    ctx.markSphResidentRenderProgressFn('surface-draw-bridge-started', {
      stage: 'surface-draw-bridge',
      surfaceCount: renderFieldExecution?.surfaceCount ?? 0,
      totalFieldCells: renderFieldExecution?.totalFieldCells ?? 0,
      maxFieldCellCount: renderFieldExecution?.maxFieldCellCount ?? null,
      renderFieldReadback: Boolean(renderFieldExecution?.renderFieldReadback),
      readbackMode: renderFieldExecution?.readbackMode ?? null,
      renderBridgeMode: useThreeCompactVertexBridge
        ? SPH_THREE_COMPACT_VERTEX_BRIDGE_MODE
        : (useThreeWebGpuSurfaceBufferBridge
          ? SPH_THREE_WEBGPU_SURFACE_BUFFER_BRIDGE_MODE
          : (useNativeWebGpuSurfaceConsumerBridge
            ? SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE
            : (useResidentSurfaceBufferHandoffBridge
            ? SPH_RESIDENT_SURFACE_BUFFER_HANDOFF_MODE
            : 'resident-overlay')))
    });
    if (
      renderFieldExecution?.schema !== ULG_SPH_GPU_RENDER_FIELD_SCHEMA
      || renderFieldExecution.backend !== 'webgpu'
      || !renderFieldExecution.fieldRowsBuffer
      || !renderFieldExecution.surfaceBuffer
    ) {
      return ctx.residentSurfaceDrawUnavailableFn(
        'retained WebGPU render-field buffers are not available',
        { renderFieldExecution }
      );
    }
    const renderFieldSurfaceCount = Math.max(0, Math.round(Number(renderFieldExecution.surfaceCount) || 0));
    const renderFieldTotalCells = Math.max(0, Math.round(Number(renderFieldExecution.totalFieldCells) || 0));
    if (renderFieldSurfaceCount === 0 || renderFieldTotalCells === 0) {
      const unavailable = ctx.residentSurfaceDrawUnavailableFn(
        'retained WebGPU render-field has no surface cells; surface draw dispatch skipped',
        {
          renderFieldExecution,
          overlayPolicy: ctx.resolveSceneResidentSurfaceDrawOverlayPolicyFn()
        }
      );
      unavailable.status = 'resident-surface-draw-empty-render-field';
      unavailable.renderFieldBufferMode = 'released-empty-render-field';
      unavailable.surfaceDrawInputBuffersReleased = true;
      unavailable.visibleRendererBridge = useThreeWebGpuSurfaceBufferBridge
        ? 'three-webgpu-surface-buffers-unavailable'
        : (useThreeCompactVertexBridge
          ? 'three-compact-surface-geometry-unavailable'
          : (useNativeWebGpuSurfaceConsumerBridge
            ? 'native-webgpu-surface-consumer-empty'
            : (useResidentSurfaceBufferHandoffBridge
            ? 'resident-surface-buffers-empty-no-overlay'
            : 'empty-render-field-no-overlay')));
      unavailable.visibleRenderSource = 'resident-render-field-empty';
      unavailable.renderBridgeSchema = 'peercompute.ulg.sph-resident-surface-draw-render-bridge.v0';
      unavailable.renderBridgeStatus = 'surface-draw-empty-render-field';
      unavailable.renderBridgeReason = unavailable.reason;
      ctx.markSphResidentRenderProgressFn('surface-draw-bridge-empty-render-field', {
        stage: 'surface-draw-bridge',
        surfaceCount: renderFieldSurfaceCount,
        totalFieldCells: renderFieldTotalCells,
        renderBridgeMode: useThreeWebGpuSurfaceBufferBridge
          ? SPH_THREE_WEBGPU_SURFACE_BUFFER_BRIDGE_MODE
          : (useThreeCompactVertexBridge
            ? SPH_THREE_COMPACT_VERTEX_BRIDGE_MODE
            : (useNativeWebGpuSurfaceConsumerBridge
              ? SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE
              : (useResidentSurfaceBufferHandoffBridge
              ? SPH_RESIDENT_SURFACE_BUFFER_HANDOFF_MODE
              : 'resident-overlay'))),
        reason: unavailable.reason
      });
      return unavailable;
    }
    const nativeSurfaceConsumer = useNativeWebGpuSurfaceConsumerBridge
      ? ctx.ensureSphNativeWebGpuSurfaceConsumerFn({ device })
      : null;
    const rendererCapability = useThreeWebGpuSurfaceBufferBridge
      || useNativeWebGpuSurfaceConsumerBridge
      ? ctx.resolveResidentExtensionSurfaceRendererCapabilityFn({
        renderer: ctx.renderer,
        renderBridgeMode: useNativeWebGpuSurfaceConsumerBridge
          ? SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE
          : SPH_THREE_WEBGPU_SURFACE_BUFFER_BRIDGE_MODE,
        readbackMode: RESIDENT_NO_FULL_READBACK_MODE,
        device,
        nativeWebGpuSurfaceConsumer: nativeSurfaceConsumer
      })
      : null;
    if (rendererCapability) {
      ctx.scene.userData.sphResidentExtensionSurfaceRendererCapability = rendererCapability;
    }
    const renderFieldBufferVolumeDescriptorSummary =
      ctx.createRenderFieldBufferVolumeDescriptorSummaryFn({
        device,
        renderFieldExecution
      });
    ctx.scene.userData.sphRenderFieldBufferVolumeDescriptorSummary =
      renderFieldBufferVolumeDescriptorSummary;
    const fallbackThreeWebGpuSurfaceBuffersToCompact = false;
    const useEffectiveThreeCompactVertexBridge = Boolean(
      useThreeCompactVertexBridge || fallbackThreeWebGpuSurfaceBuffersToCompact
    );
    const surfaceVertexReadbackMode = useEffectiveThreeCompactVertexBridge
      ? RESIDENT_FULL_READBACK_MODE
      : SPH_PHASE_RESIDENT_READBACK_MODE_DEFAULT;
    const waitForSurfaceDrawMetadataQueueCompletion = Boolean(
      (
        useThreeWebGpuSurfaceBufferBridge
        || useResidentSurfaceBufferHandoffBridge
      )
      && !rendererOwnedDevice
    );
    ctx.markSphResidentRenderProgressFn('surface-draw-vertices-started', {
      stage: 'surface-vertices',
      surfaceCount: renderFieldExecution.surfaceCount,
      totalFieldCells: renderFieldExecution.totalFieldCells,
      maxFieldCellCount: renderFieldExecution.maxFieldCellCount ?? null,
      requestedRenderBridgeMode: renderBridgeMode,
      effectiveRenderBridgeMode: fallbackThreeWebGpuSurfaceBuffersToCompact
        ? SPH_THREE_COMPACT_VERTEX_BRIDGE_MODE
        : renderBridgeMode,
      fallbackReason: fallbackThreeWebGpuSurfaceBuffersToCompact
        ? rendererCapability?.reason ?? 'same-device Three WebGPU surface buffers unavailable'
        : null,
      rendererOwnedDevice: Boolean(rendererOwnedDevice),
      queueCompletionPolicy: waitForSurfaceDrawMetadataQueueCompletion
        ? 'queue.onSubmittedWorkDone-before-direct-consumer'
        : 'same-queue-gpu-handoff-no-cpu-fence'
    });
    surfaceVerticesExecution = await ctx.buildSphRenderSurfaceVerticesWebGpuFn({
      device,
      renderField: renderFieldExecution,
      fieldRowsBuffer: renderFieldExecution.fieldRowsBuffer,
      surfaceBuffer: renderFieldExecution.surfaceBuffer,
      readbackMode: surfaceVertexReadbackMode,
      retainVertexRowsBuffer: !useEffectiveThreeCompactVertexBridge,
      waitForQueueCompletion: useEffectiveThreeCompactVertexBridge,
      deferCleanup: !useEffectiveThreeCompactVertexBridge,
      useQueueFenceForCleanup: false,
      onProgress(progress = {}) {
        if (!surfaceDrawBridgePublicationIsCurrent()) return;
        ctx.markSphResidentRenderProgressFn(progress.status || 'surface-vertices-progress', {
          ...progress,
          currentStage: progress.stage || 'surface-vertices'
        });
      }
    });
    throwIfSurfaceDrawBridgeStale();
    ctx.markSphResidentRenderProgressFn('surface-draw-vertices-complete', {
      stage: 'surface-vertices',
      surfaceCount: surfaceVerticesExecution.surfaceCount,
      totalFieldCells: surfaceVerticesExecution.totalFieldCells,
      maxVertexRows: surfaceVerticesExecution.maxVertexRows,
      fixedSlotVertexRowsByteLength: surfaceVerticesExecution.fixedSlotVertexRowsByteLength,
      queueCompletionStatus: surfaceVerticesExecution.queueCompletionStatus ?? null,
      queueCompletionMethod: surfaceVerticesExecution.queueCompletionMethod ?? null
    });
    if (!buildDrawMetadata) {
      retainSurfaceVerticesExecution = true;
      ctx.markSphResidentRenderProgressFn('surface-draw-metadata-deferred', {
        stage: 'surface-draw-metadata',
        surfaceCount: surfaceVerticesExecution.surfaceCount,
        sourceVertexRowCount: surfaceVerticesExecution.vertexRowsBufferRowCount
          ?? surfaceVerticesExecution.maxVertexRows
          ?? null,
        reason: 'diagnostic retained surface vertex buffers without compact draw metadata readback'
      });
      const overlayPolicy = ctx.resolveSceneResidentSurfaceDrawOverlayPolicyFn();
      return {
        schema: 'peercompute.ulg.sph-resident-surface-draw.v0',
        status: 'resident-surface-vertex-buffers-retained',
        reason: 'compact surface-draw metadata/readback deferred for diagnostic-only no-overlay refresh',
        overlayPolicy,
        overlayPolicyStatus: overlayPolicy?.status ?? null,
        overlayPolicyMode: overlayPolicy?.mode ?? null,
        sourceRenderFieldSchema: renderFieldExecution.schema,
        sourceSurfaceVertexSchema: surfaceVerticesExecution.schema,
        surfaceDrawSchema: null,
        sourceRenderFieldBackend: renderFieldExecution.backend,
        renderFieldBufferVolumeDescriptorSchema: renderFieldBufferVolumeDescriptorSummary.schema,
        renderFieldBufferVolumeDescriptorStatus: renderFieldBufferVolumeDescriptorSummary.status,
        renderFieldBufferVolumeDescriptorCount: renderFieldBufferVolumeDescriptorSummary.descriptorCount,
        renderFieldBufferVolumeDescriptorReadyCount: renderFieldBufferVolumeDescriptorSummary.readyCount,
        renderFieldBufferVolumeDescriptorBlockedCount: renderFieldBufferVolumeDescriptorSummary.blockedCount,
        renderFieldBufferVolumeDescriptorNativeConsumerKind:
          renderFieldBufferVolumeDescriptorSummary.nativeConsumerKind,
        renderFieldBufferVolumeDescriptorNativeRequiredAdapter:
          renderFieldBufferVolumeDescriptorSummary.nativeRequiredAdapter,
        renderFieldBufferVolumeDescriptors: renderFieldBufferVolumeDescriptorSummary.descriptors,
        sourceSurfaceVertexBackend: surfaceVerticesExecution.backend,
        surfaceDrawBackend: null,
        surfaceCount: surfaceVerticesExecution.surfaceCount,
        activeSurfaceCount: 0,
        vertexCount: 0,
        triangleCount: 0,
        sourceVertexRowCount: surfaceVerticesExecution.vertexRowsBufferRowCount
          ?? surfaceVerticesExecution.maxVertexRows
          ?? 0,
        sourceVertexCounterMode: surfaceVerticesExecution.vertexCounterBufferRetained
          ? 'resident-vertex-counter'
          : null,
        sourceVertexCounterBufferBound: Boolean(surfaceVerticesExecution.vertexCounterBufferRetained),
        sourceVertexCounterBufferByteLength: surfaceVerticesExecution.vertexCounterBufferByteLength ?? 0,
        surfaceVertexRowsBufferRetained: Boolean(surfaceVerticesExecution.vertexRowsBufferRetained),
        surfaceVertexRowsBufferByteLength: surfaceVerticesExecution.vertexRowsBufferByteLength ?? 0,
        drawRowsBufferRetained: false,
        drawRowsBufferByteLength: 0,
        drawIndirectSchema: null,
        drawIndirectRowStrideUints: 0,
        drawIndirectRowsBufferRetained: false,
        drawIndirectRowsBufferByteLength: 0,
        compactedVertexRowsBufferRetained: false,
        compactedVertexRowsBufferByteLength: 0,
        residentBufferLeaseLedgerStatus: surfaceVerticesExecution.residentBufferLeaseLedgerStatus ?? null,
        residentBufferLeaseResourceCount: surfaceVerticesExecution.residentBufferLeaseResourceCount ?? 0,
        residentBufferLeaseActiveLeaseCount: surfaceVerticesExecution.residentBufferLeaseActiveLeaseCount ?? 0,
        residentBufferLeaseSummary: surfaceVerticesExecution.residentBufferLeaseSummary ?? null,
        readbackMode: surfaceVerticesExecution.readbackMode,
        surfaceDrawReadback: false,
        surfaceDrawSummaryReadback: false,
        surfaceDrawSummaryReadbackByteLength: 0,
        fullSurfaceDrawReadback: false,
        compactionMode: surfaceVerticesExecution.compactionMode,
        renderFieldBufferMode: 'released-after-surface-vertex-diagnostic',
        surfaceVertexBufferMode: 'retained-surface-vertex-diagnostic',
        surfaceDrawBufferMode: 'metadata-deferred',
        surfaceDrawInputBuffersReleased: true,
        visibleRendererBridge: 'diagnostic-vertex-buffers-no-overlay',
        visibleRenderSource: 'resident-surface-vertex-diagnostic-buffers',
        renderBridgeSchema: 'peercompute.ulg.sph-resident-surface-draw-render-bridge.v0',
        renderBridgeStatus: overlayPolicy?.status ?? null,
        renderBridgeReason: overlayPolicy?.reason || SPH_THREE_WEBGPU_BINDING_REASON,
        renderBridgeFrameCount: 0,
        renderBridgeLastRenderStatus: null,
        renderBridgeDrawOrderingPolicy: null,
        renderBridgeDrawOrderCount: 0,
        renderBridgeDrawOrderSurfaceIndices: [],
        renderBridgeDrawOrderIndirectOffsets: [],
        renderBridgeDepthPolicy: null,
        renderBridgeDepthAttachmentFormat: null,
        renderBridgeDepthAttachmentReady: false,
        renderBridgeTransparencyCompositeMode: null,
        renderBridgeOitAccumFormat: null,
        renderBridgeOitRevealFormat: null,
        renderBridgeOitTargetsReady: false,
        renderBridgeLastOpaqueDrawCount: 0,
        renderBridgeLastTransparentDrawCount: 0,
        renderBridgeOpticalRenderSource: null,
        renderBridgeOpticalRecordCount: 0,
        renderBridgeOpticalRecordStrideFloats: 0,
        renderBridgeOpticalSpectralSampleCount: 0,
        renderBridgeOpticalSpectralSampleStrideFloats: 0,
        renderBridgeTemporalSwapPolicy: null,
        renderBridgeRetainedPreviousOverlay: false,
        surfaceVertices: surfaceVerticesExecution,
        surfaceDraw: null,
        scientificValidation: false,
        sphValidation: false,
        surfaceExtractionValidation: false,
        fullPhysicsValidation: false
      };
    }
    if (useEffectiveThreeCompactVertexBridge) {
      ctx.markSphResidentRenderProgressFn('surface-draw-metadata-skipped-three-compact', {
        stage: 'surface-draw-metadata',
        surfaceCount: surfaceVerticesExecution.surfaceCount,
        sourceVertexRowCount: surfaceVerticesExecution.vertexCount ?? null,
        reason: fallbackThreeWebGpuSurfaceBuffersToCompact
          ? `Three WebGPU surface buffers fallback to compact geometry: ${rendererCapability?.reason ?? 'same-device buffer geometry unavailable'}`
          : 'Three compact bridge uses surface vertex readback directly'
      });
      surfaceDrawExecution = ctx.createSphSurfaceDrawExecutionFromSurfaceVerticesFn(
        surfaceVerticesExecution
      );
    } else {
      ctx.markSphResidentRenderProgressFn('surface-draw-metadata-started', {
        stage: 'surface-draw-metadata',
        surfaceCount: surfaceVerticesExecution.surfaceCount,
        sourceVertexRowCount: surfaceVerticesExecution.vertexRowsBufferRowCount
          ?? surfaceVerticesExecution.maxVertexRows
          ?? null
      });
      surfaceDrawExecution = await ctx.buildSphRenderSurfaceDrawMetadataWebGpuFn({
        device,
        surfaceVertices: surfaceVerticesExecution,
        surfaceBuffer: renderFieldExecution.surfaceBuffer,
        readbackMode: SPH_PHASE_RESIDENT_READBACK_MODE_DEFAULT,
        compactSummaryReadback: false,
        retainDrawRowsBuffer: true,
        retainDrawIndirectRowsBuffer: true,
        retainCompactedVertexRowsBuffer: true,
        waitForQueueCompletion: waitForSurfaceDrawMetadataQueueCompletion,
        onProgress(progress = {}) {
          if (!surfaceDrawBridgePublicationIsCurrent()) return;
          ctx.markSphResidentRenderProgressFn(progress.status || 'surface-draw-metadata-progress', {
            ...progress,
            currentStage: progress.stage || 'surface-draw-metadata'
          });
        }
      });
      throwIfSurfaceDrawBridgeStale();
    }
    ctx.markSphResidentRenderProgressFn('surface-draw-metadata-complete', {
      stage: 'surface-draw-metadata',
      surfaceCount: surfaceDrawExecution.surfaceCount,
      sourceVertexRowCount: surfaceDrawExecution.sourceVertexRowCount,
      activeSurfaceCount: surfaceDrawExecution.activeSurfaceCount ?? null,
      vertexCount: surfaceDrawExecution.vertexCount ?? null,
      triangleCount: surfaceDrawExecution.triangleCount ?? null,
      queueCompletionStatus: surfaceDrawExecution.queueCompletionStatus ?? null,
      queueCompletionMethod: surfaceDrawExecution.queueCompletionMethod ?? null,
      compactSummaryReadback: Boolean(surfaceDrawExecution.surfaceDrawSummaryReadback)
    });
    ctx.markSphResidentRenderProgressFn('surface-draw-render-bridge-started', {
      stage: 'surface-draw-render-bridge',
      surfaceCount: surfaceDrawExecution.surfaceCount,
      renderBridgeMode: useEffectiveThreeCompactVertexBridge
        ? SPH_THREE_COMPACT_VERTEX_BRIDGE_MODE
        : (useThreeWebGpuSurfaceBufferBridge
          ? SPH_THREE_WEBGPU_SURFACE_BUFFER_BRIDGE_MODE
          : (useNativeWebGpuSurfaceConsumerBridge
            ? SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE
            : (useResidentSurfaceBufferHandoffBridge
            ? SPH_RESIDENT_SURFACE_BUFFER_HANDOFF_MODE
            : 'resident-overlay'))),
      requestedRenderBridgeMode: renderBridgeMode,
      fallbackReason: fallbackThreeWebGpuSurfaceBuffersToCompact
        ? rendererCapability?.reason ?? 'same-device Three WebGPU surface buffers unavailable'
        : null
    });
    let renderBridge = useEffectiveThreeCompactVertexBridge
      ? ctx.createSphResidentSurfaceDrawThreeCompactBridgeFn({
        surfaceDrawExecution,
        materialProperties
      })
      : (useThreeWebGpuSurfaceBufferBridge
        ? ctx.createSphResidentSurfaceDrawThreeWebGpuBufferBridgeFn({
          surfaceDrawExecution,
          materialProperties,
          rendererCapability
        })
        : (useNativeWebGpuSurfaceConsumerBridge
          ? ctx.createSphResidentSurfaceDrawNativeWebGpuConsumerBridgeFn({
            surfaceDrawExecution,
            rendererCapability
          })
          : ctx.createSphResidentSurfaceDrawRenderBridgeFn({
            device,
            surfaceDrawExecution
          })));
    renderBridgeCandidate = renderBridge;
    const renderBridgeReady = renderBridge?.status === 'webgpu-storage-indirect-overlay-ready'
      || renderBridge?.status === SPH_THREE_COMPACT_VERTEX_BRIDGE_STATUS
      || renderBridge?.status === SPH_THREE_WEBGPU_SURFACE_BUFFER_BRIDGE_STATUS
      || renderBridge?.status === SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_STATUS;
    const overlayPolicy = renderBridge?.overlayPolicy
      || ctx.resolveSceneResidentSurfaceDrawOverlayPolicyFn();
    const gpuBufferHandoff = ctx.resolveResidentSurfaceBufferHandoffFn({
      surfaceDraw: surfaceDrawExecution
    });
    const retainedResidentSurfaceBufferHandoff = Boolean(
      (
        useThreeWebGpuSurfaceBufferBridge
        || useNativeWebGpuSurfaceConsumerBridge
        || useResidentSurfaceBufferHandoffBridge
      )
      && !renderBridgeReady
      && gpuBufferHandoff.ready
    );
    const residentDrawSurfaceSummaries = Array.isArray(
      renderBridge?.drawState?.surfaces
    )
      ? renderBridge.drawState.surfaces
      : ctx.compactResidentSurfaceDrawSurfacesFn(
        surfaceDrawExecution.surfaces || [],
        8,
        ctx.getOpticalGpuTableFn()
      );
    ctx.markSphResidentRenderProgressFn('surface-draw-render-bridge-complete', {
      stage: 'surface-draw-render-bridge',
      surfaceCount: surfaceDrawExecution.surfaceCount,
      renderBridgeStatus: renderBridge?.status ?? null,
      renderBridgeMode: renderBridge?.rendererBridge ?? null,
      overlayPolicyStatus: overlayPolicy?.status ?? null
    });
    const residentDraw = {
      schema: 'peercompute.ulg.sph-resident-surface-draw.v0',
      status: surfaceDrawExecution.status === 'surface-draw-resident'
        ? 'resident-surface-draw-buffers-retained'
        : 'resident-surface-draw-built',
      overlayPolicy,
      overlayPolicyStatus: overlayPolicy?.status ?? null,
      overlayPolicyMode: overlayPolicy?.mode ?? null,
      sourceRenderFieldSchema: renderFieldExecution.schema,
      sourceSurfaceVertexSchema: surfaceVerticesExecution.schema,
      surfaceDrawSchema: surfaceDrawExecution.schema,
      sourceRenderFieldBackend: renderFieldExecution.backend,
      renderFieldBufferVolumeDescriptorSchema: renderFieldBufferVolumeDescriptorSummary.schema,
      renderFieldBufferVolumeDescriptorStatus: renderFieldBufferVolumeDescriptorSummary.status,
      renderFieldBufferVolumeDescriptorCount: renderFieldBufferVolumeDescriptorSummary.descriptorCount,
      renderFieldBufferVolumeDescriptorReadyCount: renderFieldBufferVolumeDescriptorSummary.readyCount,
      renderFieldBufferVolumeDescriptorBlockedCount: renderFieldBufferVolumeDescriptorSummary.blockedCount,
      renderFieldBufferVolumeDescriptorNativeConsumerKind:
        renderFieldBufferVolumeDescriptorSummary.nativeConsumerKind,
      renderFieldBufferVolumeDescriptorNativeRequiredAdapter:
        renderFieldBufferVolumeDescriptorSummary.nativeRequiredAdapter,
      renderFieldBufferVolumeDescriptors: renderFieldBufferVolumeDescriptorSummary.descriptors,
      sourceSurfaceVertexBackend: surfaceVerticesExecution.backend,
      surfaceDrawBackend: surfaceDrawExecution.backend,
      surfaceCount: surfaceDrawExecution.surfaceCount,
      surfaceDrawSurfaces: residentDrawSurfaceSummaries,
      activeSurfaceCount: surfaceDrawExecution.activeSurfaceCount ?? null,
      vertexCount: surfaceDrawExecution.vertexCount ?? null,
      triangleCount: surfaceDrawExecution.triangleCount ?? null,
      sourceVertexRowCount: surfaceDrawExecution.sourceVertexRowCount,
      sourceVertexCounterMode: surfaceDrawExecution.sourceVertexCounterMode ?? null,
      sourceVertexCounterBufferBound: Boolean(surfaceDrawExecution.sourceVertexCounterBufferBound),
      sourceVertexCounterBufferByteLength: surfaceDrawExecution.sourceVertexCounterBufferByteLength ?? 0,
      drawRowsBufferRetained: Boolean(surfaceDrawExecution.drawRowsBufferRetained),
      drawRowsBufferByteLength: surfaceDrawExecution.drawRowsBufferByteLength ?? 0,
      drawIndirectSchema: surfaceDrawExecution.drawIndirectSchema ?? null,
      drawIndirectRowStrideUints: surfaceDrawExecution.drawIndirectRowStrideUints ?? 0,
      drawIndirectRowsBufferRetained: Boolean(surfaceDrawExecution.drawIndirectRowsBufferRetained),
      drawIndirectRowsBufferByteLength: surfaceDrawExecution.drawIndirectRowsBufferByteLength ?? 0,
      drawAggregateIndirectRowsBufferRetained: Boolean(surfaceDrawExecution.drawAggregateIndirectRowsBufferRetained),
      drawAggregateIndirectRowsBufferByteLength: surfaceDrawExecution.drawAggregateIndirectRowsBufferByteLength ?? 0,
      compactedVertexRowsBufferRetained: Boolean(surfaceDrawExecution.compactedVertexRowsBufferRetained),
      compactedVertexRowsBufferByteLength: surfaceDrawExecution.compactedVertexRowsBufferByteLength ?? 0,
      residentBufferLeaseLedgerStatus: surfaceDrawExecution.residentBufferLeaseLedgerStatus ?? null,
      residentBufferLeaseResourceCount: surfaceDrawExecution.residentBufferLeaseResourceCount ?? 0,
      residentBufferLeaseActiveLeaseCount: surfaceDrawExecution.residentBufferLeaseActiveLeaseCount ?? 0,
      residentBufferLeaseSummary: surfaceDrawExecution.residentBufferLeaseSummary ?? null,
      readbackMode: surfaceDrawExecution.readbackMode,
      surfaceDrawReadback: Boolean(surfaceDrawExecution.surfaceDrawReadback),
      surfaceDrawSummaryReadback: Boolean(surfaceDrawExecution.surfaceDrawSummaryReadback),
      surfaceDrawSummaryReadbackByteLength: surfaceDrawExecution.surfaceDrawSummaryReadbackByteLength ?? 0,
      surfaceDrawGpuOnlyHandoff: Boolean(surfaceDrawExecution.surfaceDrawGpuOnlyHandoff),
      surfaceDrawGpuOnlyHandoffStatus: surfaceDrawExecution.surfaceDrawGpuOnlyHandoffStatus ?? null,
      surfaceDrawGpuOnlyHandoffReason: surfaceDrawExecution.surfaceDrawGpuOnlyHandoffReason ?? null,
      surfaceDrawGpuOnlyUpperBoundVertexCount: surfaceDrawExecution.surfaceDrawGpuOnlyUpperBoundVertexCount ?? null,
      surfaceDrawGpuOnlyUpperBoundTriangleCount: surfaceDrawExecution.surfaceDrawGpuOnlyUpperBoundTriangleCount ?? null,
      surfaceDrawGpuOnlyAggregateIndirectReady: Boolean(
        surfaceDrawExecution.surfaceDrawGpuOnlyAggregateIndirectReady
      ),
      surfaceDrawGpuOnlyAggregateDrawRangeExact: Boolean(
        surfaceDrawExecution.surfaceDrawGpuOnlyAggregateDrawRangeExact
      ),
      surfaceDrawGpuOnlyDrawRangeConservative: Boolean(
        surfaceDrawExecution.surfaceDrawGpuOnlyDrawRangeConservative
      ),
      surfaceDrawGpuBufferHandoffSchema: gpuBufferHandoff.schema,
      surfaceDrawGpuBufferHandoffReady: gpuBufferHandoff.ready,
      surfaceDrawGpuBufferHandoffStatus: gpuBufferHandoff.status,
      surfaceDrawGpuBufferHandoffReason: gpuBufferHandoff.reason,
      surfaceDrawGpuBufferHandoffKind: gpuBufferHandoff.handoffKind,
      surfaceDrawGpuBufferHandoffInputSchema:
        gpuBufferHandoff.directConsumerInputSchema,
      surfaceDrawGpuBufferHandoffRequiresSurfaceExtraction:
        gpuBufferHandoff.requiresSurfaceExtraction,
      surfaceDrawGpuBufferHandoffReadbackMode: gpuBufferHandoff.readbackMode,
      surfaceDrawGpuBufferHandoffNoFullReadback: gpuBufferHandoff.noFullReadback,
      surfaceDrawGpuBufferHandoffNoSummaryReadback: gpuBufferHandoff.noSummaryReadback,
      surfaceDrawGpuBufferHandoffSurfaceExtractionInputKind: gpuBufferHandoff.surfaceExtractionInputKind,
      surfaceDrawGpuBufferHandoffSurfaceExtractionInputLayout: gpuBufferHandoff.surfaceExtractionInputLayout,
      surfaceDrawGpuBufferHandoffSurfaceExtractionConsumerKind: gpuBufferHandoff.surfaceExtractionConsumerKind,
      surfaceDrawGpuBufferHandoffSurfaceExtractionRequiredAdapter:
        gpuBufferHandoff.surfaceExtractionRequiredAdapter,
      surfaceDrawGpuBufferHandoffSurfaceExtractionBridgeStatus:
        gpuBufferHandoff.surfaceExtractionBridgeStatus,
      surfaceDrawGpuBufferHandoffSurfaceExtractionBridgeReason:
        gpuBufferHandoff.surfaceExtractionBridgeReason,
      surfaceDrawGpuBufferHandoffUpperBoundVertexCount: gpuBufferHandoff.upperBoundVertexCount,
      surfaceDrawGpuBufferHandoffUpperBoundTriangleCount: gpuBufferHandoff.upperBoundTriangleCount,
      surfaceDrawGpuBufferHandoffConservativeDrawRange: gpuBufferHandoff.conservativeDrawRange,
      fullSurfaceDrawReadback: Boolean(surfaceDrawExecution.fullSurfaceDrawReadback),
      compactionMode: surfaceDrawExecution.compactionMode,
      requestedVisibleRendererBridge: renderBridgeMode,
      effectiveVisibleRendererBridge: retainedResidentSurfaceBufferHandoff
        ? SPH_RESIDENT_SURFACE_BUFFER_HANDOFF_MODE
        : (renderBridgeReady
          ? renderBridge.rendererBridge
          : null),
      visibleRendererBridgeFallbackReason: fallbackThreeWebGpuSurfaceBuffersToCompact
        ? rendererCapability?.reason ?? 'same-device Three WebGPU surface buffers unavailable'
        : (retainedResidentSurfaceBufferHandoff
          ? rendererCapability?.reason ?? renderBridge?.reason ?? 'resident GPU surface buffers retained until renderer binding is available'
          : null),
      renderFieldBufferMode: 'released-after-surface-draw',
      surfaceVertexBufferMode: 'released-after-surface-draw',
      surfaceDrawBufferMode: useEffectiveThreeCompactVertexBridge
        ? 'three-compact-vertex-readback'
        : (useThreeWebGpuSurfaceBufferBridge
          ? 'three-webgpu-retained-surface-draw-buffers'
          : (useNativeWebGpuSurfaceConsumerBridge
            ? 'native-webgpu-retained-surface-draw-buffers'
            : (useResidentSurfaceBufferHandoffBridge
            ? 'retained-resident-surface-draw-buffers'
            : 'retained-compact-draw-buffers'))),
      surfaceDrawInputBuffersReleased: true,
      visibleRendererBridge: renderBridgeReady
        ? renderBridge.rendererBridge
        : (retainedResidentSurfaceBufferHandoff
          ? SPH_RESIDENT_SURFACE_BUFFER_HANDOFF_MODE
          : (useEffectiveThreeCompactVertexBridge
          ? 'three-marching-cubes-fallback'
          : (renderBridge?.rendererBridge || 'pending-three-webgpu-binding'))),
      visibleRenderSource: renderBridgeReady
        ? renderBridge.visibleRenderSource
        : (retainedResidentSurfaceBufferHandoff
          ? 'resident-surface-draw-buffers'
          : 'three-marching-cubes-fallback'),
      renderBridgeSchema: renderBridge?.schema ?? null,
      renderBridgeStatus: retainedResidentSurfaceBufferHandoff
        ? 'resident-surface-buffers-retained-no-overlay'
        : (renderBridge?.status ?? null),
      renderBridgeReason: retainedResidentSurfaceBufferHandoff
        ? rendererCapability?.reason ?? renderBridge?.reason ?? 'resident GPU surface buffers retained until renderer binding is available'
        : (renderBridge?.reason ?? null),
      renderBridgeCapabilitySchema: rendererCapability?.schema ?? null,
      renderBridgeCapabilityStatus: rendererCapability?.status ?? null,
      renderBridgeCapabilityReason: rendererCapability?.reason ?? null,
      renderBridgeRendererBackend: rendererCapability?.rendererBackend ?? ctx.scene.userData.sphRendererBackend ?? null,
      renderBridgeBackendBufferBindingAvailable: Boolean(rendererCapability?.backendBufferBindingAvailable),
      renderBridgeSameDeviceGpuBufferGeometrySupported: Boolean(
        rendererCapability?.sameDeviceGpuBufferGeometrySupported
      ),
      renderBridgeVisibleNoReadbackSupported: Boolean(rendererCapability?.visibleNoReadbackSupported),
      renderBridgeRequestedThreeCompactReadbackBridge: Boolean(
        rendererCapability?.requestedThreeCompactReadbackBridge
      ),
      renderBridgeFrameCount: renderBridge?.frameCount ?? 0,
      renderBridgeLastRenderStatus: renderBridge?.lastRenderStatus ?? null,
      renderBridgeReused: Boolean(renderBridge?.threeRenderBridgeReused),
      renderBridgeUpdateCount: renderBridge?.updateCount ?? 0,
      renderBridgeNativeSurfaceReuseStatus:
        renderBridge?.nativeSurfaceRenderBridgeReuseStatus ?? null,
      renderBridgeThreeMeshCount: renderBridge?.threeMeshCount ?? 0,
      renderBridgeThreeGeometryByteLength: renderBridge?.threeGeometryByteLength ?? 0,
      renderBridgeEngineIntegration: renderBridge?.externalGpuBufferGeometry
        ? (renderBridge?.rendererBridge === SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE
          ? 'native-webgpu-engine-main-canvas-no-overlay'
          : 'three-webgpu-renderer-owned-scene-object-external-buffer')
        : (retainedResidentSurfaceBufferHandoff
          ? 'engine-resident-surface-buffer-handoff-no-overlay'
          : (renderBridgeReady
          ? 'three-renderer-owned-scene-object-no-overlay'
          : null)),
      renderBridgeExternalGpuBufferGeometry: Boolean(renderBridge?.externalGpuBufferGeometry),
      renderBridgeExternalGpuBufferNormalAttribute: Boolean(renderBridge?.externalGpuBufferNormalAttribute),
      renderBridgeExternalGpuBufferNormalAttributeDisabledReason:
        renderBridge?.externalGpuBufferNormalAttributeDisabledReason ?? null,
      renderBridgeExternalGpuBufferIndirect: Boolean(renderBridge?.externalGpuBufferIndirect),
      renderBridgeExternalGpuBufferIndirectRuntimeValidated:
        Boolean(renderBridge?.externalGpuBufferIndirectRuntimeValidated),
      renderBridgeExternalGpuBufferIndirectDisabledReason:
        renderBridge?.externalGpuBufferIndirectDisabledReason ?? null,
      renderBridgeNativeWebGpuSurfaceConsumer: Boolean(renderBridge?.nativeWebGpuSurfaceConsumer),
      renderBridgeNativeWebGpuSurfaceConsumerEngineIntegration:
        renderBridge?.nativeWebGpuSurfaceConsumerEngineIntegration ?? null,
      renderBridgeNativeWebGpuSurfaceConsumerRuntimeValidated:
        Boolean(renderBridge?.nativeWebGpuSurfaceConsumerRuntimeValidated),
      renderBridgeNativeWebGpuSurfaceConsumerPixelValidationStatus:
        renderBridge?.nativeWebGpuSurfaceConsumerPixelValidationStatus ?? null,
      renderBridgeNativeWebGpuSurfaceConsumerOffscreenValidationStatus:
        renderBridge?.nativeWebGpuSurfaceConsumerOffscreenValidationStatus ?? null,
      renderBridgeReadbackSmokeValidationStatus: renderBridge?.readbackSmokeValidationStatus ?? null,
      renderBridgeReadbackSmokeValidationReason: renderBridge?.readbackSmokeValidationReason ?? null,
      renderBridgeReadbackSmokeValidationSample: Array.isArray(renderBridge?.readbackSmokeValidationSample)
        ? [...renderBridge.readbackSmokeValidationSample]
        : null,
      renderBridgeReadbackSmokeValidationAttemptCount:
        renderBridge?.readbackSmokeValidationAttemptCount ?? null,
      renderBridgeOffscreenValidationStatus: renderBridge?.offscreenValidationStatus ?? null,
      renderBridgeOffscreenValidationReason: renderBridge?.offscreenValidationReason ?? null,
      renderBridgeOffscreenValidationSample: Array.isArray(renderBridge?.offscreenValidationSample)
        ? [...renderBridge.offscreenValidationSample]
        : null,
      renderBridgeOffscreenValidationNonzeroPixelCount:
        renderBridge?.offscreenValidationNonzeroPixelCount ?? null,
      renderBridgeOffscreenValidationPixelCount: renderBridge?.offscreenValidationPixelCount ?? null,
      renderBridgeOffscreenValidationWidth: renderBridge?.offscreenValidationWidth ?? null,
      renderBridgeOffscreenValidationHeight: renderBridge?.offscreenValidationHeight ?? null,
      renderBridgeOffscreenValidationAttemptCount: renderBridge?.offscreenValidationAttemptCount ?? null,
      renderBridgeDrawOrderingPolicy: renderBridge?.drawOrderingPolicy ?? null,
      renderBridgeDrawOrderCount: renderBridge?.drawOrderCount ?? 0,
      renderBridgeDrawOrderSurfaceIndices: [...(renderBridge?.drawOrderSurfaceIndices || [])],
      renderBridgeDrawOrderIndirectOffsets: [...(renderBridge?.drawOrderIndirectOffsets || [])],
      renderBridgeCanvasWidth: renderBridge?.lastCanvasWidth ?? null,
      renderBridgeCanvasHeight: renderBridge?.lastCanvasHeight ?? null,
      renderBridgeCanvasCssWidth: renderBridge?.lastCanvasCssWidth ?? null,
      renderBridgeCanvasCssHeight: renderBridge?.lastCanvasCssHeight ?? null,
      renderBridgeCanvasClientWidth: renderBridge?.lastCanvasClientWidth ?? null,
      renderBridgeCanvasClientHeight: renderBridge?.lastCanvasClientHeight ?? null,
      renderBridgeDevicePixelRatio: renderBridge?.lastDevicePixelRatio ?? null,
      renderBridgeCanvasResizePixelRatio: renderBridge?.lastCanvasResizePixelRatio ?? null,
      renderBridgeConfiguredCanvasWidth: renderBridge?.configuredCanvasWidth ?? null,
      renderBridgeConfiguredCanvasHeight: renderBridge?.configuredCanvasHeight ?? null,
      renderBridgeContextConfigureCount: renderBridge?.contextConfigureCount ?? null,
      renderBridgeLastContextConfigureReason: renderBridge?.lastContextConfigureReason ?? null,
      renderBridgeLastNativeContextReconfigured: renderBridge?.lastNativeContextReconfigured ?? null,
      renderBridgeDeviceLost: Boolean(renderBridge?.deviceLost),
      renderBridgeDeviceLostReason: renderBridge?.deviceLostReason ?? null,
      renderBridgeDeviceLostInfo: renderBridge?.deviceLostInfo ?? null,
      renderBridgeLastDrawOrderCount: renderBridge?.lastDrawOrderCount ?? null,
      renderBridgePrimarySurfaceIndex: renderBridge?.primarySurfaceIndex ?? null,
      renderBridgePrimaryBoundsCenterM: renderBridge?.primarySurfaceBoundsCenterM ?? null,
      renderBridgePrimaryBoundsRadiusM: renderBridge?.primarySurfaceBoundsRadiusM ?? null,
      renderBridgePrimaryBoundsClipCenter: renderBridge?.primarySurfaceBoundsClipCenter ?? null,
      renderBridgePrimaryBoundsClipW: renderBridge?.primarySurfaceBoundsClipW ?? null,
      renderBridgePrimaryBoundsNdcCenter: renderBridge?.primarySurfaceBoundsNdcCenter ?? null,
      renderBridgePrimaryBoundsInFront: renderBridge?.primarySurfaceBoundsInFront ?? null,
      renderBridgePrimaryBoundsCenterInsideClip: renderBridge?.primarySurfaceBoundsCenterInsideClip ?? null,
      renderBridgePrimaryBoundsMaybeVisible: renderBridge?.primarySurfaceBoundsMaybeVisible ?? null,
      renderBridgeDepthPolicy: renderBridge?.depthPolicy ?? null,
      renderBridgeDepthAttachmentFormat: renderBridge?.depthAttachmentFormat ?? null,
      renderBridgeDepthAttachmentReady: Boolean(renderBridge?.depthAttachmentReady),
      renderBridgeTransparencyCompositeMode: renderBridge?.lastTransparentCompositeMode
        || renderBridge?.transparencyCompositeMode
        || null,
      renderBridgeOitAccumFormat: renderBridge?.oitAccumFormat ?? null,
      renderBridgeOitRevealFormat: renderBridge?.oitRevealFormat ?? null,
      renderBridgeOitTargetsReady: Boolean(renderBridge?.oitTargetsReady),
      renderBridgeLastOpaqueDrawCount: renderBridge?.lastOpaqueDrawCount ?? 0,
      renderBridgeLastTransparentDrawCount: renderBridge?.lastTransparentDrawCount ?? 0,
      renderBridgeNativeSurfaceDebugMode: renderBridge?.lastNativeSurfaceDebugMode
        || renderBridge?.nativeSurfaceDebugMode
        || 'none',
      renderBridgeNativeSurfaceDebugStatus: renderBridge?.lastNativeSurfaceDebugStatus ?? null,
      renderBridgeNativeSurfaceDebugSkippedDrawCount:
        renderBridge?.lastNativeSurfaceDebugSkippedDrawCount ?? null,
      renderBridgeNativeSurfaceDebugClearValue: renderBridge?.lastNativeSurfaceDebugClearValue ?? null,
      renderBridgeNativeSurfaceDeferredResourceReleaseStatus:
        renderBridge?.nativeSurfaceDeferredResourceReleaseStatus ?? null,
      renderBridgeNativeSurfaceDeferredResourceReleaseReason:
        renderBridge?.nativeSurfaceDeferredResourceReleaseReason ?? null,
      renderBridgeNativeSurfaceDeferredResourceReleasePending:
        renderBridge?.nativeSurfaceDeferredResourceReleasePending ?? 0,
      renderBridgeOpticalRenderSource: renderBridge?.opticalRenderSource ?? null,
      renderBridgeOpticalRecordCount: renderBridge?.opticalRecordCount ?? 0,
      renderBridgeOpticalRecordStrideFloats: renderBridge?.opticalRecordStrideFloats ?? 0,
      renderBridgeOpticalSpectralSampleCount: renderBridge?.opticalSpectralSampleCount ?? 0,
      renderBridgeOpticalSpectralSampleStrideFloats: renderBridge?.opticalSpectralSampleStrideFloats ?? 0,
      renderBridgeParticleRenderMode: renderBridge?.particleRenderMode ?? null,
      renderBridgeSphereMaterialKeys: [...(renderBridge?.sphereBridgeMaterialKeys || [])],
      renderBridgeSphereMaterialSummaries: Array.isArray(renderBridge?.sphereBridgeMaterialSummaries)
        ? renderBridge.sphereBridgeMaterialSummaries.map((summary) => ({ ...summary }))
        : [],
      renderBridgeSphereSizingMode: renderBridge?.sphereBridgeSizingMode ?? null,
      renderBridgeSphereVariableSize: Boolean(renderBridge?.sphereBridgeVariableSize),
      renderBridgeSpherePbrMaterialSource: renderBridge?.sphereBridgePbrMaterialSource ?? null,
      renderBridgeSphereClosurePbr: Boolean(renderBridge?.sphereBridgeClosurePbr),
      renderBridgeSphereTransmissionProxyCount: renderBridge?.sphereBridgeTransmissionProxyCount ?? 0,
      renderBridgeSphereFallbackColorCount: renderBridge?.sphereBridgeFallbackColorCount ?? 0,
      renderBridgeSphereMetallicVisibilityProxyCount:
        renderBridge?.sphereBridgeMetallicVisibilityProxyCount ?? 0,
      renderBridgeSphereMaterialRendererProxyCount: renderBridge?.sphereBridgeMaterialRendererProxyCount ?? 0,
      renderBridgeSphereGeometryProxyCount: renderBridge?.sphereBridgeGeometryProxyCount ?? 0,
      renderBridgeSphereReusedMeshCount: renderBridge?.sphereBridgeReusedMeshCount ?? 0,
      renderBridgeSphereCreatedMeshCount: renderBridge?.sphereBridgeCreatedMeshCount ?? 0,
      renderBridgeSphereDisposedMeshCount: renderBridge?.sphereBridgeDisposedMeshCount ?? 0,
      renderBridgeMinParticleRadiusM: renderBridge?.minParticleRadiusM ?? null,
      renderBridgeMaxParticleRadiusM: renderBridge?.maxParticleRadiusM ?? null,
      renderBridgeTemporalSwapPolicy: renderBridge?.temporalSwapPolicy ?? null,
      renderBridgeRetainedPreviousOverlay: Boolean(renderBridge?.retainedPreviousOverlay),
      surfaceDraw: surfaceDrawExecution,
      scientificValidation: false,
      sphValidation: false,
      surfaceExtractionValidation: false,
      fullPhysicsValidation: false
    };
    const surfaceDrawRendererCapability = rendererCapability || {
      status: residentDraw.renderBridgeCapabilityStatus,
      reason: residentDraw.renderBridgeCapabilityReason,
      rendererBackend: residentDraw.renderBridgeRendererBackend,
      visibleNoReadbackSupported: Boolean(residentDraw.renderBridgeVisibleNoReadbackSupported)
    };
    const visibleConsumerRendererCapability =
      renderBridge?.rendererBridge === SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE
        ? ctx.resolveSphNativeWebGpuSurfaceVisibleConsumerCapabilityFn({
          bridge: renderBridge,
          surfaceDraw: residentDraw,
          rendererCapability: surfaceDrawRendererCapability
        })
        : surfaceDrawRendererCapability;
    const visibleGpuConsumer = ctx.resolveResidentSurfaceVisibleGpuConsumerFn({
      handoff: gpuBufferHandoff,
      rendererCapability: visibleConsumerRendererCapability,
      renderBridgeMode: residentDraw.visibleRendererBridge,
      renderBridgeStatus: residentDraw.renderBridgeStatus,
      pixelValidationStatus: renderBridge?.pixelValidationStatus ?? 'not-run'
    });
    ctx.assignResidentSurfaceVisibleGpuConsumerFn(residentDraw, visibleGpuConsumer);
    const proxyDrawSourceForReselect = ctx.scene.userData.schroederRenderProxyDrawSource || null;
    if (proxyDrawSourceForReselect) {
      const reselectedProxyBackend = ctx.resolveSchroederRenderProxyBackendSelectionFn({
        drawSource: proxyDrawSourceForReselect,
        rendererCapability: visibleConsumerRendererCapability,
        renderBridgeMode: residentDraw.visibleRendererBridge,
        renderBridgeStatus: residentDraw.renderBridgeStatus,
        pixelValidationStatus: renderBridge?.pixelValidationStatus ?? 'not-run',
        backendPreference: ctx.scene.userData.sphSchroederRenderProxyOverlayEnabled === true
          ? 'auto'
          : 'disabled',
        source: 'resident-surface-draw-bridge-refresh'
      });
      ctx.scene.userData.schroederRenderProxyBackendSelection = reselectedProxyBackend;
      if (ctx.renderer?.userData) {
        ctx.renderer.userData.schroederRenderProxyBackendSelection = reselectedProxyBackend;
      }
    }
    if (
      renderBridgeReady
      && renderBridge?.rendererBridge === SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE
    ) {
      renderBridge = ctx.commitSphNativeSurfaceRenderBridgeCandidateFn(renderBridge);
      renderBridgeCandidate = null;
      ctx.installSphNativeWebGpuSurfaceResourceOwnerFn(renderBridge, {
        surfaceDraw: residentDraw,
        surfaceDrawExecution,
        surfaceVerticesExecution
      });
    } else if (renderBridgeReady) {
      renderBridge = ctx.commitSphNativeSurfaceRenderBridgeCandidateFn(renderBridge);
      renderBridgeCandidate = null;
    } else {
      ctx.discardSphNativeSurfaceRenderBridgeCandidateFn(
        renderBridgeCandidate,
        'surface-draw-render-bridge-candidate-not-ready'
      );
      renderBridgeCandidate = null;
    }
    return residentDraw;
  } catch (error) {
    ctx.discardSphNativeSurfaceRenderBridgeCandidateFn(
      renderBridgeCandidate,
      'surface-draw-render-bridge-build-error'
    );
    const stale = error?.code === 'ERR_RESIDENT_RENDER_REFRESH_STALE'
      || !surfaceDrawBridgePublicationIsCurrent();
    if (!stale) {
      ctx.markSphResidentRenderProgressFn('surface-draw-bridge-error', {
        stage: 'surface-draw-bridge',
        reason: error instanceof Error ? error.message : String(error),
        surfaceCount: renderFieldExecution?.surfaceCount ?? 0,
        totalFieldCells: renderFieldExecution?.totalFieldCells ?? 0
      });
    }
    surfaceDrawExecution?.releaseSurfaceDrawBufferLeases?.();
    surfaceDrawExecution?.destroySurfaceDrawBuffers?.({
      releaseLeases: true,
      reason: 'surface-draw-bridge-build-error'
    });
    const unavailable = ctx.residentSurfaceDrawUnavailableFn(
      error instanceof Error ? error.message : String(error),
      {
        renderFieldExecution,
        surfaceVerticesExecution,
        overlayPolicy: ctx.resolveSceneResidentSurfaceDrawOverlayPolicyFn()
      }
    );
    if (stale) {
      unavailable.status = 'resident-surface-draw-refresh-stale';
      unavailable.stale = true;
    }
    return unavailable;
  } finally {
    if (!retainSurfaceVerticesExecution) {
      surfaceVerticesExecution?.releaseSurfaceVertexBufferLeases?.({
        status: 'released-after-surface-draw-metadata'
      });
      surfaceVerticesExecution?.destroySurfaceVertexBuffers?.({
        releaseLeases: true,
        reason: 'surface-draw-bridge-input-cleanup'
      });
    }
    renderFieldExecution?.releaseRenderFieldBufferLeases?.({
      status: 'released-after-surface-draw-bridge'
    });
    renderFieldExecution?.destroyRenderFieldBuffers?.({
      releaseLeases: true,
      reason: 'surface-draw-bridge-input-cleanup'
    });
    if (surfaceDrawBridgePublicationIsCurrent()) {
      ctx.markSphResidentRenderProgressFn('surface-draw-bridge-cleanup-complete', {
        stage: 'surface-draw-bridge-cleanup',
        surfaceCount: renderFieldExecution?.surfaceCount ?? 0,
        totalFieldCells: renderFieldExecution?.totalFieldCells ?? 0
      });
    }
  }
}

export async function refreshSphResidentSurfaceDrawFromExtensionRecord(
  {
    extensionExecution,
    schroederSpatialSourceFamily = null,
    device = null,
    deviceResult = null,
    surfaceIndex = 0,
    materialId = 0,
    phaseId = 0,
    opticalStateId = 0,
    material = null,
    phase = null,
    renderKey = null,
    surfaceKey = null,
    density = 0,
    isolation = null,
    sourceVoxelLinearIndex = 0,
    fallbackNormal = [0, 1, 0],
    transparencyClassId = 0,
    depthWriteFlag = 1,
    renderOrder = null,
    positionTransform = null,
    positionTransformResolution = null,
    fieldPadding = null,
    refEdgeM = null,
    positionGridBias = -0.5,
    positionClampMinM = null,
    positionClampMaxM = null,
    readbackMode = SPH_PHASE_RESIDENT_READBACK_MODE_DEFAULT,
    renderBridgeMode = null,
    materialProperties: rawMaterialProperties = undefined,
    waitForQueueCompletion = true,
    rendererOwnedDevice = false,
    emissiveTemperatureK = 0,
    nativeSurfaceTemperatureRows = null,
    nativeSurfaceTemperatureCommandBufferBatch = null,
    schroederSpatialSourceDescriptor = null,
    deferSceneCommit = false,
    publicationGuard = null
  } = {},
  ctx = {}
) {
  const materialProperties =
    rawMaterialProperties === undefined
      ? ctx.getCurrentMaterialPropertiesFn?.()
      : rawMaterialProperties;
  const nowMs = ctx.nowMsFn ?? defaultNowMs;
  const extensionSurfacePublicationIsCurrent = () => {
    if (typeof publicationGuard !== 'function') return true;
    try {
      return publicationGuard() === true;
    } catch {
      return false;
    }
  };
  const throwIfExtensionSurfaceRefreshStale = () => {
    if (extensionSurfacePublicationIsCurrent()) return;
    const error = new Error('resident extension surface publication guard rejected stale work');
    error.code = 'ERR_RESIDENT_RENDER_REFRESH_STALE';
    throw error;
  };
  const suppliedRawExtensionExecution = extensionExecution?.extensionExecution || extensionExecution;
  let extensionSurfaceResult = suppliedRawExtensionExecution?.result ?? null;
  const resolvedDeviceResult = device
    ? {
      status: 'webgpu-device-ready',
      reason: 'provided device',
      device,
      rendererOwnedDevice: Boolean(rendererOwnedDevice)
    }
    : (deviceResult || null);
  const nativeBridgeAdmission = resolveNativeSurfaceBridgeDeviceAdmission({
    renderBridge: ctx.getResidentSurfaceDrawRenderBridgeFn(),
    device: resolvedDeviceResult?.device || null,
    deviceKnownLost: Boolean(
      resolvedDeviceResult?.device
      && ctx.nativeWebGpuKnownLostDeviceSet?.has(resolvedDeviceResult.device)
    )
  });
  ctx.scene.userData.sphNativeSurfaceBridgeDeviceAdmission = nativeBridgeAdmission;
  if (!nativeBridgeAdmission.admitted) {
    ctx.releaseExtensionSurfaceResultOnceFn(extensionSurfaceResult);
    throw new Error(
      `resident extension surface refresh blocked: ${nativeBridgeAdmission.failureReason}`
    );
  }
  if (nativeBridgeAdmission.replacementDevice) {
    ctx.clearSphResidentSurfaceDrawArtifactsFn({ clearOverlay: true });
  }
  const previousResidentSurfaceDraw = ctx.getResidentSurfaceDrawFn();
  const previousResidentRenderBridge = ctx.getResidentSurfaceDrawRenderBridgeFn();
  if (!resolvedDeviceResult?.device) {
    ctx.releaseExtensionSurfaceResultOnceFn(extensionSurfaceResult);
    const unavailable = ctx.residentSurfaceDrawUnavailableFn(
      resolvedDeviceResult?.reason || 'caller-owned GPUDevice required for extension surface translation',
      { overlayPolicy: ctx.resolveSceneResidentSurfaceDrawOverlayPolicyFn() }
    );
    unavailable.status = 'resident-extension-surface-draw-unavailable';
    unavailable.candidateStatus =
      'resident-extension-surface-draw-candidate-device-unavailable';
    unavailable.visibleRendererBridge = SPH_EXTENSION_RESIDENT_SURFACE_BUFFER_HANDOFF_MODE;
    unavailable.visibleRenderSource = 'webgpu-marching-cubes-extension-unavailable';
    unavailable.retainedPreviousResidentSurfaceDraw = Boolean(
      previousResidentSurfaceDraw || previousResidentRenderBridge
    );
    unavailable.temporalSwapPolicy = SPH_RESIDENT_SURFACE_DRAW_TEMPORAL_SWAP_POLICY;
    ctx.markSphResidentRenderProgressFn(
      'extension-surface-draw-candidate-device-unavailable',
      {
        stage: 'extension-surface-draw',
        reason: unavailable.reason,
        retainedPreviousResidentSurfaceDraw:
          unavailable.retainedPreviousResidentSurfaceDraw
      }
    );
    return unavailable;
  }
  let translation = null;
  let renderBridgeCandidate = null;
  try {
    throwIfExtensionSurfaceRefreshStale();
    const surfaceDrawRefreshStartedMs = nowMs();
    const wrappedExtensionExecution = extensionExecution?.extensionExecution
      ? extensionExecution
      : null;
    const rawExtensionExecution = wrappedExtensionExecution?.extensionExecution || extensionExecution;
    extensionSurfaceResult = rawExtensionExecution?.result ?? extensionSurfaceResult;
    ctx.markSphResidentRenderProgressFn('extension-surface-draw-translation-started', {
      stage: 'extension-surface-draw',
      extensionStatus: rawExtensionExecution?.status ?? null,
      extensionWrapperStatus: wrappedExtensionExecution?.status ?? null,
      extensionVertexCount: rawExtensionExecution?.result?.vertexCount ?? 0
    });
    const requestedThreeCompactBridge = renderBridgeMode === SPH_THREE_COMPACT_VERTEX_BRIDGE_MODE;
    const requestedReadbackMode = ctx.normalizeResidentReadbackModeFn(readbackMode);
    const capabilityReadbackMode = requestedThreeCompactBridge
      ? RESIDENT_FULL_READBACK_MODE
      : requestedReadbackMode;
    const nativeSurfaceConsumer = renderBridgeMode === SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE
      ? ctx.ensureSphNativeWebGpuSurfaceConsumerFn({ device: resolvedDeviceResult.device })
      : null;
    const rendererCapability = ctx.resolveResidentExtensionSurfaceRendererCapabilityFn({
      renderer: ctx.renderer,
      renderBridgeMode,
      readbackMode: capabilityReadbackMode,
      device: resolvedDeviceResult.device,
      nativeWebGpuSurfaceConsumer: nativeSurfaceConsumer
    });
    const renderBridgePlan = ctx.resolveExtensionSurfaceRenderBridgePlanFn({
      renderBridgeMode,
      readbackMode: requestedReadbackMode,
      rendererCapability
    });
    const translationReadbackMode = renderBridgePlan.translationReadbackMode;
    ctx.scene.userData.sphResidentExtensionSurfaceRendererCapability = rendererCapability;
    ctx.scene.userData.sphResidentExtensionSurfaceRenderBridgePlan = renderBridgePlan;
    const translationStartedMs = nowMs();
    translation = await ctx.buildWebGpuMarchingCubesExtensionSurfaceRowsWebGpuFn({
      device: resolvedDeviceResult.device,
      extensionExecution: rawExtensionExecution,
      schroederSpatialSourceFamily,
      surfaceIndex,
      materialId,
      phaseId,
      opticalStateId,
      material,
      phase,
      renderKey,
      surfaceKey,
      density,
      isolation,
      sourceVoxelLinearIndex,
      fallbackNormal,
      transparencyClassId,
      depthWriteFlag,
      renderOrder,
      positionTransform,
      positionTransformResolution,
      fieldPadding,
      refEdgeM,
      positionGridBias,
      positionClampMinM: schroederSpatialSourceFamily ? null : positionClampMinM,
      positionClampMaxM: schroederSpatialSourceFamily ? null : positionClampMaxM,
      fieldGradient: extensionExecution?.fieldVolume?.scalarBuffer
        ? {
            buffer: extensionExecution.fieldVolume.scalarBuffer,
            scalarOffsetFloats: extensionExecution.fieldVolume.scalarOffsetFloats,
            rowStrideFloats: extensionExecution.fieldVolume.rowStrideFloats,
            resolution: extensionExecution.fieldVolume.resolution
          }
        : null,
      readbackMode: translationReadbackMode,
      compactSummaryReadback: false,
      translateVertexRows: !renderBridgePlan.useNativeWebGpuSurfaceConsumerBridge,
      allowExtensionDrawIndirectBuffer: renderBridgePlan.useNativeWebGpuSurfaceConsumerBridge,
      retainVertexRowsBuffer: true,
      retainDrawRowsBuffer: true,
      retainDrawIndirectRowsBuffer: true,
      waitForQueueCompletion: Boolean(waitForQueueCompletion && !resolvedDeviceResult.rendererOwnedDevice),
      onProgress(progress = {}) {
        if (!extensionSurfacePublicationIsCurrent()) return;
        ctx.markSphResidentRenderProgressFn(progress.status || 'extension-surface-draw-progress', {
          ...progress,
          currentStage: progress.stage || 'extension-surface-draw'
        });
      }
    });
    throwIfExtensionSurfaceRefreshStale();
    if (schroederSpatialSourceFamily) {
      ctx.admitSchroederNativeSurfaceTranslationFn({
        device: resolvedDeviceResult.device,
        translation,
        sourceFamily: schroederSpatialSourceFamily,
        descriptor: schroederSpatialSourceDescriptor,
        rawExecution: rawExtensionExecution
      });
    }
    if (!nativeSurfaceTemperatureRows && schroederSpatialSourceDescriptor) {
      nativeSurfaceTemperatureRows =
        ctx.encodeAndSubmitNativeSurfaceTemperatureRowsFn({
          device: resolvedDeviceResult.device,
          extensionExecution: rawExtensionExecution,
          descriptor: schroederSpatialSourceDescriptor,
          translation,
          commandBufferBatch: nativeSurfaceTemperatureCommandBufferBatch,
          label:
            `ulg-native-surface-temperature-${schroederSpatialSourceDescriptor.surfaceIndex}`
        });
    }
    if (nativeSurfaceTemperatureRows) {
      ctx.attachNativeSurfaceTemperatureRowsToTranslationFn(
        translation,
        nativeSurfaceTemperatureRows,
        {
          additionalSubmitCount:
            nativeSurfaceTemperatureRows.integrationSubmitCount ?? 1
        }
      );
    }
    const extensionSurfaceTranslationElapsedMs = Math.max(0, nowMs() - translationStartedMs);
    const surfaceVerticesExecution = translation.surfaceVertices;
    const surfaceDrawExecution = translation.surfaceDraw;
    surfaceDrawExecution.emissiveTemperatureK = Math.max(0, Number(emissiveTemperatureK) || 0);
    const renderBridgeBuildStartedMs = nowMs();
    let renderBridge = renderBridgePlan.useThreeCompactBridge
      ? ctx.createSphResidentSurfaceDrawThreeCompactBridgeFn({
        surfaceDrawExecution,
        materialProperties
      })
      : (renderBridgePlan.useThreeWebGpuSurfaceBufferBridge
        ? ctx.createSphResidentSurfaceDrawThreeWebGpuBufferBridgeFn({
          surfaceDrawExecution,
          materialProperties,
          rendererCapability
        })
        : (renderBridgePlan.useNativeWebGpuSurfaceConsumerBridge
          ? ctx.createSphResidentSurfaceDrawNativeWebGpuConsumerBridgeFn({
            surfaceDrawExecution,
            rendererCapability
          })
          : null));
    renderBridgeCandidate = renderBridge;
    const extensionSurfaceRenderBridgeBuildElapsedMs = Math.max(0, nowMs() - renderBridgeBuildStartedMs);
    const extensionSurfaceRefreshElapsedMs = Math.max(0, nowMs() - surfaceDrawRefreshStartedMs);
    const renderBridgeReady = renderBridge?.status === SPH_THREE_COMPACT_VERTEX_BRIDGE_STATUS
      || renderBridge?.status === SPH_THREE_WEBGPU_SURFACE_BUFFER_BRIDGE_STATUS
      || renderBridge?.status === SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_STATUS;
    const gpuBufferHandoff = ctx.resolveResidentSurfaceBufferHandoffFn({
      surfaceDraw: surfaceDrawExecution
    });
    const overlayPolicy = renderBridge?.overlayPolicy
      || ctx.resolveSceneResidentSurfaceDrawOverlayPolicyFn();
    const residentDrawSurfaceSummaries = Array.isArray(
      renderBridge?.drawState?.surfaces
    )
      ? renderBridge.drawState.surfaces
      : ctx.compactResidentSurfaceDrawSurfacesFn(
        surfaceDrawExecution.surfaces || [],
        8,
        ctx.getOpticalGpuTableFn()
      );
    const residentDraw = {
      schema: 'peercompute.ulg.sph-resident-surface-draw.v0',
      status: 'resident-extension-surface-draw-buffers-retained',
      source: 'webgpu-marching-cubes-extension',
      schroederSpatialSourceFamily:
        surfaceDrawExecution.schroederSpatialSourceFamily ?? null,
      schroederSpatialSourceFamilyStatus:
        surfaceDrawExecution.schroederSpatialSourceFamilyStatus ?? null,
      schroederSpatialSourceFamilyRole:
        surfaceDrawExecution.schroederSpatialSourceFamilyRole ?? null,
      schroederSpatialSourceGenerationId:
        surfaceDrawExecution.schroederSpatialSourceGenerationId ?? null,
      schroederSpatialSuccessorEpochIdentity:
        surfaceDrawExecution.schroederSpatialSuccessorEpochIdentity ?? null,
      reason: null,
      overlayPolicy,
      overlayPolicyStatus: overlayPolicy?.status ?? null,
      overlayPolicyMode: overlayPolicy?.mode ?? null,
      sourceRenderFieldSchema: null,
      sourceSurfaceVertexSchema: surfaceVerticesExecution.schema,
      surfaceDrawSchema: surfaceDrawExecution.schema,
      sourceRenderFieldBackend: null,
      sourceSurfaceVertexBackend: surfaceVerticesExecution.backend,
      surfaceDrawBackend: surfaceDrawExecution.backend,
      surfaceCount: surfaceDrawExecution.surfaceCount,
      surfaceDrawSurfaces: residentDrawSurfaceSummaries,
      activeSurfaceCount: surfaceDrawExecution.activeSurfaceCount ?? null,
      vertexCount: surfaceDrawExecution.vertexCount ?? null,
      triangleCount: surfaceDrawExecution.triangleCount ?? null,
      sourceVertexRowCount: surfaceDrawExecution.sourceVertexRowCount,
      sourceVertexCounterMode: surfaceDrawExecution.sourceVertexCounterMode ?? null,
      sourceVertexCounterBufferBound: Boolean(surfaceDrawExecution.sourceVertexCounterBufferBound),
      sourceVertexCounterBufferByteLength: surfaceDrawExecution.sourceVertexCounterBufferByteLength ?? 0,
      surfaceVertexRowsBufferRetained: Boolean(surfaceVerticesExecution.vertexRowsBufferRetained),
      surfaceVertexRowsBufferByteLength: surfaceVerticesExecution.vertexRowsBufferByteLength ?? 0,
      drawRowsBufferRetained: Boolean(surfaceDrawExecution.drawRowsBufferRetained),
      drawRowsBufferByteLength: surfaceDrawExecution.drawRowsBufferByteLength ?? 0,
      drawIndirectSchema: surfaceDrawExecution.drawIndirectSchema ?? null,
      drawIndirectRowStrideUints: surfaceDrawExecution.drawIndirectRowStrideUints ?? 0,
      drawIndirectRowsBufferRetained: Boolean(surfaceDrawExecution.drawIndirectRowsBufferRetained),
      drawIndirectRowsBufferByteLength: surfaceDrawExecution.drawIndirectRowsBufferByteLength ?? 0,
      drawAggregateIndirectRowsBufferRetained: Boolean(surfaceDrawExecution.drawAggregateIndirectRowsBufferRetained),
      drawAggregateIndirectRowsBufferByteLength: surfaceDrawExecution.drawAggregateIndirectRowsBufferByteLength ?? 0,
      compactedVertexRowsBufferRetained: Boolean(surfaceDrawExecution.compactedVertexRowsBufferRetained),
      compactedVertexRowsBufferByteLength: surfaceDrawExecution.compactedVertexRowsBufferByteLength ?? 0,
      compactPositionRowsBufferRetained: Boolean(surfaceDrawExecution.compactPositionRowsBufferRetained),
      compactPositionRowsBufferByteLength: surfaceDrawExecution.compactPositionRowsBufferByteLength ?? 0,
      compactPositionRowsBufferRowCount: surfaceDrawExecution.compactPositionRowsBufferRowCount ?? 0,
      compactPositionRowsVertexCount: surfaceDrawExecution.compactPositionRowsVertexCount ?? 0,
      compactPositionRowsStrideFloats: surfaceDrawExecution.compactPositionRowsStrideFloats ?? 0,
      compactPositionRowsStrideBytes: surfaceDrawExecution.compactPositionRowsStrideBytes ?? 0,
      compactPositionRowsFormat: surfaceDrawExecution.compactPositionRowsFormat ?? null,
      directCompactPositionDraw: Boolean(surfaceDrawExecution.directCompactPositionDraw),
      compactTemperatureRowsBufferRetained:
        Boolean(surfaceDrawExecution.compactTemperatureRowsBufferRetained),
      compactTemperatureRowsBufferByteLength:
        surfaceDrawExecution.compactTemperatureRowsBufferByteLength ?? 0,
      compactTemperatureRowsBufferRowCount:
        surfaceDrawExecution.compactTemperatureRowsBufferRowCount ?? 0,
      compactTemperatureRowsEncoding:
        surfaceDrawExecution.compactTemperatureRowsEncoding ?? null,
      compactTemperatureRowsSurfaceGenerationId:
        surfaceDrawExecution.compactTemperatureRowsSurfaceGenerationId ?? null,
      compactTemperatureRowsVolumeGenerationId:
        surfaceDrawExecution.compactTemperatureRowsVolumeGenerationId ?? null,
      compactTemperatureRowsAdditionalSubmitCount:
        surfaceDrawExecution.compactTemperatureRowsAdditionalSubmitCount ?? null,
      residentBufferLeaseLedgerStatus: translation.residentBufferLeaseLedgerStatus ?? null,
      residentBufferLeaseResourceCount: translation.residentBufferLeaseResourceCount ?? 0,
      residentBufferLeaseActiveLeaseCount: translation.residentBufferLeaseActiveLeaseCount ?? 0,
      residentBufferLeaseSummary: translation.residentBufferLeaseSummary ?? null,
      readbackMode: translation.readbackMode,
      surfaceDrawReadback: Boolean(surfaceDrawExecution.surfaceDrawReadback),
      surfaceDrawSummaryReadback: Boolean(surfaceDrawExecution.surfaceDrawSummaryReadback),
      surfaceDrawSummaryReadbackByteLength: surfaceDrawExecution.surfaceDrawSummaryReadbackByteLength ?? 0,
      surfaceDrawGpuOnlyHandoff: Boolean(surfaceDrawExecution.surfaceDrawGpuOnlyHandoff),
      surfaceDrawGpuOnlyHandoffStatus: surfaceDrawExecution.surfaceDrawGpuOnlyHandoffStatus ?? null,
      surfaceDrawGpuOnlyHandoffReason: surfaceDrawExecution.surfaceDrawGpuOnlyHandoffReason ?? null,
      surfaceDrawGpuOnlyUpperBoundVertexCount: surfaceDrawExecution.surfaceDrawGpuOnlyUpperBoundVertexCount ?? null,
      surfaceDrawGpuOnlyUpperBoundTriangleCount: surfaceDrawExecution.surfaceDrawGpuOnlyUpperBoundTriangleCount ?? null,
      surfaceDrawGpuOnlyAggregateIndirectReady: Boolean(
        surfaceDrawExecution.surfaceDrawGpuOnlyAggregateIndirectReady
      ),
      surfaceDrawGpuOnlyAggregateDrawRangeExact: Boolean(
        surfaceDrawExecution.surfaceDrawGpuOnlyAggregateDrawRangeExact
      ),
      surfaceDrawGpuOnlyDrawRangeConservative: Boolean(
        surfaceDrawExecution.surfaceDrawGpuOnlyDrawRangeConservative
      ),
      surfaceDrawGpuBufferHandoffSchema: gpuBufferHandoff.schema,
      surfaceDrawGpuBufferHandoffReady: gpuBufferHandoff.ready,
      surfaceDrawGpuBufferHandoffStatus: gpuBufferHandoff.status,
      surfaceDrawGpuBufferHandoffReason: gpuBufferHandoff.reason,
      surfaceDrawGpuBufferHandoffKind: gpuBufferHandoff.handoffKind,
      surfaceDrawGpuBufferHandoffInputSchema:
        gpuBufferHandoff.directConsumerInputSchema,
      surfaceDrawGpuBufferHandoffRequiresSurfaceExtraction:
        gpuBufferHandoff.requiresSurfaceExtraction,
      surfaceDrawGpuBufferHandoffReadbackMode: gpuBufferHandoff.readbackMode,
      surfaceDrawGpuBufferHandoffNoFullReadback: gpuBufferHandoff.noFullReadback,
      surfaceDrawGpuBufferHandoffNoSummaryReadback: gpuBufferHandoff.noSummaryReadback,
      surfaceDrawGpuBufferHandoffSurfaceExtractionInputKind: gpuBufferHandoff.surfaceExtractionInputKind,
      surfaceDrawGpuBufferHandoffSurfaceExtractionInputLayout: gpuBufferHandoff.surfaceExtractionInputLayout,
      surfaceDrawGpuBufferHandoffSurfaceExtractionConsumerKind: gpuBufferHandoff.surfaceExtractionConsumerKind,
      surfaceDrawGpuBufferHandoffSurfaceExtractionRequiredAdapter:
        gpuBufferHandoff.surfaceExtractionRequiredAdapter,
      surfaceDrawGpuBufferHandoffSurfaceExtractionBridgeStatus:
        gpuBufferHandoff.surfaceExtractionBridgeStatus,
      surfaceDrawGpuBufferHandoffSurfaceExtractionBridgeReason:
        gpuBufferHandoff.surfaceExtractionBridgeReason,
      surfaceDrawGpuBufferHandoffUpperBoundVertexCount: gpuBufferHandoff.upperBoundVertexCount,
      surfaceDrawGpuBufferHandoffUpperBoundTriangleCount: gpuBufferHandoff.upperBoundTriangleCount,
      surfaceDrawGpuBufferHandoffConservativeDrawRange: gpuBufferHandoff.conservativeDrawRange,
      fullSurfaceDrawReadback: Boolean(surfaceDrawExecution.fullSurfaceDrawReadback),
      compactionMode: surfaceDrawExecution.compactionMode,
      requestedVisibleRendererBridge: renderBridgeMode,
      effectiveVisibleRendererBridge: renderBridgePlan.effectiveRenderBridgeMode,
      visibleRendererBridgeFallbackReason: renderBridgePlan.fallbackReason,
      renderFieldBufferMode: 'not-used-extension-surface',
      surfaceVertexBufferMode: 'retained-extension-surface-vertex-buffer',
      surfaceDrawBufferMode: renderBridgePlan.useThreeCompactBridge
        ? 'three-compact-extension-surface-geometry-readback'
        : 'retained-extension-surface-draw-buffers',
      surfaceDrawInputBuffersReleased: true,
      renderBridgePlanSchema: renderBridgePlan.schema,
      renderBridgePlanStatus: renderBridgePlan.status,
      renderBridgePlanRequestedReadbackMode: renderBridgePlan.requestedReadbackMode,
      renderBridgePlanTranslationReadbackMode: renderBridgePlan.translationReadbackMode,
      renderBridgePlanEffectiveMode: renderBridgePlan.effectiveRenderBridgeMode,
      renderBridgePlanRetainResidentSurfaceBufferHandoff: renderBridgePlan.retainResidentSurfaceBufferHandoff,
      renderBridgePlanUseNativeWebGpuSurfaceConsumer:
        Boolean(renderBridgePlan.useNativeWebGpuSurfaceConsumerBridge),
      renderBridgePlanHandoffReason: renderBridgePlan.handoffReason,
      renderBridgePlanFallbackThreeCompact: renderBridgePlan.fallbackThreeCompactBridge,
      renderBridgePlanFallbackReason: renderBridgePlan.fallbackReason,
      renderBridgeCapabilitySchema: rendererCapability.schema,
      renderBridgeCapabilityStatus: rendererCapability.status,
      renderBridgeCapabilityReason: rendererCapability.reason,
      renderBridgeRendererBackend: rendererCapability.rendererBackend,
      renderBridgeBackendBufferBindingAvailable: rendererCapability.backendBufferBindingAvailable,
      renderBridgeSameDeviceGpuBufferGeometrySupported: rendererCapability.sameDeviceGpuBufferGeometrySupported,
      renderBridgeVisibleNoReadbackSupported: rendererCapability.visibleNoReadbackSupported,
      renderBridgeRequestedThreeCompactReadbackBridge: rendererCapability.requestedThreeCompactReadbackBridge,
      visibleRendererBridge: renderBridgeReady
        ? renderBridge.rendererBridge
        : SPH_EXTENSION_RESIDENT_SURFACE_BUFFER_HANDOFF_MODE,
      visibleRenderSource: renderBridgeReady
        ? renderBridge.visibleRenderSource
        : 'webgpu-marching-cubes-extension-same-device-surface',
      renderBridgeSchema: 'peercompute.ulg.sph-resident-surface-draw-render-bridge.v0',
      renderBridgeStatus: renderBridgeReady
        ? renderBridge.status
        : 'extension-surface-buffers-retained-no-overlay',
      renderBridgeReason: renderBridgeReady
        ? renderBridge.reason
        : (renderBridgePlan.useThreeCompactBridge
          ? (renderBridge?.reason || 'extension surface rows were not available for the Three compact bridge')
          : (rendererCapability.reason || 'extension surface buffers are resident; renderer bridge not bound in this no-overlay path')),
      renderBridgeFrameCount: renderBridge?.frameCount ?? 0,
      renderBridgeLastRenderStatus: renderBridge?.lastRenderStatus ?? null,
      renderBridgeReused: Boolean(renderBridge?.threeRenderBridgeReused),
      renderBridgeUpdateCount: renderBridge?.updateCount ?? 0,
      renderBridgeNativeSurfaceReuseStatus:
        renderBridge?.nativeSurfaceRenderBridgeReuseStatus ?? null,
      renderBridgeEngineIntegration: renderBridgeReady
        ? (renderBridge.rendererBridge === SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE
          ? 'native-webgpu-engine-main-canvas-no-overlay'
          : (renderBridge.rendererBridge === SPH_THREE_WEBGPU_SURFACE_BUFFER_BRIDGE_MODE
          ? 'three-webgpu-renderer-owned-scene-object-external-buffer'
          : 'three-renderer-owned-scene-object-no-overlay'))
        : 'three-renderer-owned-scene-state-no-overlay',
      renderBridgeExternalGpuBufferGeometry: Boolean(renderBridge?.externalGpuBufferGeometry),
      renderBridgeExternalGpuBufferByteLength: renderBridge?.externalGpuBufferByteLength ?? 0,
      renderBridgeExternalGpuBufferInputLayout: renderBridge?.externalGpuBufferInputLayout ?? null,
      renderBridgeExternalGpuBufferVertexRowStrideFloats:
        renderBridge?.externalGpuBufferVertexRowStrideFloats ?? 0,
      renderBridgeCompactPositionDirectInput: Boolean(renderBridge?.compactPositionDirectInput),
      renderBridgeCompactPositionDirectInputByteLength:
        renderBridge?.compactPositionDirectInputByteLength ?? 0,
      renderBridgeCompactPositionDirectInputVertexCount:
        renderBridge?.compactPositionDirectInputVertexCount ?? 0,
      renderBridgeNativeWebGpuSurfaceConsumer: Boolean(renderBridge?.nativeWebGpuSurfaceConsumer),
      renderBridgeNativeWebGpuSurfaceConsumerEngineIntegration:
        renderBridge?.nativeWebGpuSurfaceConsumerEngineIntegration ?? null,
      renderBridgeNativeWebGpuSurfaceConsumerRuntimeValidated:
        Boolean(renderBridge?.nativeWebGpuSurfaceConsumerRuntimeValidated),
      renderBridgeNativeWebGpuSurfaceConsumerPixelValidationStatus:
        renderBridge?.nativeWebGpuSurfaceConsumerPixelValidationStatus ?? null,
      renderBridgeNativeWebGpuSurfaceConsumerOffscreenValidationStatus:
        renderBridge?.nativeWebGpuSurfaceConsumerOffscreenValidationStatus ?? null,
      renderBridgeReadbackSmokeValidationStatus: renderBridge?.readbackSmokeValidationStatus ?? null,
      renderBridgeReadbackSmokeValidationReason: renderBridge?.readbackSmokeValidationReason ?? null,
      renderBridgeReadbackSmokeValidationSample: Array.isArray(renderBridge?.readbackSmokeValidationSample)
        ? [...renderBridge.readbackSmokeValidationSample]
        : null,
      renderBridgeReadbackSmokeValidationAttemptCount:
        renderBridge?.readbackSmokeValidationAttemptCount ?? null,
      renderBridgeOffscreenValidationStatus: renderBridge?.offscreenValidationStatus ?? null,
      renderBridgeOffscreenValidationReason: renderBridge?.offscreenValidationReason ?? null,
      renderBridgeOffscreenValidationSample: Array.isArray(renderBridge?.offscreenValidationSample)
        ? [...renderBridge.offscreenValidationSample]
        : null,
      renderBridgeOffscreenValidationNonzeroPixelCount:
        renderBridge?.offscreenValidationNonzeroPixelCount ?? null,
      renderBridgeOffscreenValidationPixelCount: renderBridge?.offscreenValidationPixelCount ?? null,
      renderBridgeOffscreenValidationWidth: renderBridge?.offscreenValidationWidth ?? null,
      renderBridgeOffscreenValidationHeight: renderBridge?.offscreenValidationHeight ?? null,
      renderBridgeOffscreenValidationAttemptCount: renderBridge?.offscreenValidationAttemptCount ?? null,
      renderBridgeThreeMeshCount: renderBridge?.threeMeshCount ?? 0,
      renderBridgeThreeGeometryByteLength: renderBridge?.threeGeometryByteLength ?? 0,
      renderBridgeDrawOrderingPolicy: renderBridge?.drawOrderingPolicy ?? null,
      renderBridgeDrawOrderCount: renderBridge?.drawOrderCount ?? 0,
      renderBridgeDrawOrderSurfaceIndices: [...(renderBridge?.drawOrderSurfaceIndices || [])],
      renderBridgeDrawOrderIndirectOffsets: [...(renderBridge?.drawOrderIndirectOffsets || [])],
      renderBridgeCanvasWidth: renderBridge?.lastCanvasWidth ?? null,
      renderBridgeCanvasHeight: renderBridge?.lastCanvasHeight ?? null,
      renderBridgeCanvasCssWidth: renderBridge?.lastCanvasCssWidth ?? null,
      renderBridgeCanvasCssHeight: renderBridge?.lastCanvasCssHeight ?? null,
      renderBridgeCanvasClientWidth: renderBridge?.lastCanvasClientWidth ?? null,
      renderBridgeCanvasClientHeight: renderBridge?.lastCanvasClientHeight ?? null,
      renderBridgeDevicePixelRatio: renderBridge?.lastDevicePixelRatio ?? null,
      renderBridgeCanvasResizePixelRatio: renderBridge?.lastCanvasResizePixelRatio ?? null,
      renderBridgeConfiguredCanvasWidth: renderBridge?.configuredCanvasWidth ?? null,
      renderBridgeConfiguredCanvasHeight: renderBridge?.configuredCanvasHeight ?? null,
      renderBridgeContextConfigureCount: renderBridge?.contextConfigureCount ?? null,
      renderBridgeLastContextConfigureReason: renderBridge?.lastContextConfigureReason ?? null,
      renderBridgeLastNativeContextReconfigured: renderBridge?.lastNativeContextReconfigured ?? null,
      renderBridgeDeviceLost: Boolean(renderBridge?.deviceLost),
      renderBridgeDeviceLostReason: renderBridge?.deviceLostReason ?? null,
      renderBridgeDeviceLostInfo: renderBridge?.deviceLostInfo ?? null,
      renderBridgeLastDrawOrderCount: renderBridge?.lastDrawOrderCount ?? null,
      renderBridgePrimarySurfaceIndex: renderBridge?.primarySurfaceIndex ?? null,
      renderBridgePrimaryBoundsCenterM: renderBridge?.primarySurfaceBoundsCenterM ?? null,
      renderBridgePrimaryBoundsRadiusM: renderBridge?.primarySurfaceBoundsRadiusM ?? null,
      renderBridgePrimaryBoundsClipCenter: renderBridge?.primarySurfaceBoundsClipCenter ?? null,
      renderBridgePrimaryBoundsClipW: renderBridge?.primarySurfaceBoundsClipW ?? null,
      renderBridgePrimaryBoundsNdcCenter: renderBridge?.primarySurfaceBoundsNdcCenter ?? null,
      renderBridgePrimaryBoundsInFront: renderBridge?.primarySurfaceBoundsInFront ?? null,
      renderBridgePrimaryBoundsCenterInsideClip: renderBridge?.primarySurfaceBoundsCenterInsideClip ?? null,
      renderBridgePrimaryBoundsMaybeVisible: renderBridge?.primarySurfaceBoundsMaybeVisible ?? null,
      renderBridgeDepthPolicy: renderBridge?.depthPolicy ?? null,
      renderBridgeDepthAttachmentFormat: renderBridge?.depthAttachmentFormat ?? null,
      renderBridgeDepthAttachmentReady: Boolean(renderBridge?.depthAttachmentReady),
      renderBridgeTransparencyCompositeMode: renderBridge?.lastTransparentCompositeMode
        || renderBridge?.transparencyCompositeMode
        || null,
      renderBridgeOitAccumFormat: renderBridge?.oitAccumFormat ?? null,
      renderBridgeOitRevealFormat: renderBridge?.oitRevealFormat ?? null,
      renderBridgeOitTargetsReady: Boolean(renderBridge?.oitTargetsReady),
      renderBridgeLastOpaqueDrawCount: renderBridge?.lastOpaqueDrawCount ?? 0,
      renderBridgeLastTransparentDrawCount: renderBridge?.lastTransparentDrawCount ?? 0,
      renderBridgeNativeSurfaceDebugMode: renderBridge?.lastNativeSurfaceDebugMode
        || renderBridge?.nativeSurfaceDebugMode
        || 'none',
      renderBridgeNativeSurfaceDebugStatus: renderBridge?.lastNativeSurfaceDebugStatus ?? null,
      renderBridgeNativeSurfaceDebugSkippedDrawCount:
        renderBridge?.lastNativeSurfaceDebugSkippedDrawCount ?? null,
      renderBridgeNativeSurfaceDebugClearValue: renderBridge?.lastNativeSurfaceDebugClearValue ?? null,
      renderBridgeNativeSurfaceDeferredResourceReleaseStatus:
        renderBridge?.nativeSurfaceDeferredResourceReleaseStatus ?? null,
      renderBridgeNativeSurfaceDeferredResourceReleaseReason:
        renderBridge?.nativeSurfaceDeferredResourceReleaseReason ?? null,
      renderBridgeNativeSurfaceDeferredResourceReleasePending:
        renderBridge?.nativeSurfaceDeferredResourceReleasePending ?? 0,
      renderBridgeOpticalRenderSource: renderBridge?.opticalRenderSource ?? null,
      renderBridgeOpticalRecordCount: renderBridge?.opticalRecordCount ?? 0,
      renderBridgeOpticalRecordStrideFloats: renderBridge?.opticalRecordStrideFloats ?? 0,
      renderBridgeOpticalSpectralSampleCount: renderBridge?.opticalSpectralSampleCount ?? 0,
      renderBridgeOpticalSpectralSampleStrideFloats: renderBridge?.opticalSpectralSampleStrideFloats ?? 0,
      renderBridgeTemporalSwapPolicy: renderBridge?.temporalSwapPolicy ?? null,
      renderBridgeRetainedPreviousOverlay: Boolean(renderBridge?.retainedPreviousOverlay),
      extensionSurfaceAdapterExecutionStatus: wrappedExtensionExecution?.status ?? null,
      extensionSurfaceRawExecutionStatus: rawExtensionExecution?.status ?? null,
      extensionSurfaceRawVertexCount: rawExtensionExecution?.result?.vertexCount ?? null,
      extensionSurfacePositionTransformStatus: translation.positionTransformStatus ?? null,
      extensionSurfacePositionTransform: translation.positionTransform ?? null,
      extensionSurfaceTranslationPipelineCacheStatus:
        translation.translationPipelineCacheStatus
        ?? surfaceDrawExecution.translationPipelineCacheStatus
        ?? surfaceVerticesExecution.translationPipelineCacheStatus
        ?? null,
      extensionSurfaceTranslationPipelineCreated:
        translation.translationPipelineCreated
        ?? surfaceDrawExecution.translationPipelineCreated
        ?? surfaceVerticesExecution.translationPipelineCreated
        ?? null,
      extensionSurfaceTranslationBindGroupCreated:
        translation.translationBindGroupCreated
        ?? surfaceDrawExecution.translationBindGroupCreated
        ?? surfaceVerticesExecution.translationBindGroupCreated
        ?? null,
      extensionSurfaceTranslationCommandEncoderCreated:
        translation.translationCommandEncoderCreated
        ?? surfaceDrawExecution.translationCommandEncoderCreated
        ?? surfaceVerticesExecution.translationCommandEncoderCreated
        ?? null,
      extensionSurfaceTranslationWorkgroupCountX:
        translation.translationWorkgroupCountX
        ?? surfaceDrawExecution.translationWorkgroupCountX
        ?? surfaceVerticesExecution.translationWorkgroupCountX
        ?? null,
      extensionSurfaceTranslationSubmissionObserved:
        translation.translationSubmissionObserved
        ?? surfaceDrawExecution.translationSubmissionObserved
        ?? surfaceVerticesExecution.translationSubmissionObserved
        ?? null,
      extensionSurfaceDirectCompactPositionDrawIndirectSource:
        translation.directCompactPositionDrawIndirectSource
        ?? surfaceDrawExecution.directCompactPositionDrawIndirectSource
        ?? surfaceVerticesExecution.directCompactPositionDrawIndirectSource
        ?? null,
      extensionSurfaceDrawIndirectRowsOwnership:
        translation.drawIndirectRowsOwnership
        ?? surfaceDrawExecution.drawIndirectRowsOwnership
        ?? surfaceVerticesExecution.drawIndirectRowsOwnership
        ?? null,
      extensionSurfaceDrawIndirectBufferRetained:
        translation.extensionDrawIndirectBufferRetained
        ?? surfaceDrawExecution.extensionDrawIndirectBufferRetained
        ?? surfaceVerticesExecution.extensionDrawIndirectBufferRetained
        ?? null,
      extensionSurfaceDrawIndirectBufferByteLength:
        translation.extensionDrawIndirectBufferByteLength
        ?? surfaceDrawExecution.extensionDrawIndirectBufferByteLength
        ?? surfaceVerticesExecution.extensionDrawIndirectBufferByteLength
        ?? null,
      extensionSurfaceQueueCompletionStatus:
        translation.queueCompletionStatus
        ?? surfaceDrawExecution.queueCompletionStatus
        ?? surfaceVerticesExecution.queueCompletionStatus
        ?? null,
      extensionSurfaceQueueCompletionMethod:
        translation.queueCompletionMethod
        ?? surfaceDrawExecution.queueCompletionMethod
        ?? surfaceVerticesExecution.queueCompletionMethod
        ?? null,
      extensionSurfaceHotLoopGpuTranslationRequired:
        translation.hotLoopGpuTranslationRequired
        ?? surfaceDrawExecution.hotLoopGpuTranslationRequired
        ?? surfaceVerticesExecution.hotLoopGpuTranslationRequired
        ?? null,
      extensionSurfaceVertexRowsBufferClearStatus:
        translation.vertexRowsBufferClearStatus
        ?? surfaceDrawExecution.vertexRowsBufferClearStatus
        ?? surfaceVerticesExecution.vertexRowsBufferClearStatus
        ?? null,
      extensionSurfaceTranslationElapsedMs,
      extensionSurfaceRenderBridgeBuildElapsedMs,
      extensionSurfaceRefreshElapsedMs,
      extensionSurfaceTranslation: translation,
      extensionSurfaceResult,
      surfaceVertices: surfaceVerticesExecution,
      surfaceDraw: surfaceDrawExecution,
      scientificValidation: false,
      sphValidation: false,
      surfaceExtractionValidation: false,
      fullPhysicsValidation: false
    };
    const visibleConsumerRendererCapability =
      renderBridge?.rendererBridge === SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE
        ? ctx.resolveSphNativeWebGpuSurfaceVisibleConsumerCapabilityFn({
          bridge: renderBridge,
          surfaceDraw: residentDraw,
          rendererCapability
        })
        : rendererCapability;
    const visibleGpuConsumer = ctx.resolveResidentSurfaceVisibleGpuConsumerFn({
      handoff: gpuBufferHandoff,
      rendererCapability: visibleConsumerRendererCapability,
      renderBridgeMode: residentDraw.visibleRendererBridge,
      renderBridgeStatus: residentDraw.renderBridgeStatus,
      pixelValidationStatus: renderBridge?.pixelValidationStatus ?? 'not-run'
    });
    ctx.assignResidentSurfaceVisibleGpuConsumerFn(residentDraw, visibleGpuConsumer);
    if (deferSceneCommit) {
      if (
        !renderBridgeReady
        || renderBridge?.rendererBridge
          !== SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE
      ) {
        throw new TypeError(
          'deferred native surface commit requires a ready native WebGPU bridge candidate'
        );
      }
      ctx.stageSphResidentSurfaceDrawCandidateFn(residentDraw, {
        device: resolvedDeviceResult.device,
        renderBridgeCandidate,
        previousResidentSurfaceDraw,
        previousResidentRenderBridge,
        surfaceDrawExecution,
        surfaceVerticesExecution,
        translation,
        nativeSurfaceTemperatureRows,
        extensionSurfaceResult,
        visibleConsumerRendererCapability,
        visibleGpuConsumer
      });
      ctx.markSphResidentRenderProgressFn(
        'extension-surface-draw-composite-staged',
        {
          stage: 'extension-surface-draw',
          surfaceCount: residentDraw.surfaceCount,
          sourceVertexRowCount: residentDraw.sourceVertexRowCount
        }
      );
      return residentDraw;
    }
    const proxyDrawSourceForReselect = ctx.scene.userData.schroederRenderProxyDrawSource || null;
    if (proxyDrawSourceForReselect) {
      const reselectedProxyBackend = ctx.resolveSchroederRenderProxyBackendSelectionFn({
        drawSource: proxyDrawSourceForReselect,
        rendererCapability: visibleConsumerRendererCapability,
        renderBridgeMode: residentDraw.visibleRendererBridge,
        renderBridgeStatus: residentDraw.renderBridgeStatus,
        pixelValidationStatus: renderBridge?.pixelValidationStatus ?? 'not-run',
        backendPreference: ctx.scene.userData.sphSchroederRenderProxyOverlayEnabled === true
          ? 'auto'
          : 'disabled',
        source: 'resident-extension-surface-draw-refresh'
      });
      ctx.scene.userData.schroederRenderProxyBackendSelection = reselectedProxyBackend;
      if (ctx.renderer?.userData) {
        ctx.renderer.userData.schroederRenderProxyBackendSelection = reselectedProxyBackend;
      }
    }
    if (
      renderBridgeReady
      && renderBridge?.rendererBridge === SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE
    ) {
      renderBridge = ctx.commitSphNativeSurfaceRenderBridgeCandidateFn(renderBridge);
      renderBridgeCandidate = null;
      ctx.installSphNativeWebGpuSurfaceResourceOwnerFn(renderBridge, {
        surfaceDraw: residentDraw,
        surfaceDrawExecution,
        surfaceVerticesExecution,
        translation,
        extensionSurfaceResult
      });
    } else if (renderBridgeReady) {
      renderBridge = ctx.commitSphNativeSurfaceRenderBridgeCandidateFn(renderBridge);
      renderBridgeCandidate = null;
    } else {
      ctx.discardSphNativeSurfaceRenderBridgeCandidateFn(
        renderBridgeCandidate,
        'extension-surface-render-bridge-candidate-not-ready'
      );
      renderBridgeCandidate = null;
    }
    ctx.setResidentSurfaceDrawFn(residentDraw);
    ctx.scene.userData.sphResidentSurfaceDraw = residentDraw;
    if (!renderBridgeReady) {
      ctx.setResidentSurfaceDrawRenderBridgeFn(null);
      ctx.scene.userData.sphResidentSurfaceDrawRenderBridge = null;
    } else if (renderBridge?.rendererBridge === SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE) {
      ctx.renderSphResidentSurfaceDrawOverlayFn({
        reason: 'native-webgpu-surface-consumer-resident-draw-ready'
      });
      ctx.refreshSphNativeWebGpuSurfaceVisibleConsumerFromBridgeFn(renderBridge);
    }
    ctx.releasePreviousSphResidentSurfaceDrawResourcesFn(
      previousResidentSurfaceDraw,
      previousResidentRenderBridge
    );
    ctx.markSphResidentRenderProgressFn('extension-surface-draw-translation-complete', {
      stage: 'extension-surface-draw',
      surfaceCount: residentDraw.surfaceCount,
      sourceVertexRowCount: residentDraw.sourceVertexRowCount,
      drawRowsBufferRetained: residentDraw.drawRowsBufferRetained,
      drawIndirectRowsBufferRetained: residentDraw.drawIndirectRowsBufferRetained,
      compactedVertexRowsBufferRetained: residentDraw.compactedVertexRowsBufferRetained,
      compactPositionRowsBufferRetained: residentDraw.compactPositionRowsBufferRetained,
      directCompactPositionDraw: residentDraw.directCompactPositionDraw,
      renderBridgePlanStatus: residentDraw.renderBridgePlanStatus,
      renderBridgePlanEffectiveMode: residentDraw.renderBridgePlanEffectiveMode,
      renderBridgePlanFallbackThreeCompact: residentDraw.renderBridgePlanFallbackThreeCompact,
      renderBridgePlanFallbackReason: residentDraw.renderBridgePlanFallbackReason,
      translationElapsedMs: residentDraw.extensionSurfaceTranslationElapsedMs,
      renderBridgeBuildElapsedMs: residentDraw.extensionSurfaceRenderBridgeBuildElapsedMs,
      refreshElapsedMs: residentDraw.extensionSurfaceRefreshElapsedMs,
      translationReadbackMode: residentDraw.readbackMode
    });
    return residentDraw;
  } catch (error) {
    ctx.discardSphNativeSurfaceRenderBridgeCandidateFn(
      renderBridgeCandidate,
      'extension-surface-draw-error-cleanup'
    );
    ctx.releaseUncommittedNativeSurfaceResourcesFn({
      device: resolvedDeviceResult.device,
      translation,
      nativeSurfaceTemperatureRows,
      extensionSurfaceResult,
      reason: 'extension-surface-draw-error-cleanup'
    });
    const unavailable = ctx.residentSurfaceDrawUnavailableFn(
      error instanceof Error ? error.message : String(error),
      { overlayPolicy: ctx.resolveSceneResidentSurfaceDrawOverlayPolicyFn() }
    );
    const stale = error?.code === 'ERR_RESIDENT_RENDER_REFRESH_STALE'
      || !extensionSurfacePublicationIsCurrent();
    unavailable.status = stale
      ? 'resident-surface-draw-refresh-stale'
      : 'resident-surface-draw-unavailable';
    unavailable.stale = stale;
    unavailable.candidateStatus = stale
      ? 'resident-extension-surface-draw-stale'
      : 'resident-extension-surface-draw-error';
    unavailable.visibleRendererBridge = SPH_EXTENSION_RESIDENT_SURFACE_BUFFER_HANDOFF_MODE;
    unavailable.visibleRenderSource = 'webgpu-marching-cubes-extension-error';
    if (!stale) {
      ctx.markSphResidentRenderProgressFn('extension-surface-draw-translation-error', {
        stage: 'extension-surface-draw',
        reason: unavailable.reason
      });
    }
    return unavailable;
  }
}

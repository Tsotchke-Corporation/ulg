import {
  decodeOpticalGpuLookupOutputRows,
  requestOpticalGpuDevice,
  runOpticalGpuLookupWithOptionalWebGpu
} from '../runtime/material/opticalGpuBuffers.js';
import {
  addResidentBufferLease,
  createResidentBufferLeaseLedger,
  destroyResidentBufferWithLease,
  registerResidentBufferResource,
  releaseResidentBufferLease,
  summarizeResidentBufferLeaseLedger
} from '../runtime/residentBufferLease.js';
import {
  mlsMpmGpuParticleUploadMatchesDevice,
  sphGpuParticleUploadMatchesDevice
} from '../runtime/sph/sphGpuBuffers.js';
import {
  tagWebGpuBufferDevice,
  webGpuBufferDevice,
  webGpuDeviceId
} from '../runtime/sph/sphGpuDeviceIdentity.js';
import {
  applyPressureInterfaceForceRowsConsumerQueueEvidence
} from './sphSceneForegroundValidationRunner.js';

export function applyOpticalGpuRowToDrawTargetRecord(ctx, target, row, descriptor, backend) {
  if (!target || !descriptor) return null;
  const renderAlpha = ctx.renderAlphaFromOpticalResponse(row, descriptor);
  for (const material of ctx.materialListOf(target.material)) {
    if (material.color?.setRGB) {
      material.color.setRGB(
        ctx.clamp(row.baseColorLinear[0], 0, 1),
        ctx.clamp(row.baseColorLinear[1], 0, 1),
        ctx.clamp(row.baseColorLinear[2], 0, 1),
        ctx.Three.LinearSRGBColorSpace
      );
    }
    material.opacity = renderAlpha;
    material.transparent = renderAlpha < 0.999;
    material.depthWrite = ctx.renderDepthWriteFromOpticalResponse(row, descriptor);
    if ('metalness' in material) material.metalness = ctx.clamp(row.metalness, 0, 1);
    if ('roughness' in material) material.roughness = ctx.clamp(row.roughness, 0, 1);
    if ('transmission' in material) material.transmission = ctx.clamp(row.transmission, 0, 1);
    if ('ior' in material) material.ior = Math.max(1, row.ior || 1);
    if ('vertexColors' in material) {
      material.vertexColors = target.userData?.renderMode === ctx.SPH_THREE_RENDER_ROW_SPHERES_BRIDGE_MODE
        ? false
        : row.vertexColorPolicyId === 2;
    }
    material.userData.optical = {
      ...(material.userData.optical || {}),
      ...row,
      source: 'optical-gpu-lookup-output-row'
    };
    material.userData.opticalGpuLookupRow = { ...row };
    material.needsUpdate = true;
  }
  const ordering = ctx.applySurfaceRenderOrdering(target, row, descriptor);
  const primaryMaterial = ctx.materialListOf(target.material)[0] || null;
  if (target.userData?.renderMode === ctx.SPH_THREE_RENDER_ROW_SPHERES_BRIDGE_MODE) {
    ctx.stabilizeRenderRowSphereBridgeMaterial(primaryMaterial, { descriptor });
  } else {
    ctx.stabilizeSurfaceMeshMaterialForRenderer(primaryMaterial, {
      descriptor,
      rendererMaterialPolicy: ctx.resolveSceneSurfaceMaterialRenderPolicy(),
      bridgeMode: target.userData?.renderMode || null
    });
  }
  target.userData.surfaceKey = target.userData.surfaceKey || descriptor.surfaceKey;
  target.userData.materialKey = target.userData.materialKey || descriptor.material;
  target.userData.renderKey = target.userData.renderKey || descriptor.renderKey;
  target.userData.phase = target.userData.phase || descriptor.phase;
  target.userData.optical = primaryMaterial?.userData?.optical || { ...row };
  target.userData.opticalGpuLookupOutput = { ...row, renderAlpha };
  target.userData.opticalGpuExecutionBackend = backend;
  return { target, row, ordering };
}

export function applyOpticalGpuLookupExecutionRecord(ctx, execution, lookupState = ctx.opticalGpuLookup, {
  targetSignature = ctx.currentOpticalGpuDrawTargetSignature()
} = {}) {
  if (!execution?.outputs) return [];
  const rows = decodeOpticalGpuLookupOutputRows(execution, lookupState.lookup);
  const applied = [];
  for (const row of rows) {
    const surfaceKey = lookupState.surfaceKeys?.[row.queryIndex];
    if (row.status === 255 || row.recordIndex < 0) continue;
    const targets = ctx.collectOpticalGpuDrawTargetsForRow(row, surfaceKey);
    for (const target of targets) {
      const descriptor = ctx.opticalGpuDrawDescriptorForNode(target, row);
      const application = ctx.applyOpticalGpuRowToDrawTarget(target, row, descriptor, execution.backend);
      if (application) applied.push({ surfaceKey, ...application });
    }
  }
  ctx.scene.userData.opticalGpuLookupDrawState = {
    schema: 'peercompute.ulg.optical-gpu-draw-state.v0',
    sourceExecutionSchema: execution.schema,
    sourceExecutionSignature: execution.signature || null,
    backend: execution.backend,
    appliedCount: applied.length,
    targetSignature,
    targetCount: targetSignature === 'no-optical-gpu-draw-targets'
      ? 0
      : targetSignature.split('|').length,
    rows,
    scientificValidation: false,
    fullPhysicsValidation: false
  };
  return applied;
}

export function requestCachedOpticalGpuDeviceRecord(ctx, ref = ctx.navigatorRef) {
  const rendererDeviceResult = ctx.admitSphSceneWebGpuDeviceResult(
    ctx.rendererOwnedWebGpuDeviceResult() || ctx.nativeWebGpuSurfaceConsumerDeviceResult()
  );
  if (rendererDeviceResult?.device) return Promise.resolve(rendererDeviceResult);
  if (
    ctx.renderer?.isWebGPURenderer
    && ctx.renderer.userData?.sphWebGpuPresentationEnabled !== false
    && !ctx.rendererReady
    && ctx.rendererInitPromise
  ) {
    return ctx.rendererInitPromise.then(() => {
      const readyRendererDeviceResult = ctx.admitSphSceneWebGpuDeviceResult(
        ctx.rendererOwnedWebGpuDeviceResult()
      );
      if (readyRendererDeviceResult?.device) return readyRendererDeviceResult;
      return ctx.requestCachedOpticalGpuDevice(ref);
    });
  }
  if (!ctx.opticalGpuDeviceResultPromise) {
    const requestPromise = requestOpticalGpuDevice(ref, {
      timestampProfilingRequested: ctx.enableResidentGpuTimestampProfiling
    }).then((requestedResult) => {
      const result = ctx.admitSphSceneWebGpuDeviceResult(requestedResult);
      result.rendererBackend = ctx.rendererBackendName();
      result.rendererOwnedDevice = false;
      result.rendererOwnedResidentDevicePolicy = ctx.scene.userData.sphThreeWebGpuRendererOwnedResidentDevicePolicy
        || ctx.resolveThreeWebGpuRendererOwnedResidentDevicePolicy({
          renderer: ctx.renderer,
          requested: ctx.enableThreeWebGpuResidentDevice,
          unsafeDiagnosticOverride: ctx.renderer.userData?.sphWebGpuPresentationUnsafeDiagnosticOverride
        });
      if (!result.device) {
        ctx.clearCachedOpticalGpuDeviceResult({ requestPromise });
        result.transientDeviceUnavailable = result.reason === 'requestAdapter returned null';
        return result;
      }
      if (ctx.opticalGpuDeviceResultPromise === requestPromise) {
        ctx.opticalGpuDeviceResultDevice = result.device;
      }
      if (result.device?.lost?.then) {
        result.device.lost.finally(() => {
          ctx.clearCachedOpticalGpuDeviceResult({
            device: result.device,
            requestPromise
          });
        }).catch(() => {});
      }
      if (ctx.useNativeWebGpuRenderer && result.device && !result.mapSmokePromise) {
        result.mapSmokePromise = ctx.runResidentWebGpuDeviceMapSmoke(result.device, {
          source: 'cached-resident-webgpu-device'
        });
        result.textureReadbackSmokePromise = Promise.resolve(result.mapSmokePromise)
          .then(() => ctx.runResidentWebGpuDeviceTextureReadbackSmoke(result.device, {
            source: 'cached-resident-webgpu-device'
          }));
      }
      return result;
    }).catch((error) => {
      ctx.clearCachedOpticalGpuDeviceResult({ requestPromise });
      return {
        status: 'webgpu-error-fallback',
        reason: error instanceof Error ? error.message : String(error),
        device: null,
        rendererBackend: ctx.rendererBackendName(),
        rendererOwnedDevice: false,
        rendererOwnedResidentDevicePolicy: ctx.scene.userData.sphThreeWebGpuRendererOwnedResidentDevicePolicy
          || ctx.resolveThreeWebGpuRendererOwnedResidentDevicePolicy({
            renderer: ctx.renderer,
            requested: ctx.enableThreeWebGpuResidentDevice,
            unsafeDiagnosticOverride: ctx.renderer.userData?.sphWebGpuPresentationUnsafeDiagnosticOverride
          })
      };
    });
    ctx.opticalGpuDeviceResultPromise = requestPromise;
  }
  return ctx.opticalGpuDeviceResultPromise;
}

export async function refreshOpticalGpuLookupRecord(ctx, {
  preferWebGpu = ctx.preferWebGpuOpticalLookup,
  force = false,
  skipWhenNoDrawTargets = false,
  skipForWorkerOwnedParticleStatePresentation = false,
  navigatorRef: overrideNavigatorRef = ctx.navigatorRef,
  device = null,
  deviceResult = null,
  parityTolerance = 1e-6,
  webGpuRunner = undefined,
  publicationGuard = null
} = {}) {
  const opticalLookupPublicationIsCurrent = () => {
    if (typeof publicationGuard !== 'function') return true;
    try {
      return publicationGuard() === true;
    } catch {
      return false;
    }
  };
  const generation = ctx.opticalGpuLookupGeneration;
  const currentTable = ctx.opticalGpuTable;
  const currentLookup = ctx.opticalGpuLookup;
  const signature = currentLookup.signature;
  const targetSignature = ctx.currentOpticalGpuDrawTargetSignature();
  const noDrawTargets = targetSignature === 'no-optical-gpu-draw-targets';
  const cachedExecution = currentLookup.execution;
  if (!opticalLookupPublicationIsCurrent()) {
    return {
      ...currentLookup,
      execution: {
        ...(cachedExecution || {}),
        status: 'optical-gpu-lookup-refresh-stale',
        stale: true
      }
    };
  }
  if (
    !force
    && cachedExecution?.signature === signature
    && !(cachedExecution.opticalLookupSkippedNoDrawTargets && !noDrawTargets)
    && !(cachedExecution.opticalLookupSkippedWorkerOwnedPresentation && !skipForWorkerOwnedParticleStatePresentation)
  ) {
    return currentLookup;
  }
  if (skipForWorkerOwnedParticleStatePresentation) {
    const execution = {
      schema: 'peercompute.ulg.optical-gpu-lookup-execution.v0',
      lookupResultSchema: currentLookup.lookup?.schema ?? null,
      backend: 'skipped-worker-owned-particle-state-presentation',
      status: 'optical-gpu-lookup-skipped-worker-owned-particle-state-presentation',
      reason: 'worker-owned particle-state producer owns the visible canvas; main-thread optical draw-target updates are not on the presentation path',
      signature,
      targetSignature,
      queryCount: 0,
      outputs: new Float32Array(),
      opticalLookupSkippedWorkerOwnedPresentation: true,
      webgpuStatus: {
        status: 'not-requested',
        reason: 'worker-owned particle-state presentation path'
      },
      scientificValidation: false,
      fullPhysicsValidation: false
    };
    ctx.opticalGpuLookup = {
      ...currentLookup,
      execution
    };
    ctx.scene.userData.opticalGpuLookup = ctx.opticalGpuLookup;
    ctx.scene.userData.opticalGpuLookupExecution = execution;
    ctx.scene.userData.opticalGpuLookupDrawState = {
      schema: 'peercompute.ulg.optical-gpu-draw-state.v0',
      sourceExecutionSchema: execution.schema,
      sourceExecutionSignature: signature,
      backend: execution.backend,
      status: 'optical-gpu-draw-state-skipped-worker-owned-presentation',
      appliedCount: 0,
      targetSignature,
      targetCount: targetSignature === 'no-optical-gpu-draw-targets'
        ? 0
        : targetSignature.split('|').length,
      rows: [],
      scientificValidation: false,
      fullPhysicsValidation: false
    };
    return ctx.opticalGpuLookup;
  }
  if (!force && ctx.pendingOpticalGpuLookup?.signature === signature) {
    return ctx.pendingOpticalGpuLookup.promise;
  }
  if (skipWhenNoDrawTargets && noDrawTargets) {
    const execution = {
      schema: 'peercompute.ulg.optical-gpu-lookup-execution.v0',
      lookupResultSchema: currentLookup.lookup?.schema ?? null,
      backend: 'skipped-no-draw-targets',
      status: 'optical-gpu-lookup-skipped-no-draw-targets',
      reason: 'worker-owned presentation path has no main-thread optical draw targets',
      signature,
      targetSignature,
      queryCount: 0,
      outputs: new Float32Array(),
      opticalLookupSkippedNoDrawTargets: true,
      webgpuStatus: {
        status: 'not-requested',
        reason: 'no main-thread optical draw targets'
      },
      scientificValidation: false,
      fullPhysicsValidation: false
    };
    ctx.opticalGpuLookup = {
      ...currentLookup,
      execution
    };
    ctx.scene.userData.opticalGpuLookup = ctx.opticalGpuLookup;
    ctx.scene.userData.opticalGpuLookupExecution = execution;
    ctx.scene.userData.opticalGpuLookupDrawState = {
      schema: 'peercompute.ulg.optical-gpu-draw-state.v0',
      sourceExecutionSchema: execution.schema,
      sourceExecutionSignature: signature,
      backend: execution.backend,
      status: 'optical-gpu-draw-state-skipped-no-targets',
      appliedCount: 0,
      targetSignature,
      targetCount: 0,
      rows: [],
      scientificValidation: false,
      fullPhysicsValidation: false
    };
    return ctx.opticalGpuLookup;
  }
  const promise = (async () => {
    const resolvedDeviceResult = preferWebGpu && !device && !deviceResult
      ? await ctx.requestCachedOpticalGpuDevice(overrideNavigatorRef)
      : deviceResult;
    const execution = await runOpticalGpuLookupWithOptionalWebGpu({
      table: currentTable,
      lookup: currentLookup.lookup,
      cpuReference: currentLookup.cpuReference,
      preferWebGpu,
      navigatorRef: overrideNavigatorRef,
      device,
      deviceResult: resolvedDeviceResult,
      parityTolerance,
      webGpuRunner,
      onDeviceLost() {
        ctx.clearCachedOpticalGpuDeviceResult({
          device: device || resolvedDeviceResult?.device || null
        });
      }
    });
    execution.signature = signature;
    if (
      !ctx.running
      || generation !== ctx.opticalGpuLookupGeneration
      || ctx.opticalGpuLookup.signature !== signature
      || !opticalLookupPublicationIsCurrent()
    ) {
      return {
        ...currentLookup,
        execution: {
          ...execution,
          stale: true
        }
      };
    }
    ctx.opticalGpuLookup = {
      ...currentLookup,
      execution
    };
    ctx.scene.userData.opticalGpuLookup = ctx.opticalGpuLookup;
    ctx.scene.userData.opticalGpuLookupExecution = execution;
    ctx.applyOpticalGpuLookupExecution(execution, ctx.opticalGpuLookup);
    return ctx.opticalGpuLookup;
  })();
  ctx.pendingOpticalGpuLookup = { signature, promise };
  try {
    return await promise;
  } finally {
    if (ctx.pendingOpticalGpuLookup?.promise === promise) ctx.pendingOpticalGpuLookup = null;
  }
}

export function admitPressureInterfaceForceSolverForGridUploadRecord(ctx, {
  pressureInterfaceForceSolver = null,
  pressureInterfaceGridForceAdmission = ctx.currentPressureInterfaceGridForceAdmission(),
  device = null
} = {}) {
  if (
    !pressureInterfaceForceSolver
    || pressureInterfaceForceSolver.status !== 'pressure-interface-force-solver-ready'
    || ctx.pressureInterfaceForceSolverAllowsGridApplication(pressureInterfaceForceSolver)
  ) {
    return pressureInterfaceForceSolver;
  }
  const rows = ctx.pressureInterfaceForceRowsFromSolver(pressureInterfaceForceSolver);
  const forceRowCount = Math.max(0, Math.round(Number(pressureInterfaceForceSolver?.forceRowCount) || 0));
  if (!(rows instanceof Float32Array) || forceRowCount <= 0) return pressureInterfaceForceSolver;
  const admission = ctx.pressureInterfaceGridForceAdmissionAllowsApplication({
    pressureInterfaceGridForceAdmission,
    pressureInterfaceForceSolver,
    forceRowCount,
    consumerDeviceId: webGpuDeviceId(device)
  });
  if (admission.approved !== true) return pressureInterfaceForceSolver;
  return {
    ...pressureInterfaceForceSolver,
    forceApplicationStatus: 'pressure-interface-grid-force-consumer-approved',
    gridForceApplicationApproved: true,
    gridForceApplicationAdmission: pressureInterfaceGridForceAdmission,
    gridForceApplicationAdmissionSummary: admission
  };
}

export function blockedPressureInterfaceForceRowsUploadRecord(ctx, {
  pressureInterfaceForceSolver = null,
  pressureInterfaceGridForceAdmission = ctx.currentPressureInterfaceGridForceAdmission(),
  forceRowCount = 0,
  rows = null,
  signature = null,
  retainInScene = true,
  device = null
} = {}) {
  const admission = ctx.pressureInterfaceGridForceUploadAdmission({
    pressureInterfaceForceSolver,
    pressureInterfaceGridForceAdmission,
    forceRowCount,
    device
  });
  const upload = {
    schema: 'peercompute.ulg.sph-pressure-interface-force-rows-upload.v0',
    status: 'blocked-pressure-interface-grid-force-admission-required',
    blocker: admission.solverApproved
      ? 'pressure-interface-grid-force-consumption-admission-required'
      : 'pressure-interface-force-solver-grid-application-not-approved',
    sourceSchema: pressureInterfaceForceSolver?.schema ?? null,
    forceSolverStatus: pressureInterfaceForceSolver?.status ?? null,
    forceRowCount,
    forceRowStrideFloats: pressureInterfaceForceSolver?.forceRowStrideFloats ?? null,
    forceRowByteLength: 0,
    candidateForceRowByteLength: rows instanceof Float32Array ? rows.byteLength : 0,
    buffer: null,
    bufferRetained: false,
    signature,
    pressureInterfaceForceRowsUploadQueueCompletionStatus: null,
    pressureInterfaceForceRowsUploadQueueCompletionMethod: null,
    pressureInterfaceForceRowsConsumerQueueCompletionStatus: null,
    pressureInterfaceForceRowsConsumerQueueCompletionMethod: null,
    pressureInterfaceForceRowsUploadCleanupStatus: null,
    pressureInterfaceForceRowsUploadDestroyStatus: null,
    pressureInterfaceGridForceAdmissionSchema: admission.schema,
    pressureInterfaceGridForceAdmissionStatus: admission.status,
    pressureInterfaceGridForceAdmissionApproved: admission.approved === true,
    pressureInterfaceGridForceAdmissionDescriptorStatus: admission.descriptorStatus,
    pressureInterfaceGridForceAdmissionSourceHotBufferKey: admission.sourceHotBufferKey,
    pressureInterfaceForceRowsLeaseStatus: null,
    pressureInterfaceForceRowsLeaseResourceCount: 0,
    pressureInterfaceForceRowsLeaseActiveCount: 0,
    pressureInterfaceForceRowsLeaseSummary: null,
    retainedInScene: Boolean(retainInScene),
    scientificValidation: false,
    gasValidation: false,
    sphValidation: false,
    fullPhysicsValidation: false
  };
  if (!retainInScene) return upload;
  ctx.destroyPressureInterfaceForceRowsUpload();
  ctx.pressureInterfaceForceRowsUpload = upload;
  ctx.pressureInterfaceForceRowsUploadSignature = signature;
  ctx.publishPressureInterfaceForceRowsUpload(upload);
  return upload;
}

export function publishSphResidentPressureInterfaceStateRecord(ctx, state, {
  queueOrderedFinalConsumer = null
} = {}) {
  const previousGasPublication =
    ctx.sphResidentPressureInterfaceState?.pressureInterfaceGasCellFieldImportPublication || null;
  const nextGasPublication = state?.pressureInterfaceGasCellFieldImportPublication || null;
  const previousGasBuffer = ctx.pressureInterfaceGasCellFieldImportBuffer(
    previousGasPublication?.pressureInterfaceGasCellFieldImport
  );
  const nextGasBuffer = ctx.pressureInterfaceGasCellFieldImportBuffer(
    nextGasPublication?.pressureInterfaceGasCellFieldImport
  );
  if (
    previousGasPublication
    && previousGasPublication !== nextGasPublication
    && previousGasBuffer
    && previousGasBuffer !== nextGasBuffer
  ) {
    previousGasPublication.releaseSchroederGasCellTransfer?.({
      reason: nextGasBuffer
        ? 'persistent-pressure-gas-cell-import-replaced'
        : 'persistent-pressure-gas-cell-import-cleared',
      queueOrderedFinalConsumer
    });
  }
  ctx.sphResidentPressureInterfaceState = state || null;
  ctx.scene.userData.sphResidentPressureInterfaceState = ctx.sphResidentPressureInterfaceState;
  if (ctx.sphResidentRenderState) {
    Object.assign(ctx.sphResidentRenderState, ctx.pressureInterfaceRenderStateFields(ctx.sphResidentPressureInterfaceState));
  }
  return ctx.sphResidentPressureInterfaceState;
}

export function promoteSchroederPressureInterfaceGasCellFieldImportFromResidentExecutionRecord(ctx, execution = null, {
  source = 'resident-steps-schroeder-pressure-interface-gas-cell-import-promotion',
  sourceCadence = 'resident-step-completed'
} = {}) {
  const publication = ctx.buildSchroederPressureInterfaceGasCellFieldImportPublicationFromResidentExecution({
    execution,
    source,
    sourceCadence
  });
  if (!publication?.pressureInterfaceGasCellFieldImportReady) return null;
  const nextState = {
    ...(ctx.sphResidentPressureInterfaceState || {}),
    schema: ctx.sphResidentPressureInterfaceState?.schema || 'peercompute.ulg.sph-resident-pressure-interface-state.v0',
    status: ctx.sphResidentPressureInterfaceState?.status || 'resident-pressure-interface-gas-cell-import-ready',
    source,
    sourceCadence,
    pressureAuthority: ctx.sphResidentPressureInterfaceState?.pressureAuthority || 'resident-pressure-interface-state',
    pressureInterfaceGasCellFieldImportPublication: publication,
    pressureInterfaceGasCellFieldImportPublicationSchema: publication.schema,
    pressureInterfaceGasCellFieldImportPublicationStatus: publication.status,
    pressureInterfaceGasCellFieldImportPublicationBlocker: publication.blocker,
    pressureInterfaceGasCellFieldImportPublicationCommitted: publication.committed === true,
    pressureInterfaceGasCellFieldImportPublicationHotBufferKey: publication.hotBufferKey || null,
    pressureInterfaceGasCellFieldImport: publication.pressureInterfaceGasCellFieldImport,
    pressureInterfaceGasCellFieldImportSchema: publication.pressureInterfaceGasCellFieldImportSchema,
    pressureInterfaceGasCellFieldImportStatus: publication.pressureInterfaceGasCellFieldImportStatus,
    pressureInterfaceGasCellFieldImportReady: true,
    pressureInterfaceGasCellFieldImportSourceHotBufferKey:
      publication.pressureInterfaceGasCellFieldImportSourceHotBufferKey || null,
    pressureInterfaceGasCellFieldAdmission: publication.pressureInterfaceGasCellFieldAdmission,
    pressureInterfaceGasCellFieldAdmissionSchema: publication.pressureInterfaceGasCellFieldAdmissionSchema,
    pressureInterfaceGasCellFieldAdmissionStatus: publication.pressureInterfaceGasCellFieldAdmissionStatus,
    pressureInterfaceGasCellFieldAdmissionApproved: true,
    pressureInterfaceGasCellFieldRetainedGasPressureBufferRefs: [
      ...(publication.retainedGasPressureBufferRefs || [])
    ],
    pressureInterfaceGasCellFieldWorkerRetainedGasPressureBufferRefs: [
      ...(publication.workerRetainedGasPressureBufferRefs || [])
    ],
    schroederPressureInterfaceGasCellFieldImportPromotion: publication,
    schroederPressureInterfaceGasCellFieldImportPromotionStatus: publication.status
  };
  ctx.scene.userData.sphPressureInterfaceGasCellFieldImportPublication = publication;
  ctx.scene.userData.sphPressureInterfaceGasCellFieldImport = publication.pressureInterfaceGasCellFieldImport;
  const state = ctx.publishSphResidentPressureInterfaceState(nextState, {
    queueOrderedFinalConsumer:
      execution?.queueOrderedPriorResidentExecutionFinalConsumer ?? null
  });
  execution.schroederPressureInterfaceGasCellFieldImportPromotion = publication;
  if (execution.finalStep) {
    execution.finalStep.schroederPressureInterfaceGasCellFieldImportPromotion = publication;
  }
  return publication;
}

export function borrowPressureInterfaceForceRowsForStageRecord(ctx, {
  pressureInterfaceForceSolver = ctx.currentPressureInterfaceForceSolver(),
  pressureInterfaceForceRowsBuffer = null,
  consumerStage = 'mls-mpm-grid-update',
  reason = 'pressure-interface-force-rows-consumed'
} = {}) {
  const upload = ctx.currentPressureInterfaceForceRowsUpload(pressureInterfaceForceSolver);
  if (!upload?.buffer || pressureInterfaceForceRowsBuffer !== upload.buffer) return null;
  const lease = upload.addPressureInterfaceForceRowsConsumerLease?.({
    consumerStage,
    reason
  });
  if (!lease) return null;
  ctx.publishPressureInterfaceForceRowsUpload(upload);
  let released = false;
  return {
    upload,
    lease,
    release(status = 'released-after-grid-update', consumerQueueEvidence = null) {
      if (released) return null;
      released = true;
      applyPressureInterfaceForceRowsConsumerQueueEvidence(upload, consumerQueueEvidence);
      const releasedLease = upload.releasePressureInterfaceForceRowsLease?.(lease.leaseId, { status });
      ctx.publishPressureInterfaceForceRowsUpload(upload);
      return {
        pressureInterfaceForceRowsConsumerLeaseId: lease.leaseId,
        pressureInterfaceForceRowsConsumerLeaseStatus: releasedLease?.status ?? status,
        pressureInterfaceForceRowsConsumerStage: lease.consumerStage,
        pressureInterfaceForceRowsUploadQueueCompletionStatus: upload.pressureInterfaceForceRowsUploadQueueCompletionStatus ?? null,
        pressureInterfaceForceRowsUploadQueueCompletionMethod: upload.pressureInterfaceForceRowsUploadQueueCompletionMethod ?? null,
        pressureInterfaceForceRowsConsumerQueueCompletionStatus: upload.pressureInterfaceForceRowsConsumerQueueCompletionStatus ?? null,
        pressureInterfaceForceRowsConsumerQueueCompletionMethod: upload.pressureInterfaceForceRowsConsumerQueueCompletionMethod ?? null,
        pressureInterfaceForceRowsLeaseSummary: upload.residentBufferLeaseSummary ?? null,
        pressureInterfaceForceRowsLeaseActiveCount: upload.residentBufferLeaseActiveLeaseCount ?? 0
      };
    }
  };
}

export function destroyPressureInterfaceForceRowsUploadRecord(ctx) {
  const retiredUpload = ctx.pressureInterfaceForceRowsUpload;
  ctx.pressureInterfaceForceRowsUpload = null;
  ctx.pressureInterfaceForceRowsUploadSignature = null;
  ctx.scene.userData.sphPressureInterfaceForceRowsUpload = null;
  if (retiredUpload) {
    const retiredDevice = webGpuBufferDevice(retiredUpload.buffer);
    ctx.residentGpuArtifactRetirementBarrier.retire({
      device: retiredDevice,
      cleanup: () => {
        retiredUpload.releasePressureInterfaceForceRowsLeases?.();
        retiredUpload.destroy?.({
          releaseLeases: true,
          reason: 'pressure-interface-force-rows-upload-replaced'
        });
      }
    });
  }
  if (ctx.sphResidentRenderState) {
    ctx.sphResidentRenderState.pressureInterfaceForceRowsUploadStatus = null;
    ctx.sphResidentRenderState.pressureInterfaceForceRowsUploadBlocker = null;
    ctx.sphResidentRenderState.pressureInterfaceForceRowsBufferRetained = false;
    ctx.sphResidentRenderState.pressureInterfaceForceRowsBufferByteLength = 0;
    ctx.sphResidentRenderState.pressureInterfaceForceRowsCandidateByteLength = 0;
    ctx.sphResidentRenderState.pressureInterfaceForceRowsUploadSignature = null;
    ctx.sphResidentRenderState.pressureInterfaceForceRowsUploadQueueCompletionStatus = null;
    ctx.sphResidentRenderState.pressureInterfaceForceRowsUploadQueueCompletionMethod = null;
    ctx.sphResidentRenderState.pressureInterfaceForceRowsConsumerQueueCompletionStatus = null;
    ctx.sphResidentRenderState.pressureInterfaceForceRowsConsumerQueueCompletionMethod = null;
    ctx.sphResidentRenderState.pressureInterfaceForceRowsUploadCleanupStatus = null;
    ctx.sphResidentRenderState.pressureInterfaceForceRowsUploadDestroyStatus = null;
    ctx.sphResidentRenderState.pressureInterfaceGridForceAdmission = null;
    ctx.sphResidentRenderState.pressureInterfaceGridForceAdmissionSchema = null;
    ctx.sphResidentRenderState.pressureInterfaceGridForceAdmissionStatus = null;
    ctx.sphResidentRenderState.pressureInterfaceGridForceAdmissionApproved = false;
    ctx.sphResidentRenderState.pressureInterfaceGridForceAdmissionDescriptorStatus = null;
    ctx.sphResidentRenderState.pressureInterfaceGridForceAdmissionSourceHotBufferKey = null;
    ctx.sphResidentRenderState.pressureInterfaceForceRowsLeaseStatus = null;
    ctx.sphResidentRenderState.pressureInterfaceForceRowsLeaseResourceCount = 0;
    ctx.sphResidentRenderState.pressureInterfaceForceRowsLeaseActiveCount = 0;
    ctx.sphResidentRenderState.pressureInterfaceForceRowsLeaseSummary = null;
  }
  ctx.applyPressureInterfaceUploadFields(ctx.sphResidentPressureInterfaceState, null);
}

export function uploadPressureInterfaceForceRowsBufferRecord(ctx, {
  pressureInterfaceForceSolver = ctx.currentPressureInterfaceForceSolver(),
  pressureInterfaceGridForceAdmission = ctx.currentPressureInterfaceGridForceAdmission(),
  device = null,
  retainInScene = true
} = {}) {
  const rows = ctx.pressureInterfaceForceRowsFromSolver(pressureInterfaceForceSolver);
  const forceRowCount = Math.max(0, Math.round(Number(pressureInterfaceForceSolver?.forceRowCount) || 0));
  if (
    !device?.createBuffer
    || !device.queue?.writeBuffer
    || !(rows instanceof Float32Array)
    || forceRowCount <= 0
    || rows.byteLength <= 0
  ) {
    if (retainInScene) ctx.destroyPressureInterfaceForceRowsUpload();
    return null;
  }
  const signature = ctx.pressureInterfaceForceSolverSignature(pressureInterfaceForceSolver);
  if (!ctx.pressureInterfaceForceRowsUploadApproved({
    pressureInterfaceForceSolver,
    pressureInterfaceGridForceAdmission,
    forceRowCount,
    device
  })) {
    return ctx.blockedPressureInterfaceForceRowsUpload({
      pressureInterfaceForceSolver,
      pressureInterfaceGridForceAdmission,
      forceRowCount,
      rows,
      signature,
      retainInScene,
      device
    });
  }
  if (
    retainInScene
    &&
    ctx.pressureInterfaceForceRowsUpload
    && ctx.pressureInterfaceForceRowsUploadSignature === signature
    && ctx.pressureInterfaceForceRowsUpload.buffer
    && webGpuBufferDevice(ctx.pressureInterfaceForceRowsUpload.buffer) === device
  ) {
    ctx.publishPressureInterfaceForceRowsUpload(ctx.pressureInterfaceForceRowsUpload);
    return ctx.pressureInterfaceForceRowsUpload;
  }
  if (retainInScene) ctx.destroyPressureInterfaceForceRowsUpload();
  const buffer = tagWebGpuBufferDevice(device.createBuffer({
    label: 'ulg-sph-pressure-interface-force-rows',
    size: Math.max(4, rows.byteLength),
    usage: ctx.GPU_BUFFER_USAGE.STORAGE | ctx.GPU_BUFFER_USAGE.COPY_DST
  }), device);
  device.queue.writeBuffer(buffer, 0, rows);
  const leaseLedger = createResidentBufferLeaseLedger({
    ledgerId: `sph-pressure-interface-force-rows:${forceRowCount}:${rows.byteLength}`,
    stateKey: 'sph-pressure-interface-force-rows',
    scope: 'sph-pressure-interface-force-rows-buffer-leases'
  });
  const resourceKey = `pressure-interface-force-rows:${forceRowCount}:${rows.byteLength}`;
  registerResidentBufferResource(leaseLedger, {
    resourceKey,
    resourceKind: 'pressure-interface-force-rows-buffer',
    stateFamily: 'pressure-interface',
    ownerStage: 'pressure-interface-force-solver',
    producerStage: 'pressure-interface-force-solver',
    source: 'uploadPressureInterfaceForceRowsBuffer',
    status: 'pressure-interface-force-rows-buffer-retained',
    retained: true,
    byteLength: rows.byteLength,
    rowCount: forceRowCount,
    bufferLabel: buffer.label,
    expectedConsumers: ['mls-mpm-grid-update', 'resident-pressure-interface-state', 'resident-render-state']
  });
  const leaseIds = retainInScene
    ? [addResidentBufferLease(leaseLedger, {
      resourceKey,
      consumerStage: 'resident-pressure-interface-state',
      reason: 'retained-pressure-interface-force-rows'
    }).leaseId]
    : [];
  let destroyed = false;
  const refreshLeaseSummary = (target) => {
    target.residentBufferLeaseSummary = summarizeResidentBufferLeaseLedger(leaseLedger);
    target.residentBufferLeaseLedgerStatus = target.residentBufferLeaseSummary.status;
    target.residentBufferLeaseResourceCount = target.residentBufferLeaseSummary.resourceCount;
    target.residentBufferLeaseActiveLeaseCount = target.residentBufferLeaseSummary.activeLeaseCount;
    return target.residentBufferLeaseSummary;
  };
  const upload = {
    schema: 'peercompute.ulg.sph-pressure-interface-force-rows-upload.v0',
    status: 'webgpu-pressure-interface-force-rows-uploaded',
    sourceSchema: pressureInterfaceForceSolver.schema,
    forceSolverStatus: pressureInterfaceForceSolver.status ?? null,
    forceRowCount,
    forceRowStrideFloats: pressureInterfaceForceSolver.forceRowStrideFloats ?? null,
    forceRowByteLength: rows.byteLength,
    buffer,
    bufferRetained: true,
    signature,
    pressureInterfaceGridForceAdmission,
    pressureInterfaceGridForceAdmissionSchema: ctx.ULG_PRESSURE_INTERFACE_GRID_FORCE_CONSUMPTION_ADMISSION_SCHEMA,
    pressureInterfaceGridForceAdmissionStatus: 'pressure-interface-grid-force-consumption-approved',
    pressureInterfaceGridForceAdmissionApproved: true,
    pressureInterfaceGridForceAdmissionDescriptorStatus: pressureInterfaceGridForceAdmission?.publicationStatus
      ?? pressureInterfaceGridForceAdmission?.admittedStatus
      ?? pressureInterfaceGridForceAdmission?.status
      ?? null,
    pressureInterfaceGridForceAdmissionSourceHotBufferKey: pressureInterfaceGridForceAdmission?.sourceHotBufferKey
      ?? pressureInterfaceGridForceAdmission?.hotBufferKey
      ?? null,
    pressureInterfaceForceRowsUploadQueueCompletionStatus: 'queue-write-enqueued',
    pressureInterfaceForceRowsUploadQueueCompletionMethod: 'queue.writeBuffer',
    pressureInterfaceForceRowsConsumerQueueCompletionStatus: null,
    pressureInterfaceForceRowsConsumerQueueCompletionMethod: null,
    pressureInterfaceForceRowsUploadCleanupStatus: null,
    pressureInterfaceForceRowsUploadDestroyStatus: null,
    queueCompletionStatus: 'queue-write-enqueued',
    queueCompletionMethod: 'queue.writeBuffer',
    residentBufferLeaseLedger: leaseLedger,
    residentBufferLeaseSummary: summarizeResidentBufferLeaseLedger(leaseLedger),
    residentBufferLeaseLedgerStatus: leaseLedger.status,
    residentBufferLeaseResourceCount: leaseLedger.resourceCount,
    residentBufferLeaseActiveLeaseCount: leaseLedger.activeLeaseCount,
    scientificValidation: false,
    gasValidation: false,
    sphValidation: false,
    fullPhysicsValidation: false,
    addPressureInterfaceForceRowsConsumerLease({
      consumerStage = 'mls-mpm-grid-update',
      reason = 'pressure-interface-force-rows-consumed'
    } = {}) {
      const lease = addResidentBufferLease(leaseLedger, {
        resourceKey,
        consumerStage,
        reason
      });
      refreshLeaseSummary(this);
      return lease;
    },
    releasePressureInterfaceForceRowsLease(leaseId, { status = 'released' } = {}) {
      const lease = releaseResidentBufferLease(leaseLedger, leaseId, { status });
      refreshLeaseSummary(this);
      return lease;
    },
    releasePressureInterfaceForceRowsLeases({ status = 'released' } = {}) {
      for (const leaseId of leaseIds) {
        this.releasePressureInterfaceForceRowsLease(leaseId, { status });
      }
      return refreshLeaseSummary(this);
    },
    destroy({ force = false, releaseLeases = false, reason = 'pressure-interface-force-rows-cleanup' } = {}) {
      if (releaseLeases) this.releasePressureInterfaceForceRowsLeases();
      const event = destroyResidentBufferWithLease(leaseLedger, resourceKey, () => {
        if (destroyed) return;
        destroyed = true;
        buffer.destroy?.();
      }, { force, reason });
      refreshLeaseSummary(this);
      return event;
    }
  };
  if (!retainInScene) return upload;
  ctx.pressureInterfaceForceRowsUpload = upload;
  ctx.pressureInterfaceForceRowsUploadSignature = signature;
  ctx.publishPressureInterfaceForceRowsUpload(ctx.pressureInterfaceForceRowsUpload);
  return ctx.pressureInterfaceForceRowsUpload;
}

export async function refreshSphResidentMaterialInterfaceStateRecord(ctx, {
  preferWebGpu = true,
  navigatorRef: overrideNavigatorRef = ctx.navigatorRef,
  device = null,
  deviceResult = null,
  residentSteps = ctx.mlsMpmResidentSteps,
  materialProperties = ctx.currentMaterialProperties,
  gasPressureSummary = null,
  source = 'resident-physics-material-interface-extractor',
  sourceCadence = 'resident-step-completed',
  candidateReadbackMode = 'compact-active-readback',
  publishState = true,
  publicationGuard = null
} = {}) {
  const materialInterfacePublicationIsCurrent = () => {
    if (typeof publicationGuard !== 'function') return true;
    try {
      return publicationGuard() === true;
    } catch {
      return false;
    }
  };
  const materialInterfacePublicationAllowed = () => Boolean(
    publishState !== false
    && materialInterfacePublicationIsCurrent()
  );
  const staleMaterialInterfaceState = () => ({
    schema: 'peercompute.ulg.sph-material-interface-field.v0',
    status: 'resident-material-interface-refresh-stale',
    source,
    sourceCadence,
    reason: 'material-interface publication guard rejected stale work',
    surfaceCount: 0,
    readySurfaceCount: 0,
    totalSurfaceAreaM2: 0,
    elementCount: 0,
    elements: [],
    gpuAuthoritativeState: false,
    scientificValidation: false,
    sphValidation: false,
    surfaceExtractionValidation: false,
    fullPhysicsValidation: false
  });
  const completeMaterialInterfaceState = (state) => {
    if (!materialInterfacePublicationIsCurrent()) {
      return staleMaterialInterfaceState();
    }
    return publishState === false
      ? (state || null)
      : ctx.publishSphResidentMaterialInterfaceState(state);
  };
  const finalStep = residentSteps?.finalStep || ctx.mlsMpmResidentStep || null;
  const selectedMaterialInterfaceContinuation =
    ctx.resolveSchroederRenderFinalContinuation({
      sourceStep: finalStep,
      residentExecution: residentSteps
    });
  const selectedNextParticleUploads =
    selectedMaterialInterfaceContinuation.exists
      ? selectedMaterialInterfaceContinuation.uploads
      : (
        residentSteps?.nextParticleUploads
        || finalStep?.nextParticleUploads
        || null
      );
  const nextSphParticleState = residentSteps?.nextSphParticleState || ctx.sphGpuParticleState;
  const nextMlsMpmParticleState = residentSteps?.nextMlsMpmParticleState
    || finalStep?.nextMlsMpmParticleState
    || null;
  const nextSphUpload = selectedNextParticleUploads
    ? (selectedNextParticleUploads.sphParticleUpload ?? null)
    : (ctx.sphGpuParticleUpload || null);
  const nextMlsMpmUpload = selectedNextParticleUploads
    ? (selectedNextParticleUploads.mlsMpmParticleUpload ?? null)
    : (ctx.mlsMpmGpuParticleUpload || null);
  const nextReactionResult = finalStep?.reactionStep?.result || finalStep?.reactionStep || null;
  const nextResidentProductMass = finalStep?.residentProductMass
    || nextReactionResult?.residentProductMass
    || null;
  const nextProductEventBuffer = nextResidentProductMass?.productEventBuffer
    || nextReactionResult?.reactionSummary?.productEventBuffer
    || null;
  if (!nextSphParticleState?.schema || nextSphUpload?.status !== 'webgpu-uploaded') {
    return completeMaterialInterfaceState({
      schema: 'peercompute.ulg.sph-material-interface-field.v0',
      status: 'resident-material-interface-source-unavailable',
      source,
      sourceCadence,
      reason: 'retained resident SPH buffers are not available',
      surfaceCount: 0,
      readySurfaceCount: 0,
      totalSurfaceAreaM2: 0,
      elementCount: 0,
      elements: [],
      gpuAuthoritativeState: false,
      scientificValidation: false,
      sphValidation: false,
      surfaceExtractionValidation: false,
      fullPhysicsValidation: false
    });
  }
  const releaseResidentArtifactLease = ctx.residentGpuArtifactRetirementBarrier.acquire();
  try {
    const acquiredDeviceResult = device
      ? { status: 'webgpu-device-ready', reason: 'provided device', device }
      : (deviceResult || (preferWebGpu ? await ctx.requestCachedOpticalGpuDevice(overrideNavigatorRef) : null));
    if (!materialInterfacePublicationIsCurrent()) {
      return staleMaterialInterfaceState();
    }
    const resolvedDeviceResult = ctx.admitSphSceneWebGpuDeviceResult(acquiredDeviceResult);
  if (!resolvedDeviceResult?.device) {
    return completeMaterialInterfaceState({
      schema: 'peercompute.ulg.sph-material-interface-field.v0',
      status: 'resident-material-interface-webgpu-unavailable',
      source,
      sourceCadence,
      reason: resolvedDeviceResult?.reason || 'WebGPU material-interface extraction not available',
      surfaceCount: 0,
      readySurfaceCount: 0,
      totalSurfaceAreaM2: 0,
      elementCount: 0,
      elements: [],
      gpuAuthoritativeState: false,
      scientificValidation: false,
      sphValidation: false,
      surfaceExtractionValidation: false,
      fullPhysicsValidation: false
    });
  }
  if (
    !sphGpuParticleUploadMatchesDevice(nextSphUpload, resolvedDeviceResult.device)
    || (
      nextMlsMpmUpload?.status === 'webgpu-uploaded'
      && !mlsMpmGpuParticleUploadMatchesDevice(nextMlsMpmUpload, resolvedDeviceResult.device)
    )
    || (
      nextProductEventBuffer
      && webGpuBufferDevice(nextProductEventBuffer) !== resolvedDeviceResult.device
    )
  ) {
    return completeMaterialInterfaceState({
      schema: 'peercompute.ulg.sph-material-interface-field.v0',
      status: 'resident-material-interface-cross-device-source-blocked',
      source,
      sourceCadence,
      reason: 'retained resident particle buffers belong to a different WebGPU device',
      surfaceCount: 0,
      readySurfaceCount: 0,
      totalSurfaceAreaM2: 0,
      elementCount: 0,
      elements: [],
      gpuAuthoritativeState: false,
      scientificValidation: false,
      sphValidation: false,
      surfaceExtractionValidation: false,
      fullPhysicsValidation: false
    });
  }

  let renderRowsExecution = null;
  let interfaceSourceField = null;
  try {
    const refreshStartedAtMs = ctx.nowMs();
    const materialInterfaceRefreshStageMs = {
      schema: 'peercompute.ulg.sph-material-interface-refresh-stage-timing.v0',
      status: 'material-interface-refresh-stage-timing-collected',
      renderRowsMs: null,
      sourceFieldMs: null,
      candidateFieldMs: null,
      totalMs: null
    };
    const reactionResult = finalStep?.reactionStep?.result || finalStep?.reactionStep || null;
    const reactionSummary = reactionResult?.reactionSummary || null;
    const residentProductMass = finalStep?.residentProductMass || reactionResult?.residentProductMass || null;
    const productEventBuffer = residentProductMass?.productEventBuffer || reactionSummary?.productEventBuffer || null;
    const productEventCount = Math.max(0, Math.round(Number(
      residentProductMass?.productEventRowCount ?? reactionSummary?.productEventRowCount
    ) || 0));
    const schroederSpatialSourceFamily =
      selectedNextParticleUploads?.schroederSpatialSuccessorSourceFamily
      ?? (
        residentSteps?.nextParticleUploads === selectedNextParticleUploads
          ? residentSteps?.schroederSpatialSuccessorSourceFamily
          : null
      )
      ?? (
        finalStep?.nextParticleUploads === selectedNextParticleUploads
          ? finalStep?.schroederSpatialSuccessorSourceFamily
          : null
      )
      ?? null;
    const schroederSourceFamilyRequired =
      ctx.schroederRenderContinuationRequiresSourceFamily({
        sourceStep: finalStep,
        residentExecution: residentSteps,
        uploads: selectedNextParticleUploads
      });
    if (
      selectedMaterialInterfaceContinuation.exists
      && schroederSourceFamilyRequired
      && !schroederSpatialSourceFamily
    ) {
      throw new TypeError(
        'final successor material-interface uploads require their exact source-family authority'
      );
    }
    if (schroederSpatialSourceFamily) {
      ctx.resolveSchroederSpatialSuccessorSourceFamily(
        schroederSpatialSourceFamily,
        {
          device: resolvedDeviceResult.device,
          particleCount: nextSphUpload?.particleCount,
          stateBuffer: nextSphUpload?.stateBuffer,
          thermoBuffer: nextSphUpload?.thermoBuffer,
          identityBuffer: nextSphUpload?.identityBuffer,
          mechanicsBuffer: nextMlsMpmUpload?.mechanicsBuffer
        }
      );
    }
    let surfaceTableSeedState = null;
    let readbackSurfaceState = null;
    let needsSurfaceTableSeed = !ctx.sphResidentRenderSurfaceState?.surfaceTable?.schema;
    if (needsSurfaceTableSeed) {
      surfaceTableSeedState = ctx.seedResidentMaterialInterfaceSurfaceTable({
        sphParticleState: nextSphParticleState,
        materialProperties,
        reactionTable: ctx.sphReactionTable,
        reactionSummary,
        smoothingLengthM: nextSphParticleState?.smoothingLengthM ?? null,
        // A material refresh can cross several GPU awaits. Build the seed
        // caller-local even for publishing callers; the exact publication
        // guard is checked only after the final candidate field settles.
        publishState: false
      });
      needsSurfaceTableSeed = !surfaceTableSeedState?.surfaceTable?.schema;
    }
    const renderRowsStartedAtMs = ctx.nowMs();
    renderRowsExecution = await ctx.extractSphRenderRowsWebGpu({
      device: resolvedDeviceResult.device,
      sphParticleState: nextSphParticleState,
      mlsMpmParticleState: nextMlsMpmParticleState,
      sphParticleUpload: nextSphUpload,
      mlsMpmParticleUpload: nextMlsMpmUpload,
      sourceStateBuffer: nextSphUpload.stateBuffer,
      sourceThermoBuffer: nextSphUpload.thermoBuffer,
      sourceIdentityBuffer: nextSphUpload.identityBuffer || null,
      sourceMechanicsBuffer: nextMlsMpmUpload?.mechanicsBuffer || null,
      schroederSpatialSourceFamily,
      retainRenderRowsBuffer: true,
      readbackMode: needsSurfaceTableSeed ? 'full-parity-readback' : ctx.SPH_PHASE_RESIDENT_READBACK_MODE_DEFAULT,
      ...ctx.renderDomainExtractionOptions(ctx.currentRenderDomainCounts)
    });
    if (!materialInterfacePublicationIsCurrent()) {
      return staleMaterialInterfaceState();
    }
    materialInterfaceRefreshStageMs.renderRowsMs = ctx.nowMs() - renderRowsStartedAtMs;
    if (surfaceTableSeedState?.materialInterfaceSurfaceTableSeedStatus) {
      renderRowsExecution.materialInterfaceSurfaceTableSeedStatus =
        surfaceTableSeedState.materialInterfaceSurfaceTableSeedStatus;
      renderRowsExecution.materialInterfaceSurfaceTableSeedSource =
        surfaceTableSeedState.materialInterfaceSurfaceTableSeedSource ?? null;
    }
    const hasRenderRowsReadback = renderRowsExecution.renderRows instanceof Float32Array
      && renderRowsExecution.renderRows.length > 0;
    if (needsSurfaceTableSeed && hasRenderRowsReadback) {
      const decoded = ctx.decodeSphRenderRows(renderRowsExecution.renderRows, {
        materialProperties: materialProperties || {},
        reactionTable: ctx.sphReactionTable
      });
      const particleBatches = ctx.createContinuousSurfaceBatches({
        positionsM: decoded.positionsM,
        colorsRgb: decoded.colorsRgb,
        materials: decoded.materials,
        particleRadiiM: decoded.particleRadiiM,
        boxEdgeM: ctx.boxEdgeM,
        boxDimsM: ctx.dims,
        smoothingLengthM: nextSphParticleState?.smoothingLengthM ?? null
      });
      const productEventSurfaceBatches = ctx.createProductEventSurfaceBatches({
        baseBatches: particleBatches,
        reactionSummary,
        reactionTable: ctx.sphReactionTable,
        materialProperties,
        smoothingLengthM: nextSphParticleState?.smoothingLengthM ?? null
      });
      const fieldBatches = ctx.createResidentRenderSurfaceBatches({
        particleBatches,
        productEventSurfaceBatches,
        materialProperties,
        reactionTable: ctx.sphReactionTable,
        smoothingLengthM: nextSphParticleState?.smoothingLengthM ?? null
      });
      readbackSurfaceState = ctx.createResidentRenderSurfaceState({
        particleBatches,
        fieldBatches,
        emissiveByMaterial: decoded.emissiveByMaterial,
        emissiveTemperatureByMaterial: decoded.emissiveTemperatureByMaterial ?? null,
        materialProperties
      });
    }
    const materialInterfaceSurfaceState = readbackSurfaceState
      || surfaceTableSeedState
      || ctx.sphResidentRenderSurfaceState;
    const surfaceTable = materialInterfaceSurfaceState?.surfaceTable;
    if (!surfaceTable?.schema) {
      return completeMaterialInterfaceState({
        schema: 'peercompute.ulg.sph-material-interface-field.v0',
        status: 'resident-material-interface-surface-table-unavailable',
        source,
        sourceCadence,
        reason: 'resident surface table is not available',
        particleCount: nextSphParticleState.particleCount,
        renderRowsReadback: Boolean(renderRowsExecution.renderRowsReadback),
        materialInterfaceSurfaceTableSeedStatus:
          surfaceTableSeedState?.materialInterfaceSurfaceTableSeedStatus ?? 'resident-material-interface-surface-table-seed-unavailable',
        materialInterfaceSurfaceTableSeedSource:
          surfaceTableSeedState?.materialInterfaceSurfaceTableSeedSource ?? null,
        surfaceCount: 0,
        readySurfaceCount: 0,
        totalSurfaceAreaM2: 0,
        elementCount: 0,
        elements: [],
        gpuAuthoritativeState: false,
        scientificValidation: false,
        sphValidation: false,
        surfaceExtractionValidation: false,
        fullPhysicsValidation: false
      });
    }
    const materialInterfaceSurfaceTable =
      ctx.createMaterialInterfaceSurfaceTableForResidentState(materialInterfaceSurfaceState)
      || surfaceTable;
    // A caller-issued async publication guard can be invalidated while a
    // GPU producer is in flight. Such work must use caller-local storage:
    // otherwise a stale dispatch can overwrite or replace the persistent
    // pool after reset even when its final scene publication is rejected.
    const materialInterfaceSourceFieldRowsBufferPool =
      typeof publicationGuard !== 'function'
        ? ctx.ensureResidentMaterialInterfaceSourceFieldRowsBufferPool({
            device: resolvedDeviceResult.device,
            surfaceTable: materialInterfaceSurfaceTable
          })
        : null;
    const sourceFieldStartedAtMs = ctx.nowMs();
    interfaceSourceField = await ctx.buildSphMaterialInterfaceSourceFieldLocalWebGpu({
      device: resolvedDeviceResult.device,
      renderRows: renderRowsExecution.renderRows,
      renderRowsBuffer: renderRowsExecution.renderRowsBuffer || null,
      renderRowsSource: renderRowsExecution,
      schroederSpatialSourceFamily,
      // Unplaced reaction-product events are a conserved mass/pressure
      // ledger, not resident material geometry. Feeding their deliberately
      // visible render proxies into the physics interface extractor gives a
      // sub-particle amount of H2/NaOH a whole coarse voxel of area and then
      // applies gas traction to that fictitious surface. Only placed
      // particles may own a mechanical interface; the event buffer remains
      // available to the separate gas EOS producer above.
      productEventBuffer: null,
      productEventCount: 0,
      surfaceTable: materialInterfaceSurfaceTable,
      particleCount: renderRowsExecution.particleCount,
      fieldPadding: ctx.FIELD_PADDING,
      refEdgeM: ctx.refEdgeM,
      readbackMode: ctx.SPH_PHASE_RESIDENT_READBACK_MODE_DEFAULT,
      source,
      sourceCadence,
      waitForQueueCompletion: false,
      deferCleanup: true,
      targetFieldRowsBuffer: materialInterfaceSourceFieldRowsBufferPool?.buffer || null,
      targetFieldRowsBufferByteLength: materialInterfaceSourceFieldRowsBufferPool?.byteLength ?? null
    });
    if (!materialInterfacePublicationIsCurrent()) {
      return staleMaterialInterfaceState();
    }
    materialInterfaceRefreshStageMs.sourceFieldMs = ctx.nowMs() - sourceFieldStartedAtMs;
    const candidateFieldStartedAtMs = ctx.nowMs();
    const materialInterfaceField = await ctx.buildSphPhysicsMaterialInterfaceFieldWebGpu({
      device: resolvedDeviceResult.device,
      renderField: interfaceSourceField,
      source,
      sourceCadence,
      candidateReadbackMode
    });
    if (!materialInterfacePublicationIsCurrent()) {
      materialInterfaceField?.destroyMaterialInterfaceFieldBuffers?.({
        reason: 'stale-material-interface-refresh-after-candidate-stage'
      });
      return staleMaterialInterfaceState();
    }
    const callerLocalSurfaceState = readbackSurfaceState || surfaceTableSeedState;
    if (callerLocalSurfaceState && materialInterfacePublicationAllowed()) {
      // This is the first global optical/render-surface mutation for this
      // refresh. All asynchronous producers are complete and the caller's
      // exact generation/token still owns publication, so reset cannot be
      // crossed between validation and this synchronous commit.
      ctx.rebuildOpticalStateForSurfaceBatches(
        callerLocalSurfaceState.fieldBatches || [],
        { materialProperties }
      );
      ctx.sphResidentRenderSurfaceState = callerLocalSurfaceState;
      ctx.scene.userData.sphResidentRenderSurfaceState = callerLocalSurfaceState;
    }
    // Pressure/contact may consume the canonical ss-spatial-epoch directory
    // only when these rows and the mechanics inputs came from one immutable
    // pre-integration buffer family. Never manufacture epochs or buffer
    // identity from host metadata after integration has advanced.
    const spatialEpochProvenance = ctx.resolveSphMaterialInterfacePreIntegrationProvenance({
      sphParticleState: nextSphParticleState,
      mlsMpmParticleState: nextMlsMpmParticleState,
      sphParticleUpload: nextSphUpload,
      mlsMpmParticleUpload: nextMlsMpmUpload,
      device: resolvedDeviceResult.device
    });
    materialInterfaceField.spatialEpochInterfaceProvenanceSchema =
      spatialEpochProvenance.schema;
    materialInterfaceField.spatialEpochInterfaceProvenanceStatus =
      spatialEpochProvenance.status;
    materialInterfaceField.spatialEpochInterfaceProvenanceReason =
      spatialEpochProvenance.reason;
    materialInterfaceField.spatialEpochInterfaceProvenanceBlockers = [
      ...spatialEpochProvenance.blockers
    ];
    materialInterfaceField.spatialEpochPositionAuthority =
      spatialEpochProvenance.positionAuthority;
    materialInterfaceField.spatialEpochStorageGeneration =
      spatialEpochProvenance.storageGeneration;
    materialInterfaceField.spatialEpochPhysicsTick = spatialEpochProvenance.physicsTick;
    materialInterfaceField.spatialEpochPhysicsSubstep = spatialEpochProvenance.physicsSubstep;
    materialInterfaceField.spatialEpochPositionEpoch = spatialEpochProvenance.positionEpoch;
    materialInterfaceField.spatialEpochTopologyEpoch = spatialEpochProvenance.topologyEpoch;
    materialInterfaceField.spatialEpochChartEpoch = spatialEpochProvenance.chartEpoch;
    materialInterfaceField.spatialEpochLevelEpoch = spatialEpochProvenance.levelEpoch;
    materialInterfaceField.spatialEpochSupportEpoch = spatialEpochProvenance.supportEpoch;
    materialInterfaceField.spatialEpochSourceCount = spatialEpochProvenance.particleCount;
    materialInterfaceField.spatialEpochSourceStateBuffer =
      spatialEpochProvenance.sourceStateBuffer;
    materialInterfaceField.spatialEpochSourceThermoBuffer =
      spatialEpochProvenance.sourceThermoBuffer;
    materialInterfaceField.spatialEpochSourceIdentityBuffer =
      spatialEpochProvenance.sourceIdentityBuffer;
    materialInterfaceField.spatialEpochSourceMechanicsBuffer =
      spatialEpochProvenance.sourceMechanicsBuffer;
    materialInterfaceRefreshStageMs.candidateFieldMs = ctx.nowMs() - candidateFieldStartedAtMs;
    materialInterfaceRefreshStageMs.totalMs = ctx.nowMs() - refreshStartedAtMs;
    materialInterfaceField.materialInterfaceRefreshStageMs = materialInterfaceRefreshStageMs;
    materialInterfaceField.materialInterfaceRefreshTotalMs = materialInterfaceRefreshStageMs.totalMs;
    materialInterfaceField.renderRowsReadback = Boolean(renderRowsExecution.renderRowsReadback);
    materialInterfaceField.renderRowsReadbackMode = renderRowsExecution.readbackMode ?? null;
    materialInterfaceField.materialInterfaceSurfaceTableSeedStatus =
      surfaceTableSeedState?.materialInterfaceSurfaceTableSeedStatus
      ?? ctx.sphResidentRenderSurfaceState?.materialInterfaceSurfaceTableSeedStatus
      ?? (needsSurfaceTableSeed ? 'resident-material-interface-surface-table-seed-fallback-full-readback' : 'resident-material-interface-surface-table-reused');
    materialInterfaceField.materialInterfaceSurfaceTableSeedSource =
      surfaceTableSeedState?.materialInterfaceSurfaceTableSeedSource
      ?? ctx.sphResidentRenderSurfaceState?.materialInterfaceSurfaceTableSeedSource
      ?? null;
    materialInterfaceField.materialInterfaceSurfaceTableSeedReadbackFree =
      Boolean(surfaceTableSeedState?.materialInterfaceSurfaceTableSeedStatus)
      && renderRowsExecution.readbackMode === ctx.SPH_PHASE_RESIDENT_READBACK_MODE_DEFAULT
      && renderRowsExecution.renderRowsReadback !== true;
    materialInterfaceField.materialInterfaceSurfaceTableStatus =
      materialInterfaceSurfaceTable.status ?? null;
    materialInterfaceField.materialInterfaceSurfaceTableSurfaceCount =
      materialInterfaceSurfaceTable.surfaceCount ?? 0;
    materialInterfaceField.materialInterfaceSurfaceTableTotalFieldCells =
      materialInterfaceSurfaceTable.totalFieldCells ?? 0;
    materialInterfaceField.materialInterfaceSurfaceTableMaxResolution =
      materialInterfaceSurfaceTable.materialInterfaceMaxResolution ?? null;
    materialInterfaceField.materialInterfaceSurfaceTableMaxFieldCells =
      materialInterfaceSurfaceTable.materialInterfaceMaxFieldCells ?? null;
    materialInterfaceField.materialInterfaceSurfaceTablePolicy =
      materialInterfaceSurfaceTable.materialInterfaceSurfaceTablePolicy ?? null;
    materialInterfaceField.materialInterfaceSurfaceTableCoarse =
      Boolean(materialInterfaceSurfaceTable.materialInterfaceCoarseTable);
    materialInterfaceField.residentSurfaceTableTotalFieldCells = surfaceTable.totalFieldCells ?? 0;
    materialInterfaceField.interfaceSourceFieldSchema = interfaceSourceField.schema;
    materialInterfaceField.schroederSpatialSourceFamily =
      interfaceSourceField.schroederSpatialSourceFamily ?? null;
    materialInterfaceField.schroederSpatialSourceFamilyStatus =
      interfaceSourceField.schroederSpatialSourceFamilyStatus ?? null;
    materialInterfaceField.schroederSpatialSourceFamilyRole =
      interfaceSourceField.schroederSpatialSourceFamilyRole ?? null;
    materialInterfaceField.schroederSpatialSourceGenerationId =
      interfaceSourceField.schroederSpatialSourceGenerationId ?? null;
    materialInterfaceField.schroederSpatialSuccessorEpochIdentity =
      interfaceSourceField.schroederSpatialSuccessorEpochIdentity ?? null;
    materialInterfaceField.schroederSpatialSourceFieldAuthority =
      interfaceSourceField.sourceRenderField ?? null;
    materialInterfaceField.schroederSpatialSourceFamilyAncestorGenerationId =
      interfaceSourceField
        .schroederSpatialSourceFamilyAncestorGenerationId ?? null;
    materialInterfaceField.schroederSpatialSourceFamilyPositionAuthority =
      interfaceSourceField
        .schroederSpatialSourceFamilyPositionAuthority ?? null;
    materialInterfaceField.schroederSpatialSourceFamilySpatialQueryAuthority =
      interfaceSourceField
        .schroederSpatialSourceFamilySpatialQueryAuthority ?? null;
    materialInterfaceField.schroederSpatialSourceFamilyPositionEpoch =
      interfaceSourceField
        .schroederSpatialSourceFamilyPositionEpoch ?? null;
    materialInterfaceField.schroederSpatialSourceFamilyTopologyEpoch =
      interfaceSourceField
        .schroederSpatialSourceFamilyTopologyEpoch ?? null;
    materialInterfaceField.interfaceSourceFieldStatus = interfaceSourceField.status;
    materialInterfaceField.interfaceSourceFieldBackend = interfaceSourceField.backend ?? null;
    materialInterfaceField.interfaceSourceFieldKernelScope = interfaceSourceField.kernelScope ?? null;
    materialInterfaceField.interfaceSourceFieldSourceLocal =
      Boolean(interfaceSourceField.sourceLocalSourceField);
    materialInterfaceField.interfaceSourceFieldSourceLocalEstimatedCellVisits =
      interfaceSourceField.sourceLocalEstimatedCellVisits ?? null;
    materialInterfaceField.interfaceSourceFieldDenseCellParticlePairs =
      interfaceSourceField.sourceLocalDenseCellParticlePairs ?? null;
    materialInterfaceField.interfaceSourceFieldSourceLocalEstimatedVisitRatio =
      interfaceSourceField.sourceLocalEstimatedVisitRatio ?? null;
    materialInterfaceField.interfaceSourceFieldSourceLocalSourceCount =
      interfaceSourceField.sourceLocalSourceCount ?? null;
    materialInterfaceField.interfaceSourceFieldSourceLocalDensityScale =
      interfaceSourceField.sourceLocalDensityScale ?? null;
    materialInterfaceField.interfaceSourceFieldSourceIndexStatus =
      interfaceSourceField.sourceIndexFieldStatus ?? null;
    materialInterfaceField.interfaceSourceFieldSourceIndexBufferRetained =
      Boolean(interfaceSourceField.sourceIndexFieldBufferRetained);
    materialInterfaceField.interfaceSourceFieldSourceIndexBufferByteLength =
      interfaceSourceField.sourceIndexFieldBufferByteLength ?? 0;
    materialInterfaceField.interfaceSourceFieldQueueCompletionStatus = interfaceSourceField.queueCompletionStatus ?? null;
    materialInterfaceField.interfaceSourceFieldQueueCompletionMethod = interfaceSourceField.queueCompletionMethod ?? null;
    materialInterfaceField.renderFieldReadback = Boolean(interfaceSourceField.sourceRenderFieldReadback);
    materialInterfaceField.renderFieldReadbackMode = interfaceSourceField.sourceRenderFieldReadbackMode ?? null;
    materialInterfaceField.renderFieldQueueCompletionStatus = interfaceSourceField.sourceRenderFieldQueueCompletionStatus ?? null;
    materialInterfaceField.renderFieldQueueCompletionMethod = interfaceSourceField.sourceRenderFieldQueueCompletionMethod ?? null;
    materialInterfaceField.interfaceSourceFieldRowsBufferBorrowed =
      Boolean(interfaceSourceField.fieldRowsBufferBorrowed);
    materialInterfaceField.interfaceSourceFieldRowsBufferReused =
      Boolean(interfaceSourceField.fieldRowsBufferReused);
    materialInterfaceField.interfaceSourceFieldRowsBufferPoolStatus =
      materialInterfaceSourceFieldRowsBufferPool?.status ?? null;
    materialInterfaceField.interfaceSourceFieldRowsBufferPoolReason =
      materialInterfaceSourceFieldRowsBufferPool?.reason ?? null;
    materialInterfaceField.interfaceSourceFieldRowsBufferPoolReused =
      Boolean(materialInterfaceSourceFieldRowsBufferPool?.reused);
    materialInterfaceField.interfaceSourceFieldRowsBufferPoolByteLength =
      materialInterfaceSourceFieldRowsBufferPool?.byteLength ?? 0;
    materialInterfaceField.interfaceSourceFieldRowsBufferPoolSummary =
      materialInterfaceSourceFieldRowsBufferPool?.summary ?? null;
    materialInterfaceField.gpuAuthoritativeState = true;
    return completeMaterialInterfaceState(materialInterfaceField);
  } catch (error) {
    return completeMaterialInterfaceState({
      schema: 'peercompute.ulg.sph-material-interface-field.v0',
      status: 'resident-material-interface-error',
      source,
      sourceCadence,
      reason: error instanceof Error ? error.message : String(error),
      surfaceCount: 0,
      readySurfaceCount: 0,
      totalSurfaceAreaM2: 0,
      elementCount: 0,
      elements: [],
      gpuAuthoritativeState: false,
      scientificValidation: false,
      sphValidation: false,
      surfaceExtractionValidation: false,
      fullPhysicsValidation: false
    });
  } finally {
    interfaceSourceField?.releaseMaterialInterfaceSourceFieldLeases?.({
      status: 'released-after-material-interface-extraction'
    });
    interfaceSourceField?.destroyMaterialInterfaceSourceFieldBuffers?.({
      releaseLeases: true,
      reason: 'material-interface-extraction-cleanup'
    });
    renderRowsExecution?.destroyRenderRowsBuffer?.();
  }
  } finally {
    releaseResidentArtifactLease();
  }
}

export async function refreshSphResidentPressureInterfaceStateRecord(ctx, {
  preferWebGpu = true,
  navigatorRef: overrideNavigatorRef = ctx.navigatorRef,
  device = null,
  deviceResult = null,
  materialInterfaceField = ctx.sphResidentMaterialInterfaceState
    ?? ctx.sphResidentPressureInterfaceState?.materialInterfaceField
    ?? ctx.sphResidentRenderState?.materialInterfaceField
    ?? null,
  gasPressureSummary = null,
  pressureInterfaceGridForceAdmission = ctx.currentPressureInterfaceGridForceAdmission(),
  pressureInterfaceGasCellFieldAdmission = null,
  pressureInterfaceGasCellFieldImport = null,
  residentProductMass = null,
  reactionSummary = null,
  reactionTable = ctx.sphReactionTable,
  gasCellEosProducerStageResult = null,
  residentAuthorityHost = null,
  residentComputeManagerMode = null,
  pressureInterfaceGasCellFieldImportSourceTaskId = null,
  pressureInterfaceGasCellFieldImportStateKey = null,
  pressureInterfaceGasCellFieldImportExpectedSourceTaskId = null,
  pressureInterfaceGasCellFieldImportExpectedSpatialGenerationId = null,
  pressureInterfaceGasCellFieldImportExpectedEpochIdentity = null,
  diagnosticGasProducerRefresh = false,
  source = 'resident-pressure-interface-physics-refresh',
  sourceCadence = null,
  publicationGuard = null
} = {}) {
  const releasePressureInterfaceArtifactLease = ctx.residentGpuArtifactRetirementBarrier.acquire();
  try {
  const pressureInterfacePublicationAllowed = () => {
    if (typeof publicationGuard !== 'function') return true;
    try {
      return publicationGuard() === true;
    } catch {
      return false;
    }
  };
  const stalePressureInterfaceState = () => ({
    schema: 'peercompute.ulg.sph-pressure-interface-state.v0',
    status: 'resident-pressure-interface-refresh-stale',
    source,
    sourceCadence,
    reason: 'pressure-interface publication guard rejected stale work',
    pressureInterfaceForceRowsBufferRetained: false,
    pressureInterfaceGridForceAdmissionApproved: false,
    scientificValidation: false,
    gasValidation: false,
    sphValidation: false,
    fullPhysicsValidation: false
  });
  const effectiveResidentAuthorityHost = ctx.resolveSceneResidentAuthorityHost(residentAuthorityHost);
  const resolvedDeviceResult = device
    ? { status: 'webgpu-device-ready', reason: 'provided device', device }
    : (deviceResult || (preferWebGpu ? await ctx.requestCachedOpticalGpuDevice(overrideNavigatorRef) : null));
  const resolvedDevice = device || resolvedDeviceResult?.device || null;
  if (!pressureInterfacePublicationAllowed()) {
    return stalePressureInterfaceState();
  }
  // Pressure/interface physics owns the retained gas source. Visual refresh
  // is a read-only consumer of an already admitted exact-generation import;
  // it must never manufacture a second producer chain merely because direct
  // execution was selected.
  const reusablePressureInterfaceGasCellFieldImport = pressureInterfaceGasCellFieldImport;
  const suppliedImportReady = ctx.pressureInterfaceGasCellFieldImportReadyForScene(
    reusablePressureInterfaceGasCellFieldImport,
    {
      expectedDevice: resolvedDevice,
      expectedStateKey: pressureInterfaceGasCellFieldImportStateKey,
      expectedSourceTaskId: pressureInterfaceGasCellFieldImportExpectedSourceTaskId,
      expectedSpatialGasLedgerGenerationId:
        pressureInterfaceGasCellFieldImportExpectedSpatialGenerationId,
      expectedEpochIdentity: pressureInterfaceGasCellFieldImportExpectedEpochIdentity
    }
  );
  let effectiveGasPressureSummaryForProducer = gasPressureSummary;
  let spatialGasLedgerProducerStageRequest = null;
  if (
    diagnosticGasProducerRefresh === true
    && !suppliedImportReady
    && !gasCellEosProducerStageResult
    && !ctx.pressureInterfaceSpatialGasSpeciesLedgerReady(ctx.pressureInterfaceSpatialGasSpeciesLedgerFromSummary(effectiveGasPressureSummaryForProducer))
  ) {
    spatialGasLedgerProducerStageRequest = await ctx.submitSceneSpatialGasLedgerProducerStageForPressureInterface({
      residentAuthorityHost: effectiveResidentAuthorityHost,
      gasPressureSummary,
      residentProductMass,
      reactionSummary,
      reactionTable,
      preferWebGpu,
      navigatorRef: overrideNavigatorRef,
      device,
      deviceResult,
      cacheKey: pressureInterfaceGasCellFieldImportSourceTaskId
        || `ulg:scene-spatial-gas-ledger-producer:${source}:${pressureInterfaceGasCellFieldImportStateKey || 'active'}`,
      stateKey: pressureInterfaceGasCellFieldImportStateKey,
      source,
      sourceCadence,
      sourceTaskId: pressureInterfaceGasCellFieldImportSourceTaskId,
      sourceStage: 'residentProductMass',
      boxDimsM: gasPressureSummary?.boxDimsM || ctx.dims
    });
    if (ctx.pressureInterfaceSpatialGasSpeciesLedgerReady(spatialGasLedgerProducerStageRequest?.spatialGasSpeciesLedger)) {
      effectiveGasPressureSummaryForProducer = {
        ...(gasPressureSummary || {}),
        schema: gasPressureSummary?.schema || 'peercompute.ulg.sph-sealed-gas-pressure-summary.v0',
        status: gasPressureSummary?.status || 'spatial-gas-ledger-producer-pressure-summary-local',
        source: gasPressureSummary?.source || 'spatial-gas-ledger-producer-stage',
        spatialGasSpeciesLedger: spatialGasLedgerProducerStageRequest.spatialGasSpeciesLedger,
        spatialGasSpeciesLedgerSchema: spatialGasLedgerProducerStageRequest.spatialGasSpeciesLedger.schema,
        spatialGasSpeciesLedgerStatus: spatialGasLedgerProducerStageRequest.spatialGasSpeciesLedger.status,
        residentSpatialGasSpeciesLedgerStatus: 'resident-spatial-gas-species-ledger-available'
      };
    }
  }
  if (!pressureInterfacePublicationAllowed()) {
    return stalePressureInterfaceState();
  }
  let effectiveGasCellEosProducerStageResult = gasCellEosProducerStageResult;
  let gasCellEosProducerStageRequest = null;
  if (
    diagnosticGasProducerRefresh === true
    && !suppliedImportReady
    && !effectiveGasCellEosProducerStageResult
  ) {
    gasCellEosProducerStageRequest = await ctx.submitSceneGasCellEosProducerStageForPressureInterface({
      residentAuthorityHost: effectiveResidentAuthorityHost,
      gasPressureSummary: effectiveGasPressureSummaryForProducer,
      preferWebGpu,
      navigatorRef: overrideNavigatorRef,
      device,
      deviceResult,
      cacheKey: pressureInterfaceGasCellFieldImportSourceTaskId
        || `ulg:scene-gas-cell-eos-producer:${source}:${pressureInterfaceGasCellFieldImportStateKey || 'active'}`,
      stateKey: pressureInterfaceGasCellFieldImportStateKey,
      source,
      sourceCadence,
      sourceTaskId: pressureInterfaceGasCellFieldImportSourceTaskId,
      sourceStage: 'residentGasPressure'
    });
    if (gasCellEosProducerStageRequest?.gasCellEosProducerStageResultReady) {
      effectiveGasCellEosProducerStageResult = gasCellEosProducerStageRequest.gasCellEosProducerStageResult;
    }
  }
  // Every path above this point that can yield has completed. Recheck the
  // caller-issued publication admission before invoking authority-host
  // publishers, allocating retained force rows, or mutating scene state.
  // JavaScript run-to-completion then makes the remaining publication
  // transaction atomic with respect to reset/invalidation callbacks.
  if (!pressureInterfacePublicationAllowed()) {
    return stalePressureInterfaceState();
  }
  const pressureInterfaceGasCellFieldImportPublication = reusablePressureInterfaceGasCellFieldImport
    ? {
        schema: 'peercompute.ulg.sph-scene-pressure-interface-gas-cell-field-import-publication.v0',
        status: suppliedImportReady
          ? 'pressure-interface-gas-cell-field-import-reused'
          : 'pressure-interface-gas-cell-field-import-supplied-not-ready',
        blocker: suppliedImportReady
          ? null
          : (reusablePressureInterfaceGasCellFieldImport.status || 'pressure-interface-gas-cell-field-import-not-ready'),
        source,
        sourceCadence,
        pressureInterfaceGasCellFieldImport: reusablePressureInterfaceGasCellFieldImport,
        pressureInterfaceGasCellFieldImportReady: suppliedImportReady,
        pressureInterfaceGasCellFieldImportSchema: reusablePressureInterfaceGasCellFieldImport.schema || null,
        pressureInterfaceGasCellFieldImportStatus: reusablePressureInterfaceGasCellFieldImport.status || null,
        pressureInterfaceGasCellFieldImportSourceHotBufferKey: reusablePressureInterfaceGasCellFieldImport.sourceHotBufferKey || null,
        pressureInterfaceGasCellFieldAdmission: reusablePressureInterfaceGasCellFieldImport.pressureInterfaceGasCellFieldAdmission
          || reusablePressureInterfaceGasCellFieldImport.admission
          || null,
        pressureInterfaceGasCellFieldAdmissionSchema: (
          reusablePressureInterfaceGasCellFieldImport.pressureInterfaceGasCellFieldAdmission
          || reusablePressureInterfaceGasCellFieldImport.admission
        )?.schema || null,
        pressureInterfaceGasCellFieldAdmissionStatus: (
          reusablePressureInterfaceGasCellFieldImport.pressureInterfaceGasCellFieldAdmission
          || reusablePressureInterfaceGasCellFieldImport.admission
        )?.status || null,
        pressureInterfaceGasCellFieldAdmissionApproved: (
          reusablePressureInterfaceGasCellFieldImport.pressureInterfaceGasCellFieldAdmission
          || reusablePressureInterfaceGasCellFieldImport.admission
        )?.gasCellFieldConsumptionApproved === true,
        retainedGasPressureBufferRefs: [...(reusablePressureInterfaceGasCellFieldImport.retainedGasPressureBufferRefs || [])],
        workerRetainedGasPressureBufferRefs: [...(reusablePressureInterfaceGasCellFieldImport.workerRetainedGasPressureBufferRefs || [])],
        authoritativeStateMutation: false,
        stateManagerAdmissionRequired: true,
        scientificValidation: false,
        gasValidation: false,
        sphValidation: false,
        fullPhysicsValidation: false
      }
    : ctx.publishScenePressureInterfaceGasCellFieldImportSource({
        residentAuthorityHost: effectiveResidentAuthorityHost,
        gasPressureSummary: effectiveGasPressureSummaryForProducer,
        gasCellEosProducerStageResult: effectiveGasCellEosProducerStageResult,
        pressureInterfaceGasCellFieldAdmission,
        cacheKey: pressureInterfaceGasCellFieldImportSourceTaskId
          || `ulg:scene-pressure-interface-gas-cell-field-import:${source}:${pressureInterfaceGasCellFieldImportStateKey || 'active'}`,
        stateKey: pressureInterfaceGasCellFieldImportStateKey,
        source,
        sourceCadence,
        sourceTaskId: pressureInterfaceGasCellFieldImportSourceTaskId,
        sourceStage: 'residentGasPressure',
        allowSummaryGasCellFieldImport: false
      });
  const effectivePressureInterfaceGasCellFieldImport = pressureInterfaceGasCellFieldImportPublication
    ?.pressureInterfaceGasCellFieldImportReady
    ? pressureInterfaceGasCellFieldImportPublication.pressureInterfaceGasCellFieldImport
    : null;
  const normalizedPressureInterfaceGasCellFieldImport = ctx.normalizePressureInterfaceGasCellFieldImport(
    effectivePressureInterfaceGasCellFieldImport
  );
  const retainedPressureInterfaceGasCellField =
    ctx.retainedGasCellFieldMetadataFromImport(normalizedPressureInterfaceGasCellFieldImport);
  const effectivePressureInterfaceGasCellField =
    effectivePressureInterfaceGasCellFieldImport?.gasCellFieldSnapshot
    || effectivePressureInterfaceGasCellFieldImport?.gasCellField
    || retainedPressureInterfaceGasCellField
    || null;
  const effectiveGasPressureSummary = effectivePressureInterfaceGasCellField && effectiveGasPressureSummaryForProducer
    ? {
        ...effectiveGasPressureSummaryForProducer,
        gasCellField: effectivePressureInterfaceGasCellField,
        pressureFeedback: effectiveGasPressureSummaryForProducer.pressureFeedback
          ? {
              ...effectiveGasPressureSummaryForProducer.pressureFeedback,
              gasCellField: effectivePressureInterfaceGasCellField
            }
          : effectiveGasPressureSummaryForProducer.pressureFeedback
      }
    : effectiveGasPressureSummaryForProducer;
  const pressureFeedback = ctx.pressureFeedbackFromGasPressureSummary(effectiveGasPressureSummary);
  const pressureInterfaceCoupling = ctx.gasPressureInterfaceCouplingSummary({
    pressureFeedback,
    materialInterfaceField
  });
  const pressureInterfaceForcePreview = ctx.gasPressureInterfaceForcePreview({
    pressureFeedback,
    materialInterfaceField,
    pressureInterfaceCoupling
  });
  const pressureInterfaceForceSolver = ctx.gasPressureInterfaceForceSolver({
    pressureFeedback,
    materialInterfaceField,
    pressureInterfaceCoupling
  });
  const directPressureInterfaceGridForceAdmission =
    residentComputeManagerMode === 'direct'
    ? ctx.createDirectResidentPressureInterfaceGridForceAdmission({
        pressureInterfaceForceSolver,
        strictReactionGate: effectiveGasPressureSummary?.strictReactionGate || null,
        producerDeviceId: webGpuDeviceId(resolvedDevice),
        residentComputeManagerMode
      })
    : null;
  // Never let an older direct admission authorize a current solver whose
  // gate is missing or blocked. Non-direct manager publications retain their
  // existing commit/admission path.
  const effectivePressureInterfaceGridForceAdmission =
    ctx.selectPressureInterfaceGridForceAdmissionForExecutionMode({
      residentComputeManagerMode,
      directAdmission: directPressureInterfaceGridForceAdmission,
      priorAdmission: pressureInterfaceGridForceAdmission
    });
  const admittedPressureInterfaceForceSolver = ctx.admitPressureInterfaceForceSolverForGridUpload({
    pressureInterfaceForceSolver,
    pressureInterfaceGridForceAdmission: effectivePressureInterfaceGridForceAdmission,
    device: resolvedDevice
  });
  const pressureInterfaceForceRowsUploadForState = ctx.uploadPressureInterfaceForceRowsBuffer({
    pressureInterfaceForceSolver: admittedPressureInterfaceForceSolver,
    pressureInterfaceGridForceAdmission: effectivePressureInterfaceGridForceAdmission,
    device: resolvedDevice
  });
  const state = ctx.buildSphResidentPressureInterfaceStateSummary({
    materialInterfaceField,
    gasPressureSummary: effectiveGasPressureSummary,
    pressureInterfaceCoupling,
    pressureInterfaceForcePreview,
    pressureInterfaceForceSolver: admittedPressureInterfaceForceSolver,
    pressureInterfaceForceRowsUpload: pressureInterfaceForceRowsUploadForState,
    pressureInterfaceGridForceAdmission: effectivePressureInterfaceGridForceAdmission,
    pressureInterfaceGasCellFieldImportPublication,
    spatialGasLedgerProducerStageRequest,
    gasCellEosProducerStageRequest,
    source,
    sourceCadence
  });
  ctx.scene.userData.sphPressureInterfaceGasCellFieldImportPublication = pressureInterfaceGasCellFieldImportPublication;
  ctx.scene.userData.sphPressureInterfaceGasCellFieldImport = state.pressureInterfaceGasCellFieldImport || null;
  return ctx.publishSphResidentPressureInterfaceState(state);
  } finally {
    releasePressureInterfaceArtifactLease();
  }
}

import {
  destroyMlsMpmGpuParticleBuffers,
  destroySphGpuParticleBuffers,
  mlsMpmGpuParticleUploadMatchesDevice,
  sphGpuParticleUploadMatchesDevice,
  ULG_MLS_MPM_GPU_PARTICLE_BUFFER_SET_SCHEMA,
  ULG_SPH_GPU_PARTICLE_BUFFER_SET_SCHEMA,
  uploadMlsMpmGpuParticleBuffers,
  uploadSphGpuParticleBuffers
} from '../runtime/sph/sphGpuBuffers.js';
import {
  webGpuBufferDevice
} from '../runtime/sph/sphGpuDeviceIdentity.js';
import {
  runMlsMpmP2gGridProjectionWithOptionalWebGpu
} from '../runtime/sph/sphGridGpuKernel.js';
import {
  runMlsMpmMechanicsPredictWithOptionalWebGpu
} from '../runtime/sph/sphMechanicsGpuKernel.js';
import {
  registerQueueOrderedCleanupClaim
} from '../runtime/webgpuComputeLayout.js';
import {
  pressureConsumerQueueEvidenceFromExecution
} from './sphSceneForegroundValidationRunner.js';

export function publishMlsMpmResidentStepArtifactsRecord(ctx, step, signature, {
  stepsExecution = null,
  stepsSignature = null,
  queueOrderedCleanupEligible = false
} = {}) {
  const residentExecutionGeneration = ctx.finiteNumberOrNull(
    stepsExecution?.residentExecutionGeneration
      ?? step?.residentExecutionGeneration
      ?? ctx.mlsMpmResidentExecutionGeneration
  );
  if (stepsExecution) {
    stepsExecution.residentExecutionGeneration = residentExecutionGeneration;
    stepsExecution.currentResidentExecutionGeneration = ctx.mlsMpmResidentExecutionGeneration;
    stepsExecution.signature = stepsSignature ?? stepsExecution.signature ?? null;
  }
  if (step) {
    step.residentExecutionGeneration = residentExecutionGeneration;
    step.currentResidentExecutionGeneration = ctx.mlsMpmResidentExecutionGeneration;
    step.signature = signature ?? step.signature ?? null;
  }
  const publishedExecution = stepsExecution || step || null;
  if (
    queueOrderedCleanupEligible === true
    && publishedExecution
    && !ctx.residentExecutionCleanupClaimRecords.has(publishedExecution)
  ) {
    const cleanupState = {
      preserveBuffers: Object.freeze([]),
      preserveResidentProductMassHandles: Object.freeze([]),
      queueOrderedFinalConsumer: null
    };
    const cleanup = () => ctx.destroyCapturedMlsMpmResidentExecutionArtifacts({
      residentSteps: stepsExecution,
      residentStep: stepsExecution ? null : step,
      preserveResidentProductMassHandles:
        cleanupState.preserveResidentProductMassHandles,
      preserveBuffers: cleanupState.preserveBuffers,
      queueOrderedFinalConsumer:
        cleanupState.queueOrderedFinalConsumer
    });
    const producerClaim = registerQueueOrderedCleanupClaim(
      ctx.residentExecutionCleanupClaimIssuer,
      webGpuBufferDevice(
        publishedExecution?.nextParticleUploads
          ?.sphParticleUpload?.stateBuffer
        ?? publishedExecution?.finalStep?.nextParticleUploads
          ?.sphParticleUpload?.stateBuffer
      ),
      {
        producerOutput: publishedExecution,
        cleanup
      }
    );
    ctx.residentExecutionCleanupClaimRecords.set(
      publishedExecution,
      {
        producerClaim,
        producerOutput: publishedExecution,
        cleanup,
        cleanupState,
        finalConsumer: null
      }
    );
  }
  ctx.mlsMpmResidentSteps = stepsExecution;
  ctx.mlsMpmResidentStepsSignature = stepsSignature;
  ctx.scene.userData.mlsMpmResidentSteps = stepsExecution;
  ctx.mlsMpmResidentStep = step;
  ctx.mlsMpmResidentStepSignature = stepsExecution ? null : signature;
  ctx.mlsMpmP2gGridProjection = step?.p2gGridProjection ?? null;
  ctx.mlsMpmP2gGridProjectionSignature = signature;
  ctx.mlsMpmGridUpdate = step?.gridUpdate ?? null;
  ctx.mlsMpmGridUpdateSignature = signature;
  ctx.mlsMpmG2pReconstruction = step?.g2pReconstruction ?? null;
  ctx.mlsMpmG2pReconstructionSignature = signature;
  ctx.scene.userData.mlsMpmResidentStep = step;
  ctx.scene.userData.mlsMpmP2gGridProjection = ctx.mlsMpmP2gGridProjection;
  ctx.scene.userData.mlsMpmGridUpdate = ctx.mlsMpmGridUpdate;
  ctx.scene.userData.mlsMpmG2pReconstruction = ctx.mlsMpmG2pReconstruction;
  const nextSchroederPhaseVolumeAssignmentOverlayFeedback =
    ctx.createSchroederPhaseVolumeAssignmentOverlayFeedbackCacheEntry({
      residentExecution: stepsExecution || step || null,
      residentExecutionGeneration,
      currentResidentExecutionGeneration: ctx.mlsMpmResidentExecutionGeneration,
      source: 'resident-step-publication'
    });
  const previousSchroederPhaseVolumeAssignmentOverlayFeedback =
    ctx.schroederPhaseVolumeAssignmentOverlayFeedback || null;
  if (nextSchroederPhaseVolumeAssignmentOverlayFeedback.ready) {
    ctx.schroederPhaseVolumeAssignmentOverlayFeedback =
      nextSchroederPhaseVolumeAssignmentOverlayFeedback;
  } else if (
    ctx.schroederPhaseVolumeAssignmentOverlayFeedback?.residentExecutionGeneration
    !== residentExecutionGeneration
  ) {
    ctx.schroederPhaseVolumeAssignmentOverlayFeedback = null;
  }
  const previousOverlayBuffer = previousSchroederPhaseVolumeAssignmentOverlayFeedback
    ?.phaseVolumeAssignmentOverlay?.levelUpdateBuffer || null;
  const currentOverlayBuffer = ctx.schroederPhaseVolumeAssignmentOverlayFeedback
    ?.phaseVolumeAssignmentOverlay?.levelUpdateBuffer || null;
  if (
    previousSchroederPhaseVolumeAssignmentOverlayFeedback
    && previousSchroederPhaseVolumeAssignmentOverlayFeedback
      !== ctx.schroederPhaseVolumeAssignmentOverlayFeedback
    && previousOverlayBuffer
    && previousOverlayBuffer !== currentOverlayBuffer
  ) {
    previousSchroederPhaseVolumeAssignmentOverlayFeedback
      .releaseSchroederPhaseVolumeOverlayTransfer?.({
        reason: currentOverlayBuffer
          ? 'phase-volume-overlay-cache-replaced'
          : 'phase-volume-overlay-cache-cleared',
        queueOrderedFinalConsumer:
          publishedExecution
            ?.queueOrderedPriorResidentExecutionFinalConsumer
          ?? null
      });
  }
  const schroederPhaseVolumeAssignmentOverlayFeedbackSummary =
    ctx.summarizeSchroederPhaseVolumeAssignmentOverlayFeedback(
      ctx.schroederPhaseVolumeAssignmentOverlayFeedback
        || nextSchroederPhaseVolumeAssignmentOverlayFeedback
    );
  if (stepsExecution) {
    stepsExecution.schroederPhaseVolumeAssignmentOverlayFeedback =
      schroederPhaseVolumeAssignmentOverlayFeedbackSummary;
  }
  if (step) {
    step.schroederPhaseVolumeAssignmentOverlayFeedback =
      schroederPhaseVolumeAssignmentOverlayFeedbackSummary;
  }
  ctx.scene.userData.schroederPhaseVolumeAssignmentOverlayFeedback =
    schroederPhaseVolumeAssignmentOverlayFeedbackSummary;
  ctx.renderer.userData.schroederPhaseVolumeAssignmentOverlayFeedback =
    schroederPhaseVolumeAssignmentOverlayFeedbackSummary;
    const schroederPhaseVolumeDiagnostics =
      ctx.summarizeSchroederPhaseVolumeDiagnosticStatus(stepsExecution || step || null);
    if (stepsExecution) {
      stepsExecution.schroederPhaseVolumeDiagnostics = schroederPhaseVolumeDiagnostics;
    }
    if (step) {
      step.schroederPhaseVolumeDiagnostics = schroederPhaseVolumeDiagnostics;
    }
    ctx.scene.userData.schroederPhaseVolumeDiagnostics = schroederPhaseVolumeDiagnostics;
    ctx.renderer.userData.schroederPhaseVolumeDiagnostics = schroederPhaseVolumeDiagnostics;
  const residentRenderSource = ctx.createResidentRenderSourceMetadata({
    residentSteps: stepsExecution,
    finalStep: step,
    residentExecutionGeneration,
    currentResidentExecutionGeneration: ctx.mlsMpmResidentExecutionGeneration,
    stepsSignature,
    stepSignature: signature,
    renderOwnershipPolicy:
      ctx.scene.userData.sphPeerComputeRenderOwnershipPolicy || ctx.sceneRenderOwnershipPolicy || null,
    // Same live proxy-backend inputs as the render-refresh metadata pass
    // (see that call site): a null capability here flip-flops the
    // selection back to blocked every publication.
    schroederRenderProxyRendererCapability: (
      ctx.sphResidentSurfaceDrawRenderBridge?.rendererBridge === ctx.SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE
        ? ctx.resolveSphNativeWebGpuSurfaceVisibleConsumerCapability({
          bridge: ctx.sphResidentSurfaceDrawRenderBridge,
          surfaceDraw: ctx.sphResidentSurfaceDraw
        })
        : null
    ),
    schroederRenderProxyRenderBridgeMode: ctx.sphResidentSurfaceDraw?.visibleRendererBridge ?? null,
    schroederRenderProxyRenderBridgeStatus: ctx.sphResidentSurfaceDraw?.renderBridgeStatus ?? null,
    schroederRenderProxyPixelValidationStatus:
      ctx.sphResidentSurfaceDrawRenderBridge?.pixelValidationStatus ?? 'not-run',
    schroederRenderProxyBackendPreference:
      ctx.scene.userData.sphSchroederRenderProxyOverlayEnabled === true ? 'auto' : 'disabled',
    source: 'resident-step-publication'
  });
  ctx.scene.userData.mlsMpmResidentPublishedRenderSource = residentRenderSource;
  ctx.scene.userData.schroederRenderSource = residentRenderSource.schroederRenderSource || null;
  ctx.renderer.userData.schroederRenderSource = residentRenderSource.schroederRenderSource || null;
  ctx.scene.userData.schroederRenderProxyDescriptorPlan =
    residentRenderSource.schroederRenderProxyDescriptorPlan || null;
  ctx.renderer.userData.schroederRenderProxyDescriptorPlan =
    residentRenderSource.schroederRenderProxyDescriptorPlan || null;
  ctx.scene.userData.schroederRenderProxyVisibleConsumer =
    residentRenderSource.schroederRenderProxyVisibleConsumer || null;
  ctx.renderer.userData.schroederRenderProxyVisibleConsumer =
    residentRenderSource.schroederRenderProxyVisibleConsumer || null;
  ctx.scene.userData.schroederRenderProxyDrawSource =
    residentRenderSource.schroederRenderProxyDrawSource || null;
  ctx.renderer.userData.schroederRenderProxyDrawSource =
    residentRenderSource.schroederRenderProxyDrawSource || null;
  ctx.scene.userData.schroederRenderProxyBackendSelection =
    residentRenderSource.schroederRenderProxyBackendSelection || null;
  ctx.renderer.userData.schroederRenderProxyBackendSelection =
    residentRenderSource.schroederRenderProxyBackendSelection || null;
  const markRenderArtifactStale = (target, reason) => {
    if (!target) return;
    target.residentRenderSourceStaleAfterPublish = true;
    target.residentRenderSourceStaleReason = reason;
    target.residentRenderSourceStaleAgainst = residentRenderSource;
    target.sourceResidentRenderSourceStatus = 'resident-render-source-stale-or-unknown';
    target.sourceResidentCurrentExecutionGeneration = residentRenderSource.currentResidentExecutionGeneration;
    target.sourceResidentExecutionGenerationMatchesCurrent = false;
    target.sourceResidentRetainedPrevious = true;
    target.sourceResidentRetentionReason = reason;
  };
  markRenderArtifactStale(
    ctx.sphResidentRenderState,
    'resident mechanics output was published after the last resident render refresh'
  );
  markRenderArtifactStale(
    ctx.sphResidentSurfaceDraw,
    'resident mechanics output was published after the current surface draw buffers'
  );
  markRenderArtifactStale(
    ctx.sphResidentSurfaceDrawRenderBridge,
    'resident mechanics output was published after the current render bridge'
  );
  ctx.maybeRunWorkerOffscreenResidentStageChainAuto({
    reason: 'resident-step-artifacts-published',
    sourceExecution: stepsExecution || step || null
  });
}

export async function refreshSphGpuParticleBuffersRecord(ctx, {
  preferWebGpu = true,
  force = false,
  navigatorRef: overrideNavigatorRef = ctx.navigatorRef,
  device = null,
  deviceResult = null,
  authorityGeneration = null
} = {}) {
  if (!ctx.sphGpuParticleState) {
    ctx.clearSphGpuParticleUpload();
    return null;
  }
  const sourceSphGpuParticleState = ctx.sphGpuParticleState;
  const signature = ctx.sphGpuParticleSignature(sourceSphGpuParticleState);
  const uploadGeneration = ctx.residentParticleUploadGeneration;
  let requestToken = null;
  const authorityIsCurrent = () => (
    authorityGeneration === null
    || authorityGeneration === undefined
    || !ctx.residentExecutionGenerationIsStale(authorityGeneration)
  );
  const staleSphUpload = () => (
    !ctx.running
    || !authorityIsCurrent()
    || (requestToken !== null && !ctx.sphGpuParticleUploadRequestGate.isLatest(requestToken))
    || uploadGeneration !== ctx.residentParticleUploadGeneration
    || ctx.sphGpuParticleSignature(ctx.sphGpuParticleState) !== signature
  );
  const staleUpload = (reason) => ({
    schema: ULG_SPH_GPU_PARTICLE_BUFFER_SET_SCHEMA,
    status: 'stale-upload-discarded',
    sourceSchema: sourceSphGpuParticleState.schema,
    particleCount: sourceSphGpuParticleState.particleCount,
    reason,
    scientificValidation: false,
    sphValidation: false,
    phaseChangeValidation: false,
    fullPhysicsValidation: false
  });
  if (staleSphUpload()) {
    return staleUpload('resident execution generation is stale before SPH particle upload');
  }
  const deviceRequestKey = device || deviceResult?.device || overrideNavigatorRef || null;
  if (
    !force
    && ctx.pendingSphGpuParticleUpload?.signature === signature
    && ctx.pendingSphGpuParticleUpload?.generation === uploadGeneration
    && ctx.pendingSphGpuParticleUpload?.authorityGeneration === authorityGeneration
    && ctx.pendingSphGpuParticleUpload?.deviceRequestKey === deviceRequestKey
    && ctx.pendingSphGpuParticleUpload?.preferWebGpu === preferWebGpu
  ) {
    return ctx.pendingSphGpuParticleUpload.promise;
  }
  requestToken = ctx.sphGpuParticleUploadRequestGate.begin();
  const promise = (async () => {
    const resolvedDeviceResult = ctx.admitSphSceneWebGpuDeviceResult(preferWebGpu
      ? (device
        ? { status: 'webgpu-device-ready', reason: 'provided device', device }
        : (deviceResult || await ctx.requestCachedOpticalGpuDevice(overrideNavigatorRef)))
      : null);
    if (staleSphUpload()) {
      return staleUpload('SPH particle upload authority changed during device acquisition');
    }
    if (resolvedDeviceResult?.knownLostDeviceBlocked) {
      return staleUpload('known-lost device rejected before SPH particle cache mutation');
    }
    const resolvedDevice = resolvedDeviceResult?.device || null;
    const cachedUploadMatches = preferWebGpu
      ? sphGpuParticleUploadMatchesDevice(ctx.sphGpuParticleUpload, resolvedDevice)
      : ctx.sphGpuParticleUpload?.status === 'not-requested';
    if (
      !force
      && ctx.sphGpuParticleUploadSignature === signature
      && cachedUploadMatches
    ) {
      return ctx.sphGpuParticleUpload;
    }
    if (ctx.sphGpuParticleUpload?.status === 'webgpu-uploaded') {
      ctx.clearSphGpuParticleUpload({ invalidatePending: false });
    }
    if (!preferWebGpu) {
      const upload = {
        schema: ULG_SPH_GPU_PARTICLE_BUFFER_SET_SCHEMA,
        status: 'not-requested',
        sourceSchema: sourceSphGpuParticleState.schema,
        particleCount: sourceSphGpuParticleState.particleCount,
        reason: 'WebGPU SPH particle upload not requested',
        scientificValidation: false,
        sphValidation: false,
        phaseChangeValidation: false,
        fullPhysicsValidation: false
      };
      if (staleSphUpload()) return { ...upload, status: 'stale-upload-discarded' };
      ctx.sphGpuParticleUpload = upload;
      ctx.sphGpuParticleUploadSignature = signature;
      ctx.scene.userData.sphGpuParticleUpload = upload;
      return upload;
    }
    if (!resolvedDevice) {
      const upload = {
        schema: ULG_SPH_GPU_PARTICLE_BUFFER_SET_SCHEMA,
        status: resolvedDeviceResult.status,
        sourceSchema: sourceSphGpuParticleState.schema,
        particleCount: sourceSphGpuParticleState.particleCount,
        reason: resolvedDeviceResult.reason,
        fallback: 'cpu-packed-buffer',
        scientificValidation: false,
        sphValidation: false,
        phaseChangeValidation: false,
        fullPhysicsValidation: false
      };
      if (staleSphUpload()) return { ...upload, status: 'stale-upload-discarded' };
      ctx.sphGpuParticleUpload = upload;
      ctx.sphGpuParticleUploadSignature = signature;
      ctx.scene.userData.sphGpuParticleUpload = upload;
      return upload;
    }
    const upload = uploadSphGpuParticleBuffers(resolvedDevice, sourceSphGpuParticleState,
      { initialStorageGeneration: Math.max(1, uploadGeneration + 1) });
    const sourcePhysicsTick = ctx.residentSpatialEpochU32(
      sourceSphGpuParticleState.physicsTick
        ?? sourceSphGpuParticleState.step
    );
    const sourcePhysicsSubstep = ctx.residentSpatialEpochU32(
      sourceSphGpuParticleState.physicsSubstep ?? 0
    );
    if (sourcePhysicsTick == null || sourcePhysicsSubstep == null) {
      destroySphGpuParticleBuffers(upload);
      throw new RangeError(
        'SPH particle upload requires exact u32 physicsTick and physicsSubstep authority'
      );
    }
    upload.signature = signature;
    upload.step = sourceSphGpuParticleState.step;
    upload.physicsTick = sourcePhysicsTick;
    upload.physicsSubstep = sourcePhysicsSubstep;
    upload.time = sourceSphGpuParticleState.time;
    // A fresh CPU-packed SPH/mechanics upload pair is the scene-issued
    // resident source family. The resident sequence already interprets an
    // omitted source slot as logical slot 0; publish that identity on both
    // typed uploads so time-zero evidence can prove their shared carrier
    // lineage before any physics step runs.
    upload.slot = 0;
    upload.sourceSlot = 0;
    upload.nextSlot = 0;
    upload.storageGeneration = Math.max(1, uploadGeneration + 1);
    upload.bufferFamilyGeneration = upload.storageGeneration;
    upload.positionEpoch = sourceSphGpuParticleState.positionEpoch;
    upload.topologyEpoch = sourceSphGpuParticleState.topologyEpoch;
    upload.chartEpoch = sourceSphGpuParticleState.chartEpoch;
    upload.levelEpoch = sourceSphGpuParticleState.levelEpoch;
    upload.supportEpoch = sourceSphGpuParticleState.supportEpoch;
    if (staleSphUpload()) {
      destroySphGpuParticleBuffers(upload);
      return { ...upload, status: 'stale-upload-discarded' };
    }
    const retiredUpload = ctx.sphGpuParticleUpload;
    ctx.sphGpuParticleUpload = upload;
    ctx.sphGpuParticleUploadSignature = signature;
    ctx.scene.userData.sphGpuParticleUpload = upload;
    ctx.retireSphGpuParticleUpload(retiredUpload);
    return upload;
  })();
  ctx.pendingSphGpuParticleUpload = {
    signature,
    generation: uploadGeneration,
    requestToken,
    authorityGeneration,
    deviceRequestKey,
    preferWebGpu,
    promise
  };
  try {
    return await promise;
  } finally {
    if (ctx.pendingSphGpuParticleUpload?.promise === promise) ctx.pendingSphGpuParticleUpload = null;
  }
}

export async function refreshMlsMpmGpuParticleBuffersRecord(ctx, {
  preferWebGpu = true,
  force = false,
  navigatorRef: overrideNavigatorRef = ctx.navigatorRef,
  device = null,
  deviceResult = null,
  authorityGeneration = null
} = {}) {
  if (!ctx.mlsMpmGpuParticleState) {
    ctx.clearMlsMpmGpuParticleUpload();
    return null;
  }
  const sourceMlsMpmGpuParticleState = ctx.mlsMpmGpuParticleState;
  const signature = ctx.mlsMpmGpuParticleSignature(sourceMlsMpmGpuParticleState);
  const uploadGeneration = ctx.residentParticleUploadGeneration;
  let requestToken = null;
  const authorityIsCurrent = () => (
    authorityGeneration === null
    || authorityGeneration === undefined
    || !ctx.residentExecutionGenerationIsStale(authorityGeneration)
  );
  const staleMlsMpmUpload = () => (
    !ctx.running
    || !authorityIsCurrent()
    || (requestToken !== null && !ctx.mlsMpmGpuParticleUploadRequestGate.isLatest(requestToken))
    || uploadGeneration !== ctx.residentParticleUploadGeneration
    || ctx.mlsMpmGpuParticleSignature(ctx.mlsMpmGpuParticleState) !== signature
  );
  const staleUpload = (reason) => ({
    schema: ULG_MLS_MPM_GPU_PARTICLE_BUFFER_SET_SCHEMA,
    status: 'stale-upload-discarded',
    sourceSchema: sourceMlsMpmGpuParticleState.schema,
    particleCount: sourceMlsMpmGpuParticleState.particleCount,
    reason,
    scientificValidation: false,
    sphValidation: false,
    phaseChangeValidation: false,
    fullPhysicsValidation: false
  });
  if (staleMlsMpmUpload()) {
    return staleUpload('resident execution generation is stale before MLS-MPM particle upload');
  }
  const deviceRequestKey = device || deviceResult?.device || overrideNavigatorRef || null;
  if (
    !force
    && ctx.pendingMlsMpmGpuParticleUpload?.signature === signature
    && ctx.pendingMlsMpmGpuParticleUpload?.generation === uploadGeneration
    && ctx.pendingMlsMpmGpuParticleUpload?.authorityGeneration === authorityGeneration
    && ctx.pendingMlsMpmGpuParticleUpload?.deviceRequestKey === deviceRequestKey
    && ctx.pendingMlsMpmGpuParticleUpload?.preferWebGpu === preferWebGpu
  ) {
    return ctx.pendingMlsMpmGpuParticleUpload.promise;
  }
  requestToken = ctx.mlsMpmGpuParticleUploadRequestGate.begin();
  const promise = (async () => {
    const resolvedDeviceResult = ctx.admitSphSceneWebGpuDeviceResult(preferWebGpu
      ? (device
        ? { status: 'webgpu-device-ready', reason: 'provided device', device }
        : (deviceResult || await ctx.requestCachedOpticalGpuDevice(overrideNavigatorRef)))
      : null);
    if (staleMlsMpmUpload()) {
      return staleUpload('MLS-MPM particle upload authority changed during device acquisition');
    }
    if (resolvedDeviceResult?.knownLostDeviceBlocked) {
      return staleUpload('known-lost device rejected before MLS-MPM particle cache mutation');
    }
    const resolvedDevice = resolvedDeviceResult?.device || null;
    const cachedUploadMatches = preferWebGpu
      ? mlsMpmGpuParticleUploadMatchesDevice(ctx.mlsMpmGpuParticleUpload, resolvedDevice)
      : ctx.mlsMpmGpuParticleUpload?.status === 'not-requested';
    if (
      !force
      && ctx.mlsMpmGpuParticleUploadSignature === signature
      && cachedUploadMatches
    ) {
      return ctx.mlsMpmGpuParticleUpload;
    }
    if (ctx.mlsMpmGpuParticleUpload?.status === 'webgpu-uploaded') {
      ctx.clearMlsMpmGpuParticleUpload({ invalidatePending: false });
    }
    if (!preferWebGpu) {
      const upload = {
        schema: ULG_MLS_MPM_GPU_PARTICLE_BUFFER_SET_SCHEMA,
        status: 'not-requested',
        sourceSchema: sourceMlsMpmGpuParticleState.schema,
        particleCount: sourceMlsMpmGpuParticleState.particleCount,
        reason: 'WebGPU MLS-MPM particle upload not requested',
        scientificValidation: false,
        sphValidation: false,
        phaseChangeValidation: false,
        fullPhysicsValidation: false
      };
      if (staleMlsMpmUpload()) return { ...upload, status: 'stale-upload-discarded' };
      ctx.mlsMpmGpuParticleUpload = upload;
      ctx.mlsMpmGpuParticleUploadSignature = signature;
      ctx.scene.userData.mlsMpmGpuParticleUpload = upload;
      return upload;
    }
    if (!resolvedDevice) {
      const upload = {
        schema: ULG_MLS_MPM_GPU_PARTICLE_BUFFER_SET_SCHEMA,
        status: resolvedDeviceResult.status,
        sourceSchema: sourceMlsMpmGpuParticleState.schema,
        particleCount: sourceMlsMpmGpuParticleState.particleCount,
        reason: resolvedDeviceResult.reason,
        fallback: 'cpu-packed-buffer',
        scientificValidation: false,
        sphValidation: false,
        phaseChangeValidation: false,
        fullPhysicsValidation: false
      };
      if (staleMlsMpmUpload()) return { ...upload, status: 'stale-upload-discarded' };
      ctx.mlsMpmGpuParticleUpload = upload;
      ctx.mlsMpmGpuParticleUploadSignature = signature;
      ctx.scene.userData.mlsMpmGpuParticleUpload = upload;
      return upload;
    }
    const upload = uploadMlsMpmGpuParticleBuffers(resolvedDevice, sourceMlsMpmGpuParticleState,
      { initialStorageGeneration: Math.max(1, uploadGeneration + 1) });
    const sourcePhysicsTick = ctx.residentSpatialEpochU32(
      sourceMlsMpmGpuParticleState.physicsTick
        ?? sourceMlsMpmGpuParticleState.step
    );
    const sourcePhysicsSubstep = ctx.residentSpatialEpochU32(
      sourceMlsMpmGpuParticleState.physicsSubstep ?? 0
    );
    if (sourcePhysicsTick == null || sourcePhysicsSubstep == null) {
      destroyMlsMpmGpuParticleBuffers(upload);
      throw new RangeError(
        'MLS-MPM particle upload requires exact u32 physicsTick and physicsSubstep authority'
      );
    }
    upload.signature = signature;
    upload.step = sourceMlsMpmGpuParticleState.step;
    upload.physicsTick = sourcePhysicsTick;
    upload.physicsSubstep = sourcePhysicsSubstep;
    upload.time = sourceMlsMpmGpuParticleState.time;
    // Keep the scene-issued CPU-packed mechanics upload in the same
    // explicit logical source slot as its SPH state/thermo peer. This adds
    // provenance only; it does not copy, map, or advance either buffer.
    upload.slot = 0;
    upload.sourceSlot = 0;
    upload.nextSlot = 0;
    upload.storageGeneration = Math.max(1, uploadGeneration + 1);
    upload.bufferFamilyGeneration = upload.storageGeneration;
    if (staleMlsMpmUpload()) {
      destroyMlsMpmGpuParticleBuffers(upload);
      return { ...upload, status: 'stale-upload-discarded' };
    }
    const retiredUpload = ctx.mlsMpmGpuParticleUpload;
    ctx.mlsMpmGpuParticleUpload = upload;
    ctx.mlsMpmGpuParticleUploadSignature = signature;
    ctx.scene.userData.mlsMpmGpuParticleUpload = upload;
    ctx.retireMlsMpmGpuParticleUpload(retiredUpload);
    return upload;
  })();
  ctx.pendingMlsMpmGpuParticleUpload = {
    signature,
    generation: uploadGeneration,
    requestToken,
    authorityGeneration,
    deviceRequestKey,
    preferWebGpu,
    promise
  };
  try {
    return await promise;
  } finally {
    if (ctx.pendingMlsMpmGpuParticleUpload?.promise === promise) ctx.pendingMlsMpmGpuParticleUpload = null;
  }
}

export async function refreshSphThermalResponseGraphBuffersRecord(ctx, {
  preferWebGpu = true,
  force = false,
  navigatorRef: overrideNavigatorRef = ctx.navigatorRef,
  device = null,
  deviceResult = null,
  authorityGeneration = null,
  requestToken: inheritedRequestToken = null,
  deviceRequestKey: inheritedDeviceRequestKey = null,
  skipPendingJoin = false
} = {}) {
  const signature = ctx.sphThermalResponseGraphSignature();
  if (!signature) {
    ctx.clearSphThermalResponseGraphUpload();
    return null;
  }
  const authorityIsCurrent = () => (
    authorityGeneration === null
    || authorityGeneration === undefined
    || !ctx.residentExecutionGenerationIsStale(authorityGeneration)
  );
  const staleUpload = (reason) => ({
    schema: ctx.ULG_SPH_GPU_THERMAL_RESPONSE_GRAPH_BUFFER_SET_SCHEMA,
    status: 'stale-upload-discarded',
    reason
  });
  if (!authorityIsCurrent()) {
    return staleUpload('resident execution generation is stale before thermal upload');
  }
  const deviceRequestKey = inheritedDeviceRequestKey
    || device
    || deviceResult?.device
    || overrideNavigatorRef
    || null;
  if (
    !skipPendingJoin
    && !force
    && ctx.pendingSphThermalResponseGraphUpload?.signature === signature
    && ctx.pendingSphThermalResponseGraphUpload?.deviceRequestKey === deviceRequestKey
    && ctx.pendingSphThermalResponseGraphUpload?.authorityGeneration === authorityGeneration
  ) {
    return ctx.pendingSphThermalResponseGraphUpload.promise;
  }
  // Order distinct requests before device acquisition: an older request may
  // be suspended while a replacement-device request publishes. Identical
  // requests join the outer pending promise above instead of superseding it.
  const requestToken = inheritedRequestToken
    ?? ctx.sphThermalResponseGraphUploadRequestGate.begin();
  if (preferWebGpu && !device && !deviceResult) {
    const acquisitionPromise = (async () => {
      const acquiredDeviceResult = await ctx.requestCachedOpticalGpuDevice(overrideNavigatorRef);
      if (!authorityIsCurrent()) {
        return staleUpload('resident execution generation changed during thermal device acquisition');
      }
      if (!ctx.sphThermalResponseGraphUploadRequestGate.isLatest(requestToken)) {
        return staleUpload('newer thermal response graph upload superseded device acquisition');
      }
      return ctx.refreshSphThermalResponseGraphBuffers({
        preferWebGpu,
        force,
        navigatorRef: overrideNavigatorRef,
        deviceResult: acquiredDeviceResult,
        authorityGeneration,
        requestToken,
        deviceRequestKey,
        skipPendingJoin: true
      });
    })();
    ctx.pendingSphThermalResponseGraphUpload = {
      signature,
      deviceRequestKey,
      authorityGeneration,
      requestToken,
      promise: acquisitionPromise
    };
    try {
      return await acquisitionPromise;
    } finally {
      if (ctx.pendingSphThermalResponseGraphUpload?.promise === acquisitionPromise) {
        ctx.pendingSphThermalResponseGraphUpload = null;
      }
    }
  }
  const resolvedDeviceResult = ctx.admitSphSceneWebGpuDeviceResult(preferWebGpu
    ? (device
      ? { status: 'webgpu-device-ready', reason: 'provided device', device }
      : deviceResult)
    : null);
  const resolvedDevice = resolvedDeviceResult?.device || null;
  if (!authorityIsCurrent()) {
    return staleUpload('resident execution generation changed before thermal cache mutation');
  }
  if (!ctx.sphThermalResponseGraphUploadRequestGate.isLatest(requestToken)) {
    return staleUpload('newer thermal response graph upload superseded device acquisition');
  }
  if (resolvedDeviceResult?.knownLostDeviceBlocked) {
    return staleUpload('known-lost device rejected before thermal cache mutation');
  }
  const cachedUploadMatches = preferWebGpu
    ? ctx.thermalResponseGraphUploadMatchesDevice(
      ctx.sphThermalResponseGraphUpload,
      resolvedDevice
    )
    : ctx.sphThermalResponseGraphUpload?.status === 'not-requested';
  if (
    !force
    && ctx.sphThermalResponseGraphUploadSignature === signature
    && cachedUploadMatches
  ) {
    return ctx.sphThermalResponseGraphUpload;
  }
  if (ctx.sphThermalResponseGraphUpload?.status === 'webgpu-uploaded') {
    ctx.clearSphThermalResponseGraphUpload({ invalidatePending: false });
  }
  const uploadGeneration = ctx.sphThermalResponseGraphUploadGeneration + 1;
  ctx.sphThermalResponseGraphUploadGeneration = uploadGeneration;
  const promise = (async () => {
    if (!preferWebGpu) {
      const upload = {
        schema: ctx.ULG_SPH_GPU_THERMAL_RESPONSE_GRAPH_BUFFER_SET_SCHEMA,
        status: 'not-requested',
        sourceMaterialTableSchema: ctx.sphThermalMaterialTable?.schema ?? null,
        materialCount: ctx.sphThermalPhaseResponseTable?.materialCount ?? 0,
        responseCount: ctx.sphThermalPhaseResponseTable?.responseCount ?? 0,
        graphCount: ctx.sphThermalClosureGraphBuffers?.graphBank?.graphCount ?? 0,
        reason: 'WebGPU SPH thermal response/graph upload not requested',
        scientificValidation: false,
        materialValidation: false,
        sphValidation: false,
        phaseChangeValidation: false,
        fullPhysicsValidation: false
      };
      if (
        !ctx.running
        || !authorityIsCurrent()
        || !ctx.sphThermalResponseGraphUploadRequestGate.isLatest(requestToken)
        || uploadGeneration !== ctx.sphThermalResponseGraphUploadGeneration
        || ctx.sphThermalResponseGraphSignature() !== signature
      ) {
        return { ...upload, status: 'stale-upload-discarded' };
      }
      ctx.sphThermalResponseGraphUpload = upload;
      ctx.sphThermalResponseGraphUploadSignature = signature;
      ctx.scene.userData.sphThermalResponseGraphUpload = upload;
      return upload;
    }
    if (!resolvedDevice) {
      const upload = {
        schema: ctx.ULG_SPH_GPU_THERMAL_RESPONSE_GRAPH_BUFFER_SET_SCHEMA,
        status: resolvedDeviceResult?.status || 'webgpu-unavailable',
        sourceMaterialTableSchema: ctx.sphThermalMaterialTable?.schema ?? null,
        materialCount: ctx.sphThermalPhaseResponseTable?.materialCount ?? 0,
        responseCount: ctx.sphThermalPhaseResponseTable?.responseCount ?? 0,
        graphCount: ctx.sphThermalClosureGraphBuffers?.graphBank?.graphCount ?? 0,
        reason: resolvedDeviceResult?.reason || 'WebGPU device unavailable',
        fallback: 'cpu-packed-response-graph',
        scientificValidation: false,
        materialValidation: false,
        sphValidation: false,
        phaseChangeValidation: false,
        fullPhysicsValidation: false
      };
      if (
        !ctx.running
        || !authorityIsCurrent()
        || !ctx.sphThermalResponseGraphUploadRequestGate.isLatest(requestToken)
        || uploadGeneration !== ctx.sphThermalResponseGraphUploadGeneration
        || ctx.sphThermalResponseGraphSignature() !== signature
      ) {
        return { ...upload, status: 'stale-upload-discarded' };
      }
      ctx.sphThermalResponseGraphUpload = upload;
      ctx.sphThermalResponseGraphUploadSignature = signature;
      ctx.scene.userData.sphThermalResponseGraphUpload = upload;
      return upload;
    }
    const upload = ctx.uploadSphThermalResponseGraphBuffers(resolvedDevice, {
      thermalMaterialTable: ctx.sphThermalMaterialTable,
      thermalClosureGraphSet: ctx.sphThermalClosureGraphBuffers,
      thermalClosureGraphBank: ctx.sphThermalClosureGraphBuffers?.graphBank ?? null,
      thermalPhaseResponseTable: ctx.sphThermalPhaseResponseTable
    });
    upload.signature = signature;
    if (
      !ctx.running
      || !authorityIsCurrent()
      || !ctx.sphThermalResponseGraphUploadRequestGate.isLatest(requestToken)
      || uploadGeneration !== ctx.sphThermalResponseGraphUploadGeneration
      || ctx.sphThermalResponseGraphSignature() !== signature
    ) {
      ctx.destroySphThermalResponseGraphBuffers(upload);
      return { ...upload, status: 'stale-upload-discarded' };
    }
    const retiredUpload = ctx.sphThermalResponseGraphUpload;
    ctx.sphThermalResponseGraphUpload = upload;
    ctx.sphThermalResponseGraphUploadSignature = signature;
    ctx.scene.userData.sphThermalResponseGraphUpload = upload;
    ctx.retireSphThermalResponseGraphUpload(retiredUpload);
    return upload;
  })();
  ctx.pendingSphThermalResponseGraphUpload = {
    signature,
    device: resolvedDevice,
    deviceRequestKey,
    authorityGeneration,
    requestToken,
    generation: uploadGeneration,
    promise
  };
  try {
    return await promise;
  } finally {
    if (ctx.pendingSphThermalResponseGraphUpload?.promise === promise) ctx.pendingSphThermalResponseGraphUpload = null;
  }
}

export async function refreshMlsMpmMechanicsMaterialPhaseUploadRecord(ctx, {
  preferWebGpu = true,
  force = false,
  navigatorRef: overrideNavigatorRef = ctx.navigatorRef,
  device = null,
  deviceResult = null,
  authorityGeneration = null,
  requestToken: inheritedRequestToken = null,
  deviceRequestKey: inheritedDeviceRequestKey = null,
  skipPendingJoin = false
} = {}) {
  const signature = ctx.mlsMpmMechanicsMaterialPhaseSignature();
  if (!signature) {
    ctx.clearMlsMpmMechanicsMaterialPhaseUpload();
    return null;
  }
  const authorityIsCurrent = () => (
    authorityGeneration === null
    || authorityGeneration === undefined
    || !ctx.residentExecutionGenerationIsStale(authorityGeneration)
  );
  const staleUpload = (reason) => ({
    schema: ctx.ULG_MLS_MPM_MECHANICS_MATERIAL_PHASE_UPLOAD_SCHEMA,
    status: 'stale-upload-discarded',
    reason
  });
  if (!authorityIsCurrent()) {
    return staleUpload('resident execution generation is stale before mechanics material upload');
  }
  const deviceRequestKey = inheritedDeviceRequestKey
    || device
    || deviceResult?.device
    || overrideNavigatorRef
    || null;
  if (
    !skipPendingJoin
    && !force
    && ctx.pendingMlsMpmMechanicsMaterialPhaseUpload?.signature === signature
    && ctx.pendingMlsMpmMechanicsMaterialPhaseUpload?.deviceRequestKey === deviceRequestKey
    && ctx.pendingMlsMpmMechanicsMaterialPhaseUpload?.authorityGeneration === authorityGeneration
  ) {
    return ctx.pendingMlsMpmMechanicsMaterialPhaseUpload.promise;
  }
  const requestToken = inheritedRequestToken
    ?? ctx.mlsMpmMechanicsMaterialPhaseUploadRequestGate.begin();
  if (preferWebGpu && !device && !deviceResult) {
    const acquisitionPromise = (async () => {
      const acquiredDeviceResult = await ctx.requestCachedOpticalGpuDevice(overrideNavigatorRef);
      if (!authorityIsCurrent()) {
        return staleUpload('resident execution generation changed during mechanics device acquisition');
      }
      if (!ctx.mlsMpmMechanicsMaterialPhaseUploadRequestGate.isLatest(requestToken)) {
        return staleUpload('newer mechanics material phase upload superseded device acquisition');
      }
      return ctx.refreshMlsMpmMechanicsMaterialPhaseUpload({
        preferWebGpu,
        force,
        navigatorRef: overrideNavigatorRef,
        deviceResult: acquiredDeviceResult,
        authorityGeneration,
        requestToken,
        deviceRequestKey,
        skipPendingJoin: true
      });
    })();
    ctx.pendingMlsMpmMechanicsMaterialPhaseUpload = {
      signature,
      deviceRequestKey,
      authorityGeneration,
      requestToken,
      promise: acquisitionPromise
    };
    try {
      return await acquisitionPromise;
    } finally {
      if (ctx.pendingMlsMpmMechanicsMaterialPhaseUpload?.promise === acquisitionPromise) {
        ctx.pendingMlsMpmMechanicsMaterialPhaseUpload = null;
      }
    }
  }
  const resolvedDeviceResult = ctx.admitSphSceneWebGpuDeviceResult(preferWebGpu
    ? (device
      ? { status: 'webgpu-device-ready', reason: 'provided device', device }
      : deviceResult)
    : null);
  const resolvedDevice = resolvedDeviceResult?.device || null;
  if (!authorityIsCurrent()) {
    return staleUpload('resident execution generation changed before mechanics cache mutation');
  }
  if (!ctx.mlsMpmMechanicsMaterialPhaseUploadRequestGate.isLatest(requestToken)) {
    return staleUpload('newer mechanics material phase upload superseded device acquisition');
  }
  if (resolvedDeviceResult?.knownLostDeviceBlocked) {
    return staleUpload('known-lost device rejected before mechanics cache mutation');
  }
  const cachedUploadMatches = preferWebGpu
    ? ctx.uploadedMechanicsMaterialPhaseRecordsMatch(
      ctx.mlsMpmMechanicsMaterialPhaseUpload,
      ctx.mlsMpmMechanicsMaterialTable,
      resolvedDevice
    )
    : ctx.mlsMpmMechanicsMaterialPhaseUpload?.status === 'not-requested';
  if (
    !force
    && ctx.mlsMpmMechanicsMaterialPhaseUploadSignature === signature
    && cachedUploadMatches
  ) {
    return ctx.mlsMpmMechanicsMaterialPhaseUpload;
  }
  if (ctx.mlsMpmMechanicsMaterialPhaseUpload?.status === 'webgpu-uploaded') {
    ctx.clearMlsMpmMechanicsMaterialPhaseUpload({ invalidatePending: false });
  }
  const uploadGeneration = ctx.mlsMpmMechanicsMaterialPhaseUploadGeneration + 1;
  ctx.mlsMpmMechanicsMaterialPhaseUploadGeneration = uploadGeneration;
  const promise = (async () => {
    if (!preferWebGpu) {
      const upload = {
        schema: ctx.ULG_MLS_MPM_MECHANICS_MATERIAL_PHASE_UPLOAD_SCHEMA,
        status: 'not-requested',
        sourceMaterialTableSchema: ctx.mlsMpmMechanicsMaterialTable?.schema ?? null,
        phaseRecordCount: ctx.mlsMpmMechanicsMaterialTable?.phaseRecordCount ?? 0,
        recordsByteLength: ctx.mlsMpmMechanicsMaterialTable?.records?.byteLength ?? 0,
        reason: 'WebGPU MLS-MPM mechanics material phase upload not requested',
        scientificValidation: false,
        materialValidation: false,
        sphValidation: false,
        fullPhysicsValidation: false
      };
      if (
        !ctx.running
        || !authorityIsCurrent()
        || !ctx.mlsMpmMechanicsMaterialPhaseUploadRequestGate.isLatest(requestToken)
        || uploadGeneration !== ctx.mlsMpmMechanicsMaterialPhaseUploadGeneration
        || ctx.mlsMpmMechanicsMaterialPhaseSignature() !== signature
      ) {
        return { ...upload, status: 'stale-upload-discarded' };
      }
      ctx.mlsMpmMechanicsMaterialPhaseUpload = upload;
      ctx.mlsMpmMechanicsMaterialPhaseUploadSignature = signature;
      ctx.scene.userData.mlsMpmMechanicsMaterialPhaseUpload = upload;
      return upload;
    }
    if (!resolvedDevice) {
      const upload = {
        schema: ctx.ULG_MLS_MPM_MECHANICS_MATERIAL_PHASE_UPLOAD_SCHEMA,
        status: resolvedDeviceResult?.status || 'webgpu-unavailable',
        sourceMaterialTableSchema: ctx.mlsMpmMechanicsMaterialTable?.schema ?? null,
        phaseRecordCount: ctx.mlsMpmMechanicsMaterialTable?.phaseRecordCount ?? 0,
        recordsByteLength: ctx.mlsMpmMechanicsMaterialTable?.records?.byteLength ?? 0,
        reason: resolvedDeviceResult?.reason || 'WebGPU device unavailable',
        fallback: 'cpu-packed-mechanics-material-phase-records',
        scientificValidation: false,
        materialValidation: false,
        sphValidation: false,
        fullPhysicsValidation: false
      };
      if (
        !ctx.running
        || !authorityIsCurrent()
        || !ctx.mlsMpmMechanicsMaterialPhaseUploadRequestGate.isLatest(requestToken)
        || uploadGeneration !== ctx.mlsMpmMechanicsMaterialPhaseUploadGeneration
        || ctx.mlsMpmMechanicsMaterialPhaseSignature() !== signature
      ) {
        return { ...upload, status: 'stale-upload-discarded' };
      }
      ctx.mlsMpmMechanicsMaterialPhaseUpload = upload;
      ctx.mlsMpmMechanicsMaterialPhaseUploadSignature = signature;
      ctx.scene.userData.mlsMpmMechanicsMaterialPhaseUpload = upload;
      return upload;
    }
    const upload = ctx.uploadMlsMpmMechanicsMaterialPhaseRecords(
      resolvedDevice,
      ctx.mlsMpmMechanicsMaterialTable
    );
    upload.signature = signature;
    if (
      !ctx.running
      || !authorityIsCurrent()
      || !ctx.mlsMpmMechanicsMaterialPhaseUploadRequestGate.isLatest(requestToken)
      || uploadGeneration !== ctx.mlsMpmMechanicsMaterialPhaseUploadGeneration
      || ctx.mlsMpmMechanicsMaterialPhaseSignature() !== signature
    ) {
      ctx.destroyMlsMpmMechanicsMaterialPhaseUpload(upload);
      return { ...upload, status: 'stale-upload-discarded' };
    }
    const retiredUpload = ctx.mlsMpmMechanicsMaterialPhaseUpload;
    ctx.mlsMpmMechanicsMaterialPhaseUpload = upload;
    ctx.mlsMpmMechanicsMaterialPhaseUploadSignature = signature;
    ctx.scene.userData.mlsMpmMechanicsMaterialPhaseUpload = upload;
    ctx.retireMlsMpmMechanicsMaterialPhaseUpload(retiredUpload);
    return upload;
  })();
  ctx.pendingMlsMpmMechanicsMaterialPhaseUpload = {
    signature,
    device: resolvedDevice,
    deviceRequestKey,
    authorityGeneration,
    requestToken,
    generation: uploadGeneration,
    promise
  };
  try {
    return await promise;
  } finally {
    if (ctx.pendingMlsMpmMechanicsMaterialPhaseUpload?.promise === promise) {
      ctx.pendingMlsMpmMechanicsMaterialPhaseUpload = null;
    }
  }
}

export async function refreshMlsMpmMechanicsPredictionRecord(ctx, {
  preferWebGpu = true,
  force = false,
  navigatorRef: overrideNavigatorRef = ctx.navigatorRef,
  device = null,
  deviceResult = null,
  dt = 4e-4,
  gravityMPerS2 = [0, -9.80665, 0],
  parityTolerance = 2e-5,
  webGpuRunner = undefined
} = {}) {
  if (!ctx.sphGpuParticleState || !ctx.mlsMpmGpuParticleState) {
    ctx.mlsMpmMechanicsPrediction = null;
    ctx.scene.userData.mlsMpmMechanicsPrediction = null;
    return null;
  }
  const signature = ctx.mlsMpmMechanicsPredictionSignatureFor({ dt, gravityMPerS2 });
  if (!force && ctx.mlsMpmMechanicsPredictionSignature === signature && ctx.mlsMpmMechanicsPrediction) {
    return ctx.mlsMpmMechanicsPrediction;
  }
  if (!force && ctx.pendingMlsMpmMechanicsPrediction?.signature === signature) {
    return ctx.pendingMlsMpmMechanicsPrediction.promise;
  }
  const promise = (async () => {
    const resolvedDeviceResult = preferWebGpu && !device && !deviceResult
      ? await ctx.requestCachedOpticalGpuDevice(overrideNavigatorRef)
      : deviceResult;
    const resolvedSphUpload = preferWebGpu
      ? await ctx.refreshSphGpuParticleBuffers({
        preferWebGpu,
        navigatorRef: overrideNavigatorRef,
        device,
        deviceResult: resolvedDeviceResult
      })
      : ctx.sphGpuParticleUpload;
    const resolvedMlsUpload = preferWebGpu
      ? await ctx.refreshMlsMpmGpuParticleBuffers({
        preferWebGpu,
        navigatorRef: overrideNavigatorRef,
        device,
        deviceResult: resolvedDeviceResult
      })
      : ctx.mlsMpmGpuParticleUpload;
    const execution = await runMlsMpmMechanicsPredictWithOptionalWebGpu({
      sphParticleState: ctx.sphGpuParticleState,
      mlsMpmParticleState: ctx.mlsMpmGpuParticleState,
      sphParticleUpload: resolvedSphUpload,
      mlsMpmParticleUpload: resolvedMlsUpload,
      dt,
      gravityMPerS2,
      boxDimsM: ctx.dims,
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
      || ctx.mlsMpmMechanicsPredictionSignatureFor({ dt, gravityMPerS2 }) !== signature
    ) {
      return {
        ...execution,
        stale: true
      };
    }
    ctx.mlsMpmMechanicsPrediction = execution;
    ctx.mlsMpmMechanicsPredictionSignature = signature;
    ctx.scene.userData.mlsMpmMechanicsPrediction = execution;
    return execution;
  })();
  ctx.pendingMlsMpmMechanicsPrediction = { signature, promise };
  try {
    return await promise;
  } finally {
    if (ctx.pendingMlsMpmMechanicsPrediction?.promise === promise) ctx.pendingMlsMpmMechanicsPrediction = null;
  }
}

export async function refreshMlsMpmP2gGridProjectionRecord(ctx, {
  preferWebGpu = true,
  force = false,
  navigatorRef: overrideNavigatorRef = ctx.navigatorRef,
  device = null,
  deviceResult = null,
  gridSpacingM = ctx.sphGpuParticleState?.smoothingLengthM,
  ambientPressurePa = null,
  gasPressureSummary = null,
  pressureFeedback = null,
  parityTolerance = 5e-2,
  webGpuRunner = undefined
} = {}) {
  if (!ctx.sphGpuParticleState || !ctx.mlsMpmGpuParticleState) {
    ctx.mlsMpmP2gGridProjection = null;
    ctx.scene.userData.mlsMpmP2gGridProjection = null;
    return null;
  }
  const lawGroups = ctx.normalizePhysicalLawGroups(ctx.currentPhysicalLawGroups);
  const internalPressureScale = lawGroups.eos ? 1 : 0;
  const resolvedAmbientPressureEvidence = ctx.resolveMlsMpmAmbientPressureEvidence({
    ambientPressurePa,
    gasPressureSummary,
    pressureFeedback
  });
  const effectiveAmbientPressurePa = resolvedAmbientPressureEvidence.ambientPressurePa;
  const signature = ctx.mlsMpmP2gGridProjectionSignatureFor({
    gridSpacingM,
    internalPressureScale,
    ambientPressurePa: effectiveAmbientPressurePa,
    ambientPressureEvidence: resolvedAmbientPressureEvidence
  });
  const requestToken = ctx.mlsMpmP2gGridProjectionRequestGate.begin();
  if (!force && ctx.mlsMpmP2gGridProjectionSignature === signature && ctx.mlsMpmP2gGridProjection) {
    return ctx.mlsMpmP2gGridProjection;
  }
  if (!force && ctx.pendingMlsMpmP2gGridProjection?.signature === signature) {
    ctx.pendingMlsMpmP2gGridProjection.requestState.requestToken = requestToken;
    return ctx.pendingMlsMpmP2gGridProjection.promise;
  }
  const requestState = { requestToken };
  const promise = (async () => {
    const resolvedDeviceResult = preferWebGpu && !device && !deviceResult
      ? await ctx.requestCachedOpticalGpuDevice(overrideNavigatorRef)
      : deviceResult;
    const resolvedSphUpload = preferWebGpu
      ? await ctx.refreshSphGpuParticleBuffers({
        preferWebGpu,
        navigatorRef: overrideNavigatorRef,
        device,
        deviceResult: resolvedDeviceResult
      })
      : ctx.sphGpuParticleUpload;
    const resolvedMlsUpload = preferWebGpu
      ? await ctx.refreshMlsMpmGpuParticleBuffers({
        preferWebGpu,
        navigatorRef: overrideNavigatorRef,
        device,
        deviceResult: resolvedDeviceResult
      })
      : ctx.mlsMpmGpuParticleUpload;
    const execution = await runMlsMpmP2gGridProjectionWithOptionalWebGpu({
      sphParticleState: ctx.sphGpuParticleState,
      mlsMpmParticleState: ctx.mlsMpmGpuParticleState,
      sphParticleUpload: resolvedSphUpload,
      mlsMpmParticleUpload: resolvedMlsUpload,
      gridSpacingM,
      boxDimsM: ctx.dims,
      internalPressureScale,
      ambientPressurePa: effectiveAmbientPressurePa,
      preferWebGpu,
      navigatorRef: overrideNavigatorRef,
      device,
      deviceResult: resolvedDeviceResult,
      parityTolerance,
      retainGridBuffer: true,
      webGpuRunner,
      onDeviceLost() {
        ctx.clearCachedOpticalGpuDeviceResult({
          device: device || resolvedDeviceResult?.device || null
        });
      }
    });
    execution.ambientPressureEvidence = resolvedAmbientPressureEvidence;
    execution.ambientPressureSource = resolvedAmbientPressureEvidence.source;
    execution.ambientPressurePa = effectiveAmbientPressurePa;
    execution.signature = signature;
    if (
      !ctx.running
      || !ctx.mlsMpmP2gGridProjectionRequestGate.isLatest(requestState.requestToken)
      || ctx.mlsMpmP2gGridProjectionSignatureFor({
        gridSpacingM,
        internalPressureScale,
        ambientPressurePa: effectiveAmbientPressurePa,
        ambientPressureEvidence: resolvedAmbientPressureEvidence
      }) !== signature
    ) {
      execution.destroyGridBuffer?.();
      return {
        ...execution,
        stale: true,
        staleReason: !ctx.mlsMpmP2gGridProjectionRequestGate.isLatest(requestState.requestToken)
          ? 'superseded-by-newer-scene-refresh'
          : 'scene-input-changed-before-publication'
      };
    }
    ctx.mlsMpmP2gGridProjection = execution;
    ctx.mlsMpmP2gGridProjectionSignature = signature;
    ctx.scene.userData.mlsMpmP2gGridProjection = execution;
    return execution;
  })();
  ctx.pendingMlsMpmP2gGridProjection = { signature, promise, requestState };
  try {
    return await promise;
  } finally {
    if (ctx.pendingMlsMpmP2gGridProjection?.promise === promise) ctx.pendingMlsMpmP2gGridProjection = null;
  }
}

export async function refreshMlsMpmGridUpdateRecord(ctx, {
  preferWebGpu = true,
  force = false,
  navigatorRef: overrideNavigatorRef = ctx.navigatorRef,
  device = null,
  deviceResult = null,
  p2gGridProjection = ctx.mlsMpmP2gGridProjection,
  dt = ctx.mlsMpmGpuParticleState?.mechanicsDtS ?? p2gGridProjection?.dt ?? 0,
  gravityMPerS2 = ctx.mlsMpmGpuParticleState?.gravityMPerS2 ?? [0, -9.80665, 0],
  cflFactor = ctx.mlsMpmGpuParticleState?.gridCflFactor || 0.6,
  parityTolerance = 1e-5,
  pressureInterfaceForceSolver = ctx.currentPressureInterfaceForceSolver(),
  pressureInterfaceForceRowsBuffer = ctx.currentPressureInterfaceForceRowsBuffer(pressureInterfaceForceSolver),
  pressureInterfaceGridForceAdmission = ctx.currentPressureInterfaceGridForceAdmission(),
  webGpuRunner = undefined
} = {}) {
  if (!p2gGridProjection?.schema) {
    ctx.mlsMpmGridUpdate = null;
    ctx.scene.userData.mlsMpmGridUpdate = null;
    return null;
  }
  const pressureInterfaceForceRowCount = Math.max(0, Math.round(Number(pressureInterfaceForceSolver?.forceRowCount) || 0));
  const pressureInterfaceGridForceApproved = ctx.pressureInterfaceForceRowsUploadApproved({
    pressureInterfaceForceSolver,
    pressureInterfaceGridForceAdmission,
    forceRowCount: pressureInterfaceForceRowCount,
    device: device || deviceResult?.device || webGpuBufferDevice(pressureInterfaceForceRowsBuffer)
  });
  const effectivePressureInterfaceForceSolver = pressureInterfaceGridForceApproved ? pressureInterfaceForceSolver : null;
  const effectivePressureInterfaceForceRowsBuffer = pressureInterfaceGridForceApproved ? pressureInterfaceForceRowsBuffer : null;
  const effectivePressureInterfaceGridForceAdmission = pressureInterfaceGridForceApproved ? pressureInterfaceGridForceAdmission : null;
  const signature = ctx.mlsMpmGridUpdateSignatureFor({
    p2gGridProjection,
    dt,
    gravityMPerS2,
    cflFactor,
    pressureInterfaceForceSolver: effectivePressureInterfaceForceSolver
  });
  if (!force && ctx.mlsMpmGridUpdateSignature === signature && ctx.mlsMpmGridUpdate) {
    return ctx.mlsMpmGridUpdate;
  }
  if (!force && ctx.pendingMlsMpmGridUpdate?.signature === signature) {
    return ctx.pendingMlsMpmGridUpdate.promise;
  }
  const executionGeneration = ctx.mlsMpmResidentExecutionGeneration;
  const promise = (async () => {
    const resolvedDeviceResult = preferWebGpu && !device && !deviceResult
      ? await ctx.requestCachedOpticalGpuDevice(overrideNavigatorRef)
      : deviceResult;
    const resolvedPressureDevice = device || resolvedDeviceResult?.device || null;
    const pressureRowsOwnerDevice = webGpuBufferDevice(
      effectivePressureInterfaceForceRowsBuffer
    );
    const devicePressureInterfaceApproved = Boolean(
      effectivePressureInterfaceForceSolver
      && (
        !effectivePressureInterfaceForceRowsBuffer
        || pressureRowsOwnerDevice === resolvedPressureDevice
      )
      && ctx.pressureInterfaceForceRowsUploadApproved({
        pressureInterfaceForceSolver: effectivePressureInterfaceForceSolver,
        pressureInterfaceGridForceAdmission: effectivePressureInterfaceGridForceAdmission,
        forceRowCount: pressureInterfaceForceRowCount,
        device: resolvedPressureDevice
      })
    );
    const devicePressureInterfaceForceSolver = devicePressureInterfaceApproved
      ? effectivePressureInterfaceForceSolver
      : null;
    const devicePressureInterfaceForceRowsBuffer = devicePressureInterfaceApproved
      ? effectivePressureInterfaceForceRowsBuffer
      : null;
    const devicePressureInterfaceGridForceAdmission = devicePressureInterfaceApproved
      ? effectivePressureInterfaceGridForceAdmission
      : null;
    let resolvedPressureForceRowsUpload = null;
    let pressureForceRowsBorrow = null;
    try {
      pressureForceRowsBorrow = ctx.borrowPressureInterfaceForceRowsForStage({
        pressureInterfaceForceSolver: devicePressureInterfaceForceSolver,
        pressureInterfaceForceRowsBuffer: devicePressureInterfaceForceRowsBuffer,
        consumerStage: 'mls-mpm-grid-update',
        reason: 'retained-pressure-interface-force-rows-grid-update'
      });
      resolvedPressureForceRowsUpload = devicePressureInterfaceForceRowsBuffer
        ? null
        : ctx.uploadPressureInterfaceForceRowsBuffer({
          pressureInterfaceForceSolver: devicePressureInterfaceForceSolver,
          pressureInterfaceGridForceAdmission: devicePressureInterfaceGridForceAdmission,
          device: resolvedPressureDevice,
          retainInScene: false
        });
      const execution = await ctx.runMlsMpmGridUpdateWithOptionalWebGpu({
        p2gGridProjection,
        p2gGridBuffer: p2gGridProjection?.gpuResult?.gridBuffer ?? p2gGridProjection?.gridBuffer ?? null,
        pressureInterfaceForceRowsBuffer: devicePressureInterfaceForceRowsBuffer
          ?? resolvedPressureForceRowsUpload?.buffer
          ?? null,
        pressureInterfaceForceSolver: devicePressureInterfaceForceSolver,
        pressureInterfaceGridForceAdmission: devicePressureInterfaceGridForceAdmission,
        dt,
        gravityMPerS2,
        boxDimsM: ctx.dims,
        cflFactor,
        algorithmMaterialContactRows: ctx.mlsMpmGpuParticleState?.algorithmMaterialContactRows ?? null,
        preferWebGpu,
        navigatorRef: overrideNavigatorRef,
        device,
        deviceResult: resolvedDeviceResult,
        parityTolerance,
        retainUpdatedGridBuffer: true,
        webGpuRunner,
        onDeviceLost() {
          ctx.clearCachedOpticalGpuDeviceResult({
            device: device || resolvedDeviceResult?.device || null
          });
        }
      });
      execution.signature = signature;
      execution.residentExecutionGeneration = executionGeneration;
      execution.currentResidentExecutionGeneration = ctx.mlsMpmResidentExecutionGeneration;
      if (execution.finalStep) {
        execution.finalStep.signature = signature;
        execution.finalStep.residentExecutionGeneration = executionGeneration;
        execution.finalStep.currentResidentExecutionGeneration = ctx.mlsMpmResidentExecutionGeneration;
      }
      const pressureRowsConsumerQueueEvidence = pressureConsumerQueueEvidenceFromExecution(execution);
      const pressureRowsLeaseEvidence = pressureForceRowsBorrow?.release(
        'released-after-mls-mpm-grid-update-complete',
        pressureRowsConsumerQueueEvidence
      );
      if (pressureRowsLeaseEvidence) Object.assign(execution, pressureRowsLeaseEvidence);
      const pressureRowsTemporaryUploadCleanupEvidence = ctx.destroyTemporaryPressureInterfaceForceRowsUpload({
        upload: resolvedPressureForceRowsUpload,
        execution,
        reason: 'temporary-pressure-interface-force-rows-grid-update-complete'
      });
      if (pressureRowsTemporaryUploadCleanupEvidence) {
        Object.assign(execution, pressureRowsTemporaryUploadCleanupEvidence);
        resolvedPressureForceRowsUpload = null;
      }
      if (
        !ctx.running
        || ctx.mlsMpmGridUpdateSignatureFor({
          p2gGridProjection,
          dt,
          gravityMPerS2,
          cflFactor,
          pressureInterfaceForceSolver: effectivePressureInterfaceForceSolver
        }) !== signature
      ) {
        return {
          ...execution,
          stale: true
        };
      }
      ctx.mlsMpmGridUpdate = execution;
      ctx.mlsMpmGridUpdateSignature = signature;
      ctx.scene.userData.mlsMpmGridUpdate = execution;
      return execution;
    } finally {
      pressureForceRowsBorrow?.release('released-after-mls-mpm-grid-update-cleanup');
      ctx.destroyTemporaryPressureInterfaceForceRowsUpload({
        upload: resolvedPressureForceRowsUpload,
        reason: 'temporary-pressure-interface-force-rows-grid-update-cleanup'
      });
    }
  })();
  ctx.pendingMlsMpmGridUpdate = { signature, promise };
  try {
    return await promise;
  } finally {
    if (ctx.pendingMlsMpmGridUpdate?.promise === promise) ctx.pendingMlsMpmGridUpdate = null;
  }
}

export async function refreshMlsMpmG2pReconstructionRecord(ctx, {
  preferWebGpu = true,
  force = false,
  navigatorRef: overrideNavigatorRef = ctx.navigatorRef,
  device = null,
  deviceResult = null,
  gridUpdate = ctx.mlsMpmGridUpdate,
  dt = gridUpdate?.dt ?? ctx.mlsMpmGpuParticleState?.mechanicsDtS ?? 0,
  parityTolerance = 5e-2,
  webGpuRunner = undefined
} = {}) {
  if (!ctx.sphGpuParticleState || !ctx.mlsMpmGpuParticleState || !gridUpdate?.schema) {
    ctx.mlsMpmG2pReconstruction = null;
    ctx.scene.userData.mlsMpmG2pReconstruction = null;
    return null;
  }
  const signature = ctx.mlsMpmG2pReconstructionSignatureFor({ gridUpdate, dt });
  if (!force && ctx.mlsMpmG2pReconstructionSignature === signature && ctx.mlsMpmG2pReconstruction) {
    return ctx.mlsMpmG2pReconstruction;
  }
  if (!force && ctx.pendingMlsMpmG2pReconstruction?.signature === signature) {
    return ctx.pendingMlsMpmG2pReconstruction.promise;
  }
  const promise = (async () => {
    const resolvedDeviceResult = preferWebGpu && !device && !deviceResult
      ? await ctx.requestCachedOpticalGpuDevice(overrideNavigatorRef)
      : deviceResult;
    const resolvedSphUpload = preferWebGpu
      ? await ctx.refreshSphGpuParticleBuffers({
        preferWebGpu,
        navigatorRef: overrideNavigatorRef,
        device,
        deviceResult: resolvedDeviceResult
      })
      : ctx.sphGpuParticleUpload;
    const resolvedMlsUpload = preferWebGpu
      ? await ctx.refreshMlsMpmGpuParticleBuffers({
        preferWebGpu,
        navigatorRef: overrideNavigatorRef,
        device,
        deviceResult: resolvedDeviceResult
      })
      : ctx.mlsMpmGpuParticleUpload;
    const execution = await ctx.runMlsMpmG2pWithOptionalWebGpu({
      sphParticleState: ctx.sphGpuParticleState,
      mlsMpmParticleState: ctx.mlsMpmGpuParticleState,
      gridUpdate,
      sphParticleUpload: resolvedSphUpload,
      mlsMpmParticleUpload: resolvedMlsUpload,
      updatedGridBuffer: gridUpdate?.gpuResult?.updatedGridBuffer ?? gridUpdate?.updatedGridBuffer ?? null,
      dt,
      boxDimsM: ctx.dims,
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
    if (!ctx.running || ctx.mlsMpmG2pReconstructionSignatureFor({ gridUpdate, dt }) !== signature) {
      return {
        ...execution,
        stale: true
      };
    }
    ctx.mlsMpmG2pReconstruction = execution;
    ctx.mlsMpmG2pReconstructionSignature = signature;
    ctx.scene.userData.mlsMpmG2pReconstruction = execution;
    return execution;
  })();
  ctx.pendingMlsMpmG2pReconstruction = { signature, promise };
  try {
    return await promise;
  } finally {
    if (ctx.pendingMlsMpmG2pReconstruction?.promise === promise) ctx.pendingMlsMpmG2pReconstruction = null;
  }
}

export async function refreshMlsMpmResidentStepRecord(ctx, {
  preferWebGpu = true,
  force = false,
  navigatorRef: overrideNavigatorRef = ctx.navigatorRef,
  device = null,
  deviceResult = null,
  gridSpacingM = ctx.sphGpuParticleState?.smoothingLengthM,
  dt = ctx.mlsMpmGpuParticleState?.mechanicsDtS ?? 0,
  gravityMPerS2 = ctx.mlsMpmGpuParticleState?.gravityMPerS2 ?? [0, -9.80665, 0],
  cflFactor = ctx.mlsMpmGpuParticleState?.gridCflFactor || 0.6,
  phaseVolumeMaxImpulseFraction = null,
  readbackMode = ctx.SPH_PHASE_RESIDENT_READBACK_MODE_DEFAULT,
  parityTolerances = undefined,
  pressureInterfaceForceSolver = ctx.currentPressureInterfaceForceSolver(),
  pressureInterfaceForceRowsBuffer = ctx.currentPressureInterfaceForceRowsBuffer(pressureInterfaceForceSolver),
  pressureInterfaceGridForceAdmission = ctx.currentPressureInterfaceGridForceAdmission(),
  ambientPressurePa = null,
  gasPressureSummary = null,
  pressureFeedback = null,
  pressureInterfaceGasCellFieldImport = ctx.currentPressureInterfaceGasCellFieldImport(),
  pressureInterfaceGasCellFieldAdmission = null,
  contactKinematicsParticleBinMetadataReadback = false,
  contactCleanupProfileReadback = false,
  reactionParticleBinMetadataReadback = false,
  p2gRunner = undefined,
  gridUpdateRunner = undefined,
  g2pRunner = undefined,
  mechanicsSubmitBurstSteps = null,
  tier0RealtimePacing = false,
  schroederSimulation = false
} = {}) {
  if (!ctx.sphGpuParticleState || !ctx.mlsMpmGpuParticleState) {
    ctx.clearMlsMpmResidentExecutionArtifacts();
    return null;
  }
  const lawGroups = ctx.normalizePhysicalLawGroups(ctx.currentPhysicalLawGroups);
  const effectiveDt = lawGroups.mechanics ? dt : 0;
  const effectiveGravity = lawGroups.gravity ? gravityMPerS2 : [0, 0, 0];
  const effectiveInternalPressureScale = lawGroups.eos ? 1 : 0;
  const requestedPhaseVolumeMaxImpulseFraction =
    phaseVolumeMaxImpulseFraction == null
      ? null
      : Number(phaseVolumeMaxImpulseFraction);
  if (
    requestedPhaseVolumeMaxImpulseFraction != null
    && (
      !Number.isFinite(requestedPhaseVolumeMaxImpulseFraction)
      || requestedPhaseVolumeMaxImpulseFraction < 0
    )
  ) {
    throw new RangeError(
      'phaseVolumeMaxImpulseFraction must be finite and nonnegative'
    );
  }
  const resolvedAmbientPressureEvidence = ctx.resolveMlsMpmAmbientPressureEvidence({
    ambientPressurePa,
    gasPressureSummary,
    pressureFeedback
  });
  const effectiveAmbientPressurePa = resolvedAmbientPressureEvidence.ambientPressurePa;
  const pressureInterfaceForceRowCount = Math.max(0, Math.round(Number(pressureInterfaceForceSolver?.forceRowCount) || 0));
  const pressureInterfaceGridForceApproved = lawGroups.pressure && ctx.pressureInterfaceForceRowsUploadApproved({
    pressureInterfaceForceSolver,
    pressureInterfaceGridForceAdmission,
    forceRowCount: pressureInterfaceForceRowCount,
    device: device || deviceResult?.device || webGpuBufferDevice(pressureInterfaceForceRowsBuffer)
  });
  const effectivePressureInterfaceForceSolver = pressureInterfaceGridForceApproved ? pressureInterfaceForceSolver : null;
  const effectivePressureInterfaceForceRowsBuffer = pressureInterfaceGridForceApproved ? pressureInterfaceForceRowsBuffer : null;
  const effectivePressureInterfaceGridForceAdmission = pressureInterfaceGridForceApproved ? pressureInterfaceGridForceAdmission : null;
  const effectiveThermalMaterialTable = lawGroups.thermal ? ctx.sphThermalMaterialTable : null;
  const effectiveDispersedMediumOpticsSeedRows = Boolean(
    effectiveThermalMaterialTable
    && ctx.mlsMpmMechanicsMaterialTable
  )
    ? ctx.sphDispersedMediumOpticsSeedRows
    : null;
  // Dynamic reaction routing is admitted only by the serialized multi-step
  // SS worker lane below. This direct single-step path consumes the already
  // resolved effective law groups and never provisions a dormant watcher.
  const effectiveReactionTable = lawGroups.reactions
    ? ctx.sphReactionTable
    : null;
  const resolvedSceneThermalStepOptions =
    ctx.resolveSphSceneThermalStepOptions({
      wallTemperaturesK: ctx.currentWallTemperaturesK,
      wallReservoirAuthority: ctx.currentWallReservoirAuthority,
      ambientTemperatureK: ctx.currentAmbientTemperatureK,
      thermalEnvironmentAuthority: ctx.currentThermalEnvironmentAuthority
    });
  const requestedReadbackMode = ctx.normalizeResidentReadbackMode(readbackMode);
  const requestedContactKinematicsParticleBinMetadataReadback = Boolean(
    contactKinematicsParticleBinMetadataReadback
  );
  const requestedContactCleanupProfileReadback = Boolean(
    contactCleanupProfileReadback
  );
  const requestedReactionParticleBinMetadataReadback = Boolean(
    reactionParticleBinMetadataReadback
  );
  ctx.scene.userData.mlsMpmResidentRequestedReadbackMode = requestedReadbackMode;
  const signature = ctx.mlsMpmResidentStepSignatureFor({
    gridSpacingM,
    dt: effectiveDt,
    gravityMPerS2: effectiveGravity,
    cflFactor,
    readbackMode: requestedReadbackMode,
    pressureInterfaceForceSolver: effectivePressureInterfaceForceSolver,
    pressureInterfaceGasCellFieldImport,
    internalPressureScale: effectiveInternalPressureScale,
    ambientPressurePa: effectiveAmbientPressurePa,
    ambientPressureEvidence: resolvedAmbientPressureEvidence,
    wallTemperaturesK:
      resolvedSceneThermalStepOptions.wallTemperaturesK,
    wallReservoirAuthority:
      resolvedSceneThermalStepOptions.wallReservoirAuthority,
    ambientTemperatureK:
      resolvedSceneThermalStepOptions.ambientTemperatureK,
    thermalEnvironmentAuthority:
      resolvedSceneThermalStepOptions.thermalEnvironmentAuthority,
    physicalLawGroups: lawGroups,
    reactionActivationPolicy: ctx.currentReactionActivationPolicy,
    contactKinematicsParticleBinMetadataReadback:
      requestedContactKinematicsParticleBinMetadataReadback,
    contactCleanupProfileReadback:
      requestedContactCleanupProfileReadback,
    residentGpuTimestampProfilingRequested:
      ctx.enableResidentGpuTimestampProfiling,
    reactionParticleBinMetadataReadback:
      requestedReactionParticleBinMetadataReadback
  });
  const requestedResidentDeviceCandidate = preferWebGpu
    ? (device
      || deviceResult?.device
      || ctx.rendererOwnedWebGpuDeviceResult()?.device
      || ctx.nativeWebGpuSurfaceConsumerDeviceResult()?.device
      || ctx.opticalGpuDeviceResultDevice
      || null)
    : null;
  const requestedResidentDevice = ctx.nativeWebGpuKnownLostDeviceSet?.has(requestedResidentDeviceCandidate)
    ? null
    : requestedResidentDeviceCandidate;
  const deviceRequestKey = requestedResidentDevice || overrideNavigatorRef || null;
  const executionGeneration = ctx.mlsMpmResidentExecutionGeneration;
  const executionGenerationHandoffPromise =
    ctx.mlsMpmResidentExecutionGenerationHandoffPromise;
  const requestToken = ctx.mlsMpmResidentPublicationRequestGate.begin();
  if (
    !force
    && ctx.mlsMpmResidentStepSignature === signature
    && ctx.mlsMpmResidentStep
    && (
      !preferWebGpu
      || ctx.residentExecutionMatchesDevice(ctx.mlsMpmResidentStep, requestedResidentDevice)
    )
  ) {
    return ctx.mlsMpmResidentStep;
  }
  if (
    !force
    && ctx.pendingMlsMpmResidentStep?.signature === signature
    && ctx.pendingMlsMpmResidentStep.generation === executionGeneration
    && ctx.pendingMlsMpmResidentStep.deviceRequestKey === deviceRequestKey
  ) {
    ctx.pendingMlsMpmResidentStep.requestState.requestToken = requestToken;
    return ctx.pendingMlsMpmResidentStep.promise;
  }
  const requestState = { requestToken };
  const residentRequestBecameStale = () => (
    ctx.residentExecutionGenerationIsStale(executionGeneration)
    || !ctx.mlsMpmResidentPublicationRequestGate.isLatest(requestState.requestToken)
  );
  const staleBeforeCompute = (reason) => ctx.markResidentExecutionStale({
    status: 'resident-step-stale-before-compute',
    signature,
    backend: 'not-run-stale',
    completedStepCount: 0
  }, executionGeneration, reason);
  let releaseResidentGpuWork = null;
  const promise = (async () => {
    if (executionGenerationHandoffPromise?.then) {
      await executionGenerationHandoffPromise;
      if (residentRequestBecameStale()) {
        return staleBeforeCompute(
          'resident execution invalidated while awaiting prior generation handoff'
        );
      }
    }
    releaseResidentGpuWork = ctx.beginResidentGpuWork({
      reason: 'mls-mpm-resident-step',
      stage: 'mls-mpm-resident-step'
    });
    await ctx.awaitResidentSurfaceDrawSubmitFence({
      reason: 'mls-mpm-resident-step-before-compute',
      stage: 'mls-mpm-resident-step'
    });
    if (residentRequestBecameStale()) {
      return staleBeforeCompute('resident execution invalidated while awaiting surface draw fence');
    }
    const resolvedDeviceResult = ctx.admitSphSceneWebGpuDeviceResult(
      preferWebGpu && !device && !deviceResult
        ? await ctx.requestCachedOpticalGpuDevice(overrideNavigatorRef)
        : (device
          ? { status: 'webgpu-device-ready', reason: 'provided device', device }
          : deviceResult)
    );
    if (residentRequestBecameStale()) {
      return staleBeforeCompute('resident execution invalidated during device acquisition');
    }
    if (resolvedDeviceResult?.knownLostDeviceBlocked) {
      return staleBeforeCompute('known-lost device rejected before resident compute');
    }
    if (ctx.pendingMlsMpmResidentStep?.requestState === requestState) {
      ctx.pendingMlsMpmResidentStep.device = resolvedDeviceResult?.device || null;
    }
    const resolvedSphUpload = preferWebGpu
      ? await ctx.refreshSphGpuParticleBuffers({
        preferWebGpu,
        navigatorRef: overrideNavigatorRef,
        device,
        deviceResult: resolvedDeviceResult,
        authorityGeneration: executionGeneration
      })
      : ctx.sphGpuParticleUpload;
    if (residentRequestBecameStale()) {
      return staleBeforeCompute('resident execution invalidated during SPH particle upload');
    }
    const resolvedMlsUpload = preferWebGpu
      ? await ctx.refreshMlsMpmGpuParticleBuffers({
        preferWebGpu,
        navigatorRef: overrideNavigatorRef,
        device,
        deviceResult: resolvedDeviceResult,
        authorityGeneration: executionGeneration
      })
      : ctx.mlsMpmGpuParticleUpload;
    if (residentRequestBecameStale()) {
      return staleBeforeCompute('resident execution invalidated during MLS-MPM particle upload');
    }
    const resolvedThermalResponseGraphUpload = preferWebGpu
      ? await ctx.refreshSphThermalResponseGraphBuffers({
        preferWebGpu,
        navigatorRef: overrideNavigatorRef,
        device,
        deviceResult: resolvedDeviceResult,
        authorityGeneration: executionGeneration
      })
      : ctx.sphThermalResponseGraphUpload;
    const resolvedMechanicsMaterialPhaseUpload = preferWebGpu
      ? await ctx.refreshMlsMpmMechanicsMaterialPhaseUpload({
        preferWebGpu,
        navigatorRef: overrideNavigatorRef,
        device,
        deviceResult: resolvedDeviceResult,
        authorityGeneration: executionGeneration
      })
      : ctx.mlsMpmMechanicsMaterialPhaseUpload;
    if (residentRequestBecameStale()) {
      return staleBeforeCompute('resident execution invalidated during GPU upload preparation');
    }
    const resolvedPressureDevice = device || resolvedDeviceResult?.device || null;
    const pressureRowsOwnerDevice = webGpuBufferDevice(
      effectivePressureInterfaceForceRowsBuffer
    );
    const devicePressureInterfaceApproved = Boolean(
      effectivePressureInterfaceForceSolver
      && (
        !effectivePressureInterfaceForceRowsBuffer
        || pressureRowsOwnerDevice === resolvedPressureDevice
      )
      && ctx.pressureInterfaceForceRowsUploadApproved({
        pressureInterfaceForceSolver: effectivePressureInterfaceForceSolver,
        pressureInterfaceGridForceAdmission: effectivePressureInterfaceGridForceAdmission,
        forceRowCount: pressureInterfaceForceRowCount,
        device: resolvedPressureDevice
      })
    );
    const devicePressureInterfaceForceSolver = devicePressureInterfaceApproved
      ? effectivePressureInterfaceForceSolver
      : null;
    const devicePressureInterfaceForceRowsBuffer = devicePressureInterfaceApproved
      ? effectivePressureInterfaceForceRowsBuffer
      : null;
    const devicePressureInterfaceGridForceAdmission = devicePressureInterfaceApproved
      ? effectivePressureInterfaceGridForceAdmission
      : null;
    let resolvedPressureForceRowsUpload = null;
    let pressureForceRowsBorrow = null;
    try {
      pressureForceRowsBorrow = ctx.borrowPressureInterfaceForceRowsForStage({
        pressureInterfaceForceSolver: devicePressureInterfaceForceSolver,
        pressureInterfaceForceRowsBuffer: devicePressureInterfaceForceRowsBuffer,
        consumerStage: 'mls-mpm-resident-step-grid-update',
        reason: 'retained-pressure-interface-force-rows-resident-step'
      });
      resolvedPressureForceRowsUpload = devicePressureInterfaceForceRowsBuffer
        ? null
        : ctx.uploadPressureInterfaceForceRowsBuffer({
          pressureInterfaceForceSolver: devicePressureInterfaceForceSolver,
          pressureInterfaceGridForceAdmission: devicePressureInterfaceGridForceAdmission,
          device: resolvedPressureDevice,
          retainInScene: false
        });
      const execution = await ctx.runMlsMpmResidentStepWithOptionalWebGpu({
        sphParticleState: ctx.sphGpuParticleState,
        mlsMpmParticleState: ctx.mlsMpmGpuParticleState,
        sphParticleUpload: resolvedSphUpload,
        mlsMpmParticleUpload: resolvedMlsUpload,
        gridSpacingM,
        boxDimsM: ctx.dims,
        dt: effectiveDt,
        gravityMPerS2: effectiveGravity,
        internalPressureScale: effectiveInternalPressureScale,
        ambientPressurePa: effectiveAmbientPressurePa,
        mechanicsSubmitBurstSteps,
        tier0RealtimePacing,
        cflFactor,
        ...(requestedPhaseVolumeMaxImpulseFraction == null
          ? {}
          : {
              phaseVolumeMaxImpulseFraction:
                requestedPhaseVolumeMaxImpulseFraction
            }),
        preferWebGpu,
        pressureInterfaceForceRowsBuffer: devicePressureInterfaceForceRowsBuffer
          ?? resolvedPressureForceRowsUpload?.buffer
          ?? null,
        pressureInterfaceForceSolver: devicePressureInterfaceForceSolver,
        pressureInterfaceGridForceAdmission: devicePressureInterfaceGridForceAdmission,
        pressureFeedback: pressureFeedback || ctx.pressureFeedbackFromGasPressureSummary(gasPressureSummary),
        gasPressureSummary,
        pressureInterfaceGasCellFieldImport,
        pressureInterfaceGasCellFieldAdmission,
        contactKinematicsParticleBinMetadataReadback:
          requestedContactKinematicsParticleBinMetadataReadback,
        contactCleanupProfileReadback:
          requestedContactCleanupProfileReadback,
        residentGpuTimestampProfilingRequested:
          ctx.enableResidentGpuTimestampProfiling,
        reactionParticleBinMetadataReadback:
          requestedReactionParticleBinMetadataReadback,
        navigatorRef: overrideNavigatorRef,
        device,
        deviceResult: resolvedDeviceResult,
        stageMechanicsTraceEnabled: ctx.stageMechanicsTraceEnabled,
        readbackMode: requestedReadbackMode,
        thermalMaterialTable: effectiveThermalMaterialTable,
        mechanicsMaterialTable: ctx.mlsMpmMechanicsMaterialTable,
        ...(effectiveDispersedMediumOpticsSeedRows
          ? {
              dispersedMediumOpticalClosureTable:
                ctx.sphDispersedMediumOpticalClosureTable,
              dispersedMediumOpticsSeedRows:
                effectiveDispersedMediumOpticsSeedRows
            }
          : {}),
        thermalStepOptions: {
          thermalClosureGraphSet: ctx.sphThermalClosureGraphBuffers,
          thermalClosureGraphBank: ctx.sphThermalClosureGraphBuffers?.graphBank ?? null,
          thermalPhaseResponseTable: ctx.sphThermalPhaseResponseTable,
          thermalResponseGraphUpload: resolvedThermalResponseGraphUpload,
          ...resolvedSceneThermalStepOptions
        },
        mechanicsRefreshOptions: {
          mechanicsMaterialPhaseUpload: resolvedMechanicsMaterialPhaseUpload
        },
        reactionTable: effectiveReactionTable,
        reactionStepOptions: {
          thermalClosureGraphSet: ctx.sphThermalClosureGraphBuffers,
          thermalClosureGraphBank: ctx.sphThermalClosureGraphBuffers?.graphBank ?? null,
          thermalPhaseResponseTable: ctx.sphThermalPhaseResponseTable,
          thermalResponseGraphUpload: resolvedThermalResponseGraphUpload,
          allowCompactNonSsProductPlacement: !Boolean(schroederSimulation)
        },
        cohortRanges: ctx.cohortRangesFromRenderDomainCounts(ctx.currentRenderDomainCounts),
        parityTolerances,
        p2gRunner,
        gridUpdateRunner,
        g2pRunner,
        onDeviceLost() {
          ctx.clearCachedOpticalGpuDeviceResult({
            device: device || resolvedDeviceResult?.device || null
          });
        }
      });
      execution.requestedReadbackMode = requestedReadbackMode;
      execution.physicalLawGroups = { ...lawGroups };
      execution.ambientPressureEvidence = resolvedAmbientPressureEvidence;
      execution.ambientPressureSource = resolvedAmbientPressureEvidence.source;
      execution.ambientPressurePa = effectiveAmbientPressurePa;
      execution.signature = signature;
      execution.residentExecutionGeneration = executionGeneration;
      execution.currentResidentExecutionGeneration = ctx.mlsMpmResidentExecutionGeneration;
      const pressureRowsConsumerQueueEvidence = pressureConsumerQueueEvidenceFromExecution(execution);
      const pressureRowsLeaseEvidence = pressureForceRowsBorrow?.release(
        'released-after-mls-mpm-resident-step-complete',
        pressureRowsConsumerQueueEvidence
      );
      if (pressureRowsLeaseEvidence) Object.assign(execution, pressureRowsLeaseEvidence);
      const pressureRowsTemporaryUploadCleanupEvidence = ctx.destroyTemporaryPressureInterfaceForceRowsUpload({
        upload: resolvedPressureForceRowsUpload,
        execution,
        reason: 'temporary-pressure-interface-force-rows-resident-step-complete'
      });
      if (pressureRowsTemporaryUploadCleanupEvidence) {
        Object.assign(execution, pressureRowsTemporaryUploadCleanupEvidence);
        resolvedPressureForceRowsUpload = null;
      }
      if (
        ctx.residentExecutionGenerationIsStale(executionGeneration)
        || !ctx.mlsMpmResidentPublicationRequestGate.isLatest(requestState.requestToken)
        || ctx.mlsMpmResidentStepSignatureFor({
          gridSpacingM,
          dt: effectiveDt,
          gravityMPerS2: effectiveGravity,
          cflFactor,
          readbackMode: requestedReadbackMode,
          pressureInterfaceForceSolver: effectivePressureInterfaceForceSolver,
          pressureInterfaceGasCellFieldImport,
          internalPressureScale: effectiveInternalPressureScale,
          ambientPressurePa: effectiveAmbientPressurePa,
          ambientPressureEvidence: resolvedAmbientPressureEvidence,
          physicalLawGroups: lawGroups,
          contactKinematicsParticleBinMetadataReadback:
            requestedContactKinematicsParticleBinMetadataReadback,
          contactCleanupProfileReadback:
            requestedContactCleanupProfileReadback,
          residentGpuTimestampProfilingRequested:
            ctx.enableResidentGpuTimestampProfiling,
          reactionParticleBinMetadataReadback:
            requestedReactionParticleBinMetadataReadback
        }) !== signature
      ) {
        // Discarding a stale execution must not tear down state the LIVE
        // published execution still owns: its input product-mass handle is
        // the published continuation handle (and when a schedule emitted no
        // products, the merge passes that same handle through as the stale
        // execution's own residentProductMass). Destroying it here poisoned
        // the next real schedule's merge submit ("used in submit while
        // destroyed" on the merged-product-events buffer).
        ctx.destroyMlsMpmResidentStepBuffers(execution, {
          destroyInputResidentProductMass: false,
          preserveResidentProductMassHandles:
            ctx.residentProductMassHandlesFromExecution(
              ctx.mlsMpmResidentSteps || ctx.mlsMpmResidentStep
            ),
          preserveBuffers: ctx.residentContinuationBuffersFromExecution(
            ctx.mlsMpmResidentSteps || ctx.mlsMpmResidentStep
          )
        });
        const staleExecution = ctx.markResidentExecutionStale(execution, executionGeneration);
        staleExecution.staleReason = !ctx.mlsMpmResidentPublicationRequestGate.isLatest(
          requestState.requestToken
        )
          ? 'superseded-by-newer-scene-refresh'
          : 'scene-input-changed-before-publication';
        return staleExecution;
      }
      ctx.clearMlsMpmResidentExecutionArtifacts({
        preserveResidentProductMassHandles:
          ctx.residentProductMassHandlesFromExecution(execution),
        preserveBuffers: ctx.residentContinuationBuffersFromExecution(execution),
        deferDevice: device || resolvedDeviceResult?.device || null,
        queueOrderedFinalConsumer:
          execution
            ?.queueOrderedPriorResidentExecutionFinalConsumer
          ?? null
      });
      ctx.publishMlsMpmResidentStepArtifacts(execution, signature);
      ctx.tickPageNativeNuclearCherenkovForExecution(
        device || resolvedDeviceResult?.device || null,
        execution,
        Math.max(0, Number(effectiveDt) || 0)
      );
      return execution;
    } finally {
      pressureForceRowsBorrow?.release('released-after-mls-mpm-resident-step-cleanup');
      ctx.destroyTemporaryPressureInterfaceForceRowsUpload({
        upload: resolvedPressureForceRowsUpload,
        reason: 'temporary-pressure-interface-force-rows-resident-step-cleanup'
      });
    }
  })().finally(() => releaseResidentGpuWork?.());
  ctx.pendingMlsMpmResidentStep = {
    signature,
    promise,
    generation: executionGeneration,
    deviceRequestKey,
    device: requestedResidentDevice,
    requestState
  };
  try {
    return await promise;
  } finally {
    if (ctx.pendingMlsMpmResidentStep?.promise === promise) ctx.pendingMlsMpmResidentStep = null;
  }
}

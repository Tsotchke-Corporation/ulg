import {
  SCHROEDER_DYNAMIC_LAW_ROUTING_AUTHORITY,
  SCHROEDER_DYNAMIC_LAW_ROUTING_EXECUTION_GATE,
  SCHROEDER_DYNAMIC_LAW_ROUTING_SHADOW_ONLY
} from '../runtime/sph/schroederDynamicLawRoutingContract.js';
import {
  exportSphExactParticleMassColdInput
} from '../runtime/sph/sphExactMassParticleSeed.js';
import {
  SPH_GPU_PARTICLE_IDENTITY_UINTS,
  sphParticleStateRequiresExplicitIdentity,
  ULG_SPH_GPU_PARTICLE_IDENTITY_BUFFER_SCHEMA
} from '../runtime/sph/sphGpuBuffers.js';
import {
  SPH_REACTION_MOTION_ENVELOPE_MAX_EXACT_COUNT
} from '../runtime/sph/sphReactionMotionEnvelope.js';
import {
  createWorkerTier0PresentationQosPlan
} from '../runtime/sph/sphWorkerPresentationQos.js';
import {
  ULG_WORKER_OFFSCREEN_RESIDENT_ISOSURFACE_PRESENTATION_ENQUEUED_STATUS
} from './offscreenPresentationBridge.js';
import {
  createFreshWorkerSchroederLaneStateRecord,
  createWorkerLanePageTimingRecord
} from './sphSceneWorkerOffscreenContinuationRunners.js';

export async function runWorkerLaneSchroederResidentScheduleRecord(ctx, {
  configurationSignature = null,
  stepCount,
  progressEverySteps = 1,
  workerLiveParticlePreview = false,
  sphParticleState,
  mlsMpmParticleState,
  sphParticleUpload,
  gridSpacingM,
  boxDimsM,
  dt,
  gravityMPerS2,
  cflFactor,
  selectedLevel = 0,
  baseGridSpacingM = null,
  minLevel = null,
  maxLevel = null,
  tileCellCount = null,
  spatialArenaCount = null,
  enableMechanicsFieldPairV2 = false,
  enableTwoLevelMechanics = false,
  enableLevelChainMechanics = false,
  twoLevelMechanicsAuthority = 'observation',
  twoLevelFineSubstepCount = 1,
  spatialKeyChurnProfileRequested = false,
  hierarchyConfig = null,
  residentStepOptions = null,
  dynamicReactionRoutingAllowed = false,
  requestedReadbackMode = 'no-full-readback',
  markResidentStepsProgress = () => {},
  computeManager = null,
  residentStateManager = null,
  computeTaskDomainKey = 'sph-phase-scene'
} = {}) {
  const workerLaneScheduleEnteredAtMs = ctx.nowMs();
  const workerLanePageTiming = createWorkerLanePageTimingRecord(workerLaneScheduleEnteredAtMs);
  const bridge = ctx.workerOffscreenPresentationBridge;
  const bridgeFailure = ctx.terminalWorkerOffscreenBridgeFailure(bridge);
  if (!bridge || bridge.disposed || !bridge.worker || bridgeFailure) {
    throw ctx.workerLaneFallbackError(
      'worker-lane-bridge-unavailable',
      bridgeFailure
        ? (String(bridgeFailure.reason || '').startsWith(bridgeFailure.status)
          ? bridgeFailure.reason
          : `${bridgeFailure.status}: ${bridgeFailure.reason}`)
        : (bridge?.status?.status ?? 'worker offscreen presentation bridge was not created')
    );
  }
  const workerHierarchyConfig = ctx.createSchroederWorkerHierarchyConfig(
    hierarchyConfig || {
      selectedLevel,
      baseGridSpacingM,
      minLevel,
      maxLevel,
      tileCellCount,
      spatialArenaCount,
      enableMechanicsFieldPairV2,
      enableTwoLevelMechanics,
      ...(enableLevelChainMechanics ? { enableLevelChainMechanics: true } : {}),
      twoLevelMechanicsAuthority,
      twoLevelFineSubstepCount
    }
  );
  workerLanePageTiming.hierarchyConfigurationReadyAtMs = ctx.nowMs();
  const requestedStepCount = Math.max(1, Math.round(Number(stepCount) || 1));
  const requestedProgressEverySteps = Math.max(
    1,
    Math.round(Number(progressEverySteps) || 1)
  );
  const eshkolSse1Requested = residentStepOptions?.eshkolSse1Engine === true || residentStepOptions?.backend === 'eshkol-sse1';
  const requestedDynamicReactionRoutingAllowed = !eshkolSse1Requested && dynamicReactionRoutingAllowed === true;
  // Lane admission: one seed per lane; a poisoned or bridge-recycled lane
  // is abandoned and a FRESH lane id is seeded (the worker refuses reseeds
  // and re-entry on retained lanes by contract).
  if (
    !ctx.workerSchroederLaneState
    || ctx.workerSchroederLaneState.poisoned
    || ctx.workerSchroederLaneBridgeReference !== bridge
    || ctx.workerSchroederLaneState.bridgeLifecycleGeneration !== bridge.lifecycleGeneration
    || ctx.workerSchroederLaneState.configurationSignature !== configurationSignature
  ) {
    if (ctx.workerSchroederLaneState?.a6Bridge) {
      try { ctx.workerSchroederLaneState.a6Bridge.destroy(); } catch { /* Already closed. */ }
    }
    if (ctx.workerSchroederLaneState?.a6PeerMesh) {
      try { ctx.workerSchroederLaneState.a6PeerMesh.stop(); } catch { /* Already closed. */ }
    }
    const supersededLane = (
      ctx.workerSchroederLaneState
      && ctx.workerSchroederLaneBridgeReference === bridge
      && ctx.workerSchroederLaneState.bridgeLifecycleGeneration
        === bridge.lifecycleGeneration
    )
      ? {
          laneId: ctx.workerSchroederLaneState.laneId,
          stateKey: ctx.workerSchroederLaneState.stateKey
        }
      : null;
    ctx.workerSchroederLaneSequence += 1;
    const laneId =
      `ulg:scene:ss-worker-lane:${ctx.workerSchroederSceneIncarnation}`
      + `:${ctx.workerSchroederLaneSequence}`;
    ctx.workerSchroederLaneState = createFreshWorkerSchroederLaneStateRecord({
      laneId,
      dynamicReactionRoutingAllowed: requestedDynamicReactionRoutingAllowed,
      particleGasLedgerActionableLatch:
        residentStepOptions?.particleGasLedgerActionable === true,
      spatialKeyChurnCumulativeTotals:
        spatialKeyChurnProfileRequested === true
          ? ctx.createWorkerLaneSpatialKeyChurnCumulativeTotals()
          : null,
      supersededLane,
      sceneIncarnation: ctx.workerSchroederSceneIncarnation,
      bridgeLifecycleGeneration: bridge.lifecycleGeneration,
      configurationSignature
    });
    ctx.workerSchroederLaneBridgeReference = bridge;
  }
  const laneState = ctx.workerSchroederLaneState;
  const { laneId, stateKey } = laneState;
  let laneSeededThisSchedule = false;
  if (!laneState.seeded) {
    // THE SCENE HAND-OFF CONTRACT (W4a): lineage words come from the
    // scene's LIVE uploads — sphParticleUpload.storageGeneration is the
    // shared buffer-family generation word, the seven epoch identity words
    // ride the same upload. Every word REQUIRED; nothing invented.
    const lineage = ctx.workerLaneSeedLineageFromUpload(sphParticleUpload);
    if (lineage.missing.length > 0) {
      throw ctx.workerLaneFallbackError(
        'seed-lineage-missing',
        `live upload lacks finite non-negative safe-integer words: ${lineage.missing.join(', ')}`
      );
    }
    const particleCount = Math.max(
      0,
      Math.floor(Number(sphParticleState?.particleCount) || 0)
    );
    const packedRowsReady = Boolean(
      particleCount > 0
      && ArrayBuffer.isView(sphParticleState?.state)
      && ArrayBuffer.isView(sphParticleState?.thermo)
      && ArrayBuffer.isView(mlsMpmParticleState?.mechanics)
    );
    if (!packedRowsReady) {
      throw ctx.workerLaneFallbackError(
        'seed-particle-storage-rematerialization-blocked',
        'packed sphParticleState/mlsMpmParticleState rows are unavailable for the portable materialization seed'
      );
    }
    // A state that requires explicit particle identity must ship the
    // authoritative four-buffer snapshot (identity rows included) through
    // the W1 identity contract; without it the lane's post-step
    // continuation family would truthfully fail to assemble on step 1.
    const identityRequired = sphParticleStateRequiresExplicitIdentity(
      sphParticleState
    );
    if (
      identityRequired
      && !(sphParticleState?.identity instanceof Uint32Array
        && sphParticleState.identity.length
          >= particleCount * SPH_GPU_PARTICLE_IDENTITY_UINTS)
    ) {
      throw ctx.workerLaneFallbackError(
        'seed-particle-storage-rematerialization-blocked',
        'the source state requires explicit particle identity but carries no complete identity rows'
      );
    }
    const seedTimeoutMs = 120000;
    const classifierOptions = {
      ...(workerHierarchyConfig.baseGridSpacingM != null
        ? { baseGridSpacingM: workerHierarchyConfig.baseGridSpacingM }
        : {}),
      ...(workerHierarchyConfig.minLevel != null
        ? { minLevel: workerHierarchyConfig.minLevel }
        : {}),
      ...(workerHierarchyConfig.maxLevel != null
        ? { maxLevel: workerHierarchyConfig.maxLevel }
        : {}),
      chartId: 0
    };
    const seedCleanupPassBudget = Number(
      residentStepOptions?.schroederSpatialMechanical?.cleanupPassBudget
      ?? residentStepOptions?.contactCleanupPassBudget
    );
    const seedSolverBudgetProfile = Number.isFinite(seedCleanupPassBudget) && seedCleanupPassBudget > 0
      ? (seedCleanupPassBudget <= 16 ? 'studio' : (seedCleanupPassBudget <= 512 ? 'interactive' : 'batch'))
      : 'studio';
    const reactionCountFromTable = Number(residentStepOptions?.reactionTable?.reactionCount ?? residentStepOptions?.reactions?.reactionCount ?? residentStepOptions?.reactionCount ?? 0);
    const hasConfiguredReactions = (Number.isFinite(reactionCountFromTable) && reactionCountFromTable > 0)
      || (Array.isArray(residentStepOptions?.reactionRules) && residentStepOptions.reactionRules.length > 0)
      || (Array.isArray(residentStepOptions?.reactions?.rules) && residentStepOptions.reactions.rules.length > 0);
    const seedIncludeReactions = Boolean(requestedDynamicReactionRoutingAllowed || hasConfiguredReactions);
    const seedIncludeCoarseLevels = Boolean(
      workerHierarchyConfig.enableTwoLevelMechanics === true
      || workerHierarchyConfig.enableLevelChainMechanics === true
      || (
        Number.isFinite(workerHierarchyConfig.minLevel)
        && Number.isFinite(workerHierarchyConfig.maxLevel)
        && workerHierarchyConfig.maxLevel > workerHierarchyConfig.minLevel
      )
    );
    const seedPrewarmScope = {
      solverBudgetProfile: seedSolverBudgetProfile,
      includeReactions: seedIncludeReactions,
      deferReactions: Boolean(seedIncludeReactions && requestedDynamicReactionRoutingAllowed),
      includeCoarseLevels: seedIncludeCoarseLevels,
      includeChainLevels: workerHierarchyConfig.enableLevelChainMechanics === true,
      directoryAbiVersions: [2]
    };
    markResidentStepsProgress('resident-steps-worker-lane-seed-submitted', {
      laneId,
      stateKey,
      particleCount,
      lineage: lineage.words
    });
    bridge.runResidentStageOnPresentationDevice({
      reason: 'schroeder-worker-lane-seed',
      payload: {
        timeoutMs: seedTimeoutMs,
        stage: {
          id: 'schroederLaneSeed',
          lawNodeId: 'ulg-mls-mpm-mechanics-schroederLaneSeed-stage',
          runtimeTarget: 'gpu-hub-resident-stage-worker',
          reads: ['sph-particle-state', 'mls-mpm-mechanics'],
          writes: ['schroeder-level-assignment']
        },
        input: null,
        lease: {
          laneId,
          stateKey,
          queueFencePolicy: 'queue.onSubmittedWorkDone-before-admission'
        },
        context: {
          ulgMechanicsResidentStageWorker: {
            schema: 'peercompute.ulg.mechanics-resident-stage-worker-context.v0',
            taskIdPrefix: laneId,
            preferWebGpu: true,
            readbackMode: 'no-full-readback',
            common: {
              // A structured clone drops the private cold seed binding;
              // the worker re-binds an exact seed from these inputs.
              sphParticleState: exportSphExactParticleMassColdInput(sphParticleState)
                ? { ...sphParticleState,
                  coldExactMassInput: exportSphExactParticleMassColdInput(sphParticleState) }
                : sphParticleState,
              mlsMpmParticleState
            },
            stageOptions: {
              schroederLaneSeed: {
                useSchroederAdoptedParticleStorageWorkerRematerialization: true,
                schroederAdoptedParticleStorageWorkerRematerializationSeed: {
                  schema:
                    'peercompute.ulg.schroeder-adopted-particle-storage-portable-materialization-seed.v0',
                  status:
                    'schroeder-adopted-particle-storage-portable-materialization-seed-ready',
                  ready: true,
                  hotBufferKey: `${laneId}:adopted-storage`,
                  authoritativeParticleCount: particleCount,
                  materializationMode:
                    'peer-local-gpu-rematerialization-from-descriptor-seed',
                  ...(identityRequired
                    ? {
                        // W1 identity contract: the packed rows ARE the
                        // authoritative four-buffer snapshot, identity
                        // included, and the worker may mutate its
                        // rematerialized identity sidecar.
                        identityRequired: true,
                        identityRevision:
                          sphParticleState?.identityRevision
                          || 'sph-particle-identity',
                        particleIdentityMutationApproved: true,
                        requiresAuthoritativeFourBufferRows: true,
                        identitySchema:
                          ULG_SPH_GPU_PARTICLE_IDENTITY_BUFFER_SCHEMA,
                        identityStrideBytes:
                          SPH_GPU_PARTICLE_IDENTITY_UINTS
                          * Uint32Array.BYTES_PER_ELEMENT
                      }
                    : {})
                },
                schroederLaneSeed: {
                  lineage: { ...lineage.words },
                  prewarmScope: seedPrewarmScope,
                  ...(eshkolSse1Requested ? { eshkolSse1Engine: true } : {}),
                  ...(laneState.supersededLane
                    ? { retireLane: { ...laneState.supersededLane } }
                    : {}),
                  ...(ctx.currentNuclearCherenkovSources
                    ? { nuclearCherenkovSources: ctx.currentNuclearCherenkovSources }
                    : {}),
                  ...classifierOptions
                }
              }
            }
          }
        }
      }
    });
    const seedTerminal = await ctx.waitForWorkerLaneSeedTerminal({
      laneId,
      timeoutMs: seedTimeoutMs + 5000
    });
    if (
      seedTerminal?.status
        !== 'worker-offscreen-resident-stage-on-presentation-device-completed'
    ) {
      laneState.poisoned = true;
      throw ctx.workerLaneFallbackError(
        ctx.workerLaneFailClosedReasonFromStatus(seedTerminal),
        seedTerminal?.errorMessage
          ?? seedTerminal?.reason
          ?? 'worker lane seed did not reach a completed terminal status'
      );
    }
    laneState.seeded = true;
    laneState.supersededLane = null;
    laneState.seedLineage = { ...lineage.words };
    laneState.terminalLineage = { ...lineage.words };
    laneState.terminalParticleCount = particleCount;
    laneState.terminalPhaseLaneCount = Number(
      sphParticleUpload?.phaseCarrierPlan?.phaseLaneCount
      ?? sphParticleState?.phaseCarrierPlan?.phaseLaneCount
    );
    laneState.simTimeS = Number(sphParticleState?.time) || 0;
    markResidentStepsProgress('resident-steps-worker-lane-seeded', {
      laneId,
      stateKey,
      seedLineage: laneState.seedLineage
    });
    laneSeededThisSchedule = true;
  }
  ctx.workerSchroederLaneScheduleSequence += 1;
  const scheduleId = `${laneId}:schedule:${ctx.workerSchroederLaneScheduleSequence}`;
  const nextScheduleRequestId =
    `${laneId}:schedule:${ctx.workerSchroederLaneScheduleSequence + 1}`;
  const predecessorDynamicLawObservation =
    laneState.pendingDynamicLawObservation ?? null;
  const predecessorTargetScheduleAuthority =
    predecessorDynamicLawObservation == null
      ? null
      : laneState.pendingTargetScheduleAuthority ?? null;
  const predecessorTargetScheduleRequestId =
    predecessorDynamicLawObservation?.targetScheduleRequestId ?? null;
  if (
    predecessorDynamicLawObservation != null
    && predecessorTargetScheduleAuthority == null
  ) {
    laneState.poisoned = true;
    throw ctx.workerLaneFallbackError(
      'predecessor-target-token-state-unavailable',
      'the committed predecessor observation has no retained main authority'
    );
  }
  if (laneState.inFlightDynamicLawTargetScheduleRequestId != null) {
    laneState.poisoned = true;
    throw ctx.workerLaneFallbackError(
      'predecessor-target-token-already-in-flight',
      `target request ${laneState.inFlightDynamicLawTargetScheduleRequestId} is already being consumed`
    );
  }
  if (
    predecessorTargetScheduleRequestId != null
    && predecessorTargetScheduleRequestId
      === laneState.lastConsumedDynamicLawTargetScheduleRequestId
  ) {
    laneState.poisoned = true;
    throw ctx.workerLaneFallbackError(
      'predecessor-target-token-replayed',
      `target request ${predecessorTargetScheduleRequestId} was already consumed`
    );
  }
  const laneContinuationClassifierOptions = {
    ...(workerHierarchyConfig.baseGridSpacingM != null
      ? { baseGridSpacingM: workerHierarchyConfig.baseGridSpacingM }
      : {}),
    ...(workerHierarchyConfig.minLevel != null
      ? { minLevel: workerHierarchyConfig.minLevel }
      : {}),
    ...(workerHierarchyConfig.maxLevel != null
      ? { maxLevel: workerHierarchyConfig.maxLevel }
      : {}),
    chartId: 0
  };
  const laneContinuationClassifierKey = [
    workerHierarchyConfig.baseGridSpacingM ?? '',
    workerHierarchyConfig.minLevel ?? '',
    workerHierarchyConfig.maxLevel ?? '',
    0
  ].join('|');
  const targetScheduleProviderAuthority = (
    laneState.cachedTargetScheduleProviderAuthority?.key === laneContinuationClassifierKey
  )
    ? laneState.cachedTargetScheduleProviderAuthority.value
    : (() => {
        const built = ctx.createSchroederTargetScheduleProviderAuthority({
          kind: 'worker-lane-assignment-only',
          classifierOptions: laneContinuationClassifierOptions
        });
        laneState.cachedTargetScheduleProviderAuthority = {
          key: laneContinuationClassifierKey,
          value: built
        };
        return built;
      })();
  workerLanePageTiming.targetProviderAuthorityReadyAtMs = ctx.nowMs();
  const targetScheduleEpochOptions = {
    hierarchyConfig: workerHierarchyConfig,
    enableMechanicsFieldPairV2:
      workerHierarchyConfig.enableMechanicsFieldPairV2,
    enableTwoLevelMechanics:
      workerHierarchyConfig.enableTwoLevelMechanics,
    ...(workerHierarchyConfig.enableLevelChainMechanics === true
      ? { enableLevelChainMechanics: true }
      : {}),
    enablePhaseVolumeMigration:
      workerHierarchyConfig.enablePhaseVolumeMigration
  };
  const targetScheduleMechanicsOptions = {
    hierarchyConfig: workerHierarchyConfig,
    enableMechanicsFieldPairV2:
      workerHierarchyConfig.enableMechanicsFieldPairV2,
    enableTwoLevelMechanics:
      workerHierarchyConfig.enableTwoLevelMechanics,
    ...(workerHierarchyConfig.enableLevelChainMechanics === true
      ? { enableLevelChainMechanics: true }
      : {}),
    enableLawQueue: workerHierarchyConfig.enableLawQueue,
    enableLawNeighborCandidates:
      workerHierarchyConfig.enableLawNeighborCandidates,
    enableCrossLevelCoupling:
      workerHierarchyConfig.enableCrossLevelCoupling,
    enablePhaseVolumeMigration:
      workerHierarchyConfig.enablePhaseVolumeMigration
  };
  if (
    laneState.dynamicReactionRoutingAllowed
      !== requestedDynamicReactionRoutingAllowed
  ) {
    laneState.poisoned = true;
    throw ctx.workerLaneFallbackError(
      'dynamic-reaction-routing-policy-drift',
      'the retained lane dynamic-reaction policy differs from the current schedule request'
    );
  }
  const dormantReactionCatalog = requestedDynamicReactionRoutingAllowed
    ? residentStepOptions?.reactionActivationWatchTable ?? null
    : null;
  const dormantReactionCount = Number(
    dormantReactionCatalog?.reactionCount
  );
  if (
    requestedDynamicReactionRoutingAllowed
    && (
      !dormantReactionCatalog
      || !Number.isSafeInteger(dormantReactionCount)
      || Object.is(dormantReactionCount, -0)
      || dormantReactionCount < 1
      || dormantReactionCount
        > SPH_REACTION_MOTION_ENVELOPE_MAX_EXACT_COUNT
      || (
        residentStepOptions?.reactionTable != null
        && !ctx.isExactQuiescentSphReactionTable(
          residentStepOptions.reactionTable
        )
      )
    )
  ) {
    laneState.poisoned = true;
    throw ctx.workerLaneFallbackError(
      'dynamic-reaction-dormant-catalog-unavailable',
      'authoritative routing requires one exact positive dormant reaction table and no executing reaction table at lane admission'
    );
  }
  laneState.particleGasLedgerActionableLatch = Boolean(
    laneState.particleGasLedgerActionableLatch
    || residentStepOptions?.particleGasLedgerActionable === true
  );
  const createParticleGasSealedResidentStepOptions = (options) =>
    ctx.createSchroederWorkerResidentStepOptions({
      ...options,
      particleGasLedgerActionable:
        ctx.schroederParticleGasLedgerActionableForResidentStepOptions({
          priorActionable:
            laneState.particleGasLedgerActionableLatch,
          residentStepOptions: options
        })
    });
  const optionVariantCacheHit = Boolean(
    laneState.cachedResidentStepOptionVariants
    && laneState.cachedResidentStepOptionVariants.residentStepOptions === residentStepOptions
    && laneState.cachedResidentStepOptionVariants.requestedDynamicReactionRoutingAllowed
      === requestedDynamicReactionRoutingAllowed
    && laneState.cachedResidentStepOptionVariants.particleGasLedgerActionableLatch
      === laneState.particleGasLedgerActionableLatch
  );
  const dormantResidentStepOptions = optionVariantCacheHit
    ? laneState.cachedResidentStepOptionVariants.dormantResidentStepOptions
    : (requestedDynamicReactionRoutingAllowed
        ? createParticleGasSealedResidentStepOptions({
            ...residentStepOptions,
            reactionTable: null,
            reactionActivationWatchTable: dormantReactionCatalog
          })
        : residentStepOptions);
  const activeResidentStepOptions = optionVariantCacheHit
    ? laneState.cachedResidentStepOptionVariants.activeResidentStepOptions
    : (requestedDynamicReactionRoutingAllowed
        ? createParticleGasSealedResidentStepOptions({
            ...residentStepOptions,
            reactionTable: dormantReactionCatalog,
            reactionActivationWatchTable: null
          })
        : residentStepOptions);
  if (!optionVariantCacheHit) {
    laneState.cachedResidentStepOptionVariants = {
      residentStepOptions,
      requestedDynamicReactionRoutingAllowed,
      particleGasLedgerActionableLatch: laneState.particleGasLedgerActionableLatch,
      dormantResidentStepOptions,
      activeResidentStepOptions
    };
  }
  workerLanePageTiming.residentStepOptionVariantsReadyAtMs = ctx.nowMs();
  const predecessorReactionExecutionRequired = Boolean(
    requestedDynamicReactionRoutingAllowed
    && ctx.schroederTargetScheduleSuccessorReactionExecutionRequired({
      predecessorTargetScheduleAuthority,
      predecessorDynamicLawObservation
    })
  );
  const committedReactionExecution = Boolean(
    requestedDynamicReactionRoutingAllowed
    && laneState.dynamicReactionActivation?.state === 'active'
  );
  const dynamicReactionTransitionScheduled = Boolean(
    predecessorReactionExecutionRequired
    && !committedReactionExecution
  );
  const scheduleReactionExecutionRequired = Boolean(
    committedReactionExecution
    || dynamicReactionTransitionScheduled
  );
  // Cold Dawn/Vulkan WGSL compilation happens on two one-time boundaries per
  // lane: (1) Schedule #1 on a newly seeded lane (when no browser shader cache
  // exists yet), and (2) the single dormant->executing reaction transition
  // schedule (when 9-limb exact reaction/residual/placement pipelines first run
  // if throttled background prewarm is still finishing). Steady-state warm
  // schedules retain the strict 60 s whole-schedule deadline.
  const coldExactCompilation = Boolean(
    (laneSeededThisSchedule && sphParticleState?.exactMass)
    || dynamicReactionTransitionScheduled
  );
  const coldInitialScheduleCompilation = laneSeededThisSchedule;
  const scheduleTimeoutMs = Math.max(
    coldExactCompilation ? 600000 : (coldInitialScheduleCompilation ? 180000 : 60000),
    requestedStepCount * 4000
  );
  if (coldExactCompilation || coldInitialScheduleCompilation) {
    markResidentStepsProgress('resident-steps-cold-exact-pipelines', {
      laneId,
      stateKey,
      timeoutMs: scheduleTimeoutMs,
      coldExactCompilation,
      coldInitialScheduleCompilation
    });
  }
  if (
    committedReactionExecution
    && laneState.terminalPhaseLaneCount !== 4
  ) {
    laneState.poisoned = true;
    throw ctx.workerLaneFallbackError(
      'dynamic-reaction-active-topology-unavailable',
      'a committed dynamic reaction lane must retain the canonical four-carrier topology'
    );
  }
  if (
    dynamicReactionTransitionScheduled
    && ![1, 4].includes(laneState.terminalPhaseLaneCount)
  ) {
    laneState.poisoned = true;
    throw ctx.workerLaneFallbackError(
      'dynamic-reaction-transition-source-topology-invalid',
      'the dormant-to-executing transition requires an exact single-carrier Tier0 source or an already provisioned four-carrier source'
    );
  }
  const scheduleResidentStepOptions = scheduleReactionExecutionRequired
    ? activeResidentStepOptions
    : dormantResidentStepOptions;
  // Commit writer potential to the lane only when that option variant is
  // selected for execution. Merely presealing a prospective active reaction
  // must leave the current dormant watcher on the Tier-0 route.
  laneState.particleGasLedgerActionableLatch = Boolean(
    laneState.particleGasLedgerActionableLatch
    || scheduleResidentStepOptions?.particleGasLedgerActionable === true
  );
  const scheduleResidentStepOptionsRefreshRequired = Boolean(
    laneSeededThisSchedule
    || dynamicReactionTransitionScheduled
  );
  const authoritativeTwoLevelMechanics = Boolean(
    workerHierarchyConfig.enableTwoLevelMechanics === true
    && String(workerHierarchyConfig.twoLevelMechanicsAuthority)
      .trim()
      .toLowerCase() === 'authoritative'
  );
  let targetScheduleAuthority;
  try {
    // Exact particle and retained-product gas sources now feed the shared
    // same-level/coarse-terminal pressure transaction and the fine parent
    // adjoint. Seal the same state/law predicate for one- and two-level
    // schedules; mechanics topology must not change writer authority.
    const predecessorRetainedProductGasActionable = Boolean(
      ctx.schroederTargetScheduleSuccessorGasBoundaryActionable({
        predecessorTargetScheduleAuthority,
        predecessorDynamicLawObservation
      })
    );
    const particleGasLedgerActionableForOptions = (options) => Boolean(
      options?.gasPressureMechanicsBoundaryEnabled === true
      && options?.particleGasLedgerActionable === true
    );
    const particleGasLedgerActionable =
      particleGasLedgerActionableForOptions(
        scheduleResidentStepOptions
      );
    const targetConfigCacheKey = [
      requestedStepCount,
      dt,
      gridSpacingM,
      cflFactor,
      Array.isArray(boxDimsM) ? boxDimsM.join(',') : String(boxDimsM),
      targetScheduleProviderAuthority.descriptorFingerprint ?? '',
      particleGasLedgerActionable ? 1 : 0,
      predecessorRetainedProductGasActionable ? 1 : 0,
      requestedDynamicReactionRoutingAllowed ? 1 : 0,
      scheduleReactionExecutionRequired ? 1 : 0,
      JSON.stringify(workerHierarchyConfig)
    ].join('|');
    const targetConfigShallowEqual = (left, right, depth = 0) => {
      if (Object.is(left, right)) return true;
      if (left == null || right == null) return false;
      if (typeof left !== 'object' || typeof right !== 'object') return false;
      if (ArrayBuffer.isView(left) || ArrayBuffer.isView(right)) return false;
      if (depth >= 8) return false;
      if (Array.isArray(left) || Array.isArray(right)) {
        if (!Array.isArray(left) || !Array.isArray(right) || left.length !== right.length) {
          return false;
        }
        for (let i = 0; i < left.length; i += 1) {
          if (!targetConfigShallowEqual(left[i], right[i], depth + 1)) return false;
        }
        return true;
      }
      const leftKeys = Object.keys(left);
      const rightKeys = Object.keys(right);
      if (leftKeys.length !== rightKeys.length) return false;
      for (let i = 0; i < leftKeys.length; i += 1) {
        const key = leftKeys[i];
        if (!Object.prototype.hasOwnProperty.call(right, key)) return false;
        if (!targetConfigShallowEqual(left[key], right[key], depth + 1)) return false;
      }
      return true;
    };
    const targetConfigRelevantOptions = (options) => ({
      contactSolverEnabled: options?.contactSolverEnabled,
      gasPressureMechanicsBoundaryEnabled: options?.gasPressureMechanicsBoundaryEnabled,
      particleGasLedgerActionable: options?.particleGasLedgerActionable,
      thermalMaterialTable: options?.thermalMaterialTable ?? null,
      mechanicsMaterialTable: options?.mechanicsMaterialTable ?? null,
      dispersedMediumOpticalClosureTable: options?.dispersedMediumOpticalClosureTable ?? null,
      dispersedMediumOpticsSeedRows: options?.dispersedMediumOpticsSeedRows ?? null,
      reactionTable: options?.reactionTable ?? null,
      reactionActivationWatchTable: options?.reactionActivationWatchTable ?? null,
      thermalStepOptions: options?.thermalStepOptions ?? null,
      reactionStepOptions: options?.reactionStepOptions ?? null,
      mechanicsRefreshOptions: options?.mechanicsRefreshOptions ?? null
    });
    const currentRelevantScheduleOptions = targetConfigRelevantOptions(scheduleResidentStepOptions);
    const currentRelevantActiveOptions = targetConfigRelevantOptions(activeResidentStepOptions);
    const targetConfigCacheHit = Boolean(
      laneState.cachedTargetScheduleConfigurations
      && laneState.cachedTargetScheduleConfigurations.key === targetConfigCacheKey
      && (
        laneState.cachedTargetScheduleConfigurations.scheduleResidentStepOptions
          === scheduleResidentStepOptions
        || targetConfigShallowEqual(
          laneState.cachedTargetScheduleConfigurations.relevantScheduleOptions,
          currentRelevantScheduleOptions
        )
      )
      && (
        laneState.cachedTargetScheduleConfigurations.activeResidentStepOptions
          === activeResidentStepOptions
        || targetConfigShallowEqual(
          laneState.cachedTargetScheduleConfigurations.relevantActiveOptions,
          currentRelevantActiveOptions
        )
      )
    );
    let staticTargetConfiguration;
    let prospectiveTargetConfiguration = null;
    if (targetConfigCacheHit) {
      staticTargetConfiguration =
        laneState.cachedTargetScheduleConfigurations.staticTargetConfiguration;
      prospectiveTargetConfiguration =
        laneState.cachedTargetScheduleConfigurations.prospectiveTargetConfiguration;
      workerLanePageTiming.staticTargetConfigurationReadyAtMs = ctx.nowMs();
      workerLanePageTiming.prospectiveTargetConfigurationReadyAtMs = ctx.nowMs();
    } else {
      const targetConfigurationOptions = {
        maxFutureSubsteps: requestedStepCount,
        dtS: dt,
        gridSpacingM,
        cflFactor,
        boxDimsM,
        residentStepOptions: scheduleResidentStepOptions,
        epochOptions: targetScheduleEpochOptions,
        mechanicsOptions: targetScheduleMechanicsOptions,
        hierarchyConfig: workerHierarchyConfig,
        scheduleStepOptionsProvider: targetScheduleProviderAuthority,
        particleGasLedgerActionable
      };
      staticTargetConfiguration =
        ctx.createSchroederTargetScheduleConfiguration({
          ...targetConfigurationOptions,
          retainedProductGasBoundaryActionable:
            predecessorRetainedProductGasActionable
        });
      workerLanePageTiming.staticTargetConfigurationReadyAtMs = ctx.nowMs();
      if (
        requestedDynamicReactionRoutingAllowed
        && !scheduleReactionExecutionRequired
        && staticTargetConfiguration.writerSet.reaction === false
        && staticTargetConfiguration.tableFingerprints
          .watchReactionTableSource
            === 'reaction-activation-watch-table'
      ) {
        prospectiveTargetConfiguration =
          ctx.createSchroederTargetScheduleConfiguration({
            ...targetConfigurationOptions,
            residentStepOptions: activeResidentStepOptions,
            particleGasLedgerActionable:
              particleGasLedgerActionableForOptions(
                activeResidentStepOptions
              )
          });
      } else if (
        !predecessorRetainedProductGasActionable
        && staticTargetConfiguration.writerSet.reaction === true
        && staticTargetConfiguration.writerSet
          .retainedProductGasBoundaryActionable === false
      ) {
        prospectiveTargetConfiguration =
          ctx.createSchroederTargetScheduleConfiguration({
            ...targetConfigurationOptions,
            retainedProductGasBoundaryActionable: true
          });
      }
      workerLanePageTiming.prospectiveTargetConfigurationReadyAtMs = ctx.nowMs();
      laneState.cachedTargetScheduleConfigurations = {
        key: targetConfigCacheKey,
        scheduleResidentStepOptions,
        activeResidentStepOptions,
        relevantScheduleOptions: currentRelevantScheduleOptions,
        relevantActiveOptions: currentRelevantActiveOptions,
        staticTargetConfiguration,
        prospectiveTargetConfiguration
      };
    }
    targetScheduleAuthority = ctx.createSchroederTargetScheduleAuthority({
      sourceScheduleId: scheduleId,
      targetScheduleRequestId: nextScheduleRequestId,
      laneId,
      stateKey,
      sourceLineage: laneState.terminalLineage,
      sourceParticleCount: laneState.terminalParticleCount,
      sourcePhaseLaneCount: laneState.terminalPhaseLaneCount,
      predecessorDynamicLawObservation,
      predecessorTargetScheduleAuthority,
      prospectiveTargetConfiguration,
      currentTargetConfiguration: staticTargetConfiguration
    });
    workerLanePageTiming.targetScheduleAuthorityReadyAtMs = ctx.nowMs();
  } catch (error) {
    if (predecessorTargetScheduleRequestId != null) {
      laneState.pendingDynamicLawObservation = null;
      laneState.pendingTargetScheduleAuthority = null;
      laneState.lastConsumedDynamicLawTargetScheduleRequestId =
        predecessorTargetScheduleRequestId;
      laneState.poisoned = true;
    }
    throw error;
  }
  const twoLevelTerminalRefluxReceiptRequired =
    authoritativeTwoLevelMechanics;
  const workerLivePreviewRequested = workerLiveParticlePreview === true;
  const workerTemporalPresentationTargetHz = 60;
  const workerTemporalPresentationQosPlan =
    createWorkerTier0PresentationQosPlan({
      requestedStepCount,
      presentationRequested: workerLivePreviewRequested,
      targetHz: workerTemporalPresentationTargetHz,
      dtS: dt
    });
  const workerTemporalExpectedWallHorizonS =
    workerTemporalPresentationQosPlan.expectedWallHorizonS;
  const workerTemporalSimulationHorizonS =
    workerTemporalPresentationQosPlan.simulationHorizonS;
  const renderRequestBase = ctx.workerOffscreenRetainedStageOutputRenderRequest({
    stageId: 'schroederSameLevelMechanics',
    laneId,
    stateKey,
    sphParticleState,
    mlsMpmParticleState,
    reason: 'worker-lane-resident-schedule-candidate-render'
  });
  const renderRequest = renderRequestBase
    ? {
        ...renderRequestBase,
        // Mid-schedule uncommitted preview draws on the worker canvas.
        // The presentation worker throttles them and every preview
        // publishes stateManagerCommittedPresentation: false.
        residentScheduleLivePreview: workerLivePreviewRequested,
        livePreviewMinIntervalMs: 1000 / 60,
        temporalMotion: workerLivePreviewRequested
          ? {
              schema:
                'peercompute.ulg.worker-offscreen-particle-temporal-motion.v0',
              enabled: true,
              targetHz: workerTemporalPresentationTargetHz,
              presentationSlotCount:
                workerTemporalPresentationQosPlan.presentationSlotCount,
              // Presentation-only characteristic motion from the exact
              // retained position/velocity keyframe. Freeze at a bounded
              // horizon rather than inventing an authoritative SPH state
              // when a newer worker result is late.
              maxHorizonS: Math.max(
                0.25,
                workerTemporalExpectedWallHorizonS * 1.5
              ),
              // The logical physics transaction advances K*dt while its
              // queue-QoS presentation slots advance in wall time. Pace
              // characteristic motion across those slots so a slower-than-
              // realtime simulation does not overshoot and snap backward
              // at the next exact terminal keyframe.
              simulationTimeScale:
                workerTemporalSimulationHorizonS
                  / workerTemporalExpectedWallHorizonS,
              maxSimulationAgeS: workerTemporalSimulationHorizonS,
              maxDisplacementM: Math.max(
                0.04,
                0.75 * (
                  Number(sphParticleState?.smoothingLengthM) || 0.02
                )
              )
            }
          : null,
        // Explicit particle live preview and true-isosurface extraction are
        // different geometry modes. Never let an uncommitted particle frame
        // promote over a queued committed surface generation.
        workerOwnedIsosurface: workerLivePreviewRequested
          ? null
          : (renderRequestBase.workerOwnedIsosurface ?? null)
      }
    : null;
  workerLanePageTiming.renderRequestReadyAtMs = ctx.nowMs();
  if (predecessorTargetScheduleRequestId != null) {
    // Burn the main-held token at dispatch. If anything after this point
    // fails, the lane is poisoned rather than retrying an authority token
    // whose worker-side consumption may already have occurred.
    laneState.pendingDynamicLawObservation = null;
    laneState.pendingTargetScheduleAuthority = null;
    laneState.inFlightDynamicLawTargetScheduleRequestId =
      predecessorTargetScheduleRequestId;
    laneState.lastConsumedDynamicLawTargetScheduleRequestId =
      predecessorTargetScheduleRequestId;
  }
  let workerLaneAuthority;
  let workerScheduleDispatched = false;
  try {
    workerLaneAuthority =
      await ctx.runSchroederWorkerLaneScheduleWithAuthority({
      computeManager,
      stateManager: residentStateManager,
      laneId,
      stateKey,
      domainKey: computeTaskDomainKey,
      scheduleId,
      stepCount: requestedStepCount,
      targetScheduleAuthority,
      predecessorTargetScheduleAuthority,
      predecessorDynamicLawObservation,
      thermalPotentialEnabled: !eshkolSse1Requested && (scheduleResidentStepOptions?.thermalStepOptions?.thermalPotentialEnabled === true),
      predecessorThermalPotential: eshkolSse1Requested ? null : (laneState.pendingThermalPotential ?? null),
      twoLevelTerminalRefluxReceiptRequired: !eshkolSse1Requested && twoLevelTerminalRefluxReceiptRequired,
      eshkolSse1Engine: eshkolSse1Requested,
      seedRequired: laneSeededThisSchedule,
      seedUploadBytes: ctx.estimateSchroederWorkerLaneSeedUploadBytes({
        sphParticleState,
        mlsMpmParticleState
      }),
      executeSchedule: async ({
        lease,
        thermalPotentialAcknowledgement,
        residentSequenceLaneContract,
        twoLevelTerminalRefluxReceiptRequired:
          authorityTerminalRefluxReceiptRequired
      }) => {
        // Worker-owned surface presets keep the last admitted frame visible
        // while the same worker captures/builds their next true-isosurface.
        // Legacy surface fallback still uses a page-native snapshot; particle
        // and debug modes retain their existing worker canvas route.
        // The explicit live-preview request also hands the worker canvas
        // the display: mid-schedule preview draws are its whole point,
        // and they are invisible under main-native ownership.
        const workerOwnedIsosurfaceRequested = Boolean(
          renderRequest?.workerOwnedIsosurface?.enabled === true
        );
        const explicitMainThreadPresentationRequested = Boolean(
          ctx.scene.userData.sphMainThreadSurfaceDrawDisplayOwnership?.requested
            === true
          && ctx.scene.userData.sphMainThreadSurfaceDrawDisplayOwnership?.explicit
            === true
        );
        const mainNativeDisplayOwnershipDeferred = Boolean(
          ctx.scene.userData.sphMainThreadSurfaceDrawDisplayOwnership
            ?.mainNativeDisplayOwnershipDeferred === true
        );
        const requestedScheduleDisplayOwner =
          ctx.resolveWorkerSchedulePresentationDisplayOwner({
            explicitMainThreadPresentationRequested,
            mainNativeDisplayOwnershipDeferred,
            workerLaneNativeSurfacePresentationRequested: ctx.workerLaneNativeSurfacePresentationRequested,
            workerLivePreviewRequested,
            workerOwnedIsosurfaceRequested
          });
        const workerDisplayOwnerAdmission = bridge.setDisplayOwner?.({
          owner: requestedScheduleDisplayOwner,
          reason: requestedScheduleDisplayOwner === 'main-native'
            ? (explicitMainThreadPresentationRequested
              ? 'explicit-main-thread-surface-presentation-admission'
              : 'worker-lane-native-surface-snapshot-presentation-admission')
            : (explicitMainThreadPresentationRequested
              && mainNativeDisplayOwnershipDeferred
              ? 'explicit-main-thread-surface-presentation-deferred-until-native-frame'
            : (workerOwnedIsosurfaceRequested
              ? 'worker-lane-true-isosurface-presentation-admission'
              : (workerLivePreviewRequested
              ? 'worker-lane-live-preview-admission'
              : 'worker-lane-resident-schedule-admission'))),
          revealWhenContentReady: requestedScheduleDisplayOwner === 'worker'
        }) || null;
        if (bridge.displayOwner !== requestedScheduleDisplayOwner) {
          throw ctx.workerLaneFallbackError(
            'worker-lane-display-owner-admission-failed',
            workerDisplayOwnerAdmission?.status
              ?? `worker presentation bridge did not admit ${requestedScheduleDisplayOwner} display ownership`
          );
        }
        markResidentStepsProgress(
          'resident-steps-worker-lane-schedule-submitted',
          {
            laneId,
            stateKey,
            scheduleId,
            stepCount: requestedStepCount,
            candidateRenderRequested: Boolean(renderRequest),
            computeManagerLeaseId: lease.leaseId
          }
        );
        // Treat the bridge call as a one-way dispatch boundary. If it throws,
        // delivery is ambiguous; if any later outer admission fails, the
        // worker may already own a newer retained GPU family. Either case
        // must abandon this lane instead of attempting a delayed retry.
        workerScheduleDispatched = true;
        workerLanePageTiming.scheduleDispatchPostedAtMs = ctx.nowMs();
        const pendingTriadAdoptions = Array.isArray(laneState.pendingTriadClosureAdoptions)
          && laneState.pendingTriadClosureAdoptions.length > 0
          ? laneState.pendingTriadClosureAdoptions.splice(0, laneState.pendingTriadClosureAdoptions.length)
          : null;
        const pendingEosStiffnessAdoptions = Array.isArray(laneState.pendingEosStiffnessAdoptions)
          && laneState.pendingEosStiffnessAdoptions.length > 0
          ? laneState.pendingEosStiffnessAdoptions.splice(0, laneState.pendingEosStiffnessAdoptions.length)
          : null;
        bridge.runResidentScheduleOnPresentationDevice({
          id: scheduleId,
          reason: 'schroeder-worker-lane-schedule',
          payload: {
            timeoutMs: scheduleTimeoutMs,
            schedule: {
              scheduleId,
              thermalPotentialAcknowledgement,
              ...(pendingTriadAdoptions ? { triadClosureAdoptions: pendingTriadAdoptions } : {}),
              ...(pendingEosStiffnessAdoptions ? { eosStiffnessAdoptions: pendingEosStiffnessAdoptions } : {}),
              ...(ctx.currentNuclearCherenkovSources ? { nuclearCherenkovSources: ctx.currentNuclearCherenkovSources } : {}),
              stepCount: requestedStepCount,
              progressEverySteps: requestedProgressEverySteps,
              targetScheduleAuthority,
              authority: 'NodeKernel/ComputeManager/StateManager',
              twoLevelTerminalRefluxReceiptRequired:
                authorityTerminalRefluxReceiptRequired === true,
              residentSequenceLaneContract
            },
            lease: {
              laneId,
              stateKey,
              queueFencePolicy: 'queue.onSubmittedWorkDone-before-admission',
              computeManagerLease: {
                schema: lease.schema ?? null,
                leaseId: lease.leaseId,
                taskId: lease.taskId ?? null,
                authoritative: true
              }
            },
            context: {
              ulgMechanicsResidentStageWorker: {
                schema: 'peercompute.ulg.mechanics-resident-stage-worker-context.v0',
                taskIdPrefix: laneId,
                preferWebGpu: true,
                readbackMode: 'no-full-readback',
                common: {
                  // Particle rows crossed the boundary exactly once in the
                  // seed. Every schedule consumes worker-retained state;
                  // repeating the packed rows here was a redundant full
                  // structured clone on every batch.
                  gridSpacingM,
                  boxDimsM: Array.isArray(boxDimsM) ? [...boxDimsM] : boxDimsM,
                  dt,
                  gravityMPerS2: Array.isArray(gravityMPerS2) ? [...gravityMPerS2] : gravityMPerS2,
                  cflFactor,
                  ...(eshkolSse1Requested ? {
                    eshkolSse1Engine: true,
                    backend: 'eshkol-sse1',
                    ...(residentStepOptions?.physicalLawGroups ? { physicalLawGroups: residentStepOptions.physicalLawGroups } : {}),
                    ...(residentStepOptions?.ambientPressurePa != null && (Number(residentStepOptions.ambientPressurePa) > 0 || residentStepOptions?.ambientPressureEvidence?.source !== 'vacuum-default-no-atmospheric-evidence') ? { ambientPressurePa: residentStepOptions.ambientPressurePa } : {}),
                    ...(residentStepOptions?.internalPressureScale != null ? { internalPressureScale: residentStepOptions.internalPressureScale } : {}),
                    ...(residentStepOptions?.eshkolSse1Options ? { eshkolSse1Options: residentStepOptions.eshkolSse1Options } : {})
                  } : {}),
                  ...(renderRequest
                    ? {
                        presentationWorkerRenderRetainedStageOutput: {
                          ...renderRequest,
                          displayOwnerEpoch: bridge.displayOwnerEpoch
                        }
                      }
                    : {})
                },
                stageOptions: {
                  schroederSpatialEpoch: {
                    hierarchyConfig: workerHierarchyConfig,
                    selectedLevel: workerHierarchyConfig.selectedLevel,
                    // The epoch directory and the mechanics controller must
                    // derive their two-level field hierarchy from the exact
                    // same canonical spacing contract. gridSpacingM in the
                    // common payload is the SPH support spacing and is not a
                    // valid fallback for Schroeder mechanics geometry.
                    ...(workerHierarchyConfig.baseGridSpacingM != null
                      ? {
                          baseGridSpacingM:
                            workerHierarchyConfig.baseGridSpacingM
                        }
                      : {}),
                    ...(workerHierarchyConfig.minLevel != null
                      ? { minLevel: workerHierarchyConfig.minLevel }
                      : {}),
                    ...(workerHierarchyConfig.maxLevel != null
                      ? { maxLevel: workerHierarchyConfig.maxLevel }
                      : {}),
                    ...(Number.isInteger(workerHierarchyConfig.spatialArenaCount)
                      ? {
                          spatialEpochArenaCount:
                            workerHierarchyConfig.spatialArenaCount
                        }
                      : {}),
                    enableMechanicsFieldPairV2:
                      workerHierarchyConfig.enableMechanicsFieldPairV2,
                    enableTwoLevelMechanics:
                      workerHierarchyConfig.enableTwoLevelMechanics,
                    ...(workerHierarchyConfig.enableLevelChainMechanics === true
                      ? { enableLevelChainMechanics: true }
                      : {}),
                    twoLevelMechanicsAuthority:
                      workerHierarchyConfig.twoLevelMechanicsAuthority,
                    twoLevelFineSubstepCount:
                      workerHierarchyConfig.twoLevelFineSubstepCount,
                    exactNearCellTreeEnabled: true,
                    // Cloneable classifier geometry for the worker-injected
                    // continuation provider. Later steps rebuild from the
                    // lane's retained post-step buffers.
                    laneContinuationClassifierOptions: {
                      ...laneContinuationClassifierOptions
                    }
                  },
                  schroederSameLevelMechanics: {
                    hierarchyConfig: workerHierarchyConfig,
                    selectedLevel: workerHierarchyConfig.selectedLevel,
                    // Diagnostic intent is schedule-scoped, not seed state.
                    // Carry it on every mechanics stage so a retained lane
                    // can enable tracing after its one-time static options
                    // snapshot has already crossed the worker boundary.
                    stageMechanicsTraceEnabled:
                      ctx.stageMechanicsTraceEnabled === true,
                    spatialKeyChurnProfileRequested:
                      spatialKeyChurnProfileRequested === true,
                    ...(workerHierarchyConfig.baseGridSpacingM != null
                      ? {
                          baseGridSpacingM:
                            workerHierarchyConfig.baseGridSpacingM
                        }
                      : {}),
                    ...(workerHierarchyConfig.minLevel != null
                      ? { minLevel: workerHierarchyConfig.minLevel }
                      : {}),
                    ...(workerHierarchyConfig.maxLevel != null
                      ? { maxLevel: workerHierarchyConfig.maxLevel }
                      : {}),
                    ...(workerHierarchyConfig.tileCellCount != null
                      ? { tileCellCount: workerHierarchyConfig.tileCellCount }
                      : {}),
                    enableMechanicsFieldPairV2:
                      workerHierarchyConfig.enableMechanicsFieldPairV2,
                    enableTwoLevelMechanics:
                      workerHierarchyConfig.enableTwoLevelMechanics,
                    ...(workerHierarchyConfig.enableLevelChainMechanics === true
                      ? { enableLevelChainMechanics: true }
                      : {}),
                    twoLevelMechanicsAuthority:
                      workerHierarchyConfig.twoLevelMechanicsAuthority,
                    twoLevelFineSubstepCount:
                      workerHierarchyConfig.twoLevelFineSubstepCount,
                    enablePortableSummary:
                      workerHierarchyConfig.enablePortableSummary,
                    enableActiveNodeIndex:
                      workerHierarchyConfig.enableActiveNodeIndex,
                    enableActiveNodeSortedIndex:
                      workerHierarchyConfig.enableActiveNodeSortedIndex,
                    activeNodeSortedIndexPolicyMode:
                      workerHierarchyConfig.activeNodeSortedIndexPolicyMode,
                    lawNeighborTraversalPolicyMode:
                      workerHierarchyConfig.lawNeighborTraversalPolicyMode,
                    lawNeighborCandidateReadbackMode:
                      workerHierarchyConfig.lawNeighborCandidateReadbackMode,
                    enableLawQueue: workerHierarchyConfig.enableLawQueue,
                    enableLawNeighborCandidates:
                      workerHierarchyConfig.enableLawNeighborCandidates,
                    enableCrossLevelCoupling:
                      workerHierarchyConfig.enableCrossLevelCoupling,
                    enablePhaseVolumeMigration:
                      workerHierarchyConfig.enablePhaseVolumeMigration,
                    boxDimsM: Array.isArray(boxDimsM) ? [...boxDimsM] : boxDimsM,
                    dt,
                    gravityMPerS2: Array.isArray(gravityMPerS2)
                      ? [...gravityMPerS2]
                      : gravityMPerS2,
                    cflFactor,
                    ...(scheduleResidentStepOptionsRefreshRequired
                      && scheduleResidentStepOptions
                      ? {
                          residentStepOptions:
                            scheduleResidentStepOptions
                        }
                      : {})
                  }
                }
              }
            }
          }
        });
        const scheduleTerminal = await ctx.waitForWorkerLaneScheduleTerminal({
          scheduleId,
          laneId,
          timeoutMs: scheduleTimeoutMs + 5000
        });
        workerLanePageTiming.scheduleTerminalReceivedAtMs = ctx.nowMs();
        const scheduleResult =
          scheduleTerminal?.residentScheduleResult ?? null;
        if (
          scheduleTerminal?.status
            !== 'worker-offscreen-resident-schedule-on-presentation-device-completed'
          || scheduleResult?.scheduleId !== scheduleId
        ) {
          // The lane may still be mid-schedule (timeout) or in an unknown
          // retained state. Poison it so the next attempt seeds a fresh lane.
          laneState.poisoned = true;
          throw ctx.workerLaneFallbackError(
            ctx.workerLaneFailClosedReasonFromStatus(scheduleTerminal),
            scheduleTerminal?.errorMessage
              ?? scheduleTerminal?.residentScheduleError?.message
              ?? scheduleTerminal?.reason
              ?? 'worker lane schedule did not reach a completed terminal envelope'
          );
        }
        return scheduleResult;
      }
      });
    workerLanePageTiming.authorityCommitCompletedAtMs = ctx.nowMs();
    const committedThermalPotential =
      workerLaneAuthority.scheduleResult?.thermalPotential ?? null;
    laneState.pendingThermalPotential =
      committedThermalPotential?.candidate ?? null;
    if (committedThermalPotential) {
      const observedHits = Number(committedThermalPotential.cumulativeConsumerHits);
      if (
        committedThermalPotential.cumulativeConsumerHits != null
        && Number.isFinite(observedHits)
        && observedHits >= 0
      ) {
        laneState.lastThermalPotentialCumulativeConsumerHits = Math.max(
          Number(laneState.lastThermalPotentialCumulativeConsumerHits) || 0,
          observedHits
        );
      }
      const g6Status = Object.freeze({
        enabled: true,
        scheduleId,
        ordinal: committedThermalPotential.ordinal ?? 0,
        adopted: committedThermalPotential.adopted === true,
        status: committedThermalPotential.status ?? null,
        cumulativeConsumerHits:
          committedThermalPotential.cumulativeConsumerHits
          ?? laneState.lastThermalPotentialCumulativeConsumerHits
          ?? 0,
        hasCandidate: Boolean(committedThermalPotential.candidate)
      });
      ctx.scene.userData.sphThermalPotentialStatus = g6Status;
      globalThis.__ulgThermalPotentialStatus = g6Status;
    }
    const workerArchStatus = workerLaneAuthority.scheduleResult?.architectureStatus ?? null;
    if (workerArchStatus) {
      ctx.scene.userData.sphArchitectureStatus = workerArchStatus;
      ctx.scene.userData.sphA2IncrementalSpatialStatus = workerArchStatus.a2IncrementalSpatial ?? null;
      ctx.scene.userData.sphA3RegionalClosureStatus = workerArchStatus.a3RegionalClosure ?? null;
      ctx.scene.userData.sphA4GasResponseStatus = workerArchStatus.a4GasResponse ?? null;
      ctx.scene.userData.sphA5SolidStatus = workerArchStatus.a5Solid ?? null;
      globalThis.__ulgArchitectureStatus = workerArchStatus;
      if (workerArchStatus.a2IncrementalSpatial) {
        globalThis.__ulgA2IncrementalSpatialStatus = workerArchStatus.a2IncrementalSpatial;
      }
      if (workerArchStatus.a3RegionalClosure) {
        globalThis.__ulgA3RegionalClosureStatus = workerArchStatus.a3RegionalClosure;
      }
      if (workerArchStatus.a3ThermalRegionalClosure) {
        globalThis.__ulgA3ThermalRegionalClosureStatus = workerArchStatus.a3ThermalRegionalClosure;
      }
      if (workerArchStatus.a4GasResponse) {
        globalThis.__ulgA4GasResponseStatus = workerArchStatus.a4GasResponse;
      }
      if (workerArchStatus.a5Solid) {
        globalThis.__ulgA5SolidStatus = workerArchStatus.a5Solid;
      }
      if (workerArchStatus.triadA4) {
        ctx.scene.userData.sphTriadA4ClosureStatus = workerArchStatus.triadA4;
        globalThis.__ulgTriadA4ClosureStatus = workerArchStatus.triadA4;
      }
      if (workerArchStatus.dynamicHierarchyLod) {
        ctx.scene.userData.sphDynamicHierarchyLodStatus = workerArchStatus.dynamicHierarchyLod;
        globalThis.__ulgDynamicHierarchyLodStatus = workerArchStatus.dynamicHierarchyLod;
      }
      if (workerArchStatus.scaleAtlas) {
        ctx.scene.userData.sphScaleAtlasStatus = workerArchStatus.scaleAtlas;
        globalThis.__ulgScaleAtlasStatus = workerArchStatus.scaleAtlas;
      }
      if (workerArchStatus.implicitThermal) {
        ctx.scene.userData.sphImplicitThermalStatus = workerArchStatus.implicitThermal;
        globalThis.__ulgImplicitThermalStatus = workerArchStatus.implicitThermal;
      }
      if (workerArchStatus.lawDagEpoch) {
        ctx.scene.userData.sphLawDagEpochStatus = workerArchStatus.lawDagEpoch;
        globalThis.__ulgLawDagEpochStatus = workerArchStatus.lawDagEpoch;
      }
      if (workerArchStatus.lawEnvelopeWatch) {
        ctx.scene.userData.sphLawEnvelopeWatchStatus = workerArchStatus.lawEnvelopeWatch;
        globalThis.__ulgLawEnvelopeWatchStatus = workerArchStatus.lawEnvelopeWatch;
      }
      if (workerArchStatus.representativeParticles) {
        ctx.scene.userData.sphRepresentativeParticlesStatus = workerArchStatus.representativeParticles;
        globalThis.__ulgRepresentativeParticlesStatus = workerArchStatus.representativeParticles;
      }
      if (workerArchStatus.chainDeepening) {
        ctx.scene.userData.sphChainDeepeningStatus = workerArchStatus.chainDeepening;
        globalThis.__ulgChainDeepeningStatus = workerArchStatus.chainDeepening;
      }
      if (workerArchStatus.nuclearCherenkov) {
        ctx.scene.userData.sphNuclearCherenkovStatus = workerArchStatus.nuclearCherenkov;
        globalThis.__ulgNuclearCherenkovStatus = workerArchStatus.nuclearCherenkov;
      }
    }
    // A6 warm browser WASM/WebGPU closure bridge: adopt any finished
    // background Eshkol/MoonLab derivations at this schedule boundary and
    // dispatch deduplicated non-blocking EOS stiffness misses over G5
    // reservations without ever stalling the physics cadence.
    if (typeof Worker === 'function' && globalThis.__ulgDisableA6Bridge !== true) {
      const resolvedA6RelayUrl = String(ctx.a6PeerRelayUrl || '').trim();
      const resolvedA6RoomId = String(ctx.a6PeerRoomId || '').trim() || undefined;
      const peerComputeNetMgr = ctx.residentAuthorityHost?.networkManager ?? null;
      if (
        globalThis.__ulgDisableA6PeerMesh !== true
        && (typeof BroadcastChannel === 'function' || resolvedA6RelayUrl || peerComputeNetMgr)
      ) {
        laneState.a6PeerMesh ??= ctx.startLiveClientDerivationPeerMesh({
          peerId: `${laneId}`,
          nodeId: `client-${laneId}`,
          ...(resolvedA6RelayUrl ? { relayUrl: resolvedA6RelayUrl } : {}),
          ...(resolvedA6RoomId ? { roomId: resolvedA6RoomId } : {}),
          ...(Array.isArray(ctx.a6PeerIceServers) && ctx.a6PeerIceServers.length > 0 ? { rtcIceServers: ctx.a6PeerIceServers } : {}),
          ...(ctx.a6PeerIceTransportPolicy ? { iceTransportPolicy: ctx.a6PeerIceTransportPolicy } : {}),
          ...(peerComputeNetMgr ? { networkManager: peerComputeNetMgr } : {})
        });
      }
      const activePeerRequester = globalThis.__ulgA6PeerRequester
        ?? laneState.a6PeerMesh?.getActiveRequester?.()
        ?? null;
      laneState.a6Bridge ??= ctx.createWarmClosureMissBridge({
        maxInFlight: 4,
        peerRequester: activePeerRequester,
        requireRemotePeer: Boolean(resolvedA6RelayUrl),
        onPeerExhaustion: resolvedA6RelayUrl ? 'debt' : 'local-warm-worker',
        scope: `${laneId}:a6-closure`,
        onStateCommit: (delta) => {
          laneState.lastA6CommitDelta = delta;
        }
      });
      laneState.a6Bridge.setPeerRequester?.(activePeerRequester);
      if (activePeerRequester && laneState.a6Bridge.getStatus().remoteDebtCount > 0) {
        laneState.a6Bridge.retryRemoteDebt?.({ scheduleId });
      }
      const a6Adoption = laneState.a6Bridge.adoptPendingAtScheduleBoundary({ scheduleId });
      if (a6Adoption?.adoptedTriadBundles?.length > 0) {
        laneState.pendingTriadClosureAdoptions ??= [];
        for (const bundle of a6Adoption.adoptedTriadBundles) {
          if (bundle?.materialKey && bundle?.packedData) {
            laneState.pendingTriadClosureAdoptions.push(bundle);
          }
        }
      }
      if (a6Adoption?.adoptedEosStiffnessBundles?.length > 0) {
        laneState.pendingEosStiffnessAdoptions ??= [];
        for (const bundle of a6Adoption.adoptedEosStiffnessBundles) {
          if (bundle?.packedData) {
            laneState.pendingEosStiffnessAdoptions.push(bundle);
          }
        }
      }
      const missNeeded = committedThermalPotential?.status === 'no-valid-fit'
        || (committedThermalPotential && !committedThermalPotential.adopted)
        || (laneState.a6Bridge.getStatus().stats.dispatched === 0
          && Boolean(scheduleResidentStepOptions?.implicitPressure));
      if (missNeeded && ctx.currentMaterialProperties && typeof ctx.currentMaterialProperties === 'object') {
        for (const [matKey, props] of Object.entries(ctx.currentMaterialProperties)) {
          const liq = props?.phases?.find((phase) => phase?.name === 'liquid' && Number(phase?.densityKgPerM3) > 0);
          if (!liq) continue;
          const rho0 = Number(liq.densityKgPerM3);
          const cSound = Number(liq.soundSpeedMPerS) > 0 ? Number(liq.soundSpeedMPerS) : 1480;
          laneState.a6Bridge.requestEosStiffnessClosureMiss({
            missKey: `scene-eos:${matKey}:${rho0}:${cSound}`,
            restDensityKgPerM3: rho0,
            soundSpeedMPerS: cSound,
            scheduleId
          });
          break;
        }
      }
      // Dispatch non-blocking MoonLab + Eshkol Triad 5-slot closure synthesis
      // (Helmholtz a(T,v), Solid Psi(J,T), Transport k/mu/D) for active scene
      // materials not yet adopted on this lane (bounded to 2 dispatches per
      // schedule so cold synthesis never bursts or stalls physics).
      if (ctx.currentMaterialProperties && typeof ctx.currentMaterialProperties === 'object') {
        laneState.triadRequestedMaterials ??= new Set();
        let dispatchedTriadThisSchedule = 0;
        for (const [matKey, props] of Object.entries(ctx.currentMaterialProperties)) {
          if (dispatchedTriadThisSchedule >= 2) break;
          if (laneState.triadRequestedMaterials.has(matKey)) continue;
          const molarMassKgPerMol = Number(props?.molarMassKgPerMol);
          const phases = Array.isArray(props?.phases) ? props.phases : [];
          const refPhase = phases.find((p) => p?.name === 'solid' && Number(p?.densityKgPerM3) > 0)
            ?? phases.find((p) => p?.name === 'liquid' && Number(p?.densityKgPerM3) > 0)
            ?? phases.find((p) => Number(p?.densityKgPerM3) > 0);
          const refDensityKgPerM3 = Number(refPhase?.densityKgPerM3);
          if (!(molarMassKgPerMol > 0) || !(refDensityKgPerM3 > 0)) continue;
          const atomsPerFormula = Math.max(1, Number(props?.atomsPerFormula) || 1);
          const meltTemperatureK = Number(props?.meltingPointK ?? props?.meltTemperatureK) > 20
            ? Number(props.meltingPointK ?? props.meltTemperatureK)
            : 1000;
          const debyeTemperatureK = Number(props?.debyeTemperatureK) > 20
            ? Number(props.debyeTemperatureK)
            : Math.max(80, Math.min(1200, meltTemperatureK * 0.35));
          const cohesiveEnergyEvPerAtom = Number(props?.cohesiveEnergyEvPerAtom) > 0.05
            ? Number(props.cohesiveEnergyEvPerAtom)
            : Math.max(0.25, Math.min(12, meltTemperatureK * 0.0028));
          const molecularDiameterM = Number(props?.molecularDiameterM) > 1e-11
            ? Number(props.molecularDiameterM)
            : Math.max(2.0e-10, Math.min(8.0e-10, Math.cbrt(molarMassKgPerMol / (6.02214076e23 * refDensityKgPerM3))));
          laneState.triadRequestedMaterials.add(matKey);
          laneState.a6Bridge.requestTriadClosureSynthesisMiss({
            missKey: `scene-triad:${matKey}`,
            material: matKey,
            molarMassKgPerMol,
            atomsPerFormula,
            cohesiveEnergyEvPerAtom,
            debyeTemperatureK,
            molecularDiameterM,
            refDensityKgPerM3,
            meltTemperatureK,
            temperatureRangeK: [200, Math.max(1200, Math.min(3500, meltTemperatureK * 1.8))],
            qubits: 4,
            runQuantumProbe: true,
            scheduleId
          });
          dispatchedTriadThisSchedule += 1;
        }
      }
      const a6Status = laneState.a6Bridge.getStatus();
      const a6PeerMeshStatus = laneState.a6PeerMesh?.getStatus?.() ?? null;
      ctx.scene.userData.sphA6ClosureBridgeStatus = a6Status;
      ctx.scene.userData.sphA6PeerMeshStatus = a6PeerMeshStatus;
      globalThis.__ulgA6ClosureBridgeStatus = a6Status;
      globalThis.__ulgA6PeerMeshStatus = a6PeerMeshStatus;
    }
  } catch (error) {
    if (
      predecessorTargetScheduleRequestId != null
      || workerScheduleDispatched
    ) {
      laneState.inFlightDynamicLawTargetScheduleRequestId = null;
      laneState.poisoned = true;
    }
    laneState.pendingThermalPotential = null;
    throw error;
  }
  // Presentation is a consumer of committed state, never an admission
  // mechanism. The schedule result above has already crossed the worker
  // terminal queue fence, ComputeManager lease completion, and StateManager
  // commit. Release the exact terminal candidate only now. Particle mode
  // waits for its already-cheap draw; true-isosurface mode waits only until
  // the worker has captured/enqueued the immutable source. Field/MC/draw are
  // an asynchronous consumer and never serialize the next physics schedule.
  let committedPresentation = null;
  if (renderRequest) {
    try {
      const presentationAdmission =
        bridge.presentCommittedResidentScheduleCandidate?.({
          workerLaneAuthority,
          reason: 'worker-lane-state-manager-committed-presentation'
        }) || null;
      workerLanePageTiming.presentationAdmissionPostedAtMs = ctx.nowMs();
      if (
        presentationAdmission?.status
          === 'state-manager-committed-resident-schedule-presentation-admission-posted'
      ) {
        const terminal = workerLaneAuthority.scheduleResult;
        committedPresentation = await ctx.waitForWorkerLaneCommittedPresentation({
          scheduleId,
          laneId,
          stateKey,
          storageGeneration:
            terminal?.finalEpochIdentity?.storageGeneration ?? null,
          physicsTick: terminal?.finalEpochIdentity?.physicsTick ?? null,
          completedStepCount: terminal?.completedStepCount ?? null
        });
        workerLanePageTiming.presentationTerminalReceivedAtMs = ctx.nowMs();
        if (!committedPresentation) {
          committedPresentation = {
            schema:
              'peercompute.ulg.presentation-worker-committed-resident-schedule-presentation.v0',
            status:
              'state-manager-committed-resident-schedule-presentation-timeout',
            scheduleId,
            laneId,
            stateKey,
            stateManagerCommittedPresentation: false
          };
        }
      } else {
        committedPresentation = presentationAdmission || {
          schema:
            'peercompute.ulg.presentation-worker-committed-resident-schedule-presentation.v0',
          status:
            'state-manager-committed-resident-schedule-presentation-blocked-unavailable',
          scheduleId,
          laneId,
          stateKey,
          stateManagerCommittedPresentation: false
        };
      }
    } catch (presentationError) {
      // Physics authority is already committed and cannot be rolled back.
      // Seal the presentation failure on the execution so mounted autoplay
      // stops chaining, but NEVER enter the worker-lane/direct fallback path
      // from this post-commit consumer failure.
      committedPresentation = {
        schema:
          'peercompute.ulg.presentation-worker-committed-resident-schedule-presentation.v0',
        status:
          'state-manager-committed-resident-schedule-presentation-failed-after-commit',
        scheduleId,
        laneId,
        stateKey,
        stateManagerCommittedPresentation: false,
        errorName: presentationError instanceof Error
          ? presentationError.name
          : null,
        errorMessage: presentationError instanceof Error
          ? presentationError.message
          : String(presentationError)
      };
    }
    markResidentStepsProgress(
      committedPresentation?.stateManagerCommittedPresentation === true
        ? (
            committedPresentation?.status
              === ULG_WORKER_OFFSCREEN_RESIDENT_ISOSURFACE_PRESENTATION_ENQUEUED_STATUS
              ? 'resident-steps-worker-lane-committed-isosurface-enqueued'
              : 'resident-steps-worker-lane-committed-presentation-complete'
          )
        : 'resident-steps-worker-lane-committed-presentation-blocked',
      {
        laneId,
        stateKey,
        scheduleId,
        presentationStatus: committedPresentation?.status ?? null,
        presentationSphStep: committedPresentation?.sphStep ?? null
      }
    );
  }
  const scheduleResult = workerLaneAuthority.scheduleResult;
  const executionRouteAdmission =
    workerLaneAuthority.executionRouteAdmission ?? null;
  const admittedPredecessorConsumption =
    executionRouteAdmission?.predecessorTargetTokenConsumption ?? null;
  const dynamicReactionTransitionAdmitted =
    admittedPredecessorConsumption?.configurationContinuityMode
      === 'prospective-reaction-dormant-to-executing';
  if (
    dynamicReactionTransitionAdmitted
      !== dynamicReactionTransitionScheduled
  ) {
    laneState.poisoned = true;
    throw ctx.workerLaneFallbackError(
      'dynamic-reaction-transition-admission-mismatch',
      dynamicReactionTransitionScheduled
        ? 'the scheduled dormant-to-executing successor was not admitted by the serialized worker route'
        : 'the worker admitted an unrequested dormant-to-executing successor'
    );
  }
  if (dynamicReactionTransitionAdmitted) {
    const outerConsumption =
      workerLaneAuthority.predecessorTargetTokenConsumption ?? null;
    const stateManagerConsumption =
      workerLaneAuthority.predecessorTargetTokenStateManagerConsumption
        ?.warmEntry?.payload
      ?? null;
    const admittedTargetAuthority =
      executionRouteAdmission?.targetScheduleAuthority ?? null;
    const admittedReactionTransition =
      admittedTargetAuthority?.predecessorDynamicLawTransition ?? null;
    const phaseCarrierTransition =
      executionRouteAdmission?.receipt
        ?.phaseCarrierOneToFourTransition
      ?? null;
    const transitionFingerprint =
      admittedPredecessorConsumption
        .prospectiveDynamicLawTransitionFingerprint
      ?? null;
    const sourcePhaseLaneCount =
      admittedPredecessorConsumption.sourcePhaseLaneCount;
    const oneToFourCarrierTransitionRequired =
      sourcePhaseLaneCount === 1;
    const admittedParticleCardinality =
      executionRouteAdmission?.particleCardinality ?? null;
    const transitionAdmissionFailures = [];
    if (
      workerLaneAuthority.status
        !== 'state-manager-committed-worker-schedule'
    ) {
      transitionAdmissionFailures.push('state-manager-commit');
    }
    if (executionRouteAdmission.route !== 'canonical-schroeder') {
      transitionAdmissionFailures.push('canonical-route');
    }
    if (
      admittedTargetAuthority?.writerSet?.reaction !== true
      || executionRouteAdmission?.activationReceipt?.reaction !== true
      || scheduleResult.lawActivationReceipt?.reaction !== true
    ) {
      transitionAdmissionFailures.push('reaction-execution');
    }
    if (
      admittedReactionTransition?.kind
        !== ctx.SCHROEDER_PROSPECTIVE_DYNAMIC_LAW_TRANSITION_KIND
      || admittedReactionTransition?.sourceConfiguration?.writerSet
        ?.reaction !== false
      || admittedReactionTransition?.targetConfiguration?.writerSet
        ?.reaction !== true
      || admittedReactionTransition?.transitionFingerprint
        !== transitionFingerprint
      || admittedReactionTransition?.shadowOnly
        !== SCHROEDER_DYNAMIC_LAW_ROUTING_SHADOW_ONLY
      || admittedReactionTransition?.routingAuthority
        !== SCHROEDER_DYNAMIC_LAW_ROUTING_AUTHORITY
      || admittedReactionTransition?.executionGating
        !== SCHROEDER_DYNAMIC_LAW_ROUTING_EXECUTION_GATE
    ) {
      transitionAdmissionFailures.push('presealed-transition');
    }
    for (const [label, consumption] of [
      ['worker-consumption', admittedPredecessorConsumption],
      ['outer-consumption', outerConsumption],
      ['state-manager-consumption', stateManagerConsumption]
    ]) {
      if (
        consumption?.configurationContinuityMode
          !== 'prospective-reaction-dormant-to-executing'
        || consumption?.prospectiveDynamicLawTransitionFingerprint
          !== transitionFingerprint
        || consumption?.shadowOnly
          !== SCHROEDER_DYNAMIC_LAW_ROUTING_SHADOW_ONLY
        || consumption?.routingAuthority
          !== SCHROEDER_DYNAMIC_LAW_ROUTING_AUTHORITY
        || consumption?.executionGating
          !== SCHROEDER_DYNAMIC_LAW_ROUTING_EXECUTION_GATE
      ) {
        transitionAdmissionFailures.push(label);
      }
    }
    if (
      stateManagerConsumption?.consumedBeforeLeaseAcquisition !== true
      || stateManagerConsumption?.consumedBeforeGpuWork !== true
      || admittedPredecessorConsumption.consumedBeforeRouteSelection
        !== true
      || admittedPredecessorConsumption.consumedBeforeGpuWork !== true
    ) {
      transitionAdmissionFailures.push('one-use-token-ordering');
    }
    if (oneToFourCarrierTransitionRequired) {
      if (
        phaseCarrierTransition?.status
          !== 'phase-carrier-one-to-four-adopted-terminal-fence-satisfied'
        || phaseCarrierTransition?.trigger
          !== 'authenticated-dynamic-reaction-successor'
        || phaseCarrierTransition?.routingAuthority !== true
        || phaseCarrierTransition?.dynamicLawRoutingAuthority !== true
        || phaseCarrierTransition?.sourcePhaseCarrierPlan?.phaseLaneCount
          !== 1
        || phaseCarrierTransition?.terminalPhaseCarrierPlan?.phaseLaneCount
          !== 4
        || phaseCarrierTransition?.terminalParticleCount
          !== phaseCarrierTransition?.sourceParticleCount * 4
        || phaseCarrierTransition?.fullParticleReadbackPerformed !== false
        || phaseCarrierTransition?.mapAsyncCount !== 0
        || phaseCarrierTransition?.readbackBytes !== 0
        || phaseCarrierTransition?.terminalFenceSatisfied !== true
        || phaseCarrierTransition?.supersededSourceRetired !== true
      ) {
        transitionAdmissionFailures.push(
          'one-to-four-carrier-transition'
        );
      }
    } else if (
      sourcePhaseLaneCount !== 4
      || phaseCarrierTransition != null
      || admittedParticleCardinality?.sourceParticleCount
        !== admittedParticleCardinality?.targetParticleCount
      || laneState.terminalPhaseLaneCount !== 4
    ) {
      transitionAdmissionFailures.push(
        'preexisting-four-carrier-topology'
      );
    }
    if (transitionAdmissionFailures.length > 0) {
      laneState.poisoned = true;
      throw ctx.workerLaneFallbackError(
        'dynamic-reaction-transition-incomplete-after-commit',
        `the committed successor omitted exact authority: ${[
          ...new Set(transitionAdmissionFailures)
        ].join(', ')}`
      );
    }
    laneState.dynamicReactionActivation = Object.freeze({
      state: 'active',
      transitionFingerprint,
      committedScheduleId: scheduleId
    });
    laneState.dynamicReactionActivationReceipt = Object.freeze({
      schema:
        'peercompute.ulg.sph-scene-dynamic-reaction-activation.v0',
      status:
        'dynamic-reaction-activation-consumed-and-admitted',
      predecessorScheduleId:
        admittedPredecessorConsumption.predecessorScheduleId ?? null,
      consumerScheduleId: scheduleId,
      targetScheduleRequestId:
        admittedPredecessorConsumption.targetScheduleRequestId ?? null,
      configurationContinuityMode:
        admittedPredecessorConsumption.configurationContinuityMode,
      transitionKind: admittedReactionTransition.kind,
      transitionFingerprint,
      route: executionRouteAdmission.route,
      routeTransition:
        executionRouteAdmission.receipt?.transition ?? null,
      reactionExecution: true,
      sourceParticleCount:
        phaseCarrierTransition?.sourceParticleCount
        ?? admittedParticleCardinality?.sourceParticleCount
        ?? null,
      terminalParticleCount:
        phaseCarrierTransition?.terminalParticleCount
        ?? admittedParticleCardinality?.targetParticleCount
        ?? null,
      sourcePhaseLaneCount,
      terminalPhaseLaneCount: 4,
      phaseCarrierTopologyAuthority: oneToFourCarrierTransitionRequired
        ? 'authenticated-one-to-four-materialization'
        : 'preexisting-four-carrier-plan',
      phaseCarrierTrigger: phaseCarrierTransition?.trigger ?? null,
      phaseCarrierMapAsyncCount:
        phaseCarrierTransition?.mapAsyncCount ?? 0,
      phaseCarrierReadbackBytes:
        phaseCarrierTransition?.readbackBytes ?? 0,
      terminalGpuFenceSatisfied:
        scheduleResult.gpuFence?.fenceSatisfied === true,
      stateManagerCommitted: true,
      consumedBeforeLeaseAcquisition: true,
      consumedBeforeRouteSelection: true,
      consumedBeforeGpuWork: true,
      shadowOnly: SCHROEDER_DYNAMIC_LAW_ROUTING_SHADOW_ONLY,
      routingAuthority: SCHROEDER_DYNAMIC_LAW_ROUTING_AUTHORITY,
      executionGating: SCHROEDER_DYNAMIC_LAW_ROUTING_EXECUTION_GATE
    });
  }
  if (
    admittedPredecessorConsumption?.configurationContinuityMode
      === 'prospective-retained-product-gas-boundary-actionable'
  ) {
    const outerConsumption =
      workerLaneAuthority.predecessorTargetTokenConsumption ?? null;
    const stateManagerConsumption =
      workerLaneAuthority.predecessorTargetTokenStateManagerConsumption
        ?.warmEntry?.payload
      ?? null;
    const admittedProductTransition =
      executionRouteAdmission?.targetScheduleAuthority
        ?.predecessorDynamicLawTransition
      ?? null;
    const predecessorWriterEvidence =
      executionRouteAdmission?.targetScheduleAuthority
        ?.predecessorDynamicLawObservation?.prospectiveWriterEvidence
      ?? null;
    laneState.retainedProductGasTransitionReceipt = Object.freeze({
      schema:
        'peercompute.ulg.sph-scene-retained-product-gas-transition.v0',
      status:
        'retained-product-gas-transition-consumed-and-admitted',
      predecessorScheduleId:
        admittedPredecessorConsumption.predecessorScheduleId ?? null,
      consumerScheduleId:
        admittedPredecessorConsumption.consumerScheduleId ?? null,
      targetScheduleRequestId:
        admittedPredecessorConsumption.targetScheduleRequestId ?? null,
      configurationContinuityMode:
        admittedPredecessorConsumption.configurationContinuityMode,
      prospectiveDynamicLawTransitionFingerprint:
        admittedPredecessorConsumption
          .prospectiveDynamicLawTransitionFingerprint ?? null,
      transitionKind: admittedProductTransition?.kind ?? null,
      transitionLawFamily: admittedProductTransition?.lawFamily ?? null,
      transitionActivationPolicy:
        admittedProductTransition?.activationPolicy ?? null,
      transitionFingerprint:
        admittedProductTransition?.transitionFingerprint ?? null,
      transitionSourceReaction:
        admittedProductTransition?.sourceConfiguration?.writerSet?.reaction
          === true,
      transitionTargetReaction:
        admittedProductTransition?.targetConfiguration?.writerSet?.reaction
          === true,
      transitionSourceGasBoundaryActionable:
        admittedProductTransition?.sourceConfiguration?.writerSet
          ?.gasBoundaryActionable === true,
      transitionTargetGasBoundaryActionable:
        admittedProductTransition?.targetConfiguration?.writerSet
          ?.gasBoundaryActionable === true,
      transitionSourceMechanicsFieldViews:
        admittedProductTransition?.sourceConfiguration?.writerSet
          ?.mechanicsFieldViews === true,
      transitionTargetMechanicsFieldViews:
        admittedProductTransition?.targetConfiguration?.writerSet
          ?.mechanicsFieldViews === true,
      transitionSourceMaxFutureSubsteps:
        admittedProductTransition?.sourceConfiguration?.motionEnvelope
          ?.maxFutureSubsteps ?? null,
      transitionTargetMaxFutureSubsteps:
        admittedProductTransition?.targetConfiguration?.motionEnvelope
          ?.maxFutureSubsteps ?? null,
      transitionShadowOnly: admittedProductTransition?.shadowOnly === true,
      transitionRoutingAuthority:
        admittedProductTransition?.routingAuthority === true,
      transitionExecutionGating:
        admittedProductTransition?.executionGating ?? null,
      predecessorWriterEvidenceStatus:
        predecessorWriterEvidence?.status ?? null,
      predecessorWriterGasBoundaryActionable:
        predecessorWriterEvidence?.gasBoundaryActionable === true,
      predecessorProductEventBufferRetained:
        predecessorWriterEvidence?.productEventBufferRetained === true,
      predecessorProductEventRowCount:
        predecessorWriterEvidence?.productEventRowCount ?? null,
      predecessorArenaIdentity:
        predecessorWriterEvidence?.productHistoryArenaIdentity == null
          ? null
          : { ...predecessorWriterEvidence.productHistoryArenaIdentity },
      predecessorTerminalGpuFenceSatisfied:
        predecessorWriterEvidence?.terminalGpuFenceSatisfied === true,
      predecessorScheduleCancelled:
        predecessorWriterEvidence?.scheduleCancelled === true,
      conservativeActivationRequired:
        admittedPredecessorConsumption.conservativeActivationRequired
          === true,
      gasBoundaryActionable:
        scheduleResult.lawActivationReceipt?.gasBoundaryActionable === true,
      mechanicsFieldViews:
        scheduleResult.lawActivationReceipt?.mechanicsFieldViews === true,
      terminalGpuFenceSatisfied:
        scheduleResult.gpuFence?.fenceSatisfied === true,
      stateManagerConsumptionStatus:
        stateManagerConsumption?.status ?? null,
      outerConsumptionStatus: outerConsumption?.status ?? null,
      consumedBeforeLeaseAcquisition:
        stateManagerConsumption?.consumedBeforeLeaseAcquisition === true,
      consumedBeforeRouteSelection:
        admittedPredecessorConsumption.consumedBeforeRouteSelection === true,
      consumedBeforeGpuWork: Boolean(
        stateManagerConsumption?.consumedBeforeGpuWork === true
        && admittedPredecessorConsumption.consumedBeforeGpuWork === true
      ),
      shadowOnly: admittedPredecessorConsumption.shadowOnly === true,
      routingAuthority:
        admittedPredecessorConsumption.routingAuthority === true,
      executionGating:
        admittedPredecessorConsumption.executionGating ?? null
    });
  }
  laneState.inFlightDynamicLawTargetScheduleRequestId = null;
  laneState.pendingTargetScheduleAuthority =
    executionRouteAdmission?.targetScheduleAuthority ?? null;
  laneState.pendingDynamicLawObservation =
    executionRouteAdmission?.nextScheduleLawActivationObservation ?? null;
  if (executionRouteAdmission?.targetLineage) {
    laneState.terminalLineage = {
      ...executionRouteAdmission.targetLineage
    };
  }
  const admittedTargetParticleCount = Number(
    executionRouteAdmission?.particleCardinality?.targetParticleCount
  );
  if (
    Number.isSafeInteger(admittedTargetParticleCount)
    && admittedTargetParticleCount > 0
  ) {
    laneState.terminalParticleCount = admittedTargetParticleCount;
  }
  const terminalPhaseLaneCount = Number(
    executionRouteAdmission?.receipt?.phaseCarrierOneToFourTransition
      ?.terminalPhaseCarrierPlan?.phaseLaneCount
    ?? laneState.terminalPhaseLaneCount
  );
  if ([1, 4].includes(terminalPhaseLaneCount)) {
    laneState.terminalPhaseLaneCount = terminalPhaseLaneCount;
  }
  ctx.scene.userData.sphDynamicReactionActivation = Object.freeze({
    schema:
      'peercompute.ulg.sph-scene-dynamic-reaction-activation-state.v0',
    status: !laneState.dynamicReactionRoutingAllowed
      ? 'dynamic-reaction-routing-not-requested'
      : laneState.dynamicReactionActivation.state === 'active'
        ? 'dynamic-reaction-execution-active-and-retained'
        : 'dynamic-reaction-dormant-awaiting-authenticated-observation',
    laneId,
    stateKey,
    scheduleId,
    active: laneState.dynamicReactionActivation.state === 'active',
    transitionFingerprint:
      laneState.dynamicReactionActivation.transitionFingerprint,
    committedScheduleId:
      laneState.dynamicReactionActivation.committedScheduleId,
    terminalParticleCount: laneState.terminalParticleCount,
    terminalPhaseLaneCount: laneState.terminalPhaseLaneCount,
    currentRoute: executionRouteAdmission?.route ?? null,
    activationReceipt:
      laneState.dynamicReactionActivationReceipt == null
        ? null
        : { ...laneState.dynamicReactionActivationReceipt }
  });
  const completedStepCount = Math.max(
    0,
    Math.floor(Number(scheduleResult.completedStepCount) || 0)
  );
  const dtS = Number(dt) || 0;
  // This point is strictly after the schedule's terminal GPU fence,
  // ComputeManager lease completion, StateManager commit, and the exact
  // dynamic-law successor checks above. Diagnostic counters therefore
  // describe committed lane history and can never admit physics authority.
  ctx.commitWorkerLaneSpatialKeyChurnCumulativeTotals({
    totals: laneState.spatialKeyChurnCumulativeTotals,
    observation: scheduleResult.spatialKeyChurnObservation ?? null,
    requested: spatialKeyChurnProfileRequested === true,
    scheduleId,
    laneId,
    stateKey,
    authorityStatus: workerLaneAuthority?.status ?? null,
    terminalFenceSatisfied:
      scheduleResult.gpuFence?.fenceSatisfied === true,
    terminalFenceAuthorityAdmissionReady:
      scheduleResult.gpuFence?.authorityAdmissionReady === true
  });
  laneState.completedStepTotal += completedStepCount;
  const actualTimeDeltaS = Number(scheduleResult.actualSimTimeDeltaS);
  const actualSimTimeS = Number(scheduleResult.actualSimTimeS);
  const effectiveDtS = Number(scheduleResult.effectiveDtS);
  if (Number.isFinite(actualTimeDeltaS) && actualTimeDeltaS >= 0) {
    laneState.simTimeS += actualTimeDeltaS;
  } else if (Number.isFinite(actualSimTimeS) && actualSimTimeS >= laneState.simTimeS) {
    laneState.simTimeS = actualSimTimeS;
  } else {
    laneState.simTimeS += completedStepCount * dtS;
  }
  workerLanePageTiming.laneExecutionReturnedAtMs = ctx.nowMs();
  markResidentStepsProgress('resident-steps-worker-lane-schedule-complete', {
    laneId,
    scheduleId,
    completedStepCount,
    requestedStepCount: scheduleResult.requestedStepCount ?? requestedStepCount,
    cancelled: scheduleResult.cancelled === true,
    finalEpochIdentity: scheduleResult.finalEpochIdentity ?? null
  });
  return {
    scheduleResult,
    // executeSchedule returns only after checking this exact worker terminal
    // state. Keep the public receipt independent of the callback-local
    // scheduleTerminal envelope.
    terminalStatus:
      'worker-offscreen-resident-schedule-on-presentation-device-completed',
    laneId,
    stateKey,
    scheduleId,
    laneSeededThisSchedule,
    seedLineage: laneState.seedLineage,
    laneSimTimeS: laneState.simTimeS,
    laneCompletedStepTotal: laneState.completedStepTotal,
    particleGasLedgerActionableLatch:
      laneState.particleGasLedgerActionableLatch === true,
    spatialKeyChurnCumulativeTotals:
      ctx.workerLaneSpatialKeyChurnCumulativeSnapshot(
        laneState.spatialKeyChurnCumulativeTotals
      ),
    dtS,
    retainedProductGasTransitionReceipt:
      laneState.retainedProductGasTransitionReceipt == null
        ? null
        : { ...laneState.retainedProductGasTransitionReceipt },
    dynamicReactionActivation:
      { ...laneState.dynamicReactionActivation },
    dynamicReactionActivationReceipt:
      laneState.dynamicReactionActivationReceipt == null
        ? null
        : { ...laneState.dynamicReactionActivationReceipt },
    workerLanePageTiming: { ...workerLanePageTiming },
    committedPresentation,
    workerLaneAuthority
  };
}

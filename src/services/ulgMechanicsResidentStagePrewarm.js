// Extracted from ulgMechanicsResidentStage.worker.js (Gate 6 Phase D mechanical decomposition).

import {
  enumerateSchroederSpatialMechanicalPrewarmPipelineDescriptors,
  SCHROEDER_SPATIAL_MECHANICAL_BATCH_SOLVER_BUDGET,
  SCHROEDER_SPATIAL_MECHANICAL_COARSE_BATCH_SOLVER_BUDGET,
  SCHROEDER_SPATIAL_MECHANICAL_COARSE_INTERACTIVE_SOLVER_BUDGET,
  SCHROEDER_SPATIAL_MECHANICAL_COARSE_STUDIO_SOLVER_BUDGET,
  SCHROEDER_SPATIAL_MECHANICAL_INTERACTIVE_SOLVER_BUDGET,
  SCHROEDER_SPATIAL_MECHANICAL_STUDIO_SOLVER_BUDGET
} from '../runtime/sph/schroederSpatialMechanicalProposalsGpu.js';
import {
  enumerateSchroederSpatialReactionDiscoveryPrewarmPipelineDescriptors
} from '../runtime/sph/schroederSpatialReactionDiscoveryProposalGpu.js';
import {
  enumerateSphReactionStepPrewarmPipelineDescriptors
} from '../runtime/sph/sphReactionGpuKernel.js';
import {
  enumerateSphPhaseCarrierOneToFourPrewarmPipelineDescriptors
} from '../runtime/sph/sphPhaseCarrierMaterializationGpu.js';
import {
  prewarmCachedExplicitComputePipeline
} from '../runtime/webgpuComputeLayout.js';
import {
  enumerateWebGpuStableRadixPrewarmPipelineDescriptors
} from '../runtime/webgpuRadixScanUnique.js';
import {
  enumerateSphReactionProductPlacementSegmentedPrewarmPipelineDescriptors
} from '../runtime/sph/schroederSpatialReactionProductPlacementGpu.js';
import {
  enumerateSphReactionCanonicalSummaryPrewarmPipelineDescriptors
} from '../runtime/sph/sphReactionGpuSummary.js';
import {
  enumerateSphExactReactionLedgerReconcilePrewarmPipelineDescriptors
} from '../runtime/sph/sphExactReactionLedgerReconcileGpu.js';
import {
  enumerateSphExactPhaseLedgerReconcilePrewarmPipelineDescriptors
} from '../runtime/sph/sphExactPhaseLedgerReconcileGpu.js';
import {
  enumerateSphReactionResidualLedgerPrewarmPipelineDescriptors
} from '../runtime/sph/sphReactionResidualLedgerGpu.js';
import {
  enumerateSphReactionResidualHistoryPrewarmPipelineDescriptors
} from '../runtime/sph/sphReactionResidualHistoryGpu.js';
import {
  enumerateSphReactionResidualInventoryPrewarmPipelineDescriptors
} from '../runtime/sph/sphReactionResidualInventoryGpu.js';
import {
  enumerateSphExactFiniteWallPrewarmPipelineDescriptors
} from '../runtime/sph/sphExactFiniteWallGpu.js';
import {
  enumerateSchroederChainInventoryPrewarmPipelineDescriptors
} from '../runtime/sph/schroederSpatialChainMassConservationGpu.js';
import {
  enumerateSphLedgerReactionHistoryPrewarmPipelineDescriptors
} from '../runtime/sph/sphLedgerReactionHistoryGpu.js';
import {
  enumerateSchroederSpatialChainClosurePrewarmPipelineDescriptors
} from '../runtime/sph/schroederSpatialChainClosureGpu.js';


// solver budgets (fine batch j16.p1024, fine interactive j16.p512, live Studio
// fine j16.p16, plus coarse chain j4.p1024.pj2 / j4.p512.pj2 / j4.p16.pj2),
// aggregate and flat projection variants, both live directory ABIs (v1 and v2),
// and fixed exact-ledger / residual / chain-closure passes.
//
// Fail-open but completion-truthful: descriptors compile concurrently and the
// lane seed awaits their settled summaries. A failed compile never rejects
// lane admission, but "completed" now means the async work actually settled.
function resolveScopedMechanicalPrewarmOptions(prewarmScope = null) {
  if (!prewarmScope || typeof prewarmScope !== 'object') {
    return {};
  }
  const options = {};
  if (Array.isArray(prewarmScope.directoryAbiVersions) && prewarmScope.directoryAbiVersions.length > 0) {
    options.directoryAbiVersions = prewarmScope.directoryAbiVersions;
  }
  if (Array.isArray(prewarmScope.mechanicalProjectionVariants) && prewarmScope.mechanicalProjectionVariants.length > 0) {
    options.mechanicalProjectionVariants = prewarmScope.mechanicalProjectionVariants;
  }
  const includeCoarse = prewarmScope.includeCoarseLevels !== false;
  const profile = String(prewarmScope.solverBudgetProfile || '').trim().toLowerCase();
  if (profile === 'studio') {
    options.solverBudgets = includeCoarse
      ? [
          SCHROEDER_SPATIAL_MECHANICAL_STUDIO_SOLVER_BUDGET,
          SCHROEDER_SPATIAL_MECHANICAL_COARSE_STUDIO_SOLVER_BUDGET
        ]
      : [SCHROEDER_SPATIAL_MECHANICAL_STUDIO_SOLVER_BUDGET];
  } else if (profile === 'interactive') {
    options.solverBudgets = includeCoarse
      ? [
          SCHROEDER_SPATIAL_MECHANICAL_INTERACTIVE_SOLVER_BUDGET,
          SCHROEDER_SPATIAL_MECHANICAL_COARSE_INTERACTIVE_SOLVER_BUDGET
        ]
      : [SCHROEDER_SPATIAL_MECHANICAL_INTERACTIVE_SOLVER_BUDGET];
  } else if (profile === 'batch') {
    options.solverBudgets = includeCoarse
      ? [
          SCHROEDER_SPATIAL_MECHANICAL_BATCH_SOLVER_BUDGET,
          SCHROEDER_SPATIAL_MECHANICAL_COARSE_BATCH_SOLVER_BUDGET
        ]
      : [SCHROEDER_SPATIAL_MECHANICAL_BATCH_SOLVER_BUDGET];
  }
  return options;
}

export function enumerateWorkerSchroederLanePrewarmPipelineDescriptors(prewarmScope = null) {
  // These are fixed algorithm/ABI variants, never chemical-law or scenario
  // specializations. Exact duplicate descriptors are harmless: the shared
  // prewarm primitive coalesces them using the same full identity as the live
  // pipeline cache (cache key + label + entry point + bindings).
  const reactionsOnly = prewarmScope?.reactionsOnly === true;
  const includeReactions = reactionsOnly || prewarmScope?.includeReactions !== false;
  const includeChainLevels = prewarmScope?.includeChainLevels !== undefined
    ? prewarmScope.includeChainLevels !== false
    : prewarmScope?.includeCoarseLevels !== false;
  const mechOptions = resolveScopedMechanicalPrewarmOptions(prewarmScope);
  const rxnDiscoveryOptions = Array.isArray(prewarmScope?.directoryAbiVersions)
    && prewarmScope.directoryAbiVersions.length > 0
    ? { directoryAbiVersions: prewarmScope.directoryAbiVersions }
    : {};
  const descriptors = reactionsOnly ? [] : [
    ...enumerateSchroederSpatialMechanicalPrewarmPipelineDescriptors(mechOptions),
    ...enumerateWebGpuStableRadixPrewarmPipelineDescriptors(),
    ...enumerateSphPhaseCarrierOneToFourPrewarmPipelineDescriptors(),
    ...enumerateSphExactPhaseLedgerReconcilePrewarmPipelineDescriptors(),
    ...enumerateSphExactFiniteWallPrewarmPipelineDescriptors()
  ];
  if (!reactionsOnly && includeChainLevels) {
    descriptors.push(
      ...enumerateSchroederChainInventoryPrewarmPipelineDescriptors(),
      ...enumerateSchroederSpatialChainClosurePrewarmPipelineDescriptors()
    );
  }
  if (includeReactions) {
    descriptors.push(
      ...enumerateSchroederSpatialReactionDiscoveryPrewarmPipelineDescriptors(rxnDiscoveryOptions),
      ...enumerateSphReactionStepPrewarmPipelineDescriptors(),
      ...enumerateSphReactionCanonicalSummaryPrewarmPipelineDescriptors(rxnDiscoveryOptions),
      ...enumerateSphReactionProductPlacementSegmentedPrewarmPipelineDescriptors(),
      ...enumerateSphExactReactionLedgerReconcilePrewarmPipelineDescriptors(),
      ...enumerateSphReactionResidualLedgerPrewarmPipelineDescriptors(),
      ...enumerateSphReactionResidualHistoryPrewarmPipelineDescriptors(),
      ...enumerateSphReactionResidualInventoryPrewarmPipelineDescriptors()
    );
    if (includeChainLevels) {
      descriptors.push(
        ...enumerateSphLedgerReactionHistoryPrewarmPipelineDescriptors()
      );
    }
  }
  return descriptors;
}

export async function prewarmWorkerSchroederLaneComputePipelines(device, {
  enumeratePipelines = enumerateWorkerSchroederLanePrewarmPipelineDescriptors,
  prewarmScope = null,
  maxConcurrency = Infinity,
  yieldBetweenBatchesMs = 0,
  shouldContinue = null
} = {}) {
  let descriptors;
  try {
    descriptors = typeof enumeratePipelines === 'function'
      ? (enumeratePipelines(prewarmScope) || [])
      : [];
  } catch (error) {
    return {
      schema: 'peercompute.ulg.worker-schroeder-lane-pipeline-prewarm.v0',
      status: 'worker-lane-pipeline-prewarm-skipped-enumeration-failed',
      reason: error instanceof Error ? error.message : String(error),
      prewarmScope: prewarmScope ? { ...prewarmScope } : null,
      requestedCount: 0,
      firedCount: 0
    };
  }
  if (!Array.isArray(descriptors) || descriptors.length === 0) {
    return {
      schema: 'peercompute.ulg.worker-schroeder-lane-pipeline-prewarm.v0',
      status: 'worker-lane-pipeline-prewarm-skipped-no-enumeration',
      reason: 'the pipeline enumeration produced no descriptors',
      prewarmScope: prewarmScope ? { ...prewarmScope } : null,
      requestedCount: 0,
      firedCount: 0
    };
  }
  const compileOne = async (descriptor) => {
    try {
      return await prewarmCachedExplicitComputePipeline(device, descriptor);
    } catch (error) {
      return {
        cacheStatus: 'pipeline-prewarm-failed',
        cacheKey: descriptor?.cacheKey ?? null,
        error: error instanceof Error ? error.message : String(error)
      };
    }
  };
  const boundedBatchSize = Number.isFinite(maxConcurrency) && maxConcurrency > 0
    ? Math.max(1, Math.floor(maxConcurrency))
    : descriptors.length;
  const yieldMs = Number.isFinite(yieldBetweenBatchesMs) && yieldBetweenBatchesMs > 0
    ? Math.floor(yieldBetweenBatchesMs)
    : 0;
  let results;
  let cancelled = false;
  if (boundedBatchSize >= descriptors.length && typeof shouldContinue !== 'function') {
    results = await Promise.all(descriptors.map(compileOne));
  } else {
    results = [];
    for (let offset = 0; offset < descriptors.length; offset += boundedBatchSize) {
      if (typeof shouldContinue === 'function' && shouldContinue() === false) {
        cancelled = true;
        break;
      }
      const chunk = descriptors.slice(offset, offset + boundedBatchSize);
      const chunkResults = await Promise.all(chunk.map(compileOne));
      results.push(...chunkResults);
      if (yieldMs > 0 && offset + boundedBatchSize < descriptors.length) {
        if (typeof shouldContinue === 'function' && shouldContinue() === false) {
          cancelled = true;
          break;
        }
        await new Promise((resolve) => {
          const timer = setTimeout(resolve, yieldMs);
          if (typeof timer?.unref === 'function') timer.unref();
        });
      }
    }
  }
  const failed = results.filter(
    (result) => result?.cacheStatus === 'pipeline-prewarm-failed'
  );
  return {
    schema: 'peercompute.ulg.worker-schroeder-lane-pipeline-prewarm.v0',
    status: cancelled
      ? 'worker-lane-pipeline-prewarm-cancelled'
      : 'worker-lane-pipeline-prewarm-completed',
    reason: cancelled ? 'deferred-prewarm-cancelled' : null,
    cancelled,
    prewarmScope: prewarmScope ? { ...prewarmScope } : null,
    requestedCount: descriptors.length,
    firedCount: results.length,
    settledCount: results.length,
    prewarmedCount: results.filter(
      (result) => result?.cacheStatus === 'pipeline-prewarmed'
    ).length,
    cacheHitCount: results.filter(
      (result) => result?.cacheStatus === 'pipeline-cache-hit'
    ).length,
    failedCount: failed.length,
    failedCacheKeys: failed.map((result) => result?.cacheKey).filter(Boolean)
  };
}



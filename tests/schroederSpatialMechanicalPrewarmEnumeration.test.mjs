import assert from 'node:assert/strict';
import test from 'node:test';

import {
  SCHROEDER_SPATIAL_MECHANICAL_BATCH_SOLVER_BUDGET,
  SCHROEDER_SPATIAL_MECHANICAL_COARSE_BATCH_SOLVER_BUDGET,
  SCHROEDER_SPATIAL_MECHANICAL_COARSE_INTERACTIVE_SOLVER_BUDGET,
  SCHROEDER_SPATIAL_MECHANICAL_COARSE_STUDIO_SOLVER_BUDGET,
  SCHROEDER_SPATIAL_MECHANICAL_INTERACTIVE_SOLVER_BUDGET,
  SCHROEDER_SPATIAL_MECHANICAL_PROJECTION_VARIANTS,
  SCHROEDER_SPATIAL_MECHANICAL_STUDIO_SOLVER_BUDGET,
  enumerateSchroederSpatialMechanicalPrewarmPipelineDescriptors,
  schroederSpatialMechanicalPipelineDescriptors
} from '../src/runtime/sph/schroederSpatialMechanicalProposalsGpu.js';
import {
  resolveSchroederSpatialMechanicalSolverBudget
} from '../src/runtime/sph/schroederSpatialMechanicalProposalsContracts.js';
import {
  enumerateSchroederSpatialReactionDiscoveryPrewarmPipelineDescriptors,
  schroederSpatialReactionDiscoveryPipelineDescriptors
} from '../src/runtime/sph/schroederSpatialReactionDiscoveryProposalGpu.js';
import {
  enumerateSphReactionProductPlacementSegmentedPrewarmPipelineDescriptors,
  sphReactionProductPlacementSegmentedPipelineDescriptors
} from '../src/runtime/sph/schroederSpatialReactionProductPlacementGpu.js';
import {
  enumerateSphReactionStepPrewarmPipelineDescriptors,
  sphReactionStepPipelineDescriptors
} from '../src/runtime/sph/sphReactionGpuKernel.js';
import {
  enumerateSphReactionCanonicalSummaryPrewarmPipelineDescriptors,
  sphReactionCanonicalSummaryPipelineDescriptors
} from '../src/runtime/sph/sphReactionGpuSummary.js';
import {
  enumerateSphPhaseCarrierOneToFourPrewarmPipelineDescriptors,
  sphPhaseCarrierOneToFourPipelineDescriptor
} from '../src/runtime/sph/sphPhaseCarrierMaterializationGpu.js';
import {
  createCachedExplicitComputePipeline,
  prewarmCachedExplicitComputePipeline
} from '../src/runtime/webgpuComputeLayout.js';
import {
  enumerateWorkerSchroederLanePrewarmPipelineDescriptors,
  prewarmWorkerSchroederLaneComputePipelines
} from '../src/services/ulgMechanicsResidentStage.worker.js';

// Same fake-device pattern as tests/webgpuComputePipelinePrewarm.test.mjs.
function fakeDevice({ asyncCreation = true } = {}) {
  const counters = { sync: 0, async: 0, modules: 0 };
  let pipelineOrdinal = 0;
  const makePipeline = (descriptor) => ({
    label: descriptor.label,
    ordinal: (pipelineOrdinal += 1),
    getBindGroupLayout(index) { return { index, from: descriptor.label }; }
  });
  const device = {
    counters,
    createShaderModule(descriptor) {
      counters.modules += 1;
      return { label: descriptor.label, code: descriptor.code };
    },
    createBindGroupLayout(descriptor) { return { label: descriptor.label }; },
    createPipelineLayout(descriptor) { return { label: descriptor.label }; },
    createComputePipeline(descriptor) {
      counters.sync += 1;
      return makePipeline(descriptor);
    }
  };
  if (asyncCreation) {
    device.createComputePipelineAsync = async (descriptor) => {
      counters.async += 1;
      await Promise.resolve();
      return makePipeline(descriptor);
    };
  }
  return device;
}

function assertCompleteDescriptor(descriptor, context) {
  assert.equal(typeof descriptor.cacheKey, 'string', `${context} cacheKey`);
  assert.ok(descriptor.cacheKey.length > 0, `${context} cacheKey non-empty`);
  assert.equal(typeof descriptor.label, 'string', `${context} label`);
  assert.equal(typeof descriptor.code, 'string', `${context} code`);
  assert.ok(descriptor.code.length > 0, `${context} code non-empty`);
  assert.equal(typeof descriptor.entryPoint, 'string', `${context} entryPoint`);
  assert.ok(Array.isArray(descriptor.bindings), `${context} bindings`);
  assert.ok(descriptor.bindings.length > 0, `${context} bindings non-empty`);
}

test('descriptor factory produces complete budget-keyed descriptors', () => {
  const table = schroederSpatialMechanicalPipelineDescriptors({
    solverBudget: SCHROEDER_SPATIAL_MECHANICAL_BATCH_SOLVER_BUDGET,
    mechanicalProjectionVariant: 'aggregate',
    directoryAbiVersion: 1,
    diagnosticTrace: false
  });
  assert.equal(
    table.schema,
    'peercompute.ulg.schroeder-spatial-mechanical-pipeline-descriptors.v1'
  );
  assert.equal(
    table.solverBudgetCacheKey,
    SCHROEDER_SPATIAL_MECHANICAL_BATCH_SOLVER_BUDGET.cacheKey
  );
  // Fixed-key control pipelines keep their exact historical cache keys.
  assert.equal(
    table.initialize.cacheKey,
    'ulg-schroeder-spatial-mechanical-contact-graph-initialize.v12.pair-graph-v10'
  );
  assert.equal(
    table.index.cacheKey,
    'ulg-schroeder-spatial-mechanical-contact-graph-index-csr.v8.pair-graph-v10'
  );
  for (const descriptor of [
    table.initialize,
    table.finalizeCounts,
    table.scatter,
    table.validate,
    table.index,
    table.publish,
    table.zeroContactComplete,
    table.seal,
    table.commit
  ]) {
    assert.match(descriptor.cacheKey, /\.pair-graph-v10(?:\.|$)/);
  }
  // Variant-keyed build pipelines carry the projection variant and ABI.
  assert.equal(
    table.reduction.cacheKey,
    'ulg-schroeder-spatial-mechanical-contact-graph-support-reduction.aggregate.directory-v1.v13'
  );
  assert.equal(
    table.materialize.cacheKey,
    'ulg-schroeder-spatial-mechanical-contact-graph-traversal.aggregate.directory-v1.v16'
  );
  assert.match(table.solverMeasure.cacheKey, /measure-runtime\.v3\./);
  assert.match(table.solverSolve.cacheKey, /solve-runtime\.v3\./);
  assert.match(
    table.solverAllocateEnergy.cacheKey,
    /energy-allocate-runtime\.v3\./
  );
  // Budget-compiled pipelines carry the sealed j{n}.p{n} suffix.
  const budgetSuffix = `.${SCHROEDER_SPATIAL_MECHANICAL_BATCH_SOLVER_BUDGET.cacheKey}`;
  for (const [field, descriptor] of [
    ['solverSolve', table.solverSolve],
    ['initializeMatchingConstraints', table.initializeMatchingConstraints],
    ['matchingCleanupOwner', table.matchingCleanupOwner],
    ['restoreMatchingTrust', table.restoreMatchingTrust],
    ['verify', table.verify],
    ['verifyEnergy', table.verifyEnergy],
    ['initializeInterfaceReceipt', table.initializeInterfaceReceipt],
    ['publish', table.publish],
    ['commit', table.commit]
  ]) {
    assertCompleteDescriptor(descriptor, field);
    assert.ok(
      descriptor.cacheKey.endsWith(budgetSuffix),
      `${field} carries the solver-budget cacheKey suffix`
    );
  }
  // Non-diagnostic tables never expose diagnostic-only pipelines.
  assert.equal(table.matchingCleanup, null);
  assert.equal(table.diagnosticTracePipelines, null);
});

test('diagnostic-trace factory swaps the owner pipeline for per-pass cleanup and trace descriptors', () => {
  const table = schroederSpatialMechanicalPipelineDescriptors({
    solverBudget: SCHROEDER_SPATIAL_MECHANICAL_INTERACTIVE_SOLVER_BUDGET,
    mechanicalProjectionVariant: 'flat',
    directoryAbiVersion: 1,
    diagnosticTrace: true
  });
  assert.equal(table.matchingCleanupOwner, null);
  for (const key of ['select', 'copy', 'apply', 'walls', 'finalize']) {
    assertCompleteDescriptor(table.matchingCleanup[key], `matchingCleanup.${key}`);
  }
  for (const key of ['replay', 'apply', 'measure', 'select', 'materialize']) {
    assertCompleteDescriptor(
      table.diagnosticTracePipelines[key],
      `diagnosticTracePipelines.${key}`
    );
  }
});

test('descriptor factory refuses unknown variants, ABI versions, and unresolved budgets', () => {
  assert.throws(
    () => schroederSpatialMechanicalPipelineDescriptors({ solverBudget: null }),
    TypeError
  );
  assert.throws(
    () => schroederSpatialMechanicalPipelineDescriptors({
      solverBudget: SCHROEDER_SPATIAL_MECHANICAL_BATCH_SOLVER_BUDGET,
      mechanicalProjectionVariant: 'diagonal'
    }),
    RangeError
  );
  assert.throws(
    () => schroederSpatialMechanicalPipelineDescriptors({
      solverBudget: SCHROEDER_SPATIAL_MECHANICAL_BATCH_SOLVER_BUDGET,
      directoryAbiVersion: 3
    }),
    RangeError
  );
  assert.deepEqual(
    [...SCHROEDER_SPATIAL_MECHANICAL_PROJECTION_VARIANTS],
    ['aggregate', 'active-rank', 'flat']
  );
});

test('prewarm enumeration is a deduplicated flat list covering both canonical budgets', () => {
  const descriptors = enumerateSchroederSpatialMechanicalPrewarmPipelineDescriptors();
  assert.ok(descriptors.length > 0);
  const cacheKeys = descriptors.map((descriptor) => descriptor.cacheKey);
  assert.equal(new Set(cacheKeys).size, cacheKeys.length, 'cache keys are unique');
  for (const descriptor of descriptors) {
    assertCompleteDescriptor(descriptor, descriptor.cacheKey);
  }
  const batchSuffix = `.${SCHROEDER_SPATIAL_MECHANICAL_BATCH_SOLVER_BUDGET.cacheKey}`;
  const interactiveSuffix =
    `.${SCHROEDER_SPATIAL_MECHANICAL_INTERACTIVE_SOLVER_BUDGET.cacheKey}`;
  assert.ok(cacheKeys.some((key) => key.endsWith(batchSuffix)));
  assert.ok(cacheKeys.some((key) => key.endsWith(interactiveSuffix)));
  // Both default projection variants of the build pipelines are present.
  assert.ok(cacheKeys.includes(
    'ulg-schroeder-spatial-mechanical-contact-graph-traversal.aggregate.directory-v1.v16'
  ));
  assert.ok(cacheKeys.includes(
    'ulg-schroeder-spatial-mechanical-contact-graph-traversal.flat.directory-v1.v16'
  ));
  // Diagnostic-only pipelines never leak into the default prewarm set.
  assert.ok(!cacheKeys.some((key) => key.includes('diagnostic-trace')));
  assert.ok(!cacheKeys.some((key) => key.includes('matching-cleanup-select')));
});

test('prewarm enumeration keys are exactly the keys the encode-path factory asks for', () => {
  const descriptors = enumerateSchroederSpatialMechanicalPrewarmPipelineDescriptors();
  const enumeratedKeys = new Set(descriptors.map((d) => d.cacheKey));
  const encodeTable = schroederSpatialMechanicalPipelineDescriptors({
    solverBudget: SCHROEDER_SPATIAL_MECHANICAL_BATCH_SOLVER_BUDGET,
    mechanicalProjectionVariant: 'aggregate',
    directoryAbiVersion: 1,
    diagnosticTrace: false
  });
  for (const [field, value] of Object.entries(encodeTable)) {
    if (!value || typeof value !== 'object') continue;
    if (typeof value.cacheKey !== 'string') continue;
    assert.ok(
      enumeratedKeys.has(value.cacheKey),
      `encode descriptor ${field} (${value.cacheKey}) is prewarmed`
    );
  }
});

test('every enumerated descriptor prewarms into the cache the sync path then hits', async () => {
  const device = fakeDevice();
  const descriptors = enumerateSchroederSpatialMechanicalPrewarmPipelineDescriptors();
  for (const descriptor of descriptors) {
    const warmed = await prewarmCachedExplicitComputePipeline(device, descriptor);
    assert.equal(warmed.cacheStatus, 'pipeline-prewarmed', descriptor.cacheKey);
  }
  for (const descriptor of descriptors) {
    const synchronous = createCachedExplicitComputePipeline(device, descriptor);
    assert.equal(
      synchronous.cacheStatus,
      'pipeline-cache-hit',
      `${descriptor.cacheKey} consumed the prewarmed pipeline`
    );
  }
  assert.equal(device.counters.sync, 0, 'the sync path never compiled');
});

test('reaction-step prewarm covers one fixed material-agnostic pipeline family', () => {
  const table = sphReactionStepPipelineDescriptors();
  assert.equal(
    table.schema,
    'peercompute.ulg.sph-reaction-step-pipeline-descriptors.v0'
  );
  const descriptors = enumerateSphReactionStepPrewarmPipelineDescriptors();
  assert.equal(descriptors.length, 12);
  assert.deepEqual(descriptors.map((descriptor) => descriptor.entryPoint), [
    'pack_source', 'bin_particles', 'propose', 'resolve', 'unpack',
    'pack_source', 'bin_particles', 'propose', 'initialize_pairs', 'allocate_pairs', 'resolve', 'unpack'
  ]);
  assert.equal(new Set(descriptors.map((descriptor) => descriptor.code)).size, 2,
    'legacy and pair-owned physical reactions each share a generic module');
  for (const descriptor of descriptors) {
    assertCompleteDescriptor(descriptor, descriptor.entryPoint);
  }
  const paired = sphReactionStepPipelineDescriptors({ sharedAllocation: true });
  assert.deepEqual(descriptors.slice(5), [paired.pack, paired.particleBins, paired.propose,
    paired.initializePairs, paired.allocatePairs, paired.resolve, paired.unpack]);
  assert.ok(paired.allocatePairs.bindings.some(binding => binding.binding === 25));

});

test('reaction-discovery prewarm covers both envelope routes for both live directory ABIs', () => {
  const tables = [1, 2].map((directoryAbiVersion) =>
    schroederSpatialReactionDiscoveryPipelineDescriptors({
      directoryAbiVersion
    }));
  const descriptors =
    enumerateSchroederSpatialReactionDiscoveryPrewarmPipelineDescriptors();
  assert.equal(descriptors.length, 14);
  const identity = (descriptor) => JSON.stringify([
    descriptor.cacheKey,
    descriptor.label,
    descriptor.entryPoint,
    descriptor.bindings
  ]);
  const identities = new Set(descriptors.map(identity));
  for (const table of tables) {
    for (const descriptor of [
      table.displacement,
      table.proposal,
      table.seal,
      table.activationMotionBounds,
      table.activationMotionWatch,
      table.activationObservationWithMotion,
      table.activationObservationWithoutMotion
    ]) {
      assert.ok(
        identities.has(identity(descriptor)),
        `directory v${table.directoryAbiVersion} ${descriptor.entryPoint}`
      );
    }
  }
  assert.equal(
    new Set(descriptors.map((descriptor) => descriptor.code)).size,
    2,
    'the fixed warm set covers both supported spatial-directory ABIs'
  );
  for (const descriptor of descriptors) {
    assertCompleteDescriptor(descriptor, descriptor.entryPoint);
  }
});

test('segmented reaction placement exposes one fixed 22-pass generic warm set', () => {
  const table = sphReactionProductPlacementSegmentedPipelineDescriptors();
  assert.equal(
    table.schema,
    'peercompute.ulg.sph-reaction-product-placement-segmented-pipeline-descriptors.v0'
  );
  const descriptors =
    enumerateSphReactionProductPlacementSegmentedPrewarmPipelineDescriptors();
  assert.equal(descriptors.length, 22);
  assert.equal(
    new Set(descriptors.map((descriptor) => descriptor.cacheKey)).size,
    22
  );
  for (const descriptor of descriptors) {
    assertCompleteDescriptor(descriptor, descriptor.entryPoint);
    assert.doesNotMatch(
      `${descriptor.cacheKey}|${descriptor.label}`,
      /sodium|cesium|fluorine|water|preset|material[-_]?id/i
    );
  }
});

test('canonical reaction summary warms both allocation modes and ABI classifiers', () => {
  const v1 = sphReactionCanonicalSummaryPipelineDescriptors({
    directoryAbiVersion: 1
  });
  const v2 = sphReactionCanonicalSummaryPipelineDescriptors({
    directoryAbiVersion: 2
  });
  assert.equal(
    v2.schema,
    'peercompute.ulg.sph-reaction-canonical-summary-pipeline-descriptors.v0'
  );
  const descriptors =
    enumerateSphReactionCanonicalSummaryPrewarmPipelineDescriptors();
  assert.equal(descriptors.length, 15);
  const cacheKeys = new Set(descriptors.map((descriptor) => descriptor.cacheKey));
  assert.ok(cacheKeys.has(v1.placementClassification.cacheKey));
  assert.ok(cacheKeys.has(v2.placementClassification.cacheKey));
  const paired = sphReactionCanonicalSummaryPipelineDescriptors({ sharedAllocation: true });
  assert.ok(descriptors.some(descriptor => descriptor.code === paired.productEvent.code
    && descriptor.cacheKey === paired.productEvent.cacheKey));
  for (const descriptor of descriptors) {
    assertCompleteDescriptor(descriptor, descriptor.entryPoint);
    assert.doesNotMatch(
      `${descriptor.cacheKey}|${descriptor.label}`,
      /sodium|cesium|fluorine|water|preset|material[-_]?id/i
    );
  }
});

test('phase-carrier one-to-four transition prewarms one capacity-independent program', () => {
  const descriptor = sphPhaseCarrierOneToFourPipelineDescriptor();
  assert.deepEqual(
    enumerateSphPhaseCarrierOneToFourPrewarmPipelineDescriptors(),
    [descriptor]
  );
  assertCompleteDescriptor(descriptor, descriptor.entryPoint);
  assert.doesNotMatch(
    `${descriptor.cacheKey}|${descriptor.label}`,
    /sodium|cesium|fluorine|water|preset|material[-_]?id/i
  );
});

test('worker warm-program identities never encode material, reaction instance, or scenario data', () => {
  const descriptors = enumerateWorkerSchroederLanePrewarmPipelineDescriptors();
  const sourceByProgramIdentity = new Map();
  for (const descriptor of descriptors) {
    assert.equal(typeof descriptor.cacheKey, 'string');
    assert.equal(typeof descriptor.label, 'string');
    assert.equal(typeof descriptor.code, 'string');
    assert.equal(typeof descriptor.entryPoint, 'string');
    assert.ok(Array.isArray(descriptor.bindings));
    assert.doesNotMatch(
      `${descriptor.cacheKey}|${descriptor.label}`,
      /sodium|cesium|fluorine|water|iron|ice|steam|smoke|preset|scenario|material[-_]?(?:id|key|name)|reaction[-_]?(?:id|index)[-_:]?\d|phase[-_]?id[-_:]?\d/i
    );
    const programIdentity = JSON.stringify([
      descriptor.cacheKey,
      descriptor.label,
      descriptor.entryPoint,
      descriptor.bindings
    ]);
    const priorSource = sourceByProgramIdentity.get(programIdentity);
    if (priorSource == null) {
      sourceByProgramIdentity.set(programIdentity, descriptor.code);
    } else {
      assert.equal(
        descriptor.code,
        priorSource,
        'one stable program identity cannot select scenario-dependent WGSL'
      );
    }
  }
});

test('worker lane-admission hook reports a truthful settled summary from the default enumeration', async () => {
  const device = fakeDevice();
  const summary = await prewarmWorkerSchroederLaneComputePipelines(device);
  assert.equal(
    summary.schema,
    'peercompute.ulg.worker-schroeder-lane-pipeline-prewarm.v0'
  );
  assert.equal(summary.status, 'worker-lane-pipeline-prewarm-completed');
  assert.equal(summary.reason, null);
  const expectedCount =
    enumerateWorkerSchroederLanePrewarmPipelineDescriptors().length;
  assert.equal(summary.requestedCount, expectedCount);
  assert.equal(summary.firedCount, expectedCount);
  assert.equal(summary.settledCount, expectedCount);
  assert.equal(summary.failedCount, 0);
});

test('worker lane-admission hook settles failures and remains fail-open', async () => {
  // A device with no methods at all: every prewarm fails INSIDE the
  // primitive (resolved pipeline-prewarm-failed, never a rejection), and the
  // hook still resolves with a truthful failure summary.
  const summary = await prewarmWorkerSchroederLaneComputePipelines({});
  assert.equal(summary.status, 'worker-lane-pipeline-prewarm-completed');
  assert.ok(summary.firedCount > 0);
  assert.equal(summary.firedCount, summary.requestedCount);
  assert.equal(summary.settledCount, summary.requestedCount);
  assert.equal(summary.failedCount, summary.requestedCount);
});

test('worker lane-admission hook reports a throwing enumeration truthfully', async () => {
  const summary = await prewarmWorkerSchroederLaneComputePipelines(fakeDevice(), {
    enumeratePipelines() {
      throw new Error('enumeration exploded');
    }
  });
  assert.equal(
    summary.status,
    'worker-lane-pipeline-prewarm-skipped-enumeration-failed'
  );
  assert.equal(summary.reason, 'enumeration exploded');
  assert.equal(summary.requestedCount, 0);
  assert.equal(summary.firedCount, 0);
});

test('worker lane-admission hook reports an empty enumeration as a skip', async () => {
  const summary = await prewarmWorkerSchroederLaneComputePipelines(fakeDevice(), {
    enumeratePipelines: () => []
  });
  assert.equal(
    summary.status,
    'worker-lane-pipeline-prewarm-skipped-no-enumeration'
  );
  assert.equal(summary.requestedCount, 0);
  assert.equal(summary.firedCount, 0);
});

test('worker lane prewarm hits live Studio j16.p16 / j4.p16.pj2 budgets and all exact-ledger/residual/closure runtime variants with 0 sync compiles', async () => {
  const descriptors = enumerateWorkerSchroederLanePrewarmPipelineDescriptors();
  const keys = new Set(descriptors.map((descriptor) => descriptor.cacheKey));
  const studioFineSuffix = `.${SCHROEDER_SPATIAL_MECHANICAL_STUDIO_SOLVER_BUDGET.cacheKey}`;
  const studioCoarseSuffix = `.${SCHROEDER_SPATIAL_MECHANICAL_COARSE_STUDIO_SOLVER_BUDGET.cacheKey}`;
  assert.ok([...keys].some((key) => key.endsWith(studioFineSuffix)), 'Studio fine j16.p16 prewarmed');
  assert.ok([...keys].some((key) => key.endsWith(studioCoarseSuffix)), 'Studio coarse j4.p16.pj2 prewarmed');
  for (const requiredKey of [
    'ulg-exact-reaction-ledger-reconcile_reaction_pairs.v3-residual',
    'ulg-exact-reaction-ledger-prepare.v2',
    'ulg-exact-reaction-ledger-projection.v1',
    'ulg-exact-phase-ledger-reconcile_phase_ledger.v1',
    'ulg-reaction-residual-v1-retain_residual',
    'ulg-residual-history-v2-scatter',
    'ulg-residual-inventory-v2-true',
    'ulg-exact-finite-wall-reduce-v1',
    'ulg-exact-finite-wall-update-v1',
    'ulg-chain-inventory-v4-history-true-true-true-true',
    'ulg-chain-inventory-v4-history-false-true-true-true',
    'ulg-chain-inventory-history-compare-v1',
    'ulg-chain-history-v2-check-false-false-false',
    'ulg-chain-history-v2-check-true-true-true',
    'ulg-chain-history-v2-restore_count-true-true-true',
    'ulg-chain-closure-v6-refinement-parcels-v1',
    'ulg-chain-closure-v6-refinement-finite-walls-v1',
    'ulg-chain-closure-v6-refinement-reaction-lineage-v1'
  ]) {
    assert.ok(keys.has(requiredKey), `missing prewarm cacheKey: ${requiredKey}`);
  }
  const device = fakeDevice();
  const summary = await prewarmWorkerSchroederLaneComputePipelines(device);
  assert.equal(summary.failedCount, 0);

  // Non-tautological runtime-path verification: construct exact runtime descriptors
  // for Studio L0 (j16.p16), coarse Studio L1/L2 (j4.p16.pj2), fine/coarse batch
  // (j16.p1024, j4.p1024.pj2), and fine/coarse interactive (j16.p512, j4.p512.pj2)
  // across BOTH aggregate & flat projection modes AND BOTH live directory ABIs (v1 & v2),
  // confirming 100% cache hit (0 sync compiles).
  const runtimeBudgets = [
    resolveSchroederSpatialMechanicalSolverBudget({ jacobiIterations: 16, cleanupPassBudget: 16 }),
    resolveSchroederSpatialMechanicalSolverBudget({ jacobiIterations: 4, cleanupPassBudget: 16, parallelJacobiCleanupRounds: 2 }),
    SCHROEDER_SPATIAL_MECHANICAL_BATCH_SOLVER_BUDGET,
    SCHROEDER_SPATIAL_MECHANICAL_COARSE_BATCH_SOLVER_BUDGET,
    SCHROEDER_SPATIAL_MECHANICAL_INTERACTIVE_SOLVER_BUDGET,
    SCHROEDER_SPATIAL_MECHANICAL_COARSE_INTERACTIVE_SOLVER_BUDGET,
    SCHROEDER_SPATIAL_MECHANICAL_STUDIO_SOLVER_BUDGET,
    SCHROEDER_SPATIAL_MECHANICAL_COARSE_STUDIO_SOLVER_BUDGET
  ];
  const collectTableDescriptors = (value, out = []) => {
    if (!value || typeof value !== 'object') return out;
    if (typeof value.cacheKey === 'string' && typeof value.entryPoint === 'string') {
      out.push(value);
      return out;
    }
    for (const nested of Object.values(value)) {
      if (nested && typeof nested === 'object' && !Array.isArray(nested)) {
        collectTableDescriptors(nested, out);
      }
    }
    return out;
  };
  for (const solverBudget of runtimeBudgets) {
    for (const mechanicalProjectionVariant of ['aggregate', 'flat']) {
      for (const directoryAbiVersion of [1, 2]) {
        const runtimeTable = schroederSpatialMechanicalPipelineDescriptors({
          solverBudget,
          mechanicalProjectionVariant,
          directoryAbiVersion,
          diagnosticTrace: false
        });
        for (const runtimeDescriptor of collectTableDescriptors(runtimeTable)) {
          const hit = createCachedExplicitComputePipeline(device, runtimeDescriptor);
          assert.equal(hit.cacheStatus, 'pipeline-cache-hit',
            `runtime descriptor ${runtimeDescriptor.cacheKey} (ABI v${directoryAbiVersion}) must hit prewarmed cache`);
        }
      }
    }
  }
  assert.equal(device.counters.sync, 0, 'runtime mechanical descriptors (ABI v1 & v2, all 6 canonical budgets) must trigger zero sync compiles');

  // Verify every ABI v2 build shader references only valid SchroederSpatialExactNearExpectationV2 fields (catches v1/v2 struct drift).
  for (const variant of ['aggregate', 'flat', 'active-rank']) {
    const v2Table = schroederSpatialMechanicalPipelineDescriptors({
      solverBudget: SCHROEDER_SPATIAL_MECHANICAL_STUDIO_SOLVER_BUDGET,
      mechanicalProjectionVariant: variant,
      directoryAbiVersion: 2,
      diagnosticTrace: false
    });
    const code = v2Table.reduction.code;
    const structMatch = code.match(/struct SchroederSpatialExactNearExpectationV2 \{([\s\S]*?)\};/);
    assert.ok(structMatch, `ABI v2 ${variant} WGSL must declare SchroederSpatialExactNearExpectationV2`);
    const v2Fields = new Set([...structMatch[1].matchAll(/^\s*(\w+)\s*:/gm)].map((m) => m[1]));
    for (const [, field] of code.matchAll(/spatial_expectation\.(\w+)/g)) {
      assert.ok(v2Fields.has(field), `ABI v2 ${variant} WGSL references unknown field spatial_expectation.${field}`);
    }
  }
});

test('worker lane prewarm supports fine-grained includeChainLevels scoping, bounded concurrency, and cancellation', async () => {
  const withChain = enumerateWorkerSchroederLanePrewarmPipelineDescriptors({
    solverBudgetProfile: 'studio',
    includeReactions: false,
    includeCoarseLevels: true,
    includeChainLevels: true,
    directoryAbiVersions: [1, 2]
  });
  const withoutChain = enumerateWorkerSchroederLanePrewarmPipelineDescriptors({
    solverBudgetProfile: 'studio',
    includeReactions: false,
    includeCoarseLevels: true,
    includeChainLevels: false,
    directoryAbiVersions: [1, 2]
  });
  assert.ok(withoutChain.length < withChain.length, 'omitting 3-level chain shaders must shrink 2-level blocking prewarm');
  assert.ok(
    withoutChain.every((d) => !String(d.cacheKey).startsWith('ulg-chain-')),
    'includeChainLevels=false must exclude ulg-chain-* pipelines'
  );
  const rxnWithoutChain = enumerateWorkerSchroederLanePrewarmPipelineDescriptors({
    solverBudgetProfile: 'studio',
    includeReactions: true,
    reactionsOnly: true,
    includeCoarseLevels: true,
    includeChainLevels: false,
    directoryAbiVersions: [2]
  });
  assert.ok(
    rxnWithoutChain.every((d) => !String(d.cacheKey).startsWith('ulg-chain-history-')),
    'reactionsOnly with includeChainLevels=false must exclude chain-history pipelines'
  );
  assert.ok(
    rxnWithoutChain.every((d) => !String(d.cacheKey).includes('directory-v1')),
    'reactionsOnly with directoryAbiVersions=[2] must exclude directory-v1 reaction discovery pipelines'
  );

  // Bounded concurrency: verify peak in-flight async compiles never exceed maxConcurrency.
  let inFlight = 0;
  let maxInFlight = 0;
  const descriptors = Array.from({ length: 7 }, (_, i) => ({
    cacheKey: `test-bounded-prewarm-${i}`,
    label: `test-bounded-prewarm-${i}`,
    code: `@compute @workgroup_size(1) fn main_${i}() {}`,
    entryPoint: `main_${i}`,
    bindings: []
  }));
  const throttledDevice = {
    createShaderModule({ code, label }) { return { code, label }; },
    createBindGroupLayout(desc) { return desc; },
    createPipelineLayout(desc) { return desc; },
    createComputePipeline(desc) { return { desc, getBindGroupLayout() { return {}; } }; },
    async createComputePipelineAsync(desc) {
      inFlight += 1;
      maxInFlight = Math.max(maxInFlight, inFlight);
      await new Promise((r) => setTimeout(r, 4));
      inFlight -= 1;
      return { desc, getBindGroupLayout() { return {}; } };
    }
  };
  const boundedSummary = await prewarmWorkerSchroederLaneComputePipelines(throttledDevice, {
    enumeratePipelines: () => descriptors,
    maxConcurrency: 2,
    yieldBetweenBatchesMs: 2
  });
  assert.equal(boundedSummary.status, 'worker-lane-pipeline-prewarm-completed');
  assert.equal(boundedSummary.cancelled, false);
  assert.equal(boundedSummary.settledCount, 7);
  assert.equal(boundedSummary.failedCount, 0);
  assert.ok(maxInFlight <= 2, `expected bounded concurrency <= 2, saw peak ${maxInFlight}`);

  // Cancellation via shouldContinue aborts remaining chunks cleanly.
  let chunksAllowed = 2;
  const cancelDevice = {
    createShaderModule({ code, label }) { return { code, label }; },
    createBindGroupLayout(desc) { return desc; },
    createPipelineLayout(desc) { return desc; },
    createComputePipeline(desc) { return { desc, getBindGroupLayout() { return {}; } }; },
    async createComputePipelineAsync(desc) {
      return { desc, getBindGroupLayout() { return {}; } };
    }
  };
  const cancelSummary = await prewarmWorkerSchroederLaneComputePipelines(cancelDevice, {
    enumeratePipelines: () => descriptors,
    maxConcurrency: 2,
    shouldContinue: () => {
      if (chunksAllowed <= 0) return false;
      chunksAllowed -= 1;
      return true;
    }
  });
  assert.equal(cancelSummary.status, 'worker-lane-pipeline-prewarm-cancelled');
  assert.equal(cancelSummary.cancelled, true);
  assert.equal(cancelSummary.firedCount, 4);
  assert.equal(cancelSummary.requestedCount, 7);
});

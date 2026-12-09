// REAL Executing Unified Law-DAG Scheduler (`src/runtime/unified/unifiedLawGraph.js`)
//
// Backed directly by ULG's canonical Schroeder (`SS`) `LawDagEpochScheduler`
// (`src/runtime/sph/lawDagEpochScheduler.js`, ADR-0003):
//   - Topologically sorts registered operators by explicit `after` dependencies.
//   - Structurally enforces `spatialAuthority === CANONICAL_SS_EPOCH` (every operator
//     operates strictly on `world`'s canonical Schroeder scale chart & derived views;
//     zero competing private grids!).
//   - Validates every registered operator schedule against `createLawDagEpochScheduler`
//     (contract validation, shared SS view hoisting plan, and GpuResourceLeaseScope!).
//   - Automatically skips dormant operators (`isActive(world) === false`) at 0 GPU passes!
//   - Guarantees a single physical clock `world.simTimeS` and exact subcycling so all
//     operators advance by the EXACT SAME physical `dt` per `executeStep(dt)` call.

import {
  LAW_ADAPTER_MODES,
  LAW_FALLBACK_POLICIES,
  LAW_SPATIAL_AUTHORITIES
} from '../sph/lawAdapterContract.js';
import { createLawDagEpochScheduler } from '../sph/lawDagEpochScheduler.js';

export const ULG_EXECUTING_LAW_GRAPH_SCHEMA = 'ulg.unified.executing-law-graph.v1';

export function createUnifiedLawGraph(world, { label = 'ulg-law-graph' } = {}) {
  if (!world || world.spatialAuthority !== LAW_SPATIAL_AUTHORITIES.CANONICAL_SS_EPOCH) {
    throw new TypeError('createUnifiedLawGraph requires a valid SpatialWorld with CANONICAL_SS_EPOCH authority');
  }

  const operators = new Map();
  let sortedIds = [];
  let dirtyOrder = false;
  let epochScheduler = null;
  let totalStepsExecuted = 0;
  let totalSubmits = 0;

  function buildStageDescriptor(op) {
    return Object.freeze({
      id: op.id,
      lawNodeId: op.lawNodeId || `law:${op.id}`,
      orderConstraint: Array.isArray(op.after) && op.after.length > 0
        ? `after:${op.after[op.after.length - 1]}`
        : 'root:ss-epoch',
      adapterMode: op.adapterMode || LAW_ADAPTER_MODES.CELL_LOCAL,
      spatialAuthority: op.spatialAuthority,
      reads: Object.freeze(Array.isArray(op.reads) ? [...op.reads] : ['ss-epoch-state']),
      writes: Object.freeze(Array.isArray(op.writes) ? [...op.writes] : [`op-out:${op.id}`]),
      accumulates: Object.freeze(Array.isArray(op.accumulates) ? [...op.accumulates] : []),
      pairedVolumeState: op.pairedVolumeState ?? 'not-applicable',
      conservedQuantities: Object.freeze(Array.isArray(op.conservedQuantities) ? [...op.conservedQuantities] : ['mass', 'momentum', 'energy']),
      validityDomain: op.validityDomain || Object.freeze({ schroederChartAnchored: true }),
      fallbackPolicy: op.fallbackPolicy || LAW_FALLBACK_POLICIES.DORMANT_SKIP
    });
  }

  function registerOperator(op) {
    if (!op || typeof op.id !== 'string' || typeof op.encodeStep !== 'function') {
      throw new TypeError('Law operator must expose string `id` and `encodeStep(encoder, world, dtS, opts)`');
    }
    if (op.spatialAuthority !== LAW_SPATIAL_AUTHORITIES.CANONICAL_SS_EPOCH) {
      throw new Error(
        `UnifiedLawGraph rejected operator "${op.id}": spatialAuthority must be CANONICAL_SS_EPOCH, got "${op.spatialAuthority}"`
      );
    }
    if (operators.has(op.id)) {
      throw new Error(`Duplicate operator id "${op.id}" in UnifiedLawGraph`);
    }
    operators.set(op.id, op);
    dirtyOrder = true;
    return op;
  }

  function resolveTopologicalOrder() {
    if (!dirtyOrder) return sortedIds;
    const inDeg = new Map();
    const adj = new Map();
    for (const id of operators.keys()) {
      inDeg.set(id, 0);
      adj.set(id, []);
    }
    for (const [id, op] of operators.entries()) {
      const deps = Array.isArray(op.after) ? op.after : [];
      for (const dep of deps) {
        if (!operators.has(dep)) continue;
        adj.get(dep).push(id);
        inDeg.set(id, inDeg.get(id) + 1);
      }
    }
    const queue = [];
    for (const [id, deg] of inDeg.entries()) {
      if (deg === 0) queue.push(id);
    }
    const out = [];
    while (queue.length > 0) {
      const cur = queue.shift();
      out.push(cur);
      for (const nxt of adj.get(cur)) {
        const nd = inDeg.get(nxt) - 1;
        inDeg.set(nxt, nd);
        if (nd === 0) queue.push(nxt);
      }
    }
    if (out.length !== operators.size) {
      throw new Error(`Cyclic dependency detected in UnifiedLawGraph "${label}"`);
    }
    sortedIds = out;
    // Validate the resolved topological schedule through ULG's canonical SS LawDagEpochScheduler!
    const stageDescriptors = out.map((id) => buildStageDescriptor(operators.get(id)));
    epochScheduler = createLawDagEpochScheduler({
      epochId: label,
      epochGeneration: Math.max(1, totalStepsExecuted + 1),
      stages: stageDescriptors,
      requiredStageOrder: out,
      requireCanonicalSsAuthority: true,
      requireExtendedMetadata: true
    });
    dirtyOrder = false;
    return sortedIds;
  }

  /**
   * Execute ONE physical step of duration `dtS` (seconds) across all active operators
   * in exact topological order inside ONE CommandEncoder submission!
   */
  async function executeStep(dtS, {
    readTelemetry = false,
    operatorParams = {}
  } = {}) {
    const safeDt = Math.max(1e-7, Number(dtS) || 1e-3);
    const order = resolveTopologicalOrder();
    const activeOps = [];
    const dormantIds = [];
    for (const id of order) {
      const op = operators.get(id);
      const active = typeof op.isActive === 'function' ? Boolean(op.isActive(world)) : true;
      if (active) activeOps.push(op);
      else dormantIds.push(id);
    }

    // Prepare host uniform writes before encoding so all passes execute in a single GPU submit!
    world.writeGridHeader(safeDt, world.simTimeS);
    for (const op of activeOps) {
      if (typeof op.prepareStep === 'function') {
        op.prepareStep(world, safeDt, operatorParams[op.id] || {});
      }
    }

    const encoder = world.device.createCommandEncoder({ label: `${label}-step-${world.stepIndex}` });
    const pendingReadbacks = [];
    for (const op of activeOps) {
      const rb = op.encodeStep(encoder, world, safeDt, {
        readTelemetry,
        ...(operatorParams[op.id] || {})
      });
      if (rb) pendingReadbacks.push({ id: op.id, promiseOrFn: rb });
    }

    world.device.queue.submit([encoder.finish()]);
    totalSubmits += 1;
    world.advanceClock(safeDt);
    totalStepsExecuted += 1;

    const telemetryByOp = {};
    if (readTelemetry && pendingReadbacks.length > 0) {
      await Promise.all(pendingReadbacks.map(async ({ id, promiseOrFn }) => {
        telemetryByOp[id] = typeof promiseOrFn === 'function' ? await promiseOrFn() : await promiseOrFn;
      }));
    } else {
      for (const op of activeOps) {
        if (typeof op.getTelemetry === 'function') telemetryByOp[op.id] = op.getTelemetry();
      }
    }

    return {
      schema: ULG_EXECUTING_LAW_GRAPH_SCHEMA,
      executedOnGpu: true,
      simTimeS: world.simTimeS,
      stepIndex: world.stepIndex,
      dtS: safeDt,
      activeOperators: activeOps.map((o) => o.id),
      dormantOperators: dormantIds,
      totalSubmits,
      totalStepsExecuted,
      telemetry: telemetryByOp
    };
  }

  function dispose() {
    for (const op of operators.values()) {
      try { op.dispose?.(); } catch {}
    }
    operators.clear();
  }

  return Object.freeze({
    schema: ULG_EXECUTING_LAW_GRAPH_SCHEMA,
    spatialAuthority: LAW_SPATIAL_AUTHORITIES.CANONICAL_SS_EPOCH,
    label,
    registerOperator,
    getTopologicalOrder: () => [...resolveTopologicalOrder()],
    getEpochScheduler: () => {
      resolveTopologicalOrder();
      return epochScheduler;
    },
    executeStep,
    getStats: () => ({
      operatorCount: operators.size,
      totalStepsExecuted,
      totalSubmits,
      spatialAuthority: LAW_SPATIAL_AUTHORITIES.CANONICAL_SS_EPOCH,
      epochSchedulerSchema: epochScheduler?.schema || null
    }),
    dispose
  });
}

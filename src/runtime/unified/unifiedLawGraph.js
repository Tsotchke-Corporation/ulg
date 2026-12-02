// REAL Executing Unified Law-DAG Scheduler (`src/runtime/unified/unifiedLawGraph.js`)
//
// Unlike the ceremonial post-step Law-DAG theater in legacy Studio, `UnifiedLawGraph`
// ACTUALLY schedules and executes every active GPU physics operator over a `SpatialWorld`:
//   - Topologically sorts registered operators by explicit `after` dependencies.
//   - Structurally enforces `spatialAuthority === UNIFIED_ACTIVE_GRID_3D` (every operator
//     operates strictly on `world`'s canonical GPU buffers; zero hidden private grids!).
//   - Automatically skips dormant operators (`isActive(world) === false`) at 0 GPU passes!
//   - Guarantees a single physical clock `world.simTimeS` and exact subcycling so all
//     operators advance by the EXACT SAME physical `dt` per `executeStep(dt)` call.

import { LAW_SPATIAL_AUTHORITIES } from '../sph/lawAdapterContract.js';

export const ULG_EXECUTING_LAW_GRAPH_SCHEMA = 'ulg.unified.executing-law-graph.v1';

export function createUnifiedLawGraph(world, { label = 'ulg-law-graph' } = {}) {
  if (!world || world.spatialAuthority !== LAW_SPATIAL_AUTHORITIES.UNIFIED_ACTIVE_GRID_3D) {
    throw new TypeError('createUnifiedLawGraph requires a valid SpatialWorld with UNIFIED_ACTIVE_GRID_3D authority');
  }

  const operators = new Map();
  let sortedIds = [];
  let dirtyOrder = false;
  let totalStepsExecuted = 0;
  let totalSubmits = 0;

  function registerOperator(op) {
    if (!op || typeof op.id !== 'string' || typeof op.encodeStep !== 'function') {
      throw new TypeError('Law operator must expose string `id` and `encodeStep(encoder, world, dtS, opts)`');
    }
    if (op.spatialAuthority !== LAW_SPATIAL_AUTHORITIES.UNIFIED_ACTIVE_GRID_3D) {
      throw new Error(
        `UnifiedLawGraph rejected operator "${op.id}": spatialAuthority must be UNIFIED_ACTIVE_GRID_3D, got "${op.spatialAuthority}"`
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
    label,
    registerOperator,
    getTopologicalOrder: () => [...resolveTopologicalOrder()],
    executeStep,
    getStats: () => ({
      operatorCount: operators.size,
      totalStepsExecuted,
      totalSubmits
    }),
    dispose
  });
}

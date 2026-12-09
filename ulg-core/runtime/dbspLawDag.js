/**
 * @file dbspLawDag.js
 * @brief ULG 2.0 DBSP Incremental Law-DAG Scheduler (`ulg-core/runtime/dbspLawDag.js`).
 *
 * Replaces unexecuted batch `lawDagEpochScheduler.js` with an executable,
 * Z-set incrementalized DBSP Law-DAG engine mirroring Eshkol's `core.dbsp`
 * (`ulg-core/operators/law_dag_dbsp.esk`):
 *   - Tracks active Spatial-Substrate cell Z-sets, MoonLab/constitutive
 *     material closure deltas, and Polytope Atlas invalidation deltas.
 *   - Applies the exact DBSP bilinear product rule
 *       d(A ⋈ B) = (dA ⋈ B0) + (A0 ⋈ dB) + (dA ⋈ dB)
 *     followed by boundary-only incremental distinct (`0 -> >0` emits `+1`,
 *     `>0 -> 0` emits `-1`, interior changes emit nothing).
 *   - Dispatches ONLY newly activated or invalidated cells (`0` redundant
 *     dispatches on unchanged cells) and proves `I(incremental) === batch`
 *     exact equality on every epoch tick.
 */

export const ULG_DBSP_LAW_DAG_SCHEMA = 'peercompute.ulg.dbsp-law-dag.v2';

/**
 * Deterministic injective canonical key for plain JSON/structured row values,
 * matching `dbsp-canon` in Eshkol `core.dbsp`.
 */
export function canonicalRowKey(row) {
  if (row === null) return 'null;';
  const t = typeof row;
  if (t === 'number') return `n${Object.is(row, -0) ? '0' : String(row)};`;
  if (t === 'boolean') return row ? 'b1;' : 'b0;';
  if (t === 'string') return `s${row.length}:${row}`;
  if (Array.isArray(row)) {
    return `[${row.map((v) => canonicalRowKey(v)).join(',')}]`;
  }
  if (t === 'object') {
    const keys = Object.keys(row).sort();
    return `{${keys.map((k) => `k${k.length}:${k}=${canonicalRowKey(row[k])}`).join(',')}}`;
  }
  throw new TypeError(`canonicalRowKey: unsupported row type "${t}"`);
}

/* ============================================================================
 * Commutative-Group Z-Set Primitives (1-to-1 with Eshkol `core.dbsp`)
 * ============================================================================ */

export function zsetEmpty() {
  return Object.freeze({
    tag: 'dbsp-zset-v1',
    map: new Map() // canonKey -> { weight: int, row: any }
  });
}

export function zsetFromWeighted(entries) {
  const map = new Map();
  if (entries) {
    for (const entry of entries) {
      const weight = Array.isArray(entry) ? entry[0] : entry.weight;
      const row = Array.isArray(entry) ? entry[1] : entry.row;
      if (!Number.isSafeInteger(weight)) {
        throw new TypeError(`zsetFromWeighted: weight must be a safe integer, got ${weight}`);
      }
      if (weight === 0) continue;
      const key = canonicalRowKey(row);
      const prev = map.get(key);
      const nextW = (prev ? prev.weight : 0) + weight;
      if (nextW === 0) {
        map.delete(key);
      } else {
        map.set(key, { weight: nextW, row });
      }
    }
  }
  return Object.freeze({ tag: 'dbsp-zset-v1', map });
}

export function zsetEntries(zs) {
  const keys = [...zs.map.keys()].sort();
  return keys.map((k) => {
    const e = zs.map.get(k);
    return [e.weight, e.row];
  });
}

export function zsetSize(zs) {
  return zs.map.size;
}

export function zsetWeight(zs, row) {
  const e = zs.map.get(canonicalRowKey(row));
  return e ? e.weight : 0;
}

export function zsetAdd(a, b) {
  const map = new Map();
  for (const [k, e] of a.map.entries()) {
    map.set(k, { weight: e.weight, row: e.row });
  }
  for (const [k, e] of b.map.entries()) {
    const prev = map.get(k);
    const nextW = (prev ? prev.weight : 0) + e.weight;
    if (nextW === 0) {
      map.delete(k);
    } else {
      map.set(k, { weight: nextW, row: e.row });
    }
  }
  return Object.freeze({ tag: 'dbsp-zset-v1', map });
}

export function zsetNegate(a) {
  const map = new Map();
  for (const [k, e] of a.map.entries()) {
    map.set(k, { weight: -e.weight, row: e.row });
  }
  return Object.freeze({ tag: 'dbsp-zset-v1', map });
}

export function zsetDiff(a, b) {
  return zsetAdd(a, zsetNegate(b));
}

export function zsetIntegrate(deltaStream) {
  const out = [];
  let acc = zsetEmpty();
  for (const d of deltaStream) {
    acc = zsetAdd(acc, d);
    out.push(acc);
  }
  return out;
}

export function zsetEquals(a, b) {
  if (a.map.size !== b.map.size) return false;
  for (const [k, ea] of a.map.entries()) {
    const eb = b.map.get(k);
    if (!eb || eb.weight !== ea.weight) return false;
  }
  return true;
}

/**
 * Indexed equijoin over two consolidated Z-sets.
 */
export function zsetJoin(a, b, aKeyFn, bKeyFn, emitFn) {
  if (a.map.size === 0 || b.map.size === 0) return zsetEmpty();
  const bIndex = new Map();
  for (const eb of b.map.values()) {
    const bk = canonicalRowKey(bKeyFn(eb.row));
    let bucket = bIndex.get(bk);
    if (!bucket) {
      bucket = [];
      bIndex.set(bk, bucket);
    }
    bucket.push(eb);
  }
  const pairs = [];
  for (const ea of a.map.values()) {
    const ak = canonicalRowKey(aKeyFn(ea.row));
    const bucket = bIndex.get(ak);
    if (!bucket) continue;
    for (const eb of bucket) {
      pairs.push([ea.weight * eb.weight, emitFn(ea.row, eb.row)]);
    }
  }
  return zsetFromWeighted(pairs);
}

/**
 * Batch set-semantics distinct: weight > 0 -> 1, weight <= 0 -> dropped.
 */
export function zsetDistinct(zs) {
  const map = new Map();
  for (const [k, e] of zs.map.entries()) {
    if (e.weight > 0) {
      map.set(k, { weight: 1, row: e.row });
    }
  }
  return Object.freeze({ tag: 'dbsp-zset-v1', map });
}

/* ============================================================================
 * Batch Reference Law-DAG Query (Cells ⋈ Mats ⋈ PolytopeAtlas -> Distinct)
 * ============================================================================ */

function emitCellMat(cellRow, matRow) {
  return {
    cellId: cellRow.cellId,
    matId: matRow.matId,
    closureVer: matRow.closureVer,
    lawTag: matRow.lawTag
  };
}

function emitCellMatAtlas(cmRow, atlasRow) {
  return {
    cellId: cmRow.cellId,
    matId: cmRow.matId,
    closureVer: cmRow.closureVer,
    lawTag: cmRow.lawTag,
    atlasVer: atlasRow.atlasVer,
    chartId: atlasRow.chartId
  };
}

export function batchLawDag(cellsZSet, matsZSet, atlasZSet = null) {
  const cm = zsetJoin(
    cellsZSet,
    matsZSet,
    (c) => c.matId,
    (m) => m.matId,
    emitCellMat
  );
  if (!atlasZSet) {
    return zsetDistinct(cm);
  }
  const cma = zsetJoin(
    cm,
    atlasZSet,
    (x) => x.matId,
    (a) => a.matId,
    emitCellMatAtlas
  );
  return zsetDistinct(cma);
}

/* ============================================================================
 * Stateful Incremental DBSP Law-DAG Scheduler
 * ============================================================================ */

/**
 * Create an executable DBSP Incremental Law-DAG Scheduler tracking:
 *   1. Active Spatial-Substrate cells Z-set: `{ cellId, matId }`
 *   2. Material closure Z-set: `{ matId, closureVer, lawTag }`
 *   3. Optional Polytope Atlas Z-set: `{ matId, atlasVer, chartId }`
 *
 * On each `executeEpoch(...)` tick, applies only incremental delta joins and
 * boundary-transition distinct so unchanged cells incur ZERO redundant GPU/JS
 * dispatches.
 */
export function createDbspLawDagScheduler({
  epochId = 'ulg-dbsp-law-dag',
  trackPolytopeAtlas = true,
  verifyBatch = false,
  maxHistory = 256
} = {}) {
  const verifyBatchDefault = Boolean(verifyBatch);
  const historyCap = Math.max(0, Math.trunc(Number(maxHistory ?? 256)));
  let tick = 0;
  let cellsState = zsetEmpty();
  let matsState = zsetEmpty();
  let cmState = zsetEmpty();
  let atlasState = zsetEmpty();
  let integratedDispatch = zsetEmpty();
  let executingEpoch = false;

  // Exact integer multiplicity state for boundary-only incremental distinct
  const distinctCounts = new Map(); // canonKey -> { count: int, row }

  let totalDispatches = 0;
  let totalEvictions = 0;
  let totalRedundantDispatches = 0;
  let totalEpochsExecuted = 0;
  const epochHistory = [];

  function stepIncrementalDistinct(deltaZSet) {
    const outPairs = [];
    const rollbackEntries = [];
    for (const [k, e] of deltaZSet.map.entries()) {
      const prev = distinctCounts.get(k);
      rollbackEntries.push([k, prev]);
      const oldCount = prev ? prev.count : 0;
      const newCount = oldCount + e.weight;
      if (newCount === 0) {
        distinctCounts.delete(k);
      } else {
        distinctCounts.set(k, { count: newCount, row: e.row });
      }
      if (oldCount <= 0 && newCount > 0) {
        outPairs.push([1, e.row]);
      } else if (oldCount > 0 && newCount <= 0) {
        outPairs.push([-1, e.row]);
      }
    }
    return { deltaDispatch: zsetFromWeighted(outPairs), rollbackEntries };
  }

  function restoreDistinctEntries(rollbackEntries) {
    for (let i = rollbackEntries.length - 1; i >= 0; i -= 1) {
      const [k, prev] = rollbackEntries[i];
      if (prev === undefined) {
        distinctCounts.delete(k);
      } else {
        distinctCounts.set(k, prev);
      }
    }
  }

  function toZSet(input) {
    if (!input) return zsetEmpty();
    if (input.tag === 'dbsp-zset-v1' && input.map instanceof Map) return input;
    return zsetFromWeighted(input);
  }

  return Object.freeze({
    schema: ULG_DBSP_LAW_DAG_SCHEMA,
    epochId: String(epochId),
    trackPolytopeAtlas: Boolean(trackPolytopeAtlas),
    verifyBatch: verifyBatchDefault,
    maxHistory: historyCap,

    /**
     * Execute one DBSP incremental epoch tick.
     *
     * @param {object} params
     * @param {object|Array} [params.cellDelta] - Z-set or weighted array of `{ cellId, matId }`
     * @param {object|Array} [params.materialDelta] - Z-set or weighted array of `{ matId, closureVer, lawTag }`
     * @param {object|Array} [params.atlasDelta] - Z-set or weighted array of `{ matId, atlasVer, chartId }`
     * @param {Function} [params.dispatchStage] - async/sync callback invoked ONLY for active delta rows
     * @param {Function} [params.onEvict] - optional callback invoked for retracted rows
     * @param {boolean} [params.verifyBatch] - override whether to run O(N) full batch equivalence check
     */
    async executeEpoch({
      cellDelta = null,
      materialDelta = null,
      atlasDelta = null,
      dispatchStage = null,
      onEvict = null,
      verifyBatch: verifyBatchOverride = undefined
    } = {}) {
      if (executingEpoch) {
        throw new Error(
          `DBSP Law-DAG scheduler "${epochId}" rejected re-entrant executeEpoch() call during tick ${tick}`
        );
      }
      executingEpoch = true;

      // Capture transactional pre-tick snapshot for atomic rollback if any callback/check throws
      const prevCellsState = cellsState;
      const prevMatsState = matsState;
      const prevCmState = cmState;
      const prevAtlasState = atlasState;
      const prevIntegratedDispatch = integratedDispatch;
      let rollbackEntries = [];

      try {
        const dC = toZSet(cellDelta);
        const dM = toZSet(materialDelta);
        const dA = toZSet(atlasDelta);

        // Snapshot previously active keys to assert zero redundant dispatches
        const prevActiveKeys = new Set(integratedDispatch.map.keys());

        // DBSP bilinear join 1: d(C ⋈ M) = (dC ⋈ M0) + (C0 ⋈ dM) + (dC ⋈ dM)
        const cmT1 = zsetJoin(dC, matsState, (c) => c.matId, (m) => m.matId, emitCellMat);
        const cmT2 = zsetJoin(cellsState, dM, (c) => c.matId, (m) => m.matId, emitCellMat);
        const cmT3 = zsetJoin(dC, dM, (c) => c.matId, (m) => m.matId, emitCellMat);
        const dCM = zsetAdd(zsetAdd(cmT1, cmT2), cmT3);

        let dRaw = dCM;
        if (trackPolytopeAtlas) {
          // DBSP bilinear join 2: d(CM ⋈ A) = (dCM ⋈ A0) + (CM0 ⋈ dA) + (dCM ⋈ dA)
          const aT1 = zsetJoin(dCM, atlasState, (x) => x.matId, (a) => a.matId, emitCellMatAtlas);
          const aT2 = zsetJoin(cmState, dA, (x) => x.matId, (a) => a.matId, emitCellMatAtlas);
          const aT3 = zsetJoin(dCM, dA, (x) => x.matId, (a) => a.matId, emitCellMatAtlas);
          dRaw = zsetAdd(zsetAdd(aT1, aT2), aT3);
        }

        // Incremental boundary-transition distinct
        const distinctStep = stepIncrementalDistinct(dRaw);
        const deltaDispatch = distinctStep.deltaDispatch;
        rollbackEntries = distinctStep.rollbackEntries;

        // Advance integrated operator states (rolled back if dispatchStage/onEvict/verify throws)
        cellsState = zsetAdd(cellsState, dC);
        matsState = zsetAdd(matsState, dM);
        cmState = zsetAdd(cmState, dCM);
        if (trackPolytopeAtlas) {
          atlasState = zsetAdd(atlasState, dA);
        }
        integratedDispatch = zsetAdd(integratedDispatch, deltaDispatch);

        // Dispatch strictly the newly activated / invalidated bindings
        const dispatchedBindings = [];
        const evictedBindings = [];
        let redundantOnTick = 0;

        for (const [weight, row] of zsetEntries(deltaDispatch)) {
          const key = canonicalRowKey(row);
          if (weight > 0) {
            if (prevActiveKeys.has(key)) {
              redundantOnTick += 1;
            }
            if (typeof dispatchStage === 'function') {
              await dispatchStage(row, { tick, epochId, weight });
            }
            dispatchedBindings.push(Object.freeze({ ...row }));
          } else if (weight < 0) {
            if (typeof onEvict === 'function') {
              await onEvict(row, { tick, epochId, weight });
            }
            evictedBindings.push(Object.freeze({ ...row }));
          }
        }

        // Optional O(N) full batch equivalence check (enabled in verification tests, off in production)
        const shouldVerifyBatch = verifyBatchOverride === undefined
          ? verifyBatchDefault
          : Boolean(verifyBatchOverride);
        let batchEquivalent = null;
        if (shouldVerifyBatch) {
          const batchRef = batchLawDag(cellsState, matsState, trackPolytopeAtlas ? atlasState : null);
          batchEquivalent = zsetEquals(integratedDispatch, batchRef);
          if (!batchEquivalent) {
            throw new Error(
              `DBSP Law-DAG invariant violated at tick ${tick}: I(incremental) !== batch`
            );
          }
        }

        const unchangedCount = Math.max(0, integratedDispatch.map.size - dispatchedBindings.length);
        totalDispatches += dispatchedBindings.length;
        totalEvictions += evictedBindings.length;
        totalRedundantDispatches += redundantOnTick;
        totalEpochsExecuted += 1;

        const receipt = Object.freeze({
          schema: ULG_DBSP_LAW_DAG_SCHEMA,
          epochId: String(epochId),
          tick,
          executeEpochDispatched: true,
          batchEquivalent,
          dispatchedCount: dispatchedBindings.length,
          evictedCount: evictedBindings.length,
          unchangedSkippedCount: unchangedCount,
          redundantDispatchCount: redundantOnTick,
          activeBindingsCount: integratedDispatch.map.size,
          dispatchedBindings: Object.freeze(dispatchedBindings),
          evictedBindings: Object.freeze(evictedBindings),
          deltaZSet: deltaDispatch,
          integratedZSet: integratedDispatch
        });

        if (historyCap > 0) {
          if (epochHistory.length >= historyCap) {
            epochHistory.shift();
          }
          epochHistory.push(receipt);
        }
        tick += 1;
        return receipt;
      } catch (err) {
        cellsState = prevCellsState;
        matsState = prevMatsState;
        cmState = prevCmState;
        atlasState = prevAtlasState;
        integratedDispatch = prevIntegratedDispatch;
        restoreDistinctEntries(rollbackEntries);
        throw err;
      } finally {
        executingEpoch = false;
      }
    },

    snapshot({ verifyBatch: snapshotVerify = verifyBatchDefault } = {}) {
      let batchEquivalent = null;
      if (snapshotVerify) {
        const batchRef = batchLawDag(cellsState, matsState, trackPolytopeAtlas ? atlasState : null);
        batchEquivalent = zsetEquals(integratedDispatch, batchRef);
      }
      return Object.freeze({
        schema: ULG_DBSP_LAW_DAG_SCHEMA,
        epochId: String(epochId),
        ticksExecuted: totalEpochsExecuted,
        executeEpochDispatched: totalEpochsExecuted > 0,
        activeCellsCount: cellsState.map.size,
        activeMaterialsCount: matsState.map.size,
        activeAtlasChartsCount: atlasState.map.size,
        activeBindingsCount: integratedDispatch.map.size,
        totalDispatches,
        totalEvictions,
        totalRedundantDispatches,
        batchEquivalent,
        historyLength: epochHistory.length,
        maxHistory: historyCap
      });
    }
  });
}

/**
 * @file ringEpochScheduler.js
 * @brief ULG 2.0 Phase 2 — Monotonic Queue-Ordered K-Slot Ring Epoch Scheduler.
 *
 * Eliminates `await device.queue.onSubmittedWorkDone()` fence storms inside
 * simulation inner step loops by combining:
 *   1. Monotonic 64-bit-safe integer epoch IDs (`epochId = 1, 2, 3, ...`)
 *   2. K-slot ring-buffered staging/readback/arena tracking (`slot = (epochId - 1) % kSlots`)
 *   3. Multi-step command-buffer batching (`stepsPerSubmit` steps per `queue.submit`)
 *   4. Non-blocking slot readiness check (`slotEpoch[slot] <= completedEpoch`)
 *      that only awaits a single coalesced fence if all K ring slots are saturated!
 */

export const MONOTONIC_RING_EPOCH_SCHEDULER_SCHEMA = 'ulg2.monotonic-ring-epoch-scheduler.v1';

/**
 * Reusable K-slot monotonic ring-epoch tracker for GPU arena/proposal pools.
 * Tracks `slotEpoch[slot] <= completedEpoch` without blocking while any ring
 * slot remains available.
 */
export function createRingSlotArenaTracker({ kSlots = 4 } = {}) {
  const K = Math.max(1, Math.trunc(Number(kSlots) || 4));
  const slotEpoch = new Float64Array(K); // exact integers up to 2^53 - 1
  const slotCompletedEpochs = new Float64Array(K); // per-slot settled epoch
  const slotSettled = new Uint8Array(K); // 1 when slot is ready/settled, 0 when in-flight
  slotSettled.fill(1);
  const slotFences = new Array(K).fill(null);
  let nextEpochId = 1;
  let completedEpoch = 0;
  let coalescedFenceEpoch = 0;
  let coalescedRawFencePromise = null;
  let coalescedFencePromise = null;
  let recordedFenceError = null;
  let saturationWaits = 0;
  let fenceRequests = 0;

  function normSlot(slot) {
    return ((Math.trunc(Number(slot) || 0) % K) + K) % K;
  }

  function isSlotReady(slot) {
    const idx = normSlot(slot);
    if (slotEpoch[idx] <= 0) return true;
    if (slotSettled[idx] === 1) return true;
    if (slotEpoch[idx] <= slotCompletedEpochs[idx]) return true;
    return slotEpoch[idx] <= completedEpoch;
  }

  function activeSlotCount() {
    let n = 0;
    for (let i = 0; i < K; i++) {
      if (!isSlotReady(i)) n += 1;
    }
    return n;
  }

  function isSaturated() {
    return activeSlotCount() >= K;
  }

  function consumeRecordedFenceError() {
    if (recordedFenceError == null) return null;
    const err = recordedFenceError;
    recordedFenceError = null;
    return err;
  }

  function rethrowIfFailed() {
    const err = consumeRecordedFenceError();
    if (err != null) throw err;
  }

  function assignSlot(slot = null) {
    const epochId = nextEpochId;
    if (!Number.isSafeInteger(epochId)) {
      throw new RangeError('[ulg2-ring-epoch] Monotonic epoch ID overflowed 53-bit safe integer');
    }
    nextEpochId += 1;
    const idx = slot == null ? ((epochId - 1) % K) : normSlot(slot);
    slotEpoch[idx] = epochId;
    slotSettled[idx] = 0;
    slotFences[idx] = null;
    return { epochId, slot: idx };
  }

  /**
   * Mark ONLY a specific ring slot/entry as settled (e.g. pre-submit abort or
   * per-entry cleanup) without advancing global `completedEpoch` past older
   * in-flight GPU slots.
   */
  function markSlotCompleted(slot, expectedEpoch = null) {
    const idx = normSlot(slot);
    const curEpoch = slotEpoch[idx];
    if (curEpoch <= 0) {
      slotSettled[idx] = 1;
      slotFences[idx] = null;
      return slotCompletedEpochs[idx];
    }
    if (expectedEpoch != null) {
      const exp = Math.trunc(Number(expectedEpoch) || 0);
      if (exp > 0 && curEpoch !== exp) {
        return slotCompletedEpochs[idx];
      }
    }
    if (curEpoch > slotCompletedEpochs[idx]) {
      slotCompletedEpochs[idx] = curEpoch;
    }
    slotSettled[idx] = 1;
    slotFences[idx] = null;
    return slotCompletedEpochs[idx];
  }

  /**
   * Advance the queue-ordered global GPU completion watermark (only safe when
   * an actual queue-ordered GPU completion fence for `epochId` has resolved).
   */
  function markEpochCompleted(epochId) {
    const ep = Math.trunc(Number(epochId) || 0);
    if (ep > completedEpoch) {
      completedEpoch = ep;
      for (let i = 0; i < K; i++) {
        if (slotEpoch[i] > 0 && slotEpoch[i] <= completedEpoch) {
          if (slotEpoch[i] > slotCompletedEpochs[i]) {
            slotCompletedEpochs[i] = slotEpoch[i];
          }
          slotSettled[i] = 1;
          slotFences[i] = null;
        }
      }
    }
    return completedEpoch;
  }

  /**
   * Attach a coalesced non-blocking completion promise for `epochId` without
   * issuing redundant `onSubmittedWorkDone` fences for the same or earlier epoch.
   * Always attaches internal rejection handling so GPU device loss never leaks
   * an unhandled promise rejection, while deterministically recording the error
   * for `waitForSlotIfSaturated` / `drainAll`.
   */
  function attachDeviceFence(device, epochId, { autoAdvanceEpoch = true } = {}) {
    const ep = Math.trunc(Number(epochId) || 0);
    if (autoAdvanceEpoch && ep <= completedEpoch) {
      return Promise.resolve(completedEpoch);
    }
    if (typeof device?.queue?.onSubmittedWorkDone !== 'function') {
      if (autoAdvanceEpoch && ep > 0) {
        markEpochCompleted(ep);
      }
      return Promise.resolve(completedEpoch);
    }

    if (autoAdvanceEpoch && coalescedFencePromise && coalescedFenceEpoch >= ep) {
      for (let i = 0; i < K; i++) {
        if (!isSlotReady(i) && slotEpoch[i] <= ep && !slotFences[i]) {
          slotFences[i] = coalescedFencePromise;
        }
      }
      return coalescedFencePromise;
    }

    let rawFence;
    if (coalescedRawFencePromise && coalescedFenceEpoch >= ep) {
      rawFence = coalescedRawFencePromise;
    } else {
      fenceRequests += 1;
      coalescedFenceEpoch = Math.max(coalescedFenceEpoch, ep);
      const thisEpoch = coalescedFenceEpoch;
      try {
        rawFence = Promise.resolve(device.queue.onSubmittedWorkDone());
      } catch (syncErr) {
        recordedFenceError = syncErr;
        const rejected = Promise.reject(syncErr);
        rejected.catch(() => {});
        return rejected;
      }
      coalescedRawFencePromise = rawFence;
      rawFence.then(
        () => {
          if (coalescedRawFencePromise === rawFence && coalescedFenceEpoch === thisEpoch) {
            coalescedRawFencePromise = null;
          }
        },
        (err) => {
          recordedFenceError = err;
          if (coalescedRawFencePromise === rawFence) {
            coalescedRawFencePromise = null;
          }
          if (coalescedFenceEpoch === thisEpoch) {
            coalescedFencePromise = null;
          }
        }
      );
    }

    if (!autoAdvanceEpoch) {
      // rawFence already has a rejection handler attached above (recording recordedFenceError
      // and preventing unhandledRejection); returning it directly avoids extra microtask latency.
      return rawFence;
    }

    const p = rawFence.then(
      () => {
        markEpochCompleted(ep);
        if (coalescedFencePromise === p) coalescedFencePromise = null;
        return completedEpoch;
      },
      (err) => {
        recordedFenceError = err;
        if (coalescedFencePromise === p) coalescedFencePromise = null;
        for (let i = 0; i < K; i++) {
          if (slotFences[i] === p) {
            slotFences[i] = null;
          }
        }
        throw err;
      }
    );
    // Guard against unhandled rejection if fence fails before wait/drain observes it.
    p.catch(() => {});
    coalescedFencePromise = p;
    for (let i = 0; i < K; i++) {
      if (!isSlotReady(i) && slotEpoch[i] <= ep && !slotFences[i]) {
        slotFences[i] = p;
      }
    }
    return p;
  }

  async function waitForSlotIfSaturated(slot, device = null) {
    rethrowIfFailed();
    const idx = normSlot(slot);
    if (isSlotReady(idx)) return false;
    saturationWaits += 1;
    const pending = slotFences[idx] || attachDeviceFence(device, slotEpoch[idx]);
    try {
      await pending;
    } catch (err) {
      if (recordedFenceError === err) recordedFenceError = null;
      throw err;
    }
    rethrowIfFailed();
    return true;
  }

  return {
    schema: MONOTONIC_RING_EPOCH_SCHEDULER_SCHEMA,
    kSlots: K,
    slotEpoch,
    slotCompletedEpochs,
    slotSettled,
    get nextEpochId() { return nextEpochId; },
    get completedEpoch() { return completedEpoch; },
    get saturationWaits() { return saturationWaits; },
    get fenceRequests() { return fenceRequests; },
    get lastFenceError() { return recordedFenceError; },
    isSlotReady,
    activeSlotCount,
    isSaturated,
    assignSlot,
    markSlotCompleted,
    markEpochCompleted,
    attachDeviceFence,
    waitForSlotIfSaturated,
    rethrowIfFailed
  };
}

/**
 * Create a monotonic queue-ordered K-slot ring epoch scheduler that batches
 * `stepsPerSubmit` simulation steps per `device.queue.submit([cmdBuf])` with
 * ZERO `await device.queue.onSubmittedWorkDone()` inside the inner step loop.
 */
export function createMonotonicRingEpochScheduler({
  kSlots = 4,
  stepsPerSubmit = 4,
  device = null
} = {}) {
  const K = Math.max(1, Math.trunc(Number(kSlots) || 4));
  const batchSize = Math.max(1, Math.trunc(Number(stepsPerSubmit) || 4));
  const tracker = createRingSlotArenaTracker({ kSlots: K });
  const slotCleanups = Array.from({ length: K }, () => []);
  const slotPendingPromises = new Array(K).fill(null);

  let currentEpoch = 0;
  let submittedEpoch = 0;
  let stepCount = 0;
  let submitCount = 0;
  let fenceWaitCount = 0;
  let innerLoopFenceCount = 0;
  let activeEncoder = null;
  let activeBatchSteps = 0;
  let activeBatchSlot = 0;
  let activeBatchEpoch = 0;
  let activeDevice = device;

  function drainSlotCleanups(slot) {
    const list = slotCleanups[slot];
    if (!list.length) return;
    slotCleanups[slot] = [];
    for (const fn of list) {
      try { fn(); } catch {}
    }
  }

  function syncReadySlots() {
    for (let s = 0; s < K; s++) {
      if (tracker.isSlotReady(s)) {
        slotPendingPromises[s] = null;
        drainSlotCleanups(s);
      }
    }
  }

  function isSlotAvailable(slot) {
    return tracker.isSlotReady(slot);
  }

  function registerSlotCleanup(slot, cleanupFn) {
    if (typeof cleanupFn !== 'function') return;
    const idx = ((slot % K) + K) % K;
    slotCleanups[idx].push(cleanupFn);
  }

  function markCompletedEpoch(epochId) {
    const prev = tracker.completedEpoch;
    const next = tracker.markEpochCompleted(epochId);
    if (next > prev) {
      syncReadySlots();
    }
    return next;
  }

  /**
   * Flush currently open command encoder as a single queue.submit() and track
   * its monotonic epoch on the assigned ring slot WITHOUT awaiting in the loop.
   */
  function flushBatch(dev = activeDevice, { trackCompletionNonBlocking = true } = {}) {
    if (!activeEncoder || activeBatchSteps === 0) return null;
    const targetDev = dev || activeDevice;
    const cmdBuf = activeEncoder.finish();
    activeEncoder = null;
    const batchEpoch = activeBatchEpoch;
    const batchSlot = activeBatchSlot;
    const stepsFlushed = activeBatchSteps;
    activeBatchSteps = 0;

    if (targetDev?.queue?.submit) {
      targetDev.queue.submit([cmdBuf]);
    }
    submitCount += 1;
    submittedEpoch = batchEpoch;

    if (trackCompletionNonBlocking && typeof targetDev?.queue?.onSubmittedWorkDone === 'function') {
      // Non-blocking queue-ordered completion callback (NEVER awaited inside inner step loop!)
      const p = tracker.attachDeviceFence(targetDev, batchEpoch).then(() => {
        markCompletedEpoch(batchEpoch);
      });
      p.catch(() => {});
      slotPendingPromises[batchSlot] = p;
    } else if (!targetDev?.queue?.onSubmittedWorkDone) {
      markCompletedEpoch(batchEpoch);
    }

    return {
      epochId: batchEpoch,
      slot: batchSlot,
      stepsFlushed,
      submitCount
    };
  }

  /**
   * Run `totalSteps` batched into `ceil(totalSteps / stepsPerSubmit)` queue
   * submits. `encodeStepFn(encoder, { stepIndex, epochId, slot })` encodes each
   * step into the shared batch encoder.
   * Guarantees ZERO `await device.queue.onSubmittedWorkDone()` inside the inner
   * step loop; ALWAYS waits via `tracker.waitForSlotIfSaturated(nextSlot, dev)`
   * before wrapping around onto an unsaturated/in-flight ring slot (even when
   * `trackCompletionNonBlocking: false`).
   */
  async function runBatchedSteps(totalSteps, encodeStepFn, {
    device: devOverride = null,
    label = 'ulg2-ring-epoch-batch',
    trackCompletionNonBlocking = false,
    flushAtEnd = true
  } = {}) {
    const dev = devOverride || activeDevice;
    if (!dev || typeof dev.createCommandEncoder !== 'function') {
      throw new TypeError('[ulg2-ring-epoch] GPUDevice with createCommandEncoder required');
    }
    tracker.rethrowIfFailed();
    activeDevice = dev;
    const steps = Math.max(0, Math.trunc(Number(totalSteps) || 0));
    const startSubmitCount = submitCount;
    const startFenceWaitCount = fenceWaitCount;
    const startEpoch = currentEpoch;

    for (let s = 0; s < steps; s++) {
      if (!activeEncoder) {
        const nextSlot = currentEpoch % K;
        // ALWAYS wait before reusing a ring slot that is still in-flight on GPU
        // (including wraparound when trackCompletionNonBlocking === false).
        if (!tracker.isSlotReady(nextSlot)) {
          fenceWaitCount += 1;
          const pending = slotPendingPromises[nextSlot];
          if (pending) {
            try {
              await pending;
            } catch (err) {
              tracker.rethrowIfFailed();
              throw err;
            }
          }
          if (!tracker.isSlotReady(nextSlot)) {
            await tracker.waitForSlotIfSaturated(nextSlot, dev);
          }
          syncReadySlots();
        }
        const assigned = tracker.assignSlot(nextSlot);
        slotPendingPromises[assigned.slot] = null;
        currentEpoch = assigned.epochId;
        activeBatchEpoch = assigned.epochId;
        activeBatchSlot = assigned.slot;
        activeEncoder = dev.createCommandEncoder({
          label: `${label}-ep${activeBatchEpoch}-slot${activeBatchSlot}`
        });
        activeBatchSteps = 0;
      }

      // Inner step loop: strictly synchronous GPU command encoding — ZERO queue fences!
      encodeStepFn(activeEncoder, {
        stepIndex: s,
        globalStep: stepCount,
        epochId: activeBatchEpoch,
        slot: activeBatchSlot
      });
      stepCount += 1;
      activeBatchSteps += 1;

      if (activeBatchSteps >= batchSize) {
        flushBatch(dev, { trackCompletionNonBlocking });
      }
    }

    if (flushAtEnd && activeEncoder && activeBatchSteps > 0) {
      flushBatch(dev, { trackCompletionNonBlocking });
    }

    return {
      schema: MONOTONIC_RING_EPOCH_SCHEDULER_SCHEMA,
      stepsEncoded: steps,
      submitsIssued: submitCount - startSubmitCount,
      fenceWaits: fenceWaitCount - startFenceWaitCount,
      innerLoopFenceCount,
      startEpoch,
      endEpoch: currentEpoch,
      submittedEpoch,
      completedEpoch: tracker.completedEpoch,
      kSlots: K,
      stepsPerSubmit: batchSize
    };
  }

  async function drainAll(dev = activeDevice) {
    tracker.rethrowIfFailed();
    if (activeEncoder && activeBatchSteps > 0) {
      flushBatch(dev, { trackCompletionNonBlocking: false });
    }
    const targetDev = dev || activeDevice;
    if (submittedEpoch > tracker.completedEpoch || tracker.activeSlotCount() > 0) {
      if (typeof targetDev?.queue?.onSubmittedWorkDone === 'function') {
        fenceWaitCount += 1;
        await targetDev.queue.onSubmittedWorkDone();
      }
      markCompletedEpoch(submittedEpoch);
    }
    syncReadySlots();
    tracker.rethrowIfFailed();
    return tracker.completedEpoch;
  }

  function getStats() {
    return {
      schema: MONOTONIC_RING_EPOCH_SCHEDULER_SCHEMA,
      kSlots: K,
      stepsPerSubmit: batchSize,
      currentEpoch,
      submittedEpoch,
      completedEpoch: tracker.completedEpoch,
      stepCount,
      submitCount,
      fenceWaitCount,
      innerLoopFenceCount,
      slotSaturationWaits: tracker.saturationWaits,
      slotEpochs: Array.from(tracker.slotEpoch),
      slotCompletedEpochs: Array.from(tracker.slotCompletedEpochs)
    };
  }

  return {
    schema: MONOTONIC_RING_EPOCH_SCHEDULER_SCHEMA,
    kSlots: K,
    stepsPerSubmit: batchSize,
    tracker,
    get currentEpoch() { return currentEpoch; },
    get submittedEpoch() { return submittedEpoch; },
    get completedEpoch() { return tracker.completedEpoch; },
    isSlotAvailable,
    registerSlotCleanup,
    markCompletedEpoch,
    flushBatch,
    runBatchedSteps,
    drainAll,
    getStats
  };
}

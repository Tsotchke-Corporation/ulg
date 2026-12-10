// Extracted pure leaf module from src/runtime/sph/sphMlsMpmGpuStep.js.

import {
  sphReactionProductEventCompactWgsl
} from '../../../ulg-gpu-abi/src/wgsl.js';
import {
  acquireQueueOrderedPooledBuffer,
  computeBufferBinding,
  createCachedExplicitBindGroup,
  createCachedExplicitComputePipeline,
  releaseQueueOrderedPooledBuffer
} from '../webgpuComputeLayout.js';
import {
  residentProductMassMatchesDevice,
  tagWebGpuBufferDevice
} from './sphGpuDeviceIdentity.js';
import {
  createGpuReadbackTelemetryAccumulator
} from './sphGpuReadbackTelemetry.js';
import {
  SPH_GPU_REACTION_PRODUCT_EVENT_FLOATS
} from './sphGridGpuKernel.js';
import {
  resolveResidentProductMassExactHistory,
  resolveResidentProductMassExactHistoryProvenance
} from './sphReactionGpuSummary.js';
import {
  createResidentProductEventCountControlWords,
  registerResidentProductEventCountAuthority,
  resolveResidentProductEventCountAuthority,
  retireResidentProductEventCountAuthority,
  revokeResidentProductEventCountAuthority,
  SPH_RESIDENT_PRODUCT_EVENT_COUNT_CONTROL_OFFSETS,
  SPH_RESIDENT_PRODUCT_EVENT_COUNT_CONTROL_RECORD_BYTES,
  SPH_RESIDENT_PRODUCT_EVENT_COUNT_CONTROL_STATUS_FAILED
} from './sphResidentProductHistoryGpu.js';

const GPU_BUFFER_USAGE = {
  MAP_READ: globalThis.GPUBufferUsage?.MAP_READ ?? 1,
  COPY_SRC: globalThis.GPUBufferUsage?.COPY_SRC ?? 4,
  COPY_DST: globalThis.GPUBufferUsage?.COPY_DST ?? 8,
  INDIRECT: globalThis.GPUBufferUsage?.INDIRECT ?? 256,
  STORAGE: globalThis.GPUBufferUsage?.STORAGE ?? 128,
  UNIFORM: globalThis.GPUBufferUsage?.UNIFORM ?? 64
};
const GPU_MAP_MODE = {
  READ: globalThis.GPUMapMode?.READ ?? 1
};

export function isSameResidentProductMass(left, right) {
  if (!left || !right) return false;
  if (left === right) return true;
  // Arena-backed handles are immutable logical views.  Two generations may
  // intentionally share one append-only buffer, but their view lifetimes and
  // source-row bounds remain distinct and must not be deduplicated by buffer
  // identity during cleanup.
  if (
    residentProductHistoryArenaHandleRecords.has(left)
    || residentProductHistoryArenaHandleRecords.has(right)
  ) return false;
  return Boolean(left.productEventBuffer && left.productEventBuffer === right.productEventBuffer);
}

export function canMergeResidentProductMassBuffers(device, left, right) {
  return Boolean(
    device?.createBuffer
    && device.queue?.submit
    && residentProductMassMatchesDevice(left, device)
    && residentProductMassMatchesDevice(right, device)
    && left?.productEventBuffer
    && right?.productEventBuffer
    && left.productEventBuffer !== right.productEventBuffer
  );
}

export function residentProductMassSourceRowCounts(handle) {
  const prior = handle?.productEventSourceRowCounts || handle?.mergeSourceProductEventRowCounts;
  if (Array.isArray(prior) && prior.length > 0) return prior.map((value) => Math.max(0, Math.round(Number(value) || 0)));
  return [Math.max(0, Math.round(Number(handle?.productEventRowCount) || 0))];
}

export function residentProductMassSourceByteLengths(handle) {
  const prior = handle?.mergeSourceProductEventBufferByteLengths;
  if (Array.isArray(prior) && prior.length > 0) return prior.map((value) => Math.max(0, Math.round(Number(value) || 0)));
  return [Math.max(0, Math.round(Number(handle?.productEventBufferByteLength) || 0))];
}

export const RESIDENT_PRODUCT_EVENT_COMPACTION_THRESHOLD_BYTES = 262144;

export const RESIDENT_PRODUCT_EVENT_COMPACTION_MIN_GENERATIONS = 16;

const RESIDENT_PRODUCT_HISTORY_ARENA_MIN_CAPACITY_BYTES =
  RESIDENT_PRODUCT_EVENT_COMPACTION_THRESHOLD_BYTES;

const RESIDENT_PRODUCT_HISTORY_ARENA_MAX_SLOTS = 3;

export const RESIDENT_PRODUCT_HISTORY_GPU_COUNT_MIN_CAPACITY_BYTES =
  4 * 1024 * 1024;

export const RESIDENT_PRODUCT_HISTORY_NO_HOST_OBSERVATION_MAX_BYTES =
  128 * 1024 * 1024;

const RESIDENT_PRODUCT_HISTORY_GPU_COUNT_RECORDS_PER_SLOT = 128;

const RESIDENT_PRODUCT_HISTORY_GPU_COUNT_CONTROL_BANK_COUNT = 2;

const RESIDENT_PRODUCT_HISTORY_GPU_COUNT_RECORDS_PER_BANK =
  (
    RESIDENT_PRODUCT_HISTORY_GPU_COUNT_RECORDS_PER_SLOT
    / RESIDENT_PRODUCT_HISTORY_GPU_COUNT_CONTROL_BANK_COUNT
  ) + 1;

const residentProductHistoryArenaPools = new WeakMap();

export const residentProductHistoryArenaHandleRecords = new WeakMap();

export function exactHistoryLayoutKey(layout) {
  return layout ? [layout.schema,layout.format.wordCount,layout.format.quantumExponent,layout.rationalWordCount,
    layout.rowWords].join(':') : null;
}

export function resolveResidentProductExactHistoryLayout(handle, { device } = {}) {
  const record = residentProductHistoryArenaHandleRecords.get(handle);
  if (record?.exactHistoryLayout) {
    if (!residentProductHistoryArenaRecordMatchesHandle(record,handle,device)
        || handle.exactProductHistoryLayout !== record.exactHistoryLayout
        || handle.exactProductHistoryProvenance !== record.exactHistoryProvenance
        || !resolveResidentProductEventCountAuthority(handle,device)) {
      throw new TypeError('Exact history arena requires its original live view and count authority');
    }
    return record.exactHistoryLayout;
  }
  const layout = resolveResidentProductMassExactHistory(handle,{device});
  if (layout) return layout;
  if (handle && 'exactProductHistoryLayout' in handle) throw new TypeError('Exact history requires an original producer or arena owner');
  return null;
}

export function exactHistoryProvenanceForMerge(handle,device) {
  return residentProductHistoryArenaHandleRecords.get(handle)?.exactHistoryProvenance
    ?? resolveResidentProductMassExactHistoryProvenance(handle,{device});
}

export function residentProductHistoryArenaError(message, code, extra = {}) {
  const error = new Error(message);
  error.code = code;
  Object.assign(error, extra);
  return error;
}

export function exactResidentProductHistoryInteger(value, label, { positive = false } = {}) {
  const numeric = value;
  if (
    typeof numeric !== 'number'
    || !Number.isSafeInteger(numeric)
    || numeric < (positive ? 1 : 0)
  ) {
    throw new RangeError(`${label} must be a ${positive ? 'positive' : 'non-negative'} safe integer`);
  }
  return numeric;
}

function nextResidentProductHistoryCapacity(requiredBytes) {
  const required = Math.max(
    RESIDENT_PRODUCT_HISTORY_ARENA_MIN_CAPACITY_BYTES,
    exactResidentProductHistoryInteger(
      requiredBytes,
      'resident product-history required byte length'
    ),
    4
  );
  let capacity = RESIDENT_PRODUCT_HISTORY_ARENA_MIN_CAPACITY_BYTES;
  while (capacity < required) {
    capacity *= 2;
    if (!Number.isSafeInteger(capacity)) {
      throw new RangeError('resident product-history arena capacity is not safely addressable');
    }
  }
  return capacity;
}

function requireResidentProductHistoryCapacity(device, capacityBytes) {
  const limits = [
    Number(device?.limits?.maxBufferSize),
    Number(device?.limits?.maxStorageBufferBindingSize)
  ].filter((value) => Number.isFinite(value) && value > 0);
  const limit = limits.length > 0 ? Math.min(...limits) : Number.MAX_SAFE_INTEGER;
  if (capacityBytes > limit) {
    throw residentProductHistoryArenaError(
      `resident product-history arena requires ${capacityBytes} bytes; device storage limit is ${limit}`,
      'ERR_SPH_PRODUCT_HISTORY_ARENA_CAPACITY',
      { capacityBytes, deviceStorageLimitBytes: limit }
    );
  }
  return capacityBytes;
}

export function residentProductHistoryNoHostObservationCapacity(
  device,
  requiredBytes = RESIDENT_PRODUCT_HISTORY_GPU_COUNT_MIN_CAPACITY_BYTES,
  {
    clampAuthenticatedRequest = false
  } = {}
) {
  const limits = [
    RESIDENT_PRODUCT_HISTORY_NO_HOST_OBSERVATION_MAX_BYTES,
    Number(device?.limits?.maxBufferSize),
    Number(device?.limits?.maxStorageBufferBindingSize)
  ].filter((value) => Number.isFinite(value) && value > 0);
  const hardLimit = Math.min(...limits);
  const requested = Math.max(
    RESIDENT_PRODUCT_HISTORY_GPU_COUNT_MIN_CAPACITY_BYTES,
    exactResidentProductHistoryInteger(
      requiredBytes,
      'resident product-history GPU-count required byte length'
    )
  );
  const required = clampAuthenticatedRequest
    ? Math.min(requested, hardLimit)
    : requested;
  if (required > hardLimit) {
    throw residentProductHistoryArenaError(
      `resident product-history GPU-count arena requires ${required} bytes; no-host ceiling is ${hardLimit}`,
      'ERR_SPH_PRODUCT_HISTORY_NO_HOST_OBSERVATION_CAPACITY',
      { requiredBytes: requested, capacityBytes: hardLimit }
    );
  }
  let capacity = RESIDENT_PRODUCT_HISTORY_ARENA_MIN_CAPACITY_BYTES;
  while (
    capacity < required
  ) {
    capacity *= 2;
  }
  return requireResidentProductHistoryCapacity(device, capacity);
}

function destroyResidentProductHistoryBufferOnce(pool, buffer) {
  if (!buffer || pool.destroyedBuffers.has(buffer)) return false;
  pool.destroyedBuffers.add(buffer);
  try {
    buffer.destroy?.();
  } catch {
    // Device-loss teardown is best effort, but every remaining owned buffer
    // still has to receive its one retirement attempt.
  }
  return true;
}

function quarantineResidentProductHistoryArenaSlot(slot) {
  if (!slot || slot.destroyed) return false;
  for (const record of slot.gpuCountRecords || []) {
    if (record.handle) {
      revokeResidentProductEventCountAuthority(record.handle);
    }
    releaseResidentProductHistoryGpuCountRecord(record);
  }
  slot.destroyed = true;
  slot.leased = false;
  slot.releaseRequested = false;
  slot.currentTailToken = null;
  destroyResidentProductHistoryBufferOnce(slot.pool, slot.buffer);
  for (const controlBuffer of slot.gpuCountControlBuffers || []) {
    destroyResidentProductHistoryBufferOnce(slot.pool, controlBuffer);
  }
  destroyResidentProductHistoryBufferOnce(
    slot.pool,
    slot.gpuCountParamsBuffer
  );
  return true;
}

function destroyResidentProductHistoryCompactionWorkspace(pool) {
  const workspace = pool?.compactionWorkspace;
  if (!workspace || workspace.destroyed) return false;
  workspace.destroyed = true;
  try {
    if (workspace.countReadbackBuffer?.mapState === 'mapped') {
      workspace.countReadbackBuffer.unmap?.();
    }
  } catch {
    // A lost device may have already invalidated the map state.
  }
  destroyResidentProductHistoryBufferOnce(pool, workspace.countBuffer);
  destroyResidentProductHistoryBufferOnce(pool, workspace.countReadbackBuffer);
  destroyResidentProductHistoryBufferOnce(pool, workspace.paramsBuffer);
  return true;
}

function destroyResidentProductHistoryArenaPool(pool) {
  if (!pool || pool.destroyed) return;
  pool.destroyed = true;
  pool.resolveTerminal?.(true);
  for (const slot of pool.slots) {
    quarantineResidentProductHistoryArenaSlot(slot);
  }
  destroyResidentProductHistoryCompactionWorkspace(pool);
}

export function residentProductHistoryArenaPool(device) {
  let pool = residentProductHistoryArenaPools.get(device);
  if (pool) return pool;
  let resolveTerminal = null;
  const terminalPromise = new Promise((resolve) => {
    resolveTerminal = resolve;
  });
  pool = {
    device,
    slots: [],
    compactionWorkspace: null,
    destroyed: false,
    destroyedBuffers: new WeakSet(),
    nextSlotId: 1,
    bufferCreationCount: 0,
    terminalPromise,
    resolveTerminal
  };
  residentProductHistoryArenaPools.set(device, pool);
  if (device?.lost && typeof device.lost.then === 'function') {
    Promise.resolve(device.lost)
      .then(() => destroyResidentProductHistoryArenaPool(pool))
      .catch(() => {}); // A rejected notification is not confirmed device loss.
  }
  return pool;
}

function createResidentProductHistoryArenaBuffer(pool, capacityBytes, slotId) {
  const device = pool.device;
  requireResidentProductHistoryCapacity(device, capacityBytes);
  const buffer = tagWebGpuBufferDevice(device.createBuffer({
    label: `ulg-sph-resident-product-history-arena-${slotId}`,
    size: capacityBytes,
    usage: GPU_BUFFER_USAGE.STORAGE | GPU_BUFFER_USAGE.COPY_SRC | GPU_BUFFER_USAGE.COPY_DST
  }), device);
  pool.bufferCreationCount += 1;
  return buffer;
}

function residentProductHistoryGpuCountSeal(slot, generation) {
  const mixed = (
    Math.imul(slot.slotId >>> 0, 0x9e3779b1)
    ^ Math.imul(slot.leaseSerial >>> 0, 0x85ebca6b)
    ^ Math.imul(generation >>> 0, 0xc2b2ae35)
    ^ 0x50484731
  ) >>> 0;
  return mixed || 1;
}

export function ensureResidentProductHistoryGpuCountRecords(slot, {
  rowCapacity,
  rowStrideFloats
} = {}) {
  const capacity = exactResidentProductHistoryInteger(
    rowCapacity,
    'resident product-history GPU-count row capacity',
    { positive: true }
  );
  const strideFloats = exactResidentProductHistoryInteger(
    rowStrideFloats,
    'resident product-history GPU-count row stride',
    { positive: true }
  );
  if (strideFloats % 4 !== 0) {
    throw new RangeError(
      'resident product-history GPU-count row stride must be vec4 aligned'
    );
  }
  const zeroGeneration = 1;
  const zeroSeal = residentProductHistoryGpuCountSeal(
    slot,
    zeroGeneration
  );
  const zeroControlWords = createResidentProductEventCountControlWords({
    liveRowCount: 0,
    rowCapacity: capacity,
    rowStrideVec4: strideFloats / 4,
    generation: zeroGeneration,
    seal: zeroSeal
  });
  if (!slot.gpuCountControlBuffers) {
    const controlBuffers = [];
    let paramsBuffer = null;
    try {
      for (
        let bankIndex = 0;
        bankIndex < RESIDENT_PRODUCT_HISTORY_GPU_COUNT_CONTROL_BANK_COUNT;
        bankIndex += 1
      ) {
        const controlBuffer = tagWebGpuBufferDevice(
          slot.pool.device.createBuffer({
            label: bankIndex === 0
              ? `ulg-sph-resident-product-history-arena-${slot.slotId}-count-control`
              : `ulg-sph-resident-product-history-arena-${slot.slotId}-count-control-bank-${bankIndex}`,
            size:
              RESIDENT_PRODUCT_HISTORY_GPU_COUNT_RECORDS_PER_BANK
              * SPH_RESIDENT_PRODUCT_EVENT_COUNT_CONTROL_RECORD_BYTES,
            usage:
              GPU_BUFFER_USAGE.STORAGE
              | GPU_BUFFER_USAGE.INDIRECT
              | GPU_BUFFER_USAGE.COPY_SRC
              | GPU_BUFFER_USAGE.COPY_DST
          }),
          slot.pool.device
        );
        controlBuffers.push(controlBuffer);
        slot.pool.bufferCreationCount += 1;
      }
      paramsBuffer = tagWebGpuBufferDevice(
        slot.pool.device.createBuffer({
          label:
            `ulg-sph-resident-product-history-arena-${slot.slotId}-append-params`,
          size: 80,
          usage: GPU_BUFFER_USAGE.UNIFORM | GPU_BUFFER_USAGE.COPY_DST
        }),
        slot.pool.device
      );
      slot.pool.bufferCreationCount += 1;
      const records = controlBuffers.flatMap(
        (controlBuffer, bankIndex) => Array.from(
          {
            length:
              RESIDENT_PRODUCT_HISTORY_GPU_COUNT_RECORDS_PER_BANK - 1
          },
          (_, index) => ({
            bankIndex,
            controlBuffer,
            index: index + 1,
            inUse: false,
            handle: null
          })
        )
      );
      const zeroRecords = controlBuffers.map(
        (controlBuffer, bankIndex) => {
          slot.pool.device.queue.writeBuffer(
            controlBuffer,
            0,
            zeroControlWords
          );
          return Object.freeze({
            bankIndex,
            controlBuffer,
            index: 0,
            offsetBytes: 0,
            generation: zeroGeneration,
            seal: zeroSeal,
            rowCapacity: capacity,
            rowStrideFloats: strideFloats
          });
        }
      );
      // Publish the resource family atomically. A failed bank, params, or
      // initialization write leaves no half-initialized slot to poison retry.
      slot.gpuCountControlBuffers = controlBuffers;
      // Keep the original scalar field as a private compatibility alias for
      // diagnostics that only need to identify the first bounded bank.
      slot.gpuCountControlBuffer = controlBuffers[0];
      slot.gpuCountParamsBuffer = paramsBuffer;
      slot.gpuCountRecords = records;
      slot.gpuCountZeroRecords = zeroRecords;
      slot.gpuCountZeroRecord = zeroRecords[0];
    } catch (error) {
      for (const buffer of [...controlBuffers, paramsBuffer]) {
        destroyResidentProductHistoryBufferOnce(slot.pool, buffer);
      }
      throw error;
    }
    slot.gpuCountNextGeneration = 1;
  } else {
    slot.gpuCountZeroRecords = slot.gpuCountControlBuffers.map(
      (controlBuffer, bankIndex) => {
        slot.pool.device.queue.writeBuffer(
          controlBuffer,
          0,
          zeroControlWords
        );
        return Object.freeze({
          bankIndex,
          controlBuffer,
          index: 0,
          offsetBytes: 0,
          generation: zeroGeneration,
          seal: zeroSeal,
          rowCapacity: capacity,
          rowStrideFloats: strideFloats
        });
      }
    );
    slot.gpuCountZeroRecord = slot.gpuCountZeroRecords[0];
  }
  return slot.gpuCountZeroRecord;
}

export function reserveResidentProductHistoryGpuCountRecord(slot, {
  rowCapacity,
  rowStrideFloats,
  avoidControlBuffer = null
} = {}) {
  ensureResidentProductHistoryGpuCountRecords(slot, {
    rowCapacity,
    rowStrideFloats
  });
  const record = slot.gpuCountRecords.find((candidate) => (
    !candidate.inUse
    && candidate.controlBuffer !== avoidControlBuffer
  ));
  if (!record) {
    throw residentProductHistoryArenaError(
      'resident product-history GPU-count records are backpressured by retained logical views',
      'ERR_SPH_PRODUCT_HISTORY_GPU_COUNT_RECORD_BACKPRESSURE',
      {
        recordCount:
          RESIDENT_PRODUCT_HISTORY_GPU_COUNT_RECORDS_PER_SLOT
      }
    );
  }
  const generation = slot.gpuCountNextGeneration + 1;
  if (!Number.isSafeInteger(generation) || generation > 0xffffffff) {
    throw residentProductHistoryArenaError(
      'resident product-history GPU-count generation exhausted',
      'ERR_SPH_PRODUCT_HISTORY_GPU_COUNT_GENERATION_EXHAUSTED'
    );
  }
  slot.gpuCountNextGeneration = generation;
  record.inUse = true;
  record.handle = null;
  record.offsetBytes =
    record.index * SPH_RESIDENT_PRODUCT_EVENT_COUNT_CONTROL_RECORD_BYTES;
  record.generation = generation;
  record.seal = residentProductHistoryGpuCountSeal(slot, generation);
  record.rowCapacity = rowCapacity;
  record.rowStrideFloats = rowStrideFloats;
  slot.pool.device.queue.writeBuffer(
    record.controlBuffer,
    record.offsetBytes,
    createResidentProductEventCountControlWords({
      status: SPH_RESIDENT_PRODUCT_EVENT_COUNT_CONTROL_STATUS_FAILED,
      liveRowCount: 0,
      rowCapacity,
      rowStrideVec4: rowStrideFloats / 4,
      generation,
      seal: record.seal,
      error: 0xffffffff
    })
  );
  return record;
}

export function releaseResidentProductHistoryGpuCountRecord(record) {
  if (!record || !record.inUse) return false;
  record.inUse = false;
  record.handle = null;
  return true;
}

function beginResidentProductHistoryArenaSlotLease(slot, strideBytes, {
  bufferCreated = false,
  bufferResized = false,
  exactHistoryLayout = null
} = {}) {
  if (!slot || slot.destroyed || slot.leased || slot.pool.destroyed) {
    throw residentProductHistoryArenaError(
      'resident product-history slot cannot begin an invalid lease',
      'ERR_SPH_PRODUCT_HISTORY_ARENA_INVALID_LEASE'
    );
  }
  slot.leased = true;
  slot.leaseSerial += 1;
  slot.strideBytes = strideBytes;
  slot.exactHistoryLayout = exactHistoryLayout;
  slot.viewCount = 0;
  slot.activeBorrowCount = 0;
  slot.activeOperationCount = 0;
  slot.nextViewOrdinal = 0;
  slot.currentTailToken = null;
  slot.releaseRequested = false;
  slot.releasePromise = null;
  slot.lastAcquisitionBufferCreated = bufferCreated;
  slot.lastAcquisitionBufferResized = bufferResized;
  return slot;
}

export function markResidentProductHistoryArenaSlotFree(slot, leaseSerial = slot?.leaseSerial) {
  if (
    !slot
    || slot.destroyed
    || slot.pool.destroyed
    || slot.leaseSerial !== leaseSerial
    || slot.viewCount > 0
    || slot.activeBorrowCount > 0
    || slot.activeOperationCount > 0
  ) return false;
  slot.leased = false;
  slot.strideBytes = 0;
  slot.viewCount = 0;
  slot.activeBorrowCount = 0;
  slot.currentTailToken = null;
  slot.releaseRequested = false;
  slot.releasePromise = null;
  return true;
}

export function releaseResidentProductHistoryArenaSlotOperation(slot, {
  scheduleRelease = true
} = {}) {
  if (!slot || slot.destroyed) return false;
  slot.activeOperationCount = Math.max(0, slot.activeOperationCount - 1);
  if (scheduleRelease && slot.activeOperationCount === 0) {
    scheduleResidentProductHistoryArenaSlotRelease(slot);
  }
  return true;
}

export function scheduleResidentProductHistoryArenaSlotRelease(slot) {
  if (
    !slot
    || slot.destroyed
    || !slot.leased
    || slot.viewCount > 0
    || slot.activeBorrowCount > 0
    || slot.activeOperationCount > 0
  ) {
    return false;
  }
  // Every consumer of this slot has already encoded and submitted its work
  // before releasing its logical view/borrow/operation. Reusing the buffer on
  // this same device queue is ordered after those submissions. If a resize
  // replaces it, GPUBuffer.destroy() defers physical reclamation until prior
  // submitted uses complete, so a CPU queue-completion fence is unnecessary.
  return markResidentProductHistoryArenaSlotFree(slot);
}

export async function acquireResidentProductHistoryArenaSlot(device, {
  requiredBytes,
  strideBytes,
  excludeSlots = [],
  exactHistoryLayout = null
} = {}) {
  const pool = residentProductHistoryArenaPool(device);
  if (pool.destroyed) {
    const error = new Error('resident product-history arena is terminal after device loss');
    error.code = 'ERR_SPH_PRODUCT_HISTORY_ARENA_DEVICE_LOST';
    throw error;
  }
  const excluded = new Set(excludeSlots.filter(Boolean));
  const capacityBytes = requireResidentProductHistoryCapacity(
    device,
    nextResidentProductHistoryCapacity(requiredBytes)
  );
  pool.slots = pool.slots.filter((slot) => !slot.destroyed);
  const reusable = pool.slots
    .filter((slot) => !excluded.has(slot) && !slot.leased)
    .sort((left, right) => left.capacityBytes - right.capacityBytes)
    .find((slot) => slot.capacityBytes >= capacityBytes
      && exactHistoryLayoutKey(slot.exactHistoryLayout) === exactHistoryLayoutKey(exactHistoryLayout));
  if (reusable) {
    return beginResidentProductHistoryArenaSlotLease(reusable, strideBytes, { exactHistoryLayout });
  }

  const resizeable = pool.slots.find(
    (slot) => !excluded.has(slot) && !slot.leased
  );
  if (resizeable) {
    const previousBuffer = resizeable.buffer;
    const replacementBuffer = createResidentProductHistoryArenaBuffer(
      pool,
      capacityBytes,
      resizeable.slotId
    );
    resizeable.buffer = replacementBuffer;
    resizeable.capacityBytes = capacityBytes;
    destroyResidentProductHistoryBufferOnce(pool, previousBuffer);
    return beginResidentProductHistoryArenaSlotLease(resizeable, strideBytes, {
      bufferCreated: true,
      bufferResized: true,
      exactHistoryLayout
    });
  }

  if (pool.slots.length < RESIDENT_PRODUCT_HISTORY_ARENA_MAX_SLOTS) {
    const slotId = pool.nextSlotId++;
    const slot = {
      pool,
      slotId,
      capacityBytes,
      buffer: createResidentProductHistoryArenaBuffer(pool, capacityBytes, slotId),
      leased: false,
      destroyed: false,
      leaseSerial: 0,
      strideBytes: 0,
      viewCount: 0,
      activeBorrowCount: 0,
      activeOperationCount: 0,
      nextViewOrdinal: 0,
      currentTailToken: null,
      releaseRequested: false,
      releasePromise: null,
      gpuCountControlBuffer: null,
      gpuCountControlBuffers: null,
      gpuCountParamsBuffer: null,
      gpuCountRecords: null,
      gpuCountZeroRecord: null,
      gpuCountZeroRecords: null,
      gpuCountNextGeneration: 0,
      lastAcquisitionBufferCreated: false,
      lastAcquisitionBufferResized: false
    };
    pool.slots.push(slot);
    return beginResidentProductHistoryArenaSlotLease(slot, strideBytes, {
      bufferCreated: true,
      exactHistoryLayout
    });
  }

  throw residentProductHistoryArenaError(
    'resident product-history arena is backpressured by three retained logical views',
    'ERR_SPH_PRODUCT_HISTORY_ARENA_BACKPRESSURE',
    { arenaSlotCount: pool.slots.length }
  );
}

export function residentProductHistoryArenaRecordMatchesHandle(record, handle, device = null) {
  return Boolean(
    record
    && !record.released
    && record.slot?.leased
    && !record.slot?.destroyed
    && !record.slot?.pool?.destroyed
    && record.slot.leaseSerial === record.leaseSerial
    && (device == null || record.slot.pool.device === device)
    && handle?.productEventBuffer === record.slot.buffer
    && handle?.productEventRowCount === record.logicalRowCount
    && handle?.productEventBufferByteLength === record.logicalByteLength
    && handle?.productEventStrideFloats === record.strideFloats
    && handle?.productEventStrideBytes === record.strideBytes
  );
}

function retainedProductHistoryArenaRecord(handle, device = null) {
  const record = residentProductHistoryArenaHandleRecords.get(handle) || null;
  return residentProductHistoryArenaRecordMatchesHandle(record, handle, device)
    ? record
    : null;
}

export const residentProductHistoryObservedBoundByDevice = new WeakMap();

export async function observeResidentProductHistoryLiveRowBound(
  device,
  residentProductMass
) {
  const record = retainedProductHistoryArenaRecord(
    residentProductMass,
    device
  );
  const gpuCountRecord = record?.gpuCountRecord;
  const arenaIdentity = describeResidentProductHistoryArenaIdentity(
    device,
    residentProductMass
  );
  if (
    !record
    || !gpuCountRecord?.controlBuffer
    || !Number.isInteger(gpuCountRecord.offsetBytes)
    || !arenaIdentity
  ) {
    return null;
  }
  const prevObserved = residentProductHistoryObservedBoundByDevice.get(device);
  if (
    prevObserved
    && prevObserved.controlBuffer === gpuCountRecord.controlBuffer
    && prevObserved.offsetBytes === gpuCountRecord.offsetBytes
    && Number.isInteger(prevObserved.observedLiveRowCount)
    && Number.isInteger(record.liveRowCountUpperBound)
    && record.liveRowCountUpperBound <= prevObserved.observedLiveRowCount
  ) {
    const exactObserved = prevObserved.observedLiveRowCount;
    const tightened = Math.min(record.liveRowCountUpperBound, Math.max(1, exactObserved));
    return {
      schema: 'peercompute.ulg.sph-product-history-live-bound-observation.v0',
      observedLiveRowCount: exactObserved,
      previousUpperBound: record.liveRowCountUpperBound,
      tightenedUpperBound: tightened,
      arenaRowCapacity: record.logicalRowCount,
      readbackByteLength: 0,
      cacheHit: true,
      arenaIdentity
    };
  }
  let readBuffer = null;
  const isRealDevice = typeof globalThis.GPUDevice === 'function' && device instanceof globalThis.GPUDevice;
  try {
    readBuffer = isRealDevice
      ? acquireQueueOrderedPooledBuffer(device, {
          bucketKey: 'ulg-product-history-live-count-observation',
          label: 'ulg-product-history-live-count-observation',
          size: 4,
          usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ,
          allowMapReadPool: true
        })
      : device.createBuffer({
          label: 'ulg-product-history-live-count-observation',
          size: 4,
          usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ
        });
    const encoder = device.createCommandEncoder({
      label: 'ulg-product-history-live-count-observation'
    });
    encoder.copyBufferToBuffer(
      gpuCountRecord.controlBuffer,
      gpuCountRecord.offsetBytes
        + SPH_RESIDENT_PRODUCT_EVENT_COUNT_CONTROL_OFFSETS.LIVE_ROW_COUNT
          * Uint32Array.BYTES_PER_ELEMENT,
      readBuffer,
      0,
      4
    );
    device.queue.submit([encoder.finish()]);
    await readBuffer.mapAsync(GPUMapMode.READ);
    const observed = new Uint32Array(readBuffer.getMappedRange().slice(0))[0];
    readBuffer.unmap();
    if (!Number.isInteger(observed) || observed > record.logicalRowCount) {
      return null;
    }
    const previousUpperBound = record.liveRowCountUpperBound;
    const tightened = Math.min(
      previousUpperBound,
      Math.max(1, observed)
    );
    record.liveRowCountUpperBound = tightened;
    residentProductHistoryObservedBoundByDevice.set(device, {
      bound: Math.max(1, observed),
      observedLiveRowCount: observed,
      controlBuffer: gpuCountRecord.controlBuffer,
      offsetBytes: gpuCountRecord.offsetBytes
    });
    if (
      residentProductMass
      && !Object.isFrozen(residentProductMass)
      && Number.isInteger(
        residentProductMass.productEventLiveRowCountUpperBound
      )
    ) {
      residentProductMass.productEventLiveRowCountUpperBound = Math.min(
        residentProductMass.productEventLiveRowCountUpperBound,
        tightened
      );
    }
    return {
      schema: 'peercompute.ulg.sph-product-history-live-bound-observation.v0',
      observedLiveRowCount: observed,
      previousUpperBound,
      tightenedUpperBound: tightened,
      arenaRowCapacity: record.logicalRowCount,
      readbackByteLength: 4,
      cacheHit: false,
      arenaIdentity
    };
  } catch {
    return null;
  } finally {
    if (readBuffer) {
      if (isRealDevice) {
        try {
          releaseQueueOrderedPooledBuffer(device, readBuffer, {
            bucketKey: 'ulg-product-history-live-count-observation',
            size: 4,
            usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ,
            allowMapReadPool: true
          });
        } catch {
          try { readBuffer.destroy(); } catch { /* observation is advisory */ }
        }
      } else {
        try { readBuffer.destroy(); } catch { /* observation is advisory */ }
      }
    }
  }
}

export function describeResidentProductHistoryArenaIdentity(
  device,
  residentProductMass
) {
  const record = retainedProductHistoryArenaRecord(
    residentProductMass,
    device
  );
  const gpuCountRecord = record?.gpuCountRecord;
  const authority = resolveResidentProductEventCountAuthority(
    residentProductMass,
    device
  );
  const token = record?.token;
  if (
    !record
    || !gpuCountRecord
    || !authority
    || !token
    || token.slotId !== record.slot?.slotId
    || token.leaseSerial !== record.leaseSerial
    || gpuCountRecord.handle !== residentProductMass
    || authority.controlBuffer !== gpuCountRecord.controlBuffer
    || authority.controlOffsetBytes !== gpuCountRecord.offsetBytes
    || authority.rowCapacity !== record.logicalRowCount
    || authority.rowStrideFloats !== record.strideFloats
    || authority.generation !== gpuCountRecord.generation
    || authority.seal !== gpuCountRecord.seal
  ) return null;
  return Object.freeze({
    schema:
      'peercompute.ulg.sph-resident-product-history-arena-identity.v0',
    status: 'retained-product-history-arena-authenticated',
    slotId: token.slotId,
    leaseSerial: token.leaseSerial,
    viewOrdinal: token.ordinal,
    rowCapacity: record.logicalRowCount,
    bufferByteLength: record.logicalByteLength,
    rowStrideFloats: record.strideFloats,
    countAuthorityGeneration: authority.generation,
    countAuthoritySeal: authority.seal
  });
}

export function requireRetainedProductHistoryArenaRecord(handle, device, role) {
  const knownRecord = residentProductHistoryArenaHandleRecords.get(handle) || null;
  if (!knownRecord) return null;
  const record = retainedProductHistoryArenaRecord(handle, device);
  if (!record) {
    throw residentProductHistoryArenaError(
      `${role} is a stale or unauthenticated resident product-history view`,
      'ERR_SPH_PRODUCT_HISTORY_ARENA_STALE_HANDLE',
      { role }
    );
  }
  return record;
}

export function attachResidentProductHistoryArenaHandle(handle, slot, {
  rowCount,
  byteLength,
  strideFloats,
  strideBytes,
  liveRowCountUpperBound = rowCount,
  sourceRowCounts = [],
  sourceByteLengths = [],
  gpuCountRecord = null,
  exactHistoryLayout = null,
  exactHistoryProvenance = null
} = {}) {
  slot.nextViewOrdinal += 1;
  const token = Object.freeze({
    slotId: slot.slotId,
    leaseSerial: slot.leaseSerial,
    ordinal: slot.nextViewOrdinal
  });
  const record = {
    handle,
    slot,
    token,
    leaseSerial: slot.leaseSerial,
    released: false,
    activeBorrowCount: 0,
    logicalRowCount: exactResidentProductHistoryInteger(rowCount, 'resident product-history row count'),
    logicalByteLength: exactResidentProductHistoryInteger(byteLength, 'resident product-history byte length'),
    strideFloats: exactResidentProductHistoryInteger(strideFloats, 'resident product-history float stride', { positive: true }),
    strideBytes: exactResidentProductHistoryInteger(strideBytes, 'resident product-history byte stride', { positive: true }),
    liveRowCountUpperBound: exactResidentProductHistoryInteger(
      liveRowCountUpperBound,
      'resident product-history live-row upper bound'
    ),
    sourceRowCounts: Object.freeze([...sourceRowCounts]),
    sourceByteLengths: Object.freeze([...sourceByteLengths]),
    gpuCountRecord
  };
  record.exactHistoryLayout = exactHistoryLayout;
  record.exactHistoryProvenance = exactHistoryProvenance;
  if (exactHistoryLayout) Object.defineProperty(handle,'exactProductHistoryLayout',{
    value:exactHistoryLayout,enumerable:true
  });
  if (exactHistoryLayout) Object.defineProperty(handle,'exactProductHistoryProvenance',{
    value:exactHistoryProvenance,enumerable:true
  });
  if (
    record.liveRowCountUpperBound > record.logicalRowCount
    || (
      gpuCountRecord
      && record.logicalRowCount !== gpuCountRecord.rowCapacity
    )
  ) {
    throw residentProductHistoryArenaError(
      'resident product-history live-row upper bound exceeds its logical row capacity',
      'ERR_SPH_PRODUCT_HISTORY_GPU_COUNT_UPPER_BOUND_INVALID'
    );
  }
  if (gpuCountRecord) {
    if (!gpuCountRecord.inUse || gpuCountRecord.handle) {
      throw residentProductHistoryArenaError(
        'resident product-history GPU-count record is not exclusively reserved',
        'ERR_SPH_PRODUCT_HISTORY_GPU_COUNT_RECORD_INVALID'
      );
    }
    gpuCountRecord.handle = handle;
    registerResidentProductEventCountAuthority(handle, {
      device: slot.pool.device,
      controlBuffer: gpuCountRecord.controlBuffer,
      controlOffsetBytes: gpuCountRecord.offsetBytes,
      rowCapacity: gpuCountRecord.rowCapacity,
      rowStrideFloats: gpuCountRecord.rowStrideFloats,
      generation: gpuCountRecord.generation,
      seal: gpuCountRecord.seal,
      zeroTailSealed: true
    });
  }
  slot.viewCount += 1;
  slot.currentTailToken = token;
  residentProductHistoryArenaHandleRecords.set(handle, record);
  Object.defineProperty(handle, '__ulgActiveBorrowCount', {
    configurable: true,
    enumerable: false,
    get() {
      return record.activeBorrowCount;
    },
    set(value) {
      const nextCount = Math.max(0, Math.floor(Number(value) || 0));
      const sameLease = !slot.destroyed
        && !slot.pool.destroyed
        && slot.leaseSerial === record.leaseSerial;
      if (!sameLease) {
        if (nextCount <= record.activeBorrowCount) record.activeBorrowCount = nextCount;
        return;
      }
      if (record.released && nextCount > record.activeBorrowCount) return;
      const delta = nextCount - record.activeBorrowCount;
      record.activeBorrowCount = nextCount;
      slot.activeBorrowCount = Math.max(0, slot.activeBorrowCount + delta);
      if (record.released && record.activeBorrowCount === 0) {
        revokeResidentProductEventCountAuthority(handle);
        releaseResidentProductHistoryGpuCountRecord(record.gpuCountRecord);
      }
      if (slot.activeBorrowCount === 0) {
        scheduleResidentProductHistoryArenaSlotRelease(slot);
      }
    }
  });
  return record;
}

export function releaseResidentProductHistoryArenaHandle(handle) {
  const record = residentProductHistoryArenaHandleRecords.get(handle);
  if (!record || record.released) return;
  record.released = true;
  if (record.activeBorrowCount > 0) {
    retireResidentProductEventCountAuthority(handle);
  } else {
    revokeResidentProductEventCountAuthority(handle);
  }
  const { slot, token, leaseSerial } = record;
  if (record.activeBorrowCount === 0) {
    releaseResidentProductHistoryGpuCountRecord(record.gpuCountRecord);
  }
  if (!slot.destroyed && slot.leaseSerial === leaseSerial) {
    slot.viewCount = Math.max(0, slot.viewCount - 1);
    if (slot.currentTailToken === token) slot.currentTailToken = null;
    return scheduleResidentProductHistoryArenaSlotRelease(slot);
  }
  return null;
}

function residentProductHistoryCompactionWorkspace(device) {
  const pool = residentProductHistoryArenaPool(device);
  if (pool.destroyed) {
    throw residentProductHistoryArenaError(
      'resident product-history compaction workspace is terminal after device loss',
      'ERR_SPH_PRODUCT_HISTORY_ARENA_DEVICE_LOST'
    );
  }
  if (pool.compactionWorkspace) return pool.compactionWorkspace;
  const created = [];
  try {
    const createWorkspaceBuffer = (descriptor) => {
      const buffer = device.createBuffer(descriptor);
      created.push(buffer);
      pool.bufferCreationCount += 1;
      return buffer;
    };
    const workspace = {
      inUse: false,
      destroyed: false,
      countBuffer: createWorkspaceBuffer({
      label: 'ulg-sph-resident-product-history-arena-compact-count',
      size: 4,
      usage: GPU_BUFFER_USAGE.STORAGE | GPU_BUFFER_USAGE.COPY_SRC | GPU_BUFFER_USAGE.COPY_DST
      }),
      countReadbackBuffer: createWorkspaceBuffer({
      label: 'ulg-sph-resident-product-history-arena-compact-count-readback',
      size: 4,
      usage: GPU_BUFFER_USAGE.MAP_READ | GPU_BUFFER_USAGE.COPY_DST
      }),
      paramsBuffer: createWorkspaceBuffer({
      label: 'ulg-sph-resident-product-history-arena-compact-params',
      size: 16,
      usage: GPU_BUFFER_USAGE.UNIFORM | GPU_BUFFER_USAGE.COPY_DST
      })
    };
    pool.compactionWorkspace = workspace;
    return workspace;
  } catch (error) {
    for (const buffer of created) {
      destroyResidentProductHistoryBufferOnce(pool, buffer);
    }
    throw error;
  }
}

export async function compactResidentProductHistoryArenaWebGpu({
  device,
  sourceSlot,
  destinationSlot,
  rowCount,
  strideFloats,
  strideBytes,
  onMapAsync = null
} = {}) {
  const pool = residentProductHistoryArenaPool(device);
  const workspace = residentProductHistoryCompactionWorkspace(device);
  if (workspace.inUse) {
    const error = new Error('resident product-history compaction workspace is already leased');
    error.code = 'ERR_SPH_PRODUCT_HISTORY_COMPACTION_BACKPRESSURE';
    throw error;
  }
  workspace.inUse = true;
  let validationScopePushed = false;
  let readbackMapped = false;
  try {
    if (typeof device.pushErrorScope === 'function' && typeof device.popErrorScope === 'function') {
      device.pushErrorScope('validation');
      validationScopePushed = true;
    }
    const { pipeline, bindGroupLayout } = createCachedExplicitComputePipeline(device, {
      cacheKey: 'ulg-sph-resident-product-event-compact',
      label: 'ulg-sph-resident-product-event-compact',
      code: sphReactionProductEventCompactWgsl,
      entryPoint: 'compact_rows',
      bindings: [
        computeBufferBinding(0, 'read-only-storage'),
        computeBufferBinding(1, 'storage'),
        computeBufferBinding(2, 'storage'),
        computeBufferBinding(3, 'uniform')
      ]
    });
    device.queue.writeBuffer(workspace.countBuffer, 0, new Uint32Array([0]));
    device.queue.writeBuffer(
      workspace.paramsBuffer,
      0,
      new Uint32Array([rowCount, strideFloats / 4, 0, 0])
    );
    const bindGroup = createCachedExplicitBindGroup(device, {
      layout: bindGroupLayout,
      entries: [
        { binding: 0, resource: { buffer: sourceSlot.buffer } },
        { binding: 1, resource: { buffer: destinationSlot.buffer } },
        { binding: 2, resource: { buffer: workspace.countBuffer } },
        { binding: 3, resource: { buffer: workspace.paramsBuffer } }
      ]
    });
    const encoder = device.createCommandEncoder();
    const pass = encoder.beginComputePass();
    pass.setPipeline(pipeline);
    pass.setBindGroup(0, bindGroup);
    pass.dispatchWorkgroups(1);
    pass.end();
    encoder.copyBufferToBuffer(
      workspace.countBuffer,
      0,
      workspace.countReadbackBuffer,
      0,
      4
    );
    device.queue.submit([encoder.finish()]);
    if (validationScopePushed) {
      const validationError = await device.popErrorScope();
      validationScopePushed = false;
      if (validationError) {
        throw residentProductHistoryArenaError(
          `resident product-history compaction validation failed: ${validationError.message || validationError}`,
          'ERR_SPH_PRODUCT_HISTORY_COMPACTION_VALIDATION'
        );
      }
    }
    if (pool.destroyed || sourceSlot.destroyed || destinationSlot.destroyed) {
      throw residentProductHistoryArenaError(
        'resident product-history compaction became terminal after device loss',
        'ERR_SPH_PRODUCT_HISTORY_ARENA_DEVICE_LOST'
      );
    }
    try {
      onMapAsync?.(Uint32Array.BYTES_PER_ELEMENT);
    } catch {
      // Observability must never affect product-history compaction.
    }
    const mapPromise = Promise.resolve(
      workspace.countReadbackBuffer.mapAsync(GPU_MAP_MODE.READ)
    );
    mapPromise.catch(() => {});
    const mapResult = await Promise.race([
      mapPromise.then(() => 'mapped'),
      pool.terminalPromise.then(() => 'terminal')
    ]);
    if (mapResult === 'terminal' || pool.destroyed) {
      throw residentProductHistoryArenaError(
        'resident product-history compaction map was interrupted by device loss',
        'ERR_SPH_PRODUCT_HISTORY_ARENA_DEVICE_LOST'
      );
    }
    readbackMapped = true;
    let liveRowCount;
    try {
      liveRowCount = new Uint32Array(
        workspace.countReadbackBuffer.getMappedRange().slice(0, 4)
      )[0];
    } finally {
      workspace.countReadbackBuffer.unmap();
      readbackMapped = false;
    }
    if (liveRowCount > rowCount) {
      throw new Error('resident product-history compaction returned an impossible live row count');
    }
    return {
      buffer: destinationSlot.buffer,
      rowCount: liveRowCount,
      byteLength: liveRowCount * strideBytes,
      queueCompletionStatus: 'compact-count-map-completed',
      queueCompletionMethod: 'mapAsync(product-history-compact-count)',
      hostCompletionObservationAwaited: true
    };
  } finally {
    if (readbackMapped) {
      try {
        workspace.countReadbackBuffer.unmap();
      } catch {
        // Device loss may already have invalidated the mapped range.
      }
    }
    if (validationScopePushed) {
      try {
        await device.popErrorScope();
      } catch {
        // Preserve the primary encode/device-loss error while balancing scope.
      }
    }
    workspace.inUse = false;
  }
}

export async function compactResidentProductEventBufferWebGpu({
  device,
  sourceBuffer,
  rowCount,
  strideFloats,
  strideBytes
} = {}) {
  if (!(rowCount > 0) || !sourceBuffer) return null;
  const readbackTelemetry = createGpuReadbackTelemetryAccumulator({
    scope: 'resident-product-event-buffer-compaction-webgpu'
  });
  const expectedStrideFloats = SPH_GPU_REACTION_PRODUCT_EVENT_FLOATS;
  const expectedStrideBytes = expectedStrideFloats * Float32Array.BYTES_PER_ELEMENT;
  if (strideFloats !== expectedStrideFloats || strideBytes !== expectedStrideBytes) {
    throw new RangeError(
      `product-event compaction requires the exact current ${expectedStrideFloats}-float/${expectedStrideBytes}-byte row stride`
    );
  }
  const { pipeline, bindGroupLayout } = createCachedExplicitComputePipeline(device, {
    cacheKey: 'ulg-sph-resident-product-event-compact',
    label: 'ulg-sph-resident-product-event-compact',
    code: sphReactionProductEventCompactWgsl,
    entryPoint: 'compact_rows',
    bindings: [
      computeBufferBinding(0, 'read-only-storage'),
      computeBufferBinding(1, 'storage'),
      computeBufferBinding(2, 'storage'),
      computeBufferBinding(3, 'uniform')
    ]
  });
  const scratchBuffer = tagWebGpuBufferDevice(device.createBuffer({
    label: 'ulg-sph-resident-product-event-compact-scratch',
    size: Math.max(strideBytes, rowCount * strideBytes),
    usage: GPU_BUFFER_USAGE.STORAGE | GPU_BUFFER_USAGE.COPY_SRC
  }), device);
  const countBuffer = device.createBuffer({
    label: 'ulg-sph-resident-product-event-compact-count',
    size: 4,
    usage: GPU_BUFFER_USAGE.STORAGE | GPU_BUFFER_USAGE.COPY_SRC
  });
  const countReadbackBuffer = device.createBuffer({
    label: 'ulg-sph-resident-product-event-compact-count-readback',
    size: 4,
    usage: GPU_BUFFER_USAGE.MAP_READ | GPU_BUFFER_USAGE.COPY_DST
  });
  const paramsBuffer = device.createBuffer({
    label: 'ulg-sph-resident-product-event-compact-params',
    size: 16,
    usage: GPU_BUFFER_USAGE.UNIFORM | GPU_BUFFER_USAGE.COPY_DST
  });
  try {
    device.pushErrorScope?.('validation');
    device.queue.writeBuffer(paramsBuffer, 0, new Uint32Array([rowCount, strideFloats / 4, 0, 0]));
    const bindGroup = createCachedExplicitBindGroup(device, {
      layout: bindGroupLayout,
      entries: [
        { binding: 0, resource: { buffer: sourceBuffer } },
        { binding: 1, resource: { buffer: scratchBuffer } },
        { binding: 2, resource: { buffer: countBuffer } },
        { binding: 3, resource: { buffer: paramsBuffer } }
      ]
    });
    const encoder = device.createCommandEncoder();
    const pass = encoder.beginComputePass();
    pass.setPipeline(pipeline);
    pass.setBindGroup(0, bindGroup);
    pass.dispatchWorkgroups(1);
    pass.end();
    encoder.copyBufferToBuffer(countBuffer, 0, countReadbackBuffer, 0, 4);
    device.queue.submit([encoder.finish()]);
    if (device.popErrorScope) {
      const scopeError = await device.popErrorScope();
      if (scopeError) {
        throw new Error(`product-event-compaction-validation:${scopeError.message}`);
      }
    }
    readbackTelemetry.recordMapAsync(Uint32Array.BYTES_PER_ELEMENT);
    await countReadbackBuffer.mapAsync(GPU_MAP_MODE.READ);
    const liveRowCount = new Uint32Array(countReadbackBuffer.getMappedRange().slice(0))[0];
    countReadbackBuffer.unmap();
    const liveByteLength = liveRowCount * strideBytes;
    // Keep at least one (zeroed) row so downstream array<vec4<f32>> bindings stay
    // valid and the handle stays mergeable when every historical event is consumed.
    const allocatedByteLength = Math.max(strideBytes, liveByteLength);
    const compactBuffer = tagWebGpuBufferDevice(device.createBuffer({
      label: 'ulg-sph-resident-product-event-compact-live-rows',
      size: allocatedByteLength,
      usage: GPU_BUFFER_USAGE.STORAGE | GPU_BUFFER_USAGE.COPY_SRC | GPU_BUFFER_USAGE.COPY_DST
    }), device);
    if (liveByteLength > 0) {
      const copyEncoder = device.createCommandEncoder();
      copyEncoder.copyBufferToBuffer(scratchBuffer, 0, compactBuffer, 0, liveByteLength);
      device.queue.submit([copyEncoder.finish()]);
    }
    if (device.queue?.onSubmittedWorkDone) {
      readbackTelemetry.recordHostQueueFence();
      await device.queue.onSubmittedWorkDone();
    }
    return {
      buffer: compactBuffer,
      rowCount: liveRowCount,
      byteLength: allocatedByteLength,
      ...readbackTelemetry.snapshot()
    };
  } finally {
    scratchBuffer.destroy?.();
    countBuffer.destroy?.();
    countReadbackBuffer.destroy?.();
    paramsBuffer.destroy?.();
  }
}

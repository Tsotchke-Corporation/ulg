// Extracted pure leaf module from src/runtime/sph/sphMlsMpmGpuStep.js.

import {
  sphResidentProductHistoryFilteredAppendWgsl
} from '../../../ulg-gpu-abi/src/wgsl.js';
import {
  addResidentBufferLease,
  createResidentBufferLeaseLedger,
  destroyResidentBufferWithLease,
  registerResidentBufferResource,
  residentProductMassResourceKey,
  summarizeResidentBufferLeaseLedger
} from '../residentBufferLease.js';
import {
  computeBufferBinding,
  createCachedExplicitBindGroup,
  createCachedExplicitComputePipeline,
  deferConfirmedSubmittedWorkCleanup
} from '../webgpuComputeLayout.js';
import {
  schroederSpatialReactionPlacementInventoryLineageMatches
} from './schroederSpatialReactionPlacementEpochGpu.js';
import {
  assertSphLegacyMassPathAllowed,
  markSphExactMassHistoryDerivedBuffers
} from './sphGpuBuffers.js';
import {
  residentProductMassMatchesDevice,
  tagResidentProductMassDevice
} from './sphGpuDeviceIdentity.js';
import {
  SPH_GPU_REACTION_PRODUCT_EVENT_FLOATS
} from './sphGridGpuKernel.js';
import {
  acquireResidentProductHistoryArenaSlot,
  attachResidentProductHistoryArenaHandle,
  canMergeResidentProductMassBuffers,
  compactResidentProductHistoryArenaWebGpu,
  ensureResidentProductHistoryGpuCountRecords,
  exactHistoryLayoutKey,
  exactHistoryProvenanceForMerge,
  exactResidentProductHistoryInteger,
  isSameResidentProductMass,
  markResidentProductHistoryArenaSlotFree,
  releaseResidentProductHistoryArenaHandle,
  releaseResidentProductHistoryArenaSlotOperation,
  releaseResidentProductHistoryGpuCountRecord,
  requireRetainedProductHistoryArenaRecord,
  reserveResidentProductHistoryGpuCountRecord,
  RESIDENT_PRODUCT_EVENT_COMPACTION_MIN_GENERATIONS,
  RESIDENT_PRODUCT_EVENT_COMPACTION_THRESHOLD_BYTES,
  RESIDENT_PRODUCT_HISTORY_GPU_COUNT_MIN_CAPACITY_BYTES,
  RESIDENT_PRODUCT_HISTORY_NO_HOST_OBSERVATION_MAX_BYTES,
  residentProductHistoryArenaError,
  residentProductHistoryArenaHandleRecords,
  residentProductHistoryArenaPool,
  residentProductHistoryArenaRecordMatchesHandle,
  residentProductHistoryNoHostObservationCapacity,
  residentProductHistoryObservedBoundByDevice,
  residentProductMassSourceByteLengths,
  residentProductMassSourceRowCounts,
  resolveResidentProductExactHistoryLayout,
  scheduleResidentProductHistoryArenaSlotRelease
} from './sphMlsMpmProductHistoryArena.js';
import {
  mergeResidentGasSpeciesLedgers,
  strictReactionGateIsClassified
} from './sphReactionGpuSummary.js';
import {
  productEventLiveCountCopyDescriptor,
  residentProductEventCountAuthorityRegistered,
  resolveResidentProductEventCountAuthority,
  SPH_RESIDENT_PRODUCT_EVENT_COUNT_CONTROL_RECORD_BYTES,
  validateProductEventLiveCountCopyDescriptor
} from './sphResidentProductHistoryGpu.js';
import {
  computeResidentProductHistoryParallelBlockPlan,
  encodeResidentProductHistoryParallelAppendPass
} from './sphResidentProductHistoryParallelAppendGpu.js';
import {
  createSphExactResidentProductHistoryAppendWgsl
} from './sphRetiredExactStubs.js';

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

function residentProductMassMergeBuffer(handle, device) {
  const exactLayout = resolveResidentProductExactHistoryLayout(handle,{device});
  // Do not invoke an accessor that can conceal an exact buffer for the first
  // check and expose it to a later copy. Preserve the original handle itself
  // for private count/arena ownership and borrowing.
  let object = handle;
  while (object != null) {
    const descriptor = Object.getOwnPropertyDescriptor(object, 'productEventBuffer');
    if (descriptor) {
      if (!Object.hasOwn(descriptor, 'value')) {
        throw new TypeError('Resident product history merge requires a data productEventBuffer property');
      }
      if (!exactLayout) assertSphLegacyMassPathAllowed({ productEventBuffer: descriptor.value }, 'Resident product history merge');
      return descriptor.value;
    }
    object = Object.getPrototypeOf(object);
  }
  return undefined;
}

function residentProductMassMergeSourceDescriptor(handle, role, buffer) {
  if (!buffer) {
    throw new TypeError(`${role} requires a retained product-event buffer`);
  }
  const rowCount = exactResidentProductHistoryInteger(
    handle.productEventRowCount ?? 0,
    `${role} product-event row count`
  );
  const strideFloats = exactResidentProductHistoryInteger(
    handle.productEventStrideFloats,
    `${role} product-event float stride`,
    { positive: true }
  );
  const strideBytes = exactResidentProductHistoryInteger(
    handle.productEventStrideBytes,
    `${role} product-event byte stride`,
    { positive: true }
  );
  if (strideBytes % 4 !== 0 || strideBytes !== strideFloats * Float32Array.BYTES_PER_ELEMENT) {
    throw new RangeError(`${role} product-event stride must be positive and four-byte aligned`);
  }
  const declaredByteLength = exactResidentProductHistoryInteger(
    handle.productEventBufferByteLength ?? 0,
    `${role} product-event declared byte length`
  );
  const logicalByteLength = rowCount * strideBytes;
  if (!Number.isSafeInteger(logicalByteLength) || logicalByteLength > declaredByteLength) {
    throw new RangeError(`${role} product-event logical byte length exceeds its declaration`);
  }
  const bufferSize = Number(buffer.size);
  if (Number.isFinite(bufferSize) && bufferSize >= 0 && logicalByteLength > bufferSize) {
    throw new RangeError(`${role} product-event logical byte length exceeds GPUBuffer.size`);
  }
  const bufferUsage = Number(buffer.usage);
  if (
    Number.isFinite(bufferUsage)
    && bufferUsage >= 0
    && (bufferUsage & GPU_BUFFER_USAGE.COPY_SRC) === 0
  ) {
    throw new RangeError(`${role} product-event buffer is missing COPY_SRC usage`);
  }
  if (buffer.destroyed === true) {
    throw residentProductHistoryArenaError(
      `${role} product-event buffer is already destroyed`,
      'ERR_SPH_PRODUCT_HISTORY_SOURCE_DESTROYED',
      { role }
    );
  }
  return {
    handle,
    buffer,
    role,
    rowCount,
    strideFloats,
    strideBytes,
    declaredByteLength,
    logicalByteLength
  };
}

function beginResidentProductMassHandleBorrow(handle, role) {
  if (!handle || !Object.hasOwn(handle, '__ulgActiveBorrowCount')) return () => false;
  const previousCount = Math.max(0, Math.floor(Number(handle.__ulgActiveBorrowCount) || 0));
  handle.__ulgActiveBorrowCount = previousCount + 1;
  if (Number(handle.__ulgActiveBorrowCount) !== previousCount + 1) {
    throw residentProductHistoryArenaError(
      `${role} rejected a resident product-history source borrow`,
      'ERR_SPH_PRODUCT_HISTORY_SOURCE_BORROW_REJECTED',
      { role }
    );
  }
  let released = false;
  return () => {
    if (released) return false;
    released = true;
    handle.__ulgActiveBorrowCount = Math.max(
      0,
      (Number(handle.__ulgActiveBorrowCount) || 0) - 1
    );
    return true;
  };
}

export function acquireResidentProductHistoryRead(handle, { device } = {}) {
  const buffer = residentProductMassMergeBuffer(handle, device);
  const descriptor = productEventLiveCountCopyDescriptor(handle, device);
  if (!descriptor || !buffer || !Object.hasOwn(handle, '__ulgActiveBorrowCount')) {
    throw new TypeError('Product history requires its original counted and borrowable owner');
  }
  const drop = beginResidentProductMassHandleBorrow(handle, 'private ledger history consumer');
  let live = true;
  return Object.freeze({ buffer, descriptor,
    validate() {
      if (!live || residentProductMassMergeBuffer(handle, device) !== buffer
        || !validateProductEventLiveCountCopyDescriptor(descriptor, { handle, device })) {
        throw new TypeError('Product history source changed or retired');
      }
      return true;
    },
    release() { if (!live) return false; live = false; return drop(); }
  });
}

export function acquireResidentProductExactHistoryRead(handle, { device, identityBuffer = null } = {}) {
  const layout = resolveResidentProductExactHistoryLayout(handle, { device });
  if (!layout) throw new TypeError('Exact history consumption requires its original owner');
  const buffer = residentProductMassMergeBuffer(handle, device);
  const descriptor = productEventLiveCountCopyDescriptor(handle, device);
  const provenance = exactHistoryProvenanceForMerge(handle, device);
  if (!descriptor || descriptor.rowStrideFloats !== layout.rowWords
      || descriptor.rowCapacity * layout.rowBytes > buffer.size
      || (identityBuffer && !schroederSpatialReactionPlacementInventoryLineageMatches(provenance?.lineage, identityBuffer))
      || !Object.hasOwn(handle, '__ulgActiveBorrowCount')) {
    throw new TypeError('Exact history consumption requires its complete count, storage and borrow owner');
  }
  const drop = beginResidentProductMassHandleBorrow(handle, 'exact history consumer');
  let released = false;
  const validate = () => {
    if (released || resolveResidentProductExactHistoryLayout(handle, { device }) !== layout
        || residentProductMassMergeBuffer(handle, device) !== buffer
        || exactHistoryProvenanceForMerge(handle, device) !== provenance
        || resolveResidentProductEventCountAuthority(handle, device) !== descriptor.authority) {
      throw new TypeError('Exact history source changed or retired during consumption');
    }
    return true;
  };
  return Object.freeze({ layout, buffer, descriptor, validate,
    async markDerivedBuffers(buffers) {
      validate(); await markSphExactMassHistoryDerivedBuffers(handle, buffers, { device }); validate();
    },
    release() { if (released) return false; released = true; return drop(); }
  });
}

function residentProductHistoryAppendParams({
  sourceARowCount,
  sourceBRowCount,
  rowCapacity,
  rowStrideVec4,
  reuseParentPrefix,
  sourceAUsesParentCount,
  parentGeneration,
  parentSeal,
  parentRowCapacity,
  parentRowStrideVec4,
  nextGeneration,
  nextSeal,
  emittedAuthority = null,
  emittedSourceKind = 1
} = {}) {
  const data = new ArrayBuffer(emittedAuthority ? 80 : 48);
  const view = new DataView(data);
  view.setUint32(0, sourceARowCount, true);
  view.setUint32(4, sourceBRowCount, true);
  view.setUint32(8, rowCapacity, true);
  view.setUint32(12, rowStrideVec4, true);
  view.setUint32(16, reuseParentPrefix ? 1 : 0, true);
  view.setUint32(20, sourceAUsesParentCount ? 1 : 0, true);
  view.setUint32(24, parentGeneration, true);
  view.setUint32(28, parentSeal, true);
  view.setUint32(32, nextGeneration, true);
  view.setUint32(36, nextSeal, true);
  view.setUint32(40, parentRowCapacity, true);
  view.setUint32(44, parentRowStrideVec4, true);
  if (emittedAuthority) {
    view.setUint32(48,emittedAuthority.generation,true);
    view.setUint32(52,emittedAuthority.seal,true);
    view.setUint32(56,emittedAuthority.rowCapacity,true);
    view.setUint32(60,emittedAuthority.rowStrideFloats/4,true);
    view.setUint32(64,emittedSourceKind,true);
  }
  return new Uint8Array(data);
}

function submitResidentProductHistoryFilteredAppend({
  device,
  slot,
  parentAuthority,
  nextRecord,
  sourceABuffer,
  sourceARowCount,
  sourceBBuffer,
  sourceBRowCount,
  rowCapacity,
  rowStrideFloats,
  reuseParentPrefix = false,
  sourceAUsesParentCount = false,
  clearDestination = false,
  exactHistoryLayout = null,
  emittedAuthority = null,
  emittedSourceKind = 1
} = {}) {
  if (
    !slot?.gpuCountControlBuffers?.length
    || !slot?.gpuCountParamsBuffer
    || !parentAuthority
    || !nextRecord?.inUse
    || !nextRecord.controlBuffer
    || nextRecord.controlBuffer === parentAuthority.controlBuffer
  ) {
    throw residentProductHistoryArenaError(
      'resident product-history filtered append lacks exact control resources',
      'ERR_SPH_PRODUCT_HISTORY_GPU_COUNT_APPEND_RESOURCES'
    );
  }
  const strideVec4 = rowStrideFloats / 4;
  device.queue.writeBuffer(
    slot.gpuCountParamsBuffer,
    0,
    residentProductHistoryAppendParams({
      sourceARowCount,
      sourceBRowCount,
      rowCapacity,
      rowStrideVec4: strideVec4,
      reuseParentPrefix,
      sourceAUsesParentCount,
      parentGeneration: parentAuthority.generation,
      parentSeal: parentAuthority.seal,
      parentRowCapacity: parentAuthority.rowCapacity,
      parentRowStrideVec4: parentAuthority.rowStrideFloats / 4,
      nextGeneration: nextRecord.generation,
      nextSeal: nextRecord.seal,
      emittedAuthority,
      emittedSourceKind
    })
  );
  const isNativeWebGpuDevice = typeof globalThis.GPUDevice !== 'undefined'
    && device instanceof globalThis.GPUDevice;
  const parallelPlan = isNativeWebGpuDevice
    ? computeResidentProductHistoryParallelBlockPlan({
        sourceARowCount,
        sourceBRowCount,
        sourceAUsesParentCount,
        parentRowCapacity: parentAuthority.rowCapacity,
        emittedRowCapacity: emittedAuthority?.rowCapacity ?? 0,
        exactHistoryLayout,
        emittedSourceKind,
        maxWorkgroupsPerDimension: device?.limits?.maxComputeWorkgroupsPerDimension
      })
    : null;
  const encoder = device.createCommandEncoder();
  if (clearDestination) {
    encoder.clearBuffer(slot.buffer, 0, slot.capacityBytes);
  }
  if (parallelPlan?.eligible) {
    encodeResidentProductHistoryParallelAppendPass({
      device,
      encoder,
      historyBuffer: slot.buffer,
      sourceABuffer,
      sourceBBuffer,
      parentControlBuffer: parentAuthority.controlBuffer,
      parentControlOffsetBytes: parentAuthority.controlOffsetBytes,
      nextControlBuffer: nextRecord.controlBuffer,
      nextControlOffsetBytes: nextRecord.offsetBytes,
      paramsBuffer: slot.gpuCountParamsBuffer,
      emittedControlBuffer: exactHistoryLayout ? emittedAuthority.controlBuffer : null,
      emittedControlOffsetBytes: exactHistoryLayout ? emittedAuthority.controlOffsetBytes : 0,
      exactHistoryLayout,
      totalBlocks: parallelPlan.totalBlocks
    });
  } else {
    const { pipeline, bindGroupLayout } = createCachedExplicitComputePipeline(
      device,
      {
        cacheKey: 'ulg-sph-resident-product-history-filtered-append-v2'+(exactHistoryLayout?':exact:'+exactHistoryLayoutKey(exactHistoryLayout):''),
        label: 'ulg-sph-resident-product-history-filtered-append',
        code: exactHistoryLayout ? createSphExactResidentProductHistoryAppendWgsl(exactHistoryLayout) : sphResidentProductHistoryFilteredAppendWgsl,
        entryPoint: 'append_filtered_sources',
        bindings: [
          computeBufferBinding(0, 'storage'),
          computeBufferBinding(1, 'read-only-storage'),
          computeBufferBinding(2, 'read-only-storage'),
          computeBufferBinding(3, 'read-only-storage'),
          computeBufferBinding(4, 'storage'),
          computeBufferBinding(5, 'uniform'),
          ...(exactHistoryLayout ? [computeBufferBinding(6,'read-only-storage')] : [])
        ]
      }
    );
    const bindGroup = createCachedExplicitBindGroup(device, {
      label: 'ulg-sph-resident-product-history-filtered-append-bg',
      layout: bindGroupLayout,
      entries: [
        { binding: 0, resource: { buffer: slot.buffer } },
        { binding: 1, resource: { buffer: sourceABuffer } },
        { binding: 2, resource: { buffer: sourceBBuffer } },
        {
          binding: 3,
          resource: {
            buffer: parentAuthority.controlBuffer,
            offset: parentAuthority.controlOffsetBytes,
            size: SPH_RESIDENT_PRODUCT_EVENT_COUNT_CONTROL_RECORD_BYTES
          }
        },
        {
          binding: 4,
          resource: {
            buffer: nextRecord.controlBuffer,
            offset: nextRecord.offsetBytes,
            size: SPH_RESIDENT_PRODUCT_EVENT_COUNT_CONTROL_RECORD_BYTES
          }
        },
        { binding: 5, resource: { buffer: slot.gpuCountParamsBuffer } },
        ...(exactHistoryLayout ? [{ binding:6,resource:{buffer:emittedAuthority.controlBuffer,
          offset:emittedAuthority.controlOffsetBytes,size:SPH_RESIDENT_PRODUCT_EVENT_COUNT_CONTROL_RECORD_BYTES}}] : [])
      ]
    });
    const pass = encoder.beginComputePass();
    pass.setPipeline(pipeline);
    pass.setBindGroup(0, bindGroup);
    pass.dispatchWorkgroups(1);
    pass.end();
  }
  device.queue.submit([encoder.finish()]);
  return {
    queueCompletionStatus: 'queue-submitted-same-device-ordering',
    queueCompletionMethod: 'queue.submit-same-queue-ordering',
    sourceAppendPassCount:
      (sourceARowCount > 0 || sourceAUsesParentCount ? 1 : 0)
      + (sourceBRowCount > 0 ? 1 : 0),
    destinationCleared: clearDestination === true
  };
}

const residentProductG2pHistoryPublications = new WeakMap();

const residentProductVaporHistoryPublications = new WeakMap();

export function resolveResidentProductG2pHistoryPublication(handle, { device, g2pResult, inputResidentProductMass } = {}) {
  const origin = residentProductG2pHistoryPublications.get(handle);
  if (!origin || origin.device !== device || origin.g2pResult !== g2pResult
      || origin.inputResidentProductMass !== inputResidentProductMass
      || resolveResidentProductExactHistoryLayout(handle, { device }) !== origin.layout
      || exactHistoryProvenanceForMerge(handle, device) !== origin.provenance) {
    throw new TypeError('History motion publication requires its original G2P producer and arena owner');
  }
  return origin;
}

export async function publishResidentProductG2pHistoryWebGpuRecord(ctx, { device, g2pResult,
  sphParticleUpload, inputResidentProductMass } = {}) {
  const capture = ctx.acquireMlsMpmG2pExactMassCapture(g2pResult, { device, sphParticleUpload });
  return publishResidentProductUpdatedHistoryWebGpu({ device, capture, publicationKind: 'g2p',
    origins: residentProductG2pHistoryPublications, origin: { g2pResult },
    resolveHistory() {
      const history = capture.history;
      if (!history || history.sourceHandle !== inputResidentProductMass) {
        throw new TypeError('History motion publication must consume G2P for its exact original input history');
      }
      return history;
    } });
}

export function resolveResidentProductVaporHistoryPublicationRecord(ctx, handle, { device, producerRead,
  inputResidentProductMass } = {}) {
  const producer = ctx.resolveSphSpatialVaporAerosolProducerRead(producerRead, { device });
  const origin = residentProductVaporHistoryPublications.get(handle);
  if (!origin || origin.device !== device || origin.producer !== producer
      || origin.inputResidentProductMass !== inputResidentProductMass
      || producer.sourceHistory !== inputResidentProductMass
      || resolveResidentProductExactHistoryLayout(handle, { device }) !== origin.layout
      || exactHistoryProvenanceForMerge(handle, device) !== origin.provenance) {
    throw new TypeError('History exchange publication requires its original producer and arena owner');
  }
  return origin;
}

export async function publishResidentProductVaporHistoryWebGpuRecord(ctx, { device, producerRead,
  inputResidentProductMass } = {}) {
  const held = ctx.forkSphSpatialVaporAerosolProducerRead(producerRead, { device });
  let historyRead = null;
  const capture = {
    validate() { return ctx.resolveSphSpatialVaporAerosolProducerRead(held, { device }); },
    release() { historyRead?.release(); ctx.releaseSphSpatialVaporAerosolProducerRead(held); }
  };
  return publishResidentProductUpdatedHistoryWebGpu({ device, capture, publicationKind: 'vapor-exchange',
    origins: residentProductVaporHistoryPublications, origin: { producer: capture.validate() },
    resolveHistory() {
      const producer = capture.validate();
      if (!inputResidentProductMass || producer.sourceHistory !== inputResidentProductMass) {
        throw new TypeError('History exchange publication requires the complete original input history');
      }
      historyRead = acquireResidentProductExactHistoryRead(inputResidentProductMass, { device });
      if (producer.endpoints.historyLayout !== historyRead.layout
          || producer.endpoints.historyBuffer?.size !== historyRead.descriptor.rowCapacity * historyRead.layout.rowBytes) {
        throw new TypeError('History exchange output must cover the complete original history');
      }
      return { sourceHandle: inputResidentProductMass, source: historyRead,
        layout: historyRead.layout, descriptor: historyRead.descriptor, buffer: producer.endpoints.historyBuffer };
    } });
}

async function publishResidentProductUpdatedHistoryWebGpu({ device, capture, resolveHistory,
  publicationKind, origins, origin }) {
  let slot = null, countRecord = null, operationHeld = false, submitted = false, published = false;
  let resolveCleanup;
  const cleanupCompletion = new Promise(resolve => { resolveCleanup = resolve; });
  try {
    const history = resolveHistory();
    const source = history.sourceHandle, layout = history.layout, descriptor = history.descriptor;
    const sourceRecord = requireRetainedProductHistoryArenaRecord(source, device, `${publicationKind} history source`);
    const provenance = exactHistoryProvenanceForMerge(source, device);
    const validate = () => {
      capture.validate(); history.source.validate();
      if (exactHistoryProvenanceForMerge(source, device) !== provenance
          || resolveResidentProductExactHistoryLayout(source, { device }) !== layout) {
        throw new TypeError('Updated history lineage changed during publication');
      }
    };
    validate();
    slot = await acquireResidentProductHistoryArenaSlot(device, {
      requiredBytes: descriptor.rowCapacity * layout.rowBytes, strideBytes: layout.rowBytes,
      excludeSlots: sourceRecord ? [sourceRecord.slot] : [], exactHistoryLayout: layout });
    slot.activeOperationCount++; operationHeld = true;
    validate();
    await history.source.markDerivedBuffers([slot.buffer]); validate();
    const rowCapacity = slot.capacityBytes / layout.rowBytes;
    countRecord = reserveResidentProductHistoryGpuCountRecord(slot, {
      rowCapacity, rowStrideFloats: layout.rowWords, avoidControlBuffer: descriptor.controlBuffer });
    validate();
    submitted = true; // A throwing submit may already have queued the copy.
    submitResidentProductHistoryFilteredAppend({ device, slot, parentAuthority: descriptor,
      nextRecord: countRecord, sourceABuffer: history.buffer, sourceARowCount: descriptor.rowCapacity,
      sourceBBuffer: history.buffer, sourceBRowCount: 0, rowCapacity, rowStrideFloats: layout.rowWords,
      sourceAUsesParentCount: true, clearDestination: true, exactHistoryLayout: layout,
      emittedAuthority: descriptor, emittedSourceKind: 0 });
    validate();
    const sourceRowCounts = sourceRecord?.sourceRowCounts ?? residentProductMassSourceRowCounts(source);
    const sourceByteLengths = sourceRecord?.sourceByteLengths ?? residentProductMassSourceByteLengths(source);
    const liveBound = Math.min(sourceRecord?.liveRowCountUpperBound ?? descriptor.rowCapacity, rowCapacity);
    // Preserve only enumerable data properties; never invoke caller-added
    // accessors while constructing a successor from the authentic source.
    const metadata = Object.fromEntries(Object.entries(Object.getOwnPropertyDescriptors(source))
      .filter(([, d]) => d.enumerable && Object.hasOwn(d, 'value')).map(([key, d]) => [key, d.value]));
    let destroyed = false;
    const handle = tagResidentProductMassDevice({ ...metadata,
      status: `resident-product-mass-${publicationKind}-updated-gpu-resident`,
      source: `original-${publicationKind}-history-arena-publication`,
      productEventBuffer: slot.buffer, productEventBufferRetained: true,
      productEventBufferByteLength: slot.capacityBytes, productEventBufferCapacityByteLength: slot.capacityBytes,
      productEventRowCount: rowCapacity, productEventLiveRowCountUpperBound: liveBound,
      productEventStrideFloats: layout.rowWords, productEventStrideBytes: layout.rowBytes,
      productEventActiveEventCount: null,
      productEventHistoryArenaSlotId: slot.slotId, productEventHistoryArenaCapacityByteLength: slot.capacityBytes,
      productEventHistoryArenaSlotCount: slot.pool.slots.filter(value => !value.destroyed).length,
      productEventHistoryArenaStatus: 'resident-product-history-arena-gpu-commit-pending',
      productEventGpuCommitStatus: 'gpu-conditioned-publication-commit-pending',
      productEventGpuFilteredAppend: true, productEventGpuFilteredAppendPassCount: 1,
      productEventGpuFilteredAppendDestinationCleared: true,
      productEventHistoryArenaWarmReuse: false,
      productEventMergeQueueCompletionStatus: 'queue-submitted-same-device-ordering',
      productEventMergeQueueCompletionMethod: 'queue.submit-same-queue-ordering',
      productEventMergeHostFenceAwaited: false,
      destroyResidentProductMassBuffers() {
        if (destroyed) return false; destroyed = true;
        return releaseResidentProductHistoryArenaHandle(handle);
      }
    }, device);
    attachResidentProductHistoryArenaHandle(handle, slot, { rowCount: rowCapacity, byteLength: slot.capacityBytes,
      strideFloats: layout.rowWords, strideBytes: layout.rowBytes, liveRowCountUpperBound: liveBound,
      sourceRowCounts, sourceByteLengths, gpuCountRecord: countRecord,
      exactHistoryLayout: layout, exactHistoryProvenance: provenance });
    published = true;
    origins.set(handle, Object.freeze({ device, ...origin,
      inputResidentProductMass: source, layout, provenance, cleanupCompletion }));
    return handle;
  } catch (error) {
    Object.defineProperty(error, 'exactHistoryPublicationCleanupCompletion', { value: cleanupCompletion, configurable: true });
    throw error;
  } finally {
    if (!published && countRecord) releaseResidentProductHistoryGpuCountRecord(countRecord);
    if (operationHeld) releaseResidentProductHistoryArenaSlotOperation(slot);
    const cleanup = () => { capture.release(); resolveCleanup(true); };
    if (submitted) void deferConfirmedSubmittedWorkCleanup(device, cleanup).catch(() => {});
    else cleanup();
  }
}

const postMechanicsHistoryMergeCaptures = new WeakMap();

export function resolveResidentProductMassMergeSourceCapture(result, token) {
  const record = postMechanicsHistoryMergeCaptures.get(token);
  if (!record || record.result !== result) throw new Error('Unknown exact product-history merge capture');
  for (const source of record.sources) {
    if (Object.entries(source.snapshot).some(([key, value]) => source.handle?.[key] !== value)) {
      throw new Error('Captured product-history merge source was changed');
    }
  }
  if ((result?.productEventBuffer ?? null) !== record.outputBuffer
      || (record.productCountDescriptor && !validateProductEventLiveCountCopyDescriptor(
        record.productCountDescriptor, { handle: result, device: record.device }))) {
    throw new Error('Captured product-history merge result was changed or retired');
  }
  return record;
}

export async function mergeResidentProductMassBuffersWebGpu(options = {}) {
  const token = options.postMechanicsSourceCapture ?? null;
  if (!token) return mergeResidentProductMassBuffersWebGpuImpl(options);
  if (postMechanicsHistoryMergeCaptures.has(token)) throw new Error('Product-history capture cannot replay');
  postMechanicsHistoryMergeCaptures.set(token, null);
  const { device, inputResidentProductMass = null, emittedResidentProductMass = null } = options;
  const sources = Object.freeze([inputResidentProductMass, emittedResidentProductMass].map(
    (handle) => Object.freeze({ handle, snapshot: Object.freeze(Object.fromEntries([
      'productEventBuffer', 'productEventBufferByteLength', 'productEventRowCount',
      'productEventStrideFloats', 'productEventStrideBytes', 'reactionPlacementRolledBack',
      'reactionPlacementTransactionOutcome'
    ].map((key) => [key, key === 'productEventBuffer'
      ? residentProductMassMergeBuffer(handle,device) : handle?.[key]]))) })));
  const singleSource = inputResidentProductMass || emittedResidentProductMass;
  const copyRawSource = Boolean(singleSource && (!inputResidentProductMass || !emittedResidentProductMass)
    && !residentProductHistoryArenaHandleRecords.has(singleSource));
  const result = await mergeResidentProductMassBuffersWebGpuImpl({ ...options,
    forceCapturedSourceCopy: copyRawSource, allowHostCompactionObservation: false });
  let productCountDescriptor = null;
  let releaseBorrow;
  try {
    productCountDescriptor = result ? productEventLiveCountCopyDescriptor(result, device) : null;
    if (result && !productCountDescriptor) throw new Error('Captured history requires a complete GPU-counted result');
    releaseBorrow = beginResidentProductMassHandleBorrow(result, 'captured-current-closure');
  } catch (error) {
    if (result && result !== inputResidentProductMass && result !== emittedResidentProductMass) {
      releaseResidentProductHistoryArenaHandle(result);
    }
    throw error;
  }
  let held = true;
  const record = Object.freeze({ device, result, sources, inputResidentProductMass, emittedResidentProductMass,
    outputBuffer: result?.productEventBuffer ?? null, productCountDescriptor,
    release() { if (!held) return false; held = false; releaseBorrow(); return true; },
    retireOwnedOutput() {
      // Only a newly created arena view belongs to this merger. An exact
      // carried/emitted source returned unchanged remains its prior owner's.
      if (!result || result === inputResidentProductMass || result === emittedResidentProductMass) return false;
      return releaseResidentProductHistoryArenaHandle(result);
    } });
  postMechanicsHistoryMergeCaptures.set(token, record);
  try { resolveResidentProductMassMergeSourceCapture(result, token); }
  catch (error) { record.release(); record.retireOwnedOutput(); throw error; }
  return result;
}

async function mergeResidentProductMassBuffersWebGpuImpl({
  device,
  inputResidentProductMass = null,
  emittedResidentProductMass = null,
  readbackTelemetryAccumulator = null,
  allowHostCompactionObservation = true,
  forceCapturedSourceCopy = false
} = {}) {
  const exactLayouts = [inputResidentProductMass,emittedResidentProductMass].map(handle =>
    resolveResidentProductExactHistoryLayout(handle,{device}));
  const exactHistoryLayout = exactLayouts.find(Boolean) ?? null;
  const exactHistorySource = exactLayouts[0] ? inputResidentProductMass : emittedResidentProductMass;
  let exactHistoryProvenance = null;
  if (exactHistoryLayout) {
    if ([inputResidentProductMass,emittedResidentProductMass].some((handle,i)=>handle
      && exactHistoryLayoutKey(exactLayouts[i]) !== exactHistoryLayoutKey(exactHistoryLayout))) {
      throw new TypeError('Exact product history cannot merge with legacy or differently formatted inventory');
    }
    const input = inputResidentProductMass ? exactHistoryProvenanceForMerge(inputResidentProductMass,device) : null;
    const emitted = emittedResidentProductMass ? exactHistoryProvenanceForMerge(emittedResidentProductMass,device) : null;
    if (input && emitted && inputResidentProductMass !== emittedResidentProductMass
        && (input.lineage !== emitted.lineage || input.last >= emitted.first)) {
      throw new TypeError('Exact product history cannot double-count overlapping or unrelated placement lineages');
    }
    exactHistoryProvenance = input && emitted ? Object.freeze({lineage:input.lineage,first:input.first,last:emitted.last}) : (input ?? emitted);
    allowHostCompactionObservation = false;
  }
  let emptyInternalSource = null;
  const sourceBuffers = new Map();
  for (const source of [inputResidentProductMass, emittedResidentProductMass]) {
    if (source && !sourceBuffers.has(source)) sourceBuffers.set(source, residentProductMassMergeBuffer(source,device));
  }
  const validateSourceBuffers = () => {
    for (const [source, buffer] of sourceBuffers) {
      if (source !== emptyInternalSource && residentProductMassMergeBuffer(source,device) !== buffer) {
        throw residentProductHistoryArenaError(
          'resident product-history source buffer changed while merge was pending',
          'ERR_SPH_PRODUCT_HISTORY_SOURCE_BUFFER_CHANGED'
        );
      }
    }
  };
  // SAFE_FROZEN_FALLBACK is an atomic rejection of the current reaction and
  // placement transaction. Its event buffer is deliberately all zeroes and
  // must not become a new logical history generation: doing so would grow the
  // retained arena and its host capacity bounds on every rejected reaction.
  // Preserve the exact prior handle, or no history when this was generation
  // one. The emitted handle remains owned by its reaction result and is
  // retired by the normal step cleanup path.
  if (emittedResidentProductMass?.reactionPlacementRolledBack === true) {
    if (
      emittedResidentProductMass.reactionPlacementTransactionOutcome
        !== 'atomic-reaction-placement-pre-reaction-fallback'
    ) {
      throw residentProductHistoryArenaError(
        'resident product-history rollback marker lacks the exact atomic placement outcome',
        'ERR_SPH_PRODUCT_HISTORY_ROLLBACK_OUTCOME_INVALID'
      );
    }
    return inputResidentProductMass
      && inputResidentProductMass !== emittedResidentProductMass
      ? inputResidentProductMass
      : null;
  }
  const singleSourceResidentProductMass = inputResidentProductMass
    || emittedResidentProductMass
    || null;
  let singleSourceGpuCountPromotion = false;
  if (!inputResidentProductMass || !emittedResidentProductMass) {
    if (!singleSourceResidentProductMass) return null;
    const singleSourceGpuCountAuthority =
      resolveResidentProductEventCountAuthority(
        singleSourceResidentProductMass,
        device
      );
    if (
      (
        singleSourceResidentProductMass.productEventLiveCountAuthority
        || residentProductEventCountAuthorityRegistered(
          singleSourceResidentProductMass
        )
      )
      && !singleSourceGpuCountAuthority
    ) {
      throw residentProductHistoryArenaError(
        'resident product-history single source carries a torn GPU-count authority',
        'ERR_SPH_PRODUCT_HISTORY_GPU_COUNT_AUTHORITY_INVALID'
      );
    }
    if (
      allowHostCompactionObservation === true
      || (singleSourceGpuCountAuthority && !forceCapturedSourceCopy)
      || !device?.createBuffer
      || !device.queue?.submit
      || !residentProductMassMatchesDevice(
        singleSourceResidentProductMass,
        device
      )
      || !singleSourceResidentProductMass.productEventBuffer
    ) {
      return singleSourceResidentProductMass;
    }
    // A no-host-observation sequence must establish its GPU-authenticated
    // live-count authority on the first emitted generation.  Returning that
    // raw generation unchanged makes the next tick bind a host-known direct
    // P2G row count; the history only becomes GPU-counted one tick later when
    // a second source happens to arrive.  Model the absent parent as an empty
    // logical view over the same read-only source buffer so the ordinary
    // filtered-append transaction can publish generation one without a CPU
    // readback or a second temporary allocation.
    const source = singleSourceResidentProductMass;
    inputResidentProductMass = {
      schema: source.schema,
      status: 'resident-product-mass-empty-parent',
      source: 'resident-product-history-empty-parent',
      productEventBuffer: sourceBuffers.get(source),
      productEventBufferRetained: true,
      productEventBufferByteLength: 0,
      productEventRowCount: 0,
      productEventActiveEventCount: 0,
      productEventStrideFloats: source.productEventStrideFloats,
      productEventStrideBytes: source.productEventStrideBytes,
      productEventGenerationCount: 0,
      productEventSourceRowCounts: [],
      mergeSourceProductEventBufferCount: 0,
      mergeSourceProductEventRowCounts: [],
      mergeSourceProductEventBufferByteLengths: [],
      productInventoryCount: 0,
      gasSpeciesLedgerCount: 0,
      gasSpeciesReadbackByteLength: 0,
      sealedBoxGasProductMoles: 0,
      visibleProductMassKg: 0,
      unplacedProductMassKg: 0,
      unplacedGasProductMassKg: 0
    };
    emptyInternalSource = inputResidentProductMass;
    sourceBuffers.set(inputResidentProductMass, sourceBuffers.get(source));
    if (forceCapturedSourceCopy && singleSourceGpuCountAuthority) {
      // Keep the existing GPU-counted history in the parent lane. The normal
      // append kernel already authenticates that count; an empty raw emitted
      // lane requests an owned copy without reinterpreting capacity as live.
      emittedResidentProductMass = inputResidentProductMass;
      inputResidentProductMass = source;
    } else {
      emittedResidentProductMass = source;
    }
    singleSourceGpuCountPromotion = true;
  }
  const inputArenaRecord = requireRetainedProductHistoryArenaRecord(
    inputResidentProductMass,
    device,
    'input resident product mass'
  );
  const emittedArenaRecord = requireRetainedProductHistoryArenaRecord(
    emittedResidentProductMass,
    device,
    'emitted resident product mass'
  );
  if (inputResidentProductMass === emittedResidentProductMass) {
    return emittedResidentProductMass;
  }
  if (
    !singleSourceGpuCountPromotion
    && inputResidentProductMass.productEventBuffer
    && inputResidentProductMass.productEventBuffer === emittedResidentProductMass.productEventBuffer
  ) {
    throw residentProductHistoryArenaError(
      'distinct resident product-history views may not be merged through one physical buffer without proven ancestry',
      'ERR_SPH_PRODUCT_HISTORY_AMBIGUOUS_SHARED_BUFFER'
    );
  }
  if (
    !singleSourceGpuCountPromotion
    && !canMergeResidentProductMassBuffers(
      device,
      inputResidentProductMass,
      emittedResidentProductMass
    )
  ) {
    return emittedResidentProductMass;
  }
  const inputSource = residentProductMassMergeSourceDescriptor(
    inputResidentProductMass,
    'input resident product mass',
    sourceBuffers.get(inputResidentProductMass)
  );
  const emittedSource = residentProductMassMergeSourceDescriptor(
    emittedResidentProductMass,
    'emitted resident product mass',
    sourceBuffers.get(emittedResidentProductMass)
  );
  if (
    inputSource.strideFloats !== emittedSource.strideFloats
    || inputSource.strideBytes !== emittedSource.strideBytes
  ) {
    throw new RangeError('resident product-history merge requires identical row strides');
  }
  const strideFloats = emittedSource.strideFloats;
  const strideBytes = emittedSource.strideBytes;
  const inputByteLength = inputSource.logicalByteLength;
  const emittedByteLength = emittedSource.logicalByteLength;
  const mergedByteLength = inputByteLength + emittedByteLength;
  if (!Number.isSafeInteger(mergedByteLength)) {
    throw new RangeError('resident product-history merged byte length is not safely addressable');
  }
  const hostCompactionObservationRequested =
    allowHostCompactionObservation === true;
  const inputGpuCountAuthority =
    resolveResidentProductEventCountAuthority(
      inputResidentProductMass,
      device
    );
  const emittedGpuCountAuthority =
    resolveResidentProductEventCountAuthority(
      emittedResidentProductMass,
      device
    );
  if (
    (
      inputResidentProductMass.productEventLiveCountAuthority
      || residentProductEventCountAuthorityRegistered(
        inputResidentProductMass
      )
    )
    && !inputGpuCountAuthority
  ) {
    throw residentProductHistoryArenaError(
      'resident product-history input carries a torn GPU-count authority',
      'ERR_SPH_PRODUCT_HISTORY_GPU_COUNT_AUTHORITY_INVALID'
    );
  }
  if (
    (
      emittedResidentProductMass.productEventLiveCountAuthority
      || residentProductEventCountAuthorityRegistered(
        emittedResidentProductMass
      )
    )
    && !emittedGpuCountAuthority
  ) {
    throw residentProductHistoryArenaError(
      'resident product-history emitted source carries a torn GPU-count authority',
      'ERR_SPH_PRODUCT_HISTORY_GPU_COUNT_AUTHORITY_INVALID'
    );
  }
  if (emittedGpuCountAuthority && !exactHistoryLayout) {
    throw residentProductHistoryArenaError(
      'resident product-history merge does not yet accept a GPU-count history as its emitted generation',
      'ERR_SPH_PRODUCT_HISTORY_GPU_COUNT_EMITTED_SOURCE_UNSUPPORTED'
    );
  }
  if (inputGpuCountAuthority) {
    const authorityByteLength =
      inputGpuCountAuthority.rowCapacity * inputSource.strideBytes;
    const sourceBufferSize = Number(
      inputSource.buffer.size
    );
    if (
      inputGpuCountAuthority.rowCapacity !== inputSource.rowCount
      || inputGpuCountAuthority.rowStrideFloats !== inputSource.strideFloats
      || !Number.isSafeInteger(authorityByteLength)
      || authorityByteLength > inputSource.declaredByteLength
      || (
        Number.isFinite(sourceBufferSize)
        && authorityByteLength > sourceBufferSize
      )
    ) {
      throw residentProductHistoryArenaError(
        'resident product-history GPU-count authority does not cover the exact input history shape',
        'ERR_SPH_PRODUCT_HISTORY_GPU_COUNT_AUTHORITY_SHAPE',
        {
          authorityRowCapacity: inputGpuCountAuthority.rowCapacity,
          authorityRowStrideFloats:
            inputGpuCountAuthority.rowStrideFloats,
          inputRowCount: inputSource.rowCount,
          inputRowStrideFloats: inputSource.strideFloats
        }
      );
    }
  }
  // Once a logical history owns a GPU count, no caller may downgrade it to a
  // host-capacity copy merely by requesting diagnostic count observation.
  const gpuCountFilteredAppendEnabled =
    !hostCompactionObservationRequested || Boolean(inputGpuCountAuthority);
  const hostCompactionObservationAllowed =
    hostCompactionObservationRequested && !gpuCountFilteredAppendEnabled;
  if (gpuCountFilteredAppendEnabled) {
    for (const source of [inputSource, emittedSource]) {
      const usage = Number(source.buffer?.usage);
      if (
        Number.isFinite(usage)
        && usage >= 0
        && (usage & GPU_BUFFER_USAGE.STORAGE) === 0
      ) {
        throw new RangeError(
          `${source.role} product-event buffer is missing STORAGE usage for GPU-count filtered append`
        );
      }
    }
  }
  const declaredInputLiveRowCountUpperBound =
    inputArenaRecord?.liveRowCountUpperBound
    ?? (
      inputGpuCountAuthority
        ? inputGpuCountAuthority.rowCapacity
        : inputSource.rowCount
    );
  const inputLiveRowCountUpperBound = inputGpuCountAuthority
    ? exactResidentProductHistoryInteger(
        declaredInputLiveRowCountUpperBound,
        'resident product-history input live-row upper bound'
      )
    : inputSource.rowCount;
  if (
    inputGpuCountAuthority
    && inputLiveRowCountUpperBound > inputGpuCountAuthority.rowCapacity
  ) {
    throw residentProductHistoryArenaError(
      'resident product-history input live-row upper bound exceeds its authenticated capacity',
      'ERR_SPH_PRODUCT_HISTORY_GPU_COUNT_UPPER_BOUND_INVALID'
    );
  }
  // A fenced 4-byte live-count observation (see
  // observeResidentProductHistoryLiveRowBound) anchors a device-scoped
  // bound that ages conservatively by the emitted rows of every merge
  // after it. The chain bound otherwise never re-tightens (no readback),
  // so the gas-EOS compact arena and its spatial-epoch sort creep toward
  // the full arena capacity. min() keeps this strictly conservative; a
  // wrong anchor can only surface as typed compaction-overflow evidence.
  const observedBoundAging =
    residentProductHistoryObservedBoundByDevice.get(device) || null;
  if (observedBoundAging && inputGpuCountAuthority) {
    observedBoundAging.bound += emittedSource.rowCount;
  }
  const proposedLiveRowCountUpperBound =
    observedBoundAging && inputGpuCountAuthority
      ? Math.min(
          inputLiveRowCountUpperBound + emittedSource.rowCount,
          observedBoundAging.bound
        )
      : inputLiveRowCountUpperBound + emittedSource.rowCount;
  if (!Number.isSafeInteger(proposedLiveRowCountUpperBound)) {
    throw new RangeError(
      'resident product-history live-row upper bound is not safely addressable'
    );
  }
  const coldGpuCountRequiredBytes = Math.max(
    RESIDENT_PRODUCT_HISTORY_GPU_COUNT_MIN_CAPACITY_BYTES,
    Number.isSafeInteger(mergedByteLength * 8)
      ? mergedByteLength * 8
      : RESIDENT_PRODUCT_HISTORY_NO_HOST_OBSERVATION_MAX_BYTES + 1
  );
  const gpuCountRequiredBytes = inputGpuCountAuthority
    ? Math.max(
        inputGpuCountAuthority.rowCapacity * strideBytes,
        Number.isSafeInteger(
          proposedLiveRowCountUpperBound * strideBytes
        )
          ? proposedLiveRowCountUpperBound * strideBytes
          : RESIDENT_PRODUCT_HISTORY_NO_HOST_OBSERVATION_MAX_BYTES + 1
      )
    : Math.max(
        coldGpuCountRequiredBytes,
        proposedLiveRowCountUpperBound * strideBytes
      );
  const noHostObservationCapacityBytes =
    hostCompactionObservationAllowed
      ? null
      : residentProductHistoryNoHostObservationCapacity(
          device,
          gpuCountRequiredBytes,
          {
            // An authenticated parent may conservatively grow through the
            // bounded arena, but candidate-count inflation cannot demand a
            // 64/512 MiB allocation after the 32 MiB physical ceiling is
            // reached. The append kernel's READY/FAILED record decides the
            // true sparse outcome at that ceiling without a readback.
            clampAuthenticatedRequest: Boolean(inputGpuCountAuthority)
          }
        );
  const arenaRequiredBytes =
    noHostObservationCapacityBytes ?? Math.max(strideBytes, mergedByteLength);
  const mergedRowCount = inputSource.rowCount + emittedSource.rowCount;
  if (!Number.isSafeInteger(mergedRowCount)) {
    throw new RangeError('resident product-history merged row count is not safely addressable');
  }
  const sourceRowCounts = [
    ...residentProductMassSourceRowCounts(inputResidentProductMass),
    ...residentProductMassSourceRowCounts(emittedResidentProductMass)
  ];
  const sourceByteLengths = [
    ...residentProductMassSourceByteLengths(inputResidentProductMass),
    ...residentProductMassSourceByteLengths(emittedResidentProductMass)
  ];
  const gasSpeciesLedger = mergeResidentGasSpeciesLedgers(
    inputResidentProductMass.gasSpeciesLedger,
    emittedResidentProductMass.gasSpeciesLedger
  );
  // Each emitted generation must carry its own classified proof. Reusing an
  // older pass while merging newly emitted gas would authorize pressure from
  // mass that the old proof never covered. Intermediate no-readback steps are
  // therefore fail-closed until the final compact evidence arrives.
  const strictReactionGate = emittedResidentProductMass
    .reactionPlacementRolledBack === true
    ? (
        strictReactionGateIsClassified(inputResidentProductMass.strictReactionGate)
          ? inputResidentProductMass.strictReactionGate
          : null
      )
    : (
        strictReactionGateIsClassified(
          emittedResidentProductMass.strictReactionGate
        )
          ? emittedResidentProductMass.strictReactionGate
          : null
      );
  const pool = residentProductHistoryArenaPool(device);
  const bufferCreationCountBefore = pool.bufferCreationCount;
  const releaseSourceBorrows = [];
  let mergedSlot = null;
  let compactDestinationSlot = null;
  let mergedSlotOperationHeld = false;
  let compactSlotOperationHeld = false;
  let appendReusesInputArena = false;
  let tailReservation = null;
  let mergeSubmitted = false;
  let compactionMapCompleted = false;
  let published = false;
  let finalSlot = null;
  let finalBuffer = null;
  let finalByteLength = mergedByteLength;
  let finalRowCount = mergedRowCount;
  let finalLiveRowCountUpperBound = proposedLiveRowCountUpperBound;
  let finalSourceRowCounts = sourceRowCounts;
  let finalSourceByteLengths = sourceByteLengths;
  let productEventMergeCopyCount = 0;
  let productEventMergeCopiedByteLength = 0;
  let productEventMergeQueueCompletionStatus = 'not-submitted';
  let productEventMergeQueueCompletionMethod = null;
  let productEventMergeHostFenceAwaited = false;
  let productEventCompactionStatus = 'product-event-compaction-not-required';
  let productEventCompactionDroppedRowCount = 0;
  let finalGpuCountRecord = null;
  let productEventGpuFilteredAppendPassCount = 0;
  let productEventGpuFilteredAppendDestinationCleared = false;
  try {
    releaseSourceBorrows.push(beginResidentProductMassHandleBorrow(
      inputResidentProductMass,
      'input resident product mass'
    ));
    releaseSourceBorrows.push(beginResidentProductMassHandleBorrow(
      emittedResidentProductMass,
      'emitted resident product mass'
    ));

    const inputArenaIsExactTail = Boolean(
      inputArenaRecord
      && inputArenaRecord.slot.currentTailToken === inputArenaRecord.token
      && inputArenaRecord.slot.strideBytes === strideBytes
    );
    appendReusesInputArena = Boolean(
      inputArenaIsExactTail
      && (
        gpuCountFilteredAppendEnabled
          ? (
              inputGpuCountAuthority
              && inputArenaRecord.slot.capacityBytes
                >= noHostObservationCapacityBytes
            )
          : inputArenaRecord.slot.capacityBytes
            >= Math.max(strideBytes, mergedByteLength)
      )
    );
    if (appendReusesInputArena) {
      mergedSlot = inputArenaRecord.slot;
      mergedSlot.activeOperationCount += 1;
      mergedSlotOperationHeld = true;
      tailReservation = Object.freeze({
        slotId: mergedSlot.slotId,
        leaseSerial: mergedSlot.leaseSerial,
        operation: Symbol('resident-product-history-tail-append')
      });
      if (mergedSlot.currentTailToken !== inputArenaRecord.token) {
        throw residentProductHistoryArenaError(
          'resident product-history tail changed before append reservation',
          'ERR_SPH_PRODUCT_HISTORY_TAIL_RESERVATION_CONFLICT'
        );
      }
      mergedSlot.currentTailToken = tailReservation;
    } else {
      mergedSlot = await acquireResidentProductHistoryArenaSlot(device, {
        requiredBytes: arenaRequiredBytes,
        strideBytes,
        excludeSlots: inputArenaRecord ? [inputArenaRecord.slot] : [],
        exactHistoryLayout
      });
      mergedSlot.activeOperationCount += 1;
      mergedSlotOperationHeld = true;
    }

    if (
      (inputArenaRecord && !residentProductHistoryArenaRecordMatchesHandle(
        inputArenaRecord,
        inputResidentProductMass,
        device
      ))
      || (emittedArenaRecord && !residentProductHistoryArenaRecordMatchesHandle(
        emittedArenaRecord,
        emittedResidentProductMass,
        device
      ))
    ) {
      throw residentProductHistoryArenaError(
        'resident product-history source was released while merge was pending',
        'ERR_SPH_PRODUCT_HISTORY_SOURCE_RELEASED_DURING_MERGE'
      );
    }
    if (pool.destroyed || mergedSlot.destroyed) {
      throw residentProductHistoryArenaError(
        'resident product-history merge became terminal after device loss',
        'ERR_SPH_PRODUCT_HISTORY_ARENA_DEVICE_LOST'
      );
    }

    // Arena acquisition may await. Raw legacy handles have no private arena
    // record, so they need the same identity recheck as registered histories.
    // Every bind/copy below uses the admitted snapshots, never a fresh read.
    if (exactHistoryLayout) {
      await markSphExactMassHistoryDerivedBuffers(exactHistorySource,[mergedSlot.buffer],{device});
    }
    validateSourceBuffers();
    const mergedBuffer = mergedSlot.buffer;
    if (gpuCountFilteredAppendEnabled) {
      const rowCapacity = Math.floor(mergedSlot.capacityBytes / strideBytes);
      if (
        rowCapacity < 1
        || rowCapacity * strideBytes !== mergedSlot.capacityBytes
      ) {
        throw residentProductHistoryArenaError(
          'resident product-history GPU-count arena is not row aligned',
          'ERR_SPH_PRODUCT_HISTORY_GPU_COUNT_CAPACITY_ALIGNMENT'
        );
      }
      const zeroRecord = ensureResidentProductHistoryGpuCountRecords(
        mergedSlot,
        {
          rowCapacity,
          rowStrideFloats: strideFloats
        }
      );
      const parentAuthority = appendReusesInputArena
        || inputGpuCountAuthority
        ? inputGpuCountAuthority
        : {
            controlBuffer: zeroRecord.controlBuffer,
            controlOffsetBytes: zeroRecord.offsetBytes,
            generation: zeroRecord.generation,
            seal: zeroRecord.seal,
            rowCapacity: zeroRecord.rowCapacity,
            rowStrideFloats: zeroRecord.rowStrideFloats
          };
      if (!parentAuthority) {
        throw residentProductHistoryArenaError(
          'resident product-history branch lacks its exact parent count authority',
          'ERR_SPH_PRODUCT_HISTORY_GPU_COUNT_PARENT_MISSING'
        );
      }
      finalGpuCountRecord = reserveResidentProductHistoryGpuCountRecord(
        mergedSlot,
        {
          rowCapacity,
          rowStrideFloats: strideFloats,
          avoidControlBuffer: parentAuthority.controlBuffer
        }
      );
      const appendSubmission = submitResidentProductHistoryFilteredAppend({
        device,
        slot: mergedSlot,
        parentAuthority,
        nextRecord: finalGpuCountRecord,
        sourceABuffer: appendReusesInputArena
          ? emittedSource.buffer
          : inputSource.buffer,
        sourceARowCount: appendReusesInputArena
          ? emittedSource.rowCount
          : inputSource.rowCount,
        sourceBBuffer: emittedSource.buffer,
        sourceBRowCount: appendReusesInputArena
          ? 0
          : emittedSource.rowCount,
        rowCapacity,
        rowStrideFloats: strideFloats,
        reuseParentPrefix: appendReusesInputArena,
        sourceAUsesParentCount:
          !appendReusesInputArena && Boolean(inputGpuCountAuthority),
        clearDestination: !appendReusesInputArena,
        exactHistoryLayout,
        emittedAuthority: exactHistoryLayout ? (emittedGpuCountAuthority ?? inputGpuCountAuthority) : null,
        emittedSourceKind: emittedGpuCountAuthority && !appendReusesInputArena ? 1 : 0
      });
      mergeSubmitted = true;
      finalSlot = mergedSlot;
      finalBuffer = mergedBuffer;
      finalByteLength = mergedSlot.capacityBytes;
      finalRowCount = rowCapacity;
      finalLiveRowCountUpperBound = Math.min(
        proposedLiveRowCountUpperBound,
        rowCapacity
      );
      finalSourceRowCounts = [rowCapacity];
      finalSourceByteLengths = [mergedSlot.capacityBytes];
      productEventMergeQueueCompletionStatus =
        appendSubmission.queueCompletionStatus;
      productEventMergeQueueCompletionMethod =
        appendSubmission.queueCompletionMethod;
      productEventGpuFilteredAppendPassCount =
        appendSubmission.sourceAppendPassCount;
      productEventGpuFilteredAppendDestinationCleared =
        appendSubmission.destinationCleared;
      productEventCompactionStatus =
        'product-event-filtered-append-gpu-count-resident';
      productEventCompactionDroppedRowCount = null;
    } else {
      const encoder = device.createCommandEncoder();
      if (!appendReusesInputArena && inputByteLength > 0) {
        encoder.copyBufferToBuffer(
          inputSource.buffer,
          0,
          mergedBuffer,
          0,
          inputByteLength
        );
        productEventMergeCopyCount += 1;
        productEventMergeCopiedByteLength += inputByteLength;
      }
      if (emittedByteLength > 0) {
        encoder.copyBufferToBuffer(
          emittedSource.buffer,
          0,
          mergedBuffer,
          inputByteLength,
          emittedByteLength
        );
        productEventMergeCopyCount += 1;
        productEventMergeCopiedByteLength += emittedByteLength;
      }
      if (productEventMergeCopyCount > 0) {
        device.queue.submit([encoder.finish()]);
        mergeSubmitted = true;
        productEventMergeQueueCompletionStatus =
          'queue-submitted-same-device-ordering';
        productEventMergeQueueCompletionMethod =
          'queue.submit-same-queue-ordering';
      } else {
        productEventMergeQueueCompletionStatus =
          'queue-submit-not-required-empty-append';
        productEventMergeQueueCompletionMethod =
          'same-buffer-empty-append';
      }

      finalSlot = mergedSlot;
      finalBuffer = mergedBuffer;
      const compactionEligible = mergedByteLength >= RESIDENT_PRODUCT_EVENT_COMPACTION_THRESHOLD_BYTES
      && sourceRowCounts.length >= RESIDENT_PRODUCT_EVENT_COMPACTION_MIN_GENERATIONS
      && strideFloats === SPH_GPU_REACTION_PRODUCT_EVENT_FLOATS
      && strideBytes === strideFloats * Float32Array.BYTES_PER_ELEMENT
      && mergedRowCount * strideBytes <= mergedByteLength;
      if (compactionEligible) {
        try {
          compactDestinationSlot = await acquireResidentProductHistoryArenaSlot(device, {
            requiredBytes: Math.max(strideBytes, mergedByteLength),
            strideBytes,
            excludeSlots: [mergedSlot]
          });
          compactDestinationSlot.activeOperationCount += 1;
          compactSlotOperationHeld = true;
          const compacted = await compactResidentProductHistoryArenaWebGpu({
            device,
            sourceSlot: mergedSlot,
            destinationSlot: compactDestinationSlot,
            rowCount: mergedRowCount,
            strideFloats,
            strideBytes,
            onMapAsync: (byteLength) =>
              readbackTelemetryAccumulator?.recordMapAsync?.(byteLength)
          });
          if (compacted?.buffer) {
            finalSlot = compactDestinationSlot;
            finalBuffer = compacted.buffer;
            finalByteLength = compacted.byteLength;
            finalRowCount = compacted.rowCount;
            finalSourceRowCounts = [compacted.rowCount];
            finalSourceByteLengths = [compacted.byteLength];
            productEventCompactionStatus = 'product-event-compaction-performed';
            productEventCompactionDroppedRowCount = mergedRowCount - compacted.rowCount;
            productEventMergeQueueCompletionStatus = compacted.queueCompletionStatus;
            productEventMergeQueueCompletionMethod = compacted.queueCompletionMethod;
            productEventMergeHostFenceAwaited = compacted.hostCompletionObservationAwaited === true;
            compactionMapCompleted = true;
          }
        } catch (error) {
          if (
            pool.destroyed
            || mergedSlot.destroyed
            || error?.code === 'ERR_SPH_PRODUCT_HISTORY_ARENA_DEVICE_LOST'
          ) {
            throw error;
          }
          productEventCompactionStatus = `product-event-compaction-failed:${error instanceof Error ? error.message : error}`;
          console.warn('[ulg] resident product-event compaction failed; retaining concatenated buffer', error);
        }
      }
    }

    let destroyed = false;
    const handle = {
    schema: inputResidentProductMass.schema || emittedResidentProductMass.schema,
    status: 'resident-product-mass-merged-gpu-resident',
    source: 'resident-product-mass-history-arena-product-events',
    productEventBuffer: finalBuffer,
    productEventBufferRetained: true,
    productEventBufferByteLength: finalByteLength,
    productEventBufferCapacityByteLength: finalSlot.capacityBytes,
    productEventRowCount: finalRowCount,
    productEventLiveRowCountUpperBound:
      gpuCountFilteredAppendEnabled
        ? finalLiveRowCountUpperBound
        : finalRowCount,
    productEventLiveRowCountUpperBoundAuthority:
      gpuCountFilteredAppendEnabled
        ? (
            inputGpuCountAuthority
              ? 'gpu-authenticated-physical-capacity-no-readback'
              : 'host-conservative-cold-allocation-no-readback'
          )
        : 'host-observed-exact',
    productEventActiveEventCount: gpuCountFilteredAppendEnabled
      ? null
      : (inputResidentProductMass.productEventActiveEventCount ?? 0)
        + (emittedResidentProductMass.productEventActiveEventCount ?? 0),
    productEventStrideFloats: emittedResidentProductMass.productEventStrideFloats,
    productEventStrideBytes: emittedResidentProductMass.productEventStrideBytes,
    productEventGenerationCount: finalSourceRowCounts.length,
    productEventSourceRowCounts: finalSourceRowCounts,
    productEventCompactionStatus,
    productEventCompactionDroppedRowCount,
    productEventCompactionHostObservationAllowed:
      hostCompactionObservationAllowed,
    productEventCompactionDeferredForGpuResidency:
      false,
    productEventNoHostObservationCapacityByteLength:
      noHostObservationCapacityBytes,
    productEventGpuFilteredAppend:
      gpuCountFilteredAppendEnabled,
    productEventGpuCommitStatus: gpuCountFilteredAppendEnabled
      ? 'gpu-conditioned-publication-commit-pending'
      : 'host-observed-commit-ready',
    productEventGpuFilteredAppendPassCount,
    productEventGpuFilteredAppendDestinationCleared,
    productEventHistoryArenaStatus: gpuCountFilteredAppendEnabled
      ? 'resident-product-history-arena-gpu-commit-pending'
      : 'resident-product-history-arena-tail-ready',
    productEventHistoryArenaReleasePolicy:
      'same-device-queue-ordered-reuse-no-host-fence',
    productEventHistoryArenaBackpressurePolicy:
      'bounded-three-slot-explicit-fail-fast',
    productEventHistoryArenaSlotId: finalSlot.slotId,
    productEventHistoryArenaSlotCount: finalSlot.pool.slots.filter((slot) => !slot.destroyed).length,
    productEventHistoryArenaCapacityByteLength: finalSlot.capacityBytes,
    productEventHistoryCapacityGrowthPerformed:
      Boolean(
        inputGpuCountAuthority
        && finalSlot.capacityBytes
          > inputGpuCountAuthority.rowCapacity * strideBytes
      ),
    productEventHistoryArenaWarmReuse: appendReusesInputArena,
    productEventHistoryArenaAllocationStatus: appendReusesInputArena
      ? 'warm-tail-append-reused'
      : (inputArenaRecord
          ? 'capacity-or-branch-slot-acquired'
          : 'cold-history-slot-acquired'),
    productEventMergeCopyCount,
    productEventMergeCopiedByteLength,
    productEventMergeFullHistoryCopyPerformed:
      !gpuCountFilteredAppendEnabled
      && !appendReusesInputArena
      && inputByteLength > 0,
    productEventGpuLivePrefixClonePerformed:
      gpuCountFilteredAppendEnabled && !appendReusesInputArena,
    productEventMergePerTickAllocationPerformed:
      pool.bufferCreationCount > bufferCreationCountBefore,
    productEventMergeBufferCreationCount:
      pool.bufferCreationCount - bufferCreationCountBefore,
    productEventMergeHostFenceAwaited,
    reactionPlacementRolledBack:
      emittedResidentProductMass.reactionPlacementRolledBack === true,
    reactionPlacementTransactionOutcome:
      emittedResidentProductMass.reactionPlacementTransactionOutcome ?? null,
    productInventorySchema: emittedResidentProductMass.productInventorySchema || inputResidentProductMass.productInventorySchema || null,
    productInventoryCount: (inputResidentProductMass.productInventoryCount ?? 0)
      + (emittedResidentProductMass.productInventoryCount ?? 0),
    gasSpeciesLedgerSchema: gasSpeciesLedger?.schema
      ?? emittedResidentProductMass.gasSpeciesLedgerSchema
      ?? inputResidentProductMass.gasSpeciesLedgerSchema
      ?? null,
    gasSpeciesLedger,
    gasSpeciesLedgerCount: gasSpeciesLedger?.recordCount
      ?? ((inputResidentProductMass.gasSpeciesLedgerCount ?? 0) + (emittedResidentProductMass.gasSpeciesLedgerCount ?? 0)),
    gasSpeciesReadbackByteLength: (inputResidentProductMass.gasSpeciesReadbackByteLength ?? 0)
      + (emittedResidentProductMass.gasSpeciesReadbackByteLength ?? 0),
    strictReactionGate: strictReactionGate
      ? {
          ...strictReactionGate,
          blockers: [...(strictReactionGate.blockers || [])],
          warnings: [...(strictReactionGate.warnings || [])],
          provisionalEnergetics: (strictReactionGate.provisionalEnergetics || [])
            .map((record) => ({ ...record }))
        }
      : null,
    strictReactionGateSchema: strictReactionGate?.schema ?? null,
    strictReactionGateStatus: strictReactionGate?.status ?? null,
    strictForceCouplingAllowed: strictReactionGate?.strictForceCouplingAllowed === true,
    sealedBoxGasProductMoles: (inputResidentProductMass.sealedBoxGasProductMoles ?? 0)
      + (emittedResidentProductMass.sealedBoxGasProductMoles ?? 0),
    visibleProductMassKg: (inputResidentProductMass.visibleProductMassKg ?? 0)
      + (emittedResidentProductMass.visibleProductMassKg ?? 0),
    unplacedProductMassKg: (inputResidentProductMass.unplacedProductMassKg ?? 0)
      + (emittedResidentProductMass.unplacedProductMassKg ?? 0),
    unplacedGasProductMassKg: (inputResidentProductMass.unplacedGasProductMassKg ?? 0)
      + (emittedResidentProductMass.unplacedGasProductMassKg ?? 0),
    consumeMassPolicy: 'unplaced-product-mass-only',
    visibleMassAlreadyInParticleBuffers: true,
    mergePolicy:
      productEventCompactionStatus
        === 'product-event-filtered-append-gpu-count-resident'
        ? 'bounded-product-history-gpu-count-filtered-append'
        : productEventCompactionStatus === 'product-event-compaction-performed'
        ? 'bounded-product-history-arena-append-stable-compact'
        : (
            productEventCompactionStatus
              === 'product-event-compaction-deferred-no-host-observation'
              ? 'bounded-product-history-arena-tail-append-gpu-resident-compaction-deferred'
              : (appendReusesInputArena
                  ? 'bounded-product-history-arena-tail-append-only'
                  : 'bounded-product-history-arena-cold-or-growth-copy')
          ),
    mergeSourceProductEventBufferCount: finalSourceByteLengths.length,
    mergeSourceProductEventRowCounts: finalSourceRowCounts,
    mergeSourceProductEventBufferByteLengths: finalSourceByteLengths,
    productEventMergeQueueCompletionStatus,
    productEventMergeQueueCompletionMethod,
    eosCouplingStatus: emittedResidentProductMass.eosCouplingStatus ?? inputResidentProductMass.eosCouplingStatus ?? null,
    forceCouplingStatus: emittedResidentProductMass.forceCouplingStatus ?? inputResidentProductMass.forceCouplingStatus ?? null,
    destroyResidentProductMassBuffers() {
      if (destroyed) return null;
      destroyed = true;
      return releaseResidentProductHistoryArenaHandle(handle);
    },
    scientificValidation: false,
    chemistryValidation: false,
    gasValidation: false,
    sphValidation: false,
    fullPhysicsValidation: false
    };
    const taggedHandle = tagResidentProductMassDevice(handle, device);
    attachResidentProductHistoryArenaHandle(taggedHandle, finalSlot, {
      rowCount: finalRowCount,
      byteLength: finalByteLength,
      strideFloats,
      strideBytes,
      liveRowCountUpperBound:
        gpuCountFilteredAppendEnabled
          ? finalLiveRowCountUpperBound
          : finalRowCount,
      sourceRowCounts: finalSourceRowCounts,
      sourceByteLengths: finalSourceByteLengths,
      gpuCountRecord: finalGpuCountRecord,
      exactHistoryLayout,
      exactHistoryProvenance
    });
    published = true;
    return taggedHandle;
  } finally {
    if (finalGpuCountRecord && !published) {
      releaseResidentProductHistoryGpuCountRecord(finalGpuCountRecord);
    }
    if (tailReservation && mergedSlot?.currentTailToken === tailReservation) {
      const inputViewStillLive = residentProductHistoryArenaRecordMatchesHandle(
        inputArenaRecord,
        inputResidentProductMass,
        device
      );
      mergedSlot.currentTailToken = !published && inputViewStillLive
        ? inputArenaRecord.token
        : null;
    }

    if (compactSlotOperationHeld) {
      const compactSlotPublished = published && finalSlot === compactDestinationSlot;
      releaseResidentProductHistoryArenaSlotOperation(compactDestinationSlot, {
        scheduleRelease: false
      });
      compactSlotOperationHeld = false;
      if (!compactSlotPublished && compactDestinationSlot.viewCount === 0) {
        scheduleResidentProductHistoryArenaSlotRelease(compactDestinationSlot);
      }
    }

    if (mergedSlotOperationHeld) {
      const mergedSlotPublished = published && finalSlot === mergedSlot;
      const temporaryMergedSlot = mergedSlot !== inputArenaRecord?.slot;
      const mayFreeWithoutFence = published
        && finalSlot !== mergedSlot
        && temporaryMergedSlot
        && compactionMapCompleted;
      releaseResidentProductHistoryArenaSlotOperation(mergedSlot, {
        scheduleRelease: false
      });
      mergedSlotOperationHeld = false;
      if (mayFreeWithoutFence && mergedSlot.viewCount === 0) {
        markResidentProductHistoryArenaSlotFree(mergedSlot);
      } else if (!mergedSlotPublished && temporaryMergedSlot && mergedSlot.viewCount === 0) {
        if (mergeSubmitted) {
          scheduleResidentProductHistoryArenaSlotRelease(mergedSlot);
        } else {
          markResidentProductHistoryArenaSlotFree(mergedSlot);
        }
      } else if (!mergedSlotPublished) {
        scheduleResidentProductHistoryArenaSlotRelease(mergedSlot);
      }
    }

    for (let index = releaseSourceBorrows.length - 1; index >= 0; index -= 1) {
      releaseSourceBorrows[index]();
    }
  }
}

export function residentProductMassMergeStatus({ inputResidentProductMass = null, emittedResidentProductMass = null, mergedResidentProductMass = null } = {}) {
  if (emittedResidentProductMass?.reactionPlacementRolledBack === true) {
    return mergedResidentProductMass === inputResidentProductMass
      && inputResidentProductMass
      ? 'resident-product-mass-input-preserved-after-atomic-placement-rollback'
      : 'resident-product-mass-atomic-placement-rollback-no-history';
  }
  if (mergedResidentProductMass?.status === 'resident-product-mass-merged-gpu-resident') {
    return 'resident-product-mass-merged-gpu-resident';
  }
  if (inputResidentProductMass && emittedResidentProductMass) {
    return 'resident-product-mass-merge-pending';
  }
  if (emittedResidentProductMass) return 'resident-product-mass-emitted-only';
  if (inputResidentProductMass) return 'resident-product-mass-input-only';
  return null;
}

export function preservedResidentProductMassList({
  preserveResidentProductMass = null,
  preserveResidentProductMassHandles = []
} = {}) {
  return [
    preserveResidentProductMass,
    ...(Array.isArray(preserveResidentProductMassHandles) ? preserveResidentProductMassHandles : [])
  ].filter(Boolean);
}

export function isPreservedResidentProductMass(candidate, preservedHandles) {
  return preservedHandles.some((handle) => isSameResidentProductMass(candidate, handle));
}

export function destroyResidentProductMassFromStepRecord(ctx, step, {
  preserveResidentProductMass = null,
  preserveResidentProductMassHandles = [],
  destroyInputResidentProductMass = false,
  preserveBuffers = [],
  ownerManagedResidentProductMassReleases = []
} = {}) {
  const preservedHandles = preservedResidentProductMassList({
    preserveResidentProductMass,
    preserveResidentProductMassHandles
  });
  const preservedBuffers = new Set((preserveBuffers || []).filter(Boolean));
  const cleanupLedger = createResidentBufferLeaseLedger({
    ledgerId: `mls-mpm-resident-step:${step?.particlePingPong?.nextStep ?? 'unknown'}:buffer-cleanup`,
    stateKey: 'mls-mpm-resident-step',
    step: step?.particlePingPong?.nextStep ?? null,
    time: step?.particlePingPong?.nextTime ?? null,
    scope: 'mls-mpm-resident-step-buffer-cleanup'
  });
  const candidates = [
    { role: 'resident-product-mass', handle: step?.residentProductMass || null },
    { role: 'emitted-resident-product-mass', handle: step?.emittedResidentProductMass || ctx.residentProductMassFromReactionStep(step?.reactionStep) },
    { role: 'input-resident-product-mass', handle: destroyInputResidentProductMass ? step?.inputResidentProductMass || null : null }
  ];
  const destroyed = [];
  const skipped = [];
  const pendingCleanupEvents = [];
  for (const { role, handle: residentProductMass } of candidates) {
    if (!residentProductMass) continue;
    const resourceKey = residentProductMassResourceKey(role, residentProductMass);
    registerResidentBufferResource(cleanupLedger, {
      resourceKey,
      resourceKind: 'resident-product-event-buffer',
      stateFamily: 'reaction-products',
      ownerStage: role,
      producerStage: residentProductMass.source || residentProductMass.status,
      source: residentProductMass.source,
      status: residentProductMass.status,
      retained: Boolean(residentProductMass.productEventBufferRetained || residentProductMass.productEventBuffer),
      byteLength: residentProductMass.productEventBufferByteLength,
      rowCount: residentProductMass.productEventRowCount,
      bufferLabel: residentProductMass.productEventBuffer?.label,
      expectedConsumers: ['cleanup']
    });
    const preservedByHandle = isPreservedResidentProductMass(residentProductMass, preservedHandles);
    // Arena-backed product histories are immutable logical views. Successive
    // generations intentionally share one append-only physical buffer, so a
    // buffer alias cannot preserve an older view: doing so would strand its
    // slot viewCount forever. Arena views are preserved only by exact logical
    // handle identity through preservedHandles.
    const preservedByBuffer = Boolean(
      !residentProductHistoryArenaHandleRecords.has(residentProductMass)
      && residentProductMass.productEventBuffer
      && preservedBuffers.has(residentProductMass.productEventBuffer)
    );
    const preserved = preservedByHandle || preservedByBuffer;
    if (preserved) {
      addResidentBufferLease(cleanupLedger, {
        resourceKey,
        consumerStage: 'preserved-resident-product-mass',
        reason: preservedByHandle
          ? 'preserve-resident-product-mass-handle'
          : 'preserve-resident-product-event-buffer'
      });
    }
    if (destroyed.some((item) => isSameResidentProductMass(item, residentProductMass))) continue;
    if (skipped.some((item) => isSameResidentProductMass(item, residentProductMass))) continue;
    const ownerManagedRelease = ownerManagedResidentProductMassReleases.find(
      (entry) => isSameResidentProductMass(
        entry?.residentProductMass,
        residentProductMass
      )
    );
    const cleanupEvent = destroyResidentBufferWithLease(
      cleanupLedger,
      resourceKey,
      () => ownerManagedRelease
        ? ownerManagedRelease.release
        : residentProductMass.destroyResidentProductMassBuffers?.(),
      {
        reason: preserved
          ? 'preserved-for-next-consumer'
          : (ownerManagedRelease
              ? 'resident-output-owner-family-release'
              : 'resident-step-cleanup')
      }
    );
    if (cleanupEvent.status === 'destroy-skipped-active-lease') {
      skipped.push(residentProductMass);
      continue;
    }
    destroyed.push(residentProductMass);
    if (cleanupEvent.completion?.then) pendingCleanupEvents.push(cleanupEvent);
  }
  if (step) {
    step.residentBufferLeaseCleanup = summarizeResidentBufferLeaseLedger(cleanupLedger);
    step.residentBufferLeaseCleanupStatus = step.residentBufferLeaseCleanup.status;
    if (pendingCleanupEvents.length > 0) {
      step.residentProductMassCleanupCompletion = Promise.all(
        pendingCleanupEvents.map((event) => event.completion)
      ).then(() => {
        step.residentBufferLeaseCleanup = summarizeResidentBufferLeaseLedger(
          cleanupLedger
        );
        step.residentBufferLeaseCleanupStatus =
          step.residentBufferLeaseCleanup.status;
        return step.residentBufferLeaseCleanup;
      });
    }
  }
}

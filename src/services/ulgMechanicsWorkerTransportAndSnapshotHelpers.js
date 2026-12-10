import {
  cloneSchroederSplitSpareReserve,
  splitSpareReservesEqual
} from '../runtime/sph/schroederSplitSpareReserve.js';

export const ULG_SPH_PHASE_CARRIER_PLAN_V1_SCHEMA =
  'peercompute.ulg.sph-phase-carrier-plan.v1';
export const ULG_SPH_PHASE_CARRIER_PLAN_V2_SCHEMA =
  'peercompute.ulg.sph-phase-carrier-plan.v2';
export const ULG_SPH_RETAINED_GAS_CELL_EOS_SOURCE_SCHEMA_DEFAULT =
  'peercompute.ulg.sph-retained-gas-cell-eos-source.v5';
export const ULG_SPH_RETAINED_GAS_CELL_EOS_SOURCE_RETIRED_SCHEMAS = new Set([
  'peercompute.ulg.sph-retained-gas-cell-eos-source.v2',
  'peercompute.ulg.sph-retained-gas-cell-eos-source.v3',
  'peercompute.ulg.sph-retained-gas-cell-eos-source.v4'
]);

export const WORKER_GPU_BUFFER_USAGE = Object.freeze({
  MAP_READ: globalThis.GPUBufferUsage?.MAP_READ ?? 1,
  COPY_SRC: globalThis.GPUBufferUsage?.COPY_SRC ?? 4,
  COPY_DST: globalThis.GPUBufferUsage?.COPY_DST ?? 8,
  STORAGE: globalThis.GPUBufferUsage?.STORAGE ?? 128
});

export const WORKER_GPU_MAP_MODE = Object.freeze({
  READ: globalThis.GPUMapMode?.READ ?? 1
});

export const WORKER_EXACT_GAS_PRESSURE_TRANSPORT_RAW_ALIAS_KEYS = new Set([
  'gasPressureCellsBuffer',
  'retainedGasPressureCellsBuffer',
  'pressureInterfaceGasPressureCellsBuffer',
  'gasAuthorityControlBuffer',
  'retainedGasAuthorityControlBuffer',
  'pressureInterfaceGasAuthorityControlBuffer'
]);

export const WORKER_EXACT_GAS_PRESSURE_TRANSPORT_CAPABILITY_KEYS = new Set([
  'releaseAfterFinalConsumerQueue',
  'deferredCleanupReadbackTelemetrySnapshot',
  'releasePromise'
]);

export const WORKER_LOCAL_PRESSURE_AUTHORITY_KEY_SET = new Set([
  'cpuSeededGasPressureAuthority',
  'pressureCompletionReceipt'
]);

export const WORKER_EXACT_GAS_PRESSURE_TRANSPORT_GRAPH_KEYS = Object.freeze([
  'retainedGasCellFieldSource',
  'spatialGasLedgerEosExecution',
  'pressureInterfaceGasCellFieldImport',
  'pressureInterfaceGasCellFieldAdmission',
  'gasCellFieldAdmission',
  'admission',
  'gasCellEosProducerResult',
  'pressureInterfaceForceSolver',
  'retainedGasPressureCellImport'
]);

const WORKER_EXACT_GAS_PRESSURE_TRANSPORT_READINESS_KEYS = Object.freeze([
  'schema',
  'status',
  'ready',
  'localPressureGradientReady',
  'retainedGasCellFieldSourceReady',
  'pressureInterfaceImportReady',
  'pressureInterfaceGasPressureCellRowsBufferRetained',
  'gasPressureCellRowsBufferRetained',
  'pressureInterfaceGasPressureCellRowCount',
  'gasPressureCellRowCount',
  'pressureInterfaceGasPressureCellRowCapacity',
  'gasPressureCellRowCapacity',
  'pressureInterfaceGasPressureCellRowStrideFloats',
  'gasPressureCellRowStrideFloats',
  'pressureInterfaceGasPressureCellRowByteLength',
  'gasPressureCellRowByteLength',
  'gasCellFieldConsumptionApproved',
  'telemetryOnly',
  'bindable',
  'deviceId',
  'computeTaskId',
  'pressureFieldMode',
  'pressureFieldResolution',
  'retainedGasPressureBufferRefs',
  'workerRetainedGasPressureBufferRefs'
]);

export const WORKER_EXACT_GAS_PRESSURE_TRANSPORT_CAPTURE_KEYS = Object.freeze([
  ...new Set([
    ...WORKER_EXACT_GAS_PRESSURE_TRANSPORT_GRAPH_KEYS,
    ...WORKER_EXACT_GAS_PRESSURE_TRANSPORT_RAW_ALIAS_KEYS,
    ...WORKER_EXACT_GAS_PRESSURE_TRANSPORT_READINESS_KEYS
  ])
]);

export const WORKER_SPH_UPLOAD_BUFFER_FIELDS = Object.freeze([
  'stateBuffer',
  'thermoBuffer',
  'identityBuffer',
  'materialPropertyBankWarmInputBuffer',
  'materialPropertyBankParticleSizeBuffer',
  'dispersedMediumOpticsBuffer'
]);

export function normalizeString(value, fallback = null) {
  const text = String(value ?? '').trim();
  return text || fallback;
}

export function cloneAndDeepFreezeWorkerScheduleValue(value) {
  const clone = structuredClone(value);
  const freeze = (entry) => {
    if (!entry || typeof entry !== 'object' || Object.isFrozen(entry)) {
      return entry;
    }
    for (const nested of Object.values(entry)) freeze(nested);
    return Object.freeze(entry);
  };
  return freeze(clone);
}

export function clonePhaseCarrierPlanForParticleCount(
  plan,
  particleCount,
  label = 'phase carrier plan'
) {
  if (plan == null) return null;
  const count = Number(particleCount);
  const countAccepted = Number.isSafeInteger(count) && count > 0;
  if (plan?.schema === ULG_SPH_PHASE_CARRIER_PLAN_V2_SCHEMA) {
    const lineageCapacity = Number(plan?.lineageCapacity);
    const primaryCapacity = Number(plan?.primaryCapacity);
    const phaseLaneCount = Number(plan?.phaseLaneCount);
    const phaseLaneStride = Number(plan?.phaseLaneStride);
    const companionStart = Number(plan?.companionStart);
    const companionCapacity = Number(plan?.companionCapacity);
    const particleCapacity = Number(plan?.particleCapacity);
    const stableLaneAddressPresent = plan.stableLaneAddress !== undefined;
    const phaseCompanionLanesRequiredPresent =
      plan.phaseCompanionLanesRequired !== undefined;
    const reasonPresent = typeof plan.reason === 'string' && plan.reason.trim();
    const laneShapeAccepted =
      (
        phaseLaneCount === 4
        && companionCapacity === 3 * lineageCapacity
        && particleCapacity === 4 * lineageCapacity
      )
      || (
        phaseLaneCount === 1
        && companionCapacity === 0
        && particleCapacity === lineageCapacity
      );
    const accepted = countAccepted
      && plan?.status === 'phase-lane-capacity-ready'
      && Number.isSafeInteger(plan.lineageCapacity)
      && Number.isSafeInteger(plan.primaryCapacity)
      && Number.isSafeInteger(plan.phaseLaneCount)
      && Number.isSafeInteger(plan.phaseLaneStride)
      && Number.isSafeInteger(plan.companionStart)
      && Number.isSafeInteger(plan.companionCapacity)
      && Number.isSafeInteger(plan.particleCapacity)
      && lineageCapacity > 0
      && primaryCapacity === lineageCapacity
      && phaseLaneStride === lineageCapacity
      && companionStart === lineageCapacity
      && laneShapeAccepted
      && particleCapacity === count
      && (!stableLaneAddressPresent || typeof plan.stableLaneAddress === 'string');
    if (accepted) {
      const splitSpareReserve = cloneSchroederSplitSpareReserve(plan, count);
      return {
        ...(splitSpareReserve ? { splitSpareReserve } : {}),
        schema: ULG_SPH_PHASE_CARRIER_PLAN_V2_SCHEMA,
        status: 'phase-lane-capacity-ready',
        lineageCapacity,
        primaryCapacity,
        phaseLaneCount,
        phaseLaneStride,
        companionStart,
        companionCapacity,
        particleCapacity,
        ...(stableLaneAddressPresent
          ? { stableLaneAddress: plan.stableLaneAddress }
          : {}),
        ...(phaseCompanionLanesRequiredPresent
          ? {
              phaseCompanionLanesRequired:
                plan.phaseCompanionLanesRequired === true
            }
          : {}),
        ...(reasonPresent ? { reason: plan.reason.trim() } : {})
      };
    }
  }
  const primaryCapacity = Number(plan?.primaryCapacity);
  const companionStart = Number(plan?.companionStart);
  const companionCapacity = Number(plan?.companionCapacity);
  const particleCapacity = Number(plan?.particleCapacity);
  const accepted = countAccepted
    && plan?.schema === ULG_SPH_PHASE_CARRIER_PLAN_V1_SCHEMA
    && plan.splitSpareReserve == null
    && plan?.status === 'phase-companion-capacity-ready'
    && Number.isSafeInteger(primaryCapacity)
    && primaryCapacity > 0
    && Number.isSafeInteger(companionStart)
    && companionStart === primaryCapacity
    && Number.isSafeInteger(companionCapacity)
    && companionCapacity === primaryCapacity
    && Number.isSafeInteger(particleCapacity)
    && particleCapacity === count
    && companionStart + companionCapacity === count;
  if (!accepted) {
    throw new RangeError(
      `${label} does not match particleCount ${Number.isSafeInteger(count) ? count : 'invalid'}`
    );
  }
  return {
    schema: ULG_SPH_PHASE_CARRIER_PLAN_V1_SCHEMA,
    status: 'phase-companion-capacity-ready',
    primaryCapacity,
    companionStart,
    companionCapacity,
    particleCapacity
  };
}

export function phaseCarrierPlansEqual(left, right) {
  if (left == null || right == null) return left == null && right == null;
  if (
    left.schema !== right.schema
    || left.status !== right.status
    || !splitSpareReservesEqual(left.splitSpareReserve, right.splitSpareReserve)
  ) {
    return false;
  }
  if (left.schema === ULG_SPH_PHASE_CARRIER_PLAN_V2_SCHEMA) {
    return left.lineageCapacity === right.lineageCapacity
      && left.primaryCapacity === right.primaryCapacity
      && left.phaseLaneCount === right.phaseLaneCount
      && left.phaseLaneStride === right.phaseLaneStride
      && left.companionStart === right.companionStart
      && left.companionCapacity === right.companionCapacity
      && left.particleCapacity === right.particleCapacity
      && left.stableLaneAddress === right.stableLaneAddress
      && (left.phaseCompanionLanesRequired === true)
        === (right.phaseCompanionLanesRequired === true);
  }
  return left.primaryCapacity === right.primaryCapacity
    && left.companionStart === right.companionStart
    && left.companionCapacity === right.companionCapacity
    && left.particleCapacity === right.particleCapacity;
}

export function resolveWorkerPhaseCarrierPlan({
  data = null,
  seed = null,
  particleCount = 0
} = {}) {
  const candidates = [
    ['worker rematerialization seed phaseCarrierPlan', seed?.phaseCarrierPlan],
    ['SPH packed state phaseCarrierPlan', data?.sphParticleState?.phaseCarrierPlan],
    ['MLS-MPM packed state phaseCarrierPlan', data?.mlsMpmParticleState?.phaseCarrierPlan],
    ['SPH upload phaseCarrierPlan', data?.sphParticleUpload?.phaseCarrierPlan],
    ['MLS-MPM upload phaseCarrierPlan', data?.mlsMpmParticleUpload?.phaseCarrierPlan]
  ].filter(([, plan]) => plan != null);
  let resolved = null;
  for (const [label, plan] of candidates) {
    const candidate = clonePhaseCarrierPlanForParticleCount(plan, particleCount, label);
    if (resolved && !phaseCarrierPlansEqual(resolved, candidate)) {
      throw new RangeError('worker adopted-storage phaseCarrierPlan metadata conflicts across inputs');
    }
    resolved = candidate;
  }
  return resolved;
}

export function uniqueStringList(values = []) {
  const source = Array.isArray(values) ? values : [];
  return [...new Set(source.map((value) => normalizeString(value, null)).filter(Boolean))];
}

export function firstPositiveInteger(values = [], fallback = 0) {
  for (const value of values) {
    const number = Math.trunc(Number(value));
    if (Number.isFinite(number) && number > 0) return number;
  }
  return Math.max(0, Math.trunc(Number(fallback) || 0));
}

export function isGasPressureBufferRef(ref) {
  const text = String(ref || '').toLowerCase();
  return text.includes('gaspressure')
    || text.includes('gas-pressure')
    || text.includes('gascell')
    || text.includes('gas-cell')
    || text.includes('resident-gas-pressure-cells-buffer');
}

export function workerRetainedGasPressureBufferRefsFrom(value = null) {
  if (!value || typeof value !== 'object') return [];
  return uniqueStringList([
    ...(value.workerRetainedGasPressureBufferRefs || []),
    ...(value.retainedGasCellFieldSource?.workerRetainedGasPressureBufferRefs || []),
    ...(value.pressureInterfaceGasCellFieldAdmission?.workerRetainedGasPressureBufferRefs || []),
    ...(value.gasCellFieldAdmission?.workerRetainedGasPressureBufferRefs || []),
    ...(value.admission?.workerRetainedGasPressureBufferRefs || [])
  ]).filter(isGasPressureBufferRef);
}

export function retainedGasPressureBufferRefsFrom(value = null) {
  if (!value || typeof value !== 'object') return [];
  return uniqueStringList([
    ...(value.retainedGasPressureBufferRefs || []),
    ...(value.retainedGasCellFieldSource?.retainedGasPressureBufferRefs || []),
    ...(value.pressureInterfaceGasCellFieldAdmission?.retainedGasPressureBufferRefs || []),
    ...(value.gasCellFieldAdmission?.retainedGasPressureBufferRefs || []),
    ...(value.admission?.retainedGasPressureBufferRefs || [])
  ]).filter(isGasPressureBufferRef);
}

export function pressureInterfaceSourceKeyBufferReadyFromOptions(options = {}) {
  const field = options?.materialInterfaceField || null;
  return Boolean(
    field
    && (
      field.interfaceSourceKeyBuffer
      || field.sourceKeyBuffer
      || field.interfaceSourceKeyBufferRetained === true
      || field.sourceKeyBufferRetained === true
    )
    && firstPositiveInteger([field.interfaceSourceKeyRowCount, field.sourceKeyRowCount]) > 0
  );
}

export function laneKeyFor(payload = {}) {
  return [
    normalizeString(payload.lease?.laneId ?? payload.lane?.laneId, 'worker-lane:default'),
    normalizeString(payload.lease?.stateKey ?? payload.lane?.stateKey, 'worker-state:default')
  ].join('|');
}

export function laneKeyForParts({ laneId = null, stateKey = null } = {}) {
  return [
    normalizeString(laneId, 'worker-lane:default'),
    normalizeString(stateKey, 'worker-state:default')
  ].join('|');
}

export function isGpuBufferLike(value) {
  return Boolean(
    value
    && typeof value === 'object'
    && (
      value.constructor?.name === 'GPUBuffer'
      || typeof value.mapAsync === 'function'
      || typeof value.getMappedRange === 'function'
    )
  );
}

export function collectLaneOwnedGpuBuffers(
  value,
  buffers,
  seen = new WeakSet(),
  protectedBuffers = null
) {
  if (!value || typeof value !== 'object' || seen.has(value)) return;
  seen.add(value);
  if (isGpuBufferLike(value)) {
    if (!protectedBuffers?.has(value)) buffers.add(value);
    return;
  }
  if (value instanceof Map) {
    for (const entry of value.values()) {
      collectLaneOwnedGpuBuffers(entry, buffers, seen, protectedBuffers);
    }
    return;
  }
  if (Array.isArray(value)) {
    for (const entry of value) {
      collectLaneOwnedGpuBuffers(entry, buffers, seen, protectedBuffers);
    }
    return;
  }
  const prototype = Object.getPrototypeOf(value);
  if (prototype !== Object.prototype && prototype !== null) return;
  for (const [key, entry] of Object.entries(value)) {
    if (key === 'device' || key === 'queue' || typeof entry === 'function') continue;
    collectLaneOwnedGpuBuffers(entry, buffers, seen, protectedBuffers);
  }
}

export function workerLaneSphParticleUploads(record) {
  return new Set([
    record?.adoptedStorageRematerialization?.sphParticleUpload,
    record?.schroederLane?.sphParticleUpload,
    record?.schroederLane?.residentStep?.nextParticleUploads
      ?.sphParticleUpload,
    record?.poisonedCanonicalResidentStep?.nextParticleUploads
      ?.sphParticleUpload,
    record?.poisonedTier0Execution?.finalStep?.nextParticleUploads
      ?.sphParticleUpload,
    record?.poisonedFreshDispersedMediumOpticsReplacement
      ?.sourceSphUpload,
    record?.poisonedFreshDispersedMediumOpticsReplacement
      ?.targetSphUpload,
    record?.poisonedFreshDispersedMediumOpticsCommit?.sourceSphUpload,
    record?.poisonedFreshDispersedMediumOpticsCommit?.targetSphUpload
  ].filter(Boolean));
}

export function protectWorkerSphParticleUploadBuffers(upload, protectedBuffers) {
  for (const field of WORKER_SPH_UPLOAD_BUFFER_FIELDS) {
    const buffer = upload?.[field];
    if (buffer) protectedBuffers.add(buffer);
  }
}

export function exactWorkerSphParticleUploadBorrowCount(upload) {
  try {
    return Math.max(
      0,
      Math.floor(Number(upload?.__ulgActiveBorrowCount) || 0)
    );
  } catch {
    return 0;
  }
}

export function retainGpuBufferRecord(
  record,
  stageId,
  path,
  buffer,
  {
    activeScheduleByLaneKey = null,
    transportStageIds = null
  } = {}
) {
  const ref = `ulg-worker:${record.key}:${stageId}:${path}:${record.nextBufferOrdinal++}`;
  if (
    activeScheduleByLaneKey?.get(record.key)
    && transportStageIds?.has(stageId)
  ) {
    const slot = `${stageId}:${path}`;
    const previousRef = record.scheduleRetainedBufferRefBySlot.get(slot);
    if (previousRef) record.retainedBuffers.delete(previousRef);
    record.scheduleRetainedBufferRefBySlot.set(slot, ref);
  }
  record.retainedBuffers.set(ref, buffer);
  return {
    schema: 'peercompute.ulg.worker-retained-buffer-ref.v0',
    ref,
    stageId,
    path
  };
}

export function exactGasPressureTransportGraphRecords(
  value = null,
  {
    captureKeys = WORKER_EXACT_GAS_PRESSURE_TRANSPORT_CAPTURE_KEYS,
    graphKeys = WORKER_EXACT_GAS_PRESSURE_TRANSPORT_GRAPH_KEYS
  } = {}
) {
  const pending = [value];
  const seen = new Set();
  const records = [];
  const byRecord = new WeakMap();
  const descriptorCache = new WeakMap();
  const prototypeCache = new WeakMap();
  let visited = 0;

  const descriptorSnapshot = (record, key) => {
    let properties = descriptorCache.get(record);
    if (!properties) {
      properties = new Map();
      descriptorCache.set(record, properties);
    }
    if (properties.has(key)) return properties.get(key);
    let descriptor;
    try {
      descriptor = Object.getOwnPropertyDescriptor(record, key);
    } catch (error) {
      const snapshot = Object.freeze({
        present: false,
        accessor: false,
        value: undefined,
        enumerable: false,
        error
      });
      properties.set(key, snapshot);
      return snapshot;
    }
    const snapshot = descriptor
      ? Object.freeze({
          present: true,
          accessor: !Object.hasOwn(descriptor, 'value'),
          value: Object.hasOwn(descriptor, 'value')
            ? descriptor.value
            : undefined,
          enumerable: descriptor.enumerable === true,
          error: null
        })
      : Object.freeze({
          present: false,
          accessor: false,
          value: undefined,
          enumerable: false,
          error: null
        });
    properties.set(key, snapshot);
    return snapshot;
  };

  const prototypeSnapshot = (record) => {
    if (prototypeCache.has(record)) return prototypeCache.get(record);
    let prototype = null;
    let error = null;
    try {
      prototype = Object.getPrototypeOf(record);
    } catch (cause) {
      error = cause;
    }
    const snapshot = Object.freeze({ prototype, error });
    prototypeCache.set(record, snapshot);
    return snapshot;
  };

  const capturePrototypeSchemas = (record) => {
    const schemas = [];
    const prototypeSeen = new Set();
    let cursor = record;
    for (let depth = 0; depth < 32; depth += 1) {
      const { prototype, error } = prototypeSnapshot(cursor);
      if (error) {
        return Object.freeze({
          schemas: Object.freeze(schemas),
          issue: Object.freeze({ kind: 'inspection', error })
        });
      }
      if (!prototype) {
        return Object.freeze({
          schemas: Object.freeze(schemas),
          issue: null
        });
      }
      if (prototypeSeen.has(prototype)) {
        return Object.freeze({
          schemas: Object.freeze(schemas),
          issue: Object.freeze({ kind: 'cycle', error: null })
        });
      }
      prototypeSeen.add(prototype);
      schemas.push(Object.freeze({
        owner: prototype,
        property: descriptorSnapshot(prototype, 'schema')
      }));
      cursor = prototype;
    }
    return Object.freeze({
      schemas: Object.freeze(schemas),
      issue: Object.freeze({ kind: 'limit', error: null })
    });
  };

  while (pending.length > 0) {
    const candidate = pending.shift();
    if (
      !candidate
      || (typeof candidate !== 'object' && typeof candidate !== 'function')
      || seen.has(candidate)
    ) continue;
    if (visited >= 64) {
      const error = new TypeError(
        'Exact gas-pressure worker transport graph exceeds the bounded wrapper depth'
      );
      error.code = 'ERR_ULG_WORKER_GAS_AUTHORITY_GRAPH_LIMIT';
      throw error;
    }
    visited += 1;
    seen.add(candidate);
    records.push(candidate);
    let ownKeys;
    try {
      ownKeys = Reflect.ownKeys(candidate);
    } catch (cause) {
      const error = new TypeError(
        'Exact gas-pressure worker transport own keys could not be inspected'
      );
      error.code = 'ERR_ULG_WORKER_GAS_AUTHORITY_PROPERTY_INSPECTION';
      error.cause = cause;
      throw error;
    }
    for (const key of captureKeys) {
      descriptorSnapshot(candidate, key);
    }
    for (const key of ownKeys) descriptorSnapshot(candidate, key);
    const capture = Object.freeze({
      record: candidate,
      ownKeys: Object.freeze([...ownKeys]),
      properties: descriptorCache.get(candidate),
      prototypeSchemas: capturePrototypeSchemas(candidate)
    });
    byRecord.set(candidate, capture);
    for (const key of graphKeys) {
      const property = capture.properties.get(key);
      if (property.error) {
        const error = new TypeError(
          `Exact gas-pressure worker transport could not inspect ${key}`
        );
        error.code = 'ERR_ULG_WORKER_GAS_AUTHORITY_PROPERTY_INSPECTION';
        error.cause = property.error;
        throw error;
      }
      if (property.accessor) {
        const error = new TypeError(
          `Exact gas-pressure worker transport ${key} must be an own data property`
        );
        error.code = 'ERR_ULG_WORKER_GAS_AUTHORITY_ACCESSOR';
        throw error;
      }
      if (!property.present) continue;
      const nested = property.value;
      if (
        nested
        && (typeof nested === 'object' || typeof nested === 'function')
        && !seen.has(nested)
      ) pending.push(nested);
    }
  }
  return Object.freeze({
    records: Object.freeze(records),
    byRecord
  });
}

export function exactGasPressureTransportGraphCapture(value = null, options = undefined) {
  try {
    return Object.freeze({
      root: value,
      graph: exactGasPressureTransportGraphRecords(value, options),
      error: null
    });
  } catch (error) {
    return Object.freeze({ root: value, graph: null, error });
  }
}

export function exactGasPressureTransportOwnDataProperty(graph, record, key) {
  const property = graph?.byRecord?.get(record)?.properties?.get(key) || null;
  if (!property) return { present: false, value: undefined };
  if (property.error) {
    const error = new TypeError(
      `Exact gas-pressure worker transport could not inspect ${String(key)}`
    );
    error.code = 'ERR_ULG_WORKER_GAS_AUTHORITY_PROPERTY_INSPECTION';
    error.cause = property.error;
    throw error;
  }
  if (property.accessor) {
    const error = new TypeError(
      `Exact gas-pressure worker transport ${String(key)} must be an own data property`
    );
    error.code = 'ERR_ULG_WORKER_GAS_AUTHORITY_ACCESSOR';
    throw error;
  }
  return { present: property.present, value: property.value };
}

export function exactGasPressureTransportMaterializedValue(
  graph,
  value,
  materialized = new Map(),
  isExactAuthoritySourceFn = () => false
) {
  if (!value || (typeof value !== 'object' && typeof value !== 'function')) {
    return value;
  }
  if (isExactAuthoritySourceFn(value)) return value;
  const capture = graph?.byRecord?.get(value) || null;
  if (!capture) return value;
  if (materialized.has(value)) return materialized.get(value);
  const output = Array.isArray(value) ? [] : {};
  materialized.set(value, output);
  for (const key of capture.ownKeys) {
    const property = capture.properties.get(key);
    if (
      !property
      || property.error
      || property.accessor
      || !property.present
      || !property.enumerable
    ) continue;
    const nested = exactGasPressureTransportMaterializedValue(
      graph,
      property.value,
      materialized,
      isExactAuthoritySourceFn
    );
    Object.defineProperty(output, key, {
      enumerable: true,
      configurable: true,
      writable: true,
      value: nested
    });
  }
  return output;
}

export function exactGasPressureAuthoritySourceFromResult(
  value = null,
  isExactAuthoritySourceFn = () => false
) {
  return exactGasPressureTransportGraphRecords(value).records.find((candidate) => (
    isExactAuthoritySourceFn(candidate)
  )) || null;
}

export function exactGasPressureTransportRawAliasIssue(
  graph = null,
  rawAliasKeys = WORKER_EXACT_GAS_PRESSURE_TRANSPORT_RAW_ALIAS_KEYS
) {
  for (const record of graph?.records || []) {
    for (const key of rawAliasKeys) {
      let property;
      try {
        property = exactGasPressureTransportOwnDataProperty(graph, record, key);
      } catch (error) {
        return {
          kind: error?.code === 'ERR_ULG_WORKER_GAS_AUTHORITY_ACCESSOR'
            ? 'accessor'
            : 'inspection',
          key,
          error
        };
      }
      if (property.present) {
        return { kind: 'raw-alias', key, value: property.value };
      }
    }
  }
  return null;
}

export function exactGasPressureTransportProtectedSchemaIssue(
  graph = null,
  {
    isExactAuthoritySourceFn = () => false,
    currentSchema = ULG_SPH_RETAINED_GAS_CELL_EOS_SOURCE_SCHEMA_DEFAULT,
    retiredSchemas = ULG_SPH_RETAINED_GAS_CELL_EOS_SOURCE_RETIRED_SCHEMAS
  } = {}
) {
  for (const record of graph?.records || []) {
    let property;
    try {
      property = exactGasPressureTransportOwnDataProperty(
        graph,
        record,
        'schema'
      );
    } catch (error) {
      return {
        kind: error?.code === 'ERR_ULG_WORKER_GAS_AUTHORITY_ACCESSOR'
          ? 'accessor'
          : 'inspection',
        error
      };
    }
    const exact = isExactAuthoritySourceFn(record);
    if (exact) {
      if (
        !property.present
        || property.value !== currentSchema
      ) {
        return {
          kind: 'exact-schema-mismatch',
          schema: property.value
        };
      }
      continue;
    }
    if (property.value === currentSchema) {
      return {
        kind: 'forged-current-schema',
        schema: property.value
      };
    }
    if (retiredSchemas.has(property.value)) {
      return {
        kind: 'retired-schema',
        schema: property.value
      };
    }
    const prototypeSchemas = graph.byRecord.get(record)?.prototypeSchemas;
    if (prototypeSchemas?.issue) {
      return {
        kind: 'inspection',
        inherited: true,
        error: prototypeSchemas.issue.error || null
      };
    }
    for (const { property: inheritedProperty } of (
      prototypeSchemas?.schemas || []
    )) {
      if (inheritedProperty.error) {
        return {
          kind: 'inspection',
          inherited: true,
          error: inheritedProperty.error
        };
      }
      if (inheritedProperty.accessor) {
        return {
          kind: 'accessor',
          inherited: true,
          error: null
        };
      }
      if (inheritedProperty.value === currentSchema) {
        return {
          kind: 'forged-current-schema',
          inherited: true,
          schema: inheritedProperty.value
        };
      }
      if (retiredSchemas.has(inheritedProperty.value)) {
        return {
          kind: 'retired-schema',
          inherited: true,
          schema: inheritedProperty.value
        };
      }
    }
  }
  return null;
}

export function exactGasPressureTransportExactSources(
  graph = null,
  isExactAuthoritySourceFn = () => false
) {
  return (graph?.records || []).filter((record) => (
    isExactAuthoritySourceFn(record)
  ));
}

export function exactGasPressureTransportApprovedAdmissions(graph = null) {
  const admissions = [];
  for (const record of graph?.records || []) {
    const schema = exactGasPressureTransportOwnDataProperty(
      graph,
      record,
      'schema'
    ).value;
    if (
      schema !== 'peercompute.ulg.pressure-interface-gas-cell-field-admission.v0'
    ) continue;
    const status = exactGasPressureTransportOwnDataProperty(
      graph,
      record,
      'status'
    ).value;
    const approved = exactGasPressureTransportOwnDataProperty(
      graph,
      record,
      'gasCellFieldConsumptionApproved'
    ).value;
    if (
      status !== 'pressure-interface-gas-cell-field-consumption-approved'
      || approved !== true
    ) continue;
    admissions.push(Object.freeze({
      admission: record,
      retainedSource: exactGasPressureTransportOwnDataProperty(
        graph,
        record,
        'retainedGasCellFieldSource'
      ).value
    }));
  }
  return Object.freeze(admissions);
}

export function exactGasPressureTransportBoundary(
  source = null,
  isExactAuthoritySourceFn = () => false
) {
  if (!isExactAuthoritySourceFn(source)) return null;
  return {
    source
  };
}

export function cloneableValueRecord(
  value,
  record,
  stageId,
  path = 'result',
  seen = new WeakSet(),
  gasPressureBoundary = null,
  {
    retainGpuBufferFn = retainGpuBufferRecord,
    isExactAuthoritySourceFn = () => false,
    describeAuthorityFn = (entry) => entry,
    localPressureAuthorityKeys = WORKER_LOCAL_PRESSURE_AUTHORITY_KEY_SET,
    rawAliasKeys = WORKER_EXACT_GAS_PRESSURE_TRANSPORT_RAW_ALIAS_KEYS,
    capabilityKeys = WORKER_EXACT_GAS_PRESSURE_TRANSPORT_CAPABILITY_KEYS
  } = {}
) {
  const opts = {
    retainGpuBufferFn,
    isExactAuthoritySourceFn,
    describeAuthorityFn,
    localPressureAuthorityKeys,
    rawAliasKeys,
    capabilityKeys
  };
  if (value == null) return value;
  if (typeof value === 'function') return null;
  if (isGpuBufferLike(value)) return retainGpuBufferFn(record, stageId, path, value);
  if (ArrayBuffer.isView(value) || value instanceof ArrayBuffer) return value;
  if (typeof value !== 'object') return value;
  if (isExactAuthoritySourceFn(value)) {
    return describeAuthorityFn(value);
  }
  if (seen.has(value)) return null;
  seen.add(value);
  if (Array.isArray(value)) {
    return value.map((entry, index) => {
      const cloned = cloneableValueRecord(
        entry,
        record,
        stageId,
        `${path}.${index}`,
        seen,
        gasPressureBoundary,
        opts
      );
      return cloned === undefined ? null : cloned;
    });
  }
  const out = {};
  for (const [key, entry] of Object.entries(value)) {
    if (key === 'device' || key === 'navigatorRef' || key === 'deviceResult') continue;
    if (localPressureAuthorityKeys.has(key)) continue;
    if (
      gasPressureBoundary
      && (rawAliasKeys.has(key) || capabilityKeys.has(key))
    ) continue;
    if (
      gasPressureBoundary
      && (
        key === 'retainedGasPressureBufferRefs'
        || key === 'workerRetainedGasPressureBufferRefs'
      )
    ) {
      out[key] = [];
      continue;
    }
    if (
      gasPressureBoundary
      && key === 'retainedBufferRefs'
      && Array.isArray(entry)
    ) {
      out[key] = entry.filter((ref) => !isGasPressureBufferRef(ref));
      continue;
    }
    const cloned = cloneableValueRecord(
      entry,
      record,
      stageId,
      `${path}.${key}`,
      seen,
      gasPressureBoundary,
      opts
    );
    if (cloned !== undefined) out[key] = cloned;
  }
  return out;
}

export function positiveByteLength(...values) {
  for (const value of values) {
    const number = Number(value);
    if (Number.isFinite(number) && number > 0) return Math.round(number);
  }
  return 0;
}

export function destroyGpuBufferQuietly(buffer) {
  try {
    buffer?.destroy?.();
  } catch {}
}

export function cloneFloat32Rows(value, expectedLength = null) {
  if (!(ArrayBuffer.isView(value) || value instanceof ArrayBuffer || Array.isArray(value))) {
    return null;
  }
  let rows;
  if (value instanceof Float32Array) {
    rows = new Float32Array(value);
  } else if (ArrayBuffer.isView(value)) {
    rows = new Float32Array(value.buffer.slice(value.byteOffset, value.byteOffset + value.byteLength));
  } else if (value instanceof ArrayBuffer) {
    rows = new Float32Array(value.slice(0));
  } else {
    rows = new Float32Array(value);
  }
  if (expectedLength != null && rows.length < expectedLength) return null;
  return expectedLength != null && rows.length !== expectedLength
    ? new Float32Array(rows.slice(0, expectedLength))
    : rows;
}

export async function readWorkerGpuBufferFloat32({
  device,
  sourceBuffer,
  byteLength,
  floatLength,
  label,
  gpuBufferUsage = WORKER_GPU_BUFFER_USAGE,
  gpuMapMode = WORKER_GPU_MAP_MODE
} = {}) {
  const resolvedByteLength = positiveByteLength(byteLength, floatLength * Float32Array.BYTES_PER_ELEMENT);
  const resolvedFloatLength = Math.max(0, Math.floor(Number(floatLength) || 0));
  if (!device?.createBuffer || !device?.createCommandEncoder || typeof device?.queue?.submit !== 'function') {
    throw new Error(`${label || 'retained-buffer'} readback requires a WebGPU device`);
  }
  if (!sourceBuffer || resolvedByteLength <= 0 || resolvedFloatLength <= 0) {
    throw new Error(`${label || 'retained-buffer'} readback requires a retained source buffer`);
  }
  let readbackBuffer = null;
  try {
    readbackBuffer = device.createBuffer({
      label: `ulg-worker-retained-compact-snapshot-${label || 'buffer'}-readback`,
      size: Math.max(4, resolvedByteLength),
      usage: gpuBufferUsage.MAP_READ | gpuBufferUsage.COPY_DST
    });
    const encoder = device.createCommandEncoder({
      label: `ulg-worker-retained-compact-snapshot-${label || 'buffer'}`
    });
    encoder.copyBufferToBuffer(sourceBuffer, 0, readbackBuffer, 0, Math.max(4, resolvedByteLength));
    device.queue.submit([encoder.finish()]);
    await readbackBuffer.mapAsync(gpuMapMode.READ);
    const mapped = readbackBuffer.getMappedRange(0, Math.max(4, resolvedByteLength));
    const rows = new Float32Array(mapped.slice(0, resolvedFloatLength * Float32Array.BYTES_PER_ELEMENT));
    readbackBuffer.unmap();
    return rows;
  } catch (error) {
    throw new Error(`${label || 'retained-buffer'} readback failed: ${
      error instanceof Error ? error.message : String(error)
    }`);
  } finally {
    try {
      readbackBuffer?.destroy?.();
    } catch {}
  }
}

export async function readWorkerGpuBufferUint32({
  device,
  sourceBuffer,
  byteLength,
  uintLength,
  label,
  gpuBufferUsage = WORKER_GPU_BUFFER_USAGE,
  gpuMapMode = WORKER_GPU_MAP_MODE
} = {}) {
  const resolvedUintLength = Math.max(0, Math.floor(Number(uintLength) || 0));
  const resolvedByteLength =
    resolvedUintLength * Uint32Array.BYTES_PER_ELEMENT;
  const declaredByteLength = Math.floor(Number(byteLength) || 0);
  if (
    !device?.createBuffer
    || !device?.createCommandEncoder
    || typeof device?.queue?.submit !== 'function'
  ) {
    throw new Error(`${label || 'retained-buffer'} readback requires a WebGPU device`);
  }
  if (
    !sourceBuffer
    || resolvedByteLength <= 0
    || resolvedUintLength <= 0
    || declaredByteLength !== resolvedByteLength
    || (Number.isFinite(Number(sourceBuffer.size))
      && Number(sourceBuffer.size) < resolvedByteLength)
  ) {
    throw new Error(`${label || 'retained-buffer'} readback requires a retained source buffer`);
  }
  let readbackBuffer = null;
  try {
    readbackBuffer = device.createBuffer({
      label: `ulg-worker-retained-compact-snapshot-${label || 'buffer'}-readback`,
      size: Math.max(4, resolvedByteLength),
      usage: gpuBufferUsage.MAP_READ | gpuBufferUsage.COPY_DST
    });
    const encoder = device.createCommandEncoder({
      label: `ulg-worker-retained-compact-snapshot-${label || 'buffer'}`
    });
    encoder.copyBufferToBuffer(
      sourceBuffer,
      0,
      readbackBuffer,
      0,
      Math.max(4, resolvedByteLength)
    );
    device.queue.submit([encoder.finish()]);
    await readbackBuffer.mapAsync(gpuMapMode.READ);
    const mapped = readbackBuffer.getMappedRange(0, Math.max(4, resolvedByteLength));
    const rows = new Uint32Array(
      mapped.slice(0, resolvedUintLength * Uint32Array.BYTES_PER_ELEMENT)
    );
    if (rows.length !== resolvedUintLength) {
      throw new Error(`${label || 'retained-buffer'} readback returned incomplete rows`);
    }
    readbackBuffer.unmap();
    return rows;
  } catch (error) {
    throw new Error(`${label || 'retained-buffer'} readback failed: ${
      error instanceof Error ? error.message : String(error)
    }`);
  } finally {
    try {
      readbackBuffer?.destroy?.();
    } catch {}
  }
}

export async function cloneWorkerGpuBufferForCompactSnapshot({
  device,
  sourceBuffer,
  byteLength,
  label,
  gpuBufferUsage = WORKER_GPU_BUFFER_USAGE
} = {}) {
  const resolvedByteLength = positiveByteLength(byteLength);
  if (!device?.createBuffer || !device?.createCommandEncoder || typeof device?.queue?.submit !== 'function') {
    throw new Error(`${label || 'compact-snapshot-source'} clone requires a WebGPU device`);
  }
  if (!sourceBuffer || resolvedByteLength <= 0) {
    throw new Error(`${label || 'compact-snapshot-source'} clone requires a retained source buffer`);
  }
  const clone = device.createBuffer({
    label: `ulg-worker-retained-compact-snapshot-${label || 'source'}-export-source`,
    size: Math.max(4, resolvedByteLength),
    usage: gpuBufferUsage.STORAGE | gpuBufferUsage.COPY_SRC | gpuBufferUsage.COPY_DST
  });
  try {
    const encoder = device.createCommandEncoder({
      label: `ulg-worker-retained-compact-snapshot-${label || 'source'}-export-source-copy`
    });
    encoder.copyBufferToBuffer(sourceBuffer, 0, clone, 0, Math.max(4, resolvedByteLength));
    device.queue.submit([encoder.finish()]);
    return clone;
  } catch (error) {
    destroyGpuBufferQuietly(clone);
    throw error;
  }
}

export function compactSnapshotExportSourcesBlocked({
  reason,
  laneId = null,
  stateKey = null,
  sourceStageId = 'g2p',
  source = null,
  error = null
} = {}) {
  return {
    schema: 'peercompute.ulg.worker-retained-compact-snapshot-export-sources.v0',
    status: 'worker-retained-compact-snapshot-export-sources-blocked',
    reason,
    laneId: normalizeString(laneId, null),
    stateKey: normalizeString(stateKey, null),
    sourceStageId,
    stateBufferRetained: Boolean(source?.stateBuffer),
    mechanicsBufferRetained: Boolean(source?.mechanicsBuffer),
    stateBufferByteLength: positiveByteLength(source?.stateBufferByteLength),
    mechanicsBufferByteLength: positiveByteLength(source?.mechanicsBufferByteLength),
    exportOwnedStateBufferReady: false,
    exportOwnedMechanicsBufferReady: false,
    exportOwnedSourceReady: false,
    errorName: error instanceof Error ? error.name : null,
    errorMessage: error instanceof Error ? error.message : (error ? String(error) : null)
  };
}

export function compactSnapshotExportSourcesSummary(sources = null) {
  if (!sources) return null;
  return {
    schema: sources.schema || 'peercompute.ulg.worker-retained-compact-snapshot-export-sources.v0',
    status: sources.status || null,
    reason: sources.reason || null,
    laneId: sources.laneId ?? null,
    stateKey: sources.stateKey ?? null,
    sourceStageId: sources.sourceStageId ?? null,
    stateBufferByteLength: sources.stateBufferByteLength ?? null,
    mechanicsBufferByteLength: sources.mechanicsBufferByteLength ?? null,
    exportOwnedStateBufferReady: sources.exportOwnedStateBufferReady === true,
    exportOwnedMechanicsBufferReady: sources.exportOwnedMechanicsBufferReady === true,
    exportOwnedSourceReady: sources.exportOwnedSourceReady === true,
    errorName: sources.errorName ?? null,
    errorMessage: sources.errorMessage ?? null
  };
}

export function releaseCompactSnapshotExportSources(record) {
  const sources = record?.compactSnapshotExportSources;
  if (!sources?.exportOwnedSourceReady) return;
  destroyGpuBufferQuietly(sources.stateBuffer);
  destroyGpuBufferQuietly(sources.mechanicsBuffer);
}

export async function captureUlgMechanicsResidentStageWorkerCompactSnapshotExportSources({
  device = null,
  record = null,
  source = null,
  laneId = null,
  stateKey = null,
  sourceStageId = 'g2p'
} = {}) {
  if (!record || typeof record !== 'object') {
    return compactSnapshotExportSourcesBlocked({
      reason: 'worker-retained-compact-snapshot-export-sources-record-required',
      laneId,
      stateKey,
      sourceStageId,
      source
    });
  }
  const stateByteLength = positiveByteLength(source?.stateBufferByteLength);
  const mechanicsByteLength = positiveByteLength(source?.mechanicsBufferByteLength);
  if (!source?.stateBuffer || !source?.mechanicsBuffer || stateByteLength <= 0 || mechanicsByteLength <= 0) {
    const blocked = compactSnapshotExportSourcesBlocked({
      reason: 'worker-retained-compact-snapshot-export-sources-require-g2p-state-and-mechanics',
      laneId,
      stateKey,
      sourceStageId,
      source
    });
    releaseCompactSnapshotExportSources(record);
    record.compactSnapshotExportSources = blocked;
    return blocked;
  }
  if (!device?.createBuffer || !device?.createCommandEncoder || typeof device?.queue?.submit !== 'function') {
    const blocked = compactSnapshotExportSourcesBlocked({
      reason: 'worker-retained-compact-snapshot-export-sources-require-webgpu-device',
      laneId,
      stateKey,
      sourceStageId,
      source
    });
    releaseCompactSnapshotExportSources(record);
    record.compactSnapshotExportSources = blocked;
    return blocked;
  }
  let stateBuffer = null;
  let mechanicsBuffer = null;
  try {
    stateBuffer = await cloneWorkerGpuBufferForCompactSnapshot({
      device,
      sourceBuffer: source.stateBuffer,
      byteLength: stateByteLength,
      label: 'sph-state'
    });
    mechanicsBuffer = await cloneWorkerGpuBufferForCompactSnapshot({
      device,
      sourceBuffer: source.mechanicsBuffer,
      byteLength: mechanicsByteLength,
      label: 'mls-mpm-mechanics'
    });
    releaseCompactSnapshotExportSources(record);
    const ready = {
      schema: 'peercompute.ulg.worker-retained-compact-snapshot-export-sources.v0',
      status: 'worker-retained-compact-snapshot-export-sources-ready',
      reason: 'export-owned-g2p-sources-captured-before-stage-output-expiry',
      laneId: normalizeString(laneId, null),
      stateKey: normalizeString(stateKey, null),
      sourceStageId,
      stateBuffer,
      mechanicsBuffer,
      stateBufferByteLength: stateByteLength,
      mechanicsBufferByteLength: mechanicsByteLength,
      exportOwnedStateBufferReady: true,
      exportOwnedMechanicsBufferReady: true,
      exportOwnedSourceReady: true
    };
    record.compactSnapshotExportSources = ready;
    return compactSnapshotExportSourcesSummary(ready);
  } catch (error) {
    destroyGpuBufferQuietly(stateBuffer);
    destroyGpuBufferQuietly(mechanicsBuffer);
    const blocked = compactSnapshotExportSourcesBlocked({
      reason: 'worker-retained-compact-snapshot-export-sources-copy-failed',
      laneId,
      stateKey,
      sourceStageId,
      source,
      error
    });
    releaseCompactSnapshotExportSources(record);
    record.compactSnapshotExportSources = blocked;
    return blocked;
  }
}

export function workerStageRetainedByteLength(result = {}) {
  return positiveByteLength(
    result.stateBufferByteLength,
    result.nextParticleStateBufferByteLength,
    result.state?.byteLength
  )
    + positiveByteLength(
      result.thermoBufferByteLength,
      result.nextParticleThermoBufferByteLength,
      result.thermo?.byteLength
    )
    + positiveByteLength(
      result.mechanicsBufferByteLength,
      result.nextParticleMechanicsBufferByteLength,
      result.mechanics?.byteLength
    )
    + positiveByteLength(
      result.gridBufferByteLength,
      result.gridNodes?.byteLength
    )
    + positiveByteLength(
      result.updatedGridBufferByteLength,
      result.updatedGridNodes?.byteLength
    )
    + positiveByteLength(
      result.pressureInterfaceForceRowsBufferByteLength,
      result.forceRowsBufferByteLength,
      result.forceRowByteLength
    )
    + positiveByteLength(
      result.pressureInterfaceGasPressureCellRowByteLength,
      result.gasPressureCellRowByteLength,
      result.gasPressureCellRowsBufferByteLength
    )
    + positiveByteLength(
      result.productEventBufferByteLength,
      result.residentProductMass?.productEventBufferByteLength
    )
    + positiveByteLength(
      result.spatialGasLedgerBufferByteLength,
      result.compactSpatialGasReadbackByteLength
    );
}

export function workerStageCopyBudget({ result = {}, readbackMode = null } = {}) {
  const retainedBytes = workerStageRetainedByteLength(result);
  const noFullReadback = readbackMode === 'no-full-readback'
    || result.readbackMode === 'no-full-readback'
    || result.normalHotLoopReadbackFree === true;
  return {
    schema: 'peercompute.compute.gpu-resident-lane-copy-budget.v0',
    uploadBytes: 0,
    readbackBytes: noFullReadback ? 0 : retainedBytes,
    retainedBytes,
    compactSummaryBytes: 0,
    fullReadbackReason: noFullReadback ? null : 'worker-stage-full-readback-mode'
  };
}

export function retainedRefsForStageResult(stageId, result = {}) {
  const refs = [];
  const gpuResult = result.gpuResult || {};
  if (stageId === 'p2g' && (result.gridBuffer || gpuResult.gridBuffer || result.gridBufferByteLength > 0)) {
    refs.push('mls-mpm-p2g-grid-buffer');
  }
  if (stageId === 'gridUpdate' && (
    result.updatedGridBuffer
    || gpuResult.updatedGridBuffer
    || result.updatedGridBufferByteLength > 0
  )) {
    refs.push('mls-mpm-grid-update-buffer');
  }
  if (stageId === 'pressureInterface' && (
    result.pressureInterfaceForceRowsRetained
    || result.forceRowValues instanceof Float32Array
    || result.forceRowByteLength > 0
  )) {
    refs.push('pressure-interface-force-rows-buffer');
  }
  if (stageId === 'pressureInterface' && (
    result.interfaceSourceKeyBufferConsumed === true
    || result.interfaceSourceKeyBufferObserved === true
    || result.pressureInterfaceForceSolver?.interfaceSourceKeyBufferConsumed === true
    || result.pressureInterfaceForceSolver?.interfaceSourceKeyBufferObserved === true
    || result.materialInterfaceField?.interfaceSourceKeyBufferRetained === true
  )) {
    refs.push('sph-interface-source-key-buffer');
  }
  if (stageId === 'spatialGasLedgerProducer' && (
    result.spatialGasLedgerRowsBufferRetained
    || result.spatialGasLedgerRowsBuffer
  )) {
    refs.push('resident-spatial-gas-species-ledger-buffer');
  }
  if (stageId === 'gasCellEosProducer' && (
    result.gasPressureCellRowsBufferRetained
    || result.pressureInterfaceGasPressureCellRowsBufferRetained
    || result.gasPressureCellsBuffer
  )) {
    refs.push('resident-gas-pressure-cells-buffer');
  }
  if (stageId === 'g2p') {
    if (result.stateBuffer || gpuResult.stateBuffer || result.state instanceof Float32Array || result.stateBufferByteLength > 0) {
      refs.push('sph-state-buffer');
    }
    if (
      result.mechanicsBuffer
      || gpuResult.mechanicsBuffer
      || result.mechanics instanceof Float32Array
      || result.mechanicsBufferByteLength > 0
    ) {
      refs.push('mls-mpm-mechanics-buffer');
    }
  }
  if (stageId === 'thermalPhase') {
    if (result.stateBuffer || gpuResult.stateBuffer || result.state instanceof Float32Array || result.stateBufferByteLength > 0) {
      refs.push('sph-state-buffer');
    }
    if (result.thermoBuffer || gpuResult.thermoBuffer || result.thermo instanceof Float32Array || result.thermoBufferByteLength > 0) {
      refs.push('sph-thermo-buffer');
    }
  }
  if (stageId === 'reactionProduct') {
    if (result.stateBuffer || gpuResult.stateBuffer || result.state instanceof Float32Array || result.stateBufferByteLength > 0) {
      refs.push('sph-state-buffer');
    }
    if (result.thermoBuffer || gpuResult.thermoBuffer || result.thermo instanceof Float32Array || result.thermoBufferByteLength > 0) {
      refs.push('sph-thermo-buffer');
    }
    if (result.mechanicsBuffer || gpuResult.mechanicsBuffer || result.mechanics instanceof Float32Array || result.mechanicsBufferByteLength > 0) {
      refs.push('mls-mpm-mechanics-buffer');
    }
    if (
      result.residentProductMass?.productEventBufferRetained
      || result.residentProductMassBufferRetained
      || result.reactionSummary?.productEventBufferRetained
    ) {
      refs.push('resident-product-mass-buffer');
    }
  }
  return refs;
}

export function retainedWorkerRefs(value = {}, out = []) {
  if (!value || typeof value !== 'object') return out;
  if (value.schema === 'peercompute.ulg.worker-retained-buffer-ref.v0' && value.ref) {
    out.push(value.ref);
    return out;
  }
  if (ArrayBuffer.isView(value) || value instanceof ArrayBuffer) return out;
  for (const entry of Object.values(value)) retainedWorkerRefs(entry, out);
  return out;
}

export function writeWorkerStorageBuffer(
  device,
  label,
  data,
  gpuBufferUsage = WORKER_GPU_BUFFER_USAGE
) {
  if (!device?.createBuffer || !device.queue?.writeBuffer || !ArrayBuffer.isView(data)) return null;
  const byteLength = Math.max(4, data.byteLength);
  const buffer = device.createBuffer({
    label,
    size: byteLength,
    usage: gpuBufferUsage.STORAGE | gpuBufferUsage.COPY_DST | gpuBufferUsage.COPY_SRC
  });
  if (data.byteLength > 0) device.queue.writeBuffer(buffer, 0, data);
  return buffer;
}

export function hasWorkerRetainedGpuStageOutput(stageId, rawResult = {}) {
  if (!rawResult || typeof rawResult !== 'object') return false;
  if (stageId === 'p2g') {
    return Boolean(rawResult.gridBuffer || rawResult.gpuResult?.gridBuffer);
  }
  if (stageId === 'gridUpdate') {
    return Boolean(rawResult.updatedGridBuffer || rawResult.gpuResult?.updatedGridBuffer);
  }
  if (stageId === 'g2p' || stageId === 'thermalPhase' || stageId === 'reactionProduct') {
    return Boolean(
      rawResult.stateBuffer
      || rawResult.mechanicsBuffer
      || rawResult.thermoBuffer
      || rawResult.gpuResult?.stateBuffer
      || rawResult.gpuResult?.mechanicsBuffer
      || rawResult.gpuResult?.thermoBuffer
    );
  }
  return false;
}

export function sameWorkerQueueFenceFallbackAllowed({
  data,
  rawResult,
  workerDeviceResult,
  stageId
}) {
  return data?.sameWorkerQueueFenceFallback !== false
    && (
      data?.sameWorkerQueueFenceFallback === true
      || workerDeviceResult?.workerDeviceSource === 'offscreen-presentation-worker-device'
      || data?.deviceResult?.workerDeviceSource === 'offscreen-presentation-worker-device'
    )
    && rawResult?.backend === 'webgpu'
    && hasWorkerRetainedGpuStageOutput(stageId, rawResult);
}

export function retainedG2pOutput(record) {
  const g2p = record?.stageResults?.g2p || null;
  const source = g2p?.gpuResult || g2p;
  if (!source?.stateBuffer || !source?.mechanicsBuffer) return null;
  return source;
}

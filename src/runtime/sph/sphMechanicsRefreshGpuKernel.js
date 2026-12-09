import {
  ULG_MLS_MPM_GPU_PARTICLE_BUFFER_SCHEMA,
  ULG_MLS_MPM_GPU_PARTICLE_BUFFER_SET_SCHEMA,
  ULG_SPH_GPU_PARTICLE_BUFFER_SCHEMA
} from '../../../ulg-gpu-abi/src/index.js';
import { mlsMpmMechanicsRefreshWgsl } from '../../../ulg-gpu-abi/src/wgsl.js';
import { composeWgslVariantFromSource } from '../../../ulg-gpu-abi/src/wgslComposer.js';
import { evaluatePolytopeAtlasWgsl } from '../../../ulg-gpu-abi/src/materialFoundationAbi.js';
import { createSphExactMechanicsRefreshWgsl } from './sphExactMechanicsRefreshWgsl.js';
import { prepareSphExactMechanicsRefresh } from './sphExactMechanicsRefreshGpu.js';
import {
  getTriadClosureGpuBinding,
  registerGasResponseTableOnDevice,
  triadClosureMechanicsRefreshWgsl
} from '../material/triadClosureGpuRegistry.js';
import {
  getFoundationPolytopeGpuBinding,
  markPolytopeReceiptCopiedOnDevice,
  ULG_POLYTOPE_RECEIPT_BYTES,
  ULG_POLYTOPE_RECEIPT_WORDS
} from '../material/foundationPolytopeAtlasGpuBridge.js';
import {
  encodeCompiledLawIrMechanicsIntoPass,
  encodeCompiledLawIrReceiptCopy
} from './compiledLawIrLiveRuntime.js';
import { getSphThermalRegionalRadiativeFluxBinding } from './sphThermalRegionalClosureGpu.js';
import { assertSphMechanicsGasLayout } from '../../../ulg-gpu-abi/src/sphGasConstitutive.js';
import { assertSphCondensableInitializationMatches } from './sphCondensableParticleInitialization.js';
import {
  acquireQueueOrderedPooledBuffer,
  computeBufferBinding,
  cancelQueueOrderedCleanupClaim,
  createQueueOrderedCleanupClaimIssuer,
  createCachedExplicitBindGroup,
  createCachedExplicitComputePipeline,
  deferSubmittedWorkCleanup,
  registerQueueOrderedCleanupClaim,
  registerQueueOrderedPooledBufferReturn,
  releaseQueueOrderedPooledBuffer,
  submitQueueOrderedFinalConsumerWork,
  releaseSubmittedWorkCleanupQueueOrdered,
  unwrapWebGpuCacheDevice
} from '../webgpuComputeLayout.js';

const mechanicsMaterialBankWarmInputBufferCache = new WeakMap();
const mechanicsMaterialBankWarmInputEmptyBufferCache = new WeakMap();
import { MATERIAL_PROPERTY_BANK_GPU_WARM_INPUT_ROW_LAYOUT } from '../material/materialPropertyBank.js';
import {
  MLS_MPM_GPU_PARTICLE_MECHANICS_FLOATS,
  SPH_GPU_PARTICLE_STATE_FLOATS,
  SPH_GPU_PARTICLE_THERMO_FLOATS
} from './sphGpuBuffers.js';
import {
  findMechanicsMaterialPhaseRecord,
  ULG_MLS_MPM_MECHANICS_MATERIAL_BANK_WARM_INPUT_CONSUMER_SCHEMA,
  MLS_MPM_MECHANICS_MATERIAL_PHASE_FLOATS,
  ULG_MLS_MPM_MECHANICS_MATERIAL_TABLE_SCHEMA
} from './sphMechanicsMaterialTable.js';
import {
  tagWebGpuBufferDevice,
  typedArrayContentFingerprint,
  webGpuBufferDevice,
  webGpuDeviceId
} from './sphGpuDeviceIdentity.js';
import {
  appendGpuReadbackTelemetryObservation,
  createGpuReadbackTelemetry
} from './sphGpuReadbackTelemetry.js';

export const ULG_MLS_MPM_MECHANICS_REFRESH_SCHEMA = 'peercompute.ulg.mls-mpm-mechanics-refresh.v0';
const mechanicsRefreshCleanupClaimIssuer =
  createQueueOrderedCleanupClaimIssuer({
    producerFamily: 'mls-mpm-mechanics-refresh-submitted-work'
  });
export const ULG_MLS_MPM_MECHANICS_MATERIAL_PHASE_UPLOAD_SCHEMA = 'peercompute.ulg.mls-mpm-mechanics-material-phase-upload.v0';

const FULL_READBACK_MODE = 'full-parity-readback';
const NO_FULL_READBACK_MODE = 'no-full-readback';
const PHASE_CHANGE_REST_VOLUME_RATIO_RESET_THRESHOLD = 2;
const exactRefreshPreparations = new WeakMap();

// Bookkeeping only: each standard runner's private map is the actual issuer.
// A seal created directly with this helper cannot authenticate a stage.
export function createPostMechanicsStageOutputSeal(result, inputs, { onLastRelease = null } = {}) {
  const output = Object.freeze(Object.fromEntries([
    'stateBuffer', 'thermoBuffer', 'mechanicsBuffer', 'residentProductMass'
  ].map((key) => [key, result[key] ?? null])));
  const historyFields = ['productEventBuffer', 'productEventBufferByteLength', 'productEventRowCount',
    'productEventStrideFloats', 'productEventStrideBytes', 'reactionPlacementRolledBack',
    'reactionPlacementTransactionOutcome'];
  const history = output.residentProductMass;
  const historySnapshot = history ? historyFields.map((key) => [key, history[key]]) : [];
  // These fields select/own the continuation. Protect them as well as the
  // buffers: a changed summary must not skip a real carrier debit while its
  // emitted product history survives, and a new .result cannot redirect the
  // closure's retainedStageSource lookup to a structural copy.
  const selectors = ['result', 'reactionSummary', 'ownsStateBuffer', 'ownsThermoBuffer',
    'ownsMechanicsBuffer', 'componentOwnership', 'bufferOwnership'];
  const selectorSnapshot = selectors.map((key) => [key, result[key]]);
  const nestedSelectors = ['reactionSummary', 'componentOwnership', 'bufferOwnership']
    .filter((key) => result[key] && typeof result[key] === 'object')
    .map((key) => [result[key], Object.entries(result[key])]);
  let held = true;
  let holdCount = 1;
  const releaseHold = () => {
    if (--holdCount !== 0) return;
    const callback = onLastRelease;
    onLastRelease = null;
    callback?.();
  };
  let retired = false;
  const guarded = [];
  for (const [owner, key] of [
    [result, 'destroyOutputParticleBuffers'],
    [result, 'destroyOutputParticleBufferComponents'],
    [output.residentProductMass, 'destroyResidentProductMassBuffers']
  ]) {
    if (typeof owner?.[key] !== 'function') continue;
    const destroy = owner[key];
    const guard = function (...args) {
      if (holdCount) throw new Error('Captured post-mechanics output still has an owner read');
      retired = true;
      return destroy.apply(this, args);
    };
    owner[key] = guard;
    guarded.push([owner, key, guard]);
  }
  const validate = () => {
    if (retired || Object.entries(output).some(([key, value]) => (result[key] ?? null) !== value)
        || historySnapshot.some(([key, value]) => history[key] !== value)
        || selectorSnapshot.some(([key, value]) => result[key] !== value)
        || nestedSelectors.some(([object, entries]) => Object.keys(object).length !== entries.length
          || entries.some(([key, value]) => object[key] !== value))
        || guarded.some(([owner, key, guard]) => owner[key] !== guard)) {
      throw new Error('Captured post-mechanics producer output was changed or retired');
    }
    return true;
  };
  return Object.freeze({ result, inputs: Object.freeze({ ...inputs }), output,
    validate,
    retain() {
      validate();
      if (!held) throw new Error('Captured post-mechanics owner has closed read admission');
      holdCount++;
      let active = true;
      return Object.freeze({
        validate() {
          if (!active) throw new Error('Captured post-mechanics read was released');
          return validate();
        },
        release() { if (!active) return false; active = false; releaseHold(); return true; }
      });
    },
    release() { if (!held) return false; held = false; releaseHold(); return true; } });
}

const mechanicsSourceCaptures = new WeakMap();
export function resolveMlsMpmMechanicsRefreshSourceCapture(result, token) {
  const seal = mechanicsSourceCaptures.get(token);
  if (!seal || seal.result !== result) throw new Error('Unknown mechanics source capture');
  seal.validate();
  return seal;
}

const GPU_BUFFER_USAGE = {
  MAP_READ: globalThis.GPUBufferUsage?.MAP_READ ?? 1,
  COPY_SRC: globalThis.GPUBufferUsage?.COPY_SRC ?? 4,
  COPY_DST: globalThis.GPUBufferUsage?.COPY_DST ?? 8,
  STORAGE: globalThis.GPUBufferUsage?.STORAGE ?? 128,
  UNIFORM: globalThis.GPUBufferUsage?.UNIFORM ?? 64
};

const GPU_MAP_MODE = {
  READ: globalThis.GPUMapMode?.READ ?? 1
};

function finiteNumber(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function mechanicsDeformationDeterminant(mechanics, offset) {
  const a = mechanics[offset];
  const b = mechanics[offset + 1];
  const c = mechanics[offset + 2];
  const d = mechanics[offset + 3];
  const e = mechanics[offset + 4];
  const f = mechanics[offset + 5];
  const g = mechanics[offset + 6];
  const h = mechanics[offset + 7];
  const i = mechanics[offset + 8];
  return a * (e * i - f * h)
    - b * (d * i - f * g)
    + c * (d * h - e * g);
}

function mechanicsAuthorityRowFinite(mechanics, offset) {
  for (let lane = 0; lane < MLS_MPM_GPU_PARTICLE_MECHANICS_FLOATS; lane += 1) {
    if (!Number.isFinite(Number(mechanics[offset + lane]))) return false;
  }
  return true;
}

function determinantMatchesVolumeRatio(mechanics, offset, volumeRatioJ) {
  const determinant = mechanicsDeformationDeterminant(mechanics, offset);
  return Number.isFinite(determinant)
    && Math.abs(determinant - volumeRatioJ)
      <= Math.max(1e-5, Math.abs(volumeRatioJ) * 1e-2);
}

function resetMechanicsDeformation(mechanics, mechanicsOffset, volumeRatioJ = 1) {
  const isotropicScale = Math.cbrt(Math.max(finiteNumber(volumeRatioJ, 1), 1e-20));
  mechanics[mechanicsOffset] = isotropicScale;
  mechanics[mechanicsOffset + 1] = 0;
  mechanics[mechanicsOffset + 2] = 0;
  mechanics[mechanicsOffset + 3] = 0;
  mechanics[mechanicsOffset + 4] = isotropicScale;
  mechanics[mechanicsOffset + 5] = 0;
  mechanics[mechanicsOffset + 6] = 0;
  mechanics[mechanicsOffset + 7] = 0;
  mechanics[mechanicsOffset + 8] = isotropicScale;
  for (let index = 9; index <= 17; index += 1) mechanics[mechanicsOffset + index] = 0;
  mechanics[mechanicsOffset + 18] = volumeRatioJ;
}

function rescaleMechanicsDeformation(
  mechanics,
  mechanicsOffset,
  previousVolumeRatioJ,
  nextVolumeRatioJ
) {
  const ratio = Math.max(
    finiteNumber(nextVolumeRatioJ, 0)
      / Math.max(finiteNumber(previousVolumeRatioJ, 0), 1e-20),
    1e-20
  );
  const scale = Math.cbrt(ratio);
  for (let index = 0; index <= 8; index += 1) {
    mechanics[mechanicsOffset + index] *= scale;
  }
  mechanics[mechanicsOffset + 18] = nextVolumeRatioJ;
}

function shouldResetMechanicsForPhaseChange(mechanics, mechanicsOffset, phaseMechanics, nextRestVolumeM3) {
  const previousRestVolumeM3 = finiteNumber(mechanics[mechanicsOffset + 19], 0);
  if (!(nextRestVolumeM3 > 0)) return false;
  const previousReferenceValid = previousRestVolumeM3 > 0
    && finiteNumber(mechanics[mechanicsOffset + 18], 0) > 0
    && Math.round(finiteNumber(mechanics[mechanicsOffset + 21], 0)) === 1
    && Math.round(finiteNumber(mechanics[mechanicsOffset + 27], 0)) === 1;
  if (!previousReferenceValid) return true;
  const previousSolid = finiteNumber(mechanics[mechanicsOffset + 20], 0) > 0.5;
  const nextSolid = finiteNumber(phaseMechanics.solidFlag, 0) > 0.5;
  const previousEosModelId = Math.round(finiteNumber(mechanics[mechanicsOffset + 26], 0));
  const nextEosModelId = Math.round(finiteNumber(phaseMechanics.eosModelId, 0));
  const mechanicsModelChanged = previousSolid !== nextSolid || previousEosModelId !== nextEosModelId;
  if (!mechanicsModelChanged) return false;
  const ratio = Math.max(
    previousRestVolumeM3 / nextRestVolumeM3,
    nextRestVolumeM3 / previousRestVolumeM3
  );
  return ratio >= PHASE_CHANGE_REST_VOLUME_RATIO_RESET_THRESHOLD;
}

function assertRefreshInputs({ sphParticleState, mlsMpmParticleState, mechanicsMaterialTable }) {
  assertSphMechanicsGasLayout(mechanicsMaterialTable);
  assertSphCondensableInitializationMatches(sphParticleState, mlsMpmParticleState);
  if (sphParticleState?.schema !== ULG_SPH_GPU_PARTICLE_BUFFER_SCHEMA) {
    throw new TypeError('MLS-MPM mechanics refresh requires a packed SPH GPU particle buffer');
  }
  if (mlsMpmParticleState?.schema !== ULG_MLS_MPM_GPU_PARTICLE_BUFFER_SCHEMA) {
    throw new TypeError('MLS-MPM mechanics refresh requires a packed MLS-MPM GPU particle buffer');
  }
  if (sphParticleState.particleCount !== mlsMpmParticleState.particleCount) {
    throw new RangeError('SPH and MLS-MPM particle counts must match for mechanics refresh');
  }
  if (mechanicsMaterialTable?.schema !== ULG_MLS_MPM_MECHANICS_MATERIAL_TABLE_SCHEMA) {
    throw new TypeError('MLS-MPM mechanics refresh requires a mechanics material table');
  }
}

function writeStorageBuffer(device, label, data, extraUsage = 0) {
  const byteLength = Math.max(4, data.byteLength);
  const buffer = device.createBuffer({
    label,
    size: byteLength,
    usage: GPU_BUFFER_USAGE.STORAGE | GPU_BUFFER_USAGE.COPY_DST | extraUsage
  });
  if (data.byteLength > 0) device.queue.writeBuffer(buffer, 0, data);
  return tagWebGpuBufferDevice(buffer, device);
}

function resolveMechanicsMaterialBankWarmInputShaderBinding(device, {
  sphParticleState = null,
  mlsMpmParticleState = null,
  sphParticleUpload = null,
  mlsMpmParticleUpload = null
} = {}) {
  const uploadCandidates = [
    {
      buffer: sphParticleUpload?.materialPropertyBankWarmInputBuffer || null,
      rowCount: sphParticleUpload?.materialPropertyBankWarmInputRowCount,
      source: 'sph-particle-upload'
    },
    {
      buffer: mlsMpmParticleUpload?.materialPropertyBankWarmInputBuffer || null,
      rowCount: mlsMpmParticleUpload?.materialPropertyBankWarmInputRowCount,
      source: 'mls-mpm-particle-upload'
    }
  ];
  for (const candidate of uploadCandidates) {
    const rowCount = Math.max(0, Math.round(finiteNumber(candidate.rowCount, 0)));
    if (candidate.buffer && rowCount > 0) {
      return {
        buffer: candidate.buffer,
        rowCount,
        bufferSource: candidate.source,
        borrowed: true,
        destroy() {}
      };
    }
  }
  const packedCandidates = [
    {
      table: sphParticleState?.materialPropertyBankWarmInputTable,
      source: 'sph-particle-state'
    },
    {
      table: mlsMpmParticleState?.materialPropertyBankWarmInputTable,
      source: 'mls-mpm-particle-state'
    }
  ];
  for (const candidate of packedCandidates) {
    const packedRows = candidate.table?.rows;
    const packedRowCount = Math.max(0, Math.round(finiteNumber(candidate.table?.rowCount, 0)));
    if (packedRows?.byteLength > 0 && packedRowCount > 0) {
      if (typeof globalThis.GPUDevice === 'function' && device instanceof globalThis.GPUDevice) {
        const cacheKeyDevice = unwrapWebGpuCacheDevice(device);
        let rowCache = mechanicsMaterialBankWarmInputBufferCache.get(cacheKeyDevice);
        if (!rowCache) {
          rowCache = new WeakMap();
          mechanicsMaterialBankWarmInputBufferCache.set(cacheKeyDevice, rowCache);
        }
        let cachedBuffer = rowCache.get(packedRows);
        if (!cachedBuffer) {
          cachedBuffer = writeStorageBuffer(
            device,
            'ulg-mls-mpm-mechanics-material-bank-warm-input-rows',
            packedRows
          );
          rowCache.set(packedRows, cachedBuffer);
        }
        return {
          buffer: cachedBuffer,
          rowCount: packedRowCount,
          bufferSource: `${candidate.source}-cached`,
          borrowed: true,
          destroy() {}
        };
      }
      const buffer = writeStorageBuffer(
        device,
        'ulg-mls-mpm-mechanics-material-bank-warm-input-rows',
        packedRows
      );
      return {
        buffer,
        rowCount: packedRowCount,
        bufferSource: candidate.source,
        borrowed: false,
        destroy() {
          buffer.destroy?.();
        }
      };
    }
  }
  if (typeof globalThis.GPUDevice === 'function' && device instanceof globalThis.GPUDevice) {
    const cacheKeyDevice = unwrapWebGpuCacheDevice(device);
    let cachedEmpty = mechanicsMaterialBankWarmInputEmptyBufferCache.get(cacheKeyDevice);
    if (!cachedEmpty) {
      cachedEmpty = writeStorageBuffer(
        device,
        'ulg-mls-mpm-mechanics-material-bank-warm-input-rows-empty',
        new Float32Array(MATERIAL_PROPERTY_BANK_GPU_WARM_INPUT_ROW_LAYOUT.length)
      );
      mechanicsMaterialBankWarmInputEmptyBufferCache.set(cacheKeyDevice, cachedEmpty);
    }
    return {
      buffer: cachedEmpty,
      rowCount: 0,
      bufferSource: 'empty',
      borrowed: true,
      destroy() {}
    };
  }
  const emptyBuffer = writeStorageBuffer(
    device,
    'ulg-mls-mpm-mechanics-material-bank-warm-input-rows-empty',
    new Float32Array(MATERIAL_PROPERTY_BANK_GPU_WARM_INPUT_ROW_LAYOUT.length)
  );
  return {
    buffer: emptyBuffer,
    rowCount: 0,
    bufferSource: 'empty',
    borrowed: false,
    destroy() {
      emptyBuffer.destroy?.();
    }
  };
}

function createOutputStorageBuffer(device, label, byteLength, extraUsage = 0) {
  return tagWebGpuBufferDevice(device.createBuffer({
    label,
    size: Math.max(4, byteLength),
    usage: GPU_BUFFER_USAGE.STORAGE | extraUsage
  }), device);
}

export function uploadMlsMpmMechanicsMaterialPhaseRecords(device, mechanicsMaterialTable) {
  assertSphMechanicsGasLayout(mechanicsMaterialTable);
  if (!device?.createBuffer || !device.queue?.writeBuffer) {
    throw new TypeError('uploadMlsMpmMechanicsMaterialPhaseRecords requires a WebGPU-like device');
  }
  if (mechanicsMaterialTable?.schema !== ULG_MLS_MPM_MECHANICS_MATERIAL_TABLE_SCHEMA) {
    throw new TypeError('MLS-MPM mechanics material phase upload requires a mechanics material table');
  }
  const recordsBuffer = writeStorageBuffer(
    device,
    'ulg-mls-mpm-mechanics-material-phase-records',
    mechanicsMaterialTable.records
  );
  const a4GasTableData = mechanicsMaterialTable.a4GasResponseTable?.data;
  const a4GasResponseTableBuffer = a4GasTableData instanceof Float32Array && a4GasTableData.length > 0
    ? writeStorageBuffer(
      device,
      'ulg-mls-mpm-a4-gas-response-table',
      a4GasTableData
    )
    : null;
  if (a4GasResponseTableBuffer && mechanicsMaterialTable.a4GasResponseStatus) {
    globalThis.__ulgA4GasResponseStatus = Object.freeze({
      ...mechanicsMaterialTable.a4GasResponseStatus,
      gpuTableUploaded: true,
      gpuTableBytes: a4GasTableData.byteLength
    });
    try {
      registerGasResponseTableOnDevice(device, {
        a4GasResponseTable: mechanicsMaterialTable.a4GasResponseTable,
        a4GasResponseByMaterial: mechanicsMaterialTable.a4GasResponseByMaterial
      });
    } catch {
      // Keep registry seeding isolated from minimal mock devices in host tests.
    }
  }
  let destroyed = false;
  return {
    schema: ULG_MLS_MPM_MECHANICS_MATERIAL_PHASE_UPLOAD_SCHEMA,
    status: 'webgpu-uploaded',
    sourceMaterialTableSchema: mechanicsMaterialTable.schema,
    sourceMaterialTableContentFingerprint: typedArrayContentFingerprint(
      mechanicsMaterialTable.records
    ),
    phaseRecordCount: mechanicsMaterialTable.phaseRecordCount,
    recordsByteLength: mechanicsMaterialTable.records.byteLength,
    recordsBuffer,
    materialPhaseBuffer: recordsBuffer,
    a4GasResponseTableBuffer,
    a4GasResponseStatus: mechanicsMaterialTable.a4GasResponseStatus ?? null,
    destroyMechanicsMaterialPhaseUpload() {
      if (destroyed) return;
      destroyed = true;
      recordsBuffer.destroy?.();
      a4GasResponseTableBuffer?.destroy?.();
      this.destroyed = true;
    },
    destroyed: false,
    scientificValidation: false,
    materialValidation: false,
    sphValidation: false,
    fullPhysicsValidation: false
  };
}

export function destroyMlsMpmMechanicsMaterialPhaseUpload(upload) {
  if (!upload) return;
  if (typeof upload.destroyMechanicsMaterialPhaseUpload === 'function') {
    upload.destroyMechanicsMaterialPhaseUpload();
    return;
  }
  upload.recordsBuffer?.destroy?.();
  upload.materialPhaseBuffer?.destroy?.();
  upload.destroyed = true;
}

export function diagnoseUploadedMechanicsMaterialPhaseRecordsMatch(
  upload,
  mechanicsMaterialTable,
  device = null
) {
  const buffer = upload?.recordsBuffer || upload?.materialPhaseBuffer || null;
  const sourceDevice = webGpuBufferDevice(buffer);
  let layoutValid = true;
  try { assertSphMechanicsGasLayout(mechanicsMaterialTable); } catch { layoutValid = false; }
  const tableFingerprint = typedArrayContentFingerprint(
    mechanicsMaterialTable?.records
  );
  const diagnostics = {
    schema:
      'peercompute.ulg.mls-mpm-mechanics-material-phase-upload-match.v0',
    statusUploaded: upload?.status === 'webgpu-uploaded',
    notDestroyed: upload?.destroyed !== true,
    bufferPresent: Boolean(buffer),
    schemaMatch:
      layoutValid && upload?.sourceMaterialTableSchema === mechanicsMaterialTable?.schema,
    fingerprintMatch:
      upload?.sourceMaterialTableContentFingerprint === tableFingerprint,
    countMatch:
      upload?.phaseRecordCount === mechanicsMaterialTable?.phaseRecordCount,
    byteLengthMatch:
      upload?.recordsByteLength === mechanicsMaterialTable?.records?.byteLength,
    sameDevice: !device || sourceDevice === device,
    uploadStatus: upload?.status ?? null,
    uploadDestroyed: upload?.destroyed === true,
    uploadSchema: upload?.sourceMaterialTableSchema ?? null,
    tableSchema: mechanicsMaterialTable?.schema ?? null,
    uploadFingerprint:
      upload?.sourceMaterialTableContentFingerprint ?? null,
    tableFingerprint,
    uploadPhaseRecordCount: upload?.phaseRecordCount ?? null,
    tablePhaseRecordCount: mechanicsMaterialTable?.phaseRecordCount ?? null,
    uploadRecordsByteLength: upload?.recordsByteLength ?? null,
    tableRecordsByteLength: mechanicsMaterialTable?.records?.byteLength ?? null,
    sourceDeviceId: sourceDevice ? webGpuDeviceId(sourceDevice) : null,
    consumerDeviceId: device ? webGpuDeviceId(device) : null
  };
  return Object.freeze({
    ...diagnostics,
    matches: Boolean(
      diagnostics.statusUploaded
      && diagnostics.notDestroyed
      && diagnostics.bufferPresent
      && diagnostics.schemaMatch
      && diagnostics.fingerprintMatch
      && diagnostics.countMatch
      && diagnostics.byteLengthMatch
      && diagnostics.sameDevice
    )
  });
}

export function uploadedMechanicsMaterialPhaseRecordsMatch(
  upload,
  mechanicsMaterialTable,
  device = null
) {
  return diagnoseUploadedMechanicsMaterialPhaseRecordsMatch(
    upload,
    mechanicsMaterialTable,
    device
  ).matches;
}

function createParamsArray({ particleCount, phaseRecordCount, gasConstitutiveOffsetVec4 = 0, materialBankWarmInputRowCount = 0 }) {
  const buffer = new ArrayBuffer(16);
  const view = new DataView(buffer);
  view.setUint32(0, particleCount, true);
  view.setUint32(4, phaseRecordCount, true);
  view.setUint32(8, Math.max(0, Math.round(finiteNumber(materialBankWarmInputRowCount, 0))), true);
  view.setUint32(12, gasConstitutiveOffsetVec4, true);
  return buffer;
}

function materialBankWarmInputConsumerForOutput(mechanicsMaterialTable, {
  shaderBound = false,
  shaderBinding = null,
  shaderRowCount = 0,
  bufferSource = null
} = {}) {
  const consumer = mechanicsMaterialTable?.materialPropertyBankWarmInputConsumer ?? {
    schema: ULG_MLS_MPM_MECHANICS_MATERIAL_BANK_WARM_INPUT_CONSUMER_SCHEMA,
    status: 'no-material-bank-warm-input-table',
    sourceSchema: null,
    sourceRowCount: 0,
    matchedMaterialCount: 0,
    consumer: 'mls-mpm-mechanics-material-table',
    consumedAs: 'non-authoritative-warm-input-metadata-before-closure-derived-mechanics-eos-tables',
    strictSourceOfTruth: false,
    shaderBound: false,
    scientificValidation: false,
    materialValidation: false,
    sphValidation: false,
    fullPhysicsValidation: false
  };
  const boundRowCount = Math.max(0, Math.round(finiteNumber(shaderRowCount, 0)));
  const bound = shaderBound === true && boundRowCount > 0;
  return {
    ...consumer,
    status: bound
      ? 'mechanics-material-bank-warm-inputs-bound-in-shader'
      : consumer.status,
    consumedAs: bound
      ? 'non-authoritative-shader-bound-warm-input-metadata-before-closure-derived-mechanics-eos-tables'
      : consumer.consumedAs,
    shaderBound: bound,
    shaderBinding: bound ? shaderBinding : null,
    shaderRowCount: bound ? boundRowCount : 0,
    bufferSource: bound ? bufferSource : null
  };
}

async function readBuffer(device, sourceBuffer, byteLength) {
  const readback = device.createBuffer({
    label: 'ulg-mls-mpm-mechanics-refresh-readback',
    size: Math.max(4, byteLength),
    usage: GPU_BUFFER_USAGE.MAP_READ | GPU_BUFFER_USAGE.COPY_DST
  });
  const encoder = device.createCommandEncoder();
  encoder.copyBufferToBuffer(sourceBuffer, 0, readback, 0, byteLength);
  device.queue.submit([encoder.finish()]);
  await readback.mapAsync(GPU_MAP_MODE.READ);
  const copy = readback.getMappedRange().slice(0);
  readback.unmap();
  readback.destroy?.();
  return copy;
}

function outputEnvelope({
  backend,
  sphParticleState,
  mlsMpmParticleState,
  mechanicsMaterialTable,
  mechanics,
  mechanicsBuffer = null,
  mechanicsBufferByteLength = 0,
  mechanicsMaterialPhaseUpload = null,
  mechanicsMaterialPhaseUploadReused = false,
  retainedOutputParticleBuffers = false,
  readbackMode = FULL_READBACK_MODE,
  outputBufferInitializationMode = null,
  destroyOutputParticleBuffers = null,
  mechanicsMaterialBankWarmInputShaderBinding = null,
  authorityValidationStatus = 'not-observed',
  authorityValidationFailureCount = null,
  authorityValidationBuffer = null,
  polytopeAtlasBound = false,
  polytopeAtlasGeneration = 0,
  readbackTelemetry = createGpuReadbackTelemetry({
    scope: 'mls-mpm-mechanics-refresh',
    complete: false,
    unknownSources: ['unclassified-mechanics-refresh-backend']
  })
}) {
  const mechanicsMaterialBankWarmInputConsumer = materialBankWarmInputConsumerForOutput(
    mechanicsMaterialTable,
    mechanicsMaterialBankWarmInputShaderBinding || {}
  );
  return {
    schema: ULG_MLS_MPM_MECHANICS_REFRESH_SCHEMA,
    backend,
    status: 'mechanics-constitutive-refresh-executed',
    particleCount: sphParticleState.particleCount,
    mechanicsMaterialTableSchema: mechanicsMaterialTable.schema,
    phaseRecordCount: mechanicsMaterialTable.phaseRecordCount,
    sourceSchema: mlsMpmParticleState.schema,
    targetSchema: ULG_MLS_MPM_GPU_PARTICLE_BUFFER_SET_SCHEMA,
    mechanicsStrideFloats: MLS_MPM_GPU_PARTICLE_MECHANICS_FLOATS,
    mechanics,
    mechanicsBuffer,
    mechanicsBufferByteLength,
    mechanicsMaterialPhaseUploadStatus: mechanicsMaterialPhaseUpload?.status ?? null,
    mechanicsMaterialPhaseUploadReused: Boolean(mechanicsMaterialPhaseUploadReused),
    mechanicsMaterialPhaseRecordsByteLength: mechanicsMaterialPhaseUpload?.recordsByteLength
      ?? mechanicsMaterialTable.records.byteLength,
    mechanicsMaterialBankWarmInputConsumer,
    mechanicsMaterialBankWarmInputRowCount:
      mechanicsMaterialBankWarmInputConsumer.sourceRowCount
        ?? mechanicsMaterialTable.materialPropertyBankWarmInputRowCount
        ?? 0,
    mechanicsMaterialBankWarmInputMatchedMaterialCount:
      mechanicsMaterialBankWarmInputConsumer.matchedMaterialCount
        ?? mechanicsMaterialTable.materialPropertyBankWarmInputMatchedMaterialCount
        ?? 0,
    retainedOutputParticleBuffers,
    readbackMode,
    outputBufferInitializationMode,
    authorityValidationStatus,
    authorityValidationFailureCount,
    authorityValidationBuffer,
    polytopeAtlasBound: Boolean(polytopeAtlasBound),
    polytopeAtlasGeneration: Number(polytopeAtlasGeneration) || 0,
    fullReadbackPerformed: readbackMode !== NO_FULL_READBACK_MODE,
    fullParticleReadbackPerformed:
      readbackMode !== NO_FULL_READBACK_MODE,
    fullParticleReadbackFree:
      readbackMode === NO_FULL_READBACK_MODE,
    ...readbackTelemetry,
    destroyOutputParticleBuffers,
    scientificValidation: false,
    materialValidation: false,
    sphValidation: false,
    fullPhysicsValidation: false
  };
}

export function refreshMlsMpmMechanicsCpu({
  sphParticleState,
  mlsMpmParticleState,
  mechanicsMaterialTable,
  sourceState = sphParticleState?.state,
  sourceThermo = sphParticleState?.thermo,
  sourceMechanics = mlsMpmParticleState?.mechanics
} = {}) {
  assertRefreshInputs({ sphParticleState, mlsMpmParticleState, mechanicsMaterialTable });
  const state = sourceState || sphParticleState.state;
  const thermo = sourceThermo || sphParticleState.thermo;
  const source = sourceMechanics || mlsMpmParticleState.mechanics;
  const mechanics = new Float32Array(source);
  let authorityValidationFailed = false;
  for (let index = 0; index < sphParticleState.particleCount; index += 1) {
    const stateOffset = index * SPH_GPU_PARTICLE_STATE_FLOATS;
    const thermoOffset = index * SPH_GPU_PARTICLE_THERMO_FLOATS;
    const mechanicsOffset = index * MLS_MPM_GPU_PARTICLE_MECHANICS_FLOATS;
    const massKg = Number(state[stateOffset + 3]);
    if (massKg === 0) continue;
    if (!Number.isFinite(massKg) || massKg < 0) {
      authorityValidationFailed = true;
      break;
    }
    const materialId = Number(thermo[thermoOffset]);
    const phaseId = Number(thermo[thermoOffset + 1]);
    if (!Number.isFinite(materialId) || !Number.isFinite(phaseId)) {
      authorityValidationFailed = true;
      break;
    }
    const phaseMechanics = findMechanicsMaterialPhaseRecord(mechanicsMaterialTable, materialId, phaseId, thermo[thermoOffset + 2]);
    const phaseMechanicsValues = [
      phaseMechanics.restDensityKgPerM3,
      phaseMechanics.effectiveBulkModulusPa,
      phaseMechanics.shearModulusPa,
      phaseMechanics.lameLambdaPa,
      phaseMechanics.soundSpeedMPerS,
      phaseMechanics.eosModelId,
      phaseMechanics.solidFlag,
      phaseMechanics.status,
      phaseMechanics.dynamicViscosityPaS,
      phaseMechanics.surfaceTensionNPerM
    ];
    const restDensity = Number(thermo[thermoOffset + 3]);
    if (
      phaseMechanics.status !== 1
      || phaseMechanics.soundSpeedMPerS < 0
      || !phaseMechanicsValues.every(Number.isFinite)
      || !Number.isFinite(restDensity)
      || !(restDensity > 0)
      || !mechanicsAuthorityRowFinite(mechanics, mechanicsOffset)
    ) {
      authorityValidationFailed = true;
      break;
    }
    const restVolumeM3 = massKg / restDensity;
    const previousVolumeRatioJ = Number(mechanics[mechanicsOffset + 18]);
    const previousRestVolumeM3 = Number(mechanics[mechanicsOffset + 19]);
    const previousCurrentVolumeM3 = previousVolumeRatioJ * previousRestVolumeM3;
    const previousVolumeAuthorityValid = previousVolumeRatioJ > 0
      && previousRestVolumeM3 > 0
      && Number.isFinite(previousCurrentVolumeM3)
      && previousCurrentVolumeM3 > 0
      && Math.round(mechanics[mechanicsOffset + 21]) === 1
      && Math.round(mechanics[mechanicsOffset + 27]) === 1
      && determinantMatchesVolumeRatio(
        mechanics,
        mechanicsOffset,
        previousVolumeRatioJ
      );
    if (
      !(restVolumeM3 > 0)
      || !Number.isFinite(restVolumeM3)
      || !previousVolumeAuthorityValid
    ) {
      authorityValidationFailed = true;
      break;
    }
    const currentVolumeM3 = previousCurrentVolumeM3;
    const nextVolumeRatioJ = currentVolumeM3 / restVolumeM3;
    if (!(nextVolumeRatioJ > 0) || !Number.isFinite(nextVolumeRatioJ)) {
      authorityValidationFailed = true;
      break;
    }
    if (shouldResetMechanicsForPhaseChange(mechanics, mechanicsOffset, phaseMechanics, restVolumeM3)) {
      resetMechanicsDeformation(mechanics, mechanicsOffset, nextVolumeRatioJ);
    } else {
      rescaleMechanicsDeformation(
        mechanics,
        mechanicsOffset,
        previousVolumeRatioJ,
        nextVolumeRatioJ
      );
    }
    mechanics[mechanicsOffset + 18] = nextVolumeRatioJ;
    mechanics[mechanicsOffset + 19] = restDensity > 0
      ? restVolumeM3
      : 0;
    mechanics[mechanicsOffset + 20] = phaseMechanics.solidFlag;
    mechanics[mechanicsOffset + 21] = phaseMechanics.status;
    mechanics[mechanicsOffset + 22] = phaseMechanics.effectiveBulkModulusPa;
    mechanics[mechanicsOffset + 23] = phaseMechanics.shearModulusPa;
    mechanics[mechanicsOffset + 24] = phaseMechanics.lameLambdaPa;
    mechanics[mechanicsOffset + 25] = phaseMechanics.soundSpeedMPerS;
    mechanics[mechanicsOffset + 26] = phaseMechanics.eosModelId;
    mechanics[mechanicsOffset + 27] = phaseMechanics.status;
    mechanics[mechanicsOffset + 29] = phaseMechanics.dynamicViscosityPaS;
    mechanics[mechanicsOffset + 30] = phaseMechanics.surfaceTensionNPerM;
    if (
      !mechanicsAuthorityRowFinite(mechanics, mechanicsOffset)
      || !determinantMatchesVolumeRatio(
        mechanics,
        mechanicsOffset,
        nextVolumeRatioJ
      )
    ) {
      authorityValidationFailed = true;
      break;
    }
  }
  const publishedMechanics = authorityValidationFailed
    ? new Float32Array(source)
    : mechanics;
  return outputEnvelope({
    backend: 'cpu-reference',
    sphParticleState,
    mlsMpmParticleState,
    mechanicsMaterialTable,
    mechanics: publishedMechanics,
    mechanicsBufferByteLength: publishedMechanics.byteLength,
    retainedOutputParticleBuffers: false,
    readbackMode: FULL_READBACK_MODE,
    authorityValidationStatus: authorityValidationFailed
      ? 'mechanics-refresh-authority-rejected'
      : 'mechanics-refresh-authority-accepted',
    authorityValidationFailureCount: authorityValidationFailed ? 1 : 0
  });
}

export function createMlsMpmMechanicsRefreshWebGpuEncoderStage(args = {}) {
  const exact = exactRefreshPreparations.get(args) ?? null;
  const {
  device,
  sphParticleState,
  mlsMpmParticleState,
  mechanicsMaterialTable,
  mechanicsMaterialPhaseUpload = null,
  sphParticleUpload = null,
  mlsMpmParticleUpload = null,
  sourceStateBuffer = null,
  sourceThermoBuffer = null,
  sourceMechanicsBuffer = null,
  retainOutputParticleBuffers = false,
  readbackMode = FULL_READBACK_MODE
  } = args;
  assertRefreshInputs({ sphParticleState, mlsMpmParticleState, mechanicsMaterialTable });
  if (!device?.createBuffer || !device.queue?.writeBuffer) {
    throw new TypeError('runMlsMpmMechanicsRefreshWebGpu requires a WebGPU-like device');
  }
  const noFullReadback = readbackMode === NO_FULL_READBACK_MODE;
  const borrowedStateBuffer = sourceStateBuffer || sphParticleUpload?.stateBuffer || null;
  const borrowedThermoBuffer = sourceThermoBuffer || sphParticleUpload?.thermoBuffer || null;
  const borrowedMechanicsBuffer = sourceMechanicsBuffer || mlsMpmParticleUpload?.mechanicsBuffer || null;
  const stateBuffer = borrowedStateBuffer || writeStorageBuffer(device, 'ulg-mls-mpm-mechanics-refresh-source-state', sphParticleState.state);
  const thermoBuffer = borrowedThermoBuffer || writeStorageBuffer(device, 'ulg-mls-mpm-mechanics-refresh-source-thermo', sphParticleState.thermo);
  const mechanicsBuffer = borrowedMechanicsBuffer || writeStorageBuffer(device, 'ulg-mls-mpm-mechanics-refresh-source-mechanics', mlsMpmParticleState.mechanics);
  const borrowedMaterialPhaseUpload = uploadedMechanicsMaterialPhaseRecordsMatch(
    mechanicsMaterialPhaseUpload,
    mechanicsMaterialTable,
    device
  )
    ? mechanicsMaterialPhaseUpload
    : null;
  const localMaterialPhaseUpload = borrowedMaterialPhaseUpload
    ? null
    : uploadMlsMpmMechanicsMaterialPhaseRecords(device, mechanicsMaterialTable);
  const materialPhaseUpload = borrowedMaterialPhaseUpload || localMaterialPhaseUpload;
  const materialPhaseBuffer = materialPhaseUpload.recordsBuffer || materialPhaseUpload.materialPhaseBuffer;
  const materialBankWarmInputBinding = resolveMechanicsMaterialBankWarmInputShaderBinding(device, {
    sphParticleState,
    mlsMpmParticleState,
    sphParticleUpload,
    mlsMpmParticleUpload
  });
  const outputBufferInitializationMode = 'shader-copies-source-mechanics-rows';
  // Never size GPU outputs from the CPU arrays alone: under GPU-resident
  // continuation the CPU copies can be stale or detached (byteLength 0).
  const useQueueOrderedRefreshPool = Boolean(
    readbackMode === NO_FULL_READBACK_MODE
    && typeof globalThis.GPUDevice === 'function'
    && device instanceof globalThis.GPUDevice
  );
  const outMechanicsByteLength = Math.max(
    mlsMpmParticleState.mechanics.byteLength,
    mlsMpmParticleState.particleCount * MLS_MPM_GPU_PARTICLE_MECHANICS_FLOATS * Float32Array.BYTES_PER_ELEMENT
  );
  const outMechanicsUsage = GPU_BUFFER_USAGE.STORAGE | GPU_BUFFER_USAGE.COPY_SRC;
  const outMechanicsBuffer = useQueueOrderedRefreshPool
    ? registerQueueOrderedPooledBufferReturn(
        tagWebGpuBufferDevice(
          acquireQueueOrderedPooledBuffer(device, {
            bucketKey: 'ulg-mls-mpm-mechanics-refresh-output-mechanics',
            label: 'ulg-mls-mpm-mechanics-refresh-output-mechanics',
            size: outMechanicsByteLength,
            usage: outMechanicsUsage
          }),
          device
        ),
        device,
        {
          bucketKey: 'ulg-mls-mpm-mechanics-refresh-output-mechanics',
          size: outMechanicsByteLength,
          usage: outMechanicsUsage
        }
      )
    : createOutputStorageBuffer(
        device,
        'ulg-mls-mpm-mechanics-refresh-output-mechanics',
        outMechanicsByteLength,
        GPU_BUFFER_USAGE.COPY_SRC
      );
  const paramsUsage = GPU_BUFFER_USAGE.UNIFORM | GPU_BUFFER_USAGE.COPY_DST;
  const paramsBuffer = useQueueOrderedRefreshPool
    ? acquireQueueOrderedPooledBuffer(device, {
        bucketKey: 'ulg-mls-mpm-mechanics-refresh-params',
        label: 'ulg-mls-mpm-mechanics-refresh-params',
        size: 16,
        usage: paramsUsage
      })
    : device.createBuffer({
        label: 'ulg-mls-mpm-mechanics-refresh-params',
        size: 16,
        usage: paramsUsage
      });
  device.queue.writeBuffer(paramsBuffer, 0, createParamsArray({
    particleCount: sphParticleState.particleCount,
    phaseRecordCount: mechanicsMaterialTable.phaseRecordCount,
    gasConstitutiveOffsetVec4: mechanicsMaterialTable.gasConstitutiveOffsetVec4 ?? 0,
    materialBankWarmInputRowCount: materialBankWarmInputBinding.rowCount
  }));
  const authorityValidationUsage = GPU_BUFFER_USAGE.STORAGE
    | GPU_BUFFER_USAGE.COPY_DST
    | GPU_BUFFER_USAGE.COPY_SRC;
  const authorityValidationByteLength = ULG_POLYTOPE_RECEIPT_BYTES;
  const poolAuthorityValidation = Boolean(useQueueOrderedRefreshPool);
  const authorityValidationBuffer = poolAuthorityValidation
    ? registerQueueOrderedPooledBufferReturn(
        acquireQueueOrderedPooledBuffer(device, {
          bucketKey: 'ulg-mls-mpm-mechanics-refresh-authority-validation',
          label: 'ulg-mls-mpm-mechanics-refresh-authority-validation',
          size: authorityValidationByteLength,
          usage: authorityValidationUsage
        }),
        device,
        {
          bucketKey: 'ulg-mls-mpm-mechanics-refresh-authority-validation',
          size: authorityValidationByteLength,
          usage: authorityValidationUsage
        }
      )
    : device.createBuffer({
        label: 'ulg-mls-mpm-mechanics-refresh-authority-validation',
        size: authorityValidationByteLength,
        usage: authorityValidationUsage
      });
  if (exact?.retainAcceptance) exact.retainAcceptanceBuffer(authorityValidationBuffer);
  device.queue.writeBuffer(
    authorityValidationBuffer,
    0,
    new Uint32Array(ULG_POLYTOPE_RECEIPT_WORDS)
  );
  const baseRefreshCode = exact ? createSphExactMechanicsRefreshWgsl() : mlsMpmMechanicsRefreshWgsl;
  const maxStorageSlots = typeof device?.limits?.maxStorageBuffersPerShaderStage === 'number'
    ? device.limits.maxStorageBuffersPerShaderStage
    : 0;
  const polytopeBinding = getFoundationPolytopeGpuBinding(device);
  const polytopeBindingSlot = exact ? 12 : 8;
  const requiredPolytopeStorageSlots = exact ? 9 : 8;
  const usePolytopeAtlas = Boolean(
    polytopeBinding.active
    && polytopeBinding.atlasBuffer
    && maxStorageSlots >= requiredPolytopeStorageSlots
  );
  const triadBinding = getTriadClosureGpuBinding(device);
  const triadPackedBuf = triadBinding.packedTableAndMapBuffer ?? triadBinding.tableBuffer;
  const triadTableSlot = exact
    ? (usePolytopeAtlas ? 10 : 9)
    : (usePolytopeAtlas ? 9 : 8);
  const triadReceiptSlot = triadTableSlot + 1;
  // Packed Triad table+map saves 1 read-only storage slot (2 slots instead of 3:
  // 7 base + exact(0..1) + polytope(0..1) + triadPacked(1) + triadReceipt(1) <= 10/11).
  const requiredTriadStorageSlots = 7 + (exact ? 1 : 0) + (usePolytopeAtlas ? 1 : 0) + 2;
  const useTriadEnvelopes = Boolean(
    triadBinding.active
    && triadPackedBuf
    && triadBinding.receiptBuffer
    && maxStorageSlots >= requiredTriadStorageSlots
  );
  // Live Universal All-Property A3 Mechanics Overlay (alpha_V, G/K, visc) runs as a dedicated
  // 5-storage-buffer (<= 8 Apple Metal safe!) dispatch inside the already-open commitPass —
  // ZERO extra submits, ZERO extra compute passes, ZERO buffer churn, ZERO double thermal expansion!
  const a3MechBinding = !exact ? getSphThermalRegionalRadiativeFluxBinding(device) : null;
  const useUniversalA3MechOverlay = Boolean(
    a3MechBinding?.radiativeFluxBuffer
    && a3MechBinding.radiativeFluxBuffer.destroyed !== true
  );
  const ambientRefPressurePa = Number.isFinite(Number(mechanicsMaterialTable?.ambientPressurePa))
    && Number(mechanicsMaterialTable.ambientPressurePa) > 0
    ? Number(mechanicsMaterialTable.ambientPressurePa)
    : 101325.0;
  const polytopeWgslSnippet = usePolytopeAtlas
    ? /* wgsl */ `
${evaluatePolytopeAtlasWgsl}

@group(0) @binding(${polytopeBindingSlot}) var<storage, read> polytope_atlas: array<f32>;

// Evaluate a single polytope cell at (temperature_k, log_p) inside the bank.
fn eval_polytope_cell_at(
  atlas: ptr<storage, array<f32>, read>,
  base_off: u32,
  cell_idx: u32,
  temperature_k: f32,
  log_p: f32
) -> f32 {
  let r = base_off + 4u + cell_idx * 16u;
  let coeff_off_f = (*atlas)[r + 9u];
  if (coeff_off_f < 0.0) {
    return 0.0;
  }
  let t_min = (*atlas)[r + 2u];
  let t_max = (*atlas)[r + 3u];
  let lp_min = (*atlas)[r + 4u];
  let lp_max = (*atlas)[r + 5u];
  let c0 = u32((*atlas)[r + 6u]) + 1u;
  let c1 = u32((*atlas)[r + 7u]) + 1u;
  let coeff_off = base_off + u32(coeff_off_f);
  let u0 = clamp(2.0 * (temperature_k - t_min) / max(t_max - t_min, 1.0e-30) - 1.0, -1.0, 1.0);
  let u1 = clamp(2.0 * (log_p - lp_min) / max(lp_max - lp_min, 1.0e-30) - 1.0, -1.0, 1.0);
  var b1 = 0.0;
  var b2 = 0.0;
  let two_u0 = 2.0 * u0;
  var val = 0.0;
  for (var step = 0u; step < c0; step = step + 1u) {
    let k0 = c0 - 1u - step;
    let row_val = polytope_clenshaw_1d(atlas, u1, coeff_off + k0 * c1, c1);
    if (k0 == 0u) {
      val = row_val + u0 * b1 - b2;
    } else {
      let b0 = row_val + two_u0 * b1 - b2;
      b2 = b1;
      b1 = b0;
    }
  }
  let valid_mode = (*atlas)[r + 14u];
  return select(val, exp(clamp(val, -80.0, 80.0)), valid_mode > 1.5);
}

// Compute the exact feasible temperature interval [t_lo, t_hi] of a polytope cell at log_p
// by intersecting ALL of its half-space facets (including slanted Clausius-Clapeyron coexistence
// boundaries a_t * T + a_lp * log_p <= b). Returns vec3(t_lo, t_hi, valid_flag).
fn polytope_cell_feasible_t_interval(
  atlas: ptr<storage, array<f32>, read>,
  base_off: u32,
  cell_idx: u32,
  log_p: f32
) -> vec3<f32> {
  let r = base_off + 4u + cell_idx * 16u;
  var t_lo = (*atlas)[r + 2u];
  var t_hi = (*atlas)[r + 3u];
  let facet_count = u32((*atlas)[r + 1u]);
  let facet_off = base_off + u32((*atlas)[r + 8u]);
  for (var f = 0u; f < facet_count; f = f + 1u) {
    let fo = facet_off + f * 4u;
    let a_t = (*atlas)[fo + 0u];
    let a_lp = (*atlas)[fo + 1u];
    let b_val = (*atlas)[fo + 2u];
    let rhs = b_val - a_lp * log_p;
    if (a_t > 1.0e-12) {
      t_hi = min(t_hi, rhs / a_t);
    } else if (a_t < -1.0e-12) {
      t_lo = max(t_lo, rhs / a_t);
    } else if (rhs < 0.0) {
      return vec3<f32>(0.0, 0.0, 0.0);
    }
  }
  if (!(t_lo <= t_hi + 1.0e-4)) {
    return vec3<f32>(0.0, 0.0, 0.0);
  }
  let lo_safe = min(t_lo, t_hi);
  let hi_safe = max(t_lo, t_hi);
  return vec3<f32>(lo_safe, hi_safe, 1.0);
}

// Single-pass bank lookup returning vec4(rho(T, p_ref), rho(T_anchor, p_ref), phase_code, hit_flag).
// T_anchor is chosen ONCE canonically across ALL cells of the matched phase_code at log_p by
// intersecting every cell's slanted half-space facets and selecting the feasible point closest to
// 293.15 K. This guarantees:
//   1. Zero extrapolation past slanted Clausius-Clapeyron facets (strictly inside A x <= b).
//   2. Zero discontinuous density jumps across multi-subcell T partitions (e.g. N2/Ar/Cl/H2O gas).
//   3. Zero step-1 ambient Chebyshev residual shock across solid, liquid, and gas phases.
fn eval_polytope_atlas_bank_2d_with_ref(
  atlas: ptr<storage, array<f32>, read>,
  material_id: f32,
  temperature_k: f32,
  pressure_pa: f32
) -> vec4<f32> {
  let mat_count = u32((*atlas)[0u]);
  if (mat_count == 0u || !(pressure_pa > 0.0) || !(temperature_k > 0.0)) {
    return vec4<f32>(0.0, 0.0, -1.0, 0.0);
  }
  var base_off = 0xffffffffu;
  for (var m = 0u; m < mat_count; m = m + 1u) {
    let d = 4u + m * 4u;
    if (abs((*atlas)[d + 0u] - material_id) < 0.5) {
      base_off = u32((*atlas)[d + 1u]);
      break;
    }
  }
  if (base_off == 0xffffffffu) {
    return vec4<f32>(0.0, 0.0, -1.0, 0.0);
  }
  let count = u32((*atlas)[base_off]);
  if (count == 0u) {
    return vec4<f32>(0.0, 0.0, -1.0, 0.0);
  }
  let log_p = log2(pressure_pa) * 0.3010299956639812;
  var best_idx = 0xffffffffu;
  var best_margin = -1.0e30;
  for (var i = 0u; i < count; i = i + 1u) {
    let r = base_off + 4u + i * 16u;
    if ((*atlas)[r + 14u] < 0.5) { continue; }
    let facet_count = u32((*atlas)[r + 1u]);
    let facet_off = base_off + u32((*atlas)[r + 8u]);
    var inside = true;
    var min_margin = 1.0e30;
    for (var f = 0u; f < facet_count; f = f + 1u) {
      let fo = facet_off + f * 4u;
      let a_t = (*atlas)[fo + 0u];
      let a_lp = (*atlas)[fo + 1u];
      let b_val = (*atlas)[fo + 2u];
      let sc = max(1.0e-6, (*atlas)[fo + 3u]);
      let slack = b_val - (a_t * temperature_k + a_lp * log_p);
      if (slack < 0.0) {
        inside = false;
        break;
      }
      min_margin = min(min_margin, slack / sc);
    }
    if (inside && min_margin > best_margin) {
      best_margin = min_margin;
      best_idx = i;
    }
  }
  if (best_idx == 0xffffffffu) {
    return vec4<f32>(0.0, 0.0, -1.0, 0.0);
  }
  let r_best = base_off + 4u + best_idx * 16u;
  let phase_code = (*atlas)[r_best + 0u];
  if ((*atlas)[r_best + 9u] < 0.0) {
    return vec4<f32>(0.0, 0.0, phase_code, 1.0);
  }
  let out_val = eval_polytope_cell_at(atlas, base_off, best_idx, temperature_k, log_p);

  // Locate the single canonical facet-feasible anchor cell across ALL cells of this phase_code
  // at log_p, picking the feasible temperature closest to 293.15 K.
  var anchor_idx = best_idx;
  var anchor_t = temperature_k;
  var anchor_dist = 1.0e30;
  for (var i = 0u; i < count; i = i + 1u) {
    let ri = base_off + 4u + i * 16u;
    if ((*atlas)[ri + 14u] < 0.5 || (*atlas)[ri + 9u] < 0.0) { continue; }
    if (abs((*atlas)[ri + 0u] - phase_code) >= 0.5) { continue; }
    let iv = polytope_cell_feasible_t_interval(atlas, base_off, i, log_p);
    if (iv.z < 0.5) { continue; }
    let t_cand = clamp(293.15, iv.x, iv.y);
    let dist = abs(t_cand - 293.15);
    if (dist < anchor_dist) {
      anchor_dist = dist;
      anchor_idx = i;
      anchor_t = t_cand;
    }
  }
  let out_ref = eval_polytope_cell_at(atlas, base_off, anchor_idx, anchor_t, log_p);
  return vec4<f32>(out_val, out_ref, phase_code, 1.0);
}

fn eval_tier1_polytope_refresh(
  material_id: f32,
  phase_id: f32,
  temperature_k: f32,
  base_rest_density: f32
) -> f32 {
  // Query the stress-free reference density at the configured ambient pressure.
  // Feeding live mechanical compression p_mech(J) back into rest_density double-counts
  // volumetric strain already modeled by the MLS-MPM Tait EOS (J = V / V0) and can
  // trigger positive-feedback instability wherever a global log10(P) Chebyshev fit
  // exhibits local Gibbs ringing (d_rho/dP < 0).
  let p_ref = max(1.0, ${ambientRefPressurePa.toFixed(1)});
  let pa = eval_polytope_atlas_bank_2d_with_ref(&polytope_atlas, material_id, temperature_k, p_ref);
  if (pa.w >= 0.5 && pa.x > 0.0 && mechanics_refresh_finite(pa.x)) {
    atomicAdd(&authority_validation[1u], 1u);
    atomicStore(&authority_validation[7u], u32(polytope_atlas[2u]));
    let atlas_phase = select(select(select(0.0, 1.0, phase_id >= 1.5 && phase_id < 2.5), 2.0, phase_id >= 2.5 && phase_id < 3.5), 3.0, phase_id >= 3.5);
    if (abs(pa.z - atlas_phase) < 0.5) {
      atomicAdd(&authority_validation[8u], 1u);
      // Anchor thermal expansion ratios to the phase's single canonical
      // facet-feasible anchor T_anchor from eval_polytope_atlas_bank_2d_with_ref
      // (nearest to 293.15 K across all subcells of the phase at p_ref) so
      // Chebyshev residual never injects a step-1 shock or internal seam jump.
      let resolved_density = select(
        pa.x,
        base_rest_density * (pa.x / max(pa.y, 1.0e-30)),
        pa.y > 0.0 && mechanics_refresh_finite(pa.y)
      );
      // Condensed phases (solid/liquid: atlas_phase < 1.5) stay within physical
      // thermal-expansion bounds; compressible gases/plasmas (atlas_phase >= 1.5)
      // follow ideal-gas/Polytope rho(T) ~ 1/T across wide temperature spans.
      let is_gas_or_plasma = atlas_phase >= 1.5;
      let polytope_density_clamp_band = select(vec2<f32>(0.70, 1.35), vec2<f32>(0.04, 8.0), is_gas_or_plasma);
      return clamp(
        resolved_density,
        base_rest_density * polytope_density_clamp_band.x,
        base_rest_density * polytope_density_clamp_band.y
      );
    }
    atomicAdd(&authority_validation[9u], 1u);
    return base_rest_density;
  }
  atomicAdd(&authority_validation[2u], 1u);
  atomicStore(&authority_validation[7u], u32(polytope_atlas[2u]));
  let claimed = atomicCompareExchangeWeak(&authority_validation[3u], 0u, 1u);
  if (claimed.exchanged) {
    atomicStore(&authority_validation[4u], u32(max(0.0, floor(material_id + 0.5))));
    atomicStore(&authority_validation[5u], bitcast<u32>(temperature_k));
    atomicStore(&authority_validation[6u], bitcast<u32>(p_ref));
  }
  return base_rest_density;
}
`
    : '';
  const triadWgslSnippet = useTriadEnvelopes
    ? triadClosureMechanicsRefreshWgsl({
        packedMap: true,
        tableBinding: triadTableSlot,
        receiptBinding: triadReceiptSlot
      })
    : '';
  const composedSlots = [];
  const helperSnippets = [polytopeWgslSnippet, triadWgslSnippet].filter(Boolean);
  if (helperSnippets.length > 0) {
    composedSlots.push({
      slot: 'closure-helpers',
      match: 'fn material_bank_warm_input_anchor()',
      code: `${helperSnippets.join('\n\n')}\n\nfn material_bank_warm_input_anchor()`
    });
  }
  if (usePolytopeAtlas) {
    composedSlots.push({
      slot: 'tier1-polytope-rest-density',
      match: '  let rest_density = thermo0.w;',
      code: '  let rest_density = eval_tier1_polytope_refresh(thermo0.x, thermo0.y, thermo0.z, thermo0.w);'
    });
  }
  if (useTriadEnvelopes) {
    composedSlots.push({
      slot: 'triad-a4-mechanics-envelopes',
      match: '  out_mechanics[mechanics_base + 5u] = vec4<f32>(\n    phase_mechanics.solid,\n    phase_mechanics.status,\n    phase_mechanics.bulk,\n    phase_mechanics.shear\n  );\n  out_mechanics[mechanics_base + 6u] = vec4<f32>(\n    phase_mechanics.lambda,\n    phase_mechanics.sound_speed,\n    phase_mechanics.eos_model,\n    phase_mechanics.status\n  );\n  out_mechanics[mechanics_base + 7u] = vec4<f32>(\n    row7.x,\n    phase_mechanics.dynamic_viscosity,\n    phase_mechanics.surface_tension,\n    row7.w\n  );',
      code: `  let resolved_pm = apply_triad_a4_mechanics_envelopes(thermo0.x, thermo0.z, state0.w / current_volume, next_volume_ratio_j, phase_mechanics);\n  out_mechanics[mechanics_base + 5u] = vec4<f32>(\n    resolved_pm.solid,\n    resolved_pm.status,\n    resolved_pm.bulk,\n    resolved_pm.shear\n  );\n  out_mechanics[mechanics_base + 6u] = vec4<f32>(\n    resolved_pm.lambda,\n    resolved_pm.sound_speed,\n    resolved_pm.eos_model,\n    resolved_pm.status\n  );\n  out_mechanics[mechanics_base + 7u] = vec4<f32>(\n    row7.x,\n    resolved_pm.dynamic_viscosity,\n    resolved_pm.surface_tension,\n    row7.w\n  );`
    });
  }
  const variantId = `${exact ? 'exact' : 'std'}${usePolytopeAtlas ? `-poly${polytopeBindingSlot}` : ''}${useTriadEnvelopes ? `-triadp${triadTableSlot}` : ''}`;
  const refreshCode = composedSlots.length > 0
    ? composeWgslVariantFromSource({
        moduleId: 'mls-mpm-mechanics-refresh',
        variantId,
        baseSource: baseRefreshCode,
        slots: composedSlots
      }).code
    : baseRefreshCode;
  const extraBindings = [
    ...(exact ? [computeBufferBinding(8, 'read-only-storage')] : []),
    ...(!exact && usePolytopeAtlas ? [computeBufferBinding(8, 'read-only-storage')] : []),
    ...(useTriadEnvelopes
      ? [
          computeBufferBinding(triadTableSlot, 'read-only-storage'),
          computeBufferBinding(triadReceiptSlot, 'storage')
        ]
      : []),
    ...(exact && usePolytopeAtlas ? [computeBufferBinding(12, 'read-only-storage')] : [])
  ];
  const polytopeCacheSuffix = usePolytopeAtlas ? `-polytope-t1-v2-b${polytopeBindingSlot}` : '';
  const triadCacheSuffix = useTriadEnvelopes ? `-triad-a4-packed-v2-b${triadTableSlot}` : '';
  const refreshPipeline = createCachedExplicitComputePipeline(device, {
    cacheKey: `ulg-mls-mpm-mechanics-refresh.v5-transactional-main${exact ? '-exact-quantities-v1' : ''}${polytopeCacheSuffix}${triadCacheSuffix}`,
    label: 'ulg-mls-mpm-mechanics-refresh',
    code: refreshCode,
    entryPoint: 'main',
    bindings: [
      computeBufferBinding(0, 'read-only-storage'),
      computeBufferBinding(1, 'read-only-storage'),
      computeBufferBinding(2, 'read-only-storage'),
      computeBufferBinding(3, 'read-only-storage'),
      computeBufferBinding(4, 'storage'),
      computeBufferBinding(5, 'uniform'),
      computeBufferBinding(6, 'read-only-storage'),
      computeBufferBinding(7, 'storage'),
      ...extraBindings
    ]
  });
  const commitPipeline = createCachedExplicitComputePipeline(device, {
    cacheKey: `ulg-mls-mpm-mechanics-refresh.v5-transactional-commit${exact ? '-exact-quantities-v1' : ''}${polytopeCacheSuffix}${triadCacheSuffix}`,
    label: 'ulg-mls-mpm-mechanics-refresh-commit',
    code: refreshCode,
    entryPoint: 'commit_or_restore',
    bindings: [
      computeBufferBinding(0, 'read-only-storage'),
      computeBufferBinding(1, 'read-only-storage'),
      computeBufferBinding(2, 'read-only-storage'),
      computeBufferBinding(3, 'read-only-storage'),
      computeBufferBinding(4, 'storage'),
      computeBufferBinding(5, 'uniform'),
      computeBufferBinding(6, 'read-only-storage'),
      computeBufferBinding(7, 'storage'),
      ...extraBindings
    ]
  });
  const bindGroupEntries = [
    { binding: 0, resource: { buffer: stateBuffer } },
    { binding: 1, resource: { buffer: thermoBuffer } },
    { binding: 2, resource: { buffer: mechanicsBuffer } },
    { binding: 3, resource: { buffer: materialPhaseBuffer } },
    { binding: 4, resource: { buffer: outMechanicsBuffer } },
    { binding: 5, resource: { buffer: paramsBuffer } },
    { binding: 6, resource: { buffer: materialBankWarmInputBinding.buffer } },
    { binding: 7, resource: { buffer: authorityValidationBuffer } },
    ...(exact ? [{ binding: 8, resource: { buffer: exact.projectionBuffer } }] : []),
    ...(!exact && usePolytopeAtlas ? [{ binding: 8, resource: { buffer: polytopeBinding.atlasBuffer } }] : []),
    ...(useTriadEnvelopes
      ? [
          { binding: triadTableSlot, resource: { buffer: triadPackedBuf } },
          { binding: triadReceiptSlot, resource: { buffer: triadBinding.receiptBuffer } }
        ]
      : []),
    ...(exact && usePolytopeAtlas ? [{ binding: 12, resource: { buffer: polytopeBinding.atlasBuffer } }] : [])
  ];
  // Dedicated 5..6 storage-buffer (<= 8 Apple Metal / Pixel 9 Pro safe!) Universal A3 Mechanics Overlay pipeline.
  // When Tier-1 Polytope Atlas is active, binding(6) lets A3 verify exact per-particle Polytope coverage
  // so A3 never double-applies thermal expansion around T_ref (no fragile volume-delta threshold!).
  const a3OverlayHasPolytope = Boolean(useUniversalA3MechOverlay && usePolytopeAtlas);
  const universalA3MechOverlayPipeline = useUniversalA3MechOverlay
    ? createCachedExplicitComputePipeline(device, {
        cacheKey: a3OverlayHasPolytope
          ? 'ulg-mls-mpm-mechanics-universal-a3-overlay.poly.v2'
          : 'ulg-mls-mpm-mechanics-universal-a3-overlay.base.v2',
        label: 'ulg-mls-mpm-mechanics-universal-a3-overlay',
        code: /* wgsl */ `
struct RefreshOverlayParams {
  particle_count: u32,
  material_record_count: u32,
  warm_row_count: u32,
  pad0: u32,
};
@group(0) @binding(0) var<uniform> params: RefreshOverlayParams;
@group(0) @binding(1) var<storage, read> state: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read> thermo: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read_write> out_mechanics: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read> a3_uni_mech_buf: array<vec4<f32>>;
@group(0) @binding(5) var<storage, read> authority_validation: array<u32>;
${a3OverlayHasPolytope ? `${evaluatePolytopeAtlasWgsl}
@group(0) @binding(6) var<storage, read> polytope_atlas: array<f32>;

fn a3_overlay_polytope_applied(material_id: f32, phase_id: f32, temperature_k: f32) -> bool {
  if (authority_validation[8u] == 0u) { return false; }
  let pa = eval_polytope_atlas_bank_2d(&polytope_atlas, material_id, temperature_k, 101325.0);
  if (!(pa.w >= 0.5 && pa.x > 0.0 && pa.x == pa.x && abs(pa.x) <= 3.4028234e38)) { return false; }
  let atlas_phase = select(select(select(0.0, 1.0, phase_id >= 1.5 && phase_id < 2.5), 2.0, phase_id >= 2.5 && phase_id < 3.5), 3.0, phase_id >= 3.5);
  return abs(pa.z - atlas_phase) < 0.5;
}
` : `
fn a3_overlay_polytope_applied(material_id: f32, phase_id: f32, temperature_k: f32) -> bool {
  let _unused = material_id + phase_id + temperature_k;
  return false;
}
`}

@compute @workgroup_size(64)
fn apply_universal_a3_mechanics_overlay(@builtin(global_invocation_id) gid: vec3<u32>) {
  let p = gid.x;
  if (p >= params.particle_count || authority_validation[0u] != 0u) { return; }
  let cap = arrayLength(&a3_uni_mech_buf) / 4u;
  if (cap == 0u || cap * 2u + p >= arrayLength(&a3_uni_mech_buf)) { return; }
  let th = a3_uni_mech_buf[cap + p]; // [cp, k_th, alpha_V_1e6, eps]
  if (!(th.x > 50.0) || !(th.x == th.x)) { return; }
  let me = a3_uni_mech_buf[cap * 2u + p]; // [K_GPa, G_GPa, sigma_y_MPa, log10_visc]
  let mb = p * 8u;
  if (mb + 7u >= arrayLength(&out_mechanics)) { return; }

  let state0 = state[p * 2u];
  let thermo0 = thermo[p * 3u];
  var row0 = out_mechanics[mb + 0u];
  var row1 = out_mechanics[mb + 1u];
  var row2 = out_mechanics[mb + 2u];
  var row4 = out_mechanics[mb + 4u];
  var row5 = out_mechanics[mb + 5u];
  var row6 = out_mechanics[mb + 6u];
  var row7 = out_mechanics[mb + 7u];

  // 1. Live Universal A3 thermal expansion alpha_V(T, P) ONLY when Tier-1 Polytope Atlas did not already cover this particle!
  if (state0.w > 0.0 && thermo0.w > 0.0 && row4.z > 0.0 && row4.w > 0.0 && th.z >= 0.0 && th.z == th.z) {
    let polytope_applied = a3_overlay_polytope_applied(thermo0.x, thermo0.y, thermo0.z);
    if (!polytope_applied) {
      let alpha_v = clamp(th.z * 1.0e-6, 0.0, 2.0e-3);
      let exp_factor = clamp(1.0 + alpha_v * (thermo0.z - 293.15), 0.78, 1.28);
      let next_rest_vol = row4.w * exp_factor;
      let next_j = row4.z / exp_factor;
      if (next_rest_vol > 0.0 && next_j > 0.0 && next_j == next_j) {
        let def_scale = pow(next_j / row4.z, 1.0 / 3.0);
        if (def_scale > 0.0 && def_scale == def_scale) {
          row0 = row0 * def_scale;
          row1 = row1 * def_scale;
          row2 = vec4<f32>(row2.x * def_scale, row2.yzw);
          row4.z = next_j;
          row4.w = next_rest_vol;
          out_mechanics[mb + 0u] = row0;
          out_mechanics[mb + 1u] = row1;
          out_mechanics[mb + 2u] = row2;
          out_mechanics[mb + 4u] = row4;
        }
      }
    }
  }

  // 2. Live Universal A3 fluid viscosity eta(T, P)
  if (row5.x < 0.5 && me.w >= -6.0 && me.w <= 3.0 && me.w == me.w) {
    let a3_visc = pow(10.0, clamp(me.w, -5.5, 1.2));
    row7.y = clamp(a3_visc, 1.0e-5, 2.0);
    out_mechanics[mb + 7u] = row7;
  }

  // 3. Direct physical Gate 1-2 Poisson-consistent solid shear modulus G_eff = K_eff * (G_a3(T) / K_a3(T))
  //    (ZERO 0.4 + G/K cold-shear distortion; smoothly drops G -> 0 at T_melt while preserving CFL!)
  if (row5.x >= 0.5 && me.x > 0.05 && me.x == me.x && me.y >= 0.0 && me.y == me.y) {
    let g_to_k = clamp(me.y / max(0.5, me.x), 0.0, 1.5);
    let next_shear = clamp(row5.z * g_to_k, 0.0, row5.z * 1.5);
    row5.w = next_shear;
    row6.x = max(0.0, row5.z - (2.0 / 3.0) * next_shear);
    out_mechanics[mb + 5u] = row5;
    out_mechanics[mb + 6u] = row6;
  }
}
`,
        entryPoint: 'apply_universal_a3_mechanics_overlay',
        bindings: [
          computeBufferBinding(0, 'uniform'),
          computeBufferBinding(1, 'read-only-storage'),
          computeBufferBinding(2, 'read-only-storage'),
          computeBufferBinding(3, 'storage'),
          computeBufferBinding(4, 'read-only-storage'),
          computeBufferBinding(5, 'read-only-storage'),
          ...(a3OverlayHasPolytope ? [computeBufferBinding(6, 'read-only-storage')] : [])
        ]
      })
    : null;
  const universalA3MechOverlayBindGroup = universalA3MechOverlayPipeline
    ? createCachedExplicitBindGroup(device, {
        label: 'ulg-mls-mpm-mechanics-universal-a3-overlay-bg',
        layout: universalA3MechOverlayPipeline.bindGroupLayout,
        entries: [
          { binding: 0, resource: { buffer: paramsBuffer } },
          { binding: 1, resource: { buffer: stateBuffer } },
          { binding: 2, resource: { buffer: thermoBuffer } },
          { binding: 3, resource: { buffer: outMechanicsBuffer } },
          { binding: 4, resource: { buffer: a3MechBinding.radiativeFluxBuffer } },
          { binding: 5, resource: { buffer: authorityValidationBuffer } },
          ...(a3OverlayHasPolytope ? [{ binding: 6, resource: { buffer: polytopeBinding.atlasBuffer } }] : [])
        ]
      })
    : null;
  exact?.bind(authorityValidationBuffer);
  const bindGroup = createCachedExplicitBindGroup(device, {
    label: 'ulg-mls-mpm-mechanics-refresh-main',
    layout: refreshPipeline.bindGroupLayout,
    entries: bindGroupEntries
  });
  const commitBindGroup = createCachedExplicitBindGroup(device, {
    label: 'ulg-mls-mpm-mechanics-refresh-commit',
    layout: commitPipeline.bindGroupLayout,
    entries: bindGroupEntries
  });
  const mechanics = new Float32Array();
  const destroyedBuffers = new Set();
  let localMaterialPhaseUploadDestroyed = false;
  let materialBankWarmInputDestroyed = false;
  let cleanupComplete = false;
  const destroyBufferOnce = (buffer) => {
    if (!buffer || destroyedBuffers.has(buffer)) return;
    destroyedBuffers.add(buffer);
    if (useQueueOrderedRefreshPool) {
      if (buffer === outMechanicsBuffer) {
        releaseQueueOrderedPooledBuffer(device, buffer, {
          bucketKey: 'ulg-mls-mpm-mechanics-refresh-output-mechanics',
          size: outMechanicsByteLength,
          usage: outMechanicsUsage
        });
        return;
      }
      if (buffer === paramsBuffer) {
        releaseQueueOrderedPooledBuffer(device, buffer, {
          bucketKey: 'ulg-mls-mpm-mechanics-refresh-params',
          size: 16,
          usage: paramsUsage
        });
        return;
      }
      if (poolAuthorityValidation && buffer === authorityValidationBuffer) {
        releaseQueueOrderedPooledBuffer(device, buffer, {
          bucketKey: 'ulg-mls-mpm-mechanics-refresh-authority-validation',
          size: authorityValidationByteLength,
          usage: authorityValidationUsage
        });
        return;
      }
    }
    buffer.destroy?.();
  };
  const retainAuthorityValidation = Boolean(
    exact?.retainAcceptance
    || (retainOutputParticleBuffers && (!noFullReadback || args.postMechanicsSourceCapture != null))
  );
  const cleanup = () => {
    if (cleanupComplete) return;
    let firstError = null;
    for (const buffer of [
      !borrowedStateBuffer ? stateBuffer : null,
      !borrowedThermoBuffer ? thermoBuffer : null,
      !borrowedMechanicsBuffer ? mechanicsBuffer : null,
      paramsBuffer,
      retainAuthorityValidation ? null : authorityValidationBuffer,
      !retainOutputParticleBuffers ? outMechanicsBuffer : null
    ]) {
      try {
        destroyBufferOnce(buffer);
      } catch (error) {
        firstError ??= error;
      }
    }
    if (
      localMaterialPhaseUpload
      && !localMaterialPhaseUploadDestroyed
    ) {
      try {
        destroyMlsMpmMechanicsMaterialPhaseUpload(
          localMaterialPhaseUpload
        );
        localMaterialPhaseUploadDestroyed = true;
      } catch (error) {
        firstError ??= error;
      }
    }
    if (!materialBankWarmInputDestroyed) {
      try {
        materialBankWarmInputBinding.destroy?.();
        materialBankWarmInputDestroyed = true;
      } catch (error) {
        firstError ??= error;
      }
    }
    if (firstError) throw firstError;
    exact?.cleanupTransient();
    cleanupComplete = true;
  };
  const result = outputEnvelope({
    backend: 'webgpu',
    encodedDispatchCount: exact ? 8 : 2,
    sphParticleState,
    mlsMpmParticleState,
    mechanicsMaterialTable,
    mechanics,
    mechanicsBuffer: outMechanicsBuffer,
    mechanicsBufferByteLength: mlsMpmParticleState.mechanics.byteLength,
    mechanicsMaterialPhaseUpload: materialPhaseUpload,
    mechanicsMaterialPhaseUploadReused: Boolean(borrowedMaterialPhaseUpload),
    retainedOutputParticleBuffers: retainOutputParticleBuffers,
    readbackMode,
    outputBufferInitializationMode,
    mechanicsMaterialBankWarmInputShaderBinding: {
      shaderBound: materialBankWarmInputBinding.rowCount > 0,
      shaderBinding: 6,
      shaderRowCount: materialBankWarmInputBinding.rowCount,
      bufferSource: materialBankWarmInputBinding.bufferSource
    },
    authorityValidationStatus:
      'mechanics-refresh-authority-validation-gpu-resident',
    authorityValidationBuffer,
    polytopeAtlasBound: usePolytopeAtlas,
    polytopeAtlasGeneration: polytopeBinding.generation ?? 0,
    readbackTelemetry: readbackMode === NO_FULL_READBACK_MODE
      ? createGpuReadbackTelemetry({
          scope: 'mls-mpm-mechanics-refresh-webgpu',
          mapAsyncCount: 0,
          readbackBytes: 0
        })
      : createGpuReadbackTelemetry({
          scope: 'mls-mpm-mechanics-refresh-webgpu',
          complete: false,
          unknownSources: ['full-readback-pending']
        }),
    destroyOutputParticleBuffers() {
      destroyBufferOnce(outMechanicsBuffer);
      if (!exact?.retainAcceptance) destroyBufferOnce(authorityValidationBuffer);
      // The exchange capture retains its acceptance word until its last
      // consumer releases it; a preserved mechanics buffer cannot leak it.
      exact?.destroyOutput();
    }
  });
  return {
    schema: 'peercompute.ulg.mls-mpm-mechanics-refresh-encoder-stage.v0',
    status: 'mechanics-refresh-encoder-stage-ready',
    backend: 'webgpu',
    encodedDispatchCount: exact ? 8 : 2,
    readbackMode,
    result,
    mechanicsBuffer: outMechanicsBuffer,
    mechanicsBufferByteLength: mlsMpmParticleState.mechanics.byteLength,
    encode(encoder) {
      exact?.encode(encoder);
      const pass = encoder.beginComputePass();
      pass.setPipeline(refreshPipeline.pipeline);
      pass.setBindGroup(0, bindGroup);
      pass.dispatchWorkgroups(Math.ceil(sphParticleState.particleCount / 64));
      pass.end();
      const commitPass = encoder.beginComputePass();
      commitPass.setPipeline(commitPipeline.pipeline);
      commitPass.setBindGroup(0, commitBindGroup);
      commitPass.dispatchWorkgroups(
        Math.ceil(sphParticleState.particleCount / 64)
      );
      if (universalA3MechOverlayPipeline && universalA3MechOverlayBindGroup) {
        commitPass.setPipeline(universalA3MechOverlayPipeline.pipeline);
        commitPass.setBindGroup(0, universalA3MechOverlayBindGroup);
        commitPass.dispatchWorkgroups(
          Math.ceil(sphParticleState.particleCount / 64)
        );
      }
      if (!exact) {
        encodeCompiledLawIrMechanicsIntoPass(device, commitPass, {
          mechanicsBuffer: outMechanicsBuffer,
          particleCount: sphParticleState.particleCount,
          generation: Math.max(1, Number(polytopeBinding?.generation ?? 1))
        });
      }
      commitPass.end();
      if (!exact && (args.captureLawIrReceipt === true || globalThis.__ulgCaptureLawIrReceiptThisStep === true)) {
        globalThis.__ulgCaptureLawIrReceiptThisStep = false;
        encodeCompiledLawIrReceiptCopy(device, encoder);
      }
      if (
        usePolytopeAtlas
        && polytopeBinding.missReadbackBuffer
        && (args.capturePolytopeReceipt === true || globalThis.__ulgCapturePolytopeReceiptThisStep === true)
      ) {
        globalThis.__ulgCapturePolytopeReceiptThisStep = false;
        encoder.copyBufferToBuffer(
          authorityValidationBuffer,
          0,
          polytopeBinding.missReadbackBuffer,
          0,
          authorityValidationByteLength
        );
        markPolytopeReceiptCopiedOnDevice(device);
      }
      exact?.encode(encoder, true);
    },
    cleanupSubmittedWork: cleanup,
    releaseAuthorityValidation() {
      if (!exact?.retainAcceptance) destroyBufferOnce(authorityValidationBuffer);
    }
  };
}

export async function runMlsMpmMechanicsRefreshWebGpu(args = {}) {
  if (args.exactReactionResult == null && args.exactReactionSourceCapture == null
      && args.exactThermalResult == null && args.exactThermalSourceCapture == null
      && args.exactVaporProducerRead == null && args.exactPhaseResult == null && args.exactPhaseSourceCapture == null) {
    return runMechanicsRefreshWebGpu(args);
  }
  const capturedArgs = { ...args };
  const exact = await prepareSphExactMechanicsRefresh(capturedArgs);
  exactRefreshPreparations.set(capturedArgs, exact);
  try {
    return await runMechanicsRefreshWebGpu(capturedArgs);
  } catch (error) {
    const cleanup = exact.abandon().then(() => {
      exact.stage?.cleanupSubmittedWork();
      exact.stage?.result.destroyOutputParticleBuffers();
    });
    void cleanup.catch(() => {});
    error.exactMechanicsRefreshCleanupCompletion = cleanup;
    throw error;
  } finally {
    exactRefreshPreparations.delete(capturedArgs);
  }
}

async function runMechanicsRefreshWebGpu(args) {
  const exact = exactRefreshPreparations.get(args) ?? null;
  const token = args.postMechanicsSourceCapture ?? null;
  if (token) {
    if (mechanicsSourceCaptures.has(token)) throw new Error('Mechanics source capture cannot replay');
    mechanicsSourceCaptures.set(token, null);
    if (args.retainOutputParticleBuffers !== true) throw new Error('Mechanics capture requires retained outputs');
  }
  const capturedInputs = token ? { device: args.device, sphParticleState: args.sphParticleState,
    mechanicsMaterialTable: args.mechanicsMaterialTable,
    mlsMpmParticleState: args.mlsMpmParticleState, sourceStateBuffer: args.sourceStateBuffer,
    sourceThermoBuffer: args.sourceThermoBuffer, sourceMechanicsBuffer: args.sourceMechanicsBuffer } : null;
  const stage = createMlsMpmMechanicsRefreshWebGpuEncoderStage(args);
  if (exact) exact.stage = stage;
  const {
    device,
    mlsMpmParticleState,
    retainOutputParticleBuffers = false,
    queueOrderedProducerClaims = []
  } = args;
  const noFullReadback = stage.readbackMode === NO_FULL_READBACK_MODE;
  const exactConsumerClaims =
    Array.isArray(queueOrderedProducerClaims)
      ? queueOrderedProducerClaims
      : [];
  const authenticatedQueueOrderedRoute =
    noFullReadback && exactConsumerClaims.length > 0;
  const encoder = device.createCommandEncoder();
  stage.encode(encoder);
  const commandBuffer = encoder.finish();
  exact?.markSubmitted();
  let submittedWorkCleanupClaim = null;
  let submittedWorkFinalConsumer = null;
  if (authenticatedQueueOrderedRoute) {
    submittedWorkCleanupClaim = registerQueueOrderedCleanupClaim(
      mechanicsRefreshCleanupClaimIssuer,
      device,
      {
        producerOutput: stage,
        cleanup: stage.cleanupSubmittedWork
      }
    );
    try {
      submittedWorkFinalConsumer =
        submitQueueOrderedFinalConsumerWork(
          device,
          [commandBuffer],
          {
            finalConsumerOwner: stage,
            producerClaims: [
              ...exactConsumerClaims,
              submittedWorkCleanupClaim
            ]
          }
        );
    } catch (error) {
      cancelQueueOrderedCleanupClaim(
        submittedWorkCleanupClaim,
        device,
        {
          producerOutput: stage,
          cleanup: stage.cleanupSubmittedWork
        }
      );
      throw error;
    }
  } else {
    device.queue.submit([commandBuffer]);
  }
  if (!noFullReadback) {
    const [mechanicsBytes, validationBytes] = await Promise.all([
      readBuffer(
        device,
        stage.mechanicsBuffer,
        mlsMpmParticleState.mechanics.byteLength
      ),
      readBuffer(
        device,
        stage.result.authorityValidationBuffer,
        Uint32Array.BYTES_PER_ELEMENT
      )
    ]);
    stage.result.mechanics = new Float32Array(mechanicsBytes);
    const failureCount = new Uint32Array(validationBytes)[0];
    stage.result.authorityValidationFailureCount = failureCount;
    stage.result.authorityValidationStatus = failureCount === 0
      ? 'mechanics-refresh-authority-accepted'
      : 'mechanics-refresh-authority-rejected';
    Object.assign(stage.result, createGpuReadbackTelemetry({
      scope: 'mls-mpm-mechanics-refresh-webgpu',
      mapAsyncCount: 2,
      readbackBytes:
        Math.max(4, mlsMpmParticleState.mechanics.byteLength)
        + Uint32Array.BYTES_PER_ELEMENT
    }));
  }
  if (noFullReadback) {
    if (authenticatedQueueOrderedRoute) {
      Object.defineProperty(
        stage.result,
        'queueOrderedFinalConsumerCapability',
        {
          value: submittedWorkFinalConsumer,
          enumerable: false
        }
      );
      try {
        const cleanupReceipt = releaseSubmittedWorkCleanupQueueOrdered(
          device,
          stage.cleanupSubmittedWork,
          {
            queueOrderedFinalConsumer: submittedWorkFinalConsumer,
            producerClaim: submittedWorkCleanupClaim,
            producerOutput: stage,
            producerFamily:
              'mls-mpm-mechanics-refresh-submitted-work'
          }
        );
        Object.assign(stage.result, {
          submittedWorkCleanupReceipt: cleanupReceipt,
          submittedWorkCleanupStatus: cleanupReceipt.status,
          submittedWorkCleanupHostQueueFenceCount:
            cleanupReceipt.hostQueueFenceCount,
          submittedWorkCleanupMethod: cleanupReceipt.queueCompletionMethod
        });
      } catch (error) {
        deferSubmittedWorkCleanup(
          device,
          stage.cleanupSubmittedWork
        );
        appendGpuReadbackTelemetryObservation(stage.result, {
          hostQueueFenceCount: 1,
          deferredCleanupHostQueueFenceCount: 1
        }, {
          source: 'mechanics-refresh-submitted-work-cleanup-retry'
        });
        Object.assign(stage.result, {
          submittedWorkCleanupStatus:
            'queue-ordered-local-cleanup-retry-deferred-after-host-queue-fence',
          submittedWorkCleanupError:
            error instanceof Error ? error.message : String(error),
          submittedWorkCleanupHostQueueFenceCount: 1,
          submittedWorkCleanupMethod:
            'gpu-queue-on-submitted-work-done'
        });
      }
    } else {
      deferSubmittedWorkCleanup(device, stage.cleanupSubmittedWork);
      appendGpuReadbackTelemetryObservation(stage.result, {
        hostQueueFenceCount: 1,
        deferredCleanupHostQueueFenceCount: 1
      }, {
        source: 'mechanics-refresh-submitted-work-cleanup'
      });
      Object.assign(stage.result, {
        submittedWorkCleanupStatus:
          'submitted-work-cleanup-deferred-after-host-queue-fence',
        submittedWorkCleanupHostQueueFenceCount: 1,
        submittedWorkCleanupMethod:
          'gpu-queue-on-submitted-work-done'
      });
    }
  } else {
    stage.cleanupSubmittedWork();
  }
  if (!retainOutputParticleBuffers) {
    stage.result.mechanicsBuffer = null;
  }
  if (token) {
    const releaseSealResources = () => {
      const sourceRelease = exact?.releaseSource?.();
      stage.releaseAuthorityValidation?.();
      return sourceRelease;
    };
    const base = createPostMechanicsStageOutputSeal(stage.result, capturedInputs,
      { onLastRelease: releaseSealResources });
    mechanicsSourceCaptures.set(token, exact ? Object.freeze({ ...base,
      exactMechanics: Object.freeze({ quantityBuffer: exact.quantityBuffer, quantityLayout: exact.quantityLayout,
        format: exact.format, source: exact.source }),
      sourceCleanupCompletion: exact.sourceCleanupCompletion,
      transferExactQuantities() { base.validate(); exact.validateOutput(); exact.transferQuantities(); },
      validate() { base.validate(); exact.validateOutput(); return true; }
    }) : base);
  }
  return stage.result;
}

export async function runMlsMpmMechanicsRefreshWithOptionalWebGpu({
  preferWebGpu = false,
  device = null,
  readbackMode = FULL_READBACK_MODE,
  ...args
} = {}) {
  if (
    preferWebGpu
    && device?.createBuffer
    && device.queue?.writeBuffer
  ) {
    return runMlsMpmMechanicsRefreshWebGpu({
      ...args,
      device,
      readbackMode
    });
  }
  return refreshMlsMpmMechanicsCpu(args);
}

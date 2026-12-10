// Extracted pure leaf module from src/runtime/sph/sphMlsMpmGpuStep.js.

import {
  ULG_MLS_MPM_GPU_PARTICLE_BUFFER_SET_SCHEMA,
  ULG_SPH_GPU_PARTICLE_BUFFER_SET_SCHEMA,
  ULG_SPH_GPU_PARTICLE_IDENTITY_BUFFER_SCHEMA,
  ULG_SPH_GPU_REACTION_STEP_SCHEMA
} from '../../../ulg-gpu-abi/src/index.js';
import {
  validateSchroederSpatialReactionPlacementPositionEpochFloor
} from './schroederSpatialReactionPlacementEpochGpu.js';
import {
  isSubmittedSchroederSpatialReactionProductPlacementArtifact
} from './schroederSpatialReactionProductPlacementGpu.js';
import {
  destroySphDispersedMediumGpuBuffers,
  sphDispersedMediumGpuBufferParticleLineageMatches,
  validateSphDispersedMediumGpuBufferAuthority
} from './sphDispersedMediumGpuBuffers.js';
import {
  ensureSphGpuParticleBufferSetBorrowLifecycle,
  MLS_MPM_GPU_PARTICLE_MECHANICS_FLOATS,
  retireSphGpuParticleBufferSetDispersedMediumOptics,
  SPH_GPU_PARTICLE_IDENTITY_UINTS,
  SPH_GPU_PARTICLE_STATE_FLOATS,
  SPH_GPU_PARTICLE_THERMO_FLOATS,
  sphGpuParticleUploadAdvertisesDispersedMediumOptics,
  sphGpuParticleUploadAdvertisesExactMass,
  sphParticleStateRequiresExplicitIdentity,
  transferMlsMpmGpuAuxiliaryRetirementOwnership,
  transferSphGpuParticleBufferSetDispersedMediumOpticsOwnership
} from './sphGpuBuffers.js';
import {
  tagWebGpuBufferDevice,
  webGpuBufferDevice,
  webGpuDeviceId
} from './sphGpuDeviceIdentity.js';

const MATERIAL_PROPERTY_BANK_AUXILIARY_FIELDS = Object.freeze([
  Object.freeze({
    buffer: 'materialPropertyBankWarmInputBuffer',
    rowCount: 'materialPropertyBankWarmInputRowCount',
    owns: 'ownsMaterialPropertyBankWarmInputBuffer'
  }),
  Object.freeze({
    buffer: 'materialPropertyBankParticleSizeBuffer',
    rowCount: 'materialPropertyBankParticleSizeRowCount',
    owns: 'ownsMaterialPropertyBankParticleSizeBuffer'
  })
]);

export const SPH_DISPERSED_MEDIUM_OPTICS_REMAP_REQUIRED_ERROR_CODE =
  'ERR_SPH_DISPERSED_MEDIUM_OPTICS_REMAP_REQUIRED';

export const SPH_FRESH_DISPERSED_MEDIUM_OPTICS_COMMIT_INCOMPLETE_ERROR_CODE =
  'ERR_SPH_FRESH_DISPERSED_MEDIUM_OPTICS_COMMIT_INCOMPLETE';

export const SPH_DISPERSED_MEDIUM_OPTICS_ROW_STRIDE_FLOATS = 8;

const freshDispersedMediumOpticsReplacementRecords = new WeakMap();

export function registerFreshDispersedMediumOpticsReplacement({
  finalStep,
  sourceSphUpload,
  targetSphUpload,
  sourceOptics,
  intermediateUploads,
  sourceFamilyTransitions
}) {
  if (
    !finalStep
    || !sourceSphUpload
    || !targetSphUpload
    || finalStep.nextParticleUploads?.sphParticleUpload
      !== targetSphUpload
    || freshDispersedMediumOpticsReplacementRecords.has(finalStep)
    || sourceSphUpload === targetSphUpload
    || (
      sourceOptics != null
      && sourceOptics === targetSphUpload?.dispersedMediumOptics
    )
    || !sphGpuParticleUploadAdvertisesDispersedMediumOptics(
      targetSphUpload
    )
    || !sphDispersedMediumOpticsMatchesParticleUpload(targetSphUpload)
  ) {
    throw new TypeError(
      'Fresh dispersed-medium optics replacement requires one exact authenticated terminal particle family'
    );
  }
  const record = {
    finalStep,
    sourceSphUpload,
    targetSphUpload,
    sourceOptics: sourceOptics ?? null,
    targetOptics: targetSphUpload.dispersedMediumOptics,
    intermediateUploads: new Set(intermediateUploads || []),
    retiredIntermediateUploads: new Set(),
    sourceFamilyTransitions: [...(sourceFamilyTransitions || [])].map(
      (transition) => ({ transition, rolledBack: false })
    ),
    status: 'pending-outer-acceptance',
    receipt: null,
    sourceRetirement: null,
    sourceRetirementConfirmed: sourceOptics == null,
    retirementAttemptCount: 0,
    retirementErrors: []
  };
  freshDispersedMediumOpticsReplacementRecords.set(finalStep, record);
  return record;
}

export function registerFreshSphDispersedMediumOpticsReplacement(
  options = null
) {
  const record = registerFreshDispersedMediumOpticsReplacement(
    options ?? {}
  );
  return Object.freeze({
    schema:
      'peercompute.ulg.sph-fresh-dispersed-medium-optics-replacement-registration.v0',
    status: 'fresh-dispersed-medium-optics-pending-outer-acceptance',
    sourceChildPresent: Boolean(record.sourceOptics),
    intermediateChildCount: record.intermediateUploads.size,
    targetChildAuthenticated: true
  });
}

function exactFreshDispersedMediumOpticsReplacementTupleRecord({
  finalStep,
  sourceSphUpload,
  targetSphUpload
} = {}) {
  const record = finalStep
    ? freshDispersedMediumOpticsReplacementRecords.get(finalStep) ?? null
    : null;
  if (
    !record
    || record.finalStep !== finalStep
    || record.sourceSphUpload !== sourceSphUpload
    || record.targetSphUpload !== targetSphUpload
    || finalStep.nextParticleUploads?.sphParticleUpload
      !== targetSphUpload
    || targetSphUpload?.dispersedMediumOptics !== record.targetOptics
    || !sphGpuParticleUploadAdvertisesDispersedMediumOptics(
      targetSphUpload
    )
    || !sphDispersedMediumOpticsMatchesParticleUpload(targetSphUpload)
  ) return null;
  return record;
}

function exactFreshDispersedMediumOpticsReplacementRecord(options = {}) {
  const record = exactFreshDispersedMediumOpticsReplacementTupleRecord(
    options
  );
  if (!record) return null;
  const { sourceSphUpload } = options;
  if (record.sourceOptics) {
    if (
      sourceSphUpload?.dispersedMediumOptics !== record.sourceOptics
      || sourceSphUpload?.ownsDispersedMediumOpticsBuffer !== true
      || !sphDispersedMediumOpticsMatchesParticleUpload(sourceSphUpload)
    ) return null;
  } else if (
    sphGpuParticleUploadAdvertisesDispersedMediumOptics(sourceSphUpload)
  ) {
    return null;
  }
  return record;
}

function exactFreshDispersedMediumOpticsCommitRecord(options = {}) {
  const record = exactFreshDispersedMediumOpticsReplacementTupleRecord(
    options
  );
  if (!record) return null;
  const { sourceSphUpload } = options;
  if (record.sourceOptics && !record.sourceRetirementConfirmed) {
    if (
      sourceSphUpload?.dispersedMediumOptics !== record.sourceOptics
      || sourceSphUpload?.ownsDispersedMediumOpticsBuffer !== true
      || !sphDispersedMediumOpticsMatchesParticleUpload(sourceSphUpload)
    ) return null;
  } else if (
    !record.sourceOptics
    && sphGpuParticleUploadAdvertisesDispersedMediumOptics(sourceSphUpload)
  ) {
    return null;
  }
  return record;
}

export function isFreshSphDispersedMediumOpticsReplacementPending(
  options = null
) {
  const record = exactFreshDispersedMediumOpticsReplacementRecord(
    options ?? {}
  );
  return Boolean(record && record.status === 'pending-outer-acceptance');
}

export function preflightFreshSphDispersedMediumOpticsReplacementCommit(
  options = null
) {
  const record = exactFreshDispersedMediumOpticsReplacementRecord(
    options ?? {}
  );
  if (!record || record.status !== 'pending-outer-acceptance') {
    throw new TypeError(
      'Fresh dispersed-medium optics replacement preflight requires its exact pending terminal family'
    );
  }
  return Object.freeze({
    schema:
      'peercompute.ulg.sph-fresh-dispersed-medium-optics-replacement-preflight.v0',
    status: 'fresh-dispersed-medium-optics-commit-preflight-ready',
    sourceChildPresent: Boolean(record.sourceOptics),
    intermediateChildCount: record.intermediateUploads.size,
    targetChildAuthenticated: true
  });
}

export function commitFreshSphDispersedMediumOpticsReplacement(
  options = null
) {
  const record = exactFreshDispersedMediumOpticsCommitRecord(
    options ?? {}
  );
  if (
    !record
    || (
      record.status !== 'pending-outer-acceptance'
      && record.status !== 'commit-retirement-incomplete-quarantined'
    )
  ) {
    throw new TypeError(
      'Fresh dispersed-medium optics replacement commit requires its exact pending or quarantined terminal family'
    );
  }
  record.status = 'commit-retirement-in-progress';
  record.retirementAttemptCount += 1;
  record.retirementErrors = [];
  if (record.sourceOptics && !record.sourceRetirementConfirmed) {
    try {
      record.sourceRetirement =
        retireSphGpuParticleBufferSetDispersedMediumOptics(
          record.sourceSphUpload
        );
      if (
        record.sourceRetirement?.handled !== true
        || record.sourceRetirement?.retirementRequested !== true
        || record.sourceRetirement?.status
          !== 'private-sidecar-retirement-requested'
        || record.sourceRetirement?.buffer !== record.sourceOptics.buffer
      ) {
        record.retirementErrors.push(new Error(
          'Fresh dispersed-medium optics commit could not confirm source-child retirement'
        ));
      } else {
        record.sourceRetirementConfirmed = true;
      }
    } catch (error) {
      record.retirementErrors.push(error);
    }
  }
  for (const upload of record.intermediateUploads) {
    if (
      !upload
      || upload === record.sourceOptics
      || record.retiredIntermediateUploads.has(upload)
    ) continue;
    try {
      if (destroySphDispersedMediumGpuBuffers(upload) !== true) {
        record.retirementErrors.push(new Error(
          'Fresh dispersed-medium optics commit could not confirm intermediate-child retirement'
        ));
      } else {
        record.retiredIntermediateUploads.add(upload);
      }
    } catch (error) {
      record.retirementErrors.push(error);
    }
  }
  if (record.retirementErrors.length > 0) {
    record.status = 'commit-retirement-incomplete-quarantined';
    const receipt = Object.freeze({
      schema:
        'peercompute.ulg.sph-fresh-dispersed-medium-optics-replacement.v0',
      status:
        'fresh-dispersed-medium-optics-commit-incomplete-quarantined',
      sourceChildReplaced: Boolean(record.sourceOptics),
      sourceChildRetirementConfirmed: record.sourceRetirementConfirmed,
      intermediateChildCount: record.intermediateUploads.size,
      retiredIntermediateChildCount:
        record.retiredIntermediateUploads.size,
      retirementErrorCount: record.retirementErrors.length,
      retirementAttemptCount: record.retirementAttemptCount,
      targetChildAuthenticated: true,
      retryAuthorityRetained: true
    });
    record.receipt = receipt;
    const error = new Error(
      'Fresh dispersed-medium optics replacement commit retirement is incomplete; the exact terminal family is quarantined for retry'
    );
    error.code =
      SPH_FRESH_DISPERSED_MEDIUM_OPTICS_COMMIT_INCOMPLETE_ERROR_CODE;
    error.reason =
      'fresh-dispersed-medium-optics-commit-retirement-incomplete';
    error.retryAuthorityRetained = true;
    const retryAuthority = {
      schema:
        'peercompute.ulg.sph-fresh-dispersed-medium-optics-commit-retry-authority.v0',
      status: 'fresh-dispersed-medium-optics-commit-retry-authority-retained'
    };
    Object.defineProperties(retryAuthority, {
      finalStep: {
        value: record.finalStep,
        enumerable: false
      },
      sourceSphUpload: {
        value: record.sourceSphUpload,
        enumerable: false
      },
      targetSphUpload: {
        value: record.targetSphUpload,
        enumerable: false
      },
      retryCommit: {
        value: () => {
          const retryReceipt =
            commitFreshSphDispersedMediumOpticsReplacement({
              finalStep: record.finalStep,
              sourceSphUpload: record.sourceSphUpload,
              targetSphUpload: record.targetSphUpload
            });
          try {
            record.finalStep.dispersedMediumOpticsReplacement =
              retryReceipt;
            record.finalStep.dispersedMediumOpticsReplacementStatus =
              retryReceipt.status;
          } catch {
            // The private commit is authoritative; diagnostics remain
            // best-effort for a caller completing a quarantined retry.
          }
          return retryReceipt;
        },
        enumerable: false
      }
    });
    Object.freeze(retryAuthority);
    Object.defineProperties(error, {
      commitReceipt: {
        value: receipt,
        enumerable: false
      },
      freshDispersedMediumOpticsCommitRetryAuthority: {
        value: retryAuthority,
        enumerable: false
      }
    });
    throw error;
  }
  record.status = 'committed';
  const receipt = Object.freeze({
    schema:
      'peercompute.ulg.sph-fresh-dispersed-medium-optics-replacement.v0',
    status: 'fresh-dispersed-medium-optics-committed',
    sourceChildReplaced: Boolean(record.sourceOptics),
    intermediateChildCount: record.intermediateUploads.size,
    retirementErrorCount: 0,
    targetChildAuthenticated: true
  });
  record.receipt = receipt;
  return receipt;
}

export function cleanupRejectedFreshDispersedMediumOpticsReplacement(record, {
  retireTarget = false
} = {}) {
  if (!record) {
    return Object.freeze({
      intermediateRetirementErrorCount: 0,
      sourceTransitionRollbackErrorCount: 0,
      targetRetirementErrorCount: 0,
      targetRetirementRequested: false
    });
  }
  let intermediateRetirementErrorCount = 0;
  let sourceTransitionRollbackErrorCount = 0;
  let targetRetirementErrorCount = 0;
  let targetRetirementRequested = false;
  for (const upload of record.intermediateUploads) {
    if (record.retiredIntermediateUploads.has(upload)) continue;
    try {
      if (destroySphDispersedMediumGpuBuffers(upload) !== true) {
        intermediateRetirementErrorCount += 1;
      } else {
        record.retiredIntermediateUploads.add(upload);
      }
    } catch {
      intermediateRetirementErrorCount += 1;
    }
  }
  if (record.status === 'pending-outer-acceptance') {
    for (
      let index = record.sourceFamilyTransitions.length - 1;
      index >= 0;
      index -= 1
    ) {
      const sourceTransition = record.sourceFamilyTransitions[index];
      if (sourceTransition.rolledBack) continue;
      try {
        if (
          sourceTransition.transition?.rollback?.() !== true
        ) {
          sourceTransitionRollbackErrorCount += 1;
        } else {
          sourceTransition.rolledBack = true;
        }
      } catch {
        sourceTransitionRollbackErrorCount += 1;
      }
    }
  }
  if (
    retireTarget
    && record.status === 'pending-outer-acceptance'
    && intermediateRetirementErrorCount === 0
    && sourceTransitionRollbackErrorCount === 0
  ) {
    try {
      const retirement = retireSphGpuParticleBufferSetDispersedMediumOptics(
        record.targetSphUpload
      );
      targetRetirementRequested = Boolean(
        retirement?.handled === true
        && retirement?.retirementRequested === true
        && retirement?.status === 'private-sidecar-retirement-requested'
        && retirement?.buffer === record.targetOptics.buffer
      );
      if (!targetRetirementRequested) {
        targetRetirementErrorCount += 1;
      }
    } catch {
      targetRetirementErrorCount += 1;
    }
  }
  return Object.freeze({
    intermediateRetirementErrorCount,
    sourceTransitionRollbackErrorCount,
    targetRetirementErrorCount,
    targetRetirementRequested
  });
}

export function rejectFreshSphDispersedMediumOpticsReplacement(
  options = null
) {
  const record = exactFreshDispersedMediumOpticsReplacementRecord(
    options ?? {}
  );
  if (!record || record.status !== 'pending-outer-acceptance') {
    throw new TypeError(
      'Fresh dispersed-medium optics replacement rejection requires its exact pending terminal family'
    );
  }
  const cleanup = cleanupRejectedFreshDispersedMediumOpticsReplacement(
    record,
    { retireTarget: true }
  );
  const rejectionErrorCount =
    cleanup.intermediateRetirementErrorCount
    + cleanup.sourceTransitionRollbackErrorCount
    + cleanup.targetRetirementErrorCount;
  record.status = rejectionErrorCount === 0
    ? 'rejected'
    : (exactFreshDispersedMediumOpticsReplacementRecord({
        finalStep: record.finalStep,
        sourceSphUpload: record.sourceSphUpload,
        targetSphUpload: record.targetSphUpload
      }) === record
      ? 'pending-outer-acceptance'
      : 'rejection-quarantined');
  const receipt = Object.freeze({
    schema:
      'peercompute.ulg.sph-fresh-dispersed-medium-optics-replacement.v0',
    status: rejectionErrorCount > 0
      ? 'fresh-dispersed-medium-optics-rejection-incomplete'
      : 'fresh-dispersed-medium-optics-rejected',
    sourceChildPreserved: Boolean(record.sourceOptics),
    intermediateChildCount: record.intermediateUploads.size,
    rejectionErrorCount,
    targetChildAuthenticated: true,
    targetChildRetirementRequested: cleanup.targetRetirementRequested
  });
  record.receipt = receipt;
  return receipt;
}

function sphDispersedMediumOpticsAdvertised(sphParticleUpload = null) {
  return sphGpuParticleUploadAdvertisesDispersedMediumOptics(
    sphParticleUpload
  );
}

export function sphDispersedMediumOpticsMatchesParticleUpload(
  sphParticleUpload = null
) {
  if (!sphDispersedMediumOpticsAdvertised(sphParticleUpload)) return true;
  const optics = sphParticleUpload?.dispersedMediumOptics ?? null;
  const particleCount = sphParticleUpload?.particleCount;
  const storageGeneration =
    sphParticleUpload?.storageGeneration
      ?? sphParticleUpload?.bufferFamilyGeneration;
  const topologyEpoch = sphParticleUpload?.topologyEpoch;
  return Boolean(
    optics
    && typeof optics === 'object'
    && optics.buffer
    && optics.authority
    && optics.ownsBuffer === true
    && optics.destroyed !== true
    && Number.isSafeInteger(particleCount)
    && particleCount > 0
    && optics.particleCount === particleCount
    && optics.rowCount === particleCount
    && optics.rowStrideFloats
      === SPH_DISPERSED_MEDIUM_OPTICS_ROW_STRIDE_FLOATS
    && sphParticleUpload.dispersedMediumOpticsAuthority === optics.authority
    && sphParticleUpload.dispersedMediumOpticsBuffer === optics.buffer
    && sphParticleUpload.dispersedMediumOpticsRowCount === optics.rowCount
    && sphParticleUpload.dispersedMediumOpticsRowStrideFloats
      === optics.rowStrideFloats
    && sphParticleUpload.dispersedMediumOpticsBufferByteLength
      === optics.bufferByteLength
    && Number.isSafeInteger(storageGeneration)
    && storageGeneration > 0
    && storageGeneration <= 0xffff_ffff
    && Number.isSafeInteger(topologyEpoch)
    && topologyEpoch >= 0
    && topologyEpoch <= 0xffff_ffff
    && typeof sphParticleUpload.identityRevision === 'string'
    && sphParticleUpload.identityRevision.length > 0
    && sphParticleUpload.identityBuffer
    && sphDispersedMediumGpuBufferParticleLineageMatches(
      optics,
      {
        particleCount,
        topologyEpoch,
        identityRevision: sphParticleUpload.identityRevision,
        identityBuffer: sphParticleUpload.identityBuffer
      }
    )
    && validateSphDispersedMediumGpuBufferAuthority(
      webGpuBufferDevice(optics.buffer),
      optics.authority,
      {
        upload: optics,
        buffer: optics.buffer,
        particleCount,
        rowCount: optics.rowCount,
        rowStrideFloats: optics.rowStrideFloats,
        bufferByteLength: optics.bufferByteLength,
        particleLineage: {
          particleCount,
          topologyEpoch,
          identityRevision: sphParticleUpload.identityRevision,
          identityBuffer: sphParticleUpload.identityBuffer
        },
        requireParticleLineage: true
      }
    )
    && typeof sphParticleUpload.ownsDispersedMediumOpticsBuffer === 'boolean'
  );
}

export function sphDispersedMediumOpticsRemapRequiredError(
  reason,
  details = null
) {
  const error = new Error(
    `SPH dispersed-medium optics sidecar requires remap: ${reason}`
  );
  error.code = SPH_DISPERSED_MEDIUM_OPTICS_REMAP_REQUIRED_ERROR_CODE;
  error.reason = reason;
  if (details && typeof details === 'object') {
    error.dispersedMediumRemap = Object.freeze({ ...details });
  }
  return error;
}

function topologyStableSphDispersedMediumOpticsContinuation({
  sourceSphUpload,
  device,
  nextParticleCount,
  nextStorageGeneration,
  nextTopologyEpoch,
  nextIdentityRevision
}) {
  if (!sphDispersedMediumOpticsAdvertised(sourceSphUpload)) return null;
  const sourceOptics = sourceSphUpload.dispersedMediumOptics;
  const sourceAuthorityLive = Boolean(
    device
    && sourceOptics
    && validateSphDispersedMediumGpuBufferAuthority(
      device,
      sourceOptics.authority,
      {
        buffer: sourceOptics.buffer,
        particleCount: sourceSphUpload.particleCount,
        rowCount: sourceOptics.rowCount,
        rowStrideFloats: sourceOptics.rowStrideFloats
      }
    )
  );
  if (
    !sphDispersedMediumOpticsMatchesParticleUpload(sourceSphUpload)
    || !sourceAuthorityLive
  ) {
    throw sphDispersedMediumOpticsRemapRequiredError(
      'source-sidecar-authority-mismatch',
      {
        sourceParticleCount: sourceSphUpload?.particleCount ?? null,
        sidecarParticleCount: sourceOptics?.particleCount ?? null,
        sourceStorageGeneration:
          sourceSphUpload?.storageGeneration
            ?? sourceSphUpload?.bufferFamilyGeneration
            ?? null,
        sourceTopologyEpoch: sourceSphUpload?.topologyEpoch ?? null,
        sourceIdentityRevision: sourceSphUpload?.identityRevision ?? null,
        exactOpticsChildPresent: sourceOptics != null,
        liveAuthorityValidated: sourceAuthorityLive,
        exactAuthorityAliased: Boolean(
          sourceOptics
          && sourceSphUpload.dispersedMediumOpticsAuthority
            === sourceOptics.authority
        )
      }
    );
  }
  const successorLineageStable = Boolean(
    nextParticleCount === sourceSphUpload.particleCount
    && nextTopologyEpoch === sourceSphUpload.topologyEpoch
    && nextIdentityRevision === sourceSphUpload.identityRevision
  );
  if (!successorLineageStable) {
    throw sphDispersedMediumOpticsRemapRequiredError(
      'successor-particle-lineage-changed',
      {
        sourceParticleCount: sourceSphUpload.particleCount,
        successorParticleCount: nextParticleCount ?? null,
        sourceTopologyEpoch: sourceSphUpload.topologyEpoch,
        successorTopologyEpoch: nextTopologyEpoch ?? null,
        sourceIdentityRevision: sourceSphUpload.identityRevision,
        successorIdentityRevision: nextIdentityRevision ?? null
      }
    );
  }
  if (
    !Number.isSafeInteger(nextStorageGeneration)
    || nextStorageGeneration <= 0
    || nextStorageGeneration > 0xffff_ffff
  ) {
    throw sphDispersedMediumOpticsRemapRequiredError(
      'successor-storage-generation-missing',
      { successorStorageGeneration: nextStorageGeneration ?? null }
    );
  }
  return {
    dispersedMediumOptics: sourceOptics,
    dispersedMediumOpticsAuthority:
      sourceSphUpload.dispersedMediumOpticsAuthority,
    dispersedMediumOpticsBuffer:
      sourceSphUpload.dispersedMediumOpticsBuffer,
    dispersedMediumOpticsRowCount:
      sourceSphUpload.dispersedMediumOpticsRowCount,
    dispersedMediumOpticsRowStrideFloats:
      sourceSphUpload.dispersedMediumOpticsRowStrideFloats,
    dispersedMediumOpticsBufferByteLength:
      sourceSphUpload.dispersedMediumOpticsBufferByteLength,
    ownsDispersedMediumOpticsBuffer: false
  };
}

export function transferTopologyStableSphDispersedMediumOpticsOwnership({
  sourceSphUpload = null,
  targetSphUpload = null
} = {}) {
  const sourceAdvertised =
    sphDispersedMediumOpticsAdvertised(sourceSphUpload);
  const targetAdvertised =
    sphDispersedMediumOpticsAdvertised(targetSphUpload);
  if (!sourceAdvertised && !targetAdvertised) {
    return Object.freeze({
      transferredOwnedBufferCount: 0,
      rollback() { return true; }
    });
  }
  if (
    !sourceAdvertised
    || !targetAdvertised
    || !sphDispersedMediumOpticsMatchesParticleUpload(sourceSphUpload)
    || !sphDispersedMediumOpticsMatchesParticleUpload(targetSphUpload)
    || targetSphUpload.dispersedMediumOptics
      !== sourceSphUpload.dispersedMediumOptics
    || targetSphUpload.dispersedMediumOpticsAuthority
      !== sourceSphUpload.dispersedMediumOpticsAuthority
    || targetSphUpload.dispersedMediumOpticsBuffer
      !== sourceSphUpload.dispersedMediumOpticsBuffer
    || targetSphUpload.particleCount !== sourceSphUpload.particleCount
    || targetSphUpload.topologyEpoch !== sourceSphUpload.topologyEpoch
    || targetSphUpload.identityRevision !== sourceSphUpload.identityRevision
  ) {
    throw sphDispersedMediumOpticsRemapRequiredError(
      'ownership-transfer-descriptor-drift',
      {
        sourcePresent: sourceAdvertised,
        targetPresent: targetAdvertised,
        opticsChildAliased: Boolean(
          sourceSphUpload?.dispersedMediumOptics
          && targetSphUpload?.dispersedMediumOptics
            === sourceSphUpload.dispersedMediumOptics
        ),
        sourceParticleCount: sourceSphUpload?.particleCount ?? null,
        targetParticleCount: targetSphUpload?.particleCount ?? null,
        sourceTopologyEpoch: sourceSphUpload?.topologyEpoch ?? null,
        targetTopologyEpoch: targetSphUpload?.topologyEpoch ?? null,
        sourceIdentityRevision: sourceSphUpload?.identityRevision ?? null,
        targetIdentityRevision: targetSphUpload?.identityRevision ?? null
      }
    );
  }
  if (targetSphUpload.ownsDispersedMediumOpticsBuffer !== false) {
    throw sphDispersedMediumOpticsRemapRequiredError(
      'ownership-transfer-target-already-owned',
      {
        targetOwnsBuffer:
          targetSphUpload.ownsDispersedMediumOpticsBuffer
      }
    );
  }
  const sourceOwned = sourceSphUpload.ownsDispersedMediumOpticsBuffer;
  const shouldTransfer = sourceOwned === true;
  if (
    shouldTransfer
    && (Object.isFrozen(sourceSphUpload) || Object.isFrozen(targetSphUpload))
  ) {
    throw new TypeError(
      'SPH dispersed-medium optics ownership transfer requires mutable particle upload descriptors'
    );
  }
  if (
    !ensureSphGpuParticleBufferSetBorrowLifecycle(sourceSphUpload)
  ) {
    throw sphDispersedMediumOpticsRemapRequiredError(
      'ownership-transfer-private-record-missing'
    );
  }
  return transferSphGpuParticleBufferSetDispersedMediumOpticsOwnership({
    sourceSphUpload,
    targetSphUpload
  });
}

export function transferMaterialPropertyBankAuxiliaryOwnership({
  sourceSphUpload,
  sourceMlsMpmUpload,
  targetSphUpload,
  targetMlsMpmUpload
}) {
  const exactOwnership = sphGpuParticleUploadAdvertisesExactMass(sourceSphUpload)
    || sphGpuParticleUploadAdvertisesExactMass(targetSphUpload);
  const descriptorPairs = [
    [sourceSphUpload, targetSphUpload],
    [sourceMlsMpmUpload, targetMlsMpmUpload]
  ];
  const mutations = [];
  const uniquelyOwnedBuffers = new Set();
  for (const [source, target] of descriptorPairs) {
    if (!source || !target) {
      throw new TypeError(
        'Material-property auxiliary ownership transfer requires source and target particle uploads'
      );
    }
    for (const fields of MATERIAL_PROPERTY_BANK_AUXILIARY_FIELDS) {
      if (exactOwnership) for (const object of [source, target]) for (const key of [fields.buffer, fields.rowCount, fields.owns]) {
        const descriptor = Object.getOwnPropertyDescriptor(object, key);
        if (descriptor && !Object.hasOwn(descriptor, 'value')) {
          throw new TypeError('Material-property auxiliary ownership requires data properties');
        }
      }
      const sourceBuffer = source[fields.buffer] ?? null;
      if (
        target[fields.buffer] !== sourceBuffer
        || target[fields.rowCount] !== (source[fields.rowCount] ?? 0)
      ) {
        throw new RangeError(
          `Material-property auxiliary ownership transfer rejected ${fields.buffer} descriptor drift`
        );
      }
      const owned = Boolean(sourceBuffer && source[fields.owns] !== false);
      if (owned && uniquelyOwnedBuffers.has(sourceBuffer)) {
        throw new RangeError(
          'Material-property auxiliary ownership transfer rejected duplicate source ownership'
        );
      }
      if (owned) uniquelyOwnedBuffers.add(sourceBuffer);
      mutations.push({ source, target, fields, sourceBuffer, owned });
    }
  }
  if (
    mutations.some(({ source, target, owned, fields }) => owned && [source, target].some(object => {
      if (!exactOwnership) return Object.isFrozen(object);
      const descriptor = Object.getOwnPropertyDescriptor(object, fields.owns);
      return descriptor ? descriptor.writable !== true : !Object.isExtensible(object);
    }))
  ) {
    throw new TypeError(
      'Material-property auxiliary ownership transfer requires mutable owner descriptors'
    );
  }
  const mechanicsRetirementTransfer = transferMlsMpmGpuAuxiliaryRetirementOwnership(sourceMlsMpmUpload, targetMlsMpmUpload);
  const applied = [];
  let rolledBack = false;
  const rollback = () => {
    if (rolledBack) return true;
    mechanicsRetirementTransfer?.rollback();
    for (const mutation of [...applied].reverse()) {
      mutation.source[mutation.fields.owns] = mutation.sourceOwned;
      mutation.target[mutation.fields.owns] = mutation.targetOwned;
    }
    rolledBack = true;
    return true;
  };
  try {
    for (const mutation of mutations) {
      if (!mutation.owned) continue;
      applied.push({
        ...mutation,
        sourceOwned: mutation.source[mutation.fields.owns],
        targetOwned: mutation.target[mutation.fields.owns]
      });
      mutation.source[mutation.fields.owns] = false;
      mutation.target[mutation.fields.owns] = true;
    }
  } catch (error) {
    try { rollback(); } catch {}
    throw error;
  }
  return Object.freeze({
    transferredOwnedBufferCount: uniquelyOwnedBuffers.size,
    rollback
  });
}

export function buildNextParticleUploadsRecord(ctx, {
  postMechanicsClosure = null,
  privateChainFamily = null,
  sphParticleState,
  mlsMpmParticleState,
  sphParticleUpload,
  mlsMpmParticleUpload,
  g2pReconstruction,
  schroederFarForceDeltaFusion = null,
  schroederParticleStorageAdoption = null,
  thermalStep = null,
  reactionStep = null,
  mechanicsRefreshStep = null,
  phaseCarrierTransferStep = null,
  replaceDispersedMediumOptics = false,
  inputResidentProductMass = null,
  mergedResidentProductMass = undefined,
  particlePingPong,
  device = null,
  continuationIdentity = null,
  deferIdentityOwnershipTransfer = false
}) {
  const retainBufferForDevice = (buffer) => {
    if (!buffer) return null;
    const owner = webGpuBufferDevice(buffer);
    if (owner && device && owner !== device) return null;
    return tagWebGpuBufferDevice(buffer, device);
  };
  const thermal = ctx.retainedThermalOutputBuffers(thermalStep);
  const reaction = ctx.retainedReactionOutputBuffers(reactionStep);
  const mechanicsRefresh = ctx.retainedMechanicsRefreshOutputBuffers(mechanicsRefreshStep);
  const phaseCarrierTransfer = ctx.retainedPhaseCarrierTransferOutputBuffers(phaseCarrierTransferStep);
  const terminalParticleFamily = privateChainFamily ?? ctx.selectMlsMpmTerminalParticleFamily({
    postMechanicsClosure,
    sphParticleState,
    sphParticleUpload,
    g2pReconstruction,
    schroederFarForceDeltaFusion,
    schroederParticleStorageAdoption,
    thermalStep,
    reactionStep,
    mechanicsRefreshStep,
    phaseCarrierTransferStep
  });
  const phaseCarrierFamilySelected =
    terminalParticleFamily.phaseCarrierFamilySelected;
  const schroederParticleStorage =
    terminalParticleFamily.schroederParticleStorageSelected
      ? schroederParticleStorageAdoption
      : null;
  const stateBuffer = retainBufferForDevice(
    terminalParticleFamily.stateBuffer
  );
  const thermoBuffer = retainBufferForDevice(
    terminalParticleFamily.thermoBuffer
  );
  const mechanicsBuffer = retainBufferForDevice(
    terminalParticleFamily.mechanicsBuffer
  );
  const identityBuffer = retainBufferForDevice(
    schroederParticleStorage?.identityBuffer || sphParticleUpload?.identityBuffer || null
  );
  const identityRequired = schroederParticleStorage?.identityRequired === true
    || sphParticleUpload?.identityRequired === true
    || sphParticleStateRequiresExplicitIdentity(sphParticleState);
  const residentProductMass = mergedResidentProductMass !== undefined
    ? mergedResidentProductMass
    : (reaction.residentProductMass || inputResidentProductMass || null);
  if (!stateBuffer || !mechanicsBuffer) return null;
  if (!thermoBuffer) return null;
  if (identityRequired && !identityBuffer) return null;
  const identityOwnershipTransferredFromSource = Boolean(
    identityBuffer
    && !schroederParticleStorage?.identityBuffer
    && sphParticleUpload?.identityBuffer === identityBuffer
    && sphParticleUpload?.ownsIdentityBuffer !== false
  );
  const identityOwnershipTransferApplied = Boolean(
    identityOwnershipTransferredFromSource
    && deferIdentityOwnershipTransfer !== true
  );
  const sourceIdentityOwnershipSnapshot = Object.freeze({
    ownsIdentityBuffer: sphParticleUpload?.ownsIdentityBuffer,
    identityOwnership: sphParticleUpload?.identityOwnership
  });
  const nextParticleCount = terminalParticleFamily.particleCount;
  const sourceSphStorageGeneration = Number(
    sphParticleUpload?.storageGeneration ?? sphParticleUpload?.bufferFamilyGeneration
  );
  const sourceMlsStorageGeneration = Number(
    mlsMpmParticleUpload?.storageGeneration
      ?? mlsMpmParticleUpload?.bufferFamilyGeneration
  );
  const sourceStorageGenerationReady = Number.isInteger(sourceSphStorageGeneration)
    && sourceSphStorageGeneration > 0
    && sourceSphStorageGeneration <= 0xffff_ffff
    && sourceSphStorageGeneration === sourceMlsStorageGeneration;
  const explicitStorageGeneration = Number(
    continuationIdentity?.storageGeneration
  );
  const nextStorageGeneration =
    Number.isInteger(explicitStorageGeneration)
      && explicitStorageGeneration > 0
      && explicitStorageGeneration <= 0xffff_ffff
      ? explicitStorageGeneration
      : (sourceStorageGenerationReady
          ? ((sourceSphStorageGeneration % 0xffff_fffe) + 1)
          : null);
  const sourcePositionEpoch = Number(sphParticleUpload?.positionEpoch ?? sphParticleState?.positionEpoch);
  const explicitPositionEpoch = Number(continuationIdentity?.positionEpoch);
  const nextPositionEpoch =
    Number.isInteger(explicitPositionEpoch)
      && explicitPositionEpoch >= 0
      && explicitPositionEpoch <= 0xffff_ffff
      ? explicitPositionEpoch
      : (Number.isInteger(sourcePositionEpoch) && sourcePositionEpoch >= 0
          ? ((sourcePositionEpoch % 0xffff_ffff) + 1)
          : particlePingPong.nextStep);
  const sourceTopologyEpoch = Number(sphParticleUpload?.topologyEpoch ?? sphParticleState?.topologyEpoch);
  const topologyMutation = Boolean(schroederParticleStorage || terminalParticleFamily.phaseSlotRefinementSelected);
  if (
    topologyMutation
    && sourceTopologyEpoch === 0xffff_ffff
  ) {
    const error = new Error(
      'Particle storage changed topology at UINT_MAX; topologyEpoch cannot advance without wraparound'
    );
    error.code = 'ERR_SCHROEDER_SPATIAL_TOPOLOGY_TRANSITION_EPOCH_EXHAUSTED';
    throw error;
  }
  const explicitPhysicsTick = Number(continuationIdentity?.physicsTick);
  const nextPhysicsTick = Number.isInteger(explicitPhysicsTick)
    && explicitPhysicsTick >= 0
    && explicitPhysicsTick <= 0xffff_ffff
    ? explicitPhysicsTick
    : particlePingPong.nextStep;
  const explicitPhysicsSubstep = Number(
    continuationIdentity?.physicsSubstep
  );
  const nextPhysicsSubstep = Number.isInteger(explicitPhysicsSubstep)
    && explicitPhysicsSubstep >= 0
    && explicitPhysicsSubstep <= 0xffff_ffff
    ? explicitPhysicsSubstep
    : 0;
  const explicitTopologyEpoch = Number(continuationIdentity?.topologyEpoch);
  const nextTopologyEpoch = Number.isInteger(explicitTopologyEpoch)
    && explicitTopologyEpoch >= 0
    && explicitTopologyEpoch <= 0xffff_ffff
    ? explicitTopologyEpoch
    : (Number.isInteger(sourceTopologyEpoch)
        && sourceTopologyEpoch >= 0
        && sourceTopologyEpoch <= 0xffff_ffff
      ? sourceTopologyEpoch + (topologyMutation ? 1 : 0)
      : null);
  const explicitChartEpoch = Number(continuationIdentity?.chartEpoch);
  const nextChartEpoch = Number.isInteger(explicitChartEpoch)
    && explicitChartEpoch >= 0
    && explicitChartEpoch <= 0xffff_ffff
    ? explicitChartEpoch
    : (sphParticleUpload?.chartEpoch ?? sphParticleState?.chartEpoch ?? 0);
  const explicitLevelEpoch = Number(continuationIdentity?.levelEpoch);
  const nextLevelEpoch = Number.isInteger(explicitLevelEpoch)
    && explicitLevelEpoch >= 0
    && explicitLevelEpoch <= 0xffff_ffff
    ? explicitLevelEpoch
    : nextPositionEpoch;
  const explicitSupportEpoch = Number(continuationIdentity?.supportEpoch);
  const nextSupportEpoch = Number.isInteger(explicitSupportEpoch)
    && explicitSupportEpoch >= 0
    && explicitSupportEpoch <= 0xffff_ffff
    ? explicitSupportEpoch
    : nextPositionEpoch;
  if (terminalParticleFamily.phaseSlotRefinementSelected && (!Number.isInteger(sourceTopologyEpoch)
      || sourceTopologyEpoch < 0 || nextTopologyEpoch <= sourceTopologyEpoch)) {
    throw new TypeError('Refined particle continuation requires an advancing topology epoch');
  }
  // Fixed phase-slot refinement preserves every identity word. Topology has
  // its own advancing epoch; only the legacy storage writer revises identity.
  const nextIdentityRevision = schroederParticleStorage
    ? `${schroederParticleStorage?.identityRevision
      || sphParticleUpload?.identityRevision
      || sphParticleState?.identityRevision
      || 'particle-identity'}:ss-topology:${particlePingPong.nextStep}`
    : (sphParticleUpload?.identityRevision
      || sphParticleState?.identityRevision
      || null);
  const nextDispersedMediumOpticsFields =
    replaceDispersedMediumOptics === true
      ? null
      : topologyStableSphDispersedMediumOpticsContinuation({
          sourceSphUpload: sphParticleUpload,
          device,
          nextParticleCount,
          nextStorageGeneration,
          nextTopologyEpoch,
          nextIdentityRevision
        });
  const particleSourceStage = terminalParticleFamily.phaseSlotRefinementSelected
    ? 'phase-slot-refinement'
    : terminalParticleFamily.vaporAerosolExchangeSelected
    ? 'vapor-aerosol-exchange'
    : phaseCarrierFamilySelected
    ? 'sph-phase-carrier-transfer'
    : (schroederParticleStorage
      ? 'schroeder-particle-storage-materialization'
      : null);
  const mechanicsSourceStage = terminalParticleFamily.vaporAerosolExchangeSelected
    ? 'exchange-mechanics-refresh'
    : schroederParticleStorage
    ? 'schroeder-particle-storage-materialization'
    : (mechanicsRefresh.mechanicsBuffer
        ? 'mechanics-constitutive-refresh'
        : (phaseCarrierFamilySelected
            ? 'sph-phase-carrier-transfer'
            : null));
  const nextParticleUploads = {
    residentProductMass,
    sphParticleUpload: {
      schema: ULG_SPH_GPU_PARTICLE_BUFFER_SET_SCHEMA,
      status: 'webgpu-uploaded',
      sourceSchema: sphParticleState.schema,
      sourceStage: particleSourceStage,
      particleCount: nextParticleCount,
      storageGeneration: nextStorageGeneration,
      bufferFamilyGeneration: nextStorageGeneration,
      bufferFamilyGenerationStatus: nextStorageGeneration != null
        ? 'resident-particle-buffer-family-generation-advanced'
        : 'resident-particle-buffer-family-generation-rejected-source-mismatch',
      physicsTick: nextPhysicsTick,
      physicsSubstep: nextPhysicsSubstep,
      positionEpoch: nextPositionEpoch,
      topologyEpoch: nextTopologyEpoch,
      chartEpoch: nextChartEpoch,
      levelEpoch: nextLevelEpoch,
      supportEpoch: nextSupportEpoch,
      stateStrideBytes: sphParticleState.stateStrideBytes,
      thermoStrideBytes: sphParticleState.thermoStrideBytes,
      stateBufferByteLength: Math.max(
        Number(stateBuffer?.size) || 0,
        nextParticleCount * (sphParticleState.stateStrideBytes
          ?? SPH_GPU_PARTICLE_STATE_FLOATS * Float32Array.BYTES_PER_ELEMENT)
      ),
      thermoBufferByteLength: Math.max(
        Number(thermoBuffer?.size) || 0,
        nextParticleCount * (sphParticleState.thermoStrideBytes
          ?? SPH_GPU_PARTICLE_THERMO_FLOATS * Float32Array.BYTES_PER_ELEMENT)
      ),
      identitySchema: schroederParticleStorage?.identitySchema
        || sphParticleUpload?.identitySchema
        || ULG_SPH_GPU_PARTICLE_IDENTITY_BUFFER_SCHEMA,
      identityStrideBytes: schroederParticleStorage?.identityStrideBytes
        || sphParticleUpload?.identityStrideBytes
        || (SPH_GPU_PARTICLE_IDENTITY_UINTS * Uint32Array.BYTES_PER_ELEMENT),
      identityBufferByteLength: nextParticleCount * (
        schroederParticleStorage?.identityStrideBytes
        || sphParticleUpload?.identityStrideBytes
        || (SPH_GPU_PARTICLE_IDENTITY_UINTS * Uint32Array.BYTES_PER_ELEMENT)
      ),
      identityRequired,
      identityRevision: nextIdentityRevision,
      phaseCarrierPlan: sphParticleUpload?.phaseCarrierPlan
        ? { ...sphParticleUpload.phaseCarrierPlan }
        : (sphParticleState?.phaseCarrierPlan ? { ...sphParticleState.phaseCarrierPlan } : null),
      // Independent physical reservoir: carrier mechanics must not silently
      // drop or replace it. SS binds the exact family at source/commit, while
      // parcel consumers borrow the owner independently of these S/T/M buffers.
      ...(sphParticleUpload?.aerosolFamily
        ? { aerosolFamily: sphParticleUpload.aerosolFamily }
        : {}),
      stateBuffer,
      thermoBuffer,
      identityBuffer,
      ...(nextDispersedMediumOpticsFields || {}),
      renderDomainKeys: {
        ...(schroederParticleStorage?.renderDomainKeys
          || sphParticleUpload?.renderDomainKeys
          || sphParticleState?.renderDomainKeys
          || {})
      },
      materialPropertyBankWarmInputBuffer:
        sphParticleUpload?.materialPropertyBankWarmInputBuffer ?? null,
      materialPropertyBankParticleSizeBuffer:
        sphParticleUpload?.materialPropertyBankParticleSizeBuffer ?? null,
      materialPropertyBankWarmInputRowCount:
        sphParticleUpload?.materialPropertyBankWarmInputRowCount ?? 0,
      materialPropertyBankParticleSizeRowCount:
        sphParticleUpload?.materialPropertyBankParticleSizeRowCount ?? 0,
      ownsStateBuffer: true,
      ownsThermoBuffer:
        terminalParticleFamily.thermoSource !== 'source-thermo-buffer',
      ownsIdentityBuffer: Boolean(identityBuffer) && (
        schroederParticleStorage?.identityBuffer
          ? true
          : identityOwnershipTransferApplied
      ),
      identityOwnership: !identityBuffer
        ? 'legacy-no-identity-buffer'
        : (schroederParticleStorage?.identityBuffer
          ? 'owned-materialized-topology-output'
          : (identityOwnershipTransferApplied
            ? 'owned-source-to-continuation-transfer'
            : (identityOwnershipTransferredFromSource
              ? 'deferred-source-to-continuation-transfer'
              : 'borrowed-external-identity-buffer'))),
      ownsMaterialPropertyBankWarmInputBuffer: false,
      ownsMaterialPropertyBankParticleSizeBuffer: false,
      slot: particlePingPong.nextSlot,
      sourceSlot: particlePingPong.sourceSlot,
      nextSlot: particlePingPong.nextSlot,
      step: particlePingPong.nextStep,
      time: particlePingPong.nextTime,
      scientificValidation: false,
      sphValidation: false,
      phaseChangeValidation: false,
      fullPhysicsValidation: false
    },
    mlsMpmParticleUpload: {
      schema: ULG_MLS_MPM_GPU_PARTICLE_BUFFER_SET_SCHEMA,
      status: 'webgpu-uploaded',
      sourceSchema: mlsMpmParticleState.schema,
      sourceStage: mechanicsSourceStage,
      particleCount: nextParticleCount,
      storageGeneration: nextStorageGeneration,
      bufferFamilyGeneration: nextStorageGeneration,
      bufferFamilyGenerationStatus: nextStorageGeneration != null
        ? 'resident-particle-buffer-family-generation-advanced'
        : 'resident-particle-buffer-family-generation-rejected-source-mismatch',
      physicsTick: nextPhysicsTick,
      physicsSubstep: nextPhysicsSubstep,
      positionEpoch: nextPositionEpoch,
      topologyEpoch: nextTopologyEpoch,
      chartEpoch: nextChartEpoch,
      levelEpoch: nextLevelEpoch,
      supportEpoch: nextSupportEpoch,
      mechanicsStrideBytes: mlsMpmParticleState.mechanicsStrideBytes,
      phaseCarrierPlan: mlsMpmParticleUpload?.phaseCarrierPlan
        ? { ...mlsMpmParticleUpload.phaseCarrierPlan }
        : (mlsMpmParticleState?.phaseCarrierPlan
          ? { ...mlsMpmParticleState.phaseCarrierPlan }
          : (sphParticleState?.phaseCarrierPlan ? { ...sphParticleState.phaseCarrierPlan } : null)),
      mechanicsBufferByteLength: Math.max(
        Number(mechanicsBuffer?.size) || 0,
        nextParticleCount * (mlsMpmParticleState.mechanicsStrideBytes
          ?? MLS_MPM_GPU_PARTICLE_MECHANICS_FLOATS * Float32Array.BYTES_PER_ELEMENT)
      ),
      mechanicsBuffer,
      materialPropertyBankWarmInputBuffer:
        mlsMpmParticleUpload?.materialPropertyBankWarmInputBuffer ?? null,
      materialPropertyBankParticleSizeBuffer:
        mlsMpmParticleUpload?.materialPropertyBankParticleSizeBuffer ?? null,
      materialPropertyBankWarmInputRowCount:
        mlsMpmParticleUpload?.materialPropertyBankWarmInputRowCount ?? 0,
      materialPropertyBankParticleSizeRowCount:
        mlsMpmParticleUpload?.materialPropertyBankParticleSizeRowCount ?? 0,
      ownsMechanicsBuffer: true,
      ownsMaterialPropertyBankWarmInputBuffer: false,
      ownsMaterialPropertyBankParticleSizeBuffer: false,
      slot: particlePingPong.nextSlot,
      sourceSlot: particlePingPong.sourceSlot,
      nextSlot: particlePingPong.nextSlot,
      step: particlePingPong.nextStep,
      time: particlePingPong.nextTime,
      scientificValidation: false,
      sphValidation: false,
      phaseChangeValidation: false,
      fullPhysicsValidation: false
    }
  };
  if (replaceDispersedMediumOptics !== true && !sphDispersedMediumOpticsAdvertised(
    nextParticleUploads.sphParticleUpload
  )) {
    ensureSphGpuParticleBufferSetBorrowLifecycle(nextParticleUploads.sphParticleUpload);
  }
  // A fresh optics producer claim installs its authenticated parent lifecycle
  // during adoption. Generic lifecycle registration cannot admit these new
  // exact-mass buffers before their original closure is bound; spatial binding
  // additionally waits for the final topology publication plan.
  let auxiliaryOwnershipTransfer = null;
  let dispersedMediumOwnershipTransfer = null;
  try {
    if (
      identityOwnershipTransferApplied
      && Object.isFrozen(sphParticleUpload)
    ) {
      throw new TypeError(
        'Identity ownership transfer requires a mutable source SPH upload descriptor'
      );
    }
    if (deferIdentityOwnershipTransfer !== true) {
      auxiliaryOwnershipTransfer =
        transferMaterialPropertyBankAuxiliaryOwnership({
          sourceSphUpload: sphParticleUpload,
          sourceMlsMpmUpload: mlsMpmParticleUpload,
          targetSphUpload: nextParticleUploads.sphParticleUpload,
          targetMlsMpmUpload: nextParticleUploads.mlsMpmParticleUpload
        });
      if (replaceDispersedMediumOptics !== true) {
        dispersedMediumOwnershipTransfer =
          transferTopologyStableSphDispersedMediumOpticsOwnership({
            sourceSphUpload: sphParticleUpload,
            targetSphUpload: nextParticleUploads.sphParticleUpload
          });
      }
    }
    if (identityOwnershipTransferApplied) {
      // Publish all sidecar ownership as one transaction: the source keeps
      // every owner until the complete successor descriptor is ready.
      sphParticleUpload.ownsIdentityBuffer = false;
      sphParticleUpload.identityOwnership =
        'transferred-to-next-resident-continuation';
    }
  } catch (error) {
    try {
      if (identityOwnershipTransferApplied) {
        sphParticleUpload.ownsIdentityBuffer =
          sourceIdentityOwnershipSnapshot.ownsIdentityBuffer;
        sphParticleUpload.identityOwnership =
          sourceIdentityOwnershipSnapshot.identityOwnership;
      }
    } catch {}
    try { dispersedMediumOwnershipTransfer?.rollback?.(); } catch {}
    try { auxiliaryOwnershipTransfer?.rollback?.(); } catch {}
    throw error;
  }
  if (terminalParticleFamily.phaseSlotRefinementSelected) {
    ctx.phaseSlotOwnershipRollbacks.set(postMechanicsClosure.phaseSlotRefinementStep, () => {
      auxiliaryOwnershipTransfer?.rollback?.();
      dispersedMediumOwnershipTransfer?.rollback?.();
      if (identityOwnershipTransferApplied) {
        sphParticleUpload.ownsIdentityBuffer = sourceIdentityOwnershipSnapshot.ownsIdentityBuffer;
        sphParticleUpload.identityOwnership = sourceIdentityOwnershipSnapshot.identityOwnership;
        nextParticleUploads.sphParticleUpload.ownsIdentityBuffer = false;
        nextParticleUploads.sphParticleUpload.identityOwnership = 'rolled-back-phase-slot-continuation';
      }
    });
  }
  return nextParticleUploads;
}

export async function createMlsMpmChainPrivateContinuationRecord(ctx, postMechanicsClosure) {
  const closureModule=await import('./sphMlsMpmPostMechanicsClosure.js');
  const buffers=await import('./sphGpuBuffers.js');
  const source=closureModule.resolveMlsMpmChainPrivateSource(postMechanicsClosure);
  const {device,sphParticleState,mlsMpmParticleState,sphParticleUpload,mlsMpmParticleUpload}=source;
  if(!sphParticleState || !mlsMpmParticleState) throw new TypeError('Private chain lost its captured host descriptors');
  const increment=(value,name)=>{
    if(!Number.isInteger(value) || value<0 || value>=0xffffffff) throw new RangeError(`Private chain ${name} exhausted`);
    return value+1;
  };
  const sourceSlot=sphParticleUpload.slot??0;
  const nextParticleUploads=buildNextParticleUploadsRecord(ctx, {postMechanicsClosure,privateChainFamily:source.particleFamily,
    device,sphParticleState,mlsMpmParticleState,sphParticleUpload,mlsMpmParticleUpload,
    thermalStep:postMechanicsClosure.thermalStep,reactionStep:postMechanicsClosure.reactionStep,
    phaseCarrierTransferStep:postMechanicsClosure.phaseCarrierTransferStep,
    mechanicsRefreshStep:postMechanicsClosure.mechanicsRefreshStep,
    replaceDispersedMediumOptics:true,
    mergedResidentProductMass:source.residentProductMass,deferIdentityOwnershipTransfer:true,
    continuationIdentity:{physicsTick:sphParticleUpload.physicsTick,
      physicsSubstep:increment(sphParticleUpload.physicsSubstep,'substep'),
      storageGeneration:increment(sphParticleUpload.storageGeneration,'storage generation'),
      positionEpoch:increment(sphParticleUpload.positionEpoch,'position epoch'),
      levelEpoch:increment(sphParticleUpload.levelEpoch,'level epoch'),
      supportEpoch:increment(sphParticleUpload.supportEpoch,'support epoch')},
    particlePingPong:{sourceSlot,nextSlot:sourceSlot===0?1:0,
      nextStep:sphParticleState.step??0,nextTime:sphParticleState.time??0}});
  if(!nextParticleUploads) throw new TypeError('Private chain has no complete retained particle family');
  const claim=closureModule.claimMlsMpmChainPrivateContinuation(postMechanicsClosure,{nextParticleUploads});
  let after=null,retirement=null,queueOrderedRetire=false;
  const retireOwner=()=>{
    if(!after) throw new TypeError('Private chain retirement requires the owning batch fence');
    if(!retirement) retirement=closureModule.retireMlsMpmPostMechanicsClosureOutputsAfter(postMechanicsClosure,{after})
      .then(()=>buffers.retireSphExactMassChainPrivateContinuation({closure:postMechanicsClosure,claim,nextParticleUploads,queueOrdered:queueOrderedRetire}))
      .catch(error=>{retirement=null;throw error;});
    return retirement;
  };
  await buffers.bindSphExactMassChainPrivateContinuation({closure:postMechanicsClosure,claim,nextParticleUploads,retireOwner});
  const nextState=(state,upload)=>({...state,...Object.fromEntries(['storageGeneration','physicsTick','physicsSubstep',
    'positionEpoch','topologyEpoch','chartEpoch','levelEpoch','supportEpoch'].map(key=>[key,upload[key]])),
    step:state.step??0,time:state.time??0});
  return Object.freeze({schema:'peercompute.ulg.mls-mpm-private-chain-continuation.v1',
    status:'private-chain-awaiting-batch-admission',residentContinuationReady:false,
    pendingBatchAdmission:true,nextParticleUploads,claim,clock:source.clock,
    sphParticleState:nextState(sphParticleState,nextParticleUploads.sphParticleUpload),
    mlsMpmParticleState:nextState(mlsMpmParticleState,nextParticleUploads.mlsMpmParticleUpload),
    releaseImmediatePredecessor() {
      return buffers.releaseSphExactMassChainImmediatePredecessor({closure:postMechanicsClosure,claim,nextParticleUploads});
    },
    retire(batchFence, { queueOrdered = false } = {}) {
      if(!batchFence || typeof batchFence.then!=='function') throw new TypeError('Private chain retirement requires a batch completion promise');
      if(!retirement) {
        after=batchFence;
        queueOrderedRetire=queueOrdered===true;
      }
      return retireOwner();
    }});
}

function reactionPlacementContinuationAdoptionError(message, code, ErrorType = Error) {
  const error = new ErrorType(message);
  error.code = `ERR_SPH_REACTION_PLACEMENT_CONTINUATION_${code}`;
  return error;
}

export function adoptSphReactionPlacementContinuationWebGpuRecord(ctx, {
  device,
  reactionStep,
  sphParticleState,
  mlsMpmParticleState,
  sphParticleUpload,
  mlsMpmParticleUpload,
  placementArtifact =
    (reactionStep?.result || reactionStep)
      ?.reactionSummary?.reactionProductPlacementSubmissionArtifact
      ?? null,
  positionEpochFloorReceipt =
    (reactionStep?.result || reactionStep)
      ?.reactionPlacementPositionEpochFloorReceipt
      ?? null,
  sourceSlot = sphParticleUpload?.slot ?? mlsMpmParticleUpload?.slot ?? 0,
  dt = 0
} = {}) {
  if (!device?.queue || typeof device.queue.onSubmittedWorkDone !== 'function') {
    throw reactionPlacementContinuationAdoptionError(
      'reaction placement continuation adoption requires a queue-fence-capable WebGPU device',
      'DEVICE',
      TypeError
    );
  }
  const result = reactionStep?.result || reactionStep || null;
  if (
    result?.schema !== ULG_SPH_GPU_REACTION_STEP_SCHEMA
    || result.backend !== 'webgpu'
    || result.status !== 'reaction-step-executed'
    || result.readbackMode !== ctx.NO_FULL_READBACK_MODE
    || result.retainedOutputParticleBuffers !== true
  ) {
    throw reactionPlacementContinuationAdoptionError(
      'continuation adoption requires an exact retained no-readback WebGPU reaction result',
      'RESULT'
    );
  }
  if (
    result.reactionPlacementPositionEpochFloorReceipt
      !== positionEpochFloorReceipt
    || result.canonicalReactionPlacementSourceFamily !== true
    || result.reactionPlacementDestinationOwnershipTransferred !== true
    || result.reactionPlacementDestinationReturnScheduled === true
    || typeof result.destroyOutputParticleBuffers !== 'function'
  ) {
    throw reactionPlacementContinuationAdoptionError(
      'reaction result does not carry a live transferred placement-destination owner',
      'OWNERSHIP'
    );
  }
  const particleCount = Number(sphParticleState?.particleCount);
  if (
    !Number.isInteger(particleCount)
    || particleCount < 1
    || mlsMpmParticleState?.particleCount !== particleCount
    || sphParticleUpload?.status !== 'webgpu-uploaded'
    || mlsMpmParticleUpload?.status !== 'webgpu-uploaded'
    || sphParticleUpload.particleCount !== particleCount
    || mlsMpmParticleUpload.particleCount !== particleCount
  ) {
    throw reactionPlacementContinuationAdoptionError(
      'source particle upload family is incomplete or internally misaligned',
      'SOURCE_LINEAGE'
    );
  }
  const liveSubmittedPlacementArtifact =
    isSubmittedSchroederSpatialReactionProductPlacementArtifact(
      placementArtifact
    );
  const transferredSubmittedPlacementArtifact = Boolean(
    placementArtifact
    && Object.isFrozen(placementArtifact)
    && placementArtifact.schema
      === 'peercompute.ulg.schroeder-spatial-reaction-product-placement-submission-artifact.v3'
    && placementArtifact.status
      === 'schroeder-spatial-reaction-product-placement-gpu-resident-submitted'
    && placementArtifact.submitPerformed === true
    && placementArtifact.gpuResident === true
    && placementArtifact.submissionAuthenticated === true
    && placementArtifact.destinationSafetyAuthenticated === true
    && placementArtifact.placementOutcomeObserved === false
    && placementArtifact.transactionalPublicationGateEncoded === true
    && placementArtifact.transactionalTerminalSealEncoded === true
    && placementArtifact.transactionalFailClosedRecoveryEncoded === true
    && placementArtifact.transactionalAuxiliaryMaterializationEncoded === true
    && placementArtifact.destinationPublicationMode
      === 'gpu-terminal-safe-placed-or-exact-pre-reaction-fallback'
    && placementArtifact.positionMayChange === true
    && placementArtifact.topologyMayChange === true
    && placementArtifact.placementSourceFamily
    && placementArtifact.authority
  );
  if (
    !liveSubmittedPlacementArtifact
    && !transferredSubmittedPlacementArtifact
  ) {
    throw reactionPlacementContinuationAdoptionError(
      'continuation adoption requires the exact submitted reaction-placement artifact',
      'ARTIFACT'
    );
  }
  const sourceFamily = placementArtifact.placementSourceFamily ?? null;
  const ancestorPublicGeneration =
    sourceFamily?.ancestorPublicGeneration ?? null;
  if (
    !validateSchroederSpatialReactionPlacementPositionEpochFloor(
      positionEpochFloorReceipt,
      { device, ancestorPublicGeneration }
    )
  ) {
    throw reactionPlacementContinuationAdoptionError(
      'continuation adoption requires the exact authenticated placement position-epoch floor',
      'POSITION_EPOCH'
    );
  }
  if (
    result.canonicalReactionPlacementGenerationId
      !== sourceFamily.generationId
    || result.canonicalReactionPlacementAncestorGenerationId
      !== sourceFamily.ancestorPublicGenerationId
  ) {
    throw reactionPlacementContinuationAdoptionError(
      'reaction result does not identify the submitted placement lineage',
      'SOURCE_LINEAGE'
    );
  }
  const exactDestinationFamily = Boolean(
    result.stateBuffer === placementArtifact.placedDestinationStateBuffer
    && result.thermoBuffer === placementArtifact.placedDestinationThermoBuffer
    && result.mechanicsBuffer
      === placementArtifact.placedDestinationMechanicsBuffer
    && result.stateBuffer === sourceFamily.placedDestinationStateBuffer
    && result.thermoBuffer === sourceFamily.placedDestinationThermoBuffer
    && result.mechanicsBuffer
      === sourceFamily.placedDestinationMechanicsBuffer
  );
  if (!exactDestinationFamily) {
    throw reactionPlacementContinuationAdoptionError(
      'reaction result buffers do not match the exact placed destination family',
      'DESTINATION_IDENTITY'
    );
  }
  const identityBuffer = sphParticleUpload?.identityBuffer ?? null;
  if (
    sourceFamily.particleCount !== particleCount
    || sourceFamily.identityBuffer !== identityBuffer
    || ancestorPublicGeneration?.source?.sourceStateBuffer
      !== sphParticleUpload.stateBuffer
  ) {
    throw reactionPlacementContinuationAdoptionError(
      'source particle uploads do not match the placement ancestor and stable identity lineage',
      'SOURCE_LINEAGE'
    );
  }
  const deviceBuffers = [
    result.stateBuffer,
    result.thermoBuffer,
    result.mechanicsBuffer,
    sphParticleUpload.stateBuffer,
    sphParticleUpload.thermoBuffer,
    identityBuffer,
    mlsMpmParticleUpload.mechanicsBuffer
  ].filter(Boolean);
  if (
    sourceFamily.deviceId !== webGpuDeviceId(device)
    || placementArtifact.authority?.deviceId !== webGpuDeviceId(device)
    || deviceBuffers.some((buffer) => webGpuBufferDevice(buffer) !== device)
  ) {
    throw reactionPlacementContinuationAdoptionError(
      'placement continuation buffers or lineage belong to another WebGPU device',
      'DEVICE_MISMATCH'
    );
  }
  if (
    positionEpochFloorReceipt.destinationStorageGeneration
      !== sourceFamily.placedDestinationStorageGeneration
    || !Number.isInteger(positionEpochFloorReceipt.positionEpochFloor)
    || positionEpochFloorReceipt.positionEpochFloor < 0
  ) {
    throw reactionPlacementContinuationAdoptionError(
      'placement continuation storage or position identity is inconsistent',
      'IDENTITY'
    );
  }
  const reactionMutations = ctx.reactionOutputComponentMutations(result);
  if (
    reactionMutations.state !== true
    || reactionMutations.thermo !== true
    || reactionMutations.mechanics !== true
  ) {
    throw reactionPlacementContinuationAdoptionError(
      'retained reaction result does not authorize all placed destination components',
      'MUTATION_AUTHORITY'
    );
  }
  const sourceStep = Number(sphParticleState.step ?? 0);
  const sourceTime = Number(sphParticleState.time ?? 0);
  const resolvedDt = Number(dt);
  const resolvedSourceSlot = sourceSlot === 1 ? 1 : 0;
  const particlePingPong = {
    sourceSlot: resolvedSourceSlot,
    nextSlot: resolvedSourceSlot === 0 ? 1 : 0,
    step: Number.isFinite(sourceStep) ? sourceStep : 0,
    nextStep: (Number.isFinite(sourceStep) ? sourceStep : 0) + 1,
    time: Number.isFinite(sourceTime) ? sourceTime : 0,
    nextTime:
      (Number.isFinite(sourceTime) ? sourceTime : 0)
      + (Number.isFinite(resolvedDt) ? resolvedDt : 0)
  };
  const nextParticleUploads = buildNextParticleUploadsRecord(ctx, {
    sphParticleState,
    mlsMpmParticleState,
    sphParticleUpload,
    mlsMpmParticleUpload,
    g2pReconstruction: null,
    reactionStep: result,
    particlePingPong,
    device,
    continuationIdentity: {
      storageGeneration:
        positionEpochFloorReceipt.destinationStorageGeneration,
      positionEpoch: positionEpochFloorReceipt.positionEpochFloor
    }
  });
  if (
    nextParticleUploads?.sphParticleUpload?.stateBuffer !== result.stateBuffer
    || nextParticleUploads.sphParticleUpload.thermoBuffer
      !== result.thermoBuffer
    || nextParticleUploads.mlsMpmParticleUpload?.mechanicsBuffer
      !== result.mechanicsBuffer
    || nextParticleUploads.sphParticleUpload.identityBuffer !== identityBuffer
  ) {
    throw reactionPlacementContinuationAdoptionError(
      'retained placement destination could not produce one exact particle upload family',
      'UPLOAD_FAMILY'
    );
  }

  let releasePromise = null;
  const adoption = {
    schema: ctx.ULG_SPH_REACTION_PLACEMENT_CONTINUATION_ADOPTION_SCHEMA,
    status: 'sph-reaction-placement-continuation-adopted',
    ready: true,
    authenticated: true,
    deviceId: webGpuDeviceId(device),
    particleCount,
    placementArtifact,
    positionEpochFloorReceipt,
    sourceFamily,
    ancestorPublicGeneration,
    stateBuffer: result.stateBuffer,
    thermoBuffer: result.thermoBuffer,
    mechanicsBuffer: result.mechanicsBuffer,
    identityBuffer,
    storageGeneration:
      positionEpochFloorReceipt.destinationStorageGeneration,
    positionEpoch: positionEpochFloorReceipt.positionEpochFloor,
    sphParticleUpload: nextParticleUploads.sphParticleUpload,
    mlsMpmParticleUpload: nextParticleUploads.mlsMpmParticleUpload,
    fullParticleReadbackPerformed: false,
    releaseAfterSubmittedWork({ after = null } = {}) {
      if (releasePromise) return releasePromise;
      const queueFence = after ?? device.queue.onSubmittedWorkDone();
      if (!queueFence?.then) {
        throw reactionPlacementContinuationAdoptionError(
          'placement continuation release requires an exact submitted-work fence',
          'RELEASE_FENCE',
          TypeError
        );
      }
      releasePromise = Promise.resolve(queueFence).then((confirmed) => {
        if (confirmed !== true && confirmed !== undefined) {
          throw reactionPlacementContinuationAdoptionError(
            'placement continuation release fence was not confirmed',
            'RELEASE_FENCE'
          );
        }
        return result.destroyOutputParticleBuffers();
      }).then((released) => {
        if (released !== true) {
          throw reactionPlacementContinuationAdoptionError(
            'reaction placement destination owner did not confirm release',
            'RELEASE_OWNER'
          );
        }
        if (
          nextParticleUploads.sphParticleUpload.ownsIdentityBuffer === true
          && identityBuffer
        ) {
          identityBuffer.destroy?.();
          nextParticleUploads.sphParticleUpload.ownsIdentityBuffer = false;
          nextParticleUploads.sphParticleUpload.identityOwnership =
            'released-with-placement-continuation-owner';
        }
        const releasedAuxiliaryBuffers = new Set();
        for (const upload of [
          nextParticleUploads.sphParticleUpload,
          nextParticleUploads.mlsMpmParticleUpload
        ]) {
          for (const fields of MATERIAL_PROPERTY_BANK_AUXILIARY_FIELDS) {
            const buffer = upload[fields.buffer] ?? null;
            if (upload[fields.owns] !== true || !buffer) continue;
            if (!releasedAuxiliaryBuffers.has(buffer)) {
              buffer.destroy?.();
              releasedAuxiliaryBuffers.add(buffer);
            }
            upload[fields.owns] = false;
          }
        }
        const record = ctx.reactionPlacementContinuationAdoptionRecords.get(
          adoption
        );
        if (record) record.released = true;
        return true;
      });
      const record = ctx.reactionPlacementContinuationAdoptionRecords.get(adoption);
      if (record) {
        record.releaseScheduled = true;
        record.releasePromise = releasePromise;
      }
      return releasePromise;
    }
  };
  Object.freeze(adoption);
  ctx.reactionPlacementContinuationAdoptionRecords.set(adoption, {
    device,
    result,
    placementArtifact,
    positionEpochFloorReceipt,
    sourceFamily,
    nextParticleUploads,
    releaseScheduled: false,
    releasePromise: null,
    released: false
  });
  return adoption;
}

export function isSphReactionPlacementContinuationAdoptionRecord(ctx, 
  adoption,
  { device = null } = {}
) {
  const record = ctx.reactionPlacementContinuationAdoptionRecords.get(adoption);
  return Boolean(
    record
    && Object.isFrozen(adoption)
    && adoption.schema
      === ctx.ULG_SPH_REACTION_PLACEMENT_CONTINUATION_ADOPTION_SCHEMA
    && adoption.ready === true
    && adoption.authenticated === true
    && (!device || record.device === device)
    && adoption.deviceId === webGpuDeviceId(record.device)
    && adoption.placementArtifact === record.placementArtifact
    && adoption.positionEpochFloorReceipt === record.positionEpochFloorReceipt
    && adoption.sourceFamily === record.sourceFamily
    && adoption.sphParticleUpload === record.nextParticleUploads.sphParticleUpload
    && adoption.mlsMpmParticleUpload
      === record.nextParticleUploads.mlsMpmParticleUpload
    && adoption.stateBuffer === adoption.sphParticleUpload.stateBuffer
    && adoption.thermoBuffer === adoption.sphParticleUpload.thermoBuffer
    && adoption.mechanicsBuffer
      === adoption.mlsMpmParticleUpload.mechanicsBuffer
  );
}

export function sphReactionPlacementContinuationAdoptionLivenessRecord(ctx, adoption) {
  const record = ctx.reactionPlacementContinuationAdoptionRecords.get(adoption);
  if (!record) {
    throw reactionPlacementContinuationAdoptionError(
      'unknown or structurally copied placement continuation adoption',
      'BRAND'
    );
  }
  return Object.freeze({
    schema:
      'peercompute.ulg.sph-reaction-placement-continuation-adoption-liveness.v1',
    status: record.released
      ? 'sph-reaction-placement-continuation-released'
      : (record.releaseScheduled
          ? 'sph-reaction-placement-continuation-release-scheduled'
          : 'sph-reaction-placement-continuation-live'),
    live: !record.releaseScheduled && !record.released,
    releaseScheduled: record.releaseScheduled,
    released: record.released,
    releasePromise: record.releasePromise
  });
}

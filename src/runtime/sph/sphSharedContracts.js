// Leaf dependency-inversion contract registry for the SPH/Schroeder WebGPU runtime.
// Eliminates static circular SCCs across `src/runtime/sph/` while preserving exact
// fail-closed producer authority semantics. Imports NOTHING from `src/runtime/sph/`.

const authorityContracts = new Map();

export const SPH_AUTHORITY_CONTRACT_PRODUCERS = Object.freeze({
  consumeSphDispersedMediumOpticsProducerAdoptionClaim: 'src/runtime/sph/sphDispersedMediumOpticsProducerGpu.js',
  resolveSphSpatialGasHistoryVolumeInput: 'src/runtime/sph/sphSpatialGasLedgerEosGpu.js',
  resolveSphSpatialGasChainPressureInput: 'src/runtime/sph/sphSpatialGasLedgerEosGpu.js',
  deriveSphReactionStrictGateStaticBlockerFlags: 'src/runtime/sph/sphReactionGpuSummary.js',
  validateLocallySubmittedMlsMpmMechanicsFieldP2g: 'src/runtime/sph/sphGridGpuKernel.js',
  validateLocallySubmittedMlsMpmMechanicsFieldGridUpdate: 'src/runtime/sph/sphGridUpdateGpuKernel.js',
  claimLocallySubmittedMlsMpmFusedCoarseTerminalG2pOutput: 'src/runtime/sph/sphG2pGpuKernel.js',
  claimLocallySubmittedMlsMpmFusedG2pOutputForContinuation: 'src/runtime/sph/sphG2pGpuKernel.js',
  releaseClaimedMlsMpmFusedCoarseTerminalOutputBorrow: 'src/runtime/sph/sphG2pGpuKernel.js',
  retainClaimedMlsMpmFusedCoarseTerminalOutputBorrow: 'src/runtime/sph/sphG2pGpuKernel.js',
  retireLocallySubmittedMlsMpmFusedCoarseTerminalG2pOutputAfter: 'src/runtime/sph/sphG2pGpuKernel.js',
  validateClaimedLocallySubmittedMlsMpmFusedCoarseTerminalG2pOutput: 'src/runtime/sph/sphG2pGpuKernel.js',
  validateLocallySubmittedMlsMpmFusedG2p: 'src/runtime/sph/sphG2pGpuKernel.js',
  validateMlsMpmFusedExactMassPrivateAdvance: 'src/runtime/sph/sphG2pGpuKernel.js',
  validateLocallyOwnedSchroederCrossLevelRefluxLedgerGpu: 'src/runtime/sph/schroederSpatialParentFieldMechanicsWorkspaceGpu.js',
  validateLocallySubmittedSchroederSpatialParentFieldCoarseTerminalGpu: 'src/runtime/sph/schroederSpatialParentFieldMechanicsWorkspaceGpu.js',
  validateLocallySubmittedSchroederSpatialParentFieldFineCorrectionGpu: 'src/runtime/sph/schroederSpatialParentFieldMechanicsWorkspaceGpu.js',
  acquireSchroederPrivateParticleExactMassAssociation: 'src/runtime/sph/schroederFusedFineSubstepGpu.js',
  acquireSchroederPublicParticleExactMassAssociation: 'src/runtime/sph/schroederFusedFineSubstepGpu.js',
  acquireSchroederSpatialSuccessorExactMassRead: 'src/runtime/sph/schroederSpatialSuccessorSourceFamily.js',
  acquireSchroederSpatialSuccessorAerosolRead: 'src/runtime/sph/schroederSpatialSuccessorSourceFamily.js',
  validateSchroederSpatialAerosolPublicationWindow: 'src/runtime/sph/schroederSpatialSuccessorSourceFamily.js',
  captureSphAerosolSpatialGeneration: 'src/runtime/sph/sphAerosolSpatialBinding.js',
  assertSphAerosolSpatialContinuation: 'src/runtime/sph/sphAerosolSpatialBinding.js',
  releaseSphAerosolSpatialTransaction: 'src/runtime/sph/sphAerosolSpatialBinding.js',
  sphAerosolSourceFamily: 'src/runtime/sph/sphAerosolSpatialBinding.js',
  sphAerosolCondensateTransitionForUploads: 'src/runtime/sph/sphAerosolSpatialBinding.js',
  validateMlsMpmPostMechanicsContinuationClaim: 'src/runtime/sph/sphMlsMpmPostMechanicsClosure.js',
  acquireSphAerosolParcelRead: 'src/runtime/sph/sphAerosolParcelGpu.js',
  forkSphAerosolParcelRead: 'src/runtime/sph/sphAerosolParcelGpu.js',
  releaseSphAerosolParcelRead: 'src/runtime/sph/sphAerosolParcelGpu.js',
  validateSphAerosolParcelRead: 'src/runtime/sph/sphAerosolParcelGpu.js',
  sphAerosolParcelFamilyMatchesDevice: 'src/runtime/sph/sphAerosolParcelGpu.js',
  validateSphAerosolCondensateTransition: 'src/runtime/sph/sphAerosolParcelGpu.js'
});

export function isSphAuthorityContractRegistered(name) {
  return typeof authorityContracts.get(name) === 'function';
}

export function registerSphAuthorityContract(name, impl) {
  if (typeof name !== 'string' || !name || typeof impl !== 'function') {
    throw new TypeError('registerSphAuthorityContract requires (string name, function impl)');
  }
  authorityContracts.set(name, impl);
}

export function registerSphAuthorityContracts(entries) {
  for (const [name, impl] of Object.entries(entries)) {
    registerSphAuthorityContract(name, impl);
  }
}

export function callSphAuthorityContract(name, ...args) {
  const impl = authorityContracts.get(name);
  if (typeof impl !== 'function') {
    const producer = SPH_AUTHORITY_CONTRACT_PRODUCERS[name];
    const hint = producer
      ? `import producer module "${producer}" before invoking "${name}"`
      : 'import its producer module before invoking this contract';
    throw new TypeError(
      `SPH authority contract "${name}" is not registered (${hint})`
    );
  }
  return impl(...args);
}

function callOptionalSphAuthorityContract(name, fallback, ...args) {
  const impl = authorityContracts.get(name);
  if (typeof impl !== 'function') return fallback;
  return impl(...args);
}

// --- Dispersed medium optics producer adoption ---
export function consumeSphDispersedMediumOpticsProducerAdoptionClaim(...args) {
  return callSphAuthorityContract('consumeSphDispersedMediumOpticsProducerAdoptionClaim', ...args);
}

// --- Spatial gas ledger EOS <-> free-volume contracts ---
export function resolveSphSpatialGasHistoryVolumeInput(input, ...rest) {
  if (input == null && !isSphAuthorityContractRegistered('resolveSphSpatialGasHistoryVolumeInput')) {
    return null;
  }
  return callSphAuthorityContract('resolveSphSpatialGasHistoryVolumeInput', input, ...rest);
}
export function resolveSphSpatialGasChainPressureInput(...args) {
  return callSphAuthorityContract('resolveSphSpatialGasChainPressureInput', ...args);
}

// --- Reaction strict-gate static blocker flags ---
export function deriveSphReactionStrictGateStaticBlockerFlags(...args) {
  return callSphAuthorityContract('deriveSphReactionStrictGateStaticBlockerFlags', ...args);
}

// --- Fused fine-substep stage producer validations ---
export function validateLocallySubmittedMlsMpmMechanicsFieldP2g(...args) {
  return callSphAuthorityContract('validateLocallySubmittedMlsMpmMechanicsFieldP2g', ...args);
}
export function validateLocallySubmittedMlsMpmMechanicsFieldGridUpdate(...args) {
  return callSphAuthorityContract('validateLocallySubmittedMlsMpmMechanicsFieldGridUpdate', ...args);
}
export function claimLocallySubmittedMlsMpmFusedCoarseTerminalG2pOutput(...args) {
  return callSphAuthorityContract('claimLocallySubmittedMlsMpmFusedCoarseTerminalG2pOutput', ...args);
}
export function claimLocallySubmittedMlsMpmFusedG2pOutputForContinuation(...args) {
  return callSphAuthorityContract('claimLocallySubmittedMlsMpmFusedG2pOutputForContinuation', ...args);
}
export function releaseClaimedMlsMpmFusedCoarseTerminalOutputBorrow(...args) {
  return callSphAuthorityContract('releaseClaimedMlsMpmFusedCoarseTerminalOutputBorrow', ...args);
}
export function retainClaimedMlsMpmFusedCoarseTerminalOutputBorrow(...args) {
  return callSphAuthorityContract('retainClaimedMlsMpmFusedCoarseTerminalOutputBorrow', ...args);
}
export function retireLocallySubmittedMlsMpmFusedCoarseTerminalG2pOutputAfter(...args) {
  return callSphAuthorityContract('retireLocallySubmittedMlsMpmFusedCoarseTerminalG2pOutputAfter', ...args);
}
export function validateClaimedLocallySubmittedMlsMpmFusedCoarseTerminalG2pOutput(...args) {
  return callSphAuthorityContract('validateClaimedLocallySubmittedMlsMpmFusedCoarseTerminalG2pOutput', ...args);
}
export function validateLocallySubmittedMlsMpmFusedG2p(...args) {
  return callSphAuthorityContract('validateLocallySubmittedMlsMpmFusedG2p', ...args);
}
export function validateLocallyOwnedSchroederCrossLevelRefluxLedgerGpu(...args) {
  return callSphAuthorityContract('validateLocallyOwnedSchroederCrossLevelRefluxLedgerGpu', ...args);
}
export function validateLocallySubmittedSchroederSpatialParentFieldCoarseTerminalGpu(...args) {
  return callSphAuthorityContract('validateLocallySubmittedSchroederSpatialParentFieldCoarseTerminalGpu', ...args);
}
export function validateLocallySubmittedSchroederSpatialParentFieldFineCorrectionGpu(...args) {
  return callSphAuthorityContract('validateLocallySubmittedSchroederSpatialParentFieldFineCorrectionGpu', ...args);
}

// --- Epoch transaction <-> fused / G2P / successor / aerosol contracts ---
// Unimported producer modules have empty private WeakMaps, so lookup/validator contracts
// fail closed to null/false identically to an unissued token while keeping 0 circular SCCs.
export function acquireSchroederPrivateParticleExactMassAssociation(...args) {
  return callOptionalSphAuthorityContract('acquireSchroederPrivateParticleExactMassAssociation', null, ...args);
}
export function acquireSchroederPublicParticleExactMassAssociation(...args) {
  return callOptionalSphAuthorityContract('acquireSchroederPublicParticleExactMassAssociation', null, ...args);
}
export function validateMlsMpmFusedExactMassPrivateAdvance(...args) {
  return callOptionalSphAuthorityContract('validateMlsMpmFusedExactMassPrivateAdvance', false, ...args);
}
export function acquireSchroederSpatialSuccessorExactMassRead(...args) {
  return callOptionalSphAuthorityContract('acquireSchroederSpatialSuccessorExactMassRead', null, ...args);
}
export function captureSphAerosolSpatialGeneration(...args) {
  return callOptionalSphAuthorityContract('captureSphAerosolSpatialGeneration', null, ...args);
}
export function assertSphAerosolSpatialContinuation(...args) {
  return callOptionalSphAuthorityContract('assertSphAerosolSpatialContinuation', undefined, ...args);
}
export function releaseSphAerosolSpatialTransaction(...args) {
  return callOptionalSphAuthorityContract('releaseSphAerosolSpatialTransaction', undefined, ...args);
}
export function sphAerosolSourceFamily(...args) {
  return callOptionalSphAuthorityContract('sphAerosolSourceFamily', null, ...args);
}
export function sphAerosolCondensateTransitionForUploads(...args) {
  return callOptionalSphAuthorityContract('sphAerosolCondensateTransitionForUploads', null, ...args);
}

// --- Aerosol spatial binding <-> post-mechanics / parcel / successor contracts ---
export function validateMlsMpmPostMechanicsContinuationClaim(...args) {
  return callOptionalSphAuthorityContract('validateMlsMpmPostMechanicsContinuationClaim', false, ...args);
}
export function acquireSphAerosolParcelRead(...args) {
  return callSphAuthorityContract('acquireSphAerosolParcelRead', ...args);
}
export function forkSphAerosolParcelRead(...args) {
  return callSphAuthorityContract('forkSphAerosolParcelRead', ...args);
}
export function releaseSphAerosolParcelRead(...args) {
  return callSphAuthorityContract('releaseSphAerosolParcelRead', ...args);
}
export function validateSphAerosolParcelRead(...args) {
  return callOptionalSphAuthorityContract('validateSphAerosolParcelRead', false, ...args);
}
export function sphAerosolParcelFamilyMatchesDevice(...args) {
  return callOptionalSphAuthorityContract('sphAerosolParcelFamilyMatchesDevice', false, ...args);
}
export function validateSphAerosolCondensateTransition(...args) {
  return callOptionalSphAuthorityContract('validateSphAerosolCondensateTransition', false, ...args);
}
export function acquireSchroederSpatialSuccessorAerosolRead(...args) {
  return callOptionalSphAuthorityContract('acquireSchroederSpatialSuccessorAerosolRead', null, ...args);
}
export function validateSchroederSpatialAerosolPublicationWindow(...args) {
  return callOptionalSphAuthorityContract('validateSchroederSpatialAerosolPublicationWindow', false, ...args);
}

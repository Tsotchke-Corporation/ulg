// Fail-closed stub surface for the retired 63-limb exact-rational SPH route.
// Canonical production exact conservation uses the 9-limb 2^-149 integer ledger.

export const RETIRED_63_LIMB_ERROR_MESSAGE =
  'Superseded 63-limb exact-rational route retired in production WebGPU build; use canonical 9-limb 2^-149 integer ledger.';

export function throwRetired63LimbRoute(symbolName = 'unknown') {
  throw new Error(`${RETIRED_63_LIMB_ERROR_MESSAGE} (${symbolName})`);
}

function makeRetiredStub(symbolName) {
  return function retired63LimbStub() {
    throwRetired63LimbRoute(symbolName);
  };
}

export const SPH_EXACT_RECEIVER_PREPARATION_STAGES = Object.freeze([]);
export const SPH_EXACT_PHYSICAL_PREPARATION_STAGES = Object.freeze([]);

export const sphExactPlacementEventDispositionLayout = makeRetiredStub('sphExactPlacementEventDispositionLayout');
export const sphExactPlacementEventPipelineDescriptors = makeRetiredStub('sphExactPlacementEventPipelineDescriptors');
export const createSphExactPlacementPrivateCompanionRecoveryWgsl = makeRetiredStub('createSphExactPlacementPrivateCompanionRecoveryWgsl');
export const sphExactPlacementPhysicalEvidenceLayout = makeRetiredStub('sphExactPlacementPhysicalEvidenceLayout');
export const planSphExactPlacementPhysicalEvidenceDispatch = makeRetiredStub('planSphExactPlacementPhysicalEvidenceDispatch');
export const createSphExactPlacementPhysicalEvidenceWgsl = makeRetiredStub('createSphExactPlacementPhysicalEvidenceWgsl');
export const encodeSphExactPlacementCaloricMetadata = makeRetiredStub('encodeSphExactPlacementCaloricMetadata');
export const sphExactPlacementReceiverCaloricLayout = makeRetiredStub('sphExactPlacementReceiverCaloricLayout');
export const encodeSphExactPlacementReceiverCaloricParams = makeRetiredStub('encodeSphExactPlacementReceiverCaloricParams');
export const createSphExactPlacementReceiverCaloricWgsl = makeRetiredStub('createSphExactPlacementReceiverCaloricWgsl');
export const sphExactPlacementPhysicalApplyLayout = makeRetiredStub('sphExactPlacementPhysicalApplyLayout');
export const assertSphExactPlacementPhysicalApplyDeviceLimits = makeRetiredStub('assertSphExactPlacementPhysicalApplyDeviceLimits');
export const encodeSphExactPlacementPhysicalApplyParams = makeRetiredStub('encodeSphExactPlacementPhysicalApplyParams');
export const planSphExactPlacementPhysicalApplyDispatches = makeRetiredStub('planSphExactPlacementPhysicalApplyDispatches');
export const createSphExactPlacementPhysicalApplyWgsl = makeRetiredStub('createSphExactPlacementPhysicalApplyWgsl');
export const encodeSphExactReactionChemistryMetadata = makeRetiredStub('encodeSphExactReactionChemistryMetadata');
export const sphExactReactionChemistryBudgetLayout = makeRetiredStub('sphExactReactionChemistryBudgetLayout');
export const planSphExactReactionChemistryBudgetDispatch = makeRetiredStub('planSphExactReactionChemistryBudgetDispatch');
export const sphExactReactionChemistryBudgetPipelineDescriptors = makeRetiredStub('sphExactReactionChemistryBudgetPipelineDescriptors');
export const createSphExactPlacementChemistryConsumeWgsl = makeRetiredStub('createSphExactPlacementChemistryConsumeWgsl');
export const createSphExactPlacementPhysicalTerminalWgsl = makeRetiredStub('createSphExactPlacementPhysicalTerminalWgsl');
export const createSphExactPlacementQuantityTerminalWgsl = makeRetiredStub('createSphExactPlacementQuantityTerminalWgsl');
export const createSphExactPlacementMassTerminalWgsl = makeRetiredStub('createSphExactPlacementMassTerminalWgsl');
export const createSphExactPlacementResidualPhysicalTerminalWgsl = makeRetiredStub('createSphExactPlacementResidualPhysicalTerminalWgsl');
export const createSphExactPlacementLedgerTerminalWgsl = makeRetiredStub('createSphExactPlacementLedgerTerminalWgsl');
export const planSphExactPlacementTerminalWorkgroups = makeRetiredStub('planSphExactPlacementTerminalWorkgroups');
export const sphExactPlacementCaptureLayout = makeRetiredStub('sphExactPlacementCaptureLayout');
export const sphExactPlacementCapturePipelineDescriptors = makeRetiredStub('sphExactPlacementCapturePipelineDescriptors');
export const planSphExactPlacementCaptureWorkgroups = makeRetiredStub('planSphExactPlacementCaptureWorkgroups');
export const sphExactPlacementCaptureMergeLayout = makeRetiredStub('sphExactPlacementCaptureMergeLayout');
export const createSphExactPlacementCaptureMergeWgsl = makeRetiredStub('createSphExactPlacementCaptureMergeWgsl');
export const encodeSphExactAerosolInitialQuantities = makeRetiredStub('encodeSphExactAerosolInitialQuantities');
export const sphExactAerosolQuantityLayout = makeRetiredStub('sphExactAerosolQuantityLayout');
export const sphExactPlacementQuantityLayout = makeRetiredStub('sphExactPlacementQuantityLayout');
export const acquireSphExactReactionSourceSelectionRead = makeRetiredStub('acquireSphExactReactionSourceSelectionRead');
export const runSphExactReactionOutputCandidateWebGpu = makeRetiredStub('runSphExactReactionOutputCandidateWebGpu');
export const runSphExactReactionSourceSelectionWebGpu = makeRetiredStub('runSphExactReactionSourceSelectionWebGpu');
export const prepareSphExactG2pQuantities = makeRetiredStub('prepareSphExactG2pQuantities');
export const appendSphExactG2pFinalizerWgsl = makeRetiredStub('appendSphExactG2pFinalizerWgsl');
export const prepareSphExactHistoryG2p = makeRetiredStub('prepareSphExactHistoryG2p');
export const prepareSphExactHistoryP2g = makeRetiredStub('prepareSphExactHistoryP2g');
export const prepareSphExactHistoryGasViews = makeRetiredStub('prepareSphExactHistoryGasViews');
export const createSphExactMechanicsRefreshWgsl = makeRetiredStub('createSphExactMechanicsRefreshWgsl');
export const prepareSphExactMechanicsRefresh = makeRetiredStub('prepareSphExactMechanicsRefresh');
export const createSphExactResidentProductHistoryAppendWgsl = makeRetiredStub('createSphExactResidentProductHistoryAppendWgsl');
export const sphExactResidentProductHistoryLayout = makeRetiredStub('sphExactResidentProductHistoryLayout');
export const createSphExactResidentProductHistoryPackWgsl = makeRetiredStub('createSphExactResidentProductHistoryPackWgsl');
export const createSphExactResidentProductHistorySourceRowChecksWgsl = makeRetiredStub('createSphExactResidentProductHistorySourceRowChecksWgsl');
export const prepareSphExactPhaseCarrierStage = makeRetiredStub('prepareSphExactPhaseCarrierStage');
export const createSphExactHistoryGasVolumeWgsl = makeRetiredStub('createSphExactHistoryGasVolumeWgsl');
export const prepareSphExactThermalQuantities = makeRetiredStub('prepareSphExactThermalQuantities');
export const appendSphExactThermalQuantityWgsl = makeRetiredStub('appendSphExactThermalQuantityWgsl');
export const prepareSphExactVaporAerosolQuantities = makeRetiredStub('prepareSphExactVaporAerosolQuantities');
export const prepareSphExactVaporAerosolEndpoints = makeRetiredStub('prepareSphExactVaporAerosolEndpoints');

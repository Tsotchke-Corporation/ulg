import { encodeLawActivationCount } from './lawActivationReceiptRing.js';
import { createSchroederThermalDormancyStage } from './schroederThermalDormancyGpu.js';
import { createSchroederDerivedRadiationDormancyStage } from './schroederPhaseRadiationDormancyGpu.js';
import { thermalPotentialGpuBindings, thermalPotentialLookupWgsl } from '../material/thermalPotentialGpu.js';

export function createSchroederSpatialThermalDerivedPrepassWgsl({
  fusedConductivity = false,
  potential = false
} = {}) {
  let source = schroederSpatialThermalDerivedPrepassWgsl;
  if (fusedConductivity) {
    source = source.replace(
      `  atomicStore(
    &thermal_conductivity_sidecar[conductivity_row_offset],
    selection.response_index
  );
  atomicStore(
    &thermal_conductivity_sidecar[conductivity_row_offset + 1u],
    THERMAL_CONDUCTIVITY_STATUS_SELECTED_RESPONSE
  );`,
      `  thermal_prepass_finalize_conductivity_row(
    conductivity_row_offset,
    selection.response_index
  );
  thermal_prepass_apply_explicit_vaporization_front(row_offset);`
    );
  }
  if (!potential) {
    return source;
  }
  const withPotential = source.replace(
    '  var radius_m = thermal_prepass_nominal_radius_m(pos_mass.w, thermo0.w);',
    `  if (selection.ready == 1u && (thermo0.y == 1.0 || thermo0.y == 2.0 || thermo0.y == 3.0) && thermo1.y == 1.0) {
    let response = thermal_prepass_response_row0(selection.response_index);
    let fitted = g6_temperature(u32(response.z), vel_u.w, thermo0.y);
    if (fitted.w == 1.0) {
      temperature_k = fitted.x;
      temperature_slope = fitted.y;
      temperature_uncertainty_k = abs(fitted.x) * max(0.0, fitted.z);
    }
  }
  var radius_m = thermal_prepass_nominal_radius_m(pos_mass.w, thermo0.w);`
  );
  return `@group(0) @binding(14) var<storage, read> g6_table: array<f32>;
@group(0) @binding(15) var<storage, read> g6_metadata: array<vec4<f32>>;
@group(0) @binding(16) var<storage, read_write> g6_requests: array<atomic<u32>>;
${thermalPotentialLookupWgsl()}\n${withPotential}`;
}

export function createSchroederSpatialThermalPotentialPrepassWgsl({ fusedConductivity = false } = {}) {
  return createSchroederSpatialThermalDerivedPrepassWgsl({
    fusedConductivity,
    potential: true
  });
}
import {
  SCHROEDER_SPATIAL_ACTIVE_SOURCE_VIEW_ACTIVE_DISPATCH_OFFSET_WORDS,
  SCHROEDER_SPATIAL_ACTIVE_SOURCE_VIEW_CANDIDATE_DISPATCH_OFFSET_WORDS,
  SCHROEDER_SPATIAL_ACTIVE_SOURCE_VIEW_HEADER_WORDS,
  SCHROEDER_SPATIAL_ACTIVE_SOURCE_VIEW_MAGIC,
  SCHROEDER_SPATIAL_ACTIVE_SOURCE_VIEW_MISSING_ORDINAL,
  SCHROEDER_SPATIAL_ACTIVE_SOURCE_VIEW_PHYSICAL_DISPATCH_OFFSET_WORDS,
  SCHROEDER_SPATIAL_ACTIVE_SOURCE_VIEW_SOURCE_STRIDE_FLOATS,
  SCHROEDER_SPATIAL_ACTIVE_SOURCE_VIEW_STATUS_ADMITTED,
  SCHROEDER_SPATIAL_ACTIVE_SOURCE_VIEW_STATUS_CAPACITY_OVERFLOW,
  SCHROEDER_SPATIAL_ACTIVE_SOURCE_VIEW_STATUS_FAIL_CLOSED,
  SCHROEDER_SPATIAL_ACTIVE_SOURCE_VIEW_STATUS_IDENTITY_MISMATCH,
  SCHROEDER_SPATIAL_ACTIVE_SOURCE_VIEW_STATUS_INVALID_SOURCE,
  SCHROEDER_SPATIAL_ACTIVE_SOURCE_VIEW_STATUS_NONFINITE,
  SCHROEDER_SPATIAL_ACTIVE_SOURCE_VIEW_STATUS_READY,
  SCHROEDER_SPATIAL_ACTIVE_SOURCE_VIEW_STATUS_UNSUPPORTED_SOURCE,
  SCHROEDER_SPATIAL_ACTIVE_SOURCE_VIEW_VERSION,
  SCHROEDER_SPATIAL_ACTIVE_RANK_VIEW_HEADER_WORDS,
  SCHROEDER_SPATIAL_ACTIVE_RANK_VIEW_MAGIC,
  SCHROEDER_SPATIAL_ACTIVE_RANK_VIEW_MAX_RANKS_PER_LANE,
  SCHROEDER_SPATIAL_ACTIVE_RANK_VIEW_MAX_SOURCE_COUNT,
  SCHROEDER_SPATIAL_ACTIVE_RANK_VIEW_STATUS_ADMITTED,
  SCHROEDER_SPATIAL_ACTIVE_RANK_VIEW_STATUS_READY,
  SCHROEDER_SPATIAL_ACTIVE_RANK_VIEW_VERSION,
  SCHROEDER_SPATIAL_EPOCH_V2_ACTIVE_COUNT_AUTHORITY_WORD,
  SCHROEDER_SPATIAL_EPOCH_V2_VERSION,
  SCHROEDER_SPATIAL_EPOCH_VERSION,
  SCHROEDER_SPATIAL_MECHANICAL_INTERFACE_RECEIPT_HEADER_WORDS,
  SCHROEDER_SPATIAL_MECHANICAL_INTERFACE_RECEIPT_INDEX_ALGORITHM_SOURCE_LOCAL_LINEAR_PROBE,
  SCHROEDER_SPATIAL_MECHANICAL_INTERFACE_RECEIPT_INDEX_ALGORITHM_WORD,
  SCHROEDER_SPATIAL_MECHANICAL_INTERFACE_RECEIPT_INDEX_BASE_WORD,
  SCHROEDER_SPATIAL_MECHANICAL_INTERFACE_RECEIPT_INDEX_COMPLETED_SOURCE_COUNT_WORD,
  SCHROEDER_SPATIAL_MECHANICAL_INTERFACE_RECEIPT_INDEX_EMPTY,
  SCHROEDER_SPATIAL_MECHANICAL_INTERFACE_RECEIPT_INDEX_HASH_MULTIPLIER,
  SCHROEDER_SPATIAL_MECHANICAL_INTERFACE_RECEIPT_INDEX_INSERTED_CURSOR_COUNT_WORD,
  SCHROEDER_SPATIAL_MECHANICAL_INTERFACE_RECEIPT_INDEX_SLOTS_PER_ROW,
  SCHROEDER_SPATIAL_MECHANICAL_INTERFACE_RECEIPT_INDEX_SLOT_COUNT_WORD,
  SCHROEDER_SPATIAL_MECHANICAL_INTERFACE_RECEIPT_INDEX_STATUS_ADMITTED,
  SCHROEDER_SPATIAL_MECHANICAL_INTERFACE_RECEIPT_INDEX_STATUS_FAIL_CLOSED,
  SCHROEDER_SPATIAL_MECHANICAL_INTERFACE_RECEIPT_INDEX_STATUS_READY,
  SCHROEDER_SPATIAL_MECHANICAL_INTERFACE_RECEIPT_INDEX_STATUS_WORD,
  SCHROEDER_SPATIAL_MECHANICAL_INTERFACE_RECEIPT_MAGIC,
  SCHROEDER_SPATIAL_MECHANICAL_INTERFACE_RECEIPT_ROW_WORDS,
  SCHROEDER_SPATIAL_MECHANICAL_INTERFACE_RECEIPT_STATUS_ADMITTED,
  SCHROEDER_SPATIAL_MECHANICAL_INTERFACE_RECEIPT_STATUS_FAIL_CLOSED,
  SCHROEDER_SPATIAL_MECHANICAL_INTERFACE_RECEIPT_STATUS_PASS_CAP_FALLBACK,
  SCHROEDER_SPATIAL_MECHANICAL_INTERFACE_RECEIPT_STATUS_READY,
  SCHROEDER_SPATIAL_MECHANICAL_INTERFACE_RECEIPT_VERSION,
  SCHROEDER_SPATIAL_SOURCE_ROW_LAYOUT_LEVEL_ASSIGNMENT_V0,
  SCHROEDER_SPATIAL_SUPPORT_PROFILE_RADIATION_WIDE_V1,
  SCHROEDER_SPATIAL_SUPPORT_PROFILE_THERMAL_CONDUCTION_V1,
  ULG_SCHROEDER_SPATIAL_EXACT_NEAR_RESIDENT_BINDING_SCHEMA,
  ULG_SCHROEDER_SPATIAL_EPOCH_V2_SCHEMA,
  ULG_SPH_GPU_THERMAL_RESPONSE_GRAPH_BUFFER_SET_SCHEMA,
  validateSchroederSpatialActiveSourceViewDescriptor,
  validateSchroederSpatialActiveRankViewDescriptor,
  validateSchroederSpatialAggregateViewDescriptor
} from '../../../ulg-gpu-abi/src/index.js';
import {
  createSchroederSpatialExactNearTraversalV1Wgsl,
  createSchroederSpatialExactNearTraversalV2Wgsl
} from '../../../ulg-gpu-abi/src/schroederSpatialExactNearTraversalWgsl.js';
import {
  createSchroederSpatialExactNearCellTreeTraversalV1Wgsl
} from '../../../ulg-gpu-abi/src/schroederSpatialExactNearCellTreeWgsl.js';
import {
  computeBufferBinding,
  createCachedExplicitBindGroup,
  createCachedExplicitComputePipeline,
  createRingSlotArenaTracker,
  deferSubmittedWorkCleanup
} from '../webgpuComputeLayout.js';
import {
  tagWebGpuBufferDevice,
  webGpuBufferMatchesDevice
} from './sphGpuDeviceIdentity.js';
import {
  acquireSchroederSpatialEpochGenerationConsumerLease,
  ownsSchroederSpatialEpochGenerationConsumerLease,
  releaseSchroederSpatialEpochGenerationConsumerLease,
  releaseSchroederSpatialEpochGenerationConsumerLeaseAfter,
  SCHROEDER_SPATIAL_EXACT_NEAR_RESIDENT_BINDING_STATUS,
  bindSchroederSpatialExactNearResidentConsumerEvidence,
  isSchroederSpatialExactNearResidentConsumerBinding,
  resolveSchroederSpatialExactNearConsumerGeneration
} from './schroederSpatialEpochGpu.js';
import {
  resolveSchroederSpatialExactNearCellTreeForConsumer
} from './schroederSpatialExactNearCellTreeGpu.js';
import {
  validateSchroederSpatialEpochTransactionSourceFamily
} from './schroederSpatialEpochTransaction.js';
import {
  resolvePostSeparationThermalBinAuthority
} from './sphPostSeparationThermalBinAuthority.js';
import {
  SCHROEDER_SPATIAL_MECHANICAL_POSITION_RESIDUAL_TOLERANCE_FRACTION,
  ULG_SCHROEDER_SPATIAL_MECHANICAL_INTERFACE_RECEIPT_SCHEMA
} from './schroederSpatialMechanicalProposalsGpu.js';
import {
  createGpuReadbackTelemetry
} from './sphGpuReadbackTelemetry.js';
import {
  SCHROEDER_SPATIAL_THERMAL_PROPOSAL_MAGIC,
  SCHROEDER_SPATIAL_THERMAL_PROPOSAL_VERSION,
  SCHROEDER_SPATIAL_THERMAL_PROPOSAL_HEADER_WORDS,
  SCHROEDER_SPATIAL_THERMAL_PROPOSAL_ROW_WORDS
} from '../../../ulg-gpu-abi/src/schroederSpatialThermalProposalConstants.js';
import { createSphExactMassFormat } from '../../../ulg-gpu-abi/src/sphExactMassInventory.js';
import { createSphExactMassWgsl } from './sphExactMassWgsl.js';
import { createSphExactLedgerWgsl } from './sphExactLedgerWgsl.js';
import { getSphThermalRegionalRadiativeFluxBinding } from './sphThermalRegionalClosureGpu.js';

export const ULG_SCHROEDER_SPATIAL_THERMAL_PROPOSAL_SCHEMA =
  'peercompute.ulg.schroeder-spatial-thermal-proposal.v3';
export const ULG_SCHROEDER_SPATIAL_THERMAL_PROPOSAL_BUFFER_SCHEMA =
  'peercompute.ulg.schroeder-spatial-thermal-proposal-buffer.v2';
export const ULG_SCHROEDER_SPATIAL_THERMAL_EVIDENCE_SCHEMA =
  'peercompute.ulg.schroeder-spatial-thermal-evidence.v1';
export const ULG_CLASSIC_THERMAL_PROPOSAL_ENCODER_STAGE_SCHEMA =
  'peercompute.ulg.classic-thermal-proposal-encoder-stage.v2';
export const ULG_THERMAL_PROPOSAL_SOURCE_AUTHORITY_SCHEMA =
  'peercompute.ulg.thermal-proposal-source-authority.v0';
export const ULG_SCHROEDER_SPATIAL_MATCHED_TIME_THERMAL_ENCODER_STAGE_SCHEMA =
  'peercompute.ulg.schroeder-spatial-matched-time-thermal-encoder-stage.v0';
export const ULG_SCHROEDER_SPATIAL_THERMAL_CANDIDATE_CSR_SCHEMA =
  'peercompute.ulg.schroeder-spatial-thermal-candidate-csr.v1';
export const ULG_SCHROEDER_SPATIAL_THERMAL_CONDUCTIVITY_SIDECAR_SCHEMA =
  'peercompute.ulg.schroeder-spatial-thermal-conductivity-sidecar.v1';
export const ULG_SCHROEDER_SPATIAL_THERMAL_CONTACT_GEOMETRY_AUTHORITY_SCHEMA =
  'peercompute.ulg.schroeder-spatial-thermal-contact-geometry-authority.v1';
export const ULG_SCHROEDER_SPATIAL_THERMAL_SOURCE_CELL_BATCH_SCHEMA =
  'peercompute.ulg.native-test.s9d5-thermal-source-cell-batch.v0';

export const SCHROEDER_SPATIAL_THERMAL_CONSUMER = Object.freeze({
  CONDUCTION: 'thermal-conduction',
  RADIATION: 'thermal-radiation'
});

export const SCHROEDER_SPATIAL_THERMAL_CONSUMERS = Object.freeze([
  Object.freeze({
    consumerId: SCHROEDER_SPATIAL_THERMAL_CONSUMER.CONDUCTION,
    supportProfileId: SCHROEDER_SPATIAL_SUPPORT_PROFILE_THERMAL_CONDUCTION_V1
  }),
  Object.freeze({
    consumerId: SCHROEDER_SPATIAL_THERMAL_CONSUMER.RADIATION,
    supportProfileId: SCHROEDER_SPATIAL_SUPPORT_PROFILE_RADIATION_WIDE_V1
  })
]);

export {
  SCHROEDER_SPATIAL_THERMAL_PROPOSAL_MAGIC,
  SCHROEDER_SPATIAL_THERMAL_PROPOSAL_VERSION,
  SCHROEDER_SPATIAL_THERMAL_PROPOSAL_HEADER_WORDS,
  SCHROEDER_SPATIAL_THERMAL_PROPOSAL_ROW_WORDS
};
export const SCHROEDER_SPATIAL_THERMAL_PROPOSAL_ROW_FLOATS = 4;
export const SCHROEDER_SPATIAL_THERMAL_EVIDENCE_WORDS = 16;
export const SCHROEDER_SPATIAL_THERMAL_ACTIVE_MEMBER_PROJECTION_ADMISSION_WORD = 5;
export const SCHROEDER_SPATIAL_THERMAL_ACTIVE_MEMBER_PROJECTION_ADMITTED = 1;
export const SCHROEDER_SPATIAL_THERMAL_ACTIVE_MEMBER_PROJECTION_REJECTED = 2;
export const SCHROEDER_SPATIAL_THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_NONE = 0;
export const SCHROEDER_SPATIAL_THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_AGGREGATE = 1;
export const SCHROEDER_SPATIAL_THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_LOCAL = 2;
// The base epoch's compact canonical-rank view.  It is intentionally a
// separate value so saved aggregate/local receipts retain their ABI meaning.
export const SCHROEDER_SPATIAL_THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_ACTIVE_RANK = 3;
// Directory-v2 owns a retained GPU-authenticated ActiveSource view. In this
// mode every thermal source invocation is an active ordinal whose physical
// identity is recovered from that view; no host count or legacy rank sidecar
// is authoritative.
export const SCHROEDER_SPATIAL_THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_ACTIVE_SOURCE = 4;
export const SCHROEDER_SPATIAL_THERMAL_CURRENT_ACTIVE_SOURCE_COUNT_WORD = 6;
export const SCHROEDER_SPATIAL_THERMAL_EXPECTED_ACTIVE_MEMBER_COUNT_WORD = 7;
export const SCHROEDER_SPATIAL_THERMAL_ACTIVE_SOURCE_RANK_COUNT_WORD = 8;
export const SCHROEDER_SPATIAL_THERMAL_PHYSICAL_TOPOLOGY_MISMATCH_COUNT_WORD = 9;
export const SCHROEDER_SPATIAL_THERMAL_DERIVED_HEADER_WORDS = 10;
// Words 0..9: the established derived row. Words 10..14: the carrier's
// adjacent phase fronts on its own response ladder (derive). Words 15..19:
// the interface skin partition the pair pass leaves for the phase-carrier
// transfer (plan/todo/interface-resolution.md). Words 20..22: the
// skin-energy-weighted offset from the carrier to its contact faces, where
// the converted phase is born; word 23 is reserved.
export const SCHROEDER_SPATIAL_THERMAL_DERIVED_ROW_WORDS = 24;
export const SCHROEDER_SPATIAL_THERMAL_INTERFACE_FRONT_FIRST_WORD = 10;
export const SCHROEDER_SPATIAL_THERMAL_INTERFACE_SKIN_FIRST_WORD = 15;
// Stamp word = (epoch << 3) | target phase; epochs stay below 2^29.
export const SCHROEDER_SPATIAL_THERMAL_INTERFACE_FRONT_EPOCH_LIMIT = 2 ** 29;
export const SCHROEDER_SPATIAL_THERMAL_CONDUCTIVITY_SIDECAR_MAGIC =
  0x544b_5331;
export const SCHROEDER_SPATIAL_THERMAL_CONDUCTIVITY_SIDECAR_VERSION = 1;
export const SCHROEDER_SPATIAL_THERMAL_CONDUCTIVITY_SIDECAR_HEADER_WORDS = 12;
export const SCHROEDER_SPATIAL_THERMAL_CONDUCTIVITY_SIDECAR_ROW_WORDS = 2;
export const SCHROEDER_SPATIAL_THERMAL_CONDUCTIVITY_STATUS_READY = 1;
export const SCHROEDER_SPATIAL_THERMAL_CONDUCTIVITY_STATUS_MISSING = 2;
export const SCHROEDER_SPATIAL_THERMAL_PARAMS_BYTES = 144;
// Phase 1 integer energy ledger (plan/todo/g2-integer-ledger-proposal.md).
// Proposal rows gain one signed net packet per particle in this run format,
// appended after the f32 rows; only the standard format is compiled in.
export const SCHROEDER_SPATIAL_THERMAL_EXACT_ENERGY_FORMAT = createSphExactMassFormat();
export const SCHROEDER_SPATIAL_THERMAL_EXACT_ENERGY_WORDS =
  SCHROEDER_SPATIAL_THERMAL_EXACT_ENERGY_FORMAT.wordCount;
export const SCHROEDER_SPATIAL_THERMAL_CANONICAL_PARAMS_OFFSET_BYTES = 104;
export const SCHROEDER_SPATIAL_THERMAL_CANONICAL_PARAMS_SENTINEL = 1;
export const CLASSIC_THERMAL_CANDIDATE_CAPACITY_DEFAULT = 256;
export const CLASSIC_THERMAL_CANDIDATE_OVERFLOW = 0xffff_ffff;
// The exact-near traversal is materialized once into a source-major fixed-row
// candidate arena and then replayed by the directional budget and reciprocal
// proposal passes.  A source owns one row through a checked state transition,
// avoiding a global append counter, prefix scan, and scatter pass on the hot
// path. The arena is deliberately bounded: a row overflow rejects the entire
// receipt instead of publishing a truncated peer prefix, then the reciprocal
// pass preserves physics by rewalking the authenticated exact-near directory.
export const SCHROEDER_SPATIAL_THERMAL_CSR_MAGIC = 0x5443_5331;
// Word seven is a diagnostic-only route receipt.  It is intentionally part of
// the authenticated control header so a benchmark can distinguish a sealed
// receipt that was actually replayed from one that still took the safe exact
// directory rewalk. Version six also authenticates the one-word directed
// mechanical-interface cursor cache: bit 30 distinguishes an exact receipt
// cursor from an untagged peer whose lookup was proven to miss, while bit 31
// remains reserved for the terminal skipped-member count.
export const SCHROEDER_SPATIAL_THERMAL_CSR_VERSION = 6;
export const SCHROEDER_SPATIAL_THERMAL_CSR_CONTROL_WORDS = 8;
export const SCHROEDER_SPATIAL_THERMAL_CSR_ROW_STRIDE_WORD = 4;
export const SCHROEDER_SPATIAL_THERMAL_CSR_STATUS_WORD = 6;
export const SCHROEDER_SPATIAL_THERMAL_CSR_ROUTE_WORD = 7;
// A row includes the terminal skipped-member sentinel, so the default covers
// a fully populated 1,024-particle source row plus its terminal receipt.
export const SCHROEDER_SPATIAL_THERMAL_CSR_DEFAULT_ROW_STRIDE = 1025;
export const SCHROEDER_SPATIAL_THERMAL_CSR_ROW_STATE_WRITING = 0xffff_ffff;
export const SCHROEDER_SPATIAL_THERMAL_CSR_SKIPPED_MEMBER_BIT = 0x8000_0000;
export const SCHROEDER_SPATIAL_THERMAL_CSR_MECHANICAL_CURSOR_BIT = 0x4000_0000;
export const SCHROEDER_SPATIAL_THERMAL_CSR_VALUE_MASK = 0x3fff_ffff;
export const SCHROEDER_SPATIAL_THERMAL_CSR_STATUS_READY = 1;
export const SCHROEDER_SPATIAL_THERMAL_CSR_STATUS_INVALID = 2;
export const SCHROEDER_SPATIAL_THERMAL_CSR_STATUS_OVERFLOW = 4;
export const SCHROEDER_SPATIAL_THERMAL_CSR_STATUS_ROWS_FINALIZED = 8;
export const SCHROEDER_SPATIAL_THERMAL_CSR_STATUS_VALIDATED = 16;
export const SCHROEDER_SPATIAL_THERMAL_CSR_ROUTE_UNIFORM_COMPLETION = 1;
export const SCHROEDER_SPATIAL_THERMAL_CSR_ROUTE_REPLAY = 2;
export const SCHROEDER_SPATIAL_THERMAL_CSR_ROUTE_EXACT_NEAR_REWALK = 4;
// G4: at least one dormant source completed without consuming candidates.
export const SCHROEDER_SPATIAL_THERMAL_CSR_ROUTE_DORMANT = 8;

export const SCHROEDER_SPATIAL_THERMAL_PROPOSAL_HEADER_LAYOUT = Object.freeze([
  'magic:u32',
  'version:u32',
  'generationId:u32',
  'supportEpoch:u32',
  'particleCount:u32',
  'rowWords:u32',
  'conductionInvalidCount:atomic<u32>',
  'radiationInvalidCount:atomic<u32>',
  'conductionSupportProfileId:u32',
  'radiationSupportProfileId:u32',
  'positionEpoch:u32',
  'topologyEpoch:u32',
  'storageGeneration:u32',
  'physicsTick:u32',
  'physicsSubstep:u32',
  'publishedRowCount:atomic<u32>'
]);

export const SCHROEDER_SPATIAL_THERMAL_PROPOSAL_ROW_LAYOUT = Object.freeze([
  'limitedConductionSpecificEnergyDeltaJPerKg:f32',
  'limitedRadiationSpecificEnergyDeltaJPerKg:f32',
  'lowerSpecificInternalEnergyBoundJPerKg:f32',
  'upperSpecificInternalEnergyBoundJPerKg:f32'
]);

export const SCHROEDER_SPATIAL_THERMAL_DERIVED_ROW_LAYOUT = Object.freeze([
  'authoritativeTemperatureK:f32',
  'temperatureSlopeKdPerJPerKg:f32',
  'nominalRadiusM:f32',
  'emissivity:f32',
  'requestedGainScale:f32',
  'requestedLossScale:f32',
  'lowerSpecificInternalEnergyBoundJPerKg:f32',
  'upperSpecificInternalEnergyBoundJPerKg:f32',
  'materialKey:u32',
  'phaseKey:u32',
  'upperFrontTemperatureK:f32',
  'upperFrontTargetSpecificEnergyJPerKg:f32',
  'lowerFrontTemperatureK:f32',
  'lowerFrontTargetSpecificEnergyJPerKg:f32',
  'frontTargetPhases:u32',
  'interfaceSkinEnergyJ:f32',
  'interfaceSkinSourceSpecificEnergyJPerKg:f32',
  'interfaceSkinTargetSpecificEnergyJPerKg:f32',
  'interfaceSkinFrontTemperatureK:f32',
  'interfaceSkinStamp:u32',
  'interfaceSkinFaceOffsetXM:f32',
  'interfaceSkinFaceOffsetYM:f32',
  'interfaceSkinFaceOffsetZM:f32',
  'reserved:u32'
]);

export const SCHROEDER_SPATIAL_THERMAL_DERIVED_HEADER_LAYOUT = Object.freeze([
  'maximumNominalRadiusM:atomic<f32-bits>',
  'invalidSourceFamilyCount:atomic<u32>',
  'maximumTemperatureK:atomic<f32-bits>',
  'complementedMinimumTemperatureK:atomic<u32>',
  'maximumPositionDisplacementM:atomic<f32-bits>',
  'activeMemberProjectionAdmission:atomic<u32>',
  'currentActiveSourceCount:atomic<u32>',
  'expectedActiveMemberCount:atomic<u32>',
  'materializedActiveSourceRankCount:atomic<u32>',
  'physicalTopologyMismatchCount:atomic<u32>'
]);

export const SCHROEDER_SPATIAL_THERMAL_CONDUCTIVITY_SIDECAR_HEADER_LAYOUT =
  Object.freeze([
    'magic:u32',
    'version:u32',
    'generationId:u32',
    'particleCount:u32',
    'materialCount:u32',
    'responseCount:u32',
    'phaseResponseProvenanceToken:u32',
    'storageGeneration:u32',
    'physicsTick:u32',
    'physicsSubstep:u32',
    'publishedRowCount:atomic<u32>',
    'missingConductivityCount:atomic<u32>'
  ]);

export const SCHROEDER_SPATIAL_THERMAL_CONDUCTIVITY_SIDECAR_ROW_LAYOUT =
  Object.freeze([
    'thermalConductivityWPerMK:f32',
    'status:u32'
  ]);

export const SCHROEDER_SPATIAL_THERMAL_EVIDENCE_LAYOUT = Object.freeze([
  'sourceInvocationCount:atomic<u32>',
  'directoryAdmissionCount:atomic<u32>',
  'directoryRejectCount:atomic<u32>',
  'candidateVisitCount:atomic<u32>',
  'consumerMaskHitCount:atomic<u32>',
  'malformedTraversalCount:atomic<u32>',
  'proposalRowCount:atomic<u32>',
  'nonFiniteProposalCount:atomic<u32>',
  'evidenceMagic:u32',
  'supportProfileId:u32',
  'generationId:u32',
  'supportEpoch:u32',
  'traversalCount:u32',
  'privateLookupBuildCount:u32',
  'fixedCandidateBuildCount:u32',
  'exhaustiveTraversalCount:u32'
]);

const THERMAL_EVIDENCE_MAGIC = 0x5448_4531;
const EXPECTATION_BYTES = 112;
const WORKGROUP_SIZE = 64;
const PAIR_CONDUCTION_RELAXATION_LIMIT = 0.25;
const PAIR_CONDUCTION_RATE_DEFAULT = 1500;
const STEFAN_BOLTZMANN_W_PER_M2_K4 = 5.670374419e-8;
const RADIATION_PAIR_RANGE_RADII = 4;
const EQUIVALENT_SPHERE_RADIUS_PER_ISOTROPIC_CELL_EDGE = 0.6203504908994;
const CLASSIC_THERMAL_MAX_BIN_SCAN_RADIUS_CELLS = 5;
const THERMAL_SOURCE_CELL_BATCH_HEADER_WORDS = 64;
const THERMAL_SOURCE_CELL_BATCH_MAGIC = 0x5343_4231;
const THERMAL_SOURCE_CELL_BATCH_VERSION = 1;
const THERMAL_SOURCE_CELL_BATCH_STATUS_BUILDING = 1;
const THERMAL_SOURCE_CELL_BATCH_STATUS_READY = 2;
const THERMAL_SOURCE_CELL_BATCH_STATUS_REJECTED = 4;
const THERMAL_SOURCE_CELL_BATCH_DISPATCH_WORD = 16;

const GPU_BUFFER_USAGE = Object.freeze({
  COPY_SRC: globalThis.GPUBufferUsage?.COPY_SRC ?? 4,
  COPY_DST: globalThis.GPUBufferUsage?.COPY_DST ?? 8,
  INDIRECT: globalThis.GPUBufferUsage?.INDIRECT ?? 256,
  STORAGE: globalThis.GPUBufferUsage?.STORAGE ?? 128,
  UNIFORM: globalThis.GPUBufferUsage?.UNIFORM ?? 64
});

const thermalRuntimeByDevice = new WeakMap();
const classicThermalRuntimeByDevice = new WeakMap();
const thermalProposalSourceAuthorities = new WeakMap();
const thermalProposalArtifacts = new WeakMap();
const matchedTimeThermalEncoderStages = new WeakMap();
const lostThermalProposalDevices = new WeakSet();

// The device-loss promise can outlive every proposal made on its device. Keep
// live cleanup strongly owned, but let successful retirement detach its heavy
// target. This factory must not share the producer's artifact/authority scope.
function createThermalProposalDeviceLossCallbacks(device, lossTargetHolder) {
  return {
    fulfilled: function thermalProposalDeviceLost(info) {
      lostThermalProposalDevices.add(device);
      const target = lossTargetHolder.target;
      if (!target || target.artifactRecord.released) return;
      target.artifactRecord.terminalDisposition = 'device-lost-quarantined';
      target.artifactRecord.terminalReason = String(
        info?.message || info?.reason || 'webgpu-device-lost'
      );
      const sourceAuthorityRecord = thermalProposalSourceAuthorities.get(
        target.thermalProposalSourceAuthority
      );
      if (sourceAuthorityRecord) sourceAuthorityRecord.active = false;
      target.releaseLease();
    },
    rejected: function thermalProposalDeviceLossRejected(error) {
      lostThermalProposalDevices.add(device);
      const target = lossTargetHolder.target;
      if (!target || target.artifactRecord.released) return;
      target.artifactRecord.terminalDisposition = 'device-loss-observation-rejected';
      target.artifactRecord.terminalReason = String(
        error?.message || error || 'webgpu-device-loss-observation-rejected'
      );
      const sourceAuthorityRecord = thermalProposalSourceAuthorities.get(
        target.thermalProposalSourceAuthority
      );
      if (sourceAuthorityRecord) sourceAuthorityRecord.active = false;
      target.releaseLease();
    }
  };
}

// One device.lost reaction per device. Live proposals stay strongly owned by
// the device's registry (their lease must be released on loss even when no
// one else holds them); a successful retirement removes its holder. A
// per-proposal `device.lost.then(...)` instead kept one reaction and holder
// per step for the device's lifetime.
const thermalProposalLossRegistries = new WeakMap();

function registerThermalProposalDeviceLoss(device, lossTargetHolder) {
  let registry = thermalProposalLossRegistries.get(device);
  if (!registry) {
    registry = { holders: new Set(), settled: null };
    thermalProposalLossRegistries.set(device, registry);
    const settle = (kind) => (value) => {
      lostThermalProposalDevices.add(device);
      registry.settled = { kind, value };
      const holders = [...registry.holders];
      registry.holders.clear();
      for (const holder of holders) {
        try {
          createThermalProposalDeviceLossCallbacks(device, holder)[kind](value);
        } catch {
          // One failing cleanup must not stop the others.
        }
      }
    };
    Promise.resolve(device.lost).then(settle('fulfilled'), settle('rejected'));
  }
  lossTargetHolder.lossRegistry = registry;
  if (registry.settled) {
    const { kind, value } = registry.settled;
    queueMicrotask(() => {
      createThermalProposalDeviceLossCallbacks(device, lossTargetHolder)[kind](value);
    });
    return;
  }
  registry.holders.add(lossTargetHolder);
}

function finiteNumber(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function normalizeThermalLawConfig({
  dtS,
  smoothingLengthM,
  conductionRate
}) {
  return Object.freeze({
    dtS: Math.fround(finiteNumber(dtS, 0)),
    smoothingLengthM: Math.fround(
      Math.max(0, finiteNumber(smoothingLengthM, 0))
    ),
    conductionRate: Math.fround(
      Math.max(0, finiteNumber(conductionRate, 0))
    )
  });
}

function exactU32(value, label, { positive = false } = {}) {
  if (
    typeof value !== 'number'
    || !Number.isInteger(value)
    || value < (positive ? 1 : 0)
    || value > 0xffff_ffff
  ) {
    throw new RangeError(`${label} must be an exact ${positive ? 'positive ' : ''}u32`);
  }
  return value;
}

function exactI32(value, label) {
  if (
    typeof value !== 'number'
    || !Number.isInteger(value)
    || value < -0x8000_0000
    || value > 0x7fff_ffff
  ) {
    throw new RangeError(`${label} must be an exact i32`);
  }
  return value;
}

function positiveCapacity(value) {
  let capacity = 1;
  const target = exactU32(value, 'particleCount', { positive: true });
  while (capacity < target) capacity *= 2;
  return capacity;
}

function requireBuffer(device, buffer, label, minimumByteLength = 0) {
  if (!buffer || !webGpuBufferMatchesDevice(buffer, device)) {
    throw new TypeError(`${label} must be a live buffer on the canonical generation device`);
  }
  if (
    minimumByteLength > 0
    && Number.isFinite(Number(buffer.size))
    && Number(buffer.size) < minimumByteLength
  ) {
    throw new RangeError(`${label} is smaller than its declared thermal row count`);
  }
  return buffer;
}

function createBuffer(device, label, size, usage) {
  return tagWebGpuBufferDevice(device.createBuffer({
    label,
    size: Math.max(4, size),
    usage
  }), device);
}

function destroyOnce(buffer) {
  let destroyed = false;
  return () => {
    if (destroyed) return false;
    destroyed = true;
    buffer?.destroy?.();
    return true;
  };
}

function clampPairEnergy({
  energyJ,
  temperatureK,
  otherTemperatureK,
  temperatureSlopeKdPerJPerKg,
  otherTemperatureSlopeKdPerJPerKg,
  massKg,
  otherMassKg
}) {
  if (energyJ === 0) return 0;
  const gapK = otherTemperatureK - temperatureK;
  if (gapK === 0 || Math.sign(energyJ) !== Math.sign(gapK)) return energyJ;
  const responsePerJ = temperatureSlopeKdPerJPerKg / Math.max(massKg, 1e-30)
    + otherTemperatureSlopeKdPerJPerKg / Math.max(otherMassKg, 1e-30);
  if (!(responsePerJ > 0)) return energyJ;
  const equalizingEnergyJ = Math.abs(gapK) / responsePerJ;
  return Math.sign(energyJ) * Math.min(
    Math.abs(energyJ),
    equalizingEnergyJ * PAIR_CONDUCTION_RELAXATION_LIMIT
  );
}

function radiativeViewAreaM2(radiusM, otherRadiusM, distanceM) {
  if (!(radiusM > 0) || !(otherRadiusM > 0)) return 0;
  const distanceSquared = Math.max(distanceM * distanceM, 1e-12);
  const geometric = Math.PI * radiusM * radiusM
    * (otherRadiusM * otherRadiusM) / (4 * distanceSquared);
  const contactLimit = Math.PI * Math.min(radiusM, otherRadiusM) ** 2;
  return Math.min(geometric, contactLimit);
}

function conductiveSphereContactGeometry(radiusM, otherRadiusM, distanceM) {
  const leftRadius = Math.max(0, finiteNumber(radiusM, 0));
  const rightRadius = Math.max(0, finiteNumber(otherRadiusM, 0));
  const distance = Math.max(0, finiteNumber(distanceM, 0));
  if (
    !(leftRadius > 0)
    || !(rightRadius > 0)
    || distance >= leftRadius + rightRadius
  ) {
    return Object.freeze({
      contact: false,
      contactAreaM2: 0,
      conductionPathLengthM: distance
    });
  }
  const minRadius = Math.min(leftRadius, rightRadius);
  let contactRadiusSquaredM2;
  if (distance === 0 || distance <= Math.abs(leftRadius - rightRadius)) {
    contactRadiusSquaredM2 = minRadius * minRadius;
  } else {
    const planeFromLeftM = (
      distance * distance
      + leftRadius * leftRadius
      - rightRadius * rightRadius
    ) / (2 * distance);
    contactRadiusSquaredM2 = Math.max(
      0,
      leftRadius * leftRadius - planeFromLeftM * planeFromLeftM
    );
  }
  return Object.freeze({
    contact: contactRadiusSquaredM2 > 0,
    contactAreaM2: Math.PI * contactRadiusSquaredM2,
    conductionPathLengthM: distance > 0 ? distance : minRadius
  });
}

function conductiveFiniteVolumeInterfaceGeometry(
  radiusM,
  otherRadiusM,
  effectiveFaceAreaM2
) {
  const leftRadius = Math.max(0, finiteNumber(radiusM, 0));
  const rightRadius = Math.max(0, finiteNumber(otherRadiusM, 0));
  const contactAreaM2 = Math.max(
    0,
    finiteNumber(effectiveFaceAreaM2, 0)
  );
  const leftEdgeM =
    leftRadius / EQUIVALENT_SPHERE_RADIUS_PER_ISOTROPIC_CELL_EDGE;
  const rightEdgeM =
    rightRadius / EQUIVALENT_SPHERE_RADIUS_PER_ISOTROPIC_CELL_EDGE;
  const contactDistanceM = 0.5 * (leftEdgeM + rightEdgeM);
  if (
    !(leftEdgeM > 0)
    || !(rightEdgeM > 0)
    || !(contactAreaM2 > 0)
  ) {
    return Object.freeze({
      contact: false,
      contactAreaM2: 0,
      conductionPathLengthM: contactDistanceM,
      leftConductionPathLengthM: 0,
      rightConductionPathLengthM: 0,
      mode: 'axis-aligned-finite-volume-interface-face'
    });
  }
  return Object.freeze({
    contact: true,
    contactAreaM2,
    conductionPathLengthM: contactDistanceM,
    leftConductionPathLengthM: 0.5 * leftEdgeM,
    rightConductionPathLengthM: 0.5 * rightEdgeM,
    mode: 'axis-aligned-finite-volume-interface-face'
  });
}

function harmonicMeanPositive(left, right) {
  if (!(left > 0) || !(right > 0)) return 0;
  return (2 * left * right) / (left + right);
}

/** Small manufactured-pair oracle only; never a production neighbor fallback. */
export function evaluateSchroederSpatialThermalPairProposal({
  distanceM,
  smoothingLengthM,
  radiusM,
  otherRadiusM,
  massKg,
  otherMassKg,
  temperatureK,
  otherTemperatureK,
  temperatureSlopeKdPerJPerKg,
  otherTemperatureSlopeKdPerJPerKg,
  thermalConductivityWPerMK = 0,
  otherThermalConductivityWPerMK = 0,
  materialId = null,
  otherMaterialId = null,
  phaseId = null,
  otherPhaseId = null,
  mechanicalInterfaceReceiptReady = false,
  mechanicalInterfaceAreaM2 = 0,
  emissivity = 0,
  otherEmissivity = 0,
  dtS,
  conductionRate = PAIR_CONDUCTION_RATE_DEFAULT
} = {}) {
  const distance = Math.max(0, finiteNumber(distanceM, 0));
  const selfMass = Math.max(1e-30, finiteNumber(massKg, 0));
  const otherMass = Math.max(1e-30, finiteNumber(otherMassKg, 0));
  const pairRadiiM = Math.max(0, finiteNumber(radiusM, 0))
    + Math.max(0, finiteNumber(otherRadiusM, 0));
  const conductionSupportM = Math.max(
    2 * Math.max(0, finiteNumber(smoothingLengthM, 0)),
    pairRadiiM
  );
  const radiationSupportM = RADIATION_PAIR_RANGE_RADII * pairRadiiM;
  const materialOrPhaseMismatch = (
    materialId != null
    && otherMaterialId != null
    && Number(materialId) !== Number(otherMaterialId)
  ) || (
    phaseId != null
    && otherPhaseId != null
    && Number(phaseId) !== Number(otherPhaseId)
  );
  const interfacePair =
    mechanicalInterfaceReceiptReady && materialOrPhaseMismatch;
  const contact = interfacePair
    ? conductiveFiniteVolumeInterfaceGeometry(
        radiusM,
        otherRadiusM,
        mechanicalInterfaceReceiptReady
          ? mechanicalInterfaceAreaM2
          : 0
      )
    : conductiveSphereContactGeometry(
        radiusM,
        otherRadiusM,
        distance
      );
  let conductionEnergyJ = 0;
  let radiationEnergyJ = 0;
  const pairConductivityWPerMK = harmonicMeanPositive(
    finiteNumber(thermalConductivityWPerMK, 0),
    finiteNumber(otherThermalConductivityWPerMK, 0)
  );
  if (
    contact.contact
    && contact.conductionPathLengthM > 0
    && pairConductivityWPerMK > 0
  ) {
    const interfaceResistanceKPerW = interfacePair
      ? contact.leftConductionPathLengthM
          / (
            finiteNumber(thermalConductivityWPerMK, 0)
            * contact.contactAreaM2
          )
        + contact.rightConductionPathLengthM
          / (
            finiteNumber(otherThermalConductivityWPerMK, 0)
            * contact.contactAreaM2
          )
      : 0;
    const pairConductanceWPerK = interfacePair
      ? 1 / interfaceResistanceKPerW
      : pairConductivityWPerMK
        * contact.contactAreaM2 / contact.conductionPathLengthM;
    conductionEnergyJ = clampPairEnergy({
      energyJ: pairConductanceWPerK
        * (otherTemperatureK - temperatureK) * finiteNumber(dtS, 0),
      temperatureK,
      otherTemperatureK,
      temperatureSlopeKdPerJPerKg,
      otherTemperatureSlopeKdPerJPerKg,
      massKg: selfMass,
      otherMassKg: otherMass
    });
  }
  if (
    radiationSupportM > 0
    && distance < radiationSupportM
    && emissivity > 0
    && otherEmissivity > 0
  ) {
    const viewAreaM2 = radiativeViewAreaM2(radiusM, otherRadiusM, distance);
    radiationEnergyJ = clampPairEnergy({
      energyJ: emissivity * otherEmissivity * STEFAN_BOLTZMANN_W_PER_M2_K4
        * (otherTemperatureK ** 4 - temperatureK ** 4)
        * viewAreaM2 * finiteNumber(dtS, 0),
      temperatureK,
      otherTemperatureK,
      temperatureSlopeKdPerJPerKg,
      otherTemperatureSlopeKdPerJPerKg,
      massKg: selfMass,
      otherMassKg: otherMass
    });
  }
  return Object.freeze({
    conductionSupportM,
    contactAreaM2: contact.contactAreaM2,
    conductionPathLengthM: contact.conductionPathLengthM,
    contactGeometryMode:
      contact.mode || 'overlapping-sphere-intersection-disk',
    pairThermalConductivityWPerMK: pairConductivityWPerMK,
    radiationSupportM,
    conductionEnergyJ,
    radiationEnergyJ,
    conductionSpecificEnergyDeltaJPerKg: conductionEnergyJ / selfMass,
    radiationSpecificEnergyDeltaJPerKg: radiationEnergyJ / selfMass,
    neighborMinTemperatureK: Math.min(temperatureK, otherTemperatureK),
    neighborMaxTemperatureK: Math.max(temperatureK, otherTemperatureK)
  });
}

// Per-encode stamp for interface skin rows (1 .. 2^29 - 1, wrapping). The
// phase-carrier transfer consumes a derived row only when its stamp carries
// the epoch of the proposal the canonical apply consumed.
let thermalInterfaceFrontEpochCounter = 0;
function nextThermalInterfaceFrontEpoch() {
  thermalInterfaceFrontEpochCounter =
    (thermalInterfaceFrontEpochCounter
      % (SCHROEDER_SPATIAL_THERMAL_INTERFACE_FRONT_EPOCH_LIMIT - 1)) + 1;
  return thermalInterfaceFrontEpochCounter;
}

function createThermalParamsArray({
  particleCount,
  materialCount,
  responseCount,
  dtS,
  smoothingLengthM,
  conductionRate,
  activeSourceProjectionMode =
    SCHROEDER_SPATIAL_THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_NONE,
  lookupMode = 0,
  neighborBins = null,
  candidateCapacity = 0,
  mechanicalInterfaceReceiptRequired = false,
  mechanicalInterfaceSelectedLevel = 0,
  thermalDormancyEnabled = false,
  interfaceFrontEpoch = 0,
  wallExchangeEnabled = false,
  boxDimsM = null,
  wallTemperaturesK = null
}) {
  const buffer = new ArrayBuffer(SCHROEDER_SPATIAL_THERMAL_PARAMS_BYTES);
  const view = new DataView(buffer);
  view.setUint32(0, exactU32(particleCount, 'particleCount', { positive: true }), true);
  view.setUint32(4, exactU32(materialCount, 'materialCount'), true);
  view.setUint32(8, exactU32(responseCount, 'responseCount'), true);
  view.setUint32(12, SCHROEDER_SPATIAL_SUPPORT_PROFILE_THERMAL_CONDUCTION_V1, true);
  view.setUint32(16, SCHROEDER_SPATIAL_SUPPORT_PROFILE_RADIATION_WIDE_V1, true);
  const projectionMode = exactU32(
    activeSourceProjectionMode,
    'activeSourceProjectionMode'
  );
  if (
    projectionMode
      > SCHROEDER_SPATIAL_THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_ACTIVE_SOURCE
  ) {
    throw new RangeError('activeSourceProjectionMode is unsupported');
  }
  view.setUint32(20, projectionMode, true);
  view.setFloat32(24, finiteNumber(dtS, 0), true);
  view.setFloat32(28, Math.max(0, finiteNumber(smoothingLengthM, 0)), true);
  view.setFloat32(32, Math.max(0, finiteNumber(conductionRate, 0)), true);
  view.setFloat32(36, RADIATION_PAIR_RANGE_RADII, true);
  view.setFloat32(40, STEFAN_BOLTZMANN_W_PER_M2_K4, true);
  view.setUint32(44, exactU32(candidateCapacity, 'candidateCapacity'), true);
  const binsReady = lookupMode === 1
    && neighborBins?.binsBuffer
    && exactU32(Number(neighborBins.capacity), 'neighborBins.capacity', {
      positive: true
    }) > 0
    && exactU32(Number(neighborBins.nx), 'neighborBins.nx', {
      positive: true
    }) > 0
    && exactU32(Number(neighborBins.ny), 'neighborBins.ny', {
      positive: true
    }) > 0
    && exactU32(Number(neighborBins.nz), 'neighborBins.nz', {
      positive: true
    }) > 0
    && finiteNumber(neighborBins.cellSizeM, 0) > 0;
  view.setUint32(48, exactU32(lookupMode, 'lookupMode'), true);
  view.setUint32(52, binsReady ? Number(neighborBins.capacity) : 0, true);
  view.setUint32(56, binsReady ? Number(neighborBins.nx) : 0, true);
  view.setUint32(60, binsReady ? Number(neighborBins.ny) : 0, true);
  view.setUint32(64, binsReady ? Number(neighborBins.nz) : 0, true);
  view.setUint32(68, binsReady
    ? Number(neighborBins.nx) * Number(neighborBins.ny) * Number(neighborBins.nz)
    : 0, true);
  view.setFloat32(72, binsReady ? Number(neighborBins.cellSizeM) : 0, true);
  view.setUint32(76, CLASSIC_THERMAL_MAX_BIN_SCAN_RADIUS_CELLS, true);
  view.setUint32(80, mechanicalInterfaceReceiptRequired ? 1 : 0, true);
  view.setInt32(
    84,
    exactI32(
      Number(mechanicalInterfaceSelectedLevel),
      'mechanicalInterfaceSelectedLevel'
    ),
    true
  );
  view.setUint32(88, thermalDormancyEnabled ? 1 : 0, true);
  view.setUint32(92, exactU32(interfaceFrontEpoch, 'interfaceFrontEpoch'), true);
  const bx = Array.isArray(boxDimsM) ? finiteNumber(boxDimsM[0], 0) : 0;
  const by = Array.isArray(boxDimsM) ? finiteNumber(boxDimsM[1], 0) : 0;
  const bz = Array.isArray(boxDimsM) ? finiteNumber(boxDimsM[2], 0) : 0;
  const wallsActive = wallExchangeEnabled === true && bx > 0 && by > 0 && bz > 0;
  view.setUint32(96, wallsActive ? 1 : 0, true);
  view.setFloat32(100, wallsActive ? bx : 0, true);
  view.setFloat32(104, wallsActive ? by : 0, true);
  view.setFloat32(108, wallsActive ? bz : 0, true);
  const faceTemp = (key, idx) => {
    if (!wallsActive || !wallTemperaturesK) return 0;
    const raw = Array.isArray(wallTemperaturesK)
      ? wallTemperaturesK[idx]
      : wallTemperaturesK[key];
    return Math.max(0, finiteNumber(raw, 0));
  };
  view.setFloat32(112, faceTemp('xMin', 0), true);
  view.setFloat32(116, faceTemp('xMax', 1), true);
  view.setFloat32(120, faceTemp('yMin', 2), true);
  view.setFloat32(124, faceTemp('yMax', 3), true);
  view.setFloat32(128, faceTemp('zMin', 4), true);
  view.setFloat32(132, faceTemp('zMax', 5), true);
  view.setUint32(136, 0, true);
  view.setUint32(140, 0, true);
  return buffer;
}

// Word 6 announces the integer energy section that follows the f32 rows;
// consumers that do not apply ledgers keep requiring zero.
function createProposalHeader(execution, particleCount, { exactEnergyLedger = false } = {}) {
  const words = new Uint32Array(SCHROEDER_SPATIAL_THERMAL_PROPOSAL_HEADER_WORDS);
  words[0] = SCHROEDER_SPATIAL_THERMAL_PROPOSAL_MAGIC;
  words[1] = SCHROEDER_SPATIAL_THERMAL_PROPOSAL_VERSION;
  words[2] = exactU32(execution.generationId, 'execution.generationId', { positive: true });
  words[3] = exactU32(execution.supportEpoch, 'execution.supportEpoch');
  words[4] = exactU32(particleCount, 'particleCount', { positive: true });
  words[5] = SCHROEDER_SPATIAL_THERMAL_PROPOSAL_ROW_WORDS;
  words[6] = exactEnergyLedger ? SCHROEDER_SPATIAL_THERMAL_EXACT_ENERGY_WORDS : 0;
  words[8] = SCHROEDER_SPATIAL_SUPPORT_PROFILE_THERMAL_CONDUCTION_V1;
  words[9] = SCHROEDER_SPATIAL_SUPPORT_PROFILE_RADIATION_WIDE_V1;
  words[10] = exactU32(execution.positionEpoch, 'execution.positionEpoch');
  words[11] = exactU32(execution.topologyEpoch, 'execution.topologyEpoch');
  words[12] = exactU32(execution.storageGeneration, 'execution.storageGeneration', {
    positive: true
  });
  words[13] = exactU32(execution.physicsTick, 'execution.physicsTick');
  words[14] = exactU32(execution.physicsSubstep, 'execution.physicsSubstep');
  return words;
}

function createEvidenceInitial(execution, supportProfileId) {
  const words = new Uint32Array(SCHROEDER_SPATIAL_THERMAL_EVIDENCE_WORDS);
  words[8] = THERMAL_EVIDENCE_MAGIC;
  words[9] = supportProfileId;
  words[10] = execution.generationId;
  words[11] = execution.supportEpoch;
  words[12] = 2;
  return words;
}

// The header and f32 rows for one particle count: the row set consumers
// authenticate. The integer energy section starts right after it.
function proposalRowsByteLength(count) {
  return (
    SCHROEDER_SPATIAL_THERMAL_PROPOSAL_HEADER_WORDS
    + count * SCHROEDER_SPATIAL_THERMAL_PROPOSAL_ROW_WORDS
  ) * Uint32Array.BYTES_PER_ELEMENT;
}

// Every arena reserves the integer energy section, so enabling the ledger
// never changes an arena's identity or size.
function proposalBufferByteLength(capacity) {
  return (
    SCHROEDER_SPATIAL_THERMAL_PROPOSAL_HEADER_WORDS
    + capacity * (SCHROEDER_SPATIAL_THERMAL_PROPOSAL_ROW_WORDS
      + SCHROEDER_SPATIAL_THERMAL_EXACT_ENERGY_WORDS)
  ) * Uint32Array.BYTES_PER_ELEMENT;
}

// Rows, then the ActiveSource rank sidecar (one word per source), then the G4
// thermal dormancy flags (one word per source, cleared = active), then the G6
// per-source temperature uncertainty in K (one f32 word per source, 0 = exact).
function thermalDormancyFlagWord(particleCount) {
  return SCHROEDER_SPATIAL_THERMAL_DERIVED_HEADER_WORDS
    + particleCount * (SCHROEDER_SPATIAL_THERMAL_DERIVED_ROW_WORDS + 1);
}

function thermalUncertaintyWord(particleCount) {
  return thermalDormancyFlagWord(particleCount) + particleCount;
}

// G4 thermal dormancy option: { epsilonK, boxM: [x, y, z], originM?,
// minCellEdgeM? } (the grid spans originM .. originM + boxM; sources outside
// clamp into the boundary cells, which keeps the halo conservative). null
// keeps every source active (the established route, bit for bit).
function normalizeThermalDormancyConfig(config, smoothingLengthM) {
  if (config == null || config === false) return null;
  const epsilonK = Number(config.epsilonK);
  const boxM = Array.from(config.boxM ?? [], Number);
  if (
    !Number.isFinite(epsilonK) || epsilonK < 0
    || boxM.length !== 3
    || boxM.some((value) => !Number.isFinite(value) || value <= 0)
  ) {
    throw new TypeError(
      'thermalDormancy needs a finite epsilonK >= 0 and a positive boxM [x, y, z]'
    );
  }
  // The allocated grid is sized by the floor; the GPU widens the edge to the
  // pair-law supports it reads from the derived header each step.
  const originM = Array.from(config.originM ?? [0, 0, 0], Number);
  if (originM.length !== 3 || originM.some((value) => !Number.isFinite(value))) {
    throw new TypeError('thermalDormancy.originM must be a finite [x, y, z]');
  }
  const minCellEdgeM = Math.max(
    Number(config.minCellEdgeM) || 0,
    2 * Math.max(0, Number(smoothingLengthM) || 0),
    Math.max(...boxM) / 64
  );
  const radiationEpsilonFluxWPerM2 = Number(config.radiationEpsilonFluxWPerM2) > 0
    ? Number(config.radiationEpsilonFluxWPerM2)
    : 0;
  return Object.freeze({
    epsilonK,
    radiationEpsilonFluxWPerM2,
    boxM: Object.freeze(boxM),
    originM: Object.freeze(originM),
    minCellEdgeM
  });
}

function acquireThermalDormancyStage(device, entry, config, particleCount, smoothingLengthM) {
  const key = [particleCount, config.epsilonK, ...config.boxM, ...config.originM,
    config.minCellEdgeM, smoothingLengthM].join('|');
  entry.thermalDormancyStages ??= new Map();
  let stage = entry.thermalDormancyStages.get(key);
  if (!stage) {
    stage = createSchroederThermalDormancyStage({
      device,
      particleCount,
      boxM: config.boxM,
      originM: config.originM,
      cellEdgeM: config.minCellEdgeM,
      epsilonK: config.epsilonK,
      wallSupportM: 0,
      // The derived rows: temperature at word 0, maximum radius in header
      // word 0; flags into the tail the proposal kernel reads.
      temperatureHeaderWords: SCHROEDER_SPATIAL_THERMAL_DERIVED_HEADER_WORDS,
      temperatureStrideWords: SCHROEDER_SPATIAL_THERMAL_DERIVED_ROW_WORDS,
      temperatureWordOffset: 0,
      flagOutputWord: thermalDormancyFlagWord(particleCount),
      uncertaintyWordOffset: thermalUncertaintyWord(particleCount),
      maxRadiusWord: 0,
      // Conduction support max(2h, r_a + r_b); radiation support
      // RADIATION_PAIR_RANGE_RADII * (r_a + r_b).
      supportFloorM: 2 * smoothingLengthM,
      radiusMultiplier: 2 * Math.max(1, RADIATION_PAIR_RANGE_RADII),
      canonicalSsDirectoryMode: true
    });
    entry.thermalDormancyStages.set(key, stage);
    for (const buffer of new Set([
      stage.dormantBuffer,
      stage.countBuffer,
      stage.activeIndicesBuffer,
      stage.indirectDispatchBuffer
    ])) {
      if (buffer) {
        tagWebGpuBufferDevice(buffer, device);
        entry.ownedBuffers.add(buffer);
      }
    }
    entry.destroyers.push(() => stage.destroy());
  }
  return stage;
}

function acquireRadiationDormancyStage(device, entry, config, particleCount) {
  const epsilonFluxWPerM2 = Number(config.radiationEpsilonFluxWPerM2) > 0
    ? Number(config.radiationEpsilonFluxWPerM2)
    : 0;
  const key = [particleCount, epsilonFluxWPerM2].join('|');
  entry.radiationDormancyStages ??= new Map();
  let stage = entry.radiationDormancyStages.get(key);
  if (!stage) {
    stage = createSchroederDerivedRadiationDormancyStage({
      device,
      particleCount,
      temperatureHeaderWords: SCHROEDER_SPATIAL_THERMAL_DERIVED_HEADER_WORDS,
      temperatureStrideWords: SCHROEDER_SPATIAL_THERMAL_DERIVED_ROW_WORDS,
      temperatureWordOffset: 0,
      emissivityWordOffset: 3,
      flagRowWordOffset: 23,
      uncertaintyWordOffset: thermalUncertaintyWord(particleCount),
      epsilonFluxWPerM2
    });
    entry.radiationDormancyStages.set(key, stage);
    for (const buffer of new Set([
      stage.dormantBuffer,
      stage.countBuffer,
      stage.activeIndicesBuffer,
      stage.indirectDispatchBuffer
    ])) {
      if (buffer) {
        tagWebGpuBufferDevice(buffer, device);
        entry.ownedBuffers.add(buffer);
      }
    }
    entry.destroyers.push(() => stage.destroy());
  }
  return stage;
}

function derivedBufferByteLength(capacity) {
  return (
    SCHROEDER_SPATIAL_THERMAL_DERIVED_HEADER_WORDS
    + capacity * SCHROEDER_SPATIAL_THERMAL_DERIVED_ROW_WORDS
    + capacity
    + capacity
    + capacity
  ) * Uint32Array.BYTES_PER_ELEMENT;
}

function conductivitySidecarByteLength(capacity) {
  return (
    SCHROEDER_SPATIAL_THERMAL_CONDUCTIVITY_SIDECAR_HEADER_WORDS
    + capacity * SCHROEDER_SPATIAL_THERMAL_CONDUCTIVITY_SIDECAR_ROW_WORDS
  ) * Uint32Array.BYTES_PER_ELEMENT;
}

function stringFingerprintU32(value) {
  let hash = 0x811c9dc5;
  for (const codePoint of String(value || '')) {
    hash = Math.imul(hash ^ codePoint.codePointAt(0), 0x01000193) >>> 0;
  }
  return hash || 1;
}

function createConductivitySidecarHeader(
  execution,
  particleCount,
  responseUpload
) {
  const words = new Uint32Array(
    SCHROEDER_SPATIAL_THERMAL_CONDUCTIVITY_SIDECAR_HEADER_WORDS
  );
  words[0] = SCHROEDER_SPATIAL_THERMAL_CONDUCTIVITY_SIDECAR_MAGIC;
  words[1] = SCHROEDER_SPATIAL_THERMAL_CONDUCTIVITY_SIDECAR_VERSION;
  words[2] = exactU32(execution.generationId, 'execution.generationId', {
    positive: true
  });
  words[3] = exactU32(particleCount, 'particleCount', { positive: true });
  words[4] = exactU32(responseUpload.materialCount, 'responseUpload.materialCount');
  words[5] = exactU32(responseUpload.responseCount, 'responseUpload.responseCount');
  words[6] = exactU32(
    responseUpload.contentFingerprintToken,
    'responseUpload.contentFingerprintToken',
    { positive: true }
  );
  words[7] = exactU32(
    execution.storageGeneration,
    'execution.storageGeneration',
    { positive: true }
  );
  words[8] = exactU32(execution.physicsTick, 'execution.physicsTick');
  words[9] = exactU32(execution.physicsSubstep, 'execution.physicsSubstep');
  return words;
}

function positiveSafeInteger(value, label) {
  if (!Number.isSafeInteger(value) || value < 1) {
    throw new RangeError(`${label} must be a positive safe integer`);
  }
  return value;
}

function thermalSourceCellBatchPlan(device, {
  sourceCapacity,
  cellCapacity,
  nodeCapacity
}) {
  const resolvedSourceCapacity = exactU32(
    sourceCapacity,
    'thermal source-cell sourceCapacity',
    { positive: true }
  );
  const resolvedCellCapacity = exactU32(
    cellCapacity,
    'thermal source-cell cellCapacity',
    { positive: true }
  );
  const resolvedNodeCapacity = exactU32(
    nodeCapacity,
    'thermal source-cell nodeCapacity',
    { positive: true }
  );
  const bitsetRowWords = positiveSafeInteger(
    Math.ceil(resolvedCellCapacity / 32),
    'thermal source-cell bitset row words'
  );
  const inverseSourceRankOffsetWords = THERMAL_SOURCE_CELL_BATCH_HEADER_WORDS;
  const cellRowStateOffsetWords = positiveSafeInteger(
    inverseSourceRankOffsetWords + resolvedSourceCapacity,
    'thermal source-cell row-state offset'
  );
  const bitsetOffsetWords = positiveSafeInteger(
    cellRowStateOffsetWords + resolvedCellCapacity,
    'thermal source-cell bitset offset'
  );
  const bitsetWordLength = positiveSafeInteger(
    resolvedCellCapacity * bitsetRowWords,
    'thermal source-cell bitset word length'
  );
  const wordLength = positiveSafeInteger(
    bitsetOffsetWords + bitsetWordLength,
    'thermal source-cell batch word length'
  );
  const byteLength = positiveSafeInteger(
    wordLength * Uint32Array.BYTES_PER_ELEMENT,
    'thermal source-cell batch byte length'
  );
  const limits = [
    Number(device?.limits?.maxBufferSize),
    Number(device?.limits?.maxStorageBufferBindingSize)
  ].filter((value) => Number.isFinite(value) && value > 0);
  const storageLimit = limits.length > 0
    ? Math.min(...limits)
    : Number.MAX_SAFE_INTEGER;
  if (byteLength > storageLimit) {
    throw new RangeError(
      `thermal source-cell batch requires ${byteLength} bytes, exceeding the WebGPU storage limit`
    );
  }
  const maxWorkgroups = Math.floor(finiteNumber(
    device?.limits?.maxComputeWorkgroupsPerDimension,
    65_535
  ));
  const maxStorageBindings = Math.floor(finiteNumber(
    device?.limits?.maxStorageBuffersPerShaderStage,
    12
  ));
  const maxInvocations = Math.floor(finiteNumber(
    device?.limits?.maxComputeInvocationsPerWorkgroup,
    256
  ));
  const maxWorkgroupSizeX = Math.floor(finiteNumber(
    device?.limits?.maxComputeWorkgroupSizeX,
    256
  ));
  if (
    maxStorageBindings < 12
    || maxInvocations < WORKGROUP_SIZE
    || maxWorkgroupSizeX < WORKGROUP_SIZE
  ) {
    throw new RangeError(
      'thermal source-cell batch requires 12 storage bindings and a 64-lane compute workgroup'
    );
  }
  const sourceChunks = Math.ceil(resolvedSourceCapacity / WORKGROUP_SIZE);
  const buildWorkgroups = Math.ceil(resolvedNodeCapacity / WORKGROUP_SIZE);
  const initializeWorkgroups = Math.ceil(
    Math.max(resolvedSourceCapacity, resolvedCellCapacity) / WORKGROUP_SIZE
  );
  if (
    maxWorkgroups < 1
    || resolvedCellCapacity > maxWorkgroups
    || sourceChunks > maxWorkgroups
    || buildWorkgroups > maxWorkgroups
    || initializeWorkgroups > maxWorkgroups
  ) {
    throw new RangeError(
      'thermal source-cell batch exceeds the bounded two-dimensional WebGPU dispatch limits'
    );
  }
  return Object.freeze({
    sourceCapacity: resolvedSourceCapacity,
    cellCapacity: resolvedCellCapacity,
    nodeCapacity: resolvedNodeCapacity,
    bitsetRowWords,
    inverseSourceRankOffsetWords,
    cellRowStateOffsetWords,
    bitsetOffsetWords,
    wordLength,
    byteLength,
    sourceChunks,
    buildWorkgroups,
    initializeWorkgroups,
    projectionWorkgroups: Math.ceil(resolvedSourceCapacity / WORKGROUP_SIZE),
    dispatchByteOffset:
      THERMAL_SOURCE_CELL_BATCH_DISPATCH_WORD * Uint32Array.BYTES_PER_ELEMENT
  });
}

function thermalCsrReplayWordLength(sourceCapacity, candidateCapacity) {
  const resolvedCandidateCapacity = exactU32(
    candidateCapacity,
    'thermal CSR candidateCapacity',
    { positive: true }
  );
  return positiveSafeInteger(
    SCHROEDER_SPATIAL_THERMAL_CSR_CONTROL_WORDS
      + resolvedCandidateCapacity,
    'thermal CSR replay word length'
  );
}

function thermalCsrReplayByteLength(sourceCapacity, candidateCapacity) {
  return thermalCsrReplayWordLength(sourceCapacity, candidateCapacity)
    * Uint32Array.BYTES_PER_ELEMENT;
}

function thermalCsrRowStateByteLength(sourceCapacity) {
  const resolvedSourceCapacity = exactU32(
    sourceCapacity,
    'thermal CSR sourceCapacity',
    { positive: true }
  );
  return positiveSafeInteger(
    resolvedSourceCapacity * Uint32Array.BYTES_PER_ELEMENT,
    'thermal CSR row-state byte length'
  );
}

function thermalCsrHeader(sourceCapacity, candidateCapacity, rowStride) {
  const words = new Uint32Array(SCHROEDER_SPATIAL_THERMAL_CSR_CONTROL_WORDS);
  words[0] = SCHROEDER_SPATIAL_THERMAL_CSR_MAGIC;
  words[1] = SCHROEDER_SPATIAL_THERMAL_CSR_VERSION;
  words[2] = exactU32(sourceCapacity, 'thermal CSR sourceCapacity', {
    positive: true
  });
  words[3] = exactU32(candidateCapacity, 'thermal CSR candidateCapacity', {
    positive: true
  });
  words[SCHROEDER_SPATIAL_THERMAL_CSR_ROW_STRIDE_WORD] = exactU32(
    rowStride,
    'thermal CSR rowStride',
    { positive: true }
  );
  return words;
}

function thermalCsrCandidateCapacityPlan(device, sourceCapacity) {
  const resolvedSourceCapacity = exactU32(
    sourceCapacity,
    'thermal CSR sourceCapacity',
    { positive: true }
  );
  // A fixed source-major row eliminates the old global append/scan/scatter
  // pipeline. It deliberately keeps a no-truncation *receipt*: if a source
  // exceeds its retained row, the shader invalidates that optional receipt
  // rather than publishing a prefix. The exact budget still completes its
  // authenticated walk and the reciprocal proposal rewalks the directory.
  // The default row fits the full active 1,024-particle source set plus one
  // terminal sentinel under common limits.
  const storageLimitBytes = Math.max(
    4,
    Math.floor(finiteNumber(
      device?.limits?.maxStorageBufferBindingSize,
      128 * 1024 * 1024
    ))
  );
  const bufferLimitBytes = Math.max(
    4,
    Math.floor(finiteNumber(
      device?.limits?.maxBufferSize,
      storageLimitBytes
    ))
  );
  const bindingLimitBytes = Math.min(storageLimitBytes, bufferLimitBytes);
  const maximumCandidateCapacity = Math.min(
    0x7fff_ffff,
    Math.floor(bindingLimitBytes / Uint32Array.BYTES_PER_ELEMENT)
      - SCHROEDER_SPATIAL_THERMAL_CSR_CONTROL_WORDS
  );
  const maximumRowStride = Math.floor(
    Math.max(0, maximumCandidateCapacity) / resolvedSourceCapacity
  );
  if (maximumRowStride < 1) {
    throw new RangeError(
      `thermal CSR cannot retain one candidate row per source for ${
        resolvedSourceCapacity
      } particles on this device`
    );
  }
  const rowStride = Math.min(
    SCHROEDER_SPATIAL_THERMAL_CSR_DEFAULT_ROW_STRIDE,
    maximumRowStride
  );
  const candidateCapacity = positiveSafeInteger(
    resolvedSourceCapacity * rowStride,
    'thermal CSR fixed-row candidate capacity'
  );
  return Object.freeze({
    sourceCapacity: resolvedSourceCapacity,
    rowStride,
    candidateCapacity,
    maximumCandidateCapacity,
    replayByteLength: thermalCsrReplayByteLength(
      resolvedSourceCapacity,
      candidateCapacity
    ),
    rowStateByteLength: thermalCsrRowStateByteLength(resolvedSourceCapacity),
    overflowPolicy:
      'candidate-receipt-fail-closed-then-authenticated-exact-near-rewalk-no-truncated-source-row-publication'
  });
}

function cpuStateMayAlreadyBeThermallyUniform(sphParticleState) {
  // A GPU-resident continuation deliberately retains the old CPU mirror.
  // That mirror cannot decide whether a new GPU temperature field is uniform:
  // suppressing the optional receipt here would force the safe but redundant
  // two-walk path on every subsequent non-uniform epoch.  The GPU-derived
  // uniform certificate remains the sole authority for the true fast path.
  if (sphParticleState?.cpuStateStale === true) return false;
  const state = sphParticleState?.state;
  const thermo = sphParticleState?.thermo;
  const particleCount = Number(sphParticleState?.particleCount);
  if (
    !ArrayBuffer.isView(state)
    || !ArrayBuffer.isView(thermo)
    || !Number.isInteger(particleCount)
    || particleCount < 1
    || state.length < particleCount * 8
    || thermo.length < particleCount * 12
  ) {
    return false;
  }
  let referenceEnergy = null;
  let referenceThermo = null;
  for (let particleIndex = 0; particleIndex < particleCount; particleIndex += 1) {
    const stateOffset = particleIndex * 8;
    const thermoOffset = particleIndex * 12;
    if (!(Number(state[stateOffset + 3]) > 0)) continue;
    const energy = Number(state[stateOffset + 7]);
    if (!Number.isFinite(energy)) return false;
    if (referenceEnergy == null) {
      referenceEnergy = energy;
      referenceThermo = Array.from(thermo.slice(thermoOffset, thermoOffset + 12));
      continue;
    }
    if (energy !== referenceEnergy) return false;
    for (let lane = 0; lane < 12; lane += 1) {
      if (Number(thermo[thermoOffset + lane]) !== referenceThermo[lane]) {
        return false;
      }
    }
  }
  // This value only decides whether the optional CSR path is attempted. A
  // positive result preserves the established exact traversal, so stale CPU
  // mirrors cannot weaken physics or the GPU uniform completion certificate.
  return referenceEnergy != null;
}

function createRuntimeEntry(
  device,
  arenaIndex,
  spatialCapacity,
  capacity,
  labelPrefix = 'ulg-schroeder-spatial-thermal'
) {
  const conductivitySidecarBytes = conductivitySidecarByteLength(capacity);
  const storageLimit = Math.min(
    ...[
      Number(device?.limits?.maxBufferSize),
      Number(device?.limits?.maxStorageBufferBindingSize)
    ].filter((value) => Number.isFinite(value) && value > 0),
    Number.MAX_SAFE_INTEGER
  );
  if (conductivitySidecarBytes > storageLimit) {
    throw new RangeError(
      `thermal conductivity sidecar requires ${conductivitySidecarBytes} bytes, exceeding the WebGPU storage limit`
    );
  }
  const thermalCsrDummyBindingAlignment = Math.max(
    256,
    Math.floor(finiteNumber(
      device?.limits?.minStorageBufferOffsetAlignment,
      256
    ))
  );
  const buffers = {
    derivedBuffer: createBuffer(
      device,
      `${labelPrefix}-derived-${spatialCapacity}-arena-${arenaIndex}`,
      derivedBufferByteLength(capacity),
      GPU_BUFFER_USAGE.STORAGE | GPU_BUFFER_USAGE.COPY_SRC | GPU_BUFFER_USAGE.COPY_DST
    ),
    conductivitySidecarBuffer: createBuffer(
      device,
      `${labelPrefix}-conductivity-sidecar-${spatialCapacity}-arena-${arenaIndex}`,
      conductivitySidecarBytes,
      GPU_BUFFER_USAGE.STORAGE
        | GPU_BUFFER_USAGE.COPY_SRC
        | GPU_BUFFER_USAGE.COPY_DST
    ),
    proposalBuffer: createBuffer(
      device,
      `${labelPrefix}-proposals-${spatialCapacity}-arena-${arenaIndex}`,
      proposalBufferByteLength(capacity),
      GPU_BUFFER_USAGE.STORAGE | GPU_BUFFER_USAGE.COPY_SRC | GPU_BUFFER_USAGE.COPY_DST
    ),
    conductionEvidenceBuffer: createBuffer(
      device,
      `${labelPrefix}-conduction-evidence-${spatialCapacity}-arena-${arenaIndex}`,
      SCHROEDER_SPATIAL_THERMAL_EVIDENCE_WORDS * Uint32Array.BYTES_PER_ELEMENT,
      GPU_BUFFER_USAGE.STORAGE | GPU_BUFFER_USAGE.COPY_SRC | GPU_BUFFER_USAGE.COPY_DST
    ),
    radiationEvidenceBuffer: createBuffer(
      device,
      `${labelPrefix}-radiation-evidence-${spatialCapacity}-arena-${arenaIndex}`,
      SCHROEDER_SPATIAL_THERMAL_EVIDENCE_WORDS * Uint32Array.BYTES_PER_ELEMENT,
      GPU_BUFFER_USAGE.STORAGE | GPU_BUFFER_USAGE.COPY_SRC | GPU_BUFFER_USAGE.COPY_DST
    ),
    conductionExpectationBuffer: createBuffer(
      device,
      `${labelPrefix}-conduction-expectation-${spatialCapacity}-arena-${arenaIndex}`,
      EXPECTATION_BYTES,
      GPU_BUFFER_USAGE.UNIFORM | GPU_BUFFER_USAGE.COPY_DST
    ),
    radiationExpectationBuffer: createBuffer(
      device,
      `${labelPrefix}-radiation-expectation-${spatialCapacity}-arena-${arenaIndex}`,
      EXPECTATION_BYTES,
      GPU_BUFFER_USAGE.UNIFORM | GPU_BUFFER_USAGE.COPY_DST
    ),
    paramsBuffer: createBuffer(
      device,
      `${labelPrefix}-params-${spatialCapacity}-arena-${arenaIndex}`,
      SCHROEDER_SPATIAL_THERMAL_PARAMS_BYTES,
      GPU_BUFFER_USAGE.UNIFORM | GPU_BUFFER_USAGE.COPY_DST
    ),
    activeDispatchBuffer: createBuffer(
      device,
      `${labelPrefix}-active-dispatch-${spatialCapacity}-arena-${arenaIndex}`,
      3 * Uint32Array.BYTES_PER_ELEMENT,
      GPU_BUFFER_USAGE.STORAGE
        | GPU_BUFFER_USAGE.INDIRECT
        | GPU_BUFFER_USAGE.COPY_SRC
        | GPU_BUFFER_USAGE.COPY_DST
    ),
    // The exact shader keeps its CSR ABI declared even when the optional
    // capture path is disabled. WebGPU tracks storage usage per buffer, not
    // per bound byte range, so the read-only interface receipt must not alias
    // the writable CSR placeholders within one compute-pass usage scope.
    thermalCsrWritableDummyBuffer: createBuffer(
      device,
      `${labelPrefix}-csr-disabled-writable-bindings-${spatialCapacity}-arena-${arenaIndex}`,
      thermalCsrDummyBindingAlignment * 3,
      GPU_BUFFER_USAGE.STORAGE | GPU_BUFFER_USAGE.COPY_DST
    ),
    thermalCsrReadOnlyDummyBuffer: createBuffer(
      device,
      `${labelPrefix}-csr-disabled-read-only-binding-${spatialCapacity}-arena-${arenaIndex}`,
      Uint32Array.BYTES_PER_ELEMENT,
      GPU_BUFFER_USAGE.STORAGE | GPU_BUFFER_USAGE.COPY_DST
    )
  };
  return {
    arenaIndex,
    spatialCapacity,
    capacity,
    thermalCsrDummyBindingAlignment,
    buffers,
    ownedBuffers: new Set(Object.values(buffers)),
    destroyers: Object.values(buffers).map(destroyOnce),
    inUseGenerationId: null,
    ringSlotIndex: arenaIndex % 4,
    ringEpoch: 0,
    ringTracker: null,
    releaseScheduled: false
  };
}

function ensureThermalCandidateCsrRuntime(device, entry) {
  if (entry.thermalCandidateCsr) return entry.thermalCandidateCsr;
  if (entry.thermalCandidateCsrFailure) {
    return Object.freeze({
      available: false,
      reason: entry.thermalCandidateCsrFailure
    });
  }
  let plan;
  let sourceRowStateBuffer = null;
  let replayBuffer = null;
  try {
    plan = thermalCsrCandidateCapacityPlan(device, entry.capacity);
    sourceRowStateBuffer = createBuffer(
      device,
      `ulg-schroeder-spatial-thermal-csr-source-rows-${entry.spatialCapacity}-arena-${entry.arenaIndex}`,
      plan.rowStateByteLength,
      GPU_BUFFER_USAGE.STORAGE | GPU_BUFFER_USAGE.COPY_SRC | GPU_BUFFER_USAGE.COPY_DST
    );
    replayBuffer = createBuffer(
      device,
      `ulg-schroeder-spatial-thermal-csr-replay-${entry.spatialCapacity}-arena-${entry.arenaIndex}`,
      plan.replayByteLength,
      GPU_BUFFER_USAGE.STORAGE | GPU_BUFFER_USAGE.COPY_SRC | GPU_BUFFER_USAGE.COPY_DST
    );
    const candidateCsr = Object.freeze({
      available: true,
      schema: ULG_SCHROEDER_SPATIAL_THERMAL_CANDIDATE_CSR_SCHEMA,
      construction: 'budget-exact-near-fixed-source-row-direct-publication',
      sourceCapacity: entry.capacity,
      rowStride: plan.rowStride,
      candidateCapacity: plan.candidateCapacity,
      sourceRowStateBuffer,
      replayBuffer,
      overflowPolicy: plan.overflowPolicy,
      // The production path never maps this buffer.  A probe may copy only
      // this fixed control header after a submitted step to classify the
      // terminal route without reading particles or candidate rows.
      routeEvidence: Object.freeze({
        schema: 'peercompute.ulg.schroeder-spatial-thermal-candidate-csr-route-evidence.v1',
        magic: SCHROEDER_SPATIAL_THERMAL_CSR_MAGIC,
        version: SCHROEDER_SPATIAL_THERMAL_CSR_VERSION,
        controlWordCount: SCHROEDER_SPATIAL_THERMAL_CSR_CONTROL_WORDS,
        readbackByteLength:
          SCHROEDER_SPATIAL_THERMAL_CSR_CONTROL_WORDS * Uint32Array.BYTES_PER_ELEMENT,
        statusWord: SCHROEDER_SPATIAL_THERMAL_CSR_STATUS_WORD,
        routeWord: SCHROEDER_SPATIAL_THERMAL_CSR_ROUTE_WORD,
        statusBits: Object.freeze({
          ready: SCHROEDER_SPATIAL_THERMAL_CSR_STATUS_READY,
          invalid: SCHROEDER_SPATIAL_THERMAL_CSR_STATUS_INVALID,
          overflow: SCHROEDER_SPATIAL_THERMAL_CSR_STATUS_OVERFLOW,
          rowsFinalized: SCHROEDER_SPATIAL_THERMAL_CSR_STATUS_ROWS_FINALIZED,
          validated: SCHROEDER_SPATIAL_THERMAL_CSR_STATUS_VALIDATED
        }),
        routeBits: Object.freeze({
          uniformCompletion: SCHROEDER_SPATIAL_THERMAL_CSR_ROUTE_UNIFORM_COMPLETION,
          replay: SCHROEDER_SPATIAL_THERMAL_CSR_ROUTE_REPLAY,
          exactNearRewalk: SCHROEDER_SPATIAL_THERMAL_CSR_ROUTE_EXACT_NEAR_REWALK
        }),
        capturePolicy: 'diagnostic-only-explicit-control-header-readback',
        normalHotLoopReadbackFree: true
      })
    });
    entry.thermalCandidateCsr = candidateCsr;
    entry.ownedBuffers.add(sourceRowStateBuffer);
    entry.ownedBuffers.add(replayBuffer);
    entry.destroyers.push(
      destroyOnce(sourceRowStateBuffer),
      destroyOnce(replayBuffer)
    );
    return candidateCsr;
  } catch (error) {
    for (const buffer of [
      sourceRowStateBuffer,
      replayBuffer
    ]) {
      buffer?.destroy?.();
    }
    entry.thermalCandidateCsrFailure = String(
      error?.message || error || 'thermal-csr-runtime-allocation-failed'
    );
    return Object.freeze({
      available: false,
      reason: entry.thermalCandidateCsrFailure
    });
  }
}

function acquireRuntimeEntry(device, execution, particleCount) {
  const arenaIndex = exactU32(execution.arenaIndex, 'execution.arenaIndex');
  const spatialCapacity = exactU32(
    execution.sourceCapacity,
    'execution.sourceCapacity',
    { positive: true }
  );
  const entryKey = `${spatialCapacity}:${arenaIndex}`;
  const capacity = positiveCapacity(particleCount);
  let runtime = thermalRuntimeByDevice.get(device);
  if (!runtime) {
    runtime = {
      entries: new Map(),
      allocationCount: 0,
      ringTracker: createRingSlotArenaTracker({ kSlots: 4 })
    };
    thermalRuntimeByDevice.set(device, runtime);
  }
  let entry = runtime.entries.get(entryKey) || null;
  let cacheHit = Boolean(entry && entry.capacity >= capacity);
  if (
    entry?.inUseGenerationId != null
    && entry.ringTracker
    && entry.ringEpoch > 0
    && entry.ringTracker.isSlotReady(entry.ringSlotIndex)
  ) {
    // Non-blocking monotonic ring-slot reclamation: slotEpoch[slot] <= completedEpoch
    entry.inUseGenerationId = null;
    entry.ringEpoch = 0;
    entry.releaseScheduled = false;
  }
  if (entry?.inUseGenerationId != null) {
    throw new Error(
      `Thermal proposal arena ${arenaIndex} is still leased by generation ${entry.inUseGenerationId}`
    );
  }
  if (!entry || entry.capacity < capacity) {
    if (entry) for (const destroy of entry.destroyers) destroy();
    entry = createRuntimeEntry(device, arenaIndex, spatialCapacity, capacity);
    runtime.entries.set(entryKey, entry);
    runtime.allocationCount += Object.keys(entry.buffers).length;
    cacheHit = false;
  }
  const assigned = runtime.ringTracker.assignSlot(entry.ringSlotIndex);
  entry.ringTracker = runtime.ringTracker;
  entry.ringSlotIndex = assigned.slot;
  entry.ringEpoch = assigned.epochId;
  entry.inUseGenerationId = execution.generationId;
  entry.releaseScheduled = false;
  return { runtime, entry, cacheHit };
}

export function destroySchroederSpatialThermalProposalRuntime(device, {
  force = false
} = {}) {
  const runtime = thermalRuntimeByDevice.get(device);
  if (!runtime) return false;
  const active = [...runtime.entries.values()].filter(
    (entry) => entry.inUseGenerationId != null
  );
  if (active.length > 0 && !force) {
    throw new Error('Cannot destroy a thermal proposal runtime with active generation leases');
  }
  for (const entry of runtime.entries.values()) {
    for (const destroy of entry.destroyers) destroy();
  }
  thermalRuntimeByDevice.delete(device);
  return true;
}

function createClassicThermalRuntimeEntry(device, arenaIndex, capacity) {
  const entry = createRuntimeEntry(
    device,
    arenaIndex,
    capacity,
    capacity,
    'ulg-classic-thermal-v2'
  );
  const lookupPlaceholderBuffer = createBuffer(
    device,
    `ulg-classic-thermal-v2-empty-bins-${capacity}-arena-${arenaIndex}`,
    Uint32Array.BYTES_PER_ELEMENT,
    GPU_BUFFER_USAGE.STORAGE | GPU_BUFFER_USAGE.COPY_DST
  );
  const maxStorageBytes = Math.max(
    4,
    Number(device.limits?.maxStorageBufferBindingSize) || 128 * 1024 * 1024
  );
  const candidateCapacity = Math.max(1, Math.min(
    CLASSIC_THERMAL_CANDIDATE_CAPACITY_DEFAULT,
    Math.floor(maxStorageBytes / (capacity * Uint32Array.BYTES_PER_ELEMENT)) - 1
  ));
  const candidateDirectoryBuffer = createBuffer(
    device,
    `ulg-classic-thermal-v2-candidates-${capacity}-arena-${arenaIndex}`,
    capacity * (1 + candidateCapacity) * Uint32Array.BYTES_PER_ELEMENT,
    GPU_BUFFER_USAGE.STORAGE | GPU_BUFFER_USAGE.COPY_DST
  );
  entry.buffers.lookupPlaceholderBuffer = lookupPlaceholderBuffer;
  entry.buffers.candidateDirectoryBuffer = candidateDirectoryBuffer;
  entry.ownedBuffers.add(lookupPlaceholderBuffer);
  entry.ownedBuffers.add(candidateDirectoryBuffer);
  entry.candidateCapacity = candidateCapacity;
  entry.destroyers.push(destroyOnce(lookupPlaceholderBuffer));
  entry.destroyers.push(destroyOnce(candidateDirectoryBuffer));
  return entry;
}

function acquireClassicThermalRuntimeEntry(device, particleCount) {
  const capacity = positiveCapacity(particleCount);
  let runtime = classicThermalRuntimeByDevice.get(device);
  if (!runtime) {
    runtime = {
      entries: [],
      allocationCount: 0,
      nextGenerationId: 1,
      ringTracker: createRingSlotArenaTracker({ kSlots: 4 })
    };
    classicThermalRuntimeByDevice.set(device, runtime);
  }
  for (const candidate of runtime.entries) {
    if (
      candidate.inUseGenerationId != null
      && candidate.ringTracker
      && candidate.ringEpoch > 0
      && candidate.ringTracker.isSlotReady(candidate.ringSlotIndex)
    ) {
      candidate.inUseGenerationId = null;
      candidate.ringEpoch = 0;
      candidate.releaseScheduled = false;
    }
  }
  let entry = runtime.entries.find((candidate) => (
    candidate.inUseGenerationId == null && candidate.capacity >= capacity
  )) || null;
  let cacheHit = Boolean(entry);
  if (!entry) {
    const replaceIndex = runtime.entries.findIndex((candidate) => (
      candidate.inUseGenerationId == null
    ));
    const arenaIndex = replaceIndex >= 0 ? replaceIndex : runtime.entries.length;
    if (replaceIndex >= 0) {
      for (const destroy of runtime.entries[replaceIndex].destroyers) destroy();
    }
    entry = createClassicThermalRuntimeEntry(device, arenaIndex, capacity);
    if (replaceIndex >= 0) runtime.entries[replaceIndex] = entry;
    else runtime.entries.push(entry);
    runtime.allocationCount += Object.keys(entry.buffers).length;
    cacheHit = false;
  }
  const generationId = runtime.nextGenerationId;
  runtime.nextGenerationId = generationId === 0xffff_ffff
    ? 1
    : generationId + 1;
  const assigned = runtime.ringTracker.assignSlot(entry.ringSlotIndex);
  entry.ringTracker = runtime.ringTracker;
  entry.ringSlotIndex = assigned.slot;
  entry.ringEpoch = assigned.epochId;
  entry.inUseGenerationId = generationId;
  entry.releaseScheduled = false;
  return {
    runtime,
    entry,
    cacheHit,
    execution: Object.freeze({
      generationId,
      supportEpoch: 0,
      positionEpoch: 0,
      topologyEpoch: 0,
      storageGeneration: 1,
      physicsTick: 0,
      physicsSubstep: 0,
      arenaIndex: entry.arenaIndex,
      sourceCapacity: entry.capacity,
      sourceCount: particleCount
    })
  };
}

export function destroyClassicThermalProposalRuntime(device, {
  force = false
} = {}) {
  const runtime = classicThermalRuntimeByDevice.get(device);
  if (!runtime) return false;
  const active = runtime.entries.filter((entry) => entry.inUseGenerationId != null);
  if (active.length > 0 && !force) {
    throw new Error('Cannot destroy classic thermal proposal runtime with active leases');
  }
  for (const entry of runtime.entries) {
    for (const destroy of entry.destroyers) destroy();
  }
  classicThermalRuntimeByDevice.delete(device);
  return true;
}

/**
 * Enumerate the exact device's spatial and classic thermal cache allocations.
 * Lane aliases borrow these buffers even after their generation lease ends.
 * This retirement-only query covers every retained arena/capacity and optional
 * CSR allocation without releasing leases, destroying buffers, or doing GPU work.
 */
export function schroederSpatialThermalDeviceRuntimeAllocationOwnership(device) {
  const incomplete = (message, cause) => {
    const error = new Error(message, cause == null ? undefined : { cause });
    error.code = 'ERR_SCHROEDER_SPATIAL_THERMAL_RUNTIME_ALLOCATION_OWNERSHIP_INCOMPLETE';
    return error;
  };
  if (!device || typeof device !== 'object') {
    throw incomplete('thermal runtime allocation ownership requires the exact device');
  }
  const entries = new Set();
  const buffers = new Set();
  let runtimeCount = 0;
  try {
    const spatial = thermalRuntimeByDevice.get(device);
    const classic = classicThermalRuntimeByDevice.get(device);
    if (spatial) {
      runtimeCount++;
      if (!(spatial.entries instanceof Map)) throw incomplete('spatial thermal owner map is unavailable');
      for (const entry of spatial.entries.values()) entries.add(entry);
    }
    if (classic) {
      runtimeCount++;
      if (!Array.isArray(classic.entries)) throw incomplete('classic thermal owner list is unavailable');
      for (const entry of classic.entries) entries.add(entry);
    }
    for (const entry of entries) {
      if (!(entry?.ownedBuffers instanceof Set) || entry.ownedBuffers.size === 0) {
        throw incomplete('thermal runtime allocation inventory is unavailable');
      }
      for (const buffer of entry.ownedBuffers) {
        if (
          !buffer || typeof buffer !== 'object'
          || typeof buffer.destroy !== 'function'
          || !webGpuBufferMatchesDevice(buffer, device)
        ) throw incomplete('thermal runtime allocation ownership does not match its device');
        buffers.add(buffer);
      }
    }
  } catch (error) {
    if (error?.code === 'ERR_SCHROEDER_SPATIAL_THERMAL_RUNTIME_ALLOCATION_OWNERSHIP_INCOMPLETE') throw error;
    throw incomplete('thermal runtime allocation enumeration failed', error);
  }
  return Object.freeze({
    schema: 'peercompute.ulg.schroeder-spatial-thermal-runtime-allocation-ownership.v0',
    status: 'spatial-thermal-runtime-allocation-ownership-complete',
    runtimeCount,
    entryCount: entries.size,
    allocationCount: buffers.size,
    buffers: Object.freeze([...buffers])
  });
}

const SCHROEDER_THERMAL_UNIVERSAL_A3_OVERLAY_WGSL = /* wgsl */ `
struct ThermalA3OverlayParams {
  particle_count: u32,
  material_count: u32,
  response_count: u32,
  conduction_support_profile_id: u32,
};

@group(0) @binding(0) var<uniform> thermal_params: ThermalA3OverlayParams;
@group(0) @binding(1) var<storage, read_write> thermal_derived: array<atomic<u32>>;
@group(0) @binding(2) var<storage, read_write> thermal_conductivity_sidecar: array<atomic<u32>>;
@group(0) @binding(3) var<storage, read> a3_radiative_flux: array<vec4<f32>>;

const A3_DERIVED_HEADER_WORDS: u32 = ${SCHROEDER_SPATIAL_THERMAL_DERIVED_HEADER_WORDS}u;
const A3_DERIVED_ROW_WORDS: u32 = ${SCHROEDER_SPATIAL_THERMAL_DERIVED_ROW_WORDS}u;
const A3_K_HEADER_WORDS: u32 = ${SCHROEDER_SPATIAL_THERMAL_CONDUCTIVITY_SIDECAR_HEADER_WORDS}u;
const A3_K_ROW_WORDS: u32 = ${SCHROEDER_SPATIAL_THERMAL_CONDUCTIVITY_SIDECAR_ROW_WORDS}u;
const A3_K_STATUS_READY: u32 = ${SCHROEDER_SPATIAL_THERMAL_CONDUCTIVITY_STATUS_READY}u;

@compute @workgroup_size(64)
fn apply_universal_a3_thermal_derived(@builtin(global_invocation_id) gid: vec3<u32>) {
  let p = gid.x;
  if (p >= thermal_params.particle_count) { return; }
  let cap = arrayLength(&a3_radiative_flux) / 4u;
  if (cap == 0u || cap + p >= arrayLength(&a3_radiative_flux)) { return; }
  let uni = a3_radiative_flux[cap + p]; // [cp, k_th, alpha_V_1e6, eps]
  if (!(uni.x > 50.0) || !(uni.x < 30000.0) || !(uni.y >= 0.02) || !(uni.y <= 5000.0)
      || !(uni.x == uni.x) || !(uni.y == uni.y)) {
    return;
  }

  let row_offset = A3_DERIVED_HEADER_WORDS + p * A3_DERIVED_ROW_WORDS;
  if (row_offset + 9u < arrayLength(&thermal_derived)) {
    let cur_temp = bitcast<f32>(atomicLoad(&thermal_derived[row_offset]));
    if (cur_temp > 0.0) {
      // Preserve isothermal latent-heat plateaus (cur_slope == 0.0); inject live A3 1/cp on sensible segments
      let cur_slope = bitcast<f32>(atomicLoad(&thermal_derived[row_offset + 1u]));
      if (cur_slope > 0.0) {
        atomicStore(&thermal_derived[row_offset + 1u], bitcast<u32>(1.0 / uni.x));
      }
      // Inject live A3 Kirchhoff/Hagen-Rubens emissivity on condensed phases (preserve gas Beer-Lambert thinness)
      let phase_key = atomicLoad(&thermal_derived[row_offset + 9u]);
      if (phase_key < 3u && uni.w >= 0.02 && uni.w <= 0.98 && uni.w == uni.w) {
        atomicStore(&thermal_derived[row_offset + 3u], bitcast<u32>(uni.w));
      }
    }
  }

  // Inject live A3 thermal conductivity k_th(T, P) symmetrically into pairwise conductivity sidecar
  let k_offset = A3_K_HEADER_WORDS + p * A3_K_ROW_WORDS;
  if (k_offset + 1u < arrayLength(&thermal_conductivity_sidecar)) {
    if (atomicLoad(&thermal_conductivity_sidecar[k_offset + 1u]) == A3_K_STATUS_READY) {
      atomicStore(&thermal_conductivity_sidecar[k_offset], bitcast<u32>(uni.y));
    }
  }
}
`;

function encodeUniversalA3ThermalDerivedOverlayIntoPass(
  device,
  pass,
  { paramsBuffer, derivedBuffer, conductivitySidecarBuffer, workgroups }
) {
  if (!device || !pass || !(workgroups > 0)) return false;
  const a3Binding = getSphThermalRegionalRadiativeFluxBinding(device);
  if (!a3Binding?.active || !a3Binding.radiativeFluxBuffer || a3Binding.radiativeFluxBuffer.destroyed === true) {
    return false;
  }
  const pipe = createCachedExplicitComputePipeline(device, {
    cacheKey: 'ulg-schroeder-spatial-thermal-universal-a3-overlay.v1',
    label: 'ulg-schroeder-spatial-thermal-universal-a3-overlay',
    code: SCHROEDER_THERMAL_UNIVERSAL_A3_OVERLAY_WGSL,
    entryPoint: 'apply_universal_a3_thermal_derived',
    bindings: [
      computeBufferBinding(0, 'uniform'),
      computeBufferBinding(1, 'storage'),
      computeBufferBinding(2, 'storage'),
      computeBufferBinding(3, 'read-only-storage')
    ]
  });
  const bg = createCachedExplicitBindGroup(device, {
    label: 'ulg-schroeder-spatial-thermal-universal-a3-overlay-bg',
    layout: pipe.bindGroupLayout,
    entries: [
      { binding: 0, resource: { buffer: paramsBuffer } },
      { binding: 1, resource: { buffer: derivedBuffer } },
      { binding: 2, resource: { buffer: conductivitySidecarBuffer } },
      { binding: 3, resource: { buffer: a3Binding.radiativeFluxBuffer } }
    ]
  });
  pass.setPipeline(pipe.pipeline);
  pass.setBindGroup(0, bg);
  pass.dispatchWorkgroups(workgroups);
  return true;
}

export const schroederSpatialThermalDerivedPrepassWgsl = /* wgsl */ `
struct ThermalProposalParams {
  particle_count: u32,
  material_count: u32,
  response_count: u32,
  conduction_support_profile_id: u32,
  radiation_support_profile_id: u32,
  active_member_projection_enabled: u32,
  dt_s: f32,
  smoothing_length_m: f32,
  conduction_rate: f32,
  radiation_pair_range_radii: f32,
  stefan_boltzmann_w_per_m2_k4: f32,
  candidate_capacity: u32,
  lookup_mode: u32,
  bin_capacity: u32,
  bin_nx: u32,
  bin_ny: u32,
  bin_nz: u32,
  bin_cell_count: u32,
  bin_cell_size_m: f32,
  max_bin_scan_radius_cells: u32,
  mechanical_interface_receipt_required: u32,
  mechanical_interface_selected_level: i32,
};

@group(0) @binding(0) var<storage, read> source_state: array<vec4<f32>>;
@group(0) @binding(1) var<storage, read> source_thermo: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read> phase_response_records: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read> phase_responses: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read> thermal_graph_nodes: array<vec4<f32>>;
@group(0) @binding(5) var<storage, read> thermal_graph_samples: array<vec4<f32>>;
@group(0) @binding(6) var<storage, read_write> thermal_derived: array<atomic<u32>>;
@group(0) @binding(7) var<uniform> thermal_params: ThermalProposalParams;
@group(0) @binding(8) var<storage, read> directory_position_state: array<vec4<f32>>;
@group(0) @binding(9) var<storage, read> preflight_spatial_directory: array<u32>;
@group(0) @binding(10) var<storage, read> preflight_spatial_aggregate_view: array<u32>;
@group(0) @binding(11) var<storage, read_write> thermal_active_dispatch: array<atomic<u32>>;
@group(0) @binding(12) var<storage, read> response_thermal_conductivities: array<f32>;
@group(0) @binding(13) var<storage, read_write> thermal_conductivity_sidecar: array<atomic<u32>>;

const THERMAL_CONDUCTIVITY_SIDECAR_MAGIC: u32 = ${SCHROEDER_SPATIAL_THERMAL_CONDUCTIVITY_SIDECAR_MAGIC >>> 0}u;
const THERMAL_CONDUCTIVITY_SIDECAR_VERSION: u32 = ${SCHROEDER_SPATIAL_THERMAL_CONDUCTIVITY_SIDECAR_VERSION}u;
const THERMAL_CONDUCTIVITY_SIDECAR_HEADER_WORDS: u32 = ${SCHROEDER_SPATIAL_THERMAL_CONDUCTIVITY_SIDECAR_HEADER_WORDS}u;
const THERMAL_CONDUCTIVITY_SIDECAR_ROW_WORDS: u32 = ${SCHROEDER_SPATIAL_THERMAL_CONDUCTIVITY_SIDECAR_ROW_WORDS}u;
const THERMAL_CONDUCTIVITY_STATUS_READY: u32 = ${SCHROEDER_SPATIAL_THERMAL_CONDUCTIVITY_STATUS_READY}u;
const MECHANICAL_INTERFACE_RECEIPT_MAGIC: u32 =
  ${SCHROEDER_SPATIAL_MECHANICAL_INTERFACE_RECEIPT_MAGIC >>> 0}u;
const MECHANICAL_INTERFACE_RECEIPT_VERSION: u32 =
  ${SCHROEDER_SPATIAL_MECHANICAL_INTERFACE_RECEIPT_VERSION}u;
const MECHANICAL_INTERFACE_RECEIPT_HEADER_WORDS: u32 =
  ${SCHROEDER_SPATIAL_MECHANICAL_INTERFACE_RECEIPT_HEADER_WORDS}u;
const MECHANICAL_INTERFACE_RECEIPT_ROW_WORDS: u32 =
  ${SCHROEDER_SPATIAL_MECHANICAL_INTERFACE_RECEIPT_ROW_WORDS}u;
const MECHANICAL_INTERFACE_RECEIPT_STATUS_READY: u32 =
  ${SCHROEDER_SPATIAL_MECHANICAL_INTERFACE_RECEIPT_STATUS_READY}u;
const MECHANICAL_INTERFACE_RECEIPT_STATUS_ADMITTED: u32 =
  ${SCHROEDER_SPATIAL_MECHANICAL_INTERFACE_RECEIPT_STATUS_ADMITTED}u;
const MECHANICAL_INTERFACE_RECEIPT_STATUS_FAIL_CLOSED: u32 =
  ${SCHROEDER_SPATIAL_MECHANICAL_INTERFACE_RECEIPT_STATUS_FAIL_CLOSED}u;
const MECHANICAL_INTERFACE_RECEIPT_STATUS_PASS_CAP_FALLBACK: u32 =
  ${SCHROEDER_SPATIAL_MECHANICAL_INTERFACE_RECEIPT_STATUS_PASS_CAP_FALLBACK}u;
const THERMAL_CONDUCTIVITY_STATUS_MISSING: u32 = ${SCHROEDER_SPATIAL_THERMAL_CONDUCTIVITY_STATUS_MISSING}u;
const THERMAL_CONDUCTIVITY_STATUS_SELECTED_RESPONSE: u32 = 3u;
const THERMAL_PREFLIGHT_AGGREGATE_MAGIC: u32 = 0x53414731u;
const THERMAL_PREFLIGHT_AGGREGATE_VERSION: u32 = 2u;
const THERMAL_PREFLIGHT_AGGREGATE_STATUS_EXACT: u32 = 259u;
const THERMAL_PREFLIGHT_AGGREGATE_HEADER_WORDS: u32 = 112u;
const THERMAL_PREFLIGHT_AGGREGATE_RECORD_WORDS: u32 = 44u;
const THERMAL_PREFLIGHT_ACTIVE_MEMBER_MAGIC: u32 = 0x53414d31u;
const THERMAL_PREFLIGHT_ACTIVE_MEMBER_VERSION: u32 = 1u;
const THERMAL_PREFLIGHT_ACTIVE_MEMBER_STATUS_EXACT: u32 = 3u;
const THERMAL_PREFLIGHT_ACTIVE_MEMBER_ADMITTED: u32 = ${SCHROEDER_SPATIAL_THERMAL_ACTIVE_MEMBER_PROJECTION_ADMITTED}u;
const THERMAL_PREFLIGHT_ACTIVE_MEMBER_REJECTED: u32 = ${SCHROEDER_SPATIAL_THERMAL_ACTIVE_MEMBER_PROJECTION_REJECTED}u;
const THERMAL_PREFLIGHT_ACTIVE_MEMBER_ADMISSION_WORD: u32 = ${SCHROEDER_SPATIAL_THERMAL_ACTIVE_MEMBER_PROJECTION_ADMISSION_WORD}u;
const THERMAL_PREFLIGHT_CURRENT_ACTIVE_SOURCE_COUNT_WORD: u32 = ${SCHROEDER_SPATIAL_THERMAL_CURRENT_ACTIVE_SOURCE_COUNT_WORD}u;
const THERMAL_PREFLIGHT_EXPECTED_ACTIVE_MEMBER_COUNT_WORD: u32 = ${SCHROEDER_SPATIAL_THERMAL_EXPECTED_ACTIVE_MEMBER_COUNT_WORD}u;
const THERMAL_PREFLIGHT_ACTIVE_SOURCE_RANK_COUNT_WORD: u32 = ${SCHROEDER_SPATIAL_THERMAL_ACTIVE_SOURCE_RANK_COUNT_WORD}u;
const THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_NONE: u32 = ${SCHROEDER_SPATIAL_THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_NONE}u;
const THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_AGGREGATE: u32 = ${SCHROEDER_SPATIAL_THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_AGGREGATE}u;
const THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_LOCAL: u32 = ${SCHROEDER_SPATIAL_THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_LOCAL}u;
const THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_ACTIVE_RANK: u32 = ${SCHROEDER_SPATIAL_THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_ACTIVE_RANK}u;
const THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_ACTIVE_SOURCE: u32 = ${SCHROEDER_SPATIAL_THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_ACTIVE_SOURCE}u;
const THERMAL_PREFLIGHT_ACTIVE_SOURCE_MAGIC: u32 = ${SCHROEDER_SPATIAL_ACTIVE_SOURCE_VIEW_MAGIC >>> 0}u;
const THERMAL_PREFLIGHT_ACTIVE_SOURCE_VERSION: u32 = ${SCHROEDER_SPATIAL_ACTIVE_SOURCE_VIEW_VERSION}u;
const THERMAL_PREFLIGHT_ACTIVE_SOURCE_STATUS_EXACT: u32 = ${
  SCHROEDER_SPATIAL_ACTIVE_SOURCE_VIEW_STATUS_READY
  | SCHROEDER_SPATIAL_ACTIVE_SOURCE_VIEW_STATUS_ADMITTED
}u;
const THERMAL_PREFLIGHT_ACTIVE_SOURCE_REJECTED_MASK: u32 = ${
  SCHROEDER_SPATIAL_ACTIVE_SOURCE_VIEW_STATUS_FAIL_CLOSED
  | SCHROEDER_SPATIAL_ACTIVE_SOURCE_VIEW_STATUS_INVALID_SOURCE
  | SCHROEDER_SPATIAL_ACTIVE_SOURCE_VIEW_STATUS_CAPACITY_OVERFLOW
  | SCHROEDER_SPATIAL_ACTIVE_SOURCE_VIEW_STATUS_UNSUPPORTED_SOURCE
  | SCHROEDER_SPATIAL_ACTIVE_SOURCE_VIEW_STATUS_IDENTITY_MISMATCH
  | SCHROEDER_SPATIAL_ACTIVE_SOURCE_VIEW_STATUS_NONFINITE
}u;
const THERMAL_PREFLIGHT_ACTIVE_SOURCE_HEADER_WORDS: u32 = ${SCHROEDER_SPATIAL_ACTIVE_SOURCE_VIEW_HEADER_WORDS}u;
const THERMAL_PREFLIGHT_ACTIVE_SOURCE_STRIDE_FLOATS: u32 = ${SCHROEDER_SPATIAL_ACTIVE_SOURCE_VIEW_SOURCE_STRIDE_FLOATS}u;
const THERMAL_PREFLIGHT_ACTIVE_SOURCE_ROW_LAYOUT: u32 = ${SCHROEDER_SPATIAL_SOURCE_ROW_LAYOUT_LEVEL_ASSIGNMENT_V0}u;
const THERMAL_PREFLIGHT_ACTIVE_SOURCE_DISPATCH_OFFSET: u32 = ${SCHROEDER_SPATIAL_ACTIVE_SOURCE_VIEW_ACTIVE_DISPATCH_OFFSET_WORDS}u;
const THERMAL_PREFLIGHT_ACTIVE_SOURCE_CANDIDATE_DISPATCH_OFFSET: u32 = ${SCHROEDER_SPATIAL_ACTIVE_SOURCE_VIEW_CANDIDATE_DISPATCH_OFFSET_WORDS}u;
const THERMAL_PREFLIGHT_ACTIVE_SOURCE_PHYSICAL_DISPATCH_OFFSET: u32 = ${SCHROEDER_SPATIAL_ACTIVE_SOURCE_VIEW_PHYSICAL_DISPATCH_OFFSET_WORDS}u;
const THERMAL_PREFLIGHT_ACTIVE_SOURCE_MISSING_ORDINAL: u32 = ${SCHROEDER_SPATIAL_ACTIVE_SOURCE_VIEW_MISSING_ORDINAL}u;
const THERMAL_PREFLIGHT_DIRECTORY_V2_VERSION: u32 = ${SCHROEDER_SPATIAL_EPOCH_V2_VERSION}u;
const THERMAL_PREFLIGHT_PHYSICAL_TOPOLOGY_MISMATCH_WORD: u32 = ${SCHROEDER_SPATIAL_THERMAL_PHYSICAL_TOPOLOGY_MISMATCH_COUNT_WORD}u;
const THERMAL_PREFLIGHT_ACTIVE_RANK_MAGIC: u32 = ${SCHROEDER_SPATIAL_ACTIVE_RANK_VIEW_MAGIC >>> 0}u;
const THERMAL_PREFLIGHT_ACTIVE_RANK_VERSION: u32 = ${SCHROEDER_SPATIAL_ACTIVE_RANK_VIEW_VERSION}u;
const THERMAL_PREFLIGHT_ACTIVE_RANK_STATUS_EXACT: u32 = ${
  SCHROEDER_SPATIAL_ACTIVE_RANK_VIEW_STATUS_READY
  | SCHROEDER_SPATIAL_ACTIVE_RANK_VIEW_STATUS_ADMITTED
}u;
const THERMAL_PREFLIGHT_ACTIVE_RANK_HEADER_WORDS: u32 = ${SCHROEDER_SPATIAL_ACTIVE_RANK_VIEW_HEADER_WORDS}u;
const THERMAL_PREFLIGHT_ACTIVE_RANK_MAX_SOURCE_COUNT: u32 = ${SCHROEDER_SPATIAL_ACTIVE_RANK_VIEW_MAX_SOURCE_COUNT}u;
const THERMAL_PREFLIGHT_ACTIVE_RANK_RANKS_PER_LANE: u32 = ${SCHROEDER_SPATIAL_ACTIVE_RANK_VIEW_MAX_RANKS_PER_LANE}u;
const THERMAL_PREFLIGHT_ACTIVE_RANK_FINGERPRINT_BASIS: u32 = 2166136261u;
const THERMAL_PREFLIGHT_ACTIVE_RANK_FINGERPRINT_PRIME: u32 = 16777619u;
const THERMAL_PREFLIGHT_DIRECTORY_MAGIC: u32 = 0x53534531u;
const THERMAL_PREFLIGHT_DIRECTORY_VERSION: u32 = 1u;
const THERMAL_PREFLIGHT_DIRECTORY_HEADER_WORDS: u32 = 48u;
const THERMAL_PREFLIGHT_DIRECTORY_READY: u32 = 1u;
const THERMAL_PREFLIGHT_DIRECTORY_ADMITTED: u32 = 2u;
const THERMAL_PREFLIGHT_DIRECTORY_REJECTED_MASK: u32 = 4u | 8u | 16u;

struct ThermalPrepassSourceLookup {
  admitted: u32,
  source_index: u32,
};

fn thermal_prepass_finite(value: f32) -> bool {
  return value == value && abs(value) <= 3.402823e38;
}

fn thermal_prepass_conductivity_sidecar_admitted() -> bool {
  let required_words = THERMAL_CONDUCTIVITY_SIDECAR_HEADER_WORDS
    + thermal_params.particle_count * THERMAL_CONDUCTIVITY_SIDECAR_ROW_WORDS;
  return arrayLength(&thermal_conductivity_sidecar) >= required_words
    && atomicLoad(&thermal_conductivity_sidecar[0u])
      == THERMAL_CONDUCTIVITY_SIDECAR_MAGIC
    && atomicLoad(&thermal_conductivity_sidecar[1u])
      == THERMAL_CONDUCTIVITY_SIDECAR_VERSION
    && atomicLoad(&thermal_conductivity_sidecar[3u])
      == thermal_params.particle_count
    && atomicLoad(&thermal_conductivity_sidecar[4u])
      == thermal_params.material_count
    && atomicLoad(&thermal_conductivity_sidecar[5u])
      == thermal_params.response_count
    && atomicLoad(&thermal_conductivity_sidecar[6u]) != 0u;
}

fn thermal_prepass_conductivity_sidecar_row_offset(
  particle_index: u32
) -> u32 {
  return THERMAL_CONDUCTIVITY_SIDECAR_HEADER_WORDS
    + particle_index * THERMAL_CONDUCTIVITY_SIDECAR_ROW_WORDS;
}

fn thermal_prepass_active_source_fold(value: u32, word: u32) -> u32 {
  return (value ^ word) * 16777619u;
}

fn thermal_prepass_active_source_seal(
  source_fingerprint: u32,
  active_count: u32,
  dormant_count: u32,
  completion_ordinal: u32,
  physical_to_active_offset: u32,
  capacity_words: u32
) -> u32 {
  var value = thermal_prepass_active_source_fold(
    source_fingerprint,
    THERMAL_PREFLIGHT_ACTIVE_SOURCE_HEADER_WORDS
  );
  value = thermal_prepass_active_source_fold(
    value,
    physical_to_active_offset
  );
  value = thermal_prepass_active_source_fold(value, capacity_words);
  value = thermal_prepass_active_source_fold(value, active_count);
  value = thermal_prepass_active_source_fold(value, dormant_count);
  return thermal_prepass_active_source_fold(value, completion_ordinal);
}

fn thermal_prepass_active_source_dispatch_admitted(
  invocation_count: u32,
  dispatch_offset: u32,
  dispatch_x_limit: u32
) -> bool {
  if (
    dispatch_offset + 2u >= arrayLength(&preflight_spatial_aggregate_view)
    || dispatch_x_limit == 0u
  ) { return false; }
  let dispatch_x = preflight_spatial_aggregate_view[dispatch_offset];
  let dispatch_y = preflight_spatial_aggregate_view[dispatch_offset + 1u];
  let dispatch_z = preflight_spatial_aggregate_view[dispatch_offset + 2u];
  if (invocation_count == 0u) {
    return dispatch_x == 0u && dispatch_y == 1u && dispatch_z == 1u;
  }
  let group_count = (invocation_count + 63u) / 64u;
  let expected_x = min(group_count, dispatch_x_limit);
  let expected_y = (group_count + expected_x - 1u) / expected_x;
  return dispatch_x == expected_x
    && dispatch_y == expected_y
    && dispatch_y <= dispatch_x_limit
    && dispatch_z == 1u;
}

// Binding 10 is the retained directory-v2 ActiveSource projection in mode 4.
// Authenticate the complete immutable header, projection seal, GPU-authored
// active count, and both two-dimensional indirect dispatches before any
// active ordinal or physical slot can address either map.
fn thermal_prepass_active_source_view_admitted() -> bool {
  if (
    thermal_params.active_member_projection_enabled
      != THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_ACTIVE_SOURCE
  ) { return false; }
  let directory_bound_words = arrayLength(&preflight_spatial_directory);
  let view_bound_words = arrayLength(&preflight_spatial_aggregate_view);
  if (
    directory_bound_words < THERMAL_PREFLIGHT_DIRECTORY_HEADER_WORDS
    || view_bound_words < THERMAL_PREFLIGHT_ACTIVE_SOURCE_HEADER_WORDS
  ) { return false; }
  let physical_count = preflight_spatial_directory[16u];
  let physical_capacity = preflight_spatial_directory[17u];
  let physical_upper = preflight_spatial_directory[47u];
  let physical_to_cell_plus_one_offset =
    preflight_spatial_directory[32u];
  let active_count = preflight_spatial_aggregate_view[18u];
  let active_capacity = preflight_spatial_aggregate_view[19u];
  let dormant_count = preflight_spatial_aggregate_view[20u];
  let active_to_physical_offset = preflight_spatial_aggregate_view[25u];
  let physical_to_active_offset = preflight_spatial_aggregate_view[26u];
  let capacity_words = preflight_spatial_aggregate_view[27u];
  let dispatch_x_limit = preflight_spatial_aggregate_view[38u];
  if (
    preflight_spatial_directory[0u] != THERMAL_PREFLIGHT_DIRECTORY_MAGIC
    || preflight_spatial_directory[1u]
      != THERMAL_PREFLIGHT_DIRECTORY_V2_VERSION
    || preflight_spatial_directory[2u] != (
      THERMAL_PREFLIGHT_DIRECTORY_READY | THERMAL_PREFLIGHT_DIRECTORY_ADMITTED
    )
    || physical_count != thermal_params.particle_count
    || physical_count > physical_capacity
    || preflight_spatial_directory[22u] > directory_bound_words
    || physical_upper > preflight_spatial_directory[22u]
    || physical_to_cell_plus_one_offset > physical_upper
    || physical_capacity
      > physical_upper - physical_to_cell_plus_one_offset
    || preflight_spatial_directory[37u] != active_count
    || active_count > physical_count
    || preflight_spatial_aggregate_view[0u]
      != THERMAL_PREFLIGHT_ACTIVE_SOURCE_MAGIC
    || preflight_spatial_aggregate_view[1u]
      != THERMAL_PREFLIGHT_ACTIVE_SOURCE_VERSION
    || preflight_spatial_aggregate_view[2u]
      != THERMAL_PREFLIGHT_ACTIVE_SOURCE_STATUS_EXACT
    || (
      preflight_spatial_aggregate_view[2u]
        & THERMAL_PREFLIGHT_ACTIVE_SOURCE_REJECTED_MASK
    ) != 0u
  ) { return false; }
  for (var identity_word = 3u; identity_word <= 15u; identity_word = identity_word + 1u) {
    if (
      preflight_spatial_aggregate_view[identity_word]
        != preflight_spatial_directory[identity_word]
    ) { return false; }
  }
  if (
    preflight_spatial_aggregate_view[16u] != physical_count
    || preflight_spatial_aggregate_view[17u] != physical_capacity
    || active_count > active_capacity
    || active_capacity > physical_capacity
    || dormant_count != physical_count - active_count
    || preflight_spatial_aggregate_view[21u] != 0u
    || preflight_spatial_aggregate_view[22u] != 0u
    || preflight_spatial_aggregate_view[23u]
      != THERMAL_PREFLIGHT_ACTIVE_SOURCE_ROW_LAYOUT
    || preflight_spatial_aggregate_view[24u]
      != THERMAL_PREFLIGHT_ACTIVE_SOURCE_STRIDE_FLOATS
    || active_to_physical_offset
      != THERMAL_PREFLIGHT_ACTIVE_SOURCE_HEADER_WORDS
    || physical_to_active_offset
      != active_to_physical_offset + active_capacity
    || capacity_words != physical_to_active_offset + physical_capacity
    || capacity_words > view_bound_words
    || preflight_spatial_aggregate_view[28u]
      != THERMAL_PREFLIGHT_ACTIVE_SOURCE_HEADER_WORDS
        + active_count + physical_capacity
    || preflight_spatial_aggregate_view[29u]
      != preflight_spatial_directory[33u]
    || preflight_spatial_aggregate_view[30u]
      != preflight_spatial_directory[35u]
    || preflight_spatial_aggregate_view[29u]
      != preflight_spatial_aggregate_view[30u]
    || preflight_spatial_aggregate_view[32u] != physical_count
    || preflight_spatial_aggregate_view[33u] != active_count
    || preflight_spatial_aggregate_view[34u] != active_count
    || preflight_spatial_aggregate_view[35u] != active_count
    || preflight_spatial_aggregate_view[36u] > physical_count
    || (active_count == 0u
      && preflight_spatial_aggregate_view[36u] != 0u)
    || (active_count != 0u
      && preflight_spatial_aggregate_view[36u] == 0u)
    || preflight_spatial_aggregate_view[37u] != 64u
    || dispatch_x_limit == 0u
    || preflight_spatial_aggregate_view[40u]
      != THERMAL_PREFLIGHT_ACTIVE_SOURCE_DISPATCH_OFFSET
    || preflight_spatial_aggregate_view[41u]
      != THERMAL_PREFLIGHT_ACTIVE_SOURCE_CANDIDATE_DISPATCH_OFFSET
    || preflight_spatial_aggregate_view[42u]
      != THERMAL_PREFLIGHT_ACTIVE_SOURCE_PHYSICAL_DISPATCH_OFFSET
    || preflight_spatial_aggregate_view[43u] != active_count * 27u
    || preflight_spatial_aggregate_view[44u] != active_capacity * 27u
    || preflight_spatial_aggregate_view[46u] != 0u
    || preflight_spatial_aggregate_view[47u]
      != thermal_prepass_active_source_seal(
        preflight_spatial_aggregate_view[31u],
        active_count,
        dormant_count,
        preflight_spatial_aggregate_view[30u],
        physical_to_active_offset,
        capacity_words
      )
  ) { return false; }
  return thermal_prepass_active_source_dispatch_admitted(
      active_count,
      THERMAL_PREFLIGHT_ACTIVE_SOURCE_DISPATCH_OFFSET,
      dispatch_x_limit
    )
    && thermal_prepass_active_source_dispatch_admitted(
      preflight_spatial_aggregate_view[43u],
      THERMAL_PREFLIGHT_ACTIVE_SOURCE_CANDIDATE_DISPATCH_OFFSET,
      dispatch_x_limit
    )
    && thermal_prepass_active_source_dispatch_admitted(
      physical_count,
      THERMAL_PREFLIGHT_ACTIVE_SOURCE_PHYSICAL_DISPATCH_OFFSET,
      dispatch_x_limit
    );
}

fn thermal_prepass_active_source_at_ordinal(
  active_ordinal: u32
) -> ThermalPrepassSourceLookup {
  let rejected = ThermalPrepassSourceLookup(0u, 0u);
  let expected_active_count = atomicLoad(
    &thermal_derived[THERMAL_PREFLIGHT_EXPECTED_ACTIVE_MEMBER_COUNT_WORD]
  );
  if (
    atomicLoad(
      &thermal_derived[THERMAL_PREFLIGHT_ACTIVE_MEMBER_ADMISSION_WORD]
    ) != THERMAL_PREFLIGHT_ACTIVE_MEMBER_ADMITTED
    || active_ordinal >= expected_active_count
    || expected_active_count != preflight_spatial_aggregate_view[18u]
  ) { return rejected; }
  let active_to_physical_offset = preflight_spatial_aggregate_view[25u];
  let physical_to_active_offset = preflight_spatial_aggregate_view[26u];
  let physical_index = preflight_spatial_aggregate_view[
    active_to_physical_offset + active_ordinal
  ];
  if (
    physical_index >= thermal_params.particle_count
    || physical_to_active_offset + physical_index
      >= arrayLength(&preflight_spatial_aggregate_view)
    || preflight_spatial_aggregate_view[
      physical_to_active_offset + physical_index
    ] != active_ordinal
    || preflight_spatial_directory[32u] + physical_index
      >= arrayLength(&preflight_spatial_directory)
    || preflight_spatial_directory[
      preflight_spatial_directory[32u] + physical_index
    ] == 0u
  ) { return rejected; }
  return ThermalPrepassSourceLookup(1u, physical_index);
}

fn thermal_prepass_source_at_rank(source_rank: u32) -> ThermalPrepassSourceLookup {
  if (
    thermal_params.active_member_projection_enabled
      == THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_ACTIVE_SOURCE
  ) {
    return thermal_prepass_active_source_at_ordinal(source_rank);
  }
  if (
    thermal_params.active_member_projection_enabled
      != THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_LOCAL
    && thermal_params.active_member_projection_enabled
      != THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_ACTIVE_RANK
  ) {
    return ThermalPrepassSourceLookup(
      select(0u, 1u, source_rank < thermal_params.particle_count),
      source_rank
    );
  }
  let bound_words = arrayLength(&preflight_spatial_directory);
  if (bound_words < THERMAL_PREFLIGHT_DIRECTORY_HEADER_WORDS) {
    return ThermalPrepassSourceLookup(0u, 0u);
  }
  let status = preflight_spatial_directory[2u];
  let source_count = preflight_spatial_directory[16u];
  let source_capacity = preflight_spatial_directory[17u];
  let directory_capacity = preflight_spatial_directory[22u];
  let member_offset = preflight_spatial_directory[31u];
  let physical_upper = preflight_spatial_directory[47u];
  if (
    preflight_spatial_directory[0u] != THERMAL_PREFLIGHT_DIRECTORY_MAGIC
    || preflight_spatial_directory[1u] != THERMAL_PREFLIGHT_DIRECTORY_VERSION
    || (status & (
      THERMAL_PREFLIGHT_DIRECTORY_READY
        | THERMAL_PREFLIGHT_DIRECTORY_ADMITTED
    )) != (
      THERMAL_PREFLIGHT_DIRECTORY_READY
        | THERMAL_PREFLIGHT_DIRECTORY_ADMITTED
    )
    || (status & THERMAL_PREFLIGHT_DIRECTORY_REJECTED_MASK) != 0u
    || source_count != thermal_params.particle_count
    || source_count > source_capacity
    || source_rank >= source_count
    || directory_capacity > bound_words
    || physical_upper > directory_capacity
    || member_offset > physical_upper
    || source_count > physical_upper - member_offset
  ) {
    return ThermalPrepassSourceLookup(0u, 0u);
  }
  let source_index = preflight_spatial_directory[member_offset + source_rank];
  return ThermalPrepassSourceLookup(
    select(0u, 1u, source_index < source_count),
    source_index
  );
}

fn thermal_prepass_projection_mix(input_value: u32) -> u32 {
  var value = input_value;
  value = (value ^ (value >> 16u)) * 0x7feb352du;
  value = (value ^ (value >> 15u)) * 0x846ca68bu;
  return value ^ (value >> 16u);
}

fn thermal_prepass_projection_fold(seed: u32, value: u32) -> u32 {
  return thermal_prepass_projection_mix(
    seed ^ thermal_prepass_projection_mix(value)
  );
}

fn thermal_prepass_projection_fingerprint(active_member_count: u32) -> u32 {
  var value = thermal_prepass_projection_fold(
    preflight_spatial_aggregate_view[101u],
    THERMAL_PREFLIGHT_ACTIVE_MEMBER_MAGIC
  );
  value = thermal_prepass_projection_fold(
    value,
    preflight_spatial_aggregate_view[94u]
  );
  value = thermal_prepass_projection_fold(
    value,
    preflight_spatial_aggregate_view[95u]
  );
  value = thermal_prepass_projection_fold(
    value,
    preflight_spatial_directory[16u]
  );
  value = thermal_prepass_projection_fold(
    value,
    preflight_spatial_directory[18u]
  );
  value = thermal_prepass_projection_fold(value, active_member_count);
  value = thermal_prepass_projection_fold(
    value,
    preflight_spatial_directory[3u]
  );
  value = thermal_prepass_projection_fold(
    value,
    preflight_spatial_directory[8u]
  );
  return thermal_prepass_projection_fold(
    value,
    preflight_spatial_directory[35u]
  );
}

fn thermal_prepass_replay_guard_token(cell_count: u32) -> u32 {
  var value = thermal_prepass_projection_fold(
    THERMAL_PREFLIGHT_AGGREGATE_MAGIC,
    preflight_spatial_directory[16u]
  );
  value = thermal_prepass_projection_fold(value, cell_count);
  value = thermal_prepass_projection_fold(
    value,
    preflight_spatial_directory[3u]
  );
  value = thermal_prepass_projection_fold(
    value,
    preflight_spatial_directory[8u]
  );
  value = thermal_prepass_projection_fold(
    value,
    preflight_spatial_directory[11u]
  );
  value = thermal_prepass_projection_fold(
    value,
    preflight_spatial_directory[12u]
  );
  value = thermal_prepass_projection_fold(
    value,
    preflight_spatial_directory[13u]
  );
  value = thermal_prepass_projection_fold(
    value,
    preflight_spatial_directory[14u]
  );
  value = thermal_prepass_projection_fold(
    value,
    preflight_spatial_directory[15u]
  );
  return thermal_prepass_projection_fold(
    value,
    preflight_spatial_directory[35u]
  );
}

fn thermal_prepass_header_fingerprint(
  replay_token: u32,
  total_record_count: u32,
  root_record_index: u32
) -> u32 {
  var value = thermal_prepass_projection_fold(
    replay_token,
    total_record_count
  );
  value = thermal_prepass_projection_fold(value, root_record_index);
  return thermal_prepass_projection_fold(value, 160u);
}

fn thermal_prepass_active_rank_fold(value: u32, word: u32) -> u32 {
  return (value ^ word) * THERMAL_PREFLIGHT_ACTIVE_RANK_FINGERPRINT_PRIME;
}

fn thermal_prepass_active_rank_replay_guard_token() -> u32 {
  var value = thermal_prepass_active_rank_fold(
    THERMAL_PREFLIGHT_ACTIVE_RANK_FINGERPRINT_BASIS,
    preflight_spatial_directory[3u]
  );
  value = thermal_prepass_active_rank_fold(value, preflight_spatial_directory[7u]);
  value = thermal_prepass_active_rank_fold(value, preflight_spatial_directory[8u]);
  value = thermal_prepass_active_rank_fold(value, preflight_spatial_directory[9u]);
  value = thermal_prepass_active_rank_fold(value, preflight_spatial_directory[10u]);
  value = thermal_prepass_active_rank_fold(value, preflight_spatial_directory[11u]);
  value = thermal_prepass_active_rank_fold(value, preflight_spatial_directory[12u]);
  value = thermal_prepass_active_rank_fold(value, preflight_spatial_directory[13u]);
  value = thermal_prepass_active_rank_fold(value, preflight_spatial_directory[14u]);
  value = thermal_prepass_active_rank_fold(value, preflight_spatial_directory[15u]);
  return thermal_prepass_active_rank_fold(value, preflight_spatial_directory[35u]);
}

fn thermal_prepass_active_rank_header_fingerprint(
  replay_token: u32,
  active_count: u32,
  dormant_count: u32,
  prefix_offset: u32,
  prefix_capacity: u32,
  active_ranks_offset: u32,
  active_rank_capacity: u32,
  active_source_indices_offset: u32,
  active_source_index_capacity: u32
) -> u32 {
  var value = thermal_prepass_active_rank_fold(replay_token, prefix_offset);
  value = thermal_prepass_active_rank_fold(value, prefix_capacity);
  value = thermal_prepass_active_rank_fold(value, active_ranks_offset);
  value = thermal_prepass_active_rank_fold(value, active_rank_capacity);
  value = thermal_prepass_active_rank_fold(value, active_source_indices_offset);
  value = thermal_prepass_active_rank_fold(value, active_source_index_capacity);
  value = thermal_prepass_active_rank_fold(value, active_count);
  value = thermal_prepass_active_rank_fold(value, dormant_count);
  return thermal_prepass_active_rank_fold(value, 1u);
}

// Binding 10 is polymorphic: hierarchy aggregate data in mode 1 and the
// base epoch's immutable canonical active-rank data in mode 3.  Authenticate
// the full v1 header before its indirect count or compact lists can influence
// thermal work; a bad sidecar must make the later full-P sealing path reject.
fn thermal_prepass_active_rank_view_admitted() -> bool {
  if (
    thermal_params.active_member_projection_enabled
      != THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_ACTIVE_RANK
  ) { return false; }
  let directory_bound_words = arrayLength(&preflight_spatial_directory);
  let view_bound_words = arrayLength(&preflight_spatial_aggregate_view);
  if (
    directory_bound_words < THERMAL_PREFLIGHT_DIRECTORY_HEADER_WORDS
    || view_bound_words < THERMAL_PREFLIGHT_ACTIVE_RANK_HEADER_WORDS
  ) { return false; }
  let source_count = preflight_spatial_directory[16u];
  let source_capacity = preflight_spatial_directory[17u];
  let cell_count = preflight_spatial_directory[18u];
  let cell_capacity = preflight_spatial_directory[19u];
  let directory_capacity = preflight_spatial_directory[22u];
  let directory_high_water = preflight_spatial_directory[47u];
  let directory_members_offset = preflight_spatial_directory[31u];
  if (
    preflight_spatial_directory[0u] != THERMAL_PREFLIGHT_DIRECTORY_MAGIC
    || preflight_spatial_directory[1u] != THERMAL_PREFLIGHT_DIRECTORY_VERSION
    || preflight_spatial_directory[2u] != (
      THERMAL_PREFLIGHT_DIRECTORY_READY | THERMAL_PREFLIGHT_DIRECTORY_ADMITTED
    )
    || source_count == 0u
    || source_count != thermal_params.particle_count
    || source_count > source_capacity
    || source_capacity > THERMAL_PREFLIGHT_ACTIVE_RANK_MAX_SOURCE_COUNT
    || cell_count > cell_capacity
    || directory_capacity > directory_bound_words
    || directory_high_water > directory_capacity
    || directory_members_offset > directory_high_water
    || source_count > directory_high_water - directory_members_offset
  ) { return false; }
  let prefix_offset = THERMAL_PREFLIGHT_ACTIVE_RANK_HEADER_WORDS;
  let prefix_capacity = source_capacity + 1u;
  let active_ranks_offset = prefix_offset + prefix_capacity;
  let active_source_indices_offset = active_ranks_offset + source_capacity;
  let physical_capacity = active_source_indices_offset + source_capacity;
  let active_count = preflight_spatial_aggregate_view[26u];
  let dormant_count = preflight_spatial_aggregate_view[27u];
  let replay_token = thermal_prepass_active_rank_replay_guard_token();
  let dispatch_x = max(1u, (active_count + 63u) / 64u);
  return physical_capacity <= view_bound_words
    && preflight_spatial_aggregate_view[0u]
      == THERMAL_PREFLIGHT_ACTIVE_RANK_MAGIC
    && preflight_spatial_aggregate_view[1u]
      == THERMAL_PREFLIGHT_ACTIVE_RANK_VERSION
    && preflight_spatial_aggregate_view[2u]
      == THERMAL_PREFLIGHT_ACTIVE_RANK_STATUS_EXACT
    && preflight_spatial_aggregate_view[3u] == preflight_spatial_directory[3u]
    && preflight_spatial_aggregate_view[4u] == preflight_spatial_directory[4u]
    && preflight_spatial_aggregate_view[5u] == preflight_spatial_directory[5u]
    && preflight_spatial_aggregate_view[6u] == preflight_spatial_directory[6u]
    && preflight_spatial_aggregate_view[7u] == preflight_spatial_directory[7u]
    && preflight_spatial_aggregate_view[8u] == preflight_spatial_directory[8u]
    && preflight_spatial_aggregate_view[9u] == preflight_spatial_directory[9u]
    && preflight_spatial_aggregate_view[10u] == preflight_spatial_directory[10u]
    && preflight_spatial_aggregate_view[11u] == preflight_spatial_directory[11u]
    && preflight_spatial_aggregate_view[12u] == preflight_spatial_directory[12u]
    && preflight_spatial_aggregate_view[13u] == preflight_spatial_directory[13u]
    && preflight_spatial_aggregate_view[14u] == preflight_spatial_directory[14u]
    && preflight_spatial_aggregate_view[15u] == preflight_spatial_directory[15u]
    && preflight_spatial_aggregate_view[16u] == source_count
    && preflight_spatial_aggregate_view[17u] == source_capacity
    && preflight_spatial_aggregate_view[18u] == cell_count
    && preflight_spatial_aggregate_view[19u] == cell_capacity
    && preflight_spatial_aggregate_view[20u]
      == THERMAL_PREFLIGHT_ACTIVE_RANK_HEADER_WORDS
    && preflight_spatial_aggregate_view[21u] == prefix_offset
    && preflight_spatial_aggregate_view[22u] == prefix_capacity
    && preflight_spatial_aggregate_view[23u] == active_ranks_offset
    && preflight_spatial_aggregate_view[24u] == source_capacity
    && preflight_spatial_aggregate_view[25u] == physical_capacity
    && active_count <= source_count
    && dormant_count == source_count - active_count
    && preflight_spatial_aggregate_view[28u] == 0u
    && preflight_spatial_aggregate_view[29u] == 1u
    && preflight_spatial_aggregate_view[30u] == preflight_spatial_directory[46u]
    && preflight_spatial_aggregate_view[31u] == directory_members_offset
    && preflight_spatial_aggregate_view[32u] == preflight_spatial_directory[35u]
    && preflight_spatial_aggregate_view[33u] == preflight_spatial_directory[35u]
    && preflight_spatial_aggregate_view[34u] == preflight_spatial_directory[33u]
    && preflight_spatial_aggregate_view[35u] == 64u
    && preflight_spatial_aggregate_view[36u] == 44u
    && preflight_spatial_aggregate_view[37u] == 3u
    && preflight_spatial_aggregate_view[38u] == directory_capacity
    && preflight_spatial_aggregate_view[39u] == directory_high_water
    && preflight_spatial_aggregate_view[40u] == replay_token
    && preflight_spatial_aggregate_view[41u]
      == thermal_prepass_active_rank_header_fingerprint(
        replay_token,
        active_count,
        dormant_count,
        prefix_offset,
        prefix_capacity,
        active_ranks_offset,
        source_capacity,
        active_source_indices_offset,
        source_capacity
      )
    && preflight_spatial_aggregate_view[42u]
      == THERMAL_PREFLIGHT_ACTIVE_RANK_MAX_SOURCE_COUNT
    && preflight_spatial_aggregate_view[43u]
      == THERMAL_PREFLIGHT_ACTIVE_RANK_RANKS_PER_LANE
    && preflight_spatial_aggregate_view[44u] == dispatch_x
    && preflight_spatial_aggregate_view[45u] == 1u
    && preflight_spatial_aggregate_view[46u] == 1u
    && preflight_spatial_aggregate_view[47u]
      == THERMAL_PREFLIGHT_ACTIVE_RANK_HEADER_WORDS
    && preflight_spatial_aggregate_view[48u] == physical_capacity
    && preflight_spatial_aggregate_view[49u] == active_source_indices_offset
    && preflight_spatial_aggregate_view[50u] == source_capacity
    && preflight_spatial_aggregate_view[prefix_offset] == 0u
    && preflight_spatial_aggregate_view[prefix_offset + source_count]
      == active_count;
}

fn thermal_prepass_active_rank_membership_matches(
  source_rank: u32,
  source_index: u32,
  currently_active: bool
) -> bool {
  let source_count = thermal_params.particle_count;
  let source_capacity = preflight_spatial_directory[17u];
  if (source_capacity > THERMAL_PREFLIGHT_ACTIVE_RANK_MAX_SOURCE_COUNT) {
    return false;
  }
  // Use the canonical layout, rather than untrusted header offsets, before
  // the lane-zero header admission is visible to every workgroup.
  let prefix_offset = THERMAL_PREFLIGHT_ACTIVE_RANK_HEADER_WORDS;
  let active_ranks_offset = prefix_offset + source_capacity + 1u;
  let active_source_indices_offset = active_ranks_offset + source_capacity;
  let physical_capacity = active_source_indices_offset + source_capacity;
  let directory_member_offset = preflight_spatial_directory[31u];
  if (
    source_rank >= source_count
    || source_index >= source_count
    || physical_capacity > arrayLength(&preflight_spatial_aggregate_view)
    || directory_member_offset + source_rank >= arrayLength(&preflight_spatial_directory)
    || preflight_spatial_directory[directory_member_offset + source_rank]
      != source_index
    || prefix_offset + source_rank + 1u
      >= arrayLength(&preflight_spatial_aggregate_view)
  ) { return false; }
  let prefix = preflight_spatial_aggregate_view[prefix_offset + source_rank];
  let next_prefix = preflight_spatial_aggregate_view[
    prefix_offset + source_rank + 1u
  ];
  let expected_delta = select(0u, 1u, currently_active);
  if (
    prefix > next_prefix
    || next_prefix - prefix != expected_delta
    || next_prefix > preflight_spatial_aggregate_view[26u]
  ) { return false; }
  if (!currently_active) { return true; }
  return active_ranks_offset + prefix < arrayLength(&preflight_spatial_aggregate_view)
    && active_source_indices_offset + prefix
      < arrayLength(&preflight_spatial_aggregate_view)
    && preflight_spatial_aggregate_view[active_ranks_offset + prefix]
      == source_rank
    && preflight_spatial_aggregate_view[active_source_indices_offset + prefix]
      == source_index;
}

fn thermal_prepass_active_member_projection_admitted() -> bool {
  if (
    thermal_params.active_member_projection_enabled
      == THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_NONE
    || thermal_params.active_member_projection_enabled
      == THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_LOCAL
  ) { return true; }
  if (
    thermal_params.active_member_projection_enabled
      == THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_ACTIVE_RANK
  ) {
    return thermal_prepass_active_rank_view_admitted();
  }
  if (
    thermal_params.active_member_projection_enabled
      == THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_ACTIVE_SOURCE
  ) {
    return thermal_prepass_active_source_view_admitted();
  }
  if (
    thermal_params.active_member_projection_enabled
      != THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_AGGREGATE
  ) { return false; }
  let directory_bound_words = arrayLength(&preflight_spatial_directory);
  let bound_words = arrayLength(&preflight_spatial_aggregate_view);
  if (
    directory_bound_words < 48u
    || bound_words < THERMAL_PREFLIGHT_AGGREGATE_HEADER_WORDS
  ) { return false; }
  let source_count = preflight_spatial_directory[16u];
  let source_capacity = preflight_spatial_directory[17u];
  let cell_count = preflight_spatial_directory[18u];
  let cell_capacity = preflight_spatial_directory[19u];
  let core_capacity_words = preflight_spatial_aggregate_view[31u];
  if (
    source_count == 0u
    || source_count != thermal_params.particle_count
    || source_count > source_capacity
    || cell_count == 0u
    || cell_count > 0x03ffffffu
    || cell_count > cell_capacity
    || core_capacity_words < THERMAL_PREFLIGHT_AGGREGATE_HEADER_WORDS
    || core_capacity_words > bound_words
    || source_capacity > bound_words - core_capacity_words
  ) { return false; }
  let total_record_count = preflight_spatial_aggregate_view[54u];
  let root_record_index = preflight_spatial_aggregate_view[53u];
  let record_capacity = (
    core_capacity_words - THERMAL_PREFLIGHT_AGGREGATE_HEADER_WORDS
  ) / THERMAL_PREFLIGHT_AGGREGATE_RECORD_WORDS;
  if (
    total_record_count == 0u
    || total_record_count > record_capacity
    || root_record_index >= total_record_count
  ) { return false; }
  let root_base = THERMAL_PREFLIGHT_AGGREGATE_HEADER_WORDS
    + root_record_index * THERMAL_PREFLIGHT_AGGREGATE_RECORD_WORDS;
  let active_member_count = preflight_spatial_aggregate_view[96u];
  let source_layout = preflight_spatial_aggregate_view[43u];
  let expected_internal_count = cell_count - 1u;
  let expected_total_record_count = cell_count * 2u - 1u;
  let required_words = THERMAL_PREFLIGHT_AGGREGATE_HEADER_WORDS
    + expected_total_record_count * THERMAL_PREFLIGHT_AGGREGATE_RECORD_WORDS;
  let replay_token = thermal_prepass_replay_guard_token(cell_count);
  return preflight_spatial_aggregate_view[0u]
      == THERMAL_PREFLIGHT_AGGREGATE_MAGIC
    && preflight_spatial_aggregate_view[1u]
      == THERMAL_PREFLIGHT_AGGREGATE_VERSION
    && preflight_spatial_aggregate_view[2u]
      == THERMAL_PREFLIGHT_AGGREGATE_STATUS_EXACT
    && preflight_spatial_aggregate_view[3u]
      == preflight_spatial_directory[3u]
    && preflight_spatial_aggregate_view[4u]
      == preflight_spatial_directory[4u]
    && preflight_spatial_aggregate_view[5u]
      == preflight_spatial_directory[5u]
    && preflight_spatial_aggregate_view[6u]
      == preflight_spatial_directory[6u]
    && preflight_spatial_aggregate_view[7u]
      == preflight_spatial_directory[7u]
    && preflight_spatial_aggregate_view[8u]
      == preflight_spatial_directory[8u]
    && preflight_spatial_aggregate_view[9u]
      == preflight_spatial_directory[9u]
    && preflight_spatial_aggregate_view[10u]
      == preflight_spatial_directory[10u]
    && preflight_spatial_aggregate_view[11u]
      == preflight_spatial_directory[11u]
    && preflight_spatial_aggregate_view[12u]
      == preflight_spatial_directory[12u]
    && preflight_spatial_aggregate_view[13u]
      == preflight_spatial_directory[13u]
    && preflight_spatial_aggregate_view[14u]
      == preflight_spatial_directory[14u]
    && preflight_spatial_aggregate_view[15u]
      == preflight_spatial_directory[15u]
    && preflight_spatial_aggregate_view[16u] == source_count
    && preflight_spatial_aggregate_view[17u] == source_capacity
    && preflight_spatial_aggregate_view[18u] == cell_count
    && preflight_spatial_aggregate_view[19u] == cell_capacity
    && preflight_spatial_aggregate_view[20u]
      == THERMAL_PREFLIGHT_AGGREGATE_RECORD_WORDS
    && preflight_spatial_aggregate_view[21u]
      == THERMAL_PREFLIGHT_AGGREGATE_HEADER_WORDS
    && preflight_spatial_aggregate_view[23u] == cell_count
    && preflight_spatial_aggregate_view[24u] == 2u
    && preflight_spatial_aggregate_view[27u] == expected_internal_count
    && preflight_spatial_aggregate_view[29u] == expected_total_record_count
    && preflight_spatial_aggregate_view[30u] == required_words
    && preflight_spatial_aggregate_view[30u] <= core_capacity_words
    && preflight_spatial_aggregate_view[32u] == 0u
    && preflight_spatial_aggregate_view[33u] == 0u
    && preflight_spatial_aggregate_view[34u] == 0u
    && preflight_spatial_aggregate_view[35u] == 0u
    && preflight_spatial_aggregate_view[36u] == source_count
    && preflight_spatial_aggregate_view[37u] == source_count
    && preflight_spatial_aggregate_view[38u] == cell_count
    && preflight_spatial_aggregate_view[39u] == expected_internal_count
    && preflight_spatial_aggregate_view[40u]
      == preflight_spatial_directory[35u]
    && (source_layout == 1u || source_layout == 2u)
    && preflight_spatial_aggregate_view[57u]
      == THERMAL_PREFLIGHT_AGGREGATE_STATUS_EXACT
    && preflight_spatial_aggregate_view[51u] == 2u
    && preflight_spatial_aggregate_view[52u] == 160u
    && preflight_spatial_aggregate_view[54u]
      == expected_total_record_count
    && preflight_spatial_aggregate_view[55u] == expected_internal_count
    && preflight_spatial_aggregate_view[56u] != 0u
    && preflight_spatial_aggregate_view[58u] == cell_count
    && preflight_spatial_aggregate_view[59u] == 0u
    && preflight_spatial_aggregate_view[62u] != 0u
    && preflight_spatial_aggregate_view[62u] == replay_token
    && preflight_spatial_aggregate_view[63u]
      == thermal_prepass_header_fingerprint(
        replay_token,
        total_record_count,
        root_record_index
      )
    && preflight_spatial_aggregate_view[80u] == root_record_index
    && preflight_spatial_aggregate_view[81u] == 0xffffffffu
    && preflight_spatial_aggregate_view[84u] == 2u
    && preflight_spatial_aggregate_view[85u] == total_record_count
    && preflight_spatial_aggregate_view[86u]
      == preflight_spatial_directory[46u]
    && preflight_spatial_aggregate_view[87u]
      == preflight_spatial_directory[29u]
    && preflight_spatial_aggregate_view[88u]
      == preflight_spatial_directory[30u]
    && preflight_spatial_aggregate_view[89u]
      == preflight_spatial_directory[31u]
    && preflight_spatial_aggregate_view[90u]
      == preflight_spatial_directory[32u]
    && preflight_spatial_aggregate_view[root_base + 19u]
      == active_member_count
    && preflight_spatial_aggregate_view[root_base + 43u] == source_count
    && preflight_spatial_aggregate_view[root_base + 36u] == 0xffffffffu
    && preflight_spatial_aggregate_view[root_base + 37u] == 0xffffffffu
    && preflight_spatial_aggregate_view[root_base + 38u] == 0u
    && preflight_spatial_aggregate_view[root_base + 39u] == cell_count
    && active_member_count <= source_count
    && preflight_spatial_aggregate_view[91u]
      == THERMAL_PREFLIGHT_ACTIVE_MEMBER_MAGIC
    && preflight_spatial_aggregate_view[92u]
      == THERMAL_PREFLIGHT_ACTIVE_MEMBER_VERSION
    && preflight_spatial_aggregate_view[93u]
      == THERMAL_PREFLIGHT_ACTIVE_MEMBER_STATUS_EXACT
    && preflight_spatial_aggregate_view[94u] == core_capacity_words
    && preflight_spatial_aggregate_view[95u] == source_capacity
    && preflight_spatial_aggregate_view[97u] == source_count
    && preflight_spatial_aggregate_view[98u] == cell_count
    && preflight_spatial_aggregate_view[99u]
      == preflight_spatial_directory[3u]
    && preflight_spatial_aggregate_view[100u]
      == preflight_spatial_directory[35u]
    && preflight_spatial_aggregate_view[101u]
      == preflight_spatial_aggregate_view[62u]
    && preflight_spatial_aggregate_view[102u]
      == preflight_spatial_directory[46u]
    && preflight_spatial_aggregate_view[103u]
      == preflight_spatial_directory[31u]
    && preflight_spatial_aggregate_view[104u] == cell_count
    && preflight_spatial_aggregate_view[105u] == 0u
    && preflight_spatial_aggregate_view[106u] == 1u
    && preflight_spatial_aggregate_view[107u]
      == core_capacity_words + source_capacity
    && preflight_spatial_aggregate_view[108u] == source_layout
    && preflight_spatial_aggregate_view[109u]
      == preflight_spatial_directory[8u]
    && preflight_spatial_aggregate_view[110u]
      == thermal_prepass_projection_fingerprint(active_member_count);
}

fn thermal_prepass_response_row0(response_index: u32) -> vec4<f32> {
  return phase_responses[response_index * 4u];
}

fn thermal_prepass_response_row1(response_index: u32) -> vec4<f32> {
  return phase_responses[response_index * 4u + 1u];
}

fn thermal_prepass_graph_node_row1(graph_index: u32) -> vec4<f32> {
  return thermal_graph_nodes[graph_index * 4u + 1u];
}

fn thermal_prepass_temperature_slope_from_graph(
  graph_index: u32,
  specific_internal_energy: f32
) -> f32 {
  let node1 = thermal_prepass_graph_node_row1(graph_index);
  let sample_offset = u32(max(node1.x, 0.0));
  let sample_count = u32(max(node1.y, 0.0));
  if (
    sample_count < 2u
    || sample_offset > arrayLength(&thermal_graph_samples)
    || sample_count > arrayLength(&thermal_graph_samples) - sample_offset
  ) { return -1.0; }
  let x = clamp(specific_internal_energy, node1.z, node1.w);
  var left_index = sample_offset;
  var right_index = sample_offset + sample_count - 1u;
  for (
    var index = sample_offset;
    index + 1u < sample_offset + sample_count;
    index = index + 1u
  ) {
    let left_axis = thermal_graph_samples[index].x;
    let right_axis = thermal_graph_samples[index + 1u].x;
    if (x >= left_axis && x <= right_axis) {
      left_index = index;
      right_index = index + 1u;
      break;
    }
  }
  let left = thermal_graph_samples[left_index];
  let right = thermal_graph_samples[right_index];
  if (right.x == left.x) { return 0.0; }
  return (right.y - left.y) / (right.x - left.x);
}

fn thermal_prepass_temperature_from_graph(
  graph_index: u32,
  specific_internal_energy: f32
) -> f32 {
  let node1 = thermal_prepass_graph_node_row1(graph_index);
  let sample_offset = u32(max(node1.x, 0.0));
  let sample_count = u32(max(node1.y, 0.0));
  if (
    sample_count < 2u
    || sample_offset > arrayLength(&thermal_graph_samples)
    || sample_count > arrayLength(&thermal_graph_samples) - sample_offset
  ) { return -1.0; }
  let x = clamp(specific_internal_energy, node1.z, node1.w);
  var left_index = sample_offset;
  var right_index = sample_offset + sample_count - 1u;
  for (
    var index = sample_offset;
    index + 1u < sample_offset + sample_count;
    index = index + 1u
  ) {
    let left_axis = thermal_graph_samples[index].x;
    let right_axis = thermal_graph_samples[index + 1u].x;
    if (x >= left_axis && x <= right_axis) {
      left_index = index;
      right_index = index + 1u;
      break;
    }
  }
  let left = thermal_graph_samples[left_index];
  let right = thermal_graph_samples[right_index];
  if (right.x == left.x) { return left.y; }
  let alpha = clamp((x - left.x) / (right.x - left.x), 0.0, 1.0);
  return left.y + alpha * (right.y - left.y);
}

struct ThermalCarrierSelection {
  response_index: u32,
  ready: u32,
  energy_lo: f32,
  energy_hi: f32,
};

struct ThermalEnergyInverse {
  energy: f32,
  ready: u32,
};

struct ThermalReachableEnergyDomain {
  energy_lo: f32,
  energy_hi: f32,
  ready: u32,
  segment_count: u32,
};

struct ThermalPhaseCaloricSelection {
  enabled: u32,
  selection: ThermalCarrierSelection,
};

// Types 3/4/5 are explicit liquid+gas / solid+liquid+gas / gas-only rosters,
// not segments in the legacy equilibrium ladder. Phase domains can overlap in U;
// neither their order nor energy alone may select or connect these branches.
fn thermal_prepass_phase_caloric_selection(
  material_id: f32,
  specific_internal_energy: f32,
  phase_id: f32,
  phase_fractions: vec4<f32>
) -> ThermalPhaseCaloricSelection {
  let rejected = ThermalCarrierSelection(0u, 0u, 0.0, 0.0);
  let invalid = ThermalPhaseCaloricSelection(1u, rejected);
  let legacy = ThermalPhaseCaloricSelection(0u, rejected);
  if (
    thermal_params.material_count > arrayLength(&phase_response_records) / 2u
  ) { return invalid; }
  var record = vec4<f32>(0.0);
  var matching_records = 0u;
  for (var index = 0u; index < thermal_params.material_count; index = index + 1u) {
    let candidate = phase_response_records[index * 2u];
    if (candidate.x == material_id) {
      record = candidate;
      matching_records = matching_records + 1u;
    }
  }
  if (matching_records == 0u) { return legacy; }
  if (matching_records != 1u) { return invalid; }
  if (
    !thermal_prepass_finite(record.y) || !thermal_prepass_finite(record.z)
    || record.y < 0.0 || record.z < 0.0
    || floor(record.y) != record.y || floor(record.z) != record.z
    || record.y > 16777215.0 || record.z > 16777215.0
  ) { return invalid; }
  let response_offset = u32(record.y);
  let response_count = u32(record.z);
  let response_capacity = arrayLength(&phase_responses) / 4u;
  if (
    response_offset > thermal_params.response_count
    || response_count > thermal_params.response_count - response_offset
    || response_offset > response_capacity
    || response_count > response_capacity - response_offset
  ) { return invalid; }
  var explicit_caloric = false;
  for (var local = 0u; local < response_count; local = local + 1u) {
    let response0 = thermal_prepass_response_row0(response_offset + local);
    // Unknown types cannot smuggle a malformed enrolled row into the legacy
    // fallback. Valid type 1/2 material arithmetic below remains unchanged.
    explicit_caloric = explicit_caloric
      || (response0.y != 1.0 && response0.y != 2.0);
  }
  if (!explicit_caloric) { return legacy; }
  let caloric_kind = thermal_prepass_response_row0(response_offset).y;
  var expected_count = 0u;
  var expected_mask = 0u;
  if (caloric_kind == 3.0) { expected_count = 2u; expected_mask = 12u; }
  else if (caloric_kind == 4.0) { expected_count = 3u; expected_mask = 14u; }
  else if (caloric_kind == 5.0) { expected_count = 1u; expected_mask = 8u; }
  else { return invalid; }
  if (
    record.w != 1.0 || response_count != expected_count
    || !thermal_prepass_finite(material_id)
    || material_id < 1.0 || material_id > 16777215.0
    || floor(material_id) != material_id
    || !thermal_prepass_finite(specific_internal_energy)
    || (phase_id != 1.0 && phase_id != 2.0 && phase_id != 3.0)
    || !all(phase_fractions == vec4<f32>(
      select(0.0, 1.0, phase_id == 1.0), select(0.0, 1.0, phase_id == 2.0),
      select(0.0, 1.0, phase_id == 3.0), 0.0
    ))
  ) { return invalid; }
  var phase_mask = 0u;
  var selected = rejected;
  for (var local = 0u; local < response_count; local = local + 1u) {
    let response_index = response_offset + local;
    let row0 = thermal_prepass_response_row0(response_index);
    let row1 = thermal_prepass_response_row1(response_index);
    let row2 = phase_responses[response_index * 4u + 2u];
    let row3 = phase_responses[response_index * 4u + 3u];
    if (
      row0.x != material_id || row0.y != caloric_kind || row0.w != 1.0
      || !thermal_prepass_finite(row0.z) || row0.z < 0.0
      || row0.z > 16777215.0 || floor(row0.z) != row0.z
      || !thermal_prepass_finite(row1.x) || !thermal_prepass_finite(row1.y)
      || !(row1.x < row1.y) || row1.z != row1.w
      || (row1.z != 1.0 && row1.z != 2.0 && row1.z != 3.0)
      || !thermal_prepass_finite(row2.x) || !(row2.x > 0.0)
      || row2.x != row2.y || row2.z != 1.0 || row2.w != 1.0
      || !all(row3 == vec4<f32>(0.0, 1.0, 0.0, 0.0))
    ) { return invalid; }
    let phase_bit = 1u << u32(row1.z);
    if ((expected_mask & phase_bit) == 0u || (phase_mask & phase_bit) != 0u) { return invalid; }
    phase_mask = phase_mask | phase_bit;
    let graph_index = u32(row0.z);
    if (graph_index >= arrayLength(&thermal_graph_nodes) / 4u) {
      return invalid;
    }
    let node0 = thermal_graph_nodes[graph_index * 4u];
    let node1 = thermal_prepass_graph_node_row1(graph_index);
    let node2 = thermal_graph_nodes[graph_index * 4u + 2u];
    let node3 = thermal_graph_nodes[graph_index * 4u + 3u];
    if (
      !all(node0 == vec4<f32>(1.0, 0.0, 1.0, 2.0))
      || node2.y != 0.0 || node2.z != 1.0
      || node3.y != material_id || node3.z != row1.z
      || !thermal_prepass_finite(node1.x) || node1.x < 0.0
      || node1.x > 16777215.0 || floor(node1.x) != node1.x
      || node1.y != 2.0 || node1.z != row1.x || node1.w != row1.y
    ) { return invalid; }
    let sample_offset = u32(node1.x);
    if (
      sample_offset > arrayLength(&thermal_graph_samples)
      || 2u > arrayLength(&thermal_graph_samples) - sample_offset
    ) { return invalid; }
    let first = thermal_graph_samples[sample_offset];
    let last = thermal_graph_samples[sample_offset + 1u];
    let energy_span = last.x - first.x;
    let temperature_span = last.y - first.y;
    let temperature_slope = temperature_span / energy_span;
    if (
      first.x != row1.x || last.x != row1.y
      || !thermal_prepass_finite(first.y) || !thermal_prepass_finite(last.y)
      || !(first.y > 0.0) || !(first.y < last.y)
      || !thermal_prepass_finite(energy_span) || !(energy_span > 0.0)
      || !thermal_prepass_finite(temperature_span)
      || !thermal_prepass_finite(temperature_slope)
      || !(temperature_slope > 0.0)
    ) { return invalid; }
    if (row1.z == phase_id) {
      if (
        specific_internal_energy < row1.x
        || specific_internal_energy > row1.y
      ) { return invalid; }
      selected = ThermalCarrierSelection(response_index, 1u, row1.x, row1.y);
    }
  }
  if (phase_mask != expected_mask || selected.ready != 1u) { return invalid; }
  return ThermalPhaseCaloricSelection(1u, selected);
}

fn thermal_prepass_carrier_phase_classification(
  phase_id: f32,
  phase_fractions: vec4<f32>
) -> vec2<u32> {
  let epsilon = 1.0e-6;
  let fraction_sum = phase_fractions.x + phase_fractions.y
    + phase_fractions.z + phase_fractions.w;
  let valid = all(phase_fractions >= vec4<f32>(0.0))
    && all(phase_fractions <= vec4<f32>(1.0 + epsilon))
    && abs(fraction_sum - 1.0) <= epsilon;
  var positive_count = 0u;
  if (phase_fractions.x > 0.0) { positive_count = positive_count + 1u; }
  if (phase_fractions.y > 0.0) { positive_count = positive_count + 1u; }
  if (phase_fractions.z > 0.0) { positive_count = positive_count + 1u; }
  if (phase_fractions.w > 0.0) { positive_count = positive_count + 1u; }
  let carrier_phase = u32(clamp(round(phase_id), 0.0, 4.0));
  var pure_phase = 0u;
  if (valid && positive_count == 1u) {
    if (carrier_phase == 1u && abs(phase_fractions.x - 1.0) <= epsilon) {
      pure_phase = 1u;
    } else if (carrier_phase == 2u && abs(phase_fractions.y - 1.0) <= epsilon) {
      pure_phase = 2u;
    } else if (carrier_phase == 3u && abs(phase_fractions.z - 1.0) <= epsilon) {
      pure_phase = 3u;
    } else if (carrier_phase == 4u && abs(phase_fractions.w - 1.0) <= epsilon) {
      pure_phase = 4u;
    }
  }
  return vec2<u32>(pure_phase, select(0u, 1u, valid && positive_count >= 2u));
}

fn thermal_prepass_carrier_selection(
  material_id: f32,
  specific_internal_energy: f32,
  phase_id: f32,
  phase_fractions: vec4<f32>
) -> ThermalCarrierSelection {
  let caloric = thermal_prepass_phase_caloric_selection(
    material_id, specific_internal_energy, phase_id, phase_fractions
  );
  return thermal_prepass_carrier_selection_checked(
    material_id, specific_internal_energy, phase_id, phase_fractions, caloric
  );
}

fn thermal_prepass_carrier_selection_checked(
  material_id: f32,
  specific_internal_energy: f32,
  phase_id: f32,
  phase_fractions: vec4<f32>,
  caloric: ThermalPhaseCaloricSelection
) -> ThermalCarrierSelection {
  if (caloric.enabled == 1u) { return caloric.selection; }
  var rejected = ThermalCarrierSelection(0u, 0u, 0.0, 0.0);
  var response_offset = 0u;
  var response_count = 0u;
  var found_material = false;
  for (
    var record_index = 0u;
    record_index < thermal_params.material_count;
    record_index = record_index + 1u
  ) {
    let record = phase_response_records[record_index * 2u];
    if (record.x == material_id) {
      response_offset = u32(max(record.y, 0.0));
      response_count = u32(max(record.z, 0.0));
      found_material = record.w == 1.0;
      break;
    }
  }
  if (!found_material || response_count == 0u) { return rejected; }
  let classification = thermal_prepass_carrier_phase_classification(
    phase_id,
    phase_fractions
  );
  var containing = 0xffffffffu;
  var mixed_plateau = 0xffffffffu;
  var pure_phase_response = 0xffffffffu;
  var domain_lo = 3.402823e38;
  var domain_hi = -3.402823e38;
  for (var local = 0u; local < response_count; local = local + 1u) {
    let candidate = response_offset + local;
    if (candidate >= thermal_params.response_count) { return rejected; }
    let row0 = thermal_prepass_response_row0(candidate);
    let row1 = thermal_prepass_response_row1(candidate);
    if (
      row0.w != 1.0
      || row0.z < 0.0
      || !thermal_prepass_finite(row1.x)
      || !thermal_prepass_finite(row1.y)
      || row1.y < row1.x
    ) {
      return rejected;
    }
    if (specific_internal_energy >= row1.x && specific_internal_energy <= row1.y) {
      if (containing == 0xffffffffu) { containing = candidate; }
      domain_lo = min(domain_lo, row1.x);
      domain_hi = max(domain_hi, row1.y);
      let phase_from = u32(clamp(round(row1.z), 0.0, 4.0));
      let phase_to = u32(clamp(round(row1.w), 0.0, 4.0));
      if (
        classification.x != 0u
        && phase_from == classification.x
        && phase_to == classification.x
      ) {
        pure_phase_response = candidate;
      }
      if (classification.y == 1u && abs(row0.y - 2.0) < 0.5) {
        mixed_plateau = candidate;
      }
    }
  }
  if (containing == 0xffffffffu) { return rejected; }
  var selected = containing;
  if (mixed_plateau != 0xffffffffu) { selected = mixed_plateau; }
  if (pure_phase_response != 0xffffffffu) { selected = pure_phase_response; }
  return ThermalCarrierSelection(selected, 1u, domain_lo, domain_hi);
}

struct ThermalPhaseFronts {
  upper_temperature_k: f32,
  upper_target_energy: f32,
  lower_temperature_k: f32,
  lower_target_energy: f32,
  // upper target phase in bits 0..7, lower in bits 8..15; 0 = no front.
  target_phases: u32,
};

// The adjacent transition plateaus on a single-phase carrier's own response
// ladder. A carrier in a pure sensible segment of phase p has an upper front
// at the next plateau p -> q (its constant temperature T*, and the energy at
// which the mass is entirely q at T*) and a lower front at the plateau below.
// A carrier already on a plateau has no front: it is at T* throughout.
fn thermal_prepass_phase_fronts(
  material_id: f32,
  specific_internal_energy: f32,
  selected_response: u32
) -> ThermalPhaseFronts {
  var fronts = ThermalPhaseFronts(0.0, 0.0, 0.0, 0.0, 0u);
  var response_offset = 0u;
  var response_count = 0u;
  for (
    var record_index = 0u;
    record_index < thermal_params.material_count;
    record_index = record_index + 1u
  ) {
    let record = phase_response_records[record_index * 2u];
    if (record.x == material_id && record.w == 1.0) {
      response_offset = u32(max(record.y, 0.0));
      response_count = u32(max(record.z, 0.0));
      break;
    }
  }
  if (
    response_count == 0u
    || selected_response < response_offset
    || selected_response >= response_offset + response_count
    || response_offset + response_count > thermal_params.response_count
  ) { return fronts; }
  let selected0 = thermal_prepass_response_row0(selected_response);
  let selected1 = thermal_prepass_response_row1(selected_response);
  let own_phase = u32(clamp(round(selected1.z), 0.0, 4.0));
  if (
    abs(selected0.y - 2.0) < 0.5
    || own_phase == 0u
    || u32(clamp(round(selected1.w), 0.0, 4.0)) != own_phase
  ) { return fronts; }
  if (selected_response + 1u < response_offset + response_count) {
    let above = selected_response + 1u;
    let row0 = thermal_prepass_response_row0(above);
    let row1 = thermal_prepass_response_row1(above);
    let to_phase = u32(clamp(round(row1.w), 0.0, 4.0));
    if (
      abs(row0.y - 2.0) < 0.5 && row0.w == 1.0 && row0.z >= 0.0
      && u32(clamp(round(row1.z), 0.0, 4.0)) == own_phase
      && to_phase != 0u && to_phase != own_phase
      && thermal_prepass_finite(row1.x) && thermal_prepass_finite(row1.y)
      && row1.y > row1.x && row1.x >= specific_internal_energy
    ) {
      let front_temperature =
        thermal_prepass_temperature_from_graph(u32(row0.z), row1.x);
      if (thermal_prepass_finite(front_temperature) && front_temperature > 0.0) {
        fronts.upper_temperature_k = front_temperature;
        fronts.upper_target_energy = row1.y;
        fronts.target_phases = fronts.target_phases | to_phase;
      }
    }
  }
  if (selected_response > response_offset) {
    let below = selected_response - 1u;
    let row0 = thermal_prepass_response_row0(below);
    let row1 = thermal_prepass_response_row1(below);
    let from_phase = u32(clamp(round(row1.z), 0.0, 4.0));
    if (
      abs(row0.y - 2.0) < 0.5 && row0.w == 1.0 && row0.z >= 0.0
      && u32(clamp(round(row1.w), 0.0, 4.0)) == own_phase
      && from_phase != 0u && from_phase != own_phase
      && thermal_prepass_finite(row1.x) && thermal_prepass_finite(row1.y)
      && row1.y > row1.x && row1.y <= specific_internal_energy
    ) {
      let front_temperature =
        thermal_prepass_temperature_from_graph(u32(row0.z), row1.y);
      if (thermal_prepass_finite(front_temperature) && front_temperature > 0.0) {
        fronts.lower_temperature_k = front_temperature;
        fronts.lower_target_energy = row1.x;
        fronts.target_phases = fronts.target_phases | (from_phase << 8u);
      }
    }
  }
  return fronts;
}

// Temperature and slope come from the selected current segment above. Pair
// exchange is allowed to traverse the entire material response only when its
// packed enthalpy curve is contiguous, continuous, and monotone. This keeps a
// zero-slope latent segment from becoming an artificial transport boundary.
fn thermal_prepass_reachable_energy_domain(
  material_id: f32,
  specific_internal_energy: f32,
  phase_id: f32,
  phase_fractions: vec4<f32>,
  caloric: ThermalPhaseCaloricSelection
) -> ThermalReachableEnergyDomain {
  if (caloric.enabled == 1u) {
    return ThermalReachableEnergyDomain(
      caloric.selection.energy_lo, caloric.selection.energy_hi,
      caloric.selection.ready, caloric.selection.ready
    );
  }
  var rejected = ThermalReachableEnergyDomain(
    specific_internal_energy,
    specific_internal_energy,
    0u,
    0u
  );
  if (!thermal_prepass_finite(specific_internal_energy)) { return rejected; }
  var response_offset = 0u;
  var response_count = 0u;
  var found_material = false;
  for (
    var record_index = 0u;
    record_index < thermal_params.material_count;
    record_index = record_index + 1u
  ) {
    let record = phase_response_records[record_index * 2u];
    if (record.x == material_id) {
      if (
        record.w != 1.0
        || record.y < 0.0
        || record.z <= 0.0
        || floor(record.y) != record.y
        || floor(record.z) != record.z
      ) { return rejected; }
      response_offset = u32(record.y);
      response_count = u32(record.z);
      found_material = true;
      break;
    }
  }
  if (!found_material || response_count == 0u) { return rejected; }

  var domain_lo = 0.0;
  var domain_hi = 0.0;
  var previous_energy_hi = 0.0;
  var previous_temperature_hi = 0.0;
  var containing_count = 0u;
  for (var local = 0u; local < response_count; local = local + 1u) {
    let response_index = response_offset + local;
    if (response_index >= thermal_params.response_count) { return rejected; }
    let row0 = thermal_prepass_response_row0(response_index);
    let row1 = thermal_prepass_response_row1(response_index);
    if (
      row0.x != material_id
      || row0.w != 1.0
      || row0.z < 0.0
      || floor(row0.z) != row0.z
      || !thermal_prepass_finite(row1.x)
      || !thermal_prepass_finite(row1.y)
      || row1.y < row1.x
    ) { return rejected; }
    let graph_index = u32(row0.z);
    let graph_node_count = arrayLength(&thermal_graph_nodes);
    if (
      graph_node_count < 2u
      || graph_index > (graph_node_count - 2u) / 4u
    ) { return rejected; }
    let node1 = thermal_prepass_graph_node_row1(graph_index);
    let sample_offset = u32(max(node1.x, 0.0));
    let sample_count = u32(max(node1.y, 0.0));
    if (
      node1.x < 0.0
      || node1.y < 2.0
      || floor(node1.x) != node1.x
      || floor(node1.y) != node1.y
      || node1.z != row1.x
      || node1.w != row1.y
      || sample_offset > arrayLength(&thermal_graph_samples)
      || sample_count > arrayLength(&thermal_graph_samples) - sample_offset
    ) { return rejected; }
    let first = thermal_graph_samples[sample_offset];
    let last = thermal_graph_samples[sample_offset + sample_count - 1u];
    if (
      !thermal_prepass_finite(first.x)
      || !thermal_prepass_finite(first.y)
      || !thermal_prepass_finite(last.x)
      || !thermal_prepass_finite(last.y)
      || first.x != row1.x
      || last.x != row1.y
    ) { return rejected; }
    for (
      var sample_local = 0u;
      sample_local + 1u < sample_count;
      sample_local = sample_local + 1u
    ) {
      let left = thermal_graph_samples[sample_offset + sample_local];
      let right = thermal_graph_samples[sample_offset + sample_local + 1u];
      if (
        !thermal_prepass_finite(left.x)
        || !thermal_prepass_finite(left.y)
        || !thermal_prepass_finite(right.x)
        || !thermal_prepass_finite(right.y)
        || right.x < left.x
        || right.y < left.y
      ) { return rejected; }
    }
    if (local == 0u) {
      domain_lo = row1.x;
    } else if (
      row1.x != previous_energy_hi
      || first.y != previous_temperature_hi
    ) {
      return rejected;
    }
    domain_hi = row1.y;
    previous_energy_hi = row1.y;
    previous_temperature_hi = last.y;
    if (
      specific_internal_energy >= row1.x
      && specific_internal_energy <= row1.y
    ) {
      containing_count = containing_count + 1u;
    }
  }
  if (containing_count == 0u || domain_hi < domain_lo) { return rejected; }
  return ThermalReachableEnergyDomain(domain_lo, domain_hi, 1u, response_count);
}

fn thermal_prepass_energy_inverse_for_temperature(
  material_id: f32,
  target_temperature_k: f32,
  upper_inverse: bool,
  specific_internal_energy: f32,
  phase_id: f32,
  phase_fractions: vec4<f32>,
  caloric: ThermalPhaseCaloricSelection
) -> ThermalEnergyInverse {
  var rejected = ThermalEnergyInverse(0.0, 0u);
  if (!thermal_prepass_finite(target_temperature_k)) { return rejected; }
  if (caloric.enabled == 1u) {
    if (caloric.selection.ready != 1u) { return rejected; }
    let row0 = thermal_prepass_response_row0(caloric.selection.response_index);
    let node1 = thermal_prepass_graph_node_row1(u32(row0.z));
    let first = thermal_graph_samples[u32(node1.x)];
    let last = thermal_graph_samples[u32(node1.x) + 1u];
    if (target_temperature_k <= first.y) {
      return ThermalEnergyInverse(first.x, 1u);
    }
    if (target_temperature_k >= last.y) {
      return ThermalEnergyInverse(last.x, 1u);
    }
    // A strictly increasing single-phase graph has one inverse: lower and
    // upper agree. In particular, never take the other phase's U at this T.
    let alpha = (target_temperature_k - first.y) / (last.y - first.y);
    let energy = first.x + alpha * (last.x - first.x);
    if (!thermal_prepass_finite(energy)) { return rejected; }
    return ThermalEnergyInverse(clamp(energy, first.x, last.x), 1u);
  }
  var response_offset = 0u;
  var response_count = 0u;
  var found_material = false;
  for (
    var record_index = 0u;
    record_index < thermal_params.material_count;
    record_index = record_index + 1u
  ) {
    let record = phase_response_records[record_index * 2u];
    if (record.x == material_id) {
      response_offset = u32(max(record.y, 0.0));
      response_count = u32(max(record.z, 0.0));
      found_material = record.w == 1.0;
      break;
    }
  }
  if (!found_material || response_count == 0u) { return rejected; }
  var domain_lo = 3.402823e38;
  var domain_hi = -3.402823e38;
  var temperature_lo = 3.402823e38;
  var temperature_hi = -3.402823e38;
  var lower_energy = 3.402823e38;
  var upper_energy = -3.402823e38;
  var lower_found = false;
  var upper_found = false;
  for (var local = 0u; local < response_count; local = local + 1u) {
    let response_index = response_offset + local;
    if (response_index >= thermal_params.response_count) { return rejected; }
    let row0 = thermal_prepass_response_row0(response_index);
    let row1 = thermal_prepass_response_row1(response_index);
    if (
      row0.w != 1.0
      || row0.z < 0.0
      || !thermal_prepass_finite(row1.x)
      || !thermal_prepass_finite(row1.y)
      || row1.y < row1.x
    ) { return rejected; }
    domain_lo = min(domain_lo, row1.x);
    domain_hi = max(domain_hi, row1.y);
    let node1 = thermal_prepass_graph_node_row1(u32(row0.z));
    let sample_offset = u32(max(node1.x, 0.0));
    let sample_count = u32(max(node1.y, 0.0));
    if (
      sample_count < 2u
      || sample_offset > arrayLength(&thermal_graph_samples)
      || sample_count > arrayLength(&thermal_graph_samples) - sample_offset
    ) { return rejected; }
    for (
      var sample_local = 0u;
      sample_local + 1u < sample_count;
      sample_local = sample_local + 1u
    ) {
      let left = thermal_graph_samples[sample_offset + sample_local];
      let right = thermal_graph_samples[sample_offset + sample_local + 1u];
      if (
        !thermal_prepass_finite(left.x)
        || !thermal_prepass_finite(left.y)
        || !thermal_prepass_finite(right.x)
        || !thermal_prepass_finite(right.y)
        || right.x < left.x
        || right.y < left.y
      ) { return rejected; }
      temperature_lo = min(temperature_lo, left.y);
      temperature_hi = max(temperature_hi, right.y);
      if (target_temperature_k <= left.y) {
        lower_energy = min(lower_energy, left.x);
        lower_found = true;
      } else if (target_temperature_k <= right.y) {
        var candidate = left.x;
        if (right.y > left.y) {
          candidate = left.x + (target_temperature_k - left.y)
            * (right.x - left.x) / (right.y - left.y);
        }
        lower_energy = min(lower_energy, candidate);
        lower_found = true;
      }
      if (target_temperature_k >= right.y) {
        upper_energy = max(upper_energy, right.x);
        upper_found = true;
      } else if (target_temperature_k >= left.y) {
        var candidate = right.x;
        if (right.y > left.y) {
          candidate = left.x + (target_temperature_k - left.y)
            * (right.x - left.x) / (right.y - left.y);
        }
        upper_energy = max(upper_energy, candidate);
        upper_found = true;
      }
    }
  }
  if (
    !thermal_prepass_finite(domain_lo)
    || !thermal_prepass_finite(domain_hi)
    || domain_hi < domain_lo
    || !thermal_prepass_finite(temperature_lo)
    || !thermal_prepass_finite(temperature_hi)
  ) { return rejected; }
  if (target_temperature_k <= temperature_lo) {
    lower_energy = domain_lo;
    upper_energy = domain_lo;
    lower_found = true;
    upper_found = true;
  } else if (target_temperature_k >= temperature_hi) {
    lower_energy = domain_hi;
    upper_energy = domain_hi;
    lower_found = true;
    upper_found = true;
  }
  let energy = select(lower_energy, upper_energy, upper_inverse);
  let ready = select(lower_found, upper_found, upper_inverse);
  if (!ready || !thermal_prepass_finite(energy)) { return rejected; }
  return ThermalEnergyInverse(clamp(energy, domain_lo, domain_hi), 1u);
}

fn thermal_prepass_emissivity(material_id: f32) -> f32 {
  for (
    var record_index = 0u;
    record_index < thermal_params.material_count;
    record_index = record_index + 1u
  ) {
    let record = phase_response_records[record_index * 2u];
    if (record.x == material_id) {
      return clamp(phase_response_records[record_index * 2u + 1u].x, 0.0, 1.0);
    }
  }
  return 0.0;
}

fn thermal_prepass_nominal_radius_m(mass_kg: f32, rest_density_kg_per_m3: f32) -> f32 {
  if (mass_kg <= 0.0 || rest_density_kg_per_m3 <= 0.0) { return 0.0; }
  return pow(0.238732414637843 * mass_kg / rest_density_kg_per_m3, 1.0 / 3.0);
}

fn thermal_prepass_record_physical_topology_mismatch() {
  atomicAdd(&thermal_derived[1u], 1u);
  atomicAdd(
    &thermal_derived[THERMAL_PREFLIGHT_PHYSICAL_TOPOLOGY_MISMATCH_WORD],
    1u
  );
}

// The compact ActiveSource traversal deliberately skips dormant slots. This
// physical-domain preflight therefore owns the exact topology certificate:
// every current mass must match the immutable directory-position family, and
// every physical slot must agree with both ActiveSource maps and the directory
// reverse map. This makes A=0 honest without a host count readback.
fn thermal_prepass_physical_topology_row_admitted(
  physical_index: u32
) -> bool {
  if (
    atomicLoad(
      &thermal_derived[THERMAL_PREFLIGHT_ACTIVE_MEMBER_ADMISSION_WORD]
    ) != THERMAL_PREFLIGHT_ACTIVE_MEMBER_ADMITTED
    || physical_index >= thermal_params.particle_count
  ) { return false; }
  let expected_active_count = atomicLoad(
    &thermal_derived[THERMAL_PREFLIGHT_EXPECTED_ACTIVE_MEMBER_COUNT_WORD]
  );
  if (expected_active_count != preflight_spatial_aggregate_view[18u]) {
    return false;
  }
  let active_to_physical_offset = preflight_spatial_aggregate_view[25u];
  let physical_to_active_offset = preflight_spatial_aggregate_view[26u];
  let directory_reverse_offset = preflight_spatial_directory[32u];
  if (
    physical_to_active_offset + physical_index
      >= arrayLength(&preflight_spatial_aggregate_view)
    || directory_reverse_offset + physical_index
      >= arrayLength(&preflight_spatial_directory)
  ) { return false; }
  let current_pos_mass = source_state[physical_index * 2u];
  let directory_pos_mass = directory_position_state[physical_index * 2u];
  let current_mass = current_pos_mass.w;
  let directory_mass = directory_pos_mass.w;
  if (
    any(current_pos_mass.xyz != current_pos_mass.xyz)
    || any(abs(current_pos_mass.xyz) > vec3<f32>(3.402823e38))
    || any(directory_pos_mass.xyz != directory_pos_mass.xyz)
    || any(abs(directory_pos_mass.xyz) > vec3<f32>(3.402823e38))
    || !thermal_prepass_finite(current_mass)
    || !thermal_prepass_finite(directory_mass)
    || current_mass < 0.0
    || directory_mass < 0.0
    || bitcast<u32>(current_mass) != bitcast<u32>(directory_mass)
  ) { return false; }
  let current_active = current_mass > 0.0;
  let directory_active = directory_mass > 0.0;
  if (current_active != directory_active) { return false; }
  let active_ordinal = preflight_spatial_aggregate_view[
    physical_to_active_offset + physical_index
  ];
  let directory_cell_plus_one = preflight_spatial_directory[
    directory_reverse_offset + physical_index
  ];
  if (!current_active) {
    return active_ordinal == THERMAL_PREFLIGHT_ACTIVE_SOURCE_MISSING_ORDINAL
      && directory_cell_plus_one == 0u;
  }
  if (
    active_ordinal >= expected_active_count
    || active_to_physical_offset + active_ordinal
      >= arrayLength(&preflight_spatial_aggregate_view)
    || preflight_spatial_aggregate_view[
      active_to_physical_offset + active_ordinal
    ] != physical_index
    || directory_cell_plus_one == 0u
    || directory_cell_plus_one > preflight_spatial_directory[18u]
  ) { return false; }
  let cell_index = directory_cell_plus_one - 1u;
  let cell_offsets_offset = preflight_spatial_directory[30u];
  let cell_members_offset = preflight_spatial_directory[31u];
  if (
    cell_offsets_offset + cell_index + 1u
      >= arrayLength(&preflight_spatial_directory)
  ) { return false; }
  let member_begin = preflight_spatial_directory[
    cell_offsets_offset + cell_index
  ];
  let member_end = preflight_spatial_directory[
    cell_offsets_offset + cell_index + 1u
  ];
  if (
    member_begin >= member_end
    || member_end > expected_active_count
    || cell_members_offset + member_end
      > arrayLength(&preflight_spatial_directory)
  ) { return false; }
  for (
    var member_ordinal = member_begin;
    member_ordinal < member_end;
    member_ordinal = member_ordinal + 1u
  ) {
    if (
      preflight_spatial_directory[
        cell_members_offset + member_ordinal
      ] == physical_index
    ) { return true; }
  }
  return false;
}

// A1: the prepass entries' indirect arguments are the view's dispatch words
// at OFFSET (read-only here). Excluded groups (ones that launch would not
// run) return first; the shape check also admits a direct 1D launch that
// covers every staged group, so both launches run the same groups.
fn thermal_prepass_launch_excluded(
  workgroup_id: vec3<u32>,
  num_workgroups: vec3<u32>,
  offset: u32
) -> bool {
  if (
    thermal_params.active_member_projection_enabled
      != THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_ACTIVE_SOURCE
  ) { return false; }
  let launch_group = workgroup_id.x
    + workgroup_id.y * num_workgroups.x
    + workgroup_id.z * num_workgroups.x * num_workgroups.y;
  return preflight_spatial_aggregate_view[offset + 2u] == 0u
    || launch_group >= preflight_spatial_aggregate_view[offset]
      * preflight_spatial_aggregate_view[offset + 1u];
}

fn thermal_prepass_launch_shape_admitted(
  workgroup_id: vec3<u32>,
  num_workgroups: vec3<u32>,
  offset: u32
) -> bool {
  let staged_x = preflight_spatial_aggregate_view[offset];
  let staged_y = preflight_spatial_aggregate_view[offset + 1u];
  let staged_z = preflight_spatial_aggregate_view[offset + 2u];
  return workgroup_id.z == 0u
    && num_workgroups.z == 1u
    && (
      (num_workgroups.x == staged_x && num_workgroups.y == staged_y)
      || (
        num_workgroups.y == 1u
        && staged_z == 1u
        && num_workgroups.x >= staged_x * staged_y
      )
    );
}

@compute @workgroup_size(64)
fn preflight_physical_topology(
  @builtin(local_invocation_index) local_invocation_index: u32,
  @builtin(workgroup_id) workgroup_id: vec3<u32>,
  @builtin(num_workgroups) num_workgroups: vec3<u32>
) {
  if (thermal_prepass_launch_excluded(
    workgroup_id,
    num_workgroups,
    THERMAL_PREFLIGHT_ACTIVE_SOURCE_PHYSICAL_DISPATCH_OFFSET
  )) { return; }
  if (
    thermal_params.active_member_projection_enabled
      != THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_ACTIVE_SOURCE
    || atomicLoad(
      &thermal_derived[THERMAL_PREFLIGHT_ACTIVE_MEMBER_ADMISSION_WORD]
    ) != THERMAL_PREFLIGHT_ACTIVE_MEMBER_ADMITTED
  ) { return; }
  if (
    !thermal_prepass_launch_shape_admitted(workgroup_id, num_workgroups, THERMAL_PREFLIGHT_ACTIVE_SOURCE_PHYSICAL_DISPATCH_OFFSET)
  ) {
    if (
      workgroup_id.x == 0u
      && workgroup_id.y == 0u
      && local_invocation_index == 0u
    ) {
      thermal_prepass_record_physical_topology_mismatch();
    }
    return;
  }
  let physical_index = (
    workgroup_id.x + workgroup_id.y * num_workgroups.x
  ) * 64u + local_invocation_index;
  if (physical_index >= thermal_params.particle_count) { return; }
  if (!thermal_prepass_physical_topology_row_admitted(physical_index)) {
    thermal_prepass_record_physical_topology_mismatch();
    return;
  }
  if (source_state[physical_index * 2u].w <= 0.0) {
    let row_offset = ${SCHROEDER_SPATIAL_THERMAL_DERIVED_HEADER_WORDS}u
      + physical_index * ${SCHROEDER_SPATIAL_THERMAL_DERIVED_ROW_WORDS}u;
    atomicStore(&thermal_derived[row_offset + 4u], bitcast<u32>(1.0));
    atomicStore(&thermal_derived[row_offset + 5u], bitcast<u32>(1.0));
    return;
  }
  atomicAdd(
    &thermal_derived[THERMAL_PREFLIGHT_CURRENT_ACTIVE_SOURCE_COUNT_WORD],
    1u
  );
  atomicAdd(
    &thermal_derived[THERMAL_PREFLIGHT_ACTIVE_SOURCE_RANK_COUNT_WORD],
    1u
  );
}

@compute @workgroup_size(64)
fn derive(
  @builtin(global_invocation_id) global_id: vec3<u32>,
  @builtin(local_invocation_index) local_invocation_index: u32,
  @builtin(workgroup_id) workgroup_id: vec3<u32>,
  @builtin(num_workgroups) num_workgroups: vec3<u32>
) {
  if (thermal_prepass_launch_excluded(
    workgroup_id,
    num_workgroups,
    THERMAL_PREFLIGHT_ACTIVE_SOURCE_DISPATCH_OFFSET
  )) { return; }
  let active_source_projection =
    thermal_params.active_member_projection_enabled
      == THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_ACTIVE_SOURCE;
  if (
    active_source_projection
    && atomicLoad(
      &thermal_derived[THERMAL_PREFLIGHT_ACTIVE_MEMBER_ADMISSION_WORD]
    ) != THERMAL_PREFLIGHT_ACTIVE_MEMBER_ADMITTED
  ) { return; }
  if (!thermal_prepass_conductivity_sidecar_admitted()) {
    if (global_id.x == 0u) {
      atomicAdd(&thermal_derived[1u], 1u);
    }
    return;
  }
  var source_rank = global_id.x;
  if (active_source_projection) {
    if (
      !thermal_prepass_launch_shape_admitted(workgroup_id, num_workgroups, THERMAL_PREFLIGHT_ACTIVE_SOURCE_DISPATCH_OFFSET)
    ) {
      if (
        workgroup_id.x == 0u
        && workgroup_id.y == 0u
        && local_invocation_index == 0u
      ) {
        atomicAdd(&thermal_derived[1u], 1u);
      }
      return;
    }
    let linear_group = workgroup_id.x
      + workgroup_id.y * num_workgroups.x;
    source_rank = linear_group * 64u + local_invocation_index;
  }
  var derive_source_count = thermal_params.particle_count;
  if (active_source_projection) {
    derive_source_count = atomicLoad(
      &thermal_derived[
        THERMAL_PREFLIGHT_EXPECTED_ACTIVE_MEMBER_COUNT_WORD
      ]
    );
  }
  if (source_rank >= derive_source_count) { return; }
  if (source_rank == 0u && !active_source_projection) {
    let projection_admitted = thermal_prepass_active_member_projection_admitted();
    atomicStore(
      &thermal_derived[THERMAL_PREFLIGHT_ACTIVE_MEMBER_ADMISSION_WORD],
      select(
        THERMAL_PREFLIGHT_ACTIVE_MEMBER_REJECTED,
        THERMAL_PREFLIGHT_ACTIVE_MEMBER_ADMITTED,
        projection_admitted
      )
    );
    var dispatch_source_count = thermal_params.particle_count;
    if (
      thermal_params.active_member_projection_enabled
        == THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_AGGREGATE
      && projection_admitted
    ) {
      dispatch_source_count = preflight_spatial_aggregate_view[96u];
    } else if (
      thermal_params.active_member_projection_enabled
        == THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_ACTIVE_RANK
      && projection_admitted
    ) {
      dispatch_source_count = preflight_spatial_aggregate_view[26u];
    } else if (
      thermal_params.active_member_projection_enabled
        == THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_LOCAL
    ) {
      dispatch_source_count = 0u;
    }
    atomicStore(
      &thermal_derived[THERMAL_PREFLIGHT_EXPECTED_ACTIVE_MEMBER_COUNT_WORD],
      dispatch_source_count
    );
    let dispatch_workgroups = max(
      1u,
      dispatch_source_count / 64u
        + select(0u, 1u, dispatch_source_count % 64u != 0u)
    );
    atomicStore(&thermal_active_dispatch[0u], dispatch_workgroups);
    atomicStore(&thermal_active_dispatch[1u], 1u);
    atomicStore(&thermal_active_dispatch[2u], 1u);
  }
  var local_sidecar_word = 0u;
  if (
    thermal_params.active_member_projection_enabled
      == THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_LOCAL
  ) {
    local_sidecar_word = ${SCHROEDER_SPATIAL_THERMAL_DERIVED_HEADER_WORDS}u
      + thermal_params.particle_count
        * ${SCHROEDER_SPATIAL_THERMAL_DERIVED_ROW_WORDS}u
      + source_rank;
    if (local_sidecar_word >= arrayLength(&thermal_derived)) {
      atomicAdd(&thermal_derived[1u], 1u);
      return;
    }
    atomicStore(&thermal_derived[local_sidecar_word], 0xffffffffu);
  }
  let source_lookup = thermal_prepass_source_at_rank(source_rank);
  if (source_lookup.admitted == 0u) {
    atomicAdd(&thermal_derived[1u], 1u);
    return;
  }
  let particle_index = source_lookup.source_index;
  let row_offset = ${SCHROEDER_SPATIAL_THERMAL_DERIVED_HEADER_WORDS}u
    + particle_index * ${SCHROEDER_SPATIAL_THERMAL_DERIVED_ROW_WORDS}u;
  let conductivity_row_offset =
    thermal_prepass_conductivity_sidecar_row_offset(particle_index);
  atomicStore(
    &thermal_conductivity_sidecar[conductivity_row_offset],
    bitcast<u32>(0.0)
  );
  atomicStore(
    &thermal_conductivity_sidecar[conductivity_row_offset + 1u],
    0u
  );
  let pos_mass = source_state[particle_index * 2u];
  let directory_pos_mass = directory_position_state[particle_index * 2u];
  let current_active = pos_mass.w > 0.0;
  let directory_active = directory_pos_mass.w > 0.0;
  let mass_family_valid = thermal_prepass_finite(pos_mass.w)
    && thermal_prepass_finite(directory_pos_mass.w)
    && pos_mass.w >= 0.0
    && directory_pos_mass.w >= 0.0
    && current_active == directory_active
    && bitcast<u32>(pos_mass.w) == bitcast<u32>(directory_pos_mass.w);
  let position_family_valid = all(pos_mass.xyz == pos_mass.xyz)
    && all(abs(pos_mass.xyz) <= vec3<f32>(3.402823e38))
    && all(directory_pos_mass.xyz == directory_pos_mass.xyz)
    && all(abs(directory_pos_mass.xyz) <= vec3<f32>(3.402823e38))
    && mass_family_valid;
  if (!position_family_valid) {
    atomicAdd(&thermal_derived[1u], 1u);
    if (!mass_family_valid) {
      atomicAdd(
        &thermal_derived[
          THERMAL_PREFLIGHT_PHYSICAL_TOPOLOGY_MISMATCH_WORD
        ],
        1u
      );
    }
    for (var component = 0u; component < ${SCHROEDER_SPATIAL_THERMAL_DERIVED_ROW_WORDS}u; component = component + 1u) {
      atomicStore(&thermal_derived[row_offset + component], 0u);
    }
    return;
  }
  if (
    thermal_params.active_member_projection_enabled
      == THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_ACTIVE_RANK
    && !thermal_prepass_active_rank_membership_matches(
      source_rank,
      particle_index,
      current_active
    )
  ) {
    atomicAdd(&thermal_derived[1u], 1u);
    for (var component = 0u; component < ${SCHROEDER_SPATIAL_THERMAL_DERIVED_ROW_WORDS}u; component = component + 1u) {
      atomicStore(&thermal_derived[row_offset + component], 0u);
    }
    return;
  }
  if (!current_active) {
    for (var component = 0u; component < ${SCHROEDER_SPATIAL_THERMAL_DERIVED_ROW_WORDS}u; component = component + 1u) {
      atomicStore(&thermal_derived[row_offset + component], 0u);
    }
    let inactive_uncertainty_word = ${SCHROEDER_SPATIAL_THERMAL_DERIVED_HEADER_WORDS}u
      + thermal_params.particle_count * (${SCHROEDER_SPATIAL_THERMAL_DERIVED_ROW_WORDS}u + 2u)
      + particle_index;
    if (inactive_uncertainty_word < arrayLength(&thermal_derived)) {
      atomicStore(&thermal_derived[inactive_uncertainty_word], 0u);
    }
    return;
  }
  if (!active_source_projection) {
    atomicAdd(
      &thermal_derived[THERMAL_PREFLIGHT_CURRENT_ACTIVE_SOURCE_COUNT_WORD],
      1u
    );
  }
  if (
    thermal_params.active_member_projection_enabled
      == THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_LOCAL
    || thermal_params.active_member_projection_enabled
      == THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_ACTIVE_RANK
  ) {
    atomicAdd(
      &thermal_derived[THERMAL_PREFLIGHT_ACTIVE_SOURCE_RANK_COUNT_WORD],
      1u
    );
  }
  if (
    thermal_params.active_member_projection_enabled
      == THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_LOCAL
  ) {
    atomicStore(&thermal_derived[local_sidecar_word], source_rank);
  }
  let displacement_m = length(pos_mass.xyz - directory_pos_mass.xyz);
  if (!thermal_prepass_finite(displacement_m)) {
    atomicAdd(&thermal_derived[1u], 1u);
  } else {
    atomicMax(&thermal_derived[4u], bitcast<u32>(displacement_m));
  }
  let vel_u = source_state[particle_index * 2u + 1u];
  let thermo0 = source_thermo[particle_index * 3u];
  let thermo1 = source_thermo[particle_index * 3u + 1u];
  let selection = thermal_prepass_carrier_selection(
    thermo0.x,
    vel_u.w,
    thermo0.y,
    thermo1
  );
  var temperature_k = -1.0;
  var temperature_slope = -1.0;
  var temperature_uncertainty_k = 0.0;
  if (selection.ready == 1u) {
    let response0 = thermal_prepass_response_row0(selection.response_index);
    temperature_k = thermal_prepass_temperature_from_graph(
      u32(response0.z),
      vel_u.w
    );
    temperature_slope = thermal_prepass_temperature_slope_from_graph(
      u32(response0.z),
      vel_u.w
    );
  }
  var radius_m = thermal_prepass_nominal_radius_m(pos_mass.w, thermo0.w);
  var emissivity = thermal_prepass_emissivity(thermo0.x);
  // Beer-Lambert mean-chord IR optical thickness (tau = kappa_P * rho * 4r/3 = kappa_P * m / (pi r^2))
  // for gas-phase carriers so millimeter-scale vapor puffs are optically thin rather than solid blackbodies.
  if (emissivity > 0.0 && thermo0.y >= 2.5 && pos_mass.w > 0.0 && radius_m > 0.0) {
    let gas_ir_tau = 0.04 * pos_mass.w / max(3.14159265359 * radius_m * radius_m, 1.0e-30);
    emissivity = emissivity * clamp(1.0 - exp(-gas_ir_tau), 0.0, 1.0);
  }
  if (
    selection.ready != 1u
    || !thermal_prepass_finite(vel_u.w)
    || !thermal_prepass_finite(temperature_k)
    || temperature_k < 0.0
    || !thermal_prepass_finite(temperature_slope)
    || temperature_slope < 0.0
    || !thermal_prepass_finite(temperature_uncertainty_k)
    || temperature_uncertainty_k < 0.0
    || !thermal_prepass_finite(radius_m)
    || !thermal_prepass_finite(emissivity)
  ) {
    atomicAdd(&thermal_derived[1u], 1u);
    temperature_k = 0.0;
    temperature_slope = 0.0;
    temperature_uncertainty_k = 0.0;
    radius_m = 0.0;
    emissivity = 0.0;
  }
  let uncertainty_word = ${SCHROEDER_SPATIAL_THERMAL_DERIVED_HEADER_WORDS}u
    + thermal_params.particle_count * (${SCHROEDER_SPATIAL_THERMAL_DERIVED_ROW_WORDS}u + 2u)
    + particle_index;
  if (uncertainty_word < arrayLength(&thermal_derived)) {
    atomicStore(&thermal_derived[uncertainty_word], bitcast<u32>(temperature_uncertainty_k));
  }
  atomicStore(&thermal_derived[row_offset], bitcast<u32>(temperature_k));
  atomicStore(&thermal_derived[row_offset + 1u], bitcast<u32>(temperature_slope));
  atomicStore(&thermal_derived[row_offset + 2u], bitcast<u32>(radius_m));
  atomicStore(&thermal_derived[row_offset + 3u], bitcast<u32>(emissivity));
  atomicStore(&thermal_derived[row_offset + 4u], 0u);
  atomicStore(&thermal_derived[row_offset + 5u], 0u);
  atomicStore(&thermal_derived[row_offset + 6u], bitcast<u32>(temperature_k));
  atomicStore(&thermal_derived[row_offset + 7u], bitcast<u32>(temperature_k));
  var material_key = 0xffffffffu;
  var phase_key = 0xffffffffu;
  if (
    thermal_prepass_finite(thermo0.x)
    && thermo0.x == trunc(thermo0.x)
    && thermo0.x >= 0.0
    && thermo0.x <= 16777215.0
  ) {
    material_key = u32(thermo0.x);
  }
  if (
    thermal_prepass_finite(thermo0.y)
    && thermo0.y == trunc(thermo0.y)
    && thermo0.y >= 0.0
    && thermo0.y <= 16777215.0
  ) {
    phase_key = u32(thermo0.y);
  }
  atomicStore(&thermal_derived[row_offset + 8u], material_key);
  atomicStore(&thermal_derived[row_offset + 9u], phase_key);
  var fronts = ThermalPhaseFronts(0.0, 0.0, 0.0, 0.0, 0u);
  if (selection.ready == 1u && temperature_k > 0.0) {
    fronts = thermal_prepass_phase_fronts(
      thermo0.x,
      vel_u.w,
      selection.response_index
    );
  }
  atomicStore(&thermal_derived[row_offset + 10u], bitcast<u32>(fronts.upper_temperature_k));
  atomicStore(&thermal_derived[row_offset + 11u], bitcast<u32>(fronts.upper_target_energy));
  atomicStore(&thermal_derived[row_offset + 12u], bitcast<u32>(fronts.lower_temperature_k));
  atomicStore(&thermal_derived[row_offset + 13u], bitcast<u32>(fronts.lower_target_energy));
  atomicStore(&thermal_derived[row_offset + 14u], fronts.target_phases);
  for (var skin_word = 15u; skin_word < 24u; skin_word = skin_word + 1u) {
    atomicStore(&thermal_derived[row_offset + skin_word], 0u);
  }
  atomicStore(
    &thermal_conductivity_sidecar[conductivity_row_offset],
    selection.response_index
  );
  atomicStore(
    &thermal_conductivity_sidecar[conductivity_row_offset + 1u],
    THERMAL_CONDUCTIVITY_STATUS_SELECTED_RESPONSE
  );
  if (radius_m > 0.0) {
    atomicMax(&thermal_derived[0u], bitcast<u32>(radius_m));
  }
  if (thermal_prepass_finite(temperature_k) && temperature_k >= 0.0) {
    let temperature_bits = bitcast<u32>(temperature_k);
    atomicMax(&thermal_derived[2u], temperature_bits);
    atomicMax(&thermal_derived[3u], ~temperature_bits);
  }
}

fn thermal_prepass_finalize_conductivity_row(
  row_offset: u32,
  response_index: u32
) {
  var conductivity = 0.0;
  if (
    response_index < thermal_params.response_count
    && response_index < arrayLength(&response_thermal_conductivities)
  ) {
    let selected =
      response_thermal_conductivities[response_index];
    if (thermal_prepass_finite(selected) && selected > 0.0) {
      conductivity = selected;
    }
  }
  let status = select(
    THERMAL_CONDUCTIVITY_STATUS_MISSING,
    THERMAL_CONDUCTIVITY_STATUS_READY,
    conductivity > 0.0
  );
  atomicStore(
    &thermal_conductivity_sidecar[row_offset],
    bitcast<u32>(conductivity)
  );
  atomicStore(
    &thermal_conductivity_sidecar[row_offset + 1u],
    status
  );
  atomicAdd(&thermal_conductivity_sidecar[10u], 1u);
  if (status == THERMAL_CONDUCTIVITY_STATUS_MISSING) {
    atomicAdd(&thermal_conductivity_sidecar[11u], 1u);
  }
}

// Explicit-branch condensables (e.g. phase-caloric liquid/vapor without a
// legacy constant-T plateau row) pack their reference-pressure Clausius-
// Clapeyron saturation quadruple [materialId, T_boil_K, u_l_sat, u_g_sat]
// after thermal_params.response_count in response_thermal_conductivities.
// Populate the Stefan upper/lower phase front when no legacy plateau row
// already supplied one.
fn thermal_prepass_apply_explicit_vaporization_front(
  derived_row_offset: u32
) {
  if (derived_row_offset + 14u >= arrayLength(&thermal_derived)) {
    return;
  }
  let temperature_k = bitcast<f32>(atomicLoad(&thermal_derived[derived_row_offset]));
  if (!(temperature_k > 0.0) || !thermal_prepass_finite(temperature_k)) {
    return;
  }
  let material_key = atomicLoad(&thermal_derived[derived_row_offset + 8u]);
  let phase_key = atomicLoad(&thermal_derived[derived_row_offset + 9u]);
  if (material_key == 0xffffffffu || (phase_key != 2u && phase_key != 3u)) {
    return;
  }
  let cond_len = arrayLength(&response_thermal_conductivities);
  var idx = thermal_params.response_count;
  loop {
    if (idx + 3u >= cond_len) {
      break;
    }
    let rec_mat_f = response_thermal_conductivities[idx];
    if (
      thermal_prepass_finite(rec_mat_f)
      && rec_mat_f >= 0.0
      && u32(round(rec_mat_f)) == material_key
    ) {
      let t_boil = response_thermal_conductivities[idx + 1u];
      let u_l_sat = response_thermal_conductivities[idx + 2u];
      let u_g_sat = response_thermal_conductivities[idx + 3u];
      if (
        thermal_prepass_finite(t_boil) && t_boil > 0.0
        && thermal_prepass_finite(u_l_sat)
        && thermal_prepass_finite(u_g_sat)
        && u_g_sat > u_l_sat
      ) {
        var targets = atomicLoad(&thermal_derived[derived_row_offset + 14u]);
        if (phase_key == 2u && (targets & 0xffu) == 0u) {
          atomicStore(&thermal_derived[derived_row_offset + 10u], bitcast<u32>(t_boil));
          atomicStore(&thermal_derived[derived_row_offset + 11u], bitcast<u32>(u_g_sat));
          targets = targets | 3u;
          atomicStore(&thermal_derived[derived_row_offset + 14u], targets);
        } else if (phase_key == 3u && ((targets >> 8u) & 0xffu) == 0u) {
          atomicStore(&thermal_derived[derived_row_offset + 12u], bitcast<u32>(t_boil));
          atomicStore(&thermal_derived[derived_row_offset + 13u], bitcast<u32>(u_l_sat));
          targets = targets | (2u << 8u);
          atomicStore(&thermal_derived[derived_row_offset + 14u], targets);
        }
      }
      break;
    }
    idx = idx + 4u;
  }
}

@compute @workgroup_size(64)
fn finalize_conductivity(
  @builtin(global_invocation_id) global_id: vec3<u32>
) {
  let particle_index = global_id.x;
  if (
    particle_index >= thermal_params.particle_count
    || !thermal_prepass_conductivity_sidecar_admitted()
  ) { return; }
  let row_offset =
    thermal_prepass_conductivity_sidecar_row_offset(particle_index);
  if (
    atomicLoad(&thermal_conductivity_sidecar[row_offset + 1u])
      != THERMAL_CONDUCTIVITY_STATUS_SELECTED_RESPONSE
  ) { return; }
  let response_index =
    atomicLoad(&thermal_conductivity_sidecar[row_offset]);
  thermal_prepass_finalize_conductivity_row(row_offset, response_index);
  let derived_row_offset = ${SCHROEDER_SPATIAL_THERMAL_DERIVED_HEADER_WORDS}u
    + particle_index * ${SCHROEDER_SPATIAL_THERMAL_DERIVED_ROW_WORDS}u;
  thermal_prepass_apply_explicit_vaporization_front(derived_row_offset);
}

var<workgroup> thermal_finalize_checks: array<u32, 64>;

@compute @workgroup_size(64)
fn finalize_active_dispatch(
  @builtin(local_invocation_id) local_id: vec3<u32>,
  @builtin(workgroup_id) workgroup_id: vec3<u32>
) {
  if (workgroup_id.x != 0u) { return; }
  let lane = local_id.x;
  let projection_mode = thermal_params.active_member_projection_enabled;
  if (
    projection_mode == THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_ACTIVE_SOURCE
  ) {
    let admitted = thermal_prepass_active_source_view_admitted();
    let dispatch_source_count = select(
      0u,
      preflight_spatial_aggregate_view[18u],
      admitted
    );
    if (lane == 0u) {
      atomicStore(
        &thermal_derived[THERMAL_PREFLIGHT_ACTIVE_MEMBER_ADMISSION_WORD],
        select(
          THERMAL_PREFLIGHT_ACTIVE_MEMBER_REJECTED,
          THERMAL_PREFLIGHT_ACTIVE_MEMBER_ADMITTED,
          admitted
        )
      );
    } else if (lane == 1u) {
      atomicStore(
        &thermal_derived[THERMAL_PREFLIGHT_EXPECTED_ACTIVE_MEMBER_COUNT_WORD],
        dispatch_source_count
      );
    }
    return;
  }
  if (projection_mode != THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_LOCAL) {
    return;
  }
  let current_active_count = atomicLoad(
    &thermal_derived[THERMAL_PREFLIGHT_CURRENT_ACTIVE_SOURCE_COUNT_WORD]
  );
  let materialized_active_count = atomicLoad(
    &thermal_derived[THERMAL_PREFLIGHT_ACTIVE_SOURCE_RANK_COUNT_WORD]
  );
  var check = 1u;
  if (lane == 0u) {
    check = select(0u, 1u, atomicLoad(&thermal_derived[1u]) == 0u);
  } else if (lane == 1u) {
    check = select(0u, 1u, current_active_count == materialized_active_count);
  } else if (lane == 2u) {
    check = select(0u, 1u, current_active_count <= thermal_params.particle_count);
  }
  thermal_finalize_checks[lane] = check;
  workgroupBarrier();
  for (var stride = 32u; stride > 0u; stride = stride >> 1u) {
    if (lane < stride) {
      thermal_finalize_checks[lane] =
        thermal_finalize_checks[lane] & thermal_finalize_checks[lane + stride];
    }
    workgroupBarrier();
  }
  let admitted = thermal_finalize_checks[0u] != 0u;
  let dispatch_source_count = select(0u, current_active_count, admitted);
  let dispatch_workgroups = max(
    1u,
    dispatch_source_count / 64u
      + select(0u, 1u, dispatch_source_count % 64u != 0u)
  );
  if (lane == 0u) {
    atomicStore(
      &thermal_derived[THERMAL_PREFLIGHT_ACTIVE_MEMBER_ADMISSION_WORD],
      select(
        THERMAL_PREFLIGHT_ACTIVE_MEMBER_REJECTED,
        THERMAL_PREFLIGHT_ACTIVE_MEMBER_ADMITTED,
        admitted
      )
    );
  } else if (lane == 1u) {
    atomicStore(
      &thermal_derived[THERMAL_PREFLIGHT_EXPECTED_ACTIVE_MEMBER_COUNT_WORD],
      dispatch_source_count
    );
  } else if (lane == 2u) {
    atomicStore(&thermal_active_dispatch[0u], dispatch_workgroups);
  } else if (lane == 3u) {
    atomicStore(&thermal_active_dispatch[1u], 1u);
  } else if (lane == 4u) {
    atomicStore(&thermal_active_dispatch[2u], 1u);
  }
}

@compute @workgroup_size(64)
fn finalize_active_topology(
  @builtin(local_invocation_id) local_id: vec3<u32>,
  @builtin(workgroup_id) workgroup_id: vec3<u32>
) {
  if (
    workgroup_id.x != 0u
    || thermal_params.active_member_projection_enabled
      != THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_ACTIVE_SOURCE
  ) { return; }
  let lane = local_id.x;
  let header_admitted = thermal_prepass_active_source_view_admitted();
  let expected_active_count = select(
    0u,
    preflight_spatial_aggregate_view[18u],
    header_admitted
  );
  var check = 1u;
  if (lane == 0u) {
    check = select(0u, 1u, header_admitted);
  } else if (lane == 1u) {
    check = select(
      0u,
      1u,
      atomicLoad(&thermal_derived[THERMAL_PREFLIGHT_ACTIVE_MEMBER_ADMISSION_WORD])
        == THERMAL_PREFLIGHT_ACTIVE_MEMBER_ADMITTED
    );
  } else if (lane == 2u) {
    check = select(0u, 1u, atomicLoad(&thermal_derived[1u]) == 0u);
  } else if (lane == 3u) {
    check = select(
      0u,
      1u,
      atomicLoad(&thermal_derived[THERMAL_PREFLIGHT_PHYSICAL_TOPOLOGY_MISMATCH_WORD]) == 0u
    );
  } else if (lane == 4u) {
    check = select(
      0u,
      1u,
      atomicLoad(&thermal_derived[THERMAL_PREFLIGHT_CURRENT_ACTIVE_SOURCE_COUNT_WORD])
        == expected_active_count
    );
  } else if (lane == 5u) {
    check = select(
      0u,
      1u,
      atomicLoad(&thermal_derived[THERMAL_PREFLIGHT_ACTIVE_SOURCE_RANK_COUNT_WORD])
        == expected_active_count
    );
  }
  thermal_finalize_checks[lane] = check;
  workgroupBarrier();
  for (var stride = 32u; stride > 0u; stride = stride >> 1u) {
    if (lane < stride) {
      thermal_finalize_checks[lane] =
        thermal_finalize_checks[lane] & thermal_finalize_checks[lane + stride];
    }
    workgroupBarrier();
  }
  let topology_admitted = thermal_finalize_checks[0u] != 0u;
  if (lane == 0u) {
    atomicStore(
      &thermal_derived[THERMAL_PREFLIGHT_ACTIVE_MEMBER_ADMISSION_WORD],
      select(
        THERMAL_PREFLIGHT_ACTIVE_MEMBER_REJECTED,
        THERMAL_PREFLIGHT_ACTIVE_MEMBER_ADMITTED,
        topology_admitted
      )
    );
  } else if (lane == 1u) {
    atomicStore(
      &thermal_derived[THERMAL_PREFLIGHT_EXPECTED_ACTIVE_MEMBER_COUNT_WORD],
      expected_active_count
    );
  }
}

@compute @workgroup_size(64)
fn resolve_budget(
  @builtin(global_invocation_id) global_id: vec3<u32>,
  @builtin(local_invocation_index) local_invocation_index: u32,
  @builtin(workgroup_id) workgroup_id: vec3<u32>,
  @builtin(num_workgroups) num_workgroups: vec3<u32>
) {
  if (thermal_prepass_launch_excluded(
    workgroup_id,
    num_workgroups,
    THERMAL_PREFLIGHT_ACTIVE_SOURCE_DISPATCH_OFFSET
  )) { return; }
  let active_source_projection =
    thermal_params.active_member_projection_enabled
      == THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_ACTIVE_SOURCE;
  if (
    active_source_projection
    && atomicLoad(
      &thermal_derived[THERMAL_PREFLIGHT_ACTIVE_MEMBER_ADMISSION_WORD]
    ) != THERMAL_PREFLIGHT_ACTIVE_MEMBER_ADMITTED
  ) { return; }
  var particle_index = global_id.x;
  if (active_source_projection) {
    if (
      !thermal_prepass_launch_shape_admitted(workgroup_id, num_workgroups, THERMAL_PREFLIGHT_ACTIVE_SOURCE_DISPATCH_OFFSET)
    ) {
      if (
        workgroup_id.x == 0u
        && workgroup_id.y == 0u
        && local_invocation_index == 0u
      ) {
        atomicAdd(&thermal_derived[1u], 1u);
      }
      return;
    }
    let active_ordinal = (
      workgroup_id.x + workgroup_id.y * num_workgroups.x
    ) * 64u + local_invocation_index;
    let expected_active_count = atomicLoad(
      &thermal_derived[THERMAL_PREFLIGHT_EXPECTED_ACTIVE_MEMBER_COUNT_WORD]
    );
    if (active_ordinal >= expected_active_count) { return; }
    let source_lookup =
      thermal_prepass_active_source_at_ordinal(active_ordinal);
    if (source_lookup.admitted == 0u) {
      atomicAdd(&thermal_derived[1u], 1u);
      return;
    }
    particle_index = source_lookup.source_index;
  }
  if (particle_index >= thermal_params.particle_count) { return; }
  let row_offset = ${SCHROEDER_SPATIAL_THERMAL_DERIVED_HEADER_WORDS}u
    + particle_index * ${SCHROEDER_SPATIAL_THERMAL_DERIVED_ROW_WORDS}u;
  let pos_mass = source_state[particle_index * 2u];
  if (pos_mass.w <= 0.0) {
    atomicStore(&thermal_derived[row_offset + 4u], bitcast<u32>(1.0));
    atomicStore(&thermal_derived[row_offset + 5u], bitcast<u32>(1.0));
    return;
  }
  let vel_u = source_state[particle_index * 2u + 1u];
  let thermo0 = source_thermo[particle_index * 3u];
  let thermo1 = source_thermo[particle_index * 3u + 1u];
  let caloric = thermal_prepass_phase_caloric_selection(
    thermo0.x, vel_u.w, thermo0.y, thermo1
  );
  let selection = thermal_prepass_carrier_selection_checked(
    thermo0.x,
    vel_u.w,
    thermo0.y,
    thermo1,
    caloric
  );
  let reachable_domain = thermal_prepass_reachable_energy_domain(
    thermo0.x,
    vel_u.w,
    thermo0.y,
    thermo1,
    caloric
  );
  let neighbor_min_temperature = bitcast<f32>(
    atomicLoad(&thermal_derived[row_offset + 6u])
  );
  let neighbor_max_temperature = bitcast<f32>(
    atomicLoad(&thermal_derived[row_offset + 7u])
  );
  let lower_inverse = thermal_prepass_energy_inverse_for_temperature(
    thermo0.x,
    neighbor_min_temperature,
    false,
    vel_u.w,
    thermo0.y,
    thermo1,
    caloric
  );
  let upper_inverse = thermal_prepass_energy_inverse_for_temperature(
    thermo0.x,
    neighbor_max_temperature,
    true,
    vel_u.w,
    thermo0.y,
    thermo1,
    caloric
  );
  if (
    selection.ready != 1u
    || reachable_domain.ready != 1u
    || lower_inverse.ready != 1u
    || upper_inverse.ready != 1u
  ) {
    atomicAdd(&thermal_derived[1u], 1u);
    return;
  }
  var energy_lo = max(reachable_domain.energy_lo, lower_inverse.energy);
  var energy_hi = min(reachable_domain.energy_hi, upper_inverse.energy);
  let energy_scale = max(1.0, max(abs(vel_u.w), max(abs(energy_lo), abs(energy_hi))));
  let tolerance = 3.8146973e-6 * energy_scale;
  if (
    !thermal_prepass_finite(energy_lo)
    || !thermal_prepass_finite(energy_hi)
    || energy_hi < energy_lo
    || vel_u.w < energy_lo - tolerance
    || vel_u.w > energy_hi + tolerance
  ) {
    atomicAdd(&thermal_derived[1u], 1u);
    return;
  }
  energy_lo = min(vel_u.w, energy_lo);
  energy_hi = max(vel_u.w, energy_hi);
  let requested_gain_j = bitcast<f32>(
    atomicLoad(&thermal_derived[row_offset + 4u])
  );
  let requested_loss_j = bitcast<f32>(
    atomicLoad(&thermal_derived[row_offset + 5u])
  );
  if (
    !thermal_prepass_finite(requested_gain_j)
    || requested_gain_j < 0.0
    || !thermal_prepass_finite(requested_loss_j)
    || requested_loss_j < 0.0
  ) {
    atomicAdd(&thermal_derived[1u], 1u);
    return;
  }
  let gain_room_j = max(0.0, pos_mass.w * (energy_hi - vel_u.w));
  let loss_room_j = max(0.0, pos_mass.w * (vel_u.w - energy_lo));
  var gain_scale = 1.0;
  if (requested_gain_j > 0.0) {
    gain_scale = min(1.0, gain_room_j / requested_gain_j);
  }
  var loss_scale = 1.0;
  if (requested_loss_j > 0.0) {
    loss_scale = min(1.0, loss_room_j / requested_loss_j);
  }
  atomicStore(&thermal_derived[row_offset + 4u], bitcast<u32>(gain_scale));
  atomicStore(&thermal_derived[row_offset + 5u], bitcast<u32>(loss_scale));
  atomicStore(&thermal_derived[row_offset + 6u], bitcast<u32>(energy_lo));
  atomicStore(&thermal_derived[row_offset + 7u], bitcast<u32>(energy_hi));
}
`;

const exactNearTraversalV1Wgsl = createSchroederSpatialExactNearTraversalV1Wgsl({
  directoryBindingName: 'spatial_directory'
});
const exactNearTraversalV2Wgsl = createSchroederSpatialExactNearTraversalV2Wgsl({
  directoryBindingName: 'spatial_directory'
});
// The classic/native diagnostic derivations below intentionally remain v1.
const exactNearTraversalWgsl = exactNearTraversalV1Wgsl;

const spatialThermalExactEntryPointsWgsl = /* wgsl */ `
// A uniform temperature field has no pairwise conduction or radiation work to
// do, but it still owes the canonical apply stage one row per particle and the
// two consumer receipts their exact traversal totals.  Keep this state local to
// a workgroup so the two expensive directory-admission checks run once per
// group rather than once per source.  The certificate below deliberately
// excludes aggregate projection: that route materializes its source-rank
// sidecar during the normal budget pass, and skipping it would weaken the
// active-member proof for a later non-uniform epoch.  The compact active-rank
// view is different: the prepass authenticates every rank/source-index pair
// before it seals the compact dispatch, so it can publish the live rows by
// ordinal while the encoder's full-row clear preserves inert dormant rows.
var<workgroup> thermal_uniform_completion_workgroup_flag: u32;

fn thermal_uniform_completion_admitted() -> bool {
  let particle_count = thermal_params.particle_count;
  if (particle_count == 0u || atomicLoad(&thermal_derived[1u]) != 0u) {
    return false;
  }
  let global_max_temperature_bits = atomicLoad(&thermal_derived[2u]);
  let global_min_temperature_bits = ~atomicLoad(&thermal_derived[3u]);
  if (global_max_temperature_bits != global_min_temperature_bits) {
    return false;
  }
  if (
    conduction_expectation.support_profile_id
        != thermal_params.conduction_support_profile_id
    || radiation_expectation.support_profile_id
        != thermal_params.radiation_support_profile_id
    || !ss_exact_near_directory_admitted(conduction_expectation)
    || !ss_exact_near_directory_admitted(radiation_expectation)
  ) {
    return false;
  }
  let projection_mode = thermal_params.active_member_projection_enabled;
  let current_active_count = atomicLoad(
    &thermal_derived[THERMAL_CURRENT_ACTIVE_SOURCE_COUNT_WORD]
  );
  let expected_active_count = atomicLoad(
    &thermal_derived[THERMAL_EXPECTED_ACTIVE_MEMBER_COUNT_WORD]
  );
  if (current_active_count == 0u) { return false; }
  if (projection_mode == THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_NONE) {
    return expected_active_count == particle_count;
  }
  if (!thermal_active_member_projection_admitted()) { return false; }
  if (
    projection_mode == THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_LOCAL
    || projection_mode == THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_ACTIVE_RANK
    || projection_mode == THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_ACTIVE_SOURCE
  ) {
    return current_active_count == expected_active_count
      && atomicLoad(
        &thermal_derived[THERMAL_ACTIVE_SOURCE_RANK_COUNT_WORD]
      ) == current_active_count;
  }
  return false;
}

fn thermal_uniform_completion_workgroup_admitted(
  local_invocation_index: u32
) -> bool {
  if (local_invocation_index == 0u) {
    thermal_uniform_completion_workgroup_flag = select(
      0u,
      1u,
      thermal_uniform_completion_admitted()
    );
  }
  return workgroupUniformLoad(
    &thermal_uniform_completion_workgroup_flag
  ) != 0u;
}

fn thermal_record_uniform_completion(budget_mode: bool) {
  let source_count = thermal_params.particle_count;
  var source_invocation_count = source_count;
  if (
    thermal_params.active_member_projection_enabled
      != THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_NONE
  ) {
    source_invocation_count = atomicLoad(
      &thermal_derived[THERMAL_EXPECTED_ACTIVE_MEMBER_COUNT_WORD]
    );
  }
  thermal_evidence_add(0u, source_invocation_count, true);
  thermal_evidence_add(0u, source_invocation_count, false);
  thermal_evidence_add(1u, source_invocation_count, true);
  thermal_evidence_add(1u, source_invocation_count, false);
  if (!budget_mode) {
    if (thermal_params.candidate_capacity != 0u) {
      // No pairwise candidates are consumed when the GPU-derived field is
      // uniform.  Record this separately from replay/rewalk so a READY CSR
      // header cannot be misreported as an actual candidate replay.
      thermal_csr_mark_route(THERMAL_CSR_ROUTE_UNIFORM_COMPLETION);
    }
    atomicAdd(&thermal_proposals[15u], source_count);
    thermal_evidence_add(6u, source_count, true);
    thermal_evidence_add(6u, source_count, false);
  }
}

fn thermal_publish_uniform_completion_row(particle_index: u32) {
  let row_offset = THERMAL_PROPOSAL_HEADER_WORDS
    + particle_index * THERMAL_PROPOSAL_ROW_WORDS;
  let derived_row_offset = THERMAL_DERIVED_HEADER_WORDS
    + particle_index * THERMAL_DERIVED_ROW_WORDS;
  atomicStore(&thermal_proposals[row_offset], 0u);
  atomicStore(&thermal_proposals[row_offset + 1u], 0u);
  atomicStore(
    &thermal_proposals[row_offset + 2u],
    atomicLoad(&thermal_derived[derived_row_offset + 6u])
  );
  atomicStore(
    &thermal_proposals[row_offset + 3u],
    atomicLoad(&thermal_derived[derived_row_offset + 7u])
  );
}

fn thermal_publish_dormant_projection_rows(
  expected_active_count: u32,
  budget_mode: bool
) {
  if (expected_active_count > thermal_params.particle_count) { return; }
  let dormant_count = thermal_params.particle_count - expected_active_count;
  if (dormant_count == 0u) { return; }
  if (!budget_mode) {
    // Dormant storage is cleared and authenticated as inert output by the
    // physical topology preflight. It contributes complete proposal rows,
    // never fabricated source invocations or directory admissions.
    atomicAdd(&thermal_proposals[15u], dormant_count);
    thermal_evidence_add(6u, dormant_count, true);
    thermal_evidence_add(6u, dormant_count, false);
  }
}

fn thermal_fail_active_source_rank_lookup() {
  atomicAdd(&thermal_derived[1u], 1u);
  thermal_evidence_add(0u, 1u, true);
  thermal_evidence_add(0u, 1u, false);
  thermal_evidence_add(5u, 1u, true);
  thermal_evidence_add(5u, 1u, false);
  thermal_mark_invalid(true);
  thermal_mark_invalid(false);
}

fn thermal_publish_uniform_completion_active_ordinal(active_ordinal: u32) {
  let lookup = thermal_active_rank_view_source_at_ordinal(active_ordinal, false);
  if (lookup.admitted == 0u) {
    thermal_fail_active_source_rank_lookup();
    return;
  }
  thermal_publish_uniform_completion_row(lookup.source_index);
}

fn thermal_publish_uniform_completion_active_source_ordinal(
  active_ordinal: u32
) {
  let lookup = thermal_active_source_view_source_at_ordinal(active_ordinal);
  if (lookup.admitted == 0u) {
    thermal_fail_active_source_rank_lookup();
    return;
  }
  thermal_publish_uniform_completion_row(lookup.source_index);
}

fn thermal_materialize_uniform_completion_active_ordinal(active_ordinal: u32) {
  let lookup = thermal_active_rank_view_source_at_ordinal(active_ordinal, false);
  let sidecar_word = thermal_active_source_rank_sidecar_word(active_ordinal);
  if (lookup.admitted == 0u || sidecar_word >= arrayLength(&thermal_derived)) {
    thermal_fail_active_source_rank_lookup();
    return;
  }
  atomicStore(&thermal_derived[sidecar_word], lookup.source_rank);
}

fn thermal_fail_active_projection_global_seal() {
  // This is one global malformed-authority certificate, not P fabricated
  // source invocations. Both law passes and the A=0 finalizer can observe the
  // same rejected seal, so claim publication exactly once.
  if (atomicMax(&thermal_proposals[6u], 1u) != 0u) { return; }
  atomicStore(&thermal_proposals[7u], 1u);
  thermal_evidence_add(5u, 1u, true);
  thermal_evidence_add(5u, 1u, false);
}

var<workgroup> zero_proj_checks: array<u32, 64>;

@compute @workgroup_size(64)
fn finalize_zero_active_projection(
  @builtin(local_invocation_id) local_id: vec3<u32>,
  @builtin(workgroup_id) workgroup_id: vec3<u32>
) {
  if (
    workgroup_id.x != 0u
    || thermal_params.active_member_projection_enabled
      != THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_ACTIVE_SOURCE
  ) { return; }
  let lane = local_id.x;
  let expected_active_count = atomicLoad(
    &thermal_derived[THERMAL_EXPECTED_ACTIVE_MEMBER_COUNT_WORD]
  );
  var check = 1u;
  if (lane == 0u) {
    check = select(0u, 1u, thermal_active_member_projection_admitted());
  } else if (lane == 1u) {
    check = select(0u, 1u, atomicLoad(&thermal_derived[1u]) == 0u);
  } else if (lane == 2u) {
    check = select(
      0u,
      1u,
      atomicLoad(&thermal_derived[THERMAL_CURRENT_ACTIVE_SOURCE_COUNT_WORD]) == 0u
    );
  } else if (lane == 3u) {
    check = select(
      0u,
      1u,
      atomicLoad(&thermal_derived[THERMAL_ACTIVE_SOURCE_RANK_COUNT_WORD]) == 0u
    );
  }
  zero_proj_checks[lane] = check;
  workgroupBarrier();
  for (var stride = 32u; stride > 0u; stride = stride >> 1u) {
    if (lane < stride) {
      zero_proj_checks[lane] =
        zero_proj_checks[lane] & zero_proj_checks[lane + stride];
    }
    workgroupBarrier();
  }
  if (expected_active_count != 0u) { return; }
  let admitted = zero_proj_checks[0u] != 0u;
  if (!admitted) {
    if (lane == 0u) {
      thermal_fail_active_projection_global_seal();
    }
    return;
  }
  // A canonical proposal still publishes one inert row per physical slot.
  // Both law traversals were exact zero-dispatch no-ops. The retained
  // physical preflight authenticated every cleared dormant output row, so
  // proposal completeness is P while source invocation/admission counts stay
  // truthfully zero.
  if (lane == 0u) {
    thermal_publish_dormant_projection_rows(0u, true);
    thermal_publish_dormant_projection_rows(0u, false);
  }
}

fn thermal_traverse_exact_source_rank(
  source_rank: u32,
  budget_mode: bool,
  active_rank_prevalidated: bool
) {
  let lookup = ss_exact_near_source_at_member(
    conduction_expectation,
    source_rank
  );
  if (
    lookup.admitted == 0u
    || lookup.source_index >= thermal_params.particle_count
  ) {
    thermal_evidence_add(0u, 1u, true);
    thermal_evidence_add(0u, 1u, false);
    thermal_evidence_add(5u, 1u, true);
    thermal_evidence_add(5u, 1u, false);
    thermal_mark_invalid(true);
    thermal_mark_invalid(false);
    return;
  }
  thermal_traverse_particle(
    lookup.source_index,
    budget_mode,
    select(
      0u,
      2u,
      !budget_mode && thermal_params.candidate_capacity != 0u
    ),
    active_rank_prevalidated
  );
}

@compute @workgroup_size(64)
fn budget(
  @builtin(global_invocation_id) global_id: vec3<u32>,
  @builtin(local_invocation_index) local_invocation_index: u32,
  @builtin(workgroup_id) workgroup_id: vec3<u32>,
  @builtin(num_workgroups) num_workgroups: vec3<u32>
) {
  if (thermal_active_source_launch_excluded(workgroup_id, num_workgroups)) {
    return;
  }
  thermal_prepare_pair_authority_flags(local_invocation_index);
  let source_ordinal = thermal_projection_work_ordinal(
    global_id,
    local_invocation_index,
    workgroup_id,
    num_workgroups
  );
  if (!thermal_active_source_dispatch_matches(num_workgroups)) {
    if (source_ordinal == 0u) {
      thermal_fail_active_projection_global_seal();
    }
    return;
  }
  if (thermal_uniform_completion_workgroup_admitted(local_invocation_index)) {
    let projection_mode = thermal_params.active_member_projection_enabled;
    if (
      projection_mode == THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_ACTIVE_RANK
      && source_ordinal < atomicLoad(
        &thermal_derived[THERMAL_EXPECTED_ACTIVE_MEMBER_COUNT_WORD]
      )
    ) {
      thermal_materialize_uniform_completion_active_ordinal(source_ordinal);
    }
    if (
      workgroup_id.x == 0u
      && workgroup_id.y == 0u
      && local_invocation_index == 0u
    ) {
      thermal_record_uniform_completion(true);
    }
    return;
  }
  let projection_mode = thermal_params.active_member_projection_enabled;
  if (projection_mode == THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_NONE) {
    if (source_ordinal >= thermal_params.particle_count) { return; }
    thermal_traverse_exact_source_rank(source_ordinal, true, false);
    return;
  }
  if (!thermal_active_member_projection_admitted()) {
    if (source_ordinal == 0u) {
      thermal_fail_active_projection_global_seal();
    }
    return;
  }
  let expected_active_count = atomicLoad(
    &thermal_derived[THERMAL_EXPECTED_ACTIVE_MEMBER_COUNT_WORD]
  );
  let current_active_count = atomicLoad(
    &thermal_derived[THERMAL_CURRENT_ACTIVE_SOURCE_COUNT_WORD]
  );
  let materialized_active_count = atomicLoad(
    &thermal_derived[THERMAL_ACTIVE_SOURCE_RANK_COUNT_WORD]
  );
  if (
    atomicLoad(&thermal_derived[1u]) != 0u
    || current_active_count != expected_active_count
    || (
      (
        projection_mode == THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_LOCAL
        || projection_mode
          == THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_ACTIVE_RANK
        || projection_mode
          == THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_ACTIVE_SOURCE
      )
      && materialized_active_count != expected_active_count
    )
  ) {
    if (source_ordinal == 0u) {
      thermal_fail_active_projection_global_seal();
    }
    return;
  }
  if (source_ordinal == 0u) {
    thermal_publish_dormant_projection_rows(expected_active_count, true);
  }
  if (projection_mode == THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_LOCAL) {
    if (source_ordinal >= thermal_params.particle_count) { return; }
    let local_sidecar_word = thermal_active_source_rank_sidecar_word(
      source_ordinal
    );
    if (local_sidecar_word >= arrayLength(&thermal_derived)) {
      thermal_fail_active_source_rank_lookup();
      return;
    }
    let local_source_rank = atomicLoad(&thermal_derived[local_sidecar_word]);
    if (local_source_rank == 0xffffffffu) { return; }
    if (local_source_rank != source_ordinal) {
      thermal_fail_active_source_rank_lookup();
      return;
    }
    thermal_traverse_exact_source_rank(local_source_rank, true, false);
    return;
  }
  if (source_ordinal >= expected_active_count) { return; }
  if (projection_mode == THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_ACTIVE_SOURCE) {
    let lookup = thermal_active_source_view_source_at_ordinal(source_ordinal);
    if (lookup.admitted == 0u) {
      thermal_fail_active_source_rank_lookup();
      return;
    }
    thermal_traverse_particle(lookup.source_index, true, 0u, false);
    return;
  }
  let sidecar_word = thermal_active_source_rank_sidecar_word(source_ordinal);
  if (sidecar_word >= arrayLength(&thermal_derived)) {
    thermal_fail_active_source_rank_lookup();
    return;
  }
  var source_rank = atomicLoad(&thermal_derived[sidecar_word]);
  if (projection_mode == THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_AGGREGATE) {
    let lookup = thermal_active_source_rank_at_ordinal(source_ordinal);
    if (lookup.admitted == 0u) {
      thermal_fail_active_source_rank_lookup();
      return;
    }
    source_rank = lookup.source_rank;
    atomicStore(&thermal_derived[sidecar_word], source_rank);
    atomicAdd(&thermal_derived[THERMAL_ACTIVE_SOURCE_RANK_COUNT_WORD], 1u);
  } else if (
    projection_mode == THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_ACTIVE_RANK
  ) {
    let lookup = thermal_active_rank_view_source_at_ordinal(
      source_ordinal,
      false
    );
    if (lookup.admitted == 0u) {
      thermal_fail_active_source_rank_lookup();
      return;
    }
    source_rank = lookup.source_rank;
    atomicStore(&thermal_derived[sidecar_word], source_rank);
  }
  thermal_traverse_exact_source_rank(
    source_rank,
    true,
    projection_mode == THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_ACTIVE_RANK
  );
}

@compute @workgroup_size(64)
fn propose(
  @builtin(global_invocation_id) global_id: vec3<u32>,
  @builtin(local_invocation_index) local_invocation_index: u32,
  @builtin(workgroup_id) workgroup_id: vec3<u32>,
  @builtin(num_workgroups) num_workgroups: vec3<u32>
) {
  if (thermal_active_source_launch_excluded(workgroup_id, num_workgroups)) {
    return;
  }
  thermal_prepare_pair_authority_flags(local_invocation_index);
  let source_ordinal = thermal_projection_work_ordinal(
    global_id,
    local_invocation_index,
    workgroup_id,
    num_workgroups
  );
  if (!thermal_active_source_dispatch_matches(num_workgroups)) {
    if (source_ordinal == 0u) {
      thermal_fail_active_projection_global_seal();
    }
    return;
  }
  if (thermal_uniform_completion_workgroup_admitted(local_invocation_index)) {
    let projection_mode = thermal_params.active_member_projection_enabled;
    if (
      projection_mode == THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_ACTIVE_RANK
      && source_ordinal < atomicLoad(
        &thermal_derived[THERMAL_EXPECTED_ACTIVE_MEMBER_COUNT_WORD]
      )
    ) {
      thermal_publish_uniform_completion_active_ordinal(source_ordinal);
    } else if (
      projection_mode == THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_ACTIVE_SOURCE
      && source_ordinal < atomicLoad(
        &thermal_derived[THERMAL_EXPECTED_ACTIVE_MEMBER_COUNT_WORD]
      )
    ) {
      thermal_publish_uniform_completion_active_source_ordinal(
        source_ordinal
      );
    } else if (
      projection_mode != THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_ACTIVE_RANK
      && projection_mode
        != THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_ACTIVE_SOURCE
      && source_ordinal < thermal_params.particle_count
    ) {
      thermal_publish_uniform_completion_row(source_ordinal);
    }
    if (
      workgroup_id.x == 0u
      && workgroup_id.y == 0u
      && local_invocation_index == 0u
    ) {
      thermal_record_uniform_completion(false);
    }
    return;
  }
  let projection_mode = thermal_params.active_member_projection_enabled;
  if (projection_mode == THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_NONE) {
    if (source_ordinal >= thermal_params.particle_count) { return; }
    thermal_traverse_exact_source_rank(source_ordinal, false, false);
    return;
  }
  if (!thermal_active_member_projection_admitted()) {
    if (source_ordinal == 0u) {
      thermal_fail_active_projection_global_seal();
    }
    return;
  }
  let expected_active_count = atomicLoad(
    &thermal_derived[THERMAL_EXPECTED_ACTIVE_MEMBER_COUNT_WORD]
  );
  let materialized_active_count = atomicLoad(
    &thermal_derived[THERMAL_ACTIVE_SOURCE_RANK_COUNT_WORD]
  );
  let current_active_count = atomicLoad(
    &thermal_derived[THERMAL_CURRENT_ACTIVE_SOURCE_COUNT_WORD]
  );
  if (
    atomicLoad(&thermal_derived[1u]) != 0u
    || current_active_count != expected_active_count
    || materialized_active_count != expected_active_count
  ) {
    if (source_ordinal == 0u) {
      thermal_fail_active_projection_global_seal();
    }
    return;
  }
  if (source_ordinal == 0u) {
    thermal_publish_dormant_projection_rows(expected_active_count, false);
  }
  if (projection_mode == THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_LOCAL) {
    if (source_ordinal >= thermal_params.particle_count) { return; }
    let local_sidecar_word = thermal_active_source_rank_sidecar_word(
      source_ordinal
    );
    if (local_sidecar_word >= arrayLength(&thermal_derived)) {
      thermal_fail_active_source_rank_lookup();
      return;
    }
    let local_source_rank = atomicLoad(&thermal_derived[local_sidecar_word]);
    if (local_source_rank == 0xffffffffu) { return; }
    if (local_source_rank != source_ordinal) {
      thermal_fail_active_source_rank_lookup();
      return;
    }
    thermal_traverse_exact_source_rank(local_source_rank, false, false);
    return;
  }
  if (source_ordinal >= expected_active_count) { return; }
  if (projection_mode == THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_ACTIVE_SOURCE) {
    let lookup = thermal_active_source_view_source_at_ordinal(source_ordinal);
    if (lookup.admitted == 0u) {
      thermal_fail_active_source_rank_lookup();
      return;
    }
    thermal_traverse_particle(
      lookup.source_index,
      false,
      select(0u, 2u, thermal_params.candidate_capacity != 0u),
      false
    );
    return;
  }
  let sidecar_word = thermal_active_source_rank_sidecar_word(source_ordinal);
  if (sidecar_word >= arrayLength(&thermal_derived)) {
    thermal_fail_active_source_rank_lookup();
    return;
  }
  let source_rank = atomicLoad(&thermal_derived[sidecar_word]);
  if (
    projection_mode == THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_ACTIVE_RANK
  ) {
    let lookup = thermal_active_rank_view_source_at_ordinal(
      source_ordinal,
      false
    );
    if (lookup.admitted == 0u || lookup.source_rank != source_rank) {
      thermal_fail_active_source_rank_lookup();
      return;
    }
  }
  thermal_traverse_exact_source_rank(
    source_rank,
    false,
    projection_mode == THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_ACTIVE_RANK
  );
}
`;

const classicThermalExactEntryPointsWgsl = /* wgsl */ `
@compute @workgroup_size(64)
fn budget(@builtin(global_invocation_id) global_id: vec3<u32>) {
  if (global_id.x >= thermal_params.particle_count) { return; }
  thermal_traverse_particle(global_id.x, true, 0u, false);
}

@compute @workgroup_size(64)
fn propose(@builtin(global_invocation_id) global_id: vec3<u32>) {
  if (global_id.x >= thermal_params.particle_count) { return; }
  thermal_traverse_particle(global_id.x, false, 0u, false);
}
`;

// The exact thermal budget owns this compact, source-major candidate receipt.
// It is intentionally not shared with the mechanical pair graph: its support
// policy, active-member projection, and matched-time lifetime are thermal-law
// specific. The direct budget traversal writes raw peers plus one terminal
// skipped-member-count sentinel directly into its fixed source-major row. In
// particular, LOCAL projection keeps its compact source dispatch but its
// canonical directory still contains dormant phase companions and spare
// capacity. Those non-self, non-positive-mass peers have no pair-law effect;
// account for their candidate visits in the terminal record rather than
// consuming one bounded row word each. A sealed receipt replays
// deterministically for the reciprocal pass; an unsealed row receipt makes
// that pass rewalk the authenticated directory instead.
//
// Keep the extension in named fragments.  The classic thermal shader is
// mechanically derived from the shared pair-law source below and strips this
// exact-near-only ABI before compiling its own ten-binding variants.
const thermalCandidateCsrBindingsWgsl = /* wgsl */ `
// ULG_THERMAL_CANDIDATE_CSR_BINDINGS_BEGIN
@group(0) @binding(11) var<storage, read_write> thermal_csr_source_row_states: array<atomic<u32>>;
@group(0) @binding(12) var<storage, read> mechanical_interface_receipt:
  array<u32>;
@group(0) @binding(13) var<storage, read_write> thermal_csr_control_and_peers: array<atomic<u32>>;
// ULG_THERMAL_CANDIDATE_CSR_BINDINGS_END
`;

const thermalCandidateCsrAdmissionWgsl = /* wgsl */ `
  // ULG_THERMAL_CANDIDATE_CSR_ADMISSION_BEGIN
  let csr_lookup = lookup_mode == 2u;
  if (csr_lookup) {
    conduction_admitted = conduction_expectation.support_profile_id
      == thermal_params.conduction_support_profile_id
      && ss_exact_near_directory_admitted(conduction_expectation);
    radiation_admitted = radiation_expectation.support_profile_id
      == thermal_params.radiation_support_profile_id
      && ss_exact_near_directory_admitted(radiation_expectation);
  }
  let csr_active_projection_admitted = !csr_lookup
    || thermal_active_member_projection_admitted();
  conduction_admitted = conduction_admitted
    && csr_active_projection_admitted;
  radiation_admitted = radiation_admitted
    && csr_active_projection_admitted;
  // ULG_THERMAL_CANDIDATE_CSR_ADMISSION_END
`;

const thermalCandidateCsrTraversalPreludeWgsl = /* wgsl */ `
  // ULG_THERMAL_CANDIDATE_CSR_TRAVERSAL_PRELUDE_BEGIN
  var thermal_csr_capture = budget_mode && exact_near_lookup
    && thermal_params.candidate_capacity != 0u;
  var thermal_csr_capture_row = ThermalCsrCaptureRow(0u, 0u, 0u);
  var thermal_csr_capture_abandoned = false;
  if (thermal_csr_capture) {
    thermal_csr_capture_row = thermal_csr_claim_source_row(particle_index);
    if (thermal_csr_capture_row.admitted == 0u) {
      // The candidate arena is an optional reuse receipt.  Preserve the
      // complete budget traversal when it cannot be claimed; the reciprocal
      // pass will rewalk the authenticated directory instead of consuming a
      // partial row.
      thermal_csr_capture = false;
      thermal_csr_capture_abandoned = true;
    }
  }
  var thermal_csr_capture_record_count = 0u;
  var thermal_csr_skipped_member_count = 0u;
  // ULG_THERMAL_CANDIDATE_CSR_TRAVERSAL_PRELUDE_END
`;

const thermalCandidateCsrRoutePreludeWgsl = /* wgsl */ `
  // ULG_THERMAL_CANDIDATE_CSR_ROUTE_PRELUDE_BEGIN
  // The proposal path is the only consumer of the captured candidate rows.
  // Evaluate the same authenticated admission used by the exact branch before
  // entering it, then preserve that branch's original directory fallback.
  if (!budget_mode && lookup_mode == 2u) {
    thermal_csr_mark_route(select(
      THERMAL_CSR_ROUTE_EXACT_NEAR_REWALK,
      THERMAL_CSR_ROUTE_REPLAY,
      thermal_csr_replay_admitted()
    ));
  }
  // ULG_THERMAL_CANDIDATE_CSR_ROUTE_PRELUDE_END
`;

const thermalCandidateCsrDormantRouteWgsl = /* wgsl */ `
      // ULG_THERMAL_CANDIDATE_CSR_DORMANT_ROUTE_BEGIN
      if (thermal_params.candidate_capacity != 0u) {
        thermal_csr_mark_route(THERMAL_CSR_ROUTE_DORMANT);
      }
      // ULG_THERMAL_CANDIDATE_CSR_DORMANT_ROUTE_END
`;

const thermalCandidateCsrCaptureCandidateWgsl = /* wgsl */ `
            // ULG_THERMAL_CANDIDATE_CSR_CAPTURE_CANDIDATE_BEGIN
            if (thermal_csr_capture) {
              // The budget visit has already performed the authoritative
              // pair-law classification. Preserve every non-self candidate
              // count through the terminal record, but retain a raw peer only
              // when the exact reciprocal pass could reach a thermal effect
              // or a defensive malformed-state path. Self stays raw because
              // it never increments the candidate count in the first place.
              if (
                thermal_pair_visit.outcome
                  == THERMAL_PAIR_VISIT_OUTCOME_NO_REPLAY
              ) {
                if (!thermal_csr_add_skipped_member_count(
                  &thermal_csr_skipped_member_count,
                  1u
                )) {
                  thermal_csr_capture = false;
                  thermal_csr_capture_abandoned = true;
                }
              } else {
                var encoded_candidate = other_index;
                var cache_encodable = false;
                if (
                  thermal_pair_visit.mechanical_interface_cache_state
                    == THERMAL_MECHANICAL_INTERFACE_CACHE_MISS
                  && other_index <= THERMAL_CSR_VALUE_MASK
                ) {
                  // An untagged peer is an exact cached miss. Replay must not
                  // repeat the receipt-row search for this record.
                  cache_encodable = true;
                } else if (
                  thermal_pair_visit.mechanical_interface_cache_state
                    == THERMAL_MECHANICAL_INTERFACE_CACHE_CURSOR
                  && thermal_pair_visit.mechanical_interface_receipt_cursor
                    <= THERMAL_CSR_VALUE_MASK
                ) {
                  encoded_candidate = THERMAL_CSR_MECHANICAL_CURSOR_BIT
                    | thermal_pair_visit.mechanical_interface_receipt_cursor;
                  cache_encodable = true;
                }
                if (
                  !cache_encodable
                  || !thermal_csr_capture_candidate(
                    thermal_csr_capture_row,
                    &thermal_csr_capture_record_count,
                    encoded_candidate,
                    false
                  )
                ) {
                  // An unproven result or an unencodable cursor may not turn
                  // into a cached miss. Abandon the optional receipt so the
                  // reciprocal pass performs the exact live directory walk.
                  thermal_csr_capture = false;
                  thermal_csr_capture_abandoned = true;
                }
              }
            }
            // ULG_THERMAL_CANDIDATE_CSR_CAPTURE_CANDIDATE_END
`;

const thermalCandidateCsrSkippedMemberWgsl = /* wgsl */ `
            // ULG_THERMAL_CANDIDATE_CSR_SKIPPED_MEMBER_BEGIN
            if (
              thermal_csr_capture
              && !thermal_csr_add_skipped_member_count(
                &thermal_csr_skipped_member_count,
                skipped_dormant_count
              )
            ) {
              thermal_csr_capture = false;
              thermal_csr_capture_abandoned = true;
            }
            // ULG_THERMAL_CANDIDATE_CSR_SKIPPED_MEMBER_END
`;

const thermalCandidateCsrExactTraversalPrefixWgsl = /* wgsl */ `  if (
    csr_lookup && thermal_csr_replay_admitted()
  ) {
    let csr_range = thermal_csr_source_range(particle_index);
    if (csr_range.admitted == 0u) {
      malformed = true;
    } else {
      var csr_seen_skipped_member_count = false;
      for (
        var csr_cursor = csr_range.begin;
        csr_cursor < csr_range.end;
        csr_cursor = csr_cursor + 1u
      ) {
        let encoded_peer = atomicLoad(
          &thermal_csr_control_and_peers[
            THERMAL_CSR_CONTROL_WORDS + csr_cursor
          ]
        );
        if ((encoded_peer & THERMAL_CSR_SKIPPED_MEMBER_BIT) != 0u) {
          if (
            (encoded_peer & THERMAL_CSR_MECHANICAL_CURSOR_BIT) != 0u
            || csr_seen_skipped_member_count
            || csr_cursor + 1u != csr_range.end
          ) {
            malformed = true;
            break;
          }
          let skipped_member_count = encoded_peer & THERMAL_CSR_VALUE_MASK;
          if (
            !thermal_add_local(
              &conduction_candidate_visit_count,
              skipped_member_count
            )
            || !thermal_add_local(
              &radiation_candidate_visit_count,
              skipped_member_count
            )
          ) {
            local_count_overflow = true;
            malformed = true;
            break;
          }
          csr_seen_skipped_member_count = true;
          continue;
        }
        var other_index = encoded_peer & THERMAL_CSR_VALUE_MASK;
        var mechanical_interface_cache = thermal_mechanical_interface_miss();
        if ((encoded_peer & THERMAL_CSR_MECHANICAL_CURSOR_BIT) != 0u) {
          let cursor_lookup = thermal_mechanical_interface_lookup_cursor(
            particle_index,
            other_index
          );
          if (cursor_lookup.admitted == 0u) {
            malformed = true;
            break;
          }
          other_index = cursor_lookup.peer_index;
          mechanical_interface_cache = ThermalMechanicalInterfaceLookup(
            cursor_lookup.classified,
            cursor_lookup.effective_face_area_m2,
            encoded_peer & THERMAL_CSR_VALUE_MASK,
            THERMAL_MECHANICAL_INTERFACE_CACHE_CURSOR
          );
        } else if (other_index >= thermal_params.particle_count) {
          malformed = true;
          break;
        }
        thermal_visit_fused_pair_cached(
          budget_mode,
          particle_index,
          other_index,
          self_pos_mass.xyz,
          self_mass,
          self_temperature,
          self_temperature_slope,
          self_radius_m,
          self_emissivity,
          self_gain_scale,
          self_loss_scale,
          &requested_gain_j,
          &requested_loss_j,
          &conduction_specific_energy_delta,
          &radiation_specific_energy_delta,
          &neighbor_min_temperature,
          &neighbor_max_temperature,
          &conduction_candidate_visit_count,
          &radiation_candidate_visit_count,
          &conduction_mask_hit_count,
          &radiation_mask_hit_count,
          &local_count_overflow,
          mechanical_interface_cache
        );
      }
      if (!csr_seen_skipped_member_count) {
        malformed = true;
      }
    }
  } else {
`;

const thermalCandidateCsrExactTraversalSuffixWgsl = /* wgsl */ `  // ULG_THERMAL_CANDIDATE_CSR_EXACT_SUFFIX_BEGIN
  }
  // ULG_THERMAL_CANDIDATE_CSR_EXACT_SUFFIX_END
`;

const thermalCandidateCsrFinalizeCaptureWgsl = /* wgsl */ `  // ULG_THERMAL_CANDIDATE_CSR_FINALIZE_CAPTURE_BEGIN
  if (thermal_csr_capture) {
    if (
      !malformed
      && !thermal_csr_capture_candidate(
        thermal_csr_capture_row,
        &thermal_csr_capture_record_count,
        THERMAL_CSR_SKIPPED_MEMBER_BIT | thermal_csr_skipped_member_count,
        true
      )
    ) {
      thermal_csr_capture = false;
      thermal_csr_capture_abandoned = true;
    }
    if (
      thermal_csr_capture
      && !malformed
      && !thermal_csr_finish_capture(
        particle_index,
        thermal_csr_capture_row,
        thermal_csr_capture_record_count
      )
    ) {
      thermal_csr_capture = false;
      thermal_csr_capture_abandoned = true;
    }
  }
  if (thermal_csr_capture_abandoned || (thermal_csr_capture && malformed)) {
    thermal_csr_abort_capture(thermal_csr_capture_row);
  }
  // ULG_THERMAL_CANDIDATE_CSR_FINALIZE_CAPTURE_END
`;

const thermalCandidateCsrHelpersWgsl = /* wgsl */ `
// ULG_THERMAL_CANDIDATE_CSR_HELPERS_BEGIN
const THERMAL_CSR_MAGIC: u32 = ${SCHROEDER_SPATIAL_THERMAL_CSR_MAGIC}u;
const THERMAL_CSR_VERSION: u32 = ${SCHROEDER_SPATIAL_THERMAL_CSR_VERSION}u;
const THERMAL_CSR_CONTROL_WORDS: u32 = ${SCHROEDER_SPATIAL_THERMAL_CSR_CONTROL_WORDS}u;
const THERMAL_CSR_ROW_STRIDE_WORD: u32 = ${SCHROEDER_SPATIAL_THERMAL_CSR_ROW_STRIDE_WORD}u;
const THERMAL_CSR_STATUS_WORD: u32 = ${SCHROEDER_SPATIAL_THERMAL_CSR_STATUS_WORD}u;
const THERMAL_CSR_ROUTE_WORD: u32 = ${SCHROEDER_SPATIAL_THERMAL_CSR_ROUTE_WORD}u;
const THERMAL_CSR_ROW_STATE_WRITING: u32 = ${SCHROEDER_SPATIAL_THERMAL_CSR_ROW_STATE_WRITING}u;
const THERMAL_CSR_SKIPPED_MEMBER_BIT: u32 = ${SCHROEDER_SPATIAL_THERMAL_CSR_SKIPPED_MEMBER_BIT}u;
const THERMAL_CSR_MECHANICAL_CURSOR_BIT: u32 = ${SCHROEDER_SPATIAL_THERMAL_CSR_MECHANICAL_CURSOR_BIT}u;
const THERMAL_CSR_VALUE_MASK: u32 = ${SCHROEDER_SPATIAL_THERMAL_CSR_VALUE_MASK}u;
const THERMAL_CSR_STATUS_READY: u32 = ${SCHROEDER_SPATIAL_THERMAL_CSR_STATUS_READY}u;
const THERMAL_CSR_STATUS_INVALID: u32 = ${SCHROEDER_SPATIAL_THERMAL_CSR_STATUS_INVALID}u;
const THERMAL_CSR_STATUS_OVERFLOW: u32 = ${SCHROEDER_SPATIAL_THERMAL_CSR_STATUS_OVERFLOW}u;
const THERMAL_CSR_STATUS_ROWS_FINALIZED: u32 = ${SCHROEDER_SPATIAL_THERMAL_CSR_STATUS_ROWS_FINALIZED}u;
const THERMAL_CSR_STATUS_VALIDATED: u32 = ${SCHROEDER_SPATIAL_THERMAL_CSR_STATUS_VALIDATED}u;
const THERMAL_CSR_ROUTE_UNIFORM_COMPLETION: u32 = ${SCHROEDER_SPATIAL_THERMAL_CSR_ROUTE_UNIFORM_COMPLETION}u;
const THERMAL_CSR_ROUTE_REPLAY: u32 = ${SCHROEDER_SPATIAL_THERMAL_CSR_ROUTE_REPLAY}u;
const THERMAL_CSR_ROUTE_EXACT_NEAR_REWALK: u32 = ${SCHROEDER_SPATIAL_THERMAL_CSR_ROUTE_EXACT_NEAR_REWALK}u;
const THERMAL_CSR_ROUTE_DORMANT: u32 = ${SCHROEDER_SPATIAL_THERMAL_CSR_ROUTE_DORMANT}u;

struct ThermalCsrRange {
  begin: u32,
  end: u32,
  admitted: u32,
};

struct ThermalCsrCaptureRow {
  base: u32,
  stride: u32,
  admitted: u32,
};

fn thermal_csr_mark_status(status_bits: u32) {
  if (arrayLength(&thermal_csr_control_and_peers) > THERMAL_CSR_STATUS_WORD) {
    atomicOr(
      &thermal_csr_control_and_peers[THERMAL_CSR_STATUS_WORD],
      status_bits
    );
  }
}

fn thermal_csr_mark_route(route_bits: u32) {
  if (arrayLength(&thermal_csr_control_and_peers) > THERMAL_CSR_ROUTE_WORD) {
    atomicOr(
      &thermal_csr_control_and_peers[THERMAL_CSR_ROUTE_WORD],
      route_bits
    );
  }
}

// This is intentionally narrower than thermal_uniform_completion_admitted().
// A pairwise candidate arena is empty whenever the derived temperature field
// is uniform, even if some separate completion receipt cannot be short-cut.
// The normal proposal path still performs its own directory/projection
// admission before it consumes that zero-row replay receipt.
fn thermal_csr_pairwise_temperature_uniform() -> bool {
  return thermal_params.particle_count != 0u
    && atomicLoad(&thermal_derived[1u]) == 0u
    && atomicLoad(&thermal_derived[2u])
      == ~atomicLoad(&thermal_derived[3u]);
}

fn thermal_csr_header_admitted() -> bool {
  if (arrayLength(&thermal_csr_control_and_peers) < THERMAL_CSR_CONTROL_WORDS) {
    return false;
  }
  let source_capacity = atomicLoad(&thermal_csr_control_and_peers[2u]);
  let candidate_capacity = atomicLoad(&thermal_csr_control_and_peers[3u]);
  let row_stride = atomicLoad(
    &thermal_csr_control_and_peers[THERMAL_CSR_ROW_STRIDE_WORD]
  );
  if (
    atomicLoad(&thermal_csr_control_and_peers[0u]) != THERMAL_CSR_MAGIC
    || atomicLoad(&thermal_csr_control_and_peers[1u]) != THERMAL_CSR_VERSION
    || source_capacity == 0u
    || candidate_capacity == 0u
    || candidate_capacity != thermal_params.candidate_capacity
    || source_capacity < thermal_params.particle_count
    || source_capacity > arrayLength(&thermal_csr_source_row_states)
    || row_stride == 0u
    || row_stride > candidate_capacity / source_capacity
    || row_stride * source_capacity != candidate_capacity
    || candidate_capacity > arrayLength(&thermal_csr_control_and_peers)
      - THERMAL_CSR_CONTROL_WORDS
  ) {
    return false;
  }
  return true;
}

fn thermal_csr_capture_admitted() -> bool {
  return thermal_csr_header_admitted();
}

fn thermal_csr_replay_admitted() -> bool {
  if (!thermal_csr_header_admitted()) { return false; }
  let source_capacity = atomicLoad(&thermal_csr_control_and_peers[2u]);
  let status = atomicLoad(
    &thermal_csr_control_and_peers[THERMAL_CSR_STATUS_WORD]
  );
  return source_capacity <= arrayLength(&thermal_csr_source_row_states)
    && (status & THERMAL_CSR_STATUS_READY) != 0u
    && (status & (THERMAL_CSR_STATUS_INVALID | THERMAL_CSR_STATUS_OVERFLOW)) == 0u;
}

fn thermal_csr_claim_source_row(source_index: u32) -> ThermalCsrCaptureRow {
  if (!thermal_csr_capture_admitted()) {
    thermal_csr_mark_status(THERMAL_CSR_STATUS_INVALID);
    return ThermalCsrCaptureRow(0u, 0u, 0u);
  }
  let source_capacity = atomicLoad(&thermal_csr_control_and_peers[2u]);
  let row_stride = atomicLoad(
    &thermal_csr_control_and_peers[THERMAL_CSR_ROW_STRIDE_WORD]
  );
  if (
    source_index >= source_capacity
    || source_index >= thermal_params.particle_count
  ) {
    thermal_csr_mark_status(THERMAL_CSR_STATUS_INVALID);
    return ThermalCsrCaptureRow(0u, 0u, 0u);
  }
  // Weak compare-exchange may fail spuriously.  Retrying while the row is
  // still unclaimed distinguishes that harmless condition from a duplicate
  // physical-source traversal, which must reject the receipt.
  loop {
    let claim = atomicCompareExchangeWeak(
      &thermal_csr_source_row_states[source_index],
      0u,
      THERMAL_CSR_ROW_STATE_WRITING
    );
    if (claim.exchanged) { break; }
    if (claim.old_value != 0u) {
      thermal_csr_mark_status(THERMAL_CSR_STATUS_INVALID);
      return ThermalCsrCaptureRow(0u, 0u, 0u);
    }
  }
  return ThermalCsrCaptureRow(source_index * row_stride, row_stride, 1u);
}

fn thermal_csr_capture_candidate(
  capture_row: ThermalCsrCaptureRow,
  capture_record_count: ptr<function, u32>,
  encoded_peer: u32,
  is_terminal_skipped_member: bool
) -> bool {
  if (capture_row.admitted == 0u) {
    thermal_csr_mark_status(THERMAL_CSR_STATUS_INVALID);
    return false;
  }
  let encoded_is_skipped_member = (
    encoded_peer & THERMAL_CSR_SKIPPED_MEMBER_BIT
  ) != 0u;
  if (encoded_is_skipped_member != is_terminal_skipped_member) {
    thermal_csr_mark_status(THERMAL_CSR_STATUS_INVALID);
    return false;
  }
  if (
    is_terminal_skipped_member
    && (encoded_peer & THERMAL_CSR_MECHANICAL_CURSOR_BIT) != 0u
  ) {
    thermal_csr_mark_status(THERMAL_CSR_STATUS_INVALID);
    return false;
  }
  if (*capture_record_count >= capture_row.stride) {
    thermal_csr_mark_status(
      THERMAL_CSR_STATUS_INVALID | THERMAL_CSR_STATUS_OVERFLOW
    );
    return false;
  }
  atomicStore(
    &thermal_csr_control_and_peers[
      THERMAL_CSR_CONTROL_WORDS + capture_row.base + *capture_record_count
    ],
    encoded_peer
  );
  *capture_record_count = *capture_record_count + 1u;
  return true;
}

fn thermal_csr_finish_capture(
  source_index: u32,
  capture_row: ThermalCsrCaptureRow,
  capture_record_count: u32
) -> bool {
  if (
    capture_row.admitted == 0u
    || source_index >= arrayLength(&thermal_csr_source_row_states)
    || capture_record_count == 0u
    || capture_record_count > capture_row.stride
  ) {
    thermal_csr_mark_status(THERMAL_CSR_STATUS_INVALID);
    return false;
  }
  atomicStore(
    &thermal_csr_source_row_states[source_index],
    capture_record_count
  );
  return true;
}

fn thermal_csr_abort_capture(capture_row: ThermalCsrCaptureRow) {
  if (capture_row.admitted != 0u) {
    // Leave the source row in WRITING.  Validation treats it as an incomplete
    // publication, so no partially written peer prefix can be replayed.
    thermal_csr_mark_status(THERMAL_CSR_STATUS_INVALID);
  }
}

fn thermal_csr_add_skipped_member_count(
  counter: ptr<function, u32>,
  value: u32
) -> bool {
  if (value > THERMAL_CSR_VALUE_MASK - *counter) { return false; }
  *counter = *counter + value;
  return true;
}

fn thermal_csr_source_range(source_index: u32) -> ThermalCsrRange {
  if (!thermal_csr_replay_admitted()) {
    return ThermalCsrRange(0u, 0u, 0u);
  }
  let source_capacity = atomicLoad(&thermal_csr_control_and_peers[2u]);
  let row_stride = atomicLoad(
    &thermal_csr_control_and_peers[THERMAL_CSR_ROW_STRIDE_WORD]
  );
  if (
    source_index >= source_capacity
    || source_index >= thermal_params.particle_count
  ) {
    return ThermalCsrRange(0u, 0u, 0u);
  }
  let row_count = atomicLoad(&thermal_csr_source_row_states[source_index]);
  if (
    row_count == 0u
    || row_count == THERMAL_CSR_ROW_STATE_WRITING
    || row_count > row_stride
  ) {
    return ThermalCsrRange(0u, 0u, 0u);
  }
  let begin = source_index * row_stride;
  return ThermalCsrRange(begin, begin + row_count, 1u);
}

@compute @workgroup_size(64)
fn validate_thermal_csr_rows(
  @builtin(global_invocation_id) global_id: vec3<u32>,
  @builtin(local_invocation_index) local_invocation_index: u32
) {
  thermal_prepare_pair_authority_flags(local_invocation_index);
  let source_index = global_id.x;
  if (!thermal_csr_header_admitted()) {
    if (source_index == 0u) {
      thermal_csr_mark_status(THERMAL_CSR_STATUS_INVALID);
    }
    return;
  }
  let source_capacity = atomicLoad(&thermal_csr_control_and_peers[2u]);
  if (source_index >= source_capacity) { return; }
  let row_state = atomicLoad(&thermal_csr_source_row_states[source_index]);
  if (thermal_csr_pairwise_temperature_uniform()) {
    if (row_state != 0u) {
      thermal_csr_mark_status(THERMAL_CSR_STATUS_INVALID);
    }
  } else if (source_index >= thermal_params.particle_count) {
    if (row_state != 0u) {
      thermal_csr_mark_status(THERMAL_CSR_STATUS_INVALID);
    }
  } else {
  let source_pos_mass = source_state[source_index * 2u];
  if (source_pos_mass.w <= 0.0 || thermal_source_dormant(source_index)) {
    if (row_state != 0u) {
      thermal_csr_mark_status(THERMAL_CSR_STATUS_INVALID);
    }
  } else {
    let row_stride = atomicLoad(
      &thermal_csr_control_and_peers[THERMAL_CSR_ROW_STRIDE_WORD]
    );
    if (
      row_state == 0u
      || row_state == THERMAL_CSR_ROW_STATE_WRITING
      || row_state > row_stride
    ) {
      thermal_csr_mark_status(THERMAL_CSR_STATUS_INVALID);
    } else {
      let terminal_peer = atomicLoad(
        &thermal_csr_control_and_peers[
          THERMAL_CSR_CONTROL_WORDS
            + source_index * row_stride + row_state - 1u
        ]
      );
      if (
        (terminal_peer & THERMAL_CSR_SKIPPED_MEMBER_BIT) == 0u
        || (terminal_peer & THERMAL_CSR_MECHANICAL_CURSOR_BIT) != 0u
      ) {
        thermal_csr_mark_status(THERMAL_CSR_STATUS_INVALID);
      } else {
        let row_base = source_index * row_stride;
        for (
          var record_ordinal = 0u;
          record_ordinal + 1u < row_state;
          record_ordinal = record_ordinal + 1u
        ) {
          let encoded_peer = atomicLoad(
            &thermal_csr_control_and_peers[
              THERMAL_CSR_CONTROL_WORDS + row_base + record_ordinal
            ]
          );
          if ((encoded_peer & THERMAL_CSR_SKIPPED_MEMBER_BIT) != 0u) {
            thermal_csr_mark_status(THERMAL_CSR_STATUS_INVALID);
            break;
          }
          let value = encoded_peer & THERMAL_CSR_VALUE_MASK;
          if ((encoded_peer & THERMAL_CSR_MECHANICAL_CURSOR_BIT) != 0u) {
            let cursor_lookup = thermal_mechanical_interface_lookup_cursor(
              source_index,
              value
            );
            if (cursor_lookup.admitted == 0u) {
              thermal_csr_mark_status(THERMAL_CSR_STATUS_INVALID);
              break;
            }
          } else if (value >= thermal_params.particle_count) {
            thermal_csr_mark_status(THERMAL_CSR_STATUS_INVALID);
            break;
          }
        }
      }
    }
  }
  }
  if (source_index == 0u) {
    thermal_csr_mark_status(
      THERMAL_CSR_STATUS_ROWS_FINALIZED | THERMAL_CSR_STATUS_VALIDATED
    );
  }
}

@compute @workgroup_size(64)
fn seal_thermal_csr(@builtin(global_invocation_id) global_id: vec3<u32>) {
  if (global_id.x != 0u) { return; }
  if (!thermal_csr_header_admitted()) {
    thermal_csr_mark_status(THERMAL_CSR_STATUS_INVALID);
    return;
  }
  let status = atomicLoad(
    &thermal_csr_control_and_peers[THERMAL_CSR_STATUS_WORD]
  );
  let required_bits = THERMAL_CSR_STATUS_ROWS_FINALIZED
    | THERMAL_CSR_STATUS_VALIDATED;
  if (
    (status & required_bits) != required_bits
    || (status & (THERMAL_CSR_STATUS_INVALID | THERMAL_CSR_STATUS_OVERFLOW)) != 0u
  ) {
    thermal_csr_mark_status(THERMAL_CSR_STATUS_INVALID);
    return;
  }
  thermal_csr_mark_status(THERMAL_CSR_STATUS_READY);
}
// ULG_THERMAL_CANDIDATE_CSR_HELPERS_END
`;

function stripThermalCandidateCsrWgsl(source) {
  return source
    .replace(thermalCandidateCsrBindingsWgsl, '')
    .replace(thermalCandidateCsrAdmissionWgsl, '')
    .replace(thermalCandidateCsrTraversalPreludeWgsl, '')
    .replace(thermalCandidateCsrRoutePreludeWgsl, '')
    .replace(thermalCandidateCsrDormantRouteWgsl, '')
    .replaceAll(thermalCandidateCsrCaptureCandidateWgsl, '')
    .replaceAll(thermalCandidateCsrSkippedMemberWgsl, '')
    .replace(thermalCandidateCsrFinalizeCaptureWgsl, '')
    .replace(thermalCandidateCsrExactTraversalPrefixWgsl, '')
    .replace(thermalCandidateCsrExactTraversalSuffixWgsl, '')
    .replace(thermalCandidateCsrHelpersWgsl, '');
}

function stripThermalMechanicalInterfaceReceiptWgsl(source) {
  const startNeedle = 'struct ThermalMechanicalInterfaceLookup {';
  const endNeedle = 'fn thermal_conductivity_sidecar_admitted() -> bool {';
  const start = source.indexOf(startNeedle);
  const end = source.indexOf(endNeedle, start + startNeedle.length);
  if (start < 0 || end < 0) {
    throw new Error(
      'Classic thermal mechanical-interface receipt markers drifted'
    );
  }
  const inertLookup = /* wgsl */ `struct ThermalMechanicalInterfaceLookup {
  classified: u32,
  effective_face_area_m2: f32,
  receipt_cursor: u32,
  cache_state: u32,
};

fn thermal_mechanical_interface_unproven() -> ThermalMechanicalInterfaceLookup {
  return ThermalMechanicalInterfaceLookup(
    0u,
    0.0,
    0u,
    THERMAL_MECHANICAL_INTERFACE_CACHE_UNPROVEN
  );
}

fn thermal_mechanical_interface_miss() -> ThermalMechanicalInterfaceLookup {
  return ThermalMechanicalInterfaceLookup(
    0u,
    0.0,
    0u,
    THERMAL_MECHANICAL_INTERFACE_CACHE_MISS
  );
}

fn thermal_mechanical_interface_receipt_admitted() -> bool {
  return false;
}

fn thermal_mechanical_interface_receipt_pass_cap_fallback() -> bool {
  return false;
}

fn thermal_mechanical_interface_lookup(
  self_index: u32,
  other_index: u32
) -> ThermalMechanicalInterfaceLookup {
  _ = self_index;
  _ = other_index;
  return ThermalMechanicalInterfaceLookup(
    0u,
    0.0,
    0u,
    THERMAL_MECHANICAL_INTERFACE_CACHE_MISS
  );
}

`;
  return source.slice(0, start) + inertLookup + source.slice(end);
}

// Phase 1 integer energy ledger variant (plan/todo/g2-integer-ledger-proposal.md).
// It evaluates every pair's raw energies in (lo, hi) index roles so both
// endpoints compute identical bits, accumulates each row's packets as exact
// signed quanta (gained and lost magnitudes, netted once), and writes the net
// after the f32 rows. Only ledger steps compile it; the default proposal WGSL
// is unchanged.
const thermalProposalLedgerReplacements = Object.freeze([
  [`  active_rank_prevalidated: bool
) {
  thermal_evidence_add(0u, 1u, true);`,
    `  active_rank_prevalidated: bool
) {
  thermal_ledger_reset();
  thermal_evidence_add(0u, 1u, true);`,
    "traversal reset"],
  [`fn thermal_publish_proposal_row(row_offset: u32, row: vec4<f32>) {
`,
    `fn thermal_publish_proposal_row(row_offset: u32, row: vec4<f32>) {
  // A row that cannot carry its exact packet fails the proposal closed.
  if (!thermal_ledger_publish(
    (row_offset - THERMAL_PROPOSAL_HEADER_WORDS) / THERMAL_PROPOSAL_ROW_WORDS
  )) {
    thermal_evidence_add(7u, 1u, true);
    thermal_evidence_add(7u, 1u, false);
    thermal_mark_invalid(true);
    thermal_mark_invalid(false);
    return;
  }
`,
    "row publication"],
  [`  let distance_m = sqrt(max(distance_squared_m2, 0.0));
  let sphere_contact_geometry = thermal_conductive_sphere_contact_geometry(
    self_radius_m,
    other_radius_m,
    distance_m
  );
  let interface_contact_geometry =
    thermal_finite_volume_interface_contact_geometry(
      self_radius_m,
      other_radius_m,
      mechanical_interface.effective_face_area_m2
    );
`,
    `  let distance_m = sqrt(max(distance_squared_m2, 0.0));
  // Every pair is evaluated in (lo, hi) index roles, so both endpoints
  // compute the raw energies from identical inputs in identical order; the
  // hi endpoint then negates them into its own orientation.
  let pair_roles_swapped = self_index > other_index;
  let pair_energy_sign = select(1.0, -1.0, pair_roles_swapped);
  let other_mass_kg = max(other_pos_mass.w, 1.0e-30);
  let a_radius_m = select(self_radius_m, other_radius_m, pair_roles_swapped);
  let b_radius_m = select(other_radius_m, self_radius_m, pair_roles_swapped);
  let a_temperature = select(self_temperature, other_temperature, pair_roles_swapped);
  let b_temperature = select(other_temperature, self_temperature, pair_roles_swapped);
  let a_temperature_slope =
    select(self_temperature_slope, other_temperature_slope, pair_roles_swapped);
  let b_temperature_slope =
    select(other_temperature_slope, self_temperature_slope, pair_roles_swapped);
  let a_mass_kg = select(self_mass, other_mass_kg, pair_roles_swapped);
  let b_mass_kg = select(other_mass_kg, self_mass, pair_roles_swapped);
  let a_thermal_conductivity_w_per_mk = select(
    self_thermal_conductivity_w_per_mk,
    other_thermal_conductivity_w_per_mk,
    pair_roles_swapped
  );
  let b_thermal_conductivity_w_per_mk = select(
    other_thermal_conductivity_w_per_mk,
    self_thermal_conductivity_w_per_mk,
    pair_roles_swapped
  );
  let sphere_contact_geometry = thermal_conductive_sphere_contact_geometry(
    a_radius_m,
    b_radius_m,
    distance_m
  );
  let interface_contact_geometry =
    thermal_finite_volume_interface_contact_geometry(
      a_radius_m,
      b_radius_m,
      mechanical_interface.effective_face_area_m2
    );
`,
    "canonical pair roles 1"],
  [`            self_thermal_conductivity_w_per_mk
            * contact_area_m2
          )
        + interface_contact_geometry.w
          / (
            other_thermal_conductivity_w_per_mk`,
    `            a_thermal_conductivity_w_per_mk
            * contact_area_m2
          )
        + interface_contact_geometry.w
          / (
            b_thermal_conductivity_w_per_mk`,
    "canonical pair roles 2"],
  [`        thermal_harmonic_mean_positive(
          self_thermal_conductivity_w_per_mk,
          other_thermal_conductivity_w_per_mk
        );`,
    `        thermal_harmonic_mean_positive(
          a_thermal_conductivity_w_per_mk,
          b_thermal_conductivity_w_per_mk
        );`,
    "canonical pair roles 3"],
  [`      * (other_temperature - self_temperature) * thermal_params.dt_s;
    conduction_energy_j = thermal_clamp_pair_energy(
      raw_energy_j,
      self_temperature,
      other_temperature,
      self_temperature_slope,
      other_temperature_slope,
      self_mass,
      other_pos_mass.w
    );`,
    `      * (b_temperature - a_temperature) * thermal_params.dt_s;
    conduction_energy_j = pair_energy_sign * thermal_clamp_pair_energy(
      raw_energy_j,
      a_temperature,
      b_temperature,
      a_temperature_slope,
      b_temperature_slope,
      a_mass_kg,
      b_mass_kg
    );`,
    "canonical pair roles 4"],
  [`    if (other_emissivity > 0.0 && !radiation_source_dormant(other_index)) {
      let view_area_m2 = thermal_radiative_view_area_m2(
        self_radius_m,
        other_radius_m,
        distance_m
      );
      let raw_energy_j = self_emissivity * other_emissivity
        * thermal_params.stefan_boltzmann_w_per_m2_k4
        * (thermal_pow4(other_temperature) - thermal_pow4(self_temperature))
        * view_area_m2 * thermal_params.dt_s;
      radiation_energy_j = thermal_clamp_pair_energy(
        raw_energy_j,
        self_temperature,
        other_temperature,
        self_temperature_slope,
        other_temperature_slope,
        self_mass,
        other_pos_mass.w
      );
    }`,
    `    if (other_emissivity > 0.0 && !radiation_source_dormant(other_index)) {
      let a_emissivity = select(self_emissivity, other_emissivity, pair_roles_swapped);
      let b_emissivity = select(other_emissivity, self_emissivity, pair_roles_swapped);
      let view_area_m2 = thermal_radiative_view_area_m2(
        a_radius_m,
        b_radius_m,
        distance_m
      );
      let raw_energy_j = a_emissivity * b_emissivity
        * thermal_params.stefan_boltzmann_w_per_m2_k4
        * (thermal_pow4(b_temperature) - thermal_pow4(a_temperature))
        * view_area_m2 * thermal_params.dt_s;
      radiation_energy_j = pair_energy_sign * thermal_clamp_pair_energy(
        raw_energy_j,
        a_temperature,
        b_temperature,
        a_temperature_slope,
        b_temperature_slope,
        a_mass_kg,
        b_mass_kg
      );
    }`,
    "canonical pair roles 5"],
  [`  *conduction_specific_energy_delta = *conduction_specific_energy_delta
    + conduction_energy_j / self_mass;`,
    `  thermal_ledger_record(conduction_energy_j + radiation_energy_j);
  *conduction_specific_energy_delta = *conduction_specific_energy_delta
    + conduction_energy_j / self_mass;`,
    "packet record"]
]);

const thermalProposalLedgerLibraryWgsl = /* wgsl */ `
${createSphExactMassWgsl(SCHROEDER_SPATIAL_THERMAL_EXACT_ENERGY_FORMAT)}
${createSphExactLedgerWgsl(SCHROEDER_SPATIAL_THERMAL_EXACT_ENERGY_FORMAT)}
var<private> thermal_ledger_gained: ExactMass;
var<private> thermal_ledger_lost: ExactMass;
var<private> thermal_ledger_error: u32;

fn thermal_ledger_reset() {
  thermal_ledger_gained = ExactMass();
  thermal_ledger_lost = ExactMass();
  thermal_ledger_error = 0u;
}

fn thermal_ledger_record(packet_j: f32) {
  let bits = bitcast<u32>(packet_j);
  if ((bits & 0x7fffffffu) == 0u) { return; }
  let quanta = el_from_f32_bits(bits & 0x7fffffffu);
  if (packet_j > 0.0) {
    let next = em_add(thermal_ledger_gained, quanta.value);
    thermal_ledger_error |= quanta.error | next.error;
    thermal_ledger_gained = next.value;
  } else {
    let next = em_add(thermal_ledger_lost, quanta.value);
    thermal_ledger_error |= quanta.error | next.error;
    thermal_ledger_lost = next.value;
  }
}

// The net packet follows the f32 rows. False means this row cannot be
// represented exactly; the caller fails the whole proposal closed.
fn thermal_ledger_publish(particle_index: u32) -> bool {
  if (el_negative(thermal_ledger_gained) || el_negative(thermal_ledger_lost)) {
    return false;
  }
  let net = el_subtract(thermal_ledger_gained, thermal_ledger_lost);
  if ((thermal_ledger_error | net.error) != 0u) { return false; }
  let base = THERMAL_PROPOSAL_HEADER_WORDS
    + thermal_params.particle_count * THERMAL_PROPOSAL_ROW_WORDS
    + particle_index * EM_WORDS;
  for (var i = 0u; i < EM_WORDS; i++) {
    atomicStore(&thermal_proposals[base + i], net.value.words[i]);
  }
  return true;
}
`;

const thermalProposalLedgerWgslCache = new Map();

export function createSchroederSpatialThermalProposalLedgerWgsl(source) {
  let code = thermalProposalLedgerWgslCache.get(source);
  if (code) return code;
  code = source;
  for (const [needle, replacement, label] of thermalProposalLedgerReplacements) {
    const first = code.indexOf(needle);
    if (first < 0 || code.indexOf(needle, first + needle.length) >= 0) {
      throw new Error(`Thermal proposal ledger WGSL anchor drifted: ${label}`);
    }
    code = code.slice(0, first) + replacement + code.slice(first + needle.length);
  }
  code = `${code}\n${thermalProposalLedgerLibraryWgsl}`;
  thermalProposalLedgerWgslCache.set(source, code);
  return code;
}

export const schroederSpatialThermalProposalWgsl = /* wgsl */ `
struct ThermalProposalParams {
  particle_count: u32,
  material_count: u32,
  response_count: u32,
  conduction_support_profile_id: u32,
  radiation_support_profile_id: u32,
  active_member_projection_enabled: u32,
  dt_s: f32,
  smoothing_length_m: f32,
  conduction_rate: f32,
  radiation_pair_range_radii: f32,
  stefan_boltzmann_w_per_m2_k4: f32,
  candidate_capacity: u32,
  lookup_mode: u32,
  bin_capacity: u32,
  bin_nx: u32,
  bin_ny: u32,
  bin_nz: u32,
  bin_cell_count: u32,
  bin_cell_size_m: f32,
  max_bin_scan_radius_cells: u32,
  mechanical_interface_receipt_required: u32,
  mechanical_interface_selected_level: i32,
  // G4 thermal dormancy: 1 = read the dormancy flags in the derived tail.
  thermal_dormancy_enabled: u32,
  // Nonzero stamps this step's interface skin rows for the phase-carrier
  // transfer; zero publishes no skin rows.
  interface_front_epoch: u32,
  // Wall boundary-layer interface skin boiling/condensation (exact same Fourier
  // conductance law as honest walls in ulg-gpu-abi/src/wgsl.js).
  wall_exchange_enabled: u32,
  box_x_m: f32,
  box_y_m: f32,
  box_z_m: f32,
  wall_x_min_k: f32,
  wall_x_max_k: f32,
  wall_y_min_k: f32,
  wall_y_max_k: f32,
  wall_z_min_k: f32,
  wall_z_max_k: f32,
  _wall_pad0: u32,
  _wall_pad1: u32,
};

@group(0) @binding(0) var<storage, read> source_state: array<vec4<f32>>;
@group(0) @binding(1) var<storage, read_write> thermal_derived: array<atomic<u32>>;
@group(0) @binding(2) var<storage, read> spatial_directory: array<u32>;
@group(0) @binding(3) var<storage, read_write> thermal_proposals: array<atomic<u32>>;
@group(0) @binding(4) var<storage, read_write> conduction_evidence: array<atomic<u32>>;
@group(0) @binding(5) var<storage, read_write> radiation_evidence: array<atomic<u32>>;
@group(0) @binding(6) var<uniform> conduction_expectation: SchroederSpatialExactNearExpectationV1;
@group(0) @binding(7) var<uniform> radiation_expectation: SchroederSpatialExactNearExpectationV1;
@group(0) @binding(8) var<uniform> thermal_params: ThermalProposalParams;
@group(0) @binding(9) var<storage, read> directory_position_state: array<vec4<f32>>;
@group(0) @binding(10) var<storage, read> spatial_aggregate_view: array<u32>;
${thermalCandidateCsrBindingsWgsl}
@group(0) @binding(15) var<storage, read> thermal_conductivity_sidecar: array<u32>;

// Interface skin partition for the particle this invocation traverses. Reset
// at the start of every traversal and published once at its end.
var<private> thermal_interface_skin_upper_j: f32;
var<private> thermal_interface_skin_lower_j: f32;
// Sum of E * (face - x_self) per direction; divided by E at publication.
var<private> thermal_interface_skin_upper_face_jm: vec3<f32>;
var<private> thermal_interface_skin_lower_face_jm: vec3<f32>;

${exactNearTraversalWgsl}

const THERMAL_PROPOSAL_HEADER_WORDS: u32 = ${SCHROEDER_SPATIAL_THERMAL_PROPOSAL_HEADER_WORDS}u;
const THERMAL_PROPOSAL_ROW_WORDS: u32 = ${SCHROEDER_SPATIAL_THERMAL_PROPOSAL_ROW_WORDS}u;
const THERMAL_DERIVED_HEADER_WORDS: u32 = ${SCHROEDER_SPATIAL_THERMAL_DERIVED_HEADER_WORDS}u;
const THERMAL_DERIVED_ROW_WORDS: u32 = ${SCHROEDER_SPATIAL_THERMAL_DERIVED_ROW_WORDS}u;
const THERMAL_CONDUCTIVITY_SIDECAR_MAGIC: u32 = ${SCHROEDER_SPATIAL_THERMAL_CONDUCTIVITY_SIDECAR_MAGIC >>> 0}u;
const THERMAL_CONDUCTIVITY_SIDECAR_VERSION: u32 = ${SCHROEDER_SPATIAL_THERMAL_CONDUCTIVITY_SIDECAR_VERSION}u;
const THERMAL_CONDUCTIVITY_SIDECAR_HEADER_WORDS: u32 = ${SCHROEDER_SPATIAL_THERMAL_CONDUCTIVITY_SIDECAR_HEADER_WORDS}u;
const THERMAL_CONDUCTIVITY_SIDECAR_ROW_WORDS: u32 = ${SCHROEDER_SPATIAL_THERMAL_CONDUCTIVITY_SIDECAR_ROW_WORDS}u;
const THERMAL_CONDUCTIVITY_STATUS_READY: u32 = ${SCHROEDER_SPATIAL_THERMAL_CONDUCTIVITY_STATUS_READY}u;
const MECHANICAL_INTERFACE_RECEIPT_MAGIC: u32 =
  ${SCHROEDER_SPATIAL_MECHANICAL_INTERFACE_RECEIPT_MAGIC >>> 0}u;
const MECHANICAL_INTERFACE_RECEIPT_VERSION: u32 =
  ${SCHROEDER_SPATIAL_MECHANICAL_INTERFACE_RECEIPT_VERSION}u;
const MECHANICAL_INTERFACE_RECEIPT_HEADER_WORDS: u32 =
  ${SCHROEDER_SPATIAL_MECHANICAL_INTERFACE_RECEIPT_HEADER_WORDS}u;
const MECHANICAL_INTERFACE_RECEIPT_ROW_WORDS: u32 =
  ${SCHROEDER_SPATIAL_MECHANICAL_INTERFACE_RECEIPT_ROW_WORDS}u;
const MECHANICAL_INTERFACE_RECEIPT_STATUS_READY: u32 =
  ${SCHROEDER_SPATIAL_MECHANICAL_INTERFACE_RECEIPT_STATUS_READY}u;
const MECHANICAL_INTERFACE_RECEIPT_STATUS_ADMITTED: u32 =
  ${SCHROEDER_SPATIAL_MECHANICAL_INTERFACE_RECEIPT_STATUS_ADMITTED}u;
const MECHANICAL_INTERFACE_RECEIPT_STATUS_FAIL_CLOSED: u32 =
  ${SCHROEDER_SPATIAL_MECHANICAL_INTERFACE_RECEIPT_STATUS_FAIL_CLOSED}u;
const MECHANICAL_INTERFACE_RECEIPT_STATUS_PASS_CAP_FALLBACK: u32 =
  ${SCHROEDER_SPATIAL_MECHANICAL_INTERFACE_RECEIPT_STATUS_PASS_CAP_FALLBACK}u;
const MECHANICAL_INTERFACE_RECEIPT_INDEX_ALGORITHM: u32 =
  ${SCHROEDER_SPATIAL_MECHANICAL_INTERFACE_RECEIPT_INDEX_ALGORITHM_SOURCE_LOCAL_LINEAR_PROBE}u;
const MECHANICAL_INTERFACE_RECEIPT_INDEX_ALGORITHM_WORD: u32 =
  ${SCHROEDER_SPATIAL_MECHANICAL_INTERFACE_RECEIPT_INDEX_ALGORITHM_WORD}u;
const MECHANICAL_INTERFACE_RECEIPT_INDEX_BASE_WORD: u32 =
  ${SCHROEDER_SPATIAL_MECHANICAL_INTERFACE_RECEIPT_INDEX_BASE_WORD}u;
const MECHANICAL_INTERFACE_RECEIPT_INDEX_SLOT_COUNT_WORD: u32 =
  ${SCHROEDER_SPATIAL_MECHANICAL_INTERFACE_RECEIPT_INDEX_SLOT_COUNT_WORD}u;
const MECHANICAL_INTERFACE_RECEIPT_INDEX_COMPLETED_SOURCE_COUNT_WORD: u32 =
  ${SCHROEDER_SPATIAL_MECHANICAL_INTERFACE_RECEIPT_INDEX_COMPLETED_SOURCE_COUNT_WORD}u;
const MECHANICAL_INTERFACE_RECEIPT_INDEX_INSERTED_CURSOR_COUNT_WORD: u32 =
  ${SCHROEDER_SPATIAL_MECHANICAL_INTERFACE_RECEIPT_INDEX_INSERTED_CURSOR_COUNT_WORD}u;
const MECHANICAL_INTERFACE_RECEIPT_INDEX_STATUS_WORD: u32 =
  ${SCHROEDER_SPATIAL_MECHANICAL_INTERFACE_RECEIPT_INDEX_STATUS_WORD}u;
const MECHANICAL_INTERFACE_RECEIPT_INDEX_SLOTS_PER_ROW: u32 =
  ${SCHROEDER_SPATIAL_MECHANICAL_INTERFACE_RECEIPT_INDEX_SLOTS_PER_ROW}u;
const MECHANICAL_INTERFACE_RECEIPT_INDEX_EMPTY: u32 =
  ${SCHROEDER_SPATIAL_MECHANICAL_INTERFACE_RECEIPT_INDEX_EMPTY >>> 0}u;
const MECHANICAL_INTERFACE_RECEIPT_INDEX_HASH_MULTIPLIER: u32 =
  ${SCHROEDER_SPATIAL_MECHANICAL_INTERFACE_RECEIPT_INDEX_HASH_MULTIPLIER >>> 0}u;
const MECHANICAL_INTERFACE_RECEIPT_INDEX_STATUS_READY: u32 =
  ${SCHROEDER_SPATIAL_MECHANICAL_INTERFACE_RECEIPT_INDEX_STATUS_READY}u;
const MECHANICAL_INTERFACE_RECEIPT_INDEX_STATUS_ADMITTED: u32 =
  ${SCHROEDER_SPATIAL_MECHANICAL_INTERFACE_RECEIPT_INDEX_STATUS_ADMITTED}u;
const MECHANICAL_INTERFACE_RECEIPT_INDEX_STATUS_FAIL_CLOSED: u32 =
  ${SCHROEDER_SPATIAL_MECHANICAL_INTERFACE_RECEIPT_INDEX_STATUS_FAIL_CLOSED}u;
const THERMAL_PAIR_RELAXATION_LIMIT: f32 = 0.25;
// A pair visit reports whether the exact reciprocal proposal needs to replay
// it. The budget path still visits every authenticated candidate and counts
// every non-self candidate exactly once; a no-replay outcome simply permits
// the CSR receipt to accumulate that count in its terminal record.
const THERMAL_PAIR_VISIT_OUTCOME_NO_REPLAY: u32 = 0u;
const THERMAL_PAIR_VISIT_OUTCOME_REPLAY: u32 = 1u;
const THERMAL_PAIR_VISIT_OUTCOME_SELF: u32 = 2u;
const THERMAL_MECHANICAL_INTERFACE_CACHE_UNPROVEN: u32 = 0u;
const THERMAL_MECHANICAL_INTERFACE_CACHE_MISS: u32 = 1u;
const THERMAL_MECHANICAL_INTERFACE_CACHE_CURSOR: u32 = 2u;
const THERMAL_AGGREGATE_MAGIC: u32 = 0x53414731u;
const THERMAL_AGGREGATE_VERSION: u32 = 2u;
const THERMAL_AGGREGATE_STATUS_EXACT: u32 = 259u;
const THERMAL_AGGREGATE_HEADER_WORDS: u32 = 112u;
const THERMAL_AGGREGATE_RECORD_WORDS: u32 = 44u;
const THERMAL_AGGREGATE_RECORD_ACTIVE_COUNT: u32 = 19u;
const THERMAL_AGGREGATE_RECORD_STATUS: u32 = 27u;
const THERMAL_AGGREGATE_RECORD_BEGIN: u32 = 33u;
const THERMAL_AGGREGATE_RECORD_END: u32 = 34u;
const THERMAL_AGGREGATE_RECORD_CELL: u32 = 35u;
const THERMAL_AGGREGATE_RECORD_PARENT: u32 = 36u;
const THERMAL_AGGREGATE_RECORD_SOURCE_COUNT: u32 = 43u;
const THERMAL_AGGREGATE_RECORD_LEAF_EXACT: u32 = 67u;
const THERMAL_AGGREGATE_RECORD_INTERNAL_EXACT: u32 = 69u;
const THERMAL_ACTIVE_MEMBER_PROJECTION_ADMISSION_WORD: u32 = ${SCHROEDER_SPATIAL_THERMAL_ACTIVE_MEMBER_PROJECTION_ADMISSION_WORD}u;
const THERMAL_ACTIVE_MEMBER_PROJECTION_ADMITTED: u32 = ${SCHROEDER_SPATIAL_THERMAL_ACTIVE_MEMBER_PROJECTION_ADMITTED}u;
const THERMAL_CURRENT_ACTIVE_SOURCE_COUNT_WORD: u32 = ${SCHROEDER_SPATIAL_THERMAL_CURRENT_ACTIVE_SOURCE_COUNT_WORD}u;
const THERMAL_ACTIVE_SOURCE_RANK_COUNT_WORD: u32 = ${SCHROEDER_SPATIAL_THERMAL_ACTIVE_SOURCE_RANK_COUNT_WORD}u;
const THERMAL_EXPECTED_ACTIVE_MEMBER_COUNT_WORD: u32 = ${SCHROEDER_SPATIAL_THERMAL_EXPECTED_ACTIVE_MEMBER_COUNT_WORD}u;
const THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_NONE: u32 = ${SCHROEDER_SPATIAL_THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_NONE}u;
const THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_AGGREGATE: u32 = ${SCHROEDER_SPATIAL_THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_AGGREGATE}u;
const THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_LOCAL: u32 = ${SCHROEDER_SPATIAL_THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_LOCAL}u;
const THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_ACTIVE_RANK: u32 = ${SCHROEDER_SPATIAL_THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_ACTIVE_RANK}u;
const THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_ACTIVE_SOURCE: u32 = ${SCHROEDER_SPATIAL_THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_ACTIVE_SOURCE}u;
const THERMAL_ACTIVE_RANK_VIEW_HEADER_WORDS: u32 = ${SCHROEDER_SPATIAL_ACTIVE_RANK_VIEW_HEADER_WORDS}u;
const THERMAL_ACTIVE_RANK_VIEW_MAX_SOURCE_COUNT: u32 = ${SCHROEDER_SPATIAL_ACTIVE_RANK_VIEW_MAX_SOURCE_COUNT}u;
const THERMAL_ACTIVE_SOURCE_VIEW_HEADER_WORDS: u32 = ${SCHROEDER_SPATIAL_ACTIVE_SOURCE_VIEW_HEADER_WORDS}u;
const THERMAL_ACTIVE_SOURCE_VIEW_ACTIVE_DISPATCH_OFFSET: u32 = ${SCHROEDER_SPATIAL_ACTIVE_SOURCE_VIEW_ACTIVE_DISPATCH_OFFSET_WORDS}u;

struct ThermalActiveSourceRankLookup {
  admitted: u32,
  source_rank: u32,
};

struct ThermalActiveRankViewLookup {
  source_rank: u32,
  source_index: u32,
  admitted: u32,
};

struct ThermalActiveRankViewRange {
  begin: u32,
  end: u32,
  admitted: u32,
};

struct ThermalActiveSourceViewLookup {
  source_index: u32,
  admitted: u32,
};

fn thermal_active_member_projection_admitted() -> bool {
  if (thermal_params.active_member_projection_enabled == 0u) { return true; }
  return atomicLoad(
    &thermal_derived[THERMAL_ACTIVE_MEMBER_PROJECTION_ADMISSION_WORD]
  ) == THERMAL_ACTIVE_MEMBER_PROJECTION_ADMITTED;
}

fn thermal_invalid_active_source_view() -> ThermalActiveSourceViewLookup {
  return ThermalActiveSourceViewLookup(0u, 0u);
}

// The full ActiveSource header and dispatch are authenticated by the prepass
// before the v2 indirect derive. The following passes reuse that same retained,
// read-only epoch object while still checking both maps for every ordinal.
fn thermal_active_source_view_source_at_ordinal(
  active_ordinal: u32
) -> ThermalActiveSourceViewLookup {
  let rejected = thermal_invalid_active_source_view();
  if (
    thermal_params.active_member_projection_enabled
      != THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_ACTIVE_SOURCE
    || !thermal_active_member_projection_admitted()
  ) { return rejected; }
  let expected_active_count = atomicLoad(
    &thermal_derived[THERMAL_EXPECTED_ACTIVE_MEMBER_COUNT_WORD]
  );
  if (
    arrayLength(&spatial_aggregate_view)
      < THERMAL_ACTIVE_SOURCE_VIEW_HEADER_WORDS
    || active_ordinal >= expected_active_count
    || expected_active_count != spatial_aggregate_view[18u]
  ) { return rejected; }
  let active_to_physical_offset = spatial_aggregate_view[25u];
  let physical_to_active_offset = spatial_aggregate_view[26u];
  let source_index = spatial_aggregate_view[
    active_to_physical_offset + active_ordinal
  ];
  if (
    source_index >= thermal_params.particle_count
    || physical_to_active_offset + source_index
      >= arrayLength(&spatial_aggregate_view)
    || spatial_aggregate_view[physical_to_active_offset + source_index]
      != active_ordinal
  ) { return rejected; }
  return ThermalActiveSourceViewLookup(source_index, 1u);
}

fn thermal_projection_work_ordinal(
  global_id: vec3<u32>,
  local_invocation_index: u32,
  workgroup_id: vec3<u32>,
  num_workgroups: vec3<u32>
) -> u32 {
  if (
    thermal_params.active_member_projection_enabled
      != THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_ACTIVE_SOURCE
  ) {
    return global_id.x;
  }
  return (
    workgroup_id.x + workgroup_id.y * num_workgroups.x
  ) * 64u + local_invocation_index;
}

fn thermal_active_source_dispatch_matches(
  num_workgroups: vec3<u32>
) -> bool {
  if (
    thermal_params.active_member_projection_enabled
      != THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_ACTIVE_SOURCE
  ) { return true; }
  let staged_x = spatial_aggregate_view[
    THERMAL_ACTIVE_SOURCE_VIEW_ACTIVE_DISPATCH_OFFSET
  ];
  let staged_y = spatial_aggregate_view[
    THERMAL_ACTIVE_SOURCE_VIEW_ACTIVE_DISPATCH_OFFSET + 1u
  ];
  let staged_z = spatial_aggregate_view[
    THERMAL_ACTIVE_SOURCE_VIEW_ACTIVE_DISPATCH_OFFSET + 2u
  ];
  // The exact staged launch, or (A1) a direct 1D launch that covers every
  // staged group (thermal_active_source_launch_excluded drops the rest).
  return (
      num_workgroups.x == staged_x
      && num_workgroups.y == staged_y
      && num_workgroups.z == staged_z
    )
    || (
      num_workgroups.y == 1u
      && num_workgroups.z == 1u
      && staged_z == 1u
      && num_workgroups.x >= staged_x * staged_y
    );
}

// A1: in ActiveSource projection the indirect arguments are the view's active
// dispatch words (read-only here). A group that launch would not run returns
// before any other work, so an indirect launch and a direct 1D launch over a
// host ceiling run exactly the same groups. Workgroup-uniform.
fn thermal_active_source_launch_excluded(
  workgroup_id: vec3<u32>,
  num_workgroups: vec3<u32>
) -> bool {
  if (
    thermal_params.active_member_projection_enabled
      != THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_ACTIVE_SOURCE
  ) { return false; }
  let launch_group = workgroup_id.x
    + workgroup_id.y * num_workgroups.x
    + workgroup_id.z * num_workgroups.x * num_workgroups.y;
  return spatial_aggregate_view[
      THERMAL_ACTIVE_SOURCE_VIEW_ACTIVE_DISPATCH_OFFSET + 2u
    ] == 0u
    || launch_group >= spatial_aggregate_view[
        THERMAL_ACTIVE_SOURCE_VIEW_ACTIVE_DISPATCH_OFFSET
      ] * spatial_aggregate_view[
        THERMAL_ACTIVE_SOURCE_VIEW_ACTIVE_DISPATCH_OFFSET + 1u
      ];
}

// ULG_THERMAL_ACTIVE_SOURCE_RANK_HELPERS_BEGIN
fn thermal_active_rank_mix(input_value: u32) -> u32 {
  var value = input_value;
  value = (value ^ (value >> 16u)) * 0x7feb352du;
  value = (value ^ (value >> 15u)) * 0x846ca68bu;
  return value ^ (value >> 16u);
}

fn thermal_active_rank_fold(seed: u32, value: u32) -> u32 {
  return thermal_active_rank_mix(seed ^ thermal_active_rank_mix(value));
}

fn thermal_active_rank_topology_fingerprint(record_index: u32) -> u32 {
  let base = THERMAL_AGGREGATE_HEADER_WORDS
    + record_index * THERMAL_AGGREGATE_RECORD_WORDS;
  var value = thermal_active_rank_fold(
    spatial_aggregate_view[62u],
    record_index
  );
  value = thermal_active_rank_fold(
    value,
    spatial_aggregate_view[base + THERMAL_AGGREGATE_RECORD_STATUS]
      & (2u | 4u | 8u)
  );
  for (var word = 28u; word <= 32u; word = word + 1u) {
    value = thermal_active_rank_fold(value, spatial_aggregate_view[base + word]);
  }
  for (var word = 36u; word <= 40u; word = word + 1u) {
    value = thermal_active_rank_fold(value, spatial_aggregate_view[base + word]);
  }
  value = thermal_active_rank_fold(
    value,
    spatial_aggregate_view[base + THERMAL_AGGREGATE_RECORD_BEGIN]
  );
  return thermal_active_rank_fold(
    value,
    spatial_aggregate_view[base + THERMAL_AGGREGATE_RECORD_END]
  );
}

fn thermal_active_source_rank_sidecar_word(active_ordinal: u32) -> u32 {
  return THERMAL_DERIVED_HEADER_WORDS
    + thermal_params.particle_count * THERMAL_DERIVED_ROW_WORDS
    + active_ordinal;
}

fn thermal_invalid_active_source_rank() -> ThermalActiveSourceRankLookup {
  return ThermalActiveSourceRankLookup(0u, 0u);
}

fn thermal_invalid_active_rank_view() -> ThermalActiveRankViewLookup {
  return ThermalActiveRankViewLookup(0u, 0u, 0u);
}

fn thermal_invalid_active_rank_view_range() -> ThermalActiveRankViewRange {
  return ThermalActiveRankViewRange(0u, 0u, 0u);
}

// The prevalidated flag is only true after this exact producer's full-P derive pass
// has replayed every rank/source-index membership and the compact-dispatch
// count seal.  The directory and active-rank view are immutable inputs to the
// following budget/proposal passes in the same command encoder, so the direct
// offsets are a checked-then-reused same-epoch receipt, not a weaker lookup.
fn thermal_active_rank_view_source_at_ordinal(
  active_ordinal: u32,
  prevalidated: bool
) -> ThermalActiveRankViewLookup {
  let rejected = thermal_invalid_active_rank_view();
  if (prevalidated) {
    let source_capacity = spatial_directory[17u];
    let prefix_offset = THERMAL_ACTIVE_RANK_VIEW_HEADER_WORDS;
    let active_ranks_offset = prefix_offset + source_capacity + 1u;
    let active_source_indices_offset = active_ranks_offset + source_capacity;
    return ThermalActiveRankViewLookup(
      spatial_aggregate_view[active_ranks_offset + active_ordinal],
      spatial_aggregate_view[active_source_indices_offset + active_ordinal],
      1u
    );
  }
  let expected_active_count = atomicLoad(
    &thermal_derived[THERMAL_EXPECTED_ACTIVE_MEMBER_COUNT_WORD]
  );
  let source_count = thermal_params.particle_count;
  let source_capacity = spatial_directory[17u];
  if (source_capacity > THERMAL_ACTIVE_RANK_VIEW_MAX_SOURCE_COUNT) {
    return rejected;
  }
  let prefix_offset = THERMAL_ACTIVE_RANK_VIEW_HEADER_WORDS;
  let active_ranks_offset = prefix_offset + source_capacity + 1u;
  let active_source_indices_offset = active_ranks_offset + source_capacity;
  let physical_capacity = active_source_indices_offset + source_capacity;
  if (
    physical_capacity > arrayLength(&spatial_aggregate_view)
    || active_ordinal >= expected_active_count
    || expected_active_count != spatial_aggregate_view[26u]
    || expected_active_count > source_count
  ) { return rejected; }
  let source_rank = spatial_aggregate_view[
    active_ranks_offset + active_ordinal
  ];
  let source_index = spatial_aggregate_view[
    active_source_indices_offset + active_ordinal
  ];
  if (
    source_rank >= source_count
    || source_index >= source_count
    || spatial_directory[31u] + source_rank >= arrayLength(&spatial_directory)
    || spatial_directory[spatial_directory[31u] + source_rank] != source_index
    || prefix_offset + source_rank + 1u >= arrayLength(&spatial_aggregate_view)
    || spatial_aggregate_view[prefix_offset + source_rank] != active_ordinal
    || spatial_aggregate_view[prefix_offset + source_rank + 1u]
      != active_ordinal + 1u
  ) { return rejected; }
  return ThermalActiveRankViewLookup(source_rank, source_index, 1u);
}

fn thermal_active_rank_view_cell_range(
  member_begin: u32,
  member_end: u32,
  prevalidated: bool
) -> ThermalActiveRankViewRange {
  let rejected = thermal_invalid_active_rank_view_range();
  if (prevalidated) {
    let source_capacity = spatial_directory[17u];
    let prefix_offset = THERMAL_ACTIVE_RANK_VIEW_HEADER_WORDS;
    return ThermalActiveRankViewRange(
      spatial_aggregate_view[prefix_offset + member_begin],
      spatial_aggregate_view[prefix_offset + member_end],
      1u
    );
  }
  let source_count = thermal_params.particle_count;
  let source_capacity = spatial_directory[17u];
  if (
    source_capacity > THERMAL_ACTIVE_RANK_VIEW_MAX_SOURCE_COUNT
    || member_begin > member_end
    || member_end > source_count
  ) { return rejected; }
  let prefix_offset = THERMAL_ACTIVE_RANK_VIEW_HEADER_WORDS;
  let active_ranks_offset = prefix_offset + source_capacity + 1u;
  let active_source_indices_offset = active_ranks_offset + source_capacity;
  let physical_capacity = active_source_indices_offset + source_capacity;
  if (
    physical_capacity > arrayLength(&spatial_aggregate_view)
    || prefix_offset + member_end >= arrayLength(&spatial_aggregate_view)
  ) { return rejected; }
  let begin = spatial_aggregate_view[prefix_offset + member_begin];
  let end = spatial_aggregate_view[prefix_offset + member_end];
  let active_count = atomicLoad(
    &thermal_derived[THERMAL_EXPECTED_ACTIVE_MEMBER_COUNT_WORD]
  );
  if (
    active_count != spatial_aggregate_view[26u]
    || begin > end
    || end > active_count
  ) { return rejected; }
  return ThermalActiveRankViewRange(begin, end, 1u);
}

fn thermal_active_source_rank_at_ordinal(
  active_ordinal: u32
) -> ThermalActiveSourceRankLookup {
  let expected_active_count = atomicLoad(
    &thermal_derived[THERMAL_EXPECTED_ACTIVE_MEMBER_COUNT_WORD]
  );
  let total_record_count = spatial_aggregate_view[54u];
  let leaf_count = spatial_aggregate_view[23u];
  let core_capacity_words = spatial_aggregate_view[31u];
  let root_record_index = spatial_aggregate_view[53u];
  var record_index = root_record_index;
  var remaining_ordinal = active_ordinal;
  if (
    active_ordinal >= expected_active_count
    || expected_active_count != spatial_aggregate_view[96u]
    || total_record_count == 0u
    || record_index >= total_record_count
  ) {
    return thermal_invalid_active_source_rank();
  }
  for (
    var iteration = 0u;
    iteration < total_record_count;
    iteration = iteration + 1u
  ) {
    if (record_index >= total_record_count) {
      return thermal_invalid_active_source_rank();
    }
    let record_base = THERMAL_AGGREGATE_HEADER_WORDS
      + record_index * THERMAL_AGGREGATE_RECORD_WORDS;
    if (
      record_base > core_capacity_words
      || THERMAL_AGGREGATE_RECORD_WORDS
        > core_capacity_words - record_base
    ) {
      return thermal_invalid_active_source_rank();
    }
    let record_status = spatial_aggregate_view[
      record_base + THERMAL_AGGREGATE_RECORD_STATUS
    ];
    let record_active_count = spatial_aggregate_view[
      record_base + THERMAL_AGGREGATE_RECORD_ACTIVE_COUNT
    ];
    let rank_begin = spatial_aggregate_view[record_base + 38u];
    let rank_end = spatial_aggregate_view[record_base + 39u];
    let source_member_count = spatial_aggregate_view[
      record_base + THERMAL_AGGREGATE_RECORD_SOURCE_COUNT
    ];
    let leaf_exact = (
      record_status & THERMAL_AGGREGATE_RECORD_LEAF_EXACT
    ) == THERMAL_AGGREGATE_RECORD_LEAF_EXACT;
    let internal_exact = (
      record_status & THERMAL_AGGREGATE_RECORD_INTERNAL_EXACT
    ) == THERMAL_AGGREGATE_RECORD_INTERNAL_EXACT
      && (record_status & 2u) == 0u;
    let root_status = (record_status & 8u) != 0u;
    if (
      remaining_ordinal >= record_active_count
      || leaf_exact == internal_exact
      || leaf_exact != (record_index < leaf_count)
      || root_status != (record_index == root_record_index)
      || rank_begin >= rank_end
      || rank_end > leaf_count
      || source_member_count == 0u
      || source_member_count > thermal_params.particle_count
      || record_active_count > source_member_count
      || spatial_aggregate_view[record_base + 41u]
        != thermal_active_rank_topology_fingerprint(record_index)
    ) {
      return thermal_invalid_active_source_rank();
    }
    if (
      record_index == root_record_index
      && (
        spatial_aggregate_view[record_base + THERMAL_AGGREGATE_RECORD_PARENT]
          != 0xffffffffu
        || spatial_aggregate_view[record_base + 37u] != 0xffffffffu
        || rank_begin != 0u
        || rank_end != leaf_count
        || source_member_count != thermal_params.particle_count
      )
    ) {
      return thermal_invalid_active_source_rank();
    }
    if (leaf_exact) {
      let cell_index = spatial_aggregate_view[
        record_base + THERMAL_AGGREGATE_RECORD_CELL
      ];
      let member_range = ss_exact_near_cell_member_range(
        conduction_expectation,
        cell_index
      );
      if (
        member_range.admitted == 0u
        || cell_index != record_index
        || rank_end != rank_begin + 1u
        || spatial_aggregate_view[
          record_base + THERMAL_AGGREGATE_RECORD_BEGIN
        ] != member_range.begin
        || spatial_aggregate_view[
          record_base + THERMAL_AGGREGATE_RECORD_END
        ] != member_range.end
        || source_member_count != member_range.end - member_range.begin
        || record_active_count > member_range.end - member_range.begin
      ) {
        return thermal_invalid_active_source_rank();
      }
      var observed_active_count = 0u;
      var selected_source_rank = 0xffffffffu;
      for (
        var source_rank = member_range.begin;
        source_rank < member_range.end;
        source_rank = source_rank + 1u
      ) {
        let source_lookup = ss_exact_near_source_at_member(
          conduction_expectation,
          source_rank
        );
        if (source_lookup.admitted == 0u) {
          return thermal_invalid_active_source_rank();
        }
        let source_index = source_lookup.source_index;
        let directory_pos_mass = directory_position_state[source_index * 2u];
        if (directory_pos_mass.w <= 0.0) { continue; }
        let projection_word = spatial_aggregate_view[94u]
          + member_range.begin + observed_active_count;
        if (
          observed_active_count >= record_active_count
          || projection_word >= spatial_aggregate_view[107u]
          || spatial_aggregate_view[projection_word] != source_index
        ) {
          return thermal_invalid_active_source_rank();
        }
        if (observed_active_count == remaining_ordinal) {
          selected_source_rank = source_rank;
        }
        observed_active_count = observed_active_count + 1u;
      }
      if (
        observed_active_count != record_active_count
        || selected_source_rank == 0xffffffffu
      ) {
        return thermal_invalid_active_source_rank();
      }
      return ThermalActiveSourceRankLookup(1u, selected_source_rank);
    }
    let left_record_index = spatial_aggregate_view[
      record_base + THERMAL_AGGREGATE_RECORD_BEGIN
    ];
    let right_record_index = spatial_aggregate_view[
      record_base + THERMAL_AGGREGATE_RECORD_END
    ];
    if (
      left_record_index >= total_record_count
      || right_record_index >= total_record_count
      || left_record_index == right_record_index
      || left_record_index == record_index
      || right_record_index == record_index
    ) {
      return thermal_invalid_active_source_rank();
    }
    let left_base = THERMAL_AGGREGATE_HEADER_WORDS
      + left_record_index * THERMAL_AGGREGATE_RECORD_WORDS;
    let right_base = THERMAL_AGGREGATE_HEADER_WORDS
      + right_record_index * THERMAL_AGGREGATE_RECORD_WORDS;
    if (
      left_base > core_capacity_words
      || THERMAL_AGGREGATE_RECORD_WORDS > core_capacity_words - left_base
      || right_base > core_capacity_words
      || THERMAL_AGGREGATE_RECORD_WORDS > core_capacity_words - right_base
      || spatial_aggregate_view[
        left_base + THERMAL_AGGREGATE_RECORD_PARENT
      ] != record_index
      || spatial_aggregate_view[
        right_base + THERMAL_AGGREGATE_RECORD_PARENT
      ] != record_index
    ) {
      return thermal_invalid_active_source_rank();
    }
    let left_active_count = spatial_aggregate_view[
      left_base + THERMAL_AGGREGATE_RECORD_ACTIVE_COUNT
    ];
    let right_active_count = spatial_aggregate_view[
      right_base + THERMAL_AGGREGATE_RECORD_ACTIVE_COUNT
    ];
    let left_source_count = spatial_aggregate_view[
      left_base + THERMAL_AGGREGATE_RECORD_SOURCE_COUNT
    ];
    let right_source_count = spatial_aggregate_view[
      right_base + THERMAL_AGGREGATE_RECORD_SOURCE_COUNT
    ];
    let left_rank_begin = spatial_aggregate_view[left_base + 38u];
    let left_rank_end = spatial_aggregate_view[left_base + 39u];
    let right_rank_begin = spatial_aggregate_view[right_base + 38u];
    let right_rank_end = spatial_aggregate_view[right_base + 39u];
    if (
      left_active_count > record_active_count
      || right_active_count != record_active_count - left_active_count
      || left_source_count > source_member_count
      || right_source_count != source_member_count - left_source_count
      || left_rank_begin != rank_begin
      || left_rank_end != right_rank_begin
      || right_rank_end != rank_end
    ) {
      return thermal_invalid_active_source_rank();
    }
    if (remaining_ordinal < left_active_count) {
      record_index = left_record_index;
    } else {
      remaining_ordinal = remaining_ordinal - left_active_count;
      record_index = right_record_index;
    }
  }
  return thermal_invalid_active_source_rank();
}
// ULG_THERMAL_ACTIVE_SOURCE_RANK_HELPERS_END

fn thermal_derived_value(particle_index: u32, component: u32) -> f32 {
  let offset = THERMAL_DERIVED_HEADER_WORDS
    + particle_index * THERMAL_DERIVED_ROW_WORDS + component;
  return bitcast<f32>(atomicLoad(&thermal_derived[offset]));
}

fn thermal_derived_word(particle_index: u32, component: u32) -> u32 {
  let offset = THERMAL_DERIVED_HEADER_WORDS
    + particle_index * THERMAL_DERIVED_ROW_WORDS + component;
  return atomicLoad(&thermal_derived[offset]);
}

// G4 thermal & radiation dormancy (plan/todo/g4-dynamic-laws-proposal.md).
// Bit 0 (1u) = thermal conduction/pair dormancy written by schroederThermalDormancyGpu.js.
// Bit 1 (2u) = Stefan-Boltzmann radiation dormancy written by schroederPhaseRadiationDormancyGpu.js.
// The tail is cleared with the derived buffer each step, so unwritten bits are active.
fn thermal_source_dormant(particle_index: u32) -> bool {
  if (
    thermal_params.thermal_dormancy_enabled == 0u
    || particle_index >= thermal_params.particle_count
  ) { return false; }
  let word = THERMAL_DERIVED_HEADER_WORDS
    + thermal_params.particle_count * (THERMAL_DERIVED_ROW_WORDS + 1u)
    + particle_index;
  return word < arrayLength(&thermal_derived)
    && (atomicLoad(&thermal_derived[word]) & 1u) != 0u;
}

fn radiation_source_dormant(particle_index: u32) -> bool {
  if (
    thermal_params.thermal_dormancy_enabled == 0u
    || particle_index >= thermal_params.particle_count
  ) { return false; }
  return thermal_derived_word(particle_index, 23u) != 0u;
}

struct ThermalMechanicalInterfaceLookup {
  classified: u32,
  effective_face_area_m2: f32,
  receipt_cursor: u32,
  cache_state: u32,
};

struct ThermalMechanicalInterfaceCursorLookup {
  peer_index: u32,
  classified: u32,
  effective_face_area_m2: f32,
  admitted: u32,
};

fn thermal_mechanical_interface_unproven() -> ThermalMechanicalInterfaceLookup {
  return ThermalMechanicalInterfaceLookup(
    0u,
    0.0,
    0u,
    THERMAL_MECHANICAL_INTERFACE_CACHE_UNPROVEN
  );
}

fn thermal_mechanical_interface_miss() -> ThermalMechanicalInterfaceLookup {
  return ThermalMechanicalInterfaceLookup(
    0u,
    0.0,
    0u,
    THERMAL_MECHANICAL_INTERFACE_CACHE_MISS
  );
}

fn thermal_mechanical_interface_receipt_admitted() -> bool {
  if (thermal_params.mechanical_interface_receipt_required == 0u) {
    return false;
  }
  let particle_count = thermal_params.particle_count;
  let offset_words = particle_count + 1u;
  if (
    arrayLength(&mechanical_interface_receipt)
      < MECHANICAL_INTERFACE_RECEIPT_HEADER_WORDS + offset_words
  ) { return false; }
  let published_rows = mechanical_interface_receipt[13u];
  let row_base = MECHANICAL_INTERFACE_RECEIPT_HEADER_WORDS + offset_words;
  let available_words = arrayLength(&mechanical_interface_receipt);
  return mechanical_interface_receipt[0u]
      == MECHANICAL_INTERFACE_RECEIPT_MAGIC
    && mechanical_interface_receipt[1u]
      == MECHANICAL_INTERFACE_RECEIPT_VERSION
    && mechanical_interface_receipt[2u]
      == atomicLoad(&thermal_proposals[2u])
    && mechanical_interface_receipt[3u]
      == atomicLoad(&thermal_proposals[12u])
    && mechanical_interface_receipt[4u]
      == atomicLoad(&thermal_proposals[13u])
    && mechanical_interface_receipt[5u]
      == atomicLoad(&thermal_proposals[14u])
    && mechanical_interface_receipt[6u]
      == atomicLoad(&thermal_proposals[10u])
    && mechanical_interface_receipt[7u]
      == atomicLoad(&thermal_proposals[11u])
    && mechanical_interface_receipt[8u]
      == atomicLoad(&thermal_proposals[3u])
    && bitcast<i32>(mechanical_interface_receipt[9u])
      == thermal_params.mechanical_interface_selected_level
    && mechanical_interface_receipt[10u] == particle_count
    && mechanical_interface_receipt[11u] >= published_rows
    && mechanical_interface_receipt[12u] == offset_words
    && mechanical_interface_receipt[15u]
      == (
        MECHANICAL_INTERFACE_RECEIPT_STATUS_READY
          | MECHANICAL_INTERFACE_RECEIPT_STATUS_ADMITTED
      )
    && (
      mechanical_interface_receipt[15u]
        & MECHANICAL_INTERFACE_RECEIPT_STATUS_FAIL_CLOSED
    ) == 0u
    && row_base <= available_words
    && published_rows
      <= (available_words - row_base) / MECHANICAL_INTERFACE_RECEIPT_ROW_WORDS;
}

// Decouple thermal conduction/radiation from contact solver pass-cap
// exhaustion: when the mechanical receipt proves authentic same-epoch header
// provenance but failed solely on contact convergence/pass-cap budget (no
// corruption, nonfinite, or energy-closure fault), thermal falls back cleanly
// to conservative symmetric sphere-contact geometry instead of aborting.
fn thermal_mechanical_interface_receipt_pass_cap_fallback() -> bool {
  if (thermal_params.mechanical_interface_receipt_required == 0u) {
    return false;
  }
  let particle_count = thermal_params.particle_count;
  let offset_words = particle_count + 1u;
  if (
    arrayLength(&mechanical_interface_receipt)
      < MECHANICAL_INTERFACE_RECEIPT_HEADER_WORDS + offset_words
  ) { return false; }
  return mechanical_interface_receipt[0u]
      == MECHANICAL_INTERFACE_RECEIPT_MAGIC
    && mechanical_interface_receipt[1u]
      == MECHANICAL_INTERFACE_RECEIPT_VERSION
    && mechanical_interface_receipt[2u]
      == atomicLoad(&thermal_proposals[2u])
    && mechanical_interface_receipt[3u]
      == atomicLoad(&thermal_proposals[12u])
    && mechanical_interface_receipt[4u]
      == atomicLoad(&thermal_proposals[13u])
    && mechanical_interface_receipt[5u]
      == atomicLoad(&thermal_proposals[14u])
    && mechanical_interface_receipt[6u]
      == atomicLoad(&thermal_proposals[10u])
    && mechanical_interface_receipt[7u]
      == atomicLoad(&thermal_proposals[11u])
    && mechanical_interface_receipt[8u]
      == atomicLoad(&thermal_proposals[3u])
    && bitcast<i32>(mechanical_interface_receipt[9u])
      == thermal_params.mechanical_interface_selected_level
    && mechanical_interface_receipt[10u] == particle_count
    && mechanical_interface_receipt[12u] == offset_words
    && mechanical_interface_receipt[15u]
      == (
        MECHANICAL_INTERFACE_RECEIPT_STATUS_READY
          | MECHANICAL_INTERFACE_RECEIPT_STATUS_FAIL_CLOSED
          | MECHANICAL_INTERFACE_RECEIPT_STATUS_PASS_CAP_FALLBACK
      );
}

fn thermal_mechanical_interface_index_hash(
  peer_index: u32,
  slot_count: u32
) -> u32 {
  return (peer_index * MECHANICAL_INTERFACE_RECEIPT_INDEX_HASH_MULTIPLIER)
    % max(slot_count, 1u);
}

// Receipt v3 keeps its source offsets and signed-area rows authoritative even
// when the optional cursor hash cannot fit. Authenticate the index as a
// separate receipt so a capacity edge or malformed table only selects the
// original linear lookup; it never rejects valid mechanical contact physics.
fn thermal_mechanical_interface_index_admitted() -> bool {
  if (!thermal_mechanical_interface_receipt_pair_admitted()) {
    return false;
  }
  let particle_count = thermal_params.particle_count;
  let total = mechanical_interface_receipt[13u];
  let offset_words = particle_count + 1u;
  let prefix_words = MECHANICAL_INTERFACE_RECEIPT_HEADER_WORDS + offset_words;
  let available_words = arrayLength(&mechanical_interface_receipt);
  if (
    prefix_words > available_words
    || total > (available_words - prefix_words) /
      (
        MECHANICAL_INTERFACE_RECEIPT_ROW_WORDS
          + MECHANICAL_INTERFACE_RECEIPT_INDEX_SLOTS_PER_ROW
      )
  ) { return false; }
  let expected_index_base = prefix_words
    + total * MECHANICAL_INTERFACE_RECEIPT_ROW_WORDS;
  let expected_slot_count = total
    * MECHANICAL_INTERFACE_RECEIPT_INDEX_SLOTS_PER_ROW;
  return mechanical_interface_receipt[
      MECHANICAL_INTERFACE_RECEIPT_INDEX_ALGORITHM_WORD
    ] == MECHANICAL_INTERFACE_RECEIPT_INDEX_ALGORITHM
    && mechanical_interface_receipt[
      MECHANICAL_INTERFACE_RECEIPT_INDEX_BASE_WORD
    ] == expected_index_base
    && mechanical_interface_receipt[
      MECHANICAL_INTERFACE_RECEIPT_INDEX_SLOT_COUNT_WORD
    ] == expected_slot_count
    && mechanical_interface_receipt[
      MECHANICAL_INTERFACE_RECEIPT_INDEX_COMPLETED_SOURCE_COUNT_WORD
    ] == particle_count
    && mechanical_interface_receipt[
      MECHANICAL_INTERFACE_RECEIPT_INDEX_INSERTED_CURSOR_COUNT_WORD
    ] == total
    && mechanical_interface_receipt[
      MECHANICAL_INTERFACE_RECEIPT_INDEX_STATUS_WORD
    ] == (
      MECHANICAL_INTERFACE_RECEIPT_INDEX_STATUS_READY
        | MECHANICAL_INTERFACE_RECEIPT_INDEX_STATUS_ADMITTED
    )
    && (
      mechanical_interface_receipt[
        MECHANICAL_INTERFACE_RECEIPT_INDEX_STATUS_WORD
      ] & MECHANICAL_INTERFACE_RECEIPT_INDEX_STATUS_FAIL_CLOSED
    ) == 0u
    && expected_index_base <= available_words
    && expected_slot_count <= available_words - expected_index_base;
}

fn thermal_mechanical_interface_lookup_index(
  self_index: u32,
  other_index: u32
) -> ThermalMechanicalInterfaceLookup {
  var result = thermal_mechanical_interface_unproven();
  if (!thermal_mechanical_interface_index_admitted()) { return result; }
  let offset_base = MECHANICAL_INTERFACE_RECEIPT_HEADER_WORDS;
  let begin = mechanical_interface_receipt[offset_base + self_index];
  let end = mechanical_interface_receipt[offset_base + self_index + 1u];
  let total = mechanical_interface_receipt[13u];
  if (begin > end || end > total) { return result; }
  let degree = end - begin;
  if (degree == 0u) { return thermal_mechanical_interface_miss(); }
  let index_base = mechanical_interface_receipt[
    MECHANICAL_INTERFACE_RECEIPT_INDEX_BASE_WORD
  ];
  let table_begin = index_base
    + begin * MECHANICAL_INTERFACE_RECEIPT_INDEX_SLOTS_PER_ROW;
  let slot_count = degree
    * MECHANICAL_INTERFACE_RECEIPT_INDEX_SLOTS_PER_ROW;
  let available_words = arrayLength(&mechanical_interface_receipt);
  if (
    table_begin > available_words
    || slot_count > available_words - table_begin
  ) { return result; }
  let row_base = offset_base + thermal_params.particle_count + 1u;
  var slot = thermal_mechanical_interface_index_hash(
    other_index,
    slot_count
  );
  for (var probe = 0u; probe < slot_count; probe = probe + 1u) {
    let receipt_cursor = mechanical_interface_receipt[table_begin + slot];
    if (receipt_cursor == MECHANICAL_INTERFACE_RECEIPT_INDEX_EMPTY) {
      return thermal_mechanical_interface_miss();
    }
    if (receipt_cursor < begin || receipt_cursor >= end) { return result; }
    let row = row_base
      + receipt_cursor * MECHANICAL_INTERFACE_RECEIPT_ROW_WORDS;
    if (row + 1u >= available_words) { return result; }
    let peer_index = mechanical_interface_receipt[row];
    let signed_area_m2 = bitcast<f32>(
      mechanical_interface_receipt[row + 1u]
    );
    if (
      peer_index >= thermal_params.particle_count
      || peer_index == self_index
      || !ss_exact_near_finite(signed_area_m2)
    ) { return result; }
    if (peer_index == other_index) {
      result.receipt_cursor = receipt_cursor;
      result.cache_state = THERMAL_MECHANICAL_INTERFACE_CACHE_CURSOR;
      if (signed_area_m2 > 0.0) {
        result.classified = 1u;
        result.effective_face_area_m2 = signed_area_m2;
      } else if (signed_area_m2 < 0.0) {
        result.classified = 1u;
      }
      return result;
    }
    slot = slot + 1u;
    if (slot == slot_count) { slot = 0u; }
  }
  // A valid 50%-load table must expose an empty sentinel for an absent peer.
  // Exhaustion therefore proves corruption, not absence; preserve correctness
  // by declining the optional route and letting the caller scan the core rows.
  return result;
}

// Resolve one source-directed row without searching. The thermal CSR stores
// this global receipt-row ordinal only after the budget pass has found the
// same row through the authoritative linear lookup. Rechecking the source
// range and signed-area payload keeps a malformed optional cache fail closed.
fn thermal_mechanical_interface_lookup_cursor(
  self_index: u32,
  receipt_cursor: u32
) -> ThermalMechanicalInterfaceCursorLookup {
  var result = ThermalMechanicalInterfaceCursorLookup(
    0xffffffffu,
    0u,
    0.0,
    0u
  );
  if (
    !thermal_mechanical_interface_receipt_pair_admitted()
    || self_index >= thermal_params.particle_count
  ) { return result; }
  let offset_base = MECHANICAL_INTERFACE_RECEIPT_HEADER_WORDS;
  let begin = mechanical_interface_receipt[offset_base + self_index];
  let end = mechanical_interface_receipt[offset_base + self_index + 1u];
  let total = mechanical_interface_receipt[13u];
  if (
    begin > end
    || end > total
    || receipt_cursor < begin
    || receipt_cursor >= end
  ) { return result; }
  let row_base = offset_base + thermal_params.particle_count + 1u;
  let available_words = arrayLength(&mechanical_interface_receipt);
  if (
    row_base > available_words
    || receipt_cursor
      >= (available_words - row_base) / MECHANICAL_INTERFACE_RECEIPT_ROW_WORDS
  ) { return result; }
  let row = row_base
    + receipt_cursor * MECHANICAL_INTERFACE_RECEIPT_ROW_WORDS;
  let peer_index = mechanical_interface_receipt[row];
  let signed_area_m2 = bitcast<f32>(mechanical_interface_receipt[row + 1u]);
  if (
    peer_index >= thermal_params.particle_count
    || peer_index == self_index
    || !ss_exact_near_finite(signed_area_m2)
  ) { return result; }
  result.peer_index = peer_index;
  if (signed_area_m2 > 0.0) {
    result.classified = 1u;
    result.effective_face_area_m2 = signed_area_m2;
  } else if (signed_area_m2 < 0.0) {
    result.classified = 1u;
  }
  result.admitted = 1u;
  return result;
}

fn thermal_mechanical_interface_lookup(
  self_index: u32,
  other_index: u32
) -> ThermalMechanicalInterfaceLookup {
  if (thermal_params.mechanical_interface_receipt_required == 0u) {
    return thermal_mechanical_interface_miss();
  }
  var result = thermal_mechanical_interface_unproven();
  if (
    !thermal_mechanical_interface_receipt_pair_admitted()
    || self_index >= thermal_params.particle_count
    || other_index >= thermal_params.particle_count
  ) { return result; }
  let indexed_result = thermal_mechanical_interface_lookup_index(
    self_index,
    other_index
  );
  if (
    indexed_result.cache_state
      != THERMAL_MECHANICAL_INTERFACE_CACHE_UNPROVEN
  ) { return indexed_result; }
  let offset_base = MECHANICAL_INTERFACE_RECEIPT_HEADER_WORDS;
  let begin = mechanical_interface_receipt[offset_base + self_index];
  let end = mechanical_interface_receipt[offset_base + self_index + 1u];
  let total = mechanical_interface_receipt[13u];
  if (begin > end || end > total) { return result; }
  let row_base = offset_base + thermal_params.particle_count + 1u;
  for (var cursor = begin; cursor < end; cursor = cursor + 1u) {
    let row = row_base + cursor * MECHANICAL_INTERFACE_RECEIPT_ROW_WORDS;
    if (mechanical_interface_receipt[row] != other_index) { continue; }
    let signed_area_m2 = bitcast<f32>(
      mechanical_interface_receipt[row + 1u]
    );
    if (!ss_exact_near_finite(signed_area_m2)) { return result; }
    result.receipt_cursor = cursor;
    result.cache_state = THERMAL_MECHANICAL_INTERFACE_CACHE_CURSOR;
    if (signed_area_m2 > 0.0) {
      result.classified = 1u;
      result.effective_face_area_m2 = signed_area_m2;
    } else if (signed_area_m2 < 0.0) {
      result.classified = 1u;
    }
    return result;
  }
  return thermal_mechanical_interface_miss();
}

fn thermal_conductivity_sidecar_admitted() -> bool {
  let required_words = THERMAL_CONDUCTIVITY_SIDECAR_HEADER_WORDS
    + thermal_params.particle_count * THERMAL_CONDUCTIVITY_SIDECAR_ROW_WORDS;
  return arrayLength(&thermal_conductivity_sidecar) >= required_words
    && thermal_conductivity_sidecar[0u]
      == THERMAL_CONDUCTIVITY_SIDECAR_MAGIC
    && thermal_conductivity_sidecar[1u]
      == THERMAL_CONDUCTIVITY_SIDECAR_VERSION
    && thermal_conductivity_sidecar[2u]
      == atomicLoad(&thermal_proposals[2u])
    && thermal_conductivity_sidecar[3u]
      == thermal_params.particle_count
    && thermal_conductivity_sidecar[3u]
      == atomicLoad(&thermal_proposals[4u])
    && thermal_conductivity_sidecar[4u]
      == thermal_params.material_count
    && thermal_conductivity_sidecar[5u]
      == thermal_params.response_count
    && thermal_conductivity_sidecar[6u] != 0u
    && thermal_conductivity_sidecar[7u]
      == atomicLoad(&thermal_proposals[12u])
    && thermal_conductivity_sidecar[8u]
      == atomicLoad(&thermal_proposals[13u])
    && thermal_conductivity_sidecar[9u]
      == atomicLoad(&thermal_proposals[14u])
    && thermal_conductivity_sidecar[10u]
      == atomicLoad(&thermal_derived[
        THERMAL_CURRENT_ACTIVE_SOURCE_COUNT_WORD
      ]);
}

// Directory-v2 dispatches one retained ActiveSource epoch. Its conductivity
// and mechanical headers are immutable for the lifetime of this command
// encoder, so authenticate them once per workgroup rather than once for every
// candidate pair. Classic/non-ActiveSource routes retain the full per-call
// checks below.
var<workgroup> thermal_pair_authority_flags: vec2<u32>;

fn thermal_prepare_pair_authority_flags(local_invocation_index: u32) {
  if (local_invocation_index == 0u) {
    thermal_pair_authority_flags = vec2<u32>(
      select(0u, 1u, thermal_conductivity_sidecar_admitted()),
      select(0u, 1u, thermal_mechanical_interface_receipt_admitted())
        | select(0u, 2u, thermal_mechanical_interface_receipt_pass_cap_fallback())
    );
  }
  workgroupBarrier();
}

fn thermal_conductivity_sidecar_pair_admitted() -> bool {
  if (
    thermal_params.active_member_projection_enabled
      == THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_ACTIVE_SOURCE
  ) {
    return thermal_pair_authority_flags.x != 0u;
  }
  return thermal_conductivity_sidecar_admitted();
}

fn thermal_mechanical_interface_receipt_pair_admitted() -> bool {
  if (
    thermal_params.active_member_projection_enabled
      == THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_ACTIVE_SOURCE
  ) {
    return (thermal_pair_authority_flags.y & 1u) != 0u;
  }
  return thermal_mechanical_interface_receipt_admitted();
}

fn thermal_mechanical_interface_receipt_pair_pass_cap_fallback() -> bool {
  if (
    thermal_params.active_member_projection_enabled
      == THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_ACTIVE_SOURCE
  ) {
    return (thermal_pair_authority_flags.y & 2u) != 0u;
  }
  return thermal_mechanical_interface_receipt_pass_cap_fallback();
}

fn thermal_particle_conductivity_w_per_mk(particle_index: u32) -> f32 {
  if (
    particle_index >= thermal_params.particle_count
    || !thermal_conductivity_sidecar_pair_admitted()
  ) { return 0.0; }
  let offset = THERMAL_CONDUCTIVITY_SIDECAR_HEADER_WORDS
    + particle_index * THERMAL_CONDUCTIVITY_SIDECAR_ROW_WORDS;
  if (
    offset + 1u >= arrayLength(&thermal_conductivity_sidecar)
    || thermal_conductivity_sidecar[offset + 1u]
      != THERMAL_CONDUCTIVITY_STATUS_READY
  ) { return 0.0; }
  let conductivity = bitcast<f32>(thermal_conductivity_sidecar[offset]);
  return select(
    0.0,
    conductivity,
    ss_exact_near_finite(conductivity) && conductivity > 0.0
  );
}

fn thermal_harmonic_mean_positive(left: f32, right: f32) -> f32 {
  if (left <= 0.0 || right <= 0.0) { return 0.0; }
  return 2.0 * left * right / (left + right);
}

// Contact geometry is a thermal-law predicate over matched-time endpoints:
// nominal spheres intersect in a disk, and Fourier conduction follows the
// center distance. SS authenticates complete candidate enumeration only; it
// does not issue or imply a per-pair contact-area receipt.
fn thermal_conductive_sphere_contact_geometry(
  radius_m: f32,
  other_radius_m: f32,
  distance_m: f32
) -> vec2<f32> {
  if (radius_m <= 0.0 || other_radius_m <= 0.0) {
    return vec2<f32>(0.0);
  }
  let radius_sum_m = radius_m + other_radius_m;
  if (distance_m >= radius_sum_m) {
    return vec2<f32>(0.0);
  }
  let min_radius_m = min(radius_m, other_radius_m);
  var contact_radius_squared_m2 = 0.0;
  if (
    distance_m == 0.0
    || distance_m <= abs(radius_m - other_radius_m)
  ) {
    contact_radius_squared_m2 = min_radius_m * min_radius_m;
  } else {
    let plane_from_self_m = (
      distance_m * distance_m
      + radius_m * radius_m
      - other_radius_m * other_radius_m
    ) / (2.0 * distance_m);
    contact_radius_squared_m2 = max(
      0.0,
      radius_m * radius_m - plane_from_self_m * plane_from_self_m
    );
  }
  if (contact_radius_squared_m2 <= 0.0) {
    return vec2<f32>(0.0);
  }
  return vec2<f32>(
    3.14159265359 * contact_radius_squared_m2,
    select(min_radius_m, distance_m, distance_m > 0.0)
  );
}

// Unlike-material and unlike-phase carriers are adjacent finite-volume cells,
// not deformable spheres whose heat-transfer area should vanish when the
// non-penetration solve removes overlap. Use the exact candidate-scoped,
// axis-aligned finite-volume face area from the mechanical receipt. The two
// half-cell paths form the exact series resistance used below.
fn thermal_finite_volume_interface_contact_geometry(
  radius_m: f32,
  other_radius_m: f32,
  effective_face_area_m2: f32
) -> vec4<f32> {
  if (
    radius_m <= 0.0
    || other_radius_m <= 0.0
    || effective_face_area_m2 <= 0.0
  ) {
    return vec4<f32>(0.0);
  }
  let radius_per_edge =
    ${EQUIVALENT_SPHERE_RADIUS_PER_ISOTROPIC_CELL_EDGE};
  let self_edge_m = radius_m / radius_per_edge;
  let other_edge_m = other_radius_m / radius_per_edge;
  let contact_distance_m = 0.5 * (self_edge_m + other_edge_m);
  return vec4<f32>(
    effective_face_area_m2,
    contact_distance_m,
    0.5 * self_edge_m,
    0.5 * other_edge_m
  );
}

fn thermal_pow4(value: f32) -> f32 {
  let squared = value * value;
  return squared * squared;
}

fn thermal_radiative_view_area_m2(
  radius_m: f32,
  other_radius_m: f32,
  distance_m: f32
) -> f32 {
  if (radius_m <= 0.0 || other_radius_m <= 0.0) { return 0.0; }
  let distance_squared = max(distance_m * distance_m, 1.0e-12);
  let geometric = 3.14159265359 * radius_m * radius_m
    * (other_radius_m * other_radius_m) / (4.0 * distance_squared);
  let contact_limit = 3.14159265359
    * min(radius_m, other_radius_m) * min(radius_m, other_radius_m);
  return min(geometric, contact_limit);
}

fn thermal_clamp_pair_energy(
  energy_j: f32,
  temperature_k: f32,
  other_temperature_k: f32,
  temperature_slope: f32,
  other_temperature_slope: f32,
  mass_kg: f32,
  other_mass_kg: f32
) -> f32 {
  if (energy_j == 0.0) { return 0.0; }
  let gap_k = other_temperature_k - temperature_k;
  if (gap_k == 0.0 || sign(energy_j) != sign(gap_k)) { return energy_j; }
  let response_per_j = temperature_slope / max(mass_kg, 1.0e-30)
    + other_temperature_slope / max(other_mass_kg, 1.0e-30);
  if (response_per_j <= 0.0) { return energy_j; }
  let equalizing_energy_j = abs(gap_k) / response_per_j;
  return sign(energy_j) * min(
    abs(energy_j),
    equalizing_energy_j * THERMAL_PAIR_RELAXATION_LIMIT
  );
}

fn thermal_mark_invalid(is_conduction: bool) {
  let header_index = select(7u, 6u, is_conduction);
  atomicAdd(&thermal_proposals[header_index], 1u);
}

fn thermal_increment_local(counter: ptr<function, u32>) -> bool {
  if (*counter == 0xffffffffu) { return false; }
  *counter = *counter + 1u;
  return true;
}

fn thermal_add_local(counter: ptr<function, u32>, count: u32) -> bool {
  if (*counter > 0xffffffffu - count) { return false; }
  *counter = *counter + count;
  return true;
}

fn thermal_evidence_add(index: u32, count: u32, is_conduction: bool) -> u32 {
  if (is_conduction) {
    return atomicAdd(&conduction_evidence[index], count);
  }
  return atomicAdd(&radiation_evidence[index], count);
}

fn thermal_flush_evidence(index: u32, count: u32, is_conduction: bool) -> bool {
  if (count == 0u) { return true; }
  let previous = thermal_evidence_add(index, count, is_conduction);
  return previous <= 0xffffffffu - count;
}

fn thermal_publish_proposal_row(row_offset: u32, row: vec4<f32>) {
  atomicStore(&thermal_proposals[row_offset], bitcast<u32>(row.x));
  atomicStore(&thermal_proposals[row_offset + 1u], bitcast<u32>(row.y));
  atomicStore(&thermal_proposals[row_offset + 2u], bitcast<u32>(row.z));
  atomicStore(&thermal_proposals[row_offset + 3u], bitcast<u32>(row.w));
  atomicAdd(&thermal_proposals[15u], 1u);
  thermal_evidence_add(6u, 1u, true);
  thermal_evidence_add(6u, 1u, false);
}

struct ThermalPairVisitOutcome {
  outcome: u32,
  mechanical_interface_cache_state: u32,
  mechanical_interface_receipt_cursor: u32,
};

fn thermal_pair_visit_outcome(
  outcome: u32,
  mechanical_interface: ThermalMechanicalInterfaceLookup
) -> ThermalPairVisitOutcome {
  return ThermalPairVisitOutcome(
    outcome,
    mechanical_interface.cache_state,
    mechanical_interface.receipt_cursor
  );
}

// Interface skin partition (plan/todo/interface-resolution.md). The series
// law above puts the contact at T_if = (G_s T_s + G_o T_o) / (G_s + G_o),
// G = k A / (a / 2). When one of this carrier's own transition temperatures
// T* lies strictly between T_s and T_if, the front sits at the contact face:
// the bulk can conduct only G_s (T* - T_s) dt away from it, and the rest of
// the pair heat is latent work on the skin. The pair energy itself is
// unchanged; only its destination inside this carrier is recorded.
fn thermal_interface_skin_accumulate(
  self_index: u32,
  toward_other_m: vec3<f32>,
  self_temperature: f32,
  other_temperature: f32,
  self_conductivity: f32,
  other_conductivity: f32,
  contact_area_m2: f32,
  self_half_edge_m: f32,
  other_half_edge_m: f32,
  energy_j: f32
) {
  if (
    !(self_half_edge_m > 0.0) || !(other_half_edge_m > 0.0)
    || !(contact_area_m2 > 0.0)
    || !(self_conductivity > 0.0) || !(other_conductivity > 0.0)
    || !ss_exact_near_finite(energy_j)
  ) { return; }
  let self_conductance = self_conductivity * contact_area_m2 / self_half_edge_m;
  let other_conductance = other_conductivity * contact_area_m2 / other_half_edge_m;
  let interface_temperature =
    (self_conductance * self_temperature + other_conductance * other_temperature)
      / (self_conductance + other_conductance);
  if (!ss_exact_near_finite(interface_temperature)) { return; }
  // The contact face divides the center line in proportion to the two
  // half-edges, the same split the series law uses.
  let face_offset_m = toward_other_m
    * (self_half_edge_m / (self_half_edge_m + other_half_edge_m));
  if (
    !ss_exact_near_finite(face_offset_m.x)
    || !ss_exact_near_finite(face_offset_m.y)
    || !ss_exact_near_finite(face_offset_m.z)
  ) { return; }
  let target_phases = thermal_derived_word(self_index, 14u);
  if (energy_j > 0.0 && (target_phases & 0xffu) != 0u) {
    let front_temperature = thermal_derived_value(self_index, 10u);
    if (front_temperature > self_temperature && front_temperature < interface_temperature) {
      let bulk_energy_j = self_conductance
        * (front_temperature - self_temperature) * thermal_params.dt_s;
      if (energy_j > bulk_energy_j) {
        thermal_interface_skin_upper_j =
          thermal_interface_skin_upper_j + (energy_j - bulk_energy_j);
        thermal_interface_skin_upper_face_jm = thermal_interface_skin_upper_face_jm
          + face_offset_m * (energy_j - bulk_energy_j);
      }
    }
  } else if (energy_j < 0.0 && ((target_phases >> 8u) & 0xffu) != 0u) {
    let front_temperature = thermal_derived_value(self_index, 12u);
    if (front_temperature < self_temperature && front_temperature > interface_temperature) {
      let bulk_energy_j = self_conductance
        * (front_temperature - self_temperature) * thermal_params.dt_s;
      if (energy_j < bulk_energy_j) {
        thermal_interface_skin_lower_j =
          thermal_interface_skin_lower_j + (energy_j - bulk_energy_j);
        thermal_interface_skin_lower_face_jm = thermal_interface_skin_lower_face_jm
          + face_offset_m * (energy_j - bulk_energy_j);
      }
    }
  }
}

fn thermal_interface_skin_accumulate_walls(
  self_index: u32,
  self_position: vec3<f32>,
  self_temperature: f32,
  self_radius_m: f32
) {
  if (
    thermal_params.wall_exchange_enabled == 0u
    || thermal_params.interface_front_epoch == 0u
    || !(self_radius_m > 0.0)
    || !(thermal_params.dt_s > 0.0)
  ) { return; }
  let wall_conductivity = thermal_particle_conductivity_w_per_mk(self_index);
  if (!(wall_conductivity > 0.0) || !ss_exact_near_finite(wall_conductivity)) { return; }
  let wall_parcel_edge_m = self_radius_m * 1.611991954;
  let target_phases = thermal_derived_word(self_index, 14u);
  if (target_phases == 0u) { return; }
  for (var face = 0u; face < 6u; face = face + 1u) {
    var face_wall_temp = 0.0;
    var distance = 0.0;
    var outward_normal = vec3<f32>(0.0);
    if (face == 0u) {
      face_wall_temp = thermal_params.wall_x_min_k;
      distance = self_position.x;
      outward_normal = vec3<f32>(-1.0, 0.0, 0.0);
    } else if (face == 1u) {
      face_wall_temp = thermal_params.wall_x_max_k;
      distance = thermal_params.box_x_m - self_position.x;
      outward_normal = vec3<f32>(1.0, 0.0, 0.0);
    } else if (face == 2u) {
      face_wall_temp = thermal_params.wall_y_min_k;
      distance = self_position.y;
      outward_normal = vec3<f32>(0.0, -1.0, 0.0);
    } else if (face == 3u) {
      face_wall_temp = thermal_params.wall_y_max_k;
      distance = thermal_params.box_y_m - self_position.y;
      outward_normal = vec3<f32>(0.0, 1.0, 0.0);
    } else if (face == 4u) {
      face_wall_temp = thermal_params.wall_z_min_k;
      distance = self_position.z;
      outward_normal = vec3<f32>(0.0, 0.0, -1.0);
    } else {
      face_wall_temp = thermal_params.wall_z_max_k;
      distance = thermal_params.box_z_m - self_position.z;
      outward_normal = vec3<f32>(0.0, 0.0, 1.0);
    }
    if (
      !(face_wall_temp > 0.0)
      || !ss_exact_near_finite(distance)
      || distance >= wall_parcel_edge_m
    ) { continue; }
    var wall_path_m = max(distance, 0.5 * wall_parcel_edge_m);
    let self_phase_word = thermal_derived_word(self_index, 9u);
    let self_temp_slope = thermal_derived_value(self_index, 1u);
    let self_rest_density = source_state[self_index * 2u].w
      / max(wall_parcel_edge_m * wall_parcel_edge_m * wall_parcel_edge_m, 1.0e-30);
    let unstable_fluid_wall = self_phase_word >= 2u
      && (
        (face == 2u && face_wall_temp > self_temperature)
        || (face == 3u && face_wall_temp < self_temperature)
      );
    if (unstable_fluid_wall && self_rest_density > 0.0 && self_temp_slope > 0.0) {
      let delta_t_k = abs(face_wall_temp - self_temperature);
      let thermal_diffusivity = wall_conductivity * self_temp_slope / max(self_rest_density, 1.0e-6);
      let thermal_expansion = select(4.0e-4, 1.0 / max(self_temperature, 50.0), self_phase_word >= 3u);
      let ra_per_m3 = 9.81 * thermal_expansion * delta_t_k
        / max(4.0 * thermal_diffusivity * thermal_diffusivity, 1.0e-18);
      let rb_bl_m = 1.0 / max(0.15 * pow(max(ra_per_m3, 1.0), 1.0 / 3.0), 1.0e-6);
      wall_path_m = min(wall_path_m, max(rb_bl_m, 1.0e-4));
    }
    var wall_conductance = wall_conductivity * wall_parcel_edge_m * wall_parcel_edge_m / wall_path_m;
    // Kutateladze-Zuber (1959) / Rohsenow (1952) nucleate pool boiling
    // conductance on a superheated floor (face == 2, liquid phase, T_wall > T_boil)
    // derived strictly from the carrier's own (L_v, rho_l, T_boil, T_wall).
    if (
      face == 2u
      && self_phase_word == 2u
      && (target_phases & 0xffu) == 3u
      && self_rest_density > 10.0
      && self_temp_slope > 0.0
    ) {
      let boil_t = thermal_derived_value(self_index, 10u);
      let boil_ug = thermal_derived_value(self_index, 11u);
      if (boil_t > 0.0 && face_wall_temp > boil_t && ss_exact_near_finite(boil_ug)) {
        let u_self = source_state[self_index * 2u + 1u].w;
        let u_l_boil = u_self + max(boil_t - self_temperature, 0.0) / max(self_temp_slope, 1.0e-12);
        let latent_v = max(boil_ug - u_l_boil, 0.0);
        if (latent_v > 1.0e4 && ss_exact_near_finite(latent_v)) {
          let rho_v_est = max(0.05, 6.0e-4 * self_rest_density);
          let q_chf = 0.131 * latent_v * sqrt(rho_v_est)
            * pow(max(0.06 * 9.81 * max(self_rest_density - rho_v_est, 1.0), 1.0), 0.25);
          let superheat_ratio = clamp(
            (face_wall_temp - boil_t) / max(0.08 * boil_t, 10.0),
            0.0,
            1.0
          );
          let q_boil = 0.15 * q_chf * superheat_ratio * superheat_ratio * superheat_ratio;
          let h_boil = q_boil / max(face_wall_temp - self_temperature, 1.0);
          wall_conductance = max(wall_conductance, h_boil * wall_parcel_edge_m * wall_parcel_edge_m);
        }
      }
    }
    let wall_energy_j = wall_conductance * (face_wall_temp - self_temperature) * thermal_params.dt_s;
    if (!ss_exact_near_finite(wall_energy_j) || wall_energy_j == 0.0) { continue; }
    // Place the nucleated phase inside the boundary layer rather than on/past
    // the solid wall plane (distance * 1.0 can round outside [0, box]).
    let face_offset_m = outward_normal * clamp(distance * 0.75, 0.0, 0.4 * wall_parcel_edge_m);
    if (wall_energy_j > 0.0 && (target_phases & 0xffu) != 0u) {
      let front_temperature = thermal_derived_value(self_index, 10u);
      if (front_temperature > self_temperature && front_temperature < face_wall_temp) {
        let bulk_energy_j = wall_conductance * (front_temperature - self_temperature) * thermal_params.dt_s;
        if (wall_energy_j > bulk_energy_j) {
          let excess_j = wall_energy_j - bulk_energy_j;
          thermal_interface_skin_upper_j = thermal_interface_skin_upper_j + excess_j;
          thermal_interface_skin_upper_face_jm = thermal_interface_skin_upper_face_jm + face_offset_m * excess_j;
        }
      }
    } else if (wall_energy_j < 0.0 && ((target_phases >> 8u) & 0xffu) != 0u) {
      let front_temperature = thermal_derived_value(self_index, 12u);
      if (front_temperature < self_temperature && front_temperature > face_wall_temp) {
        let bulk_energy_j = wall_conductance * (front_temperature - self_temperature) * thermal_params.dt_s;
        if (wall_energy_j < bulk_energy_j) {
          let excess_j = wall_energy_j - bulk_energy_j;
          thermal_interface_skin_lower_j = thermal_interface_skin_lower_j + excess_j;
          thermal_interface_skin_lower_face_jm = thermal_interface_skin_lower_face_jm + face_offset_m * excess_j;
        }
      }
    }
  }
}

// One row per traversed particle. The dominant direction wins; the other
// direction's latent share stays in the bulk, which the canonical apply has
// already received in full, so energy is conserved either way.
fn thermal_interface_skin_publish(particle_index: u32, source_energy: f32) {
  let row = THERMAL_DERIVED_HEADER_WORDS
    + particle_index * THERMAL_DERIVED_ROW_WORDS;
  let upper = thermal_interface_skin_upper_j;
  let lower = thermal_interface_skin_lower_j;
  let target_phases = thermal_derived_word(particle_index, 14u);
  var energy_j = 0.0;
  var target_energy = 0.0;
  var front_temperature = 0.0;
  var target_phase = 0u;
  var face_offset_m = vec3<f32>(0.0);
  if (upper > 0.0 && upper >= -lower) {
    energy_j = upper;
    face_offset_m = thermal_interface_skin_upper_face_jm / upper;
    target_energy = thermal_derived_value(particle_index, 11u);
    front_temperature = thermal_derived_value(particle_index, 10u);
    target_phase = target_phases & 0xffu;
  } else if (lower < 0.0) {
    energy_j = lower;
    face_offset_m = thermal_interface_skin_lower_face_jm / lower;
    target_energy = thermal_derived_value(particle_index, 13u);
    front_temperature = thermal_derived_value(particle_index, 12u);
    target_phase = (target_phases >> 8u) & 0xffu;
  }
  let epoch = thermal_params.interface_front_epoch;
  if (
    epoch == 0u
    || epoch >= ${SCHROEDER_SPATIAL_THERMAL_INTERFACE_FRONT_EPOCH_LIMIT}u
    || target_phase == 0u || target_phase > 4u
    || energy_j == 0.0
    || !ss_exact_near_finite(energy_j)
    || !ss_exact_near_finite(source_energy)
    || !ss_exact_near_finite(target_energy)
    || !(front_temperature > 0.0)
    || !ss_exact_near_finite(face_offset_m.x)
    || !ss_exact_near_finite(face_offset_m.y)
    || !ss_exact_near_finite(face_offset_m.z)
  ) {
    atomicStore(&thermal_derived[row + 19u], 0u);
    return;
  }
  atomicStore(&thermal_derived[row + 20u], bitcast<u32>(face_offset_m.x));
  atomicStore(&thermal_derived[row + 21u], bitcast<u32>(face_offset_m.y));
  atomicStore(&thermal_derived[row + 22u], bitcast<u32>(face_offset_m.z));
  atomicStore(&thermal_derived[row + 15u], bitcast<u32>(energy_j));
  atomicStore(&thermal_derived[row + 16u], bitcast<u32>(source_energy));
  atomicStore(&thermal_derived[row + 17u], bitcast<u32>(target_energy));
  atomicStore(&thermal_derived[row + 18u], bitcast<u32>(front_temperature));
  atomicStore(&thermal_derived[row + 19u], (epoch << 3u) | target_phase);
}

fn thermal_visit_fused_pair_cached(
  budget_mode: bool,
  self_index: u32,
  other_index: u32,
  self_position: vec3<f32>,
  self_mass: f32,
  self_temperature: f32,
  self_temperature_slope: f32,
  self_radius_m: f32,
  self_emissivity: f32,
  self_gain_scale: f32,
  self_loss_scale: f32,
  requested_gain_j: ptr<function, f32>,
  requested_loss_j: ptr<function, f32>,
  conduction_specific_energy_delta: ptr<function, f32>,
  radiation_specific_energy_delta: ptr<function, f32>,
  neighbor_min_temperature: ptr<function, f32>,
  neighbor_max_temperature: ptr<function, f32>,
  conduction_candidate_visit_count: ptr<function, u32>,
  radiation_candidate_visit_count: ptr<function, u32>,
  conduction_mask_hit_count: ptr<function, u32>,
  radiation_mask_hit_count: ptr<function, u32>,
  local_count_overflow: ptr<function, bool>,
  mechanical_interface_cache: ThermalMechanicalInterfaceLookup
) -> ThermalPairVisitOutcome {
  // Keep self out of the terminal skipped-member count: the law returns
  // before it increments either candidate counter, whereas every other
  // no-op candidate is represented by exactly one terminal count.
  if (other_index == self_index) {
    return thermal_pair_visit_outcome(
      THERMAL_PAIR_VISIT_OUTCOME_SELF,
      thermal_mechanical_interface_miss()
    );
  }
  // Exact traversal validates its peer before calling here. Preserve a raw
  // replay for a defensive out-of-range call rather than coalescing a state
  // that could otherwise turn a malformed receipt into a sealed one.
  if (other_index >= thermal_params.particle_count) {
    return thermal_pair_visit_outcome(
      THERMAL_PAIR_VISIT_OUTCOME_REPLAY,
      thermal_mechanical_interface_unproven()
    );
  }
  let conduction_count_ready = thermal_increment_local(
    conduction_candidate_visit_count
  );
  let radiation_count_ready = thermal_increment_local(
    radiation_candidate_visit_count
  );
  if (!conduction_count_ready || !radiation_count_ready) {
    *local_count_overflow = true;
    return thermal_pair_visit_outcome(
      THERMAL_PAIR_VISIT_OUTCOME_REPLAY,
      thermal_mechanical_interface_unproven()
    );
  }
  let other_pos_mass = source_state[other_index * 2u];
  if (
    other_pos_mass.w <= 0.0
    || thermal_source_dormant(other_index)
    || thermal_source_dormant(self_index)
  ) {
    return thermal_pair_visit_outcome(
      THERMAL_PAIR_VISIT_OUTCOME_NO_REPLAY,
      thermal_mechanical_interface_unproven()
    );
  }
  let other_temperature = thermal_derived_value(other_index, 0u);
  let other_temperature_slope = thermal_derived_value(other_index, 1u);
  let other_radius_m = thermal_derived_value(other_index, 2u);
  let pair_radii_m = self_radius_m + other_radius_m;
  let pair_delta_m = self_position - other_pos_mass.xyz;
  let distance_squared_m2 = dot(pair_delta_m, pair_delta_m);
  let conduction_support_m = max(
    2.0 * thermal_params.smoothing_length_m,
    pair_radii_m
  );
  let radiation_support_m = thermal_params.radiation_pair_range_radii
    * pair_radii_m;
  // Preserve malformed/non-finite paths as raw peers. They are rare and the
  // direct law's result is the authority; only the ordinary finite no-op
  // paths below may be terminal-accounted by the bounded CSR receipt.
  if (!ss_exact_near_finite(distance_squared_m2)) {
    return thermal_pair_visit_outcome(
      THERMAL_PAIR_VISIT_OUTCOME_REPLAY,
      thermal_mechanical_interface_unproven()
    );
  }
  // Preserve the original sqrt comparisons near either support boundary, but
  // reject the overwhelmingly common distant candidate with a conservative
  // squared shell. The margin dominates f32 multiply/rounding error, so a pair
  // that either original support test could admit always reaches that test.
  let maximum_support_m = max(conduction_support_m, radiation_support_m);
  let maximum_support_squared_m2 = maximum_support_m * maximum_support_m;
  if (
    ss_exact_near_finite(maximum_support_squared_m2)
    && distance_squared_m2
      > maximum_support_squared_m2 * 1.000003814697265625
  ) {
    return thermal_pair_visit_outcome(
      THERMAL_PAIR_VISIT_OUTCOME_NO_REPLAY,
      thermal_mechanical_interface_unproven()
    );
  }
  // The retained mechanical receipt and conductivity sidecar both carry
  // relatively expensive authenticated headers.  A candidate outside both
  // thermal supports cannot observe either value, so reject that overwhelmingly
  // common case before walking a mechanical CSR row or revalidating the
  // conductivity header.  This only changes the order of pure reads; the
  // support-boundary path below remains bit-for-bit identical.
  let material_or_phase_interface =
    thermal_derived_word(self_index, 8u)
      != thermal_derived_word(other_index, 8u)
    || thermal_derived_word(self_index, 9u)
      != thermal_derived_word(other_index, 9u);
  var mechanical_interface = mechanical_interface_cache;
  if (
    mechanical_interface.cache_state
      == THERMAL_MECHANICAL_INTERFACE_CACHE_UNPROVEN
  ) {
    mechanical_interface = thermal_mechanical_interface_lookup(
      self_index,
      other_index
    );
  }
  // Interpenetrating gases mix rather than meet at a face. Two gas carriers
  // (phase id >= 3, gas or plasma) are never a finite-volume material
  // interface: gases have no mechanical contact receipt, so that face area is
  // zero and co-located air and water-vapor rows of one parcel never
  // conducted (vapor absorbing the iron's infrared ran to its caloric limit
  // beside 293 K air). Their conduction path is the distance between their
  // centres, floored at the molecular mean free path (~0.1 um at 1 atm), and
  // the pair clamp bounds the exchange at equalization.
  let both_gas = thermal_derived_word(self_index, 9u) >= 3u
    && thermal_derived_word(other_index, 9u) >= 3u;
  let interface_pair =
    thermal_params.mechanical_interface_receipt_required != 0u
    && thermal_mechanical_interface_receipt_pair_admitted()
    && !both_gas
    && (
      material_or_phase_interface
      || mechanical_interface.classified != 0u
    );
  let self_thermal_conductivity_w_per_mk =
    thermal_particle_conductivity_w_per_mk(self_index);
  let other_thermal_conductivity_w_per_mk =
    thermal_particle_conductivity_w_per_mk(other_index);
  let distance_m = sqrt(max(distance_squared_m2, 0.0));
  let sphere_contact_geometry = thermal_conductive_sphere_contact_geometry(
    self_radius_m,
    other_radius_m,
    distance_m
  );
  let interface_contact_geometry =
    thermal_finite_volume_interface_contact_geometry(
      self_radius_m,
      other_radius_m,
      mechanical_interface.effective_face_area_m2
    );
  let self_is_gas = thermal_derived_word(self_index, 9u) >= 3u;
  let other_is_gas = thermal_derived_word(other_index, 9u) >= 3u;
  let either_gas = self_is_gas || other_is_gas;
  let one_gas = either_gas && !both_gas;
  let gas_pair_temp_k = select(other_temperature, self_temperature, self_is_gas);
  let cond_pair_temp_k = select(self_temperature, other_temperature, self_is_gas);
  let hot_condensed_film = one_gas && (cond_pair_temp_k > gas_pair_temp_k);
  let min_pair_radius_m = min(self_radius_m, other_radius_m);
  let max_pair_radius_m = max(self_radius_m, other_radius_m);
  let submerged_condensed = !either_gas
    && min_pair_radius_m > 0.0
    && (distance_m + min_pair_radius_m < max_pair_radius_m);
  let gas_film_volume_fraction = clamp(
    (min_pair_radius_m * min_pair_radius_m * min_pair_radius_m)
      / max(max_pair_radius_m * max_pair_radius_m * max_pair_radius_m, 1.0e-30),
    0.0,
    1.0
  );
  let submerged_laplace_area_m2 =
    4.0 * 3.14159265359 * min_pair_radius_m * min_pair_radius_m;
  let effective_sphere_area_m2 = select(
    select(
      sphere_contact_geometry.x,
      submerged_laplace_area_m2,
      submerged_condensed
    ),
    sphere_contact_geometry.x * gas_film_volume_fraction,
    hot_condensed_film
  );
  let effective_sphere_path_m = select(
    select(
      sphere_contact_geometry.y,
      min_pair_radius_m,
      submerged_condensed
    ),
    max(sphere_contact_geometry.y, max_pair_radius_m),
    hot_condensed_film
  );
  let use_finite_volume_face = interface_pair
    && !one_gas
    && !submerged_condensed;
  let contact_area_m2 = select(
    effective_sphere_area_m2,
    interface_contact_geometry.x,
    use_finite_volume_face
  );
  let conduction_path_m = select(
    select(
      effective_sphere_path_m,
      max(distance_m, 1.0e-7),
      both_gas
    ),
    interface_contact_geometry.y,
    use_finite_volume_face
  );
  let conduction_hit = contact_area_m2 > 0.0
    && conduction_path_m > 0.0
    && self_thermal_conductivity_w_per_mk > 0.0
    && other_thermal_conductivity_w_per_mk > 0.0;
  let radiation_hit = distance_m < radiation_support_m;
  if (!conduction_hit && !radiation_hit) {
    return thermal_pair_visit_outcome(
      THERMAL_PAIR_VISIT_OUTCOME_NO_REPLAY,
      mechanical_interface
    );
  }
  *neighbor_min_temperature = min(*neighbor_min_temperature, other_temperature);
  *neighbor_max_temperature = max(*neighbor_max_temperature, other_temperature);
  var conduction_energy_j = 0.0;
  var radiation_energy_j = 0.0;
  if (conduction_hit) {
    var pair_conductance_w_per_k = 0.0;
    if (interface_pair) {
      let interface_resistance_k_per_w =
        interface_contact_geometry.z
          / (
            self_thermal_conductivity_w_per_mk
            * contact_area_m2
          )
        + interface_contact_geometry.w
          / (
            other_thermal_conductivity_w_per_mk
            * contact_area_m2
          );
      if (use_finite_volume_face && interface_resistance_k_per_w > 0.0) {
        pair_conductance_w_per_k =
          1.0 / interface_resistance_k_per_w;
      }
    } else {
      let pair_thermal_conductivity_w_per_mk =
        thermal_harmonic_mean_positive(
          self_thermal_conductivity_w_per_mk,
          other_thermal_conductivity_w_per_mk
        );
      pair_conductance_w_per_k =
        pair_thermal_conductivity_w_per_mk
          * contact_area_m2 / conduction_path_m;
    }
    if (interface_pair && !use_finite_volume_face) {
      let fallback_k_sum =
        self_thermal_conductivity_w_per_mk + other_thermal_conductivity_w_per_mk;
      if (fallback_k_sum > 0.0) {
        pair_conductance_w_per_k = (
          2.0
          * (self_thermal_conductivity_w_per_mk * other_thermal_conductivity_w_per_mk)
          / fallback_k_sum
        ) * contact_area_m2 / conduction_path_m;
      }
    }
    if (
      !ss_exact_near_finite(pair_conductance_w_per_k)
      || pair_conductance_w_per_k < 0.0
    ) {
      return thermal_pair_visit_outcome(
        THERMAL_PAIR_VISIT_OUTCOME_REPLAY,
        mechanical_interface
      );
    }
    let raw_energy_j = pair_conductance_w_per_k
      * (other_temperature - self_temperature) * thermal_params.dt_s;
    conduction_energy_j = thermal_clamp_pair_energy(
      raw_energy_j,
      self_temperature,
      other_temperature,
      self_temperature_slope,
      other_temperature_slope,
      self_mass,
      other_pos_mass.w
    );
    if (!thermal_increment_local(conduction_mask_hit_count)) {
      *local_count_overflow = true;
    }
  }
  if (radiation_hit) {
    if (!thermal_increment_local(radiation_mask_hit_count)) {
      *local_count_overflow = true;
    }
  }
  if (radiation_hit && self_emissivity > 0.0 && !radiation_source_dormant(self_index)) {
    let other_emissivity = thermal_derived_value(other_index, 3u);
    if (other_emissivity > 0.0 && !radiation_source_dormant(other_index)) {
      let view_area_m2 = thermal_radiative_view_area_m2(
        self_radius_m,
        other_radius_m,
        distance_m
      );
      let raw_energy_j = self_emissivity * other_emissivity
        * thermal_params.stefan_boltzmann_w_per_m2_k4
        * (thermal_pow4(other_temperature) - thermal_pow4(self_temperature))
        * view_area_m2 * thermal_params.dt_s;
      radiation_energy_j = thermal_clamp_pair_energy(
        raw_energy_j,
        self_temperature,
        other_temperature,
        self_temperature_slope,
        other_temperature_slope,
        self_mass,
        other_pos_mass.w
      );
    }
  }
  if (budget_mode) {
    *requested_gain_j = *requested_gain_j
      + max(conduction_energy_j, 0.0) + max(radiation_energy_j, 0.0);
    *requested_loss_j = *requested_loss_j
      + max(-conduction_energy_j, 0.0) + max(-radiation_energy_j, 0.0);
    return thermal_pair_visit_outcome(
      THERMAL_PAIR_VISIT_OUTCOME_REPLAY,
      mechanical_interface
    );
  }
  let other_gain_scale = thermal_derived_value(other_index, 4u);
  let other_loss_scale = thermal_derived_value(other_index, 5u);
  if (
    !ss_exact_near_finite(other_gain_scale)
    || !ss_exact_near_finite(other_loss_scale)
    || other_gain_scale < 0.0 || other_gain_scale > 1.0
    || other_loss_scale < 0.0 || other_loss_scale > 1.0
  ) {
    *local_count_overflow = true;
    return thermal_pair_visit_outcome(
      THERMAL_PAIR_VISIT_OUTCOME_REPLAY,
      mechanical_interface
    );
  }
  if (conduction_energy_j > 0.0) {
    conduction_energy_j = conduction_energy_j
      * min(self_gain_scale, other_loss_scale);
  } else if (conduction_energy_j < 0.0) {
    conduction_energy_j = conduction_energy_j
      * min(self_loss_scale, other_gain_scale);
  }
  if (radiation_energy_j > 0.0) {
    radiation_energy_j = radiation_energy_j
      * min(self_gain_scale, other_loss_scale);
  } else if (radiation_energy_j < 0.0) {
    radiation_energy_j = radiation_energy_j
      * min(self_loss_scale, other_gain_scale);
  }
  let skin_interface_pair = !either_gas && (
    use_finite_volume_face
    || (
      (
        thermal_params.mechanical_interface_receipt_required == 0u
        || thermal_mechanical_interface_receipt_pair_pass_cap_fallback()
        || submerged_condensed
      )
      && material_or_phase_interface
    )
  );
  if (
    !budget_mode
    && conduction_hit
    && skin_interface_pair
    && conduction_energy_j != 0.0
  ) {
    let skin_self_half_m = select(
      min(0.5 * conduction_path_m, self_radius_m),
      interface_contact_geometry.z,
      use_finite_volume_face
    );
    let skin_other_half_m = select(
      min(0.5 * conduction_path_m, other_radius_m),
      interface_contact_geometry.w,
      use_finite_volume_face
    );
    thermal_interface_skin_accumulate(
      self_index,
      other_pos_mass.xyz - self_position,
      self_temperature,
      other_temperature,
      self_thermal_conductivity_w_per_mk,
      other_thermal_conductivity_w_per_mk,
      contact_area_m2,
      skin_self_half_m,
      skin_other_half_m,
      conduction_energy_j
    );
  }
  *conduction_specific_energy_delta = *conduction_specific_energy_delta
    + conduction_energy_j / self_mass;
  *radiation_specific_energy_delta = *radiation_specific_energy_delta
    + radiation_energy_j / self_mass;
  return thermal_pair_visit_outcome(
    THERMAL_PAIR_VISIT_OUTCOME_REPLAY,
    mechanical_interface
  );
}

// Classic/bin traversals and exact-directory fallbacks retain the original
// call contract. Only the thermal CSR capture/replay path passes an explicit
// mechanical-interface cache into the shared pair-law core.
fn thermal_visit_fused_pair(
  budget_mode: bool,
  self_index: u32,
  other_index: u32,
  self_position: vec3<f32>,
  self_mass: f32,
  self_temperature: f32,
  self_temperature_slope: f32,
  self_radius_m: f32,
  self_emissivity: f32,
  self_gain_scale: f32,
  self_loss_scale: f32,
  requested_gain_j: ptr<function, f32>,
  requested_loss_j: ptr<function, f32>,
  conduction_specific_energy_delta: ptr<function, f32>,
  radiation_specific_energy_delta: ptr<function, f32>,
  neighbor_min_temperature: ptr<function, f32>,
  neighbor_max_temperature: ptr<function, f32>,
  conduction_candidate_visit_count: ptr<function, u32>,
  radiation_candidate_visit_count: ptr<function, u32>,
  conduction_mask_hit_count: ptr<function, u32>,
  radiation_mask_hit_count: ptr<function, u32>,
  local_count_overflow: ptr<function, bool>
) -> u32 {
  return thermal_visit_fused_pair_cached(
    budget_mode,
    self_index,
    other_index,
    self_position,
    self_mass,
    self_temperature,
    self_temperature_slope,
    self_radius_m,
    self_emissivity,
    self_gain_scale,
    self_loss_scale,
    requested_gain_j,
    requested_loss_j,
    conduction_specific_energy_delta,
    radiation_specific_energy_delta,
    neighbor_min_temperature,
    neighbor_max_temperature,
    conduction_candidate_visit_count,
    radiation_candidate_visit_count,
    conduction_mask_hit_count,
    radiation_mask_hit_count,
    local_count_overflow,
    thermal_mechanical_interface_unproven()
  ).outcome;
}

${thermalCandidateCsrHelpersWgsl}

fn thermal_traverse_particle(
  particle_index: u32,
  budget_mode: bool,
  lookup_mode: u32,
  active_rank_prevalidated: bool
) {
  thermal_evidence_add(0u, 1u, true);
  thermal_evidence_add(0u, 1u, false);
  let exact_near_lookup = lookup_mode == 0u;
  let binned_lookup = lookup_mode == 1u && thermal_params.lookup_mode == 1u;
  var conduction_admitted = binned_lookup || (
    exact_near_lookup
    && conduction_expectation.support_profile_id
      == thermal_params.conduction_support_profile_id
    && ss_exact_near_directory_admitted(conduction_expectation)
  );
  var radiation_admitted = binned_lookup || (
    exact_near_lookup
    && radiation_expectation.support_profile_id
      == thermal_params.radiation_support_profile_id
    && ss_exact_near_directory_admitted(radiation_expectation)
  );
  let active_projection_admitted = !exact_near_lookup
    || thermal_active_member_projection_admitted();
  conduction_admitted = conduction_admitted && active_projection_admitted;
  radiation_admitted = radiation_admitted && active_projection_admitted;
${thermalCandidateCsrAdmissionWgsl}
  if (!conduction_admitted) { thermal_evidence_add(2u, 1u, true); }
  if (!radiation_admitted) { thermal_evidence_add(2u, 1u, false); }
  if (!conduction_admitted || !radiation_admitted) {
    thermal_mark_invalid(true);
    thermal_mark_invalid(false);
    return;
  }
  if (
    thermal_params.mechanical_interface_receipt_required != 0u
    && !thermal_mechanical_interface_receipt_admitted()
    && !thermal_mechanical_interface_receipt_pass_cap_fallback()
  ) {
    thermal_evidence_add(5u, 1u, true);
    thermal_evidence_add(5u, 1u, false);
    thermal_mark_invalid(true);
    thermal_mark_invalid(false);
    return;
  }
  let use_prevalidated_active_rank = active_rank_prevalidated
    && thermal_params.active_member_projection_enabled
      == THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_ACTIVE_RANK;
  if (atomicLoad(&thermal_derived[1u]) != 0u) {
    thermal_evidence_add(5u, 1u, true);
    thermal_evidence_add(5u, 1u, false);
    thermal_mark_invalid(true);
    thermal_mark_invalid(false);
    return;
  }
  thermal_evidence_add(1u, 1u, true);
  thermal_evidence_add(1u, 1u, false);
  let self_pos_mass = source_state[particle_index * 2u];
  let self_vel_u = source_state[particle_index * 2u + 1u];
  let self_temperature = thermal_derived_value(particle_index, 0u);
  let row_offset = THERMAL_PROPOSAL_HEADER_WORDS
    + particle_index * THERMAL_PROPOSAL_ROW_WORDS;
  let derived_row_offset = THERMAL_DERIVED_HEADER_WORDS
    + particle_index * THERMAL_DERIVED_ROW_WORDS;
  if (self_pos_mass.w <= 0.0) {
    if (budget_mode) {
      atomicStore(&thermal_derived[derived_row_offset + 4u], 0u);
      atomicStore(&thermal_derived[derived_row_offset + 5u], 0u);
      atomicStore(&thermal_derived[derived_row_offset + 6u], 0u);
      atomicStore(&thermal_derived[derived_row_offset + 7u], 0u);
    } else {
      thermal_publish_proposal_row(row_offset, vec4<f32>(0.0));
    }
    return;
  }
  let self_mass = max(self_pos_mass.w, 1.0e-30);
  let self_temperature_slope = thermal_derived_value(particle_index, 1u);
  let self_radius_m = thermal_derived_value(particle_index, 2u);
  let self_emissivity = thermal_derived_value(particle_index, 3u);
  var self_gain_scale = 1.0;
  var self_loss_scale = 1.0;
  if (!budget_mode) {
    self_gain_scale = thermal_derived_value(particle_index, 4u);
    self_loss_scale = thermal_derived_value(particle_index, 5u);
    if (
      !ss_exact_near_finite(self_gain_scale)
      || !ss_exact_near_finite(self_loss_scale)
      || self_gain_scale < 0.0 || self_gain_scale > 1.0
      || self_loss_scale < 0.0 || self_loss_scale > 1.0
    ) {
      thermal_evidence_add(7u, 1u, true);
      thermal_evidence_add(7u, 1u, false);
      thermal_mark_invalid(true);
      thermal_mark_invalid(false);
      return;
    }
  }
  thermal_interface_skin_upper_j = 0.0;
  thermal_interface_skin_lower_j = 0.0;
  thermal_interface_skin_upper_face_jm = vec3<f32>(0.0);
  thermal_interface_skin_lower_face_jm = vec3<f32>(0.0);
  let global_max_temperature_bits = atomicLoad(&thermal_derived[2u]);
  let global_min_temperature_bits = ~atomicLoad(&thermal_derived[3u]);
  if (global_max_temperature_bits == global_min_temperature_bits) {
    if (budget_mode) {
      atomicStore(&thermal_derived[derived_row_offset + 4u], 0u);
      atomicStore(&thermal_derived[derived_row_offset + 5u], 0u);
      atomicStore(&thermal_derived[derived_row_offset + 6u], global_min_temperature_bits);
      atomicStore(&thermal_derived[derived_row_offset + 7u], global_max_temperature_bits);
    } else {
      thermal_publish_proposal_row(
        row_offset,
        vec4<f32>(
          0.0,
          0.0,
          bitcast<f32>(atomicLoad(&thermal_derived[derived_row_offset + 6u])),
          bitcast<f32>(atomicLoad(&thermal_derived[derived_row_offset + 7u]))
        )
      );
      thermal_interface_skin_accumulate_walls(
        particle_index,
        self_pos_mass.xyz,
        self_temperature,
        self_radius_m
      );
      thermal_interface_skin_publish(particle_index, self_vel_u.w);
    }
    return;
  }
  if (thermal_source_dormant(particle_index)) {
    // A dormant source moves no pair energy: it records its own temperature
    // as its band (an isolated source's budget) and publishes a zero row.
    if (budget_mode) {
      let dormant_temperature_bits = bitcast<u32>(self_temperature);
      atomicStore(&thermal_derived[derived_row_offset + 4u], 0u);
      atomicStore(&thermal_derived[derived_row_offset + 5u], 0u);
      atomicStore(&thermal_derived[derived_row_offset + 6u], dormant_temperature_bits);
      atomicStore(&thermal_derived[derived_row_offset + 7u], dormant_temperature_bits);
    } else {
${thermalCandidateCsrDormantRouteWgsl}
      let dormant_energy_lo = thermal_derived_value(particle_index, 6u);
      let dormant_energy_hi = thermal_derived_value(particle_index, 7u);
      thermal_publish_proposal_row(
        row_offset,
        vec4<f32>(0.0, 0.0, dormant_energy_lo, dormant_energy_hi)
      );
      thermal_interface_skin_accumulate_walls(
        particle_index,
        self_pos_mass.xyz,
        self_temperature,
        self_radius_m
      );
      thermal_interface_skin_publish(particle_index, self_vel_u.w);
    }
    return;
  }
  let global_max_radius_m = bitcast<f32>(atomicLoad(&thermal_derived[0u]));
  let conduction_query_radius_m = max(
    2.0 * thermal_params.smoothing_length_m,
    self_radius_m + global_max_radius_m
  );
  let radiation_query_radius_m = thermal_params.radiation_pair_range_radii
    * (self_radius_m + global_max_radius_m);
  let query_radius_m = max(conduction_query_radius_m, radiation_query_radius_m);
  let max_position_displacement_m = bitcast<f32>(
    atomicLoad(&thermal_derived[4u])
  );
  let directory_query_radius_m = query_radius_m
    + 2.0 * max_position_displacement_m;
  if (
    !ss_exact_near_finite(query_radius_m)
    || query_radius_m <= 0.0
    || !ss_exact_near_finite(max_position_displacement_m)
    || max_position_displacement_m < 0.0
    || !ss_exact_near_finite(directory_query_radius_m)
  ) {
    thermal_evidence_add(5u, 1u, true);
    thermal_evidence_add(5u, 1u, false);
    thermal_mark_invalid(true);
    thermal_mark_invalid(false);
    return;
  }
  var conduction_specific_energy_delta = 0.0;
  var radiation_specific_energy_delta = 0.0;
  var requested_gain_j = 0.0;
  var requested_loss_j = 0.0;
  var neighbor_min_temperature = self_temperature;
  var neighbor_max_temperature = self_temperature;
  var conduction_candidate_visit_count = 0u;
  var radiation_candidate_visit_count = 0u;
  var conduction_mask_hit_count = 0u;
  var radiation_mask_hit_count = 0u;
  var local_count_overflow = false;
  var malformed = false;
  thermal_interface_skin_upper_j = 0.0;
  thermal_interface_skin_lower_j = 0.0;
  thermal_interface_skin_upper_face_jm = vec3<f32>(0.0);
  thermal_interface_skin_lower_face_jm = vec3<f32>(0.0);
${thermalCandidateCsrTraversalPreludeWgsl}
${thermalCandidateCsrRoutePreludeWgsl}
  if (binned_lookup) {
    let bins_length = arrayLength(&spatial_directory);
    let total_cells = thermal_params.bin_cell_count;
    let bin_capacity = thermal_params.bin_capacity;
    let dimensions_ready = thermal_params.bin_nx > 0u
      && thermal_params.bin_ny > 0u
      && thermal_params.bin_nz > 0u
      && thermal_params.bin_nx <= 0xffffffffu / thermal_params.bin_ny
      && thermal_params.bin_nx * thermal_params.bin_ny
        <= 0xffffffffu / thermal_params.bin_nz
      && thermal_params.bin_nx * thermal_params.bin_ny
        * thermal_params.bin_nz == total_cells;
    let storage_ready = dimensions_ready
      && total_cells > 0u
      && bin_capacity > 0u
      && total_cells <= bins_length
      && bin_capacity <= (bins_length - total_cells) / total_cells;
    let raw_scan_radius = ceil(
      query_radius_m / max(thermal_params.bin_cell_size_m, 1.0e-9)
    );
    var use_exhaustive_fallback = !storage_ready
      || !ss_exact_near_finite(thermal_params.bin_cell_size_m)
      || thermal_params.bin_cell_size_m <= 0.0
      || !ss_exact_near_finite(raw_scan_radius)
      || raw_scan_radius < 0.0
      || raw_scan_radius > f32(thermal_params.max_bin_scan_radius_cells);
    var scan_radius = 0i;
    var center = vec3<i32>(0i);
    if (!use_exhaustive_fallback) {
      scan_radius = i32(raw_scan_radius);
      let inv_cell = 1.0 / thermal_params.bin_cell_size_m;
      center = vec3<i32>(
        i32(clamp(
          u32(max(self_pos_mass.x, 0.0) * inv_cell),
          0u,
          thermal_params.bin_nx - 1u
        )),
        i32(clamp(
          u32(max(self_pos_mass.y, 0.0) * inv_cell),
          0u,
          thermal_params.bin_ny - 1u
        )),
        i32(clamp(
          u32(max(self_pos_mass.z, 0.0) * inv_cell),
          0u,
          thermal_params.bin_nz - 1u
        ))
      );
      // Preflight every candidate cell before accumulating pair budgets. If
      // any fixed-capacity cell overflowed, restarting this particle with the
      // deterministic exhaustive enumerator avoids a partial/double gather.
      for (var oz = -scan_radius; oz <= scan_radius; oz = oz + 1i) {
        let nz = center.z + oz;
        if (nz < 0i || nz >= i32(thermal_params.bin_nz)) { continue; }
        for (var oy = -scan_radius; oy <= scan_radius; oy = oy + 1i) {
          let ny = center.y + oy;
          if (ny < 0i || ny >= i32(thermal_params.bin_ny)) { continue; }
          for (var ox = -scan_radius; ox <= scan_radius; ox = ox + 1i) {
            let nx = center.x + ox;
            if (nx < 0i || nx >= i32(thermal_params.bin_nx)) { continue; }
            let cell = (u32(nz) * thermal_params.bin_ny + u32(ny))
              * thermal_params.bin_nx + u32(nx);
            if (spatial_directory[cell] > bin_capacity) {
              use_exhaustive_fallback = true;
            }
          }
        }
      }
    }
    if (use_exhaustive_fallback) {
      // Evidence word 15 counts particle-pass fallbacks. It stays resident so
      // the hot path remains readback-free while diagnostics can sample it.
      thermal_evidence_add(15u, 1u, true);
      thermal_evidence_add(15u, 1u, false);
      for (
        var other_index = 0u;
        other_index < thermal_params.particle_count;
        other_index = other_index + 1u
      ) {
        thermal_visit_fused_pair(
          budget_mode,
          particle_index,
          other_index,
          self_pos_mass.xyz,
          self_mass,
          self_temperature,
          self_temperature_slope,
          self_radius_m,
          self_emissivity,
          self_gain_scale,
          self_loss_scale,
          &requested_gain_j,
          &requested_loss_j,
          &conduction_specific_energy_delta,
          &radiation_specific_energy_delta,
          &neighbor_min_temperature,
          &neighbor_max_temperature,
          &conduction_candidate_visit_count,
          &radiation_candidate_visit_count,
          &conduction_mask_hit_count,
          &radiation_mask_hit_count,
          &local_count_overflow
        );
      }
    } else {
      for (var oz = -scan_radius; oz <= scan_radius; oz = oz + 1i) {
        let nz = center.z + oz;
        if (nz < 0i || nz >= i32(thermal_params.bin_nz)) { continue; }
        for (var oy = -scan_radius; oy <= scan_radius; oy = oy + 1i) {
          let ny = center.y + oy;
          if (ny < 0i || ny >= i32(thermal_params.bin_ny)) { continue; }
          for (var ox = -scan_radius; ox <= scan_radius; ox = ox + 1i) {
            let nx = center.x + ox;
            if (nx < 0i || nx >= i32(thermal_params.bin_nx)) { continue; }
            let cell = (u32(nz) * thermal_params.bin_ny + u32(ny))
              * thermal_params.bin_nx + u32(nx);
            let admitted_count = min(spatial_directory[cell], bin_capacity);
            for (var slot = 0u; slot < admitted_count; slot = slot + 1u) {
              let other_index = spatial_directory[
                total_cells + cell * bin_capacity + slot
              ];
              thermal_visit_fused_pair(
                budget_mode,
                particle_index,
                other_index,
                self_pos_mass.xyz,
                self_mass,
                self_temperature,
                self_temperature_slope,
                self_radius_m,
                self_emissivity,
                self_gain_scale,
                self_loss_scale,
                &requested_gain_j,
                &requested_loss_j,
                &conduction_specific_energy_delta,
                &radiation_specific_energy_delta,
                &neighbor_min_temperature,
                &neighbor_max_temperature,
                &conduction_candidate_visit_count,
                &radiation_candidate_visit_count,
                &conduction_mask_hit_count,
                &radiation_mask_hit_count,
                &local_count_overflow
              );
            }
          }
        }
      }
    }
  } else {
${thermalCandidateCsrExactTraversalPrefixWgsl}  if (
    thermal_params.active_member_projection_enabled
      == THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_ACTIVE_SOURCE
  ) {
    // Directory-v2 already authenticates a dense active-ordinal map before
    // this pass. Stream that map directly and apply the exact pair predicate;
    // this is a complete active-source superset of the near directory and
    // avoids repeating three nested cell-key searches for every source.
    let active_source_count = atomicLoad(
      &thermal_derived[THERMAL_EXPECTED_ACTIVE_MEMBER_COUNT_WORD]
    );
    let active_to_physical_offset = spatial_aggregate_view[25u];
    if (
      active_to_physical_offset > arrayLength(&spatial_aggregate_view)
      || active_source_count
        > arrayLength(&spatial_aggregate_view) - active_to_physical_offset
    ) {
      malformed = true;
    }
    for (
      var active_ordinal = 0u;
      active_ordinal < active_source_count && !malformed;
      active_ordinal = active_ordinal + 1u
    ) {
      // The preceding ActiveSource preflight authenticated both maps for
      // every ordinal and sealed the projection admission. Reuse its dense
      // forward map here instead of repeating the inverse-map proof for every
      // pair in both law passes.
      let other_index = spatial_aggregate_view[
        active_to_physical_offset + active_ordinal
      ];
      if (other_index >= thermal_params.particle_count) {
        malformed = true;
        break;
      }
      let thermal_pair_visit = thermal_visit_fused_pair_cached(
        budget_mode,
        particle_index,
        other_index,
        self_pos_mass.xyz,
        self_mass,
        self_temperature,
        self_temperature_slope,
        self_radius_m,
        self_emissivity,
        self_gain_scale,
        self_loss_scale,
        &requested_gain_j,
        &requested_loss_j,
        &conduction_specific_energy_delta,
        &radiation_specific_energy_delta,
        &neighbor_min_temperature,
        &neighbor_max_temperature,
        &conduction_candidate_visit_count,
        &radiation_candidate_visit_count,
        &conduction_mask_hit_count,
        &radiation_mask_hit_count,
        &local_count_overflow,
        thermal_mechanical_interface_unproven()
      );
${thermalCandidateCsrCaptureCandidateWgsl}
    }
  } else {
  for (
    var level_ordinal = 0u;
    level_ordinal < conduction_expectation.level_count;
    level_ordinal = level_ordinal + 1u
  ) {
    if (!ss_exact_near_level_occupied(conduction_expectation, level_ordinal)) {
      continue;
    }
    let level = conduction_expectation.min_level + i32(level_ordinal);
    let spacing_m = conduction_expectation.base_grid_spacing_m * exp2(f32(level));
    if (!ss_exact_near_finite(spacing_m) || spacing_m <= 0.0) {
      malformed = true;
      break;
    }
    let directory_pos_mass = directory_position_state[particle_index * 2u];
    let center_cell = vec3<i32>(floor(directory_pos_mass.xyz / spacing_m));
    let radius_cells = max(
      0,
      i32(min(ceil(directory_query_radius_m / spacing_m) + 1.0, 2147483520.0))
    );
    let minimum_cell = vec3<i32>(
      ss_exact_near_saturating_sub_radius(center_cell.x, radius_cells),
      ss_exact_near_saturating_sub_radius(center_cell.y, radius_cells),
      ss_exact_near_saturating_sub_radius(center_cell.z, radius_cells)
    );
    let maximum_cell = vec3<i32>(
      ss_exact_near_saturating_add_radius(center_cell.x, radius_cells),
      ss_exact_near_saturating_add_radius(center_cell.y, radius_cells),
      ss_exact_near_saturating_add_radius(center_cell.z, radius_cells)
    );
    let level_order = ss_exact_near_signed_order_key(level);
    let minimum_order = vec3<u32>(
      ss_exact_near_signed_order_key(minimum_cell.x),
      ss_exact_near_signed_order_key(minimum_cell.y),
      ss_exact_near_signed_order_key(minimum_cell.z)
    );
    let maximum_order = vec3<u32>(
      ss_exact_near_signed_order_key(maximum_cell.x),
      ss_exact_near_signed_order_key(maximum_cell.y),
      ss_exact_near_signed_order_key(maximum_cell.z)
    );
    let level_begin = ss_exact_near_lower_bound_cell_key(
      conduction_expectation,
      conduction_expectation.chart_id,
      level_order,
      vec3<u32>(0u)
    );
    let level_end = ss_exact_near_upper_bound_cell_key(
      conduction_expectation,
      conduction_expectation.chart_id,
      level_order,
      vec3<u32>(0xffffffffu)
    );
    var x_cursor = ss_exact_near_lower_bound_cell_key_range(
      conduction_expectation,
      conduction_expectation.chart_id,
      level_order,
      vec3<u32>(minimum_order.x, 0u, 0u),
      level_begin,
      level_end
    );
    for (
      var x_iteration = 0u;
      x_iteration < conduction_expectation.source_count && x_cursor < level_end;
      x_iteration = x_iteration + 1u
    ) {
      let x_order = ss_exact_near_cell_key_word(conduction_expectation, x_cursor, 2u);
      if (x_order > maximum_order.x) {
        x_cursor = level_end;
        continue;
      }
      let x_end = ss_exact_near_upper_bound_cell_key_range(
        conduction_expectation,
        conduction_expectation.chart_id,
        level_order,
        vec3<u32>(x_order, 0xffffffffu, 0xffffffffu),
        x_cursor,
        level_end
      );
      if (x_end <= x_cursor) { malformed = true; break; }
      var y_cursor = ss_exact_near_lower_bound_cell_key_range(
        conduction_expectation,
        conduction_expectation.chart_id,
        level_order,
        vec3<u32>(x_order, minimum_order.y, 0u),
        x_cursor,
        x_end
      );
      for (
        var y_iteration = 0u;
        y_iteration < conduction_expectation.source_count && y_cursor < x_end;
        y_iteration = y_iteration + 1u
      ) {
        let y_order = ss_exact_near_cell_key_word(conduction_expectation, y_cursor, 3u);
        if (y_order > maximum_order.y) {
          y_cursor = x_end;
          continue;
        }
        let y_end = ss_exact_near_upper_bound_cell_key_range(
          conduction_expectation,
          conduction_expectation.chart_id,
          level_order,
          vec3<u32>(x_order, y_order, 0xffffffffu),
          y_cursor,
          x_end
        );
        if (y_end <= y_cursor) { malformed = true; break; }
        let z_begin = ss_exact_near_lower_bound_cell_key_range(
          conduction_expectation,
          conduction_expectation.chart_id,
          level_order,
          vec3<u32>(x_order, y_order, minimum_order.z),
          y_cursor,
          y_end
        );
        let z_end = ss_exact_near_upper_bound_cell_key_range(
          conduction_expectation,
          conduction_expectation.chart_id,
          level_order,
          vec3<u32>(x_order, y_order, maximum_order.z),
          z_begin,
          y_end
        );
        for (
          var cell_index = z_begin;
          cell_index < z_end;
          cell_index = cell_index + 1u
        ) {
          let member_range = ss_exact_near_cell_member_range(
            conduction_expectation,
            cell_index
          );
          if (member_range.admitted == 0u) { malformed = true; break; }
          let source_member_count = member_range.end - member_range.begin;
          var visited_member_count = source_member_count;
          var active_ordinal_begin = 0u;
          if (
            thermal_params.active_member_projection_enabled
              == THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_AGGREGATE
          ) {
            let record_base = THERMAL_AGGREGATE_HEADER_WORDS
              + cell_index * THERMAL_AGGREGATE_RECORD_WORDS;
            if (
              record_base + THERMAL_AGGREGATE_RECORD_SOURCE_COUNT
                >= spatial_aggregate_view[31u]
              || (
                spatial_aggregate_view[record_base + THERMAL_AGGREGATE_RECORD_STATUS]
                  & THERMAL_AGGREGATE_RECORD_LEAF_EXACT
              ) != THERMAL_AGGREGATE_RECORD_LEAF_EXACT
              || spatial_aggregate_view[record_base + THERMAL_AGGREGATE_RECORD_BEGIN]
                != member_range.begin
              || spatial_aggregate_view[record_base + THERMAL_AGGREGATE_RECORD_END]
                != member_range.end
              || spatial_aggregate_view[
                record_base + THERMAL_AGGREGATE_RECORD_SOURCE_COUNT
              ] != source_member_count
            ) {
              malformed = true;
              break;
            }
            visited_member_count = spatial_aggregate_view[
              record_base + THERMAL_AGGREGATE_RECORD_ACTIVE_COUNT
            ];
            if (visited_member_count > source_member_count) {
              malformed = true;
              break;
            }
            let skipped_dormant_count = source_member_count
              - visited_member_count;
            if (
              !thermal_add_local(
                &conduction_candidate_visit_count,
                skipped_dormant_count
              )
              || !thermal_add_local(
                &radiation_candidate_visit_count,
                skipped_dormant_count
              )
            ) {
              local_count_overflow = true;
              malformed = true;
              break;
            }
${thermalCandidateCsrSkippedMemberWgsl}
          } else if (
            thermal_params.active_member_projection_enabled
              == THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_ACTIVE_RANK
          ) {
            let active_range = thermal_active_rank_view_cell_range(
              member_range.begin,
              member_range.end,
              use_prevalidated_active_rank
            );
            if (active_range.admitted == 0u) {
              malformed = true;
              break;
            }
            active_ordinal_begin = active_range.begin;
            visited_member_count = active_range.end - active_range.begin;
            if (visited_member_count > source_member_count) {
              malformed = true;
              break;
            }
            let skipped_dormant_count = source_member_count
              - visited_member_count;
            if (
              !thermal_add_local(
                &conduction_candidate_visit_count,
                skipped_dormant_count
              )
              || !thermal_add_local(
                &radiation_candidate_visit_count,
                skipped_dormant_count
              )
            ) {
              local_count_overflow = true;
              malformed = true;
              break;
            }
${thermalCandidateCsrSkippedMemberWgsl}
          }
          for (
            var member_ordinal = 0u;
            member_ordinal < visited_member_count;
            member_ordinal = member_ordinal + 1u
          ) {
            var other_index = 0xffffffffu;
            if (
              thermal_params.active_member_projection_enabled
                == THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_AGGREGATE
            ) {
              let projection_word = spatial_aggregate_view[94u]
                + member_range.begin + member_ordinal;
              if (projection_word >= spatial_aggregate_view[107u]) {
                malformed = true;
                break;
              }
              other_index = spatial_aggregate_view[projection_word];
            } else if (
              thermal_params.active_member_projection_enabled
                == THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_ACTIVE_RANK
            ) {
              let active_lookup = thermal_active_rank_view_source_at_ordinal(
                active_ordinal_begin + member_ordinal,
                use_prevalidated_active_rank
              );
              if (
                active_lookup.admitted == 0u
                || active_lookup.source_rank < member_range.begin
                || active_lookup.source_rank >= member_range.end
              ) {
                malformed = true;
                break;
              }
              other_index = active_lookup.source_index;
            } else {
              let source_rank = member_range.begin + member_ordinal;
              let lookup = ss_exact_near_source_at_member(
                conduction_expectation,
                source_rank
              );
              if (lookup.admitted == 0u) { malformed = true; break; }
              other_index = lookup.source_index;
            }
            if (other_index >= thermal_params.particle_count) {
              malformed = true;
              break;
            }
            let thermal_pair_visit = thermal_visit_fused_pair_cached(
              budget_mode,
              particle_index,
              other_index,
              self_pos_mass.xyz,
              self_mass,
              self_temperature,
              self_temperature_slope,
              self_radius_m,
              self_emissivity,
              self_gain_scale,
              self_loss_scale,
              &requested_gain_j,
              &requested_loss_j,
              &conduction_specific_energy_delta,
              &radiation_specific_energy_delta,
              &neighbor_min_temperature,
              &neighbor_max_temperature,
              &conduction_candidate_visit_count,
              &radiation_candidate_visit_count,
              &conduction_mask_hit_count,
              &radiation_mask_hit_count,
              &local_count_overflow,
              thermal_mechanical_interface_unproven()
            );
${thermalCandidateCsrCaptureCandidateWgsl}
          }
          if (malformed) { break; }
        }
        if (malformed) { break; }
        y_cursor = y_end;
      }
      if (malformed || y_cursor < x_end) { malformed = true; break; }
      x_cursor = x_end;
    }
    if (malformed || x_cursor < level_end) { malformed = true; break; }
  }
  }
${thermalCandidateCsrFinalizeCaptureWgsl}${thermalCandidateCsrExactTraversalSuffixWgsl}  }
  let conduction_candidate_count_admitted = thermal_flush_evidence(
    3u, conduction_candidate_visit_count, true
  );
  let radiation_candidate_count_admitted = thermal_flush_evidence(
    3u, radiation_candidate_visit_count, false
  );
  let conduction_mask_hit_count_admitted = thermal_flush_evidence(
    4u, conduction_mask_hit_count, true
  );
  let radiation_mask_hit_count_admitted = thermal_flush_evidence(
    4u, radiation_mask_hit_count, false
  );
  if (
    local_count_overflow
    || !conduction_candidate_count_admitted
    || !radiation_candidate_count_admitted
    || !conduction_mask_hit_count_admitted
    || !radiation_mask_hit_count_admitted
  ) {
    malformed = true;
  }
  if (malformed) {
    thermal_evidence_add(5u, 1u, true);
    thermal_evidence_add(5u, 1u, false);
    thermal_mark_invalid(true);
    thermal_mark_invalid(false);
    return;
  }
  if (
    !ss_exact_near_finite(requested_gain_j)
    || requested_gain_j < 0.0
    || !ss_exact_near_finite(requested_loss_j)
    || requested_loss_j < 0.0
    || !ss_exact_near_finite(conduction_specific_energy_delta)
    || !ss_exact_near_finite(radiation_specific_energy_delta)
    || !ss_exact_near_finite(neighbor_min_temperature)
    || !ss_exact_near_finite(neighbor_max_temperature)
  ) {
    thermal_evidence_add(7u, 1u, true);
    thermal_evidence_add(7u, 1u, false);
    thermal_mark_invalid(true);
    thermal_mark_invalid(false);
    return;
  }
  if (budget_mode) {
    atomicStore(
      &thermal_derived[derived_row_offset + 4u],
      bitcast<u32>(requested_gain_j)
    );
    atomicStore(
      &thermal_derived[derived_row_offset + 5u],
      bitcast<u32>(requested_loss_j)
    );
    atomicStore(
      &thermal_derived[derived_row_offset + 6u],
      bitcast<u32>(neighbor_min_temperature)
    );
    atomicStore(
      &thermal_derived[derived_row_offset + 7u],
      bitcast<u32>(neighbor_max_temperature)
    );
    return;
  }
  let energy_lo = thermal_derived_value(particle_index, 6u);
  let energy_hi = thermal_derived_value(particle_index, 7u);
  let next_u = self_vel_u.w
    + conduction_specific_energy_delta + radiation_specific_energy_delta;
  if (
    !ss_exact_near_finite(energy_lo)
    || !ss_exact_near_finite(energy_hi)
    || energy_hi < energy_lo
    || !ss_exact_near_finite(next_u)
    || next_u < energy_lo
    || next_u > energy_hi
  ) {
    thermal_evidence_add(7u, 1u, true);
    thermal_evidence_add(7u, 1u, false);
    thermal_mark_invalid(true);
    thermal_mark_invalid(false);
    return;
  }
  thermal_publish_proposal_row(
    row_offset,
    vec4<f32>(
      conduction_specific_energy_delta,
      radiation_specific_energy_delta,
      energy_lo,
      energy_hi
    )
  );
  thermal_interface_skin_accumulate_walls(
    particle_index,
    self_pos_mass.xyz,
    self_temperature,
    self_radius_m
  );
  thermal_interface_skin_publish(particle_index, self_vel_u.w);
}

${spatialThermalExactEntryPointsWgsl}

@compute @workgroup_size(64)
fn budget_binned(@builtin(global_invocation_id) global_id: vec3<u32>) {
  if (global_id.x >= thermal_params.particle_count) { return; }
  thermal_traverse_particle(global_id.x, true, 1u, false);
}

@compute @workgroup_size(64)
fn propose_binned(@builtin(global_invocation_id) global_id: vec3<u32>) {
  if (global_id.x >= thermal_params.particle_count) { return; }
  thermal_traverse_particle(global_id.x, false, 1u, false);
}
`;

if (!schroederSpatialThermalProposalWgsl.includes(exactNearTraversalV1Wgsl)) {
  throw new Error(
    'Unable to derive directory-v2 thermal proposal WGSL from the v1 traversal'
  );
}

export const schroederSpatialThermalProposalV2Wgsl =
  schroederSpatialThermalProposalWgsl
    .replace(exactNearTraversalV1Wgsl, exactNearTraversalV2Wgsl)
    .replaceAll(
      'SchroederSpatialExactNearExpectationV1',
      'SchroederSpatialExactNearExpectationV2'
    )
    .replaceAll(
      'conduction_expectation.source_count',
      'conduction_expectation.physical_source_count'
    );

// S9D-4 native evidence needs to exercise the real matched-time thermal
// producer and canonical apply before the exact-cell hierarchy can become a
// second production consumer.  The shader below is therefore constructed only
// by the explicit native-test arming hook later in this module.  It is not a
// runtime traversal selector, URL feature, or fallback path.
export const SCHROEDER_SPATIAL_THERMAL_TREE_SHADOW_DIAGNOSTIC_WORDS = 6;

const thermalExactCellTreeTraversalWgsl =
  createSchroederSpatialExactNearCellTreeTraversalV1Wgsl({
    treeBindingName: 'exact_near_cell_tree',
    directoryBindingName: 'spatial_directory'
  });

function singleWgslSection(source, startNeedle, endNeedle, label) {
  const start = source.indexOf(startNeedle);
  const secondStart = source.indexOf(startNeedle, start + startNeedle.length);
  const end = source.indexOf(endNeedle, start + startNeedle.length);
  if (start < 0 || secondStart >= 0 || end < 0 || end <= start) {
    throw new Error(`Unable to isolate native thermal tree shadow ${label}`);
  }
  return { start, end };
}

function createThermalTreeShadowTraversalWgsl({
  memberTraversalWgsl,
  observeTraversalCounters
}) {
  const counterDeclarations = observeTraversalCounters
    ? /* wgsl */ `
  var tree_node_visit_count = 0u;
  var tree_leaf_visit_count = 0u;
  var tree_member_visit_count = 0u;`
    : '';
  const nodeCounter = observeTraversalCounters
    ? /* wgsl */ `
    if (!thermal_add_local(&tree_node_visit_count, 1u)) {
      local_count_overflow = true;
      malformed = true;
      break;
    }`
    : '';
  const leafCounter = observeTraversalCounters
    ? /* wgsl */ `
      if (!thermal_add_local(&tree_leaf_visit_count, 1u)) {
        local_count_overflow = true;
        malformed = true;
        break;
      }`
    : '';
  const memberCounter = observeTraversalCounters
    ? /* wgsl */ `
          if (!thermal_add_local(
            &tree_member_visit_count,
            member_range.end - member_range.begin
          )) {
            local_count_overflow = true;
            malformed = true;
            break;
          }`
    : '';
  const counterFlush = observeTraversalCounters
    ? /* wgsl */ `
  let tree_diagnostic_base = select(3u, 0u, budget_mode);
  if (
    !thermal_tree_shadow_flush(
      tree_diagnostic_base,
      tree_node_visit_count
    )
    || !thermal_tree_shadow_flush(
      tree_diagnostic_base + 1u,
      tree_leaf_visit_count
    )
    || !thermal_tree_shadow_flush(
      tree_diagnostic_base + 2u,
      tree_member_visit_count
    )
  ) {
    local_count_overflow = true;
    malformed = true;
  }`
    : '';

  return /* wgsl */ `  let tree_leaf_capacity = exact_near_cell_tree[20u];
  let tree_node_capacity = exact_near_cell_tree[21u];
  let tree_depth = exact_near_cell_tree[23u];
  let tree_cell_count = exact_near_cell_tree[18u];
  let maximum_level_order = ss_exact_near_signed_order_key(
    conduction_expectation.min_level
  ) + conduction_expectation.level_count - 1u;
  let maximum_level = bitcast<i32>(maximum_level_order ^ 0x80000000u);
  let maximum_level_spacing_m = conduction_expectation.base_grid_spacing_m
    * exp2(f32(maximum_level));
  let directory_pos_mass = directory_position_state[particle_index * 2u];
  let tree_query_margin_m = directory_query_radius_m
    + maximum_level_spacing_m;
  if (
    tree_node_capacity == 0u
    || tree_cell_count == 0u
    || !ss_exact_near_finite(maximum_level_spacing_m)
    || maximum_level_spacing_m <= 0.0
    || !ss_exact_near_finite(tree_query_margin_m)
    || tree_query_margin_m <= 0.0
  ) {
    malformed = true;
  }
  let tree_query_minimum = directory_pos_mass.xyz
    - vec3<f32>(tree_query_margin_m);
  let tree_query_maximum = directory_pos_mass.xyz
    + vec3<f32>(tree_query_margin_m);
  var tree_stack: array<u32, 32>;
  var tree_stack_size = 0u;
  if (!malformed) {
    tree_stack[0] = 0u;
    tree_stack_size = 1u;
  }${counterDeclarations}
  for (
    var tree_iteration = 0u;
    tree_iteration < tree_node_capacity && tree_stack_size > 0u;
    tree_iteration = tree_iteration + 1u
  ) {
    tree_stack_size = tree_stack_size - 1u;
    let tree_node_index = tree_stack[tree_stack_size];${nodeCounter}
    let tree_node_base = ss_exact_cell_tree_node_base(tree_node_index);
    let tree_node_status = exact_near_cell_tree[tree_node_base + 6u];
    let tree_level_index = tree_node_index + 1u;
    let tree_node_depth = 31u - countLeadingZeros(tree_level_index);
    let tree_level_start = (1u << tree_node_depth) - 1u;
    let tree_leaves_per_node = tree_leaf_capacity >> tree_node_depth;
    let tree_first_leaf = (
      tree_node_index - tree_level_start
    ) * tree_leaves_per_node;
    let tree_node_expected_live = tree_first_leaf < tree_cell_count;
    if (!tree_node_expected_live) {
      if (tree_node_status != 0u) {
        malformed = true;
        break;
      }
      continue;
    }
    let tree_node_expected_leaf = tree_node_depth == tree_depth;
    let tree_node_expected_kind = select(
      SS_EXACT_CELL_TREE_NODE_VALID
        | SS_EXACT_CELL_TREE_NODE_INTERNAL,
      SS_EXACT_CELL_TREE_NODE_VALID
        | SS_EXACT_CELL_TREE_NODE_LEAF,
      tree_node_expected_leaf
    );
    let tree_node_payload = exact_near_cell_tree[tree_node_base + 7u];
    let tree_node_minimum = vec3<f32>(
      bitcast<f32>(exact_near_cell_tree[tree_node_base]),
      bitcast<f32>(exact_near_cell_tree[tree_node_base + 1u]),
      bitcast<f32>(exact_near_cell_tree[tree_node_base + 2u])
    );
    let tree_node_maximum = vec3<f32>(
      bitcast<f32>(exact_near_cell_tree[tree_node_base + 3u]),
      bitcast<f32>(exact_near_cell_tree[tree_node_base + 4u]),
      bitcast<f32>(exact_near_cell_tree[tree_node_base + 5u])
    );
    if (
      tree_node_status != tree_node_expected_kind
      || (
        tree_node_expected_leaf
          && tree_node_payload != tree_first_leaf
      )
      || (
        !tree_node_expected_leaf
          && tree_node_payload != SS_EXACT_CELL_TREE_INVALID_U32
      )
      || !ss_exact_near_finite(tree_node_minimum.x)
      || !ss_exact_near_finite(tree_node_minimum.y)
      || !ss_exact_near_finite(tree_node_minimum.z)
      || !ss_exact_near_finite(tree_node_maximum.x)
      || !ss_exact_near_finite(tree_node_maximum.y)
      || !ss_exact_near_finite(tree_node_maximum.z)
      || any(tree_node_minimum > tree_node_maximum)
    ) {
      malformed = true;
      break;
    }
    if (!ss_exact_cell_tree_node_intersects(
      tree_node_index,
      tree_query_minimum,
      tree_query_maximum
    )) {
      continue;
    }
    if (ss_exact_cell_tree_node_is_leaf(tree_node_index)) {${leafCounter}
      let cell_index = ss_exact_cell_tree_leaf_cell_index(tree_node_index);
      let cell_chart = ss_exact_near_cell_key_word(
        conduction_expectation,
        cell_index,
        0u
      );
      let cell_level_order = ss_exact_near_cell_key_word(
        conduction_expectation,
        cell_index,
        1u
      );
      let minimum_level_order = ss_exact_near_signed_order_key(
        conduction_expectation.min_level
      );
      if (
        cell_chart != conduction_expectation.chart_id
        || cell_level_order < minimum_level_order
        || cell_level_order - minimum_level_order
          >= conduction_expectation.level_count
      ) {
        continue;
      }
      let level_ordinal = cell_level_order - minimum_level_order;
      if (!ss_exact_near_level_occupied(
        conduction_expectation,
        level_ordinal
      )) {
        continue;
      }
      let level = bitcast<i32>(cell_level_order ^ 0x80000000u);
      let spacing_m = conduction_expectation.base_grid_spacing_m
        * exp2(f32(level));
      if (!ss_exact_near_finite(spacing_m) || spacing_m <= 0.0) {
        malformed = true;
        break;
      }
      let center_cell = vec3<i32>(floor(directory_pos_mass.xyz / spacing_m));
      let radius_cells = max(
        0,
        i32(min(
          ceil(directory_query_radius_m / spacing_m) + 1.0,
          2147483520.0
        ))
      );
      let minimum_cell = vec3<i32>(
        ss_exact_near_saturating_sub_radius(center_cell.x, radius_cells),
        ss_exact_near_saturating_sub_radius(center_cell.y, radius_cells),
        ss_exact_near_saturating_sub_radius(center_cell.z, radius_cells)
      );
      let maximum_cell = vec3<i32>(
        ss_exact_near_saturating_add_radius(center_cell.x, radius_cells),
        ss_exact_near_saturating_add_radius(center_cell.y, radius_cells),
        ss_exact_near_saturating_add_radius(center_cell.z, radius_cells)
      );
      let minimum_order = vec3<u32>(
        ss_exact_near_signed_order_key(minimum_cell.x),
        ss_exact_near_signed_order_key(minimum_cell.y),
        ss_exact_near_signed_order_key(minimum_cell.z)
      );
      let maximum_order = vec3<u32>(
        ss_exact_near_signed_order_key(maximum_cell.x),
        ss_exact_near_signed_order_key(maximum_cell.y),
        ss_exact_near_signed_order_key(maximum_cell.z)
      );
      let cell_order = vec3<u32>(
        ss_exact_near_cell_key_word(
          conduction_expectation,
          cell_index,
          2u
        ),
        ss_exact_near_cell_key_word(
          conduction_expectation,
          cell_index,
          3u
        ),
        ss_exact_near_cell_key_word(
          conduction_expectation,
          cell_index,
          4u
        )
      );
      if (
        any(cell_order < minimum_order)
        || any(cell_order > maximum_order)
      ) {
        continue;
      }
${memberTraversalWgsl}${memberCounter}
    } else if (ss_exact_cell_tree_node_is_internal(tree_node_index)) {
      if (
        tree_node_index > (0xffffffffu - 2u) / 2u
        || tree_stack_size > 30u
      ) {
        malformed = true;
        break;
      }
      let left_child = tree_node_index * 2u + 1u;
      let right_child = left_child + 1u;
      if (right_child >= tree_node_capacity) {
        malformed = true;
        break;
      }
      // Right first makes the LIFO traversal visit canonical left leaves in
      // ascending directory-cell order, preserving f32 accumulation order.
      tree_stack[tree_stack_size] = right_child;
      tree_stack_size = tree_stack_size + 1u;
      tree_stack[tree_stack_size] = left_child;
      tree_stack_size = tree_stack_size + 1u;
    } else {
      malformed = true;
      break;
    }
  }
  if (tree_stack_size != 0u) {
    malformed = true;
  }${counterFlush}
  }
`;
}

export function createSchroederSpatialThermalTreeShadowWgslForNativeTest({
  observeTraversalCounters = true
} = {}) {
  let source = schroederSpatialThermalProposalWgsl;
  const memberStartNeedle =
    '          let member_range = ss_exact_near_cell_member_range(';
  const memberEndNeedle = `          if (malformed) { break; }
        }
        if (malformed) { break; }
        y_cursor = y_end;`;
  const memberSection = singleWgslSection(
    source,
    memberStartNeedle,
    memberEndNeedle,
    'canonical member traversal'
  );
  const memberTraversalWgsl = source.slice(
    memberSection.start,
    memberSection.end
      + '          if (malformed) { break; }\n'.length
  );
  const directoryStartNeedle = `  for (
    var level_ordinal = 0u;
    level_ordinal < conduction_expectation.level_count;`;
  const directoryEndNeedle =
    '  // ULG_THERMAL_CANDIDATE_CSR_FINALIZE_CAPTURE_BEGIN';
  const directorySection = singleWgslSection(
    source,
    directoryStartNeedle,
    directoryEndNeedle,
    'direct directory traversal'
  );
  const treeTraversal = createThermalTreeShadowTraversalWgsl({
    memberTraversalWgsl,
    observeTraversalCounters
  });
  source = source.slice(0, directorySection.start)
    + treeTraversal
    + source.slice(directorySection.end);

  const unusedBinding =
    '@group(0) @binding(12) var<storage, read> mechanical_interface_receipt:\n  array<u32>;';
  if (!source.includes(unusedBinding)) {
    throw new Error('Unable to bind the native thermal tree shadow');
  }
  source = source.replace(
    unusedBinding,
    '@group(0) @binding(12) var<storage, read> exact_near_cell_tree: array<u32>;'
  );
  source = source.replaceAll(
    'mechanical_interface_receipt',
    'exact_near_cell_tree'
  );
  if (observeTraversalCounters) {
    const binding13 =
      '@group(0) @binding(13) var<storage, read_write> thermal_csr_control_and_peers: array<atomic<u32>>;';
    source = source.replace(
      binding13,
      `${binding13}
@group(0) @binding(14) var<storage, read_write> thermal_tree_shadow_diagnostics: array<atomic<u32>>;`
    );
  }

  const constantsNeedle = 'const THERMAL_PROPOSAL_HEADER_WORDS: u32 = ';
  const constantsOffset = source.indexOf(constantsNeedle);
  if (constantsOffset < 0) {
    throw new Error('Unable to install native thermal tree traversal helpers');
  }
  const diagnosticHelpers = observeTraversalCounters
    ? /* wgsl */ `
fn thermal_tree_shadow_flush(word: u32, count: u32) -> bool {
  if (count == 0u) { return true; }
  let previous = atomicAdd(&thermal_tree_shadow_diagnostics[word], count);
  return previous <= 0xffffffffu - count;
}
`
    : '';
  source = source.slice(0, constantsOffset)
    + thermalExactCellTreeTraversalWgsl
    + diagnosticHelpers
    + source.slice(constantsOffset);

  for (const expectationName of [
    'conduction_expectation',
    'radiation_expectation'
  ]) {
    const directoryAdmission =
      `&& ss_exact_near_directory_admitted(${expectationName})`;
    if (!source.includes(directoryAdmission)) {
      throw new Error(
        `Unable to strengthen native thermal tree admission for ${expectationName}`
      );
    }
    source = source.replaceAll(
      directoryAdmission,
      `${directoryAdmission}
    && ss_exact_cell_tree_admitted(${expectationName})`
    );
  }
  return source;
}

function createThermalSourceCellBatchControlWgsl(
  plan,
  { observeTraversalCounters = true } = {}
) {
  const buildCounterDeclarations = observeTraversalCounters === true
    ? /* wgsl */ `
  var node_visits = 0u;
  var leaf_visits = 0u;
  var candidate_count = 0u;`
    : '';
  const nodeVisitCounter = observeTraversalCounters === true
    ? '\n    node_visits = node_visits + 1u;'
    : '';
  const leafVisitCounters = observeTraversalCounters === true
    ? /* wgsl */ `
      leaf_visits = leaf_visits + 1u;
      candidate_count = candidate_count + 1u;`
    : '';
  const buildCounterFlush = observeTraversalCounters === true
    ? /* wgsl */ `
  if (
    !thermal_source_cell_batch_add(27u, 1u)
    || !thermal_source_cell_batch_add(28u, node_visits)
    || !thermal_source_cell_batch_add(29u, leaf_visits)
    || !thermal_source_cell_batch_add(30u, candidate_count)
  ) {
    return false;
  }`
    : '';
  return /* wgsl */ `
const THERMAL_SOURCE_CELL_BATCH_MAGIC: u32 = 0x${THERMAL_SOURCE_CELL_BATCH_MAGIC.toString(16)}u;
const THERMAL_SOURCE_CELL_BATCH_VERSION: u32 = ${THERMAL_SOURCE_CELL_BATCH_VERSION}u;
const THERMAL_SOURCE_CELL_BATCH_BUILDING: u32 = ${THERMAL_SOURCE_CELL_BATCH_STATUS_BUILDING}u;
const THERMAL_SOURCE_CELL_BATCH_READY: u32 = ${THERMAL_SOURCE_CELL_BATCH_STATUS_READY}u;
const THERMAL_SOURCE_CELL_BATCH_REJECTED: u32 = ${THERMAL_SOURCE_CELL_BATCH_STATUS_REJECTED}u;
const THERMAL_SOURCE_CELL_BATCH_HEADER_WORDS: u32 = ${THERMAL_SOURCE_CELL_BATCH_HEADER_WORDS}u;
const THERMAL_SOURCE_CELL_BATCH_SOURCE_CAPACITY: u32 = ${plan.sourceCapacity}u;
const THERMAL_SOURCE_CELL_BATCH_CELL_CAPACITY: u32 = ${plan.cellCapacity}u;
const THERMAL_SOURCE_CELL_BATCH_NODE_CAPACITY: u32 = ${plan.nodeCapacity}u;
const THERMAL_SOURCE_CELL_BATCH_ROW_WORDS: u32 = ${plan.bitsetRowWords}u;
const THERMAL_SOURCE_CELL_BATCH_INVERSE_OFFSET: u32 = ${plan.inverseSourceRankOffsetWords}u;
const THERMAL_SOURCE_CELL_BATCH_ROW_STATE_OFFSET: u32 = ${plan.cellRowStateOffsetWords}u;
const THERMAL_SOURCE_CELL_BATCH_BITSET_OFFSET: u32 = ${plan.bitsetOffsetWords}u;
const THERMAL_SOURCE_CELL_BATCH_WORD_LENGTH: u32 = ${plan.wordLength}u;
const THERMAL_SOURCE_CELL_BATCH_INVALID: u32 = 0xffffffffu;
const THERMAL_SOURCE_CELL_BATCH_ROW_READY: u32 = 1u;
const THERMAL_SOURCE_CELL_BATCH_ROW_REJECTED: u32 = 2u;

fn thermal_source_cell_batch_load(word: u32) -> u32 {
  return atomicLoad(&thermal_source_cell_batch[word]);
}

fn thermal_source_cell_batch_store(word: u32, value: u32) {
  atomicStore(&thermal_source_cell_batch[word], value);
}

fn thermal_source_cell_batch_add(word: u32, value: u32) -> bool {
  if (value == 0u) { return true; }
  let previous = atomicAdd(&thermal_source_cell_batch[word], value);
  return previous <= 0xffffffffu - value;
}

fn thermal_source_cell_batch_static_header_admitted() -> bool {
  return arrayLength(&thermal_source_cell_batch)
      >= THERMAL_SOURCE_CELL_BATCH_WORD_LENGTH
    && thermal_source_cell_batch_load(0u)
      == THERMAL_SOURCE_CELL_BATCH_MAGIC
    && thermal_source_cell_batch_load(1u)
      == THERMAL_SOURCE_CELL_BATCH_VERSION
    && thermal_source_cell_batch_load(3u)
      == conduction_expectation.expected_generation_id
    && thermal_source_cell_batch_load(4u)
      == conduction_expectation.expected_support_epoch
    && thermal_source_cell_batch_load(6u)
      == THERMAL_SOURCE_CELL_BATCH_CELL_CAPACITY
    && thermal_source_cell_batch_load(7u)
      == THERMAL_SOURCE_CELL_BATCH_SOURCE_CAPACITY
    && thermal_source_cell_batch_load(8u)
      == THERMAL_SOURCE_CELL_BATCH_ROW_WORDS
    && thermal_source_cell_batch_load(9u)
      == THERMAL_SOURCE_CELL_BATCH_WORD_LENGTH
    && thermal_source_cell_batch_load(10u)
      == THERMAL_SOURCE_CELL_BATCH_INVERSE_OFFSET
    && thermal_source_cell_batch_load(11u)
      == THERMAL_SOURCE_CELL_BATCH_ROW_STATE_OFFSET
    && thermal_source_cell_batch_load(12u)
      == THERMAL_SOURCE_CELL_BATCH_BITSET_OFFSET;
}

fn thermal_source_cell_batch_admitted(
  expected: SchroederSpatialExactNearExpectationV1
) -> bool {
  let cell_count = spatial_directory[SS_EXACT_NEAR_HEADER_CELL_COUNT];
  let maximum_members = thermal_source_cell_batch_load(26u);
  return thermal_source_cell_batch_static_header_admitted()
    && thermal_source_cell_batch_load(2u)
      == THERMAL_SOURCE_CELL_BATCH_READY
    && thermal_source_cell_batch_load(3u)
      == expected.expected_generation_id
    && thermal_source_cell_batch_load(4u)
      == expected.expected_support_epoch
    && thermal_source_cell_batch_load(5u) == cell_count
    && cell_count > 0u
    && cell_count <= THERMAL_SOURCE_CELL_BATCH_CELL_CAPACITY
    && maximum_members > 0u
    && maximum_members <= THERMAL_SOURCE_CELL_BATCH_SOURCE_CAPACITY
    && thermal_source_cell_batch_load(16u) == cell_count
    && thermal_source_cell_batch_load(17u)
      == (maximum_members + 63u) / 64u
    && thermal_source_cell_batch_load(18u) == 1u
    && ss_exact_near_directory_admitted(expected)
    && ss_exact_cell_tree_admitted(expected);
}

fn thermal_source_cell_expected_leaf_bounds(
  cell_index: u32
) -> array<vec3<f32>, 2> {
  let cell_level_order = ss_exact_near_cell_key_word(
    conduction_expectation,
    cell_index,
    1u
  );
  let level = bitcast<i32>(cell_level_order ^ 0x80000000u);
  let cell_coord = vec3<i32>(
    bitcast<i32>(
      ss_exact_near_cell_key_word(
        conduction_expectation,
        cell_index,
        2u
      ) ^ 0x80000000u
    ),
    bitcast<i32>(
      ss_exact_near_cell_key_word(
        conduction_expectation,
        cell_index,
        3u
      ) ^ 0x80000000u
    ),
    bitcast<i32>(
      ss_exact_near_cell_key_word(
        conduction_expectation,
        cell_index,
        4u
      ) ^ 0x80000000u
    )
  );
  let spacing_m = conduction_expectation.base_grid_spacing_m
    * exp2(f32(level));
  let raw_cell_minimum = vec3<f32>(
    f32(cell_coord.x),
    f32(cell_coord.y),
    f32(cell_coord.z)
  );
  let raw_cell_maximum = raw_cell_minimum + vec3<f32>(1.0);
  let coordinate_magnitude = max(
    max(abs(raw_cell_minimum), abs(raw_cell_maximum)),
    vec3<f32>(1.0)
  );
  let halo_cells = vec3<f32>(2.0)
    + coordinate_magnitude * 0.000000476837158203125;
  let halo_m = halo_cells * spacing_m;
  var result: array<vec3<f32>, 2>;
  result[0] = raw_cell_minimum * spacing_m - halo_m;
  result[1] = raw_cell_maximum * spacing_m + halo_m;
  return result;
}

fn thermal_source_cell_node_bounds(
  node_index: u32
) -> array<vec3<f32>, 2> {
  let base = ss_exact_cell_tree_node_base(node_index);
  var result: array<vec3<f32>, 2>;
  result[0] = vec3<f32>(
    bitcast<f32>(exact_near_cell_tree[base]),
    bitcast<f32>(exact_near_cell_tree[base + 1u]),
    bitcast<f32>(exact_near_cell_tree[base + 2u])
  );
  result[1] = vec3<f32>(
    bitcast<f32>(exact_near_cell_tree[base + 3u]),
    bitcast<f32>(exact_near_cell_tree[base + 4u]),
    bitcast<f32>(exact_near_cell_tree[base + 5u])
  );
  return result;
}

fn thermal_source_cell_finite_bounds(
  bounds: array<vec3<f32>, 2>
) -> bool {
  return ss_exact_near_finite(bounds[0].x)
    && ss_exact_near_finite(bounds[0].y)
    && ss_exact_near_finite(bounds[0].z)
    && ss_exact_near_finite(bounds[1].x)
    && ss_exact_near_finite(bounds[1].y)
    && ss_exact_near_finite(bounds[1].z)
    && all(bounds[0] <= bounds[1]);
}

fn thermal_source_cell_validate_leaf_members(cell_index: u32) -> bool {
  let member_range = ss_exact_near_cell_member_range(
    conduction_expectation,
    cell_index
  );
  if (
    member_range.admitted == 0u
    || member_range.begin >= member_range.end
    || member_range.end > thermal_params.particle_count
  ) {
    return false;
  }
  let cell_level_order = ss_exact_near_cell_key_word(
    conduction_expectation,
    cell_index,
    1u
  );
  let level = bitcast<i32>(cell_level_order ^ 0x80000000u);
  let spacing_m = conduction_expectation.base_grid_spacing_m
    * exp2(f32(level));
  if (!ss_exact_near_finite(spacing_m) || spacing_m <= 0.0) {
    return false;
  }
  let expected_cell = vec3<i32>(
    bitcast<i32>(
      ss_exact_near_cell_key_word(
        conduction_expectation,
        cell_index,
        2u
      ) ^ 0x80000000u
    ),
    bitcast<i32>(
      ss_exact_near_cell_key_word(
        conduction_expectation,
        cell_index,
        3u
      ) ^ 0x80000000u
    ),
    bitcast<i32>(
      ss_exact_near_cell_key_word(
        conduction_expectation,
        cell_index,
        4u
      ) ^ 0x80000000u
    )
  );
  for (
    var source_rank = member_range.begin;
    source_rank < member_range.end;
    source_rank = source_rank + 1u
  ) {
    let lookup = ss_exact_near_source_at_member(
      conduction_expectation,
      source_rank
    );
    if (lookup.admitted == 0u) { return false; }
    let reverse = ss_exact_near_cell_for_source(
      conduction_expectation,
      lookup.source_index
    );
    let frozen = directory_position_state[lookup.source_index * 2u];
    if (
      reverse.admitted == 0u
      || reverse.source_index != cell_index
      || !ss_exact_near_finite(frozen.x)
      || !ss_exact_near_finite(frozen.y)
      || !ss_exact_near_finite(frozen.z)
      || any(vec3<i32>(floor(frozen.xyz / spacing_m)) != expected_cell)
    ) {
      return false;
    }
  }
  return true;
}

fn thermal_source_cell_validate_node(node_index: u32) -> bool {
  let leaf_capacity = exact_near_cell_tree[20u];
  let node_capacity = exact_near_cell_tree[21u];
  let tree_depth = exact_near_cell_tree[23u];
  let cell_count = exact_near_cell_tree[18u];
  if (
    node_index >= node_capacity
    || node_capacity != THERMAL_SOURCE_CELL_BATCH_NODE_CAPACITY
  ) {
    return false;
  }
  let level_index = node_index + 1u;
  let node_depth = 31u - countLeadingZeros(level_index);
  let level_start = (1u << node_depth) - 1u;
  let leaves_per_node = leaf_capacity >> node_depth;
  let first_leaf = (node_index - level_start) * leaves_per_node;
  let expected_live = first_leaf < cell_count;
  let base = ss_exact_cell_tree_node_base(node_index);
  let status = exact_near_cell_tree[base + 6u];
  if (!expected_live) { return status == 0u; }
  let expected_leaf = node_depth == tree_depth;
  let expected_status = select(
    SS_EXACT_CELL_TREE_NODE_VALID | SS_EXACT_CELL_TREE_NODE_INTERNAL,
    SS_EXACT_CELL_TREE_NODE_VALID | SS_EXACT_CELL_TREE_NODE_LEAF,
    expected_leaf
  );
  let payload = exact_near_cell_tree[base + 7u];
  let bounds = thermal_source_cell_node_bounds(node_index);
  if (
    status != expected_status
    || !thermal_source_cell_finite_bounds(bounds)
    || (
      expected_leaf
        && (payload != first_leaf || first_leaf >= cell_count)
    )
    || (
      !expected_leaf
        && payload != SS_EXACT_CELL_TREE_INVALID_U32
    )
  ) {
    return false;
  }
  if (expected_leaf) {
    let expected_bounds = thermal_source_cell_expected_leaf_bounds(first_leaf);
    return thermal_source_cell_finite_bounds(expected_bounds)
      && all(bounds[0] <= expected_bounds[0])
      && all(bounds[1] >= expected_bounds[1])
      && thermal_source_cell_validate_leaf_members(first_leaf);
  }
  if (node_index > (0xffffffffu - 2u) / 2u) { return false; }
  let left = node_index * 2u + 1u;
  let right = left + 1u;
  if (right >= node_capacity) { return false; }
  for (var child = left; child <= right; child = child + 1u) {
    let child_level_index = child + 1u;
    let child_depth = 31u - countLeadingZeros(child_level_index);
    let child_level_start = (1u << child_depth) - 1u;
    let child_leaves_per_node = leaf_capacity >> child_depth;
    let child_first_leaf = (
      child - child_level_start
    ) * child_leaves_per_node;
    let child_live = child_first_leaf < cell_count;
    let child_base = ss_exact_cell_tree_node_base(child);
    let child_status = exact_near_cell_tree[child_base + 6u];
    if (!child_live) {
      if (child_status != 0u) { return false; }
      continue;
    }
    let child_bounds = thermal_source_cell_node_bounds(child);
    if (
      (child_status & SS_EXACT_CELL_TREE_NODE_VALID) == 0u
      || !thermal_source_cell_finite_bounds(child_bounds)
      || any(bounds[0] > child_bounds[0])
      || any(bounds[1] < child_bounds[1])
    ) {
      return false;
    }
  }
  return true;
}

fn thermal_source_cell_tree_node_shape_valid(node_index: u32) -> bool {
  let leaf_capacity = exact_near_cell_tree[20u];
  let node_capacity = exact_near_cell_tree[21u];
  let tree_depth = exact_near_cell_tree[23u];
  let cell_count = exact_near_cell_tree[18u];
  if (node_index >= node_capacity) { return false; }
  let level_index = node_index + 1u;
  let node_depth = 31u - countLeadingZeros(level_index);
  let level_start = (1u << node_depth) - 1u;
  let leaves_per_node = leaf_capacity >> node_depth;
  let first_leaf = (node_index - level_start) * leaves_per_node;
  if (first_leaf >= cell_count) {
    return exact_near_cell_tree[
      ss_exact_cell_tree_node_base(node_index) + 6u
    ] == 0u;
  }
  let expected_leaf = node_depth == tree_depth;
  let expected_status = select(
    SS_EXACT_CELL_TREE_NODE_VALID | SS_EXACT_CELL_TREE_NODE_INTERNAL,
    SS_EXACT_CELL_TREE_NODE_VALID | SS_EXACT_CELL_TREE_NODE_LEAF,
    expected_leaf
  );
  let base = ss_exact_cell_tree_node_base(node_index);
  let payload = exact_near_cell_tree[base + 7u];
  return exact_near_cell_tree[base + 6u] == expected_status
    && thermal_source_cell_finite_bounds(
      thermal_source_cell_node_bounds(node_index)
    )
    && select(
      payload == SS_EXACT_CELL_TREE_INVALID_U32,
      payload == first_leaf,
      expected_leaf
    );
}

fn thermal_source_cell_build_row(cell_index: u32) -> bool {
  let cell_count = exact_near_cell_tree[18u];
  let leaf_capacity = exact_near_cell_tree[20u];
  let node_capacity = exact_near_cell_tree[21u];
  if (cell_index >= cell_count) { return false; }
  let source_leaf = leaf_capacity - 1u + cell_index;
  if (
    source_leaf >= node_capacity
    || !thermal_source_cell_tree_node_shape_valid(source_leaf)
  ) {
    return false;
  }
  let source_bounds = thermal_source_cell_node_bounds(source_leaf);
  let global_max_radius_m = bitcast<f32>(
    atomicLoad(&thermal_derived[0u])
  );
  let displacement_m = bitcast<f32>(atomicLoad(&thermal_derived[4u]));
  let global_support_m = max(
    2.0 * thermal_params.smoothing_length_m,
    max(
      2.0 * global_max_radius_m,
      thermal_params.radiation_pair_range_radii
        * 2.0 * global_max_radius_m
    )
  );
  let envelope_m = global_support_m + 2.0 * displacement_m;
  let scale_m = max(
    max(
      max(abs(source_bounds[0]), abs(source_bounds[1])),
      vec3<f32>(max(envelope_m, 1.0))
    ),
    vec3<f32>(1.0)
  );
  let outward_slack_m = scale_m * 0.000000476837158203125;
  let query_minimum = source_bounds[0]
    - vec3<f32>(envelope_m) - outward_slack_m;
  let query_maximum = source_bounds[1]
    + vec3<f32>(envelope_m) + outward_slack_m;
  if (
    !ss_exact_near_finite(global_max_radius_m)
    || global_max_radius_m < 0.0
    || !ss_exact_near_finite(displacement_m)
    || displacement_m < 0.0
    || !ss_exact_near_finite(global_support_m)
    || global_support_m <= 0.0
    || !ss_exact_near_finite(envelope_m)
    || !thermal_source_cell_finite_bounds(
      array<vec3<f32>, 2>(query_minimum, query_maximum)
    )
  ) {
    return false;
  }
  var stack: array<u32, 32>;
  var stack_size = 1u;
  stack[0] = 0u;
  var iteration = 0u;
${buildCounterDeclarations}
  for (
    iteration = 0u;
    iteration < node_capacity && stack_size > 0u;
    iteration = iteration + 1u
  ) {
    stack_size = stack_size - 1u;
    let node_index = stack[stack_size];
${nodeVisitCounter}
    if (!thermal_source_cell_tree_node_shape_valid(node_index)) {
      return false;
    }
    if (!ss_exact_cell_tree_node_intersects(
      node_index,
      query_minimum,
      query_maximum
    )) {
      continue;
    }
    if (ss_exact_cell_tree_node_is_leaf(node_index)) {
      let target_cell = ss_exact_cell_tree_leaf_cell_index(node_index);
      if (target_cell >= cell_count) { return false; }
      let row_word = THERMAL_SOURCE_CELL_BATCH_BITSET_OFFSET
        + cell_index * THERMAL_SOURCE_CELL_BATCH_ROW_WORDS
        + target_cell / 32u;
      if (row_word >= THERMAL_SOURCE_CELL_BATCH_WORD_LENGTH) {
        return false;
      }
      atomicOr(
        &thermal_source_cell_batch[row_word],
        1u << (target_cell % 32u)
      );
${leafVisitCounters}
      continue;
    }
    if (
      !ss_exact_cell_tree_node_is_internal(node_index)
      || node_index > (0xffffffffu - 2u) / 2u
      || stack_size > 30u
    ) {
      return false;
    }
    let left = node_index * 2u + 1u;
    let right = left + 1u;
    if (right >= node_capacity) { return false; }
    stack[stack_size] = right;
    stack_size = stack_size + 1u;
    stack[stack_size] = left;
    stack_size = stack_size + 1u;
  }
  if (stack_size != 0u || iteration > node_capacity) { return false; }
  let member_range = ss_exact_near_cell_member_range(
    conduction_expectation,
    cell_index
  );
  if (
    member_range.admitted == 0u
    || member_range.begin >= member_range.end
  ) {
    return false;
  }
  atomicMax(
    &thermal_source_cell_batch[26u],
    member_range.end - member_range.begin
  );
${buildCounterFlush}
  return true;
}

@compute @workgroup_size(64)
fn initialize_source_cell_batch(
  @builtin(global_invocation_id) global_id: vec3<u32>
) {
  let index = global_id.x;
  if (index == 0u) {
    thermal_source_cell_batch_store(
      0u,
      THERMAL_SOURCE_CELL_BATCH_MAGIC
    );
    thermal_source_cell_batch_store(
      1u,
      THERMAL_SOURCE_CELL_BATCH_VERSION
    );
    thermal_source_cell_batch_store(
      2u,
      THERMAL_SOURCE_CELL_BATCH_BUILDING
    );
    thermal_source_cell_batch_store(
      3u,
      conduction_expectation.expected_generation_id
    );
    thermal_source_cell_batch_store(
      4u,
      conduction_expectation.expected_support_epoch
    );
    thermal_source_cell_batch_store(
      5u,
      spatial_directory[SS_EXACT_NEAR_HEADER_CELL_COUNT]
    );
    thermal_source_cell_batch_store(
      6u,
      THERMAL_SOURCE_CELL_BATCH_CELL_CAPACITY
    );
    thermal_source_cell_batch_store(
      7u,
      THERMAL_SOURCE_CELL_BATCH_SOURCE_CAPACITY
    );
    thermal_source_cell_batch_store(
      8u,
      THERMAL_SOURCE_CELL_BATCH_ROW_WORDS
    );
    thermal_source_cell_batch_store(
      9u,
      THERMAL_SOURCE_CELL_BATCH_WORD_LENGTH
    );
    thermal_source_cell_batch_store(
      10u,
      THERMAL_SOURCE_CELL_BATCH_INVERSE_OFFSET
    );
    thermal_source_cell_batch_store(
      11u,
      THERMAL_SOURCE_CELL_BATCH_ROW_STATE_OFFSET
    );
    thermal_source_cell_batch_store(
      12u,
      THERMAL_SOURCE_CELL_BATCH_BITSET_OFFSET
    );
    thermal_source_cell_batch_store(16u, 1u);
    thermal_source_cell_batch_store(17u, 1u);
    thermal_source_cell_batch_store(18u, 1u);
  }
  if (index < THERMAL_SOURCE_CELL_BATCH_SOURCE_CAPACITY) {
    thermal_source_cell_batch_store(
      THERMAL_SOURCE_CELL_BATCH_INVERSE_OFFSET + index,
      THERMAL_SOURCE_CELL_BATCH_INVALID
    );
  }
  if (index < THERMAL_SOURCE_CELL_BATCH_CELL_CAPACITY) {
    thermal_source_cell_batch_store(
      THERMAL_SOURCE_CELL_BATCH_ROW_STATE_OFFSET + index,
      0u
    );
  }
}

@compute @workgroup_size(64)
fn materialize_source_cell_projection(
  @builtin(global_invocation_id) global_id: vec3<u32>
) {
  let ordinal = global_id.x;
  if (
    !thermal_source_cell_batch_static_header_admitted()
    || thermal_source_cell_batch_load(2u)
      != THERMAL_SOURCE_CELL_BATCH_BUILDING
    || !ss_exact_near_directory_admitted(conduction_expectation)
    || !ss_exact_cell_tree_admitted(conduction_expectation)
  ) {
    if (ordinal == 0u) {
      thermal_source_cell_batch_add(25u, 1u);
    }
    return;
  }
  let projection_mode = thermal_params.active_member_projection_enabled;
  let expected_active_count = atomicLoad(
    &thermal_derived[THERMAL_EXPECTED_ACTIVE_MEMBER_COUNT_WORD]
  );
  var source_rank = THERMAL_SOURCE_CELL_BATCH_INVALID;
  if (projection_mode == THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_NONE) {
    if (ordinal >= thermal_params.particle_count) { return; }
    source_rank = ordinal;
  } else if (
    projection_mode == THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_LOCAL
  ) {
    if (ordinal >= thermal_params.particle_count) { return; }
    let sidecar_word = thermal_active_source_rank_sidecar_word(ordinal);
    if (sidecar_word >= arrayLength(&thermal_derived)) {
      thermal_source_cell_batch_add(25u, 1u);
      return;
    }
    source_rank = atomicLoad(&thermal_derived[sidecar_word]);
    if (source_rank == THERMAL_SOURCE_CELL_BATCH_INVALID) { return; }
    if (source_rank != ordinal) {
      thermal_source_cell_batch_add(25u, 1u);
      return;
    }
  } else if (
    projection_mode == THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_AGGREGATE
  ) {
    if (ordinal >= expected_active_count) { return; }
    let lookup = thermal_active_source_rank_at_ordinal(ordinal);
    if (lookup.admitted == 0u) {
      thermal_source_cell_batch_add(25u, 1u);
      return;
    }
    source_rank = lookup.source_rank;
    let sidecar_word = thermal_active_source_rank_sidecar_word(ordinal);
    if (sidecar_word >= arrayLength(&thermal_derived)) {
      thermal_source_cell_batch_add(25u, 1u);
      return;
    }
    atomicStore(&thermal_derived[sidecar_word], source_rank);
    atomicAdd(
      &thermal_derived[THERMAL_ACTIVE_SOURCE_RANK_COUNT_WORD],
      1u
    );
  } else if (
    projection_mode == THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_ACTIVE_RANK
  ) {
    if (ordinal >= expected_active_count) { return; }
    let lookup = thermal_active_rank_view_source_at_ordinal(
      ordinal,
      false
    );
    if (lookup.admitted == 0u) {
      thermal_source_cell_batch_add(25u, 1u);
      return;
    }
    source_rank = lookup.source_rank;
    let sidecar_word = thermal_active_source_rank_sidecar_word(ordinal);
    if (sidecar_word >= arrayLength(&thermal_derived)) {
      thermal_source_cell_batch_add(25u, 1u);
      return;
    }
    atomicStore(&thermal_derived[sidecar_word], source_rank);
  } else {
    thermal_source_cell_batch_add(25u, 1u);
    return;
  }
  let source_lookup = ss_exact_near_source_at_member(
    conduction_expectation,
    source_rank
  );
  if (
    source_rank >= THERMAL_SOURCE_CELL_BATCH_SOURCE_CAPACITY
    || source_lookup.admitted == 0u
  ) {
    thermal_source_cell_batch_add(25u, 1u);
    return;
  }
  let inverse_word = THERMAL_SOURCE_CELL_BATCH_INVERSE_OFFSET
    + source_rank;
  let previous = atomicExchange(
    &thermal_source_cell_batch[inverse_word],
    ordinal
  );
  if (previous != THERMAL_SOURCE_CELL_BATCH_INVALID) {
    thermal_source_cell_batch_add(25u, 1u);
    return;
  }
  thermal_source_cell_batch_add(24u, 1u);
}

@compute @workgroup_size(64)
fn build_source_cell_batch(
  @builtin(global_invocation_id) global_id: vec3<u32>
) {
  let index = global_id.x;
  if (
    !thermal_source_cell_batch_static_header_admitted()
    || thermal_source_cell_batch_load(2u)
      != THERMAL_SOURCE_CELL_BATCH_BUILDING
    || !ss_exact_near_directory_admitted(conduction_expectation)
    || !ss_exact_cell_tree_admitted(conduction_expectation)
  ) {
    if (index == 0u) {
      thermal_source_cell_batch_add(21u, 1u);
      thermal_source_cell_batch_add(23u, 1u);
    }
    return;
  }
  if (index < THERMAL_SOURCE_CELL_BATCH_NODE_CAPACITY) {
    if (thermal_source_cell_validate_node(index)) {
      thermal_source_cell_batch_add(20u, 1u);
    } else {
      thermal_source_cell_batch_add(21u, 1u);
    }
  }
  let cell_count = exact_near_cell_tree[18u];
  if (index >= cell_count) { return; }
  let row_state_word = THERMAL_SOURCE_CELL_BATCH_ROW_STATE_OFFSET + index;
  if (thermal_source_cell_build_row(index)) {
    thermal_source_cell_batch_store(
      row_state_word,
      THERMAL_SOURCE_CELL_BATCH_ROW_READY
    );
    thermal_source_cell_batch_add(22u, 1u);
  } else {
    thermal_source_cell_batch_store(
      row_state_word,
      THERMAL_SOURCE_CELL_BATCH_ROW_REJECTED
    );
    thermal_source_cell_batch_add(23u, 1u);
  }
}

var<workgroup> source_batch_checks: array<u32, 64>;

@compute @workgroup_size(64)
fn finalize_source_cell_batch(
  @builtin(local_invocation_id) local_id: vec3<u32>,
  @builtin(workgroup_id) workgroup_id: vec3<u32>
) {
  if (workgroup_id.x != 0u) { return; }
  let lane = local_id.x;
  let cell_count = spatial_directory[SS_EXACT_NEAR_HEADER_CELL_COUNT];
  let projection_mode = thermal_params.active_member_projection_enabled;
  let expected_projected_count = select(
    atomicLoad(
      &thermal_derived[THERMAL_EXPECTED_ACTIVE_MEMBER_COUNT_WORD]
    ),
    thermal_params.particle_count,
    projection_mode == THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_NONE
  );
  let maximum_members = thermal_source_cell_batch_load(26u);
  var check = 1u;
  switch (lane) {
    case 0u: { check = select(0u, 1u, thermal_source_cell_batch_static_header_admitted()); }
    case 1u: { check = select(0u, 1u, thermal_source_cell_batch_load(2u) == THERMAL_SOURCE_CELL_BATCH_BUILDING); }
    case 2u: { check = select(0u, 1u, ss_exact_near_directory_admitted(conduction_expectation)); }
    case 3u: { check = select(0u, 1u, ss_exact_near_directory_admitted(radiation_expectation)); }
    case 4u: { check = select(0u, 1u, ss_exact_cell_tree_admitted(conduction_expectation)); }
    case 5u: { check = select(0u, 1u, ss_exact_cell_tree_admitted(radiation_expectation)); }
    case 6u: { check = select(0u, 1u, atomicLoad(&thermal_derived[1u]) == 0u); }
    case 7u: { check = select(0u, 1u, thermal_source_cell_batch_load(20u) == THERMAL_SOURCE_CELL_BATCH_NODE_CAPACITY); }
    case 8u: { check = select(0u, 1u, thermal_source_cell_batch_load(21u) == 0u); }
    case 9u: { check = select(0u, 1u, thermal_source_cell_batch_load(22u) == cell_count); }
    case 10u: { check = select(0u, 1u, thermal_source_cell_batch_load(23u) == 0u); }
    case 11u: { check = select(0u, 1u, thermal_source_cell_batch_load(24u) == expected_projected_count); }
    case 12u: { check = select(0u, 1u, thermal_source_cell_batch_load(25u) == 0u); }
    case 13u: { check = select(0u, 1u, maximum_members > 0u && maximum_members <= THERMAL_SOURCE_CELL_BATCH_SOURCE_CAPACITY); }
    case 14u: { check = select(0u, 1u, cell_count > 0u && cell_count <= THERMAL_SOURCE_CELL_BATCH_CELL_CAPACITY); }
    case 15u: {
      check = select(
        1u,
        select(0u, 1u, thermal_active_member_projection_admitted()),
        projection_mode != THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_NONE
      );
    }
    case 16u: {
      check = select(
        1u,
        select(
          0u,
          1u,
          atomicLoad(&thermal_derived[THERMAL_ACTIVE_SOURCE_RANK_COUNT_WORD]) == expected_projected_count
        ),
        projection_mode != THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_NONE
      );
    }
    default: { check = 1u; }
  }
  source_batch_checks[lane] = check;
  workgroupBarrier();
  for (var stride = 32u; stride > 0u; stride = stride >> 1u) {
    if (lane < stride) {
      source_batch_checks[lane] =
        source_batch_checks[lane] & source_batch_checks[lane + stride];
    }
    workgroupBarrier();
  }
  let admitted = source_batch_checks[0u] != 0u;
  if (!admitted) {
    if (lane == 0u) {
      thermal_source_cell_batch_store(2u, THERMAL_SOURCE_CELL_BATCH_REJECTED);
    } else if (lane == 1u) {
      thermal_source_cell_batch_store(16u, 1u);
    } else if (lane == 2u) {
      thermal_source_cell_batch_store(17u, 1u);
    } else if (lane == 3u) {
      thermal_source_cell_batch_store(18u, 1u);
    }
    return;
  }
  if (lane == 0u) {
    thermal_source_cell_batch_store(16u, cell_count);
  } else if (lane == 1u) {
    thermal_source_cell_batch_store(17u, (maximum_members + 63u) / 64u);
  } else if (lane == 2u) {
    thermal_source_cell_batch_store(18u, 1u);
  } else if (lane == 3u) {
    thermal_source_cell_batch_store(2u, THERMAL_SOURCE_CELL_BATCH_READY);
  }
}
`;
}

function createThermalSourceCellBatchTraversalWgsl({
  memberTraversalWgsl,
  observeTraversalCounters
}) {
  const counterDeclarations = observeTraversalCounters
    ? /* wgsl */ `
  var source_cell_bitset_words = 0u;
  var source_cell_admitted_cells = 0u;
  var source_cell_target_members = 0u;`
    : '';
  const bitsetCounter = observeTraversalCounters
    ? /* wgsl */ `
    if (!thermal_add_local(&source_cell_bitset_words, 1u)) {
      local_count_overflow = true;
      malformed = true;
      break;
    }`
    : '';
  const cellCounter = observeTraversalCounters
    ? /* wgsl */ `
    if (!thermal_add_local(&source_cell_admitted_cells, 1u)) {
      local_count_overflow = true;
      malformed = true;
      break;
    }`
    : '';
  const memberCounter = observeTraversalCounters
    ? /* wgsl */ `
          if (!thermal_add_local(
            &source_cell_target_members,
            member_range.end - member_range.begin
          )) {
            local_count_overflow = true;
            malformed = true;
            break;
          }`
    : '';
  const counterFlush = observeTraversalCounters
    ? /* wgsl */ `
  let source_cell_counter_base = select(37u, 33u, budget_mode);
  if (
    !thermal_source_cell_batch_add(
      source_cell_counter_base,
      source_cell_bitset_words
    )
    || !thermal_source_cell_batch_add(
      source_cell_counter_base + 1u,
      source_cell_admitted_cells
    )
    || !thermal_source_cell_batch_add(
      source_cell_counter_base + 2u,
      source_cell_target_members
    )
  ) {
    local_count_overflow = true;
    malformed = true;
  }`
    : '';
  return /* wgsl */ `  let source_cell_lookup = ss_exact_near_cell_for_source(
    conduction_expectation,
    particle_index
  );
  if (
    source_cell_lookup.admitted == 0u
    || source_cell_lookup.source_index
      >= THERMAL_SOURCE_CELL_BATCH_CELL_CAPACITY
    || thermal_source_cell_batch_load(
      THERMAL_SOURCE_CELL_BATCH_ROW_STATE_OFFSET
        + source_cell_lookup.source_index
    ) != THERMAL_SOURCE_CELL_BATCH_ROW_READY
  ) {
    malformed = true;
  }
  let source_cell_index = source_cell_lookup.source_index;
  let directory_pos_mass = directory_position_state[particle_index * 2u];
${counterDeclarations}
  for (
    var source_cell_word = 0u;
    source_cell_word < THERMAL_SOURCE_CELL_BATCH_ROW_WORDS
      && !malformed;
    source_cell_word = source_cell_word + 1u
  ) {${bitsetCounter}
    let bitset_word_index = THERMAL_SOURCE_CELL_BATCH_BITSET_OFFSET
      + source_cell_index * THERMAL_SOURCE_CELL_BATCH_ROW_WORDS
      + source_cell_word;
    if (bitset_word_index >= THERMAL_SOURCE_CELL_BATCH_WORD_LENGTH) {
      malformed = true;
      break;
    }
    let candidate_bits = thermal_source_cell_batch_load(bitset_word_index);
    for (var bit = 0u; bit < 32u; bit = bit + 1u) {
      if ((candidate_bits & (1u << bit)) == 0u) { continue; }
      let cell_index = source_cell_word * 32u + bit;
      if (cell_index >= exact_near_cell_tree[18u]) {
        malformed = true;
        break;
      }
      let cell_chart = ss_exact_near_cell_key_word(
        conduction_expectation,
        cell_index,
        0u
      );
      let cell_level_order = ss_exact_near_cell_key_word(
        conduction_expectation,
        cell_index,
        1u
      );
      let minimum_level_order = ss_exact_near_signed_order_key(
        conduction_expectation.min_level
      );
      if (
        cell_chart != conduction_expectation.chart_id
        || cell_level_order < minimum_level_order
        || cell_level_order - minimum_level_order
          >= conduction_expectation.level_count
      ) {
        continue;
      }
      let level_ordinal = cell_level_order - minimum_level_order;
      if (!ss_exact_near_level_occupied(
        conduction_expectation,
        level_ordinal
      )) {
        continue;
      }
      let level = bitcast<i32>(cell_level_order ^ 0x80000000u);
      let spacing_m = conduction_expectation.base_grid_spacing_m
        * exp2(f32(level));
      if (!ss_exact_near_finite(spacing_m) || spacing_m <= 0.0) {
        malformed = true;
        break;
      }
      let center_cell = vec3<i32>(floor(directory_pos_mass.xyz / spacing_m));
      let radius_cells = max(
        0,
        i32(min(
          ceil(directory_query_radius_m / spacing_m) + 1.0,
          2147483520.0
        ))
      );
      let minimum_cell = vec3<i32>(
        ss_exact_near_saturating_sub_radius(center_cell.x, radius_cells),
        ss_exact_near_saturating_sub_radius(center_cell.y, radius_cells),
        ss_exact_near_saturating_sub_radius(center_cell.z, radius_cells)
      );
      let maximum_cell = vec3<i32>(
        ss_exact_near_saturating_add_radius(center_cell.x, radius_cells),
        ss_exact_near_saturating_add_radius(center_cell.y, radius_cells),
        ss_exact_near_saturating_add_radius(center_cell.z, radius_cells)
      );
      let cell_order = vec3<u32>(
        ss_exact_near_cell_key_word(
          conduction_expectation,
          cell_index,
          2u
        ),
        ss_exact_near_cell_key_word(
          conduction_expectation,
          cell_index,
          3u
        ),
        ss_exact_near_cell_key_word(
          conduction_expectation,
          cell_index,
          4u
        )
      );
      let minimum_order = vec3<u32>(
        ss_exact_near_signed_order_key(minimum_cell.x),
        ss_exact_near_signed_order_key(minimum_cell.y),
        ss_exact_near_signed_order_key(minimum_cell.z)
      );
      let maximum_order = vec3<u32>(
        ss_exact_near_signed_order_key(maximum_cell.x),
        ss_exact_near_signed_order_key(maximum_cell.y),
        ss_exact_near_signed_order_key(maximum_cell.z)
      );
      if (
        any(cell_order < minimum_order)
        || any(cell_order > maximum_order)
      ) {
        continue;
      }${cellCounter}
${memberTraversalWgsl}${memberCounter}
      if (malformed) { break; }
    }
  }${counterFlush}
`;
}

function createThermalSourceCellBatchEntryPointsWgsl({
  observeTraversalCounters
}) {
  const sourceRowCounter = observeTraversalCounters === true
    ? /* wgsl */ `
  thermal_source_cell_batch_add(
    select(36u, 32u, budget_mode),
    1u
  );`
    : '';
  return /* wgsl */ `
fn thermal_source_cell_global_projection_admitted() -> bool {
  let projection_mode = thermal_params.active_member_projection_enabled;
  if (atomicLoad(&thermal_derived[1u]) != 0u) { return false; }
  if (projection_mode == THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_NONE) {
    return true;
  }
  let expected_active_count = atomicLoad(
    &thermal_derived[THERMAL_EXPECTED_ACTIVE_MEMBER_COUNT_WORD]
  );
  return thermal_active_member_projection_admitted()
    && atomicLoad(
      &thermal_derived[THERMAL_CURRENT_ACTIVE_SOURCE_COUNT_WORD]
    ) == expected_active_count
    && atomicLoad(
      &thermal_derived[THERMAL_ACTIVE_SOURCE_RANK_COUNT_WORD]
    ) == expected_active_count;
}

fn thermal_source_cell_source_rank(
  workgroup_id: vec3<u32>,
  local_invocation_index: u32,
  num_workgroups: vec3<u32>
) -> ThermalActiveSourceRankLookup {
  if (
    workgroup_id.z != 0u
    || num_workgroups.z != 1u
    || num_workgroups.x != thermal_source_cell_batch_load(16u)
    || num_workgroups.y != thermal_source_cell_batch_load(17u)
    || workgroup_id.x >= exact_near_cell_tree[18u]
    || workgroup_id.y > (0xffffffffu - local_invocation_index) / 64u
  ) {
    return thermal_invalid_active_source_rank();
  }
  let range = ss_exact_near_cell_member_range(
    conduction_expectation,
    workgroup_id.x
  );
  if (range.admitted == 0u) {
    return thermal_invalid_active_source_rank();
  }
  let local_member = workgroup_id.y * 64u + local_invocation_index;
  if (local_member >= range.end - range.begin) {
    return thermal_invalid_active_source_rank();
  }
  return ThermalActiveSourceRankLookup(1u, range.begin + local_member);
}

fn thermal_source_cell_rank_is_projected(source_rank: u32) -> bool {
  let projection_mode = thermal_params.active_member_projection_enabled;
  if (projection_mode == THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_NONE) {
    return true;
  }
  if (source_rank >= THERMAL_SOURCE_CELL_BATCH_SOURCE_CAPACITY) {
    return false;
  }
  let ordinal = thermal_source_cell_batch_load(
    THERMAL_SOURCE_CELL_BATCH_INVERSE_OFFSET + source_rank
  );
  if (
    projection_mode == THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_LOCAL
  ) {
    if (
      source_rank >= thermal_params.particle_count
      || ordinal != source_rank
    ) {
      return false;
    }
    let local_sidecar_word =
      thermal_active_source_rank_sidecar_word(source_rank);
    return local_sidecar_word < arrayLength(&thermal_derived)
      && atomicLoad(&thermal_derived[local_sidecar_word]) == source_rank;
  }
  let expected_active_count = atomicLoad(
    &thermal_derived[THERMAL_EXPECTED_ACTIVE_MEMBER_COUNT_WORD]
  );
  if (ordinal >= expected_active_count) { return false; }
  let sidecar_word = thermal_active_source_rank_sidecar_word(ordinal);
  return sidecar_word < arrayLength(&thermal_derived)
    && atomicLoad(&thermal_derived[sidecar_word]) == source_rank;
}

fn thermal_source_cell_fail_global() {
  let source_count = thermal_params.particle_count;
  thermal_evidence_add(0u, source_count, true);
  thermal_evidence_add(0u, source_count, false);
  thermal_evidence_add(2u, source_count, true);
  thermal_evidence_add(2u, source_count, false);
  thermal_evidence_add(5u, source_count, true);
  thermal_evidence_add(5u, source_count, false);
  atomicAdd(&thermal_proposals[6u], source_count);
  atomicAdd(&thermal_proposals[7u], source_count);
}

fn thermal_source_cell_dispatch(
  budget_mode: bool,
  workgroup_id: vec3<u32>,
  local_invocation_index: u32,
  num_workgroups: vec3<u32>
) {
  let batch_ready = thermal_source_cell_batch_admitted(
    conduction_expectation
  ) && thermal_source_cell_batch_admitted(radiation_expectation);
  if (!batch_ready || !thermal_source_cell_global_projection_admitted()) {
    if (
      workgroup_id.x == 0u
      && workgroup_id.y == 0u
      && local_invocation_index == 0u
    ) {
      thermal_source_cell_fail_global();
    }
    return;
  }
  let source_rank_lookup = thermal_source_cell_source_rank(
    workgroup_id,
    local_invocation_index,
    num_workgroups
  );
  let uniform = thermal_uniform_completion_admitted();
  if (uniform) {
    let projection_mode = thermal_params.active_member_projection_enabled;
    if (
      workgroup_id.x == 0u
      && workgroup_id.y == 0u
      && local_invocation_index == 0u
    ) {
      thermal_record_uniform_completion(budget_mode);
    }
    if (
      !budget_mode
      && source_rank_lookup.admitted != 0u
      && (
        projection_mode
            != THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_ACTIVE_RANK
        || thermal_source_cell_rank_is_projected(
          source_rank_lookup.source_rank
        )
      )
    ) {
      let source = ss_exact_near_source_at_member(
        conduction_expectation,
        source_rank_lookup.source_rank
      );
      if (source.admitted == 0u) {
        thermal_fail_active_source_rank_lookup();
        return;
      }
      thermal_publish_uniform_completion_row(source.source_index);
    }
    return;
  }
  if (
    workgroup_id.x == 0u
    && workgroup_id.y == 0u
    && local_invocation_index == 0u
    && thermal_params.active_member_projection_enabled
      != THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_NONE
  ) {
    thermal_publish_dormant_projection_rows(
      atomicLoad(
        &thermal_derived[THERMAL_EXPECTED_ACTIVE_MEMBER_COUNT_WORD]
      ),
      budget_mode
    );
  }
  if (
    source_rank_lookup.admitted == 0u
    || !thermal_source_cell_rank_is_projected(
      source_rank_lookup.source_rank
    )
  ) {
    return;
  }
${sourceRowCounter}
  thermal_traverse_exact_source_rank(
    source_rank_lookup.source_rank,
    budget_mode,
    thermal_params.active_member_projection_enabled
      == THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_ACTIVE_RANK
  );
}

@compute @workgroup_size(64)
fn budget(
  @builtin(workgroup_id) workgroup_id: vec3<u32>,
  @builtin(local_invocation_index) local_invocation_index: u32,
  @builtin(num_workgroups) num_workgroups: vec3<u32>
) {
  thermal_source_cell_dispatch(
    true,
    workgroup_id,
    local_invocation_index,
    num_workgroups
  );
}

@compute @workgroup_size(64)
fn propose(
  @builtin(workgroup_id) workgroup_id: vec3<u32>,
  @builtin(local_invocation_index) local_invocation_index: u32,
  @builtin(num_workgroups) num_workgroups: vec3<u32>
) {
  thermal_source_cell_dispatch(
    false,
    workgroup_id,
    local_invocation_index,
    num_workgroups
  );
}
`;
}

export function createSchroederSpatialThermalSourceCellTreeShadowWgslForNativeTest({
  sourceCapacity,
  cellCapacity,
  nodeCapacity,
  observeTraversalCounters = true
} = {}) {
  const plan = Object.freeze({
    sourceCapacity: exactU32(
      sourceCapacity,
      'thermal source-cell WGSL sourceCapacity',
      { positive: true }
    ),
    cellCapacity: exactU32(
      cellCapacity,
      'thermal source-cell WGSL cellCapacity',
      { positive: true }
    ),
    nodeCapacity: exactU32(
      nodeCapacity,
      'thermal source-cell WGSL nodeCapacity',
      { positive: true }
    )
  });
  const bitsetRowWords = Math.ceil(plan.cellCapacity / 32);
  const inverseSourceRankOffsetWords = THERMAL_SOURCE_CELL_BATCH_HEADER_WORDS;
  const cellRowStateOffsetWords =
    inverseSourceRankOffsetWords + plan.sourceCapacity;
  const bitsetOffsetWords = cellRowStateOffsetWords + plan.cellCapacity;
  const wordLength =
    bitsetOffsetWords + plan.cellCapacity * bitsetRowWords;
  for (const [value, label] of [
    [bitsetRowWords, 'bitsetRowWords'],
    [cellRowStateOffsetWords, 'cellRowStateOffsetWords'],
    [bitsetOffsetWords, 'bitsetOffsetWords'],
    [wordLength, 'wordLength']
  ]) {
    if (!Number.isSafeInteger(value) || value < 1 || value > 0xffff_ffff) {
      throw new RangeError(
        `thermal source-cell WGSL ${label} exceeds the u32 address space`
      );
    }
  }
  const wgslPlan = Object.freeze({
    ...plan,
    bitsetRowWords,
    inverseSourceRankOffsetWords,
    cellRowStateOffsetWords,
    bitsetOffsetWords,
    wordLength
  });
  let source = schroederSpatialThermalProposalWgsl;
  const memberStartNeedle =
    '          let member_range = ss_exact_near_cell_member_range(';
  const memberEndNeedle = `          if (malformed) { break; }
        }
        if (malformed) { break; }
        y_cursor = y_end;`;
  const memberSection = singleWgslSection(
    source,
    memberStartNeedle,
    memberEndNeedle,
    'source-cell canonical member traversal'
  );
  const memberTraversalWgsl = source.slice(
    memberSection.start,
    memberSection.end
      + '          if (malformed) { break; }\n'.length
  );
  const directoryStartNeedle = `  for (
    var level_ordinal = 0u;
    level_ordinal < conduction_expectation.level_count;`;
  const directoryEndNeedle =
    '  // ULG_THERMAL_CANDIDATE_CSR_FINALIZE_CAPTURE_BEGIN';
  const directorySection = singleWgslSection(
    source,
    directoryStartNeedle,
    directoryEndNeedle,
    'source-cell direct directory traversal'
  );
  source = source.slice(0, directorySection.start)
    + createThermalSourceCellBatchTraversalWgsl({
        memberTraversalWgsl,
        observeTraversalCounters: observeTraversalCounters === true
      })
    + source.slice(directorySection.end);

  if (!source.includes(spatialThermalExactEntryPointsWgsl)) {
    throw new Error('Unable to replace native source-cell thermal entrypoints');
  }
  const exactBudgetEntryOffset = spatialThermalExactEntryPointsWgsl.indexOf(
    '@compute @workgroup_size(64)\nfn budget('
  );
  if (exactBudgetEntryOffset < 0) {
    throw new Error(
      'Unable to retain native source-cell exact traversal helpers'
    );
  }
  source = source.replace(
    spatialThermalExactEntryPointsWgsl,
    spatialThermalExactEntryPointsWgsl.slice(0, exactBudgetEntryOffset)
      + createThermalSourceCellBatchEntryPointsWgsl({
          observeTraversalCounters: observeTraversalCounters === true
        })
  );
  const unusedBinding =
    '@group(0) @binding(12) var<storage, read> mechanical_interface_receipt:\n  array<u32>;';
  const binding13 =
    '@group(0) @binding(13) var<storage, read_write> thermal_csr_control_and_peers: array<atomic<u32>>;';
  if (!source.includes(unusedBinding) || !source.includes(binding13)) {
    throw new Error('Unable to bind the native thermal source-cell tree shadow');
  }
  source = source.replace(
    unusedBinding,
    '@group(0) @binding(12) var<storage, read> exact_near_cell_tree: array<u32>;'
  );
  source = source.replaceAll(
    'mechanical_interface_receipt',
    'exact_near_cell_tree'
  );
  source = source.replace(
    binding13,
    `${binding13}
@group(0) @binding(14) var<storage, read_write> thermal_source_cell_batch: array<atomic<u32>>;`
  );
  const constantsNeedle = 'const THERMAL_PROPOSAL_HEADER_WORDS: u32 = ';
  const constantsOffset = source.indexOf(constantsNeedle);
  if (constantsOffset < 0) {
    throw new Error('Unable to install native source-cell traversal helpers');
  }
  for (const expectationName of [
    'conduction_expectation',
    'radiation_expectation'
  ]) {
    const directoryAdmission =
      `&& ss_exact_near_directory_admitted(${expectationName})`;
    if (!source.includes(directoryAdmission)) {
      throw new Error(
        `Unable to strengthen native source-cell admission for ${expectationName}`
      );
    }
    source = source.replaceAll(
      directoryAdmission,
      `${directoryAdmission}
    && ss_exact_cell_tree_admitted(${expectationName})
    && thermal_source_cell_batch_admitted(${expectationName})`
    );
  }
  source = source.slice(0, constantsOffset)
    + thermalExactCellTreeTraversalWgsl
    + createThermalSourceCellBatchControlWgsl(wgslPlan, {
        observeTraversalCounters: observeTraversalCounters === true
      })
    + source.slice(constantsOffset);
  return source;
}

export function createSchroederSpatialThermalExhaustiveShadowWgslForNativeTest() {
  let source = schroederSpatialThermalProposalWgsl;
  const directoryStartNeedle = `  for (
    var level_ordinal = 0u;
    level_ordinal < conduction_expectation.level_count;`;
  const directoryEndNeedle =
    '  // ULG_THERMAL_CANDIDATE_CSR_FINALIZE_CAPTURE_BEGIN';
  const directorySection = singleWgslSection(
    source,
    directoryStartNeedle,
    directoryEndNeedle,
    'direct directory traversal for exhaustive control'
  );
  const exhaustiveTraversal = /* wgsl */ `  // Native-test-only independent
  // control: stream every particle index without consulting cell keys,
  // member ranks, particle-to-cell mappings, or a spatial query envelope.
  // The unchanged exact pair predicate and CSR capture remain authoritative.
  for (
    var other_index = 0u;
    other_index < thermal_params.particle_count;
    other_index = other_index + 1u
  ) {
    let thermal_pair_visit = thermal_visit_fused_pair_cached(
      budget_mode,
      particle_index,
      other_index,
      self_pos_mass.xyz,
      self_mass,
      self_temperature,
      self_temperature_slope,
      self_radius_m,
      self_emissivity,
      self_gain_scale,
      self_loss_scale,
      &requested_gain_j,
      &requested_loss_j,
      &conduction_specific_energy_delta,
      &radiation_specific_energy_delta,
      &neighbor_min_temperature,
      &neighbor_max_temperature,
      &conduction_candidate_visit_count,
      &radiation_candidate_visit_count,
      &conduction_mask_hit_count,
      &radiation_mask_hit_count,
      &local_count_overflow,
      thermal_mechanical_interface_unproven()
    );
${thermalCandidateCsrCaptureCandidateWgsl}
  }
`;
  source = source.slice(0, directorySection.start)
    + exhaustiveTraversal
    + source.slice(directorySection.end);
  return source;
}

const classicThermalExactNearExpectationPreludeWgsl = /* wgsl */ `
struct SchroederSpatialExactNearExpectationV1 {
  source_count: u32,
  derivation_enabled: u32,
  support_profile_id: u32,
  chart_id: u32,
  level_count: u32,
  expected_generation_id: u32,
  expected_device_ordinal: u32,
  expected_lane_ordinal: u32,
  expected_lease_token: u32,
  expected_source_family_id: u32,
  expected_storage_generation: u32,
  expected_physics_tick: u32,
  expected_physics_substep: u32,
  expected_position_epoch: u32,
  expected_topology_epoch: u32,
  expected_chart_epoch: u32,
  expected_level_epoch: u32,
  expected_support_epoch: u32,
  min_level: i32,
  base_grid_spacing_m: f32,
  expected_cell_keys_offset_words: u32,
  expected_cell_offsets_offset_words: u32,
  expected_cell_members_offset_words: u32,
  expected_particle_to_cell_offset_words: u32,
  expected_directory_capacity_words: u32,
  expected_source_capacity: u32,
  expected_cell_capacity: u32,
};

fn ss_exact_near_finite(value: f32) -> bool {
  return value == value && abs(value) <= 3.402823466e+38;
}
`;

function createClassicThermalProposalWgsl() {
  const expectationBindings = `@group(0) @binding(6) var<uniform> conduction_expectation: SchroederSpatialExactNearExpectationV1;
@group(0) @binding(7) var<uniform> radiation_expectation: SchroederSpatialExactNearExpectationV1;
`;
  const admissionBlock = `  let exact_near_lookup = lookup_mode == 0u;
  let binned_lookup = lookup_mode == 1u && thermal_params.lookup_mode == 1u;
  var conduction_admitted = binned_lookup || (
    exact_near_lookup
    && conduction_expectation.support_profile_id
      == thermal_params.conduction_support_profile_id
    && ss_exact_near_directory_admitted(conduction_expectation)
  );
  var radiation_admitted = binned_lookup || (
    exact_near_lookup
    && radiation_expectation.support_profile_id
      == thermal_params.radiation_support_profile_id
    && ss_exact_near_directory_admitted(radiation_expectation)
  );
  let active_projection_admitted = !exact_near_lookup
    || thermal_active_member_projection_admitted();
  conduction_admitted = conduction_admitted && active_projection_admitted;
  radiation_admitted = radiation_admitted && active_projection_admitted;`;
  const traversalStart = `  if (binned_lookup) {
    let bins_length = arrayLength(&spatial_directory);`;
  const traversalEnd = `  }
  let conduction_candidate_count_admitted`;
  if (
    !schroederSpatialThermalProposalWgsl.includes(exactNearTraversalWgsl)
    || !schroederSpatialThermalProposalWgsl.includes(expectationBindings)
    || !schroederSpatialThermalProposalWgsl.includes(admissionBlock)
    || !schroederSpatialThermalProposalWgsl.includes(traversalStart)
    || !schroederSpatialThermalProposalWgsl.includes(traversalEnd)
  ) {
    throw new Error('Classic thermal proposal WGSL source markers drifted');
  }
  let source = stripThermalMechanicalInterfaceReceiptWgsl(
    stripThermalCandidateCsrWgsl(schroederSpatialThermalProposalWgsl)
  )
    .replace(exactNearTraversalWgsl, classicThermalExactNearExpectationPreludeWgsl)
    .replace(
      spatialThermalExactEntryPointsWgsl,
      classicThermalExactEntryPointsWgsl
    )
    .replace(admissionBlock, `  let exact_near_lookup = false;
  var conduction_admitted = true;
  var radiation_admitted = true;`);
  const activeRankHelpersStart = source.indexOf(
    '// ULG_THERMAL_ACTIVE_SOURCE_RANK_HELPERS_BEGIN'
  );
  const activeRankHelpersEndMarker =
    '// ULG_THERMAL_ACTIVE_SOURCE_RANK_HELPERS_END';
  const activeRankHelpersEnd = source.indexOf(
    activeRankHelpersEndMarker,
    activeRankHelpersStart
  );
  if (activeRankHelpersStart < 0 || activeRankHelpersEnd < 0) {
    throw new Error('Classic thermal active-rank helper markers drifted');
  }
  source = `${source.slice(0, activeRankHelpersStart)}${source.slice(
    activeRankHelpersEnd + activeRankHelpersEndMarker.length
  )}`;
  const start = source.indexOf(traversalStart);
  const end = source.indexOf(traversalEnd, start + traversalStart.length);
  if (start < 0 || end < 0) {
    throw new Error('Classic thermal proposal WGSL traversal markers drifted');
  }
  source = `${source.slice(0, start)}  thermal_evidence_add(15u, 1u, true);
  thermal_evidence_add(15u, 1u, false);
  for (
    var other_index = 0u;
    other_index < thermal_params.particle_count;
    other_index = other_index + 1u
  ) {
    thermal_visit_fused_pair(
      budget_mode,
      particle_index,
      other_index,
      self_pos_mass.xyz,
      self_mass,
      self_temperature,
      self_temperature_slope,
      self_radius_m,
      self_emissivity,
      self_gain_scale,
      self_loss_scale,
      &requested_gain_j,
      &requested_loss_j,
      &conduction_specific_energy_delta,
      &radiation_specific_energy_delta,
      &neighbor_min_temperature,
      &neighbor_max_temperature,
      &conduction_candidate_visit_count,
      &radiation_candidate_visit_count,
      &conduction_mask_hit_count,
      &radiation_mask_hit_count,
      &local_count_overflow
    );
  }
${
    source.slice(end + '  }\n'.length)
  }`;
  return source;
}

export const classicThermalProposalWgsl = createClassicThermalProposalWgsl();

function createClassicThermalBinnedProposalWgsl() {
  const expectationBindings = `@group(0) @binding(6) var<uniform> conduction_expectation: SchroederSpatialExactNearExpectationV1;
@group(0) @binding(7) var<uniform> radiation_expectation: SchroederSpatialExactNearExpectationV1;
`;
  const admissionBlock = `  let exact_near_lookup = lookup_mode == 0u;
  let binned_lookup = lookup_mode == 1u && thermal_params.lookup_mode == 1u;
  var conduction_admitted = binned_lookup || (
    exact_near_lookup
    && conduction_expectation.support_profile_id
      == thermal_params.conduction_support_profile_id
    && ss_exact_near_directory_admitted(conduction_expectation)
  );
  var radiation_admitted = binned_lookup || (
    exact_near_lookup
    && radiation_expectation.support_profile_id
      == thermal_params.radiation_support_profile_id
    && ss_exact_near_directory_admitted(radiation_expectation)
  );
  let active_projection_admitted = !exact_near_lookup
    || thermal_active_member_projection_admitted();
  conduction_admitted = conduction_admitted && active_projection_admitted;
  radiation_admitted = radiation_admitted && active_projection_admitted;`;
  const traversalPrefix = `  if (binned_lookup) {\n`;
  const exactTraversalBranch = `  } else {\n  for (\n    var level_ordinal = 0u;`;
  const traversalEnd = `  }\n  let conduction_candidate_count_admitted`;
  if (
    !schroederSpatialThermalProposalWgsl.includes(exactNearTraversalWgsl)
    || !schroederSpatialThermalProposalWgsl.includes(expectationBindings)
    || !schroederSpatialThermalProposalWgsl.includes(admissionBlock)
    || !schroederSpatialThermalProposalWgsl.includes(traversalPrefix)
    || !schroederSpatialThermalProposalWgsl.includes(exactTraversalBranch)
    || !schroederSpatialThermalProposalWgsl.includes(traversalEnd)
    || !schroederSpatialThermalProposalWgsl.includes(
      spatialThermalExactEntryPointsWgsl
    )
  ) {
    throw new Error('Classic binned thermal proposal WGSL source markers drifted');
  }
  let source = stripThermalMechanicalInterfaceReceiptWgsl(
    stripThermalCandidateCsrWgsl(schroederSpatialThermalProposalWgsl)
  )
    .replace(exactNearTraversalWgsl, classicThermalExactNearExpectationPreludeWgsl)
    .replace(admissionBlock, `  let exact_near_lookup = false;
  let binned_lookup = lookup_mode == 1u
    && thermal_params.lookup_mode == 1u;
  var conduction_admitted = binned_lookup;
    var radiation_admitted = binned_lookup;`)
    .replace(spatialThermalExactEntryPointsWgsl, '');
  const activeRankHelpersStart = source.indexOf(
    '// ULG_THERMAL_ACTIVE_SOURCE_RANK_HELPERS_BEGIN'
  );
  const activeRankHelpersEndMarker =
    '// ULG_THERMAL_ACTIVE_SOURCE_RANK_HELPERS_END';
  const activeRankHelpersEnd = source.indexOf(
    activeRankHelpersEndMarker,
    activeRankHelpersStart
  );
  if (activeRankHelpersStart < 0 || activeRankHelpersEnd < 0) {
    throw new Error('Classic binned thermal active-rank helper markers drifted');
  }
  source = `${source.slice(0, activeRankHelpersStart)}${source.slice(
    activeRankHelpersEnd + activeRankHelpersEndMarker.length
  )}`;
  const traversalStart = source.indexOf(traversalPrefix);
  const exactBranchStart = source.indexOf(
    exactTraversalBranch,
    traversalStart + traversalPrefix.length
  );
  const traversalEndStart = source.indexOf(
    traversalEnd,
    exactBranchStart + exactTraversalBranch.length
  );
  if (
    traversalStart < 0
    || exactBranchStart < 0
    || traversalEndStart < 0
  ) {
    throw new Error('Classic binned thermal traversal markers drifted');
  }
  const binnedTraversal = source.slice(
    traversalStart + traversalPrefix.length,
    exactBranchStart
  );
  source = `${source.slice(0, traversalStart)}${binnedTraversal}${
    source.slice(traversalEndStart + '  }\n'.length)
  }`;
  const nestedPreflight = `      for (var oz = -scan_radius; oz <= scan_radius; oz = oz + 1i) {
        let nz = center.z + oz;
        if (nz < 0i || nz >= i32(thermal_params.bin_nz)) { continue; }
        for (var oy = -scan_radius; oy <= scan_radius; oy = oy + 1i) {
          let ny = center.y + oy;
          if (ny < 0i || ny >= i32(thermal_params.bin_ny)) { continue; }
          for (var ox = -scan_radius; ox <= scan_radius; ox = ox + 1i) {
            let nx = center.x + ox;
            if (nx < 0i || nx >= i32(thermal_params.bin_nx)) { continue; }
            let cell = (u32(nz) * thermal_params.bin_ny + u32(ny))
              * thermal_params.bin_nx + u32(nx);
            if (spatial_directory[cell] > bin_capacity) {
              use_exhaustive_fallback = true;
            }
          }
        }
      }`;
  const flattenedPreflight = `      let scan_width = u32(scan_radius * 2i + 1i);
      let scan_plane = scan_width * scan_width;
      let scan_cell_count = scan_plane * scan_width;
      for (var ordinal = 0u; ordinal < scan_cell_count; ordinal = ordinal + 1u) {
        let ox = i32(ordinal % scan_width) - scan_radius;
        let oy = i32((ordinal / scan_width) % scan_width) - scan_radius;
        let oz = i32(ordinal / scan_plane) - scan_radius;
        let nz = center.z + oz;
        if (nz < 0i || nz >= i32(thermal_params.bin_nz)) { continue; }
        let ny = center.y + oy;
        if (ny < 0i || ny >= i32(thermal_params.bin_ny)) { continue; }
        let nx = center.x + ox;
        if (nx < 0i || nx >= i32(thermal_params.bin_nx)) { continue; }
        let cell = (u32(nz) * thermal_params.bin_ny + u32(ny))
          * thermal_params.bin_nx + u32(nx);
        if (spatial_directory[cell] > bin_capacity) {
          use_exhaustive_fallback = true;
        }
      }`;
  const nestedGather = `      for (var oz = -scan_radius; oz <= scan_radius; oz = oz + 1i) {
        let nz = center.z + oz;
        if (nz < 0i || nz >= i32(thermal_params.bin_nz)) { continue; }
        for (var oy = -scan_radius; oy <= scan_radius; oy = oy + 1i) {
          let ny = center.y + oy;
          if (ny < 0i || ny >= i32(thermal_params.bin_ny)) { continue; }
          for (var ox = -scan_radius; ox <= scan_radius; ox = ox + 1i) {
            let nx = center.x + ox;
            if (nx < 0i || nx >= i32(thermal_params.bin_nx)) { continue; }
            let cell = (u32(nz) * thermal_params.bin_ny + u32(ny))
              * thermal_params.bin_nx + u32(nx);
            let admitted_count = min(spatial_directory[cell], bin_capacity);
            for (var slot = 0u; slot < admitted_count; slot = slot + 1u) {
              let other_index = spatial_directory[
                total_cells + cell * bin_capacity + slot
              ];
              thermal_visit_fused_pair(
                budget_mode,
                particle_index,
                other_index,
                self_pos_mass.xyz,
                self_mass,
                self_temperature,
                self_temperature_slope,
                self_radius_m,
                self_emissivity,
                self_gain_scale,
                self_loss_scale,
                &requested_gain_j,
                &requested_loss_j,
                &conduction_specific_energy_delta,
                &radiation_specific_energy_delta,
                &neighbor_min_temperature,
                &neighbor_max_temperature,
                &conduction_candidate_visit_count,
                &radiation_candidate_visit_count,
                &conduction_mask_hit_count,
                &radiation_mask_hit_count,
                &local_count_overflow
              );
            }
          }
        }
      }`;
  const flattenedGather = `      let scan_width = u32(scan_radius * 2i + 1i);
      let scan_plane = scan_width * scan_width;
      let scan_cell_count = scan_plane * scan_width;
      for (var ordinal = 0u; ordinal < scan_cell_count; ordinal = ordinal + 1u) {
        let ox = i32(ordinal % scan_width) - scan_radius;
        let oy = i32((ordinal / scan_width) % scan_width) - scan_radius;
        let oz = i32(ordinal / scan_plane) - scan_radius;
        let nz = center.z + oz;
        if (nz < 0i || nz >= i32(thermal_params.bin_nz)) { continue; }
        let ny = center.y + oy;
        if (ny < 0i || ny >= i32(thermal_params.bin_ny)) { continue; }
        let nx = center.x + ox;
        if (nx < 0i || nx >= i32(thermal_params.bin_nx)) { continue; }
        let cell = (u32(nz) * thermal_params.bin_ny + u32(ny))
          * thermal_params.bin_nx + u32(nx);
        let admitted_count = min(spatial_directory[cell], bin_capacity);
        for (var slot = 0u; slot < admitted_count; slot = slot + 1u) {
          let other_index = spatial_directory[
            total_cells + cell * bin_capacity + slot
          ];
          thermal_visit_fused_pair(
            budget_mode,
            particle_index,
            other_index,
            self_pos_mass.xyz,
            self_mass,
            self_temperature,
            self_temperature_slope,
            self_radius_m,
            self_emissivity,
            self_gain_scale,
            self_loss_scale,
            &requested_gain_j,
            &requested_loss_j,
            &conduction_specific_energy_delta,
            &radiation_specific_energy_delta,
            &neighbor_min_temperature,
            &neighbor_max_temperature,
            &conduction_candidate_visit_count,
            &radiation_candidate_visit_count,
            &conduction_mask_hit_count,
            &radiation_mask_hit_count,
            &local_count_overflow
          );
        }
      }`;
  if (!source.includes(nestedPreflight) || !source.includes(nestedGather)) {
    throw new Error('Classic binned thermal loop markers drifted');
  }
  source = source
    .replace(nestedPreflight, flattenedPreflight)
    .replace(nestedGather, flattenedGather);
  const compactTraversalStart = source.indexOf(
    '    let bins_length = arrayLength(&spatial_directory);'
  );
  const compactTraversalEnd = source.indexOf(
    '  let conduction_candidate_count_admitted',
    compactTraversalStart
  );
  if (compactTraversalStart < 0 || compactTraversalEnd < 0) {
    throw new Error('Classic compact binned traversal markers drifted');
  }
  const compactTraversal = `  let bins_length = arrayLength(&spatial_directory);
  let total_cells = thermal_params.bin_cell_count;
  let bin_capacity = thermal_params.bin_capacity;
  let dimensions_ready = thermal_params.bin_nx > 0u
    && thermal_params.bin_ny > 0u
    && thermal_params.bin_nz > 0u
    && thermal_params.bin_nx <= 0xffffffffu / thermal_params.bin_ny
    && thermal_params.bin_nx * thermal_params.bin_ny
      <= 0xffffffffu / thermal_params.bin_nz
    && thermal_params.bin_nx * thermal_params.bin_ny
      * thermal_params.bin_nz == total_cells;
  let storage_ready = dimensions_ready
    && total_cells > 0u
    && bin_capacity > 0u
    && total_cells <= bins_length
    && bin_capacity <= (bins_length - total_cells) / total_cells;
  let raw_scan_radius = ceil(
    query_radius_m / max(thermal_params.bin_cell_size_m, 1.0e-9)
  );
  var use_exhaustive_fallback = !storage_ready
    || !ss_exact_near_finite(thermal_params.bin_cell_size_m)
    || thermal_params.bin_cell_size_m <= 0.0
    || !ss_exact_near_finite(raw_scan_radius)
    || raw_scan_radius < 0.0
    || raw_scan_radius > f32(thermal_params.max_bin_scan_radius_cells);
  var scan_radius = 0i;
  var scan_width = 1u;
  var scan_plane = 1u;
  var scan_cell_count = 1u;
  var center = vec3<i32>(0i);
  if (!use_exhaustive_fallback) {
    scan_radius = i32(raw_scan_radius);
    scan_width = u32(scan_radius * 2i + 1i);
    scan_plane = scan_width * scan_width;
    scan_cell_count = scan_plane * scan_width;
    let inv_cell = 1.0 / thermal_params.bin_cell_size_m;
    center = vec3<i32>(
      i32(clamp(
        u32(max(self_pos_mass.x, 0.0) * inv_cell),
        0u,
        thermal_params.bin_nx - 1u
      )),
      i32(clamp(
        u32(max(self_pos_mass.y, 0.0) * inv_cell),
        0u,
        thermal_params.bin_ny - 1u
      )),
      i32(clamp(
        u32(max(self_pos_mass.z, 0.0) * inv_cell),
        0u,
        thermal_params.bin_nz - 1u
      ))
    );
    for (var ordinal = 0u; ordinal < scan_cell_count; ordinal = ordinal + 1u) {
      let ox = i32(ordinal % scan_width) - scan_radius;
      let oy = i32((ordinal / scan_width) % scan_width) - scan_radius;
      let oz = i32(ordinal / scan_plane) - scan_radius;
      let cell_position = center + vec3<i32>(ox, oy, oz);
      if (
        cell_position.x < 0i
        || cell_position.y < 0i
        || cell_position.z < 0i
        || cell_position.x >= i32(thermal_params.bin_nx)
        || cell_position.y >= i32(thermal_params.bin_ny)
        || cell_position.z >= i32(thermal_params.bin_nz)
      ) { continue; }
      let cell = (
        u32(cell_position.z) * thermal_params.bin_ny
          + u32(cell_position.y)
      ) * thermal_params.bin_nx + u32(cell_position.x);
      if (spatial_directory[cell] > bin_capacity) {
        use_exhaustive_fallback = true;
      }
    }
  }
  if (use_exhaustive_fallback) {
    thermal_evidence_add(15u, 1u, true);
    thermal_evidence_add(15u, 1u, false);
  }
  let safe_bin_capacity = max(bin_capacity, 1u);
  let binned_candidate_span = scan_cell_count * safe_bin_capacity;
  let traversal_count = select(
    binned_candidate_span,
    thermal_params.particle_count,
    use_exhaustive_fallback
  );
  for (var cursor = 0u; cursor < traversal_count; cursor = cursor + 1u) {
    var other_index = cursor;
    var visit = use_exhaustive_fallback;
    if (!use_exhaustive_fallback) {
      let ordinal = cursor / safe_bin_capacity;
      let slot = cursor % safe_bin_capacity;
      let ox = i32(ordinal % scan_width) - scan_radius;
      let oy = i32((ordinal / scan_width) % scan_width) - scan_radius;
      let oz = i32(ordinal / scan_plane) - scan_radius;
      let cell_position = center + vec3<i32>(ox, oy, oz);
      let cell_in_bounds = cell_position.x >= 0i
        && cell_position.y >= 0i
        && cell_position.z >= 0i
        && cell_position.x < i32(thermal_params.bin_nx)
        && cell_position.y < i32(thermal_params.bin_ny)
        && cell_position.z < i32(thermal_params.bin_nz);
      if (cell_in_bounds) {
        let cell = (
          u32(cell_position.z) * thermal_params.bin_ny
            + u32(cell_position.y)
        ) * thermal_params.bin_nx + u32(cell_position.x);
        let admitted_count = min(spatial_directory[cell], bin_capacity);
        if (slot < admitted_count) {
          other_index = spatial_directory[
            total_cells + cell * bin_capacity + slot
          ];
          visit = true;
        }
      }
    }
    if (!visit) { continue; }
    thermal_visit_fused_pair(
      budget_mode,
      particle_index,
      other_index,
      self_pos_mass.xyz,
      self_mass,
      self_temperature,
      self_temperature_slope,
      self_radius_m,
      self_emissivity,
      self_gain_scale,
      self_loss_scale,
      &requested_gain_j,
      &requested_loss_j,
      &conduction_specific_energy_delta,
      &radiation_specific_energy_delta,
      &neighbor_min_temperature,
      &neighbor_max_temperature,
      &conduction_candidate_visit_count,
      &radiation_candidate_visit_count,
      &conduction_mask_hit_count,
      &radiation_mask_hit_count,
      &local_count_overflow
    );
  }
`;
  source = `${source.slice(0, compactTraversalStart)}${compactTraversal}${
    source.slice(compactTraversalEnd)
  }`;
  return source;
}

export const classicThermalBinnedProposalWgsl =
  createClassicThermalBinnedProposalWgsl();

export const classicThermalCandidateBuildWgsl = /* wgsl */ `
struct ThermalProposalParams {
  particle_count: u32,
  material_count: u32,
  response_count: u32,
  conduction_support_profile_id: u32,
  radiation_support_profile_id: u32,
  active_member_projection_enabled: u32,
  dt_s: f32,
  smoothing_length_m: f32,
  conduction_rate: f32,
  radiation_pair_range_radii: f32,
  stefan_boltzmann_w_per_m2_k4: f32,
  candidate_capacity: u32,
  lookup_mode: u32,
  bin_capacity: u32,
  bin_nx: u32,
  bin_ny: u32,
  bin_nz: u32,
  bin_cell_count: u32,
  bin_cell_size_m: f32,
  max_bin_scan_radius_cells: u32,
  mechanical_interface_receipt_required: u32,
  mechanical_interface_selected_level: i32,
};

@group(0) @binding(0) var<storage, read> source_state: array<vec4<f32>>;
@group(0) @binding(1) var<storage, read> thermal_derived: array<u32>;
@group(0) @binding(2) var<storage, read> source_bins: array<u32>;
@group(0) @binding(3) var<storage, read_write> candidate_directory: array<u32>;
@group(0) @binding(4) var<uniform> thermal_params: ThermalProposalParams;

fn finite_value(value: f32) -> bool {
  return value == value && abs(value) <= 3.402823466e+38;
}

@compute @workgroup_size(64)
fn build(@builtin(global_invocation_id) global_id: vec3<u32>) {
  let particle = global_id.x;
  if (particle >= thermal_params.particle_count) { return; }
  let count_offset = particle;
  let state_row = source_state[particle * 2u];
  if (state_row.w <= 0.0) {
    candidate_directory[count_offset] = 0u;
    return;
  }
  let derived_row = ${SCHROEDER_SPATIAL_THERMAL_DERIVED_HEADER_WORDS}u
    + particle * ${SCHROEDER_SPATIAL_THERMAL_DERIVED_ROW_WORDS}u;
  let self_radius_m = bitcast<f32>(thermal_derived[derived_row + 2u]);
  let global_max_radius_m = bitcast<f32>(thermal_derived[0u]);
  let conduction_radius_m = max(
    2.0 * thermal_params.smoothing_length_m,
    self_radius_m + global_max_radius_m
  );
  let radiation_radius_m = thermal_params.radiation_pair_range_radii
    * (self_radius_m + global_max_radius_m);
  let query_radius_m = max(conduction_radius_m, radiation_radius_m);
  let total_cells = thermal_params.bin_cell_count;
  let bin_capacity = thermal_params.bin_capacity;
  let raw_scan_radius = ceil(
    query_radius_m / max(thermal_params.bin_cell_size_m, 1.0e-9)
  );
  if (
    thermal_params.lookup_mode != 1u
    || thermal_params.candidate_capacity == 0u
    || total_cells == 0u
    || bin_capacity == 0u
    || thermal_params.bin_nx == 0u
    || thermal_params.bin_ny == 0u
    || thermal_params.bin_nz == 0u
    || !finite_value(query_radius_m)
    || query_radius_m <= 0.0
    || !finite_value(thermal_params.bin_cell_size_m)
    || thermal_params.bin_cell_size_m <= 0.0
    || !finite_value(raw_scan_radius)
    || raw_scan_radius < 0.0
    || raw_scan_radius > f32(thermal_params.max_bin_scan_radius_cells)
  ) {
    candidate_directory[count_offset] = ${CLASSIC_THERMAL_CANDIDATE_OVERFLOW}u;
    return;
  }
  let scan_radius = i32(raw_scan_radius);
  let inverse_cell = 1.0 / thermal_params.bin_cell_size_m;
  let center = vec3<i32>(
    i32(clamp(
      u32(max(state_row.x, 0.0) * inverse_cell),
      0u,
      thermal_params.bin_nx - 1u
    )),
    i32(clamp(
      u32(max(state_row.y, 0.0) * inverse_cell),
      0u,
      thermal_params.bin_ny - 1u
    )),
    i32(clamp(
      u32(max(state_row.z, 0.0) * inverse_cell),
      0u,
      thermal_params.bin_nz - 1u
    ))
  );
  var candidate_count = 0u;
  var overflow = false;
  for (
    var oz = -${CLASSIC_THERMAL_MAX_BIN_SCAN_RADIUS_CELLS}i;
    oz <= ${CLASSIC_THERMAL_MAX_BIN_SCAN_RADIUS_CELLS}i;
    oz = oz + 1i
  ) {
    if (oz < -scan_radius || oz > scan_radius) { continue; }
    let nz = center.z + oz;
    if (nz < 0i || nz >= i32(thermal_params.bin_nz)) { continue; }
    for (
      var oy = -${CLASSIC_THERMAL_MAX_BIN_SCAN_RADIUS_CELLS}i;
      oy <= ${CLASSIC_THERMAL_MAX_BIN_SCAN_RADIUS_CELLS}i;
      oy = oy + 1i
    ) {
      if (oy < -scan_radius || oy > scan_radius) { continue; }
      let ny = center.y + oy;
      if (ny < 0i || ny >= i32(thermal_params.bin_ny)) { continue; }
      for (
        var ox = -${CLASSIC_THERMAL_MAX_BIN_SCAN_RADIUS_CELLS}i;
        ox <= ${CLASSIC_THERMAL_MAX_BIN_SCAN_RADIUS_CELLS}i;
        ox = ox + 1i
      ) {
        if (ox < -scan_radius || ox > scan_radius) { continue; }
        let nx = center.x + ox;
        if (nx < 0i || nx >= i32(thermal_params.bin_nx)) { continue; }
        let cell = (u32(nz) * thermal_params.bin_ny + u32(ny))
          * thermal_params.bin_nx + u32(nx);
        let resident_count = source_bins[cell];
        if (resident_count > bin_capacity) {
          overflow = true;
          break;
        }
        for (var slot = 0u; slot < resident_count; slot = slot + 1u) {
          if (candidate_count >= thermal_params.candidate_capacity) {
            overflow = true;
            break;
          }
          candidate_directory[
            thermal_params.particle_count
              + particle * thermal_params.candidate_capacity
              + candidate_count
          ] = source_bins[total_cells + cell * bin_capacity + slot];
          candidate_count = candidate_count + 1u;
        }
        if (overflow) { break; }
      }
      if (overflow) {
        break;
      }
    }
    if (overflow) { break; }
  }
  candidate_directory[count_offset] = select(
    candidate_count,
    ${CLASSIC_THERMAL_CANDIDATE_OVERFLOW}u,
    overflow
  );
}
`;

function createClassicThermalCandidateProposalWgsl() {
  const traversalStart = `  thermal_evidence_add(15u, 1u, true);
  thermal_evidence_add(15u, 1u, false);
  for (
    var other_index = 0u;
    other_index < thermal_params.particle_count;
    other_index = other_index + 1u
  ) {`;
  const traversalEnd = `  }
  let conduction_candidate_count_admitted`;
  const binnedEntryPoints = `@compute @workgroup_size(64)
fn budget_binned(@builtin(global_invocation_id) global_id: vec3<u32>) {
  if (global_id.x >= thermal_params.particle_count) { return; }
  thermal_traverse_particle(global_id.x, true, 1u, false);
}

@compute @workgroup_size(64)
fn propose_binned(@builtin(global_invocation_id) global_id: vec3<u32>) {
  if (global_id.x >= thermal_params.particle_count) { return; }
  thermal_traverse_particle(global_id.x, false, 1u, false);
}
`;
  const start = classicThermalProposalWgsl.indexOf(traversalStart);
  const end = classicThermalProposalWgsl.indexOf(
    traversalEnd,
    start + traversalStart.length
  );
  if (
    start < 0
    || end < 0
    || !classicThermalProposalWgsl.includes(binnedEntryPoints)
  ) {
    throw new Error('Classic thermal candidate proposal WGSL markers drifted');
  }
  const candidateTraversal = `  let stored_candidate_count = spatial_directory[particle_index];
  let use_exhaustive_fallback = thermal_params.candidate_capacity == 0u
    || stored_candidate_count == ${CLASSIC_THERMAL_CANDIDATE_OVERFLOW}u
    || stored_candidate_count > thermal_params.candidate_capacity;
  if (use_exhaustive_fallback) {
    thermal_evidence_add(15u, 1u, true);
    thermal_evidence_add(15u, 1u, false);
  }
  let traversal_count = select(
    stored_candidate_count,
    thermal_params.particle_count,
    use_exhaustive_fallback
  );
  for (var cursor = 0u; cursor < traversal_count; cursor = cursor + 1u) {
    var other_index = cursor;
    if (!use_exhaustive_fallback) {
      other_index = spatial_directory[
        thermal_params.particle_count
          + particle_index * thermal_params.candidate_capacity
          + cursor
      ];
    }
    thermal_visit_fused_pair(
      budget_mode,
      particle_index,
      other_index,
      self_pos_mass.xyz,
      self_mass,
      self_temperature,
      self_temperature_slope,
      self_radius_m,
      self_emissivity,
      self_gain_scale,
      self_loss_scale,
      &requested_gain_j,
      &requested_loss_j,
      &conduction_specific_energy_delta,
      &radiation_specific_energy_delta,
      &neighbor_min_temperature,
      &neighbor_max_temperature,
      &conduction_candidate_visit_count,
      &radiation_candidate_visit_count,
      &conduction_mask_hit_count,
      &radiation_mask_hit_count,
      &local_count_overflow
    );`;
  return `${classicThermalProposalWgsl.slice(0, start)}${candidateTraversal}${
    classicThermalProposalWgsl.slice(end)
  }`.replace(binnedEntryPoints, '');
}

export const classicThermalCandidateProposalWgsl =
  createClassicThermalCandidateProposalWgsl();

function resolveThermalResponseUpload(device, upload) {
  if (
    upload?.schema !== ULG_SPH_GPU_THERMAL_RESPONSE_GRAPH_BUFFER_SET_SCHEMA
    || upload.status !== 'webgpu-uploaded'
    || upload.destroyed === true
  ) {
    throw new TypeError(
      'Canonical thermal proposals require one live SPH thermal response/graph upload'
    );
  }
  const materialCount = exactU32(upload.materialCount, 'thermalResponseGraphUpload.materialCount');
  const responseCount = exactU32(upload.responseCount, 'thermalResponseGraphUpload.responseCount');
  if (typeof upload.contentFingerprint !== 'string' || upload.contentFingerprint.length === 0) {
    throw new TypeError(
      'Canonical thermal proposals require phase-response content provenance'
    );
  }
  return Object.freeze({
    materialCount,
    responseCount,
    contentFingerprint: upload.contentFingerprint,
    contentFingerprintToken: stringFingerprintU32(upload.contentFingerprint),
    responseRecordBuffer: requireBuffer(
      device,
      upload.responseRecordBuffer,
      'thermalResponseGraphUpload.responseRecordBuffer',
      materialCount * 2 * 4 * Float32Array.BYTES_PER_ELEMENT
    ),
    responseBuffer: requireBuffer(
      device,
      upload.responseBuffer,
      'thermalResponseGraphUpload.responseBuffer',
      responseCount * 4 * 4 * Float32Array.BYTES_PER_ELEMENT
    ),
    responseThermalConductivityBuffer: requireBuffer(
      device,
      upload.responseThermalConductivityBuffer,
      'thermalResponseGraphUpload.responseThermalConductivityBuffer',
      responseCount * Float32Array.BYTES_PER_ELEMENT
    ),
    graphNodeBuffer: requireBuffer(
      device,
      upload.graphNodeBuffer,
      'thermalResponseGraphUpload.graphNodeBuffer'
    ),
    graphSampleBuffer: requireBuffer(
      device,
      upload.graphSampleBuffer,
      'thermalResponseGraphUpload.graphSampleBuffer'
    )
  });
}

function authenticateThermalConsumers(device, generation) {
  return SCHROEDER_SPATIAL_THERMAL_CONSUMERS.map(
    ({ consumerId, supportProfileId }) => {
      const authentication = resolveSchroederSpatialExactNearConsumerGeneration(
        generation,
        {
          device,
          runtime: generation?.runtime,
          consumerId,
          supportProfileId,
          expectedTraversalCount: 2,
          sourceBuffer: generation?.source?.sourceBuffer
            ?? generation?.source?.activeNodeBuffer
        }
      );
      if (authentication?.ready !== true || authentication.authenticated !== true) {
        const error = new Error(
          authentication?.reason
          || `Canonical spatial thermal consumer ${consumerId} was not authenticated`
        );
        error.code = 'ERR_SCHROEDER_SPATIAL_THERMAL_AUTHENTICATION';
        throw error;
      }
      return authentication;
    }
  );
}

function createThermalProposalSourceAuthority({
  device,
  generation,
  transaction,
  sphParticleUpload,
  mlsMpmParticleUpload,
  particleCount
}) {
  if (!validateSchroederSpatialEpochTransactionSourceFamily(transaction, {
    generation,
    sphParticleUpload,
    mlsMpmParticleUpload
  })) {
    const error = new Error(
      'Canonical thermal proposal source does not match the transaction-owned immutable x_n family'
    );
    error.code = 'ERR_SCHROEDER_SPATIAL_THERMAL_SOURCE_AUTHORITY';
    throw error;
  }
  const execution = generation.execution;
  const authority = Object.freeze({
    schema: ULG_THERMAL_PROPOSAL_SOURCE_AUTHORITY_SCHEMA,
    status: 'thermal-proposal-source-authority-ready',
    positionAuthority: 'immutable-pre-integration-x-n',
    device,
    transaction,
    generation,
    generationId: execution.generationId,
    particleCount,
    stateStrideFloats: 8,
    thermoStrideFloats: 12,
    stateBufferByteLength: particleCount * 8 * Float32Array.BYTES_PER_ELEMENT,
    thermoBufferByteLength: particleCount * 12 * Float32Array.BYTES_PER_ELEMENT,
    stateBuffer: sphParticleUpload.stateBuffer,
    thermoBuffer: sphParticleUpload.thermoBuffer,
    identityBuffer: sphParticleUpload.identityBuffer ?? null,
    mechanicsBuffer: mlsMpmParticleUpload.mechanicsBuffer,
    epochIdentity: Object.freeze(Object.fromEntries(
      [
        'storageGeneration',
        'physicsTick',
        'physicsSubstep',
        'positionEpoch',
        'topologyEpoch',
        'chartEpoch',
        'levelEpoch',
        'supportEpoch'
      ].map((field) => [field, execution[field]])
    )),
    sourceCaptureOrdinal: execution.buildOrdinal
  });
  thermalProposalSourceAuthorities.set(authority, {
    active: true,
    device,
    generation
  });
  return authority;
}

export function isLiveThermalProposalSourceAuthority(authority, {
  device = null,
  generation = null,
  generationConsumerLease = null,
  stateBuffer = null,
  thermoBuffer = null,
  particleCount = null
} = {}) {
  const record = thermalProposalSourceAuthorities.get(authority);
  return Boolean(
    authority
    && record?.active === true
    && record.device === authority.device
    && record.generation === authority.generation
    && authority.schema === ULG_THERMAL_PROPOSAL_SOURCE_AUTHORITY_SCHEMA
    && authority.status === 'thermal-proposal-source-authority-ready'
    && authority.positionAuthority === 'immutable-pre-integration-x-n'
    && (device == null || authority.device === device)
    && (generation == null || authority.generation === generation)
    && (stateBuffer == null || authority.stateBuffer === stateBuffer)
    && (thermoBuffer == null || authority.thermoBuffer === thermoBuffer)
    && (particleCount == null || authority.particleCount === particleCount)
    && (
      authority.generation?.releaseScheduled !== true
      || ownsSchroederSpatialEpochGenerationConsumerLease(
        generationConsumerLease,
        authority.generation
      )
    )
    && authority.generation?.execution?.released !== true
  );
}

/**
 * Prepare authenticated resident evidence and an arena lease without encoding
 * or submitting the thermal law. The matched-time materializer later evaluates
 * the exact current state over the retained immutable-x_n directory and the
 * caller encodes that producer immediately before canonical apply.
 */
function resolveMechanicalContactInterfaceReceipt({
  device,
  generation,
  receipt,
  particleCount,
  thermoBuffer
}) {
  if (receipt == null) return null;
  const execution = generation?.execution;
  const admitted = Boolean(
    receipt?.schema
      === ULG_SCHROEDER_SPATIAL_MECHANICAL_INTERFACE_RECEIPT_SCHEMA
    && receipt.ready === true
    && receipt.failClosed === true
    && receipt.generation === generation
    && receipt.device === device
    && receipt.released !== true
    && receipt.releaseScheduled !== true
    && receipt.generationId === execution?.generationId
    && receipt.storageGeneration === execution?.storageGeneration
    && receipt.physicsTick === execution?.physicsTick
    && receipt.physicsSubstep === execution?.physicsSubstep
    && receipt.positionEpoch === execution?.positionEpoch
    && receipt.topologyEpoch === execution?.topologyEpoch
    && receipt.supportEpoch === execution?.supportEpoch
    && receipt.particleCount === particleCount
    && receipt.headerWords
      === SCHROEDER_SPATIAL_MECHANICAL_INTERFACE_RECEIPT_HEADER_WORDS
    && receipt.rowWords
      === SCHROEDER_SPATIAL_MECHANICAL_INTERFACE_RECEIPT_ROW_WORDS
    && receipt.indexAlgorithm
      === SCHROEDER_SPATIAL_MECHANICAL_INTERFACE_RECEIPT_INDEX_ALGORITHM_SOURCE_LOCAL_LINEAR_PROBE
    && receipt.indexSlotsPerPublishedRow
      === SCHROEDER_SPATIAL_MECHANICAL_INTERFACE_RECEIPT_INDEX_SLOTS_PER_ROW
    && receipt.sourceThermoBuffer === thermoBuffer
    && webGpuBufferMatchesDevice(receipt.buffer, device)
  );
  if (!admitted) {
    const error = new TypeError(
      'Canonical thermal interface conduction requires the live exact mechanical contact-interface receipt'
    );
    error.code =
      'ERR_SCHROEDER_SPATIAL_THERMAL_MECHANICAL_INTERFACE_RECEIPT';
    throw error;
  }
  return receipt;
}

export function runSchroederSpatialThermalProposalWebGpu({
  device,
  generation,
  schroederSpatialEpochTransaction,
  sphParticleState,
  sphParticleUpload,
  mlsMpmParticleUpload,
  mechanicalContactInterfaceReceipt = null,
  thermalResponseGraphUpload,
  dtS = 0,
  smoothingLengthM = sphParticleState?.smoothingLengthM ?? 0,
  conductionRate = PAIR_CONDUCTION_RATE_DEFAULT,
  exactEnergyLedger = false,
  thermalPotential = null,
  thermalDormancy = null,
  boxDimsM = null,
  wallTemperaturesK = null,
  wallReservoirAuthority = null,
  wallRate = null
} = {}) {
  if (!device?.createBuffer || !device?.createCommandEncoder || !device.queue?.writeBuffer) {
    throw new TypeError('Canonical thermal proposals require a WebGPU-like device');
  }
  if (typeof exactEnergyLedger !== 'boolean') {
    throw new TypeError('exactEnergyLedger must be an explicit boolean');
  }
  if (lostThermalProposalDevices.has(device)) {
    throw new Error('Canonical thermal proposal device is already lost');
  }
  const particleCount = exactU32(
    sphParticleState?.particleCount,
    'sphParticleState.particleCount',
    { positive: true }
  );
  if (generation?.source?.sourceCount !== particleCount) {
    throw new RangeError(
      'Canonical thermal proposal particle count must match the frozen spatial source count'
    );
  }
  const thermalProposalSourceAuthority = createThermalProposalSourceAuthority({
    device,
    generation,
    transaction: schroederSpatialEpochTransaction,
    sphParticleUpload,
    mlsMpmParticleUpload,
    particleCount
  });
  const stateBuffer = requireBuffer(
    device,
    sphParticleUpload?.stateBuffer,
    'sphParticleUpload.stateBuffer',
    particleCount * 2 * 4 * Float32Array.BYTES_PER_ELEMENT
  );
  const thermoBuffer = requireBuffer(
    device,
    sphParticleUpload?.thermoBuffer,
    'sphParticleUpload.thermoBuffer',
    particleCount * 3 * 4 * Float32Array.BYTES_PER_ELEMENT
  );
  const contactInterfaceReceipt = resolveMechanicalContactInterfaceReceipt({
    device,
    generation,
    receipt: mechanicalContactInterfaceReceipt,
    particleCount,
    thermoBuffer
  });
  const responseUpload = resolveThermalResponseUpload(device, thermalResponseGraphUpload);
  const potentialBindings = thermalPotential
    ? thermalPotentialGpuBindings(thermalPotential, device, thermalResponseGraphUpload) : null;
  const preparedLawConfig = normalizeThermalLawConfig({
    dtS,
    smoothingLengthM,
    conductionRate
  });
  const thermalDormancyConfig = normalizeThermalDormancyConfig(
    // G4 dormancy now consumes the per-source G6 temperature uncertainty band
    // [T - dT, T + dT], keeping uncertainty-straddling sources conservatively active.
    thermalDormancy,
    preparedLawConfig.smoothingLengthM
  );
  const authentications = authenticateThermalConsumers(device, generation);
  const conductionAuthentication = authentications[0];
  const radiationAuthentication = authentications[1];
  const execution = generation.execution;
  const directoryV2 =
    execution?.schema === ULG_SCHROEDER_SPATIAL_EPOCH_V2_SCHEMA
    && execution?.abiVersion === SCHROEDER_SPATIAL_EPOCH_V2_VERSION;
  if (
    (
      execution?.schema === ULG_SCHROEDER_SPATIAL_EPOCH_V2_SCHEMA
      || execution?.abiVersion === SCHROEDER_SPATIAL_EPOCH_V2_VERSION
    )
    && !directoryV2
  ) {
    throw new TypeError(
      'Canonical thermal directory-v2 execution schema/version is inconsistent'
    );
  }
  const directoryAbiVersion = directoryV2
    ? SCHROEDER_SPATIAL_EPOCH_V2_VERSION
    : SCHROEDER_SPATIAL_EPOCH_VERSION;
  const aggregateView = generation?.aggregateView ?? null;
  const generationActiveRankView = generation?.activeRankView ?? null;
  const activeRankView = generationActiveRankView
    ?? execution.activeRankView
    ?? null;
  let activeSourceView = null;
  let activeSourceCountAuthority = null;
  let activeSourceViewAdmissionStatus = directoryV2
    ? 'schroeder-spatial-active-source-view-not-authenticated'
    : 'schroeder-spatial-active-source-view-not-applicable';
  let activeSourceProjectionMode =
    SCHROEDER_SPATIAL_THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_LOCAL;
  let activeProjectionViewBuffer = execution.directoryBuffer;
  let activeRankViewAdmissionStatus = activeRankView
    ? 'schroeder-spatial-active-rank-view-not-selected'
    : 'schroeder-spatial-active-rank-view-absent';
  if (directoryV2) {
    activeSourceView = execution.activeSourceView ?? generation.activeSourceView;
    activeSourceCountAuthority = execution.activeSourceCountAuthority ?? null;
    const activeSourceAdmission =
      validateSchroederSpatialActiveSourceViewDescriptor(
        activeSourceView,
        {
          sourceBuffer: execution.sourceBuffer,
          activeSourceViewBuffer: execution.activeSourceViewBuffer,
          physicalSourceCount: particleCount,
          physicalSourceCapacity: execution.physicalSourceCapacity,
          activeSourceCapacity: execution.activeSourceCapacity,
          sourceRowLayoutId: execution.sourceRowLayoutId,
          generationId: execution.generationId,
          deviceOrdinal: execution.deviceOrdinal,
          laneOrdinal: execution.laneOrdinal,
          leaseToken: execution.leaseToken,
          sourceFamilyId: execution.sourceFamilyId,
          storageGeneration: execution.storageGeneration,
          physicsTick: execution.physicsTick,
          physicsSubstep: execution.physicsSubstep,
          positionEpoch: execution.positionEpoch,
          topologyEpoch: execution.topologyEpoch,
          chartEpoch: execution.chartEpoch,
          levelEpoch: execution.levelEpoch,
          supportEpoch: execution.supportEpoch,
          buildOrdinal: execution.buildOrdinal
        }
      );
    activeSourceViewAdmissionStatus = activeSourceAdmission.status;
    const exactActiveSourceAuthority = (
      generation.activeSourceView === activeSourceView
      && execution.activeSourceView === activeSourceView
      && activeSourceView?.sourceBuffer === execution.sourceBuffer
      && activeSourceView?.activeSourceViewBuffer
        === execution.activeSourceViewBuffer
      && activeSourceCountAuthority?.activeSourceView === activeSourceView
      && activeSourceCountAuthority?.buffer
        === activeSourceView?.activeSourceViewBuffer
      && activeSourceCountAuthority?.offsetWords
        === SCHROEDER_SPATIAL_EPOCH_V2_ACTIVE_COUNT_AUTHORITY_WORD
      && activeSourceCountAuthority?.offsetBytes
        === SCHROEDER_SPATIAL_EPOCH_V2_ACTIVE_COUNT_AUTHORITY_WORD
          * Uint32Array.BYTES_PER_ELEMENT
      && activeSourceCountAuthority?.capacity
        === activeSourceView?.activeSourceCapacity
      && activeSourceCountAuthority?.residency === 'gpu-only'
      && authentications.every((authentication) => (
        authentication.directoryAbiVersion
          === SCHROEDER_SPATIAL_EPOCH_V2_VERSION
        && authentication.execution === execution
        && authentication.activeSourceView === activeSourceView
        && authentication.activeSourceCountAuthority
          === activeSourceCountAuthority
      ))
    );
    if (activeSourceAdmission.admitted !== true || !exactActiveSourceAuthority) {
      const error = new TypeError(
        activeSourceAdmission.admitted !== true
          ? `canonical thermal ActiveSource projection was rejected: ${
              activeSourceAdmission.status
            }`
          : 'canonical thermal ActiveSource projection lost its exact directory-v2 authority'
      );
      error.code = 'ERR_SCHROEDER_SPATIAL_THERMAL_ACTIVE_SOURCE_AUTHENTICATION';
      throw error;
    }
    activeProjectionViewBuffer = requireBuffer(
      device,
      activeSourceView.activeSourceViewBuffer,
      'generation.activeSourceView.activeSourceViewBuffer',
      activeSourceView.layout.byteLength
    );
    activeSourceProjectionMode =
      SCHROEDER_SPATIAL_THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_ACTIVE_SOURCE;
  } else if (aggregateView) {
    const aggregateAdmission = validateSchroederSpatialAggregateViewDescriptor(
      aggregateView,
      {
        generationId: execution.generationId,
        deviceOrdinal: execution.deviceOrdinal,
        laneOrdinal: execution.laneOrdinal,
        leaseToken: execution.leaseToken,
        sourceFamilyId: execution.sourceFamilyId,
        storageGeneration: execution.storageGeneration,
        physicsTick: execution.physicsTick,
        physicsSubstep: execution.physicsSubstep,
        positionEpoch: execution.positionEpoch,
        topologyEpoch: execution.topologyEpoch,
        chartEpoch: execution.chartEpoch,
        levelEpoch: execution.levelEpoch,
        supportEpoch: execution.supportEpoch,
        completionOrdinal: execution.buildOrdinal,
        sourceCount: particleCount,
        sourceCapacity: execution.sourceCapacity,
        cellCapacity: execution.cellCapacity,
        sourceRowLayoutId: generation.source?.sourceRowLayoutId
      }
    );
    const exactSourceAuthority = aggregateView.spatialExecution === execution
      && aggregateView.spatialSource === generation.source
      && aggregateView.sourceStateBuffer === thermalProposalSourceAuthority.stateBuffer
      && aggregateView.sourceThermoBuffer === thermalProposalSourceAuthority.thermoBuffer
      && (
        !thermalProposalSourceAuthority.identityBuffer
        || aggregateView.sourceIdentityBuffer
          === thermalProposalSourceAuthority.identityBuffer
      );
    if (aggregateAdmission.admitted !== true || !exactSourceAuthority) {
      const error = new TypeError(
        aggregateAdmission.admitted !== true
          ? `canonical thermal active-member projection was rejected: ${
              aggregateAdmission.status
            }`
          : 'canonical thermal active-member projection does not share the exact source authority'
      );
      error.code = 'ERR_SCHROEDER_SPATIAL_THERMAL_ACTIVE_MEMBER_AUTHENTICATION';
      throw error;
    }
    activeProjectionViewBuffer = requireBuffer(
      device,
      aggregateView.aggregateViewBuffer,
      'generation.aggregateView.aggregateViewBuffer',
      aggregateView.aggregatePhysicalByteLength
    );
    activeSourceProjectionMode =
      SCHROEDER_SPATIAL_THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_AGGREGATE;
  } else if (activeRankView) {
    const activeRankAdmission = validateSchroederSpatialActiveRankViewDescriptor(
      activeRankView,
      {
        spatialExecution: execution,
        sourceBuffer: execution.sourceBuffer,
        directoryBuffer: execution.directoryBuffer,
        sourceCount: particleCount,
        sourceCapacity: execution.sourceCapacity,
        sourceRowLayoutId: generation.source?.sourceRowLayoutId,
        generationId: execution.generationId,
        storageGeneration: execution.storageGeneration,
        physicsTick: execution.physicsTick,
        physicsSubstep: execution.physicsSubstep,
        positionEpoch: execution.positionEpoch,
        topologyEpoch: execution.topologyEpoch,
        chartEpoch: execution.chartEpoch,
        levelEpoch: execution.levelEpoch,
        supportEpoch: execution.supportEpoch,
        buildOrdinal: execution.buildOrdinal
      }
    );
    activeRankViewAdmissionStatus = activeRankAdmission.status;
    const exactActiveRankAuthority = (
      !generationActiveRankView || generationActiveRankView === activeRankView
    )
      && execution.activeRankView === activeRankView
      && activeRankView.spatialExecution === execution
      && activeRankView.sourceBuffer === execution.sourceBuffer
      && activeRankView.directoryBuffer === execution.directoryBuffer;
    if (activeRankAdmission.admitted !== true || !exactActiveRankAuthority) {
      const error = new TypeError(
        activeRankAdmission.admitted !== true
          ? `canonical thermal active-rank view was rejected: ${
              activeRankAdmission.status
            }`
          : 'canonical thermal active-rank view does not share the exact epoch authority'
      );
      error.code = 'ERR_SCHROEDER_SPATIAL_THERMAL_ACTIVE_RANK_AUTHENTICATION';
      throw error;
    }
    activeProjectionViewBuffer = requireBuffer(
      device,
      activeRankView.activeRankViewBuffer,
      'generation.activeRankView.activeRankViewBuffer',
      activeRankView.layout.byteLength
    );
    activeSourceProjectionMode =
      SCHROEDER_SPATIAL_THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_ACTIVE_RANK;
  }
  const generationConsumerLease =
    acquireSchroederSpatialEpochGenerationConsumerLease(
      generation,
      { consumerId: 'schroeder-spatial-thermal-proposal' }
    );
  let entry = null;
  let potentialLease = null;
  try {
  const {
    runtime,
    entry: acquiredEntry,
    cacheHit
  } = acquireRuntimeEntry(device, execution, particleCount);
  entry = acquiredEntry;
  // The CPU mirror only selects whether it is worth paying the extra
  // materialize/replay passes.  A stale positive result takes the established
  // direct GPU traversal, so this optimization hint cannot alter correctness.
  const candidateCsrRequested = !cpuStateMayAlreadyBeThermallyUniform(
    sphParticleState
  );
  const hadThermalCandidateCsr = Boolean(entry.thermalCandidateCsr);
  const thermalCandidateCsr = candidateCsrRequested
    ? ensureThermalCandidateCsrRuntime(device, entry)
    : Object.freeze({
        available: false,
        reason: 'cpu-state-may-already-be-thermally-uniform'
      });
  if (!hadThermalCandidateCsr && thermalCandidateCsr.available) {
    runtime.allocationCount += 2;
  }
  const candidateCsrEnabled = thermalCandidateCsr.available === true;
  const {
    derivedBuffer,
    conductivitySidecarBuffer,
    proposalBuffer,
    conductionEvidenceBuffer,
    radiationEvidenceBuffer,
    conductionExpectationBuffer,
    radiationExpectationBuffer,
    paramsBuffer,
    activeDispatchBuffer,
    thermalCsrWritableDummyBuffer,
    thermalCsrReadOnlyDummyBuffer
  } = entry.buffers;

  device.queue.writeBuffer(
    proposalBuffer,
    0,
    createProposalHeader(execution, particleCount, { exactEnergyLedger })
  );
  device.queue.writeBuffer(
    conductivitySidecarBuffer,
    0,
    createConductivitySidecarHeader(execution, particleCount, responseUpload)
  );
  device.queue.writeBuffer(
    conductionEvidenceBuffer,
    0,
    createEvidenceInitial(
      execution,
      SCHROEDER_SPATIAL_SUPPORT_PROFILE_THERMAL_CONDUCTION_V1
    )
  );
  device.queue.writeBuffer(
    radiationEvidenceBuffer,
    0,
    createEvidenceInitial(
      execution,
      SCHROEDER_SPATIAL_SUPPORT_PROFILE_RADIATION_WIDE_V1
    )
  );
  device.queue.writeBuffer(
    conductionExpectationBuffer,
    0,
    conductionAuthentication.expectationData
  );
  device.queue.writeBuffer(
    radiationExpectationBuffer,
    0,
    radiationAuthentication.expectationData
  );
  if (candidateCsrEnabled) {
    device.queue.writeBuffer(
      thermalCandidateCsr.replayBuffer,
      0,
      thermalCsrHeader(
        thermalCandidateCsr.sourceCapacity,
        thermalCandidateCsr.candidateCapacity,
        thermalCandidateCsr.rowStride
      )
    );
  }
  const interfaceFrontEpoch = nextThermalInterfaceFrontEpoch();
  const resolvedWallExchangeEnabled = wallReservoirAuthority
    ? wallReservoirAuthority.exchangeEnabled === true
    : (wallRate != null && Number(wallRate) > 0);
  const resolvedWallFaces = wallReservoirAuthority?.faces ?? wallTemperaturesK ?? null;
  device.queue.writeBuffer(paramsBuffer, 0, createThermalParamsArray({
    interfaceFrontEpoch,
    wallExchangeEnabled: resolvedWallExchangeEnabled,
    boxDimsM,
    wallTemperaturesK: resolvedWallFaces,
    particleCount,
    materialCount: responseUpload.materialCount,
    responseCount: responseUpload.responseCount,
    activeSourceProjectionMode,
    candidateCapacity: candidateCsrEnabled
      ? thermalCandidateCsr.candidateCapacity
      : 0,
    mechanicalInterfaceReceiptRequired: Boolean(contactInterfaceReceipt),
    mechanicalInterfaceSelectedLevel:
      contactInterfaceReceipt?.selectedLevel ?? 0,
    thermalDormancyEnabled: Boolean(thermalDormancyConfig),
    ...preparedLawConfig
  }));
  const thermalDormancyStage = thermalDormancyConfig
    ? acquireThermalDormancyStage(
        device,
        entry,
        thermalDormancyConfig,
        particleCount,
        preparedLawConfig.smoothingLengthM
      )
    : null;
  const radiationDormancyStage = thermalDormancyConfig
    ? acquireRadiationDormancyStage(
        device,
        entry,
        thermalDormancyConfig,
        particleCount
      )
    : null;

  // front7: Rohsenow cubic nucleate pool boiling + interior wall boundary-layer offset.
  const directoryAbiCacheKey = `directory-v${directoryAbiVersion}.front7.g4rad2`;
  const defaultThermalProposalWgsl = directoryV2
    ? schroederSpatialThermalProposalV2Wgsl
    : schroederSpatialThermalProposalWgsl;
  const thermalProposalWgsl = exactEnergyLedger
    ? createSchroederSpatialThermalProposalLedgerWgsl(defaultThermalProposalWgsl)
    : defaultThermalProposalWgsl;
  const proposalCacheKey = exactEnergyLedger
    ? `${directoryAbiCacheKey}.exact-energy` : directoryAbiCacheKey;
  const fuseConductivityIntoDerived = Boolean(
    typeof globalThis.GPUDevice === 'function'
    && device instanceof globalThis.GPUDevice
    && (Number(device?.limits?.maxStorageBuffersPerShaderStage) || 0) >= (potentialBindings ? 16 : 13)
  );
  const derivedPipeline = createCachedExplicitComputePipeline(device, {
    cacheKey:
      `ulg-schroeder-spatial-thermal-derived-prepass.v16.${directoryAbiCacheKey}${fuseConductivityIntoDerived ? '.fused-k' : ''}${potentialBindings ? '.potential-v2' : ''}`,
    label: 'ulg-schroeder-spatial-thermal-derived-prepass',
    code: (fuseConductivityIntoDerived || potentialBindings)
      ? createSchroederSpatialThermalDerivedPrepassWgsl({
          fusedConductivity: fuseConductivityIntoDerived,
          potential: Boolean(potentialBindings)
        })
      : schroederSpatialThermalDerivedPrepassWgsl,
    entryPoint: 'derive',
    bindings: [
      computeBufferBinding(0, 'read-only-storage'),
      computeBufferBinding(1, 'read-only-storage'),
      computeBufferBinding(2, 'read-only-storage'),
      computeBufferBinding(3, 'read-only-storage'),
      computeBufferBinding(4, 'read-only-storage'),
      computeBufferBinding(5, 'read-only-storage'),
      computeBufferBinding(6, 'storage'),
      computeBufferBinding(7, 'uniform'),
      computeBufferBinding(8, 'read-only-storage'),
      computeBufferBinding(9, 'read-only-storage'),
      computeBufferBinding(10, 'read-only-storage'),
      computeBufferBinding(11, 'storage'),
      ...(fuseConductivityIntoDerived ? [computeBufferBinding(12, 'read-only-storage')] : []),
      computeBufferBinding(13, 'storage'),
      ...(potentialBindings ? [computeBufferBinding(14, 'read-only-storage'),
        computeBufferBinding(15, 'read-only-storage'), computeBufferBinding(16, 'storage')] : [])
    ]
  });
  const conductivityFinalizePipeline = fuseConductivityIntoDerived
    ? null
    : createCachedExplicitComputePipeline(device, {
        cacheKey:
          `ulg-schroeder-spatial-thermal-conductivity-finalize.v3.${directoryAbiCacheKey}`,
        label: 'ulg-schroeder-spatial-thermal-conductivity-finalize',
        code: schroederSpatialThermalDerivedPrepassWgsl,
        entryPoint: 'finalize_conductivity',
        bindings: [
          computeBufferBinding(6, 'storage'),
          computeBufferBinding(7, 'uniform'),
          computeBufferBinding(12, 'read-only-storage'),
          computeBufferBinding(13, 'storage')
        ]
      });
  const activeDispatchFinalizePipeline = createCachedExplicitComputePipeline(device, {
    cacheKey:
      `ulg-schroeder-spatial-thermal-active-dispatch-finalize.v6.${directoryAbiCacheKey}`,
    label: 'ulg-schroeder-spatial-thermal-active-dispatch-finalize',
    code: schroederSpatialThermalDerivedPrepassWgsl,
    entryPoint: 'finalize_active_dispatch',
    bindings: [
      computeBufferBinding(0, 'read-only-storage'),
      computeBufferBinding(1, 'read-only-storage'),
      computeBufferBinding(2, 'read-only-storage'),
      computeBufferBinding(3, 'read-only-storage'),
      computeBufferBinding(4, 'read-only-storage'),
      computeBufferBinding(5, 'read-only-storage'),
      computeBufferBinding(6, 'storage'),
      computeBufferBinding(7, 'uniform'),
      computeBufferBinding(8, 'read-only-storage'),
      computeBufferBinding(9, 'read-only-storage'),
      computeBufferBinding(10, 'read-only-storage'),
      computeBufferBinding(11, 'storage'),
      computeBufferBinding(13, 'storage')
    ]
  });
  const physicalTopologyPreflightPipeline = directoryV2
    ? createCachedExplicitComputePipeline(device, {
        cacheKey:
          `ulg-schroeder-spatial-thermal-physical-topology-preflight.v3.${directoryAbiCacheKey}`,
        label: 'ulg-schroeder-spatial-thermal-physical-topology-preflight',
        code: schroederSpatialThermalDerivedPrepassWgsl,
        entryPoint: 'preflight_physical_topology',
        bindings: [
          computeBufferBinding(0, 'read-only-storage'),
          computeBufferBinding(1, 'read-only-storage'),
          computeBufferBinding(2, 'read-only-storage'),
          computeBufferBinding(3, 'read-only-storage'),
          computeBufferBinding(4, 'read-only-storage'),
          computeBufferBinding(5, 'read-only-storage'),
          computeBufferBinding(6, 'storage'),
          computeBufferBinding(7, 'uniform'),
          computeBufferBinding(8, 'read-only-storage'),
          computeBufferBinding(9, 'read-only-storage'),
          computeBufferBinding(10, 'read-only-storage'),
          computeBufferBinding(11, 'storage'),
          computeBufferBinding(13, 'storage')
        ]
      })
    : null;
  const activeTopologyFinalizePipeline = directoryV2
    ? createCachedExplicitComputePipeline(device, {
        cacheKey:
          `ulg-schroeder-spatial-thermal-active-topology-finalize.v3.${directoryAbiCacheKey}`,
        label: 'ulg-schroeder-spatial-thermal-active-topology-finalize',
        code: schroederSpatialThermalDerivedPrepassWgsl,
        entryPoint: 'finalize_active_topology',
        bindings: [
          computeBufferBinding(0, 'read-only-storage'),
          computeBufferBinding(1, 'read-only-storage'),
          computeBufferBinding(2, 'read-only-storage'),
          computeBufferBinding(3, 'read-only-storage'),
          computeBufferBinding(4, 'read-only-storage'),
          computeBufferBinding(5, 'read-only-storage'),
          computeBufferBinding(6, 'storage'),
          computeBufferBinding(7, 'uniform'),
          computeBufferBinding(8, 'read-only-storage'),
          computeBufferBinding(9, 'read-only-storage'),
          computeBufferBinding(10, 'read-only-storage'),
          computeBufferBinding(11, 'storage'),
          computeBufferBinding(13, 'storage')
        ]
      })
    : null;
  const budgetResolvePipeline = createCachedExplicitComputePipeline(device, {
    cacheKey:
      `ulg-schroeder-spatial-thermal-budget-resolve.v14.${directoryAbiCacheKey}`,
    label: 'ulg-schroeder-spatial-thermal-budget-resolve',
    code: schroederSpatialThermalDerivedPrepassWgsl,
    entryPoint: 'resolve_budget',
    bindings: [
      computeBufferBinding(0, 'read-only-storage'),
      computeBufferBinding(1, 'read-only-storage'),
      computeBufferBinding(2, 'read-only-storage'),
      computeBufferBinding(3, 'read-only-storage'),
      computeBufferBinding(4, 'read-only-storage'),
      computeBufferBinding(5, 'read-only-storage'),
      computeBufferBinding(6, 'storage'),
      computeBufferBinding(7, 'uniform'),
      computeBufferBinding(8, 'read-only-storage'),
      computeBufferBinding(9, 'read-only-storage'),
      computeBufferBinding(10, 'read-only-storage'),
      computeBufferBinding(11, 'storage'),
      computeBufferBinding(13, 'storage')
    ]
  });
  const budgetPipeline = createCachedExplicitComputePipeline(device, {
    cacheKey:
      `ulg-schroeder-spatial-thermal-fused-budget.v25.${proposalCacheKey}`,
    label: 'ulg-schroeder-spatial-thermal-fused-budget',
    code: thermalProposalWgsl,
    entryPoint: 'budget',
    bindings: [
      computeBufferBinding(0, 'read-only-storage'),
      computeBufferBinding(1, 'storage'),
      computeBufferBinding(2, 'read-only-storage'),
      computeBufferBinding(3, 'storage'),
      computeBufferBinding(4, 'storage'),
      computeBufferBinding(5, 'storage'),
      computeBufferBinding(6, 'uniform'),
      computeBufferBinding(7, 'uniform'),
      computeBufferBinding(8, 'uniform'),
      computeBufferBinding(9, 'read-only-storage'),
      computeBufferBinding(10, 'read-only-storage'),
      computeBufferBinding(11, 'storage'),
      computeBufferBinding(12, 'read-only-storage'),
      computeBufferBinding(13, 'storage'),
      computeBufferBinding(15, 'read-only-storage')
    ]
  });
  const proposalPipeline = createCachedExplicitComputePipeline(device, {
    cacheKey:
      `ulg-schroeder-spatial-thermal-fused-proposal.v26.${proposalCacheKey}`,
    label: 'ulg-schroeder-spatial-thermal-fused-proposal',
    code: thermalProposalWgsl,
    entryPoint: 'propose',
    bindings: [
      computeBufferBinding(0, 'read-only-storage'),
      computeBufferBinding(1, 'storage'),
      computeBufferBinding(2, 'read-only-storage'),
      computeBufferBinding(3, 'storage'),
      computeBufferBinding(4, 'storage'),
      computeBufferBinding(5, 'storage'),
      computeBufferBinding(6, 'uniform'),
      computeBufferBinding(7, 'uniform'),
      computeBufferBinding(8, 'uniform'),
      computeBufferBinding(9, 'read-only-storage'),
      computeBufferBinding(10, 'read-only-storage'),
      computeBufferBinding(11, 'storage'),
      computeBufferBinding(12, 'read-only-storage'),
      computeBufferBinding(13, 'storage'),
      computeBufferBinding(15, 'read-only-storage')
    ]
  });
  const zeroActiveProjectionFinalizePipeline = directoryV2
    ? createCachedExplicitComputePipeline(device, {
        cacheKey:
          `ulg-schroeder-spatial-thermal-zero-active-finalize.v4.${proposalCacheKey}`,
        label: 'ulg-schroeder-spatial-thermal-zero-active-finalize',
        code: thermalProposalWgsl,
        entryPoint: 'finalize_zero_active_projection',
        bindings: [
          computeBufferBinding(0, 'read-only-storage'),
          computeBufferBinding(1, 'storage'),
          computeBufferBinding(2, 'read-only-storage'),
          computeBufferBinding(3, 'storage'),
          computeBufferBinding(4, 'storage'),
          computeBufferBinding(5, 'storage'),
          computeBufferBinding(6, 'uniform'),
          computeBufferBinding(7, 'uniform'),
          computeBufferBinding(8, 'uniform'),
          computeBufferBinding(9, 'read-only-storage'),
          computeBufferBinding(10, 'read-only-storage'),
          computeBufferBinding(11, 'storage'),
          computeBufferBinding(12, 'read-only-storage'),
          computeBufferBinding(13, 'storage'),
          computeBufferBinding(15, 'read-only-storage')
        ]
      })
    : null;
  const thermalCandidateCsrPipelineBindings = [
    computeBufferBinding(0, 'read-only-storage'),
    computeBufferBinding(1, 'storage'),
    computeBufferBinding(2, 'read-only-storage'),
    computeBufferBinding(3, 'storage'),
    computeBufferBinding(4, 'storage'),
    computeBufferBinding(5, 'storage'),
    computeBufferBinding(6, 'uniform'),
    computeBufferBinding(7, 'uniform'),
    computeBufferBinding(8, 'uniform'),
    computeBufferBinding(9, 'read-only-storage'),
    computeBufferBinding(10, 'read-only-storage'),
    computeBufferBinding(11, 'storage'),
    computeBufferBinding(12, 'read-only-storage'),
    computeBufferBinding(13, 'storage'),
    computeBufferBinding(15, 'read-only-storage')
  ];
  const createThermalCandidateCsrControlPipeline = (entryPoint, suffix) => (
    candidateCsrEnabled
      ? createCachedExplicitComputePipeline(device, {
          cacheKey:
            `ulg-schroeder-spatial-thermal-csr-${suffix}.v9.${proposalCacheKey}`,
          label: `ulg-schroeder-spatial-thermal-csr-${suffix}`,
          code: thermalProposalWgsl,
          entryPoint,
          bindings: thermalCandidateCsrPipelineBindings
        })
      : null
  );
  const thermalCandidateCsrValidatePipeline =
    createThermalCandidateCsrControlPipeline(
      'validate_thermal_csr_rows',
      'validate-rows'
    );
  const thermalCandidateCsrSealPipeline =
    createThermalCandidateCsrControlPipeline(
      'seal_thermal_csr',
      'seal'
    );
  const resolveNativeTestTreeShadowBinding = (phase) => {
    const sourceCellTreeShadow =
      artifactRecord.nativeTestSourceCellTreeShadow;
    const treeShadow = sourceCellTreeShadow
      || artifactRecord.nativeTestTreeShadow;
    if (!treeShadow) return null;
    const treeAdmission =
      resolveSchroederSpatialExactNearCellTreeForConsumer(
        artifactRecord.generation?.exactNearCellTree,
        {
          device,
          spatialExecution: execution,
          supportProfileId: null,
          consumerLease: sourceCellTreeShadow?.treeConsumerLease
        }
      );
    if (
      treeAdmission.ready !== true
      || treeAdmission.tree !== treeShadow.tree
      || treeAdmission.treeBuffer !== treeShadow.treeBuffer
      || (
        sourceCellTreeShadow
        && (
          treeAdmission.consumerLease
            !== sourceCellTreeShadow.treeConsumerLease
          || !ownsSchroederSpatialEpochGenerationConsumerLease(
            sourceCellTreeShadow.generationConsumerLease,
            artifactRecord.generation
          )
        )
      )
    ) {
      const error = new Error(
        `Native thermal tree shadow became stale before matched-time ${phase}`
      );
      error.code =
        'ERR_SCHROEDER_SPATIAL_THERMAL_TREE_SHADOW_STALE_BINDING';
      throw error;
    }
    return treeAdmission.treeBuffer;
  };
  const createMatchedTimeBindGroups = ({
    currentStateBuffer,
    currentThermoBuffer
  }) => {
    const sourceCellTreeShadow =
      artifactRecord.nativeTestSourceCellTreeShadow;
    const treeShadow = sourceCellTreeShadow
      || artifactRecord.nativeTestTreeShadow;
    const treeShadowBindBuffer =
      resolveNativeTestTreeShadowBinding('binding');
    const contactReceiptBuffer =
      contactInterfaceReceipt?.buffer ?? thermalCsrReadOnlyDummyBuffer;
    const cacheable = !treeShadow;
    const cacheKey = cacheable
      ? [
          currentStateBuffer,
          currentThermoBuffer,
          stateBuffer,
          execution.directoryBuffer,
          activeProjectionViewBuffer,
          derivedBuffer,
          paramsBuffer,
          activeDispatchBuffer,
          conductivitySidecarBuffer,
          proposalBuffer,
          conductionEvidenceBuffer,
          radiationEvidenceBuffer,
          conductionExpectationBuffer,
          radiationExpectationBuffer,
          responseUpload.responseRecordBuffer,
          responseUpload.responseBuffer,
          responseUpload.graphNodeBuffer,
          responseUpload.graphSampleBuffer,
          responseUpload.responseThermalConductivityBuffer,
          contactReceiptBuffer,
          candidateCsrEnabled ? thermalCandidateCsr.sourceRowStateBuffer : null,
          candidateCsrEnabled ? thermalCandidateCsr.replayBuffer : null,
          potentialBindings?.table ?? null,
          potentialBindings?.metadata ?? null,
          potentialBindings?.requests ?? null,
          derivedPipeline,
          conductivityFinalizePipeline,
          activeDispatchFinalizePipeline,
          physicalTopologyPreflightPipeline ?? null,
          activeTopologyFinalizePipeline ?? null,
          budgetResolvePipeline,
          artifactRecord.budgetPipeline,
          artifactRecord.proposalPipeline,
          zeroActiveProjectionFinalizePipeline ?? null,
          thermalCandidateCsrValidatePipeline ?? null,
          thermalCandidateCsrSealPipeline ?? null
        ]
      : null;
    if (cacheKey) {
      if (!Array.isArray(entry.matchedTimeBindGroupCache)) {
        entry.matchedTimeBindGroupCache = [];
      }
      for (let i = 0; i < entry.matchedTimeBindGroupCache.length; i += 1) {
        const cached = entry.matchedTimeBindGroupCache[i];
        let matched = cached.key.length === cacheKey.length;
        for (let k = 0; matched && k < cacheKey.length; k += 1) {
          if (cached.key[k] !== cacheKey[k]) matched = false;
        }
        if (matched) return cached.groups;
      }
    }
    const derivedEntries = [
      { binding: 0, resource: { buffer: currentStateBuffer } },
      { binding: 1, resource: { buffer: currentThermoBuffer } },
      { binding: 2, resource: { buffer: responseUpload.responseRecordBuffer } },
      { binding: 3, resource: { buffer: responseUpload.responseBuffer } },
      { binding: 4, resource: { buffer: responseUpload.graphNodeBuffer } },
      { binding: 5, resource: { buffer: responseUpload.graphSampleBuffer } },
      { binding: 6, resource: { buffer: derivedBuffer } },
      { binding: 7, resource: { buffer: paramsBuffer } },
      { binding: 8, resource: { buffer: stateBuffer } },
      { binding: 9, resource: { buffer: execution.directoryBuffer } },
      { binding: 10, resource: { buffer: activeProjectionViewBuffer } },
      { binding: 11, resource: { buffer: activeDispatchBuffer } },
      { binding: 13, resource: { buffer: conductivitySidecarBuffer } }
    ];
    const derivedBindGroupEntries = [
      ...derivedEntries,
      ...(fuseConductivityIntoDerived
        ? [{ binding: 12, resource: { buffer: responseUpload.responseThermalConductivityBuffer } }]
        : []),
      ...(potentialBindings
        ? [
            { binding: 14, resource: { buffer: potentialBindings.table } },
            { binding: 15, resource: { buffer: potentialBindings.metadata } },
            { binding: 16, resource: { buffer: potentialBindings.requests } }
          ]
        : [])
    ];
    const derivedBindGroup = createCachedExplicitBindGroup(device, {
      layout: derivedPipeline.bindGroupLayout,
      entries: derivedBindGroupEntries
    });
    const conductivityFinalizeBindGroup = conductivityFinalizePipeline
      ? createCachedExplicitBindGroup(device, {
          layout: conductivityFinalizePipeline.bindGroupLayout,
          entries: [
            { binding: 6, resource: { buffer: derivedBuffer } },
            { binding: 7, resource: { buffer: paramsBuffer } },
            {
              binding: 12,
              resource: {
                buffer: responseUpload.responseThermalConductivityBuffer
              }
            },
            { binding: 13, resource: { buffer: conductivitySidecarBuffer } }
          ]
        })
      : null;
    const activeDispatchFinalizeBindGroup = createCachedExplicitBindGroup(device, {
      layout: activeDispatchFinalizePipeline.bindGroupLayout,
      entries: derivedEntries
    });
    const physicalTopologyPreflightBindGroup = physicalTopologyPreflightPipeline
      ? createCachedExplicitBindGroup(device, {
          layout: physicalTopologyPreflightPipeline.bindGroupLayout,
          entries: derivedEntries
        })
      : null;
    const activeTopologyFinalizeBindGroup = activeTopologyFinalizePipeline
      ? createCachedExplicitBindGroup(device, {
          layout: activeTopologyFinalizePipeline.bindGroupLayout,
          entries: derivedEntries
        })
      : null;
    const budgetResolveBindGroup = createCachedExplicitBindGroup(device, {
      layout: budgetResolvePipeline.bindGroupLayout,
      entries: derivedEntries
    });
    const proposalEntries = [
      { binding: 0, resource: { buffer: currentStateBuffer } },
      { binding: 1, resource: { buffer: derivedBuffer } },
      { binding: 2, resource: { buffer: execution.directoryBuffer } },
      { binding: 3, resource: { buffer: proposalBuffer } },
      { binding: 4, resource: { buffer: conductionEvidenceBuffer } },
      { binding: 5, resource: { buffer: radiationEvidenceBuffer } },
      { binding: 6, resource: { buffer: conductionExpectationBuffer } },
      { binding: 7, resource: { buffer: radiationExpectationBuffer } },
      { binding: 8, resource: { buffer: paramsBuffer } },
      { binding: 9, resource: { buffer: stateBuffer } },
      { binding: 10, resource: { buffer: activeProjectionViewBuffer } },
      { binding: 15, resource: { buffer: conductivitySidecarBuffer } }
    ];
    const candidateCsrDummyEntries = [
      {
        binding: 11,
        resource: {
          buffer: thermalCsrWritableDummyBuffer,
          offset: 0,
          size: Uint32Array.BYTES_PER_ELEMENT
        }
      },
      {
        binding: 12,
        resource: {
          buffer:
            contactInterfaceReceipt?.buffer ?? thermalCsrReadOnlyDummyBuffer,
          ...(contactInterfaceReceipt ? {} : {
            size: Uint32Array.BYTES_PER_ELEMENT
          })
        }
      },
      {
        binding: 13,
        resource: {
          buffer: thermalCsrWritableDummyBuffer,
          offset: entry.thermalCsrDummyBindingAlignment * 2,
          size: Uint32Array.BYTES_PER_ELEMENT
        }
      }
    ];
    const candidateCsrEntries = candidateCsrEnabled
      ? [
          {
            binding: 11,
            resource: { buffer: thermalCandidateCsr.sourceRowStateBuffer }
          },
          {
            binding: 12,
            resource: {
              buffer:
                contactInterfaceReceipt?.buffer
                  ?? thermalCsrReadOnlyDummyBuffer,
              ...(contactInterfaceReceipt ? {} : {
                size: Uint32Array.BYTES_PER_ELEMENT
              })
            }
          },
          { binding: 13, resource: { buffer: thermalCandidateCsr.replayBuffer } }
        ]
      : candidateCsrDummyEntries;
    const traversalEntries = treeShadow
      ? [
          candidateCsrEntries[0],
          {
            binding: 12,
            resource: { buffer: treeShadowBindBuffer }
          },
          candidateCsrEntries[2],
          ...(sourceCellTreeShadow
            ? [{
                binding: 14,
                resource: {
                  buffer: sourceCellTreeShadow.batchBuffer
                }
              }]
            : treeShadow.observeTraversalCounters
            ? [{
                binding: 14,
                resource: { buffer: treeShadow.diagnosticBuffer }
              }]
            : [])
        ]
      : candidateCsrEntries;
    const budgetBindGroup = createCachedExplicitBindGroup(device, {
      layout: artifactRecord.budgetPipeline.bindGroupLayout,
      entries: [...proposalEntries, ...traversalEntries]
    });
    const proposalBindGroup = createCachedExplicitBindGroup(device, {
      layout: artifactRecord.proposalPipeline.bindGroupLayout,
      entries: [...proposalEntries, ...traversalEntries]
    });
    const zeroActiveProjectionFinalizeBindGroup =
      zeroActiveProjectionFinalizePipeline
        ? createCachedExplicitBindGroup(device, {
            layout: zeroActiveProjectionFinalizePipeline.bindGroupLayout,
            entries: [...proposalEntries, ...candidateCsrEntries]
          })
        : null;
    const candidateCsrControlBindGroup = (pipelineInfo) => {
      if (!pipelineInfo || !candidateCsrEnabled) return null;
      return createCachedExplicitBindGroup(device, {
        layout: pipelineInfo.bindGroupLayout,
        entries: [...proposalEntries, ...candidateCsrEntries]
      });
    };
    const thermalCandidateCsrValidateBindGroup = candidateCsrControlBindGroup(
      thermalCandidateCsrValidatePipeline
    );
    const thermalCandidateCsrSealBindGroup = candidateCsrControlBindGroup(
      thermalCandidateCsrSealPipeline
    );
    const sourceCellControlBindGroup = (pipelineInfo) => (
      !pipelineInfo || !sourceCellTreeShadow
        ? null
        : createCachedExplicitBindGroup(device, {
            layout: pipelineInfo.bindGroupLayout,
            entries: [...proposalEntries, ...traversalEntries]
          })
    );
    const groups = Object.freeze({
      derivedBindGroup,
      conductivityFinalizeBindGroup,
      activeDispatchFinalizeBindGroup,
      physicalTopologyPreflightBindGroup,
      activeTopologyFinalizeBindGroup,
      budgetResolveBindGroup,
      budgetBindGroup,
      proposalBindGroup,
      zeroActiveProjectionFinalizeBindGroup,
      thermalCandidateCsrValidateBindGroup,
      thermalCandidateCsrSealBindGroup,
      sourceCellInitializeBindGroup: sourceCellControlBindGroup(
        sourceCellTreeShadow?.initializePipeline
      ),
      sourceCellProjectionBindGroup: sourceCellControlBindGroup(
        sourceCellTreeShadow?.projectionPipeline
      ),
      sourceCellBuildBindGroup: sourceCellControlBindGroup(
        sourceCellTreeShadow?.buildPipeline
      ),
      sourceCellFinalizeBindGroup: sourceCellControlBindGroup(
        sourceCellTreeShadow?.finalizePipeline
      )
    });
    if (cacheKey) {
      if (entry.matchedTimeBindGroupCache.length >= 8) {
        entry.matchedTimeBindGroupCache.shift();
      }
      entry.matchedTimeBindGroupCache.push({ key: cacheKey, groups });
    }
    return groups;
  };
  const workgroups = Math.max(1, Math.ceil(particleCount / WORKGROUP_SIZE));
  const consumerReceipts = Object.freeze(Object.fromEntries(
    authentications.map((authentication) => {
      const evidenceBuffer = authentication.consumerId
        === SCHROEDER_SPATIAL_THERMAL_CONSUMER.CONDUCTION
        ? conductionEvidenceBuffer
        : radiationEvidenceBuffer;
      return [
        authentication.consumerId,
        bindSchroederSpatialExactNearResidentConsumerEvidence(
          authentication,
          Object.freeze({
            schema: ULG_SCHROEDER_SPATIAL_EXACT_NEAR_RESIDENT_BINDING_SCHEMA,
            status: SCHROEDER_SPATIAL_EXACT_NEAR_RESIDENT_BINDING_STATUS,
            evidenceBuffer,
            controlBuffer: proposalBuffer,
            evidenceWordCount: SCHROEDER_SPATIAL_THERMAL_EVIDENCE_WORDS,
            candidateVisitCountWord: 3,
            requiredDirectedPairCountWord: 0,
            publishedDirectedPairCountWord: 6,
            statusFlagsWord: 5,
            pairStorageCapacityBytes: 0,
            configuredRetainedByteBudget: 0,
            pairGraphSchema:
              ULG_SCHROEDER_SPATIAL_THERMAL_PROPOSAL_BUFFER_SCHEMA,
            resultCountersObserved: false,
            failClosedOnOverflow: true,
            partialPublicationAllowed: false,
            fullReadbackPerformed: false
          })
        )
      ];
    })
  ));

  const artifactRecord = {
    thermalPotentialLease: (potentialLease = potentialBindings?.retain() ?? null),
    lifecycleStatus: 'prepared',
    materialized: false,
    encoded: false,
    submissionObserved: false,
    releaseScheduled: false,
    released: false,
    queueOrderedCanonicalApplyAuthority: null,
    terminalDisposition: null,
    terminalReason: null,
    currentStateBuffer: null,
    currentThermoBuffer: null,
    contactGeometryAuthority: null,
    encoderStage: null,
    device,
    generation,
    generationConsumerLease,
    execution,
    particleCount,
    entry,
    frozenStateBuffer: stateBuffer,
    frozenThermoBuffer: thermoBuffer,
    thermalDormancyStage,
    radiationDormancyStage,
    responseUpload,
    preparedLawConfig,
    contactInterfaceReceipt,
    consumerAuthentications: authentications,
    consumerReceipts,
    derivedBuffer,
    conductivitySidecarBuffer,
    proposalBuffer,
    conductionEvidenceBuffer,
    radiationEvidenceBuffer,
    activeDispatchBuffer,
    directoryAbiVersion,
    directoryV2,
    sourceWorkIdentity: directoryV2
      ? 'gpu-active-ordinal'
      : 'legacy-directory-member-rank',
    sourceWorkIndirectBuffer: directoryV2
      ? activeSourceView.activeSourceViewBuffer
      : activeDispatchBuffer,
    sourceWorkIndirectOffset: directoryV2
      ? activeSourceView.activeDispatchOffsetBytes
      : 0,
    physicalTopologyWorkIdentity: directoryV2
      ? 'gpu-physical-source-slot'
      : 'legacy-host-physical-source-index',
    physicalTopologyWorkIndirectBuffer: directoryV2
      ? activeSourceView.activeSourceViewBuffer
      : null,
    physicalTopologyWorkIndirectOffset: directoryV2
      ? activeSourceView.physicalDispatchOffsetBytes
      : 0,
    activeSourceProjectionMode,
    activeSourceView,
    activeSourceCountAuthority,
    activeSourceViewAdmissionStatus,
    activeRankView,
    activeRankViewAdmissionStatus,
    activeProjectionViewBuffer,
    candidateCsrEnabled,
    thermalCandidateCsr,
    derivedPipeline,
    conductivityFinalizePipeline,
    activeDispatchFinalizePipeline,
    physicalTopologyPreflightPipeline,
    activeTopologyFinalizePipeline,
    budgetPipeline,
    budgetResolvePipeline,
    proposalPipeline,
    zeroActiveProjectionFinalizePipeline,
    thermalCandidateCsrValidatePipeline,
    thermalCandidateCsrSealPipeline,
    nativeTestTreeShadow: null,
    nativeTestSourceCellTreeShadow: null,
    nativeTestExhaustiveShadow: null,
    resolveNativeTestTreeShadowBinding,
    createMatchedTimeBindGroups,
    workgroups,
    artifact: null
  };
  const lossTargetHolder = { target: null };
  const releaseLease = ({ queueOrdered = false } = {}) => {
    if (artifactRecord.released) return false;
    artifactRecord.released = true;
    artifactRecord.lifecycleStatus = 'released';
    const sourceAuthorityRecord = thermalProposalSourceAuthorities.get(
      thermalProposalSourceAuthority
    );
    if (sourceAuthorityRecord) sourceAuthorityRecord.active = false;
    artifactRecord.nativeTestTreeShadow?.diagnosticBuffer?.destroy?.();
    const sourceCellTreeShadow =
      artifactRecord.nativeTestSourceCellTreeShadow;
    sourceCellTreeShadow?.batchBuffer?.destroy?.();
    sourceCellTreeShadow?.dispatchBuffer?.destroy?.();
    const treeConsumerLease = sourceCellTreeShadow?.treeConsumerLease;
    const sourceCellGenerationConsumerLease =
      sourceCellTreeShadow?.generationConsumerLease;
    const proposalGenerationConsumerLease =
      artifactRecord.generationConsumerLease;
    const treeRuntime = sourceCellTreeShadow?.tree?.ownerRuntime;
    const treeLeaseActive = Boolean(
      treeConsumerLease
      && treeRuntime?.ownsExecutionConsumerLease?.(
        treeConsumerLease,
        sourceCellTreeShadow.tree
      )
    );
    const sourceCellGenerationLeaseActive = Boolean(
      sourceCellGenerationConsumerLease
      && ownsSchroederSpatialEpochGenerationConsumerLease(
        sourceCellGenerationConsumerLease,
        artifactRecord.generation
      )
    );
    const proposalGenerationLeaseActive = Boolean(
      proposalGenerationConsumerLease
      && ownsSchroederSpatialEpochGenerationConsumerLease(
        proposalGenerationConsumerLease,
        artifactRecord.generation
      )
    );
    if (
      treeLeaseActive
      || sourceCellGenerationLeaseActive
      || proposalGenerationLeaseActive
      || artifactRecord.thermalPotentialLease
    ) {
      if (
        artifactRecord.submissionObserved
        && !lostThermalProposalDevices.has(device)
      ) {
        const submissionFence = queueOrdered
          ? Promise.resolve(true)
          : (entry.ringTracker
            ? entry.ringTracker.attachDeviceFence(device, entry.ringEpoch, { autoAdvanceEpoch: false })
            : Promise.resolve(device.queue.onSubmittedWorkDone()));
        if (artifactRecord.thermalPotentialLease) {
          submissionFence.then(() => artifactRecord.thermalPotentialLease.release(),
            () => artifactRecord.thermalPotentialLease.release());
        }
        if (treeLeaseActive) {
          treeRuntime.releaseExecutionConsumerLeaseAfter(
            treeConsumerLease,
            submissionFence
          );
        }
        if (sourceCellGenerationLeaseActive) {
          releaseSchroederSpatialEpochGenerationConsumerLeaseAfter(
            sourceCellGenerationConsumerLease,
            submissionFence
          );
        }
        if (proposalGenerationLeaseActive) {
          releaseSchroederSpatialEpochGenerationConsumerLeaseAfter(
            proposalGenerationConsumerLease,
            submissionFence
          );
        }
        if (entry.ringTracker && entry.ringEpoch > 0 && !queueOrdered) {
          const slotIdx = entry.ringSlotIndex;
          const slotEp = entry.ringEpoch;
          entry.ringEpoch = 0;
          submissionFence.then(
            () => {
              entry.ringTracker.markSlotCompleted(slotIdx, slotEp);
            },
            () => {
              entry.ringTracker.markSlotCompleted(slotIdx, slotEp);
            }
          );
        }
      } else {
        artifactRecord.thermalPotentialLease?.release();
        if (treeLeaseActive) {
          treeRuntime.releaseExecutionConsumerLease(
            treeConsumerLease,
            { discardedEncoder: true }
          );
        }
        if (sourceCellGenerationLeaseActive) {
          releaseSchroederSpatialEpochGenerationConsumerLease(
            sourceCellGenerationConsumerLease,
            { discardedEncoder: true }
          );
        }
        if (proposalGenerationLeaseActive) {
          releaseSchroederSpatialEpochGenerationConsumerLease(
            proposalGenerationConsumerLease,
            { discardedEncoder: true }
          );
        }
      }
    }
    if (entry.ringTracker && entry.ringEpoch > 0) {
      entry.ringTracker.markSlotCompleted(entry.ringSlotIndex, entry.ringEpoch);
      entry.ringEpoch = 0;
    }
    entry.inUseGenerationId = null;
    entry.releaseScheduled = false;
    // Detach only after cleanup succeeds. Deferred/in-flight work and throwing
    // cleanup must not lose their strongly owned device-loss target early.
    lossTargetHolder.target = null;
    lossTargetHolder.lossRegistry?.holders.delete(lossTargetHolder);
    return true;
  };
  const authorizeQueueOrderedCanonicalApplyRetirement = ({
    generation: authorityGeneration,
    execution: authorityExecution
  } = {}) => {
    if (
      artifactRecord.released
      || artifactRecord.releaseScheduled
      || artifactRecord.queueOrderedCanonicalApplyAuthority
      || artifactRecord.encoded
      || artifactRecord.submissionObserved
      || authorityGeneration !== generation
      || authorityExecution !== execution
    ) {
      const error = new Error(
        'queue-ordered thermal proposal retirement authority is stale'
      );
      error.code =
        'ERR_SCHROEDER_SPATIAL_THERMAL_QUEUE_ORDERED_RETIREMENT_AUTHORITY';
      throw error;
    }
    artifactRecord.queueOrderedCanonicalApplyAuthority = Object.freeze({
      generation,
      execution,
      generationId: execution.generationId
    });
    return true;
  };
  const hasQueueOrderedCanonicalApplyRetirementAuthority = ({
    generation: authorityGeneration,
    execution: authorityExecution
  } = {}) => (
    artifactRecord.released !== true
    && artifactRecord.releaseScheduled !== true
    && artifactRecord.queueOrderedCanonicalApplyAuthority?.generation
      === authorityGeneration
    && artifactRecord.queueOrderedCanonicalApplyAuthority?.execution
      === authorityExecution
    && authorityGeneration === generation
    && authorityExecution === execution
  );
  const scheduleArtifactRelease = (terminalDisposition, terminalReason) => {
    if (artifactRecord.released || entry.releaseScheduled) return false;
    artifactRecord.releaseScheduled = true;
    artifactRecord.terminalDisposition = terminalDisposition;
    artifactRecord.terminalReason = terminalReason;
    artifactRecord.lifecycleStatus = artifactRecord.submissionObserved
      ? 'release-scheduled'
      : 'abandonment-release-scheduled';
    entry.releaseScheduled = true;
    if (
      artifactRecord.submissionObserved
      && artifactRecord.queueOrderedCanonicalApplyAuthority?.generation
        === generation
      && artifactRecord.queueOrderedCanonicalApplyAuthority?.execution
        === execution
    ) {
      return releaseLease({ queueOrdered: true });
    }
    deferSubmittedWorkCleanup(device, releaseLease);
    return true;
  };
  const releaseAfterCanonicalApplySubmittedWork = () => scheduleArtifactRelease(
    artifactRecord.submissionObserved
      ? 'submitted-released'
      : (
          artifactRecord.lifecycleStatus === 'encode-failed'
            ? 'encode-failed-quarantined'
            : `${artifactRecord.lifecycleStatus}-abandoned`
        ),
    artifactRecord.submissionObserved
      ? 'matched-time-producer-and-apply-submission-observed'
      : 'canonical-apply-submission-not-observed'
  );
  const abandonPreparedWork = (reason = 'canonical-thermal-stage-abandoned') => {
    if (artifactRecord.submissionObserved) {
      return releaseAfterCanonicalApplySubmittedWork();
    }
    return scheduleArtifactRelease(
      artifactRecord.lifecycleStatus === 'encode-failed'
        ? 'encode-failed-quarantined'
        : `${artifactRecord.lifecycleStatus}-abandoned`,
      String(reason || 'canonical-thermal-stage-abandoned')
    );
  };

  const artifact = Object.freeze({
    schema: ULG_SCHROEDER_SPATIAL_THERMAL_PROPOSAL_SCHEMA,
    status: 'schroeder-spatial-thermal-proposal-prepared',
    ready: true,
    backend: 'webgpu',
    particleCount,
    // Interface skin rows for the phase-carrier transfer: derived words 15..19
    // of each traversed row, stamped (epoch << 3) | target phase.
    interfacePhaseFront: Object.freeze({
      buffer: derivedBuffer,
      epoch: interfaceFrontEpoch,
      headerWords: SCHROEDER_SPATIAL_THERMAL_DERIVED_HEADER_WORDS,
      rowWords: SCHROEDER_SPATIAL_THERMAL_DERIVED_ROW_WORDS
    }),
    generation,
    generationId: execution.generationId,
    supportEpoch: execution.supportEpoch,
    arenaIndex: execution.arenaIndex,
    sourcePositionAuthority:
      'post-mechanics-current-state-with-swept-pre-integration-x-n-directory',
    directoryPositionAuthority: 'immutable-pre-integration-x-n',
    thermalProposalSourceAuthority,
    supportProfiles: SCHROEDER_SPATIAL_THERMAL_CONSUMERS,
    traversalCount: 2,
    traversalCountPerConsumer: 2,
    sharedTraversalConsumerCount: 2,
    // Encoding cannot know whether a bounded receipt will seal. Do not
    // advertise the preferred one-walk route as a guarantee: the exact
    // fallback is two hierarchy walks and preserves physics if capture fails.
    hierarchyTraversalCount: 2,
    preferredHierarchyTraversalCount: candidateCsrEnabled ? 1 : 2,
    maximumHierarchyTraversalCount: 2,
    reciprocalTraversalMode: candidateCsrEnabled
      ? 'fixed-source-row-thermal-candidate-replay-or-authenticated-exact-near-rewalk'
      : 'authenticated-exact-near-directory-rewalk',
    thermalCandidateCsrFallbackMode: candidateCsrEnabled
      ? 'authenticated-exact-near-directory-rewalk-on-unsealed-row-receipt'
      : null,
    thermalCandidateCsr: candidateCsrEnabled
      ? Object.freeze({
          schema: thermalCandidateCsr.schema,
          construction: thermalCandidateCsr.construction,
          sourceCapacity: thermalCandidateCsr.sourceCapacity,
          rowStride: thermalCandidateCsr.rowStride,
          candidateCapacity: thermalCandidateCsr.candidateCapacity,
          sourceRowStateBuffer: thermalCandidateCsr.sourceRowStateBuffer,
          replayBuffer: thermalCandidateCsr.replayBuffer,
          overflowPolicy: thermalCandidateCsr.overflowPolicy,
          routeEvidence: thermalCandidateCsr.routeEvidence,
          failClosed: true
        })
      : null,
    thermalCandidateCsrUnavailableReason: candidateCsrEnabled
      ? null
      : thermalCandidateCsr.reason,
    proposalBuffer,
    thermalDerivedBudgetBuffer: derivedBuffer,
    thermalConductivitySidecarBuffer: conductivitySidecarBuffer,
    thermalConductivitySidecarSchema:
      ULG_SCHROEDER_SPATIAL_THERMAL_CONDUCTIVITY_SIDECAR_SCHEMA,
    thermalConductivitySidecarHeaderLayout:
      SCHROEDER_SPATIAL_THERMAL_CONDUCTIVITY_SIDECAR_HEADER_LAYOUT,
    thermalConductivitySidecarRowLayout:
      SCHROEDER_SPATIAL_THERMAL_CONDUCTIVITY_SIDECAR_ROW_LAYOUT,
    thermalConductivitySidecarHeaderWords:
      SCHROEDER_SPATIAL_THERMAL_CONDUCTIVITY_SIDECAR_HEADER_WORDS,
    thermalConductivitySidecarRowWords:
      SCHROEDER_SPATIAL_THERMAL_CONDUCTIVITY_SIDECAR_ROW_WORDS,
    thermalConductivitySidecarProvenanceToken:
      responseUpload.contentFingerprintToken,
    thermalConductivitySidecarByteLength:
      conductivitySidecarByteLength(entry.capacity),
    activeThermalConductivitySidecarByteLength:
      conductivitySidecarByteLength(particleCount),
    thermalConductionPairLaw:
      contactInterfaceReceipt
        ? 'mechanical-interface-receipt-tpfa-series-resistance-or-same-continuum-overlap-disk'
        : 'harmonic-mean-conductivity-times-sphere-contact-disk-area-over-center-distance',
    thermalConductionContactAreaStatus:
      'matched-time-law-local-sphere-intersection-over-ss-authenticated-candidates',
    thermalConductionSpatialAuthorityScope:
      contactInterfaceReceipt
        ? 'exact-near-candidates-with-post-commit-mechanical-interface-receipt'
        : 'candidate-enumeration-only-no-per-pair-geometry-receipt',
    mechanicalContactInterfaceReceipt: contactInterfaceReceipt,
    legacyConductionRateEffective: false,
    activeDispatchBuffer,
    directoryAbiVersion,
    sourceWorkIdentity: directoryV2
      ? 'gpu-active-ordinal'
      : 'legacy-directory-member-rank',
    sourceWorkIndirectBuffer: directoryV2
      ? activeSourceView.activeSourceViewBuffer
      : activeDispatchBuffer,
    sourceWorkIndirectOffsetBytes: directoryV2
      ? activeSourceView.activeDispatchOffsetBytes
      : 0,
    physicalTopologyWorkIdentity: directoryV2
      ? 'gpu-physical-source-slot'
      : 'legacy-host-physical-source-index',
    physicalTopologyWorkIndirectBuffer: directoryV2
      ? activeSourceView.activeSourceViewBuffer
      : null,
    physicalTopologyWorkIndirectOffsetBytes: directoryV2
      ? activeSourceView.physicalDispatchOffsetBytes
      : 0,
    physicalTopologyReadbackPerformed: false,
    activeSourceProjectionMode,
    activeSourceView,
    activeSourceCountAuthority,
    activeSourceViewAdmissionStatus,
    activeRankView,
    activeRankViewAdmissionStatus,
    activeProjectionViewBuffer,
    thermalConductionProposalBuffer: proposalBuffer,
    thermalRadiationProposalBuffer: proposalBuffer,
    proposalBufferSchema: ULG_SCHROEDER_SPATIAL_THERMAL_PROPOSAL_BUFFER_SCHEMA,
    proposalHeaderWords: SCHROEDER_SPATIAL_THERMAL_PROPOSAL_HEADER_WORDS,
    proposalRowWords: SCHROEDER_SPATIAL_THERMAL_PROPOSAL_ROW_WORDS,
    proposalRowStrideFloats: SCHROEDER_SPATIAL_THERMAL_PROPOSAL_ROW_FLOATS,
    proposalBufferByteLength: proposalBufferByteLength(entry.capacity),
    activeProposalByteLength: proposalRowsByteLength(particleCount),
    exactEnergyLedgerWords: exactEnergyLedger ? SCHROEDER_SPATIAL_THERMAL_EXACT_ENERGY_WORDS : 0,
    exactEnergyLedgerByteOffset: proposalRowsByteLength(particleCount),
    // G4 receipt: counts [active, dormant, present, overflow] and per-source
    // flags, both GPU-written each matched-time encode; null when off.
    thermalDormancy: thermalDormancyConfig
      ? Object.freeze({
          schema: 'ulg.schroeder-thermal-dormancy.v1',
          epsilonK: thermalDormancyConfig.epsilonK,
          minCellEdgeM: thermalDormancyConfig.minCellEdgeM,
          predicate: 'halo-temperature-span-le-epsilon',
          pairConservative: true,
          gatedLaws: Object.freeze(['pair-conduction', 'pair-radiation']),
          countBuffer: thermalDormancyStage.countBuffer,
          dormantBuffer: thermalDormancyStage.dormantBuffer,
          activeIndicesBuffer: thermalDormancyStage.activeIndicesBuffer,
          indirectDispatchBuffer: thermalDormancyStage.indirectDispatchBuffer,
          indirectDispatchOffset: thermalDormancyStage.indirectDispatchOffset ?? 0,
          flagWordOffset: thermalDormancyFlagWord(particleCount),
          uncertaintyBuffer: derivedBuffer,
          uncertaintyWordOffset: thermalUncertaintyWord(particleCount)
        })
      : null,
    radiationDormancy: radiationDormancyStage
      ? Object.freeze({
          schema: 'ulg.schroeder-radiation-dormancy.v1',
          epsilonFluxWPerM2: Number(thermalDormancyConfig.radiationEpsilonFluxWPerM2) > 0
            ? Number(thermalDormancyConfig.radiationEpsilonFluxWPerM2)
            : 0,
          predicate: 'global-stefan-boltzmann-flux-bound-le-epsilon',
          pairConservative: true,
          gatedLaws: Object.freeze(['pair-radiation']),
          countBuffer: radiationDormancyStage.countBuffer,
          dormantBuffer: radiationDormancyStage.dormantBuffer,
          activeIndicesBuffer: radiationDormancyStage.activeIndicesBuffer,
          indirectDispatchBuffer: radiationDormancyStage.indirectDispatchBuffer,
          indirectDispatchOffset: radiationDormancyStage.indirectDispatchOffset ?? 16,
          flagRowWordOffset: 23
        })
      : null,
    proposalRowByteOffset:
      SCHROEDER_SPATIAL_THERMAL_PROPOSAL_HEADER_WORDS * Uint32Array.BYTES_PER_ELEMENT,
    proposalRowLayout: SCHROEDER_SPATIAL_THERMAL_PROPOSAL_ROW_LAYOUT,
    derivedRowLayout: SCHROEDER_SPATIAL_THERMAL_DERIVED_ROW_LAYOUT,
    derivedHeaderLayout: SCHROEDER_SPATIAL_THERMAL_DERIVED_HEADER_LAYOUT,
    derivedHeaderWords: SCHROEDER_SPATIAL_THERMAL_DERIVED_HEADER_WORDS,
    derivedRowWords: SCHROEDER_SPATIAL_THERMAL_DERIVED_ROW_WORDS,
    derivedBufferByteLength: derivedBufferByteLength(entry.capacity),
    activeDerivedByteLength: derivedBufferByteLength(particleCount),
    proposalHeaderLayout: SCHROEDER_SPATIAL_THERMAL_PROPOSAL_HEADER_LAYOUT,
    conductionEvidenceBuffer,
    radiationEvidenceBuffer,
    evidenceSchema: ULG_SCHROEDER_SPATIAL_THERMAL_EVIDENCE_SCHEMA,
    evidenceLayout: SCHROEDER_SPATIAL_THERMAL_EVIDENCE_LAYOUT,
    evidenceWordCount: SCHROEDER_SPATIAL_THERMAL_EVIDENCE_WORDS,
    consumerAuthentications: Object.freeze([...authentications]),
    consumerReceipts,
    consumerReceipt(consumerId) {
      return consumerReceipts[consumerId] ?? null;
    },
    gpuEvidenceByConsumer: null,
    resultCountersObserved: false,
    preparedLawConfig,
    producerApplySubmissionPolicy: 'single-command-buffer-producer-before-apply',
    matchedTimeQueryPolicy:
      'current-position-exact-filter-over-frozen-x-n-directory-expanded-by-two-times-max-displacement-plus-one-cell-halo',
    artifactDescriptors: Object.freeze({
      [SCHROEDER_SPATIAL_THERMAL_CONSUMER.CONDUCTION]: Object.freeze({
        spatialEpochGenerationId: execution.generationId,
        thermalConductionProposalBuffer: proposalBuffer,
        consumerReceiptBuffer: conductionEvidenceBuffer,
        owned: false,
        owner: 'schroeder-spatial-thermal-device-arena-cache'
      }),
      [SCHROEDER_SPATIAL_THERMAL_CONSUMER.RADIATION]: Object.freeze({
        spatialEpochGenerationId: execution.generationId,
        thermalRadiationProposalBuffer: proposalBuffer,
        consumerReceiptBuffer: radiationEvidenceBuffer,
        owned: false,
        owner: 'schroeder-spatial-thermal-device-arena-cache'
      })
    }),
    canonicalApplyMode: Object.freeze({
      status: 'thermal-canonical-proposal-apply-ready',
      replacesLegacyNeighborBinding: 10,
      paramsSentinelOffsetBytes: SCHROEDER_SPATIAL_THERMAL_CANONICAL_PARAMS_OFFSET_BYTES,
      paramsSentinelValue: SCHROEDER_SPATIAL_THERMAL_CANONICAL_PARAMS_SENTINEL,
      invalidHeaderWordIndices: Object.freeze([6, 7]),
      publishedRowCountHeaderWord: 15,
      completeSetPolicy:
        'both-invalid-counts-zero-and-published-row-count-equals-particle-count-or-apply-no-pair-rows',
      specificEnergyDeltaPolicy:
        'reciprocal-directional-energy-budget-with-live-response-and-neighbor-inverse-bounds-before-wall-and-ambient-laws'
    }),
    directoryBuildCount: 0,
    sharedGenerationDirectoryBuildCount: 1,
    privateBuildCount: 0,
    fixedCandidateBuildCount: 0,
    exhaustiveTraversalCount: 0,
    candidateBudget: null,
    fullParticleReadbackPerformed: false,
    fullParticleReadbackFree: true,
    ...createGpuReadbackTelemetry({
      scope: 'schroeder-spatial-thermal-proposal'
    }),
    readbackMode: 'no-full-readback',
    bufferOwnership: 'device-arena-runtime-cache',
    ownsProposalBuffer: false,
    ownsEvidenceBuffers: false,
    runtimeCacheHit: cacheHit,
    runtimeCapacity: entry.capacity,
    spatialRuntimeCapacity: entry.spatialCapacity,
    runtimeAllocationCount: runtime.allocationCount,
    authorizeQueueOrderedCanonicalApplyRetirement,
    hasQueueOrderedCanonicalApplyRetirementAuthority,
    releaseAfterCanonicalApplySubmittedWork,
    abandonPreparedWork,
    get lifecycleStatus() { return artifactRecord.lifecycleStatus; },
    get matchedTimeStateBuffer() { return artifactRecord.currentStateBuffer; },
    get matchedTimeThermoBuffer() { return artifactRecord.currentThermoBuffer; },
    get thermalContactGeometryAuthority() {
      return artifactRecord.contactGeometryAuthority;
    },
    get matchedTimeProducerEncoded() { return artifactRecord.encoded; },
    get matchedTimeProducerSubmissionObserved() {
      return artifactRecord.submissionObserved;
    },
    get terminalDisposition() { return artifactRecord.terminalDisposition; },
    get terminalReason() { return artifactRecord.terminalReason; },
    get released() { return artifactRecord.released; }
  });
  artifactRecord.artifact = artifact;
  thermalProposalArtifacts.set(artifact, artifactRecord);
  lossTargetHolder.target = {
    artifactRecord,
    thermalProposalSourceAuthority,
    releaseLease
  };
  if (device?.lost?.then) {
    registerThermalProposalDeviceLoss(device, lossTargetHolder);
  }
  return artifact;
  } catch (error) {
    potentialLease?.release();
    if (
      ownsSchroederSpatialEpochGenerationConsumerLease(
        generationConsumerLease,
        generation
      )
    ) {
      releaseSchroederSpatialEpochGenerationConsumerLease(
        generationConsumerLease,
        { discardedEncoder: true }
      );
    }
    const sourceAuthorityRecord = thermalProposalSourceAuthorities.get(
      thermalProposalSourceAuthority
    );
    if (sourceAuthorityRecord) sourceAuthorityRecord.active = false;
    if (entry) {
      entry.inUseGenerationId = null;
      entry.releaseScheduled = false;
    }
    throw error;
  }
}

/**
 * Native-test-only S9D-4 control. It replaces only the prepared artifact's two
 * exact-directory proposal pipelines with an exact-cell-tree shadow before
 * current-state binding. The normal runtime never calls or selects this hook.
 */
export function armSchroederSpatialThermalTreeShadowForNativeTest({
  device,
  schroederSpatialThermalProposal,
  observeTraversalCounters = true
} = {}) {
  const artifact = schroederSpatialThermalProposal;
  const record = thermalProposalArtifacts.get(artifact);
  if (!record || record.artifact !== artifact) {
    throw new TypeError(
      'Native thermal tree shadow requires the exact runtime-issued proposal artifact'
    );
  }
  if (device !== record.device || lostThermalProposalDevices.has(device)) {
    throw new TypeError(
      'Native thermal tree shadow requires the live proposal device'
    );
  }
  if (record.directoryV2) {
    throw new Error(
      'Native thermal tree shadow is directory-v1-only; directory-v2 must exercise the production ActiveSource path'
    );
  }
  if (
    record.released
    || record.releaseScheduled
    || record.materialized
    || record.encoded
    || record.lifecycleStatus !== 'prepared'
    || record.nativeTestTreeShadow
    || record.nativeTestSourceCellTreeShadow
    || record.nativeTestExhaustiveShadow
  ) {
    throw new Error(
      'Native thermal tree shadow must arm one fresh prepared proposal exactly once'
    );
  }
  if (
    artifact.consumerAuthentications.length
      !== SCHROEDER_SPATIAL_THERMAL_CONSUMERS.length
    || artifact.consumerAuthentications.some((authentication) => (
      authentication?.ready !== true
      || authentication.authenticated !== true
    ))
  ) {
    throw new Error(
      'Native thermal tree shadow requires both authenticated thermal support profiles'
    );
  }
  const treeAdmission = resolveSchroederSpatialExactNearCellTreeForConsumer(
    record.generation?.exactNearCellTree,
    {
      device,
      spatialExecution: record.execution,
      // The tree buffer is law-neutral. Its creation-time reaction profile is
      // only the builder's directory-admission witness, not thermal authority.
      supportProfileId: null
    }
  );
  if (treeAdmission.ready !== true) {
    const error = new Error(
      `Native thermal tree shadow rejected exact-cell tree: ${
        treeAdmission.status || 'unknown tree admission'
      }`
    );
    error.code = 'ERR_SCHROEDER_SPATIAL_THERMAL_TREE_SHADOW_ADMISSION';
    throw error;
  }

  const observed = observeTraversalCounters === true;
  const code = createSchroederSpatialThermalTreeShadowWgslForNativeTest({
    observeTraversalCounters: observed
  });
  const diagnosticBuffer = observed
    ? createBuffer(
        device,
        'ulg-native-test-s9d4-thermal-tree-shadow-diagnostics',
        SCHROEDER_SPATIAL_THERMAL_TREE_SHADOW_DIAGNOSTIC_WORDS
          * Uint32Array.BYTES_PER_ELEMENT,
        GPU_BUFFER_USAGE.STORAGE
          | GPU_BUFFER_USAGE.COPY_SRC
          | GPU_BUFFER_USAGE.COPY_DST
      )
    : null;
  const traversalBindings = [
    computeBufferBinding(0, 'read-only-storage'),
    computeBufferBinding(1, 'storage'),
    computeBufferBinding(2, 'read-only-storage'),
    computeBufferBinding(3, 'storage'),
    computeBufferBinding(4, 'storage'),
    computeBufferBinding(5, 'storage'),
    computeBufferBinding(6, 'uniform'),
    computeBufferBinding(7, 'uniform'),
    computeBufferBinding(8, 'uniform'),
    computeBufferBinding(9, 'read-only-storage'),
    computeBufferBinding(10, 'read-only-storage'),
    computeBufferBinding(11, 'storage'),
    computeBufferBinding(12, 'read-only-storage'),
    computeBufferBinding(13, 'storage'),
    ...(observed ? [computeBufferBinding(14, 'storage')] : []),
    computeBufferBinding(15, 'read-only-storage')
  ];
  let treeBudgetPipeline = null;
  let treeProposalPipeline = null;
  try {
    treeBudgetPipeline = createCachedExplicitComputePipeline(device, {
      cacheKey: `ulg-native-test-s9d4-thermal-tree-shadow-budget.${
        observed ? 'observed' : 'unobserved'
      }.v4`,
      label: 'ulg-native-test-s9d4-thermal-tree-shadow-budget',
      code,
      entryPoint: 'budget',
      bindings: traversalBindings
    });
    treeProposalPipeline = createCachedExplicitComputePipeline(device, {
      cacheKey: `ulg-native-test-s9d4-thermal-tree-shadow-proposal.${
        observed ? 'observed' : 'unobserved'
      }.v4`,
      label: 'ulg-native-test-s9d4-thermal-tree-shadow-proposal',
      code,
      entryPoint: 'propose',
      bindings: traversalBindings
    });
  } catch (error) {
    diagnosticBuffer?.destroy?.();
    throw error;
  }
  record.budgetPipeline = treeBudgetPipeline;
  record.proposalPipeline = treeProposalPipeline;
  const receipt = Object.freeze({
    schema: 'peercompute.ulg.native-test.s9d4-thermal-tree-shadow.v0',
    status: 'native-test-thermal-tree-shadow-armed',
    nativeTestOnly: true,
    traversal: 'immutable-canonical-exact-cell-tree',
    fallback: null,
    generation: record.generation,
    generationId: record.execution.generationId,
    tree: treeAdmission.tree,
    treeBuffer: treeAdmission.treeBuffer,
    observeTraversalCounters: observed,
    diagnosticBuffer,
    diagnosticWordCount: observed
      ? SCHROEDER_SPATIAL_THERMAL_TREE_SHADOW_DIAGNOSTIC_WORDS
      : 0,
    diagnosticLayout: Object.freeze([
      'budgetNodeVisitCount:atomic<u32>',
      'budgetLeafVisitCount:atomic<u32>',
      'budgetMemberVisitCount:atomic<u32>',
      'proposalNodeVisitCount:atomic<u32>',
      'proposalLeafVisitCount:atomic<u32>',
      'proposalMemberVisitCount:atomic<u32>'
    ])
  });
  record.nativeTestTreeShadow = receipt;
  return receipt;
}

/**
 * Native-test-only S9D-5 control. It builds a sealed source-cell candidate
 * bitset by traversing the exact same immutable tree once per canonical cell,
 * then dispatches source-cell x 64-member-chunk workgroups. The production
 * direct traversal is neither selected nor retained as a failure route.
 */
export function armSchroederSpatialThermalSourceCellTreeShadowForNativeTest({
  device,
  schroederSpatialThermalProposal,
  observeTraversalCounters = true
} = {}) {
  const artifact = schroederSpatialThermalProposal;
  const record = thermalProposalArtifacts.get(artifact);
  if (!record || record.artifact !== artifact) {
    throw new TypeError(
      'Native thermal source-cell tree shadow requires the exact runtime-issued proposal artifact'
    );
  }
  if (device !== record.device || lostThermalProposalDevices.has(device)) {
    throw new TypeError(
      'Native thermal source-cell tree shadow requires the live proposal device'
    );
  }
  if (record.directoryV2) {
    throw new Error(
      'Native thermal source-cell tree shadow is directory-v1-only; directory-v2 must exercise the production ActiveSource path'
    );
  }
  if (
    record.released
    || record.releaseScheduled
    || record.materialized
    || record.encoded
    || record.lifecycleStatus !== 'prepared'
    || record.nativeTestTreeShadow
    || record.nativeTestSourceCellTreeShadow
    || record.nativeTestExhaustiveShadow
  ) {
    throw new Error(
      'Native thermal source-cell tree shadow must arm one fresh prepared proposal exactly once'
    );
  }
  if (
    artifact.consumerAuthentications.length
      !== SCHROEDER_SPATIAL_THERMAL_CONSUMERS.length
    || artifact.consumerAuthentications.some((authentication) => (
      authentication?.ready !== true
      || authentication.authenticated !== true
    ))
  ) {
    throw new Error(
      'Native thermal source-cell tree shadow requires both authenticated thermal support profiles'
    );
  }
  const treeAdmission = resolveSchroederSpatialExactNearCellTreeForConsumer(
    record.generation?.exactNearCellTree,
    {
      device,
      spatialExecution: record.execution,
      supportProfileId: null
    }
  );
  if (treeAdmission.ready !== true) {
    const error = new Error(
      `Native thermal source-cell tree shadow rejected exact-cell tree: ${
        treeAdmission.status || 'unknown tree admission'
      }`
    );
    error.code =
      'ERR_SCHROEDER_SPATIAL_THERMAL_SOURCE_CELL_TREE_SHADOW_ADMISSION';
    throw error;
  }
  const sourceCapacity = exactU32(
    treeAdmission.tree.sourceCapacity,
    'native thermal source-cell tree sourceCapacity',
    { positive: true }
  );
  const cellCapacity = exactU32(
    treeAdmission.tree.layout?.cellCapacity,
    'native thermal source-cell tree cellCapacity',
    { positive: true }
  );
  const nodeCapacity = exactU32(
    treeAdmission.tree.layout?.nodeCapacity,
    'native thermal source-cell tree nodeCapacity',
    { positive: true }
  );
  const plan = thermalSourceCellBatchPlan(device, {
    sourceCapacity,
    cellCapacity,
    nodeCapacity
  });
  const observed = observeTraversalCounters === true;
  const code =
    createSchroederSpatialThermalSourceCellTreeShadowWgslForNativeTest({
      sourceCapacity,
      cellCapacity,
      nodeCapacity,
      observeTraversalCounters: observed
    });
  const treeRuntime = treeAdmission.tree.ownerRuntime;
  if (
    typeof treeRuntime?.acquireExecutionConsumerLease !== 'function'
    || typeof treeRuntime?.releaseExecutionConsumerLease !== 'function'
    || typeof treeRuntime?.releaseExecutionConsumerLeaseAfter !== 'function'
  ) {
    throw new Error(
      'Native thermal source-cell tree shadow requires a spanning tree consumer lease'
    );
  }
  const generationConsumerLease =
    acquireSchroederSpatialEpochGenerationConsumerLease(
      record.generation,
      { consumerId: 's9d5-native-thermal-source-cell-tree-shadow' }
    );
  let treeConsumerLease = null;
  try {
    treeConsumerLease = treeRuntime.acquireExecutionConsumerLease(
      treeAdmission.tree,
      { consumerId: 's9d5-native-thermal-source-cell-tree-shadow' }
    );
  } catch (error) {
    releaseSchroederSpatialEpochGenerationConsumerLease(
      generationConsumerLease,
      { discardedEncoder: true }
    );
    throw error;
  }
  let batchBuffer = null;
  let dispatchBuffer = null;
  const bindings = [
    computeBufferBinding(0, 'read-only-storage'),
    computeBufferBinding(1, 'storage'),
    computeBufferBinding(2, 'read-only-storage'),
    computeBufferBinding(3, 'storage'),
    computeBufferBinding(4, 'storage'),
    computeBufferBinding(5, 'storage'),
    computeBufferBinding(6, 'uniform'),
    computeBufferBinding(7, 'uniform'),
    computeBufferBinding(8, 'uniform'),
    computeBufferBinding(9, 'read-only-storage'),
    computeBufferBinding(10, 'read-only-storage'),
    computeBufferBinding(11, 'storage'),
    computeBufferBinding(12, 'read-only-storage'),
    computeBufferBinding(13, 'storage'),
    computeBufferBinding(14, 'storage'),
    computeBufferBinding(15, 'read-only-storage')
  ];
  const pipelineSpecs = [
    ['initializePipeline', 'initialize_source_cell_batch', 'initialize'],
    ['projectionPipeline', 'materialize_source_cell_projection', 'projection'],
    ['buildPipeline', 'build_source_cell_batch', 'build'],
    ['finalizePipeline', 'finalize_source_cell_batch', 'finalize'],
    ['budgetPipeline', 'budget', 'budget'],
    ['proposalPipeline', 'propose', 'proposal']
  ];
  const pipelines = {};
  try {
    batchBuffer = createBuffer(
      device,
      'ulg-native-test-s9d5-thermal-source-cell-batch',
      plan.byteLength,
      GPU_BUFFER_USAGE.STORAGE
        | GPU_BUFFER_USAGE.INDIRECT
        | GPU_BUFFER_USAGE.COPY_SRC
        | GPU_BUFFER_USAGE.COPY_DST
    );
    dispatchBuffer = createBuffer(
      device,
      'ulg-native-test-s9d5-thermal-source-cell-dispatch',
      3 * Uint32Array.BYTES_PER_ELEMENT,
      GPU_BUFFER_USAGE.INDIRECT
        | GPU_BUFFER_USAGE.COPY_SRC
        | GPU_BUFFER_USAGE.COPY_DST
    );
    for (const [field, entryPoint, label] of pipelineSpecs) {
      pipelines[field] = createCachedExplicitComputePipeline(device, {
        cacheKey: `ulg-native-test-s9d5-thermal-source-cell-${label}.${
          observed ? 'observed' : 'unobserved'
        }.v4.${sourceCapacity}.${cellCapacity}.${nodeCapacity}`,
        label: `ulg-native-test-s9d5-thermal-source-cell-${label}`,
        code,
        entryPoint,
        bindings
      });
    }
  } catch (error) {
    batchBuffer?.destroy?.();
    dispatchBuffer?.destroy?.();
    treeRuntime.releaseExecutionConsumerLease(
      treeConsumerLease,
      { discardedEncoder: true }
    );
    releaseSchroederSpatialEpochGenerationConsumerLease(
      generationConsumerLease,
      { discardedEncoder: true }
    );
    throw error;
  }
  const receipt = Object.freeze({
    schema:
      'peercompute.ulg.native-test.s9d5-thermal-source-cell-tree-shadow.v0',
    status: 'native-test-thermal-source-cell-tree-shadow-armed',
    nativeTestOnly: true,
    traversal: 'immutable-canonical-exact-cell-tree-source-cell-batched',
    sourceAuthority: 'frozen-canonical-directory-cells-and-member-ranks',
    envelope: 'authenticated-source-leaf-aabb-plus-global-r-plus-two-d',
    targetFilter: 'canonical-per-source-exact-cell-key-cuboid',
    ordering: 'ascending-canonical-target-cell-and-member-rank',
    pairPredicate: 'unchanged-current-state-thermal-pair-law',
    fallback: null,
    generation: record.generation,
    generationId: record.execution.generationId,
    supportEpoch: record.execution.supportEpoch,
    tree: treeAdmission.tree,
    treeBuffer: treeAdmission.treeBuffer,
    treeArenaIndex: treeAdmission.tree.arenaIndex,
    treeArenaGeneration: treeAdmission.tree.arenaGeneration,
    treeConsumerLease,
    generationConsumerLease,
    directoryBuffer: record.execution.directoryBuffer,
    observeTraversalCounters: observed,
    plan,
    batchBuffer,
    dispatchBuffer,
    batchWordCount: plan.wordLength,
    batchByteLength: plan.byteLength,
    dispatchByteOffset: plan.dispatchByteOffset,
    initializePipeline: pipelines.initializePipeline,
    projectionPipeline: pipelines.projectionPipeline,
    buildPipeline: pipelines.buildPipeline,
    finalizePipeline: pipelines.finalizePipeline,
    diagnosticLayout: Object.freeze([
      'magic:u32',
      'version:u32',
      'status:atomic<u32>',
      'generationId:u32',
      'supportEpoch:u32',
      'cellCount:u32',
      'cellCapacity:u32',
      'sourceCapacity:u32',
      'bitsetRowWords:u32',
      'wordLength:u32',
      'inverseSourceRankOffsetWords:u32',
      'cellRowStateOffsetWords:u32',
      'bitsetOffsetWords:u32',
      'reserved13:u32',
      'reserved14:u32',
      'reserved15:u32',
      'dispatchX:u32',
      'dispatchY:u32',
      'dispatchZ:u32',
      'reserved19:u32',
      'validatedNodeCount:atomic<u32>',
      'invalidNodeCount:atomic<u32>',
      'builtCellRowCount:atomic<u32>',
      'invalidCellRowCount:atomic<u32>',
      'projectedSourceCount:atomic<u32>',
      'projectionFailureCount:atomic<u32>',
      'maximumSourceCellMemberCount:atomic<u32>',
      'sourceCellTreeWalkCount:atomic<u32>',
      'buildNodeVisitCount:atomic<u32>',
      'buildIntersectingLeafCount:atomic<u32>',
      'buildCandidateCellCount:atomic<u32>',
      'reserved31:u32',
      'budgetSourceRowCount:atomic<u32>',
      'budgetBitsetWordCount:atomic<u32>',
      'budgetAcceptedCellCount:atomic<u32>',
      'budgetTargetMemberCount:atomic<u32>',
      'proposalSourceRowCount:atomic<u32>',
      'proposalBitsetWordCount:atomic<u32>',
      'proposalAcceptedCellCount:atomic<u32>',
      'proposalTargetMemberCount:atomic<u32>'
    ])
  });
  record.budgetPipeline = pipelines.budgetPipeline;
  record.proposalPipeline = pipelines.proposalPipeline;
  record.nativeTestSourceCellTreeShadow = receipt;
  return receipt;
}

/**
 * Native-test-only brute-force control for S9D-4. It preserves the production
 * pair law, evidence, projection, and CSR ABI, but streams every particle
 * index instead of using directory membership or the cell tree.
 */
export function armSchroederSpatialThermalExhaustiveShadowForNativeTest({
  device,
  schroederSpatialThermalProposal
} = {}) {
  const artifact = schroederSpatialThermalProposal;
  const record = thermalProposalArtifacts.get(artifact);
  if (!record || record.artifact !== artifact) {
    throw new TypeError(
      'Native thermal exhaustive shadow requires the exact runtime-issued proposal artifact'
    );
  }
  if (device !== record.device || lostThermalProposalDevices.has(device)) {
    throw new TypeError(
      'Native thermal exhaustive shadow requires the live proposal device'
    );
  }
  if (record.directoryV2) {
    throw new Error(
      'Native thermal exhaustive shadow is directory-v1-only; directory-v2 must exercise the production ActiveSource path'
    );
  }
  if (
    record.released
    || record.releaseScheduled
    || record.materialized
    || record.encoded
    || record.lifecycleStatus !== 'prepared'
    || record.nativeTestTreeShadow
    || record.nativeTestSourceCellTreeShadow
    || record.nativeTestExhaustiveShadow
  ) {
    throw new Error(
      'Native thermal exhaustive shadow must arm one fresh prepared proposal exactly once'
    );
  }
  if (
    artifact.consumerAuthentications.length
      !== SCHROEDER_SPATIAL_THERMAL_CONSUMERS.length
    || artifact.consumerAuthentications.some((authentication) => (
      authentication?.ready !== true
      || authentication.authenticated !== true
    ))
  ) {
    throw new Error(
      'Native thermal exhaustive shadow requires both authenticated thermal support profiles'
    );
  }
  const code =
    createSchroederSpatialThermalExhaustiveShadowWgslForNativeTest();
  const traversalBindings = [
    computeBufferBinding(0, 'read-only-storage'),
    computeBufferBinding(1, 'storage'),
    computeBufferBinding(2, 'read-only-storage'),
    computeBufferBinding(3, 'storage'),
    computeBufferBinding(4, 'storage'),
    computeBufferBinding(5, 'storage'),
    computeBufferBinding(6, 'uniform'),
    computeBufferBinding(7, 'uniform'),
    computeBufferBinding(8, 'uniform'),
    computeBufferBinding(9, 'read-only-storage'),
    computeBufferBinding(10, 'read-only-storage'),
    computeBufferBinding(11, 'storage'),
    computeBufferBinding(12, 'read-only-storage'),
    computeBufferBinding(13, 'storage'),
    computeBufferBinding(15, 'read-only-storage')
  ];
  const budgetPipeline = createCachedExplicitComputePipeline(device, {
    cacheKey: 'ulg-native-test-s9d4-thermal-exhaustive-shadow-budget.v4',
    label: 'ulg-native-test-s9d4-thermal-exhaustive-shadow-budget',
    code,
    entryPoint: 'budget',
    bindings: traversalBindings
  });
  const proposalPipeline = createCachedExplicitComputePipeline(device, {
    cacheKey: 'ulg-native-test-s9d4-thermal-exhaustive-shadow-proposal.v4',
    label: 'ulg-native-test-s9d4-thermal-exhaustive-shadow-proposal',
    code,
    entryPoint: 'propose',
    bindings: traversalBindings
  });
  record.budgetPipeline = budgetPipeline;
  record.proposalPipeline = proposalPipeline;
  const receipt = Object.freeze({
    schema: 'peercompute.ulg.native-test.s9d4-thermal-exhaustive-shadow.v0',
    status: 'native-test-thermal-exhaustive-shadow-armed',
    nativeTestOnly: true,
    traversal: 'independent-particle-index-brute-force',
    fallback: null,
    generation: record.generation,
    generationId: record.execution.generationId
  });
  record.nativeTestExhaustiveShadow = receipt;
  return receipt;
}

function createMatchedTimeThermalContactGeometryAuthority({
  device,
  artifact,
  record,
  currentStateBuffer
}) {
  const conductionAuthentication = record.consumerAuthentications.find(
    ({ consumerId }) => (
      consumerId === SCHROEDER_SPATIAL_THERMAL_CONSUMER.CONDUCTION
    )
  );
  const conductionReceipt = record.consumerReceipts[
    SCHROEDER_SPATIAL_THERMAL_CONSUMER.CONDUCTION
  ];
  const execution = record.execution;
  const mechanicalReceipt = record.contactInterfaceReceipt ?? null;
  const epochFields = [
    'storageGeneration',
    'physicsTick',
    'physicsSubstep',
    'positionEpoch',
    'topologyEpoch',
    'chartEpoch',
    'levelEpoch',
    'supportEpoch'
  ];
  let runtimeOwnsExecution = false;
  let runtimeSubmittedExecution = false;
  try {
    runtimeOwnsExecution =
      record.generation.runtime?.ownsExecution?.(execution) === true;
    runtimeSubmittedExecution =
      record.generation.runtime?.isExecutionSubmitted?.(execution) === true;
  } catch {
    runtimeOwnsExecution = false;
    runtimeSubmittedExecution = false;
  }
  const epochMatches = epochFields.every((field) => (
    Object.is(conductionAuthentication?.epochIdentity?.[field], execution[field])
    && Object.is(conductionReceipt?.epochIdentity?.[field], execution[field])
    && Object.is(
      artifact.thermalProposalSourceAuthority?.epochIdentity?.[field],
      execution[field]
    )
  ));
  const admitted = Boolean(
    conductionAuthentication?.ready === true
    && conductionAuthentication.authenticated === true
    && conductionAuthentication.consumerId
      === SCHROEDER_SPATIAL_THERMAL_CONSUMER.CONDUCTION
    && conductionAuthentication.supportProfileId
      === SCHROEDER_SPATIAL_SUPPORT_PROFILE_THERMAL_CONDUCTION_V1
    && conductionAuthentication.generation === record.generation
    && conductionAuthentication.execution === execution
    && conductionAuthentication.directoryBuffer === execution.directoryBuffer
    && artifact.consumerAuthentications.includes(conductionAuthentication)
    && artifact.consumerReceipt(
      SCHROEDER_SPATIAL_THERMAL_CONSUMER.CONDUCTION
    ) === conductionReceipt
    && isSchroederSpatialExactNearResidentConsumerBinding(conductionReceipt)
    && conductionReceipt.consumerId
      === SCHROEDER_SPATIAL_THERMAL_CONSUMER.CONDUCTION
    && conductionReceipt.supportProfileId
      === SCHROEDER_SPATIAL_SUPPORT_PROFILE_THERMAL_CONDUCTION_V1
    && conductionReceipt.generationId === execution.generationId
    && conductionReceipt.residentEvidence?.evidenceBuffer
      === record.conductionEvidenceBuffer
    && conductionReceipt.residentEvidence?.controlBuffer
      === record.proposalBuffer
    && conductionReceipt.residentEvidence?.failClosedOnOverflow === true
    && conductionReceipt.residentEvidence?.partialPublicationAllowed === false
    && artifact.thermalProposalSourceAuthority?.generation === record.generation
    && artifact.thermalProposalSourceAuthority?.device === device
    && artifact.thermalProposalSourceAuthority?.stateBuffer
      === record.frozenStateBuffer
    && record.generation.execution === execution
    && execution.released !== true
    && runtimeOwnsExecution
    && runtimeSubmittedExecution
    && epochMatches
    && webGpuBufferMatchesDevice(execution.directoryBuffer, device)
    && webGpuBufferMatchesDevice(record.frozenStateBuffer, device)
    && webGpuBufferMatchesDevice(currentStateBuffer, device)
    && webGpuBufferMatchesDevice(record.derivedBuffer, device)
    && webGpuBufferMatchesDevice(record.conductivitySidecarBuffer, device)
    && (
      !mechanicalReceipt
      || (
        mechanicalReceipt.schema
          === ULG_SCHROEDER_SPATIAL_MECHANICAL_INTERFACE_RECEIPT_SCHEMA
        && mechanicalReceipt.generation === record.generation
        && mechanicalReceipt.device === device
        && mechanicalReceipt.released !== true
        && mechanicalReceipt.releaseScheduled !== true
        && mechanicalReceipt.generationId === execution.generationId
        && mechanicalReceipt.storageGeneration === execution.storageGeneration
        && mechanicalReceipt.physicsTick === execution.physicsTick
        && mechanicalReceipt.physicsSubstep === execution.physicsSubstep
        && mechanicalReceipt.positionEpoch === execution.positionEpoch
        && mechanicalReceipt.topologyEpoch === execution.topologyEpoch
        && mechanicalReceipt.supportEpoch === execution.supportEpoch
        && mechanicalReceipt.particleCount === record.particleCount
        && webGpuBufferMatchesDevice(mechanicalReceipt.buffer, device)
      )
    )
  );
  if (!admitted) {
    const error = new Error(
      'Matched-time thermal contact geometry lost its exact candidate, epoch, or buffer authority'
    );
    error.code =
      'ERR_SCHROEDER_SPATIAL_THERMAL_CONTACT_GEOMETRY_AUTHORITY';
    throw error;
  }
  return Object.freeze({
    schema:
      ULG_SCHROEDER_SPATIAL_THERMAL_CONTACT_GEOMETRY_AUTHORITY_SCHEMA,
    status: 'schroeder-spatial-thermal-contact-geometry-authority-bound',
    ready: true,
    generation: record.generation,
    generationId: execution.generationId,
    epochIdentity: conductionAuthentication.epochIdentity,
    device,
    ssAuthorityScope: 'candidate-enumeration-only',
    candidateEnumerationAuthority:
      'gpu-authenticated-exact-near-thermal-conduction-consumer',
    conductionAuthentication,
    conductionConsumerReceipt: conductionReceipt,
    exactNearDirectoryBuffer: execution.directoryBuffer,
    frozenDirectoryStateBuffer: record.frozenStateBuffer,
    matchedTimeStateBuffer: currentStateBuffer,
    phaseDerivedRadiusBuffer: record.derivedBuffer,
    phaseConductivitySidecarBuffer: record.conductivitySidecarBuffer,
    contactPredicateAuthority:
      mechanicalReceipt
        ? 'post-commit-mechanical-interface-receipt-or-same-continuum-overlap-disk-v1'
        : 'law-local-same-continuum-overlap-disk-v1',
    interfaceContactGeometryAuthority:
      mechanicalReceipt
        ? 'mechanical-final-residual-effective-face-area-receipt-v1'
        : null,
    interfaceThermalResistanceAuthority:
      'two-half-cell-series-resistance-with-zero-added-interface-resistance-v1',
    mechanicalPositionResidualToleranceFraction:
      SCHROEDER_SPATIAL_MECHANICAL_POSITION_RESIDUAL_TOLERANCE_FRACTION,
    conductionPathAuthority:
      mechanicalReceipt
        ? 'matched-time-center-distance-or-two-half-cell-series-path'
        : 'law-local-matched-time-center-distance',
    perPairSsGeometryReceipt: mechanicalReceipt,
    pairGeometryBuffer: mechanicalReceipt?.buffer ?? null,
    mechanicalContactReceipt: mechanicalReceipt,
    hostContactGeometrySummary: null,
    hostSummaryReadbackPerformed: false,
    fullParticleReadbackPerformed: false,
    broadAbiExpansionPerformed: false,
    failClosedOnAuthorityMismatch: true
  });
}

/**
 * Bind one prepared canonical thermal artifact to the exact post-mechanics
 * particle state. The returned producer is single-use and must be encoded
 * immediately before the canonical thermal apply in the same command encoder.
 */
export function createSchroederSpatialMatchedTimeThermalProposalEncoderStage({
  device,
  schroederSpatialThermalProposal,
  currentStateBuffer,
  currentThermoBuffer,
  thermalResponseGraphUpload = null,
  dtS,
  smoothingLengthM,
  conductionRate,
  gpuTimestampRecorder = null
} = {}) {
  const artifact = schroederSpatialThermalProposal;
  const record = thermalProposalArtifacts.get(artifact);
  if (!record || record.artifact !== artifact) {
    throw new TypeError(
      'Matched-time thermal materialization requires the exact runtime-issued proposal artifact'
    );
  }
  if (lostThermalProposalDevices.has(device)) {
    throw new Error('Matched-time thermal proposal device is lost');
  }
  if (device !== record.device) {
    throw new TypeError('Matched-time thermal materialization requires the proposal device');
  }
  if (
    record.released
    || record.releaseScheduled
    || record.materialized
    || record.lifecycleStatus !== 'prepared'
  ) {
    throw new Error('Matched-time thermal proposal materialization is single-use');
  }
  if (
    !ownsSchroederSpatialEpochGenerationConsumerLease(
      record.generationConsumerLease,
      record.generation
    )
  ) {
    const error = new Error(
      'Matched-time thermal proposal lost its spatial-generation consumer lease'
    );
    error.code =
      'ERR_SCHROEDER_SPATIAL_THERMAL_GENERATION_LEASE_STALE';
    throw error;
  }
  if (!isLiveThermalProposalSourceAuthority(
    artifact.thermalProposalSourceAuthority,
    {
      device,
      generation: record.generation,
      generationConsumerLease: record.generationConsumerLease,
      stateBuffer: record.frozenStateBuffer,
      thermoBuffer: record.frozenThermoBuffer,
      particleCount: record.particleCount
    }
  )) {
    throw new Error('Matched-time thermal proposal frozen x_n authority is no longer live');
  }
  const stateBuffer = requireBuffer(
    device,
    currentStateBuffer,
    'currentStateBuffer',
    record.particleCount * 2 * 4 * Float32Array.BYTES_PER_ELEMENT
  );
  const thermoBuffer = requireBuffer(
    device,
    currentThermoBuffer,
    'currentThermoBuffer',
    record.particleCount * 3 * 4 * Float32Array.BYTES_PER_ELEMENT
  );
  if (thermalResponseGraphUpload) {
    const bufferFields = [
      'responseRecordBuffer',
      'responseBuffer',
      'graphNodeBuffer',
      'graphSampleBuffer',
      'responseThermalConductivityBuffer'
    ];
    if (
      bufferFields.some(
        (field) => thermalResponseGraphUpload[field] !== record.responseUpload[field]
      )
      || thermalResponseGraphUpload.materialCount !== record.responseUpload.materialCount
      || thermalResponseGraphUpload.responseCount !== record.responseUpload.responseCount
      || thermalResponseGraphUpload.contentFingerprint
        !== record.responseUpload.contentFingerprint
    ) {
      throw new Error(
        'Matched-time thermal producer and apply must share the prepared response graph family'
      );
    }
  }
  const applyLawConfig = normalizeThermalLawConfig({
    dtS,
    smoothingLengthM,
    conductionRate
  });
  for (const field of ['dtS', 'smoothingLengthM', 'conductionRate']) {
    if (!Object.is(applyLawConfig[field], record.preparedLawConfig[field])) {
      throw new Error(
        `Matched-time thermal producer/apply ${field} does not match the prepared law configuration`
      );
    }
  }
  const contactGeometryAuthority =
    createMatchedTimeThermalContactGeometryAuthority({
      device,
      artifact,
      record,
      currentStateBuffer: stateBuffer
    });
  const bindGroups = record.createMatchedTimeBindGroups({
    currentStateBuffer: stateBuffer,
    currentThermoBuffer: thermoBuffer
  });
  record.materialized = true;
  record.currentStateBuffer = stateBuffer;
  record.currentThermoBuffer = thermoBuffer;
  record.contactGeometryAuthority = contactGeometryAuthority;
  record.lifecycleStatus = 'current-state-bound';
  let encodeAttempted = false;
  const timestampActive = Boolean(
    gpuTimestampRecorder?.active === true
      && typeof gpuTimestampRecorder.beginEncoderSpan === 'function'
      && typeof gpuTimestampRecorder.endEncoderSpan === 'function'
  );
  const beginTimestamp = (encoder, stage) => (
    timestampActive
      ? gpuTimestampRecorder.beginEncoderSpan(encoder, {
          producerId: `schroeder-spatial-thermal:${stage}`,
          stage,
          spanClass: 'same-production-command-encoder',
          generationId: record.execution.generationId
        })
      : null
  );
  const endTimestamp = (encoder, token) => {
    if (token) gpuTimestampRecorder.endEncoderSpan(encoder, token);
  };
  const localActiveProjection = record.activeSourceProjectionMode
    === SCHROEDER_SPATIAL_THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_LOCAL;
  const activeSourceProjection = record.activeSourceProjectionMode
    === SCHROEDER_SPATIAL_THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_ACTIVE_SOURCE;
  const compactActiveProjection = record.activeSourceProjectionMode
    === SCHROEDER_SPATIAL_THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_AGGREGATE
    || record.activeSourceProjectionMode
      === SCHROEDER_SPATIAL_THERMAL_ACTIVE_SOURCE_PROJECTION_MODE_ACTIVE_RANK
    || activeSourceProjection;
  const stage = Object.freeze({
    schema: ULG_SCHROEDER_SPATIAL_MATCHED_TIME_THERMAL_ENCODER_STAGE_SCHEMA,
    status: 'schroeder-spatial-matched-time-thermal-encoder-stage-ready',
    ready: true,
    backend: 'webgpu',
    artifact,
    generation: record.generation,
    generationId: record.execution.generationId,
    particleCount: record.particleCount,
    currentStateBuffer: stateBuffer,
    currentThermoBuffer: thermoBuffer,
    frozenDirectoryStateBuffer: record.frozenStateBuffer,
    contactGeometryAuthority,
    proposalBuffer: record.proposalBuffer,
    proposalDispatchCount: (
      record.candidateCsrEnabled
        ? (localActiveProjection ? 7 : 6)
        : (localActiveProjection ? 5 : 4)
    ) + 1
      + (activeSourceProjection ? 4 : 0)
      + (record.nativeTestSourceCellTreeShadow ? 4 : 0),
    hierarchyTraversalCount: 2,
    preferredHierarchyTraversalCount: record.candidateCsrEnabled ? 1 : 2,
    maximumHierarchyTraversalCount: 2,
    thermalCandidateCsrEnabled: record.candidateCsrEnabled,
    thermalCandidateCsrFallbackMode: record.candidateCsrEnabled
      ? (
          record.nativeTestSourceCellTreeShadow
            ? 'sealed-source-cell-bitset-rewalk-on-unsealed-row-receipt'
            : 'authenticated-exact-near-directory-rewalk-on-unsealed-row-receipt'
        )
      : null,
    nativeTestTreeShadow: record.nativeTestTreeShadow,
    nativeTestSourceCellTreeShadow:
      record.nativeTestSourceCellTreeShadow,
    nativeTestExhaustiveShadow: record.nativeTestExhaustiveShadow,
    directoryBuildCount: 0,
    fullParticleReadbackPerformed: false,
    encode(encoder) {
      if (matchedTimeThermalEncoderStages.get(stage) !== record) {
        throw new TypeError('Matched-time thermal encoder stage identity is invalid');
      }
      if (encodeAttempted || record.encoded || record.releaseScheduled || record.released) {
        throw new Error('Matched-time thermal encoder stage is single-use');
      }
      record.thermalPotentialLease?.assertLive();
      if (
        !ownsSchroederSpatialEpochGenerationConsumerLease(
          record.generationConsumerLease,
          record.generation
        )
      ) {
        const error = new Error(
          'Matched-time thermal encoder lost its spatial-generation consumer lease'
        );
        error.code =
          'ERR_SCHROEDER_SPATIAL_THERMAL_GENERATION_LEASE_STALE';
        throw error;
      }
      if (
        !encoder?.clearBuffer
        || !encoder?.beginComputePass
        || (
          record.nativeTestSourceCellTreeShadow
          && !encoder?.copyBufferToBuffer
        )
      ) {
        throw new TypeError(
          'Matched-time thermal encoder stage requires clear/compute GPUCommandEncoder methods'
        );
      }
      record.resolveNativeTestTreeShadowBinding('encoding');
      encodeAttempted = true;
      record.lifecycleStatus = 'encoding';
      try {
        encoder.clearBuffer(
          record.derivedBuffer,
          0,
          derivedBufferByteLength(record.entry.capacity)
        );
        encoder.clearBuffer(
          record.conductivitySidecarBuffer,
          10 * Uint32Array.BYTES_PER_ELEMENT,
          conductivitySidecarByteLength(record.entry.capacity)
            - 10 * Uint32Array.BYTES_PER_ELEMENT
        );
        // Rows and the integer energy section after them: rows published
        // by dormant or uniform-completion paths must carry zero packets.
        encoder.clearBuffer(
          record.proposalBuffer,
          SCHROEDER_SPATIAL_THERMAL_PROPOSAL_HEADER_WORDS
            * Uint32Array.BYTES_PER_ELEMENT,
          record.particleCount * (SCHROEDER_SPATIAL_THERMAL_PROPOSAL_ROW_WORDS
            + SCHROEDER_SPATIAL_THERMAL_EXACT_ENERGY_WORDS)
            * Uint32Array.BYTES_PER_ELEMENT
        );
        if (record.nativeTestTreeShadow?.diagnosticBuffer) {
          encoder.clearBuffer(
            record.nativeTestTreeShadow.diagnosticBuffer,
            0,
            SCHROEDER_SPATIAL_THERMAL_TREE_SHADOW_DIAGNOSTIC_WORDS
              * Uint32Array.BYTES_PER_ELEMENT
          );
        }
        if (record.nativeTestSourceCellTreeShadow?.batchBuffer) {
          encoder.clearBuffer(
            record.nativeTestSourceCellTreeShadow.batchBuffer,
            0,
            record.nativeTestSourceCellTreeShadow.batchByteLength
          );
        }
        if (record.candidateCsrEnabled) {
          encoder.clearBuffer(
            record.thermalCandidateCsr.sourceRowStateBuffer,
            0,
            record.thermalCandidateCsr.sourceCapacity
              * Uint32Array.BYTES_PER_ELEMENT
          );
          encoder.clearBuffer(
            record.thermalCandidateCsr.replayBuffer,
            SCHROEDER_SPATIAL_THERMAL_CSR_STATUS_WORD
              * Uint32Array.BYTES_PER_ELEMENT,
            Uint32Array.BYTES_PER_ELEMENT
          );
        }
        // A1: in ActiveSource projection the thermal kernels admit only the
        // groups the view's GPU-authored dispatch words name, so direct 1D
        // launches over host ceilings replace dispatchWorkgroupsIndirect
        // (about 0.3 ms of GPU-process validation each on Chromium). A
        // ceiling too small fails the kernels' shape check (fail-closed).
        const thermalDirectSourceBound = Math.max(
          Number(record.particleCount) || 0,
          Number(record.execution?.activeSourceCapacity) || 0,
          Number(record.execution?.physicalSourceCapacity) || 0
        );
        const thermalDirectGroups = Math.ceil(thermalDirectSourceBound / 64);
        const thermalDirectAllowed = activeSourceProjection
          && thermalDirectGroups > 0
          && thermalDirectGroups <= (Number(device?.limits?.maxComputeWorkgroupsPerDimension) || 65535)
          && globalThis.__ulgForceIndirectFieldConsumers !== true;
        const thermalDirectActiveGroups = thermalDirectAllowed ? thermalDirectGroups : 0;
        const encodePass = (
          label,
          timestampStage,
          pipelineInfo,
          bindGroup,
          {
            activeProjectionIndirect = false,
            singleWorkgroup = false,
            dispatchWorkgroups = null,
            dispatchIndirectBuffer = null,
            dispatchIndirectOffset = 0,
            afterDispatch = null
          } = {}
        ) => {
          const timestamp = beginTimestamp(encoder, timestampStage);
          const pass = encoder.beginComputePass({ label });
          if (
            (
              dispatchIndirectBuffer
              || (compactActiveProjection && activeProjectionIndirect)
            )
            && typeof pass?.dispatchWorkgroupsIndirect !== 'function'
          ) {
            throw new TypeError(
              'Matched-time thermal compact source execution requires dispatchWorkgroupsIndirect'
            );
          }
          pass.setPipeline(pipelineInfo.pipeline);
          pass.setBindGroup(0, bindGroup);
          if (dispatchIndirectBuffer) {
            pass.dispatchWorkgroupsIndirect(
              dispatchIndirectBuffer,
              dispatchIndirectOffset
            );
          } else if (
            activeSourceProjection
            && activeProjectionIndirect
            && thermalDirectActiveGroups > 0
          ) {
            // A1: exact direct launch (see thermal_active_source_launch_excluded).
            pass.dispatchWorkgroups(thermalDirectActiveGroups);
          } else if (compactActiveProjection && activeProjectionIndirect) {
            pass.dispatchWorkgroupsIndirect(
              record.sourceWorkIndirectBuffer,
              record.sourceWorkIndirectOffset
            );
          } else if (dispatchWorkgroups != null) {
            if (Array.isArray(dispatchWorkgroups)) {
              pass.dispatchWorkgroups(...dispatchWorkgroups);
            } else {
              pass.dispatchWorkgroups(dispatchWorkgroups);
            }
          } else {
            pass.dispatchWorkgroups(singleWorkgroup ? 1 : record.workgroups);
          }
          if (typeof afterDispatch === 'function') {
            afterDispatch(pass);
          }
          pass.end();
          endTimestamp(encoder, timestamp);
        };
        if (activeSourceProjection) {
          encodePass(
            'ulg-schroeder-spatial-thermal-active-source-preflight',
            'active-source-preflight',
            record.activeDispatchFinalizePipeline,
            bindGroups.activeDispatchFinalizeBindGroup,
            { singleWorkgroup: true }
          );
          encodePass(
            'ulg-schroeder-spatial-thermal-physical-topology-preflight',
            'physical-topology-preflight',
            record.physicalTopologyPreflightPipeline,
            bindGroups.physicalTopologyPreflightBindGroup,
            thermalDirectAllowed
              ? { dispatchWorkgroups: thermalDirectGroups }
              : {
                  dispatchIndirectBuffer:
                    record.physicalTopologyWorkIndirectBuffer,
                  dispatchIndirectOffset:
                    record.physicalTopologyWorkIndirectOffset
                }
          );
          encodePass(
            'ulg-schroeder-spatial-thermal-active-topology-finalize',
            'active-topology-finalize',
            record.activeTopologyFinalizePipeline,
            bindGroups.activeTopologyFinalizeBindGroup,
            { singleWorkgroup: true }
          );
        }
        const hasSeparateConductivityPass = Boolean(
          record.conductivityFinalizePipeline && bindGroups.conductivityFinalizeBindGroup
        );
        const encodeA3Overlay = (pass) => {
          encodeUniversalA3ThermalDerivedOverlayIntoPass(device, pass, {
            paramsBuffer: record.paramsBuffer,
            derivedBuffer: record.derivedBuffer,
            conductivitySidecarBuffer: record.conductivitySidecarBuffer,
            workgroups: record.workgroups
          });
        };
        encodePass(
          'ulg-schroeder-spatial-thermal-derived-prepass',
          'derived-prepass',
          record.derivedPipeline,
          bindGroups.derivedBindGroup,
          {
            activeProjectionIndirect: activeSourceProjection,
            afterDispatch: hasSeparateConductivityPass ? null : encodeA3Overlay
          }
        );
        if (hasSeparateConductivityPass) {
          encodePass(
            'ulg-schroeder-spatial-thermal-conductivity-finalize',
            'conductivity-finalize',
            record.conductivityFinalizePipeline,
            bindGroups.conductivityFinalizeBindGroup,
            {
              dispatchWorkgroups: record.workgroups,
              afterDispatch: encodeA3Overlay
            }
          );
        }
        if (record.thermalDormancyStage) {
          // G4: classify thermal + radiation dormancy from this step's derived
          // temperatures in ONE compute pass, before either law pass reads flags.
          const timestamp = beginTimestamp(encoder, 'thermal-dormancy');
          const dormancyPass = encoder.beginComputePass({ label: 'ulg-thermal-dormancy' });
          record.thermalDormancyStage.encodeIntoPass(dormancyPass, {
            stateBuffer,
            temperatureBuffer: record.derivedBuffer,
            spatialDirectoryBuffer: record.execution?.directoryBuffer ?? null,
            spatialBaseGridSpacingM: record.execution?.queryBaseGridSpacingM ?? 0,
            spatialMinLevel: record.execution?.queryMinLevel ?? 0,
            spatialMaxLevel: record.execution?.queryMaxLevel ?? 0
          });
          if (record.radiationDormancyStage) {
            record.radiationDormancyStage.encodeIntoPass(dormancyPass, {
              stateBuffer,
              derivedBuffer: record.derivedBuffer
            });
          }
          dormancyPass.end();
          // G4 per-schedule receipt: this step's counts into the schedule ring.
          encodeLawActivationCount(encoder, device, 'thermal',
            record.thermalDormancyStage.countBuffer,
            { epsilon: artifact.thermalDormancy?.epsilonK ?? null });
          if (record.radiationDormancyStage) {
            encodeLawActivationCount(encoder, device, 'radiation',
              record.radiationDormancyStage.countBuffer,
              { epsilon: artifact.radiationDormancy?.epsilonFluxWPerM2 ?? 0 });
            const radDiag = (globalThis.__ulgRadiationDormancy ??= { encodes: 0 });
            radDiag.encodes += 1;
            radDiag.device = device;
            radDiag.stage = record.radiationDormancyStage;
            radDiag.epsilonFluxWPerM2 = artifact.radiationDormancy?.epsilonFluxWPerM2 ?? 0;
            radDiag.particleCount = record.particleCount;
          }
          endTimestamp(encoder, timestamp);
          // Diagnostic: the latest stage's GPU counts, read on demand (a
          // separate submit) by probes; never read on the step path.
          const diagnostic = (globalThis.__ulgThermalDormancy ??= { encodes: 0 });
          diagnostic.encodes += 1;
          diagnostic.device = device;
          diagnostic.stage = record.thermalDormancyStage;
          diagnostic.epsilonK = artifact.thermalDormancy?.epsilonK ?? null;
          diagnostic.particleCount = record.particleCount;
          diagnostic.derivedBuffer = record.derivedBuffer;
          diagnostic.smoothingLengthM = record.preparedLawConfig?.smoothingLengthM ?? null;
          diagnostic.canonicalSsDirectoryActive = Boolean(
            record.execution?.directoryBuffer && Number(record.execution?.queryBaseGridSpacingM) > 0
          );
          diagnostic.readCounts ??= async () => {
            const live = diagnostic.stage;
            if (!live) return null;
            const copy = diagnostic.device.createBuffer({ size: 32, usage: 1 | 8 });
            const copyEncoder = diagnostic.device.createCommandEncoder();
            copyEncoder.copyBufferToBuffer(live.countBuffer, 0, copy, 0, 16);
            copyEncoder.copyBufferToBuffer(diagnostic.derivedBuffer, 0, copy, 16, 16);
            diagnostic.device.queue.submit([copyEncoder.finish()]);
            await copy.mapAsync(1);
            const words = new Uint32Array(copy.getMappedRange().slice(0));
            copy.unmap(); copy.destroy();
            const f32 = (word) => new Float32Array(new Uint32Array([word]).buffer)[0];
            return { encodes: diagnostic.encodes, epsilonK: diagnostic.epsilonK,
              particleCount: diagnostic.particleCount, counts: Array.from(words.slice(0, 4)),
              cells: live.cells, smoothingLengthM: diagnostic.smoothingLengthM,
              maxRadiusM: f32(words[4]), maxTemperatureK: f32(words[6]),
              minTemperatureK: f32((~words[7]) >>> 0),
              canonicalSsDirectoryActive: Boolean(diagnostic.canonicalSsDirectoryActive) };
          };
        }
        if (localActiveProjection) {
          encodePass(
            'ulg-schroeder-spatial-thermal-active-dispatch-finalize',
            'active-dispatch-finalize',
            record.activeDispatchFinalizePipeline,
            bindGroups.activeDispatchFinalizeBindGroup,
            { singleWorkgroup: true }
          );
        }
        const sourceCellShadow = record.nativeTestSourceCellTreeShadow;
        if (sourceCellShadow) {
          encodePass(
            'ulg-native-test-s9d5-thermal-source-cell-initialize',
            'source-cell-initialize',
            sourceCellShadow.initializePipeline,
            bindGroups.sourceCellInitializeBindGroup,
            {
              dispatchWorkgroups:
                sourceCellShadow.plan.initializeWorkgroups
            }
          );
          encodePass(
            'ulg-native-test-s9d5-thermal-source-cell-projection',
            'source-cell-projection',
            sourceCellShadow.projectionPipeline,
            bindGroups.sourceCellProjectionBindGroup,
            {
              dispatchWorkgroups:
                sourceCellShadow.plan.projectionWorkgroups
            }
          );
          encodePass(
            'ulg-native-test-s9d5-thermal-source-cell-build',
            'source-cell-build',
            sourceCellShadow.buildPipeline,
            bindGroups.sourceCellBuildBindGroup,
            {
              dispatchWorkgroups: sourceCellShadow.plan.buildWorkgroups
            }
          );
          encodePass(
            'ulg-native-test-s9d5-thermal-source-cell-finalize',
            'source-cell-finalize',
            sourceCellShadow.finalizePipeline,
            bindGroups.sourceCellFinalizeBindGroup,
            { singleWorkgroup: true }
          );
          encoder.copyBufferToBuffer(
            sourceCellShadow.batchBuffer,
            sourceCellShadow.dispatchByteOffset,
            sourceCellShadow.dispatchBuffer,
            0,
            3 * Uint32Array.BYTES_PER_ELEMENT
          );
          encodePass(
            'ulg-schroeder-spatial-thermal-directional-budget',
            'directional-budget',
            record.budgetPipeline,
            bindGroups.budgetBindGroup,
            {
              dispatchIndirectBuffer: sourceCellShadow.dispatchBuffer,
              dispatchIndirectOffset: 0
            }
          );
        } else {
          encodePass(
            'ulg-schroeder-spatial-thermal-directional-budget',
            'directional-budget',
            record.budgetPipeline,
            bindGroups.budgetBindGroup,
            { activeProjectionIndirect: true }
          );
        }
        if (record.candidateCsrEnabled) {
          encodePass(
            'ulg-schroeder-spatial-thermal-csr-validate-rows',
            'candidate-csr-validate-rows',
            record.thermalCandidateCsrValidatePipeline,
            bindGroups.thermalCandidateCsrValidateBindGroup,
            {
              dispatchWorkgroups: Math.max(
                1,
                Math.ceil(
                  record.thermalCandidateCsr.sourceCapacity / WORKGROUP_SIZE
                )
              )
            }
          );
          encodePass(
            'ulg-schroeder-spatial-thermal-csr-seal',
            'candidate-csr-seal',
            record.thermalCandidateCsrSealPipeline,
            bindGroups.thermalCandidateCsrSealBindGroup,
            { singleWorkgroup: true }
          );
        }
        encodePass(
          'ulg-schroeder-spatial-thermal-budget-resolve',
          'budget-resolve',
          record.budgetResolvePipeline,
          bindGroups.budgetResolveBindGroup,
          activeSourceProjection
            ? { activeProjectionIndirect: true }
            : {}
        );
        encodePass(
          'ulg-schroeder-spatial-thermal-reciprocal-limited-proposal',
          'reciprocal-limited-proposal',
          record.proposalPipeline,
          bindGroups.proposalBindGroup,
          sourceCellShadow
            ? {
                dispatchIndirectBuffer: sourceCellShadow.dispatchBuffer,
                dispatchIndirectOffset: 0
              }
            : { activeProjectionIndirect: true }
        );
        if (activeSourceProjection) {
          encodePass(
            'ulg-schroeder-spatial-thermal-zero-active-finalize',
            'zero-active-finalize',
            record.zeroActiveProjectionFinalizePipeline,
            bindGroups.zeroActiveProjectionFinalizeBindGroup,
            { singleWorkgroup: true }
          );
        }
        record.encoded = true;
        record.lifecycleStatus = 'encoded';
      } catch (error) {
        record.lifecycleStatus = 'encode-failed';
        throw error;
      }
    },
    markSubmittedWork() {
      if (matchedTimeThermalEncoderStages.get(stage) !== record) {
        throw new TypeError('Matched-time thermal encoder stage identity is invalid');
      }
      if (!record.encoded || record.lifecycleStatus !== 'encoded') {
        throw new Error('Matched-time thermal producer was not encoded before submission');
      }
      if (record.submissionObserved) return false;
      if (
        !ownsSchroederSpatialEpochGenerationConsumerLease(
          record.generationConsumerLease,
          record.generation
        )
      ) {
        const error = new Error(
          'Matched-time thermal submission lost its spatial-generation consumer lease'
        );
        error.code =
          'ERR_SCHROEDER_SPATIAL_THERMAL_GENERATION_LEASE_STALE';
        throw error;
      }
      record.submissionObserved = true;
      record.lifecycleStatus = 'submitted';
      const sourceCellTreeShadow =
        record.nativeTestSourceCellTreeShadow;
      const treeLeaseActive = Boolean(
        sourceCellTreeShadow?.treeConsumerLease
        && sourceCellTreeShadow.tree.ownerRuntime
          ?.ownsExecutionConsumerLease?.(
            sourceCellTreeShadow.treeConsumerLease,
            sourceCellTreeShadow.tree
          )
      );
      const sourceCellGenerationLeaseActive = Boolean(
        sourceCellTreeShadow?.generationConsumerLease
        && ownsSchroederSpatialEpochGenerationConsumerLease(
          sourceCellTreeShadow.generationConsumerLease,
          record.generation
        )
      );
      const proposalGenerationLeaseActive = Boolean(
        ownsSchroederSpatialEpochGenerationConsumerLease(
          record.generationConsumerLease,
          record.generation
        )
      );
      if (
        treeLeaseActive
        || sourceCellGenerationLeaseActive
        || proposalGenerationLeaseActive
      ) {
        const queueOrderedAuthority =
          record.queueOrderedCanonicalApplyAuthority?.generation
            === record.generation
          && record.queueOrderedCanonicalApplyAuthority?.execution
            === record.execution;
        const submissionFence = queueOrderedAuthority
          ? Promise.resolve(true)
          : (record.entry?.ringTracker
            ? record.entry.ringTracker.attachDeviceFence(
              device,
              record.entry.ringEpoch,
              { autoAdvanceEpoch: false }
            )
            : device.queue.onSubmittedWorkDone());
        if (treeLeaseActive) {
          sourceCellTreeShadow.tree.ownerRuntime
            .releaseExecutionConsumerLeaseAfter(
              sourceCellTreeShadow.treeConsumerLease,
              submissionFence
            );
        }
        if (sourceCellGenerationLeaseActive) {
          releaseSchroederSpatialEpochGenerationConsumerLeaseAfter(
            sourceCellTreeShadow.generationConsumerLease,
            submissionFence
          );
        }
        if (proposalGenerationLeaseActive) {
          releaseSchroederSpatialEpochGenerationConsumerLeaseAfter(
            record.generationConsumerLease,
            submissionFence
          );
        }
      }
      return true;
    },
    get encoded() { return record.encoded; },
    get submissionObserved() { return record.submissionObserved; }
  });
  record.encoderStage = stage;
  matchedTimeThermalEncoderStages.set(stage, record);
  return stage;
}

function requireClassicThermalBuffer(device, buffer, label, minimumByteLength = 0) {
  if (!buffer || !webGpuBufferMatchesDevice(buffer, device)) {
    throw new TypeError(`${label} must be a live buffer on the classic thermal device`);
  }
  if (
    minimumByteLength > 0
    && Number.isFinite(Number(buffer.size))
    && Number(buffer.size) < minimumByteLength
  ) {
    throw new RangeError(`${label} is smaller than its declared thermal row count`);
  }
  return buffer;
}

function normalizeClassicThermalNeighborBins(
  device,
  neighborBins,
  { stateBuffer, particleCount }
) {
  const fallback = (reason) => Object.freeze({
    ready: false,
    reason,
    binsBuffer: null,
    capacity: 0,
    nx: 0,
    ny: 0,
    nz: 0,
    cellCount: 0,
    cellSizeM: 0
  });
  if (!neighborBins) return fallback('post-separation-bins-missing');
  const resolved = resolvePostSeparationThermalBinAuthority(neighborBins, {
    device,
    stateBuffer,
    particleCount
  });
  if (!resolved) return fallback('post-separation-bin-authority-unproven');
  return Object.freeze({
    ready: true,
    reason: null,
    ...resolved
  });
}

/**
 * Build the classic lookup adapter for the reciprocal thermal v2 law without
 * submitting work. The caller encodes this stage and the canonical apply into
 * one command buffer. Normal production uses the post-separation bin refill;
 * the shader falls back per particle only when the bin contract is unsupported
 * or a visited cell's resident count exceeds its fixed capacity.
 */
export function createClassicThermalProposalWebGpuEncoderStage({
  device,
  sphParticleState,
  stateBuffer,
  thermoBuffer,
  thermalResponseGraphUpload,
  neighborBins = null,
  dtS = 0,
  smoothingLengthM = sphParticleState?.smoothingLengthM ?? 0,
  conductionRate = PAIR_CONDUCTION_RATE_DEFAULT
} = {}) {
  if (!device?.createBuffer || !device.queue?.writeBuffer) {
    throw new TypeError('Classic thermal v2 proposals require a WebGPU-like device');
  }
  const particleCount = exactU32(
    sphParticleState?.particleCount,
    'sphParticleState.particleCount',
    { positive: true }
  );
  const sourceStateBuffer = requireClassicThermalBuffer(
    device,
    stateBuffer,
    'stateBuffer',
    particleCount * 2 * 4 * Float32Array.BYTES_PER_ELEMENT
  );
  const sourceThermoBuffer = requireClassicThermalBuffer(
    device,
    thermoBuffer,
    'thermoBuffer',
    particleCount * 3 * 4 * Float32Array.BYTES_PER_ELEMENT
  );
  const responseUpload = resolveThermalResponseUpload(
    device,
    thermalResponseGraphUpload
  );
  const normalizedBins = normalizeClassicThermalNeighborBins(
    device,
    neighborBins,
    { stateBuffer: sourceStateBuffer, particleCount }
  );
  const normalLookupBinned = normalizedBins.ready;
  const proposalShaderCode = normalLookupBinned
    ? classicThermalCandidateProposalWgsl
    : classicThermalProposalWgsl;
  const budgetEntryPoint = 'budget';
  const proposalEntryPoint = 'propose';
  const {
    runtime,
    entry,
    cacheHit,
    execution
  } = acquireClassicThermalRuntimeEntry(device, particleCount);
  const {
    derivedBuffer,
    conductivitySidecarBuffer,
    proposalBuffer,
    conductionEvidenceBuffer,
    radiationEvidenceBuffer,
    conductionExpectationBuffer,
    radiationExpectationBuffer,
    paramsBuffer,
    activeDispatchBuffer,
    lookupPlaceholderBuffer,
    candidateDirectoryBuffer
  } = entry.buffers;
  try {
    device.queue.writeBuffer(
      proposalBuffer,
      0,
      createProposalHeader(execution, particleCount)
    );
    device.queue.writeBuffer(
      conductivitySidecarBuffer,
      0,
      createConductivitySidecarHeader(execution, particleCount, responseUpload)
    );
    device.queue.writeBuffer(
      conductionEvidenceBuffer,
      0,
      createEvidenceInitial(
        execution,
        SCHROEDER_SPATIAL_SUPPORT_PROFILE_THERMAL_CONDUCTION_V1
      )
    );
    device.queue.writeBuffer(
      radiationEvidenceBuffer,
      0,
      createEvidenceInitial(
        execution,
        SCHROEDER_SPATIAL_SUPPORT_PROFILE_RADIATION_WIDE_V1
      )
    );
    device.queue.writeBuffer(paramsBuffer, 0, createThermalParamsArray({
      particleCount,
      materialCount: responseUpload.materialCount,
      responseCount: responseUpload.responseCount,
      dtS,
      smoothingLengthM,
      conductionRate,
      lookupMode: normalLookupBinned ? 1 : 0,
      neighborBins: normalLookupBinned ? normalizedBins : null,
      candidateCapacity: normalLookupBinned ? entry.candidateCapacity : 0
    }));

    const fuseClassicConductivityIntoDerived = Boolean(
      typeof globalThis.GPUDevice === 'function'
      && device instanceof globalThis.GPUDevice
      && (Number(device?.limits?.maxStorageBuffersPerShaderStage) || 0) >= 13
    );
    const derivedPipeline = createCachedExplicitComputePipeline(device, {
      cacheKey: `ulg-classic-thermal-v2-derived-prepass.v12${fuseClassicConductivityIntoDerived ? '.fused-k' : ''}`,
      label: 'ulg-classic-thermal-v2-derived-prepass',
      code: fuseClassicConductivityIntoDerived
        ? createSchroederSpatialThermalDerivedPrepassWgsl({ fusedConductivity: true })
        : schroederSpatialThermalDerivedPrepassWgsl,
      entryPoint: 'derive',
      bindings: [
        computeBufferBinding(0, 'read-only-storage'),
        computeBufferBinding(1, 'read-only-storage'),
        computeBufferBinding(2, 'read-only-storage'),
        computeBufferBinding(3, 'read-only-storage'),
        computeBufferBinding(4, 'read-only-storage'),
        computeBufferBinding(5, 'read-only-storage'),
        computeBufferBinding(6, 'storage'),
        computeBufferBinding(7, 'uniform'),
        computeBufferBinding(8, 'read-only-storage'),
        computeBufferBinding(9, 'read-only-storage'),
        computeBufferBinding(10, 'read-only-storage'),
        computeBufferBinding(11, 'storage'),
        ...(fuseClassicConductivityIntoDerived ? [computeBufferBinding(12, 'read-only-storage')] : []),
        computeBufferBinding(13, 'storage')
      ]
    });
    const conductivityFinalizePipeline = fuseClassicConductivityIntoDerived
      ? null
      : createCachedExplicitComputePipeline(device, {
          cacheKey: 'ulg-classic-thermal-v2-conductivity-finalize.v4',
          label: 'ulg-classic-thermal-v2-conductivity-finalize',
          code: schroederSpatialThermalDerivedPrepassWgsl,
          entryPoint: 'finalize_conductivity',
          bindings: [
            computeBufferBinding(6, 'storage'),
            computeBufferBinding(7, 'uniform'),
            computeBufferBinding(12, 'read-only-storage'),
            computeBufferBinding(13, 'storage')
          ]
        });
    const budgetResolvePipeline = createCachedExplicitComputePipeline(device, {
      cacheKey: 'ulg-classic-thermal-v2-budget-resolve.v11',
      label: 'ulg-classic-thermal-v2-budget-resolve',
      code: schroederSpatialThermalDerivedPrepassWgsl,
      entryPoint: 'resolve_budget',
      bindings: [
        computeBufferBinding(0, 'read-only-storage'),
        computeBufferBinding(1, 'read-only-storage'),
        computeBufferBinding(2, 'read-only-storage'),
        computeBufferBinding(3, 'read-only-storage'),
        computeBufferBinding(4, 'read-only-storage'),
        computeBufferBinding(5, 'read-only-storage'),
        computeBufferBinding(6, 'storage'),
        computeBufferBinding(7, 'uniform'),
        computeBufferBinding(8, 'read-only-storage'),
        computeBufferBinding(9, 'read-only-storage'),
        computeBufferBinding(10, 'read-only-storage'),
        computeBufferBinding(11, 'storage'),
        computeBufferBinding(13, 'storage')
      ]
    });
    const budgetPipeline = createCachedExplicitComputePipeline(device, {
      cacheKey: normalLookupBinned
        ? 'ulg-classic-thermal-v2-candidate-budget.v17'
        : 'ulg-classic-thermal-v2-exhaustive-budget.v14',
      label: normalLookupBinned
        ? 'ulg-classic-thermal-v2-binned-budget'
        : 'ulg-classic-thermal-v2-exhaustive-budget',
      code: proposalShaderCode,
      entryPoint: budgetEntryPoint,
      bindings: [
        computeBufferBinding(0, 'read-only-storage'),
        computeBufferBinding(1, 'storage'),
        computeBufferBinding(2, 'read-only-storage'),
        computeBufferBinding(3, 'storage'),
        computeBufferBinding(4, 'storage'),
        computeBufferBinding(5, 'storage'),
        computeBufferBinding(6, 'uniform'),
        computeBufferBinding(7, 'uniform'),
        computeBufferBinding(8, 'uniform'),
        computeBufferBinding(9, 'read-only-storage'),
        computeBufferBinding(10, 'read-only-storage'),
        computeBufferBinding(15, 'read-only-storage')
      ]
    });
    const proposalPipeline = createCachedExplicitComputePipeline(device, {
      cacheKey: normalLookupBinned
        ? 'ulg-classic-thermal-v2-candidate-proposal.v17'
        : 'ulg-classic-thermal-v2-exhaustive-proposal.v14',
      label: normalLookupBinned
        ? 'ulg-classic-thermal-v2-binned-proposal'
        : 'ulg-classic-thermal-v2-exhaustive-proposal',
      code: proposalShaderCode,
      entryPoint: proposalEntryPoint,
      bindings: [
        computeBufferBinding(0, 'read-only-storage'),
        computeBufferBinding(1, 'storage'),
        computeBufferBinding(2, 'read-only-storage'),
        computeBufferBinding(3, 'storage'),
        computeBufferBinding(4, 'storage'),
        computeBufferBinding(5, 'storage'),
        computeBufferBinding(6, 'uniform'),
        computeBufferBinding(7, 'uniform'),
        computeBufferBinding(8, 'uniform'),
        computeBufferBinding(9, 'read-only-storage'),
        computeBufferBinding(10, 'read-only-storage'),
        computeBufferBinding(15, 'read-only-storage')
      ]
    });
    const derivedEntries = [
      { binding: 0, resource: { buffer: sourceStateBuffer } },
      { binding: 1, resource: { buffer: sourceThermoBuffer } },
      { binding: 2, resource: { buffer: responseUpload.responseRecordBuffer } },
      { binding: 3, resource: { buffer: responseUpload.responseBuffer } },
      { binding: 4, resource: { buffer: responseUpload.graphNodeBuffer } },
      { binding: 5, resource: { buffer: responseUpload.graphSampleBuffer } },
      { binding: 6, resource: { buffer: derivedBuffer } },
      { binding: 7, resource: { buffer: paramsBuffer } },
      { binding: 8, resource: { buffer: sourceStateBuffer } },
      { binding: 9, resource: { buffer: sourceStateBuffer } },
      { binding: 10, resource: { buffer: sourceStateBuffer } },
      { binding: 11, resource: { buffer: activeDispatchBuffer } },
      { binding: 13, resource: { buffer: conductivitySidecarBuffer } }
    ];
    const derivedBindGroup = createCachedExplicitBindGroup(device, {
      label: 'ulg-classic-thermal-v2-derived',
      layout: derivedPipeline.bindGroupLayout,
      entries: fuseClassicConductivityIntoDerived
        ? [
            ...derivedEntries,
            { binding: 12, resource: { buffer: responseUpload.responseThermalConductivityBuffer } }
          ]
        : derivedEntries
    });
    const conductivityFinalizeBindGroup = conductivityFinalizePipeline
      ? createCachedExplicitBindGroup(device, {
          label: 'ulg-classic-thermal-v2-conductivity-finalize',
          layout: conductivityFinalizePipeline.bindGroupLayout,
          entries: [
            { binding: 6, resource: { buffer: derivedBuffer } },
            { binding: 7, resource: { buffer: paramsBuffer } },
            {
              binding: 12,
              resource: {
                buffer: responseUpload.responseThermalConductivityBuffer
              }
            },
            { binding: 13, resource: { buffer: conductivitySidecarBuffer } }
          ]
        })
      : null;
    const budgetResolveBindGroup = createCachedExplicitBindGroup(device, {
      label: 'ulg-classic-thermal-v2-budget-resolve',
      layout: budgetResolvePipeline.bindGroupLayout,
      entries: derivedEntries
    });
    const candidateBuildPipeline = normalLookupBinned
      ? createCachedExplicitComputePipeline(device, {
          cacheKey: 'ulg-classic-thermal-v2-candidate-build.v8',
          label: 'ulg-classic-thermal-v2-candidate-build',
          code: classicThermalCandidateBuildWgsl,
          entryPoint: 'build',
          bindings: [
            computeBufferBinding(0, 'read-only-storage'),
            computeBufferBinding(1, 'read-only-storage'),
            computeBufferBinding(2, 'read-only-storage'),
            computeBufferBinding(3, 'storage'),
            computeBufferBinding(4, 'uniform')
          ]
        })
      : null;
    const candidateBuildBindGroup = candidateBuildPipeline
      ? createCachedExplicitBindGroup(device, {
          label: 'ulg-classic-thermal-v2-candidate-build',
          layout: candidateBuildPipeline.bindGroupLayout,
          entries: [
            { binding: 0, resource: { buffer: sourceStateBuffer } },
            { binding: 1, resource: { buffer: derivedBuffer } },
            { binding: 2, resource: { buffer: normalizedBins.binsBuffer } },
            { binding: 3, resource: { buffer: candidateDirectoryBuffer } },
            { binding: 4, resource: { buffer: paramsBuffer } }
          ]
        })
      : null;
    const lookupBuffer = normalLookupBinned
      ? candidateDirectoryBuffer
      : lookupPlaceholderBuffer;
    const proposalEntries = [
      { binding: 0, resource: { buffer: sourceStateBuffer } },
      { binding: 1, resource: { buffer: derivedBuffer } },
      { binding: 2, resource: { buffer: lookupBuffer } },
      { binding: 3, resource: { buffer: proposalBuffer } },
      { binding: 4, resource: { buffer: conductionEvidenceBuffer } },
      { binding: 5, resource: { buffer: radiationEvidenceBuffer } },
      { binding: 6, resource: { buffer: conductionExpectationBuffer } },
      { binding: 7, resource: { buffer: radiationExpectationBuffer } },
      { binding: 8, resource: { buffer: paramsBuffer } },
      { binding: 9, resource: { buffer: sourceStateBuffer } },
      { binding: 10, resource: { buffer: sourceStateBuffer } },
      { binding: 15, resource: { buffer: conductivitySidecarBuffer } }
    ];
    const budgetBindGroup = createCachedExplicitBindGroup(device, {
      label: 'ulg-classic-thermal-v2-budget',
      layout: budgetPipeline.bindGroupLayout,
      entries: proposalEntries
    });
    const proposalBindGroup = createCachedExplicitBindGroup(device, {
      label: 'ulg-classic-thermal-v2-proposal',
      layout: proposalPipeline.bindGroupLayout,
      entries: proposalEntries
    });
    const workgroups = Math.max(1, Math.ceil(particleCount / WORKGROUP_SIZE));
    let encoded = false;
    let released = false;
    const encode = (encoder) => {
      if (encoded) throw new Error('Classic thermal v2 proposal stage was encoded twice');
      if (released) throw new Error('Classic thermal v2 proposal stage was already released');
      encoded = true;
      encoder.clearBuffer(derivedBuffer, 0, derivedBufferByteLength(entry.capacity));
      encoder.clearBuffer(
        conductivitySidecarBuffer,
        10 * Uint32Array.BYTES_PER_ELEMENT,
        conductivitySidecarByteLength(entry.capacity)
          - 10 * Uint32Array.BYTES_PER_ELEMENT
      );
      encoder.clearBuffer(
        proposalBuffer,
        SCHROEDER_SPATIAL_THERMAL_PROPOSAL_HEADER_WORDS * Uint32Array.BYTES_PER_ELEMENT,
        particleCount * (SCHROEDER_SPATIAL_THERMAL_PROPOSAL_ROW_WORDS
          + SCHROEDER_SPATIAL_THERMAL_EXACT_ENERGY_WORDS)
          * Uint32Array.BYTES_PER_ELEMENT
      );
      const derivedPass = encoder.beginComputePass({
        label: 'ulg-classic-thermal-v2-derived-prepass'
      });
      derivedPass.setPipeline(derivedPipeline.pipeline);
      derivedPass.setBindGroup(0, derivedBindGroup);
      derivedPass.dispatchWorkgroups(workgroups);
      if (!(conductivityFinalizePipeline && conductivityFinalizeBindGroup)) {
        encodeUniversalA3ThermalDerivedOverlayIntoPass(device, derivedPass, {
          paramsBuffer,
          derivedBuffer,
          conductivitySidecarBuffer,
          workgroups
        });
      }
      derivedPass.end();
      if (conductivityFinalizePipeline && conductivityFinalizeBindGroup) {
        const conductivityFinalizePass = encoder.beginComputePass({
          label: 'ulg-classic-thermal-v2-conductivity-finalize'
        });
        conductivityFinalizePass.setPipeline(
          conductivityFinalizePipeline.pipeline
        );
        conductivityFinalizePass.setBindGroup(0, conductivityFinalizeBindGroup);
        conductivityFinalizePass.dispatchWorkgroups(workgroups);
        encodeUniversalA3ThermalDerivedOverlayIntoPass(device, conductivityFinalizePass, {
          paramsBuffer,
          derivedBuffer,
          conductivitySidecarBuffer,
          workgroups
        });
        conductivityFinalizePass.end();
      }
      if (candidateBuildPipeline) {
        const candidateBuildPass = encoder.beginComputePass({
          label: 'ulg-classic-thermal-v2-candidate-build'
        });
        candidateBuildPass.setPipeline(candidateBuildPipeline.pipeline);
        candidateBuildPass.setBindGroup(0, candidateBuildBindGroup);
        candidateBuildPass.dispatchWorkgroups(workgroups);
        candidateBuildPass.end();
      }
      const budgetPass = encoder.beginComputePass({
        label: 'ulg-classic-thermal-v2-directional-budget'
      });
      budgetPass.setPipeline(budgetPipeline.pipeline);
      budgetPass.setBindGroup(0, budgetBindGroup);
      budgetPass.dispatchWorkgroups(workgroups);
      budgetPass.end();
      const budgetResolvePass = encoder.beginComputePass({
        label: 'ulg-classic-thermal-v2-budget-resolve'
      });
      budgetResolvePass.setPipeline(budgetResolvePipeline.pipeline);
      budgetResolvePass.setBindGroup(0, budgetResolveBindGroup);
      budgetResolvePass.dispatchWorkgroups(workgroups);
      budgetResolvePass.end();
      const proposalPass = encoder.beginComputePass({
        label: 'ulg-classic-thermal-v2-reciprocal-limited-proposal'
      });
      proposalPass.setPipeline(proposalPipeline.pipeline);
      proposalPass.setBindGroup(0, proposalBindGroup);
      proposalPass.dispatchWorkgroups(workgroups);
      proposalPass.end();
    };
    const cleanupSubmittedWork = () => {
      if (released) return false;
      released = true;
      entry.inUseGenerationId = null;
      entry.releaseScheduled = false;
      if (entry.ringTracker && entry.ringEpoch > 0) {
        entry.ringTracker.markSlotCompleted(entry.ringSlotIndex, entry.ringEpoch);
        entry.ringEpoch = 0;
      }
      return true;
    };
    return Object.freeze({
      schema: ULG_CLASSIC_THERMAL_PROPOSAL_ENCODER_STAGE_SCHEMA,
      status: 'classic-thermal-v2-proposal-stage-ready',
      ready: true,
      backend: 'webgpu',
      particleCount,
      execution,
      proposalBuffer,
      thermalConductivitySidecarBuffer: conductivitySidecarBuffer,
      thermalConductivitySidecarSchema:
        ULG_SCHROEDER_SPATIAL_THERMAL_CONDUCTIVITY_SIDECAR_SCHEMA,
      thermalConductivitySidecarHeaderLayout:
        SCHROEDER_SPATIAL_THERMAL_CONDUCTIVITY_SIDECAR_HEADER_LAYOUT,
      thermalConductivitySidecarRowLayout:
        SCHROEDER_SPATIAL_THERMAL_CONDUCTIVITY_SIDECAR_ROW_LAYOUT,
      thermalConductivitySidecarHeaderWords:
        SCHROEDER_SPATIAL_THERMAL_CONDUCTIVITY_SIDECAR_HEADER_WORDS,
      thermalConductivitySidecarRowWords:
        SCHROEDER_SPATIAL_THERMAL_CONDUCTIVITY_SIDECAR_ROW_WORDS,
      thermalConductivitySidecarProvenanceToken:
        responseUpload.contentFingerprintToken,
      thermalConductivitySidecarByteLength:
        conductivitySidecarByteLength(entry.capacity),
      activeThermalConductivitySidecarByteLength:
        conductivitySidecarByteLength(particleCount),
      thermalConductionPairLaw:
        'harmonic-mean-conductivity-times-sphere-contact-disk-area-over-center-distance',
      thermalConductionContactAreaStatus:
        'partial-slice-sphere-intersection-proxy-pending-ss-receipt',
      legacyConductionRateEffective: false,
      activeProposalByteLength: proposalRowsByteLength(particleCount),
      proposalHeaderWords: SCHROEDER_SPATIAL_THERMAL_PROPOSAL_HEADER_WORDS,
      proposalRowWords: SCHROEDER_SPATIAL_THERMAL_PROPOSAL_ROW_WORDS,
      proposalBufferSchema: ULG_SCHROEDER_SPATIAL_THERMAL_PROPOSAL_BUFFER_SCHEMA,
      conductionEvidenceBuffer,
      radiationEvidenceBuffer,
      lookupMode: normalLookupBinned
        ? 'authenticated-post-separation-binned-with-resident-overflow-fallback'
        : 'immutable-source-deterministic-exhaustive',
      normalLookupBinned,
      residentOverflowFallbackCapable: normalLookupBinned,
      neighborBinsFallbackReason: normalLookupBinned ? null : normalizedBins.reason,
      neighborBinsPositionAuthority: normalLookupBinned
        ? normalizedBins.positionAuthority
        : null,
      fallbackEvidenceWord: 15,
      fallbackEvidenceUnit: 'particle-pass',
      proposalDispatchCount: normalLookupBinned ? 6 : 5,
      producerApplySubmissionPolicy: 'caller-single-command-buffer',
      binnedTraversalCount: normalLookupBinned ? 2 : 0,
      exhaustiveTraversalConfiguredCount: normalLookupBinned ? 0 : 2,
      exhaustiveTraversalPotentialCount: normalLookupBinned ? 2 : 0,
      privateBuildCount: 0,
      schroederSpatialBuildCount: 0,
      fixedCandidateBuildCount: normalLookupBinned ? 1 : 0,
      fullParticleReadbackPerformed: false,
      readbackMode: 'no-full-readback',
      bufferOwnership: 'classic-thermal-device-arena-cache',
      runtimeCacheHit: cacheHit,
      runtimeCapacity: entry.capacity,
      runtimeAllocationCount: runtime.allocationCount,
      encode,
      cleanupSubmittedWork,
      get released() { return released; }
    });
  } catch (error) {
    if (entry.ringTracker && entry.ringEpoch > 0) {
      entry.ringTracker.markSlotCompleted(entry.ringSlotIndex, entry.ringEpoch);
      entry.ringEpoch = 0;
    }
    entry.inUseGenerationId = null;
    entry.releaseScheduled = false;
    throw error;
  }
}

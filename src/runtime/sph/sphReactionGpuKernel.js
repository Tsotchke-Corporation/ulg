import { createPostMechanicsStageOutputSeal } from './sphMechanicsRefreshGpuKernel.js';
import { SPH_REACTION_PARAMS_BYTES, sphReactionPhaseLineageCapacity } from './sphReactionPhaseLineage.js';
import { compileSphExactReactionLedgerTable, createSphExactReactionLedgerReconcileStage }
  from './sphExactReactionLedgerReconcileGpu.js';
import { runSphExactReactionRoutingCandidateWebGpu, acquireSphExactReactionRoutingRead } from './sphExactReactionRoutingGpu.js';
import { acquireSphExactMassRead, sliceSphExactMassRead, validateSphExactMassRead,
  releaseSphExactMassRead, releaseSphExactMassInventory } from './sphExactMassInventoryGpu.js';
import {
  MLS_MPM_GPU_PARTICLE_MECHANICS_ROW_LAYOUT,
  SCHROEDER_LAW_NEIGHBOR_CANDIDATE_ROW_LAYOUT,
  SCHROEDER_LAW_NEIGHBOR_SOURCE_SPAN_ROW_LAYOUT,
  SCHROEDER_LAW_QUEUE_ROW_LAYOUT,
  SPH_GPU_PARTICLE_STATE_ROW_LAYOUT,
  SPH_GPU_PARTICLE_THERMO_ROW_LAYOUT,
  SPH_GPU_REACTION_ATOM_TERM_ROW_LAYOUT,
  SPH_GPU_REACTION_SPECTATOR_TERM_ROW_LAYOUT,
  SPH_GPU_REACTION_GAS_PRODUCT_ROW_LAYOUT,
  SPH_GPU_REACTION_HEADER_ROW_LAYOUT,
  SPH_GPU_REACTION_PRODUCT_TERM_ROW_LAYOUT,
  SPH_GPU_REACTION_PRODUCT_PHASE_ROW_LAYOUT,
  SPH_GPU_REACTION_REACTANT_TERM_ROW_LAYOUT,
  SPH_GPU_REACTION_RECORD_ROW_LAYOUT,
  ULG_MLS_MPM_GPU_PARTICLE_BUFFER_SCHEMA,
  ULG_REACTION_CLOSURE_SCHEMA,
  ULG_SCHROEDER_LAW_NEIGHBOR_CANDIDATE_EXECUTION_SCHEMA,
  ULG_SCHROEDER_LAW_NEIGHBOR_CANDIDATE_SCHEMA,
  ULG_SCHROEDER_LAW_QUEUE_EXECUTION_SCHEMA,
  ULG_SCHROEDER_LAW_QUEUE_SCHEMA,
  ULG_SPH_GPU_PARTICLE_BUFFER_SCHEMA,
  ULG_SPH_GPU_REACTION_STEP_EXECUTION_SCHEMA,
  ULG_SPH_GPU_REACTION_STEP_PARITY_SCHEMA,
  ULG_SPH_GPU_REACTION_STEP_SCHEMA,
  ULG_SPH_GPU_REACTION_SUMMARY_EXECUTION_SCHEMA,
  ULG_SPH_GPU_REACTION_TABLE_SCHEMA
} from '../../../ulg-gpu-abi/src/index.js';
import { sphReactionStepWgsl, createSphReactionStepWgsl } from '../../../ulg-gpu-abi/src/wgsl.js';
import { assertNoCondensableCaloricReactionTable } from './sphCondensableCaloricTable.js';
import { attachSphReactionHeatProxyGauge, sphReactionHeatProxyGaugeAdmits } from './sphReactionHeatProxyGauge.js';
import { assertSphCondensableInitializationMatches } from './sphCondensableParticleInitialization.js';
import {
  attachSphReactionEnergyAuthority,
  assertSphReactionEnergyAuthority,
  sphReactionEnergyEntry,
  sphReactionEnergySourceState,
  sphReactionInterfaceFluxExtentCpu,
  solveSphReactionProductEnergyCpu
} from './sphReactionEnergyAuthority.js';
import { GPU_PHASE_IDS, gpuPhaseId, requestOpticalGpuDevice, stableOpticalMaterialId } from '../material/opticalGpuBuffers.js';
import {
  acquireQueueOrderedPooledBuffer,
  computeBufferBinding,
  cancelQueueOrderedCleanupClaim,
  createQueueOrderedCleanupClaimIssuer,
  createCachedExplicitBindGroup,
  createCachedExplicitComputePipeline,
  deferConfirmedSubmittedWorkCleanup,
  registerQueueOrderedCleanupClaim,
  registerQueueOrderedPooledBufferReturn,
  releaseOrDestroyQueueOrderedPooledBuffer,
  sealQueueOrderedFinalConsumerCapability,
  submitQueueOrderedWork,
  releaseSubmittedWorkCleanupQueueOrdered,
  deferSubmittedWorkCleanup
} from '../webgpuComputeLayout.js';
import { tagWebGpuBufferDevice } from './sphGpuDeviceIdentity.js';
import {
  assertSphLegacyMassPathAllowed,
  markSphExactMassDerivedBuffers,
  MLS_MPM_GPU_PARTICLE_MECHANICS_FLOATS,
  SPH_GPU_PARTICLE_STATE_FLOATS,
  SPH_GPU_PARTICLE_THERMO_FLOATS
} from './sphGpuBuffers.js';
import { phaseSoundSpeedScaleFor } from './sphMechanicsMaterialTable.js';
import { compileSphGasConstitutive, evaluateSphGasSoundSpeed,
  SPH_GAS_CONSTITUTIVE_SCHEMA } from '../../../ulg-gpu-abi/src/sphGasConstitutive.js';
import { describeChemicalFormula } from '../chemistry/formula.js';
import {
  buildSphThermalClosureGraphBank,
  buildSphThermalClosureGraphBuffers,
  buildSphThermalPhaseResponseTable,
  destroySphThermalResponseGraphBuffers,
  resolveThermalStateFromGraphPhaseResponseCpu,
  resolveThermalResponseGraphArtifacts,
  thermalResponseGraphUploadMatchesDevice,
  uploadSphThermalResponseGraphBuffers,
  ULG_SPH_GPU_THERMAL_MATERIAL_TABLE_SCHEMA,
  ULG_SPH_GPU_THERMAL_PHASE_RESPONSE_TABLE_SCHEMA,
  ULG_SPH_GPU_THERMAL_RESPONSE_GRAPH_BUFFER_SET_SCHEMA
} from './sphThermalGpuKernel.js';
import {
  createResidentProductMassHandle,
  runSphReactionSummaryWebGpu,
  SPH_GPU_REACTION_PRODUCT_EVENT_FLOATS,
  SPH_GPU_REACTION_PRODUCT_PLACEMENT_SUMMARY_FLOATS
} from './sphReactionGpuSummary.js';
import {
  resolveSchroederSpatialReactionDiscoveryProposalForConsumer
} from './schroederSpatialReactionDiscoveryProposalGpu.js';
import {
  createSchroederSpatialReactionProductPlacementAuthorityWebGpu
} from './schroederSpatialReactionProductPlacementGpu.js';
import {
  runCompactReactionProductPlacementWebGpu
} from './sphCompactReactionPlacementGpu.js';
import {
  acquireSphReactionWarmArenaWithBackpressureWebGpu,
  createSphReactionResolvePositionInvariantCertificate,
  finalizeSchroederSpatialReactionPlacementPositionEpochFloor,
  releaseSchroederSpatialReactionPlacementTransferredDestinationOwnershipAfterQueue,
  releaseSchroederSpatialReactionPlacementTransferredDestinationOwnershipQueueOrdered,
  releaseSphReactionWarmArenaAfterQueue,
  releaseSchroederSpatialReactionPlacementSourceFamilyAfterQueue,
  resolveSphReactionWarmArenaLease,
  runSchroederSpatialReactionPlacementEpochWebGpu,
  schroederSpatialReactionPlacementTransferredDestinationCleanupClaim,
  transferSchroederSpatialReactionPlacementDestinationOwnership,
  acquireSchroederSpatialReactionPlacementDestinationRead,
  resolveSchroederSpatialReactionPlacementDestinationRead,
  releaseSchroederSpatialReactionPlacementDestinationRead,
  createSchroederSpatialReactionPlacementMassInventory,
  createSchroederSpatialReactionPlacementProductHistory
} from './schroederSpatialReactionPlacementEpochGpu.js';
import {
  appendGpuReadbackTelemetryObservation,
  createGpuReadbackTelemetry,
  createGpuReadbackTelemetryAccumulator
} from './sphGpuReadbackTelemetry.js';
import { getCanonicalLawAdapterDescriptor } from './lawDagEpochScheduler.js';

export const SPH_REACTION_LAW_ADAPTER_DESCRIPTOR =
  getCanonicalLawAdapterDescriptor('reaction-discovery-apply');


export {
  ULG_SPH_GPU_REACTION_STEP_EXECUTION_SCHEMA,
  ULG_SPH_GPU_REACTION_STEP_PARITY_SCHEMA,
  ULG_SPH_GPU_REACTION_STEP_SCHEMA,
  ULG_SPH_GPU_REACTION_TABLE_SCHEMA,
  sphReactionStepWgsl
};

export const SPH_REACTION_RECORD_FLOATS = SPH_GPU_REACTION_RECORD_ROW_LAYOUT.length;
const reactionOutputCleanupClaimIssuer =
  createQueueOrderedCleanupClaimIssuer({
    producerFamily: 'reaction-product'
  });
const reactionStepScratchCleanupClaimIssuer =
  createQueueOrderedCleanupClaimIssuer({
    producerFamily: 'sph-reaction-step-scratch'
  });
export const SPH_REACTION_HEADER_FLOATS = SPH_GPU_REACTION_HEADER_ROW_LAYOUT.length;
export const SPH_REACTION_REACTANT_TERM_FLOATS = SPH_GPU_REACTION_REACTANT_TERM_ROW_LAYOUT.length;
export const SPH_REACTION_PRODUCT_TERM_FLOATS = SPH_GPU_REACTION_PRODUCT_TERM_ROW_LAYOUT.length;
export const SPH_REACTION_GAS_PRODUCT_FLOATS = SPH_GPU_REACTION_GAS_PRODUCT_ROW_LAYOUT.length;
export const SPH_REACTION_ATOM_TERM_FLOATS = SPH_GPU_REACTION_ATOM_TERM_ROW_LAYOUT.length;
export const SPH_REACTION_PRODUCT_PHASE_FLOATS = SPH_GPU_REACTION_PRODUCT_PHASE_ROW_LAYOUT.length;
const SPH_REACTION_PACKED_PARTICLE_VEC4S = 13;
const SPH_REACTION_PACKED_PARTICLE_FLOATS = SPH_REACTION_PACKED_PARTICLE_VEC4S * 4;

const REACTION_SCOPE = 'sph-reaction-mutual-contact-derived-network';
const REACTION_STATUS = Object.freeze({ ready: 1, missingProductMaterial: 255, invalidReaction: 254 });
const PRODUCT_PHASE_STATUS = Object.freeze({ ready: 1, missingPhase: 255 });
const REACTION_TERM_STATUS = Object.freeze({
  ready: 1,
  missingProductPhasePolicy: 254,
  missingMaterialProperties: 255
});
const REACTION_PRODUCT_ROUTING = Object.freeze({ condensed: 0, gas: 1 });
const REACTION_PRESSURE_ROUTING = Object.freeze({ sealedBoxGasInventory: 1 });
const REACTION_ROLE_IDS = Object.freeze({ a: 1, b: 2, other: 3 });
const REACTION_ATOM_TERM_KIND_IDS = Object.freeze({ reactant: 1, product: 2 });
const REACTION_STOICHIOMETRY_DIAGNOSTIC_SCHEMA =
  'peercompute.ulg.sph-gpu-reaction-stoichiometry-diagnostic.v1';
const REACTION_STOICHIOMETRY_DIAGNOSTIC_CACHE = new WeakMap();
const FULL_READBACK_MODE = 'full-parity-readback';
const NO_FULL_READBACK_MODE = 'no-full-readback';
const R_GAS = 8.314462618;
const DEFAULT_SOUND_SPEED_SCALE = 1;
const DEFAULT_MIN_GAS_SOUND_SPEED_M_PER_S = 40;
const DEFAULT_REACTION_PARTICLE_BIN_CAPACITY = 64;
const REACTION_PARTICLE_BIN_CAPACITY_OCCUPANCY_MULTIPLIER = 4;
const REACTION_PARTICLE_BIN_INDEX_BUFFER_BUDGET_BYTES = 128 * 1024 * 1024;
const REACTION_TRANSFERRED_DESTINATION_RELEASES = new WeakMap();

function reactionQueueFence(device) {
  try {
    const fence = device?.queue?.onSubmittedWorkDone?.();
    return fence?.then ? Promise.resolve(fence)
      : Promise.reject(new Error('Reaction retirement requires a queue completion fence'));
  } catch (error) {
    return Promise.reject(error);
  }
}

/**
 * Join all consumer retirement barriers before handing them to the original
 * placement owner. Only that private owner may retire its buffers, including
 * after device loss; public buffer fields and failed claims confer no authority.
 */
export function releaseSphReactionTransferredDestinationAfterSettledFences({
  device,
  sourceFamily,
  completionFence = null,
  settlementFences = [],
  releaseRunner =
    releaseSchroederSpatialReactionPlacementTransferredDestinationOwnershipAfterQueue
} = {}) {
  if (!sourceFamily || typeof sourceFamily !== 'object') {
    throw new TypeError(
      'Reaction destination release requires its transferred source family'
    );
  }
  const replay = REACTION_TRANSFERRED_DESTINATION_RELEASES.get(sourceFamily);
  if (replay) return replay;
  if (!Array.isArray(settlementFences)) throw new TypeError('Reaction retirement barriers must be an array');
  const requireFence = (fence) => fence?.then ? Promise.resolve(fence)
    : Promise.reject(new Error('Reaction consumer retirement requires a completion promise'));
  const queueFence = reactionQueueFence(device);
  const fences = [queueFence];
  if (completionFence != null) fences.push(requireFence(completionFence));
  fences.push(...settlementFences.map(requireFence));
  const ownerFence = Promise.allSettled(fences).then((settled) => {
    const failed = settled.find((result) => result.status !== 'fulfilled' || result.value === false);
    if (failed) throw failed.reason ?? new Error('Reaction consumer retirement was not confirmed');
    return true;
  });
  // A rejected/forged owner may throw before attaching its own fence observer.
  // Keep the barrier rejection observed without converting it into retirement.
  void ownerFence.catch(() => {});
  let ownerRelease = null;
  try {
    ownerRelease = releaseRunner(sourceFamily, {
      completionFence: ownerFence
    });
  } catch (error) {
    ownerRelease = Promise.reject(error);
  }
  const completion = Promise.resolve(ownerRelease).then(
    (released) => released === true ? ownerFence.then(() => true, () => false) : false,
    () => false
  ).then(released => {
    if (!released && REACTION_TRANSFERRED_DESTINATION_RELEASES.get(sourceFamily) === completion) {
      REACTION_TRANSFERRED_DESTINATION_RELEASES.delete(sourceFamily);
    }
    return released;
  });
  REACTION_TRANSFERRED_DESTINATION_RELEASES.set(sourceFamily, completion);
  return completion;
}
const REACTION_PARTICLE_BIN_GRID_MAX_AXIS_CELLS = 64;
const REACTION_PARTICLE_BIN_GRID_MAX_CELL_COUNT = REACTION_PARTICLE_BIN_GRID_MAX_AXIS_CELLS ** 3;
const SCHROEDER_REACTION_LAW_MASK = 1;
const SCHROEDER_REACTION_LAW_NEIGHBOR_CANDIDATE_FLOATS = SCHROEDER_LAW_NEIGHBOR_CANDIDATE_ROW_LAYOUT.length;
const SCHROEDER_REACTION_LAW_NEIGHBOR_SOURCE_SPAN_FLOATS = SCHROEDER_LAW_NEIGHBOR_SOURCE_SPAN_ROW_LAYOUT.length;
const SCHROEDER_REACTION_LAW_QUEUE_FLOATS = SCHROEDER_LAW_QUEUE_ROW_LAYOUT.length;
const MLS_MPM_EOS_MODEL_IDS = Object.freeze({
  disabled: 0,
  taitCondensed: 1,
  gasLinearized: 2
});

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

function beginReactionTimestampSpan(gpuTimestampRecorder, encoder, descriptor) {
  return gpuTimestampRecorder?.active === true
    && typeof gpuTimestampRecorder.beginEncoderSpan === 'function'
    ? gpuTimestampRecorder.beginEncoderSpan(encoder, descriptor)
    : null;
}

function endReactionTimestampSpan(gpuTimestampRecorder, encoder, token) {
  if (!token) return;
  gpuTimestampRecorder.endEncoderSpan(encoder, token);
}

function clampPositive(value, fallback = 0) {
  return Math.max(0, finiteNumber(value, fallback));
}

function vector3From(value, fallback = [0, 0, 0]) {
  if (Array.isArray(value) || ArrayBuffer.isView(value)) {
    return [
      finiteNumber(value[0], fallback[0] ?? 0),
      finiteNumber(value[1], fallback[1] ?? 0),
      finiteNumber(value[2], fallback[2] ?? 0)
    ];
  }
  if (value && typeof value === 'object') {
    return [
      finiteNumber(value.x ?? value.width, fallback[0] ?? 0),
      finiteNumber(value.y ?? value.height, fallback[1] ?? 0),
      finiteNumber(value.z ?? value.depth, fallback[2] ?? 0)
    ];
  }
  return [...fallback];
}

function assertPackedSphParticleState(sphParticleState, { ledgerAdmitted = false } = {}) {
  if (!ledgerAdmitted) assertSphLegacyMassPathAllowed({ sphParticleState }, 'Reaction CPU fallback');
  if (sphParticleState?.schema !== ULG_SPH_GPU_PARTICLE_BUFFER_SCHEMA) {
    throw new TypeError('SPH reaction GPU step requires a packed SPH GPU particle buffer');
  }
}

function assertPackedMlsMpmParticleState(mlsMpmParticleState) {
  if (mlsMpmParticleState?.schema !== ULG_MLS_MPM_GPU_PARTICLE_BUFFER_SCHEMA) {
    throw new TypeError('SPH reaction GPU step requires a packed MLS-MPM GPU particle buffer');
  }
}

function assertReactionInputs({ sphParticleState, mlsMpmParticleState, reactionTable, thermalMaterialTable,
  ledgerAdmitted = false }) {
  assertPackedSphParticleState(sphParticleState, { ledgerAdmitted });
  assertPackedMlsMpmParticleState(mlsMpmParticleState);
  if (sphParticleState.particleCount !== mlsMpmParticleState.particleCount) {
    throw new RangeError('SPH reaction step requires matching SPH and MLS-MPM particle counts');
  }
  if (reactionTable?.schema !== ULG_SPH_GPU_REACTION_TABLE_SCHEMA) {
    throw new TypeError('SPH reaction step requires a packed reaction table');
  }
  if (thermalMaterialTable?.schema !== ULG_SPH_GPU_THERMAL_MATERIAL_TABLE_SCHEMA) {
    throw new TypeError('SPH reaction step requires a packed thermal material table');
  }
  const physical = assertSphReactionEnergyAuthority(reactionTable, thermalMaterialTable);
  // A caloric table cannot opt an unconverted legacy heat-proxy row in by
  // association. Mixed tables remain outside this first physical domain.
  if ((!physical || reactionTable.energyAuthority.reactionCount !== reactionTable.reactionCount)
    && !sphReactionHeatProxyGaugeAdmits(reactionTable, thermalMaterialTable)) {
    assertNoCondensableCaloricReactionTable(thermalMaterialTable);
  }
  if (physical) assertSphCondensableInitializationMatches(sphParticleState, mlsMpmParticleState, thermalMaterialTable);
}

function assertOptionalThermalPhaseResponseTable(table, reactionTable) {
  if (table && table.schema !== ULG_SPH_GPU_THERMAL_PHASE_RESPONSE_TABLE_SCHEMA) {
    throw new TypeError('SPH reaction step requires a packed thermal phase-response table');
  }
  if ((!assertSphReactionEnergyAuthority(reactionTable)
    || reactionTable.energyAuthority.reactionCount !== reactionTable.reactionCount)
    && !sphReactionHeatProxyGaugeAdmits(reactionTable)) {
    assertNoCondensableCaloricReactionTable(table);
  }
}

function assertOptionalThermalResponseGraphUpload(upload) {
  if (upload && upload.schema !== ULG_SPH_GPU_THERMAL_RESPONSE_GRAPH_BUFFER_SET_SCHEMA) {
    throw new TypeError('SPH reaction step requires a packed thermal response/graph WebGPU buffer set');
  }
}

function materialPropertiesFor(material, materialProperties) {
  if (!materialProperties || !material) return null;
  return materialProperties[material]
    ?? materialProperties[String(material).toLowerCase()]
    ?? materialProperties[String(material).toUpperCase()]
    ?? null;
}

function normalizeFormulaKey(formula) {
  return String(formula || '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

function materialKeyForTerm(term, materialProperties = {}, fallback = null) {
  const candidates = [
    term?.material,
    term?.product,
    term?.key,
    normalizeFormulaKey(term?.formula),
    typeof term?.formula === 'string' ? term.formula.toLowerCase() : null,
    term?.formula,
    fallback
  ].filter(Boolean);
  for (const candidate of candidates) {
    if (materialProperties[candidate]) return candidate;
    const lower = String(candidate).toLowerCase();
    if (materialProperties[lower]) return lower;
  }
  return candidates[0] || null;
}

function reactantCarrierPropertiesScore(properties) {
  if (!properties || typeof properties !== 'object') return -1;
  let score = 0;
  if (finiteNumber(properties.molarMassKgPerMol, 0) > 0) score += 16;
  const phases = Array.isArray(properties.phases) ? properties.phases : [];
  if (phases.length > 0) score += 8;
  if (phases.some((phase) => finiteNumber(phase?.densityKgPerM3, 0) > 0)) {
    score += 4;
  }
  if (Array.isArray(properties.transitions)) score += 2;
  if (normalizeFormulaKey(properties.formula)) score += 1;
  return score;
}

function propertiesForBinaryReactantCarrier(material, materialProperties = {}) {
  if (!material || !materialProperties) return null;
  const materialId = stableOpticalMaterialId(material);
  const candidates = [];
  const seen = new Set();
  const addCandidate = (properties) => {
    if (!properties || typeof properties !== 'object' || seen.has(properties)) {
      return;
    }
    seen.add(properties);
    candidates.push(properties);
  };
  addCandidate(materialProperties[material]);
  addCandidate(materialProperties[String(material).toLowerCase()]);
  addCandidate(materialProperties[String(material).toUpperCase()]);
  for (const [candidateMaterial, properties] of Object.entries(materialProperties)) {
    if (stableOpticalMaterialId(candidateMaterial) === materialId) {
      addCandidate(properties);
    }
  }
  return candidates.reduce((best, properties) => (
    reactantCarrierPropertiesScore(properties)
      > reactantCarrierPropertiesScore(best)
      ? properties
      : best
  ), null);
}

function binaryReactantCarriers(reaction, materialProperties = {}) {
  return [
    { material: reaction?.a, role: 'a' },
    { material: reaction?.b, role: 'b' }
  ].filter((carrier) => carrier.material).map((carrier) => ({
    ...carrier,
    properties: propertiesForBinaryReactantCarrier(
      carrier.material,
      materialProperties
    )
  }));
}

function matchingBinaryReactantCarrier(term, carriers, claimedRoles) {
  const termMaterialKeys = [term?.material, term?.reactant, term?.key]
    .map(normalizeFormulaKey)
    .filter(Boolean);
  const termFormula = normalizeFormulaKey(term?.formula);
  const matches = carriers
    .filter((carrier) => !claimedRoles.has(carrier.role))
    .map((carrier) => {
      const carrierKey = normalizeFormulaKey(carrier.material);
      const carrierFormula = normalizeFormulaKey(carrier.properties?.formula);
      let score = 0;
      if (termMaterialKeys.includes(carrierKey)) score += 8;
      if (termFormula && termFormula === carrierFormula) score += 6;
      if (termFormula && termFormula === carrierKey) score += 4;
      if (carrierFormula && termMaterialKeys.includes(carrierFormula)) score += 2;
      return { carrier, score };
    })
    .filter((match) => match.score > 0)
    .sort((left, right) => right.score - left.score);
  if (!matches.length || matches[1]?.score === matches[0].score) return null;
  return matches[0].carrier;
}

function termCoefficient(term) {
  const coefficient = finiteNumber(term?.coefficient, 1);
  return coefficient > 0 ? coefficient : 1;
}

function termMolarMassKgPerMol(term, materialProperties = {}) {
  const properties = materialPropertiesFor(term?.material, materialProperties);
  const molarMass = finiteNumber(properties?.molarMassKgPerMol, 0);
  return molarMass > 0 ? molarMass : 0;
}

// First-class air, slice 3 stage 2 (plan/todo/first-class-air.md). A reaction
// lifted onto an ideal-gas mixture emits the mixture's non-reacting remainder
// as a residue product. The residue is a spectator: it leaves carrying its own
// sensible energy at the reactant's temperature, and the reaction heat goes to
// the real products, which is exactly the species reaction's energy balance
// (ideal mixing: m_mix u_mix = m_c u_c + m_res u_res at one T). Every room-air
// gas uses u = Cv T, so u_res = (Cv_res / Cv_mix) u_mix at any temperature;
// the GPU applies that ratio to the consumed mixture row's u.
export const SPH_REACTION_SPECTATOR_TERM_FLOATS = SPH_GPU_REACTION_SPECTATOR_TERM_ROW_LAYOUT.length;
// Every spectator row's pad word: tables packed before the section existed
// have atom-term rows at that offset, which never hold this value, so the
// GPU reads a spectator row only when the sentinel matches.
export const SPH_REACTION_SPECTATOR_SECTION_SENTINEL = -7340.25;

function reactionSpectatorForProductTerm(reaction, term, materialProperties = {}) {
  const lifted = reaction?.stoichiometry?.liftedOntoMixture;
  if (!lifted || term?.material !== lifted.residue) return null;
  const residueModel = materialPropertiesFor(lifted.residue, materialProperties)?.phaseCaloricModel;
  const mixtureModel = materialPropertiesFor(lifted.mixture, materialProperties)?.phaseCaloricModel;
  const cvResidue = finiteNumber(residueModel?.cvJPerKgK, 0);
  const cvMixture = finiteNumber(mixtureModel?.cvJPerKgK, 0);
  const zeroOffset = (model, cv) => Math.abs(
    finiteNumber(model?.referenceSpecificInternalEnergyJPerKg, NaN)
      - cv * finiteNumber(model?.referenceTemperatureK, NaN)
  ) <= 1e-9 * Math.abs(cv * finiteNumber(model?.referenceTemperatureK, 1));
  if (!(cvResidue > 0) || !(cvMixture > 0)
    || !zeroOffset(residueModel, cvResidue) || !zeroOffset(mixtureModel, cvMixture)) {
    throw new TypeError(`Spectator residue ${lifted.residue} requires u = Cv T ideal-gas models`);
  }
  return Object.freeze({ mixture: lifted.mixture, residue: lifted.residue, energyRatio: cvResidue / cvMixture });
}

function productTermsForReaction(reaction, materialProperties = {}) {
  const sourceTerms = reaction?.stoichiometry?.products?.length
    ? reaction.stoichiometry.products
    : [{ coefficient: 1, formula: reaction?.product, material: reaction?.product }];
  return sourceTerms
    .map((term) => ({
      ...term,
      coefficient: termCoefficient(term),
      material: materialKeyForTerm(term, materialProperties, reaction?.product)
    }))
    .filter((term) => term.material);
}

function reactantTermsForReaction(reaction, materialProperties = {}) {
  const fallback = [
    { coefficient: 1, formula: reaction?.a, material: reaction?.a, role: 'a' },
    { coefficient: 1, formula: reaction?.b, material: reaction?.b, role: 'b' }
  ].filter((term) => term.material);
  const sourceTerms = reaction?.stoichiometry?.reactants?.length ? reaction.stoichiometry.reactants : fallback;
  const carriers = binaryReactantCarriers(reaction, materialProperties);
  const claimedCarrierRoles = new Set();
  return sourceTerms
    .map((term, index) => {
      const fallbackMaterial = index === 0 ? reaction?.a : index === 1 ? reaction?.b : null;
      // A stoichiometric formula names the chemical formula unit, while the
      // live particle carries the reaction's A/B material identity. Prefer
      // that carrier (including its derived formula) before consulting
      // formula-key aliases in the property map. This keeps elemental
      // molecular carriers such as a selected halogen attached to their live
      // material ID even when an incomplete formula alias also exists.
      const carrier = matchingBinaryReactantCarrier(
        term,
        carriers,
        claimedCarrierRoles
      );
      if (carrier) claimedCarrierRoles.add(carrier.role);
      const material = carrier?.material
        ?? materialKeyForTerm(term, materialProperties, fallbackMaterial);
      const normalized = normalizeFormulaKey(term?.formula || material);
      const role = carrier?.role ?? (normalized === normalizeFormulaKey(reaction?.a)
        ? 'a'
        : normalized === normalizeFormulaKey(reaction?.b)
          ? 'b'
          : index === 0
            ? 'a'
            : index === 1
              ? 'b'
              : 'other');
      return {
        ...term,
        material,
        role,
        resolvedCarrierProperties: carrier?.properties ?? null,
        coefficient: termCoefficient(term)
      };
    })
    .filter((term) => term.material);
}

function productMassFractions(productTerms, materialProperties = {}) {
  const weighted = productTerms.map((term) => {
    const molarMassKgPerMol = termMolarMassKgPerMol(term, materialProperties);
    return {
      ...term,
      molarMassKgPerMol,
      massWeight: molarMassKgPerMol > 0 ? term.coefficient * molarMassKgPerMol : 0
    };
  });
  const total = weighted.reduce((sum, term) => sum + term.massWeight, 0);
  const fallbackFraction = weighted.length ? 1 / weighted.length : 0;
  return weighted.map((term) => ({
    ...term,
    massFraction: total > 0 ? term.massWeight / total : fallbackFraction
  }));
}

function termPhaseMask(term, reaction) {
  return phaseMask(reaction?.phaseRequirements?.[term?.material])
    || phaseMask(reaction?.phaseRequirements?.[String(term?.material || '').toLowerCase()])
    || phaseMask(reaction?.phaseRequirements?.[term?.formula]);
}

const INTERFACE_FLUX_REFERENCE_TEMPERATURE_K = 293.15;
const UNIVERSAL_GAS_CONSTANT_J_PER_MOL_K = 8.314462618;
const STANDARD_ATMOSPHERE_PA = 101325;

// Interface mass flux [kg/m^2/s] a reactant can deliver to a reactive contact
// at the reference temperature — the transport prefactor for the GPU kernel's
// interface-flux extent law (kinetic-theory effusion, nu = rho * vbar / 4,
// vbar = sqrt(8RT/(pi*M))):
//  - gas-phase reactants use their gas rest density (the 1 atm ideal-gas
//    density their closure derives);
//  - volatile condensed reactants use their Clausius-Clapeyron vapor density
//    at T_ref, derived from the boiling transition the material closure
//    already carries (P_vap(T) = P_atm * exp(-(L*M/R)(1/T - 1/T_b))) — the
//    vapor is the mobile carrier that reaches the partner surface (H2O vapor
//    attacking sodium is the canonical case);
//  - reactants with no gas phase and no liquid->gas transition return 0:
//    solid-solid interdiffusion is a frontier gap (documented), and the
//    kernel then rates the reaction by the partner's pathway (or leaves the
//    pair on the legacy availability bound when neither has one).
function interfaceFluxKgPerM2S(term, materialProperties = {}) {
  const properties = term?.resolvedCarrierProperties
    ?? materialPropertiesFor(term?.material, materialProperties);
  const molarMassKgPerMol = finiteNumber(properties?.molarMassKgPerMol, 0);
  if (!(molarMassKgPerMol > 0)) return 0;
  const temperatureK = INTERFACE_FLUX_REFERENCE_TEMPERATURE_K;
  const meanSpeedMPerS = Math.sqrt(
    (8 * UNIVERSAL_GAS_CONSTANT_J_PER_MOL_K * temperatureK) / (Math.PI * molarMassKgPerMol)
  );
  const phases = properties?.phases || [];
  if (termIsGas(term, materialProperties)) {
    const gasPhase = phases.find((phase) => phase?.name === 'gas');
    const gasDensity = finiteNumber(gasPhase?.densityKgPerM3, 0);
    if (!(gasDensity > 0)) return 0;
    return (gasDensity * meanSpeedMPerS) / 4;
  }
  const boiling = (properties?.transitions || []).find(
    (transition) => transition?.from === 'liquid' && transition?.to === 'gas'
  );
  const boilingK = finiteNumber(boiling?.temperatureK, 0);
  const latentJPerKg = finiteNumber(boiling?.latentHeatJPerKg, 0);
  if (!(boilingK > 0) || !(latentJPerKg > 0)) return 0;
  const clausius = (latentJPerKg * molarMassKgPerMol) / UNIVERSAL_GAS_CONSTANT_J_PER_MOL_K;
  const vaporPressurePa = STANDARD_ATMOSPHERE_PA
    * Math.exp(-clausius * (1 / temperatureK - 1 / boilingK));
  const vaporDensityKgPerM3 = (vaporPressurePa * molarMassKgPerMol)
    / (UNIVERSAL_GAS_CONSTANT_J_PER_MOL_K * temperatureK);
  if (!Number.isFinite(vaporDensityKgPerM3) || !(vaporDensityKgPerM3 > 0)) return 0;
  // Direct condensed-liquid wetting contact: when a volatile reactant is
  // liquid at T_ref (T_m <= T_ref < T_b), condensed liquid directly wets the
  // reactive interface rather than diffusing across a dry 20 C vapor gap.
  // The interfacial kinetic flux is bounded by the 1-atm boiling-point
  // saturation density rho_boil = P_atm M / (R T_b) (Hertz-Knudsen limit at
  // the boiling film) and vanishes continuously with sqrt(rho_liq * rho_vap)
  // as volatility -> 0, leaving gases and solids unchanged.
  const melting = (properties?.transitions || []).find(
    (transition) => transition?.from === 'solid' && transition?.to === 'liquid'
  );
  const meltingK = finiteNumber(melting?.temperatureK, 0);
  const liquidPhase = phases.find((phase) => phase?.name === 'liquid');
  const liquidDensityKgPerM3 = finiteNumber(liquidPhase?.densityKgPerM3, 0);
  const boilingVaporDensityKgPerM3 = (STANDARD_ATMOSPHERE_PA * molarMassKgPerMol)
    / (UNIVERSAL_GAS_CONSTANT_J_PER_MOL_K * boilingK);
  const ambientLiquidContact = meltingK > 0
    && meltingK <= temperatureK
    && temperatureK < boilingK
    && liquidDensityKgPerM3 > vaporDensityKgPerM3
    && Number.isFinite(boilingVaporDensityKgPerM3)
    && boilingVaporDensityKgPerM3 > vaporDensityKgPerM3;
  const transportDensityKgPerM3 = ambientLiquidContact
    ? Math.min(
        boilingVaporDensityKgPerM3,
        liquidDensityKgPerM3,
        Math.sqrt(liquidDensityKgPerM3 * vaporDensityKgPerM3)
      )
    : vaporDensityKgPerM3;
  return (transportDensityKgPerM3 * meanSpeedMPerS) / 4;
}

function termIsGas(term, materialProperties = {}) {
  const properties = term?.resolvedCarrierProperties
    ?? materialPropertiesFor(term?.material, materialProperties);
  const phases = properties?.phases || [];
  const gasOnlyMaterial = phases.length > 0 && phases.every((phase) => phase?.name === 'gas');
  return gasOnlyMaterial
    || String(term?.phase || '').toLowerCase() === 'gas'
    || String(term?.targetPhase || '').toLowerCase() === 'gas'
    || String(term?.routing || '').toLowerCase() === 'gas';
}

function resolvedProductTargetPhasePolicyId(term, materialProperties = {}) {
  const properties = materialPropertiesFor(term?.material, materialProperties);
  const readyPhases = (properties?.phases || [])
    .map((phase) => {
      const name = String(phase?.name || '').trim().toLowerCase();
      return {
        id: gpuPhaseId(name),
        name,
        restDensityKgPerM3: finiteNumber(phase?.densityKgPerM3, 0)
      };
    })
    .filter((phase) => phase.id > GPU_PHASE_IDS.unknown && phase.restDensityKgPerM3 > 0);
  const requestedPhaseIds = [];
  const explicitPolicyId = term?.targetPhasePolicyId;
  if (typeof explicitPolicyId === 'number') {
    // Zero is the existing ABI sentinel for "unspecified" and must preserve
    // singleton/gas-only fallback.  Other malformed numeric policies fail
    // closed instead of being coerced to a phase id.
    if (!Number.isInteger(explicitPolicyId) || explicitPolicyId < GPU_PHASE_IDS.unknown) {
      return GPU_PHASE_IDS.unknown;
    }
    if (explicitPolicyId > GPU_PHASE_IDS.unknown) requestedPhaseIds.push(explicitPolicyId);
  }
  const explicitPolicies = [term?.targetPhasePolicy, term?.targetPhase, term?.phase]
    .filter((value) => typeof value === 'string' && value.trim());
  for (const explicitPolicy of explicitPolicies) {
    const requestedId = gpuPhaseId(explicitPolicy.trim().toLowerCase());
    if (!(requestedId > GPU_PHASE_IDS.unknown)) return GPU_PHASE_IDS.unknown;
    requestedPhaseIds.push(requestedId);
  }
  const distinctRequestedPhaseIds = [...new Set(requestedPhaseIds)];
  if (distinctRequestedPhaseIds.length > 1) return GPU_PHASE_IDS.unknown;
  const routing = String(term?.routing || '').trim().toLowerCase();
  if (routing && routing !== 'gas' && routing !== 'condensed') return GPU_PHASE_IDS.unknown;
  if (distinctRequestedPhaseIds.length === 1) {
    const requestedId = distinctRequestedPhaseIds[0];
    if ((routing === 'gas' && requestedId !== GPU_PHASE_IDS.gas)
      || (routing === 'condensed' && requestedId === GPU_PHASE_IDS.gas)) {
      return GPU_PHASE_IDS.unknown;
    }
    return readyPhases.some((phase) => phase.id === requestedId)
      ? requestedId
      : GPU_PHASE_IDS.unknown;
  }
  if (termIsGas(term, materialProperties)) {
    return readyPhases.some((phase) => phase.id === GPU_PHASE_IDS.gas)
      ? GPU_PHASE_IDS.gas
      : GPU_PHASE_IDS.unknown;
  }
  return readyPhases.length === 1 ? readyPhases[0].id : GPU_PHASE_IDS.unknown;
}

function atomEntriesForTerm(term) {
  const atomCounts = term?.atomCounts || (() => {
    try {
      return describeChemicalFormula(term?.formula || term?.material).atomCounts;
    } catch {
      return null;
    }
  })();
  return Object.entries(atomCounts || {})
    .map(([Z, count]) => ({ Z: Number(Z), count: finiteNumber(count, 0) }))
    .filter((entry) => Number.isFinite(entry.Z) && entry.Z > 0 && entry.count > 0)
    .sort((left, right) => left.Z - right.Z);
}

function productPhaseRangeFor(productPhaseMetadata, material) {
  const materialId = stableOpticalMaterialId(material);
  let offset = 0;
  for (const item of productPhaseMetadata || []) {
    if (item.materialId === materialId) {
      return {
        offset,
        count: item.phaseCount || 0
      };
    }
    offset += item.phaseCount || 0;
  }
  return { offset: 0, count: 0 };
}

function phaseMask(phases) {
  if (!phases || phases.length === 0) return 0;
  return phases.reduce((mask, phase) => {
    const id = gpuPhaseId(phase);
    return id > 0 ? (mask | (1 << id)) : mask;
  }, 0);
}

function phaseTemperatureK(phase) {
  if (Number.isFinite(phase?.temperatureK)) return phase.temperatureK;
  if (Array.isArray(phase?.temperatureRange) && phase.temperatureRange.length >= 2) {
    const lo = finiteNumber(phase.temperatureRange[0], 293.15);
    const hi = finiteNumber(phase.temperatureRange[1], lo);
    return (lo + hi) / 2;
  }
  return 293.15;
}

function phaseMechanicsRecord(material, properties, phase, options) {
  const materialId = stableOpticalMaterialId(material);
  const phaseId = gpuPhaseId(phase?.name);
  const restDensity = finiteNumber(phase?.densityKgPerM3, 0);
  const bulkRaw = finiteNumber(phase?.bulkModulusPa, 0);
  const shearRaw = phase?.name === 'solid' ? finiteNumber(phase?.shearModulusPa, 0) : 0;
  const soundSpeedScale = phaseSoundSpeedScaleFor(properties, phase, {
    soundSpeedScale: finiteNumber(options.soundSpeedScale, DEFAULT_SOUND_SPEED_SCALE),
    cflMaxSoundSpeedMPerS: finiteNumber(options.cflMaxSoundSpeedMPerS, 0)
  });
  const modulusScale = soundSpeedScale * soundSpeedScale;
  const bulk = bulkRaw * modulusScale;
  const shear = shearRaw * modulusScale;
  const lambda = phase?.name === 'solid' ? Math.max((bulkRaw - (2 / 3) * shearRaw) * modulusScale, 0) : 0;
  const gas = phase?.name === 'gas';
  const soundSpeed = gas
    ? evaluateSphGasSoundSpeed(compileSphGasConstitutive(properties, phase, options), phaseTemperatureK(phase))
    : (restDensity > 0 && bulk > 0 ? Math.sqrt(bulk / restDensity) : 0);
  const viscosityEnabled = Boolean(options.viscosityEnabled);
  const dynamicViscosityPaS = viscosityEnabled
    ? Math.max(finiteNumber(phase?.dynamicViscosityPaS, 0), 0)
    : 0;
  const surfaceTensionNPerM = options.surfaceTensionEnabled
    ? Math.max(finiteNumber(phase?.surfaceTensionNPerM, 0), 0)
    : 0;
  const eosModelId = gas
    ? MLS_MPM_EOS_MODEL_IDS.gasLinearized
    : (bulk > 0 ? MLS_MPM_EOS_MODEL_IDS.taitCondensed : MLS_MPM_EOS_MODEL_IDS.disabled);
  return [
    materialId,
    phaseId,
    restDensity,
    bulk,
    shear,
    lambda,
    soundSpeed,
    eosModelId,
    phase?.name === 'solid' && shear > 0 ? 1 : 0,
    PRODUCT_PHASE_STATUS.ready,
    dynamicViscosityPaS,
    surfaceTensionNPerM
  ];
}

function appendProductPhaseRecords({
  product,
  materialProperties,
  productPhaseKeys,
  productPhaseRecords,
  gasConstitutiveRecords,
  metadata,
  options
}) {
  if (productPhaseKeys.has(product)) return;
  productPhaseKeys.add(product);
  const properties = materialPropertiesFor(product, materialProperties);
  if (!properties?.phases?.length) {
    metadata.push({
      material: product,
      materialId: stableOpticalMaterialId(product),
      status: PRODUCT_PHASE_STATUS.missingPhase,
      phaseCount: 0
    });
    return;
  }
  const phaseNames = [];
  for (const phase of properties.phases) {
    productPhaseRecords.push(...phaseMechanicsRecord(product, properties, phase, options));
    gasConstitutiveRecords.push(...compileSphGasConstitutive(properties, phase, options));
    phaseNames.push(phase.name);
  }
  metadata.push({
    material: product,
    materialId: stableOpticalMaterialId(product),
    status: PRODUCT_PHASE_STATUS.ready,
    phaseCount: properties.phases.length,
    phaseNames
  });
}

export function buildSphReactionTable(reactions = [], {
  materialProperties = {},
  thermalMaterialTable = null,
  contactRadiusM = 0,
  soundSpeedScale = DEFAULT_SOUND_SPEED_SCALE,
  cflMaxSoundSpeedMPerS = 0,
  minGasSoundSpeedMPerS = DEFAULT_MIN_GAS_SOUND_SPEED_M_PER_S
} = {}) {
  const records = [];
  const reactionHeaders = [];
  const reactantTermRecords = [];
  const productTermRecords = [];
  // One vec4 per product term: [spectator flag, Cv_res/Cv_mix, mixture
  // material id, 0]. See SPH_REACTION_SPECTATOR_TERM_FLOATS.
  const spectatorTermRecords = [];
  const gasProductRecords = [];
  const atomTermRecords = [];
  const metadata = [];
  const reactantTermMetadata = [];
  const productTermMetadata = [];
  const gasProductMetadata = [];
  const atomTermMetadata = [];
  const productPhaseRecords = [];
  const gasConstitutiveRecords = [];
  const productPhaseMetadata = [];
  const productPhaseKeys = new Set();
  const options = {
    soundSpeedScale,
    cflMaxSoundSpeedMPerS,
    minGasSoundSpeedMPerS
  };

  for (let reactionIndex = 0; reactionIndex < (reactions || []).length; reactionIndex += 1) {
    const reaction = reactions[reactionIndex];
    const a = reaction?.a;
    const b = reaction?.b;
    const productTerms = productMassFractions(
      productTermsForReaction(reaction, materialProperties),
      materialProperties
    ).map((term) => ({
      ...term,
      targetPhasePolicyId: resolvedProductTargetPhasePolicyId(term, materialProperties)
    }));
    const reactantTerms = reactantTermsForReaction(reaction, materialProperties);
    const primaryProductTerm = productTerms[0] || { material: reaction?.product, coefficient: 1, massFraction: 1 };
    const product = primaryProductTerm.material || reaction?.product;
    const aMaterialId = stableOpticalMaterialId(a);
    const bMaterialId = stableOpticalMaterialId(b);
    const productMaterialId = stableOpticalMaterialId(product);
    for (const term of productTerms) {
      appendProductPhaseRecords({
        product: term.material,
        materialProperties,
        productPhaseKeys,
        productPhaseRecords,
        gasConstitutiveRecords,
        metadata: productPhaseMetadata,
        options
      });
    }
    const productProperties = materialPropertiesFor(product, materialProperties);
    const allProductPropertiesReady = productTerms.length > 0 && productTerms.every((term) => (
      materialPropertiesFor(term.material, materialProperties)?.phases?.length
    ));
    const allProductPhasePoliciesReady = productTerms.length > 0 && productTerms.every((term) => (
      term.targetPhasePolicyId > GPU_PHASE_IDS.unknown
    ));
    const activationTemperatureK = finiteNumber(reaction?.activationTemperatureK, 0);
    const specificEnthalpyJPerKg = finiteNumber(reaction?.specificEnthalpyJPerKg, 0);
    const radius = finiteNumber(reaction?.contactRadiusM ?? contactRadiusM, 0);
    // Binary A+A rows have no unambiguous source/partner role in the current
    // reaction ABI. Reject them at construction so CPU, canonical discovery,
    // and the mutation kernel share one policy.
    const distinctBinaryReactants = aMaterialId !== bMaterialId;
    const status = a && b && distinctBinaryReactants && product && radius > 0
      && allProductPropertiesReady && allProductPhasePoliciesReady
      ? REACTION_STATUS.ready
      : (!productProperties?.phases?.length || !allProductPropertiesReady
          ? REACTION_STATUS.missingProductMaterial
          : REACTION_STATUS.invalidReaction);
    const phaseMaskA = phaseMask(reaction?.phaseRequirements?.[a]);
    const phaseMaskB = phaseMask(reaction?.phaseRequirements?.[b]);
    const reactantTermOffset = reactantTermRecords.length / SPH_REACTION_REACTANT_TERM_FLOATS;
    const productTermOffset = productTermRecords.length / SPH_REACTION_PRODUCT_TERM_FLOATS;
    const gasProductTermOffset = gasProductRecords.length / SPH_REACTION_GAS_PRODUCT_FLOATS;
    records.push(
      aMaterialId,
      bMaterialId,
      productMaterialId,
      activationTemperatureK,
      specificEnthalpyJPerKg,
      radius,
      phaseMaskA,
      phaseMaskB,
      status,
      0,
      0,
      0
    );
    for (const term of reactantTerms) {
      const materialId = stableOpticalMaterialId(term.material);
      const properties = term.resolvedCarrierProperties
        ?? materialPropertiesFor(term.material, materialProperties);
      const molarMassKgPerMol = finiteNumber(properties?.molarMassKgPerMol, 0);
      const termStatus = molarMassKgPerMol > 0 ? REACTION_TERM_STATUS.ready : REACTION_TERM_STATUS.missingMaterialProperties;
      const reactantTermIndex = reactantTermRecords.length / SPH_REACTION_REACTANT_TERM_FLOATS;
      reactantTermRecords.push(
        reactionIndex,
        materialId,
        term.coefficient,
        molarMassKgPerMol,
        termPhaseMask(term, reaction),
        REACTION_ROLE_IDS[term.role] || REACTION_ROLE_IDS.other,
        finiteNumber(term.charge, 0),
        term.coefficient,
        stableOpticalMaterialId(term.material),
        stableOpticalMaterialId(term.formula || term.material),
        termStatus,
        interfaceFluxKgPerM2S(term, materialProperties)
      );
      reactantTermMetadata.push({
        reactionIndex,
        reactantTermIndex,
        material: term.material,
        materialId,
        formula: term.formula || term.material,
        coefficient: term.coefficient,
        molarMassKgPerMol,
        role: term.role,
        phaseMask: termPhaseMask(term, reaction),
        status: termStatus
      });
      const reactantAtomEntries = atomEntriesForTerm(term);
      for (let atomIndex = 0; atomIndex < reactantAtomEntries.length; atomIndex += 1) {
        const atom = reactantAtomEntries[atomIndex];
        const chargeForRow = atomIndex === 0 ? finiteNumber(term.charge, 0) : 0;
        const atomTermIndex = atomTermRecords.length / SPH_REACTION_ATOM_TERM_FLOATS;
        atomTermRecords.push(
          reactionIndex,
          REACTION_ATOM_TERM_KIND_IDS.reactant,
          reactantTermIndex,
          atom.Z,
          atom.count,
          term.coefficient,
          chargeForRow,
          termStatus
        );
        atomTermMetadata.push({
          reactionIndex,
          atomTermIndex,
          termKind: 'reactant',
          termKindId: REACTION_ATOM_TERM_KIND_IDS.reactant,
          termIndex: reactantTermIndex,
          material: term.material,
          formula: term.formula || term.material,
          atomicNumberZ: atom.Z,
          atomsPerFormula: atom.count,
          coefficient: term.coefficient,
          charge: chargeForRow,
          status: termStatus
        });
      }
    }
    for (const term of productTerms) {
      const materialId = stableOpticalMaterialId(term.material);
      const properties = materialPropertiesFor(term.material, materialProperties);
      const molarMassKgPerMol = finiteNumber(properties?.molarMassKgPerMol, 0);
      // Routing must follow the resolved target phase.  Deriving it again from
      // the raw term can split a multi-phase gas product between gas mechanics
      // and the condensed ledger when the closure supplies an explicit phase
      // policy.
      const gas = term.targetPhasePolicyId === GPU_PHASE_IDS.gas;
      const phaseRange = productPhaseRangeFor(productPhaseMetadata, term.material);
      const productTermIndex = productTermRecords.length / SPH_REACTION_PRODUCT_TERM_FLOATS;
      const termStatus = !(molarMassKgPerMol > 0 && properties?.phases?.length)
        ? REACTION_TERM_STATUS.missingMaterialProperties
        : (term.targetPhasePolicyId > GPU_PHASE_IDS.unknown
            ? REACTION_TERM_STATUS.ready
            : REACTION_TERM_STATUS.missingProductPhasePolicy);
      productTermRecords.push(
        reactionIndex,
        materialId,
        term.coefficient,
        molarMassKgPerMol,
        term.massFraction,
        gas ? REACTION_PRODUCT_ROUTING.gas : REACTION_PRODUCT_ROUTING.condensed,
        term.targetPhasePolicyId,
        termStatus,
        stableOpticalMaterialId(term.formula || term.material),
        stableOpticalMaterialId(term.material),
        termPhaseMask(term, reaction),
        phaseRange.offset,
        phaseRange.count,
        gas ? materialId : 0,
        finiteNumber(term.charge, 0),
        0
      );
      const spectator = reactionSpectatorForProductTerm(reaction, term, materialProperties);
      spectatorTermRecords.push(
        spectator ? 1 : 0,
        spectator ? spectator.energyRatio : 0,
        spectator ? stableOpticalMaterialId(spectator.mixture) : 0,
        SPH_REACTION_SPECTATOR_SECTION_SENTINEL
      );
      productTermMetadata.push({
        reactionIndex,
        productTermIndex,
        material: term.material,
        materialId,
        formula: term.formula || term.material,
        coefficient: term.coefficient,
        molarMassKgPerMol,
        massFraction: term.massFraction,
        routing: gas ? 'gas' : 'condensed',
        targetPhasePolicyId: term.targetPhasePolicyId,
        phaseRecordOffset: phaseRange.offset,
        phaseRecordCount: phaseRange.count,
        status: termStatus,
        spectator: spectator ?? null
      });
      const productAtomEntries = atomEntriesForTerm(term);
      for (let atomIndex = 0; atomIndex < productAtomEntries.length; atomIndex += 1) {
        const atom = productAtomEntries[atomIndex];
        const chargeForRow = atomIndex === 0 ? finiteNumber(term.charge, 0) : 0;
        const atomTermIndex = atomTermRecords.length / SPH_REACTION_ATOM_TERM_FLOATS;
        atomTermRecords.push(
          reactionIndex,
          REACTION_ATOM_TERM_KIND_IDS.product,
          productTermIndex,
          atom.Z,
          atom.count,
          term.coefficient,
          chargeForRow,
          termStatus
        );
        atomTermMetadata.push({
          reactionIndex,
          atomTermIndex,
          termKind: 'product',
          termKindId: REACTION_ATOM_TERM_KIND_IDS.product,
          termIndex: productTermIndex,
          material: term.material,
          formula: term.formula || term.material,
          atomicNumberZ: atom.Z,
          atomsPerFormula: atom.count,
          coefficient: term.coefficient,
          charge: chargeForRow,
          status: termStatus
        });
      }
      if (gas) {
        const gasRecordIndex = gasProductRecords.length / SPH_REACTION_GAS_PRODUCT_FLOATS;
        gasProductRecords.push(
          reactionIndex,
          productTermIndex,
          materialId,
          term.coefficient,
          molarMassKgPerMol,
          REACTION_PRESSURE_ROUTING.sealedBoxGasInventory,
          termStatus,
          0
        );
        gasProductMetadata.push({
          reactionIndex,
          gasRecordIndex,
          productTermIndex,
          material: term.material,
          materialId,
          formula: term.formula || term.material,
          coefficient: term.coefficient,
          molarMassKgPerMol,
          pressureRouting: 'sealed-box-gas-inventory',
          status: termStatus
        });
      }
    }
    const gasProductTermCount = (gasProductRecords.length / SPH_REACTION_GAS_PRODUCT_FLOATS) - gasProductTermOffset;
    reactionHeaders.push(
      reactionIndex,
      reactantTermOffset,
      reactantTerms.length,
      productTermOffset,
      productTerms.length,
      gasProductTermOffset,
      gasProductTermCount,
      specificEnthalpyJPerKg,
      activationTemperatureK,
      radius,
      status,
      productMaterialId,
      phaseMaskA,
      phaseMaskB,
      reaction?.stoichiometry?.atomBalance?.balanced ? 1 : 0,
      reaction?.stoichiometry?.chargeBalance?.balanced ? 1 : 0
    );
    metadata.push({
      a,
      b,
      product,
      aMaterialId,
      bMaterialId,
      productMaterialId,
      activationTemperatureK,
      specificEnthalpyJPerKg,
      contactRadiusM: radius,
      phaseMaskA,
      phaseMaskB,
      status,
      energyModel: reaction?.energyModel ?? null,
      activationModel: reaction?.activationModel ?? null,
      reactionClosureSchema: ULG_REACTION_CLOSURE_SCHEMA,
      stoichiometry: reaction?.stoichiometry ?? null,
      reactantTermOffset,
      reactantTermCount: reactantTerms.length,
      productTermOffset,
      productTermCount: productTerms.length,
      gasProductTermOffset,
      gasProductTermCount,
      productTerms: productTermMetadata.filter((term) => term.reactionIndex === reactionIndex),
      reactantTerms: reactantTermMetadata.filter((term) => term.reactionIndex === reactionIndex),
      gasProductTerms: gasProductMetadata.filter((term) => term.reactionIndex === reactionIndex)
    });
  }

  const table = {
    schema: ULG_SPH_GPU_REACTION_TABLE_SCHEMA,
    reactionClosureSchema: ULG_REACTION_CLOSURE_SCHEMA,
    status: records.length ? 'derived-reaction-table-ready' : 'no-derived-reactions',
    reactionCount: records.length / SPH_REACTION_RECORD_FLOATS,
    reactionHeaderCount: reactionHeaders.length / SPH_REACTION_HEADER_FLOATS,
    reactantTermCount: reactantTermRecords.length / SPH_REACTION_REACTANT_TERM_FLOATS,
    productTermCount: productTermRecords.length / SPH_REACTION_PRODUCT_TERM_FLOATS,
    gasProductCount: gasProductRecords.length / SPH_REACTION_GAS_PRODUCT_FLOATS,
    atomTermCount: atomTermRecords.length / SPH_REACTION_ATOM_TERM_FLOATS,
    productPhaseCount: productPhaseRecords.length / SPH_REACTION_PRODUCT_PHASE_FLOATS,
    combinedRecordCount: (
      records.length
      + productPhaseRecords.length
      + reactionHeaders.length
      + reactantTermRecords.length
      + productTermRecords.length
      + gasProductRecords.length
      + atomTermRecords.length
      + spectatorTermRecords.length
      + gasConstitutiveRecords.length
    ) / 4,
    recordLayout: [...SPH_GPU_REACTION_RECORD_ROW_LAYOUT],
    reactionHeaderLayout: [...SPH_GPU_REACTION_HEADER_ROW_LAYOUT],
    reactantTermLayout: [...SPH_GPU_REACTION_REACTANT_TERM_ROW_LAYOUT],
    productTermLayout: [...SPH_GPU_REACTION_PRODUCT_TERM_ROW_LAYOUT],
    gasProductLayout: [...SPH_GPU_REACTION_GAS_PRODUCT_ROW_LAYOUT],
    atomTermLayout: [...SPH_GPU_REACTION_ATOM_TERM_ROW_LAYOUT],
    productPhaseLayout: [...SPH_GPU_REACTION_PRODUCT_PHASE_ROW_LAYOUT],
    recordStrideFloats: SPH_REACTION_RECORD_FLOATS,
    reactionHeaderStrideFloats: SPH_REACTION_HEADER_FLOATS,
    reactantTermStrideFloats: SPH_REACTION_REACTANT_TERM_FLOATS,
    productTermStrideFloats: SPH_REACTION_PRODUCT_TERM_FLOATS,
    gasProductStrideFloats: SPH_REACTION_GAS_PRODUCT_FLOATS,
    atomTermStrideFloats: SPH_REACTION_ATOM_TERM_FLOATS,
    productPhaseStrideFloats: SPH_REACTION_PRODUCT_PHASE_FLOATS,
    records: new Float32Array(records),
    reactionHeaders: new Float32Array(reactionHeaders),
    reactantTermRecords: new Float32Array(reactantTermRecords),
    productTermRecords: new Float32Array(productTermRecords),
    gasProductRecords: new Float32Array(gasProductRecords),
    atomTermRecords: new Float32Array(atomTermRecords),
    productPhaseRecords: new Float32Array(productPhaseRecords),
    spectatorTermRecords: new Float32Array(spectatorTermRecords),
    spectatorTermStrideFloats: SPH_REACTION_SPECTATOR_TERM_FLOATS,
    spectatorTermLayout: [...SPH_GPU_REACTION_SPECTATOR_TERM_ROW_LAYOUT],
    spectatorTermOffsetVec4: (records.length + productPhaseRecords.length + reactionHeaders.length
      + reactantTermRecords.length + productTermRecords.length + gasProductRecords.length + atomTermRecords.length) / 4,
    gasConstitutiveSchema: SPH_GAS_CONSTITUTIVE_SCHEMA,
    // The spectator table sits immediately before the gas constitutive
    // records, so every kernel finds it at gas_constitutive_offset -
    // product_term_count without a new params word.
    gasConstitutiveOffsetVec4: (records.length + productPhaseRecords.length + reactionHeaders.length
      + reactantTermRecords.length + productTermRecords.length + gasProductRecords.length + atomTermRecords.length
      + spectatorTermRecords.length) / 4,
    gasConstitutiveRecords: new Float32Array(gasConstitutiveRecords),
    combinedRecords: new Float32Array([
      ...records,
      ...productPhaseRecords,
      ...reactionHeaders,
      ...reactantTermRecords,
      ...productTermRecords,
      ...gasProductRecords,
      ...atomTermRecords,
      ...spectatorTermRecords,
      ...gasConstitutiveRecords
    ]),
    metadata,
    reactantTermMetadata,
    productTermMetadata,
    gasProductMetadata,
    atomTermMetadata,
    productPhaseMetadata,
    scientificValidation: false,
    materialValidation: false,
    chemistryValidation: false,
    phaseChangeValidation: false,
    fullPhysicsValidation: false
  };
  // A mixed-gauge (phase-caloric + legacy) heat-proxy table gets per-product
  // gauge offsets (sphReactionHeatProxyGauge.js); single-gauge tables and
  // physical-energy tables are returned unchanged.
  return attachSphReactionHeatProxyGauge(
    attachSphReactionEnergyAuthority(table, reactions || [], thermalMaterialTable),
    thermalMaterialTable
  );
}

function reactionRecord(table, index) {
  const offset = index * SPH_REACTION_RECORD_FLOATS;
  return {
    aMaterialId: table.records[offset],
    bMaterialId: table.records[offset + 1],
    productMaterialId: table.records[offset + 2],
    activationTemperatureK: table.records[offset + 3],
    specificEnthalpyJPerKg: table.records[offset + 4],
    contactRadiusM: table.records[offset + 5],
    phaseMaskA: table.records[offset + 6],
    phaseMaskB: table.records[offset + 7],
    status: table.records[offset + 8]
  };
}

function reactionHeaderRecord(table, index) {
  if (!table.reactionHeaders?.length) {
    const rx = reactionRecord(table, index);
    return {
      reactionIndex: index,
      productTermOffset: 0,
      productTermCount: 0,
      gasProductTermOffset: 0,
      gasProductTermCount: 0,
      specificEnthalpyJPerKg: rx.specificEnthalpyJPerKg,
      activationTemperatureK: rx.activationTemperatureK,
      contactRadiusM: rx.contactRadiusM,
      status: rx.status,
      primaryProductMaterialId: rx.productMaterialId
    };
  }
  const offset = index * SPH_REACTION_HEADER_FLOATS;
  return {
    reactionIndex: table.reactionHeaders[offset],
    reactantTermOffset: table.reactionHeaders[offset + 1],
    reactantTermCount: table.reactionHeaders[offset + 2],
    productTermOffset: table.reactionHeaders[offset + 3],
    productTermCount: table.reactionHeaders[offset + 4],
    gasProductTermOffset: table.reactionHeaders[offset + 5],
    gasProductTermCount: table.reactionHeaders[offset + 6],
    specificEnthalpyJPerKg: table.reactionHeaders[offset + 7],
    activationTemperatureK: table.reactionHeaders[offset + 8],
    contactRadiusM: table.reactionHeaders[offset + 9],
    status: table.reactionHeaders[offset + 10],
    primaryProductMaterialId: table.reactionHeaders[offset + 11],
    phaseMaskA: table.reactionHeaders[offset + 12],
    phaseMaskB: table.reactionHeaders[offset + 13],
    atomBalanceStatus: table.reactionHeaders[offset + 14],
    chargeBalanceStatus: table.reactionHeaders[offset + 15]
  };
}

function maxReactionContactRadiusM(reactionTable) {
  const count = Math.max(0, Math.round(finiteNumber(reactionTable?.reactionCount, 0)));
  let maxRadiusM = 0;
  for (let reactionIndex = 0; reactionIndex < count; reactionIndex += 1) {
    const rx = reactionRecord(reactionTable, reactionIndex);
    if (Math.round(finiteNumber(rx.status, 0)) !== REACTION_STATUS.ready) continue;
    maxRadiusM = Math.max(maxRadiusM, clampPositive(rx.contactRadiusM, 0));
  }
  return maxRadiusM;
}

function particleStateBounds(sphParticleState, paddingM = 0) {
  const state = sphParticleState?.state;
  const count = Math.max(0, Math.round(finiteNumber(sphParticleState?.particleCount, 0)));
  if (!(state instanceof Float32Array) || count <= 0) {
    return null;
  }
  let minX = Number.POSITIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let minZ = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;
  let maxZ = Number.NEGATIVE_INFINITY;
  let liveCount = 0;
  for (let particleIndex = 0; particleIndex < count; particleIndex += 1) {
    const offset = particleIndex * SPH_GPU_PARTICLE_STATE_FLOATS;
    const massKg = finiteNumber(state[offset + 3], 0);
    if (massKg <= 0) continue;
    const x = finiteNumber(state[offset], Number.NaN);
    const y = finiteNumber(state[offset + 1], Number.NaN);
    const z = finiteNumber(state[offset + 2], Number.NaN);
    if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) continue;
    minX = Math.min(minX, x);
    minY = Math.min(minY, y);
    minZ = Math.min(minZ, z);
    maxX = Math.max(maxX, x);
    maxY = Math.max(maxY, y);
    maxZ = Math.max(maxZ, z);
    liveCount += 1;
  }
  if (liveCount <= 0) return null;
  const padding = clampPositive(paddingM, 0);
  const originM = [minX - padding, minY - padding, minZ - padding];
  const boxDimsM = [
    Math.max(maxX - minX + padding * 2, padding || 1e-6),
    Math.max(maxY - minY + padding * 2, padding || 1e-6),
    Math.max(maxZ - minZ + padding * 2, padding || 1e-6)
  ];
  return { originM, boxDimsM, source: 'cpu-state-bounds-fallback' };
}

function resolveReactionParticleBinBounds({ boxDimsM = null, sphParticleState = null, paddingM = 0 } = {}) {
  const explicitDims = vector3From(
    boxDimsM
      ?? sphParticleState?.boxDimsM
      ?? sphParticleState?.boxDims
      ?? sphParticleState?.domainDimsM
      ?? null,
    [0, 0, 0]
  ).map((value) => clampPositive(value, 0));
  if (explicitDims.every((value) => value > 0)) {
    return {
      originM: [0, 0, 0],
      boxDimsM: explicitDims,
      source: boxDimsM ? 'explicit-box-dims' : 'particle-state-box-dims'
    };
  }
  return particleStateBounds(sphParticleState, paddingM) || {
    originM: [0, 0, 0],
    boxDimsM: explicitDims,
    source: 'unavailable'
  };
}

function createReactionParticleBinParamsArray({ particleCount = 0, particleBinGrid = null } = {}) {
  const gridEnabled = particleBinGrid?.enabled === true;
  const gridDims = Array.isArray(particleBinGrid?.gridDims) ? particleBinGrid.gridDims : [0, 0, 0];
  const origin = Array.isArray(particleBinGrid?.originM) ? particleBinGrid.originM : [0, 0, 0];
  const boxDims = Array.isArray(particleBinGrid?.boxDimsM) ? particleBinGrid.boxDimsM : [0, 0, 0];
  const cellSizeM = clampPositive(particleBinGrid?.cellSizeM, 0);
  const buffer = new ArrayBuffer(64);
  const view = new DataView(buffer);
  view.setUint32(0, Math.max(0, Math.round(finiteNumber(particleCount, 0))), true);
  view.setUint32(4, Math.max(0, Math.round(finiteNumber(particleBinGrid?.cellCount, 0))), true);
  view.setUint32(8, Math.max(0, Math.round(finiteNumber(particleBinGrid?.binCapacity, 0))), true);
  view.setUint32(12, Math.max(0, Math.round(finiteNumber(gridDims[0], 0))), true);
  view.setUint32(16, Math.max(0, Math.round(finiteNumber(gridDims[1], 0))), true);
  view.setUint32(20, Math.max(0, Math.round(finiteNumber(gridDims[2], 0))), true);
  view.setUint32(24, gridEnabled ? 1 : 0, true);
  view.setUint32(28, 0, true);
  view.setFloat32(32, finiteNumber(origin[0], 0), true);
  view.setFloat32(36, finiteNumber(origin[1], 0), true);
  view.setFloat32(40, finiteNumber(origin[2], 0), true);
  view.setFloat32(44, cellSizeM, true);
  view.setFloat32(48, cellSizeM > 0 ? 1 / cellSizeM : 0, true);
  view.setFloat32(52, clampPositive(boxDims[0], 0), true);
  view.setFloat32(56, clampPositive(boxDims[1], 0), true);
  view.setFloat32(60, clampPositive(boxDims[2], 0), true);
  return buffer;
}

export function resolveReactionParticleBinGrid({
  boxDimsM = null,
  sphParticleState = null,
  reactionTable = null,
  particleCount = sphParticleState?.particleCount ?? 0,
  binCapacity = DEFAULT_REACTION_PARTICLE_BIN_CAPACITY,
  maxIndexBufferBytes = REACTION_PARTICLE_BIN_INDEX_BUFFER_BUDGET_BYTES
} = {}) {
  const maxContactRadiusM = maxReactionContactRadiusM(reactionTable);
  if (!(maxContactRadiusM > 0)) {
    return {
      status: 'reaction-particle-bin-grid-disabled',
      reason: 'no ready reactions with positive contact radius',
      enabled: false,
      neighborMode: 'all-particle-scan-fallback',
      gridDims: [0, 0, 0],
      boxDimsM: [0, 0, 0],
      originM: [0, 0, 0],
      boundsSource: 'unavailable',
      cellSizeM: 0,
      cellCount: 0,
      binCapacity: 0,
      averageOccupancy: 0,
      estimatedOverflowRisk: false,
      indexBufferByteLength: 0,
      maxContactRadiusM: 0
    };
  }
  const bounds = resolveReactionParticleBinBounds({
    boxDimsM,
    sphParticleState,
    paddingM: maxContactRadiusM
  });
  const dims = bounds.boxDimsM.map((value) => clampPositive(value, 0));
  if (dims.some((value) => value <= 0)) {
    return {
      status: 'reaction-particle-bin-grid-unavailable',
      reason: 'box dimensions unavailable',
      enabled: false,
      neighborMode: 'all-particle-scan-fallback',
      gridDims: [0, 0, 0],
      boxDimsM: dims,
      originM: bounds.originM,
      boundsSource: bounds.source,
      cellSizeM: 0,
      cellCount: 0,
      binCapacity: 0,
      averageOccupancy: 0,
      estimatedOverflowRisk: false,
      indexBufferByteLength: 0,
      maxContactRadiusM
    };
  }
  const requestedCapacity = Math.max(1, Math.round(finiteNumber(binCapacity, DEFAULT_REACTION_PARTICLE_BIN_CAPACITY)));
  const maxDimM = Math.max(...dims);
  const cellSizeM = Math.max(
    maxContactRadiusM,
    maxDimM / REACTION_PARTICLE_BIN_GRID_MAX_AXIS_CELLS,
    1e-6
  );
  const gridDims = dims.map((dim) => Math.max(
    1,
    Math.min(REACTION_PARTICLE_BIN_GRID_MAX_AXIS_CELLS, Math.ceil(dim / cellSizeM))
  ));
  const cellCount = gridDims[0] * gridDims[1] * gridDims[2];
  const normalizedParticleCount = Math.max(0, Math.round(finiteNumber(particleCount, 0)));
  const averageOccupancy = cellCount > 0 ? normalizedParticleCount / cellCount : 0;
  const adaptiveCapacity = Math.max(
    requestedCapacity,
    Math.ceil(averageOccupancy * REACTION_PARTICLE_BIN_CAPACITY_OCCUPANCY_MULTIPLIER)
  );
  const budgetBytes = Math.max(4, Math.round(finiteNumber(maxIndexBufferBytes, REACTION_PARTICLE_BIN_INDEX_BUFFER_BUDGET_BYTES)));
  const maxCapacityByBudget = cellCount > 0
    ? Math.max(1, Math.floor(budgetBytes / (cellCount * Uint32Array.BYTES_PER_ELEMENT)))
    : 0;
  const capacity = Math.max(1, Math.min(adaptiveCapacity, maxCapacityByBudget));
  const estimatedOverflowRisk = normalizedParticleCount > 0
    && averageOccupancy > capacity / REACTION_PARTICLE_BIN_CAPACITY_OCCUPANCY_MULTIPLIER;
  const indexBufferByteLength = cellCount * capacity * Uint32Array.BYTES_PER_ELEMENT;
  if (cellCount <= 0 || cellCount > REACTION_PARTICLE_BIN_GRID_MAX_CELL_COUNT) {
    return {
      status: 'reaction-particle-bin-grid-unavailable',
      reason: 'derived bin grid exceeds bounded cell budget',
      enabled: false,
      neighborMode: 'all-particle-scan-fallback',
      gridDims,
      boxDimsM: dims,
      originM: bounds.originM,
      boundsSource: bounds.source,
      cellSizeM,
      cellCount,
      binCapacity: capacity,
      requestedBinCapacity: requestedCapacity,
      adaptiveBinCapacity: adaptiveCapacity,
      maxBinCapacityByBudget: maxCapacityByBudget,
      averageOccupancy,
      estimatedOverflowRisk,
      indexBufferByteLength,
      maxContactRadiusM
    };
  }
  return {
    status: 'reaction-particle-bin-grid-ready',
    reason: adaptiveCapacity > maxCapacityByBudget
      ? 'adaptive bin capacity capped by index-buffer budget'
      : null,
    enabled: true,
    neighborMode: 'fixed-capacity-particle-bin-grid',
    gridDims,
    boxDimsM: dims,
    originM: bounds.originM,
    boundsSource: bounds.source,
    cellSizeM,
    cellCount,
    binCapacity: capacity,
    requestedBinCapacity: requestedCapacity,
    adaptiveBinCapacity: adaptiveCapacity,
    maxBinCapacityByBudget: maxCapacityByBudget,
    averageOccupancy,
    estimatedOverflowRisk,
    indexBufferByteLength,
    maxContactRadiusM
  };
}

function reactantTermRecord(table, termIndex) {
  if (!table.reactantTermRecords?.length) return null;
  const offset = termIndex * SPH_REACTION_REACTANT_TERM_FLOATS;
  return {
    reactantTermIndex: termIndex,
    reactionIndex: table.reactantTermRecords[offset],
    materialId: table.reactantTermRecords[offset + 1],
    coefficient: table.reactantTermRecords[offset + 2],
    molarMassKgPerMol: table.reactantTermRecords[offset + 3],
    phaseMask: table.reactantTermRecords[offset + 4],
    roleId: table.reactantTermRecords[offset + 5],
    charge: table.reactantTermRecords[offset + 6],
    stoichiometricMoles: table.reactantTermRecords[offset + 7],
    materialKeyHash: table.reactantTermRecords[offset + 8],
    formulaHash: table.reactantTermRecords[offset + 9],
    status: table.reactantTermRecords[offset + 10],
    interfaceFluxKgPerM2S: table.reactantTermRecords[offset + 11]
  };
}

function reactantTermsForReactionTableRecord(table, reactionIndex) {
  const header = reactionHeaderRecord(table, reactionIndex);
  const count = Math.max(0, Math.round(finiteNumber(header.reactantTermCount, 0)));
  const offset = Math.max(0, Math.round(finiteNumber(header.reactantTermOffset, 0)));
  const terms = [];
  for (let index = 0; index < count; index += 1) {
    const term = reactantTermRecord(table, offset + index);
    if (term && Math.round(term.status) === REACTION_TERM_STATUS.ready) terms.push(term);
  }
  return terms;
}

function productTermRecord(table, termIndex) {
  if (!table.productTermRecords?.length) return null;
  const offset = termIndex * SPH_REACTION_PRODUCT_TERM_FLOATS;
  return {
    productTermIndex: termIndex,
    reactionIndex: table.productTermRecords[offset],
    materialId: table.productTermRecords[offset + 1],
    coefficient: table.productTermRecords[offset + 2],
    molarMassKgPerMol: table.productTermRecords[offset + 3],
    massFraction: table.productTermRecords[offset + 4],
    routingId: table.productTermRecords[offset + 5],
    targetPhasePolicyId: table.productTermRecords[offset + 6],
    status: table.productTermRecords[offset + 7],
    formulaHash: table.productTermRecords[offset + 8],
    materialKeyHash: table.productTermRecords[offset + 9],
    phaseMask: table.productTermRecords[offset + 10],
    productPhaseRecordOffset: table.productTermRecords[offset + 11],
    productPhaseRecordCount: table.productTermRecords[offset + 12],
    gasSpeciesId: table.productTermRecords[offset + 13],
    charge: table.productTermRecords[offset + 14],
    // Gauge-consistent heat proxy offset (0 on single-gauge tables).
    heatProxyGaugeJPerKg: table.productTermRecords[offset + 15]
  };
}

function productTermsForReactionTableRecord(table, reactionIndex) {
  const header = reactionHeaderRecord(table, reactionIndex);
  const count = Math.max(0, Math.round(finiteNumber(header.productTermCount, 0)));
  const offset = Math.max(0, Math.round(finiteNumber(header.productTermOffset, 0)));
  const terms = [];
  for (let index = 0; index < count; index += 1) {
    const term = productTermRecord(table, offset + index);
    if (term && Math.round(term.status) === REACTION_TERM_STATUS.ready) terms.push(term);
  }
  if (terms.length) return terms;
  const rx = reactionRecord(table, reactionIndex);
  return [{
    reactionIndex,
    materialId: rx.productMaterialId,
    coefficient: 1,
    molarMassKgPerMol: 0,
    massFraction: 1,
    routingId: REACTION_PRODUCT_ROUTING.condensed,
    status: REACTION_TERM_STATUS.ready
  }];
}

function exactNonNegativeInteger(value) {
  return Number.isInteger(value) && value >= 0;
}

function typedArrayPrefixMatches(combined, offset, source, requiredLength) {
  if (!(combined instanceof Float32Array) || !(source instanceof Float32Array)) {
    return false;
  }
  if (requiredLength < 0 || source.length < requiredLength) return false;
  if (offset < 0 || offset + requiredLength > combined.length) return false;
  for (let index = 0; index < requiredLength; index += 1) {
    if (!Object.is(combined[offset + index], source[index])) return false;
  }
  return true;
}

function reactionTableUsesExtendedStoichiometry(table) {
  return Math.max(0, Math.round(finiteNumber(table?.reactionHeaderCount, 0))) > 0
    || Math.max(0, Math.round(finiteNumber(table?.reactantTermCount, 0))) > 0
    || Math.max(0, Math.round(finiteNumber(table?.productTermCount, 0))) > 0
    || (table?.reactionHeaders instanceof Float32Array && table.reactionHeaders.length > 0)
    || (table?.reactantTermRecords instanceof Float32Array && table.reactantTermRecords.length > 0)
    || (table?.productTermRecords instanceof Float32Array && table.productTermRecords.length > 0);
}

/**
 * Authenticate the exact table prefix consumed by the reaction apply shader.
 * A v1 table with any header/term rows is the extended schema and must never
 * fall back to whole-parent conversion when one of those rows is unavailable.
 * Only a table with no extended rows at all is distinguishable as the legacy
 * whole-particle format.
 */
export function inspectSphReactionStoichiometryContract(
  table,
  { refresh = false } = {}
) {
  assertSphReactionEnergyAuthority(table);
  if (!refresh && table && REACTION_STOICHIOMETRY_DIAGNOSTIC_CACHE.has(table)) {
    return REACTION_STOICHIOMETRY_DIAGNOSTIC_CACHE.get(table);
  }

  const reactionCount = Math.max(
    0,
    Math.round(finiteNumber(table?.reactionCount, 0))
  );
  const extended = reactionTableUsesExtendedStoichiometry(table);
  if (!extended) {
    let readyReactionCount = 0;
    for (let reactionIndex = 0; reactionIndex < reactionCount; reactionIndex += 1) {
      if (Math.round(finiteNumber(
        reactionRecord(table, reactionIndex).status,
        0
      )) === REACTION_STATUS.ready) {
        readyReactionCount += 1;
      }
    }
    const diagnostic = Object.freeze({
      schema: REACTION_STOICHIOMETRY_DIAGNOSTIC_SCHEMA,
      status: 'legacy-whole-particle-schema-admitted',
      tableMode: 'legacy-whole-particle',
      failClosed: false,
      invalidReactionCount: 0,
      readyReactionCount,
      globalReasons: Object.freeze([]),
      reactions: Object.freeze([]),
      residentApplyObservationStatus:
        'legacy-schema-selected-by-absence-of-all-header-and-term-rows'
    });
    if (table && typeof table === 'object') {
      REACTION_STOICHIOMETRY_DIAGNOSTIC_CACHE.set(table, diagnostic);
    }
    return diagnostic;
  }

  const headerCount = finiteNumber(table?.reactionHeaderCount, Number.NaN);
  const reactantTermCount = finiteNumber(table?.reactantTermCount, Number.NaN);
  const productTermCount = finiteNumber(table?.productTermCount, Number.NaN);
  const productPhaseCount = finiteNumber(table?.productPhaseCount, Number.NaN);
  const globalReasons = [];
  if (!exactNonNegativeInteger(headerCount) || headerCount !== reactionCount) {
    globalReasons.push('reaction-header-count-mismatch');
  }
  if (!exactNonNegativeInteger(reactantTermCount)) {
    globalReasons.push('reactant-term-count-invalid');
  }
  if (!exactNonNegativeInteger(productTermCount)) {
    globalReasons.push('product-term-count-invalid');
  }
  if (!exactNonNegativeInteger(productPhaseCount)) {
    globalReasons.push('product-phase-count-invalid');
  }

  const recordFloats = reactionCount * SPH_REACTION_RECORD_FLOATS;
  const productPhaseFloats = exactNonNegativeInteger(productPhaseCount)
    ? productPhaseCount * SPH_REACTION_PRODUCT_PHASE_FLOATS
    : 0;
  const headerFloats = exactNonNegativeInteger(headerCount)
    ? headerCount * SPH_REACTION_HEADER_FLOATS
    : 0;
  const reactantFloats = exactNonNegativeInteger(reactantTermCount)
    ? reactantTermCount * SPH_REACTION_REACTANT_TERM_FLOATS
    : 0;
  const productFloats = exactNonNegativeInteger(productTermCount)
    ? productTermCount * SPH_REACTION_PRODUCT_TERM_FLOATS
    : 0;
  const combined = table?.combinedRecords;
  let combinedOffset = 0;
  const combinedSections = [
    ['reaction-record-prefix-mismatch', table?.records, recordFloats],
    ['product-phase-prefix-mismatch', table?.productPhaseRecords, productPhaseFloats],
    ['reaction-header-prefix-mismatch', table?.reactionHeaders, headerFloats],
    ['reactant-term-prefix-mismatch', table?.reactantTermRecords, reactantFloats],
    ['product-term-prefix-mismatch', table?.productTermRecords, productFloats]
  ];
  for (const [reason, source, requiredLength] of combinedSections) {
    if (!typedArrayPrefixMatches(combined, combinedOffset, source, requiredLength)) {
      globalReasons.push(reason);
    }
    combinedOffset += requiredLength;
  }

  const reactions = [];
  let readyReactionCount = 0;
  let invalidReactionCount = 0;
  for (let reactionIndex = 0; reactionIndex < reactionCount; reactionIndex += 1) {
    const rx = reactionRecord(table, reactionIndex);
    if (Math.round(finiteNumber(rx.status, 0)) !== REACTION_STATUS.ready) {
      reactions.push(Object.freeze({
        reactionIndex,
        status: 'inactive-reaction-record',
        failClosed: false,
        reasons: Object.freeze([])
      }));
      continue;
    }
    readyReactionCount += 1;
    const reasons = [...globalReasons];
    const header = reactionHeaderRecord(table, reactionIndex);
    const headerReactionIndex = finiteNumber(header.reactionIndex, Number.NaN);
    const reactantOffset = finiteNumber(header.reactantTermOffset, Number.NaN);
    const reactantCount = finiteNumber(header.reactantTermCount, Number.NaN);
    const productOffset = finiteNumber(header.productTermOffset, Number.NaN);
    const productCount = finiteNumber(header.productTermCount, Number.NaN);
    if (!exactNonNegativeInteger(headerReactionIndex)
      || headerReactionIndex !== reactionIndex) {
      reasons.push('reaction-header-index-mismatch');
    }
    if (Math.round(finiteNumber(header.status, 0)) !== REACTION_STATUS.ready) {
      reasons.push('reaction-header-not-ready');
    }
    if (!exactNonNegativeInteger(reactantOffset)
      || !exactNonNegativeInteger(reactantCount)
      || reactantCount !== 2
      || reactantOffset + reactantCount > reactantTermCount) {
      reasons.push('binary-reactant-term-range-invalid');
    }
    if (!exactNonNegativeInteger(productOffset)
      || !exactNonNegativeInteger(productCount)
      || productCount < 1
      || productOffset + productCount > productTermCount) {
      reasons.push('product-term-range-invalid');
    }

    const reactantMaterialIds = [];
    if (exactNonNegativeInteger(reactantOffset)
      && exactNonNegativeInteger(reactantCount)
      && exactNonNegativeInteger(reactantTermCount)
      && reactantOffset + reactantCount <= reactantTermCount) {
      for (let local = 0; local < reactantCount; local += 1) {
        const term = reactantTermRecord(table, reactantOffset + local);
        if (!term
          || term.reactionIndex !== reactionIndex
          || Math.round(finiteNumber(term.status, 0)) !== REACTION_TERM_STATUS.ready
          || !(finiteNumber(term.materialId, 0) > 0)
          || !(finiteNumber(term.coefficient, 0) > 0)
          || !(finiteNumber(term.molarMassKgPerMol, 0) > 0)) {
          reasons.push(`reactant-term-${local}-invalid`);
          continue;
        }
        reactantMaterialIds.push(term.materialId);
      }
    }
    const expectedReactantIds = [rx.aMaterialId, rx.bMaterialId]
      .sort((left, right) => left - right);
    const actualReactantIds = [...new Set(reactantMaterialIds)]
      .sort((left, right) => left - right);
    if (actualReactantIds.length !== 2
      || actualReactantIds[0] !== expectedReactantIds[0]
      || actualReactantIds[1] !== expectedReactantIds[1]) {
      reasons.push('reactant-material-coverage-invalid');
    }

    if (exactNonNegativeInteger(productOffset)
      && exactNonNegativeInteger(productCount)
      && exactNonNegativeInteger(productTermCount)
      && productOffset + productCount <= productTermCount) {
      for (let local = 0; local < productCount; local += 1) {
        const term = productTermRecord(table, productOffset + local);
        if (!term
          || term.reactionIndex !== reactionIndex
          || Math.round(finiteNumber(term.status, 0)) !== REACTION_TERM_STATUS.ready
          || !(finiteNumber(term.materialId, 0) > 0)
          || !(finiteNumber(term.coefficient, 0) > 0)
          || !(finiteNumber(term.molarMassKgPerMol, 0) > 0)
          || !(finiteNumber(term.targetPhasePolicyId, 0)
            > GPU_PHASE_IDS.unknown)
          || ![REACTION_PRODUCT_ROUTING.condensed, REACTION_PRODUCT_ROUTING.gas]
            .includes(Math.round(finiteNumber(term.routingId, -1)))) {
          reasons.push(`product-term-${local}-invalid`);
        }
      }
    }

    const distinctReasons = [...new Set(reasons)];
    const failClosed = distinctReasons.length > 0;
    if (failClosed) invalidReactionCount += 1;
    reactions.push(Object.freeze({
      reactionIndex,
      status: failClosed
        ? 'extended-stoichiometry-invalid-fail-closed'
        : 'extended-stoichiometry-ready',
      failClosed,
      reasons: Object.freeze(distinctReasons)
    }));
  }

  const diagnostic = Object.freeze({
    schema: REACTION_STOICHIOMETRY_DIAGNOSTIC_SCHEMA,
    status: invalidReactionCount > 0
      ? 'extended-stoichiometry-invalid-fail-closed'
      : 'extended-stoichiometry-ready',
    tableMode: 'extended-stoichiometric-v1',
    failClosed: invalidReactionCount > 0,
    invalidReactionCount,
    readyReactionCount,
    globalReasons: Object.freeze([...new Set(globalReasons)]),
    reactions: Object.freeze(reactions),
    residentApplyObservationStatus:
      'host-table-and-combined-upload-contract-validated-gpu-term-rejection-count-unobserved'
  });
  if (table && typeof table === 'object') {
    REACTION_STOICHIOMETRY_DIAGNOSTIC_CACHE.set(table, diagnostic);
  }
  return diagnostic;
}

function termMetadataFor(table, kind, term) {
  const list = kind === 'product' ? table.productTermMetadata : table.reactantTermMetadata;
  return (list || []).find((item) => (
    item[`${kind}TermIndex`] === term?.[`${kind}TermIndex`]
    || (item.reactionIndex === term?.reactionIndex && item.materialId === term?.materialId)
  )) || null;
}

function materialLedgerKey(table, term, kind = 'product') {
  const metadata = termMetadataFor(table, kind, term);
  if (metadata?.material) return String(metadata.material);
  return String(Math.round(finiteNumber(term?.materialId, 0)));
}

function updateMassBucket(target, key, massKg) {
  if (!key || !(Math.abs(massKg) > 0)) return;
  target[key] = (target[key] || 0) + massKg;
  if (Math.abs(target[key]) < 1e-12) target[key] = 0;
}

function createReactionLedger() {
  return {
    schema: 'peercompute.ulg.sph-gpu-reaction-ledger.v0',
    status: 'fixed-particle-buffer-stoichiometric-ledger',
    eventCount: 0,
    productMassKgByMaterial: {},
    gasMassKgByMaterial: {},
    visibleProductMassKgByMaterial: {},
    unplacedProductMassKgByMaterial: {},
    heatJ: 0,
    massResidualKg: 0,
    unplacedProductMassKg: 0,
    scientificValidation: false,
    chemistryValidation: false,
    fullPhysicsValidation: false
  };
}

function appendReactionLedgerEvent(ledger, event) {
  ledger.events ??= [];
  ledger.events.push(event);
  ledger.eventCount += 1;
  ledger.heatJ += event.heatJ || 0;
  ledger.massResidualKg += event.massResidualKg || 0;
  ledger.unplacedProductMassKg += event.unplacedProductMassKg || 0;
  for (const product of event.products || []) {
    updateMassBucket(ledger.productMassKgByMaterial, product.material, product.massKg);
    updateMassBucket(ledger.visibleProductMassKgByMaterial, product.material, product.visibleMassKg);
    updateMassBucket(ledger.unplacedProductMassKgByMaterial, product.material, product.unplacedMassKg);
    if (product.routing === 'gas') {
      updateMassBucket(ledger.gasMassKgByMaterial, product.material, product.massKg);
    }
  }
}

function sourceInfoForReaction({
  sphParticleState,
  mlsMpmParticleState,
  index,
  reactantTerms
}) {
  const stateOffset = index * SPH_GPU_PARTICLE_STATE_FLOATS;
  const thermoOffset = index * SPH_GPU_PARTICLE_THERMO_FLOATS;
  const materialId = sphParticleState.thermo[thermoOffset];
  const term = reactantTerms.find((candidate) => candidate.materialId === materialId) || null;
  if (!term) return null;
  const massKg = sphParticleState.state[stateOffset + 3];
  const molarMassKgPerMol = finiteNumber(term.molarMassKgPerMol, 0);
  const coefficient = finiteNumber(term.coefficient, 0);
  if (!(massKg > 0) || !(molarMassKgPerMol > 0) || !(coefficient > 0)) return null;
  const mechanicsOffset = index * MLS_MPM_GPU_PARTICLE_MECHANICS_FLOATS;
  const volumeRatioJ = Number(
    mlsMpmParticleState.mechanics[mechanicsOffset + 18]
  );
  const restVolumeM3 = Number(
    mlsMpmParticleState.mechanics[mechanicsOffset + 19]
  );
  const currentVolumeM3 = volumeRatioJ * restVolumeM3;
  if (
    !(volumeRatioJ > 0)
    || !(restVolumeM3 > 0)
    || !(currentVolumeM3 > 0)
    || !Number.isFinite(currentVolumeM3)
    || Math.round(mlsMpmParticleState.mechanics[mechanicsOffset + 21]) !== 1
    || Math.round(mlsMpmParticleState.mechanics[mechanicsOffset + 27]) !== 1
  ) {
    return null;
  }
  return {
    index,
    term,
    materialId,
    massKg,
    temperatureK: sphParticleState.thermo[thermoOffset + 2],
    restDensityKgPerM3: sphParticleState.thermo[thermoOffset + 3],
    position: [
      sphParticleState.state[stateOffset],
      sphParticleState.state[stateOffset + 1],
      sphParticleState.state[stateOffset + 2]
    ],
    velocity: [
      sphParticleState.state[stateOffset + 4],
      sphParticleState.state[stateOffset + 5],
      sphParticleState.state[stateOffset + 6]
    ],
    currentVolumeM3,
    specificInternalEnergyJPerKg: sphParticleState.state[stateOffset + 7],
    availableMoles: massKg / molarMassKgPerMol,
    limitingExtentMol: massKg / (coefficient * molarMassKgPerMol)
  };
}

function normalizedProductRecords({ table, productTerms, extentMol, consumedMassKg }) {
  const rawProducts = productTerms.map((term) => {
    const coefficient = finiteNumber(term.coefficient, 0);
    const molarMassKgPerMol = finiteNumber(term.molarMassKgPerMol, 0);
    return {
      term,
      material: materialLedgerKey(table, term, 'product'),
      rawMassKg: Math.max(extentMol * coefficient * molarMassKgPerMol, 0),
      routing: Math.round(finiteNumber(term.routingId, 0)) === REACTION_PRODUCT_ROUTING.gas ? 'gas' : 'condensed'
    };
  });
  const rawProductMassKg = rawProducts.reduce((sum, product) => sum + product.rawMassKg, 0);
  const massScale = rawProductMassKg > 0 ? consumedMassKg / rawProductMassKg : 0;
  return {
    rawProductMassKg,
    massScale,
    products: rawProducts.map((product) => ({
      ...product,
      massKg: product.rawMassKg * massScale
    }))
  };
}

function planStoichiometricFixedBufferEvent({
  table,
  reactionIndex,
  sourceIndices,
  sphParticleState,
  mlsMpmParticleState,
  dtSeconds = 0
}) {
  const reactantTerms = reactantTermsForReactionTableRecord(table, reactionIndex);
  const productTerms = productTermsForReactionTableRecord(table, reactionIndex)
    .filter((term) => finiteNumber(term.molarMassKgPerMol, 0) > 0 && finiteNumber(term.coefficient, 0) > 0);
  if (reactantTerms.length < 2 || productTerms.length === 0) return null;
  const sources = sourceIndices.map((index) => sourceInfoForReaction({
    sphParticleState,
    mlsMpmParticleState,
    index,
    reactantTerms
  }));
  if (sources.some((source) => !source || !(source.limitingExtentMol > 0))) return null;
  const physical = sphReactionEnergyEntry(table, reactionIndex);
  if (physical && sourceIndices.some((index) => !sphReactionEnergySourceState(
    table, reactionIndex, sphParticleState, mlsMpmParticleState, index
  ))) return null;
  const extentMol = Math.min(...sources.map((source) => source.limitingExtentMol),
    physical ? sphReactionInterfaceFluxExtentCpu(sources, dtSeconds) : Infinity);
  if (!(extentMol > 0)) return null;
  const consumed = sources.map((source) => {
    const consumedMassKg = physical && extentMol >= source.limitingExtentMol ? source.massKg : Math.min(
      source.massKg,
      extentMol * source.term.coefficient * source.term.molarMassKgPerMol
    );
    return {
      ...source,
      consumedMassKg,
      consumedCurrentVolumeM3:
        source.currentVolumeM3 * consumedMassKg / source.massKg,
      remainingMassKg: Math.max(0, source.massKg - consumedMassKg)
    };
  });
  const consumedMassKg = consumed.reduce((sum, source) => sum + source.consumedMassKg, 0);
  // A positive ledger cannot be backed by a debit that disappears on store.
  if (physical && consumed.some((source) => Math.fround(source.remainingMassKg) >= source.massKg)) return null;
  if (!(consumedMassKg > 0)) return null;
  const { products, rawProductMassKg } = normalizedProductRecords({
    table,
    productTerms,
    extentMol,
    consumedMassKg
  });
  if (!products.length) return null;
  if (physical && products.some((product) => !Number.isFinite(Math.fround(
    product.massKg / product.term.molarMassKgPerMol * 6.02214076e23
  )))) return null;
  const energy = physical ? solveSphReactionProductEnergyCpu(table, reactionIndex, consumed, products, extentMol) : null;
  if (physical && !energy) return null;
  const rx = reactionRecord(table, reactionIndex);
  const consumedMomentum = [0, 0, 0];
  const consumedCenter = [0, 0, 0];
  const consumedTotalEnergyJ = consumed.reduce((sum, source) => {
    let speedSquared = 0;
    for (let axis = 0; axis < 3; axis += 1) {
      consumedMomentum[axis] += source.consumedMassKg * source.velocity[axis];
      consumedCenter[axis] += source.consumedMassKg * source.position[axis];
      speedSquared += source.velocity[axis] * source.velocity[axis];
    }
    return sum + source.consumedMassKg
      * (source.specificInternalEnergyJPerKg + 0.5 * speedSquared);
  }, 0);
  const productVelocity = consumedMomentum.map(
    (momentum) => momentum / consumedMassKg
  );
  const productPosition = consumedCenter.map(
    (moment) => moment / consumedMassKg
  );
  const productSpeedSquared = productVelocity.reduce(
    (sum, velocity) => sum + velocity * velocity,
    0
  );
  const heatJ = -rx.specificEnthalpyJPerKg * consumedMassKg;
  const productSpecificInternalEnergyJPerKg = (
    consumedTotalEnergyJ
    + heatJ
    - 0.5 * consumedMassKg * productSpeedSquared
  ) / consumedMassKg;
  const consumedCurrentVolumeM3 = consumed.reduce(
    (sum, source) => sum + source.consumedCurrentVolumeM3,
    0
  );
  const freeSlots = consumed.filter((source) => {
    if (physical) return source.remainingMassKg === 0;
    const epsilon = Math.max(source.massKg, 1) * 1e-7;
    return source.remainingMassKg <= epsilon;
  }).sort((left, right) => left.index - right.index);
  const visibleByIndex = new Map();
  const productVisibility = products.map((product, index) => ({
    ...product,
    resolved: energy?.states[index] ?? null,
    visibleMassKg: 0,
    unplacedMassKg: product.massKg
  }));
  const visibleProductCandidates = [
    ...productVisibility.filter((product) => product.routing !== 'gas'),
    ...(physical ? productVisibility.filter((product) => product.routing === 'gas') : [])
  ];
  if (productVisibility.length === 1 && visibleProductCandidates.length === 1) {
    for (const source of freeSlots) {
      const massKg = freeSlots.length === 1
        ? consumedMassKg
        : source.consumedMassKg;
      visibleByIndex.set(source.index, {
        kind: 'product',
        productIndex: 0,
        product: productVisibility[0],
        massKg,
        currentVolumeM3:
          consumedCurrentVolumeM3 * massKg / consumedMassKg,
        position: physical ? source.position : productPosition,
        velocity: productVelocity,
        specificInternalEnergyJPerKg: energy?.states[0].specificInternalEnergyJPerKg
          ?? productSpecificInternalEnergyJPerKg + finiteNumber(productVisibility[0].term?.heatProxyGaugeJPerKg, 0)
      });
      productVisibility[0].visibleMassKg += massKg;
      productVisibility[0].unplacedMassKg = Math.max(0, productVisibility[0].unplacedMassKg - massKg);
    }
  } else {
    for (let slot = 0; slot < freeSlots.length && slot < visibleProductCandidates.length; slot += 1) {
      const product = visibleProductCandidates[slot];
      visibleByIndex.set(freeSlots[slot].index, {
        kind: 'product',
        productIndex: slot,
        product,
        massKg: product.massKg,
        currentVolumeM3:
          consumedCurrentVolumeM3 * product.massKg / consumedMassKg,
        position: physical ? freeSlots[slot].position : productPosition,
        velocity: productVelocity,
        specificInternalEnergyJPerKg: product.resolved?.specificInternalEnergyJPerKg
          ?? productSpecificInternalEnergyJPerKg + finiteNumber(product.term?.heatProxyGaugeJPerKg, 0)
      });
      product.visibleMassKg += product.massKg;
      product.unplacedMassKg = 0;
    }
  }
  const outputs = new Map();
  for (const source of consumed) {
    const visible = visibleByIndex.get(source.index);
    if (visible) {
      outputs.set(source.index, visible);
    } else {
      outputs.set(source.index, {
        kind: 'reactant',
        source,
        massKg: source.remainingMassKg,
        consumedMassKg: source.consumedMassKg
      });
    }
  }
  return {
    extentMol,
    consumedMassKg,
    rawProductMassKg,
    heatJ,
    productSpecificInternalEnergyJPerKg,
    energy,
    products: productVisibility,
    consumedCurrentVolumeM3,
    outputs,
    event: {
      schema: 'peercompute.ulg.sph-gpu-reaction-ledger-event.v0',
      reactionIndex,
      extentMol,
      consumedMassKg,
      rawProductMassKg,
      productMassKg: consumedMassKg,
      massResidualKg: rawProductMassKg - consumedMassKg,
      heatJ,
      ...(energy ? { energy: { ...energy, states: undefined } } : {}),
      fixedParticleBuffer: true,
      unplacedProductMassKg: productVisibility.reduce((sum, product) => sum + product.unplacedMassKg, 0),
      reactants: consumed.map((source) => ({
        material: materialLedgerKey(table, source.term, 'reactant'),
        materialId: source.materialId,
        coefficient: source.term.coefficient,
        consumedMassKg: source.consumedMassKg,
        remainingMassKg: source.remainingMassKg
      })),
      products: productVisibility.map((product) => ({
        material: product.material,
        materialId: product.term.materialId,
        coefficient: product.term.coefficient,
        massKg: product.massKg,
        rawMassKg: product.rawMassKg,
        visibleMassKg: product.visibleMassKg,
        unplacedMassKg: product.unplacedMassKg,
        routing: product.routing,
        ...(energy ? {
          specificInternalEnergyJPerKg: product.resolved.specificInternalEnergyJPerKg,
          temperatureK: product.resolved.temperatureK,
          phaseId: product.resolved.phaseId,
          velocity: [...productVelocity],
          position: [...productPosition],
          supportVolumeM3: consumedCurrentVolumeM3 * product.unplacedMassKg / consumedMassKg,
          currentVolumeM3: consumedCurrentVolumeM3 * product.massKg / consumedMassKg
        } : {})
      }))
    }
  };
}

function productPhaseRecord(table, materialId, phaseId, temperatureK) {
  for (let index = 0; index < table.productPhaseCount; index += 1) {
    const offset = index * SPH_REACTION_PRODUCT_PHASE_FLOATS;
    if (table.productPhaseRecords[offset] === materialId && table.productPhaseRecords[offset + 1] === phaseId) {
      return {
        restDensityKgPerM3: table.productPhaseRecords[offset + 2],
        effectiveBulkModulusPa: table.productPhaseRecords[offset + 3],
        shearModulusPa: table.productPhaseRecords[offset + 4],
        lameLambdaPa: table.productPhaseRecords[offset + 5],
        soundSpeedMPerS: table.productPhaseRecords[offset + 7] === 2
          && table.gasConstitutiveSchema === SPH_GAS_CONSTITUTIVE_SCHEMA
          ? evaluateSphGasSoundSpeed(table.gasConstitutiveRecords.subarray(index * 4, index * 4 + 4), temperatureK)
          : table.productPhaseRecords[offset + 6],
        eosModelId: table.productPhaseRecords[offset + 7],
        solidFlag: table.productPhaseRecords[offset + 8],
        status: table.productPhaseRecords[offset + 9]
      };
    }
  }
  return {
    restDensityKgPerM3: 0,
    effectiveBulkModulusPa: 0,
    shearModulusPa: 0,
    lameLambdaPa: 0,
    soundSpeedMPerS: 0,
    eosModelId: 0,
    solidFlag: 0,
    status: PRODUCT_PHASE_STATUS.missingPhase
  };
}

function phaseMaskSatisfied(mask, phaseId) {
  const integerMask = Math.round(finiteNumber(mask, 0));
  if (integerMask === 0) return true;
  const id = Math.round(finiteNumber(phaseId, GPU_PHASE_IDS.unknown));
  return id >= 0 && (integerMask & (1 << id)) !== 0;
}

function writeResolvedThermoRow(thermo, index, materialId, resolved, sourceThermo2) {
  const offset = index * SPH_GPU_PARTICLE_THERMO_FLOATS;
  thermo[offset] = materialId;
  thermo[offset + 1] = resolved.phaseId;
  thermo[offset + 2] = resolved.temperatureK;
  thermo[offset + 3] = resolved.restDensityKgPerM3;
  thermo[offset + 4] = resolved.phaseFractions.solid;
  thermo[offset + 5] = resolved.phaseFractions.liquid;
  thermo[offset + 6] = resolved.phaseFractions.gas;
  thermo[offset + 7] = resolved.phaseFractions.plasma;
  thermo[offset + 8] = sourceThermo2[0];
  thermo[offset + 9] = sourceThermo2[1];
  thermo[offset + 10] = resolved.status;
  thermo[offset + 11] = sourceThermo2[3] ?? 0;
}

function resetMechanicsForProduct(
  mechanics,
  index,
  massKg,
  sourceSupportVolumeM3,
  resolved,
  productMechanics
) {
  const offset = index * MLS_MPM_GPU_PARTICLE_MECHANICS_FLOATS;
  const restDensity = resolved.restDensityKgPerM3 > 0
    ? resolved.restDensityKgPerM3
    : productMechanics.restDensityKgPerM3;
  const restVolumeM3 = restDensity > 0 ? massKg / restDensity : 0;
  // The consumed source support remains useful for validating the reaction
  // and routing resident product events, but it is not deformation authority
  // for a newly created material. Products are born relaxed at their target
  // reference density, as phase-component materialization already is.
  const volumeRatioJ = 1;
  const deformationScale = 1;
  if (
    !(massKg > 0)
    || !(sourceSupportVolumeM3 > 0)
    || !(restVolumeM3 > 0)
    || !Number.isFinite(sourceSupportVolumeM3)
    || !Number.isFinite(productMechanics.soundSpeedMPerS)
    || productMechanics.soundSpeedMPerS < 0
    || Math.round(productMechanics.status) !== 1
  ) {
    return false;
  }
  mechanics.set([
    deformationScale, 0, 0, 0,
    deformationScale, 0, 0, 0,
    deformationScale, 0, 0, 0,
    0, 0, 0, 0,
    0, 0, volumeRatioJ, restVolumeM3,
    productMechanics.solidFlag,
    productMechanics.status,
    productMechanics.effectiveBulkModulusPa,
    productMechanics.shearModulusPa,
    productMechanics.lameLambdaPa,
    productMechanics.soundSpeedMPerS,
    productMechanics.eosModelId,
    productMechanics.status,
    0,
    0,
    0,
    0
  ], offset);
  return true;
}

function updateMechanicsRestVolumeForMass(mechanics, thermo, index, massKg) {
  const mechanicsOffset = index * MLS_MPM_GPU_PARTICLE_MECHANICS_FLOATS;
  const thermoOffset = index * SPH_GPU_PARTICLE_THERMO_FLOATS;
  const restDensity = finiteNumber(thermo[thermoOffset + 3], 0);
  if (restDensity > 0) mechanics[mechanicsOffset + 19] = massKg / restDensity;
}

function findBestProposal(index, sphParticleState, reactionTable) {
  const state = sphParticleState.state;
  const thermo = sphParticleState.thermo;
  const thermoOffset = index * SPH_GPU_PARTICLE_THERMO_FLOATS;
  const stateOffset = index * SPH_GPU_PARTICLE_STATE_FLOATS;
  const materialId = thermo[thermoOffset];
  const phaseId = thermo[thermoOffset + 1];
  const temperatureK = thermo[thermoOffset + 2];
  const x = state[stateOffset];
  const y = state[stateOffset + 1];
  const z = state[stateOffset + 2];
  let bestPartner = -1;
  let bestReaction = -1;
  let bestRole = 0;
  let bestDistance2 = 3.402823e38;

  for (let reactionIndex = 0; reactionIndex < reactionTable.reactionCount; reactionIndex += 1) {
    const rx = reactionRecord(reactionTable, reactionIndex);
    if (Math.round(rx.status) !== REACTION_STATUS.ready) continue;
    let partnerMaterialId = null;
    let partnerPhaseMask = 0;
    let role = 0;
    if (materialId === rx.aMaterialId && phaseMaskSatisfied(rx.phaseMaskA, phaseId)) {
      partnerMaterialId = rx.bMaterialId;
      partnerPhaseMask = rx.phaseMaskB;
      role = 1;
    } else if (materialId === rx.bMaterialId && phaseMaskSatisfied(rx.phaseMaskB, phaseId)) {
      partnerMaterialId = rx.aMaterialId;
      partnerPhaseMask = rx.phaseMaskA;
      role = 2;
    } else {
      continue;
    }
    const radius2 = rx.contactRadiusM * rx.contactRadiusM;
    for (let other = 0; other < sphParticleState.particleCount; other += 1) {
      if (other === index) continue;
      const otherThermoOffset = other * SPH_GPU_PARTICLE_THERMO_FLOATS;
      if (thermo[otherThermoOffset] !== partnerMaterialId) continue;
      if (!phaseMaskSatisfied(partnerPhaseMask, thermo[otherThermoOffset + 1])) continue;
      if (Math.max(temperatureK, thermo[otherThermoOffset + 2]) < rx.activationTemperatureK) continue;
      const otherStateOffset = other * SPH_GPU_PARTICLE_STATE_FLOATS;
      const dx = x - state[otherStateOffset];
      const dy = y - state[otherStateOffset + 1];
      const dz = z - state[otherStateOffset + 2];
      const distance2 = dx * dx + dy * dy + dz * dz;
      if (distance2 > radius2) continue;
      if (distance2 < bestDistance2 || (distance2 === bestDistance2 && (bestPartner < 0 || other < bestPartner))) {
        bestPartner = other;
        bestReaction = reactionIndex;
        bestRole = role;
        bestDistance2 = distance2;
      }
    }
  }
  return [bestPartner, bestReaction, bestRole, bestDistance2];
}

function outputEnvelope({
  backend,
  sphParticleState,
  mlsMpmParticleState,
  reactionTable,
  thermalMaterialTable,
  thermalClosureGraphSet = null,
  thermalClosureGraphBank = null,
  thermalPhaseResponseTable = null,
  thermalResponseGraphUpload = null,
  state,
  thermo,
  mechanics,
  proposals,
  eventCount,
  conversionCount,
  reactionLedger = null,
  reactionStoichiometryDiagnostic =
    inspectSphReactionStoichiometryContract(reactionTable),
  stoichiometryFailClosedPairCount = null,
  reactionSummary = null,
  residentProductMass = createResidentProductMassHandle(reactionSummary),
  stateBuffer = null,
  thermoBuffer = null,
  mechanicsBuffer = null,
  stateBufferByteLength = state.byteLength,
  thermoBufferByteLength = thermo.byteLength,
  mechanicsBufferByteLength = mechanics.byteLength,
  retainedOutputParticleBuffers = false,
  destroyOutputParticleBuffers = null,
  readbackMode = FULL_READBACK_MODE,
  sourceParticlePackMode = null,
  reactionAllocationMode = null,
  reactionProposalNeighborMode = null,
  reactionParticleBinGrid = null,
  reactionParticleBins = null,
  schroederReactionLawQueue = null,
  schroederReactionLawNeighborCandidates = null,
  reactionParticleBinOverflowStatus = null,
  reactionParticleBinOverflowCount = null,
  queueCompletionStatus = null,
  queueCompletionMethod = null,
  scratchBufferCleanupStatus = null,
  canonicalReactionDiscovery = null,
  reactionPlacementSourceFamily = null,
  reactionPlacementPositionEpochFloorReceipt = null,
  reactionPlacementDestinationOwnershipTransferred = false,
  reactionPlacementDestinationReturnScheduled = false,
  automaticDestinationReturnCompletion = null,
  reactionWarmArenaLease = null,
  reactionWarmArena = null,
  gpuTimestampInstrumentation = null,
  readbackTelemetry = createGpuReadbackTelemetry({
    scope: 'sph-reaction-step',
    complete: false,
    unknownSources: ['sph-reaction-step-uninstrumented']
  })
}) {
  const canonicalReactionReceipt = canonicalReactionDiscovery?.admitted === true
    ? canonicalReactionDiscovery.receipt
    : null;
  const canonicalReactionProvenance = canonicalReactionReceipt
    ? Object.freeze({
        schema: 'peercompute.ulg.sph-reaction-canonical-spatial-discovery-provenance.v1',
        status: 'canonical-spatial-reaction-discovery-consumed',
        consumerId: canonicalReactionReceipt.consumerId,
        supportProfileId: canonicalReactionReceipt.supportProfileId,
        generationId: canonicalReactionDiscovery.generationId,
        epochIdentity: canonicalReactionDiscovery.epochIdentity,
        receipt: canonicalReactionReceipt,
        traversalCount: canonicalReactionReceipt.traversalCount,
        proposalBufferOwnership: 'borrowed-canonical-spatial-artifact',
        reactionRecordBufferOwnership: 'borrowed-canonical-spatial-artifact',
        proposalPipelineDispatchCount: 0,
        privateParticleBinDispatchCount: 0,
        privateLookupBuildCount: 0,
        fixedCandidateBuildCount: 0,
        exhaustiveTraversalCount: 0,
        fullReadbackPerformed: readbackMode !== NO_FULL_READBACK_MODE
      })
    : null;
  return {
    schema: ULG_SPH_GPU_REACTION_STEP_SCHEMA,
    backend,
    status: 'reaction-step-executed',
    kernelScope: REACTION_SCOPE,
    sourceSchema: sphParticleState.schema,
    sourceMechanicsSchema: mlsMpmParticleState.schema,
    reactionTableSchema: reactionTable.schema,
    thermalMaterialTableSchema: thermalMaterialTable.schema,
    thermalClosureGraphSetSchema: thermalClosureGraphSet?.schema ?? null,
    thermalClosureGraphBankSchema: thermalClosureGraphBank?.schema ?? null,
    thermalPhaseResponseTableSchema: thermalPhaseResponseTable?.schema ?? null,
    thermalResponseGraphBufferSetSchema: thermalResponseGraphUpload?.schema ?? null,
    thermalResponseGraphBufferMode: thermalResponseGraphUpload
      ? (thermalResponseGraphUpload.borrowed ? 'borrowed-webgpu-upload' : 'temporary-webgpu-upload')
      : null,
    particleCount: sphParticleState.particleCount,
    reactionCount: reactionTable.reactionCount,
    reactionHeaderCount: reactionTable.reactionHeaderCount ?? 0,
    reactantTermCount: reactionTable.reactantTermCount ?? 0,
    productTermCount: reactionTable.productTermCount ?? 0,
    gasProductCount: reactionTable.gasProductCount ?? 0,
    productPhaseCount: reactionTable.productPhaseCount,
    materialCount: thermalMaterialTable.materialCount,
    segmentCount: thermalMaterialTable.segmentCount,
    responseCount: thermalPhaseResponseTable?.responseCount ?? null,
    thermalGraphCount: thermalClosureGraphBank?.graphCount ?? thermalClosureGraphSet?.graphCount ?? null,
    thermalResponseGraphBufferResponseByteLength: thermalResponseGraphUpload?.responseBufferByteLength ?? null,
    thermalResponseGraphBufferSampleByteLength: thermalResponseGraphUpload?.graphSampleBufferByteLength ?? null,
    sourceStep: sphParticleState.step ?? 0,
    step: (sphParticleState.step ?? 0) + 1,
    sourceTime: sphParticleState.time ?? 0,
    time: sphParticleState.time ?? 0,
    stateLayout: [...SPH_GPU_PARTICLE_STATE_ROW_LAYOUT],
    thermoLayout: [...SPH_GPU_PARTICLE_THERMO_ROW_LAYOUT],
    mechanicsLayout: [...MLS_MPM_GPU_PARTICLE_MECHANICS_ROW_LAYOUT],
    reactionRecordLayout: [...SPH_GPU_REACTION_RECORD_ROW_LAYOUT],
    reactionHeaderLayout: [...SPH_GPU_REACTION_HEADER_ROW_LAYOUT],
    reactantTermLayout: [...SPH_GPU_REACTION_REACTANT_TERM_ROW_LAYOUT],
    productTermLayout: [...SPH_GPU_REACTION_PRODUCT_TERM_ROW_LAYOUT],
    gasProductLayout: [...SPH_GPU_REACTION_GAS_PRODUCT_ROW_LAYOUT],
    productPhaseLayout: [...SPH_GPU_REACTION_PRODUCT_PHASE_ROW_LAYOUT],
    stateStrideFloats: SPH_GPU_PARTICLE_STATE_FLOATS,
    thermoStrideFloats: SPH_GPU_PARTICLE_THERMO_FLOATS,
    mechanicsStrideFloats: MLS_MPM_GPU_PARTICLE_MECHANICS_FLOATS,
    state,
    thermo,
    mechanics,
    proposals,
    eventCount,
    conversionCount,
    reactionLedger,
    reactionLedgerStatus: reactionLedger?.status ?? (
      reactionSummary?.compactLedgerAvailable
        ? 'compact-gpu-stoichiometric-ledger-summary'
        : (
      reactionTable.gasProductCount > 0 || reactionTable.productTermCount > sphParticleState.particleCount
        ? 'not-collected-for-this-backend'
        : null
        )
    ),
    reactionStoichiometryDiagnostic: Object.freeze({
      ...reactionStoichiometryDiagnostic,
      residentApplyObservationStatus: backend === 'cpu-reference'
        ? 'cpu-plan-fail-closed-policy-observed'
        : reactionStoichiometryDiagnostic.residentApplyObservationStatus
    }),
    reactionStoichiometryDiagnosticStatus:
      reactionStoichiometryDiagnostic.status,
    reactionStoichiometryTableMode:
      reactionStoichiometryDiagnostic.tableMode,
    reactionStoichiometryInvalidReactionCount:
      reactionStoichiometryDiagnostic.invalidReactionCount,
    stoichiometryFailClosedPairCount,
    reactionSummary,
    reactionSummaryStatus: reactionSummary?.status ?? null,
    residentProductMass,
    residentProductMassSchema: residentProductMass?.schema ?? null,
    residentProductMassStatus: residentProductMass?.status ?? null,
    residentProductMassBufferRetained: residentProductMass?.productEventBufferRetained ?? false,
    residentProductMassBufferByteLength: residentProductMass?.productEventBufferByteLength ?? 0,
    residentProductMassProductEventRowCount: residentProductMass?.productEventRowCount ?? 0,
    residentProductMassUnplacedProductMassKg: residentProductMass?.unplacedProductMassKg ?? null,
    residentProductMassUnplacedGasProductMassKg: residentProductMass?.unplacedGasProductMassKg ?? null,
    residentProductMassConsumePolicy: residentProductMass?.consumeMassPolicy ?? null,
    residentProductMassEosCouplingStatus: residentProductMass?.eosCouplingStatus ?? null,
    stateBuffer,
    thermoBuffer,
    mechanicsBuffer,
    stateBufferByteLength,
    thermoBufferByteLength,
    mechanicsBufferByteLength,
    retainedOutputParticleBuffers,
    destroyOutputParticleBuffers,
    queueCompletionStatus,
    queueCompletionMethod,
    scratchBufferCleanupStatus,
    reactionWarmArenaUsed: Boolean(reactionWarmArenaLease),
    reactionWarmArenaSchema: reactionWarmArena?.schema ?? null,
    reactionWarmArenaCapacityKey: reactionWarmArena?.capacityKey ?? null,
    reactionWarmArenaSlotIndex: reactionWarmArena?.slotIndex ?? null,
    reactionWarmArenaWarmReuse: reactionWarmArenaLease?.warmReuse === true,
    reactionWarmArenaBufferCreationCount:
      reactionWarmArenaLease?.bufferCreationCount ?? 0,
    gpuTimestampInstrumentation,
    readbackMode,
    sourceParticlePackMode,
    reactionAllocationMode,
    reactionProposalNeighborMode,
    canonicalSpatialReactionDiscovery: canonicalReactionDiscovery?.admitted === true,
    canonicalSpatialReactionDiscoveryStatus: canonicalReactionDiscovery?.status ?? null,
    canonicalSpatialReactionDiscoveryGenerationId:
      canonicalReactionDiscovery?.generationId ?? null,
    canonicalSpatialReactionDiscoverySupportProfileId:
      canonicalReactionReceipt?.supportProfileId ?? null,
    canonicalSpatialReactionDiscoveryConsumerId:
      canonicalReactionReceipt?.consumerId ?? null,
    canonicalSpatialReactionDiscoveryEpochIdentity:
      canonicalReactionDiscovery?.epochIdentity ?? null,
    canonicalSpatialReactionDiscoveryReceipt: canonicalReactionReceipt,
    canonicalReactionPlacementSourceFamily:
      reactionPlacementSourceFamily?.ready === true,
    canonicalReactionPlacementSourceFamilyStatus:
      reactionPlacementSourceFamily?.status ?? null,
    canonicalReactionPlacementStageIdentity:
      reactionPlacementSourceFamily?.stageIdentity ?? null,
    canonicalReactionPlacementGenerationId:
      reactionPlacementSourceFamily?.generationId ?? null,
    canonicalReactionPlacementEpochIdentity:
      reactionPlacementSourceFamily?.epochIdentity ?? null,
    canonicalReactionPlacementAncestorGenerationId:
      reactionPlacementSourceFamily?.ancestorPublicGenerationId ?? null,
    canonicalReactionPlacementDirectoryBuildCount:
      reactionPlacementSourceFamily?.directoryBuildCount ?? 0,
    canonicalReactionPlacementPrivateLookupBuildCount:
      reactionPlacementSourceFamily?.privateLookupBuildCount ?? 0,
    reactionPlacementPositionEpochFloorReceipt,
    reactionPlacementDestinationOwnershipTransferred:
      reactionPlacementDestinationOwnershipTransferred === true,
    reactionPlacementDestinationReturnScheduled:
      reactionPlacementDestinationReturnScheduled === true,
    automaticDestinationReturnCompletion,
    canonicalReactionPlacementPositionMutationObserved:
      reactionPlacementPositionEpochFloorReceipt?.positionMutationObserved
        === true,
    canonicalReactionPlacementPositionMayHaveChanged:
      reactionPlacementPositionEpochFloorReceipt?.positionMayHaveChanged
        === true,
    canonicalReactionPlacementPositionEpochAdvanceRequired:
      reactionPlacementPositionEpochFloorReceipt?.positionEpochAdvanceRequired
        === true,
    canonicalReactionPlacementPositionEpochFloor:
      reactionPlacementPositionEpochFloorReceipt?.positionEpochFloor ?? null,
    canonicalSpatialReactionDiscoveryProvenance: canonicalReactionProvenance,
    canonicalSpatialReactionDiscoveryProposalBufferOwnership:
      canonicalReactionProvenance?.proposalBufferOwnership ?? null,
    canonicalSpatialReactionDiscoveryReactionRecordBufferOwnership:
      canonicalReactionProvenance?.reactionRecordBufferOwnership ?? null,
    canonicalSpatialReactionDiscoveryProposalPipelineDispatchCount:
      canonicalReactionProvenance?.proposalPipelineDispatchCount ?? null,
    canonicalSpatialReactionDiscoveryPrivateParticleBinDispatchCount:
      canonicalReactionProvenance?.privateParticleBinDispatchCount ?? null,
    legacyPrivateSpatialBuildCount: canonicalReactionDiscovery?.admitted === true
      ? 0
      : (reactionParticleBins?.enabled === true ? 1 : 0),
    legacyFixedCandidateBuildCount: canonicalReactionDiscovery?.admitted === true
      ? 0
      : (schroederReactionLawNeighborCandidates?.available === true ? 1 : 0),
    legacyExhaustiveTraversalCount: canonicalReactionDiscovery?.admitted === true
      ? 0
      : (reactionParticleBins?.enabled === true ? 0 : 1),
    schroederLawQueueSchema: schroederReactionLawQueue?.sourceSchema ?? null,
    schroederLawQueueSourceStatus: schroederReactionLawQueue?.sourceStatus ?? null,
    schroederLawQueueStatus: schroederReactionLawQueue?.status ?? null,
    schroederLawQueueConsumerStatus: schroederReactionLawQueue?.consumerStatus ?? null,
    schroederLawQueueReason: schroederReactionLawQueue?.reason ?? null,
    schroederLawQueueEnabled: schroederReactionLawQueue?.enabled === true,
    schroederLawQueueActiveNodeCount: schroederReactionLawQueue?.activeNodeCount ?? 0,
    schroederLawQueueStrideFloats: schroederReactionLawQueue?.lawQueueStrideFloats ?? null,
    schroederLawQueueEnabledLawMask: schroederReactionLawQueue?.enabledLawMask ?? null,
    schroederLawQueueReactionMask: schroederReactionLawQueue?.reactionMask ?? null,
    schroederLawQueueReactionScopeStatus: schroederReactionLawQueue?.reactionScopeStatus ?? null,
    schroederLawQueueBufferConsumed: schroederReactionLawQueue?.lawQueueBufferConsumed === true,
    schroederLawNeighborCandidateSchema: schroederReactionLawNeighborCandidates?.sourceSchema ?? null,
    schroederLawNeighborCandidateSourceStatus: schroederReactionLawNeighborCandidates?.sourceStatus ?? null,
    schroederLawNeighborCandidateStatus: schroederReactionLawNeighborCandidates?.status ?? null,
    schroederLawNeighborCandidateConsumerStatus: schroederReactionLawNeighborCandidates?.consumerStatus ?? null,
    schroederLawNeighborCandidateReason: schroederReactionLawNeighborCandidates?.reason ?? null,
    schroederLawNeighborCandidateAvailable: schroederReactionLawNeighborCandidates?.available === true,
    schroederLawNeighborCandidateAuthoritative: schroederReactionLawNeighborCandidates?.authoritative === true,
    schroederLawNeighborCandidateCount: schroederReactionLawNeighborCandidates?.neighborCandidateCount ?? 0,
    schroederLawNeighborCandidateStrideFloats: schroederReactionLawNeighborCandidates?.neighborCandidateStrideFloats ?? null,
    schroederLawNeighborCandidateBudget: schroederReactionLawNeighborCandidates?.candidateBudget ?? null,
    schroederLawNeighborCandidateLawQueueCount: schroederReactionLawNeighborCandidates?.lawQueueCount ?? null,
    schroederLawNeighborCandidateEnabledLawMask: schroederReactionLawNeighborCandidates?.enabledLawMask ?? null,
    schroederLawNeighborCandidateReactionMask: schroederReactionLawNeighborCandidates?.reactionMask ?? null,
    schroederLawNeighborCandidateEnumerationMode: schroederReactionLawNeighborCandidates?.enumerationMode ?? null,
    schroederLawNeighborCandidateTreeTraversalStatus: schroederReactionLawNeighborCandidates?.treeTraversalStatus ?? null,
    schroederLawNeighborCandidateBufferObserved: schroederReactionLawNeighborCandidates?.neighborCandidateBufferObserved === true,
    schroederLawNeighborCandidateBufferConsumed: schroederReactionLawNeighborCandidates?.neighborCandidateBufferConsumed === true,
    reactionParticleBinGridSchema: reactionParticleBins?.schema ?? null,
    reactionParticleBinGridStatus: reactionParticleBins?.status ?? reactionParticleBinGrid?.status ?? null,
    reactionParticleBinGridReason: reactionParticleBins?.reason ?? reactionParticleBinGrid?.reason ?? null,
    reactionParticleBinGridEnabled: reactionParticleBinGrid?.enabled === true,
    reactionParticleBinGridBoundsSource: reactionParticleBinGrid?.boundsSource ?? null,
    reactionParticleBinGridDims: reactionParticleBinGrid?.gridDims ? [...reactionParticleBinGrid.gridDims] : null,
    reactionParticleBinGridCellCount: reactionParticleBinGrid?.cellCount ?? 0,
    reactionParticleBinGridCellSizeM: reactionParticleBinGrid?.cellSizeM ?? 0,
    reactionParticleBinGridBinCapacity: reactionParticleBinGrid?.binCapacity ?? 0,
    reactionParticleBinGridAverageOccupancy: reactionParticleBinGrid?.averageOccupancy ?? 0,
    reactionParticleBinGridEstimatedOverflowRisk: reactionParticleBinGrid?.estimatedOverflowRisk === true,
    reactionParticleBinGridIndexBufferByteLength: reactionParticleBins?.indexBufferByteLength ?? reactionParticleBinGrid?.indexBufferByteLength ?? 0,
    reactionParticleBinGridMaxContactRadiusM: reactionParticleBinGrid?.maxContactRadiusM ?? 0,
    reactionParticleBinOverflowStatus,
    reactionParticleBinOverflowCount,
    reactionParticleBinOverflowMetadataReadbackRequested: reactionParticleBins?.overflowMetadataReadbackRequested === true,
    fullReadbackPerformed: readbackMode !== NO_FULL_READBACK_MODE,
    fullParticleReadbackPerformed: readbackMode !== NO_FULL_READBACK_MODE,
    fullParticleReadbackFree: readbackMode === NO_FULL_READBACK_MODE,
    residentContinuationReady: Boolean(
      readbackMode === NO_FULL_READBACK_MODE
      && retainedOutputParticleBuffers
      && stateBuffer
      && thermoBuffer
      && mechanicsBuffer
    ),
    ...readbackTelemetry,
    scientificValidation: false,
    materialValidation: false,
    chemistryValidation: false,
    phaseChangeValidation: false,
    fullPhysicsValidation: false
  };
}

export function runSphReactionStepCpu({
  sphParticleState,
  mlsMpmParticleState,
  reactionTable,
  thermalMaterialTable,
  thermalClosureGraphSet = null,
  thermalClosureGraphBank = null,
  thermalPhaseResponseTable = null,
  dtSeconds = 0
} = {}) {
  assertReactionInputs({ sphParticleState, mlsMpmParticleState, reactionTable, thermalMaterialTable });
  const reactionStoichiometryDiagnostic =
    inspectSphReactionStoichiometryContract(reactionTable);
  assertOptionalThermalPhaseResponseTable(thermalPhaseResponseTable, reactionTable);
  const { thermalClosureGraphSet: resolvedGraphSet, thermalClosureGraphBank: resolvedGraphBank,
    thermalPhaseResponseTable: resolvedPhaseResponseTable } = resolveThermalResponseGraphArtifacts({
    thermalMaterialTable, thermalClosureGraphSet, thermalClosureGraphBank, thermalPhaseResponseTable,
    requireExactContent: Boolean(reactionTable.energyAuthority)
  });
  const state = new Float32Array(sphParticleState.state);
  const thermo = new Float32Array(sphParticleState.thermo);
  const mechanics = new Float32Array(mlsMpmParticleState.mechanics);
  const proposals = new Float32Array(sphParticleState.particleCount * 4);
  const reactionLedger = createReactionLedger();
  let stoichiometryFailClosedPairCount = 0;
  let conversionCount = 0;

  for (let index = 0; index < sphParticleState.particleCount; index += 1) {
    proposals.set(findBestProposal(index, sphParticleState, reactionTable), index * 4);
  }

  for (let index = 0; index < sphParticleState.particleCount; index += 1) {
    const proposalOffset = index * 4;
    const partner = proposals[proposalOffset];
    const reactionIndex = proposals[proposalOffset + 1];
    if (partner < 0 || reactionIndex < 0) continue;
    const partnerIndex = Math.round(partner);
    if (partnerIndex < 0 || partnerIndex >= sphParticleState.particleCount) continue;
    if (index > partnerIndex) continue;
    const partnerOffset = partnerIndex * 4;
    if (Math.round(proposals[partnerOffset]) !== index || proposals[partnerOffset + 1] !== reactionIndex) continue;
    const stoichiometryReactionDiagnostic =
      reactionStoichiometryDiagnostic.reactions[Math.round(reactionIndex)]
      ?? null;
    if (reactionStoichiometryDiagnostic.tableMode === 'extended-stoichiometric-v1'
      && stoichiometryReactionDiagnostic?.failClosed !== false) {
      stoichiometryFailClosedPairCount += 1;
      continue;
    }
    const rx = reactionRecord(reactionTable, Math.round(reactionIndex));
    const sourceIndices = [index, partnerIndex];
    const fixedBufferPlan = planStoichiometricFixedBufferEvent({
      table: reactionTable,
      reactionIndex: Math.round(reactionIndex),
      sourceIndices,
      sphParticleState,
      mlsMpmParticleState,
      dtSeconds
    });
    if (fixedBufferPlan) {
      const preparedProducts = new Map();
      let fixedBufferPlanReady = true;
      // All products must be admissible before consuming either parent, even
      // when no parent slot is free. An unplaced ledger carries full state.
      if (fixedBufferPlan.energy) {
        fixedBufferPlanReady = fixedBufferPlan.products.every((product) => resetMechanicsForProduct(
          new Float32Array(MLS_MPM_GPU_PARTICLE_MECHANICS_FLOATS), 0, product.massKg,
          fixedBufferPlan.consumedCurrentVolumeM3 * product.massKg / fixedBufferPlan.consumedMassKg,
          product.resolved, productPhaseRecord(reactionTable, product.term.materialId, product.resolved.phaseId, product.resolved.temperatureK)
        ));
      }
      for (const sourceIndex of sourceIndices) {
        const output = fixedBufferPlan.outputs.get(sourceIndex);
        if (!output || output.kind !== 'product') continue;
        const materialId = output.product?.term?.materialId || rx.productMaterialId;
        const nextMass = Math.max(output.massKg, 0);
        const resolved = output.product.resolved ?? resolveThermalStateFromGraphPhaseResponseCpu({
          graphSet: resolvedGraphSet,
          responseTable: resolvedPhaseResponseTable,
          materialId,
          specificInternalEnergyJPerKg: output.specificInternalEnergyJPerKg
        });
        const productMechanics = productPhaseRecord(
          reactionTable,
          materialId,
          resolved.phaseId,
          resolved.temperatureK
        );
        const mechanicsProbe = new Float32Array(
          MLS_MPM_GPU_PARTICLE_MECHANICS_FLOATS
        );
        if (
          !output.position.every(Number.isFinite)
          || !output.velocity.every(Number.isFinite)
          || !Number.isFinite(output.specificInternalEnergyJPerKg)
          || !resetMechanicsForProduct(
            mechanicsProbe,
            0,
            nextMass,
            output.currentVolumeM3,
            resolved,
            productMechanics
          )
        ) {
          fixedBufferPlanReady = false;
          break;
        }
        preparedProducts.set(sourceIndex, {
          materialId,
          nextMass,
          resolved,
          productMechanics
        });
      }
      if (!fixedBufferPlanReady) {
        stoichiometryFailClosedPairCount += 1;
        continue;
      }
      for (const sourceIndex of sourceIndices) {
        const output = fixedBufferPlan.outputs.get(sourceIndex);
        if (!output) continue;
        const stateOffset = sourceIndex * SPH_GPU_PARTICLE_STATE_FLOATS;
        const thermoOffset = sourceIndex * SPH_GPU_PARTICLE_THERMO_FLOATS;
        if (output.kind === 'reactant') {
          state[stateOffset + 3] = Math.max(output.massKg, 0);
          updateMechanicsRestVolumeForMass(mechanics, thermo, sourceIndex, state[stateOffset + 3]);
          if (fixedBufferPlan.energy) {
            const remainingFraction = state[stateOffset + 3] / sphParticleState.state[stateOffset + 3];
            thermo[thermoOffset + 9] *= remainingFraction;
            mechanics[sourceIndex * MLS_MPM_GPU_PARTICLE_MECHANICS_FLOATS + 31] *= remainingFraction;
          }
          continue;
        }
        const prepared = preparedProducts.get(sourceIndex);
        const {
          materialId,
          nextMass,
          resolved,
          productMechanics
        } = prepared;
        const nextU = output.specificInternalEnergyJPerKg;
        state[stateOffset] = output.position[0];
        state[stateOffset + 1] = output.position[1];
        state[stateOffset + 2] = output.position[2];
        state[stateOffset + 3] = nextMass;
        state[stateOffset + 4] = output.velocity[0];
        state[stateOffset + 5] = output.velocity[1];
        state[stateOffset + 6] = output.velocity[2];
        state[stateOffset + 7] = nextU;
        writeResolvedThermoRow(thermo, sourceIndex, materialId, resolved, [
          sphParticleState.thermo[thermoOffset + 8],
          sphParticleState.thermo[thermoOffset + 9],
          sphParticleState.thermo[thermoOffset + 10],
          sphParticleState.thermo[thermoOffset + 11]
        ]);
        resetMechanicsForProduct(
          mechanics,
          sourceIndex,
          nextMass,
          output.currentVolumeM3,
          resolved,
          productMechanics
        );
        if (fixedBufferPlan.energy) {
          mechanics[sourceIndex * MLS_MPM_GPU_PARTICLE_MECHANICS_FLOATS + 31] = nextMass;
          thermo[thermoOffset + 9] = nextMass / output.product.term.molarMassKgPerMol * 6.02214076e23;
        }
        conversionCount += 1;
      }
      appendReactionLedgerEvent(reactionLedger, fixedBufferPlan.event);
      continue;
    }
    // An extended table is never eligible for the legacy whole-parent path.
    // If live source state cannot satisfy its otherwise valid terms, the
    // reaction is a no-op and both parents remain bit-for-bit unchanged.
    if (reactionStoichiometryDiagnostic.tableMode === 'extended-stoichiometric-v1') {
      stoichiometryFailClosedPairCount += 1;
      continue;
    }
    const productTerms = productTermsForReactionTableRecord(reactionTable, Math.round(reactionIndex));
    const sourceMasses = sourceIndices.map((sourceIndex) => {
      const stateOffset = sourceIndex * SPH_GPU_PARTICLE_STATE_FLOATS;
      return sphParticleState.state[stateOffset + 3];
    });
    const totalSourceMass = sourceMasses.reduce((sum, mass) => sum + mass, 0);
    const sourceCurrentVolumes = sourceIndices.map((sourceIndex) => {
      const mechanicsOffset =
        sourceIndex * MLS_MPM_GPU_PARTICLE_MECHANICS_FLOATS;
      return mlsMpmParticleState.mechanics[mechanicsOffset + 18]
        * mlsMpmParticleState.mechanics[mechanicsOffset + 19];
    });
    const totalSourceCurrentVolume = sourceCurrentVolumes.reduce(
      (sum, volume) => sum + volume,
      0
    );
    const legacyPrepared = [];
    let legacyReady = Number.isFinite(totalSourceCurrentVolume)
      && totalSourceCurrentVolume > 0;
    for (let slotIndex = 0; slotIndex < sourceIndices.length; slotIndex += 1) {
      const sourceIndex = sourceIndices[slotIndex];
      const term = productTerms[Math.min(slotIndex, productTerms.length - 1)] || productTerms[0];
      const materialId = term?.materialId || rx.productMaterialId;
      const massFraction = productTerms.length === 1
        ? sourceMasses[slotIndex] / Math.max(totalSourceMass, sourceMasses[slotIndex], 1)
        : finiteNumber(term.massFraction, sourceMasses[slotIndex] / Math.max(totalSourceMass, sourceMasses[slotIndex], 1));
      const stateOffset = sourceIndex * SPH_GPU_PARTICLE_STATE_FLOATS;
      const thermoOffset = sourceIndex * SPH_GPU_PARTICLE_THERMO_FLOATS;
      const nextMass = productTerms.length === 1
        ? sourceMasses[slotIndex]
        : Math.max(totalSourceMass * massFraction, 0);
      const nextCurrentVolume = productTerms.length === 1
        ? sourceCurrentVolumes[slotIndex]
        : totalSourceCurrentVolume * nextMass / Math.max(totalSourceMass, 1e-20);
      const nextU = sphParticleState.state[stateOffset + 7] - rx.specificEnthalpyJPerKg;
      const resolved = resolveThermalStateFromGraphPhaseResponseCpu({
        graphSet: resolvedGraphSet,
        responseTable: resolvedPhaseResponseTable,
        materialId,
        specificInternalEnergyJPerKg: nextU
      });
      const productMechanics = productPhaseRecord(
        reactionTable,
        materialId,
        resolved.phaseId,
        resolved.temperatureK
      );
      const mechanicsProbe = new Float32Array(
        MLS_MPM_GPU_PARTICLE_MECHANICS_FLOATS
      );
      if (!resetMechanicsForProduct(
        mechanicsProbe,
        0,
        nextMass,
        nextCurrentVolume,
        resolved,
        productMechanics
      )) {
        legacyReady = false;
      }
      legacyPrepared.push({
        sourceIndex,
        stateOffset,
        thermoOffset,
        materialId,
        nextMass,
        nextCurrentVolume,
        nextU,
        resolved,
        productMechanics
      });
    }
    if (!legacyReady) {
      stoichiometryFailClosedPairCount += 1;
      continue;
    }
    for (const prepared of legacyPrepared) {
      const {
        sourceIndex,
        stateOffset,
        thermoOffset,
        materialId,
        nextMass,
        nextCurrentVolume,
        nextU,
        resolved,
        productMechanics
      } = prepared;
      state[stateOffset + 3] = nextMass;
      state[stateOffset + 7] = nextU;
      writeResolvedThermoRow(thermo, sourceIndex, materialId, resolved, [
        sphParticleState.thermo[thermoOffset + 8],
        sphParticleState.thermo[thermoOffset + 9],
        sphParticleState.thermo[thermoOffset + 10],
        sphParticleState.thermo[thermoOffset + 11]
      ]);
      resetMechanicsForProduct(
        mechanics,
        sourceIndex,
        nextMass,
        nextCurrentVolume,
        resolved,
        productMechanics
      );
      conversionCount += 1;
    }
  }

  return outputEnvelope({
    backend: 'cpu-reference',
    sphParticleState,
    mlsMpmParticleState,
    reactionTable,
    thermalMaterialTable,
    thermalClosureGraphSet: resolvedGraphSet,
    thermalClosureGraphBank: resolvedGraphBank,
    thermalPhaseResponseTable: resolvedPhaseResponseTable,
    state,
    thermo,
    mechanics,
    proposals,
    conversionCount,
    eventCount: reactionLedger.eventCount || conversionCount / 2,
    reactionLedger: reactionLedger.eventCount > 0 ? reactionLedger : null,
    reactionStoichiometryDiagnostic,
    stoichiometryFailClosedPairCount
  });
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

function resolveSchroederReactionLawQueue(schroederLawQueue = null, { particleCount = 0 } = {}) {
  const base = {
    sourceSchema: schroederLawQueue?.schema ?? null,
    sourceStatus: schroederLawQueue?.status ?? null,
    status: 'schroeder-reaction-law-queue-unavailable',
    consumerStatus: 'schroeder-reaction-law-queue-not-provided',
    reason: schroederLawQueue ? null : 'No Schroeder law queue was provided to the reaction stage',
    enabled: false,
    lawQueueBuffer: null,
    lawQueueBufferConsumed: false,
    activeNodeCount: 0,
    lawQueueStrideFloats: SCHROEDER_REACTION_LAW_QUEUE_FLOATS,
    enabledLawMask: 0,
    reactionMask: SCHROEDER_REACTION_LAW_MASK,
    reactionScopeStatus: schroederLawQueue?.reactionScopeStatus ?? null
  };
  if (!schroederLawQueue) return base;
  const schemaAccepted = schroederLawQueue.schema === ULG_SCHROEDER_LAW_QUEUE_EXECUTION_SCHEMA
    || schroederLawQueue.schema === ULG_SCHROEDER_LAW_QUEUE_SCHEMA;
  if (!schemaAccepted) {
    return {
      ...base,
      status: 'schroeder-reaction-law-queue-rejected',
      consumerStatus: 'schroeder-reaction-law-queue-schema-mismatch',
      reason: 'Schroeder law queue schema is not compatible with the reaction consumer'
    };
  }
  const lawQueueBuffer = schroederLawQueue.lawQueueBuffer
    || schroederLawQueue.queueBuffer
    || schroederLawQueue.buffer
    || null;
  if (!lawQueueBuffer) {
    return {
      ...base,
      status: 'schroeder-reaction-law-queue-rejected',
      consumerStatus: 'schroeder-reaction-law-queue-buffer-missing',
      reason: 'Schroeder law queue did not expose a resident law queue buffer'
    };
  }
  const activeNodeCount = Math.max(0, Math.round(finiteNumber(
    schroederLawQueue.activeNodeCount
      ?? schroederLawQueue.lawQueueRowCount
      ?? schroederLawQueue.queueRowCount
      ?? particleCount,
    particleCount
  )));
  if (activeNodeCount <= 0) {
    return {
      ...base,
      status: 'schroeder-reaction-law-queue-rejected',
      consumerStatus: 'schroeder-reaction-law-queue-empty',
      reason: 'Schroeder law queue has no active rows',
      lawQueueBuffer,
      activeNodeCount
    };
  }
  const lawQueueStrideFloats = Math.max(SCHROEDER_REACTION_LAW_QUEUE_FLOATS, Math.round(finiteNumber(
    schroederLawQueue.lawQueueStrideFloats
      ?? schroederLawQueue.queueStrideFloats
      ?? schroederLawQueue.rowStrideFloats
      ?? SCHROEDER_REACTION_LAW_QUEUE_FLOATS,
    SCHROEDER_REACTION_LAW_QUEUE_FLOATS
  )));
  const enabledLawMask = Math.max(0, Math.round(finiteNumber(
    schroederLawQueue.enabledLawMask
      ?? schroederLawQueue.lawMask
      ?? SCHROEDER_REACTION_LAW_MASK,
    SCHROEDER_REACTION_LAW_MASK
  )));
  if ((enabledLawMask & SCHROEDER_REACTION_LAW_MASK) === 0) {
    return {
      ...base,
      status: 'schroeder-reaction-law-queue-bypassed',
      consumerStatus: 'schroeder-reaction-law-queue-reaction-mask-disabled',
      reason: 'Schroeder law queue is present but reaction law dispatch is disabled',
      lawQueueBuffer,
      activeNodeCount,
      lawQueueStrideFloats,
      enabledLawMask
    };
  }
  return {
    ...base,
    status: 'schroeder-reaction-law-queue-ready',
    consumerStatus: 'schroeder-reaction-law-queue-consumed',
    reason: null,
    enabled: true,
    lawQueueBuffer,
    lawQueueBufferConsumed: true,
    activeNodeCount,
    lawQueueStrideFloats,
    enabledLawMask
  };
}

function createSchroederReactionLawQueueParamsArray(schroederReactionLawQueue) {
  const buffer = new ArrayBuffer(16);
  const view = new DataView(buffer);
  view.setUint32(0, schroederReactionLawQueue?.enabled ? 1 : 0, true);
  view.setUint32(4, Math.max(0, Math.round(finiteNumber(
    schroederReactionLawQueue?.activeNodeCount,
    0
  ))), true);
  view.setUint32(8, Math.max(1, Math.round(finiteNumber(
    schroederReactionLawQueue?.lawQueueStrideFloats,
    SCHROEDER_REACTION_LAW_QUEUE_FLOATS
  ))), true);
  view.setUint32(12, Math.max(0, Math.round(finiteNumber(
    schroederReactionLawQueue?.reactionMask,
    SCHROEDER_REACTION_LAW_MASK
  ))), true);
  return buffer;
}

function createSchroederReactionLawNeighborCandidateParamsArray(schroederReactionLawNeighborCandidates) {
  const buffer = new ArrayBuffer(32);
  const view = new DataView(buffer);
  view.setUint32(0, schroederReactionLawNeighborCandidates?.neighborCandidateBufferConsumed ? 1 : 0, true);
  view.setUint32(4, Math.max(0, Math.round(finiteNumber(
    schroederReactionLawNeighborCandidates?.neighborCandidateCount,
    0
  ))), true);
  view.setUint32(8, Math.max(1, Math.round(finiteNumber(
    schroederReactionLawNeighborCandidates?.neighborCandidateStrideFloats,
    SCHROEDER_REACTION_LAW_NEIGHBOR_CANDIDATE_FLOATS
  ))), true);
  view.setUint32(12, Math.max(1, Math.round(finiteNumber(
    schroederReactionLawNeighborCandidates?.candidateBudget,
    1
  ))), true);
  view.setUint32(16, Math.max(0, Math.round(finiteNumber(
    schroederReactionLawNeighborCandidates?.reactionMask,
    SCHROEDER_REACTION_LAW_MASK
  ))), true);
  view.setUint32(20, Math.max(0, Math.round(finiteNumber(
    schroederReactionLawNeighborCandidates?.sourceCandidateSpanCount,
    0
  ))), true);
  view.setUint32(24, Math.max(1, Math.round(finiteNumber(
    schroederReactionLawNeighborCandidates?.sourceCandidateSpanStrideFloats,
    SCHROEDER_REACTION_LAW_NEIGHBOR_SOURCE_SPAN_FLOATS
  ))), true);
  view.setUint32(28, schroederReactionLawNeighborCandidates?.sourceCandidateSpanBufferConsumed ? 1 : 0, true);
  return buffer;
}

function resolveSchroederReactionLawNeighborCandidates(schroederLawNeighborCandidates = null) {
  const base = {
    sourceSchema: schroederLawNeighborCandidates?.schema ?? null,
    sourceStatus: schroederLawNeighborCandidates?.status ?? null,
    status: 'schroeder-reaction-law-neighbor-candidates-unavailable',
    consumerStatus: 'schroeder-reaction-law-neighbor-candidates-not-provided',
    reason: schroederLawNeighborCandidates
      ? null
      : 'No Schroeder law-neighbor candidate rows were provided to the reaction stage',
    available: false,
    authoritative: false,
    neighborCandidateBuffer: null,
    neighborCandidateBufferObserved: false,
    neighborCandidateBufferConsumed: false,
    neighborCandidateCount: 0,
    neighborCandidateStrideFloats: SCHROEDER_REACTION_LAW_NEIGHBOR_CANDIDATE_FLOATS,
    sourceCandidateSpanBuffer: null,
    sourceCandidateSpanBufferObserved: false,
    sourceCandidateSpanBufferConsumed: false,
    sourceCandidateSpanCount: 0,
    sourceCandidateSpanStrideFloats: SCHROEDER_REACTION_LAW_NEIGHBOR_SOURCE_SPAN_FLOATS,
    candidateBudget: 0,
    lawQueueCount: 0,
    enabledLawMask: 0,
    reactionMask: SCHROEDER_REACTION_LAW_MASK,
    enumerationMode: schroederLawNeighborCandidates?.enumerationMode ?? null,
    treeTraversalStatus: schroederLawNeighborCandidates?.treeTraversalStatus ?? null
  };
  if (!schroederLawNeighborCandidates) return base;
  const schemaAccepted = schroederLawNeighborCandidates.schema === ULG_SCHROEDER_LAW_NEIGHBOR_CANDIDATE_EXECUTION_SCHEMA
    || schroederLawNeighborCandidates.schema === ULG_SCHROEDER_LAW_NEIGHBOR_CANDIDATE_SCHEMA;
  if (!schemaAccepted) {
    return {
      ...base,
      status: 'schroeder-reaction-law-neighbor-candidates-rejected',
      consumerStatus: 'schroeder-reaction-law-neighbor-candidates-schema-mismatch',
      reason: 'Schroeder law-neighbor candidate schema is not compatible with the reaction consumer'
    };
  }
  const neighborCandidateBuffer = schroederLawNeighborCandidates.neighborCandidateBuffer
    || schroederLawNeighborCandidates.candidateBuffer
    || schroederLawNeighborCandidates.buffer
    || null;
  const sourceCandidateSpanBuffer = schroederLawNeighborCandidates.sourceCandidateSpanBuffer
    || schroederLawNeighborCandidates.sourceSpanBuffer
    || schroederLawNeighborCandidates.candidateSpanBuffer
    || null;
  if (!neighborCandidateBuffer) {
    return {
      ...base,
      status: 'schroeder-reaction-law-neighbor-candidates-rejected',
      consumerStatus: 'schroeder-reaction-law-neighbor-candidates-buffer-missing',
      reason: 'Schroeder law-neighbor candidates did not expose a resident candidate buffer'
    };
  }
  const neighborCandidateCount = Math.max(0, Math.round(finiteNumber(
    schroederLawNeighborCandidates.neighborCandidateCount
      ?? schroederLawNeighborCandidates.candidateCount
      ?? schroederLawNeighborCandidates.rowCount,
    0
  )));
  if (neighborCandidateCount <= 0) {
    return {
      ...base,
      status: 'schroeder-reaction-law-neighbor-candidates-rejected',
      consumerStatus: 'schroeder-reaction-law-neighbor-candidates-empty',
      reason: 'Schroeder law-neighbor candidates have no rows',
      neighborCandidateBuffer
    };
  }
  const neighborCandidateStrideFloats = Math.max(
    SCHROEDER_REACTION_LAW_NEIGHBOR_CANDIDATE_FLOATS,
    Math.round(finiteNumber(
      schroederLawNeighborCandidates.neighborCandidateStrideFloats
        ?? schroederLawNeighborCandidates.candidateStrideFloats
        ?? schroederLawNeighborCandidates.rowStrideFloats,
      SCHROEDER_REACTION_LAW_NEIGHBOR_CANDIDATE_FLOATS
    ))
  );
  const enabledLawMask = Math.max(0, Math.round(finiteNumber(
    schroederLawNeighborCandidates.enabledLawMask
      ?? schroederLawNeighborCandidates.lawMask
      ?? SCHROEDER_REACTION_LAW_MASK,
    SCHROEDER_REACTION_LAW_MASK
  )));
  if ((enabledLawMask & SCHROEDER_REACTION_LAW_MASK) === 0) {
    return {
      ...base,
      status: 'schroeder-reaction-law-neighbor-candidates-bypassed',
      consumerStatus: 'schroeder-reaction-law-neighbor-candidates-reaction-mask-disabled',
      reason: 'Schroeder law-neighbor candidates are present but reaction law dispatch is disabled',
      neighborCandidateBuffer,
      neighborCandidateCount,
      neighborCandidateStrideFloats,
      enabledLawMask
    };
  }
  const traversalBacked = String(schroederLawNeighborCandidates.enumerationMode || '').includes('active-node')
    || String(schroederLawNeighborCandidates.treeTraversalStatus || '').includes('active-node');
  const sourceCandidateSpanCount = Math.max(0, Math.round(finiteNumber(
    schroederLawNeighborCandidates.sourceCandidateSpanCount
      ?? schroederLawNeighborCandidates.sourceSpanCount
      ?? schroederLawNeighborCandidates.particleCount,
    0
  )));
  const sourceCandidateSpanStrideFloats = Math.max(
    SCHROEDER_REACTION_LAW_NEIGHBOR_SOURCE_SPAN_FLOATS,
    Math.round(finiteNumber(
      schroederLawNeighborCandidates.sourceCandidateSpanStrideFloats
        ?? schroederLawNeighborCandidates.sourceSpanStrideFloats,
      SCHROEDER_REACTION_LAW_NEIGHBOR_SOURCE_SPAN_FLOATS
    ))
  );
  const sourceCandidateSpanAvailable = Boolean(sourceCandidateSpanBuffer && sourceCandidateSpanCount > 0);
  return {
    ...base,
    status: 'schroeder-reaction-law-neighbor-candidates-ready',
    consumerStatus: traversalBacked
      ? 'schroeder-reaction-law-neighbor-candidates-consumed-authoritative'
      : 'schroeder-reaction-law-neighbor-candidates-observed-not-authoritative',
    reason: traversalBacked
      ? 'Traversal-backed law-neighbor candidate rows are consumed as direct reaction proposal input'
      : 'Bounded law-neighbor candidate rows are validated but not authoritative until SS active-node/tree traversal replaces the source-window enumerator',
    available: true,
    authoritative: traversalBacked,
    neighborCandidateBuffer,
    neighborCandidateBufferObserved: true,
    neighborCandidateBufferConsumed: traversalBacked,
    neighborCandidateCount,
    neighborCandidateStrideFloats,
    sourceCandidateSpanBuffer,
    sourceCandidateSpanBufferObserved: sourceCandidateSpanAvailable,
    sourceCandidateSpanBufferConsumed: traversalBacked && sourceCandidateSpanAvailable,
    sourceCandidateSpanCount,
    sourceCandidateSpanStrideFloats,
    candidateBudget: Math.max(0, Math.round(finiteNumber(schroederLawNeighborCandidates.candidateBudget, 0))),
    lawQueueCount: Math.max(0, Math.round(finiteNumber(schroederLawNeighborCandidates.lawQueueCount, 0))),
    enabledLawMask
  };
}

function createReactionParticleBinBuffers({
  device,
  sphParticleState,
  reactionTable,
  boxDimsM = null,
  binCapacity = DEFAULT_REACTION_PARTICLE_BIN_CAPACITY,
  readbackMetadata = false
} = {}) {
  const particleBinGrid = resolveReactionParticleBinGrid({
    boxDimsM,
    sphParticleState,
    reactionTable,
    particleCount: sphParticleState?.particleCount ?? 0,
    binCapacity
  });
  const disabled = particleBinGrid.enabled !== true;
  const cellCount = disabled ? 1 : Math.max(1, Math.round(finiteNumber(particleBinGrid.cellCount, 0)));
  const capacity = disabled ? 1 : Math.max(1, Math.round(finiteNumber(particleBinGrid.binCapacity, DEFAULT_REACTION_PARTICLE_BIN_CAPACITY)));
  const countsBuffer = writeStorageBuffer(
    device,
    disabled ? 'ulg-sph-reaction-particle-bin-counts-disabled' : 'ulg-sph-reaction-particle-bin-counts',
    new Uint32Array(cellCount)
  );
  const indices = new Uint32Array(cellCount * capacity);
  indices.fill(0xffffffff);
  const indicesBuffer = writeStorageBuffer(
    device,
    disabled ? 'ulg-sph-reaction-particle-bin-indices-disabled' : 'ulg-sph-reaction-particle-bin-indices',
    indices
  );
  const metadataBuffer = writeStorageBuffer(
    device,
    disabled ? 'ulg-sph-reaction-particle-bin-metadata-disabled' : 'ulg-sph-reaction-particle-bin-metadata',
    new Uint32Array(4),
    GPU_BUFFER_USAGE.COPY_SRC
  );
  const metadataReadbackBuffer = readbackMetadata === true && !disabled
    ? device.createBuffer({
        label: 'ulg-sph-reaction-particle-bin-metadata-readback',
        size: 16,
        usage: GPU_BUFFER_USAGE.MAP_READ | GPU_BUFFER_USAGE.COPY_DST
      })
    : null;
  const paramsBuffer = device.createBuffer({
    label: disabled ? 'ulg-sph-reaction-particle-bin-params-disabled' : 'ulg-sph-reaction-particle-bin-params',
    size: 64,
    usage: GPU_BUFFER_USAGE.UNIFORM | GPU_BUFFER_USAGE.COPY_DST
  });
  device.queue.writeBuffer(paramsBuffer, 0, createReactionParticleBinParamsArray({
    particleCount: sphParticleState?.particleCount ?? 0,
    particleBinGrid
  }));
  return {
    schema: 'peercompute.ulg.sph-reaction-particle-bin-grid.v0',
    status: disabled ? particleBinGrid.status : 'reaction-particle-bin-grid-prepared',
    reason: particleBinGrid.reason ?? null,
    enabled: !disabled,
    neighborMode: particleBinGrid.neighborMode,
    particleBinGrid,
    countsBuffer,
    indicesBuffer,
    metadataBuffer,
    metadataReadbackBuffer,
    paramsBuffer,
    cellCount: disabled ? 0 : particleBinGrid.cellCount,
    binCapacity: disabled ? 0 : particleBinGrid.binCapacity,
    averageOccupancy: particleBinGrid.averageOccupancy || 0,
    estimatedOverflowRisk: particleBinGrid.estimatedOverflowRisk === true,
    indexBufferByteLength: disabled ? 0 : indices.byteLength,
    overflowMetadataStatus: metadataReadbackBuffer
      ? 'particle-bin-overflow-readback-requested'
      : (disabled ? null : 'particle-bin-overflow-metadata-unread'),
    overflowMetadataReadbackRequested: metadataReadbackBuffer != null,
    cleanupBuffers: [countsBuffer, indicesBuffer, metadataBuffer, metadataReadbackBuffer, paramsBuffer].filter(Boolean)
  };
}

function canonicalReactionParticleBinBypass(proposal) {
  return {
    schema: 'peercompute.ulg.sph-reaction-particle-bin-grid.v0',
    status: 'reaction-particle-bin-grid-bypassed-canonical-spatial-discovery',
    reason: 'immutable ss-spatial-epoch.v1 discovery proposals replace private reaction bins',
    enabled: false,
    neighborMode: 'canonical-spatial-reaction-discovery-proposals',
    particleBinGrid: {
      status: 'reaction-particle-bin-grid-bypassed-canonical-spatial-discovery',
      enabled: false,
      neighborMode: 'canonical-spatial-reaction-discovery-proposals',
      particleCount: proposal?.particleCount ?? 0,
      binCapacity: 0,
      cellCount: 0
    },
    countsBuffer: null,
    indicesBuffer: null,
    metadataBuffer: null,
    metadataReadbackBuffer: null,
    paramsBuffer: null,
    cellCount: 0,
    binCapacity: 0,
    averageOccupancy: 0,
    estimatedOverflowRisk: false,
    indexBufferByteLength: 0,
    overflowMetadataStatus: 'not-applicable-canonical-spatial-discovery',
    overflowMetadataReadbackRequested: false,
    cleanupBuffers: []
  };
}

function packReactionParticleRecords(sphParticleState, mlsMpmParticleState) {
  const packed = new Float32Array(sphParticleState.particleCount * SPH_REACTION_PACKED_PARTICLE_FLOATS);
  for (let index = 0; index < sphParticleState.particleCount; index += 1) {
    const out = index * SPH_REACTION_PACKED_PARTICLE_FLOATS;
    packed.set(
      sphParticleState.state.slice(
        index * SPH_GPU_PARTICLE_STATE_FLOATS,
        index * SPH_GPU_PARTICLE_STATE_FLOATS + SPH_GPU_PARTICLE_STATE_FLOATS
      ),
      out
    );
    packed.set(
      sphParticleState.thermo.slice(
        index * SPH_GPU_PARTICLE_THERMO_FLOATS,
        index * SPH_GPU_PARTICLE_THERMO_FLOATS + SPH_GPU_PARTICLE_THERMO_FLOATS
      ),
      out + SPH_GPU_PARTICLE_STATE_FLOATS
    );
    packed.set(
      mlsMpmParticleState.mechanics.slice(
        index * MLS_MPM_GPU_PARTICLE_MECHANICS_FLOATS,
        index * MLS_MPM_GPU_PARTICLE_MECHANICS_FLOATS + MLS_MPM_GPU_PARTICLE_MECHANICS_FLOATS
      ),
      out + SPH_GPU_PARTICLE_STATE_FLOATS + SPH_GPU_PARTICLE_THERMO_FLOATS
    );
  }
  return packed;
}

// The ReactionParams uniform size, as a same-file literal for the ABI test;
// it must equal the shared contract in sphReactionPhaseLineage.js.
const REACTION_PARAMS_BYTES = 64;
if (REACTION_PARAMS_BYTES !== SPH_REACTION_PARAMS_BYTES) {
  throw new Error('ReactionParams uniform size drifted from sphReactionPhaseLineage.js');
}

function createParamsArray({
  particleCount,
  reactionCount,
  productPhaseCount,
  reactantTermCount,
  productTermCount,
  gasProductCount,
  materialCount,
  segmentCount,
  resetMechanics,
  reactionTableMode = 0,
  gasConstitutiveOffsetVec4 = 0,
  dtSeconds = 0,
  phaseLineageCapacity = 0
}) {
  const buffer = new ArrayBuffer(REACTION_PARAMS_BYTES);
  const view = new DataView(buffer);
  view.setUint32(0, particleCount, true);
  view.setUint32(4, reactionCount, true);
  view.setUint32(8, productPhaseCount, true);
  view.setUint32(12, materialCount, true);
  view.setUint32(16, segmentCount, true);
  view.setUint32(20, resetMechanics ? 1 : 0, true);
  view.setUint32(24, reactantTermCount, true);
  view.setUint32(28, productTermCount, true);
  view.setUint32(32, gasProductCount, true);
  // Interface-flux extent law substep duration (f32 in the _pad0 lane);
  // 0 keeps the legacy availability-only extent bound.
  view.setFloat32(36, Number.isFinite(dtSeconds) && dtSeconds > 0 ? dtSeconds : 0, true);
  view.setUint32(40, reactionTableMode === 1 ? 1 : 0, true);
  view.setUint32(44, gasConstitutiveOffsetVec4, true);
  view.setUint32(48, phaseLineageCapacity >>> 0, true);
  return buffer;
}

async function readBuffer(device, sourceBuffer, byteLength, label) {
  const readback = device.createBuffer({
    label,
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

// The reaction program is intentionally material- and scenario-agnostic.
// Chemistry lives in the resident reaction/closure tables; these descriptors
// are the fixed algorithm passes that consume those tables.  The live encode
// path and worker-lane prewarm both use this one descriptor factory so a warm
// cache entry can never drift from the pipeline requested after a dynamic-law
// envelope transition.
export function sphReactionStepPipelineDescriptors({ sharedAllocation = false } = {}) {
  const code = sharedAllocation ? createSphReactionStepWgsl({ sharedAllocation }) : sphReactionStepWgsl;
  const packBindings = [
    computeBufferBinding(1, 'read-only-storage'),
    computeBufferBinding(4, 'read-only-storage'),
    computeBufferBinding(11, 'uniform'),
    computeBufferBinding(14, 'storage'),
    computeBufferBinding(15, 'read-only-storage')
  ];
  const reactionBindings = [
    computeBufferBinding(0, 'read-only-storage'),
    computeBufferBinding(3, 'read-only-storage'),
    computeBufferBinding(7, 'storage'),
    computeBufferBinding(11, 'uniform'),
    computeBufferBinding(16, 'storage'),
    computeBufferBinding(17, 'storage'),
    computeBufferBinding(19, 'uniform'),
    computeBufferBinding(20, 'read-only-storage'),
    computeBufferBinding(21, 'uniform'),
    computeBufferBinding(22, 'read-only-storage'),
    computeBufferBinding(23, 'uniform'),
    computeBufferBinding(24, 'read-only-storage')
  ];
  const reactionParticleBinBindings = [
    computeBufferBinding(0, 'read-only-storage'),
    computeBufferBinding(11, 'uniform'),
    computeBufferBinding(16, 'storage'),
    computeBufferBinding(17, 'storage'),
    computeBufferBinding(18, 'storage'),
    computeBufferBinding(19, 'uniform')
  ];
  const reactionResolveBindings = [
    computeBufferBinding(0, 'read-only-storage'),
    computeBufferBinding(3, 'read-only-storage'),
    computeBufferBinding(5, 'read-only-storage'),
    computeBufferBinding(6, 'read-only-storage'),
    computeBufferBinding(7, 'storage'),
    computeBufferBinding(8, 'storage'),
    computeBufferBinding(11, 'uniform'),
    computeBufferBinding(12, 'read-only-storage'),
    computeBufferBinding(13, 'read-only-storage'),
    ...(sharedAllocation ? [computeBufferBinding(25, 'storage')] : [])
  ];
  const unpackBindings = [
    computeBufferBinding(2, 'storage'),
    computeBufferBinding(8, 'storage'),
    computeBufferBinding(9, 'storage'),
    computeBufferBinding(10, 'storage'),
    computeBufferBinding(11, 'uniform')
  ];
  return Object.freeze({
    schema: 'peercompute.ulg.sph-reaction-step-pipeline-descriptors.v0',
    ...(sharedAllocation ? {
      initializePairs: Object.freeze({ cacheKey: 'ulg-sph-reaction-paired-v2',
        label: 'ulg-sph-reaction-initialize-pairs', code, entryPoint: 'initialize_pairs',
        bindings: [computeBufferBinding(0, 'read-only-storage'), computeBufferBinding(8, 'storage'),
          computeBufferBinding(11, 'uniform'), computeBufferBinding(25, 'storage')] }),
      allocatePairs: Object.freeze({ cacheKey: 'ulg-sph-reaction-paired-v2',
        label: 'ulg-sph-reaction-allocate-pairs', code, entryPoint: 'allocate_pairs', bindings: reactionResolveBindings })
    } : {}),
    pack: Object.freeze({
      cacheKey: sharedAllocation ? 'ulg-sph-reaction-step-paired-v2' : 'ulg-sph-reaction-step',
      label: 'ulg-sph-reaction-pack-source',
      code,
      entryPoint: 'pack_source',
      bindings: packBindings
    }),
    particleBins: Object.freeze({
      cacheKey: sharedAllocation ? 'ulg-sph-reaction-step-paired-v2' : 'ulg-sph-reaction-step',
      label: 'ulg-sph-reaction-particle-bins',
      code,
      entryPoint: 'bin_particles',
      bindings: reactionParticleBinBindings
    }),
    propose: Object.freeze({
      cacheKey: sharedAllocation ? 'ulg-sph-reaction-step-paired-v2' : 'ulg-sph-reaction-step',
      label: 'ulg-sph-reaction-propose',
      code,
      entryPoint: 'propose',
      bindings: reactionBindings
    }),
    resolve: Object.freeze({
      cacheKey: sharedAllocation ? 'ulg-sph-reaction-step-paired-v2' : 'ulg-sph-reaction-step',
      label: 'ulg-sph-reaction-resolve',
      code,
      entryPoint: 'resolve',
      bindings: reactionResolveBindings
    }),
    unpack: Object.freeze({
      cacheKey: sharedAllocation ? 'ulg-sph-reaction-step-paired-v2' : 'ulg-sph-reaction-step',
      label: 'ulg-sph-reaction-unpack',
      code,
      entryPoint: 'unpack',
      bindings: unpackBindings
    })
  });
}

export function enumerateSphReactionStepPrewarmPipelineDescriptors() {
  return [false, true].flatMap(sharedAllocation => {
    const table = sphReactionStepPipelineDescriptors({ sharedAllocation });
    return [table.pack, table.particleBins, table.propose,
      table.initializePairs, table.allocatePairs, table.resolve, table.unpack].filter(Boolean);
  });
}

const reactionPairAllocations = new WeakMap();
/** Only the genuine reaction producer issues this short-lived summary read. */
export function resolveSphReactionPairAllocationCapture(token, expected) {
  const record = reactionPairAllocations.get(token);
  if (!record) throw new TypeError('Reaction pair allocation requires its original producer token');
  if (!record.live()) throw new TypeError('Reaction pair allocation producer has retired');
  const changed = Object.entries(record.expected).filter(([key, value]) => expected[key] !== value).map(([key]) => key);
  if (changed.length) throw new TypeError('Reaction pair allocation changed its summary tuple: ' + changed.join(', '));
  return record.buffer;
}

const reactionSourceCaptures = new WeakMap();
const reactionLedgerTables = new WeakMap();

// The ledger reaction consumes the genuine captured thermal output and its
// energy record, with the heat-proxy table (user, 2026-11-13).
function validateReactionLedgerInput({ exactLedger, sourceStateBuffer, sourceThermoBuffer,
  postMechanicsSourceCapture, reactionTable }) {
  const seal = exactLedger?.thermalSeal;
  if (!postMechanicsSourceCapture || !seal?.exactEnergy || typeof seal.validate !== 'function'
      || !exactLedger.sourceRead?.read || reactionTable?.energyAuthority) {
    throw new TypeError('Ledger reaction requires a captured thermal energy record and the heat-proxy table');
  }
  seal.validate();
  if (seal.output?.stateBuffer !== sourceStateBuffer || seal.output?.thermoBuffer !== sourceThermoBuffer) {
    throw new TypeError('Ledger reaction input differs from its genuine thermal output');
  }
}

function compiledReactionLedgerTable(reactionTable) {
  let compiled = reactionLedgerTables.get(reactionTable);
  if (!compiled) { compiled = compileSphExactReactionLedgerTable(reactionTable); reactionLedgerTables.set(reactionTable, compiled); }
  return compiled;
}
export function resolveSphReactionSourceCapture(result, token) {
  const seal = reactionSourceCaptures.get(token);
  if (!seal || seal.result !== result) throw new Error('Unknown reaction source capture');
  seal.validate();
  return seal;
}

// The captured production branch uses the original placement/summary owners.
// Only the carrier range can become particle inventory; residual rows remain
// in the independently owned exact history and cannot be counted twice.
async function runCapturedExactReactionStep({ selection, expected, mlsMpmParticleState,
  postMechanicsSourceCapture: token, boxDimsM, gpuTimestampRecorder,
  requestQueueOrderedCleanupClaim }) {
  if (reactionSourceCaptures.has(token)) throw new Error('Reaction source capture cannot replay');
  reactionSourceCaptures.set(token, null);
  const { device, sphParticleState, sphParticleUpload, reactionTable, thermalMaterialTable,
    sourceStateBuffer, sourceThermoBuffer, sourceMechanicsBuffer, generation, reactionDiscoveryProposal, dtSeconds } = expected;
  let candidate, candidateClosing, routingRead, sourceRelease, family, transferred = false;
  let massFamily, carrierRead, destinationRead, history, physicalRetirement;
  const releaseSourceRead = () => {
    if (routingRead) { sourceRelease = routingRead.release(); routingRead = null; }
    return sourceRelease ?? Promise.resolve(true);
  };
  const destroyOutput = ({ preserveResidentProductMass = false, queueOrderedFinalConsumer = null, preserveBuffers = [] } = {}) => {
    if (!physicalRetirement) {
      // Authenticate queue retirement before closing independent numeric or
      // history owners. A forged capability must not partially retire them.
      const destinationReadRelease = destinationRead
        ? releaseSchroederSpatialReactionPlacementDestinationRead(destinationRead, { queueOrderedFinalConsumer })
        : Promise.resolve(true);
      const destinationRelease = transferred
        ? (queueOrderedFinalConsumer
          ? releaseSchroederSpatialReactionPlacementTransferredDestinationOwnershipQueueOrdered(family, { queueOrderedFinalConsumer, preserveBuffers })
          : releaseSchroederSpatialReactionPlacementTransferredDestinationOwnershipAfterQueue(family, { preserveBuffers }))
        : (family ? releaseSchroederSpatialReactionPlacementSourceFamilyAfterQueue(family, { abandon: true }) : true);
      const carrierRelease = carrierRead ? releaseSphExactMassRead(carrierRead, { deferInBurst: true }) : Promise.resolve(true);
      if (massFamily) releaseSphExactMassInventory(massFamily);
      physicalRetirement = Promise.all([destinationReadRelease, destinationRelease, carrierRelease,
        releaseSourceRead(), candidateClosing ?? candidate?.release()]).then(() => true);
    }
    return Promise.all([physicalRetirement,
      preserveResidentProductMass ? true : history?.destroyResidentProductMassBuffers() ?? true]).then(() => true);
  };
  try {
    candidate = await runSphExactReactionRoutingCandidateWebGpu({ selection, expected });
    routingRead = acquireSphExactReactionRoutingRead(candidate, expected);
    const physical = candidate.physicalOutput;
    const certificate = createSphReactionResolvePositionInvariantCertificate({ device, ancestorGeneration: generation,
      reactionInputStateBuffer: sourceStateBuffer, reactionInputThermoBuffer: sourceThermoBuffer,
      reactionInputMechanicsBuffer: sourceMechanicsBuffer,
      transactionRollbackThermoBuffer: sourceThermoBuffer, transactionRollbackMechanicsBuffer: sourceMechanicsBuffer,
      frozenResolvedStateBuffer: physical.stateBuffer, frozenResolvedThermoBuffer: physical.thermoBuffer,
      frozenResolvedMechanicsBuffer: physical.mechanicsBuffer, particleCount: candidate.particleCount,
      reactionDiscoveryProposal, reactionTable, exactReactionCandidate: candidate });
    const pendingFamily = runSchroederSpatialReactionPlacementEpochWebGpu({ device, ancestorPublicGeneration: generation,
      sphParticleState, mlsMpmParticleState, sphParticleUpload, positionInvariantCertificate: certificate,
      frozenSourceStateBuffer: physical.stateBuffer, frozenSourceThermoBuffer: physical.thermoBuffer,
      frozenSourceMechanicsBuffer: physical.mechanicsBuffer });
    candidateClosing = candidate.release();
    family = await pendingFamily;
    const authority = createSchroederSpatialReactionProductPlacementAuthorityWebGpu({ device,
      placementSourceFamily: family, particleCount: candidate.particleCount,
      productEventCapacity: physical.denseEventCount,
      sourceStateBuffer: family.transactionRollbackStateBuffer,
      sourceThermoBuffer: family.transactionRollbackThermoBuffer,
      sourceMechanicsBuffer: family.transactionRollbackMechanicsBuffer });
    const summary = await runSphReactionSummaryWebGpu({ device, sphParticleState, reactionTable, dtSeconds, boxDimsM,
      gpuTimestampRecorder, canonicalReactionProductPlacementAuthority: authority,
      sourceStateBuffer: family.transactionRollbackStateBuffer,
      sourceThermoBuffer: family.transactionRollbackThermoBuffer,
      sourceMechanicsBuffer: family.transactionRollbackMechanicsBuffer,
      nextStateBuffer: family.placedDestinationStateBuffer,
      nextThermoBuffer: family.placedDestinationThermoBuffer,
      nextMechanicsBuffer: family.placedDestinationMechanicsBuffer,
      readProductEvents: false, retainProductEventBuffer: false, readCompactSummary: false,
      readGasSpeciesSummary: false, readProductInventory: false, readAtomResidual: false,
      readProductPlacementSummary: false });
    const placementArtifact = summary.reactionProductPlacementSubmissionArtifact;
    const positionFloor = await finalizeSchroederSpatialReactionPlacementPositionEpochFloor(family, { placementArtifact });
    releaseSchroederSpatialReactionPlacementSourceFamilyAfterQueue(family, { placementArtifact });
    transferred = transferSchroederSpatialReactionPlacementDestinationOwnership(family,
      { requestQueueOrderedCleanupClaim });
    if (!transferred) throw new Error('Exact reaction destination did not transfer exactly once');
    const copies = await Promise.allSettled([
      createSchroederSpatialReactionPlacementMassInventory(family, { device }),
      createSchroederSpatialReactionPlacementProductHistory(family, { device })
    ]);
    if (copies[0].status === 'fulfilled') massFamily = copies[0].value;
    if (copies[1].status === 'fulfilled') history = copies[1].value;
    const failed = copies.find(value => value.status === 'rejected');
    if (failed) throw failed.reason;
    destinationRead = acquireSchroederSpatialReactionPlacementDestinationRead(family, { device });
    const wholeMass = acquireSphExactMassRead({ family: massFamily, device });
    try { carrierRead = sliceSphExactMassRead(wholeMass, { device, rowOffset: 0, rowCount: family.particleCount }); }
    finally { void releaseSphExactMassRead(wholeMass, { deferInBurst: true }); }
    const telemetry = createGpuReadbackTelemetryAccumulator({ scope: 'sph-exact-reaction-step' });
    telemetry.merge(summary, 'reaction-summary');
    telemetry.merge(createGpuReadbackTelemetry({ scope: 'exact-reaction-producers', complete: false,
      unknownSources: ['exact-routing-and-output-retirement-fences'] }), 'exact-reaction-producers');
    const result = outputEnvelope({ backend: 'webgpu', sphParticleState, mlsMpmParticleState,
      reactionTable, thermalMaterialTable, state: sphParticleState.state, thermo: sphParticleState.thermo,
      mechanics: mlsMpmParticleState.mechanics, proposals: null, eventCount: null, conversionCount: null,
      reactionSummary: summary, residentProductMass: history,
      stateBuffer: destinationRead.stateBuffer, thermoBuffer: destinationRead.thermoBuffer,
      mechanicsBuffer: destinationRead.mechanicsBuffer, retainedOutputParticleBuffers: true,
      destroyOutputParticleBuffers: destroyOutput, readbackMode: NO_FULL_READBACK_MODE,
      sourceParticlePackMode: 'retained-exact-reaction-source', reactionAllocationMode: 'exact-integer-pair-allocation',
      reactionProposalNeighborMode: 'canonical-spatial-reaction-discovery-proposals',
      canonicalReactionDiscovery: routingRead.view.source.discovery, reactionPlacementSourceFamily: family,
      reactionPlacementPositionEpochFloorReceipt: positionFloor, reactionPlacementDestinationOwnershipTransferred: true,
      queueCompletionStatus: 'queue-submitted-same-device-ordering', queueCompletionMethod: 'queue.submit-same-queue-ordering',
      readbackTelemetry: telemetry.snapshot() });
    if (requestQueueOrderedCleanupClaim) {
      Object.defineProperty(result, 'queueOrderedCleanupClaims', { value: Object.freeze([
        destinationRead.queueOrderedCleanupClaim, schroederSpatialReactionPlacementTransferredDestinationCleanupClaim(family)
      ]) });
    }
    result.destroyOutputParticleBufferComponents = (selection, options = {}) => destroyOutput({ ...options,
      preserveBuffers: ['state', 'thermo', 'mechanics'].filter(component => selection[component] !== true)
        .map(component => result[`${component}Buffer`]) });
    const base = createPostMechanicsStageOutputSeal(result, { device, sphParticleState, mlsMpmParticleState,
      reactionTable, thermalMaterialTable, sourceStateBuffer, sourceThermoBuffer, sourceMechanicsBuffer, dtSeconds },
    { onLastRelease: releaseSourceRead });
    const exactReaction = Object.freeze({ placementArtifact, placementFamily: family, destinationRead,
      carrierMassRead: carrierRead, carrierQuantityRange: Object.freeze({ rowOffset: 0, rowCount: family.particleCount }),
      routingView() {
        if (!routingRead) throw new Error('Exact reaction source capture was released');
        return routingRead.validate();
      } });
    const validate = () => {
      base.validate(); exactReaction.routingView();
      resolveSchroederSpatialReactionPlacementDestinationRead(destinationRead, { device });
      if (!validateSphExactMassRead(carrierRead, { device, family: massFamily, format: massFamily.format,
        expectedGeneration: massFamily.generation, rowOffset: 0, rowCount: family.particleCount })) {
        throw new TypeError('Exact reaction carrier range was changed or retired');
      }
      return true;
    };
    reactionSourceCaptures.set(token, Object.freeze({ ...base, validate, exactReaction }));
    return result;
  } catch (error) {
    const cleanup = Promise.resolve().then(() => destroyOutput());
    void cleanup.catch(() => {});
    error.exactReactionStepCleanupCompletion = cleanup;
    throw error;
  }
}

export async function runSphReactionStepWebGpu({
  device,
  sphParticleState,
  mlsMpmParticleState,
  reactionTable,
  thermalMaterialTable,
  sphParticleUpload = null,
  mlsMpmParticleUpload = null,
  sourceStateBuffer = null,
  sourceThermoBuffer = null,
  sourceMechanicsBuffer = null,
  thermalClosureGraphSet = null,
  thermalClosureGraphBank = null,
  thermalPhaseResponseTable = null,
  thermalResponseGraphUpload = null,
  boxDimsM = null,
  reactionParticleBinCapacity = DEFAULT_REACTION_PARTICLE_BIN_CAPACITY,
  reactionParticleBinMetadataReadback = false,
  retainOutputParticleBuffers = false,
  resetMechanics = true,
  // Substep duration for the interface-flux extent law; 0 (default) keeps the
  // legacy availability-only extent so callers without a dt stay well-defined.
  dtSeconds = 0,
  readbackMode = FULL_READBACK_MODE,
  readCompactReactionSummary = null,
  readReactionGasSpeciesSummary = null,
  readReactionProductInventory = null,
  readReactionAtomResidual = null,
  productPlacementAccumulatorBuffer = null,
  readReactionProductPlacementSummary = null,
  reactionProductPlacementReadbackCadence = 'single-step-final',
  reactionProductPlacementSourceSummaryCount = 1,
  requestQueueOrderedCleanupClaim = false,
  schroederLawQueue = null,
  schroederLawNeighborCandidates = null,
  schroederSpatialEpochGeneration = null,
  schroederSpatialReactionDiscoveryProposal = null,
  gpuTimestampRecorder = null,
  reactionPlacementEpochRunner =
    runSchroederSpatialReactionPlacementEpochWebGpu,
  canonicalReactionDiscoveryResolver =
    resolveSchroederSpatialReactionDiscoveryProposalForConsumer,
  reactionWarmArenaAcquireRunner =
    acquireSphReactionWarmArenaWithBackpressureWebGpu,
  reactionWarmArenaResolveRunner = resolveSphReactionWarmArenaLease,
  reactionWarmArenaReleaseRunner = releaseSphReactionWarmArenaAfterQueue,
  postMechanicsSourceCapture = null,
  exactReactionSourceSelection = null,
  // G2 integer energy ledger: { thermalSeal, sourceRead } from the captured
  // thermal step. The f32 heat-proxy reaction runs, then its exact reconcile.
  exactLedger = null,
  // Compact <=5-storage-binding GPU product placement for non-SS / mobile
  // single-device lanes (ss=0, maxStorageBuffersPerShaderStage <= 8).
  allowCompactNonSsProductPlacement = false
} = {}) {
  if (exactLedger != null && exactReactionSourceSelection != null) {
    throw new TypeError('A reaction is either exact-rational or ledger, not both');
  }
  if (exactReactionSourceSelection != null) {
    // A captured stage executes original placement and retains its complete
    // output. Uncaptured requests remain routing inspections with no stage
    // seal; enclosing closure/publication still validates its whole chain.
    if (retainOutputParticleBuffers !== true || readbackMode !== NO_FULL_READBACK_MODE
        || resetMechanics !== true
        || !schroederSpatialEpochGeneration || !schroederSpatialReactionDiscoveryProposal
        || reactionPlacementEpochRunner !== runSchroederSpatialReactionPlacementEpochWebGpu
        || canonicalReactionDiscoveryResolver !== resolveSchroederSpatialReactionDiscoveryProposalForConsumer
        || reactionWarmArenaAcquireRunner !== acquireSphReactionWarmArenaWithBackpressureWebGpu
        || reactionWarmArenaResolveRunner !== resolveSphReactionWarmArenaLease
        || reactionWarmArenaReleaseRunner !== releaseSphReactionWarmArenaAfterQueue) {
      throw new TypeError('Exact reaction routing requires the original retained canonical producer; physical publication remains unadmitted');
    }
    const expected = { device, sphParticleState, sphParticleUpload, mlsMpmParticleUpload,
        reactionTable, thermalMaterialTable, sourceStateBuffer, sourceThermoBuffer, sourceMechanicsBuffer,
        generation: schroederSpatialEpochGeneration,
        reactionDiscoveryProposal: schroederSpatialReactionDiscoveryProposal, dtSeconds };
    if (postMechanicsSourceCapture != null) return runCapturedExactReactionStep({
      selection: exactReactionSourceSelection, expected, mlsMpmParticleState, postMechanicsSourceCapture,
      boxDimsM, gpuTimestampRecorder, requestQueueOrderedCleanupClaim });
    return runSphExactReactionRoutingCandidateWebGpu({ selection: exactReactionSourceSelection, expected });
  }
  if (exactLedger != null) validateReactionLedgerInput({ exactLedger, sourceStateBuffer, sourceThermoBuffer,
    postMechanicsSourceCapture, reactionTable });
  else assertSphLegacyMassPathAllowed({ sphParticleState, sphParticleUpload, sourceStateBuffer, sourceThermoBuffer }, 'Reaction and placement');
  if (postMechanicsSourceCapture) {
    if (reactionSourceCaptures.has(postMechanicsSourceCapture)) throw new Error('Reaction source capture cannot replay');
    reactionSourceCaptures.set(postMechanicsSourceCapture, null);
    if (retainOutputParticleBuffers !== true
        || reactionPlacementEpochRunner !== runSchroederSpatialReactionPlacementEpochWebGpu
        || canonicalReactionDiscoveryResolver !== resolveSchroederSpatialReactionDiscoveryProposalForConsumer
        || reactionWarmArenaAcquireRunner !== acquireSphReactionWarmArenaWithBackpressureWebGpu
        || reactionWarmArenaResolveRunner !== resolveSphReactionWarmArenaLease
        || reactionWarmArenaReleaseRunner !== releaseSphReactionWarmArenaAfterQueue) {
      throw new Error('Reaction source capture requires the standard retained producer and nested owners');
    }
  }
  let reactionLedgerStage = null, reactionLedgerCommitted = null;
  const capturedInputs = postMechanicsSourceCapture ? { device, sphParticleState, mlsMpmParticleState,
    reactionTable, thermalMaterialTable, sourceStateBuffer, sourceThermoBuffer, sourceMechanicsBuffer, dtSeconds } : null;
  // A validated ledger input is the exact-inventory authority here.
  assertReactionInputs({ sphParticleState, mlsMpmParticleState, reactionTable, thermalMaterialTable,
    ledgerAdmitted: exactLedger != null });
  const reactionStoichiometryDiagnostic =
    inspectSphReactionStoichiometryContract(reactionTable);
  assertOptionalThermalPhaseResponseTable(thermalPhaseResponseTable, reactionTable);
  assertOptionalThermalResponseGraphUpload(thermalResponseGraphUpload);
  // Authenticate all supplied caloric artifacts before any GPU allocation or
  // submission; this is cold data validation, not a per-reaction kernel.
  const { thermalClosureGraphSet: resolvedGraphSet, thermalClosureGraphBank: resolvedGraphBank,
    thermalPhaseResponseTable: resolvedPhaseResponseTable } = resolveThermalResponseGraphArtifacts({
    thermalMaterialTable, thermalClosureGraphSet, thermalClosureGraphBank, thermalPhaseResponseTable,
    requireExactContent: Boolean(reactionTable.energyAuthority)
  });
  if (reactionTable.energyAuthority && resetMechanics !== true) {
    throw new TypeError('Physical reaction energy requires product mechanics initialization');
  }
  if (!device?.createBuffer || !device.queue?.writeBuffer) {
    throw new TypeError('runSphReactionStepWebGpu requires a WebGPU-like device');
  }
  if (typeof reactionPlacementEpochRunner !== 'function') {
    throw new TypeError(
      'runSphReactionStepWebGpu requires a reaction placement epoch runner'
    );
  }
  const noFullReadback = readbackMode === NO_FULL_READBACK_MODE;
  const readbackTelemetry = createGpuReadbackTelemetryAccumulator({
    scope: 'sph-reaction-step-inclusive'
  });
  const resolveDiagnosticRead = (requested) => requested == null
    ? !noFullReadback
    : requested !== false;
  const shouldReadCompactReactionSummary = resolveDiagnosticRead(
    readCompactReactionSummary
  );
  const shouldReadReactionGasSpeciesSummary = resolveDiagnosticRead(
    readReactionGasSpeciesSummary
  );
  const shouldReadReactionProductInventory = resolveDiagnosticRead(
    readReactionProductInventory
  );
  const shouldReadReactionAtomResidual = resolveDiagnosticRead(
    readReactionAtomResidual
  );
  const shouldReadReactionProductPlacementSummary = resolveDiagnosticRead(
    readReactionProductPlacementSummary
  );
  if (
    Boolean(schroederSpatialEpochGeneration)
    !== Boolean(schroederSpatialReactionDiscoveryProposal)
  ) {
    throw new Error(
      'canonical reaction mode requires both the spatial epoch generation and its reaction discovery proposal'
    );
  }
  const canonicalReactionDiscovery = schroederSpatialReactionDiscoveryProposal
    ? canonicalReactionDiscoveryResolver(
        schroederSpatialReactionDiscoveryProposal,
        {
          device,
          generation: schroederSpatialEpochGeneration,
          particleCount: sphParticleState.particleCount,
          reactionCount: reactionTable.reactionCount,
          reactionTable,
          sourceStateBuffer:
            sourceStateBuffer || sphParticleUpload?.stateBuffer || null,
          sourceThermoBuffer:
            sourceThermoBuffer || sphParticleUpload?.thermoBuffer || null
        }
      )
    : null;
  if (
    schroederSpatialReactionDiscoveryProposal
    && canonicalReactionDiscovery?.admitted !== true
  ) {
    throw new Error(
      canonicalReactionDiscovery?.reason
      || 'reaction stage rejected canonical spatial discovery proposals'
    );
  }
  const canonicalReactionDiscoveryEnabled =
    canonicalReactionDiscovery?.admitted === true;
  let reactionWarmArenaLease = null;
  let reactionWarmArena = null;
  let reactionWarmBuffers = null;
  let reactionWarmBufferSet = new Set();
  let reactionPlacementSourceFamily = null;
  let reactionPlacementDestinationOwnershipTransferred = false;
  let reactionPlacementDestinationReturnScheduled = false;
  let reactionWarmArenaReleaseOwnedByOutput = false;
  const reactionOwnedBufferRegistry = new Set();
  let pairAllocationBuffer = null, pairAllocationCapture = null;
  const sharedAllocation = Boolean(reactionTable.energyAuthority);
  let localResponseGraphUpload = null;
  let reactionPrimarySubmissionObserved = false;
  let reactionResourceRegistryDrainCompletion = null;
  const registerReactionOwnedBuffer = (buffer) => {
    if (buffer && !reactionWarmBufferSet.has(buffer)) {
      reactionOwnedBufferRegistry.add(buffer);
    }
    return buffer;
  };
  const registerReactionOwnedBuffers = (buffers) => {
    for (const buffer of buffers || []) registerReactionOwnedBuffer(buffer);
  };
  const destroyReactionOwnedBuffer = (buffer, { allowPool = true } = {}) => {
    if (!buffer || !reactionOwnedBufferRegistry.delete(buffer)) return false;
    if (buffer === pairAllocationBuffer && pairAllocationCapture) reactionPairAllocations.delete(pairAllocationCapture);
    try {
      if (buffer.mapState === 'mapped') buffer.unmap?.();
    } catch {
      // A lost or failed map may already be terminal.
    }
    try {
      releaseOrDestroyQueueOrderedPooledBuffer(buffer, {
        allowPool: allowPool && reactionPrimarySubmissionObserved === true
      });
    } catch { /* continue registry drain */ }
    return true;
  };
  const destroyLocalResponseGraphUpload = () => {
    if (!localResponseGraphUpload) return false;
    const ownedUpload = localResponseGraphUpload;
    localResponseGraphUpload = null;
    try {
      destroySphThermalResponseGraphBuffers(ownedUpload);
    } catch {
      // The remaining registry entries must still receive retirement.
    }
    return true;
  };
  const drainReactionResourceRegistry = () => {
    for (const buffer of [...reactionOwnedBufferRegistry]) {
      destroyReactionOwnedBuffer(buffer, { allowPool: false });
    }
    destroyLocalResponseGraphUpload();
    return true;
  };
  const scheduleReactionResourceRegistryDrain = () => {
    if (reactionResourceRegistryDrainCompletion) {
      return reactionResourceRegistryDrainCompletion;
    }
    reactionResourceRegistryDrainCompletion = reactionPrimarySubmissionObserved
      ? deferConfirmedSubmittedWorkCleanup(device, drainReactionResourceRegistry).then(() => true)
      : Promise.resolve(drainReactionResourceRegistry());
    return reactionResourceRegistryDrainCompletion;
  };
  try {
  reactionWarmArenaLease = (
    canonicalReactionDiscoveryEnabled
    && noFullReadback
    // A private multilevel branch retains every numerical destination until
    // batch admission, independently of the reaction scratch window. The
    // legacy warm arena pools scratch AND physical destinations together; its
    // three slots cannot own an arbitrarily long retained branch. Use the
    // existing individually owned GPU allocation path for this lifetime.
    && exactLedger?.privateLineage !== true
    && (reactionTable.productTermCount ?? 0) > 0
  )
    ? await reactionWarmArenaAcquireRunner({
        device,
        particleCapacity: sphParticleState.particleCount,
        productEventCapacity:
          sphParticleState.particleCount * reactionTable.productTermCount,
        productTermCapacity: reactionTable.productTermCount,
        packedParticleStrideFloats: SPH_REACTION_PACKED_PARTICLE_FLOATS,
        productEventStrideFloats: SPH_GPU_REACTION_PRODUCT_EVENT_FLOATS,
        productPlacementSummaryStrideFloats:
          SPH_GPU_REACTION_PRODUCT_PLACEMENT_SUMMARY_FLOATS,
        onHostQueueFenceAwait() {
          readbackTelemetry.recordAwaitedBackpressureHostQueueFence(
            1,
            'reaction-warm-arena-backpressure'
          );
        }
      })
    : null;
  if (
    reactionWarmArenaLease
    && reactionWarmArenaAcquireRunner
      !== acquireSphReactionWarmArenaWithBackpressureWebGpu
  ) {
    readbackTelemetry.markUnknown(
      'custom-reaction-warm-arena-acquire-runner'
    );
  }
  reactionWarmArena = reactionWarmArenaLease
    ? reactionWarmArenaResolveRunner(reactionWarmArenaLease, {
        device,
        particleCapacity: sphParticleState.particleCount,
        productEventCapacity:
          sphParticleState.particleCount * reactionTable.productTermCount,
        productTermCapacity: reactionTable.productTermCount
      })
    : null;
  reactionWarmBuffers = reactionWarmArena?.buffers ?? null;
  reactionWarmBufferSet = new Set(
    Object.values(reactionWarmBuffers ?? {}).filter(Boolean)
  );
  const useQueueOrderedReactionPool = Boolean(
    noFullReadback
    && !reactionWarmBuffers
    && typeof globalThis.GPUDevice === 'function'
    && device instanceof globalThis.GPUDevice
  );
  const acquireReactionPooledBuffer = (bucketKey, size, usage) => tagWebGpuBufferDevice(
    registerQueueOrderedPooledBufferReturn(
      acquireQueueOrderedPooledBuffer(device, { bucketKey, label: bucketKey, size, usage }),
      device,
      { bucketKey, size, usage }
    ),
    device
  );
  const borrowedStateBuffer = sourceStateBuffer || sphParticleUpload?.stateBuffer || null;
  const borrowedThermoBuffer = sourceThermoBuffer || sphParticleUpload?.thermoBuffer || null;
  const borrowedMechanicsBuffer = sourceMechanicsBuffer || mlsMpmParticleUpload?.mechanicsBuffer || null;
  const sourceUsesBorrowedGpuBuffers = Boolean(borrowedStateBuffer || borrowedThermoBuffer || borrowedMechanicsBuffer);
  const packedParticleFloatCount = sphParticleState.particleCount
    * SPH_REACTION_PACKED_PARTICLE_FLOATS;
  const packedParticleByteLength = Math.max(
    4,
    packedParticleFloatCount * Float32Array.BYTES_PER_ELEMENT
  );
  const packedParticleRecords = reactionWarmBuffers || (useQueueOrderedReactionPool && sourceUsesBorrowedGpuBuffers)
    ? null
    : (sourceUsesBorrowedGpuBuffers
      ? new Float32Array(packedParticleFloatCount)
      : packReactionParticleRecords(sphParticleState, mlsMpmParticleState));
  const packedParticleRecordBuffer = reactionWarmBuffers?.packedSource
    || registerReactionOwnedBuffer(
      useQueueOrderedReactionPool && sourceUsesBorrowedGpuBuffers
        ? acquireReactionPooledBuffer(
            'ulg-sph-reaction-packed-source-particles',
            packedParticleByteLength,
            GPU_BUFFER_USAGE.STORAGE | GPU_BUFFER_USAGE.COPY_DST
          )
        : writeStorageBuffer(
            device,
            'ulg-sph-reaction-packed-source-particles',
            packedParticleRecords
          )
    );
  const localSourceStateBuffer = sourceUsesBorrowedGpuBuffers && !borrowedStateBuffer
    ? (reactionWarmBuffers?.fallbackState || registerReactionOwnedBuffer(writeStorageBuffer(device, 'ulg-sph-reaction-pack-source-state-fallback', sphParticleState.state)))
    : null;
  const localSourceThermoBuffer = sourceUsesBorrowedGpuBuffers && !borrowedThermoBuffer
    ? (reactionWarmBuffers?.fallbackThermo || registerReactionOwnedBuffer(writeStorageBuffer(device, 'ulg-sph-reaction-pack-source-thermo-fallback', sphParticleState.thermo)))
    : null;
  const localSourceMechanicsBuffer = sourceUsesBorrowedGpuBuffers && !borrowedMechanicsBuffer
    ? (reactionWarmBuffers?.fallbackMechanics || registerReactionOwnedBuffer(writeStorageBuffer(device, 'ulg-sph-reaction-pack-source-mechanics-fallback', mlsMpmParticleState.mechanics)))
    : null;
  if (localSourceStateBuffer === reactionWarmBuffers?.fallbackState) {
    device.queue.writeBuffer(localSourceStateBuffer, 0, sphParticleState.state);
  }
  if (localSourceThermoBuffer === reactionWarmBuffers?.fallbackThermo) {
    device.queue.writeBuffer(localSourceThermoBuffer, 0, sphParticleState.thermo);
  }
  if (localSourceMechanicsBuffer === reactionWarmBuffers?.fallbackMechanics) {
    device.queue.writeBuffer(
      localSourceMechanicsBuffer,
      0,
      mlsMpmParticleState.mechanics
    );
  }
  const packSourceStateBuffer = borrowedStateBuffer || localSourceStateBuffer;
  const packSourceThermoBuffer = borrowedThermoBuffer || localSourceThermoBuffer;
  const packSourceMechanicsBuffer = borrowedMechanicsBuffer || localSourceMechanicsBuffer;
  const borrowedResponseGraphUpload = thermalResponseGraphUploadMatchesDevice(
    thermalResponseGraphUpload,
    device,
    { thermalClosureGraphBank: resolvedGraphBank, thermalPhaseResponseTable: resolvedPhaseResponseTable }
  )
    ? { ...thermalResponseGraphUpload, borrowed: true }
    : null;
  localResponseGraphUpload = borrowedResponseGraphUpload
    ? null
    : uploadSphThermalResponseGraphBuffers(device, {
      thermalMaterialTable,
      thermalClosureGraphSet: resolvedGraphSet,
      thermalClosureGraphBank: resolvedGraphBank,
      thermalPhaseResponseTable: resolvedPhaseResponseTable
    });
  const responseGraphUpload = borrowedResponseGraphUpload || localResponseGraphUpload;
  const localReactionRecordBuffer = canonicalReactionDiscoveryEnabled
    ? null
    : registerReactionOwnedBuffer(writeStorageBuffer(
        device,
        'ulg-sph-reaction-records-and-product-phases',
        reactionTable.combinedRecords
          || new Float32Array([
            ...reactionTable.records,
            ...reactionTable.productPhaseRecords
          ])
      ));
  const reactionRecordBuffer = canonicalReactionDiscovery?.reactionRecordBuffer
    || localReactionRecordBuffer;
  const phaseResponseRecordBuffer = responseGraphUpload.responseRecordBuffer;
  const phaseResponseBuffer = responseGraphUpload.responseBuffer;
  const graphNodeBuffer = responseGraphUpload.graphNodeBuffer;
  const graphSampleBuffer = responseGraphUpload.graphSampleBuffer;
  const reactionParticleBins = canonicalReactionDiscoveryEnabled
    ? canonicalReactionParticleBinBypass(schroederSpatialReactionDiscoveryProposal)
    : createReactionParticleBinBuffers({
        device,
        sphParticleState,
        reactionTable,
        boxDimsM,
        binCapacity: reactionParticleBinCapacity,
        readbackMetadata: reactionParticleBinMetadataReadback
      });
  registerReactionOwnedBuffers(reactionParticleBins.cleanupBuffers);
  const schroederReactionLawQueue = resolveSchroederReactionLawQueue(
    canonicalReactionDiscoveryEnabled ? null : schroederLawQueue,
    {
    particleCount: sphParticleState.particleCount
    }
  );
  const schroederReactionLawNeighborCandidates = resolveSchroederReactionLawNeighborCandidates(
    canonicalReactionDiscoveryEnabled ? null : schroederLawNeighborCandidates
  );
  const borrowedSchroederLawQueueBuffer = schroederReactionLawQueue.enabled
    ? schroederReactionLawQueue.lawQueueBuffer
    : null;
  const localSchroederLawQueueBuffer = canonicalReactionDiscoveryEnabled
    || borrowedSchroederLawQueueBuffer
    ? null
    : registerReactionOwnedBuffer(writeStorageBuffer(
      device,
      'ulg-sph-reaction-schroeder-law-queue-disabled',
      new Float32Array(SCHROEDER_REACTION_LAW_QUEUE_FLOATS)
    ));
  const schroederReactionLawQueueBuffer = borrowedSchroederLawQueueBuffer
    || localSchroederLawQueueBuffer;
  const schroederReactionLawQueueParamsBuffer = canonicalReactionDiscoveryEnabled
    ? null
    : registerReactionOwnedBuffer(device.createBuffer({
        label: 'ulg-sph-reaction-schroeder-law-queue-params',
        size: 16,
        usage: GPU_BUFFER_USAGE.UNIFORM | GPU_BUFFER_USAGE.COPY_DST
      }));
  if (schroederReactionLawQueueParamsBuffer) {
    device.queue.writeBuffer(
      schroederReactionLawQueueParamsBuffer,
      0,
      createSchroederReactionLawQueueParamsArray(schroederReactionLawQueue)
    );
  }
  const borrowedSchroederLawNeighborCandidateBuffer = schroederReactionLawNeighborCandidates.neighborCandidateBufferConsumed
    ? schroederReactionLawNeighborCandidates.neighborCandidateBuffer
    : null;
  const localSchroederLawNeighborCandidateBuffer = canonicalReactionDiscoveryEnabled
    || borrowedSchroederLawNeighborCandidateBuffer
    ? null
    : registerReactionOwnedBuffer(writeStorageBuffer(
      device,
      'ulg-sph-reaction-schroeder-law-neighbor-candidates-disabled',
      new Float32Array(SCHROEDER_REACTION_LAW_NEIGHBOR_CANDIDATE_FLOATS)
    ));
  const schroederReactionLawNeighborCandidateBuffer = borrowedSchroederLawNeighborCandidateBuffer
    || localSchroederLawNeighborCandidateBuffer;
  const borrowedSchroederLawNeighborSourceSpanBuffer = schroederReactionLawNeighborCandidates.sourceCandidateSpanBufferConsumed
    ? schroederReactionLawNeighborCandidates.sourceCandidateSpanBuffer
    : null;
  const localSchroederLawNeighborSourceSpanBuffer = canonicalReactionDiscoveryEnabled
    || borrowedSchroederLawNeighborSourceSpanBuffer
    ? null
    : registerReactionOwnedBuffer(writeStorageBuffer(
      device,
      'ulg-sph-reaction-schroeder-law-neighbor-source-spans-disabled',
      new Float32Array(SCHROEDER_REACTION_LAW_NEIGHBOR_SOURCE_SPAN_FLOATS)
    ));
  const schroederReactionLawNeighborSourceSpanBuffer = borrowedSchroederLawNeighborSourceSpanBuffer
    || localSchroederLawNeighborSourceSpanBuffer;
  const schroederReactionLawNeighborCandidateParamsBuffer =
    canonicalReactionDiscoveryEnabled
      ? null
      : registerReactionOwnedBuffer(device.createBuffer({
          label: 'ulg-sph-reaction-schroeder-law-neighbor-candidates-params',
          size: 32,
          usage: GPU_BUFFER_USAGE.UNIFORM | GPU_BUFFER_USAGE.COPY_DST
        }));
  if (schroederReactionLawNeighborCandidateParamsBuffer) {
    device.queue.writeBuffer(
      schroederReactionLawNeighborCandidateParamsBuffer,
      0,
      createSchroederReactionLawNeighborCandidateParamsArray(
        schroederReactionLawNeighborCandidates
      )
    );
  }
  const localProposalBuffer = canonicalReactionDiscoveryEnabled
    ? null
    : registerReactionOwnedBuffer(writeStorageBuffer(
        device,
        'ulg-sph-reaction-proposals',
        new Float32Array(sphParticleState.particleCount * 4),
        GPU_BUFFER_USAGE.COPY_SRC
      ));
  const proposalBuffer = canonicalReactionDiscovery?.proposalBuffer
    || localProposalBuffer;
  const reactionOutStorageUsage = GPU_BUFFER_USAGE.STORAGE | GPU_BUFFER_USAGE.COPY_DST | GPU_BUFFER_USAGE.COPY_SRC;
  const outPackedParticleRecordBuffer = reactionWarmBuffers?.packedOutput
    || registerReactionOwnedBuffer(
      useQueueOrderedReactionPool
        ? acquireReactionPooledBuffer(
            'ulg-sph-reaction-packed-output-particles',
            packedParticleByteLength,
            reactionOutStorageUsage
          )
        : writeStorageBuffer(
            device,
            'ulg-sph-reaction-packed-output-particles',
            new Float32Array(packedParticleFloatCount),
            GPU_BUFFER_USAGE.COPY_SRC
          )
    );
  // Never size GPU outputs from the CPU arrays alone: under GPU-resident
  // continuation the CPU copies can be stale or detached (length 0).
  const outStateFloatCount = Math.max(
    sphParticleState.state.length,
    sphParticleState.particleCount * SPH_GPU_PARTICLE_STATE_FLOATS
  );
  const outThermoFloatCount = Math.max(
    sphParticleState.thermo.length,
    sphParticleState.particleCount * SPH_GPU_PARTICLE_THERMO_FLOATS
  );
  const outMechanicsFloatCount = Math.max(
    mlsMpmParticleState.mechanics.length,
    mlsMpmParticleState.particleCount * MLS_MPM_GPU_PARTICLE_MECHANICS_FLOATS
  );
  const outStateBuffer = reactionWarmBuffers?.resolvedState || registerReactionOwnedBuffer(
    useQueueOrderedReactionPool
      ? acquireReactionPooledBuffer(
          'ulg-sph-reaction-output-state',
          Math.max(4, outStateFloatCount * Float32Array.BYTES_PER_ELEMENT),
          reactionOutStorageUsage
        )
      : writeStorageBuffer(device, 'ulg-sph-reaction-output-state', new Float32Array(outStateFloatCount), GPU_BUFFER_USAGE.COPY_SRC)
  );
  const outThermoBuffer = reactionWarmBuffers?.resolvedThermo || registerReactionOwnedBuffer(
    useQueueOrderedReactionPool
      ? acquireReactionPooledBuffer(
          'ulg-sph-reaction-output-thermo',
          Math.max(4, outThermoFloatCount * Float32Array.BYTES_PER_ELEMENT),
          reactionOutStorageUsage
        )
      : writeStorageBuffer(device, 'ulg-sph-reaction-output-thermo', new Float32Array(outThermoFloatCount), GPU_BUFFER_USAGE.COPY_SRC)
  );
  const outMechanicsBuffer = reactionWarmBuffers?.resolvedMechanics || registerReactionOwnedBuffer(
    useQueueOrderedReactionPool
      ? acquireReactionPooledBuffer(
          'ulg-sph-reaction-output-mechanics',
          Math.max(4, outMechanicsFloatCount * Float32Array.BYTES_PER_ELEMENT),
          reactionOutStorageUsage
        )
      : writeStorageBuffer(device, 'ulg-sph-reaction-output-mechanics', new Float32Array(outMechanicsFloatCount), GPU_BUFFER_USAGE.COPY_SRC)
  );
  const paramsBuffer = reactionWarmBuffers?.reactionParams || registerReactionOwnedBuffer(
    useQueueOrderedReactionPool
      ? acquireReactionPooledBuffer(
          'ulg-sph-reaction-params',
          REACTION_PARAMS_BYTES,
          GPU_BUFFER_USAGE.UNIFORM | GPU_BUFFER_USAGE.COPY_DST
        )
      : device.createBuffer({
          label: 'ulg-sph-reaction-params',
          size: REACTION_PARAMS_BYTES,
          usage: GPU_BUFFER_USAGE.UNIFORM | GPU_BUFFER_USAGE.COPY_DST
        })
  );
  device.queue.writeBuffer(paramsBuffer, 0, createParamsArray({
    gasConstitutiveOffsetVec4: reactionTable.gasConstitutiveOffsetVec4 ?? 0,
    particleCount: sphParticleState.particleCount,
    reactionCount: reactionTable.reactionCount,
    productPhaseCount: reactionTable.productPhaseCount,
    reactantTermCount: reactionTable.reactantTermCount ?? 0,
    productTermCount: reactionTable.productTermCount ?? 0,
    gasProductCount: reactionTable.gasProductCount ?? 0,
    materialCount: resolvedPhaseResponseTable.materialCount,
    segmentCount: resolvedPhaseResponseTable.responseCount,
    resetMechanics,
    reactionTableMode:
      reactionStoichiometryDiagnostic.tableMode === 'extended-stoichiometric-v1'
        ? 1
        : 0,
    dtSeconds,
    phaseLineageCapacity: sphReactionPhaseLineageCapacity(sphParticleState)
  }));

  if (sharedAllocation) {
    const bytes = sphParticleState.particleCount * (8 + reactionTable.productTermCount * 8) * 16;
    if (!Number.isSafeInteger(bytes) || bytes <= 0
        || bytes > (device.limits?.maxStorageBufferBindingSize ?? 134217728)
        || bytes > (device.limits?.maxBufferSize ?? 268435456)) {
      throw new RangeError('Reaction pair allocation exceeds resident storage limits');
    }
    pairAllocationBuffer = registerReactionOwnedBuffer(
      useQueueOrderedReactionPool
        ? acquireReactionPooledBuffer(
            'ulg-sph-reaction-pair-allocation',
            bytes,
            GPU_BUFFER_USAGE.STORAGE | GPU_BUFFER_USAGE.COPY_SRC | GPU_BUFFER_USAGE.COPY_DST
          )
        : device.createBuffer({
            label: 'ulg-sph-reaction-pair-allocation',
            size: bytes,
            usage: GPU_BUFFER_USAGE.STORAGE | GPU_BUFFER_USAGE.COPY_SRC | GPU_BUFFER_USAGE.COPY_DST
          })
    );
    tagWebGpuBufferDevice(pairAllocationBuffer, device);
  }
  const pipelineDescriptors = sphReactionStepPipelineDescriptors({ sharedAllocation });
  const initializePairsInfo = sharedAllocation ? createCachedExplicitComputePipeline(device, pipelineDescriptors.initializePairs) : null;
  const allocatePairsInfo = sharedAllocation ? createCachedExplicitComputePipeline(device, pipelineDescriptors.allocatePairs) : null;
  const packPipelineInfo = sourceUsesBorrowedGpuBuffers
    ? createCachedExplicitComputePipeline(device, pipelineDescriptors.pack)
    : null;
  const reactionParticleBinPipelineInfo = reactionParticleBins.enabled
    ? createCachedExplicitComputePipeline(
        device,
        pipelineDescriptors.particleBins
      )
    : null;
  const proposePipelineInfo = canonicalReactionDiscoveryEnabled
    ? null
    : createCachedExplicitComputePipeline(device, pipelineDescriptors.propose);
  const {
    pipeline: resolvePipeline,
    bindGroupLayout: resolveBindGroupLayout
  } = createCachedExplicitComputePipeline(device, pipelineDescriptors.resolve);
  const {
    pipeline: unpackPipeline,
    bindGroupLayout: unpackBindGroupLayout
  } = createCachedExplicitComputePipeline(device, pipelineDescriptors.unpack);
  const proposeBindEntries = (layout) => ({
    layout,
    entries: [
      { binding: 0, resource: { buffer: packedParticleRecordBuffer } },
      { binding: 3, resource: { buffer: reactionRecordBuffer } },
      { binding: 7, resource: { buffer: proposalBuffer } },
      { binding: 11, resource: { buffer: paramsBuffer } },
      { binding: 16, resource: { buffer: reactionParticleBins.countsBuffer } },
      { binding: 17, resource: { buffer: reactionParticleBins.indicesBuffer } },
      { binding: 19, resource: { buffer: reactionParticleBins.paramsBuffer } },
      { binding: 20, resource: { buffer: schroederReactionLawQueueBuffer } },
      { binding: 21, resource: { buffer: schroederReactionLawQueueParamsBuffer } },
      { binding: 22, resource: { buffer: schroederReactionLawNeighborCandidateBuffer } },
      { binding: 23, resource: { buffer: schroederReactionLawNeighborCandidateParamsBuffer } },
      { binding: 24, resource: { buffer: schroederReactionLawNeighborSourceSpanBuffer } }
    ]
  });
  const resolveBindEntries = (layout) => ({
    layout,
    entries: [
      { binding: 0, resource: { buffer: packedParticleRecordBuffer } },
      { binding: 3, resource: { buffer: reactionRecordBuffer } },
      { binding: 5, resource: { buffer: phaseResponseRecordBuffer } },
      { binding: 6, resource: { buffer: phaseResponseBuffer } },
      { binding: 7, resource: { buffer: proposalBuffer } },
      { binding: 8, resource: { buffer: outPackedParticleRecordBuffer } },
      { binding: 11, resource: { buffer: paramsBuffer } },
      { binding: 12, resource: { buffer: graphNodeBuffer } },
      { binding: 13, resource: { buffer: graphSampleBuffer } },
      ...(sharedAllocation ? [{ binding: 25, resource: { buffer: pairAllocationBuffer } }] : [])
    ]
  });
  const unpackBindEntries = (layout) => ({
    layout,
    entries: [
      { binding: 2, resource: { buffer: outMechanicsBuffer } },
      { binding: 8, resource: { buffer: outPackedParticleRecordBuffer } },
      { binding: 9, resource: { buffer: outStateBuffer } },
      { binding: 10, resource: { buffer: outThermoBuffer } },
      { binding: 11, resource: { buffer: paramsBuffer } }
    ]
  });
  const packBindGroup = packPipelineInfo
    ? createCachedExplicitBindGroup(device, {
      layout: packPipelineInfo.bindGroupLayout,
      entries: [
        { binding: 1, resource: { buffer: packSourceStateBuffer } },
        { binding: 4, resource: { buffer: packSourceThermoBuffer } },
        { binding: 11, resource: { buffer: paramsBuffer } },
        { binding: 14, resource: { buffer: packedParticleRecordBuffer } },
        { binding: 15, resource: { buffer: packSourceMechanicsBuffer } }
      ]
    })
    : null;
  const reactionParticleBinBindGroup = reactionParticleBinPipelineInfo
    ? createCachedExplicitBindGroup(device, {
      layout: reactionParticleBinPipelineInfo.bindGroupLayout,
      entries: [
        { binding: 0, resource: { buffer: packedParticleRecordBuffer } },
        { binding: 11, resource: { buffer: paramsBuffer } },
        { binding: 16, resource: { buffer: reactionParticleBins.countsBuffer } },
        { binding: 17, resource: { buffer: reactionParticleBins.indicesBuffer } },
        { binding: 18, resource: { buffer: reactionParticleBins.metadataBuffer } },
        { binding: 19, resource: { buffer: reactionParticleBins.paramsBuffer } }
      ]
    })
    : null;
  const proposeBindGroup = proposePipelineInfo
    ? createCachedExplicitBindGroup(device, proposeBindEntries(proposePipelineInfo.bindGroupLayout))
    : null;
  const initializePairsGroup = sharedAllocation ? createCachedExplicitBindGroup(device, { layout: initializePairsInfo.bindGroupLayout,
    entries: [{ binding: 0, resource: { buffer: packedParticleRecordBuffer } },
      { binding: 8, resource: { buffer: outPackedParticleRecordBuffer } },
      { binding: 11, resource: { buffer: paramsBuffer } },
      { binding: 25, resource: { buffer: pairAllocationBuffer } }] }) : null;
  const allocatePairsGroup = sharedAllocation ? createCachedExplicitBindGroup(device, resolveBindEntries(allocatePairsInfo.bindGroupLayout)) : null;
  const resolveBindGroup = createCachedExplicitBindGroup(device, resolveBindEntries(resolveBindGroupLayout));
  const unpackBindGroup = createCachedExplicitBindGroup(device, unpackBindEntries(unpackBindGroupLayout));
  const encoder = device.createCommandEncoder();
  const particleWorkgroups = Math.max(
    1,
    Math.ceil(sphParticleState.particleCount / 64)
  );
  const timestampProfilingActive = gpuTimestampRecorder?.active === true
    && typeof gpuTimestampRecorder.beginEncoderSpan === 'function'
    && typeof gpuTimestampRecorder.endEncoderSpan === 'function';
  const applyTimestampSpan = beginReactionTimestampSpan(
    gpuTimestampRecorder,
    encoder,
    {
      producerId: 'sph-reaction-apply:grouped-kernel',
      stage: 'grouped-kernel',
      spanClass: 'same-production-command-encoder-profiled-pass',
      particleCount: sphParticleState.particleCount,
      canonicalReactionDiscoveryEnabled,
      productionPassGroupingPreserved: true
    }
  );
  const pass = encoder.beginComputePass({
    label: 'ulg-sph-reaction-grouped-kernel'
  });
  if (packPipelineInfo && packBindGroup) {
    pass.setPipeline(packPipelineInfo.pipeline);
    pass.setBindGroup(0, packBindGroup);
    pass.dispatchWorkgroups(particleWorkgroups);
  }
  if (reactionParticleBinPipelineInfo && reactionParticleBinBindGroup) {
    pass.setPipeline(reactionParticleBinPipelineInfo.pipeline);
    pass.setBindGroup(0, reactionParticleBinBindGroup);
    pass.dispatchWorkgroups(particleWorkgroups);
  }
  if (proposePipelineInfo && proposeBindGroup) {
    pass.setPipeline(proposePipelineInfo.pipeline);
    pass.setBindGroup(0, proposeBindGroup);
    pass.dispatchWorkgroups(particleWorkgroups);
  }
  if (sharedAllocation) {
    pass.setPipeline(initializePairsInfo.pipeline); pass.setBindGroup(0, initializePairsGroup);
    pass.dispatchWorkgroups(particleWorkgroups);
    pass.setPipeline(allocatePairsInfo.pipeline); pass.setBindGroup(0, allocatePairsGroup);
    pass.dispatchWorkgroups(particleWorkgroups);
  }
  pass.setPipeline(resolvePipeline);
  pass.setBindGroup(0, resolveBindGroup);
  pass.dispatchWorkgroups(particleWorkgroups);
  pass.setPipeline(unpackPipeline);
  pass.setBindGroup(0, unpackBindGroup);
  pass.dispatchWorkgroups(particleWorkgroups);
  pass.end();
  endReactionTimestampSpan(
    gpuTimestampRecorder,
    encoder,
    applyTimestampSpan
  );
  if (reactionParticleBins.metadataReadbackBuffer) {
    encoder.copyBufferToBuffer(reactionParticleBins.metadataBuffer, 0, reactionParticleBins.metadataReadbackBuffer, 0, 16);
  }
  const reactionSummaryWillConsumeScratch =
    noFullReadback && reactionTable.productTermCount > 0;
  const authenticatedScratchCleanupRoute =
    noFullReadback
    && requestQueueOrderedCleanupClaim === true;
  const primaryCommandBuffer = encoder.finish();
  // A submission that throws after delegation still requires retirement
  // confirmation. Mark the attempt before calling the queue, not afterward.
  reactionPrimarySubmissionObserved = true;
  const reactionPrimarySubmissionReceipt =
    authenticatedScratchCleanupRoute
      && !reactionSummaryWillConsumeScratch
      ? submitQueueOrderedWork(device, [primaryCommandBuffer])
      : (device.queue.submit([primaryCommandBuffer]), null);

  let reactionParticleBinOverflowStatus = reactionParticleBins.overflowMetadataStatus ?? null;
  let reactionParticleBinOverflowCount = null;
  if (reactionParticleBins.metadataReadbackBuffer) {
    readbackTelemetry.recordMapAsync(
      16,
      'reaction-particle-bin-overflow-control'
    );
    await reactionParticleBins.metadataReadbackBuffer.mapAsync(GPU_MAP_MODE.READ);
    const metadata = new Uint32Array(reactionParticleBins.metadataReadbackBuffer.getMappedRange()).slice(0, 4);
    reactionParticleBinOverflowCount = metadata[0] || 0;
    reactionParticleBinOverflowStatus = 'particle-bin-overflow-readback-completed';
    reactionParticleBins.metadataReadbackBuffer.unmap();
  }

  let reactionSummary = null;
  let reactionPlacementPositionEpochFloorReceipt = null;
  let continuationStateBuffer = outStateBuffer;
  let continuationThermoBuffer = outThermoBuffer;
  let continuationMechanicsBuffer = outMechanicsBuffer;
  const temporarySummaryBuffers = [];
  let reactionSummarySuccessful = false;
  const scratchBuffers = [];
  let scratchBuffersDestroyed = false;
  const destroyScratchBuffers = () => {
    if (scratchBuffersDestroyed) return;
    scratchBuffersDestroyed = true;
    for (const buffer of scratchBuffers) {
      if (!reactionWarmBufferSet.has(buffer)) {
        destroyReactionOwnedBuffer(buffer);
      }
    }
    destroyLocalResponseGraphUpload();
  };
  let scratchCleanupClaim = null;
  let scratchFinalConsumer = null;
  if (authenticatedScratchCleanupRoute) {
    scratchCleanupClaim = registerQueueOrderedCleanupClaim(
      reactionStepScratchCleanupClaimIssuer,
      device,
      {
        producerOutput: encoder,
        cleanup: destroyScratchBuffers
      }
    );
  }
  const scheduleCanonicalFailureScratchCleanup =
    scheduleReactionResourceRegistryDrain;
  if (noFullReadback && reactionTable.productTermCount > 0) {
    try {
      const summarySourceStateBuffer = packSourceStateBuffer
        || registerReactionOwnedBuffer(writeStorageBuffer(device, 'ulg-sph-reaction-summary-source-state', sphParticleState.state));
      const summarySourceThermoBuffer = packSourceThermoBuffer
        || registerReactionOwnedBuffer(writeStorageBuffer(device, 'ulg-sph-reaction-summary-source-thermo', sphParticleState.thermo));
      const summarySourceMechanicsBuffer = packSourceMechanicsBuffer
        || registerReactionOwnedBuffer(writeStorageBuffer(
          device,
          'ulg-sph-reaction-summary-source-mechanics',
          mlsMpmParticleState.mechanics
        ));
      if (!packSourceStateBuffer) {
        temporarySummaryBuffers.push(summarySourceStateBuffer);
        scratchBuffers.push(summarySourceStateBuffer);
      }
      if (!packSourceThermoBuffer) {
        temporarySummaryBuffers.push(summarySourceThermoBuffer);
        scratchBuffers.push(summarySourceThermoBuffer);
      }
      if (!packSourceMechanicsBuffer) {
        temporarySummaryBuffers.push(summarySourceMechanicsBuffer);
        scratchBuffers.push(summarySourceMechanicsBuffer);
      }
      if (canonicalReactionDiscoveryEnabled) {
        const positionInvariantCertificate =
          createSphReactionResolvePositionInvariantCertificate({
            device,
            ancestorGeneration: schroederSpatialEpochGeneration,
            reactionInputStateBuffer: summarySourceStateBuffer,
            reactionInputThermoBuffer: summarySourceThermoBuffer,
            reactionInputMechanicsBuffer: summarySourceMechanicsBuffer,
            transactionRollbackThermoBuffer: summarySourceThermoBuffer,
            transactionRollbackMechanicsBuffer:
              summarySourceMechanicsBuffer,
            frozenResolvedStateBuffer: outStateBuffer,
            particleCount: sphParticleState.particleCount,
            reactionDiscoveryProposal:
              schroederSpatialReactionDiscoveryProposal,
            reactionTable
          });
        reactionPlacementSourceFamily = await reactionPlacementEpochRunner({
          device,
          ancestorPublicGeneration: schroederSpatialEpochGeneration,
          sphParticleState,
          mlsMpmParticleState,
          sphParticleUpload,
          frozenSourceStateBuffer: outStateBuffer,
          frozenSourceThermoBuffer: outThermoBuffer,
          frozenSourceMechanicsBuffer: outMechanicsBuffer,
          stableIdentityBuffer: sphParticleUpload?.identityBuffer ?? null,
          positionInvariantCertificate,
          reactionWarmArenaLease,
          gpuTimestampRecorder
        });
        if (
          reactionPlacementSourceFamily?.ready !== true
          || reactionPlacementSourceFamily?.authenticated !== true
          || reactionPlacementSourceFamily?.stageIdentity
            !== 'post-reaction-pre-placement'
        ) {
          throw new Error(
            'reaction placement epoch did not publish an authenticated shared-directory source family'
          );
        }
        continuationStateBuffer =
          reactionPlacementSourceFamily.placedDestinationStateBuffer;
        continuationThermoBuffer =
          reactionPlacementSourceFamily.placedDestinationThermoBuffer;
        continuationMechanicsBuffer =
          reactionPlacementSourceFamily.placedDestinationMechanicsBuffer;
      }
      if (exactLedger) {
        reactionLedgerStage = createSphExactReactionLedgerReconcileStage({ device,
          particleCount: sphParticleState.particleCount, compiledTable: compiledReactionLedgerTable(reactionTable),
          massRead: exactLedger.sourceRead.read, energy: exactLedger.thermalSeal.exactEnergy,
          privateLineage: exactLedger.privateLineage === true,
          lineageSource: exactLedger.sourceRead.reactionLineage ?? null,
          generation: Number(schroederSpatialEpochGeneration?.execution?.generationId ?? 0) });
      }
      const canonicalReactionProductPlacementAuthority =
        canonicalReactionDiscoveryEnabled
          ? createSchroederSpatialReactionProductPlacementAuthorityWebGpu({
              device,
              ledgerReconcile: reactionLedgerStage,
              placementSourceFamily: reactionPlacementSourceFamily,
              particleCount: sphParticleState.particleCount,
              productEventCapacity:
                sphParticleState.particleCount * reactionTable.productTermCount,
              sourceStateBuffer: summarySourceStateBuffer,
              sourceThermoBuffer: summarySourceThermoBuffer,
              sourceMechanicsBuffer: summarySourceMechanicsBuffer
            })
          : null;
      if (sharedAllocation) {
        pairAllocationCapture = Object.freeze({ schema: 'peercompute.ulg.reaction-pair-allocation-capture.v1' });
        reactionPairAllocations.set(pairAllocationCapture, { buffer: pairAllocationBuffer,
          live: () => reactionOwnedBufferRegistry.has(pairAllocationBuffer),
          expected: { device, reactionTable, proposalBuffer, dtSeconds,
            particleCount: sphParticleState.particleCount,
            sourceStateBuffer: summarySourceStateBuffer, sourceThermoBuffer: summarySourceThermoBuffer,
            sourceMechanicsBuffer: summarySourceMechanicsBuffer,
            nextStateBuffer: continuationStateBuffer, nextThermoBuffer: continuationThermoBuffer,
            nextMechanicsBuffer: canonicalReactionProductPlacementAuthority ? continuationMechanicsBuffer : null } });
      }
      reactionSummary = await runSphReactionSummaryWebGpu({
        ledgerReconcile: reactionLedgerStage,
        pairAllocationCapture,
        device,
        sphParticleState,
        reactionTable,
        sourceStateBuffer: summarySourceStateBuffer,
        sourceThermoBuffer: summarySourceThermoBuffer,
        sourceMechanicsBuffer: summarySourceMechanicsBuffer,
        nextStateBuffer: continuationStateBuffer,
        nextThermoBuffer: continuationThermoBuffer,
        // Product-event publication is also the non-canonical resident
        // sidecar path. Supplying a destination mechanics buffer opts into
        // physical carrier placement, which intentionally requires the
        // canonical Schroeder authority. Keep direct/non-SS execution on the
        // retained sidecar path instead of turning that authority refusal into
        // an unavailable summary with no renderable products.
        nextMechanicsBuffer: canonicalReactionProductPlacementAuthority
          ? continuationMechanicsBuffer
          : null,
        reactionRecordBuffer,
        proposalBuffer,
        // Only forward the simulation-domain dimensions. Particle-bin bounds
        // may be a translated state-bounds fallback, while product placement
        // clamps in the domain's zero-based coordinate frame.
        boxDimsM,
        readProductEvents: false,
        retainProductEventBuffer: retainOutputParticleBuffers,
        productPlacementAccumulatorBuffer,
        readProductPlacementSummary:
          shouldReadReactionProductPlacementSummary,
        productPlacementReadbackCadence: reactionProductPlacementReadbackCadence,
        productPlacementSourceSummaryCount: reactionProductPlacementSourceSummaryCount,
        readCompactSummary: shouldReadCompactReactionSummary,
        readGasSpeciesSummary: shouldReadReactionGasSpeciesSummary,
        readProductInventory: shouldReadReactionProductInventory,
        readAtomResidual: shouldReadReactionAtomResidual,
        dtSeconds,
        gpuTimestampRecorder,
        canonicalReactionProductPlacementAuthority,
        reactionWarmArenaLease,
        requestQueueOrderedProductEventCleanupClaim:
          requestQueueOrderedCleanupClaim === true,
        queueOrderedProducerClaims:
          scratchCleanupClaim ? [scratchCleanupClaim] : []
      });
      if (
        allowCompactNonSsProductPlacement === true
        && !canonicalReactionProductPlacementAuthority
        && !reactionLedgerStage
        && continuationStateBuffer
        && continuationThermoBuffer
        && continuationMechanicsBuffer
        && reactionSummary?.productEventBuffer
        && (reactionSummary.productEventBufferByteLength ?? 0) > 0
      ) {
        const compactEventCount = Math.floor(
          reactionSummary.productEventBufferByteLength
          / (SPH_GPU_REACTION_PRODUCT_EVENT_FLOATS * Float32Array.BYTES_PER_ELEMENT)
        );
        if (compactEventCount > 0) {
          const smoothingLenM = Number(sphParticleState?.smoothingLengthM);
          const compactPlacement = runCompactReactionProductPlacementWebGpu({
            device,
            productEventBuffer: reactionSummary.productEventBuffer,
            eventCount: compactEventCount,
            particleCount: sphParticleState.particleCount,
            nextStateBuffer: continuationStateBuffer,
            nextThermoBuffer: continuationThermoBuffer,
            nextMechanicsBuffer: continuationMechanicsBuffer,
            boxDimsM,
            mergeRadiusM: Number.isFinite(smoothingLenM) && smoothingLenM > 0
              ? smoothingLenM * 2.5
              : 0
          });
          if (compactPlacement && reactionSummary && typeof reactionSummary === 'object') {
            reactionSummary.compactNonSsProductPlacement = compactPlacement;
          }
        }
      }
      if (reactionLedgerStage) {
        // The placement encoder ran the reconcile after its terminal seal and
        // the summary submitted it; without that the ledger cannot continue.
        if (!reactionLedgerStage.encoded) {
          reactionLedgerStage.abandon();
          throw new TypeError('Ledger reaction requires the canonical product placement to encode its reconcile');
        }
        reactionLedgerCommitted = reactionLedgerStage.commit();
        markSphExactMassDerivedBuffers(exactLedger.sourceRead, [continuationStateBuffer, continuationThermoBuffer],
          { mechanicsBuffers: [continuationMechanicsBuffer].filter(Boolean) });
      }
      scratchFinalConsumer =
        reactionSummary?.queueOrderedFinalConsumerCapability
        ?? reactionSummary
          ?.reactionProductPlacementSubmissionArtifact
          ?.queueOrderedFinalConsumerCapability
        ?? null;
      if (reactionPlacementSourceFamily) {
        // The shared-directory one-shot submission establishes only an
        // ancestor-bound epoch floor. Observed/readback placement artifacts
        // remain diagnostics and cannot upgrade it into a transition.
        const placementArtifact =
          reactionSummary?.reactionProductPlacementSubmissionArtifact
          ?? null;
        reactionPlacementPositionEpochFloorReceipt =
          await finalizeSchroederSpatialReactionPlacementPositionEpochFloor(
            reactionPlacementSourceFamily,
            { placementArtifact }
          );
        const releaseScheduled =
          releaseSchroederSpatialReactionPlacementSourceFamilyAfterQueue(
            reactionPlacementSourceFamily,
            {
              placementArtifact
            }
          );
        if (releaseScheduled !== true) {
          throw new Error(
            'reaction placement source family could not schedule exact-owner retirement'
          );
        }
        const destinationOwnershipTransferred =
          transferSchroederSpatialReactionPlacementDestinationOwnership(
            reactionPlacementSourceFamily,
            {
              requestQueueOrderedCleanupClaim:
                requestQueueOrderedCleanupClaim === true
            }
          );
        if (destinationOwnershipTransferred !== true) {
          throw new Error(
            'reaction placement destination ownership was not transferred exactly once'
          );
        }
        reactionPlacementDestinationOwnershipTransferred = true;
      }
      reactionSummarySuccessful = true;
    } catch (error) {
      if (typeof reactionSummary?.destroyProductEventBuffer === 'function') {
        try {
          reactionSummary.destroyProductEventBuffer();
        } catch {
          // Best-effort cleanup of retained productEventBuffer on any post-summary throw.
        }
      }
      scratchFinalConsumer =
        scratchFinalConsumer
        ?? error?.queueOrderedFinalConsumerCapability
        ?? null;
      // A physical reaction can leave products entirely in the event history.
      // Returning its debited carriers without that history would lose mass.
      if (canonicalReactionDiscoveryEnabled || sharedAllocation) {
        if (scratchFinalConsumer && scratchCleanupClaim) {
          try {
            releaseSubmittedWorkCleanupQueueOrdered(
              device,
              destroyScratchBuffers,
              {
                queueOrderedFinalConsumer: scratchFinalConsumer,
                producerClaim: scratchCleanupClaim,
                producerOutput: encoder,
                producerFamily: 'sph-reaction-step-scratch'
              }
            );
          } catch {
            // The failure registry below remains the terminal owner cleanup.
          }
        } else if (scratchCleanupClaim) {
          try {
            cancelQueueOrderedCleanupClaim(
              scratchCleanupClaim,
              device,
              {
                producerOutput: encoder,
                cleanup: destroyScratchBuffers
              }
            );
          } catch {
            // A sealed claim without a recoverable capability stays fail-closed
            // while the resource registry drains behind its host queue fence.
          }
        }
        if (reactionPlacementSourceFamily) {
          try {
            if (reactionPlacementDestinationOwnershipTransferred) {
              const destinationReturn =
                releaseSphReactionTransferredDestinationAfterSettledFences({
                  device,
                  sourceFamily: reactionPlacementSourceFamily,
                  reactionWarmArenaLease
                });
              reactionPlacementDestinationReturnScheduled = Boolean(
                destinationReturn?.then
              );
            } else {
              releaseSchroederSpatialReactionPlacementSourceFamilyAfterQueue(
                reactionPlacementSourceFamily,
                { abandon: true }
              );
            }
          } catch (releaseError) {
            if (
              releaseError?.code
                !== 'ERR_SCHROEDER_SPATIAL_REACTION_PLACEMENT_EPOCH_RETIRED'
            ) {
              // Preserve the canonical failure while the generation's own
              // device-loss observer remains armed as a terminal fallback.
            }
          }
        }
        scheduleCanonicalFailureScratchCleanup();
        throw error;
      }
      const reactionSummaryFailureReadbackTelemetry =
        error?.readbackTelemetry
        ?? createGpuReadbackTelemetry({
          scope: 'sph-reaction-summary-unavailable',
          complete: false,
          unknownSources: [
            'reaction-summary-failure-without-exact-readback-telemetry'
          ]
        });
      reactionSummary = {
        schema: ULG_SPH_GPU_REACTION_SUMMARY_EXECUTION_SCHEMA,
        backend: 'webgpu',
        status: 'reaction-compact-summary-unavailable',
        reason: error instanceof Error ? error.message : String(error),
        reactionSummaryAvailable: false,
        fullParticleReadbackPerformed: false,
        fullParticleReadbackFree: true,
        ...reactionSummaryFailureReadbackTelemetry,
        scientificValidation: false,
        chemistryValidation: false,
        sphValidation: false,
        phaseChangeValidation: false,
        fullPhysicsValidation: false
      };
    }
  }
  if (reactionSummary) {
    readbackTelemetry.merge(reactionSummary, 'reaction-summary');
  }
  let recordedSummaryCleanupFenceCount = reactionSummary?.deferredCleanupHostQueueFenceCount ?? 0;

  let state = new Float32Array();
  let thermo = new Float32Array();
  let mechanics = new Float32Array();
  let proposals = new Float32Array();
  let queueCompletionStatus = 'queue-submitted';
  let queueCompletionMethod = 'queue.submit';
  let scratchBufferCleanupStatus = 'pending';
  let result = null;
  const recordScratchCleanupFence = () => {
    readbackTelemetry.recordDeferredCleanupHostQueueFence(1, 'reaction-scratch-buffer-cleanup');
    if (result) {
      appendGpuReadbackTelemetryObservation(result, {
        hostQueueFenceCount: 1,
        deferredCleanupHostQueueFenceCount: 1
      }, { source: 'reaction-scratch-buffer-cleanup' });
    }
  };
  if (!noFullReadback) {
    const proposalReadbackByteLength =
      sphParticleState.particleCount
      * 4
      * Float32Array.BYTES_PER_ELEMENT;
    readbackTelemetry.recordMapAsync(
      sphParticleState.state.byteLength,
      'reaction-full-state-readback'
    );
    readbackTelemetry.recordMapAsync(
      sphParticleState.thermo.byteLength,
      'reaction-full-thermo-readback'
    );
    readbackTelemetry.recordMapAsync(
      mlsMpmParticleState.mechanics.byteLength,
      'reaction-full-mechanics-readback'
    );
    readbackTelemetry.recordMapAsync(
      proposalReadbackByteLength,
      'reaction-full-proposal-readback'
    );
    const [stateBytes, thermoBytes, mechanicsBytes, proposalBytes] = await Promise.all([
      readBuffer(device, outStateBuffer, sphParticleState.state.byteLength, 'ulg-sph-reaction-state-readback'),
      readBuffer(device, outThermoBuffer, sphParticleState.thermo.byteLength, 'ulg-sph-reaction-thermo-readback'),
      readBuffer(device, outMechanicsBuffer, mlsMpmParticleState.mechanics.byteLength, 'ulg-sph-reaction-mechanics-readback'),
      readBuffer(device, proposalBuffer, proposalReadbackByteLength, 'ulg-sph-reaction-proposal-readback')
    ]);
    state = new Float32Array(stateBytes);
    thermo = new Float32Array(thermoBytes);
    mechanics = new Float32Array(mechanicsBytes);
    proposals = new Float32Array(proposalBytes);
    queueCompletionStatus = 'readback-map-completed';
    queueCompletionMethod = 'mapAsync(output-readback-buffers)';
  }

  const nonRetainedOutputBuffers = retainOutputParticleBuffers
    ? []
    : [
        continuationStateBuffer,
        continuationThermoBuffer,
        continuationMechanicsBuffer
      ];
  scratchBuffers.push(
    pairAllocationBuffer,
    packedParticleRecordBuffer,
    outPackedParticleRecordBuffer,
    localReactionRecordBuffer,
    localProposalBuffer,
    paramsBuffer,
    localSchroederLawQueueBuffer,
    schroederReactionLawQueueParamsBuffer,
    localSchroederLawNeighborCandidateBuffer,
    localSchroederLawNeighborSourceSpanBuffer,
    schroederReactionLawNeighborCandidateParamsBuffer,
    ...reactionParticleBins.cleanupBuffers,
    localSourceStateBuffer,
    localSourceThermoBuffer,
    localSourceMechanicsBuffer,
    ...(
      noFullReadback && !reactionPlacementSourceFamily
        ? nonRetainedOutputBuffers
        : []
    )
  );
  if (noFullReadback) {
    if (
      scratchCleanupClaim
      && !scratchFinalConsumer
      && reactionPrimarySubmissionReceipt
    ) {
      scratchFinalConsumer =
        sealQueueOrderedFinalConsumerCapability(
          reactionPrimarySubmissionReceipt,
          device,
          {
            finalConsumerOwner: encoder,
            producerClaims: [scratchCleanupClaim]
          }
        );
    }
    if (scratchCleanupClaim && scratchFinalConsumer) {
      const cleanupReceipt = releaseSubmittedWorkCleanupQueueOrdered(
        device,
        destroyScratchBuffers,
        {
          queueOrderedFinalConsumer: scratchFinalConsumer,
          producerClaim: scratchCleanupClaim,
          producerOutput: encoder,
          producerFamily: 'sph-reaction-step-scratch'
        }
      );
      scratchBufferCleanupStatus =
        'queue-ordered-after-authenticated-submission';
      queueCompletionStatus =
        cleanupReceipt.queueCompletionStatus;
      queueCompletionMethod =
        cleanupReceipt.queueCompletionMethod;
    } else if (scratchCleanupClaim) {
      cancelQueueOrderedCleanupClaim(
        scratchCleanupClaim,
        device,
        {
          producerOutput: encoder,
          cleanup: destroyScratchBuffers
        }
      );
      deferConfirmedSubmittedWorkCleanup(device, destroyScratchBuffers, {
        onQueueFenceRequested: recordScratchCleanupFence
      });
      scratchBufferCleanupStatus =
        'submitted-work-cleanup-deferred-after-host-queue-fence';
      queueCompletionStatus =
        'queue-completion-fence-pending';
      queueCompletionMethod =
        'gpu-queue-on-submitted-work-done';
    } else {
      deferConfirmedSubmittedWorkCleanup(device, destroyScratchBuffers, {
        onQueueFenceRequested: recordScratchCleanupFence
      });
      scratchBufferCleanupStatus =
        'submitted-work-cleanup-deferred-after-host-queue-fence';
      queueCompletionStatus =
        'queue-completion-fence-pending';
      queueCompletionMethod =
        'gpu-queue-on-submitted-work-done';
    }
  } else {
    destroyScratchBuffers();
    scratchBufferCleanupStatus = 'destroyed-after-readback';
  }
  if (
    !retainOutputParticleBuffers
    && !noFullReadback
    && !reactionPlacementSourceFamily
  ) {
    destroyReactionOwnedBuffer(outStateBuffer);
    destroyReactionOwnedBuffer(outThermoBuffer);
    destroyReactionOwnedBuffer(outMechanicsBuffer);
  }

  const residentProductMass = createResidentProductMassHandle(reactionSummary);
  const destroyRetainedResidentProductMassBuffers =
    typeof residentProductMass?.destroyResidentProductMassBuffers === 'function'
      ? residentProductMass.destroyResidentProductMassBuffers.bind(
          residentProductMass
        )
      : null;
  let outputParticleBuffersReleaseConfirmed = false;
  let outputParticleBuffersReleasePromise = null;
  let automaticDestinationReturnCompletion = null;
  let outputParticleBuffersCleanupClaim = null;
  let residentProductMassReleasePromise = null;
  const releaseRetainedProductMass = (queueOrderedFinalConsumer) => {
    if (residentProductMassReleasePromise) return residentProductMassReleasePromise;
    residentProductMassReleasePromise = Promise.resolve()
      .then(() => destroyRetainedResidentProductMassBuffers?.({ queueOrderedFinalConsumer }) ?? true)
      .finally(() => {
        const addedFences = (reactionSummary?.deferredCleanupHostQueueFenceCount ?? 0)
          - recordedSummaryCleanupFenceCount;
        if (result && addedFences > 0) {
          appendGpuReadbackTelemetryObservation(result, {
            hostQueueFenceCount: addedFences,
            deferredCleanupHostQueueFenceCount: addedFences
          }, { source: 'reaction-summary-post-return-cleanup' });
          recordedSummaryCleanupFenceCount += addedFences;
        }
      })
      .catch(error => {
        // A rejected capability cannot revoke the original owner's right to
        // retry with its authentic final consumer or a confirmed queue fence.
        residentProductMassReleasePromise = null;
        throw error;
      });
    return residentProductMassReleasePromise;
  };
  const destroyContinuation = () => {
    destroyReactionOwnedBuffer(continuationStateBuffer);
    destroyReactionOwnedBuffer(continuationThermoBuffer);
    destroyReactionOwnedBuffer(continuationMechanicsBuffer);
  };
  const queueOrderedRetainedOutputCleanup =
    reactionPlacementSourceFamily
      ? () => {}
      : destroyContinuation;
  const destroyRetainedOutputParticleBuffers = retainOutputParticleBuffers
    ? ({
        preserveResidentProductMass = false,
        queueOrderedFinalConsumer = null
      } = {}) => {
      if (outputParticleBuffersReleaseConfirmed) {
        return preserveResidentProductMass === true
          ? true : releaseRetainedProductMass(queueOrderedFinalConsumer);
      }
      if (outputParticleBuffersReleasePromise) {
        return preserveResidentProductMass === true
          ? outputParticleBuffersReleasePromise
          : outputParticleBuffersReleasePromise.then(() => releaseRetainedProductMass(queueOrderedFinalConsumer));
      }
      if (
        preserveResidentProductMass === true
        && reactionWarmArenaLease
        && residentProductMass?.productEventBuffer
          === reactionWarmBuffers?.productEvent
      ) {
        // The retained handle points into this exact arena. Recycling the
        // slot while preserving that handle would be a use-after-reuse.
        return false;
      }
      const residentProductMassRelease = preserveResidentProductMass === true
        ? Promise.resolve(true)
        : releaseRetainedProductMass(queueOrderedFinalConsumer);
      const queueOrderedRequested =
        queueOrderedFinalConsumer != null;
      if (
        !queueOrderedRequested
        && outputParticleBuffersCleanupClaim != null
      ) {
        try {
          cancelQueueOrderedCleanupClaim(
            outputParticleBuffersCleanupClaim,
            device,
            {
              producerOutput: result,
              cleanup: queueOrderedRetainedOutputCleanup
            }
          );
        } catch {
          // A sealed claim remains bound to its exact final consumer. The
          // host-fenced fallback below is memory-safe, while normal closure
          // failure cleanup supplies the attached exact capability.
        }
      }
      const queueOrderedRelease = () => (
        releaseSubmittedWorkCleanupQueueOrdered(
          device,
          queueOrderedRetainedOutputCleanup,
          {
            queueOrderedFinalConsumer,
            producerClaim: outputParticleBuffersCleanupClaim,
            producerOutput: result,
            producerFamily: 'reaction-product'
          }
        )
      );
      let scheduledRelease = null;
      if (reactionPlacementSourceFamily) {
        const residentProductMassSettlement = Promise.resolve(
          residentProductMassRelease
        );
        scheduledRelease = residentProductMassSettlement.then((released) => {
          if (released !== true) {
            throw new Error(
              'resident product-event ownership did not drain before reaction destination return'
            );
          }
          if (queueOrderedRequested) {
            const cleanupReceipt = queueOrderedRelease();
            if (result) {
              result.outputParticleBufferCleanupReceipt = cleanupReceipt;
              result.outputParticleBufferCleanupStatus =
                cleanupReceipt.status;
              result.outputParticleBufferQueueCompletionMethod =
                cleanupReceipt.queueCompletionMethod;
            }
            return releaseSchroederSpatialReactionPlacementTransferredDestinationOwnershipQueueOrdered(
              reactionPlacementSourceFamily,
              { queueOrderedFinalConsumer }
            );
          }
          return releaseSphReactionTransferredDestinationAfterSettledFences({
            device,
            sourceFamily: reactionPlacementSourceFamily,
            reactionWarmArenaLease
          });
        });
        reactionPlacementDestinationReturnScheduled = true;
      } else {
        scheduledRelease = Promise.resolve(
          residentProductMassRelease
        ).then((released) => {
          if (released !== true) return false;
          if (queueOrderedRequested) {
            const cleanupReceipt = queueOrderedRelease();
            if (result) {
              result.outputParticleBufferCleanupReceipt = cleanupReceipt;
              result.outputParticleBufferCleanupStatus =
                cleanupReceipt.status;
              result.outputParticleBufferQueueCompletionMethod =
                cleanupReceipt.queueCompletionMethod;
            }
            return true;
          }
          if (result) {
            result.outputParticleBufferCleanupStatus =
              'submitted-output-cleanup-deferred-after-host-queue-fence';
            result.outputParticleBufferQueueCompletionMethod =
              'gpu-queue-on-submitted-work-done';
          }
          return deferConfirmedSubmittedWorkCleanup(device, destroyContinuation, {
            onQueueFenceRequested() {
              if (result) appendGpuReadbackTelemetryObservation(result, {
                hostQueueFenceCount: 1,
                deferredCleanupHostQueueFenceCount: 1
              }, { source: 'reaction-output-buffer-cleanup' });
            }
          }).then(
            (queueCompleted) => {
              if (!queueCompleted && result) {
                result.outputParticleBufferCleanupStatus = 'retired-after-confirmed-device-loss';
                result.outputParticleBufferQueueCompletionMethod = 'fulfilled-device-lost';
              }
              return true;
            }
          );
        });
      }
      outputParticleBuffersReleasePromise = Promise.resolve(
        scheduledRelease
      ).then((released) => {
        if (released !== true) {
          throw new Error(
            'reaction output owner did not confirm exact destination release'
          );
        }
        outputParticleBuffersReleaseConfirmed = true;
        return true;
      }).catch(error => {
        outputParticleBuffersReleasePromise = null;
        throw error;
      });
      return outputParticleBuffersReleasePromise;
    }
    : null;
  if (
    residentProductMass
    && typeof destroyRetainedOutputParticleBuffers === 'function'
  ) {
    // The product-event handle can outlive the step that created the reaction
    // destination family. Carry the exact family owner with that handle so
    // eventual history consumption returns every pooled sibling together.
    residentProductMass.destroyResidentProductMassBuffers =
      destroyRetainedOutputParticleBuffers;
  }
  if (reactionPlacementSourceFamily && !retainOutputParticleBuffers) {
    const destinationReturn =
      releaseSphReactionTransferredDestinationAfterSettledFences({
        device,
        sourceFamily: reactionPlacementSourceFamily,
        reactionWarmArenaLease
      });
    if (!destinationReturn?.then) {
      throw new Error(
        'reaction placement destination owner did not schedule non-retained release'
      );
    }
    reactionPlacementDestinationReturnScheduled = true;
    // Automatic non-retained cleanup has no downstream caller to observe a
    // rejection. Keep the completion evidence on the result while converting
    // failure into a truthful value rather than an unhandled rejection.
    automaticDestinationReturnCompletion = Promise.resolve(
      destinationReturn
    ).then(
      (released) => released === true,
      () => false
    );
  }
  reactionWarmArenaReleaseOwnedByOutput = Boolean(
    reactionPlacementSourceFamily
    && (
      retainOutputParticleBuffers
      || reactionPlacementDestinationReturnScheduled
    )
  );
  result = outputEnvelope({
    backend: 'webgpu',
    sphParticleState,
    mlsMpmParticleState,
    reactionTable,
    thermalMaterialTable,
    thermalClosureGraphSet: resolvedGraphSet,
    thermalClosureGraphBank: resolvedGraphBank,
    thermalPhaseResponseTable: resolvedPhaseResponseTable,
    thermalResponseGraphUpload: responseGraphUpload,
    state,
    thermo,
    mechanics,
    proposals,
    eventCount: null,
    conversionCount: null,
    reactionSummary,
    reactionStoichiometryDiagnostic,
    residentProductMass,
    stateBuffer: retainOutputParticleBuffers ? continuationStateBuffer : null,
    thermoBuffer: retainOutputParticleBuffers ? continuationThermoBuffer : null,
    mechanicsBuffer: retainOutputParticleBuffers
      ? continuationMechanicsBuffer
      : null,
    stateBufferByteLength: Math.max(
      sphParticleState.state.byteLength,
      sphParticleState.particleCount
        * SPH_GPU_PARTICLE_STATE_FLOATS
        * Float32Array.BYTES_PER_ELEMENT
    ),
    thermoBufferByteLength: Math.max(
      sphParticleState.thermo.byteLength,
      sphParticleState.particleCount
        * SPH_GPU_PARTICLE_THERMO_FLOATS
        * Float32Array.BYTES_PER_ELEMENT
    ),
    mechanicsBufferByteLength: Math.max(
      mlsMpmParticleState.mechanics.byteLength,
      mlsMpmParticleState.particleCount
        * MLS_MPM_GPU_PARTICLE_MECHANICS_FLOATS
        * Float32Array.BYTES_PER_ELEMENT
    ),
    retainedOutputParticleBuffers: retainOutputParticleBuffers,
    destroyOutputParticleBuffers: destroyRetainedOutputParticleBuffers,
    queueCompletionStatus,
    queueCompletionMethod,
    scratchBufferCleanupStatus,
    reactionPlacementSourceFamily,
    reactionPlacementPositionEpochFloorReceipt,
    reactionPlacementDestinationOwnershipTransferred,
    reactionPlacementDestinationReturnScheduled,
    automaticDestinationReturnCompletion,
    reactionWarmArenaLease,
    reactionWarmArena,
    readbackTelemetry: readbackTelemetry.snapshot(),
    reactionAllocationMode: sharedAllocation ? 'pair-owned-physical-energy' : 'legacy-endpoint-resolve',
    readbackMode: noFullReadback ? NO_FULL_READBACK_MODE : FULL_READBACK_MODE,
    sourceParticlePackMode: sourceUsesBorrowedGpuBuffers ? 'gpu-pack-source-buffers' : 'cpu-packed-source-arrays',
    gpuTimestampInstrumentation: timestampProfilingActive
      ? 'same-command-encoder-profiled-grouped-production-compute-pass'
      : 'disabled-grouped-production-compute-pass',
    reactionProposalNeighborMode: canonicalReactionDiscoveryEnabled
      ? 'canonical-spatial-reaction-discovery-proposals'
      : [
          schroederReactionLawQueue.enabled ? 'schroeder-law-queue-gated' : null,
          schroederReactionLawNeighborCandidates.neighborCandidateBufferConsumed
            ? 'schroeder-law-neighbor-candidates-authoritative'
            : (schroederReactionLawNeighborCandidates.available
                ? 'schroeder-law-neighbor-candidates-observed'
                : null),
          schroederReactionLawNeighborCandidates.sourceCandidateSpanBufferConsumed
            ? 'source-span-indexed'
            : null,
          schroederReactionLawNeighborCandidates.neighborCandidateBufferConsumed
            ? null
            : (reactionParticleBins.enabled
                ? 'fixed-capacity-particle-bin-grid'
                : 'all-particle-scan-fallback')
        ].filter(Boolean).join('-'),
    reactionParticleBinGrid: reactionParticleBins.particleBinGrid,
    reactionParticleBins,
    schroederReactionLawQueue,
    schroederReactionLawNeighborCandidates,
    reactionParticleBinOverflowStatus,
    reactionParticleBinOverflowCount,
    canonicalReactionDiscovery
  });
  if (
    retainOutputParticleBuffers
    && requestQueueOrderedCleanupClaim === true
  ) {
    outputParticleBuffersCleanupClaim =
      registerQueueOrderedCleanupClaim(
        reactionOutputCleanupClaimIssuer,
        device,
        {
          producerOutput: result,
          cleanup: queueOrderedRetainedOutputCleanup
        }
      );
    Object.defineProperty(result, 'queueOrderedCleanupClaim', {
      value: outputParticleBuffersCleanupClaim,
      enumerable: false
    });
    const destinationCleanupClaim =
      reactionPlacementSourceFamily
        ? schroederSpatialReactionPlacementTransferredDestinationCleanupClaim(
            reactionPlacementSourceFamily
          )
        : null;
    Object.defineProperty(
      result,
      'queueOrderedCleanupClaims',
      {
        value: Object.freeze([
          outputParticleBuffersCleanupClaim,
          reactionSummary?.productEventQueueOrderedCleanupClaim,
          destinationCleanupClaim
        ].filter(Boolean)),
        enumerable: false
      }
    );
  }
  if (postMechanicsSourceCapture) {
    const committedLedger = reactionLedgerCommitted, ledgerStage = reactionLedgerStage;
    if(committedLedger?.lineageRecord) Object.defineProperty(result,'reactionLineageRecord',{
      value:committedLedger.lineageRecord,enumerable:false
    });
    const base = createPostMechanicsStageOutputSeal(result, capturedInputs, committedLedger ? {
      onLastRelease: () => { void ledgerStage.releaseUnadopted(committedLedger).catch(() => {}); }
    } : undefined);
    reactionSourceCaptures.set(postMechanicsSourceCapture,
      committedLedger ? Object.freeze({ ...base, exactLedgerReaction: committedLedger }) : base);
  }
  return result;
  } catch (error) {
    if (reactionLedgerStage && !reactionLedgerCommitted) reactionLedgerStage.abandon();
    const cleanupCompletions = [scheduleReactionResourceRegistryDrain()];
    if (reactionLedgerCommitted) {
      cleanupCompletions.push(reactionLedgerStage.releaseUnadopted(reactionLedgerCommitted, { deferInBurst: false }));
    }
    if (error?.localBufferCleanupCompletion?.then) {
      cleanupCompletions.push(error.localBufferCleanupCompletion);
    }
    try {
      if (reactionPlacementSourceFamily) {
        if (
          reactionPlacementDestinationOwnershipTransferred
          && !reactionPlacementDestinationReturnScheduled
        ) {
          const destinationReturn =
            releaseSphReactionTransferredDestinationAfterSettledFences({
              device,
              sourceFamily: reactionPlacementSourceFamily,
              reactionWarmArenaLease
            });
          reactionPlacementDestinationReturnScheduled = Boolean(
            destinationReturn?.then
          );
          if (destinationReturn?.then) {
            cleanupCompletions.push(destinationReturn);
          }
        } else if (!reactionPlacementDestinationOwnershipTransferred) {
          const sourceReturn =
            releaseSchroederSpatialReactionPlacementSourceFamilyAfterQueue(
              reactionPlacementSourceFamily,
              { abandon: true }
            );
          if (sourceReturn?.then) {
            cleanupCompletions.push(sourceReturn);
          } else if (sourceReturn === false) {
            cleanupCompletions.push(Promise.resolve(false));
          }
        }
      } else if (
        reactionWarmArenaLease
        && !reactionWarmArenaReleaseOwnedByOutput
      ) {
        const completionFence = reactionQueueFence(device);
        void completionFence.catch(() => {});
        const warmArenaReturn = reactionWarmArenaReleaseRunner(
          reactionWarmArenaLease,
          {
            device,
            completionFence,
            abandon: true
          }
        );
        if (warmArenaReturn?.then) {
          cleanupCompletions.push(warmArenaReturn);
        } else if (warmArenaReturn === false) {
          cleanupCompletions.push(Promise.resolve(false));
        }
      }
    } catch {
      // A deeper placement failure may already own exact arena rollback.
      // Its failed release is not evidence that every resource was retired.
      cleanupCompletions.push(Promise.resolve(false));
    }
    const reactionResourceCleanupCompletion = Promise.allSettled(
      cleanupCompletions.map((completion) => Promise.resolve(completion))
    ).then((settled) => settled.every(
      (result) => result.status === 'fulfilled' && result.value !== false
    ));
    if (error && (typeof error === 'object' || typeof error === 'function')) {
      Object.defineProperty(error, 'reactionResourceCleanupCompletion', {
        value: reactionResourceCleanupCompletion,
        enumerable: false,
        configurable: true
      });
    }
    throw error;
  }
}

function createNoFullReadbackParityReport(tolerance = 2e-3) {
  return {
    schema: ULG_SPH_GPU_REACTION_STEP_PARITY_SCHEMA,
    status: 'not-run-no-full-readback',
    tolerance,
    maxStateAbs: null,
    maxThermoAbs: null,
    maxMechanicsAbs: null,
    maxProposalAbs: null,
    lengthMismatch: null,
    reason: 'Full reaction particle readback and CPU parity were skipped for resident WebGPU execution',
    scientificValidation: false,
    materialValidation: false,
    chemistryValidation: false,
    phaseChangeValidation: false,
    fullPhysicsValidation: false
  };
}

export function compareSphReactionStepParity(cpuResult, gpuResult, { tolerance = 2e-3 } = {}) {
  if (!cpuResult || !gpuResult) {
    return { schema: ULG_SPH_GPU_REACTION_STEP_PARITY_SCHEMA, status: 'fail', reason: 'missing result', scientificValidation: false, chemistryValidation: false, phaseChangeValidation: false, fullPhysicsValidation: false };
  }
  const pairs = [
    ['state', 'maxStateAbs'],
    ['thermo', 'maxThermoAbs'],
    ['mechanics', 'maxMechanicsAbs'],
    ['proposals', 'maxProposalAbs']
  ];
  const report = {
    schema: ULG_SPH_GPU_REACTION_STEP_PARITY_SCHEMA,
    status: 'pass',
    tolerance,
    maxStateAbs: 0,
    maxThermoAbs: 0,
    maxMechanicsAbs: 0,
    maxProposalAbs: 0,
    lengthMismatch: false,
    scientificValidation: false,
    materialValidation: false,
    chemistryValidation: false,
    phaseChangeValidation: false,
    fullPhysicsValidation: false
  };
  for (const [key, maxKey] of pairs) {
    if (cpuResult[key].length !== gpuResult[key].length) {
      report.lengthMismatch = true;
      report[maxKey] = Number.POSITIVE_INFINITY;
      report.status = 'fail';
      continue;
    }
    for (let index = 0; index < cpuResult[key].length; index += 1) {
      report[maxKey] = Math.max(report[maxKey], Math.abs(cpuResult[key][index] - gpuResult[key][index]));
    }
    if (report[maxKey] > tolerance) report.status = 'fail';
  }
  if (report.lengthMismatch) report.status = 'fail';
  return report;
}

export async function runSphReactionStepWithOptionalWebGpu({
  preferWebGpu = false,
  navigatorRef = globalThis.navigator,
  device = null,
  deviceResult = null,
  webGpuRunner = runSphReactionStepWebGpu,
  parityTolerance = 2e-3,
  readbackMode = FULL_READBACK_MODE,
  ...args
} = {}) {
  const noFullReadback = readbackMode === NO_FULL_READBACK_MODE || args.readbackMode === NO_FULL_READBACK_MODE;
  let cpuReference = null;
  const getCpuReference = () => {
    if (!cpuReference) cpuReference = runSphReactionStepCpu(args);
    return cpuReference;
  };
  if (!preferWebGpu) {
    const reference = getCpuReference();
    return {
      schema: ULG_SPH_GPU_REACTION_STEP_EXECUTION_SCHEMA,
      backend: 'cpu-reference',
      status: 'cpu-reference',
      cpuReference: reference,
      result: reference,
      webgpuStatus: { status: 'not-requested' },
      scientificValidation: false,
      materialValidation: false,
      chemistryValidation: false,
      phaseChangeValidation: false,
      fullPhysicsValidation: false
    };
  }
  const resolvedDevice = device || deviceResult?.device || navigatorRef?.gpu?.device || null;
  const resolvedDeviceResult = resolvedDevice
    ? { status: 'webgpu-device-ready', device: resolvedDevice }
    : (deviceResult || await requestOpticalGpuDevice(navigatorRef));
  if (!resolvedDeviceResult?.device) {
    const reference = getCpuReference();
    return {
      schema: ULG_SPH_GPU_REACTION_STEP_EXECUTION_SCHEMA,
      backend: 'cpu-reference',
      status: 'webgpu-unavailable-cpu-reference',
      cpuReference: reference,
      result: reference,
      webgpuStatus: { status: 'fallback-cpu', reason: resolvedDeviceResult?.reason || 'webgpu device unavailable' },
      scientificValidation: false,
      materialValidation: false,
      chemistryValidation: false,
      phaseChangeValidation: false,
      fullPhysicsValidation: false
    };
  }
  try {
    const webgpu = await webGpuRunner({
      ...args,
      device: resolvedDeviceResult.device,
      readbackMode
    });
    if (noFullReadback || webgpu.readbackMode === NO_FULL_READBACK_MODE) {
      return {
        schema: ULG_SPH_GPU_REACTION_STEP_EXECUTION_SCHEMA,
        backend: 'webgpu',
        status: 'webgpu-accepted-no-full-readback',
        cpuReference: null,
        webgpu,
        result: webgpu,
        webgpuParity: createNoFullReadbackParityReport(parityTolerance),
        webgpuStatus: { status: 'webgpu-executed-no-full-readback' },
        scientificValidation: false,
        materialValidation: false,
        chemistryValidation: false,
        phaseChangeValidation: false,
        fullPhysicsValidation: false
      };
    }
    const reference = getCpuReference();
    const parity = compareSphReactionStepParity(reference, webgpu, { tolerance: parityTolerance });
    if (parity.status === 'pass' || parity.status === 'not-run-no-full-readback') {
      return {
        schema: ULG_SPH_GPU_REACTION_STEP_EXECUTION_SCHEMA,
        backend: 'webgpu',
        status: 'webgpu-accepted',
        cpuReference: reference,
        webgpu,
        result: webgpu,
        webgpuParity: parity,
        webgpuStatus: { status: 'webgpu-executed' },
        scientificValidation: false,
        materialValidation: false,
        chemistryValidation: false,
        phaseChangeValidation: false,
        fullPhysicsValidation: false
      };
    }
    return {
      schema: ULG_SPH_GPU_REACTION_STEP_EXECUTION_SCHEMA,
      backend: 'cpu-reference',
      status: 'webgpu-parity-failed-cpu-reference',
      cpuReference: reference,
      webgpu,
      result: reference,
      webgpuParity: parity,
      webgpuStatus: { status: 'fallback-cpu', reason: 'reaction parity failed' },
      scientificValidation: false,
      materialValidation: false,
      chemistryValidation: false,
      phaseChangeValidation: false,
      fullPhysicsValidation: false
    };
  } catch (error) {
    const reference = getCpuReference();
    return {
      schema: ULG_SPH_GPU_REACTION_STEP_EXECUTION_SCHEMA,
      backend: 'cpu-reference',
      status: 'webgpu-error-cpu-reference',
      cpuReference: reference,
      result: reference,
      webgpuStatus: { status: 'fallback-cpu', reason: error instanceof Error ? error.message : String(error) },
      scientificValidation: false,
      materialValidation: false,
      chemistryValidation: false,
      phaseChangeValidation: false,
      fullPhysicsValidation: false
    };
  }
}
